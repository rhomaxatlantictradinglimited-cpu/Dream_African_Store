"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import { quoteBagAction, startCheckout, type CheckoutState } from "@/app/store-actions";
import { readBag, writeBag } from "@/lib/bag";
import type { DeliveryZone, StoreSettings } from "@/lib/catalog/load";
import type { BagQuote } from "@/lib/commerce";
import { formatMoney, salesTaxCents } from "@/lib/format";
import { fieldClass, primaryClass } from "@/components/styles";

const initialState: CheckoutState = { values: {} };

const states = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA",
  "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM",
  "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA",
  "WV", "WI", "WY",
];

export function CheckoutForm({
  settings,
  zones,
  mode,
}: {
  settings: StoreSettings;
  zones: DeliveryZone[];
  mode: "demo" | "paystack";
}) {
  const [state, action, pending] = useActionState(startCheckout, initialState);
  const [quote, setQuote] = useState<BagQuote | null>(null);
  const [accepted, setAccepted] = useState("");
  const [fulfillment, setFulfillment] = useState(state.values.fulfillment || (settings.pickupEnabled ? "pickup" : "delivery"));
  const [zoneId, setZoneId] = useState(state.values.zoneId ?? "");

  useEffect(() => {
    const lines = readBag();
    quoteBagAction(lines).then(setQuote);
  }, []);

  useEffect(() => {
    const summary = document.getElementById("form-error");
    summary?.focus();
  }, [state.error]);

  const active = state.items
    ? { ...quote, items: state.items, changes: state.changes ?? [], removed: state.removed ?? [], signature: state.signature ?? "", subtotalPesewas: state.items.reduce((sum, item) => sum + item.lineTotalPesewas, 0) }
    : quote;
  const reviewNeeded = Boolean(active && (active.changes.length > 0 || active.removed.length > 0) && accepted !== active.signature);
  const lines = (active?.items ?? []).map((item) => ({
    variantId: item.variantId,
    quantity: item.quantity,
    seenPricePesewas: item.unitPricePesewas,
  }));
  const deliveryFee = fulfillment === "delivery"
    ? zones.find((zone) => zone.id === zoneId)?.feePesewas ?? 0
    : 0;
  const subtotal = active?.subtotalPesewas ?? 0;
  const salesTax = salesTaxCents(subtotal, settings.salesTaxMillipercent);

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <div className="grid gap-5">
        {state.error ? (
          <div id="form-error" role="alert" tabIndex={-1} className="rounded-2xl border border-brand bg-brand-soft px-4 py-3 text-sm text-brand-ink">
            <p className="font-medium">{state.error}</p>
            <ul className="mt-2 list-disc pl-5">
              {(state.changes ?? []).map((change) => <li key={change}>{change}</li>)}
              {(state.removed ?? []).map((change) => <li key={change}>{change}</li>)}
            </ul>
          </div>
        ) : null}
        <label className="text-sm font-medium" htmlFor="name">
          Full name
          <input id="name" name="name" autoComplete="name" defaultValue={state.values.name ?? ""} aria-invalid={Boolean(state.fieldErrors?.name)} aria-describedby={state.fieldErrors?.name ? "name-error" : undefined} className={fieldClass} required />
          {state.fieldErrors?.name ? <span id="name-error" className="mt-1 block font-normal text-plum">{state.fieldErrors.name}</span> : null}
        </label>
        <label className="text-sm font-medium" htmlFor="email">
          Email
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values.email ?? ""} aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} className={fieldClass} required />
          {state.fieldErrors?.email ? <span id="email-error" className="mt-1 block font-normal text-plum">{state.fieldErrors.email}</span> : null}
        </label>
        <label className="text-sm font-medium" htmlFor="phone">
          Phone
          <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={state.values.phone ?? ""} aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : "phone-hint"} className={fieldClass} required />
          <span id="phone-hint" className="mt-1 block font-normal text-muted">Include your area code.</span>
          {state.fieldErrors?.phone ? <span id="phone-error" className="mt-1 block font-normal text-plum">{state.fieldErrors.phone}</span> : null}
        </label>

        <fieldset>
          <legend className="text-sm font-medium">How should we hand it over?</legend>
          <div className="mt-3 grid gap-2">
            {settings.pickupEnabled ? (
              <label className={`rounded-2xl border px-3 py-3 text-sm ${fulfillment === "pickup" ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                <input type="radio" name="fulfillment" value="pickup" className="mr-2" checked={fulfillment === "pickup"} onChange={() => setFulfillment("pickup")} />
                Pickup
              </label>
            ) : null}
            {zones.length > 0 ? (
              <label className={`rounded-2xl border px-3 py-3 text-sm ${fulfillment === "delivery" ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
                <input type="radio" name="fulfillment" value="delivery" className="mr-2" checked={fulfillment === "delivery"} onChange={() => setFulfillment("delivery")} />
                Shipping
              </label>
            ) : null}
          </div>
        </fieldset>

        {fulfillment === "pickup" && settings.pickupEnabled ? (
          <div className="border border-line bg-white px-4 py-4 text-sm leading-relaxed">
            <p className="font-medium">{settings.pickupName || "Pickup"}</p>
            <p>{settings.pickupAddress}</p>
            {settings.pickupHours ? <p>{settings.pickupHours}</p> : null}
            {settings.pickupInstructions ? <p className="mt-2 text-muted">{settings.pickupInstructions}</p> : null}
          </div>
        ) : null}

        {fulfillment === "delivery" ? (
          <div className="grid gap-4">
            <label className="text-sm font-medium" htmlFor="zoneId">
              Shipping
              <select id="zoneId" name="zoneId" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className={fieldClass} required>
                <option value="">Choose a zone</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>{zone.name} · {formatMoney(zone.feePesewas)}</option>
                ))}
              </select>
              {state.fieldErrors?.zoneId ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.zoneId}</span> : null}
            </label>
            <label className="text-sm font-medium" htmlFor="address">
              Street address
              <input id="address" name="address" autoComplete="address-line1" defaultValue={state.values.address ?? ""} className={fieldClass} required />
              {state.fieldErrors?.address ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.address}</span> : null}
            </label>
            <label className="text-sm font-medium" htmlFor="landmark">
              Apartment or suite <span className="font-normal text-muted">(optional)</span>
              <input id="landmark" name="landmark" autoComplete="address-line2" defaultValue={state.values.landmark ?? ""} className={fieldClass} />
            </label>
            <label className="text-sm font-medium" htmlFor="city">
              City
              <input id="city" name="city" autoComplete="address-level2" defaultValue={state.values.city ?? ""} className={fieldClass} required />
              {state.fieldErrors?.city ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.city}</span> : null}
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="text-sm font-medium" htmlFor="state">
                State
                <select id="state" name="state" autoComplete="address-level1" defaultValue={state.values.state ?? ""} className={fieldClass} required>
                  <option value="">Choose</option>
                  {states.map((code) => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
                {state.fieldErrors?.state ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.state}</span> : null}
              </label>
              <label className="text-sm font-medium" htmlFor="postalCode">
                ZIP code
                <input id="postalCode" name="postalCode" autoComplete="postal-code" inputMode="numeric" defaultValue={state.values.postalCode ?? ""} className={fieldClass} required />
                {state.fieldErrors?.postalCode ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.postalCode}</span> : null}
              </label>
            </div>
          </div>
        ) : null}

        <input type="hidden" name="lines" value={JSON.stringify(lines)} />
        <input type="hidden" name="acknowledgedSignature" value={reviewNeeded ? "" : active?.signature ?? ""} />
        {reviewNeeded ? (
          <button
            type="button"
            className={primaryClass}
            onClick={() => {
              if (!active) return;
              writeBag(active.items.map((item) => ({
                variantId: item.variantId,
                quantity: item.quantity,
                seenPricePesewas: item.unitPricePesewas,
              })));
              setAccepted(active.signature);
              setQuote({
                items: active.items,
                changes: [],
                removed: [],
                signature: active.signature,
                subtotalPesewas: active.subtotalPesewas,
              });
            }}
          >
            Accept the updated cart
          </button>
        ) : null}
      </div>

      <aside className="rounded-3xl border border-gold/40 bg-white p-5 shadow-sm shadow-gold/10">
        {!active ? (
          <p className="text-sm text-muted">Loading your cart…</p>
        ) : active.items.length === 0 ? (
          <p className="text-sm text-muted">Your cart is empty.</p>
        ) : (
          <ul className="space-y-4">
            {active.items.map((item) => (
              <li key={item.variantId} className="grid grid-cols-[3.25rem_1fr] gap-3">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-canvas">
                  {item.imageId ? (
                    <Image src={`/media/${item.imageId}`} alt={item.imageAlt} fill sizes="52px" className="object-cover" />
                  ) : null}
                </div>
                <div>
                  <p className="text-base font-semibold leading-tight text-ink">{item.productName}</p>
                  <p className="mt-1 text-sm text-muted">{item.colourName} · Size {item.sizeLabel}</p>
                  <p className="mt-1 text-sm">{item.quantity} · {formatMoney(item.lineTotalPesewas)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <span aria-hidden="true" className="mt-5 block h-px bg-line" />
        <h2 className="mt-4 font-serif text-3xl font-semibold text-ink">Total</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
          <div className="flex justify-between gap-4"><dt>{fulfillment === "pickup" ? "Pickup" : "Shipping"}</dt><dd>{formatMoney(deliveryFee)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Sales tax</dt><dd>{formatMoney(salesTax)}</dd></div>
          <div className="flex justify-between gap-4 border-t border-gold pt-3 text-base font-medium"><dt>To pay</dt><dd>{formatMoney(subtotal + deliveryFee + salesTax)}</dd></div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {mode === "demo"
            ? "The next screen is a labelled demo payment. No charge is made."
            : "You will continue to pay by card."}
        </p>
        <button className={`${primaryClass} mt-5 w-full`} type="submit" disabled={pending || reviewNeeded || !active || active.items.length === 0}>
          {pending ? "Preparing payment…" : "Continue to payment"}
        </button>
      </aside>
    </form>
  );
}
