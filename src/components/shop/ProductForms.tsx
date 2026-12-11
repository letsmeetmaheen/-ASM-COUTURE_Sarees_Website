"use client";
import { useActionState, useState } from "react";
import { reviewAction, supportAction } from "@/app/actions/forms";
import { Field, FormMessage, Submit } from "./FormBits";

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action] = useActionState(reviewAction, undefined);
  const [rating, setRating] = useState(5);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="product_id" value={productId} /><input type="hidden" name="rating" value={rating} />
      <div role="radiogroup" aria-label="Rating" className="flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className={n <= rating ? "text-gold" : "text-beige-dark"}>★</button>)}</div>
      <Field label="Title (optional)" name="title" state={state} maxLength={120} />
      <div><label htmlFor="rbody" className="label">Your review</label><textarea id="rbody" name="body" rows={4} className="input" required minLength={10} maxLength={2000} />{state?.fieldErrors?.body && <p className="field-error">{state.fieldErrors.body}</p>}</div>
      <FormMessage state={state} />
      <Submit>Submit review</Submit>
    </form>
  );
}

export function AskForm({ productId, productName, defaults }: { productId: string; productName: string; defaults?: { name?: string; email?: string } }) {
  const [state, action] = useActionState(supportAction, undefined);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="product_id" value={productId} /><input type="hidden" name="subject" value={`Question about ${productName}`} />
      <Field label="Name" name="full_name" state={state} defaultValue={defaults?.name} required autoComplete="name" />
      <Field label="Email" name="email" type="email" state={state} defaultValue={defaults?.email} required autoComplete="email" />
      <Field label="Phone (optional)" name="phone" state={state} className="sm:col-span-2" autoComplete="tel" />
      <div className="sm:col-span-2"><label htmlFor="amsg" className="label">Your question</label><textarea id="amsg" name="message" rows={4} className="input" required placeholder="Blouse sizing, drape, availability in another colour…" />{state?.fieldErrors?.message && <p className="field-error">{state.fieldErrors.message}</p>}</div>
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div><Submit>Send question</Submit></div>
    </form>
  );
}
