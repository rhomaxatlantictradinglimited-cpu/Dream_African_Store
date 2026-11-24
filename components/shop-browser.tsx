"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { CatalogProduct } from "@/lib/catalog/load";
import {
  appliedFilters,
  filtersToQuery,
  withoutFilter,
  type ShopFilters,
} from "@/lib/catalog/filters";
import { categoryLabel, formatMoney } from "@/lib/format";
import { fieldClass, primaryClass, quietClass } from "@/components/styles";

export function ShopBrowser({
  basePath,
  filters,
  products,
  options,
}: {
  basePath: string;
  filters: ShopFilters;
  products: { product: CatalogProduct; variants: CatalogProduct["variants"] }[];
  options: { categories: string[]; sizes: string[]; colours: string[] };
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const chips = appliedFilters(filters);
  const returnTo = `${basePath}${filtersToQuery(filters)}`;

  const fields = (prefix: string) => (
    <div className="grid gap-4">
      <label className="text-sm" htmlFor={`${prefix}-q`}>
        Search
        <input id={`${prefix}-q`} name="q" defaultValue={filters.q ?? ""} className={fieldClass} />
      </label>
      <label className="text-sm" htmlFor={`${prefix}-category`}>
        Category
        <select id={`${prefix}-category`} name="category" defaultValue={filters.category ?? ""} className={fieldClass}>
          <option value="">All</option>
          {options.categories.map((category) => (
            <option key={category} value={category}>{categoryLabel(category)}</option>
          ))}
        </select>
      </label>
      <label className="text-sm" htmlFor={`${prefix}-size`}>
        Size
        <select id={`${prefix}-size`} name="size" defaultValue={filters.size ?? ""} className={fieldClass}>
          <option value="">All</option>
          {options.sizes.map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
      </label>
      <label className="text-sm" htmlFor={`${prefix}-colour`}>
        Colour
        <select id={`${prefix}-colour`} name="colour" defaultValue={filters.colour ?? ""} className={fieldClass}>
          <option value="">All</option>
          {options.colours.map((colour) => (
            <option key={colour} value={colour}>{colour}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm" htmlFor={`${prefix}-min`}>
          Minimum GH₵
          <input id={`${prefix}-min`} name="min" inputMode="decimal" defaultValue={filters.minPesewas != null ? String(filters.minPesewas / 100) : ""} className={fieldClass} />
        </label>
        <label className="text-sm" htmlFor={`${prefix}-max`}>
          Maximum GH₵
          <input id={`${prefix}-max`} name="max" inputMode="decimal" defaultValue={filters.maxPesewas != null ? String(filters.maxPesewas / 100) : ""} className={fieldClass} />
        </label>
      </div>
      <label className="text-sm" htmlFor={`${prefix}-availability`}>
        Availability
        <select id={`${prefix}-availability`} name="availability" defaultValue={filters.availability ?? ""} className={fieldClass}>
          <option value="">All</option>
          <option value="in_stock">In stock</option>
          <option value="sold_out">Sold out</option>
        </select>
      </label>
      <label className="text-sm" htmlFor={`${prefix}-sort`}>
        Sort
        <select id={`${prefix}-sort`} name="sort" defaultValue={filters.sort} className={fieldClass}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price, low to high</option>
          <option value="price_desc">Price, high to low</option>
          <option value="name">Name</option>
        </select>
      </label>
      <button className={primaryClass} type="submit">Apply filters</button>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-10">
      <form action={basePath} className="hidden lg:block">
        {fields("desk")}
      </form>
      <div>
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <button type="button" className={quietClass} onClick={() => dialogRef.current?.showModal()}>
            Filter and sort
          </button>
          <p className="text-sm text-muted">{products.length} pieces</p>
        </div>
        <dialog ref={dialogRef} className="m-0 mt-auto h-[min(85svh,40rem)] w-full max-w-none bg-ivory p-0 text-espresso backdrop:bg-espresso/40">
          <form action={basePath} className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-serif text-3xl">Filters</h2>
              <button type="button" className={quietClass} onClick={() => dialogRef.current?.close()}>Close</button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">{fields("sheet")}</div>
          </form>
        </dialog>

        {chips.length > 0 ? (
          <ul className="mb-5 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip.key}>
                <Link
                  href={`${basePath}${filtersToQuery(withoutFilter(filters, chip.key))}`}
                  className="inline-flex items-center gap-2 bg-rose px-3 py-1.5 text-sm"
                >
                  {chip.key === "category" ? categoryLabel(chip.label) : chip.label}
                  <span aria-hidden>×</span>
                  <span className="sr-only">Remove {chip.label}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href={basePath} className="inline-flex px-2 py-1.5 text-sm underline">
                Clear all
              </Link>
            </li>
          </ul>
        ) : null}

        {products.length === 0 ? (
          <p className="py-16 text-muted">No pieces match these filters.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3">
            {products.map(({ product, variants }) => {
              const colour = filters.colour
                ? variants.find((variant) => variant.colourName.toLowerCase() === filters.colour?.toLowerCase())
                : variants[0];
              const prices = [...new Set(variants.map((variant) => variant.pricePesewas))];
              const priceLabel = prices.length > 1 ? `From ${formatMoney(Math.min(...prices))}` : formatMoney(prices[0] ?? 0);
              const colourLabel = [...new Set(variants.map((variant) => variant.colourName))].join(", ");
              const imageId = productImage(product, colour?.colourName);
              return (
                <li key={product.id}>
                  <Link href={`/products/${product.slug}?return=${encodeURIComponent(returnTo)}`} className="block">
                    <div className="relative aspect-[3/4] bg-rose/40">
                      {imageId ? (
                        <Image
                          src={`/media/${imageId.id}`}
                          alt={imageId.alt}
                          fill
                          sizes="(min-width: 1024px) 22vw, 50vw"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <h2 className="mt-3 font-serif text-2xl leading-tight">{product.name}</h2>
                    <p className="mt-1 text-sm text-muted">{colourLabel}</p>
                    <p className="mt-1 text-sm">{priceLabel}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function productImage(product: CatalogProduct, colour?: string) {
  return (
    product.images.find((image) => colour && image.colourName === colour) ??
    product.images.find((image) => !image.colourName) ??
    product.images[0]
  );
}
