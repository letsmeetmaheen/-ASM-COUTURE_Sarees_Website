import type { MetadataRoute } from "next";
import { sql } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [products, cats, cols, posts] = await Promise.all([sql`select slug, updated_at from products where status = 'active'`, sql`select slug from categories where is_active`, sql`select slug from collections where is_active`, sql`select slug, updated_at from blog_posts where status = 'published'`]);
  const fixed = ["", "/shop", "/collections", "/bridal", "/design-your-elegance", "/about", "/journal", "/contact", "/guide"].map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  return [...fixed, ...[...cats, ...cols].map((c) => ({ url: `${site}/collections/${c.slug}`, priority: 0.8 })), ...products.map((p) => ({ url: `${site}/product/${p.slug}`, lastModified: p.updated_at, priority: 0.9 })), ...posts.map((p) => ({ url: `${site}/journal/${p.slug}`, lastModified: p.updated_at, priority: 0.5 }))];
}
