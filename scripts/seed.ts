import "./env";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { categories, collections, products } from "./catalog";

const sql = postgres(process.env.DATABASE_URL!, { ssl: process.env.DATABASE_SSL === "require" ? "require" : undefined, prepare: false, onnotice: () => {} });
const vslug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function main() {
  await sql.begin(async (tx) => {
    // Categories & collections
    let i = 0;
    for (const c of categories) {
      await tx`insert into categories (slug, name, name_bn, tagline, description, image_url, sort_order)
        values (${c.slug}, ${c.name}, ${c.name_bn}, ${c.tagline}, ${c.description}, ${`/art/categories/${c.slug}.svg`}, ${i++})
        on conflict (slug) do nothing`;
    }
    i = 0;
    for (const c of collections) {
      await tx`insert into collections (slug, name, name_bn, tagline, description, image_url, sort_order, early_access_tier)
        values (${c.slug}, ${c.name}, ${c.name_bn}, ${c.tagline}, ${c.description}, ${`/art/collections/${c.slug}.svg`}, ${i++}, ${null})
        on conflict (slug) do nothing`;
    }
    const catIds = Object.fromEntries((await tx`select slug, id from categories`).map((r) => [r.slug, r.id]));
    const colIds = Object.fromEntries((await tx`select slug, id from collections`).map((r) => [r.slug, r.id]));

    for (const [n, p] of products.entries()) {
      const exists = await tx`select 1 from products where slug = ${p.slug}`;
      if (exists.length) continue;
      const sku = `AC-${p.category.slice(0, 3).toUpperCase()}-${String(101 + n)}`;
      const [prod] = await tx`insert into products (slug, name, sku_base, category_id, short_description, description, story, fabric, weave, origin,
          occasions, length_m, width_m, blouse_included, blouse_info, care_instructions, base_price, compare_at_price,
          is_new, is_bestseller, is_limited, limited_edition_size, is_featured, status, meta_title, meta_description)
        values (${p.slug}, ${p.name}, ${sku}, ${catIds[p.category]}, ${p.short},
          ${p.short + " Each piece is inspected by our atelier before dispatch; slight variations in colour and motif are natural to woven textiles."},
          ${p.story}, ${p.fabric}, ${p.weave}, ${p.origin}, ${p.occasions}, ${5.5}, ${1.15}, ${p.blouse},
          ${p.blouse ? "Includes an unstitched blouse piece (approx. 0.8 m) in a coordinating colour." : "Blouse piece not included — see our blouse tailoring service."},
          ${p.fabric.toLowerCase().includes("cotton") ? "Gentle hand wash in cold water with mild detergent. Dry in shade. Iron on medium heat." : "Dry clean only. Store folded in a muslin cloth; refold every few months to protect zari and creases."},
          ${p.price}, ${p.compare ?? null}, ${!!p.isNew}, ${!!p.best}, ${!!p.limited}, ${p.limited ?? null}, ${!!p.featured}, 'active',
          ${`${p.name} — ${p.weave} | ASMÉ COUTURE`}, ${p.short})
        returning id`;
      for (const c of p.collections) await tx`insert into product_collections values (${prod.id}, ${colIds[c]})`;
      let sort = 0, imgSort = 0;
      for (const v of p.variants) {
        const [variant] = await tx`insert into product_variants (product_id, sku, color_name, color_hex, stock, sort_order)
          values (${prod.id}, ${`${sku}-${vslug(v.color).toUpperCase().slice(0, 8)}`}, ${v.color}, ${v.hex}, ${v.stock}, ${sort++}) returning id`;
        if (v.stock > 0)
          await tx`insert into inventory_movements (variant_id, change, stock_after, reason, note) values (${variant.id}, ${v.stock}, ${v.stock}, 'initial', 'Seed stock')`;
        for (const view of ["drape", "border", "pallu", "detail"] as const) {
          await tx`insert into product_images (product_id, variant_id, url, alt, kind, sort_order)
            values (${prod.id}, ${variant.id}, ${`/art/products/${p.slug}--${vslug(v.color)}--${view}.svg`},
              ${`${p.name} in ${v.color} — ${view === "drape" ? "full drape" : view + " detail"} (sample artwork)`},
              ${view === "drape" ? "drape" : view}, ${imgSort++})`;
        }
      }
    }

    // Coupons
    await tx`insert into coupons (code, description, discount_type, value, min_order_amount, max_discount, usage_limit, per_user_limit)
      values ('WELCOME10', '10% off your first order (max ৳3,000)', 'percent', 10, 5000, 3000, null, 1),
             ('FREEDELIVERY', 'Free delivery on orders over ৳15,000', 'free_delivery', 0, 15000, null, null, null)
      on conflict (code) do nothing`;

    // Store settings
    const settings: Record<string, unknown> = {
      delivery: { inside_dhaka: 120, outside_dhaka: 180, express_inside_dhaka: 300, express_available_outside: false, pickup_available: true, free_over: 25000 },
      loyalty: {
        points_per_100_bdt: 1, bdt_per_point: 1, birthday_bonus: 200,
        tiers: [
          { code: "classic", name: "Classic", min_spend: 0, multiplier: 1, perks: ["Reward points on every purchase", "Birthday bonus points"] },
          { code: "gold", name: "Gold", min_spend: 50000, multiplier: 1.25, perks: ["1.25× points", "Early access to selected launches"] },
          { code: "platinum", name: "Platinum", min_spend: 150000, multiplier: 1.5, perks: ["1.5× points", "Complimentary blouse tailoring consultation", "Early access"] },
          { code: "elite", name: "Elite", min_spend: 350000, multiplier: 2, perks: ["2× points", "Private styling appointments", "First look at limited editions"] },
        ],
      },
      contact: { phone: "+880 1700-000000", email: "hello@asmecouture.com", whatsapp: "8801700000000", address: "Gulshan Avenue, Dhaka 1212 (update in Admin → Settings)", hours: "Sat–Thu, 11am–8pm" },
      hero: { eyebrow: "The Festive Edit · 2026", headline: "Elegance Woven in Every Thread.", subhead: "Discover timeless sarees crafted with artistry, tradition, and modern elegance.", cta_primary: { label: "Explore Collections", href: "/collections" }, cta_secondary: { label: "Discover Our Story", href: "/about" } },
      announcement: { enabled: true, text: "Complimentary delivery inside Dhaka on orders over ৳25,000" },
      about: {
        intro: "ASMÉ COUTURE is a saree house founded on a simple belief: that the saree is not a costume of the past but a living art — one that deserves to be chosen with care, worn with confidence, and kept for generations.",
        philosophy: "We curate weaves for their hand, drape and finish, and we tell you plainly what each piece is made of. Where a saree is woven in a particular regional style, we say ‘style’ unless we can document its origin.",
        craft: "Every saree passes through our atelier for inspection before it reaches you: we check the fall, the edges, the zari and the colour against our photography.",
        values: ["Honest descriptions", "Craft over trend", "Pieces made to last", "Service that feels personal"],
      },
      social: { instagram: "", facebook: "", youtube: "" },
      returns: { window_days: 7, policy: "Unworn sarees with tags intact may be returned within 7 days of delivery. Custom and altered pieces are final sale." },
    };
    for (const [k, v] of Object.entries(settings))
      await tx`insert into store_settings (key, value) values (${k}, ${tx.json(v as never)}) on conflict (key) do nothing`;

    // Journal
    const posts = [
      { slug: "how-to-care-for-silk-sarees", section: "care", title: "How to Care for Your Silk Saree", excerpt: "Simple habits that keep zari bright and silk supple for decades.", body: "Silk is strong but it remembers everything — sunlight, moisture and sharp creases.\n\n## Storing\n\nFold your saree in a soft muslin or cotton cloth rather than plastic, which traps moisture. Refold along different lines every few months so creases do not weaken the fibre.\n\n## Cleaning\n\nDry clean silks and anything with zari. Treat spills by blotting, never rubbing.\n\n## Wearing\n\nSpray perfume before you drape, not after, and let the saree air for an hour before folding it away." },
      { slug: "five-ways-to-drape-a-jamdani", section: "journal", title: "Five Ways to Style a Jamdani", excerpt: "From the classic Bengali drape to a modern belted look.", body: "Jamdani's light hand makes it unusually versatile.\n\n## The classic\n\nOpen pallu, pleats tucked to the left, a simple bindi.\n\n## The office drape\n\nPin the pallu in narrow pleats and pair with a high-neck blouse.\n\n## The evening\n\nA metallic blouse and statement earrings let the motifs speak." },
      { slug: "choosing-your-bridal-saree", section: "bridal", title: "Choosing Your Bridal Saree: A Gentle Guide", excerpt: "Benarasi or Katan? Red or something unexpected? Start here.", body: "Begin six months ahead if you can — especially if you want a custom piece.\n\n## Weight matters\n\nA heavy Benarasi photographs beautifully but you will wear it for hours. Try it on and walk.\n\n## Colour\n\nTraditional reds and maroons are timeless; emerald, gold and blush are beautiful modern choices.\n\n## Book a consultation\n\nOur stylists can pull pieces for you in the boutique or over video call." },
    ];
    for (const p of posts)
      await tx`insert into blog_posts (slug, section, title, excerpt, body, cover_url, status, published_at)
        values (${p.slug}, ${p.section}, ${p.title}, ${p.excerpt}, ${p.body}, ${"/art/site/weaving.svg"}, 'published', now())
        on conflict (slug) do nothing`;

    // Admin
    const email = process.env.SEED_ADMIN_EMAIL, password = process.env.SEED_ADMIN_PASSWORD;
    if (email && password) {
      const hash = await bcrypt.hash(password, 12);
      const [u] = await tx`insert into users (email, password_hash, role, email_verified_at) values (${email}, ${hash}, 'admin', now())
        on conflict (email) do nothing returning id`;
      if (u) await tx`insert into profiles (user_id, full_name) values (${u.id}, 'Store Admin')`;
    }
  });
  console.log("✓ seed complete");
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
