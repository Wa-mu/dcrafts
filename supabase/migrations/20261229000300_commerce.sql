-- Locks, snapshots and state transitions run in one transaction per command.
create function private.quote_line(line jsonb, staff boolean) returns jsonb
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare v product_variants; p products; opt customization_options; selection uuid;
  qty integer := (line->>'quantity')::int; unit bigint; labels jsonb:='{}'; snapshot jsonb;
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
    unit:=unit+opt.price_delta_centavos;
  end loop;
  if exists(select from customization_options where product_id=p.id and active and not labels ? group_key) then raise exception 'Choose all bouquet options'; end if;
  snapshot:=jsonb_build_object('options',labels,'message',coalesce(line->>'message',''));
  return jsonb_build_object('name',p.name||' / '||v.label,'sku',v.sku,'product',p.id,'variant',v.id,'quantity',qty,'unit',unit,'lead',p.lead_time_days,'stock',case when p.fulfillment_mode='ready_made' then 'reserved' else 'none' end,'customization',snapshot);
end $$;

create function public.order_quote(payload jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,public,pg_temp as $$
declare line jsonb; item jsonb; items jsonb:='[]'; subtotal centavos:=0; discount centavos:=coalesce((payload->>'discount')::bigint,0);
  fee centavos:=0; lead_days int:=0; staff boolean:=coalesce(payload->>'source','website') in ('pos','instagram'); rules jsonb;
begin
  if auth.uid() is null or (staff and not private.is_admin()) then raise exception 'Access denied'; end if;
  if jsonb_typeof(payload->'lines') is distinct from 'array' or jsonb_array_length(payload->'lines') not between 1 and 30 or length(payload::text)>32000 then raise exception 'Invalid basket'; end if;
  if not staff and discount<>0 then raise exception 'Invalid discount'; end if;
  if exists(select from jsonb_array_elements(payload->'lines') l where l ? 'variant' group by l->>'variant' having count(*)>1) then raise exception 'Combine duplicate variants'; end if;
  select value into rules from store_settings where key='fulfillment' for share;
  if payload->>'method'='delivery' then
    if rules->>'delivery_centavos' is null then raise exception 'Delivery is unavailable'; end if;
    fee:=(rules->>'delivery_centavos')::centavos;
  elsif payload->>'method' is distinct from 'pickup' then raise exception 'Select a fulfillment method'; end if;
  for line in select value from jsonb_array_elements(payload->'lines') order by value->>'variant',value::text loop
    item:=private.quote_line(line,staff); items:=items||jsonb_build_array(item);
    subtotal:=subtotal+(item->>'unit')::bigint*(item->>'quantity')::int;
    lead_days:=greatest(lead_days,(item->>'lead')::int);
  end loop;
  if discount>subtotal then raise exception 'Discount exceeds subtotal'; end if;
  return jsonb_build_object('items',items,'subtotal',subtotal,'fee',fee,'discount',discount,'total',subtotal-discount+fee,'earliest',(now() at time zone 'Asia/Manila')::date+lead_days);
end $$;

create function public.place_order(payload jsonb, expected jsonb, command_key uuid) returns uuid
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare actor uuid:=auth.uid(); channel text:=coalesce(payload->>'source','website'); staff boolean:=channel in ('pos','instagram');
  previous orders; oid uuid:=gen_random_uuid(); iid uuid; q jsonb; item jsonb; qty int; instant boolean; pay text:=payload->>'payment';
  requested date:=(payload->>'date')::date; fingerprint text:=encode(sha256(convert_to(jsonb_build_array(payload,expected)::text,'UTF8')),'hex');
  total bigint; cap production_capacity; units int; finish order_state; ref text:=upper(trim(payload->>'reference'));
begin
  if actor is null or command_key is null or channel not in ('website','pos','instagram') or (staff and not private.is_admin()) then raise exception 'Access denied'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text||channel||command_key::text,0));
  select * into previous from orders where idempotency_key=command_key and source=channel and (case when staff then created_by else customer_id end)=actor;
  if found then
    if previous.request_hash<>fingerprint then raise exception 'Order key already used'; end if;
    return previous.id;
  end if;
  q:=order_quote(payload);
  if q is distinct from expected then raise exception 'Prices changed. Review the new quote'; end if;
  total:=(q->>'total')::bigint;
  if requested is null or requested<(q->>'earliest')::date then raise exception 'Select an available date'; end if;
  if not staff and (length(trim(coalesce(payload->>'name',''))) not between 1 and 120 or coalesce(payload->>'phone','') !~ '^[+0-9 ()-]{7,24}$') then raise exception 'Enter your name and phone'; end if;
  if payload->>'method'='delivery' and length(trim(coalesce(payload->>'address',''))) not between 8 and 500 then raise exception 'Enter the delivery address'; end if;
  if pay is null or pay not in ('cash','transfer') or (not staff and pay='cash' and payload->>'method'<>'pickup') then raise exception 'Invalid payment method'; end if;
  if staff and pay='cash' and coalesce((payload->>'tendered')::centavos,-1)<total then raise exception 'Insufficient cash'; end if;
  if staff and pay='transfer' and coalesce(ref,'') !~ '^[A-Z0-9-]{4,80}$' then raise exception 'Enter verified transfer reference'; end if;
  select coalesce(sum((x->>'quantity')::int),0) into units from jsonb_array_elements(q->'items') x where x->>'stock'='none' and x ? 'variant';
  select * into cap from production_capacity where date=requested for update;
  if found and units>0 then update production_capacity set booked_units=booked_units+units where date=requested; else units:=0; end if;
  instant:=staff and payload->>'method'='pickup' and not exists(select from jsonb_array_elements(q->'items') x where x->>'stock'='none' and x ? 'variant');
  finish:=case when instant then 'completed' when staff then 'confirmed' else 'pending' end;
  insert into orders(id,order_number,customer_id,source,status,payment_status,subtotal_centavos,discount_centavos,delivery_fee_centavos,total_centavos,contact_snapshot,address_snapshot,fulfillment_method,requested_date,reservation_expires_at,idempotency_key,request_hash,created_by,notes)
  values(oid,'DC-'||upper(left(oid::text,13)),case when not staff then actor end,channel,finish,case when staff or total=0 then 'paid' else 'unpaid' end,(q->>'subtotal')::bigint,(q->>'discount')::bigint,(q->>'fee')::bigint,total,
    jsonb_build_object('name',payload->>'name','phone',payload->>'phone','payment',pay,'capacity_units',units,'cash_received',case when staff and pay='cash' then (payload->>'tendered')::bigint end),case when payload->>'method'='delivery' then jsonb_build_object('address',payload->>'address') end,payload->>'method',requested,case when not staff and total>0 then now()+interval '24 hours' end,command_key,fingerprint,actor,null);
  for item in select value from jsonb_array_elements(q->'items') loop
    qty:=(item->>'quantity')::int;
    insert into order_items(order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,customization_snapshot,quantity,unit_price_centavos,line_total_centavos,stock_state)
    values(oid,(item->>'product')::uuid,(item->>'variant')::uuid,item->>'name',item->>'sku',item->'customization',qty,(item->>'unit')::bigint,qty*(item->>'unit')::bigint,case when instant and item->>'stock'='reserved' then 'consumed' else item->>'stock' end) returning id into iid;
    if item->>'stock'='reserved' then
      update product_variants set reserved_qty=reserved_qty+case when instant then 0 else qty end,stock_on_hand=stock_on_hand-case when instant then qty else 0 end where id=(item->>'variant')::uuid;
      insert into inventory_movements(variant_id,order_item_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id) values((item->>'variant')::uuid,iid,case when instant then -qty else 0 end,case when instant then 0 else qty end,'order',gen_random_uuid(),actor);
    end if;
  end loop;
  if staff and total>0 then insert into payments(order_id,method,status,kind,amount_centavos,normalized_reference,verified_by,verified_at,idempotency_key) values(oid,pay,'verified','payment',total,case when pay='transfer' then ref end,actor,now(),command_key); end if;
  insert into order_status_history(order_id,to_status,actor_id) values(oid,finish,actor);
  return oid;
end $$;
revoke all on function private.quote_line(jsonb,boolean),public.order_quote(jsonb),public.place_order(jsonb,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.order_quote(jsonb),public.place_order(jsonb,jsonb,uuid) to authenticated;
