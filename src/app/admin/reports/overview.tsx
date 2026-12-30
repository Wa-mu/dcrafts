import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Download, Wallet } from "lucide-react";
import { Button } from "@/components/ui";
import { money } from "@/lib/basket";
import {
  CHANNELS,
  channelNames,
  manilaMonthStart,
  manilaToday,
  summarize,
  type Activity,
  type FinanceFilters,
} from "@/lib/finance";
import { loadActivity, type StaffClient } from "./data";

function OrderRows({ rows, empty }: { rows: Activity[]; empty: string }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  return rows.map((row) => (
    <div className="line" key={row.kind + row.id}>
      <div>
        {row.orderId && (
          <Link href={"/account/orders/" + row.orderId}>{row.number}</Link>
        )}{" "}
        {row.source && channelNames[row.source]}
        <small>
          {row.day} · {row.kind === "proof" ? "Proof submitted" : row.kind} ·{" "}
          {row.method} {row.reference}
        </small>
        {row.kind === "refund" && (
          <small>
            Ordered {row.ordered} · Payment verified {row.received}
          </small>
        )}
      </div>
      <strong>{money(row.kind === "refund" ? -row.amount : row.amount)}</strong>
    </div>
  ));
}

export async function Overview({
  client,
  filters,
}: {
  client: StaffClient;
  filters: FinanceFilters;
}) {
  const { rows, showContribution } = await loadActivity(client, filters);
  const t = summarize(rows);
  const receipts = rows.filter(
    (r) => r.kind === "payment" || r.kind === "refund",
  );
  const unpaid = rows.filter((r) => r.kind === "unpaid");
  const proofs = rows.filter((r) => r.kind === "proof");
  const today = manilaToday();
  const columns = [
    "Receipts",
    "Refunds",
    "Net collections",
    "Open now",
    "Expenses",
    ...(showContribution ? ["Contribution"] : []),
  ];
  const channels = CHANNELS.filter(
    (c) => !filters.channel || filters.channel === c,
  );
  const excluded = new Set(t.excluded);
  const costGaps = new Map(
    rows
      .filter((r) => r.orderId && excluded.has(r.orderId))
      .map((r) => [r.orderId, r]),
  );
  return (
    <>
      <div className="metrics">
        {(
          [
            ["Net collections", t.net, Wallet],
            ["Verified receipts", t.receipts, ArrowDownLeft],
            ["Verified refunds", t.refunds, ArrowUpRight],
          ] as const
        ).map(([name, value, Icon]) => (
          <div className="box" key={name}>
            <div>
              <Icon aria-hidden size={20} />
              {name}
            </div>
            <strong>{money(value || 0)}</strong>
          </div>
        ))}
      </div>
      <p className="muted">
        Verified between {filters.from} and {filters.to} inclusive, Manila time.
        Refunds count on the day they were verified.
      </p>
      <search>
        <form
          action="/admin/reports"
          aria-label="Filter finance report"
          className="filters"
        >
          <label>
            From
            <input
              type="date"
              name="from"
              required
              defaultValue={filters.from}
            />
          </label>
          <label>
            Through
            <input type="date" name="to" required defaultValue={filters.to} />
          </label>
          <label>
            Channel
            <select name="channel" defaultValue={filters.channel}>
              <option value="">All channels</option>
              {CHANNELS.map((c) => (
                <option value={c} key={c}>
                  {channelNames[c]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Order payment
            <select name="method" defaultValue={filters.method}>
              <option value="">All methods</option>
              <option value="cash">Cash</option>
              <option value="transfer">Transfer</option>
            </select>
          </label>
          <Button>Apply filters</Button>
        </form>
      </search>
      <div className="line shortcuts">
        <div className="actions">
          <Link href="/admin/reports">Today</Link>
          <Link
            href={
              "/admin/reports?from=" + manilaMonthStart(today) + "&to=" + today
            }
          >
            Month to date
          </Link>
          <label className="sr-only" htmlFor="report-month">
            Reporting month
          </label>
          <form
            className="actions"
            aria-label="Monthly report"
            action="/admin/reports"
          >
            <input
              id="report-month"
              name="month"
              type="month"
              required
              defaultValue={filters.from.slice(0, 7)}
            />
            <input type="hidden" name="channel" value={filters.channel} />
            <input type="hidden" name="method" value={filters.method} />
            <Button tone="secondary">View month</Button>
          </form>
        </div>
        <a
          className="button secondary"
          href={"/admin/reports/export?" + new URLSearchParams(filters)}
        >
          <Download aria-hidden size={17} />
          Export CSV
        </a>
      </div>
      <h2>By sales channel</h2>
      {showContribution && (
        <p className="muted mb-3">
          Contribution uses known costs only. {t.covered} of {t.fulfilled}{" "}
          fulfilled orders have complete costs.
        </p>
      )}
      <div
        className="ledger"
        role="region"
        aria-label="Channel breakdown"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Channel</th>
              {columns.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {channels.map((c) => {
              const bucket = summarize(rows.filter((r) => r.source === c));
              const amounts = [
                bucket.receipts,
                bucket.refunds,
                bucket.net,
                bucket.unpaid + bucket.proof,
                bucket.expenses,
                ...(showContribution ? [bucket.contribution] : []),
              ];
              return (
                <tr key={c}>
                  <th scope="row">{channelNames[c]}</th>
                  {amounts.map((v, i) => (
                    <td key={columns[i]} data-label={columns[i]}>
                      {money(v)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Open balances include unpaid orders and proofs awaiting review across
        all dates. Shop-wide costs appear only when both filters are set to all.
      </p>
      <div className="finance-grid">
        <section className="box">
          <h2>Unpaid · {money(t.unpaid)}</h2>
          <OrderRows rows={unpaid} empty="No unpaid orders." />
        </section>
        <section className="box">
          <h2>Proofs to verify · {money(t.proof)}</h2>
          <OrderRows rows={proofs} empty="No proofs awaiting verification." />
        </section>
      </div>
      <h2>Collection history</h2>
      <OrderRows
        rows={receipts}
        empty="No verified payments or refunds in this period."
      />
      <div className="finance-grid">
        <section className="box">
          <h2>Expenses · {money(t.expenses)}</h2>
          <p className="muted">Posted in this period, after reversals.</p>
          <div className="line">
            Linked to orders{" "}
            <strong>{money(t.expenses - t.overhead - t.unlinked)}</strong>
          </div>
          <div className="line">
            Overhead <strong>{money(t.overhead)}</strong>
          </div>
          <div className="line">
            Other unlinked expenses <strong>{money(t.unlinked)}</strong>
          </div>
          <p>Delivery charged on fulfilled orders · {money(t.delivery)}</p>
          <p>Courier charges included in expenses · {money(t.courier)}</p>
          <Link
            href={
              "/admin/reports?view=expenses&date=" +
              (filters.to > today ? today : filters.to)
            }
          >
            Record an expense
          </Link>
        </section>
        <section className="box">
          <h2>Cost coverage</h2>
          <p>
            {t.covered} of {t.fulfilled} fulfilled orders have complete costs.{" "}
            {t.excluded.length} orders excluded from contribution.
          </p>
          {[...costGaps.values()].map((r) => (
            <p key={r.orderId}>
              <Link href={"/account/orders/" + r.orderId}>{r.number}</Link> ·{" "}
              {r.missing?.length ?? 0} lines missing costs
            </p>
          ))}
          {showContribution ? (
            <>
              <h3>Estimated contribution · {money(t.contribution)}</h3>
              <p className="muted">
                Orders with known costs only. Materials stay expensed after
                refunds. Overhead is separate.
              </p>
              {(
                [
                  ["Merchandise after discounts", t.merchandise],
                  ["Delivery charged", t.coveredDelivery],
                  ["Item costs", -t.itemCosts],
                  ["Direct expenses", -t.direct],
                  ["Refunds on fulfilled orders", -t.linkedRefunds],
                ] as const
              ).map(([label, value]) => (
                <div className="line" key={label}>
                  {label}
                  <strong>{money(value || 0)}</strong>
                </div>
              ))}
              <p className="muted">
                Direct costs count on the later of fulfillment or expense date.
                Refunds before fulfillment excluded ·{" "}
                {money(t.preFulfillmentRefunds)}
              </p>
            </>
          ) : (
            <p>
              Contribution reporting awaits owner approval of cost and return
              rules.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
