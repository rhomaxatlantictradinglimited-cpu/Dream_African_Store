import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClearBagOnPaid } from "@/components/clear-bag-on-paid";
import { primaryClass } from "@/components/styles";
import { loadCollections, loadSettings } from "@/lib/catalog/load";
import { formatMoney, formatWhen, fulfillmentLabel, paymentLabel } from "@/lib/format";
import { loadOrderByToken } from "@/lib/orders";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function OrderStatusPage({ params }: { params: Promise<{ token: string }> }) {
  await live();
  const { token } = await params;
  const order = await loadOrderByToken(token);
  if (!order) notFound();
  const [{ settings }, collections] = await Promise.all([loadSettings(), loadCollections()]);
  const featured = collections.find((collection) => collection.isFeatured) ?? collections[0];
  const shopHref = featured ? `/collections/${featured.slug}` : "/shop?department=clothes";
  const events = [...(order.fulfillment_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      {order.payment_status === "paid" ? <ClearBagOnPaid /> : null}
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Order {order.reference}</p>
      <h1 className="mt-3 font-serif text-5xl font-semibold text-ink">{paymentLabel(order.payment_status)}</h1>
      <p className="mt-3 text-lg">{fulfillmentLabel(order.fulfillment_status)}</p>
      {order.needs_review ? (
        <p className="mt-4 rounded-2xl border border-brand bg-brand-soft px-4 py-3 text-sm text-brand-ink" role="status">
          {order.review_reason || "Your payment was received, and the store needs to review this order."}
          {settings.contactEmail ? ` You can write to ${settings.contactEmail}.` : ""}
        </p>
      ) : null}
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-4 text-sm">
            <div>
              <p className="font-medium">{item.product_name}</p>
              <p className="text-muted">{item.colour_name} · Size {item.size_label} · {item.sku}</p>
              <p className="text-muted">Quantity {item.quantity}</p>
            </div>
            <p>{formatMoney(item.unit_price_pesewas * item.quantity)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-6 space-y-2 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(order.subtotal_pesewas)}</dd></div>
        <div className="flex justify-between"><dt>{order.fulfillment_type === "pickup" ? "Pickup" : "Shipping"}</dt><dd>{formatMoney(order.delivery_fee_pesewas)}</dd></div>
        <div className="flex justify-between"><dt>Sales tax</dt><dd>{formatMoney(order.tax_pesewas)}</dd></div>
        <div className="flex justify-between border-t border-gold pt-3 text-base font-medium"><dt>Total</dt><dd>{formatMoney(order.total_pesewas)}</dd></div>
      </dl>
      <div className="mt-6 text-sm leading-relaxed">
        {order.fulfillment_type === "pickup" ? (
          <p>Pickup{settings.pickupAddress ? ` from ${settings.pickupAddress}` : ""}.</p>
        ) : (
          <p>
            Ship to {order.address_line}
            {order.landmark ? `, ${order.landmark}` : ""}, {order.town}
            {order.zone_name ? ` (${order.zone_name})` : ""}.
          </p>
        )}
      </div>
      {events.length > 0 ? (
        <ol className="mt-8 space-y-2 text-sm text-muted">
          {events.map((event) => (
            <li key={event.id}>{formatWhen(event.created_at)} · {fulfillmentLabel(event.to_status)}</li>
          ))}
        </ol>
      ) : null}
      {order.payment_status === "paid" ? (
        <Link href={shopHref} className={`${primaryClass} mt-10`}>
          Continue shopping
        </Link>
      ) : null}
    </main>
  );
}
