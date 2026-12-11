import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/TrackForm";
export const metadata: Metadata = { title: "Track your order" };
export default function Track() {
  return <div className="container-x max-w-xl pt-16"><p className="eyebrow">Client care</p><h1 className="mb-8 mt-3 text-5xl text-burgundy">Track your order</h1><TrackForm /></div>;
}
