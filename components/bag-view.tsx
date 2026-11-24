"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { quoteBagAction } from "@/app/store-actions";
import { BAG_EVENT, BAG_STORAGE_KEY, parseBag, writeBag, type BagLine } from "@/lib/bag";
import type { BagQuote } from "@/lib/commerce";
import { formatMoney } from "@/lib/format";
import { primaryClass, quietClass } from "@/components/styles";

function subscribe(callback: () => void) {
  window.addEventListener(BAG_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(BAG_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function BagView() {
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

  if (!quote) return <p className="text-muted">Loading your bag…</p>;
  if (quote.items.length === 0 && quote.removed.length === 0) {
    return (
      <div>
        <p>Your bag is empty.</p>
        <Link href="/shop" className={`${primaryClass} mt-6`}>Shop the collection</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <ul className="divide-y divide-line border-y border-line">
        {quote.items.map((item) => (
          <li key={item.variantId} className="grid grid-cols-[5.5rem_1fr] gap-4 py-4">
            <div className="relative aspect-[3/4] bg-rose/40">
              {item.imageId ? (
                <Image src={`/media/${item.imageId}`} alt={item.imageAlt} fill sizes="88px" className="object-cover" />
              ) : null}
            </div>
            <div>
              <Link href={`/products/${item.productSlug}`} className="font-serif text-2xl">{item.productName}</Link>
              <p className="mt-1 text-sm text-muted">{item.colourName} · Size {item.sizeLabel}</p>
              <p className="mt-1 text-sm">{formatMoney(item.unitPricePesewas)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <label htmlFor={`qty-${item.variantId}`}>
                  Quantity
                  <input
                    id={`qty-${item.variantId}`}
                    className="ml-2 w-16 border border-line bg-white px-2 py-2 text-base"
                    inputMode="numeric"
                    value={item.quantity}
                    onChange={(event) => {
                      const quantity = Number(event.target.value);
                      if (!Number.isInteger(quantity)) return;
                      update(lines.map((line) => line.variantId === item.variantId ? { ...line, quantity: Math.max(1, Math.min(10, quantity)) } : line));
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="underline"
                  onClick={() => update(lines.filter((line) => line.variantId !== item.variantId))}
                >
                  Remove
                </button>
                <p className="ml-auto">{formatMoney(item.lineTotalPesewas)}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside>
        {quote.removed.map((message) => (
          <p key={message} className="mb-3 text-sm" role="status">{message}</p>
        ))}
        {quote.changes.map((message) => (
          <p key={message} className="mb-3 text-sm" role="status">{message}</p>
        ))}
        <p className="text-sm text-muted">Subtotal</p>
        <p className="font-serif text-4xl">{formatMoney(quote.subtotalPesewas)}</p>
        <p className="mt-2 text-sm text-muted">Delivery is calculated at checkout.</p>
        <Link href="/checkout" className={`${primaryClass} mt-6 w-full`}>Checkout</Link>
        <button type="button" className={`${quietClass} mt-3 w-full`} onClick={() => update([])}>Clear bag</button>
      </aside>
    </div>
  );
}
