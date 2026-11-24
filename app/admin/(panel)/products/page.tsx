import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { categoryLabel } from "@/lib/format";
import { live } from "@/lib/request";
import { primaryClass } from "@/components/styles";

export const instant = false;

export default async function ProductsPage() {
  await live();
  const admin = createAdminClient();
  const { data } = await admin.from("products").select("id, name, status, category, slug").order("updated_at", { ascending: false });
  return (
    <main>
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-serif text-5xl">Pieces</h1>
        <Link href="/admin/products/new" className={primaryClass}>New piece</Link>
      </div>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {(data ?? []).map((product) => (
          <li key={product.id}>
            <Link href={`/admin/products/${product.id}`} className="flex items-center justify-between gap-4 py-4 hover:text-plum">
              <span>
                <span className="block font-medium">{product.name}</span>
                <span className="text-sm text-muted">{categoryLabel(product.category)} · {product.status}</span>
              </span>
              <span className="text-sm">Edit</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
