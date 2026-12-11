import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { CartProvider } from "@/components/shop/CartProvider";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { IconWhatsApp } from "@/components/icons";
import { getCategories, getCollections } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { getCart } from "@/server/cart";
import { getSettings } from "@/server/settings";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [cats, cols, user, cart, settings] = await Promise.all([getCategories(), getCollections(), getCurrentUser(), getCart(), getSettings()]);
  const wa = settings.contact?.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return (
    <CartProvider initialCount={cart.count}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ivory focus:p-3">Skip to content</a>
      <Header categories={cats.map(({ slug, name }) => ({ slug, name }))} collections={cols.map(({ slug, name }) => ({ slug, name }))}
        user={user ? { name: user.full_name, isStaff: user.role !== "customer" } : null}
        announcement={settings.announcement?.enabled ? settings.announcement.text : null} />
      <main id="main">{children}</main>
      <Footer contact={settings.contact ?? {}} social={settings.social ?? {}} />
      <CartDrawer />
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent("Hello ASMÉ COUTURE, I'd like some help choosing a saree.")}`} target="_blank" rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp" className="no-print fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#1F7A4D] text-white shadow-lg transition hover:scale-105">
          <IconWhatsApp />
        </a>
      )}
    </CartProvider>
  );
}
