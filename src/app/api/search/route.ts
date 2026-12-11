import { NextResponse } from "next/server";
import { listProducts } from "@/server/catalog";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  if (q.trim().length < 2) return NextResponse.json([]);
  const { items } = await listProducts({ q, page: 1 });
  return NextResponse.json(items.slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, fabric: p.fabric, price: p.price, image: p.image })));
}
