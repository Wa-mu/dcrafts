import test from "node:test";
import assert from "node:assert/strict";
import {
  parseFinanceFilters,
  parsePesos,
  summarize,
  financeCsv,
} from "../src/lib/finance.ts";

const day = "2026-12-30";
const filters = { from: day, to: day, channel: "", method: "" };
const row = {
  id: "payment",
  orderId: "one",
  number: "DC-1234",
  source: "pos",
  kind: "payment",
  day,
  method: "cash",
  amount: 60000,
  reference: null,
  original: null,
  category: null,
  ordered: day,
  received: day,
  fulfilled: day,
  delivery: null,
  cost: 20000,
  missing: null,
};

test("Manila dates, payment filters and exact centavos", () => {
  assert.equal(parsePesos("65.09"), 6509);
  assert.equal(parsePesos("0.1"), 10);
  for (const value of ["-1", "0.001", "1e5", "1,000.00", ""])
    assert.equal(parsePesos(value), null);
  assert.equal(parseFinanceFilters({ date: "2028-02-29" }).valid, true);
  for (const q of [
    { date: "2026-02-29" },
    { channel: "staff" },
    { method: "POS" },
    { from: "2026-01-02", to: "2026-01-01" },
    { method: ["transfer", "cash"] },
  ])
    assert.equal(parseFinanceFilters(q).valid, false);
});

test("Missing costs exclude the whole order and related postings only from contribution", () => {
  const unknown = {
    ...row,
    orderId: "unknown",
    cost: null,
    missing: ["line-one"],
  };
  const t = summarize([
    { ...row, kind: "fulfillment", delivery: 5000 },
    { ...row, kind: "direct", amount: 2000 },
    { ...row, kind: "refund" },
    { ...unknown, kind: "fulfillment" },
    { ...unknown, kind: "refund" },
    { ...unknown, kind: "direct", amount: 2000 },
    {
      ...row,
      kind: "refund",
      fulfilled: null,
      orderId: "cancelled",
      cost: null,
    },
  ]);
  assert.equal(t.contribution, -22000);
  assert.equal(t.itemCosts, 20000);
  assert.equal(t.refunds, 180000);
  assert.equal(t.preFulfillmentRefunds, 60000);
  assert.deepEqual(t.excluded, ["unknown"]);
  assert.equal(t.covered, 1);
  assert.equal(t.fulfilled, 2);
  assert.equal(summarize([{ ...row, kind: "refund" }]).contribution, -60000);
});

test("Each posting affects its own column. Dashboard and export reconcile exactly", () => {
  const rows = [
    row,
    {
      ...row,
      id: "second",
      method: "transfer",
      source: "instagram",
      amount: 75000,
    },
    { ...row, kind: "refund", id: "return", reference: " =1+1" },
    { ...row, kind: "proof", fulfilled: null, source: "website" },
    { ...row, kind: "unpaid", fulfilled: null, source: "website" },
    { ...row, kind: "expense", amount: 8000, category: "courier" },
    {
      ...row,
      kind: "expense",
      amount: -5000,
      category: "overhead",
      orderId: null,
    },
    { ...row, kind: "direct", amount: 8000, category: "courier" },
    { ...row, kind: "fulfillment", delivery: 1000 },
  ];
  const totals = summarize(rows);
  assert.equal(totals.net, 75000);
  assert.equal(totals.expenses, 3000);
  assert.equal(totals.contribution, -28000);
  const csv = financeCsv(rows, filters, true);
  assert.ok(csv.includes('"\' =1+1"'));
  const [headers, ...lines] = csv
    .trim()
    .split("\r\n")
    .map((line) => line.slice(1, -1).split('","'));
  for (const line of lines) assert.equal(line.length, headers.length);
  const summary = lines.pop();
  for (const [column, expected] of Object.entries({
    net_collections: totals.net,
    estimated_contribution: totals.contribution,
    expenses: totals.expenses,
    unpaid: totals.unpaid,
    proof: totals.proof,
    item_cost: totals.itemCosts,
  })) {
    const index = headers.indexOf(column + "_centavos");
    assert.equal(Number(summary[index]), expected);
    assert.equal(
      lines.reduce((sum, line) => sum + Number(line[index]), 0),
      expected,
    );
  }
  assert.ok(
    !financeCsv(rows, filters, false).includes("estimated_contribution"),
  );
});
