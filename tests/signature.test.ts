import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  verifyLegacyPaystackSignature,
  verifyTimestampedPaystackSignature,
} from "../lib/payments/signature";

test("legacy webhook signature matches the raw body", () => {
  const body = JSON.stringify({ event: "charge.success", data: { amount: 89000 } });
  const secret = "sk_test_secret";
  const header = createHmac("sha512", secret).update(body).digest("hex");
  assert.equal(verifyLegacyPaystackSignature(body, header, secret), true);
  assert.equal(verifyLegacyPaystackSignature(`${body} `, header, secret), false);
});

test("timestamped webhook signature uses t.rawBody and rejects old timestamps", () => {
  const body = "{\"event\":\"charge.success\"}";
  const secret = "whsec_test_secret";
  const now = 1_700_000_000;
  const digest = createHmac("sha512", secret).update(`${now}.${body}`).digest("hex");
  const header = `t=${now},v1=whk_test:${digest}`;
  assert.equal(verifyTimestampedPaystackSignature(body, header, secret, now), true);
  assert.equal(verifyTimestampedPaystackSignature(body, header, secret, now + 301), false);
});
