"use client";

import Link from "next/link";
import { useRef } from "react";
import type { CatalogProduct } from "@/lib/catalog/load";
import {
  appliedFilters,
  filtersToQuery,
  withoutFilter,
  type ShopFilters,
} from "@/lib/catalog/filters";
import { ProductCard } from "@/components/product-card";
import { fieldClass, primaryClass, quietClass } from "@/components/styles";
import { categoryLabel } from "@/lib/format";

export function ShopBrowser({
  basePath,
  filters,
  products,
  options,
  queryExtras,
}: {
  basePath: string;
  filters: ShopFilters;
  products: { product: CatalogProduct; variants: CatalogProduct["variants"] }[];
  options: { categories: string[]; sizes: string[]; colours: string[] };
  queryExtras?: Record<string, string>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const chips = appliedFilters(filters);
  const preserved = filtersToQuery({ ...filters, q: undefined, category: undefined, size: undefined, colour: undefined, minPesewas: undefined, maxPesewas: undefined, availability: undefined, sort: "newest" }, queryExtras);
  const returnTo = `${basePath}${filtersToQuery(filters, queryExtras)}`;
  const hidden = Object.entries(queryExtras ?? {}).filter(([, value]) => value);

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
        Color
        <select id={`${prefix}-colour`} name="colour" defaultValue={filters.colour ?? ""} className={fieldClass}>
          <option value="">All</option>
          {options.colours.map((colour) => (
            <option key={colour} value={colour}>{colour}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm" htmlFor={`${prefix}-min`}>
          Minimum $
          <input id={`${prefix}-min`} name="min" inputMode="decimal" defaultValue={filters.minPesewas != null ? String(filters.minPesewas / 100) : ""} className={fieldClass} />
        </label>
        <label className="text-sm" htmlFor={`${prefix}-max`}>
          Maximum $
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
      {hidden.map(([key, value]) => (
        <input key={`${prefix}-${key}`} type="hidden" name={key} value={value} />
      ))}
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
        <dialog ref={dialogRef} className="m-0 mt-auto h-[min(85svh,40rem)] w-full max-w-none rounded-t-3xl bg-white p-0 text-ink backdrop:bg-ink/40">
          <form action={basePath} className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-serif text-3xl font-semibold">Filters</h2>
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
                  href={`${basePath}${filtersToQuery(withoutFilter(filters, chip.key), queryExtras)}`}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-medium text-brand-ink"
                >
                  {chip.key === "category" ? categoryLabel(chip.label) : chip.label}
                  <span aria-hidden>×</span>
                  <span className="sr-only">Remove {chip.label}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href={`${basePath}${preserved}`} className="inline-flex px-2 py-1.5 text-sm font-medium text-brand underline">
                Clear all
              </Link>
            </li>
          </ul>
        ) : null}

        {products.length === 0 ? (
          <p className="py-16 text-muted">No pieces match these filters.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3">
            {products.map(({ product, variants }) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  variants={variants}
                  href={`/products/${product.slug}?return=${encodeURIComponent(returnTo)}`}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
