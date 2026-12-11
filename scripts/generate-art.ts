// Writes placeholder SVG artwork to public/art. Replace with real photography via the admin panel.
import { mkdirSync, writeFileSync } from "node:fs";
import { sareeSVG, type View } from "../src/lib/textile-art";
import { products, categories, collections } from "./catalog";

const out = "public/art";
for (const d of ["products", "categories", "collections", "site"]) mkdirSync(`${out}/${d}`, { recursive: true });

let seed = 1;
for (const p of products) {
  for (const v of p.variants) {
    const vslug = v.color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const views: View[] = ["drape", "border", "pallu", "detail"];
    for (const view of views) {
      writeFileSync(`${out}/products/${p.slug}--${vslug}--${view}.svg`, sareeSVG({ body: v.hex, accent: v.accent, motif: p.motif, border: p.border, view, seed: seed++, pallu: p.motif === "stripe" ? "striped" : "classic" }));
    }
  }
}
for (const c of categories) writeFileSync(`${out}/categories/${c.slug}.svg`, sareeSVG({ body: c.palette[0], accent: c.palette[2] === c.palette[0] ? c.palette[1] : c.palette[1], motif: c.motif, border: "zari", view: "drape", seed: seed++ }));
for (const c of collections) writeFileSync(`${out}/collections/${c.slug}.svg`, sareeSVG({ body: c.palette[0], accent: c.palette[1], motif: c.motif, border: "floral", view: "banner", seed: seed++ }));
writeFileSync(`${out}/site/hero.svg`, sareeSVG({ body: "#5B1A2B", accent: "#C9A66B", motif: "brocade", border: "zari", view: "banner", seed: 999, tag: false }));
writeFileSync(`${out}/site/weaving.svg`, sareeSVG({ body: "#F4EDE1", accent: "#5B1A2B", motif: "jaal", border: "temple", view: "detail", seed: 998, tag: false }));
writeFileSync(`${out}/site/bridal.svg`, sareeSVG({ body: "#8C1C3A", accent: "#C9A66B", motif: "brocade", border: "floral", view: "banner", seed: 997, tag: false }));
console.log("✓ art generated");
