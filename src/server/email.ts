import "server-only";
/** Sends transactional email via Resend if configured; otherwise logs (development). */
export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email:dev] to=${to} subject="${subject}"\n${html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 2000)}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  if (!res.ok) console.error("[email] send failed", res.status, await res.text());
}
export function emailLayout(title: string, body: string) {
  return `<div style="background:#FAF6EF;padding:32px;font-family:Georgia,serif;color:#3B2A22">
  <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #E9DFD0;padding:32px">
  <div style="letter-spacing:6px;color:#5B1A2B;font-size:22px;text-align:center">ASMÉ</div>
  <div style="letter-spacing:6px;color:#A8834A;font-size:10px;text-align:center;margin-bottom:24px">COUTURE</div>
  <h1 style="font-weight:normal;font-size:22px;color:#5B1A2B">${title}</h1>${body}
  <p style="font-size:12px;color:#5C463B;margin-top:32px">ASMÉ COUTURE · The Art of Elegance.</p></div></div>`;
}
