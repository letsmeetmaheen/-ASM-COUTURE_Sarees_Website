import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { saveSettingAction } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/AdminForm";
import { Card, PageHead, Ta } from "@/components/admin/ui";

const HELP: Record<string, string> = {
  hero: "Homepage hero: eyebrow, headline, supporting text and two buttons (links must start with /).",
  announcement: "Thin bar at the top of every page. Keep it truthful — no fake countdowns.",
  about: "Our Story page copy. Don't claim artisan partnerships or certifications you can't document.",
  contact: "Boutique details, footer and WhatsApp button (digits only, with country code).",
  social: "Links shown in the footer; leave empty to hide.",
  delivery: "Delivery charges in BDT. free_over: null to disable free delivery.",
  loyalty: "ASMÉ Privilege: points per ৳100 and tier thresholds (lifetime spend) with multipliers.",
  returns: "Return window and policy text shown on product pages, invoices and the policy page.",
};
export default async function Content() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="space-y-6"><PageHead title="Site content & settings" sub="Each block is validated before saving; changes go live immediately." />
      {Object.keys(HELP).map((k) => (
        <Card key={k} title={k[0].toUpperCase() + k.slice(1)}>
          <p className="mb-3 text-sm text-espresso-soft">{HELP[k]}</p>
          <AdminForm action={saveSettingAction} submit={`Save ${k}`}><input type="hidden" name="key" value={k} /><Ta name="value" rows={Math.min(24, JSON.stringify(s[k] ?? {}, null, 2).split("\n").length + 1)} defaultValue={JSON.stringify(s[k] ?? {}, null, 2)} className="font-mono text-xs" /></AdminForm>
        </Card>
      ))}
    </div>
  );
}
