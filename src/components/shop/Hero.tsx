"use client";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { SilkCanvas } from "./SilkCanvas";

type HeroCopy = { eyebrow: string; headline: string; subhead: string; cta_primary: { label: string; href: string }; cta_secondary: { label: string; href: string } };

export function Hero({ copy, feature }: { copy: HeroCopy; feature?: { name: string; slug: string; image: string } | null }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 160]);
  const yImg = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -90]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const words = copy.headline.split(" ");
  return (
    <section ref={ref} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-burgundy-deep">
      <SilkCanvas className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-burgundy-deep/70 via-burgundy-deep/20 to-transparent" />
      <motion.div
        style={{ y: yImg }}
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8, duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute -bottom-16 right-[-8%] z-[5] h-[82%] w-[58%] opacity-60 sm:right-[-3%] sm:h-[86%] sm:w-[48%] sm:opacity-75 lg:right-[2%] lg:h-[92%] lg:w-[38%] lg:opacity-100"
        aria-hidden="true"
      >
        <img src="/art/site/hero-model.svg" alt="" className="h-full w-full object-contain object-bottom" />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 z-[6] hidden bg-gradient-to-l from-transparent via-transparent to-burgundy-deep/20 lg:block" />
      <motion.div style={{ y, opacity: fade }} className="container-x relative z-10 flex h-full flex-col justify-center pt-16">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 1 }} className="eyebrow text-gold-light">{copy.eyebrow}</motion.p>
        <h1 className="mt-6 max-w-4xl font-serif text-[clamp(3rem,8vw,7.5rem)] font-light leading-[0.95] text-ivory">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-2 align-bottom">
              <motion.span className={`inline-block ${i === words.length - 2 ? "italic text-gold-light" : ""}`} initial={reduce ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.5 + i * 0.09, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}>{w}&nbsp;</motion.span>
            </span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 1 }} className="mt-8 max-w-md text-[17px] leading-relaxed text-ivory/80">{copy.subhead}</motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 1 }} className="mt-10 flex flex-wrap gap-4">
          <Link href={copy.cta_primary.href} className="btn-gold">{copy.cta_primary.label}</Link>
          <Link href={copy.cta_secondary.href} className="btn-ghost-light">{copy.cta_secondary.label}</Link>
        </motion.div>
      </motion.div>
      {feature && (
        <motion.div style={{ y: yImg }} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-[12%] right-[6%] z-10 hidden w-[24vw] max-w-[360px] lg:block">
          <Link href={`/product/${feature.slug}`} className="group block">
            <div className="overflow-hidden border border-gold/30 p-2 backdrop-blur-sm"><img src={feature.image} alt={feature.name} className="aspect-[4/5] w-full object-cover transition duration-[1.6s] ease-silk group-hover:scale-105" /></div>
            <p className="mt-3 text-right text-[11px] uppercase tracking-[0.25em] text-gold-light">Signature · {feature.name} →</p>
          </Link>
        </motion.div>
      )}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }} className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-center text-[10px] uppercase tracking-[0.4em] text-ivory/60">
        Scroll<motion.span className="mx-auto mt-3 block h-10 w-px bg-gold-light/60" animate={reduce ? {} : { scaleY: [0, 1, 0], originY: [0, 0, 1] }} transition={{ repeat: Infinity, duration: 2.2 }} />
      </motion.div>
    </section>
  );
}
