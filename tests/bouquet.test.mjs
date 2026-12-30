import test from "node:test";
import assert from "node:assert/strict";
import { designFor, sampleBlooms, tint } from "../src/lib/bouquet.ts";
import { parseBasket } from "../src/lib/basket.ts";

const blooms = [
  { name: "Daisy", color: "Blue", quantity: 2 },
  { name: "Daisy", color: "Pink", quantity: 1 },
];
const design = designFor(blooms, [
  { group_key: "wrap", label: "Ivory paper" },
  { group_key: "ribbon", label: "Red satin" },
]);

test("preview preserves stem counts, mixed shades and finish colors", () => {
  assert.deepEqual(
    sampleBlooms(blooms).map((b) => b.color),
    ["Blue", "Pink", "Blue"],
  );
  assert.equal(tint(design.wrap), tint("Ivory"));
  assert.equal(tint(design.ribbon), tint("Red"));
  assert.notEqual(tint(design.wrap), tint(design.ribbon));
  assert.equal(tint("Custom fabric"), tint("Unknown"));
});
test("large samples bound the drawing and include less frequent colors", () => {
  const sample = sampleBlooms([{ ...blooms[0], quantity: 99 }, blooms[1]]);
  assert.equal(sample.length, 25);
  assert.ok(sample.includes(blooms[1]));
});
test("cart recovers valid items even if the local illustration is malformed", () => {
  const item = {
    label: "Sample",
    line: { variant: "v", quantity: 1 },
    estimate: 30000,
  };
  const roundTrip = (design) =>
    parseBasket(JSON.stringify([{ ...item, design }]))[0];
  assert.deepEqual(roundTrip(design).design, design);
  assert.deepEqual(
    roundTrip({ blooms: [null], wrap: "Blue", ribbon: "Pink" }),
    item,
  );
  assert.deepEqual(roundTrip(null), item);
});
