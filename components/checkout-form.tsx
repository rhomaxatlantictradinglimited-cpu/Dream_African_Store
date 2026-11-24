"use client";

import { useActionState, useEffect, useState } from "react";
import { quoteBagAction, startCheckout, type CheckoutState } from "@/app/store-actions";
import { readBag, writeBag } from "@/lib/bag";
import type { DeliveryZone, StoreSettings } from "@/lib/catalog/load";
import type { BagQuote } from "@/lib/commerce";
import { formatMoney } from "@/lib/format";
import { fieldClass, primaryClass } from "@/components/styles";

const initialState: CheckoutState = { values: {} };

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

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <div className="grid gap-5">
        {state.error ? (
          <div id="form-error" role="alert" tabIndex={-1} className="border border-plum bg-rose px-4 py-3 text-sm">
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
          <input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={state.values.phone ?? ""} aria-invalid={Boolean(state.fieldErrors?.phone)} aria-describedby={state.fieldErrors?.phone ? "phone-error" : undefined} className={fieldClass} required />
          {state.fieldErrors?.phone ? <span id="phone-error" className="mt-1 block font-normal text-plum">{state.fieldErrors.phone}</span> : null}
        </label>

        <fieldset>
          <legend className="text-sm font-medium">How should we hand it over?</legend>
          <div className="mt-3 grid gap-2">
            {settings.pickupEnabled ? (
              <label className={`border px-3 py-3 text-sm ${fulfillment === "pickup" ? "border-plum bg-rose" : "border-line bg-white"}`}>
                <input type="radio" name="fulfillment" value="pickup" className="mr-2" checked={fulfillment === "pickup"} onChange={() => setFulfillment("pickup")} />
                Pickup
              </label>
            ) : null}
            {zones.length > 0 ? (
              <label className={`border px-3 py-3 text-sm ${fulfillment === "delivery" ? "border-plum bg-rose" : "border-line bg-white"}`}>
                <input type="radio" name="fulfillment" value="delivery" className="mr-2" checked={fulfillment === "delivery"} onChange={() => setFulfillment("delivery")} />
                Delivery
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
              Delivery zone
              <select id="zoneId" name="zoneId" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className={fieldClass} required>
                <option value="">Choose a zone</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>{zone.name} · {formatMoney(zone.feePesewas)}</option>
                ))}
              </select>
              {state.fieldErrors?.zoneId ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.zoneId}</span> : null}
            </label>
            <label className="text-sm font-medium" htmlFor="town">
              Town or area
              <input id="town" name="town" defaultValue={state.values.town ?? ""} className={fieldClass} required />
              {state.fieldErrors?.town ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.town}</span> : null}
            </label>
            <label className="text-sm font-medium" htmlFor="address">
              Address
              <textarea id="address" name="address" defaultValue={state.values.address ?? ""} className={fieldClass} rows={3} required />
              {state.fieldErrors?.address ? <span className="mt-1 block font-normal text-plum">{state.fieldErrors.address}</span> : null}
            </label>
            <label className="text-sm font-medium" htmlFor="landmark">
              Landmark or GhanaPost GPS <span className="font-normal text-muted">(optional)</span>
              <input id="landmark" name="landmark" defaultValue={state.values.landmark ?? ""} className={fieldClass} />
            </label>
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
            Accept the updated bag
          </button>
        ) : null}
      </div>

      <aside className="border border-line bg-white p-5">
        <h2 className="font-serif text-3xl">Total</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
          <div className="flex justify-between gap-4"><dt>{fulfillment === "pickup" ? "Pickup" : "Delivery"}</dt><dd>{formatMoney(deliveryFee)}</dd></div>
          <div className="flex justify-between gap-4 border-t border-line pt-3 text-base font-medium"><dt>To pay</dt><dd>{formatMoney(subtotal + deliveryFee)}</dd></div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {mode === "demo"
            ? "The next screen is a labelled demo payment. No charge is made."
            : "You will continue to Paystack to pay by card or mobile money."}
        </p>
        <button className={`${primaryClass} mt-5 w-full`} type="submit" disabled={pending || reviewNeeded || !active || active.items.length === 0}>
          {pending ? "Preparing payment…" : "Continue to payment"}
        </button>
      </aside>
    </form>
  );
}
