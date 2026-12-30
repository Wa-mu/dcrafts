-- Finance implementation: cash movements, daily cash close, transfer reconciliation,
-- expenses (with 1:1 drawer payout link), effective-dated standard costs, and fulfillment cost snapshots.
-- All monetary values use integer centavos. Operational dates use Asia/Manila (UTC+8).

-- 1. Extend quote_line to include option_ids in customization_snapshot for exact cost snapshotting
create or replace function private.quote_line(line jsonb, staff boolean) returns jsonb
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare v product_variants; p products; opt customization_options; selection uuid;
  qty integer := (line->>'quantity')::int; unit bigint; labels jsonb:='{}'; opt_ids jsonb:='[]'; snapshot jsonb;
begin
  if qty is null or qty not between 1 and 99 then raise exception 'Choose a quantity from 1 to 99'; end if;
  if staff and line ? 'manual' then
    unit := (line->>'price')::centavos;
    if unit is null or length(trim(line->>'manual')) not between 1 and 120 then raise exception 'Invalid custom line'; end if;
    return jsonb_build_object('name',line->>'manual','quantity',qty,'unit',unit,'lead',0,'stock','none');
  end if;
  select * into strict v from product_variants where id=(line->>'variant')::uuid and is_active for update;
  select * into strict p from products where id=v.product_id and status='active' and exists(select from categories where id=products.category_id and is_active) for share;
  unit:=v.price_centavos;
  if p.fulfillment_mode='ready_made' and v.stock_on_hand-v.reserved_qty<qty then raise exception 'Insufficient available stock'; end if;
  if jsonb_array_length(coalesce(line->'options','[]'))>5 or length(coalesce(line->>'message',''))>250 then raise exception 'Invalid customization'; end if;
  for selection in select value::uuid from jsonb_array_elements_text(coalesce(line->'options','[]')) loop
    select * into strict opt from customization_options where id=selection and active and product_id=p.id for share;
    if labels ? opt.group_key then raise exception 'Choose one option per group'; end if;
    labels:=labels||jsonb_build_object(opt.group_key,opt.label);
    opt_ids:=opt_ids||jsonb_build_array(opt.id);
    unit:=unit+opt.price_delta_centavos;
  end loop;
  if exists(select from customization_options where product_id=p.id and active and not labels ? group_key) then raise exception 'Choose all bouquet options'; end if;
  snapshot:=jsonb_build_object('options',labels,'option_ids',opt_ids,'message',coalesce(line->>'message',''));
  return jsonb_build_object('name',p.name||' / '||v.label,'sku',v.sku,'product',p.id,'variant',v.id,'quantity',qty,'unit',unit,'lead',p.lead_time_days,'stock',case when p.fulfillment_mode='ready_made' then 'reserved' else 'none' end,'customization',snapshot);
end $$;

-- 2. Additive columns for fulfillment timestamp and item cost snapshots
alter table public.orders
  add column if not exists fulfilled_at timestamptz;

alter table public.order_items
  add column if not exists unit_cost_centavos centavos,
  add column if not exists cost_snapshot jsonb,
  add column if not exists cost_snapshotted_at timestamptz;

create index if not exists orders_fulfilled_at_idx on public.orders(fulfilled_at) where fulfilled_at is not null;
create index if not exists payments_verified_at_idx on public.payments(verified_at) where status='verified';

-- 3. Cash drawer movements (append-only)
create table public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  business_date date not null,
  direction text not null check (direction in ('in','out')),
  amount_centavos centavos not null check (amount_centavos > 0),
  reason text not null check (length(trim(reason)) between 2 and 240),
  idempotency_key uuid not null unique,
  actor_id uuid references public.profiles,
  created_at timestamptz not null default now()
);
alter table public.cash_movements enable row level security;
revoke all on public.cash_movements from public, anon, authenticated;
grant select on public.cash_movements to authenticated;
create policy staff_read on public.cash_movements for select to authenticated using (private.is_admin());
create index on public.cash_movements(business_date, direction);

-- 4. Daily cash closes (append-only; corrections link to original close)
create table public.daily_cash_closes (
  id uuid primary key default gen_random_uuid(),
  business_date date not null,
  cutoff_at timestamptz not null,
  opening_float_centavos centavos not null,
  cash_receipts_centavos centavos not null,
  cash_refunds_centavos centavos not null,
  cash_in_centavos centavos not null,
  cash_out_centavos centavos not null,
  expected_cash_centavos bigint not null,
  counted_cash_centavos centavos not null,
  variance_centavos bigint not null,
  note text check (note is null or length(note) <= 500),
  correction_of uuid references public.daily_cash_closes,
  idempotency_key uuid not null unique,
  closed_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  check (expected_cash_centavos = opening_float_centavos + cash_receipts_centavos - cash_refunds_centavos + cash_in_centavos - cash_out_centavos),
  check (variance_centavos = counted_cash_centavos - expected_cash_centavos)
);
alter table public.daily_cash_closes enable row level security;
revoke all on public.daily_cash_closes from public, anon, authenticated;
grant select on public.daily_cash_closes to authenticated;
create policy staff_read on public.daily_cash_closes for select to authenticated using (private.is_admin());
create unique index daily_cash_closes_original_day on public.daily_cash_closes(business_date) where correction_of is null;
create index on public.daily_cash_closes(business_date, created_at);

-- 5. Transfer reconciliation log
create table public.transfer_reconciliations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments,
  merchant_account text not null check (length(trim(merchant_account)) between 1 and 80),
  normalized_reference text not null check (normalized_reference ~ '^[A-Z0-9-]{4,80}$'),
  amount_centavos centavos not null check (amount_centavos > 0),
  receipt_date date not null,
  status text not null check (status in ('matched','unmatched','duplicate','date_mismatch','amount_mismatch')),
  note text check (note is null or length(note) <= 300),
  idempotency_key uuid not null unique,
  recorded_by uuid references public.profiles,
  created_at timestamptz not null default now()
);
alter table public.transfer_reconciliations enable row level security;
revoke all on public.transfer_reconciliations from public, anon, authenticated;
grant select on public.transfer_reconciliations to authenticated;
create policy staff_read on public.transfer_reconciliations for select to authenticated using (private.is_admin());
create index on public.transfer_reconciliations(receipt_date, status);
create index on public.transfer_reconciliations(normalized_reference);

-- 6. Dated expenses with optional order link and optional 1:1 drawer payout link
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null,
  category text not null check (category in ('packaging','courier','merchant_fee','overhead','materials','other')),
  description text not null check (length(trim(description)) between 2 and 240),
  amount_centavos centavos not null check (amount_centavos > 0),
  payment_method text not null check (payment_method in ('cash','transfer','card','other')),
  order_id uuid references public.orders,
  cash_movement_id uuid unique references public.cash_movements,
  correction_of uuid references public.expenses,
  idempotency_key uuid not null unique,
  recorded_by uuid references public.profiles,
  created_at timestamptz not null default now()
);
alter table public.expenses enable row level security;
revoke all on public.expenses from public, anon, authenticated;
grant select on public.expenses to authenticated;
create policy staff_read on public.expenses for select to authenticated using (private.is_admin());
create index on public.expenses(expense_date, category);
create index on public.expenses(order_id) where order_id is not null;

-- 7. Effective-dated standard costs for variants and customization options
create table public.standard_costs (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid references public.product_variants,
  option_id uuid references public.customization_options,
  material_cost_centavos centavos not null default 0,
  wrap_cost_centavos centavos not null default 0,
  labor_cost_centavos centavos not null default 0,
  effective_from date not null,
  note text check (note is null or length(note) <= 240),
  created_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  check ((variant_id is not null) <> (option_id is not null))
);
alter table public.standard_costs enable row level security;
revoke all on public.standard_costs from public, anon, authenticated;
grant select on public.standard_costs to authenticated;
create policy staff_read on public.standard_costs for select to authenticated using (private.is_admin());
create unique index standard_costs_variant_date on public.standard_costs(variant_id, effective_from) where variant_id is not null;
create unique index standard_costs_option_date on public.standard_costs(option_id, effective_from) where option_id is not null;

-- 8. Cost snapshotting helpers & triggers (runs on fulfillment)
create or replace function private.snapshot_order_item_cost(item_id_input uuid, as_of_date date) returns void
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  item public.order_items;
  vc public.standard_costs;
  oc public.standard_costs;
  opt_id uuid;
  opt_ids jsonb;
  total_cost bigint := 0;
  has_all boolean := true;
  opts_breakdown jsonb := '[]';
  var_breakdown jsonb := null;
  has_opt_map boolean;
begin
  select * into item from public.order_items where id = item_id_input for update;
  if not found or item.cost_snapshotted_at is not null then return; end if;

  if item.variant_id is null then
    -- Manual custom line has no standard cost record
    update public.order_items
      set unit_cost_centavos = null,
          cost_snapshot = jsonb_build_object('known', false, 'reason', 'manual_line'),
          cost_snapshotted_at = now()
      where id = item.id;
    return;
  end if;

  select * into vc from public.standard_costs
    where variant_id = item.variant_id and effective_from <= as_of_date
    order by effective_from desc, created_at desc
    limit 1;
  if not found then
    has_all := false;
  else
    total_cost := total_cost + vc.material_cost_centavos + vc.wrap_cost_centavos + vc.labor_cost_centavos;
    var_breakdown := jsonb_build_object(
      'variant_id', vc.variant_id,
      'effective_from', vc.effective_from,
      'material', vc.material_cost_centavos,
      'wrap', vc.wrap_cost_centavos,
      'labor', vc.labor_cost_centavos
    );
  end if;

  opt_ids := item.customization_snapshot->'option_ids';
  has_opt_map := jsonb_typeof(item.customization_snapshot->'options') = 'object'
    and item.customization_snapshot->'options' <> '{}'::jsonb;

  if has_opt_map and (opt_ids is null or jsonb_typeof(opt_ids) <> 'array') then
    -- Legacy customized line without stored option UUIDs
    has_all := false;
  elsif jsonb_typeof(opt_ids) = 'array' then
    for opt_id in select value::uuid from jsonb_array_elements_text(opt_ids) loop
      select * into oc from public.standard_costs
        where option_id = opt_id and effective_from <= as_of_date
        order by effective_from desc, created_at desc
        limit 1;
      if not found then
        has_all := false;
      else
        total_cost := total_cost + oc.material_cost_centavos + oc.wrap_cost_centavos + oc.labor_cost_centavos;
        opts_breakdown := opts_breakdown || jsonb_build_array(jsonb_build_object(
          'option_id', oc.option_id,
          'effective_from', oc.effective_from,
          'material', oc.material_cost_centavos,
          'wrap', oc.wrap_cost_centavos,
          'labor', oc.labor_cost_centavos
        ));
      end if;
    end loop;
  end if;

  update public.order_items
    set unit_cost_centavos = case when has_all then total_cost else null end,
        cost_snapshot = jsonb_build_object(
          'known', has_all,
          'as_of', as_of_date,
          'variant', var_breakdown,
          'options', opts_breakdown
        ),
        cost_snapshotted_at = now()
    where id = item.id;
end $$;

create or replace function private.handle_order_fulfilled() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  as_of_date date;
  item_id uuid;
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    if new.fulfilled_at is null then
      update public.orders set fulfilled_at = now() where id = new.id;
    end if;
    as_of_date := (coalesce(new.fulfilled_at, now()) at time zone 'Asia/Manila')::date;
    for item_id in select id from public.order_items where order_id = new.id and cost_snapshotted_at is null loop
      perform private.snapshot_order_item_cost(item_id, as_of_date);
    end loop;
  end if;
  return new;
end $$;

create or replace function private.handle_order_item_inserted_fulfilled() returns trigger
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = new.order_id;
  if found and o.status = 'completed' and new.cost_snapshotted_at is null then
    perform private.snapshot_order_item_cost(new.id, (coalesce(o.fulfilled_at, now()) at time zone 'Asia/Manila')::date);
  end if;
  return new;
end $$;

drop trigger if exists orders_fulfilled_snapshot on public.orders;
create trigger orders_fulfilled_snapshot
  after insert or update of status on public.orders
  for each row execute function private.handle_order_fulfilled();

drop trigger if exists order_items_fulfilled_snapshot on public.order_items;
create trigger order_items_fulfilled_snapshot
  after insert on public.order_items
  for each row execute function private.handle_order_item_inserted_fulfilled();

-- 9. Helper: compute drawer cash totals for a Manila business date
create or replace function private.drawer_totals(business_date_input date) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  day_start timestamptz := (business_date_input::text || ' 00:00:00+08:00')::timestamptz;
  day_end timestamptz := ((business_date_input + 1)::text || ' 00:00:00+08:00')::timestamptz;
  cash_receipts bigint;
  cash_refunds bigint;
  cash_in bigint;
  cash_out bigint;
begin
  select
    coalesce(sum(case when kind = 'payment' then amount_centavos else 0 end), 0),
    coalesce(sum(case when kind = 'refund' then amount_centavos else 0 end), 0)
  into cash_receipts, cash_refunds
  from public.payments
  where status = 'verified'
    and method = 'cash'
    and verified_at >= day_start
    and verified_at < day_end;

  select
    coalesce(sum(case when direction = 'in' then amount_centavos else 0 end), 0),
    coalesce(sum(case when direction = 'out' then amount_centavos else 0 end), 0)
  into cash_in, cash_out
  from public.cash_movements
  where business_date = business_date_input;

  return jsonb_build_object(
    'business_date', business_date_input,
    'cash_receipts_centavos', cash_receipts,
    'cash_refunds_centavos', cash_refunds,
    'cash_in_centavos', cash_in,
    'cash_out_centavos', cash_out
  );
end $$;

-- 10. Public admin-authorized RPCs
create or replace function public.preview_drawer_cash(
  business_date_input date,
  opening_float_input centavos default 0
) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  t jsonb;
  expected bigint;
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if business_date_input is null then raise exception 'Choose a valid business date'; end if;
  t := private.drawer_totals(business_date_input);
  expected := opening_float_input
    + (t->>'cash_receipts_centavos')::bigint
    - (t->>'cash_refunds_centavos')::bigint
    + (t->>'cash_in_centavos')::bigint
    - (t->>'cash_out_centavos')::bigint;
  return t || jsonb_build_object(
    'opening_float_centavos', opening_float_input,
    'expected_cash_centavos', expected
  );
end $$;

create or replace function public.record_cash_movement(
  business_date_input date,
  direction_input text,
  amount_input centavos,
  reason_input text,
  command_key uuid
) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  prior public.cash_movements;
  mid uuid;
  clean_reason text := trim(coalesce(reason_input, ''));
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if command_key is null or business_date_input is null or direction_input not in ('in','out') or amount_input is null or amount_input <= 0 or length(clean_reason) not between 2 and 240 then
    raise exception 'Invalid cash movement';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('cash_movement:' || command_key::text, 0));
  select * into prior from public.cash_movements where idempotency_key = command_key;
  if found then
    if prior.business_date <> business_date_input or prior.direction <> direction_input or prior.amount_centavos <> amount_input or prior.reason <> clean_reason then
      raise exception 'Cash movement key conflict';
    end if;
    return prior.id;
  end if;
  insert into public.cash_movements(business_date, direction, amount_centavos, reason, idempotency_key, actor_id)
    values (business_date_input, direction_input, amount_input, clean_reason, command_key, auth.uid())
    returning id into mid;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'cash_movement_' || direction_input, 'cash_movement', mid, jsonb_build_object('business_date', business_date_input, 'amount_centavos', amount_input));
  return mid;
end $$;

create or replace function public.record_expense(
  expense_date_input date,
  category_input text,
  description_input text,
  amount_input centavos,
  payment_method_input text,
  order_id_input uuid,
  from_drawer boolean,
  command_key uuid
) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  prior public.expenses;
  mid uuid := null;
  eid uuid;
  clean_desc text := trim(coalesce(description_input, ''));
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if command_key is null or expense_date_input is null
    or category_input not in ('packaging','courier','merchant_fee','overhead','materials','other')
    or payment_method_input not in ('cash','transfer','card','other')
    or amount_input is null or amount_input <= 0
    or length(clean_desc) not between 2 and 240
    or (coalesce(from_drawer, false) and payment_method_input <> 'cash') then
    raise exception 'Invalid expense';
  end if;
  if order_id_input is not null and not exists(select 1 from public.orders where id = order_id_input) then
    raise exception 'Linked order not found';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('expense:' || command_key::text, 0));
  select * into prior from public.expenses where idempotency_key = command_key;
  if found then
    if prior.expense_date <> expense_date_input or prior.category <> category_input or prior.description <> clean_desc or prior.amount_centavos <> amount_input or prior.payment_method <> payment_method_input or prior.order_id is distinct from order_id_input then
      raise exception 'Expense key conflict';
    end if;
    return prior.id;
  end if;
  if coalesce(from_drawer, false) then
    insert into public.cash_movements(business_date, direction, amount_centavos, reason, idempotency_key, actor_id)
      values (expense_date_input, 'out', amount_input, 'Expense (' || category_input || '): ' || left(clean_desc, 200), command_key, auth.uid())
      returning id into mid;
  end if;
  insert into public.expenses(expense_date, category, description, amount_centavos, payment_method, order_id, cash_movement_id, idempotency_key, recorded_by)
    values (expense_date_input, category_input, clean_desc, amount_input, payment_method_input, order_id_input, mid, command_key, auth.uid())
    returning id into eid;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'expense_recorded', 'expense', eid, jsonb_build_object('category', category_input, 'amount_centavos', amount_input, 'cash_movement_id', mid));
  return eid;
end $$;

create or replace function public.record_daily_close(
  business_date_input date,
  opening_float_input centavos,
  counted_cash_input centavos,
  note_input text default null,
  correction_of_input uuid default null,
  command_key uuid default null
) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  prior public.daily_cash_closes;
  orig public.daily_cash_closes;
  t jsonb;
  expected bigint;
  variance bigint;
  cid uuid;
  clean_note text := nullif(trim(coalesce(note_input, '')), '');
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if command_key is null or business_date_input is null or opening_float_input is null or counted_cash_input is null then
    raise exception 'Invalid daily close';
  end if;
  if clean_note is not null and length(clean_note) > 500 then raise exception 'Close note too long'; end if;

  perform pg_advisory_xact_lock(hashtextextended('daily_close:' || business_date_input::text, 0));
  select * into prior from public.daily_cash_closes where idempotency_key = command_key;
  if found then
    if prior.business_date <> business_date_input or prior.opening_float_centavos <> opening_float_input or prior.counted_cash_centavos <> counted_cash_input or prior.correction_of is distinct from correction_of_input then
      raise exception 'Close key conflict';
    end if;
    return prior.id;
  end if;

  if correction_of_input is not null then
    select * into orig from public.daily_cash_closes where id = correction_of_input;
    if not found or orig.business_date <> business_date_input then
      raise exception 'Original close not found for this date';
    end if;
    if clean_note is null or length(clean_note) < 2 then
      raise exception 'Enter a reason for the close adjustment';
    end if;
  elsif exists(select 1 from public.daily_cash_closes where business_date = business_date_input and correction_of is null) then
    raise exception 'This business day is already closed. Submit an adjustment referencing the original close.';
  end if;

  t := private.drawer_totals(business_date_input);
  expected := opening_float_input
    + (t->>'cash_receipts_centavos')::bigint
    - (t->>'cash_refunds_centavos')::bigint
    + (t->>'cash_in_centavos')::bigint
    - (t->>'cash_out_centavos')::bigint;
  variance := counted_cash_input - expected;

  insert into public.daily_cash_closes(
    business_date, cutoff_at, opening_float_centavos,
    cash_receipts_centavos, cash_refunds_centavos, cash_in_centavos, cash_out_centavos,
    expected_cash_centavos, counted_cash_centavos, variance_centavos,
    note, correction_of, idempotency_key, closed_by
  ) values (
    business_date_input, now(), opening_float_input,
    (t->>'cash_receipts_centavos')::bigint, (t->>'cash_refunds_centavos')::bigint,
    (t->>'cash_in_centavos')::bigint, (t->>'cash_out_centavos')::bigint,
    expected, counted_cash_input, variance,
    clean_note, correction_of_input, command_key, auth.uid()
  ) returning id into cid;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), case when correction_of_input is null then 'daily_close_recorded' else 'daily_close_adjusted' end, 'daily_cash_close', cid, jsonb_build_object('business_date', business_date_input, 'variance_centavos', variance));
  return cid;
end $$;

create or replace function public.record_transfer_reconciliation(
  merchant_account_input text,
  reference_input text,
  amount_input centavos,
  receipt_date_input date,
  note_input text default null,
  command_key uuid default null
) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  prior public.transfer_reconciliations;
  acct text := trim(coalesce(merchant_account_input, ''));
  ref text := upper(trim(coalesce(reference_input, '')));
  clean_note text := nullif(trim(coalesce(note_input, '')), '');
  pmt public.payments;
  pmt_date date;
  match_status text;
  rid uuid;
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if command_key is null or receipt_date_input is null or amount_input is null or amount_input <= 0
    or length(acct) not between 1 and 80 or ref !~ '^[A-Z0-9-]{4,80}$' then
    raise exception 'Invalid transfer entry';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('transfer_recon:' || command_key::text, 0));
  select * into prior from public.transfer_reconciliations where idempotency_key = command_key;
  if found then
    if prior.normalized_reference <> ref or prior.amount_centavos <> amount_input or prior.receipt_date <> receipt_date_input or prior.merchant_account <> acct then
      raise exception 'Reconciliation key conflict';
    end if;
    return prior.id;
  end if;

  if exists(select 1 from public.transfer_reconciliations where merchant_account = acct and normalized_reference = ref) then
    match_status := 'duplicate';
    select * into pmt from public.payments where method = 'transfer' and kind = 'payment' and status = 'verified' and normalized_reference = ref limit 1;
  else
    select * into pmt from public.payments where method = 'transfer' and kind = 'payment' and status = 'verified' and normalized_reference = ref limit 1;
    if not found then
      match_status := 'unmatched';
    elsif pmt.amount_centavos <> amount_input then
      match_status := 'amount_mismatch';
    else
      pmt_date := (pmt.verified_at at time zone 'Asia/Manila')::date;
      if pmt_date is distinct from receipt_date_input then
        match_status := 'date_mismatch';
      else
        match_status := 'matched';
      end if;
    end if;
  end if;

  insert into public.transfer_reconciliations(payment_id, merchant_account, normalized_reference, amount_centavos, receipt_date, status, note, idempotency_key, recorded_by)
    values (pmt.id, acct, ref, amount_input, receipt_date_input, match_status, clean_note, command_key, auth.uid())
    returning id into rid;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'transfer_reconciled', 'transfer_reconciliation', rid, jsonb_build_object('status', match_status, 'reference', ref));
  return rid;
end $$;

create or replace function public.record_standard_cost(
  variant_id_input uuid,
  option_id_input uuid,
  material_input centavos,
  wrap_input centavos,
  labor_input centavos,
  effective_from_input date,
  note_input text default null
) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  cid uuid;
  clean_note text := nullif(trim(coalesce(note_input, '')), '');
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if ((variant_id_input is not null) = (option_id_input is not null)) or effective_from_input is null
    or material_input is null or wrap_input is null or labor_input is null then
    raise exception 'Invalid standard cost';
  end if;
  if variant_id_input is not null then
    insert into public.standard_costs(variant_id, material_cost_centavos, wrap_cost_centavos, labor_cost_centavos, effective_from, note, created_by)
      values (variant_id_input, material_input, wrap_input, labor_input, effective_from_input, clean_note, auth.uid())
      on conflict (variant_id, effective_from) where variant_id is not null do update
        set material_cost_centavos = excluded.material_cost_centavos,
            wrap_cost_centavos = excluded.wrap_cost_centavos,
            labor_cost_centavos = excluded.labor_cost_centavos,
            note = excluded.note
      returning id into cid;
  else
    insert into public.standard_costs(option_id, material_cost_centavos, wrap_cost_centavos, labor_cost_centavos, effective_from, note, created_by)
      values (option_id_input, material_input, wrap_input, labor_input, effective_from_input, clean_note, auth.uid())
      on conflict (option_id, effective_from) where option_id is not null do update
        set material_cost_centavos = excluded.material_cost_centavos,
            wrap_cost_centavos = excluded.wrap_cost_centavos,
            labor_cost_centavos = excluded.labor_cost_centavos,
            note = excluded.note
      returning id into cid;
  end if;
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values (auth.uid(), 'standard_cost_saved', 'standard_cost', cid, jsonb_build_object('effective_from', effective_from_input));
  return cid;
end $$;

revoke all on function
  private.snapshot_order_item_cost(uuid, date),
  private.handle_order_fulfilled(),
  private.handle_order_item_inserted_fulfilled(),
  private.drawer_totals(date),
  public.preview_drawer_cash(date, centavos),
  public.record_cash_movement(date, text, centavos, text, uuid),
  public.record_expense(date, text, text, centavos, text, uuid, boolean, uuid),
  public.record_daily_close(date, centavos, centavos, text, uuid, uuid),
  public.record_transfer_reconciliation(text, text, centavos, date, text, uuid),
  public.record_standard_cost(uuid, uuid, centavos, centavos, centavos, date, text)
from public, anon, authenticated;

grant execute on function
  public.preview_drawer_cash(date, centavos),
  public.record_cash_movement(date, text, centavos, text, uuid),
  public.record_expense(date, text, text, centavos, text, uuid, boolean, uuid),
  public.record_daily_close(date, centavos, centavos, text, uuid, uuid),
  public.record_transfer_reconciliation(text, text, centavos, date, text, uuid),
  public.record_standard_cost(uuid, uuid, centavos, centavos, centavos, date, text)
to authenticated;
