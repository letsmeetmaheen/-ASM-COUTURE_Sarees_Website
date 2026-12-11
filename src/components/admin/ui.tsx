import Link from "next/link";
export const inputCls = "w-full rounded border border-beige-dark bg-white px-3 py-2 text-sm outline-none focus:border-gold focus:ring-1 focus:ring-gold/40";
export function F({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-espresso-soft">{label}</span>{children}</label>;
}
export function In(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Ta(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Sel(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Card({ title, children, actions, className = "" }: { title?: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-beige bg-white p-5 ${className}`}>{(title || actions) && <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-xl text-burgundy">{title}</h2>{actions}</div>}{children}</section>;
}
export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-serif text-4xl text-burgundy">{title}</h1>{sub && <p className="mt-1 text-sm text-espresso-soft">{sub}</p>}</div>{actions}</div>;
}
const TONES: Record<string, string> = { pending: "bg-amber-100 text-amber-800", unpaid: "bg-amber-100 text-amber-800", new: "bg-amber-100 text-amber-800", requested: "bg-amber-100 text-amber-800", open: "bg-amber-100 text-amber-800", confirmed: "bg-sky-100 text-sky-800", processing: "bg-sky-100 text-sky-800", reviewing: "bg-sky-100 text-sky-800", quoted: "bg-violet-100 text-violet-800", shipped: "bg-indigo-100 text-indigo-800", in_production: "bg-indigo-100 text-indigo-800", delivered: "bg-emerald-100 text-emerald-800", paid: "bg-emerald-100 text-emerald-800", completed: "bg-emerald-100 text-emerald-800", approved: "bg-emerald-100 text-emerald-800", accepted: "bg-emerald-100 text-emerald-800", published: "bg-emerald-100 text-emerald-800", replied: "bg-emerald-100 text-emerald-800", active: "bg-emerald-100 text-emerald-800", cancelled: "bg-stone-200 text-stone-700", failed: "bg-rose-100 text-rose-800", rejected: "bg-rose-100 text-rose-800", declined: "bg-rose-100 text-rose-800", returned: "bg-rose-100 text-rose-800", return_requested: "bg-rose-100 text-rose-800", refunded: "bg-stone-200 text-stone-700", draft: "bg-stone-200 text-stone-700", archived: "bg-stone-200 text-stone-700", closed: "bg-stone-200 text-stone-700" };
export function Pill({ v }: { v: string }) { return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${TONES[v] ?? "bg-beige text-espresso"}`}>{v.replace(/_/g, " ")}</span>; }
export function Stat({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: string; href?: string }) {
  const body = <><p className="text-[11px] uppercase tracking-wider text-espresso-soft">{label}</p><p className="mt-1 font-serif text-3xl text-burgundy">{value}</p>{hint && <p className="text-xs text-espresso-soft">{hint}</p>}</>;
  return href ? <Link href={href} className="block rounded-lg border border-beige bg-white p-4 hover:border-gold">{body}</Link> : <div className="rounded-lg border border-beige bg-white p-4">{body}</div>;
}
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return <div className="overflow-x-auto rounded-lg border border-beige bg-white"><table className="w-full text-left text-sm"><thead className="border-b border-beige bg-ivory-warm text-[11px] uppercase tracking-wider text-espresso-soft"><tr>{head.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-beige">{children}</tbody></table></div>;
}
export function SearchBar({ q, extra }: { q?: string; extra?: React.ReactNode }) {
  return <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="Search…" className={`${inputCls} max-w-xs`} />{extra}<button className="rounded border border-burgundy px-4 text-sm text-burgundy">Filter</button></form>;
}
