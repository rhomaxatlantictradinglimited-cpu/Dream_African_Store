import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney, fulfillmentLabel, paymentLabel } from "@/lib/format";
import { live } from "@/lib/request";
import { fieldClass } from "@/components/styles";

export const instant = false;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q : "";
  const payment = typeof query.payment === "string" ? query.payment : "";
  const fulfillment = typeof query.fulfillment === "string" ? query.fulfillment : "";
  const review = query.review === "1";
  const admin = createAdminClient();
  let request = admin
    .from("orders")
    .select("id, reference, customer_name, total_pesewas, payment_status, fulfillment_status, needs_review, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) request = request.ilike("reference", `%${q}%`);
  if (payment) request = request.eq("payment_status", payment);
  if (fulfillment === "open") {
    request = request.eq("payment_status", "paid").in("fulfillment_status", ["unfulfilled", "dispatched", "ready_for_pickup"]);
  }
  if (review) request = request.eq("needs_review", true);
  const { data } = await request;
  return (
    <main>
      <h1 className="font-serif text-5xl">Orders</h1>
      <form className="mt-6 flex flex-wrap gap-3" action="/admin/orders">
        <label className="text-sm" htmlFor="q">Reference
          <input id="q" name="q" defaultValue={q} className={fieldClass} />
        </label>
        <button className="self-end border border-espresso/20 px-4 py-3 text-sm" type="submit">Search</button>
      </form>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {(data ?? []).map((order) => (
          <li key={order.id}>
            <Link href={`/admin/orders/${order.id}`} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr_auto] sm:items-center">
              <span className="font-medium">{order.reference}</span>
              <span className="text-sm text-muted">{order.customer_name} · {paymentLabel(order.payment_status)} · {fulfillmentLabel(order.fulfillment_status)}{order.needs_review ? " · Review" : ""}</span>
              <span className="text-sm">{formatMoney(order.total_pesewas)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {(data ?? []).length === 0 ? <p className="mt-6 text-sm text-muted">No orders match.</p> : null}
    </main>
  );
}
