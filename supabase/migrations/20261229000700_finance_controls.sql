-- Customers can still read their own receipts. Never expose internal costs through
-- the authenticated role, including via embedded order_items in the REST API.
revoke select on public.order_items from authenticated;
grant select (id,order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,
  customization_snapshot,quantity,unit_price_centavos,line_total_centavos,
  stock_state,created_at,updated_at) on public.order_items to authenticated;

-- Before the snapshot trigger existed, history is the only reliable fulfillment
-- timestamp. Leave those costs unknown rather than applying today's rates.
update public.orders o set fulfilled_at = h.completed_at
from (select order_id, min(created_at) completed_at from public.order_status_history
      where to_status='completed' group by order_id) h
where o.id=h.order_id and o.status='completed' and o.fulfilled_at is null;

alter table public.cash_movements add column reversal_of uuid unique references public.cash_movements;
create unique index expenses_one_reversal on public.expenses(correction_of) where correction_of is not null;
alter table public.transfer_reconciliations add column correction_of uuid unique references public.transfer_reconciliations;
-- An effective date can have revisions. The snapshot function reads the latest
-- by effective_from and created_at. Never change a published cost in place.
drop index public.standard_costs_variant_date, public.standard_costs_option_date;
create index on public.standard_costs(variant_id,effective_from desc,created_at desc) where variant_id is not null;
create index on public.standard_costs(option_id,effective_from desc,created_at desc) where option_id is not null;

-- Route all client writes through one command boundary with actor-bound retries.
revoke execute on function
 public.record_cash_movement(date,text,centavos,text,uuid),
 public.record_daily_close(date,centavos,centavos,text,uuid,uuid),
 public.record_expense(date,text,text,centavos,text,uuid,boolean,uuid),
 public.record_standard_cost(uuid,uuid,centavos,centavos,centavos,date,text),
 public.record_transfer_reconciliation(text,text,centavos,date,text,uuid)
from public,anon,authenticated;

create table private.finance_commands(
  command_key uuid primary key,
  actor uuid not null,
  operation text not null,
  request_hash bytea not null,
  record_id uuid not null
);
alter table private.finance_commands enable row level security;
revoke all on private.finance_commands from public,anon,authenticated;

-- Serialize cash posts and closes on the same business date. Keep a dated
-- adjustment trail even if a POS transaction started before the close committed.
create table public.drawer_adjustments(
  id uuid primary key default gen_random_uuid(),
  close_id uuid not null references public.daily_cash_closes,
  payment_id uuid unique references public.payments,
  movement_id uuid unique references public.cash_movements,
  delta_centavos bigint not null,
  actor_id uuid references public.profiles,
  posted_at timestamptz not null default clock_timestamp(),
  check (num_nonnulls(payment_id,movement_id)=1)
);
alter table public.drawer_adjustments enable row level security;
revoke all on public.drawer_adjustments from public,anon,authenticated;
grant select on public.drawer_adjustments to authenticated;
create policy staff_read on public.drawer_adjustments for select to authenticated using (private.is_admin());
create index on public.drawer_adjustments(close_id);
create function private.log_late_cash() returns trigger language plpgsql security definer
 set search_path=pg_catalog,public,pg_temp as $$
declare d date; pid uuid; mid uuid; delta bigint; original uuid;
begin
  if tg_table_name='payments' then
    if new.status<>'verified' or new.method<>'cash' then return new; end if;
    if tg_op='UPDATE' and old.status='verified' then return new; end if;
    d:=(new.verified_at at time zone 'Asia/Manila')::date;
    pid:=new.id;
    delta:=case when new.kind='refund' then -new.amount_centavos else new.amount_centavos end;
  else
    d:=new.business_date;
    mid:=new.id;
    delta:=case when new.direction='out' then -new.amount_centavos else new.amount_centavos end;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('daily_close:'||d::text,0));
  select id into original from daily_cash_closes where business_date=d and correction_of is null;
  if found then
    insert into drawer_adjustments(close_id,payment_id,movement_id,delta_centavos,actor_id)
      values(original,pid,mid,delta,auth.uid());
  end if;
  return new;
end $$;
revoke all on function private.log_late_cash() from public,anon,authenticated;
create trigger log_cash_payment after insert or update of status on public.payments
 for each row execute function private.log_late_cash();
create trigger log_cash_movement after insert on public.cash_movements
 for each row execute function private.log_late_cash();

create function private.close_clock() returns trigger language plpgsql set search_path='' as $$
begin
  new.cutoff_at:=clock_timestamp();
  new.created_at:=new.cutoff_at;
  return new;
end $$;
revoke all on function private.close_clock() from public,anon,authenticated;
create trigger close_clock before insert on public.daily_cash_closes
 for each row execute function private.close_clock();

create function public.post_finance(operation_input text, payload jsonb, command_key_input uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  actor uuid:=auth.uid(); prior private.finance_commands; fingerprint bytea;
  result uuid; entry_day date; amount centavos; reason text; original uuid; movement uuid;
  expense expenses; cash cash_movements; stmt transfer_reconciliations; payment payments;
  account_name text; ref text; outcome text; linked_order uuid; cost_target uuid;
begin
  if actor is null or not private.is_admin() then raise exception 'Administrator required'; end if;
  if command_key_input is null or jsonb_typeof(payload) is distinct from 'object'
     or length(payload::text)>4096 or operation_input is null then raise exception 'Invalid finance request'; end if;
  fingerprint:=sha256(convert_to(payload::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended('finance:'||command_key_input::text,0));
  select * into prior from private.finance_commands where command_key=command_key_input;
  if found then
    if prior.actor<>actor or prior.operation<>operation_input or prior.request_hash<>fingerprint then
      raise exception 'Finance command conflict';
    end if;
    return prior.record_id;
  end if;
  if coalesce(payload->>'day','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid date'; end if;
  entry_day:=(payload->>'day')::date;
  if operation_input<>'cost' and entry_day>(now() at time zone 'Asia/Manila')::date then
    raise exception 'Choose today or an earlier date';
  end if;
  original:=nullif(payload->>'original','')::uuid;
  reason:=nullif(trim(payload->>'reason'),'');
  amount:=(payload->>'amount')::centavos;
  if operation_input in ('expense','movement','transfer') and coalesce(amount,0)<=0 then
    raise exception 'Enter a positive amount';
  end if;
  if operation_input='movement' then
    result:=record_cash_movement(entry_day,payload->>'direction',amount,reason,command_key_input);
  elsif operation_input='close' then
    if original is not null and not exists(select from daily_cash_closes
          where id=original and correction_of is null and business_date=entry_day) then
      raise exception 'Original close not found for this date';
    end if;
    result:=record_daily_close(entry_day,(payload->>'opening')::centavos,
      (payload->>'counted')::centavos,reason,original,command_key_input);
  elsif operation_input='expense' then
    if nullif(trim(payload->>'order'),'') is not null then
      select id into linked_order from orders where order_number=upper(trim(payload->>'order'));
      if not found then raise exception 'Linked order not found'; end if;
      if payload->>'category'='overhead' then raise exception 'Overhead must be unlinked'; end if;
    end if;
    result:=record_expense(entry_day,payload->>'category',reason,amount,payload->>'method',
                           linked_order,coalesce((payload->>'drawer')::boolean,false),command_key_input);
  elsif operation_input in ('reverse_expense','reverse_movement') then
    if coalesce(length(reason),0) not between 2 and 220 then raise exception 'Enter a correction reason'; end if;
    if operation_input='reverse_expense' then
      select * into expense from expenses where id=original and correction_of is null for update;
      if not found or entry_day<expense.expense_date or exists(select from expenses where correction_of=original)
        then raise exception 'Expense cannot be reversed'; end if;
      if expense.cash_movement_id is not null then
        insert into cash_movements(business_date,direction,amount_centavos,reason,idempotency_key,actor_id,reversal_of)
          values(entry_day,'in',expense.amount_centavos,reason,command_key_input,actor,expense.cash_movement_id)
          returning id into movement;
      end if;
      insert into expenses(expense_date,category,description,amount_centavos,payment_method,order_id,
                           cash_movement_id,correction_of,idempotency_key,recorded_by)
        values(entry_day,expense.category,reason,expense.amount_centavos,expense.payment_method,
               expense.order_id,movement,original,command_key_input,actor) returning id into result;
    else
      select * into cash from cash_movements where id=original and reversal_of is null for update;
      if not found or entry_day<cash.business_date or exists(select from expenses where cash_movement_id=original)
         or exists(select from cash_movements where reversal_of=original)
         then raise exception 'Movement cannot be reversed'; end if;
      insert into cash_movements(business_date,direction,amount_centavos,reason,idempotency_key,actor_id,reversal_of)
        values(entry_day,case cash.direction when 'in' then 'out' else 'in' end,
               cash.amount_centavos,reason,command_key_input,actor,original) returning id into result;
    end if;
  elsif operation_input='cost' then
    cost_target:=(payload->>'target')::uuid;
    if coalesce(payload->>'type','') not in ('variant','option') or cost_target is null then
      raise exception 'Select a variant or option';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('standard:'||cost_target::text,0));
    insert into standard_costs(variant_id,option_id,material_cost_centavos,wrap_cost_centavos,
                              labor_cost_centavos,effective_from,note,created_by,created_at)
      values(case when payload->>'type'='variant' then cost_target end,
             case when payload->>'type'='option' then cost_target end,
             (payload->>'material')::centavos,(payload->>'wrap')::centavos,
             (payload->>'labor')::centavos,entry_day,reason,actor,clock_timestamp()) returning id into result;
  elsif operation_input='transfer' then
    account_name:=upper(trim(payload->>'account'));
    ref:=upper(trim(payload->>'reference'));
    if coalesce(length(account_name),0) not between 1 and 80 or coalesce(ref,'') !~ '^[A-Z0-9-]{4,80}$' then
      raise exception 'Check account and reference';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('statement:'||ref,0));
    if original is not null then
      select * into stmt from transfer_reconciliations where id=original for update;
      if not found or exists(select from transfer_reconciliations where correction_of=original)
          or coalesce(length(reason),0)<2 then raise exception 'Check the original entry and correction reason'; end if;
    end if;
    select * into payment from payments where method='transfer' and kind='payment'
        and status='verified' and normalized_reference=ref;
    -- Verified payment references are globally unique. Do not credit a second
    -- account for a payment already matched to another statement.
    if exists(select from transfer_reconciliations t
       where t.id is distinct from original and t.normalized_reference=ref
         and (upper(t.merchant_account)=account_name or t.status='matched')
         and t.status<>'duplicate'
         and not exists(select from transfer_reconciliations newer where newer.correction_of=t.id))
      then outcome:='duplicate';
    elsif payment.id is null then outcome:='unmatched';
    elsif payment.amount_centavos<>amount then outcome:='amount_mismatch';
    elsif (payment.verified_at at time zone 'Asia/Manila')::date<>entry_day then outcome:='date_mismatch';
    else outcome:='matched'; end if;
    insert into transfer_reconciliations(payment_id,merchant_account,normalized_reference,amount_centavos,
       receipt_date,status,note,idempotency_key,recorded_by,correction_of,created_at)
      values(payment.id,account_name,ref,amount,entry_day,outcome,reason,command_key_input,actor,original,clock_timestamp())
      returning id into result;
  else raise exception 'Invalid finance operation';
  end if;
  insert into private.finance_commands values(command_key_input,actor,operation_input,fingerprint,result);
  if operation_input in ('cost','transfer','reverse_expense','reverse_movement') then
    insert into audit_logs(actor_id,action,entity_type,entity_id,metadata)
      values(actor,'finance_'||operation_input,'finance',result,jsonb_build_object('day',entry_day,'original',original));
  end if;
  return result;
end $$;
revoke all on function public.post_finance(text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.post_finance(text,jsonb,uuid) to authenticated;
