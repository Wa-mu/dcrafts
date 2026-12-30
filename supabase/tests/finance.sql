-- Run only on a local Supabase stack. Nothing from the scenario is committed.
begin;
insert into auth.users(id,raw_user_meta_data) values
 ('00000000-0000-4000-8000-000000000901','{"name":"Finance test staff"}'),
 ('00000000-0000-4000-8000-000000000902','{"name":"Finance test shopper"}');
insert into admin_memberships(user_id) values ('00000000-0000-4000-8000-000000000901');
insert into categories(id,slug,name,is_active) values ('00000000-0000-4000-8000-000000000903','fin-test','Test',true);
insert into products(id,slug,category_id,name,status,fulfillment_mode,lead_time_days)
 values('00000000-0000-4000-8000-000000000904','fin-pos','00000000-0000-4000-8000-000000000903','Test mixed bouquet','active','ready_made',0);
insert into product_variants(id,product_id,sku,label,price_centavos,stock_on_hand,is_active)
 values('00000000-0000-4000-8000-000000000905','00000000-0000-4000-8000-000000000904','FIN-TEST','Classic',28000,10,true);
insert into customization_options(id,product_id,group_key,option_key,label,price_delta_centavos,active)
 values('00000000-0000-4000-8000-000000000906','00000000-0000-4000-8000-000000000904','wrap','silk','Silk',2000,true);

set local role anon;
do $$ begin
 begin perform finance_activity(current_date,current_date); raise exception 'Anonymous read'; exception when insufficient_privilege then null; end;
 begin perform post_finance('expense','{}',gen_random_uuid()); raise exception 'Anonymous write'; exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000902';
do $$ begin
 begin perform finance_activity(current_date,current_date); raise exception 'Customer read';
 exception when others then if sqlerrm<>'Administrator required' then raise; end if; end;
 begin perform post_finance('close','{}',gen_random_uuid()); raise exception 'Customer write';
 exception when others then if sqlerrm<>'Administrator required' then raise; end if; end;
 begin perform unit_cost_centavos from order_items; raise exception 'Customer cost disclosure'; exception when insufficient_privilege then null; end;
 begin perform cost_snapshot from order_items; raise exception 'Customer snapshot disclosure'; exception when insufficient_privilege then null; end;
 if exists(select from standard_costs) or exists(select from expenses) or exists(select from daily_cash_closes) then raise exception 'Customer finance rows'; end if;
end $$;

-- Use actual order entry and cost snapshot triggers, including an order without costs.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000901';
do $$
declare
 today date:=(now() at time zone 'Asia/Manila')::date;
 variant uuid:='00000000-0000-4000-8000-000000000905';
 opt uuid:='00000000-0000-4000-8000-000000000906';
 cart jsonb; sale uuid; ig uuid; variant_rate jsonb; line jsonb;
begin
 cart:=jsonb_build_object('date',today,'method','pickup','payment','cash','tendered',100000,'source','pos',
    'lines',jsonb_build_array(jsonb_build_object('quantity',2,'variant',variant,'options',jsonb_build_array(opt))));
 variant_rate:=jsonb_build_object('type','variant','target',variant,'material',9000,'labor',1000,'wrap',0,'day',today);
 perform post_finance('cost',variant_rate,gen_random_uuid());
 ig:=place_order(cart||'{"source":"instagram","payment":"transfer","reference":"FIN-TEST-IG"}',
   order_quote(cart||'{"source":"instagram","payment":"transfer","reference":"FIN-TEST-IG"}'),gen_random_uuid());
 perform post_finance('cost',jsonb_build_object('type','option','target',opt,'material',0,'labor',0,'wrap',500,'day',today),gen_random_uuid());
 sale:=place_order(cart,order_quote(cart),gen_random_uuid());
 perform post_finance('cost',variant_rate||'{"material":20000}',gen_random_uuid());
 perform record_payment(sale,'refund');
 select r into line from jsonb_array_elements(finance_activity(today,today)) r where r->>'orderId'=sale::text and r->>'kind'='fulfillment';
 if (line->>'cost')::int is distinct from 21000 or (line->>'amount')::int<>60000 then raise exception 'Mixed cost, quantity or refund error'; end if;
 select r into line from jsonb_array_elements(finance_activity(today,today)) r where r->>'orderId'=ig::text and r->>'kind'='fulfillment';
 if jsonb_array_length(line->'missing') is distinct from 1 or line->>'cost' is not null then raise exception 'Missing option cost not flagged'; end if;
 perform set_config('fin.sale',sale::text,true);
 perform set_config('fin.ig',ig::text,true);
end $$;
reset role;
-- Isolate the ledger on a past day, with a refund exactly at the next midnight.
update payments set verified_at=case when kind='refund' then '2001-01-02 16:00:00Z'::timestamptz else '2001-01-01 16:00:00Z'::timestamptz end
 where order_id in (current_setting('fin.sale')::uuid,current_setting('fin.ig')::uuid);
update orders set fulfilled_at='2001-01-02 15:59:59Z' where id in (current_setting('fin.sale')::uuid,current_setting('fin.ig')::uuid);
insert into orders(id,order_number,customer_id,source,payment_status,subtotal_centavos,discount_centavos,delivery_fee_centavos,total_centavos,contact_snapshot,fulfillment_method,idempotency_key,request_hash)
 values('00000000-0000-4000-8000-000000000908','FIN-PENDING','00000000-0000-4000-8000-000000000902','website','awaiting_verification',500,0,0,500,'{"payment":"transfer"}','pickup',gen_random_uuid(),'fixture');
insert into payments(order_id,method,status,kind,amount_centavos,idempotency_key)
 values('00000000-0000-4000-8000-000000000908','transfer','pending','payment',500,gen_random_uuid());

set local role authenticated;
do $$
declare
 d date:='2001-01-02'; sale uuid:=current_setting('fin.sale')::uuid;
 command uuid:=gen_random_uuid(); spend uuid; cid uuid; mid uuid; stmt uuid;
 expense jsonb; closing jsonb; entry jsonb; activity jsonb; net int; parts int;
begin
 expense:=jsonb_build_object('day',d,'method','cash','drawer',true,'amount',8000,'reason','Test courier',
    'category','courier','order',(select order_number from orders where id=sale));
 spend:=post_finance('expense',expense,command);
 if post_finance('expense',expense,command)<>spend then raise exception 'Repeat expense'; end if;
 begin perform post_finance('expense',expense||'{"amount":9000}',command); raise exception 'Uncaught key reuse';
 exception when others then if sqlerrm<>'Finance command conflict' then raise; end if; end;
 activity:=finance_activity(d,d);
 select sum((r->>'amount')::int) into net from jsonb_array_elements(activity) r where r->>'kind'='payment';
 select sum((r->>'amount')::int) into parts from unnest(array['pos','instagram','website']) ch,
    lateral jsonb_array_elements(finance_activity(d,d,ch)) r where r->>'kind'='payment';
 if net is distinct from 120000 or net is distinct from parts or exists(select from jsonb_array_elements(activity) r where r->>'kind'='refund')
    or (select count(*) from jsonb_array_elements(activity) r where r->>'kind'='expense' and r->>'id'=spend::text)<>1
    or (select count(*) from jsonb_array_elements(activity) r where r->>'kind'='direct' and r->>'id'=spend::text)<>1
    or not exists(select from jsonb_array_elements(activity) r where r->>'kind'='proof' and r->>'number'='FIN-PENDING') then raise exception 'Ledger scope'; end if;
 if not exists(select from jsonb_array_elements(finance_activity(d+1,d+1,'pos','cash')) r where r->>'kind'='refund' and r->>'amount'='60000' and r->>'received'=d::text)
   then raise exception 'Midnight refund'; end if;
 if (preview_drawer_cash(d,50000)->>'expected_cash_centavos')::int<>102000 then raise exception 'Cash preview'; end if;
 command:=gen_random_uuid();
 closing:=jsonb_build_object('day',d,'opening',50000,'counted',100000);
 cid:=post_finance('close',closing,command);
 if post_finance('close',closing,command)<>cid or not exists(select from daily_cash_closes where id=cid and variance_centavos=-2000 and cash_out_centavos=8000)
   then raise exception 'Close retry or variance'; end if;
 begin perform post_finance('close',closing,gen_random_uuid()); raise exception 'Duplicate close';
 exception when others then if sqlerrm not like 'This business day is already closed%' then raise; end if; end;
 perform post_finance('reverse_expense',jsonb_build_object('day',d,'original',spend,'reason','Returned payout'),gen_random_uuid());
 if not exists(select from drawer_adjustments where close_id=cid and delta_centavos=8000) then raise exception 'Late payout reversal'; end if;
 mid:=post_finance('movement',jsonb_build_object('day',d,'amount',1000,'direction','in','reason','Extra float'),gen_random_uuid());
 perform post_finance('reverse_movement',jsonb_build_object('day',d,'original',mid,'reason','Count correction'),gen_random_uuid());
 perform post_finance('close',closing||jsonb_build_object('original',cid,'reason','New count'),gen_random_uuid());
 if not exists(select from daily_cash_closes where correction_of=cid and expected_cash_centavos=110000) then raise exception 'Corrected close'; end if;
 entry:=jsonb_build_object('day',d-1,'amount',60000,'account','Test wallet','reference',' fin-test-ig ');
 stmt:=post_finance('transfer',entry,gen_random_uuid());
 if (transfer_review(d-1)->'entries'->0->>'status') is distinct from 'date_mismatch' then raise exception 'Date mismatch'; end if;
 entry:=entry||jsonb_build_object('day',d);
 perform post_finance('transfer',entry||jsonb_build_object('original',stmt,'reason','Corrected receipt date'),gen_random_uuid());
 perform post_finance('transfer',entry,gen_random_uuid());
 perform post_finance('transfer',entry||'{"reference":"no-match"}',gen_random_uuid());
 if (select count(distinct status) from transfer_reconciliations where receipt_date=d and status in ('matched','duplicate','unmatched'))<>3
    or jsonb_array_length(transfer_review(d)->'missing')<>0 then raise exception 'Transfer matching'; end if;
 begin update expenses set description='overwrite' where id=spend; raise exception 'Mutable history'; exception when insufficient_privilege then null; end;
end $$;
rollback;
