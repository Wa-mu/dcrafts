import "server-only";
import { requireAdmin } from "@/lib/store";
import type { Activity, FinanceFilters } from "@/lib/finance";

export type StaffClient = Awaited<ReturnType<typeof requireAdmin>>["client"];

// The report RPC is staff-only. Customer receipt queries cannot select cost columns.
export async function loadActivity(
  client: StaffClient,
  filters: FinanceFilters,
) {
  const { data, error } = await client.rpc("finance_activity", {
    from_day: filters.from,
    to_day: filters.to,
    channel_filter: filters.channel,
    method_filter: filters.method,
  });
  if (error || !Array.isArray(data)) throw new Error("Report unavailable.");
  return {
    rows: data as Activity[],
    showContribution: process.env.DCRAFTS_CONTRIBUTION === "true",
  };
}
