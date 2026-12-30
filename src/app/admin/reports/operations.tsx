import Link from "next/link";
import { money } from "@/lib/basket";
import { EXPENSE_CATEGORIES, manilaToday } from "@/lib/finance";
import { Entry, CountCash, Pesos } from "./entry";
import type { StaffClient } from "./data";

type Props = { client: StaffClient; day: string };
function time(stamp: string) {
  return new Date(stamp).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Day({
  day,
  label = "Business date",
  future = false,
}: {
  day: string;
  label?: string;
  future?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name="day"
        type="date"
        required
        max={future ? undefined : manilaToday()}
        defaultValue={day}
      />
    </label>
  );
}
function Reason({
  optional = false,
  label = "Reason",
}: {
  optional?: boolean;
  label?: string;
}) {
  return (
    <label>
      {label}
      {optional ? " (optional)" : ""}
      <input name="reason" minLength={2} maxLength={220} required={!optional} />
    </label>
  );
}
function Reverse({
  day,
  id,
  expense = false,
}: {
  day: string;
  id: string;
  expense?: boolean;
}) {
  return (
    <details>
      <summary>Reverse entry</summary>
      <Entry
        op={expense ? "reverse_expense" : "reverse_movement"}
        command={crypto.randomUUID()}
        original={id}
        label="Confirm reversal"
      >
        <p>
          This adds an opposite entry and keeps the original. Any linked drawer
          payment is reversed too.
        </p>
        <Day day={day} label="Reversal date" />
        <Reason />
      </Entry>
    </details>
  );
}

// Page through all rates and day entries instead of assuming a single REST response is complete.
async function allRows<T>(query: {
  range: (
    first: number,
    last: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>;
}) {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await query.range(offset, offset + 499);
    if (error || !data) throw new Error("Finance records unavailable.");
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function Drawer({ client, day }: Props) {
  const [preview, closes, movements] = await Promise.all([
    client.rpc("preview_drawer_cash", { business_date_input: day }),
    allRows(
      client
        .from("daily_cash_closes")
        .select(
          "*,profiles(display_name),drawer_adjustments(id,posted_at,delta_centavos,payment_id,movement_id)",
        )
        .eq("business_date", day)
        .order("cutoff_at", { ascending: false })
        .order("id"),
    ),
    allRows(
      client
        .from("cash_movements")
        .select("*,profiles(display_name),expenses(id)")
        .eq("business_date", day)
        .order("created_at", { ascending: false })
        .order("id"),
    ),
  ]);
  if (preview.error) throw new Error("Cash records unavailable.");
  const totals = preview.data as Record<string, number>;
  const original = closes.find((c) => !c.correction_of);
  const adjustments = original?.drawer_adjustments ?? [];
  const reversalIds = new Set(movements.map((m) => m.reversal_of));
  for (let i = 0; i < movements.length; i += 80) {
    const { data, error } = await client
      .from("cash_movements")
      .select("reversal_of")
      .in(
        "reversal_of",
        movements.slice(i, i + 80).map((m) => m.id),
      )
      .gt("business_date", day);
    if (error) throw new Error("Reversals unavailable.");
    for (const r of data) reversalIds.add(r.reversal_of);
  }
  return (
    <>
      <div className="finance-grid">
        <section className="box fields">
          <h2>Count the drawer</h2>
          <p className="muted">
            Cash activity on {day} · Transfers and change stay out of this
            total.
          </p>
          <div>
            <div className="line">
              Cash receipts
              <strong>{money(totals.cash_receipts_centavos)}</strong>
            </div>
            <div className="line">
              Cash refunds
              <strong>{money(-totals.cash_refunds_centavos || 0)}</strong>
            </div>
            <div className="line">
              Other cash in<strong>{money(totals.cash_in_centavos)}</strong>
            </div>
            <div className="line">
              Cash out, including expenses
              <strong>{money(-totals.cash_out_centavos || 0)}</strong>
            </div>
          </div>
          <Entry
            op="close"
            command={crypto.randomUUID()}
            original={original?.id}
            label={original ? "Save close adjustment" : "Close cash drawer"}
          >
            <input type="hidden" name="day" value={day} />
            <CountCash
              net={totals.expected_cash_centavos}
              initial={closes[0]?.opening_float_centavos ?? 0}
            />
            <Reason
              optional={!original}
              label={original ? "Reason for adjustment" : "Note"}
            />
            {original && (
              <p>The original close stays on file. This adds a new count.</p>
            )}
          </Entry>
        </section>
        <section className="box fields">
          <h2>Other cash movements</h2>
          <p>
            For a shop purchase,{" "}
            <Link href={"/admin/reports?view=expenses&date=" + day}>
              record an expense
            </Link>{" "}
            and mark it paid from the drawer. Record each payout once.
          </p>
          <Entry
            op="movement"
            command={crypto.randomUUID()}
            label="Record cash movement"
          >
            <input type="hidden" name="day" value={day} />
            <div className="pair">
              <label>
                Direction
                <select name="direction">
                  <option value="out">Cash out</option>
                  <option value="in">Cash in</option>
                </select>
              </label>
              <Pesos name="amount" label="Amount" positive />
            </div>
            <Reason />
          </Entry>
          <h3>Movement history</h3>
          {!movements.length && <p>No other movements for this date.</p>}
          {movements.map((m) => (
            <div id={"movement-" + m.id} key={m.id}>
              <div className="line">
                <div>
                  {m.reason}
                  <small>
                    {m.profiles?.display_name} · {time(m.created_at)}{" "}
                    {m.reversal_of ? "· Reversal" : ""}
                  </small>
                </div>
                <strong>
                  {money(
                    m.direction === "out"
                      ? -m.amount_centavos
                      : m.amount_centavos,
                  )}
                </strong>
              </div>
              {m.expenses ? (
                <Link href={"/admin/reports?view=expenses&date=" + day}>
                  View expense
                </Link>
              ) : (
                !m.reversal_of &&
                !reversalIds.has(m.id) && <Reverse day={day} id={m.id} />
              )}
            </div>
          ))}
        </section>
      </div>
      <h2>Close history</h2>
      {!original && (
        <p>
          Still open. The first close will save a cutoff time and the cash
          totals.
        </p>
      )}
      {closes.map((c) => (
        <section id={"close-" + c.id} key={c.id} className="box fields">
          <h3>
            {c.correction_of ? (
              <Link href={"#close-" + c.correction_of}>
                Adjustment to original close
              </Link>
            ) : (
              "Original close"
            )}{" "}
            · {time(c.cutoff_at)}
          </h3>
          <p>
            {c.profiles?.display_name} {c.note && "· " + c.note}
          </p>
          <p>
            Opening {money(c.opening_float_centavos)} · Receipts{" "}
            {money(c.cash_receipts_centavos)} · Refunds{" "}
            {money(c.cash_refunds_centavos)} · Other in{" "}
            {money(c.cash_in_centavos)} · Out {money(c.cash_out_centavos)}
          </p>
          <strong>
            Expected {money(c.expected_cash_centavos)} · Counted{" "}
            {money(c.counted_cash_centavos)} · Variance{" "}
            {money(c.variance_centavos)}
          </strong>
        </section>
      ))}
      {!!adjustments.length && <h3>Activity after the original close</h3>}
      {adjustments.map((a) => (
        <div className="line" key={a.id}>
          <Link href={"#close-" + original?.id}>
            {time(a.posted_at)} ·{" "}
            {a.payment_id ? "Cash payment or refund" : "Drawer movement"}
          </Link>
          <strong>{money(a.delta_centavos)}</strong>
        </div>
      ))}
    </>
  );
}

export async function Expenses({ client, day }: Props) {
  const data = await allRows(
    client
      .from("expenses")
      .select("*,orders(order_number)")
      .eq("expense_date", day)
      .order("created_at", { ascending: false })
      .order("id"),
  );
  const reversed = new Set(data.map((e) => e.correction_of));
  for (let i = 0; i < data.length; i += 80) {
    const later = await client
      .from("expenses")
      .select("correction_of")
      .in(
        "correction_of",
        data.slice(i, i + 80).map((e) => e.id),
      )
      .gt("expense_date", day);
    if (later.error) throw new Error("Reversals unavailable.");
    for (const r of later.data) reversed.add(r.correction_of);
  }
  return (
    <div className="finance-grid">
      <section className="box fields">
        <h2>New expense</h2>
        <Entry op="expense" command={crypto.randomUUID()} label="Save expense">
          <Day day={day} label="Expense date" />
          <div className="pair">
            <label>
              Category
              <select name="category">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <Pesos label="Amount" name="amount" positive />
          </div>
          <Reason label="Description" />
          <label>
            Order number (optional)
            <input
              name="order"
              placeholder="DC-…"
              maxLength={32}
              autoComplete="off"
            />
          </label>
          <label>
            Paid by
            <select name="method">
              <option value="cash">Cash</option>
              <option value="transfer">Transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            <input type="checkbox" name="drawer" />
            Paid from the cash drawer
          </label>
          <p className="muted">
            Link direct costs to an order. Leave overhead unlinked. Avoid
            recording materials already included in standard costs.
          </p>
        </Entry>
      </section>
      <section className="box">
        <h2>Expenses for {day}</h2>
        {!data.length && <p>No expenses recorded.</p>}
        {data.map((e) => (
          <div key={e.id}>
            <div className="line">
              <div>
                {e.description} {e.correction_of && " · Reversal"}
                <small>
                  {e.category.replaceAll("_", " ")} · {e.payment_method}{" "}
                  {e.cash_movement_id && "· Drawer"}{" "}
                  {e.orders && (
                    <Link href={"/account/orders/" + e.order_id}>
                      {e.orders.order_number}
                    </Link>
                  )}
                </small>
              </div>
              <strong>
                {money(
                  e.correction_of ? -e.amount_centavos : e.amount_centavos,
                )}
              </strong>
            </div>
            {!e.correction_of && !reversed.has(e.id) && (
              <Reverse day={day} id={e.id} expense />
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

type Statement = {
  id: string;
  account: string;
  reference: string;
  amount: number;
  status: string;
  replacedBy: string | null;
  original: string | null;
  orderId: string | null;
  number: string | null;
  verifiedAmount: number | null;
  verifiedDate: string | null;
  note: string | null;
};
type Review = {
  entries: Statement[];
  missing: Pick<
    Statement,
    "id" | "reference" | "amount" | "orderId" | "number"
  >[];
};
function TransferForm({ day, entry }: { day: string; entry?: Statement }) {
  return (
    <Entry
      op="transfer"
      command={crypto.randomUUID()}
      original={entry?.id}
      label={entry ? "Save correction" : "Match transfer"}
    >
      <Day day={day} label="Statement receipt date" />
      <label>
        Merchant account label
        <input
          name="account"
          required
          defaultValue={entry?.account}
          maxLength={80}
          placeholder="e.g. Studio wallet"
        />
      </label>
      <label>
        Transfer reference
        <input
          name="reference"
          required
          defaultValue={entry?.reference}
          minLength={4}
          maxLength={80}
          autoComplete="off"
        />
      </label>
      <Pesos
        label="Amount received"
        name="amount"
        initial={entry?.amount}
        positive
      />
      <Reason label={entry ? "Correction reason" : "Note"} optional={!entry} />
    </Entry>
  );
}
export async function Transfers({ client, day }: Props) {
  const { data, error } = await client.rpc("transfer_review", {
    business_day: day,
  });
  if (error) throw new Error("Transfer review unavailable.");
  const { entries, missing } = data as Review;
  return (
    <div className="finance-grid">
      <section className="box fields">
        <h2>Match a statement</h2>
        <p>
          Compare a merchant receipt with a verified transfer. Enter an account
          nickname and leave out banking details.
        </p>
        <TransferForm day={day} />
      </section>
      <section className="box">
        <h2>Awaiting a match</h2>
        {!missing.length && (
          <p>No unmatched verified payments for this date.</p>
        )}
        {missing.map((m) => (
          <div key={m.id} className="line">
            <div>
              {m.reference}
              <small>
                <Link href={"/account/orders/" + m.orderId}>{m.number}</Link>
              </small>
            </div>
            <strong>{money(m.amount)}</strong>
          </div>
        ))}
        <h2>Statement entries</h2>
        {!entries.length && <p>No statement entries for this date.</p>}
        {entries.map((e) => (
          <div key={e.id}>
            <div className="line">
              <div>
                <strong>
                  {e.replacedBy ? "Superseded" : e.status.replaceAll("_", " ")}
                </strong>{" "}
                · {e.account}
                <small>
                  {e.reference} {e.original && "· Correction"} {e.note}
                </small>
                {e.orderId && (
                  <small>
                    <Link href={"/account/orders/" + e.orderId}>
                      {e.number}
                    </Link>{" "}
                    · Verified {e.verifiedDate} · {money(e.verifiedAmount!)}
                  </small>
                )}
              </div>
              <strong>{money(e.amount)}</strong>
            </div>
            {!e.replacedBy && (
              <details>
                <summary>Correct or recheck</summary>
                <TransferForm day={day} entry={e} />
              </details>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

export async function Costs({ client, day }: Props) {
  const [variants, options, history] = await Promise.all([
    allRows(
      client
        .from("product_variants")
        .select("id,sku,label,products(name)")
        .order("sku"),
    ),
    allRows(
      client
        .from("customization_options")
        .select("id,group_key,label,products(name)")
        .order("label")
        .order("id"),
    ),
    allRows(
      client
        .from("standard_costs")
        .select("*")
        .lte("effective_from", day)
        .order("effective_from", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id"),
    ),
  ]);
  const items = new Map<string, string>();
  for (const v of variants)
    items.set(
      "variant:" + v.id,
      v.products?.name + " · " + v.label + " (" + v.sku + ")",
    );
  for (const o of options)
    items.set(
      "option:" + o.id,
      o.products?.name + " · " + o.group_key + " · " + o.label,
    );
  const current = new Map<string, (typeof history)[number]>();
  for (const c of history) {
    const key = c.variant_id
      ? "variant:" + c.variant_id
      : "option:" + c.option_id;
    if (!current.has(key)) current.set(key, c);
  }
  return (
    <div className="finance-grid">
      <section className="box fields">
        <h2>Standard cost per unit</h2>
        <p>
          Price each variant and each option separately. Revisions apply to
          future fulfillments and preserve completed orders.
        </p>
        {!items.size ? (
          <Link href="/admin#catalog">Add a product first</Link>
        ) : (
          <Entry op="cost" command={crypto.randomUUID()} label="Save new rate">
            <label>
              Variant or option
              <select name="item" required defaultValue="">
                <option value="" disabled>
                  Choose an item
                </option>
                {[...items].map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <Day day={day} label="Effective from" future />
            <Pesos label="Materials" name="material" />
            <div className="pair">
              <Pesos label="Wrap" name="wrap" initial={0} />
              <Pesos label="Labor" name="labor" initial={0} />
            </div>
            <Reason optional label="Note" />
          </Entry>
        )}
      </section>
      <section className="box">
        <h2>Rates on {day}</h2>
        {[...items].map(([key, name]) => {
          const c = current.get(key);
          return (
            <div key={key} className="line">
              <div>
                {name}
                {c && (
                  <small>
                    From {c.effective_from} · Materials{" "}
                    {money(c.material_cost_centavos)} · Wrap{" "}
                    {money(c.wrap_cost_centavos)} · Labor{" "}
                    {money(c.labor_cost_centavos)} {c.note}
                  </small>
                )}
              </div>
              <strong>
                {c
                  ? money(
                      c.material_cost_centavos +
                        c.wrap_cost_centavos +
                        c.labor_cost_centavos,
                    )
                  : "No cost set"}
              </strong>
            </div>
          );
        })}
      </section>
    </div>
  );
}
