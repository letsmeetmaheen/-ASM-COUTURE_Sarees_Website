import Link from "next/link";
export default function NotFound() {
  return <div className="container-x py-32 text-center"><p className="eyebrow">404</p><h1 className="mt-4 text-6xl text-burgundy">This thread has come loose.</h1><p className="mt-4 text-espresso-soft">The page you're looking for isn't here.</p><Link href="/shop" className="btn-primary mt-10">Return to the atelier</Link></div>;
}
