"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { quoteBagAction } from "@/app/store-actions";
import { BAG_EVENT, BAG_STORAGE_KEY, parseBag, writeBag, type BagLine } from "@/lib/bag";
import type { BagQuote } from "@/lib/commerce";
import { formatMoney, salesTaxCents } from "@/lib/format";
import { QuantityStepper } from "@/components/quantity-stepper";
import { primaryClass, quietClass } from "@/components/styles";

function subscribe(callback: () => void) {
  window.addEventListener(BAG_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(BAG_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function BagView({
  collectionHref = "/shop?department=clothes",
  salesTaxMillipercent = 0,
  pickupEnabled = false,
}: {
  collectionHref?: string;
  salesTaxMillipercent?: number;
  pickupEnabled?: boolean;
}) {
  const stored = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(BAG_STORAGE_KEY) ?? "[]",
    () => "[]",
  );
  const lines = parseBag(stored);
  const [quote, setQuote] = useState<BagQuote | null>(null);

  useEffect(() => {
    let cancelled = false;
    quoteBagAction(parseBag(stored)).then((next) => {
      if (!cancelled) setQuote(next);
    });
    return () => {
      cancelled = true;
    };
  }, [stored]);

  function update(next: BagLine[]) {
    writeBag(next);
  }

  if (!quote) return <p className="text-muted">Loading your cart…</p>;
  if (quote.items.length === 0 && quote.removed.length === 0) {
    return (
      <div>
        <p>Your cart is empty.</p>
        <Link href={collectionHref} className={`${primaryClass} mt-6`}>Continue shopping</Link>
      </div>
    );
  }

  const salesTax = salesTaxCents(quote.subtotalPesewas, salesTaxMillipercent);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <ul className="divide-y divide-line border-y border-line">
        {quote.items.map((item) => (
          <li key={item.variantId} className="grid grid-cols-[5.5rem_1fr] gap-4 py-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-canvas">
              {item.imageId ? (
                <Image src={`/media/${item.imageId}`} alt={item.imageAlt} fill sizes="88px" className="object-cover" />
              ) : null}
            </div>
            <div>
              <Link href={`/products/${item.productSlug}`} className="text-lg font-semibold text-ink">{item.productName}</Link>
              <p className="mt-1 text-sm text-muted">{item.colourName} · Size {item.sizeLabel}</p>
              <p className="mt-1 text-sm">{formatMoney(item.unitPricePesewas)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <QuantityStepper
                  id={`qty-${item.variantId}`}
                  value={item.quantity}
                  onChange={(quantity) => {
                    update(
                      lines.map((line) =>
                        line.variantId === item.variantId ? { ...line, quantity } : line,
                      ),
                    );
                  }}
                />
                <button
                  type="button"
                  className="underline"
                  onClick={() => update(lines.filter((line) => line.variantId !== item.variantId))}
                >
                  Remove
                </button>
                <p className="ml-auto font-medium">{formatMoney(item.lineTotalPesewas)}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit rounded-3xl border border-gold/40 bg-white p-5 shadow-sm shadow-gold/10">
        {quote.removed.map((message) => (
          <p key={message} className="mb-3 text-sm" role="status">{message}</p>
        ))}
        {quote.changes.map((message) => (
          <p key={message} className="mb-3 text-sm" role="status">{message}</p>
        ))}
        <h2 className="font-serif text-3xl font-semibold text-ink">Total</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{formatMoney(quote.subtotalPesewas)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Sales tax</dt><dd>{formatMoney(salesTax)}</dd></div>
          <div className="flex justify-between gap-4 border-t border-gold pt-3 text-base font-medium">
            <dt>Merchandise</dt>
            <dd>{formatMoney(quote.subtotalPesewas + salesTax)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted">
          {pickupEnabled ? "Pickup is free. Shipping is added at checkout." : "Shipping is added at checkout."}{" "}
          <Link href="/shipping" className="underline">Shipping details</Link>
        </p>
        <Link href="/checkout" className={`${primaryClass} mt-6 w-full`}>Checkout</Link>
        <button type="button" className={`${quietClass} mt-3 w-full`} onClick={() => update([])}>Clear cart</button>
      </aside>
    </div>
  );
}
