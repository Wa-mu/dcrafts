import Link from "next/link";
import { requireAdmin } from "@/lib/store";
import {
  isValidManilaDate,
  manilaToday,
  parseFinanceFilters,
} from "@/lib/finance";
import { Button } from "@/components/ui";
import { Overview } from "./overview";
import { Costs, Drawer, Expenses, Transfers } from "./operations";
import "./reports.css";

const sections = {
  overview: "Overview",
  close: "Cash close",
  transfers: "Transfers",
  expenses: "Expenses",
  costs: "Standard costs",
};
const tools = {
  close: Drawer,
  transfers: Transfers,
  expenses: Expenses,
  costs: Costs,
};
const messages = {
  close: "Drawer count saved. Review the totals in close history.",
  movement: "Cash movement recorded.",
  expense: "Expense recorded.",
  cost: "New rate saved.",
  reverse_expense: "Expense reversed.",
  reverse_movement: "Cash movement reversed.",
  transfer:
    "Statement recorded. Check the matching result under statement entries.",
};
export default async function Reports({
  searchParams,
}: PageProps<"/admin/reports">) {
  const { client } = await requireAdmin();
  const q = await searchParams;
  const today = manilaToday();
  const view =
    typeof q.view === "string" && Object.hasOwn(sections, q.view)
      ? (q.view as keyof typeof sections)
      : "overview";
  const message =
    typeof q.saved === "string" && Object.hasOwn(messages, q.saved)
      ? messages[q.saved as keyof typeof messages]
      : null;
  if (typeof q.month === "string") {
    q.from = q.month + "-01";
    if (isValidManilaDate(q.from)) {
      const monthEnd = new Date(q.from + "T00:00:00Z");
      monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
      q.to = monthEnd.toISOString().slice(0, 10);
    }
  }
  const { filters, valid } = parseFinanceFilters(q);
  if (!valid)
    return (
      <>
        <h1>Finance</h1>
        <p role="alert">
          Check the dates and filters. The end of the range must be on or after
          the start.
        </p>
        <Link href="/admin/reports">Return to today</Link>
      </>
    );
  const day = filters.to > today && view !== "costs" ? today : filters.to;
  const Tool = view !== "overview" ? tools[view] : null;
  return (
    <div className="finance">
      <div className="line finance-top">
        <Link href="/admin">← Studio overview</Link>
        <Link href="/admin/pos">Open counter sale</Link>
      </div>
      <h1>Finance</h1>
      <nav aria-label="Finance tools" className="actions">
        {Object.entries(sections).map(([section, name]) => (
          <Link
            key={section}
            aria-current={view === section ? "page" : undefined}
            className={"button " + (view === section ? "primary" : "secondary")}
            href={"/admin/reports?view=" + section + "&date=" + day}
          >
            {name}
          </Link>
        ))}
      </nav>
      {Tool ? (
        <div key={view + day + (message ? crypto.randomUUID() : "")}>
          <form
            className="filters"
            aria-label="Select Manila date"
            action="/admin/reports"
          >
            <input type="hidden" name="view" value={view} />
            <label>
              Manila date
              <input
                name="date"
                type="date"
                required
                defaultValue={day}
                max={view === "costs" ? undefined : today}
              />
            </label>
            <Button tone="secondary">View date</Button>
            <Link href={"/admin/reports?view=" + view}>Today</Link>
          </form>
          {message && (
            <p role="status" className="success">
              {message}
            </p>
          )}
          <Tool day={day} client={client} />
        </div>
      ) : (
        <Overview
          key={JSON.stringify(filters)}
          client={client}
          filters={filters}
        />
      )}
    </div>
  );
}
