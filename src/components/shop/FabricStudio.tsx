"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { SilkCanvas } from "./SilkCanvas";

const FABRICS = [
  { key: "katan", name: "Katan Silk", href: "/collections/katan", base: "#2E3B55", deep: "#0E1426", gold: "#E3C58E", sheen: 90, weight: 75, sheer: 10, text: "Twisted silk yarn gives a firm, sculpted body and a deep, quiet lustre. Holds pleats crisply — ideal for receptions." },
  { key: "benarasi", name: "Benarasi Brocade", href: "/collections/benarasi", base: "#8C1C3A", deep: "#2E0812", gold: "#F0D08A", sheen: 85, weight: 95, sheer: 5, text: "Dense brocade with metallic zari woven into the ground. The heaviest and most ceremonial of our weaves." },
  { key: "jamdani", name: "Jamdani", href: "/collections/dhakai-jamdani", base: "#C9B79C", deep: "#5C463B", gold: "#FFF4DC", sheen: 35, weight: 30, sheer: 65, text: "A fine, airy ground with hand-inserted motifs that seem to float. Light enough to wear through a long, warm day." },
  { key: "organza", name: "Organza", href: "/collections/organza", base: "#E8C6B8", deep: "#8C5A5F", gold: "#FFFFFF", sheen: 70, weight: 15, sheer: 85, text: "Crisp, sheer and luminous. Organza keeps its volume and catches the light — beautiful by day." },
  { key: "georgette", name: "Georgette", href: "/collections/georgette", base: "#1F6E6E", deep: "#062424", gold: "#CFE6D8", sheen: 30, weight: 40, sheer: 45, text: "A softly crinkled surface that falls in liquid folds. Easy to drape and forgiving to wear." },
];

export function FabricStudio() {
  const [i, setI] = useState(0);
  const f = FABRICS[i];
  return (
    <section className="bg-espresso py-24 text-ivory" aria-labelledby="studio-h">
      <div className="container-x grid items-center gap-14 lg:grid-cols-2">
        <div className="relative aspect-square overflow-hidden lg:aspect-[5/6]">
          <SilkCanvas key={f.key} base={f.base} deep={f.deep} gold={f.gold} className="absolute inset-0 h-full w-full" />
          <p className="absolute bottom-4 left-4 text-[10px] uppercase tracking-[0.3em] text-ivory/70">Move your cursor to light the fabric</p>
        </div>
        <div>
          <p className="eyebrow text-gold-light">Interactive Fabric Studio</p>
          <h2 id="studio-h" className="mt-4 text-5xl leading-tight sm:text-6xl">Feel the difference<br /><span className="italic text-gold-light">before you touch it.</span></h2>
          <div className="mt-10 flex flex-wrap gap-2" role="tablist" aria-label="Fabrics">
            {FABRICS.map((x, j) => (
              <button key={x.key} role="tab" aria-selected={i === j} onClick={() => setI(j)} className={`border px-4 py-2 text-[11px] uppercase tracking-[0.2em] transition ${i === j ? "border-gold bg-gold text-espresso" : "border-ivory/30 hover:border-gold"}`}>{x.name}</button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={f.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5 }} role="tabpanel">
              <p className="mt-8 max-w-lg text-[17px] leading-relaxed text-ivory/80">{f.text}</p>
              <dl className="mt-8 max-w-md space-y-4">
                {([["Lustre", f.sheen], ["Weight", f.weight], ["Transparency", f.sheer]] as const).map(([k, v]) => (
                  <div key={k}><div className="flex justify-between text-[11px] uppercase tracking-[0.2em] text-ivory/60"><dt>{k}</dt><dd>{v}%</dd></div>
                    <div className="mt-2 h-px bg-ivory/20"><motion.div className="h-px bg-gold" initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} /></div></div>
                ))}
              </dl>
              <Link href={f.href} className="btn-ghost-light mt-10">Shop {f.name}</Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
