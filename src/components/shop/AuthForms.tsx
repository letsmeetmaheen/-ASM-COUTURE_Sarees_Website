"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, forgotPasswordAction, resetPasswordAction } from "@/app/actions/auth";
import { Field, FormMessage, Submit } from "./FormBits";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <Field label="Password" name="password" type="password" state={state} required autoComplete="current-password" />
      <FormMessage state={state} />
      <Submit className="btn-primary w-full" pendingText="Signing in…">Sign in</Submit>
      <div className="flex justify-between text-sm"><Link className="underline" href="/account/forgot-password">Forgot password?</Link><Link className="underline" href={`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></div>
    </form>
  );
}
export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Full name" name="full_name" state={state} required autoComplete="name" />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <Field label="Mobile (optional)" name="phone" state={state} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
      <Field label="Password" name="password" type="password" state={state} required autoComplete="new-password" minLength={8} />
      <p className="-mt-3 text-xs text-espresso-soft">At least 8 characters, with a letter and a number.</p>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="marketing" className="mt-1 accent-burgundy" />Send me collection launches and member previews.</label>
      <FormMessage state={state} />
      <Submit className="btn-primary w-full" pendingText="Creating account…">Create account</Submit>
      <p className="text-center text-sm">Already a member? <Link className="underline" href="/account/login">Sign in</Link></p>
    </form>
  );
}
export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <FormMessage state={state} />
      {!state?.ok && <Submit className="btn-primary w-full">Send reset link</Submit>}
      <Link className="block text-center text-sm underline" href="/account/login">Back to sign in</Link>
    </form>
  );
}
export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" type="password" state={state} required autoComplete="new-password" />
      <Field label="Confirm password" name="confirm" type="password" state={state} required autoComplete="new-password" />
      <FormMessage state={state} />
      <Submit className="btn-primary w-full">Set new password</Submit>
    </form>
  );
}
