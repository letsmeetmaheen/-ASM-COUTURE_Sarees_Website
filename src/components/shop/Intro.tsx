"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/** Logo entrance shown once per browser session. */
export function Intro() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem("asme-intro") === "1"; sessionStorage.setItem("asme-intro", "1"); } catch {}
    if (seen || reduce) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, [reduce]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[200] flex items-center justify-center bg-burgundy-deep" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }} onClick={() => setShow(false)}>
          <div className="text-center text-ivory">
            <motion.svg width="64" height="64" viewBox="0 0 64 64" className="mx-auto mb-6" initial="h" animate="v">
              {["M12 32 L32 10 L52 32 L32 54 Z", "M20 32 L32 18 L44 32 L32 46 Z"].map((d, i) => (
                <motion.path key={d} d={d} fill="none" stroke="#C9A66B" strokeWidth="1.2" variants={{ h: { pathLength: 0 }, v: { pathLength: 1 } }} transition={{ duration: 1.2, delay: i * 0.25, ease: "easeInOut" }} />
              ))}
            </motion.svg>
            <motion.p className="font-serif text-5xl tracking-[0.4em]" initial={{ opacity: 0, letterSpacing: "0.8em" }} animate={{ opacity: 1, letterSpacing: "0.4em" }} transition={{ duration: 1.4, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}>ASMÉ</motion.p>
            <motion.p className="mt-3 text-[10px] tracking-[0.7em] text-gold-light" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>COUTURE</motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
