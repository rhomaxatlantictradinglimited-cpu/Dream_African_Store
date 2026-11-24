import Link from "next/link";
import { adjustStock } from "@/app/admin/actions";
import { fieldClass, primaryClass } from "@/components/styles";
import { createAdminClient } from "@/lib/supabase/admin";
import { live } from "@/lib/request";

export const instant = false;

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : "";
  const admin = createAdminClient();
  const [{ data: variants }, { data: holds }, { data: settings }] = await Promise.all([
    admin.from("product_variants").select("id, sku, size_label, colour_name, product_id, products!inner(name, status), variant_stock(on_hand)").eq("active", true),
    admin.from("inventory_reservations").select("variant_id, quantity").eq("status", "held").gt("expires_at", new Date().toISOString()),
    admin.from("store_settings").select("low_stock_threshold").eq("id", 1).single(),
  ]);
  const held = new Map<string, number>();
  for (const hold of holds ?? []) held.set(hold.variant_id, (held.get(hold.variant_id) ?? 0) + hold.quantity);
  const threshold = settings?.low_stock_threshold ?? 2;
  const rows = (variants ?? [])
    .map((variant) => {
      const product = Array.isArray(variant.products) ? variant.products[0] : variant.products;
      const stock = Array.isArray(variant.variant_stock) ? variant.variant_stock[0] : variant.variant_stock;
      const available = (stock?.on_hand ?? 0) - (held.get(variant.id) ?? 0);
      return { ...variant, product, available, onHand: stock?.on_hand ?? 0 };
    })
    .filter((row) => row.product?.status === "published" && row.available <= threshold)
    .sort((a, b) => a.available - b.available);

  return (
    <main>
      <h1 className="font-serif text-5xl">Stock</h1>
      <p className="mt-3 text-sm text-muted">Published pieces with {threshold} or fewer available, after current reservations.</p>
      {error ? <p className="mt-4 text-sm text-plum" role="alert">{error}</p> : null}
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <li key={row.id} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <Link href={`/admin/products/${row.product_id}`} className="font-medium hover:text-plum">{row.product?.name}</Link>
              <p className="text-sm text-muted">{row.colour_name} · {row.size_label} · {row.sku}</p>
            </div>
            <p className="text-sm">{row.available} available · {row.onHand} on hand</p>
          </li>
        ))}
      </ul>
      {rows.length === 0 ? <p className="mt-4 text-sm text-muted">Nothing is at the low-stock line.</p> : null}
      <form action={adjustStock} className="mt-10 grid max-w-md gap-3">
        <h2 className="font-serif text-3xl">Adjust stock</h2>
        <label className="text-sm" htmlFor="variantId">Variant
          <select id="variantId" name="variantId" className={fieldClass} required>
            {(variants ?? []).map((variant) => {
              const product = Array.isArray(variant.products) ? variant.products[0] : variant.products;
              return <option key={variant.id} value={variant.id}>{product?.name} · {variant.colour_name} · {variant.size_label} · {variant.sku}</option>;
            })}
          </select>
        </label>
        <label className="text-sm" htmlFor="delta">Change, use a negative number to remove<input id="delta" name="delta" inputMode="numeric" required className={fieldClass} /></label>
        <label className="text-sm" htmlFor="reason">Reason<input id="reason" name="reason" required className={fieldClass} /></label>
        <button className={primaryClass} type="submit">Record adjustment</button>
      </form>
    </main>
  );
}
