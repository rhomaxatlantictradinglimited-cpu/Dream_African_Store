import assert from "node:assert/strict";
import test from "node:test";
import { salesTaxCents } from "../lib/format";

test("sales tax is zero until a rate is set", () => {
  assert.equal(salesTaxCents(89000, 0), 0);
});

test("sales tax rounds merchandise to the nearest cent", () => {
  assert.equal(salesTaxCents(89000, 8875), 7899);
});
