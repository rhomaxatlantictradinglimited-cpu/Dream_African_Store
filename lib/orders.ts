import { createAdminClient } from "@/lib/supabase/admin";
import { hashOrderToken } from "@/lib/commerce";

export async function loadOrderByToken(token: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(
      "id, reference, customer_name, customer_email, fulfillment_type, zone_name, town, address_line, landmark, delivery_fee_pesewas, subtotal_pesewas, tax_pesewas, total_pesewas, currency_code, payment_status, fulfillment_status, needs_review, review_reason, created_at, order_items(id, product_name, sku, size_label, colour_name, quantity, unit_price_pesewas), fulfillment_events(id, to_status, note, created_at)",
    )
    .eq("status_token_hash", hashOrderToken(token))
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
