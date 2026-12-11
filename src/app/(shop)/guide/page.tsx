import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Saree & Blouse Measurement Guide" };
const ROWS = [["XS", "30–32", "24–26", "13.5"], ["S", "32–34", "26–28", "14"], ["M", "34–36", "28–30", "14.5"], ["L", "36–38", "30–32", "15"], ["XL", "38–40", "32–34", "15.5"], ["XXL", "40–42", "34–36", "16"]];
export default function Guide() {
  return (
    <div className="container-x max-w-4xl pt-14">
      <p className="eyebrow">Client care</p><h1 className="mt-3 text-6xl text-burgundy">Saree & blouse guide</h1>
      <h2 className="mb-4 mt-12 font-serif text-3xl text-burgundy">Saree dimensions</h2>
      <p className="text-espresso-soft">Most of our sarees are approximately 5.5 m long and 1.1–1.2 m wide; exact measurements are listed on each product. Handwoven pieces can vary by a few centimetres.</p>
      <h2 className="mb-4 mt-12 font-serif text-3xl text-burgundy">Blouse size chart (inches)</h2>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="eyebrow"><tr><th className="py-2">Size</th><th>Bust</th><th>Under-bust</th><th>Shoulder</th></tr></thead><tbody className="divide-y divide-beige">{ROWS.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className="py-3">{c}</td>)}</tr>)}</tbody></table></div>
      <h2 className="mb-4 mt-12 font-serif text-3xl text-burgundy">How to measure</h2>
      <ol className="list-decimal space-y-2 pl-6 text-espresso-soft"><li><b>Bust</b> — around the fullest part, tape level across the back.</li><li><b>Under-bust</b> — snug, directly below the bust.</li><li><b>Shoulder</b> — from one shoulder tip to the other across the back.</li><li><b>Blouse length</b> — from shoulder point down to where you'd like the hem.</li><li><b>Sleeve</b> — from shoulder tip to the desired length; note the arm round at that point.</li></ol>
      <p className="mt-10">Unsure? <Link className="underline" href="/bridal#consultation">Book a styling session</Link> and we'll measure you in the boutique.</p>
    </div>
  );
}
