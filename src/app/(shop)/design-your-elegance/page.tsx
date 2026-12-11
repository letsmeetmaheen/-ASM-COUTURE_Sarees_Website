import type { Metadata } from "next";
import { Designer } from "@/components/shop/Designer";
import { getCurrentUser } from "@/server/auth";
export const metadata: Metadata = { title: "Design Your Elegance — Custom Saree", description: "Design a custom saree: choose the fabric, colour, border, pallu and blouse, preview it, and send it to the ASMÉ atelier for a quotation." };
export default async function Page() {
  const user = await getCurrentUser();
  return (
    <div className="container-x pt-14">
      <p className="eyebrow">Design Your Elegance</p>
      <h1 className="mt-3 max-w-4xl text-5xl text-burgundy sm:text-7xl">A saree that has <span className="italic">never existed</span> before.</h1>
      <p className="mb-14 mt-6 max-w-2xl text-lg text-espresso-soft">Compose your piece below. Our design team reviews every request, refines it with you and sends a quotation — usually within two working days. There's no obligation until you accept.</p>
      <Designer defaults={user ? { name: user.full_name, email: user.email, phone: user.phone } : undefined} />
    </div>
  );
}
