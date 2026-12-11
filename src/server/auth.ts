import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";

export const SESSION_COOKIE = "asme_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string; email: string; role: "customer" | "staff" | "admin"; full_name: string; phone: string | null;
  loyalty_points: number; membership_tier: string; lifetime_spend: number;
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set to 32+ characters");
  return s;
}
export function hashToken(token: string) {
  return createHmac("sha256", secret()).update(token).digest("hex");
}
export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await sql`insert into sessions (id, user_id, expires_at, user_agent, ip)
    values (${hashToken(token)}, ${userId}, ${expires}, ${h.get("user-agent")?.slice(0, 300) ?? null}, ${await clientIp()})`;
  await sql`update users set last_login_at = now() where id = ${userId}`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where id = ${hashToken(token)}`;
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<SessionUser[]>`
    select u.id, u.email, u.role, p.full_name, p.phone, p.loyalty_points, p.membership_tier, p.lifetime_spend
    from sessions s join users u on u.id = s.user_id join profiles p on p.user_id = u.id
    where s.id = ${hashToken(token)} and s.expires_at > now() and u.is_active`;
  return rows[0] ?? null;
});

export async function requireUser(next = "/account") {
  const u = await getCurrentUser();
  if (!u) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireStaff() {
  const u = await getCurrentUser();
  if (!u) redirect("/account/login?next=/admin");
  if (u.role !== "admin" && u.role !== "staff") redirect("/");
  return u;
}
export async function requireAdmin() {
  const u = await requireStaff();
  if (u.role !== "admin") redirect("/admin?denied=1");
  return u;
}
