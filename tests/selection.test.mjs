import assert from "node:assert/strict";
import test from "node:test";
import {
  displaySelection,
  finishingVariant,
  optionCost,
  stemsInCart,
} from "../src/lib/selection.ts";

const options = [
  { id: "satin", group_key: "wrap", price_delta_centavos: 4000 },
  { id: "kraft", group_key: "wrap", price_delta_centavos: 1500 },
  { id: "ribbon", group_key: "trim", price_delta_centavos: 500 },
];

test("Every required group contributes to the minimum order price", () => {
  assert.equal(optionCost([]), 0);
  assert.equal(optionCost(options), 2000);
  assert.equal(optionCost(options, { wrap: "satin" }), 4500);
  assert.equal(optionCost(options, { wrap: "", trim: "ribbon" }), 2000);
});

const product = {
  fulfillment_mode: "ready_made",
  product_variants: [
    {
      id: "reserved",
      price_centavos: 10000,
      stock_on_hand: 1,
      reserved_qty: 1,
    },
    {
      id: "available",
      price_centavos: 30000,
      stock_on_hand: 1,
      reserved_qty: 0,
    },
  ],
  customization_options: options,
};

test("Cards and sorting use the cheapest available variant plus required choices", () => {
  const ready = displaySelection(product);
  assert.equal(ready.price, 32000);
  assert.equal(ready.cheapest.id, "available");
  assert.ok(ready.available);
  const made = displaySelection({
    ...product,
    fulfillment_mode: "made_to_order",
  });
  assert.equal(made.price, 12000);
  assert.ok(made.available);
});

test("Unavailable products remain distinguishable from missing variants", () => {
  const sold = displaySelection({
    ...product,
    product_variants: product.product_variants.slice(0, 1),
  });
  assert.equal(sold.available, false);
  assert.equal(sold.price, 12000);
  const empty = displaySelection({ ...product, product_variants: [] });
  assert.equal(empty.available, false);
  assert.equal(empty.cheapest, undefined);
});

test("stem availability includes loose stems and repeated bouquets except the one being edited", () => {
  const items = [
    { line: { variant: "rose", quantity: 5 } },
    { line: { quantity: 2, stems: [{ variant: "rose", quantity: 3 }] } },
    { line: { variant: "tulip", quantity: 10 } },
  ];
  assert.equal(stemsInCart(items, "rose"), 11);
  assert.equal(stemsInCart(items, "rose", 1), 5);
});

test("only a single configured assembly variant enables mixed bouquets", () => {
  const finish = {
    slug: "bouquet-finishing",
    fulfillment_mode: "made_to_order",
    product_variants: [{ id: "assembly" }],
  };
  assert.equal(finishingVariant(finish)?.id, "assembly");
  assert.equal(finishingVariant(), undefined);
  assert.equal(
    finishingVariant({ ...finish, fulfillment_mode: "ready_made" }),
    undefined,
  );
  assert.equal(
    finishingVariant({ ...finish, product_variants: [] }),
    undefined,
  );
  assert.equal(
    finishingVariant({
      ...finish,
      product_variants: [{ id: "a" }, { id: "b" }],
    }),
    undefined,
  );
});
