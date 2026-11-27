import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;

export default async function AdminHome() {
  await live();
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("admin_dashboard_stats");
  if (error) throw new Error(error.message);
  const stats = data as {
    paid_sales_pesewas: number;
    paid_order_count: number;
    awaiting_count: number;
    low_stock_count: number;
    review_count: number;
  };
  const cards = [
    { href: "/admin/orders?payment=paid", label: "Paid sales", value: formatMoney(Number(stats.paid_sales_pesewas)), note: `${stats.paid_order_count} paid orders` },
    { href: "/admin/orders?fulfillment=open", label: "Awaiting fulfillment", value: String(stats.awaiting_count), note: "Paid and not completed" },
    { href: "/admin/inventory", label: "Low stock", value: String(stats.low_stock_count), note: "Published sizes at or below the threshold" },
    { href: "/admin/orders?review=1", label: "Needs review", value: String(stats.review_count), note: "Paid orders that need a decision" },
  ];
  return (
    <main>
      <h1 className="font-serif text-5xl">Today</h1>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <li key={card.href}>
            <Link href={card.href} className="block border border-line bg-white p-5 hover:bg-rose">
              <p className="text-sm text-muted">{card.label}</p>
              <p className="mt-2 font-serif text-4xl">{card.value}</p>
              <p className="mt-2 text-sm text-muted">{card.note}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
