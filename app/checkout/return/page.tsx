import { cookies } from "next/headers";
import { PaymentPending } from "@/components/payment-pending";
import { live } from "@/lib/request";

export const instant = false;

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const fromQuery = (Array.isArray(query.reference) ? query.reference[0] : query.reference)
    || (Array.isArray(query.trxref) ? query.trxref[0] : query.trxref);
  const jar = await cookies();
  const reference = fromQuery || jar.get("das_payment_ref")?.value || "";
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="font-serif text-5xl text-espresso">Confirming your payment</h1>
      <span aria-hidden="true" className="mt-4 block h-px w-16 bg-gradient-to-r from-gold to-brand" />
      {reference ? <PaymentPending reference={reference} /> : <p className="mt-4">We could not find the payment reference.</p>}
    </main>
  );
}
