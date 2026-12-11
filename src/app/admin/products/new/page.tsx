import { sql } from "@/lib/db";
import { requireAdmin } from "@/server/auth";
import { ProductForm } from "@/components/admin/ProductForm";
import { Card, PageHead } from "@/components/admin/ui";
export default async function NewProduct() {
  await requireAdmin();
  const [cats, cols] = await Promise.all([sql<{ id: string; name: string }[]>`select id, name from categories order by sort_order`, sql<{ id: string; name: string }[]>`select id, name from collections order by sort_order`]);
  return <div><PageHead title="New product" sub="Save first, then add colour variants, stock and images." /><Card><ProductForm categories={cats} collections={cols} selected={[]} /></Card></div>;
}
