"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createOrderToken,
  hashOrderToken,
  quoteBag,
  type QuoteItem,
  type QuoteLineInput,
} from "@/lib/commerce";
import { demoPaymentsEnabled, paymentMode } from "@/lib/payments/mode";
import { initializePaystackTransaction, verifyPaystackTransaction } from "@/lib/payments/paystack";

const TOKEN_COOKIE = "das_order_token";
const REF_COOKIE = "das_payment_ref";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 48,
};

export type CheckoutState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values: Record<string, string>;
  changes?: string[];
  removed?: string[];
  signature?: string;
  items?: QuoteItem[];
};

function isUsPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
}

const checkoutSchema = z.object({
  name: z.string().trim().min(2, { error: "Enter the name for this order." }),
  email: z.email({ error: "Enter a valid email address." }),
  phone: z
    .string()
    .trim()
    .max(20, { error: "That phone number is too long." })
    .refine(isUsPhone, { error: "Enter a U.S. phone number with an area code." }),
  fulfillment: z.enum(["delivery", "pickup"], { error: "Choose shipping or pickup." }),
  zoneId: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  address: z.string().optional(),
  landmark: z.string().optional(),
  acknowledgedSignature: z.string().optional(),
});

function formValues(formData: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && key !== "lines") values[key] = value;
  }
  return values;
}

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export async function quoteBagAction(lines: QuoteLineInput[]) {
  return quoteBag(lines);
}

export async function startCheckout(
  _previous: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const values = formValues(formData);
  const parsed = checkoutSchema.safeParse({
    name: values.name,
    email: values.email,
    phone: values.phone,
    fulfillment: values.fulfillment,
    zoneId: values.zoneId || undefined,
    city: values.city,
    state: values.state,
    postalCode: values.postalCode,
    address: values.address,
    landmark: values.landmark,
    acknowledgedSignature: values.acknowledgedSignature,
  });
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values };
  }

  const input = parsed.data;
  const errors: Record<string, string> = {};
  if (input.fulfillment === "delivery") {
    if (!input.zoneId) errors.zoneId = "Choose a shipping zone.";
    if (!input.city || input.city.trim().length < 2) errors.city = "Enter the city.";
    if (!input.state || !/^[A-Za-z]{2}$/.test(input.state.trim())) errors.state = "Choose a state.";
    if (!input.postalCode || !/^\d{5}(?:-\d{4})?$/.test(input.postalCode.trim())) {
      errors.postalCode = "Enter a ZIP code.";
    }
    if (!input.address || input.address.trim().length < 5) errors.address = "Enter the street address.";
  }
  if (Object.keys(errors).length > 0) {
    return { error: "Check the highlighted fields.", fieldErrors: errors, values };
  }

  let lines: QuoteLineInput[] = [];
  try {
    const rawLines = formData.get("lines");
    const parsedLines = z
      .array(
        z.object({
          variantId: z.uuid(),
          quantity: z.number().int().min(1).max(10),
          seenPricePesewas: z.number().int().nonnegative().optional(),
        }),
      )
      .parse(JSON.parse(typeof rawLines === "string" ? rawLines : "[]"));
    lines = parsedLines;
  } catch {
    return { error: "Your cart could not be read. Add the piece again.", values };
  }

  const quote = await quoteBag(lines);
  if (quote.items.length === 0) {
    return {
      error: quote.removed[0] ?? "Your cart is empty.",
      removed: quote.removed,
      values,
    };
  }
  if (quote.signature !== input.acknowledgedSignature) {
    return {
      error: quote.changes.length
        ? "Review the changes below before paying."
        : "The price or availability changed. Review the total and continue.",
      changes: quote.changes,
      removed: quote.removed,
      signature: quote.signature,
      items: quote.items,
      values,
    };
  }

  const token = createOrderToken();
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_pending_order", {
    p_customer: { name: input.name, email: input.email, phone: input.phone },
    p_lines: quote.items.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
    p_fulfillment_type: input.fulfillment,
    p_delivery_zone_id: input.fulfillment === "delivery" ? input.zoneId : null,
    p_town:
      input.fulfillment === "delivery"
        ? `${input.city?.trim()}, ${input.state?.trim().toUpperCase()} ${input.postalCode?.trim()}`
        : null,
    p_address: input.address ?? null,
    p_landmark: input.landmark ?? null,
    p_token_hash: hashOrderToken(token),
    p_provider: paymentMode(),
  });
  if (error) {
    return { error: "Checkout could not be completed. Nothing was reserved.", values };
  }
  const result = data as {
    ok: boolean;
    message?: string;
    payment_reference?: string;
    total_pesewas?: number;
  };
  if (!result.ok || !result.payment_reference) {
    return {
      error: result.message ?? "A piece in your cart needs attention.",
      changes: result.message ? [result.message] : undefined,
      values,
    };
  }

  const jar = await cookies();
  jar.set(TOKEN_COOKIE, token, cookieOptions);
  jar.set(REF_COOKIE, result.payment_reference, cookieOptions);

  if (paymentMode() === "paystack") {
    try {
      const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const session = await initializePaystackTransaction({
        email: input.email,
        amountPesewas: result.total_pesewas ?? 0,
        reference: result.payment_reference,
        callbackUrl: `${site}/checkout/return`,
      });
      redirect(session.authorizationUrl);
    } catch (caught) {
      if (typeof caught === "object" && caught && "digest" in caught) throw caught;
      await admin.rpc("confirm_payment", {
        p_reference: result.payment_reference,
        p_provider_status: "abandoned",
        p_amount: result.total_pesewas,
        p_currency: "USD",
        p_payload: { reason: "initialize_failed" },
        p_event_id: null,
      });
      return {
        error: caught instanceof Error ? caught.message : "Payment could not start. Nothing was charged.",
        values,
      };
    }
  }

  if (!demoPaymentsEnabled()) {
    return { error: "Demo payments are disabled in production.", values };
  }
  redirect("/checkout/demo");
}

export async function applyDemoPayment(outcome: "success" | "failed" | "pending" | "abandoned") {
  if (!demoPaymentsEnabled()) {
    return { error: "Demo payments are disabled in production." };
  }
  const jar = await cookies();
  const reference = jar.get(REF_COOKIE)?.value;
  const token = jar.get(TOKEN_COOKIE)?.value;
  if (!reference || !token) {
    return { error: "This checkout session has expired. Start again from your cart." };
  }
  const admin = createAdminClient();
  const { data: payment, error } = await admin
    .from("payments")
    .select("amount_pesewas, currency_code, provider, order_id")
    .eq("reference", reference)
    .maybeSingle();
  if (error || !payment || payment.provider !== "demo") {
    return { error: "This demo payment could not be found." };
  }
  const { data, error: confirmError } = await admin.rpc("confirm_payment", {
    p_reference: reference,
    p_provider_status: outcome,
    p_amount: payment.amount_pesewas,
    p_currency: payment.currency_code,
    p_payload: { source: "demo", outcome },
    p_event_id: null,
  });
  if (confirmError) return { error: "The demo payment could not be recorded." };
  const result = data as { ok?: boolean; message?: string; payment_status?: string };
  if (outcome === "success" && result.ok) {
    return { redirectTo: `/orders/${token}` };
  }
  if (outcome === "pending") {
    return { message: "The demo payment is still pending. No stock has been taken." };
  }
  return {
    message:
      outcome === "abandoned"
        ? "The demo payment was canceled and the reserved pieces were released."
        : "The demo payment failed and the reserved pieces were released.",
  };
}

export async function checkPayment(reference: string) {
  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, provider, status, amount_pesewas, currency_code, order_id")
    .eq("reference", reference)
    .maybeSingle();
  if (!payment) return { status: "missing" as const };

  if (payment.provider === "paystack" && payment.status !== "success") {
    const verified = await verifyPaystackTransaction(reference);
    const providerStatus =
      verified.status === "success"
        ? "success"
        : verified.status === "failed"
          ? "failed"
          : verified.status === "abandoned"
            ? "abandoned"
            : "pending";
    await admin.rpc("confirm_payment", {
      p_reference: reference,
      p_provider_status: providerStatus,
      p_amount: verified.amount,
      p_currency: verified.currency,
      p_payload: verified.raw,
      p_event_id: verified.id == null ? null : String(verified.id),
    });
  }

  const { data: order } = await admin
    .from("orders")
    .select("payment_status, status_token_hash")
    .eq("id", payment.order_id)
    .single();
  const jar = await cookies();
  const token = jar.get(TOKEN_COOKIE)?.value;
  if (order?.payment_status === "paid" && token && hashOrderToken(token) === order.status_token_hash) {
    return { status: "paid" as const, redirectTo: `/orders/${token}` };
  }
  if (order?.payment_status === "failed" || order?.payment_status === "cancelled") {
    return { status: order.payment_status };
  }
  return { status: "pending" as const };
}
