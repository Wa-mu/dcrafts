"use client";
import { useState } from "react";
import { payment, transition } from "@/app/account/orders/actions";
import { Button } from "./ui";
import { ConfirmDialog } from "./confirm-dialog";
import { SubmitButton } from "./submit-button";
import { money } from "@/lib/basket";
import type { Tables } from "@/lib/supabase/database.types";

type Summary = Pick<
  Tables<"orders">,
  | "id"
  | "order_number"
  | "total_centavos"
  | "status"
  | "payment_status"
  | "fulfillment_method"
>;
export function OrderControls({
  order,
  staff,
  cash,
}: {
  order: Summary;
  staff: boolean;
  cash: boolean;
}) {
  const {
    id,
    status,
    payment_status: paid,
    fulfillment_method: method,
  } = order;
  const [decision, setDecision] = useState<"refund" | "cancelled" | null>(null);
  const [busy, setBusy] = useState(false);

  const [reject, setReject] = useState(false);
  const canCancel =
    (staff || status === "pending") &&
    !["completed", "cancelled", "out_for_delivery"].includes(status) &&
    !["paid", "awaiting_verification"].includes(paid);
  const canRefund = staff && paid === "paid" && order.total_centavos > 0;
  const canCollect =
    staff &&
    method === "pickup" &&
    status !== "cancelled" &&
    ["unpaid", "failed"].includes(paid);
  const next: Record<string, string[]> = {
    pending: paid === "paid" || cash ? ["confirmed"] : [],
    confirmed: ["in_production", "ready"],
    in_production: ["ready"],
    ready: [
      ...(method === "delivery" ? ["out_for_delivery"] : []),
      ...(paid === "paid" ? ["completed"] : []),
    ],
    out_for_delivery: paid === "paid" ? ["completed"] : [],
  };
  const targets = next[status] || [];
  const amount = money(order.total_centavos);
  async function confirm() {
    if (!decision || busy) return;
    setBusy(true);
    const data = new FormData();
    const refund = decision === "refund";
    data.set(refund ? "operation" : "target", decision);
    try {
      await (refund ? payment : transition)(id, data);
    } finally {
      setBusy(false);
      setDecision(null);
    }
  }
  return (
    <div className="print-hidden">
      {staff && paid === "awaiting_verification" && (
        <form className="stack" action={payment.bind(null, id)}>
          <h2>Payment review</h2>
          <label>
            Decision
            <select
              name="operation"
              onChange={(e) => setReject(e.target.value === "reject")}
            >
              <option value="verify">Verify merchant receipt</option>
              <option value="reject">Reject proof</option>
            </select>
          </label>
          <label>
            {reject ? "Reason for the customer" : "Matched reference"}
            <input
              key={String(reject)}
              name="reference"
              required
              minLength={reject ? 2 : 4}
              maxLength={reject ? 200 : 80}
            />
          </label>
          <label>
            <input type="checkbox" required /> I checked the merchant account
            and amount of {amount}.
          </label>
          <SubmitButton tone={reject ? "danger" : "primary"}>
            {reject ? "Reject proof" : "Verify payment"}
          </SubmitButton>
        </form>
      )}
      {canCollect && (
        <form className="stack" action={payment.bind(null, id)}>
          <input type="hidden" name="operation" value="cash" />
          <label>
            <input type="checkbox" required /> I received {amount} in cash.
          </label>
          <SubmitButton>Record cash received</SubmitButton>
        </form>
      )}
      {staff && targets.length > 0 && (
        <form action={transition.bind(null, id)} className="filters">
          <label>
            Next order status
            <select name="target" key={status}>
              {targets.map((t) => (
                <option key={t} value={t}>
                  {t.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton>Update order</SubmitButton>
        </form>
      )}
      {canRefund && (
        <Button
          type="button"
          tone="danger"
          disabled={busy}
          onClick={() => setDecision("refund")}
        >
          Record full refund
        </Button>
      )}
      {canCancel && (
        <Button
          type="button"
          tone="danger"
          disabled={busy}
          onClick={() => setDecision("cancelled")}
        >
          Cancel order
        </Button>
      )}

      {decision && (
        <ConfirmDialog
          title={decision === "refund" ? "Record full refund" : "Cancel order"}
          description={
            decision === "refund"
              ? "Confirm you already returned " +
                amount +
                " for " +
                order.order_number +
                ". This records the refund only. Stock stays unchanged."
              : "Cancel " +
                order.order_number +
                " and release its reserved items? This cannot be undone."
          }
          onConfirm={confirm}
          onCancel={() => setDecision(null)}
        />
      )}
    </div>
  );
}
