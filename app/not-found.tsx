import Link from "next/link";
import { primaryClass } from "@/components/styles";
import { loadCollections } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export default async function NotFound() {
  await live();
  const collections = await loadCollections();
  const featured = collections.find((collection) => collection.isFeatured) ?? collections[0];
  const href = featured ? `/collections/${featured.slug}` : "/shop?department=clothes";

  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Error</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">This page is not available</h1>
      <p className="mt-4 text-muted">The piece or page may have moved.</p>
      <Link href={href} className={`${primaryClass} mt-8`}>
        Shop the collection
      </Link>
    </main>
  );
}
