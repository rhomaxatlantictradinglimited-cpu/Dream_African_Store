import type { Metadata } from "next";
import Link from "next/link";
import { ShopBrowser } from "@/components/shop-browser";
import { filterProducts, parseFilters } from "@/lib/catalog/filters";
import { loadCatalog } from "@/lib/catalog/load";
import { departmentFromParam } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = { title: "Shop" };

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const department = departmentFromParam(query.department);
  if (department.slug !== "fashion") {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <h1 className="font-serif text-5xl">{department.label}</h1>
        <p className="mt-4 leading-relaxed text-muted">
          {department.label} is part of the store. Pieces will appear here when the owner adds them. Fashion is ready to shop.
        </p>
        <Link href="/shop" className="mt-8 inline-flex bg-plum px-6 py-3 text-sm text-ivory">
          Shop fashion
        </Link>
      </main>
    );
  }
  const filters = parseFilters(query);
  const catalog = await loadCatalog();
  const products = filterProducts(catalog, filters);
  const options = {
    categories: [...new Set(catalog.map((product) => product.category))],
    sizes: [...new Set(catalog.flatMap((product) => product.variants.map((variant) => variant.sizeLabel)))],
    colours: [...new Set(catalog.flatMap((product) => product.variants.map((variant) => variant.colourName)))],
  };
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-5xl">Fashion</h1>
      <p className="mt-3 max-w-xl text-muted">Dresses, co-ords, tops, and skirts. Filters match one size and colour together.</p>
      <div className="mt-8">
        <ShopBrowser basePath="/shop" filters={filters} products={products} options={options} />
      </div>
    </main>
  );
}
