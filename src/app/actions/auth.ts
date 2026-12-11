"use server";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { sql } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword, hashToken, clientIp } from "@/server/auth";
import { mergeGuestCart } from "@/server/cart";
import { rateLimit } from "@/server/rate-limit";
import { sendEmail, emailLayout } from "@/server/email";
import { email, password, name, phoneBD, fieldErrors, safeNext, type ActionState } from "@/lib/validation";

const DUMMY_HASH = "$2b$12$lsfN4OnfiNwnkxR8bW5NUeH4W12G5U3QclJM3XJtFlauTRvthF.AC";

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await rateLimit(`register:${await clientIp()}`, 5, 600))) return { error: "Too many attempts. Please wait a few minutes." };
  const parsed = z.object({ full_name: name, email, phone: phoneBD.optional().or(z.literal("")), password, marketing: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const hash = await hashPassword(d.password);
  const userId = await sql.begin(async (tx) => {
    const [u] = await tx<{ id: string }[]>`insert into users (email, password_hash) values (${d.email}, ${hash}) on conflict (email) do nothing returning id`;
    if (!u) return null;
    await tx`insert into profiles (user_id, full_name, phone, marketing_opt_in) values (${u.id}, ${d.full_name}, ${d.phone || null}, ${d.marketing === "on"})`;
    await tx`insert into notifications (user_id, title, body, link) values (${u.id}, 'Welcome to ASMÉ Privilege', 'You are a Classic member — earn points on every purchase.', '/account/privilege')`;
    if (d.marketing === "on") await tx`insert into newsletter_subscribers (email) values (${d.email}) on conflict (email) do update set status = 'subscribed'`;
    return u.id;
  });
  if (!userId) return { fieldErrors: { email: "An account with this email already exists. Try signing in." } };
  await createSession(userId);
  await mergeGuestCart(userId);
  redirect(safeNext(fd.get("next")));
}

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password") }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 20, 900)) || !(await rateLimit(`login:${parsed.data.email}`, 8, 900)))
    return { error: "Too many sign-in attempts. Please wait 15 minutes or reset your password." };
  const [u] = await sql<{ id: string; password_hash: string; is_active: boolean; role: string }[]>`select id, password_hash, is_active, role from users where email = ${parsed.data.email}`;
  const valid = await verifyPassword(parsed.data.password, u?.password_hash ?? DUMMY_HASH);
  if (!u || !valid || !u.is_active) return { error: "Email or password is incorrect." };
  await createSession(u.id);
  await mergeGuestCart(u.id);
  const fallback = u.role === "admin" || u.role === "staff" ? "/admin" : "/account";
  redirect(safeNext(fd.get("next"), fallback));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = email.safeParse(fd.get("email"));
  if (!parsed.success) return { fieldErrors: { email: "Enter a valid email" } };
  if (!(await rateLimit(`forgot:${await clientIp()}`, 5, 900))) return { error: "Too many requests. Please try again later." };
  const [u] = await sql<{ id: string }[]>`select id from users where email = ${parsed.data} and is_active`;
  if (u) {
    const token = randomBytes(32).toString("base64url");
    await sql`insert into password_reset_tokens (token_hash, user_id, expires_at) values (${hashToken(token)}, ${u.id}, now() + interval '1 hour')`;
    const link = `${process.env.NEXT_PUBLIC_SITE_URL}/account/reset-password?token=${token}`;
    await sendEmail(parsed.data, "Reset your ASMÉ COUTURE password", emailLayout("Reset your password", `<p>Use the link below within one hour to choose a new password.</p><p><a href="${link}" style="color:#5B1A2B">${link}</a></p><p>If you didn't ask for this, you can ignore this email.</p>`));
  }
  return { ok: true, message: "If an account exists for that email, we've sent a reset link. It expires in one hour." };
}

export async function resetPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = z.object({ token: z.string().min(20), password, confirm: z.string() }).refine((d) => d.password === d.confirm, { message: "Passwords don't match", path: ["confirm"] }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const hash = await hashPassword(parsed.data.password);
  const userId = await sql.begin(async (tx) => {
    const [t] = await tx<{ user_id: string }[]>`update password_reset_tokens set used_at = now()
      where token_hash = ${hashToken(parsed.data.token)} and used_at is null and expires_at > now() returning user_id`;
    if (!t) return null;
    await tx`update users set password_hash = ${hash} where id = ${t.user_id}`;
    await tx`delete from sessions where user_id = ${t.user_id}`;
    return t.user_id;
  });
  if (!userId) return { error: "This reset link is invalid or has expired. Please request a new one." };
  await createSession(userId);
  redirect("/account?reset=1");
}
