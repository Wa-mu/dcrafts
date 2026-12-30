export const CHANNELS = ["website", "pos", "instagram"] as const;
export type Channel = (typeof CHANNELS)[number];
export const PAYMENT_METHODS = ["cash", "transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const EXPENSE_CATEGORIES = [
  "packaging",
  "courier",
  "merchant_fee",
  "overhead",
  "materials",
  "other",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type FinanceFilters = {
  from: string;
  to: string;
  channel: Channel | "";
  method: PaymentMethod | "";
};

export function manilaToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

export function manilaMonthStart(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function isValidManilaDate(raw: unknown): raw is string {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }) === raw
  );
}

export function parseFinanceFilters(
  params: Record<string, string | string[] | undefined>,
): { filters: FinanceFilters; valid: boolean } {
  const today = manilaToday();
  const single = (k: string) =>
    Array.isArray(params[k]) ? params[k][0] : params[k];
  const rawFrom = single("from") ?? single("date");
  const rawTo = single("to") ?? single("date");
  const from = rawFrom === undefined || rawFrom === "" ? today : rawFrom;
  const to = rawTo === undefined || rawTo === "" ? from : rawTo;
  const channelRaw = String(single("channel") || "");
  const methodRaw = String(single("method") || "");
  const channel = CHANNELS.find((c) => c === channelRaw) ?? "";
  const method = PAYMENT_METHODS.find((m) => m === methodRaw) ?? "";
  const valid =
    isValidManilaDate(from) &&
    isValidManilaDate(to) &&
    from <= to &&
    channel === channelRaw &&
    method === methodRaw &&
    !Object.values(params).some(Array.isArray);
  return {
    filters: { from, to, channel, method },
    valid,
  };
}

export function parsePesos(raw: string) {
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export const channelNames = {
  pos: "Point of sale",
  instagram: "Instagram",
  website: "Website",
};
export type Activity = {
  id: string;
  orderId: string | null;
  number: string | null;
  source: Channel | null;
  kind:
    | "payment"
    | "refund"
    | "fulfillment"
    | "expense"
    | "direct"
    | "proof"
    | "unpaid";
  day: string;
  method: string | null;
  amount: number;
  reference: string | null;
  original: string | null;
  category: ExpenseCategory | null;
  ordered: string | null;
  received: string | null;
  fulfilled: string | null;
  delivery: number | null;
  cost: number | null;
  missing: string[] | null;
};

const basis = {
  payment: "verified",
  refund: "refund verified",
  fulfillment: "fulfilled",
  expense: "expense incurred",
  direct: "later of expense and fulfillment",
  proof: "open now, order date",
  unpaid: "open now, order date",
};

function contributionEntry(row: Activity) {
  if (!row.fulfilled || row.cost === null) return null;
  if (row.kind === "fulfillment") return row.amount - row.cost;
  if (row.kind === "direct" || row.kind === "refund") return -row.amount;
  return null;
}

export function summarize(rows: Activity[]) {
  const totals = {
    receipts: 0,
    refunds: 0,
    net: 0,
    unpaid: 0,
    proof: 0,
    expenses: 0,
    overhead: 0,
    unlinked: 0,
    courier: 0,
    fulfilled: 0,
    covered: 0,
    merchandise: 0,
    delivery: 0,
    coveredDelivery: 0,
    itemCosts: 0,
    direct: 0,
    linkedRefunds: 0,
    preFulfillmentRefunds: 0,
    contribution: 0,
  };
  const excluded = new Set<string>();
  for (const row of rows) {
    const { kind, amount, cost, delivery, fulfilled, orderId } = row;
    if (kind === "payment") totals.receipts += amount;
    if (kind === "refund") {
      totals.refunds += amount;
      if (!fulfilled) totals.preFulfillmentRefunds += amount;
    }
    if (kind === "unpaid" || kind === "proof") totals[kind] += amount;
    if (kind === "expense") {
      totals.expenses += amount;
      if (row.category === "courier") totals.courier += amount;
      if (row.category === "overhead") totals.overhead += amount;
      else if (!orderId) totals.unlinked += amount;
    }
    if (kind === "fulfillment") {
      totals.fulfilled++;
      totals.delivery += delivery ?? 0;
    }
    if (
      !fulfilled ||
      !orderId ||
      !["fulfillment", "direct", "refund"].includes(kind)
    )
      continue;
    if (cost === null) {
      excluded.add(orderId);
      continue;
    }
    if (kind === "fulfillment") {
      totals.covered++;
      totals.merchandise += amount - (delivery ?? 0);
      totals.coveredDelivery += delivery ?? 0;
      totals.itemCosts += cost;
    }
    if (kind === "direct") totals.direct += amount;
    if (kind === "refund") totals.linkedRefunds += amount;
    totals.contribution += contributionEntry(row) ?? 0;
  }
  totals.net = totals.receipts - totals.refunds;
  if (!Object.values(totals).every(Number.isSafeInteger))
    throw new Error("Choose a smaller range to report exact totals.");
  return { ...totals, excluded: [...excluded] };
}

function csvCell(value: string | number | null) {
  const raw = String(value ?? "");
  // Protect text fields from spreadsheet formulas while keeping negative amounts numeric.
  const safe =
    typeof value === "string" && /^\s*[=+@-]|^[\t\r\n]/.test(raw)
      ? "'" + raw
      : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function financeCsv(
  rows: Activity[],
  filters: FinanceFilters,
  showContribution: boolean,
) {
  const summary = summarize(rows);
  const context = [
    "PHP",
    "Asia/Manila",
    filters.from,
    filters.to,
    filters.channel || "all",
    filters.method || "all",
  ];
  const lines = [
    [
      "record_type",
      "record_id",
      "order_id",
      "order_number",
      "channel",
      "method",
      "reference",
      "original_id",
      "category",
      "date_basis",
      "date",
      "ordered",
      "received",
      "fulfilled",
      "amount_centavos",
      "net_collections_centavos",
      "expenses_centavos",
      "unpaid_centavos",
      "proof_centavos",
      "delivery_centavos",
      "item_cost_centavos",
      "missing_line_ids",
      ...(showContribution ? ["estimated_contribution_centavos"] : []),
      "currency",
      "timezone",
      "filter_from",
      "filter_to",
      "filter_channel",
      "filter_order_method",
    ],
    ...rows.map((r) => [
      r.kind,
      r.id,
      r.orderId,
      r.number,
      r.source,
      r.method,
      r.reference,
      r.original,
      r.category,
      basis[r.kind],
      r.day,
      r.ordered,
      r.received,
      r.fulfilled,
      r.amount,
      r.kind === "refund" ? -r.amount : r.kind === "payment" ? r.amount : null,
      r.kind === "expense" ? r.amount : null,
      r.kind === "unpaid" ? r.amount : null,
      r.kind === "proof" ? r.amount : null,
      r.delivery,
      r.kind === "fulfillment" ? r.cost : null,
      r.missing?.join(" ") ?? null,
      ...(showContribution ? [contributionEntry(r)] : []),
      ...context,
    ]),
    [
      "summary",
      ...Array(8).fill(""),
      "period and open orders",
      ...Array(5).fill(""),
      summary.net,
      summary.expenses,
      summary.unpaid,
      summary.proof,
      summary.delivery,
      summary.itemCosts,
      "",
      ...(showContribution ? [summary.contribution] : []),
      ...context,
    ],
  ];
  return lines.map((line) => line.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
