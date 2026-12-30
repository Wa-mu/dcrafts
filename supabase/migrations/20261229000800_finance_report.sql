-- One statement snapshot for both the dashboard and reconciliation download.
-- Return a single JSON document so REST row limits cannot silently cut off a month.
create function public.finance_activity(from_day date, to_day date, channel_filter text default '', method_filter text default '')
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  start_at timestamptz:=from_day::timestamp at time zone 'Asia/Manila';
  end_at timestamptz:=(to_day+1)::timestamp at time zone 'Asia/Manila';
  result jsonb;
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  if from_day is null or to_day is null or from_day>to_day
    or channel_filter not in ('','pos','website','instagram') or method_filter not in ('','cash','transfer')
    then raise exception 'Invalid report filters'; end if;

  with ledger as (
    select p.id,p.order_id,p.kind,(p.verified_at at time zone 'Asia/Manila')::date as day,
       p.method,p.amount_centavos::bigint as amount, p.normalized_reference as reference,
       p.parent_payment_id as original, null::text as category
    from payments p
    where p.status='verified' and p.verified_at>=start_at and p.verified_at<end_at
    union all
    select o.id,o.id,'fulfillment',(o.fulfilled_at at time zone 'Asia/Manila')::date,
       null,o.total_centavos,null,null,null
    from orders o where o.status='completed' and o.fulfilled_at>=start_at and o.fulfilled_at<end_at
    union all
    select o.id,o.id,case when payment_status='awaiting_verification' then 'proof' else 'unpaid' end,
      (o.created_at at time zone 'Asia/Manila')::date,
      case when payment_status='awaiting_verification' then 'transfer' else contact_snapshot->>'payment' end,
      o.total_centavos,null,null,null
    from orders o where o.status not in ('cancelled','completed') and payment_status in ('unpaid','failed','awaiting_verification')
    union all
    select e.id,e.order_id,'expense',e.expense_date,e.payment_method,
       case when e.correction_of is null then e.amount_centavos else -e.amount_centavos end,
       null,e.correction_of,e.category
    from expenses e where e.expense_date between from_day and to_day
    union all
    -- Count linked costs once, when both fulfillment and the expense have happened.
    select e.id,e.order_id,'direct',greatest(e.expense_date,(o.fulfilled_at at time zone 'Asia/Manila')::date),
       null,case when e.correction_of is null then e.amount_centavos else -e.amount_centavos end,
       null,e.correction_of,e.category
    from expenses e join orders o on o.id=e.order_id
    where o.fulfilled_at is not null and e.category<>'overhead'
      and greatest(e.expense_date,(o.fulfilled_at at time zone 'Asia/Manila')::date) between from_day and to_day
  ), scoped as (
    select l.*,o.order_number,o.source,o.fulfilled_at,o.created_at,o.requested_date,
      coalesce(p.method,o.contact_snapshot->>'payment') as order_method,
      p.verified_at as receipt_at,o.delivery_fee_centavos
    from ledger l left join orders o on o.id=l.order_id
    left join payments p on p.order_id=o.id and p.kind='payment' and p.status='verified'
    where (channel_filter='' or o.source=channel_filter)
      and (method_filter='' or case when l.kind in ('payment','refund','unpaid','proof') then l.method
            else coalesce(p.method,o.contact_snapshot->>'payment') end=method_filter)
  ), costs as (
    select i.order_id,
      case when bool_and(i.unit_cost_centavos is not null)
        then sum(i.unit_cost_centavos::numeric*i.quantity) end as item_cost,
      array_agg(i.id) filter(where i.unit_cost_centavos is null) as missing
    from order_items i join (select distinct order_id from scoped where kind in ('fulfillment','direct','refund')) s
      on i.order_id=s.order_id group by i.order_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id',s.id,'orderId',s.order_id,'number',s.order_number,'source',s.source,
      'kind',s.kind,'day',s.day,'method',coalesce(s.method,s.order_method),'amount',s.amount,
      'reference',s.reference,'original',s.original,'category',s.category,
      'ordered',(s.created_at at time zone 'Asia/Manila')::date,
      'received',(s.receipt_at at time zone 'Asia/Manila')::date,
      'fulfilled',(s.fulfilled_at at time zone 'Asia/Manila')::date,
      'delivery',case when s.kind='fulfillment' then s.delivery_fee_centavos end,
      'cost',c.item_cost,'missing',c.missing
    ) order by s.day desc,s.id,s.kind),'[]'::jsonb) into result
  from scoped s left join costs c on c.order_id=s.order_id;
  return result;
end $$;
revoke all on function public.finance_activity(date,date,text,text) from public,anon,authenticated;
grant execute on function public.finance_activity(date,date,text,text) to authenticated;

-- The review queue includes verified payments still missing a matched statement,
-- even if there was a date or amount mismatch or the statement was corrected.
create function public.transfer_review(business_day date) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public,pg_temp as $$
begin
  if not private.is_admin() then raise exception 'Administrator required'; end if;
  return (with statements as (
    select t.*,n.id as replaced_by from transfer_reconciliations t
      left join transfer_reconciliations n on n.correction_of=t.id
  )
  select jsonb_build_object(
   'entries',coalesce((select jsonb_agg(jsonb_build_object(
     'id',t.id,'account',t.merchant_account,'reference',t.normalized_reference,
     'amount',t.amount_centavos,'status',t.status,'replacedBy',t.replaced_by,
     'original',t.correction_of,'orderId',p.order_id,'number',o.order_number,
     'verifiedAmount',p.amount_centavos,'verifiedDate',(p.verified_at at time zone 'Asia/Manila')::date,
     'note',t.note) order by t.created_at desc) from statements t
     left join payments p on p.id=t.payment_id left join orders o on o.id=p.order_id
     where t.receipt_date=business_day),'[]'::jsonb),
   'missing',coalesce((select jsonb_agg(jsonb_build_object(
     'id',p.id,'reference',p.normalized_reference,'amount',p.amount_centavos,
     'orderId',o.id,'number',o.order_number) order by p.verified_at desc)
     from payments p join orders o on o.id=p.order_id
     where p.method='transfer' and p.status='verified' and p.kind='payment'
      and p.verified_at>=business_day::timestamp at time zone 'Asia/Manila'
      and p.verified_at<(business_day+1)::timestamp at time zone 'Asia/Manila'
      and not exists(select from statements s where s.payment_id=p.id and s.status='matched' and s.replaced_by is null)),
      '[]'::jsonb)
  ));
end $$;
revoke all on function public.transfer_review(date) from public,anon,authenticated;
grant execute on function public.transfer_review(date) to authenticated;
