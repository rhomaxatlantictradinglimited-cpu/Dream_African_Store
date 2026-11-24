import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPaystackWebhook } from "@/lib/payments/signature";
import { verifyPaystackTransaction } from "@/lib/payments/paystack";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const valid = verifyPaystackWebhook({
    rawBody,
    timestampedHeader: request.headers.get("paystack-signature"),
    legacyHeader: request.headers.get("x-paystack-signature"),
    webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET,
    secretKey: process.env.PAYSTACK_SECRET_KEY,
  });
  if (!valid) return new Response("Invalid signature", { status: 401 });

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody) as { event?: string; data?: { reference?: string } };
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (event.event !== "charge.success" || !event.data?.reference) {
    return Response.json({ received: true });
  }

  try {
    const verified = await verifyPaystackTransaction(event.data.reference);
    if (verified.status !== "success") return Response.json({ received: true });
    const admin = createAdminClient();
    const { error } = await admin.rpc("confirm_payment", {
      p_reference: event.data.reference,
      p_provider_status: "success",
      p_amount: verified.amount,
      p_currency: verified.currency,
      p_payload: verified.raw,
      p_event_id: verified.id == null ? null : String(verified.id),
    });
    if (error) return new Response("Could not confirm payment", { status: 500 });
    return Response.json({ received: true });
  } catch {
    return new Response("Verification failed", { status: 500 });
  }
}
