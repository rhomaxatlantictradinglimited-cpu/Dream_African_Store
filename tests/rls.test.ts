import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "../scripts/load-env";

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !serviceKey || !anonKey) {
  throw new Error("Start local Supabase and fill .env.local before running database tests.");
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const userEmail = `shopper-${Date.now()}@example.com`;
let userId = "";

after(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

test("visitors can read published pieces and not drafts, orders, stock, or uploads", async () => {
  const published = await anon.from("products").select("slug").eq("slug", "plum-hour-dress");
  assert.equal(published.error, null);
  assert.equal(published.data?.length, 1);

  const draft = await anon.from("products").select("slug").eq("slug", "unfinished-lace-dress");
  assert.equal(draft.error, null);
  assert.equal(draft.data?.length, 0);

  const orders = await anon.from("orders").select("id");
  assert.ok(orders.error);

  const stock = await anon.from("variant_stock").select("variant_id");
  assert.ok(stock.error);

  const upload = await anon.storage.from("product-images").upload(`blocked/${randomBytes(4).toString("hex")}.jpg`, Buffer.from("nope"), {
    contentType: "image/jpeg",
  });
  assert.ok(upload.error);

  const adjustment = await anon.rpc("apply_stock_adjustment", {
    p_variant_id: "00000000-0000-4000-8000-000000000000",
    p_delta: 1,
    p_reason: "Should fail",
    p_admin_id: null,
  });
  assert.ok(adjustment.error);

  const created = await admin.auth.admin.createUser({
    email: userEmail,
    password: "shopper-password-123",
    email_confirm: true,
  });
  if (!created.data.user) throw created.error;
  userId = created.data.user.id;
  const signedIn = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const session = await signedIn.auth.signInWithPassword({ email: userEmail, password: "shopper-password-123" });
  assert.equal(session.error, null);

  const userOrders = await signedIn.from("orders").select("id");
  assert.ok(userOrders.error);
  const userDrafts = await signedIn.from("products").select("id").eq("status", "draft");
  assert.equal(userDrafts.data?.length ?? 0, 0);
  const userStock = await signedIn.from("variant_stock").select("variant_id");
  assert.ok(userStock.error);
  const userUpload = await signedIn.storage.from("product-images").upload("blocked/user.jpg", Buffer.from("nope"), {
    contentType: "image/jpeg",
  });
  assert.ok(userUpload.error);
  const selfAdmin = await signedIn.from("admin_users").insert({ user_id: userId });
  assert.ok(selfAdmin.error);
});
