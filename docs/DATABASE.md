# PostgreSQL schema specification

This is a migration design for Phase 03 and later refinements. No production SQL is executed by this kit. Use UUID primary keys (gen_random_uuid), timestamptz UTC, created_at and updated_at where mutable, foreign keys and check constraints. Use bigint integer centavos with nonnegative constraints and safe JS bounds. Format in PHP only at UI boundary. Use text with CHECK or enums for statuses. Add indexes to FK columns and listed query paths.

| Table | Key columns and constraints |
|---|---|
| profiles | id UUID PK references auth.users; display_name, avatar_url, phone nullable; admin membership controlled separately; no public profile reads |
| admin_memberships | user_id PK references auth.users, granted_at, granted_by nullable for initial bootstrap; no customer writes |
| addresses | id, user_id -> profiles, label, recipient, phone, line1, line2 nullable, barangay, city, province, postal_code, country default PH, is_default; at most one default per user |
| categories | id, unique slug, name, description, sort_order, is_active |
| products | id, category_id, unique slug, name, description, status draft/active/archived, fulfillment_mode ready_made/made_to_order, lead_time_days >=0, featured, occasion_tags, published_at |
| product_images | id, product_id, object_path unique, alt_text, sort_order |
| product_variants | id, product_id, sku unique, label, color, size, price_centavos >=0, stock_on_hand >=0, reserved_qty >=0 <= stock_on_hand, is_active |
| customization_options | id, product_id nullable for bouquet configurations, group_key, option_key, label, price_delta_centavos >=0, active, config jsonb; unique group/option within scope |
| favorites | user_id, product_id composite PK |
| orders | id, order_number unique, customer_id nullable, source website/instagram/pos, status, payment_status, currency PHP, subtotal_centavos, discount_centavos, delivery_fee_centavos, total_centavos, contact_snapshot jsonb, address_snapshot jsonb nullable, fulfillment_method, requested_date, confirmed_date, reservation_expires_at nullable, idempotency_key, request_hash, created_by, notes; enforce total equation and nonnegative totals |
| order_items | id, order_id, product_id nullable, variant_id nullable, product_name_snapshot, sku_snapshot nullable, customization_snapshot jsonb, quantity >0, unit_price_centavos >=0, line_total_centavos = quantity * unit price, stock_state reserved/consumed/released/none |
| payments | id, order_id, method, status, kind payment/refund, amount_centavos >0, normalized_reference nullable, provider_payment_id nullable, proof_object_path nullable, verified_by nullable, verified_at nullable, rejection_reason nullable, idempotency_key, parent_payment_id nullable; uniqueness per provider/reference for active verified transactions; provider event deduplication |
| inventory_movements | id, variant_id, order_item_id nullable, delta_on_hand, delta_reserved, reason, idempotency_key unique, actor_id nullable, created_at; immutable ledger |
| order_status_history | id, order_id, from_status nullable, to_status, actor_id, note, created_at; append-only |
| store_settings | singleton or key/value, typed/public allowlist of business settings, payment expiry and delivery rules; separate sensitive settings |
| production_capacity | date PK, max_units, booked_units; optional simplified availability check, transactional if sold as guaranteed date |
| audit_logs | id, actor_id, action, entity_type, entity_id, redacted metadata, created_at; append-only |
| payment_events (future) | provider, event_id composite PK, status, received_at, processed_at; no raw sensitive payload storage |

Use private order numbers (public display reference separate from authorization). FK deletion policies preserve historical snapshots and accounting records; archive catalog entries. For account deletion, detach/anonymize retained records in line with confirmed retention requirements. Protect ownership fields from client updates. Add unique constraint on (customer_id,idempotency_key) for website commands and (created_by,idempotency_key,source) for POS/Instagram. Avoid nullable uniqueness gaps for respective sources. Index orders(customer_id,created_at), orders(status,confirmed_date), orders(source,created_at), payments(order_id,status), variants(product_id,active), and product category/status.

## States and invariants

Order status: pending, confirmed, in_production, ready, out_for_delivery, completed, cancelled. Payment status: unpaid, awaiting_verification, paid, failed, refunded. Partial amounts/refunds have ledger records; for v1 full payment/full refund only, forbid partial workflows until explicit state support. Paid means verified net payment equals total. Unpaid cash-on-pickup can be confirmed by authorized owner if allowed; completion requires payment or explicitly recorded no-charge order. Reject inconsistent transitions; keep audit.

Checkout transaction locks selected variant rows in deterministic order, verifies available = on_hand - reserved, snapshots prices/options/contact/date, writes order/items/reservation and ledger once. Ready-made reserve at order creation; consume stock once on fulfillment or confirmed sale, releasing reservation simultaneously. Cancel/expiry releases once; paid orders require authorized cancellation/refund review. POS ready-made immediate sale checks available, consumes once and writes verified payment in one transaction. Made-to-order items use lead times/capacity, not fake ready-made counts. No automatic stock restock on refund; owner records return/adjustment once. Expiry scheduled/reconciled safely, recheck payment before releasing. Use transaction locks, unique command keys and payload fingerprinting for retries. Stock and payment state must never be mutable by customer SQL writes.

## RLS and storage

Read public active categories/products/images/variants and sanitized public settings only. Customer sees own profile, addresses, favorites, orders, order items, payments and public tracking history; restricted profile/address/favorite edits. Orders/payments/inventory creation and changes go through vetted commands. Admin actions require secure membership check and explicit policies; denied by default. Use RLS on all exposed tables, restrict function execute grants, fixed search_path for SECURITY DEFINER, explicit ownership and admin checks. Product photos bucket public only for approved catalog assets; payment proofs private, names scoped to user/order, restricted upload/read, signed URLs short-lived for authorized review. See SECURITY.md tests.
