import { notFound } from "next/navigation";
import { markOrder } from "@/app/admin/actions";
import { fieldClass, primaryClass } from "@/components/styles";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney, formatWhen, fulfillmentLabel, paymentLabel } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const { id } = await params;
  const query = await searchParams;
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, reference, customer_name, customer_email, customer_phone, fulfillment_type, zone_name, town, address_line, landmark, delivery_fee_pesewas, subtotal_pesewas, tax_pesewas, total_pesewas, payment_status, fulfillment_status, needs_review, review_reason, created_at, order_items(id, product_name, sku, size_label, colour_name, quantity, unit_price_pesewas), payments(reference, status, provider, amount_pesewas), fulfillment_events(id, from_status, to_status, note, created_at, admin_user_id)")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();
  const nextStep =
    order.payment_status === "paid" && !order.needs_review
      ? order.fulfillment_type === "pickup" && order.fulfillment_status === "unfulfilled"
        ? "ready_for_pickup"
        : order.fulfillment_type === "pickup" && order.fulfillment_status === "ready_for_pickup"
          ? "completed"
          : order.fulfillment_type === "delivery" && order.fulfillment_status === "unfulfilled"
            ? "dispatched"
            : order.fulfillment_type === "delivery" && order.fulfillment_status === "dispatched"
              ? "completed"
              : null
      : null;
  const nextLabel =
    nextStep === "ready_for_pickup"
      ? "Mark ready for pickup"
      : nextStep === "dispatched"
        ? "Mark shipped"
        : nextStep === "completed"
          ? "Mark completed"
          : "";
  const error = typeof query.error === "string" ? query.error : "";

  return (
    <main className="max-w-3xl">
      <p className="text-sm text-muted">{formatWhen(order.created_at)}</p>
      <h1 className="mt-2 font-serif text-5xl">{order.reference}</h1>
      {error ? <p className="mt-4 text-sm text-plum" role="alert">{error}</p> : null}
      <p className="mt-4">{paymentLabel(order.payment_status)} · {fulfillmentLabel(order.fulfillment_status)}</p>
      {order.needs_review ? <p className="mt-3 border border-plum bg-rose px-4 py-3 text-sm">{order.review_reason}</p> : null}
      <div className="mt-6 text-sm leading-relaxed">
        <p>{order.customer_name}</p>
        <p>{order.customer_email}</p>
        <p>{order.customer_phone}</p>
        {order.fulfillment_type === "delivery" ? (
          <p className="mt-2">{order.address_line}, {order.town}{order.zone_name ? ` · ${order.zone_name}` : ""}{order.landmark ? ` · ${order.landmark}` : ""}</p>
        ) : <p className="mt-2">Pickup</p>}
      </div>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
            <span>{item.product_name}<br /><span className="text-muted">{item.colour_name} · {item.size_label} · {item.sku} · Qty {item.quantity}</span></span>
            <span>{formatMoney(item.unit_price_pesewas * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">{order.fulfillment_type === "pickup" ? "Pickup" : "Shipping"} {formatMoney(order.delivery_fee_pesewas)} · Sales tax {formatMoney(order.tax_pesewas)} · Total {formatMoney(order.total_pesewas)}</p>
      <h2 className="mt-8 font-serif text-3xl">Payment</h2>
      <ul className="mt-3 text-sm">
        {order.payments.map((payment) => (
          <li key={payment.reference}>{payment.provider} · {payment.reference} · {payment.status} · {formatMoney(payment.amount_pesewas)}</li>
        ))}
      </ul>
      <h2 className="mt-8 font-serif text-3xl">Fulfilment</h2>
      <ol className="mt-3 space-y-2 text-sm">
        {order.fulfillment_events
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map((event) => (
            <li key={event.id}>{formatWhen(event.created_at)} · {fulfillmentLabel(event.to_status)}{event.note ? ` · ${event.note}` : ""}</li>
          ))}
      </ol>
      {nextStep ? (
        <form action={markOrder} className="mt-6 grid max-w-md gap-3">
          <input type="hidden" name="orderId" value={order.id} />
          <input type="hidden" name="to" value={nextStep} />
          <label className="text-sm" htmlFor="note">Note, optional<textarea id="note" name="note" rows={2} className={fieldClass} /></label>
          <button className={primaryClass} type="submit">{nextLabel}</button>
        </form>
      ) : null}
    </main>
  );
}
