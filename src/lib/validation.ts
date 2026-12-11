import { z } from "zod";

export const phoneBD = z.string().trim().transform((s) => s.replace(/[\s-]/g, "")).pipe(z.string().regex(/^(\+?880)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number (e.g. 01712345678)"));
export const email = z.string().trim().toLowerCase().email("Enter a valid email").max(200);
export const password = z.string().min(8, "Use at least 8 characters").max(128).regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number");
export const name = z.string().trim().min(2, "Please enter your name").max(120);

export type ActionState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> } | undefined;

export function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[i.path.join(".")] ??= i.message;
  return out;
}
export function safeNext(n: FormDataEntryValue | string | null | undefined, fallback = "/account") {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}
