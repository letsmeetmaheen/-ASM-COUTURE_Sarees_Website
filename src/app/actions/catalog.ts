"use server";
import { z } from "zod";
import { productCardsByIds } from "@/server/catalog";
export async function recentlyViewedAction(ids: string[]) {
  const parsed = z.array(z.string().uuid()).max(12).safeParse(ids);
  if (!parsed.success) return [];
  const rows = await productCardsByIds(parsed.data);
  return parsed.data.map((id) => rows.find((r) => r.id === id)).filter(Boolean) as typeof rows;
}
