import { requireAdmin } from "@/lib/store";
import { financeCsv, parseFinanceFilters } from "@/lib/finance";
import { loadActivity } from "../data";

export async function GET(request: Request) {
  const { client } = await requireAdmin();
  const query = new URL(request.url).searchParams;
  const { filters, valid } = parseFinanceFilters(Object.fromEntries(query));
  if (!valid || query.size !== new Set(query.keys()).size)
    return new Response("Check report filters.", { status: 400 });
  const { rows, showContribution } = await loadActivity(client, filters);
  return new Response("\uFEFF" + financeCsv(rows, filters, showContribution), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="dcrafts-' +
        filters.from +
        "-to-" +
        filters.to +
        '.csv"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
