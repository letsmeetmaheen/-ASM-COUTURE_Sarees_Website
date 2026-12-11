"use client";
import { useActionState, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { customDesignAction } from "@/app/actions/forms";
import { sareeSVG, svgDataUri, type Motif, type BorderStyle, type View } from "@/lib/textile-art";
import { Field, FormMessage, Submit } from "./FormBits";

const FABRICS = [["Jamdani (cotton–silk)", "buti"], ["Benarasi silk", "brocade"], ["Katan silk", "jaal"], ["Rajshahi silk", "paisley"], ["Organza", "sheer"], ["Georgette", "paisley"], ["Muslin", "sheer"], ["Handloom cotton", "check"], ["Tangail cotton", "stripe"]] as const;
const COLORS = [["Bridal Red", "#9E1B32"], ["Maroon", "#5B1A2B"], ["Rani Pink", "#B0185E"], ["Blush", "#E8C4C0"], ["Ivory", "#F4EDE1"], ["Champagne", "#E3CFA4"], ["Mustard", "#C9922A"], ["Emerald", "#1F5A4A"], ["Teal", "#1F6E6E"], ["Navy", "#2E3B55"], ["Lilac", "#CDB8D9"], ["Black", "#1A1414"]] as const;
const ACCENTS = [["Antique gold zari", "#C9A66B"], ["Silver zari", "#D9D9D9"], ["Rose gold", "#B76E79"], ["Tone on tone", ""], ["Contrast maroon", "#5B1A2B"]] as const;
const BORDERS: [string, BorderStyle][] = [["Temple", "temple"], ["Zari band", "zari"], ["Floral", "floral"], ["Minimal edge", "none"]];
const MOTIFS: [string, Motif][] = [["Buti (scattered)", "buti"], ["Jaal (lattice)", "jaal"], ["Paisley", "paisley"], ["Brocade", "brocade"], ["Stripes", "stripe"], ["Checks", "check"], ["Plain sheen", "sheer"]];
const PALLUS = [["Classic dense motif", "classic"], ["Striped pallu", "striped"], ["Minimal pallu", "minimal"]] as const;
const BLOUSES = ["Matching unstitched piece", "Contrast unstitched piece", "Stitched — classic round neck", "Stitched — boat neck", "Stitched — high neck, full sleeve", "Discuss with stylist"];
const OCCASIONS = ["Bridal", "Holud / Mehendi", "Reception", "Wedding guest", "Eid", "Pohela Boishakh", "Evening", "Everyday"];

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [string, T])[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset><legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">{options.map(([l, v]) => <button type="button" key={l} aria-pressed={value === v} onClick={() => onChange(v)} className={`border px-3 py-2 text-[13px] transition ${value === v ? "border-burgundy bg-burgundy text-ivory" : "border-beige-dark hover:border-gold"}`}>{l}</button>)}</div>
    </fieldset>
  );
}

export function Designer({ defaults }: { defaults?: { name?: string; email?: string; phone?: string | null } }) {
  const [fabric, setFabric] = useState<string>(FABRICS[0][0]);
  const [color, setColor] = useState<string>(COLORS[0][0]);
  const [accent, setAccent] = useState<string>(ACCENTS[0][0]);
  const [motif, setMotif] = useState<Motif>("buti");
  const [border, setBorder] = useState<BorderStyle>("temple");
  const [pallu, setPallu] = useState<"classic" | "striped" | "minimal">("classic");
  const [view, setView] = useState<View>("drape");
  const [state, action] = useActionState(customDesignAction, undefined);
  const hex = COLORS.find((c) => c[0] === color)![1];
  const acc = ACCENTS.find((a) => a[0] === accent)![1] || (parseInt(hex.slice(1, 3), 16) > 160 ? "#A8834A" : "#E3CFA4");
  const svg = useMemo(() => svgDataUri(sareeSVG({ body: hex, accent: acc, motif, border, pallu, view, tag: false })), [hex, acc, motif, border, pallu, view]);

  if (state?.ok) return <div className="mx-auto max-w-xl py-16 text-center"><p className="eyebrow">Received</p><h2 className="mt-3 text-5xl text-burgundy">Your design is with our atelier.</h2><p className="mt-6">{state.message}</p></div>;
  return (
    <form action={action} encType="multipart/form-data" className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <div className="lg:sticky lg:top-28">
          <motion.div key={svg.length + view} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="aspect-[4/5] overflow-hidden bg-beige"><img src={svg} alt={`Preview: ${color} ${fabric} with ${border} border`} className="h-full w-full object-cover" /></motion.div>
          <div className="mt-3 flex gap-2" role="tablist" aria-label="Preview view">{(["drape", "border", "pallu", "detail"] as View[]).map((v) => <button type="button" role="tab" aria-selected={view === v} key={v} onClick={() => setView(v)} className={`flex-1 border py-2 text-[11px] uppercase tracking-widest ${view === v ? "border-burgundy text-burgundy" : "border-beige-dark"}`}>{v === "detail" ? "Weave" : v}</button>)}</div>
          <p className="mt-3 text-xs text-espresso-soft">An illustrative preview — our designers will refine motifs, scale and colour with you before weaving.</p>
        </div>
      </div>
      <div className="space-y-8 lg:col-span-6">
        <Chips label="Fabric" options={FABRICS.map(([l]) => [l, l] as const)} value={fabric} onChange={(v) => { setFabric(v); setMotif(FABRICS.find((f) => f[0] === v)![1] as Motif); }} />
        <fieldset><legend className="label">Saree colour — {color}</legend><div className="flex flex-wrap gap-2.5">{COLORS.map(([l, h]) => <button type="button" key={l} title={l} aria-label={l} aria-pressed={color === l} onClick={() => setColor(l)} className={`h-9 w-9 rounded-full border ${color === l ? "ring-2 ring-gold ring-offset-2" : "border-beige-dark"}`} style={{ background: h }} />)}</div></fieldset>
        <Chips label="Embroidery / zari" options={ACCENTS.map(([l]) => [l, l] as const)} value={accent} onChange={setAccent} />
        <Chips label="Motif" options={MOTIFS} value={motif} onChange={setMotif} />
        <Chips label="Border style" options={BORDERS} value={border} onChange={setBorder} />
        <Chips label="Pallu design" options={PALLUS} value={pallu} onChange={setPallu} />
        <input type="hidden" name="fabric" value={fabric} /><input type="hidden" name="base_color" value={`${color} (${hex})`} /><input type="hidden" name="embroidery" value={`${accent}; motif: ${MOTIFS.find((m) => m[1] === motif)?.[0]}`} />
        <input type="hidden" name="border_style" value={BORDERS.find((b) => b[1] === border)![0]} /><input type="hidden" name="pallu_design" value={PALLUS.find((p) => p[1] === pallu)![0]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="blouse">Blouse</label><select id="blouse" name="blouse_design" className="input">{BLOUSES.map((b) => <option key={b}>{b}</option>)}</select></div>
          <div><label className="label" htmlFor="occ">Occasion</label><select id="occ" name="occasion" className="input">{OCCASIONS.map((b) => <option key={b}>{b}</option>)}</select></div>
          <Field label="Budget from (৳)" name="budget_min" type="number" min={0} step={1000} state={state} placeholder="25000" />
          <Field label="Budget up to (৳)" name="budget_max" type="number" min={0} step={1000} state={state} placeholder="60000" />
          <Field label="Needed by" name="needed_by" type="date" state={state} />
          <div><label className="label" htmlFor="refs">Reference images (up to 4)</label><input id="refs" name="references" type="file" accept="image/jpeg,image/png,image/webp" multiple className="text-sm" />{state?.fieldErrors?.references && <p className="field-error">{state.fieldErrors.references}</p>}</div>
        </div>
        <div><label className="label" htmlFor="ins">Special instructions</label><textarea id="ins" name="instructions" rows={4} maxLength={3000} className="input" placeholder="Motif ideas, a family heirloom you'd like echoed, blouse measurements…" /></div>
        <div className="grid gap-4 border-t border-beige pt-8 sm:grid-cols-2">
          <Field label="Your name" name="full_name" defaultValue={defaults?.name} state={state} required />
          <Field label="Mobile" name="phone" defaultValue={defaults?.phone ?? ""} state={state} required placeholder="01XXXXXXXXX" />
          <Field label="Email" name="email" type="email" defaultValue={defaults?.email} state={state} required className="sm:col-span-2" />
        </div>
        <FormMessage state={state} />
        {state?.fieldErrors && Object.keys(state.fieldErrors).length > 0 && <p className="field-error">Please check the highlighted fields.</p>}
        <Submit className="btn-primary w-full" pendingText="Sending to the atelier…">Send my design to the atelier</Submit>
      </div>
    </form>
  );
}
