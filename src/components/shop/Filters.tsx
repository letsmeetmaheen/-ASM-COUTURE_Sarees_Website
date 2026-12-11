"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { IconClose } from "@/components/icons";

type Opt = { value: string; label: string; swatch?: string };
export function Filters({ groups, hidden = [] }: { groups: { name: string; label: string; options: Opt[] }[]; hidden?: string[] }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v); else n.delete(k);
    n.delete("page");
    router.push(`${path}?${n.toString()}`, { scroll: false });
  };
  const active = groups.flatMap((g) => (sp.get(g.name) ? [{ k: g.name, label: g.options.find((o) => o.value === sp.get(g.name))?.label ?? sp.get(g.name)! }] : []));
  const priceActive = sp.get("min") || sp.get("max");
  const body = (
    <div className="space-y-8">
      {groups.filter((g) => !hidden.includes(g.name)).map((g) => (
        <fieldset key={g.name}>
          <legend className="eyebrow mb-3">{g.label}</legend>
          <div className={g.options.some((o) => o.swatch) ? "flex flex-wrap gap-2" : "space-y-1.5"}>
            {g.options.map((o) => {
              const on = sp.get(g.name) === o.value;
              return o.swatch ? (
                <button key={o.value} title={o.label} aria-label={o.label} aria-pressed={on} onClick={() => set(g.name, on ? null : o.value)}
                  className={`h-7 w-7 rounded-full border transition ${on ? "ring-2 ring-gold ring-offset-2" : "border-beige-dark"}`} style={{ background: o.swatch }} />
              ) : (
                <button key={o.value} aria-pressed={on} onClick={() => set(g.name, on ? null : o.value)} className={`block text-left text-[15px] transition ${on ? "text-burgundy underline underline-offset-4" : "text-espresso-soft hover:text-burgundy"}`}>{o.label}</button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <fieldset>
        <legend className="eyebrow mb-3">Price (৳)</legend>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const n = new URLSearchParams(sp.toString()); for (const k of ["min", "max"]) { const v = String(f.get(k) ?? ""); if (v) n.set(k, v); else n.delete(k); } n.delete("page"); router.push(`${path}?${n}`, { scroll: false }); }}>
          <input name="min" type="number" min={0} step={500} defaultValue={sp.get("min") ?? ""} placeholder="Min" aria-label="Minimum price" className="input px-2 py-2 text-sm" />
          <span>–</span>
          <input name="max" type="number" min={0} step={500} defaultValue={sp.get("max") ?? ""} placeholder="Max" aria-label="Maximum price" className="input px-2 py-2 text-sm" />
          <button className="border border-burgundy px-3 py-2 text-xs text-burgundy">Go</button>
        </form>
      </fieldset>
      <label className="flex items-center gap-3 text-[15px]">
        <input type="checkbox" checked={sp.get("availability") === "in_stock"} onChange={(e) => set("availability", e.target.checked ? "in_stock" : null)} className="h-4 w-4 accent-burgundy" /> In stock only
      </label>
    </div>
  );
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className="btn-outline px-4 py-2 lg:hidden" onClick={() => setOpen(true)}>Filters</button>
        {active.map((a) => <button key={a.k} onClick={() => set(a.k, null)} className="flex items-center gap-1 bg-beige px-3 py-1.5 text-xs">{a.label}<IconClose width={12} /></button>)}
        {priceActive && <button onClick={() => { const n = new URLSearchParams(sp.toString()); n.delete("min"); n.delete("max"); router.push(`${path}?${n}`); }} className="flex items-center gap-1 bg-beige px-3 py-1.5 text-xs">৳{sp.get("min") ?? 0}–{sp.get("max") ?? "∞"}<IconClose width={12} /></button>}
        {(active.length > 0 || priceActive) && <button onClick={() => router.push(path)} className="text-xs underline">Clear all</button>}
      </div>
      <aside className="hidden lg:block" aria-label="Filters">{body}</aside>
      {open && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-ivory p-6 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="mb-8 flex items-center justify-between"><p className="font-serif text-3xl text-burgundy">Filters</p><button onClick={() => setOpen(false)} aria-label="Close filters"><IconClose /></button></div>
          {body}
          <button className="btn-primary mt-10 w-full" onClick={() => setOpen(false)}>Show results</button>
        </div>
      )}
    </>
  );
}

export function SortSelect() {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-espresso-soft">Sort</span>
      <select value={sp.get("sort") ?? "featured"} onChange={(e) => { const n = new URLSearchParams(sp.toString()); n.set("sort", e.target.value); n.delete("page"); router.push(`${path}?${n}`, { scroll: false }); }} className="border-b border-beige-dark bg-transparent py-1 outline-none">
        <option value="featured">Featured</option><option value="newest">Newest</option><option value="bestselling">Bestselling</option>
        <option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
      </select>
    </label>
  );
}
