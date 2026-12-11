"use client";
import { motion, useReducedMotion } from "framer-motion";

export function Reveal({ children, delay = 0, y = 28, className = "" }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>
  );
}
export function RevealImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <motion.img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover"
        initial={reduce ? false : { scale: 1.18, opacity: 0.2 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }} />
      {!reduce && <motion.div className="absolute inset-0 origin-top bg-ivory" initial={{ scaleY: 1 }} whileInView={{ scaleY: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }} />}
    </div>
  );
}
