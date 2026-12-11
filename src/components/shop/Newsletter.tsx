"use client";
import { useActionState, useId } from "react";
import { newsletterAction } from "@/app/actions/forms";
import { Submit } from "./FormBits";

export function Newsletter({ dark = false }: { dark?: boolean }) {
  const [state, action] = useActionState(newsletterAction, undefined);
  const id = useId();
  return (
    <form action={action} className="w-full">
      <div className={`flex border-b ${dark ? "border-ivory/40" : "border-burgundy/30"}`}>
        <label htmlFor={id} className="sr-only">Email address</label>
        <input id={id} name="email" type="email" required placeholder="Your email address" className={`flex-1 bg-transparent py-3 outline-none ${dark ? "text-ivory placeholder:text-ivory/50" : "placeholder:text-espresso-soft/60"}`} />
        <Submit className={`text-[11px] uppercase tracking-[0.22em] ${dark ? "text-gold-light" : "text-burgundy"}`} pendingText="…">Subscribe</Submit>
      </div>
      <p aria-live="polite" className={`mt-2 min-h-5 text-xs ${dark ? "text-gold-light" : "text-burgundy"}`}>{state?.message ?? state?.error}</p>
    </form>
  );
}
