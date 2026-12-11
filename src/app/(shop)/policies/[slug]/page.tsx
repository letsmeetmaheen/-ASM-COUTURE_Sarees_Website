import { notFound } from "next/navigation";
import { getSettings } from "@/server/settings";
import { bdt } from "@/lib/format";
export default async function Policy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const s = await getSettings();
  const d = s.delivery;
  const pages: Record<string, [string, React.ReactNode]> = {
    "delivery-returns": ["Delivery & returns", <div key="d" className="space-y-4"><p>Standard delivery: {bdt(d.inside_dhaka)} inside Dhaka, {bdt(d.outside_dhaka)} elsewhere in Bangladesh{d.free_over ? `; free on orders over ${bdt(d.free_over)}` : ""}. Express next-day delivery inside Dhaka: {bdt(d.express_inside_dhaka)}.</p><p>{s.returns?.policy}</p><p>To start a return, open the order in your account and choose “Request return”, or contact us with your order number.</p><p>Refunds for online payments are returned to the original payment method once the item is received and inspected.</p></div>],
    privacy: ["Privacy", <div key="p" className="space-y-4"><p>We collect only what we need to fulfil your order and look after your account: name, contact details, delivery address and order history. Card and mobile-wallet details are entered on the payment gateway's secure page and never stored by us.</p><p>Reference images you upload for custom designs are used only by our design team for your request.</p><p>You can ask us to delete your account and personal data at any time by contacting us.</p></div>],
  };
  const page = pages[slug];
  if (!page) notFound();
  return <div className="container-x max-w-3xl pt-14"><p className="eyebrow">Policies</p><h1 className="mb-10 mt-3 text-6xl text-burgundy">{page[0]}</h1><div className="text-[17px] leading-relaxed text-espresso-soft">{page[1]}</div></div>;
}
