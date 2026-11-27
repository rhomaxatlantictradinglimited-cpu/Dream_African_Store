import type { Metadata } from "next";
import Link from "next/link";
import { DepartmentStrip } from "@/components/department-strip";
import { ShopBrowser } from "@/components/shop-browser";
import { primaryClass } from "@/components/styles";
import { filterProducts, parseFilters } from "@/lib/catalog/filters";
import { loadCatalog, loadCollections } from "@/lib/catalog/load";
import { departmentFromParam, departments, visibleDepartments } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = { title: "Shop" };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const requested = first(query.department);
  const department = requested ? departmentFromParam(requested) : null;
  const clothes = departments[0];
  const active = department;
  const [catalog, collections] = await Promise.all([loadCatalog(), loadCollections()]);
  const featured = collections.find((collection) => collection.isFeatured) ?? collections[0];
  const collectionHref = featured ? `/collections/${featured.slug}` : clothes.href;
  const scoped = active
    ? catalog.filter((product) => (active.categories as readonly string[]).includes(product.category))
    : catalog;

  if (active && scoped.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Shop</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">{active.label}</h1>
        <p className="mt-4 leading-relaxed text-muted">
          {active.label} will appear here when the owner adds them.
        </p>
        <Link href={collectionHref} className={`${primaryClass} mt-8`}>
          Shop the collection
        </Link>
      </main>
    );
  }

  const filters = parseFilters(query);
  const products = filterProducts(scoped, filters);
  const options = {
    categories: [...new Set(scoped.map((product) => product.category))],
    sizes: [...new Set(scoped.flatMap((product) => product.variants.map((variant) => variant.sizeLabel)))],
    colours: [...new Set(scoped.flatMap((product) => product.variants.map((variant) => variant.colourName)))],
  };
  const title = active?.label ?? (first(query.q)?.trim() ? "Search" : "All products");
  const description = active
    ? active.slug === "clothes"
      ? "Dresses, sets, tops, and skirts."
      : `Published ${active.label.toLowerCase()} from the store.`
    : first(query.q)?.trim()
      ? "Results from the published catalog."
      : "Clothes, shoes, wigs, and more from the published catalog.";

  const tabs = visibleDepartments(catalog);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Shop</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">{title}</h1>
      <p className="mt-3 max-w-xl text-muted">{description}</p>
      <div className="mt-6">
        <DepartmentStrip departments={tabs} activeSlug={active?.slug ?? null} />
      </div>
      <div className="mt-8">
        <ShopBrowser
          basePath="/shop"
          filters={filters}
          products={products}
          options={options}
          queryExtras={active ? { department: active.slug } : undefined}
        />
      </div>
    </main>
  );
}
