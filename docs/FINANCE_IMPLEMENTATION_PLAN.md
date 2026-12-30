# D’Crafts finance implementation plan

**First release goal:** The owner can close a Manila business day and explain the difference between money recorded by the app, cash counted in the drawer, and transfers received. Add profitability reporting once costs are available.

## Starting point

The [daily report](../src/app/admin/reports/page.tsx) already sums verified payments less verified refunds by day and sales channel. Checkout stores item prices, discounts and delivery fees; POS records tendered cash; full refunds link to the original payment. Extend those records. The app still needs a drawer count, transfer reconciliation, expenses and historical costs to answer the owner’s broader finance questions.

## 1. Collections and outstanding orders

Extend the existing report with a date range, channel and payment-method filters. Label its current total **Net collections**. Show verified receipts, verified refunds and the net side by side, with drill-down to orders. List open unpaid orders and proofs awaiting verification separately. Use integer centavos throughout and half-open date ranges in Asia/Manila. Count a refund on its own verification date; retain the original sale date for lookup.

**Acceptance:** A ₱600 cash sale tendered with ₱1,000 adds ₱600 to collections. A ₱600 refund tomorrow leaves today at ₱600 and tomorrow at −₱600. A pending transfer contributes zero. Channel subtotals sum to the unfiltered total.

## 2. Cash close and transfer matching

Add a staff-only day-close screen. Record opening float, counted cash, cash paid in or out, reason and actor. Calculate expected drawer cash as opening float + verified cash receipts − verified cash refunds + other cash in − other cash out. Display counted minus expected as the variance. Track transfer matching separately using merchant account, normalized reference, amount and receipt date. Surface unmatched, duplicate and date-mismatched entries for review.

Store each close with its cutoff and supporting totals. A late entry or correction should appear as a dated adjustment with a link to the original close. A unique close key and transactional writes must make a repeated submission safe.

**Acceptance:** With a ₱500 float, ₱600 cash sale and ₱80 cash payout, expected cash is ₱1,020. A count of ₱1,000 shows a ₱20 shortage. A transfer in the same period leaves the drawer unchanged. A second close attempt creates no duplicate.

## 3. Expenses and bouquet costs

Record dated expenses with category, amount, payment method and optional order link. Start with packaging, courier charges, merchant fees and overhead. When an expense comes from the drawer, link it to one cash movement so it enters the close once. Show the delivery fee charged to the buyer separately from the courier cost paid by the shop.

Let the owner set effective-dated standard costs for variants and bouquet options, including materials, wrap and optional labor. Snapshot cost and quantity when an item is fulfilled. Flag historical lines with unknown costs and show cost coverage before displaying a margin. Agree with the owner how to handle returns, damaged stock and labor before enabling those figures.

**Acceptance:** Raising the current cost of a flower leaves last month’s fulfilled order unchanged. A courier expense appears once even when linked to both a delivery and a drawer payout. A refunded bouquet with no reusable materials keeps its recorded cost.

## 4. Owner dashboard and export

Build a monthly view of collections, outstanding orders, expenses and **estimated contribution** by channel. Define contribution on a fulfillment basis: fulfilled merchandise after discounts + delivery charged − linked refunds − snapshotted item costs − direct order expenses. Attribute refunds to their posting period, link them to the original order, and handle pre-fulfillment cancellations separately to avoid deducting a sale that never entered this measure. Show overhead separately. For a period with missing costs, display the known-cost subtotal and number of excluded orders.

Use the same server-side query for screen and CSV. Include date basis, active filters, currency and stable record IDs. Export only fields needed for reconciliation. Apply the existing admin guard and database permissions to reports, exports and finance writes. Add append-only corrections and tests for unauthorized access, duplicate commands, Manila midnight, missing costs and screen-to-export totals.

**Release order:** Ship collections and daily close first. Verify one synthetic business day across website, Instagram and POS. Then validate expenses and cost snapshots on a mixed bouquet order before enabling margin reporting. Ask the owner to reconcile a representative day against their drawer and merchant statement before rollout.

**Owner inputs:** Opening-float practice, merchant accounts, expense categories, standard material and labor costs, and preferred close time. Tax filing, statutory invoices and formal accounting treatment require a separate owner-approved specification.
