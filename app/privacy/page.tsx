import type { Metadata } from "next";
import Link from "next/link";
import { loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = {
  title: "Privacy",
  description: "How DREAM AFRICAN STORE handles order and browsing data.",
};

export default async function PrivacyPage() {
  await live();
  const { settings } = await loadSettings();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Company</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">Privacy</h1>

      <div className="mt-8 space-y-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">What we collect</h2>
          <p className="mt-4">
            When you place an order, we store the name, email, phone number, and shipping or pickup
            details you enter so we can fulfill and update that order. Payment card details are
            handled by the payment provider; this store does not store full card numbers.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Cart on your device</h2>
          <p className="mt-4">
            Your shopping cart is saved in this browser&apos;s local storage so it can persist across
            refreshes. It is cleared after a successful payment on the order page. We do not sync the
            cart to a customer account.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Order status links</h2>
          <p className="mt-4">
            Each order has a private status link. Anyone with that link can view the order. Keep it
            private the same way you would keep a tracking number private.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-3xl font-semibold text-ink">Contact</h2>
          <p className="mt-4">
            {settings.contactEmail ? (
              <>
                Questions about your data:{" "}
                <Link href={`mailto:${settings.contactEmail}`} className="underline">
                  {settings.contactEmail}
                </Link>
                .
              </>
            ) : (
              <>
                Contact details for privacy questions appear on the{" "}
                <Link href="/contact" className="underline">
                  Contact
                </Link>{" "}
                page when the owner adds them in Settings.
              </>
            )}{" "}
            Store terms are on the{" "}
            <Link href="/terms" className="underline">
              Terms
            </Link>{" "}
            page.
          </p>
        </section>
      </div>
    </main>
  );
}
