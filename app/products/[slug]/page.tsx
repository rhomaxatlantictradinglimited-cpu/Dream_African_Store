import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { getAdminUser } from "@/lib/auth";
import { loadProduct, loadSettings, purchaseNote } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await live();
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return { title: "Piece" };
  const image = product.images[0];
  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: image ? [{ url: `/media/${image.id}`, alt: image.alt }] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const { slug } = await params;
  const query = await searchParams;
  const preview = query.preview === "1" && Boolean(await getAdminUser());
  const product = await loadProduct(slug, preview);
  if (!product) notFound();
  const { settings, zones } = await loadSettings();
  const returnTo = typeof query.return === "string" && query.return.startsWith("/") ? query.return : undefined;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {preview ? (
        <p className="mb-6 border border-line bg-rose px-4 py-3 text-sm">Preview of an unpublished piece. Shoppers cannot see this page.</p>
      ) : null}
      <BuyBox product={product} purchaseNote={purchaseNote(settings, zones)} returnTo={returnTo} />
    </main>
  );
}
