import test from "node:test";
import assert from "node:assert/strict";
import { designFor, sampleBlooms, tint } from "../src/lib/bouquet.ts";
import { parseBasket, confirmsMainFlowers } from "../src/lib/basket.ts";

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

test("a main shade is included first even outside the sample limit without changing quantities", () => {
  const focal = { name: "Rose", color: "Red", quantity: 1, main: true };
  const many = Array.from({ length: 26 }, () => ({ ...blooms[0] }));
  const sample = sampleBlooms([...many, focal]);
  assert.equal(sample.length, 25);
  assert.equal(sample[0], focal);
  assert.equal(sample.filter((b) => b === focal).length, 1);
  assert.equal(sampleBlooms([...blooms, focal]).length, 4);
});

test("legacy bouquets still load and stale main selections do not discard an order", () => {
  const entry = {
    label: "Bouquet",
    line: {
      variant: "finish",
      quantity: 1,
      stems: [{ variant: "rose", quantity: 2 }],
    },
    estimate: 30000,
  };
  const read = (main_variant) =>
    parseBasket(
      JSON.stringify([{ ...entry, line: { ...entry.line, main_variant } }]),
    )[0];
  assert.deepEqual(read(undefined), entry);
  assert.deepEqual(read("not-selected"), entry);
  assert.equal(read("rose").line.main_variant, "rose");
});

test("checkout requires the chosen variant on the correct bouquet in the server quote", () => {
  const legacy = { stems: [{ variant: "rose", quantity: 1 }] };
  const lines = [
    legacy,
    { variant: "tulip" },
    { ...legacy, main_variant: "rose" },
  ];
  const quote = (variant, bouquet) => ({
    items: [{ variant, customization: { bouquet, main_flower: true } }],
  });
  assert.ok(confirmsMainFlowers([legacy], { items: [] }));
  assert.ok(confirmsMainFlowers(lines, quote("rose", 2)));
  assert.ok(!confirmsMainFlowers(lines, quote("rose", 1)));
  assert.ok(!confirmsMainFlowers(lines, quote("tulip", 2)));
  assert.ok(!confirmsMainFlowers(lines, { items: [] }));
});
