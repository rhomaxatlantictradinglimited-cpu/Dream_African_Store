import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { loadSettings } from "@/lib/catalog/load";
import { paymentMode } from "@/lib/payments/mode";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  await live();
  const { settings, zones } = await loadSettings();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-5xl">Checkout</h1>
      <p className="mt-3 max-w-xl text-muted">Guest checkout. We will show the full total before payment.</p>
      <div className="mt-8">
        <CheckoutForm settings={settings} zones={zones} mode={paymentMode()} />
      </div>
    </main>
  );
}
