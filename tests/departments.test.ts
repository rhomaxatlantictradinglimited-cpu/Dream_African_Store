import assert from "node:assert/strict";
import test from "node:test";
import { categoryLabel, departmentFromParam, productCategories, visibleDepartments } from "../lib/format";

test("clothes, shoes, and wigs stay available without beauty or accessories", () => {
  const visible = visibleDepartments([{ category: "dress" }, { category: "skirt" }]).map((item) => item.slug);
  assert.deepEqual(visible, ["clothes", "shoes", "wigs"]);
});

test("beauty and accessories appear only when published products use those categories", () => {
  const visible = visibleDepartments([{ category: "dress" }, { category: "beauty" }, { category: "accessory" }]).map(
    (item) => item.slug,
  );
  assert.deepEqual(visible, ["clothes", "shoes", "wigs", "beauty", "accessories"]);
});

test("the former fashion department opens clothes", () => {
  assert.equal(departmentFromParam("fashion").slug, "clothes");
  assert.equal(departmentFromParam(undefined).slug, "clothes");
});

test("product categories cover the shop departments", () => {
  assert.deepEqual(
    productCategories.map((category) => category.value),
    ["dress", "co_ord", "top", "skirt", "shoe", "wig", "beauty", "accessory"],
  );
  assert.equal(categoryLabel("shoe"), "Shoes");
  assert.equal(categoryLabel("wig"), "Wigs");
});
