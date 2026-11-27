import type { Metadata } from "next";
import { BagView } from "@/components/bag-view";
import { loadCollections, loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = { title: "Cart" };

export default async function BagPage() {
  await live();
  const [{ settings }, collections] = await Promise.all([loadSettings(), loadCollections()]);
  const featured = collections.find((collection) => collection.isFeatured) ?? collections[0];
  const collectionHref = featured ? `/collections/${featured.slug}` : "/shop?department=clothes";
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Checkout</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">Cart</h1>
      <div className="mt-8">
        <BagView
          collectionHref={collectionHref}
          salesTaxMillipercent={settings.salesTaxMillipercent}
          pickupEnabled={settings.pickupEnabled}
        />
      </div>
    </main>
  );
}
