import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";

export type DeliverySettings = { inside_dhaka: number; outside_dhaka: number; express_inside_dhaka: number; express_available_outside: boolean; pickup_available: boolean; free_over: number | null };
export type Tier = { code: string; name: string; min_spend: number; multiplier: number; perks: string[] };
export type LoyaltySettings = { points_per_100_bdt: number; bdt_per_point: number; birthday_bonus: number; tiers: Tier[] };

export const getSettings = cache(async () => {
  const rows = await sql<{ key: string; value: unknown }[]>`select key, value from store_settings`;
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, any>;
});
export async function getSetting<T>(key: string): Promise<T> {
  return (await getSettings())[key] as T;
}
