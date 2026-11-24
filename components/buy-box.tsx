"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addBagLine } from "@/lib/bag";
import type { CatalogProduct } from "@/lib/catalog/load";
import { formatMoney } from "@/lib/format";
import { primaryClass } from "@/components/styles";

const measureLabels: Record<string, string> = {
  bust: "Garment bust",
  waist: "Garment waist",
  hip: "Garment hip",
  length: "Garment length",
};

export function BuyBox({
  product,
  purchaseNote,
  returnTo,
}: {
  product: CatalogProduct;
  purchaseNote: string;
  returnTo?: string;
}) {
  const colours = useMemo(() => {
    const seen = new Map<string, string>();
    for (const variant of product.variants) {
      if (!seen.has(variant.colourName)) seen.set(variant.colourName, variant.colourHex);
    }
    return [...seen.entries()].map(([name, hex]) => ({ name, hex }));
  }, [product.variants]);
  const [colour, setColour] = useState(colours[0]?.name ?? "");
  const [size, setSize] = useState("");
  const [imageIndex, setImageIndex] = useState(0);
  const [added, setAdded] = useState(false);

  const images = product.images.filter((image) => !image.colourName || image.colourName === colour);
  const gallery = images.length > 0 ? images : [];
  const activeImage = gallery[Math.min(imageIndex, Math.max(gallery.length - 1, 0))];
  const sizes = product.variants.filter((variant) => variant.colourName === colour);
  const selected = sizes.find((variant) => variant.sizeLabel === size);
  const price = selected?.pricePesewas ?? sizes[0]?.pricePesewas ?? 0;
  const measureKeys = ["bust", "waist", "hip", "length"].filter((key) =>
    product.sizeGuide.some((row) => typeof row[key as keyof typeof row] === "number"),
  );

  function chooseColour(next: string) {
    setColour(next);
    setSize("");
    setImageIndex(0);
    setAdded(false);
  }

  function add() {
    if (!selected || selected.availability === "sold_out") return;
    addBagLine({
      variantId: selected.id,
      quantity: 1,
      seenPricePesewas: selected.pricePesewas,
    });
    setAdded(true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-7">
        <div className="relative aspect-[3/4] bg-rose/40">
          {activeImage ? (
            <Image
              src={`/media/${activeImage.id}`}
              alt={activeImage.alt}
              fill
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          ) : (
            <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted">
              Photographs for this colour have not been added yet.
            </p>
          )}
        </div>
        {gallery.length > 1 ? (
          <div className="mt-3 flex gap-2" aria-label="Photographs">
            {gallery.map((image, index) => (
              <button
                key={image.id}
                type="button"
                aria-label={`Show photograph ${index + 1}`}
                aria-current={index === imageIndex}
                onClick={() => setImageIndex(index)}
                className={`relative h-20 w-16 bg-rose/40 ${index === imageIndex ? "ring-2 ring-plum" : ""}`}
              >
                <Image src={`/media/${image.id}`} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="lg:col-span-5 lg:py-4">
        {returnTo ? (
          <Link href={returnTo} className="text-sm text-muted hover:text-espresso">
            Back to results
          </Link>
        ) : null}
        <h1 className="mt-2 font-serif text-5xl leading-none text-espresso">{product.name}</h1>
        <p className="mt-4 text-lg">{formatMoney(price)}</p>
        <p className="mt-4 max-w-md leading-relaxed text-espresso/80">{product.description}</p>

        <fieldset className="mt-8">
          <legend className="text-sm font-medium">Colour</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {colours.map((swatch) => {
              const selectedColour = swatch.name === colour;
              return (
                <button
                  key={swatch.name}
                  type="button"
                  aria-pressed={selectedColour}
                  onClick={() => chooseColour(swatch.name)}
                  className={`flex items-center gap-2 border px-3 py-2 text-sm ${selectedColour ? "border-plum bg-rose" : "border-line bg-white"}`}
                >
                  <span
                    className="h-4 w-4 border border-espresso/20"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden
                  />
                  {swatch.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium">Size</legend>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {sizes.map((variant) => {
              const soldOut = variant.availability === "sold_out";
              const isSelected = size === variant.sizeLabel;
              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={soldOut}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSize(variant.sizeLabel);
                    setAdded(false);
                  }}
                  className={`border px-2 py-3 text-sm ${isSelected ? "border-plum bg-rose" : "border-line bg-white"} disabled:text-muted`}
                >
                  {variant.sizeLabel}
                  {soldOut ? <span className="mt-1 block text-xs">Sold out</span> : null}
                </button>
              );
            })}
          </div>
          {selected?.availability === "low" ? (
            <p className="mt-2 text-sm text-muted">Only a few left in this size.</p>
          ) : null}
        </fieldset>

        <details className="mt-6 border-t border-line pt-4">
          <summary className="cursor-pointer text-sm font-medium">Size guide, in centimetres</summary>
          <p className="mt-3 text-sm leading-relaxed text-muted">{product.bodyGuide}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <caption className="sr-only">Garment measurements for {product.name}</caption>
              <thead>
                <tr className="border-b border-line text-muted">
                  <th scope="col" className="py-2 font-medium">Size</th>
                  {measureKeys.map((key) => (
                    <th key={key} scope="col" className="py-2 font-medium">
                      {measureLabels[key]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.sizeGuide.map((row) => (
                  <tr key={row.size} className="border-b border-line/70">
                    <th scope="row" className="py-2 font-medium">{row.size}</th>
                    {measureKeys.map((key) => (
                      <td key={key} className="py-2">
                        {row[key as keyof typeof row] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            <span className="font-medium">Fit. </span>
            {product.fitNote}
          </p>
          {product.modelMeasurements ? (
            <p className="mt-2 text-sm leading-relaxed text-muted">{product.modelMeasurements}</p>
          ) : null}
        </details>

        <div className="mt-6 space-y-2 text-sm leading-relaxed">
          <p><span className="font-medium">Fabric. </span>{product.fabric}</p>
          <p><span className="font-medium">Care. </span>{product.care}</p>
          {purchaseNote ? <p>{purchaseNote}</p> : null}
        </div>

        <button
          type="button"
          className={`${primaryClass} mt-6 w-full sm:w-auto`}
          disabled={!selected || selected.availability === "sold_out"}
          onClick={add}
        >
          {!size ? "Select a size" : selected?.availability === "sold_out" ? "Sold out" : "Add to bag"}
        </button>
        <p className="mt-3 min-h-6 text-sm" aria-live="polite">
          {added ? (
            <>
              Added to your bag. <Link href="/bag" className="underline">View bag</Link>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}
