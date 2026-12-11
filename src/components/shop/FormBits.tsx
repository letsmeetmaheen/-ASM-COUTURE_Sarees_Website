"use client";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/validation";

export function Submit({ children, className = "btn-primary", pendingText = "Please wait…" }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className} aria-busy={pending}>{pending ? pendingText : children}</button>;
}
export function Field({ label, name, state, className = "", ...rest }: { label: string; name: string; state?: ActionState } & React.InputHTMLAttributes<HTMLInputElement>) {
  const err = state?.fieldErrors?.[name];
  return (
    <div className={className}>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} className="input" aria-invalid={!!err} aria-describedby={err ? `${name}-err` : undefined} {...rest} />
      {err && <p id={`${name}-err`} className="field-error">{err}</p>}
    </div>
  );
}
export function FormMessage({ state }: { state?: ActionState }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">{state.error}</p>;
  if (state.ok && state.message) return <p role="status" className="border-l-2 border-gold bg-gold/10 px-4 py-3 text-sm text-espresso">{state.message}</p>;
  return null;
}
