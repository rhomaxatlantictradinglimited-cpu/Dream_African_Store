import type { Metadata } from "next";
import { loadSettings } from "@/lib/catalog/load";
import { formatMoney, formatTaxPercent } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = {
  title: "Shipping and pickup",
  description: "Shipping zones, pickup, and sales tax for DREAM AFRICAN STORE.",
};

export default async function ShippingPage() {
  await live();
  const { settings, zones } = await loadSettings();
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Customer care</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">Shipping and pickup</h1>

      <section className="mt-8">
        <h2 className="font-serif text-3xl font-semibold text-ink">Shipping</h2>
        {zones.length > 0 ? (
          <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
            {zones.map((zone) => (
              <li key={zone.id} className="flex justify-between gap-4 py-3">
                <span>{zone.name}</span>
                <span>{formatMoney(zone.feePesewas)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">Shipping zones have not been added yet.</p>
        )}
        {settings.shippingNote ? <p className="mt-4 text-sm leading-relaxed">{settings.shippingNote}</p> : null}
      </section>

      {settings.pickupEnabled && settings.pickupAddress ? (
        <section className="mt-10">
          <h2 className="font-serif text-3xl font-semibold text-ink">Pickup</h2>
          <div className="mt-4 text-sm leading-relaxed">
            <p className="font-medium">{settings.pickupName || "Pickup"}</p>
            <p>{settings.pickupAddress}</p>
            {settings.pickupHours ? <p>{settings.pickupHours}</p> : null}
            <p className="mt-2">Pickup is free.</p>
            {settings.pickupInstructions ? <p className="mt-2 text-muted">{settings.pickupInstructions}</p> : null}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="font-serif text-3xl font-semibold text-ink">Sales tax</h2>
        <p className="mt-4 text-sm leading-relaxed">
          {settings.salesTaxMillipercent > 0
            ? `Sales tax of ${formatTaxPercent(settings.salesTaxMillipercent)} is added to merchandise. Shipping is not taxed.`
            : "Sales tax is 0% until the store sets a rate. It applies to merchandise only, not shipping."}
        </p>
      </section>

      {settings.returnsNote ? (
        <section className="mt-10">
          <h2 className="font-serif text-3xl font-semibold text-ink">Returns</h2>
          <p className="mt-4 text-sm leading-relaxed">{settings.returnsNote}</p>
        </section>
      ) : null}
    </main>
  );
}
