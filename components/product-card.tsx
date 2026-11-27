import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/add-to-cart-button";
import type { CatalogProduct } from "@/lib/catalog/load";
import { formatMoney } from "@/lib/format";

export function ProductCard({
  product,
  variants,
  href,
  featured = false,
}: {
  product: CatalogProduct;
  variants: CatalogProduct["variants"];
  href: string;
  featured?: boolean;
}) {
  const prices = [...new Set(variants.map((variant) => variant.pricePesewas))];
  const priceLabel = prices.length > 1 ? `From ${formatMoney(Math.min(...prices))}` : formatMoney(prices[0] ?? 0);
  const image =
    product.images.find((item) => !item.colourName) ??
    product.images[0];
  const available = variants.some(
    (variant) => variant.availability === "in_stock" || variant.availability === "low",
  );

  return (
    <article className="group flex h-full flex-col">
      <Link href={href} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-canvas">
          {image ? (
            <Image
              src={`/media/${image.id}`}
              alt={image.alt}
              fill
              sizes="(min-width: 1024px) 22vw, 50vw"
              className="object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : null}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            <span
              className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ${
                available ? "bg-brand text-white" : "bg-gold text-ink"
              }`}
            >
              {available ? "Available" : "Sold out"}
            </span>
            {featured ? (
              <span className="inline-flex w-fit items-center rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-brand-ink uppercase shadow-sm">
                Featured
              </span>
            ) : null}
          </div>
        </div>
        <h3 className="mt-3 text-sm font-semibold text-ink transition group-hover:text-brand sm:text-base">{product.name}</h3>
      </Link>
      <p className="mt-1 text-sm font-semibold text-ink">{priceLabel}</p>
      <div className="mt-auto pt-3">
        <AddToCartButton variants={variants} fullWidth />
      </div>
    </article>
  );
}
