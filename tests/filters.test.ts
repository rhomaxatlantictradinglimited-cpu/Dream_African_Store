import assert from "node:assert/strict";
import test from "node:test";
import { filterProducts, parseFilters, type FilterProduct } from "../lib/catalog/filters";

const dress: FilterProduct = {
  id: "dress",
  slug: "two-tone",
  name: "Two Tone Dress",
  description: "A dress",
  fabric: "Satin",
  category: "dress",
  createdAt: "2026-11-01T00:00:00.000Z",
  variants: [
    {
      id: "black-m",
      sku: "TTD-BLACK-M",
      sizeLabel: "M",
      colourName: "Black",
      colourHex: "#111111",
      pricePesewas: 64000,
      availability: "in_stock",
    },
    {
      id: "rose-s",
      sku: "TTD-ROSE-S",
      sizeLabel: "S",
      colourName: "Rose",
      colourHex: "#C9898C",
      pricePesewas: 64000,
      availability: "in_stock",
    },
  ],
};

test("a rose and medium search does not match black/medium plus rose/small", () => {
  const filters = parseFilters({ colour: "Rose", size: "M" });
  assert.equal(filterProducts([dress], filters).length, 0);
});

test("rose and small matches the rose small variant only", () => {
  const filters = parseFilters({ colour: "rose", size: "S" });
  const [match] = filterProducts([dress], filters);
  assert.equal(match.variants.length, 1);
  assert.equal(match.variants[0].sku, "TTD-ROSE-S");
});

test("price and availability apply to the same variant", () => {
  const expensiveSoldOut: FilterProduct = {
    ...dress,
    id: "other",
    variants: [
      { ...dress.variants[0], id: "a", pricePesewas: 10000, availability: "sold_out", sizeLabel: "M", colourName: "Rose" },
      { ...dress.variants[1], id: "b", pricePesewas: 90000, availability: "in_stock", sizeLabel: "M", colourName: "Rose" },
    ],
  };
  const filters = parseFilters({ colour: "Rose", size: "M", max: "200", availability: "in_stock" });
  assert.equal(filterProducts([expensiveSoldOut], filters).length, 0);
});
