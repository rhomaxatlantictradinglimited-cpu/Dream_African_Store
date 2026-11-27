import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { after, before, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadEnv } from "../scripts/load-env";

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  throw new Error("Start local Supabase and fill .env.local before running database tests.");
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let productId = "";
let plumMedium = "";
let otherSku = "";
let adminUserId = "";

function tokenHash() {
  return createHash("sha256").update(randomBytes(32)).digest("hex");
}

function checkout(lines: { variant_id: string; quantity: number }[]) {
  return admin.rpc("create_pending_order", {
    p_customer: { name: "Ama Mensah", email: "ama@example.com", phone: "2125550100" },
    p_lines: lines,
    p_fulfillment_type: "pickup",
    p_delivery_zone_id: null,
    p_town: null,
    p_address: null,
    p_landmark: null,
    p_token_hash: tokenHash(),
    p_provider: "demo",
  });
}

let previousPickup: {
  pickup_enabled: boolean;
  pickup_name: string | null;
  pickup_address: string | null;
} | null = null;

before(async () => {
  const current = await admin
    .from("store_settings")
    .select("pickup_enabled, pickup_name, pickup_address")
    .eq("id", 1)
    .single();
  if (current.error || !current.data) throw current.error;
  previousPickup = current.data;
  await admin
    .from("store_settings")
    .update({
      pickup_enabled: true,
      pickup_name: "Test studio",
      pickup_address: "Test studio, United States",
    })
    .eq("id", 1);

  const product = await admin
    .from("products")
    .insert({
      slug: `race-dress-${Date.now()}`,
      name: "Race Dress",
      description: "Test dress",
      fabric: "Satin",
      care: "Dry clean",
      fit_note: "Close fit",
      category: "dress",
      status: "published",
    })
    .select("id")
    .single();
  if (product.error || !product.data) throw product.error;
  productId = product.data.id;

  const variants = await admin
    .from("product_variants")
    .insert([
      {
        product_id: productId,
        sku: `RACE-PLUM-M-${Date.now()}`,
        size_label: "M",
        colour_name: "Plum",
        colour_hex: "#5C2E45",
        price_pesewas: 89000,
      },
      {
        product_id: productId,
        sku: `RACE-IVORY-S-${Date.now()}`,
        size_label: "S",
        colour_name: "Ivory",
        colour_hex: "#F3E6D4",
        price_pesewas: 45000,
      },
    ])
    .select("id, sku");
  if (variants.error || !variants.data) throw variants.error;
  plumMedium = variants.data[0].id;
  otherSku = variants.data[1].id;
  const stock = await admin.from("variant_stock").insert([
    { variant_id: plumMedium, on_hand: 1 },
    { variant_id: otherSku, on_hand: 0 },
  ]);
  if (stock.error) throw stock.error;

  const owner = await admin.auth.admin.createUser({
    email: `owner-${Date.now()}@example.com`,
    password: "local-test-password",
    email_confirm: true,
  });
  if (owner.error || !owner.data.user) throw owner.error;
  adminUserId = owner.data.user.id;
  const membership = await admin.from("admin_users").insert({ user_id: adminUserId });
  if (membership.error) throw membership.error;
});

after(async () => {
  if (previousPickup) {
    await admin.from("store_settings").update(previousPickup).eq("id", 1);
  }
  await admin.from("products").delete().eq("id", productId);
  await admin.from("admin_users").delete().eq("user_id", adminUserId);
  await admin.auth.admin.deleteUser(adminUserId);
});

async function resetPlum(onHand: number) {
  await admin.from("inventory_reservations").delete().eq("variant_id", plumMedium);
  await admin.from("variant_stock").update({ on_hand: onHand }).eq("variant_id", plumMedium);
}

test("only one shopper can reserve the last plum medium", async () => {
  await resetPlum(1);
  const [first, second] = await Promise.all([
    checkout([{ variant_id: plumMedium, quantity: 1 }]),
    checkout([{ variant_id: plumMedium, quantity: 1 }]),
  ]);
  const results = [first.data, second.data] as { ok: boolean }[];
  assert.equal(first.error, null);
  assert.equal(second.error, null);
  assert.equal(results.filter((result) => result.ok).length, 1);
  assert.equal(results.filter((result) => !result.ok).length, 1);
  const holds = await admin
    .from("inventory_reservations")
    .select("id", { count: "exact", head: true })
    .eq("variant_id", plumMedium)
    .eq("status", "held");
  assert.equal(holds.count, 1);
  const stock = await admin.from("variant_stock").select("on_hand").eq("variant_id", plumMedium).single();
  assert.equal(stock.data?.on_hand, 1);
});

test("a failed multi-item checkout leaves no partial reservation", async () => {
  await resetPlum(4);
  const before = await admin.from("orders").select("id", { count: "exact", head: true });
  const result = await checkout([
    { variant_id: plumMedium, quantity: 1 },
    { variant_id: otherSku, quantity: 1 },
  ]);
  assert.equal(result.error, null);
  assert.equal((result.data as { ok: boolean }).ok, false);
  const after = await admin.from("orders").select("id", { count: "exact", head: true });
  assert.equal(after.count, before.count);
  const holds = await admin.from("inventory_reservations").select("id").eq("variant_id", otherSku);
  assert.equal(holds.data?.length, 0);
});

test("a duplicate payment confirmation does not change stock twice", async () => {
  await resetPlum(5);
  const created = await checkout([{ variant_id: plumMedium, quantity: 1 }]);
  const order = created.data as { ok: boolean; payment_reference: string; order_id: string };
  assert.equal(order.ok, true);
  const payload = {
    p_reference: order.payment_reference,
    p_provider_status: "success",
    p_amount: 89000,
    p_currency: "USD",
    p_payload: { source: "test" },
    p_event_id: `evt-${order.payment_reference}`,
  };
  const first = await admin.rpc("confirm_payment", payload);
  const second = await admin.rpc("confirm_payment", payload);
  assert.equal((first.data as { ok: boolean }).ok, true);
  assert.equal((second.data as { already_confirmed?: boolean }).already_confirmed, true);
  const stock = await admin.from("variant_stock").select("on_hand").eq("variant_id", plumMedium).single();
  assert.equal(stock.data?.on_hand, 4);
  const paid = await admin.from("orders").select("payment_status, total_pesewas").eq("id", order.order_id).single();
  assert.equal(paid.data?.payment_status, "paid");
  assert.equal(paid.data?.total_pesewas, 89000);
});

test("an owner can publish a dress, take a demo order, and mark pickup ready", async () => {
  const draft = await admin
    .from("products")
    .insert({
      slug: `owner-dress-${Date.now()}`,
      name: "Owner Dress",
      description: "Draft then published",
      fabric: "Crepe",
      care: "Dry clean",
      fit_note: "Straight",
      category: "dress",
      status: "draft",
    })
    .select("id")
    .single();
  if (!draft.data) throw draft.error;
  const published = await admin.from("products").update({ status: "published" }).eq("id", draft.data.id);
  assert.equal(published.error, null);
  const variant = await admin
    .from("product_variants")
    .insert({
      product_id: draft.data.id,
      sku: `OWN-PLUM-M-${Date.now()}`,
      size_label: "M",
      colour_name: "Plum",
      colour_hex: "#5C2E45",
      price_pesewas: 50000,
    })
    .select("id")
    .single();
  if (!variant.data) throw variant.error;
  await admin.from("variant_stock").insert({ variant_id: variant.data.id, on_hand: 3 });
  const created = await admin.rpc("create_pending_order", {
    p_customer: { name: "Akua Boateng", email: "akua@example.com", phone: "6465550199" },
    p_lines: [{ variant_id: variant.data.id, quantity: 1 }],
    p_fulfillment_type: "pickup",
    p_delivery_zone_id: null,
    p_town: null,
    p_address: null,
    p_landmark: null,
    p_token_hash: tokenHash(),
    p_provider: "demo",
  });
  const order = created.data as { ok: boolean; order_id: string; payment_reference: string };
  assert.equal(order.ok, true);
  const paid = await admin.rpc("confirm_payment", {
    p_reference: order.payment_reference,
    p_provider_status: "success",
    p_amount: 50000,
    p_currency: "USD",
    p_payload: {},
    p_event_id: null,
  });
  assert.equal((paid.data as { ok: boolean }).ok, true);
  const marked = await admin.rpc("mark_fulfillment", {
    p_order_id: order.order_id,
    p_to_status: "ready_for_pickup",
    p_admin_id: adminUserId,
    p_note: "Ready at the studio",
  });
  assert.equal((marked.data as { ok: boolean }).ok, true);
  const saved = await admin
    .from("orders")
    .select("fulfillment_status, payment_status, order_items(sku)")
    .eq("id", order.order_id)
    .single();
  assert.equal(saved.data?.fulfillment_status, "ready_for_pickup");
  assert.equal(saved.data?.payment_status, "paid");
  const stock = await admin.from("variant_stock").select("on_hand").eq("variant_id", variant.data.id).single();
  assert.equal(stock.data?.on_hand, 2);
  await admin.from("products").delete().eq("id", draft.data.id);
});

test("payment after a released hold is flagged when stock is gone", async () => {
  await resetPlum(1);
  const created = await checkout([{ variant_id: plumMedium, quantity: 1 }]);
  const order = created.data as { ok: boolean; order_id: string; payment_reference: string };
  await admin.from("inventory_reservations").update({ status: "released" }).eq("order_id", order.order_id);
  await admin.from("variant_stock").update({ on_hand: 0 }).eq("variant_id", plumMedium);
  const paid = await admin.rpc("confirm_payment", {
    p_reference: order.payment_reference,
    p_provider_status: "success",
    p_amount: 89000,
    p_currency: "USD",
    p_payload: {},
    p_event_id: null,
  });
  assert.equal((paid.data as { needs_review?: boolean }).needs_review, true);
  const saved = await admin.from("orders").select("payment_status, needs_review").eq("id", order.order_id).single();
  assert.equal(saved.data?.payment_status, "paid");
  assert.equal(saved.data?.needs_review, true);
  const stock = await admin.from("variant_stock").select("on_hand").eq("variant_id", plumMedium).single();
  assert.equal(stock.data?.on_hand, 0);
});

void (0 as unknown as SupabaseClient);
