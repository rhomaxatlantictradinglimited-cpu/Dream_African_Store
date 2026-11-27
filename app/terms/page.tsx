import type { Metadata } from "next";
import Link from "next/link";
import { loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for shopping at DREAM AFRICAN STORE.",
};

export default async function TermsPage() {
  await live();
  const { settings } = await loadSettings();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Company</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">Terms</h1>
      <span aria-hidden="true" className="mt-3 block h-px w-16 bg-gradient-to-r from-gold to-brand" />

      <div className="mt-8 space-y-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Orders</h2>
          <p className="mt-4">
            Placing an order creates a request to buy the listed pieces at the prices shown at checkout,
            plus shipping and any sales tax displayed there. Stock is held briefly while you pay. If payment
            is not completed before the hold expires, the order may need review or may not be fulfillable.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Pricing and payment</h2>
          <p className="mt-4">
            Prices are in US dollars. Payment is processed by the store&apos;s payment provider. Demo
            checkout is for local testing only and is refused in production.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Shipping, pickup, and returns</h2>
          <p className="mt-4">
            Shipping zones, pickup, tax, and returns notes are published on{" "}
            <Link href="/shipping" className="font-medium text-brand underline underline-offset-2">
              Shipping and pickup
            </Link>
            . Those details control what is offered at checkout.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Order status links</h2>
          <p className="mt-4">
            Each order has a private status link. Anyone with that link can view the order. Keep it private.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Privacy</h2>
          <p className="mt-4">
            How order and cart data is handled is described on the{" "}
            <Link href="/privacy" className="font-medium text-brand underline underline-offset-2">
              Privacy
            </Link>{" "}
            page.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Contact</h2>
          <p className="mt-4">
            {settings.contactEmail ? (
              <>
                Questions about an order or these terms:{" "}
                <Link href={`mailto:${settings.contactEmail}`} className="underline">
                  {settings.contactEmail}
                </Link>
                .
              </>
            ) : (
              <>
                Contact details appear on the{" "}
                <Link href="/contact" className="underline">
                  Contact
                </Link>{" "}
                page when the owner adds them in Settings.
              </>
            )}
          </p>
        </section>
      </div>
    </main>
  );
}
