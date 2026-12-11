import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";

export type ProductCard = {
  id: string; slug: string; name: string; fabric: string; category_name: string; category_slug: string;
  price: number; compare_at_price: number | null; is_new: boolean; is_bestseller: boolean; is_limited: boolean;
  limited_edition_size: number | null; total_stock: number; image: string | null; image2: string | null;
  colors: { name: string; hex: string; stock: number }[]; default_variant_id: string | null; rating: number | null; review_count: number;
};

const cardSelect = (s: typeof sql) => s`
  p.id, p.slug, p.name, p.fabric, c.name as category_name, c.slug as category_slug, p.base_price as price, p.compare_at_price,
  p.is_new, p.is_bestseller, p.is_limited, p.limited_edition_size,
  coalesce((select sum(stock) from product_variants v where v.product_id = p.id and v.is_active), 0)::int as total_stock,
  (select url from product_images i where i.product_id = p.id order by sort_order limit 1) as image,
  (select url from product_images i where i.product_id = p.id order by sort_order offset 1 limit 1) as image2,
  coalesce((select json_agg(json_build_object('name', color_name, 'hex', color_hex, 'stock', stock) order by sort_order) from product_variants v where v.product_id = p.id and v.is_active), '[]') as colors,
  (select v.id from product_variants v where v.product_id = p.id and v.is_active order by (v.stock > 0) desc, sort_order limit 1) as default_variant_id,
  (select round(avg(rating)::numeric, 1) from reviews r where r.product_id = p.id and r.status = 'approved') as rating,
  (select count(*)::int from reviews r where r.product_id = p.id and r.status = 'approved') as review_count`;

export type ListParams = {
  q?: string; category?: string; collection?: string; fabric?: string; color?: string; occasion?: string;
  min?: number; max?: number; availability?: "in_stock" | "all"; sort?: string; page?: number; flag?: "new" | "bestseller" | "limited";
};
export const PAGE_SIZE = 12;

export async function listProducts(p: ListParams) {
  const where = [sql`p.status = 'active'`];
  if (p.q) {
    const q = p.q.trim().slice(0, 80);
    where.push(sql`(p.search_vector @@ plainto_tsquery('simple', ${q}) or p.name % ${q} or p.name ilike ${"%" + q + "%"} or p.fabric ilike ${"%" + q + "%"} or c.name ilike ${"%" + q + "%"})`);
  }
  if (p.category) where.push(sql`c.slug = ${p.category}`);
  if (p.collection) where.push(sql`exists (select 1 from product_collections pc join collections co on co.id = pc.collection_id where pc.product_id = p.id and co.slug = ${p.collection})`);
  if (p.fabric) where.push(sql`p.fabric ilike ${"%" + p.fabric + "%"}`);
  if (p.color) where.push(sql`exists (select 1 from product_variants v where v.product_id = p.id and v.is_active and v.color_family = ${p.color})`);
  if (p.occasion) where.push(sql`${p.occasion} = any(p.occasions)`);
  if (p.min != null && !Number.isNaN(p.min)) where.push(sql`p.base_price >= ${p.min}`);
  if (p.max != null && !Number.isNaN(p.max)) where.push(sql`p.base_price <= ${p.max}`);
  if (p.availability === "in_stock") where.push(sql`exists (select 1 from product_variants v where v.product_id = p.id and v.is_active and v.stock > 0)`);
  if (p.flag === "new") where.push(sql`p.is_new`);
  if (p.flag === "bestseller") where.push(sql`p.is_bestseller`);
  if (p.flag === "limited") where.push(sql`p.is_limited`);
  const whereSql = where.reduce((acc, w, i) => (i === 0 ? sql`where ${w}` : sql`${acc} and ${w}`), sql``);
  const order =
    p.sort === "price_asc" ? sql`p.base_price asc` :
    p.sort === "price_desc" ? sql`p.base_price desc` :
    p.sort === "newest" ? sql`p.created_at desc` :
    p.sort === "bestselling" ? sql`(select coalesce(sum(quantity),0) from order_items oi where oi.product_id = p.id) desc, p.is_bestseller desc` :
    sql`p.is_featured desc, p.is_new desc, p.created_at desc`;
  const page = Math.max(1, p.page ?? 1);
  const [items, [{ total }]] = await Promise.all([
    sql<ProductCard[]>`select ${cardSelect(sql)} from products p join categories c on c.id = p.category_id ${whereSql} order by ${order}, p.id limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`,
    sql<{ total: number }[]>`select count(*)::int as total from products p join categories c on c.id = p.category_id ${whereSql}`,
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const getCategories = cache(() => sql<{ id: string; slug: string; name: string; name_bn: string; tagline: string; description: string; image_url: string; product_count: number }[]>`
  select c.*, (select count(*)::int from products p where p.category_id = c.id and p.status = 'active') as product_count
  from categories c where is_active order by sort_order`);
export const getCollections = cache(() => sql<{ id: string; slug: string; name: string; name_bn: string; tagline: string; description: string; image_url: string; product_count: number }[]>`
  select co.*, (select count(*)::int from product_collections pc join products p on p.id = pc.product_id where pc.collection_id = co.id and p.status = 'active') as product_count
  from collections co where is_active order by sort_order`);

export async function productsBy(flag: "new" | "bestseller" | "featured" | "limited", limit = 8) {
  const cond = flag === "new" ? sql`p.is_new` : flag === "bestseller" ? sql`p.is_bestseller` : flag === "limited" ? sql`p.is_limited` : sql`p.is_featured`;
  return sql<ProductCard[]>`select ${cardSelect(sql)} from products p join categories c on c.id = p.category_id
    where p.status = 'active' and ${cond} order by p.created_at desc limit ${limit}`;
}
export async function productsInCollection(slug: string, limit = 8) {
  return sql<ProductCard[]>`select ${cardSelect(sql)} from products p join categories c on c.id = p.category_id
    join product_collections pc on pc.product_id = p.id join collections co on co.id = pc.collection_id
    where p.status = 'active' and co.slug = ${slug} order by p.is_featured desc, p.created_at desc limit ${limit}`;
}
export async function productCardsByIds(ids: string[]) {
  if (!ids.length) return [];
  return sql<ProductCard[]>`select ${cardSelect(sql)} from products p join categories c on c.id = p.category_id where p.status = 'active' and p.id = any(${ids}::uuid[])`;
}

export const getProduct = cache(async (slug: string) => {
  const [p] = await sql`select p.*, c.name as category_name, c.slug as category_slug from products p join categories c on c.id = p.category_id where p.slug = ${slug} and p.status = 'active'`;
  if (!p) return null;
  const [variants, images, collections, reviews] = await Promise.all([
    sql`select id, sku, color_name, color_hex, coalesce(price_override, ${p.base_price}) as price, stock, low_stock_threshold from product_variants where product_id = ${p.id} and is_active order by sort_order`,
    sql`select id, variant_id, url, alt, kind from product_images where product_id = ${p.id} order by sort_order`,
    sql`select co.slug, co.name from product_collections pc join collections co on co.id = pc.collection_id where pc.product_id = ${p.id}`,
    sql`select r.rating, r.title, r.body, r.is_verified_purchase, r.created_at, pr.full_name from reviews r join profiles pr on pr.user_id = r.user_id where r.product_id = ${p.id} and r.status = 'approved' order by r.created_at desc limit 20`,
  ]);
  return { ...p, variants, images, collections, reviews } as any;
});

export async function relatedProducts(productId: string, categoryId: string, limit = 4) {
  return sql<ProductCard[]>`select ${cardSelect(sql)} from products p join categories c on c.id = p.category_id
    where p.status = 'active' and p.id <> ${productId}
    order by (p.category_id = ${categoryId}) desc,
      (select count(*) from product_collections a join product_collections b on a.collection_id = b.collection_id where a.product_id = p.id and b.product_id = ${productId}) desc,
      p.is_bestseller desc limit ${limit}`;
}

export async function getApprovedReviews(limit = 6) {
  return sql`select r.rating, r.title, r.body, pr.full_name, p.name as product_name, p.slug from reviews r
    join profiles pr on pr.user_id = r.user_id join products p on p.id = r.product_id
    where r.status = 'approved' and r.rating >= 4 order by r.created_at desc limit ${limit}`;
}
export async function getPosts(section?: string, limit = 12) {
  return sql`select slug, title, excerpt, cover_url, section, author, published_at from blog_posts
    where status = 'published' ${section ? sql`and section = ${section}` : sql``} order by published_at desc limit ${limit}`;
}

export const FABRICS = ["Silk", "Cotton", "Muslin", "Organza", "Georgette", "Katan"];
export const OCCASIONS: Record<string, string> = {
  bridal: "Bridal", wedding: "Wedding", "wedding-guest": "Wedding guest", reception: "Reception", holud: "Holud", mehendi: "Mehendi",
  evening: "Evening", party: "Party", festive: "Festive", eid: "Eid", boishakh: "Pohela Boishakh", puja: "Puja", office: "Office", everyday: "Everyday",
};
export const COLOR_FAMILIES: Record<string, string> = {
  red: "#9E1B32", pink: "#B0185E", orange: "#D9A441", gold: "#C9A66B", green: "#1F5A4A", blue: "#2E3B55", purple: "#6B4C8A",
  pastel: "#E3CFA4", ivory: "#F4EDE1", grey: "#B9B4AE", brown: "#5C463B", black: "#1A1414",
};
