"use client";
import { useActionState } from "react";
import { supportAction } from "@/app/actions/forms";
import { Field, FormMessage, Submit } from "./FormBits";
export function ContactForm({ defaults }: { defaults?: { name?: string; email?: string } }) {
  const [state, action] = useActionState(supportAction, undefined);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" name="full_name" defaultValue={defaults?.name} state={state} required />
      <Field label="Email" name="email" type="email" defaultValue={defaults?.email} state={state} required />
      <Field label="Phone (optional)" name="phone" state={state} />
      <div><label className="label" htmlFor="sub">Subject</label><select id="sub" name="subject" className="input"><option>Order help</option><option>Product question</option><option>Returns & exchanges</option><option>Bridal & custom</option><option>Something else</option></select></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="msg">Message</label><textarea id="msg" name="message" rows={6} className="input" required />{state?.fieldErrors?.message && <p className="field-error">{state.fieldErrors.message}</p>}</div>
      <div className="sm:col-span-2"><FormMessage state={state} /></div><div><Submit>Send message</Submit></div>
    </form>
  );
}
