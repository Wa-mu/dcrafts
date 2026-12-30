# Payment, order fulfillment and POS

## Initial recommendation

Manual approved merchant QR Ph/GCash/Maya payment plus optional cash on pickup. No payment gateway API or dedicated payment server required. Merchant terms/fees still apply. Use Supabase and server-side functions to record orders and verify status securely. Display owner-supplied merchant QR, amount, reference instructions and expiry after order placement. Customer submits reference and private proof. Admin compares amount, merchant account, actual received transaction, reference and duplicates before confirming; a screenshot alone never proves payment. Reject mismatches with reason and allow resubmission. Store audit and timestamps. Define expiry, cancellation, refund procedures with owner.

## Later options

| Strategy | Pros | Tradeoffs |
|---|---|---|
| Manual merchant QR | Lowest engineering burden | Human verification; merchant fees possible |
| PayMongo hosted payment links | Hosted payment UI, less custom code | Transaction fees, merchant approval; reconcile via dashboard until API |
| PayMongo API | Automated confirmation | Server functions, signed webhooks, idempotency and reconciliation needed |

PayMongo standard pricing is transaction-based, with no published standard setup/monthly fee as of planning; verify current fees, VAT, settlement, refunds and merchant eligibility in docs/REFERENCES.md. Do not promise free processing. Future create hosted checkout server-side with order ID and exact amount; never store card details. Verify webhook authenticity against current provider docs, dedupe event IDs, reconcile provider ID/currency/amount/status with order, handle retries/out-of-order events. Browser redirects alone never mark paid. Use provider sandbox before live.

## POS workflows

Admin-only online responsive POS: search active products/variants, add items, edit quantities, custom manual item description and centavo price, optional discounts (admin authorized, capped at subtotal), optional customer contact and channel = pos or instagram. Review subtotal/discount/total, payment method, cash received (>= total) and change. For QR, owner verifies actual transfer. Submit with idempotency key; transaction records order, line snapshots, verified payment and stock deduction once. Disable repeat clicks, reconcile network ambiguity with same key. Made-to-order Instagram sales enter production queue, ready-made pickup POS can complete immediately.

Use same products/orders/payments/inventory and reporting as web. Daily net revenue from verified payments less verified refunds by timestamp in Asia/Manila, no unpaid amounts counted. Date/channel filters, transaction history, printable order/transaction summary, void/refund with audit. Printer-friendly CSS; no legal invoice claim until applicable Philippine invoicing/POS registration requirements confirmed. No offline POS writes; show connection loss and retry after connection.

## Fulfillment

Pickup (configurable fee/location), meetup (configured), seller/customer-arranged courier (manual fixed zone/fee), scheduled delivery. No courier API at v1. Confirm requested date against minimum lead time/blackout/capacity; show requested vs confirmed dates. Make-to-order workload queue sorted by confirmed date. Notify via storefront tracking and optional owner contact; don't promise email delivery without actual email service. Inventory atomic reservation and state transitions documented in DATABASE.md.
