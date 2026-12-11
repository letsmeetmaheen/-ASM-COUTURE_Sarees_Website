import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/jost/300.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/noto-serif-bengali/400.css";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "ASMÉ COUTURE — The Art of Elegance", template: "%s | ASMÉ COUTURE" },
  description: "Luxury sarees from Bangladesh — Dhakai Jamdani, Benarasi, Katan, Rajshahi Silk, Muslin and bridal couture. Delivered across Bangladesh.",
  openGraph: { type: "website", siteName: "ASMÉ COUTURE", locale: "en_BD", images: ["/art/site/hero.svg"] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#5B1A2B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
