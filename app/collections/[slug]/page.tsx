import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopBrowser } from "@/components/shop-browser";
import { filterProducts, parseFilters } from "@/lib/catalog/filters";
import { loadCatalog, loadCollections } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await live();
  const { slug } = await params;
  const collection = (await loadCollections()).find((item) => item.slug === slug);
  if (!collection) return { title: "Collection" };
  return { title: collection.name, description: collection.description };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const { slug } = await params;
  const filters = parseFilters(await searchParams);
  const [catalog, collections] = await Promise.all([loadCatalog(), loadCollections()]);
  const collection = collections.find((item) => item.slug === slug);
  if (!collection) notFound();
  const members = collection.productIds
    .map((id) => catalog.find((product) => product.id === id))
    .filter((product) => product != null);
  const products = filterProducts(members, filters);
  const options = {
    categories: [...new Set(members.map((product) => product.category))],
    sizes: [...new Set(members.flatMap((product) => product.variants.map((variant) => variant.sizeLabel)))],
    colours: [...new Set(members.flatMap((product) => product.variants.map((variant) => variant.colourName)))],
  };
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Collection</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">{collection.name}</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-muted">{collection.description}</p>
      <div className="mt-8">
        <ShopBrowser basePath={`/collections/${collection.slug}`} filters={filters} products={products} options={options} />
      </div>
    </main>
  );
}
