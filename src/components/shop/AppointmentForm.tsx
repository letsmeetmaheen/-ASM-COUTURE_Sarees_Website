"use client";
import { useActionState } from "react";
import { appointmentAction } from "@/app/actions/forms";
import { Field, FormMessage, Submit } from "./FormBits";
export function AppointmentForm({ defaults, type = "bridal_consultation" }: { defaults?: { name?: string; email?: string; phone?: string | null }; type?: string }) {
  const [state, action] = useActionState(appointmentAction, undefined);
  const today = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div><label className="label" htmlFor="at">Appointment</label><select id="at" name="appointment_type" defaultValue={type} className="input"><option value="bridal_consultation">Bridal consultation</option><option value="styling_session">Styling session</option><option value="custom_design">Custom design meeting</option><option value="boutique_visit">Boutique visit</option></select></div>
      <div><label className="label" htmlFor="mode">Where</label><select id="mode" name="mode" className="input"><option value="in_store">At the boutique (Dhaka)</option><option value="video_call">Video call</option></select></div>
      <Field label="Preferred date" name="preferred_date" type="date" min={today} state={state} required />
      <div><label className="label" htmlFor="slot">Time</label><select id="slot" name="preferred_slot" className="input">{["11:00–12:30", "13:00–14:30", "15:00–16:30", "17:00–18:30"].map((s) => <option key={s}>{s}</option>)}</select></div>
      <Field label="Wedding date (optional)" name="wedding_date" type="date" state={state} />
      <Field label="Your name" name="full_name" defaultValue={defaults?.name} state={state} required />
      <Field label="Mobile" name="phone" defaultValue={defaults?.phone ?? ""} state={state} required />
      <Field label="Email" name="email" type="email" defaultValue={defaults?.email} state={state} required />
      <div className="sm:col-span-2"><label className="label" htmlFor="an">Tell us about your plans</label><textarea id="an" name="notes" rows={3} className="input" placeholder="Events, colours you love, budget…" /></div>
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div><Submit>Request appointment</Submit></div>
    </form>
  );
}
