"use client";
import { useActionState, useState } from "react";
import { saveAddressAction, deleteAddressAction, updateProfileAction, changePasswordAction, markNotificationsReadAction } from "@/app/actions/account";
import { Field, FormMessage, Submit } from "./FormBits";
import { BD_DISTRICTS } from "@/lib/format";

type Addr = { id: string; label: string; full_name: string; phone: string; district: string; area: string; address_line: string; is_default: boolean };
export function AddressBook({ addresses }: { addresses: Addr[] }) {
  const [edit, setEdit] = useState<Addr | "new" | null>(null);
  const [state, action] = useActionState(async (p: any, fd: FormData) => { const r = await saveAddressAction(p, fd); if (r?.ok) setEdit(null); return r; }, undefined);
  const a = edit && edit !== "new" ? edit : null;
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((x) => (
          <div key={x.id} className="card p-6 text-sm"><p className="eyebrow">{x.label}{x.is_default && " · Default"}</p><p className="mt-2">{x.full_name}<br />{x.address_line}<br />{x.area}, {x.district}<br />{x.phone}</p>
            <div className="mt-4 flex gap-4 text-xs uppercase tracking-widest"><button onClick={() => setEdit(x)} className="underline">Edit</button><button onClick={() => deleteAddressAction(x.id)} className="underline">Delete</button></div></div>
        ))}
      </div>
      {!edit && <button onClick={() => setEdit("new")} className="btn-outline mt-6">Add address</button>}
      {edit && (
        <form key={a?.id ?? "new"} action={action} className="mt-8 grid gap-4 border border-beige p-6 sm:grid-cols-2">
          <input type="hidden" name="id" value={a?.id ?? ""} />
          <Field label="Label" name="label" defaultValue={a?.label ?? "Home"} state={state} required />
          <Field label="Full name" name="full_name" defaultValue={a?.full_name} state={state} required />
          <Field label="Phone" name="phone" defaultValue={a?.phone} state={state} required />
          <div><label className="label" htmlFor="ad-d">District</label><select id="ad-d" name="district" defaultValue={a?.district ?? "Dhaka"} className="input">{BD_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
          <Field label="Area" name="area" defaultValue={a?.area} state={state} required />
          <Field label="Address" name="address_line" defaultValue={a?.address_line} state={state} required className="sm:col-span-2" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_default" defaultChecked={a?.is_default} className="accent-burgundy" />Default address</label>
          <div className="flex gap-3 sm:col-span-2"><Submit>Save address</Submit><button type="button" onClick={() => setEdit(null)} className="btn-outline">Cancel</button></div>
          <FormMessage state={state} />
        </form>
      )}
    </div>
  );
}
export function ProfileForm({ p }: { p: { full_name: string; phone: string | null; birthday: string | null; preferred_locale: string; marketing_opt_in: boolean } }) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-2">
      <Field label="Full name" name="full_name" defaultValue={p.full_name} state={state} required className="sm:col-span-2" />
      <Field label="Mobile" name="phone" defaultValue={p.phone ?? ""} state={state} />
      <Field label="Birthday (for birthday rewards)" name="birthday" type="date" defaultValue={p.birthday ?? ""} state={state} />
      <div><label className="label" htmlFor="loc">Language</label><select id="loc" name="preferred_locale" defaultValue={p.preferred_locale} className="input"><option value="en">English</option><option value="bn">বাংলা</option></select></div>
      <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" name="marketing" defaultChecked={p.marketing_opt_in} className="accent-burgundy" />Email me new collections</label>
      <div className="sm:col-span-2"><FormMessage state={state} /></div><div><Submit>Save profile</Submit></div>
    </form>
  );
}
export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="grid max-w-xl gap-4">
      <Field label="Current password" name="current" type="password" state={state} required autoComplete="current-password" />
      <Field label="New password" name="password" type="password" state={state} required autoComplete="new-password" />
      <FormMessage state={state} /><div><Submit>Update password</Submit></div>
    </form>
  );
}
export function MarkRead() { return <form action={markNotificationsReadAction}><button className="text-xs uppercase tracking-widest underline">Mark all as read</button></form>; }
