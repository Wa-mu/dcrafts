-- Deterministic SQL commerce tests covering quotes, idempotency, stock, capacity,
-- cancellation, expiry, proof ownership, duplicate references, refunds, POS, and snapshots.
-- Run with: psql -v ON_ERROR_STOP=1 -U postgres -d postgres

begin;

-- 1. Seed synthetic users, admin, category, products, variants, customization options, settings, and capacity
insert into auth.users(id, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000101', '{"name":"Commerce Buyer A"}'),
  ('00000000-0000-4000-8000-000000000102', '{"name":"Commerce Buyer B"}'),
  ('00000000-0000-4000-8000-000000000103', '{"name":"Commerce Admin"}');

insert into admin_memberships(user_id) values ('00000000-0000-4000-8000-000000000103');

insert into store_settings(key, value) values
  ('fulfillment', '{"delivery_centavos": 15000}')
on conflict (key) do update set value = excluded.value;

insert into categories(id, slug, name, is_active) values
  ('00000000-0000-4000-8000-000000000201', 'test-commerce-cat', 'Test Bouquets', true);

insert into products(id, category_id, slug, name, status, fulfillment_mode, lead_time_days) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000201', 'test-ready-rose', 'Ready Rose Box', 'active', 'ready_made', 0),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000201', 'test-custom-bouquet', 'Custom Bouquet', 'active', 'made_to_order', 2);

insert into product_variants(id, product_id, sku, label, price_centavos, stock_on_hand, reserved_qty, is_active) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000301', 'TEST-ROSE-1', 'Standard', 50000, 2, 0, true),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000302', 'TEST-CUSTOM-1', 'Medium', 100000, 0, 0, true);

insert into customization_options(id, product_id, group_key, option_key, label, price_delta_centavos, active) values
  ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000302', 'wrap', 'kraft', 'Kraft Paper', 5000, true),
  ('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000302', 'ribbon', 'sage', 'Sage Silk', 2500, true);

insert into production_capacity(date, max_units, booked_units) values
  ((now() at time zone 'Asia/Manila')::date + 5, 3, 0);

-- 2. Buyer A: Quote validation, tampered discount denial, customization checks, and stale quote
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

do $$
declare
  q jsonb;
  q_stale jsonb;
  payload jsonb;
  oid1 uuid;
  oid2 uuid;
  d_today date := (now() at time zone 'Asia/Manila')::date;
  d_custom date := (now() at time zone 'Asia/Manila')::date + 5;
begin
  -- Customer discount rejected
  begin
    perform public.order_quote(jsonb_build_object(
      'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 1)),
      'method', 'pickup', 'discount', 100
    ));
    raise exception 'expected discount rejection';
  exception when others then
    if sqlerrm <> 'Invalid discount' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Non-admin POS channel rejected
  begin
    perform public.order_quote(jsonb_build_object(
      'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 1)),
      'source', 'pos', 'method', 'pickup'
    ));
    raise exception 'expected POS access denial';
  exception when others then
    if sqlerrm <> 'Access denied' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Missing customization option rejected
  begin
    perform public.order_quote(jsonb_build_object(
      'lines', jsonb_build_array(jsonb_build_object(
        'variant', '00000000-0000-4000-8000-000000000402',
        'quantity', 1,
        'options', jsonb_build_array('00000000-0000-4000-8000-000000000501')
      )),
      'method', 'pickup'
    ));
    raise exception 'expected missing bouquet option rejection';
  exception when others then
    if sqlerrm <> 'Choose all bouquet options' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Valid ready_made delivery quote (50000 + 15000 = 65000)
  payload := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 1)),
    'source', 'website',
    'method', 'delivery',
    'payment', 'transfer',
    'date', d_today::text,
    'name', 'Buyer A',
    'phone', '+639171234567',
    'address', '123 Sampaguita St, Makati'
  );
  q := public.order_quote(payload);
  if (q->>'total')::bigint <> 65000 then
    raise exception 'unexpected quote total: %', q->>'total';
  end if;

  -- Stale quote rejected
  q_stale := jsonb_set(q, '{total}', '100'::jsonb);
  begin
    perform public.place_order(payload, q_stale, '10000000-0000-4000-8000-000000000001');
    raise exception 'expected stale quote rejection';
  exception when others then
    if sqlerrm <> 'Prices changed. Review the new quote' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Idempotency: place order twice with same key returns same order id, reserves only 1 unit
  oid1 := public.place_order(payload, q, '10000000-0000-4000-8000-000000000001');
  oid2 := public.place_order(payload, q, '10000000-0000-4000-8000-000000000001');
  if oid1 is distinct from oid2 then
    raise exception 'idempotency failed: % vs %', oid1, oid2;
  end if;

  -- Reusing same idempotency key with different payload fails
  begin
    perform public.place_order(jsonb_set(payload, '{name}', '"Buyer A Edited"'::jsonb), q, '10000000-0000-4000-8000-000000000001');
    raise exception 'expected key reuse rejection';
  exception when others then
    if sqlerrm <> 'Order key already used' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Custom bouquet quote & capacity booking (100000 + 5000 + 2500 = 107500 per unit, qty 2 = 215000)
  payload := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object(
      'variant', '00000000-0000-4000-8000-000000000402',
      'quantity', 2,
      'options', jsonb_build_array('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502'),
      'message', 'Happy Birthday!'
    )),
    'source', 'website',
    'method', 'pickup',
    'payment', 'transfer',
    'date', d_custom::text,
    'name', 'Buyer A',
    'phone', '+639171234567'
  );
  q := public.order_quote(payload);
  if (q->>'total')::bigint <> 215000 then
    raise exception 'unexpected custom bouquet total: %', q->>'total';
  end if;
  perform public.place_order(payload, q, '10000000-0000-4000-8000-000000000002');
end $$;

-- 3. Buyer B: Stock exhaustion, capacity limit, and cross-user denial
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);

do $$
declare
  q jsonb;
  payload jsonb;
  d_today date := (now() at time zone 'Asia/Manila')::date;
  d_custom date := (now() at time zone 'Asia/Manila')::date + 5;
begin
  -- Trying to buy 2 units when only 1 unit remains (2 on hand - 1 reserved = 1 available) fails
  begin
    perform public.order_quote(jsonb_build_object(
      'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 2)),
      'method', 'pickup'
    ));
    raise exception 'expected insufficient stock';
  exception when others then
    if sqlerrm <> 'Insufficient available stock' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Trying to book 2 more custom units when capacity is 3 and 2 are booked fails constraint
  payload := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object(
      'variant', '00000000-0000-4000-8000-000000000402',
      'quantity', 2,
      'options', jsonb_build_array('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502')
    )),
    'source', 'website',
    'method', 'pickup',
    'payment', 'transfer',
    'date', d_custom::text,
    'name', 'Buyer B',
    'phone', '+639179999999'
  );
  q := public.order_quote(payload);
  begin
    perform public.place_order(payload, q, '10000000-0000-4000-8000-000000000003');
    raise exception 'expected capacity limit failure';
  exception when check_violation then null;
  end;

  -- Buyer B buys the last available ready-made unit (qty 1)
  payload := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 1)),
    'source', 'website',
    'method', 'pickup',
    'payment', 'transfer',
    'date', d_today::text,
    'name', 'Buyer B',
    'phone', '+639179999999'
  );
  q := public.order_quote(payload);
  perform public.place_order(payload, q, '10000000-0000-4000-8000-000000000004');
end $$;

-- 4. Proof ownership, payment verification, duplicate reference, and refund
reset role;
insert into storage.objects(bucket_id, name) values
  ('payment-proofs', '00000000-0000-4000-8000-000000000101/' || (select id from orders where idempotency_key = '10000000-0000-4000-8000-000000000001') || '/proof1.jpg'),
  ('payment-proofs', '00000000-0000-4000-8000-000000000102/' || (select id from orders where idempotency_key = '10000000-0000-4000-8000-000000000004') || '/proof2.jpg');

select set_config('test.oid_a', (select id::text from orders where idempotency_key = '10000000-0000-4000-8000-000000000001'), true);
select set_config('test.oid_b', (select id::text from orders where idempotency_key = '10000000-0000-4000-8000-000000000004'), true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

do $$
declare
  oid_a uuid := current_setting('test.oid_a')::uuid;
  oid_b uuid := current_setting('test.oid_b')::uuid;
begin

  -- Buyer A cannot submit proof for Buyer B's order
  begin
    perform public.record_payment(oid_b, 'submit', 'GCASH-1001', '00000000-0000-4000-8000-000000000102/' || oid_b || '/proof2.jpg');
    raise exception 'expected foreign proof submission denial';
  exception when others then
    if sqlerrm <> 'Submission unavailable' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Buyer A cannot submit proof with mismatched path prefix
  begin
    perform public.record_payment(oid_a, 'submit', 'GCASH-1001', '00000000-0000-4000-8000-000000000102/' || oid_a || '/proof1.jpg');
    raise exception 'expected invalid proof path denial';
  exception when others then
    if sqlerrm <> 'Invalid proof or reference' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Buyer A submits valid proof
  perform public.record_payment(oid_a, 'submit', 'gcash-1001', '00000000-0000-4000-8000-000000000101/' || oid_a || '/proof1.jpg');

  -- Buyer A cannot self-verify
  begin
    perform public.record_payment(oid_a, 'verify', 'GCASH-1001', '');
    raise exception 'expected non-admin verify denial';
  exception when others then
    if sqlerrm <> 'Administrator required' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Buyer A cannot cancel order awaiting verification
  begin
    perform public.advance_order(oid_a, 'cancelled');
    raise exception 'expected cancel denial while awaiting verification';
  exception when others then
    if sqlerrm <> 'Review payment and fulfillment before cancellation' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;
end $$;

-- Buyer B submits proof with the same reference 'GCASH-1001'
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
do $$
declare oid_b uuid;
begin
  select id into oid_b from orders where idempotency_key = '10000000-0000-4000-8000-000000000004';
  perform public.record_payment(oid_b, 'submit', 'GCASH-1001', '00000000-0000-4000-8000-000000000102/' || oid_b || '/proof2.jpg');
end $$;

-- Admin verifies Buyer A's payment, duplicate reference on Buyer B fails, refund works
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000103', true);
do $$
declare
  oid_a uuid := current_setting('test.oid_a')::uuid;
  oid_b uuid := current_setting('test.oid_b')::uuid;
begin

  -- Reference mismatch rejected
  begin
    perform public.record_payment(oid_a, 'verify', 'WRONG-REF', '');
    raise exception 'expected reference mismatch';
  exception when others then
    if sqlerrm <> 'Reference or amount mismatch' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  -- Verify Buyer A
  perform public.record_payment(oid_a, 'verify', 'GCASH-1001', '');

  -- Duplicate verified reference on Buyer B fails unique index
  begin
    perform public.record_payment(oid_b, 'verify', 'GCASH-1001', '');
    raise exception 'expected duplicate reference failure';
  exception when unique_violation then null;
  end;

  -- Reject Buyer B with reason, then Buyer B cancels and releases stock
  perform public.record_payment(oid_b, 'reject', 'Duplicate reference number', '');

  -- Refund Buyer A
  perform public.record_payment(oid_a, 'refund', '', '');
end $$;

-- Buyer B cancels rejected unpaid order -> stock_on_hand=2, reserved_qty=1
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
do $$
declare
  oid_b uuid;
  r int;
begin
  select id into oid_b from orders where idempotency_key = '10000000-0000-4000-8000-000000000004';
  perform public.advance_order(oid_b, 'cancelled');
  select reserved_qty into r from product_variants where id = '00000000-0000-4000-8000-000000000401';
  if r <> 1 then raise exception 'expected reserved_qty=1 after cancel, got %', r; end if;
end $$;

-- 5. Reservation expiry releases capacity & stock, and snapshot survives price changes
reset role;
update orders set reservation_expires_at = now() - interval '1 minute'
where idempotency_key = '10000000-0000-4000-8000-000000000002';

do $$
declare
  released int;
  booked int;
  snap_price bigint;
begin
  released := private.expire_reservations();
  if released < 1 then raise exception 'expected at least 1 expired reservation, got %', released; end if;
  select booked_units into booked from production_capacity where date = (now() at time zone 'Asia/Manila')::date + 5;
  if booked <> 0 then raise exception 'expected booked_units=0 after expiry, got %', booked; end if;

  -- Price change after order placement preserves order_items snapshot
  update product_variants set price_centavos = 99900 where id = '00000000-0000-4000-8000-000000000401';
  select unit_price_centavos into snap_price from order_items
  where order_id = (select id from orders where idempotency_key = '10000000-0000-4000-8000-000000000001');
  if snap_price <> 50000 then raise exception 'snapshot price mutated: %', snap_price; end if;
end $$;

-- 6. POS cash check, instant completion, and adjust_inventory idempotency
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000103', true);

do $$
declare
  q jsonb;
  payload jsonb;
  oid_pos uuid;
  on_hand int;
  d_today date := (now() at time zone 'Asia/Manila')::date;
begin
  payload := jsonb_build_object(
    'lines', jsonb_build_array(jsonb_build_object('variant', '00000000-0000-4000-8000-000000000401', 'quantity', 1)),
    'source', 'pos',
    'method', 'pickup',
    'payment', 'cash',
    'date', d_today::text,
    'discount', 10000,
    'tendered', 50000
  );
  q := public.order_quote(payload);
  -- 99900 - 10000 = 89900; tendered 50000 < 89900
  begin
    perform public.place_order(payload, q, '10000000-0000-4000-8000-000000000005');
    raise exception 'expected insufficient cash';
  exception when others then
    if sqlerrm <> 'Insufficient cash' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;

  payload := jsonb_set(payload, '{tendered}', '100000'::jsonb);
  oid_pos := public.place_order(payload, q, '10000000-0000-4000-8000-000000000005');
  if not exists(select 1 from orders where id = oid_pos and status = 'completed' and payment_status = 'paid') then
    raise exception 'expected POS instant completion';
  end if;
  select stock_on_hand into on_hand from product_variants where id = '00000000-0000-4000-8000-000000000401';
  if on_hand <> 1 then raise exception 'expected stock_on_hand=1 after POS sale, got %', on_hand; end if;

  -- adjust_inventory idempotency
  perform public.adjust_inventory('00000000-0000-4000-8000-000000000401', 5, 'Restock', '20000000-0000-4000-8000-000000000001');
  perform public.adjust_inventory('00000000-0000-4000-8000-000000000401', 5, 'Restock', '20000000-0000-4000-8000-000000000001');
  select stock_on_hand into on_hand from product_variants where id = '00000000-0000-4000-8000-000000000401';
  if on_hand <> 6 then raise exception 'expected stock_on_hand=6 after idempotent restock, got %', on_hand; end if;

  begin
    perform public.adjust_inventory('00000000-0000-4000-8000-000000000401', 3, 'Restock', '20000000-0000-4000-8000-000000000001');
    raise exception 'expected adjustment key conflict';
  exception when others then
    if sqlerrm <> 'Adjustment key conflict' then raise exception 'unexpected error: %', sqlerrm; end if;
  end;
end $$;

rollback;
