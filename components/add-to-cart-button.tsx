"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addBagLine } from "@/lib/bag";
import type { CatalogProduct } from "@/lib/catalog/load";
import { QuantityStepper } from "@/components/quantity-stepper";
import { primaryClass } from "@/components/styles";

type Variant = CatalogProduct["variants"][number];

export function AddToCartButton({
  variants,
  className = "",
  fullWidth = false,
}: {
  variants: Variant[];
  className?: string;
  fullWidth?: boolean;
}) {
  const inStock = useMemo(
    () => variants.filter((variant) => variant.availability === "in_stock" || variant.availability === "low"),
    [variants],
  );
  const colours = useMemo(() => [...new Set(inStock.map((variant) => variant.colourName))], [inStock]);
  const [colour, setColour] = useState(colours[0] ?? "");
  const sizes = useMemo(
    () => inStock.filter((variant) => variant.colourName === colour),
    [inStock, colour],
  );
  const single = inStock.length === 1 ? inStock[0] : null;
  const [size, setSize] = useState(single?.sizeLabel ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const selected =
    single ??
    sizes.find((variant) => variant.sizeLabel === size) ??
    null;

  if (inStock.length === 0) {
    return (
      <button type="button" disabled className={`${primaryClass} ${fullWidth ? "w-full" : ""} opacity-40 ${className}`}>
        Sold out
      </button>
    );
  }

  function add() {
    if (!selected) return;
    addBagLine({
      variantId: selected.id,
      quantity,
      seenPricePesewas: selected.pricePesewas,
    });
    setAdded(true);
  }

  return (
    <div className={`grid gap-2 ${className}`}>
      {!single && colours.length > 1 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Color">
          {colours.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={colour === name}
              onClick={() => {
                setColour(name);
                setSize("");
                setAdded(false);
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                colour === name ? "border-brand bg-brand-soft text-brand-ink" : "border-line bg-white text-ink"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
      {!single ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Size">
          {sizes.map((variant) => (
            <button
              key={variant.id}
              type="button"
              aria-pressed={size === variant.sizeLabel}
              onClick={() => {
                setSize(variant.sizeLabel);
                setAdded(false);
              }}
              className={`min-w-9 rounded-lg border px-2 py-1.5 text-xs font-medium ${
                size === variant.sizeLabel ? "border-brand bg-brand-soft text-brand-ink" : "border-line bg-white text-ink"
              }`}
            >
              {variant.sizeLabel}
            </button>
          ))}
        </div>
      ) : null}
      <QuantityStepper
        value={quantity}
        onChange={(next) => {
          setQuantity(next);
          setAdded(false);
        }}
        label=""
      />
      <button
        type="button"
        className={`${primaryClass} ${fullWidth ? "w-full" : "w-full"} px-4 py-2.5 text-xs sm:text-sm`}
        disabled={!selected}
        onClick={add}
      >
        {!selected ? "Select a size" : "Add to Cart"}
      </button>
      <p className="min-h-5 text-xs" aria-live="polite">
        {added ? (
          <>
            Added.{" "}
            <Link href="/bag" className="font-medium text-brand underline underline-offset-2">
              View cart
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
