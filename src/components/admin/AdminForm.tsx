"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/validation";

function Btn({ label, className }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className ?? "rounded bg-burgundy px-5 py-2.5 text-sm text-ivory hover:bg-burgundy-deep disabled:opacity-50"}>{pending ? "Saving…" : label}</button>;
}
/** Wraps any server action with pending state + error/success summary. Inputs are passed as children. */
export function AdminForm({ action, children, submit = "Save", className = "space-y-4", btnClass }: { action: (s: ActionState, f: FormData) => Promise<ActionState>; children: React.ReactNode; submit?: string; className?: string; btnClass?: string }) {
  const [state, act] = useActionState(action, undefined);
  const errs = state?.fieldErrors ? Object.entries(state.fieldErrors) : [];
  return (
    <form action={act} className={className}>
      {children}
      {(state?.error || errs.length > 0) && (
        <div role="alert" className="rounded border border-burgundy/30 bg-burgundy/5 p-3 text-sm text-burgundy">
          {state?.error && <p>{state.error}</p>}
          {errs.length > 0 && <ul className="list-disc pl-5">{errs.map(([k, v]) => <li key={k}><b>{k.replace(/_/g, " ")}</b>: {v}</li>)}</ul>}
        </div>
      )}
      {state?.ok && state.message && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">{state.message}</p>}
      <Btn label={submit} className={btnClass} />
    </form>
  );
}
export function ConfirmButton({ action, label, confirmText, className }: { action: () => Promise<void>; label: string; confirmText: string; className?: string }) {
  return <form action={async () => { await action(); }} onSubmit={(e) => { if (!window.confirm(confirmText)) e.preventDefault(); }}><button className={className ?? "text-sm text-burgundy underline"}>{label}</button></form>;
}
