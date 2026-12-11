import { requireUser } from "@/server/auth";
import { sql } from "@/lib/db";
import { getSetting, type LoyaltySettings } from "@/server/settings";
import { bdt, dateFmt } from "@/lib/format";
export default async function Privilege() {
  const user = await requireUser("/account/privilege");
  const loyalty = await getSetting<LoyaltySettings>("loyalty");
  const tx = await sql`select points, reason, note, created_at from loyalty_transactions where user_id = ${user.id} order by created_at desc limit 30`;
  const tiers = [...loyalty.tiers].sort((a, b) => a.min_spend - b.min_spend);
  const idx = tiers.findIndex((t) => t.code === user.membership_tier);
  const next = tiers[idx + 1];
  const pct = next ? Math.min(100, (Number(user.lifetime_spend) / next.min_spend) * 100) : 100;
  return (
    <div>
      <p className="eyebrow">ASMÉ Privilege</p><h1 className="mt-2 text-5xl text-burgundy">{tiers[idx]?.name ?? "Classic"} member</h1>
      <div className="mt-8 bg-burgundy p-8 text-ivory"><p className="text-sm text-gold-light">Points balance</p><p className="font-serif text-6xl">{user.loyalty_points}</p><p className="mt-2 text-sm text-ivory/70">Lifetime spend {bdt(user.lifetime_spend)}</p>
        {next && <div className="mt-6"><div className="h-1 bg-ivory/20"><div className="h-1 bg-gold" style={{ width: `${pct}%` }} /></div><p className="mt-2 text-xs text-ivory/70">{bdt(next.min_spend - Number(user.lifetime_spend))} more to reach {next.name}</p></div>}
      </div>
      <p className="mt-4 text-sm text-espresso-soft">You earn {loyalty.points_per_100_bdt} point per ৳100 (× your tier multiplier) when an order is delivered. Points redemption at checkout is coming soon; until then our boutique team can apply them for you.</p>
      <div className="mt-10 grid gap-4 md:grid-cols-4">{tiers.map((t) => <div key={t.code} className={`card p-5 ${t.code === user.membership_tier ? "border-gold" : ""}`}><p className="font-serif text-2xl text-burgundy">{t.name}</p><p className="text-xs text-espresso-soft">from {bdt(t.min_spend)}</p><ul className="mt-3 space-y-1 text-xs">{t.perks.map((p) => <li key={p}>· {p}</li>)}</ul></div>)}</div>
      <h2 className="mb-4 mt-12 font-serif text-2xl text-burgundy">Points history</h2>
      {tx.length ? <ul className="divide-y divide-beige text-sm">{tx.map((t, i) => <li key={i} className="flex justify-between py-3"><span>{dateFmt(t.created_at)} · {t.note ?? t.reason}</span><span className={t.points > 0 ? "text-gold-deep" : ""}>{t.points > 0 ? "+" : ""}{t.points}</span></li>)}</ul> : <p className="text-sm text-espresso-soft">No points yet — they're added when an order is delivered.</p>}
    </div>
  );
}
