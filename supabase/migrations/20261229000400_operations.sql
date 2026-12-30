create function public.advance_order(order_id_input uuid, target order_state) returns void language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare o orders; item order_items; staff boolean:=private.is_admin();
begin
 select * into strict o from orders where id=order_id_input for update;
 if auth.uid() is null or (not staff and not (o.customer_id is not distinct from auth.uid() and o.status in ('pending','cancelled') and target='cancelled')) then raise exception 'Access denied'; end if;
 if o.status=target then return; end if;
 if target='cancelled' then
   if o.status in ('completed','out_for_delivery') or o.payment_status in ('paid','awaiting_verification') then raise exception 'Review payment and fulfillment before cancellation'; end if;
 elsif not ((o.status='pending' and target='confirmed' and (o.payment_status='paid' or o.contact_snapshot->>'payment'='cash')) or (o.status='confirmed' and target in ('in_production','ready')) or (o.status='in_production' and target='ready') or (o.status='ready' and target='out_for_delivery' and o.fulfillment_method='delivery') or (o.status in ('ready','out_for_delivery') and target='completed' and o.payment_status='paid')) then raise exception 'Unavailable order transition'; end if;
 if target in ('completed','cancelled') then
   for item in select * from order_items where order_id=o.id and stock_state='reserved' order by variant_id loop
     update product_variants set reserved_qty=reserved_qty-item.quantity,stock_on_hand=stock_on_hand-case when target='completed' then item.quantity else 0 end where id=item.variant_id;
     insert into inventory_movements(variant_id,order_item_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id) values(item.variant_id,item.id,case when target='completed' then -item.quantity else 0 end,-item.quantity,target::text,gen_random_uuid(),auth.uid());
     update order_items set stock_state=case when target='completed' then 'consumed' else 'released' end where id=item.id;
   end loop;
   if target='cancelled' then update production_capacity set booked_units=booked_units-coalesce((o.contact_snapshot->>'capacity_units')::int,0) where date=o.requested_date; end if;
 end if;
 update orders set status=target,confirmed_date=case when target='confirmed' then requested_date else confirmed_date end,reservation_expires_at=null where id=o.id;
 insert into order_status_history(order_id,from_status,to_status,actor_id) values(o.id,o.status,target,auth.uid());
end $$;

create function public.record_payment(order_id_input uuid, operation text, reference_input text default '', proof text default '') returns void language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare o orders; pending payments; ref text:=upper(trim(reference_input)); actor uuid:=auth.uid();
begin
 select * into strict o from orders where id=order_id_input for update;
 if actor is null then raise exception 'Sign in required'; end if;
 if operation='submit' then
   if o.customer_id is distinct from actor or o.status='cancelled' or o.payment_status not in ('unpaid','failed') or o.total_centavos=0 then raise exception 'Submission unavailable'; end if;
   if ref !~ '^[A-Z0-9-]{4,80}$' or split_part(proof,'/',1)<>actor::text or split_part(proof,'/',2)<>o.id::text or not exists(select from storage.objects where bucket_id='payment-proofs' and name=proof) then raise exception 'Invalid proof or reference'; end if;
   insert into payments(order_id,method,status,kind,amount_centavos,normalized_reference,proof_object_path,idempotency_key) values(o.id,'transfer','pending','payment',o.total_centavos,ref,proof,gen_random_uuid());
   update orders set payment_status='awaiting_verification' where id=o.id;
 else
   if not private.is_admin() then raise exception 'Administrator required'; end if;
   if operation in ('verify','reject') then
     select * into strict pending from payments where order_id=o.id and status='pending' for update;
     if operation='verify' and (pending.normalized_reference is distinct from ref or pending.amount_centavos<>o.total_centavos) then raise exception 'Reference or amount mismatch'; end if;
     if operation='reject' and length(trim(reference_input)) not between 2 and 200 then raise exception 'Enter a rejection reason'; end if;
     update payments set status=case when operation='verify' then 'verified' else 'rejected' end,verified_by=actor,verified_at=now(),rejection_reason=case when operation='reject' then trim(reference_input) end where id=pending.id;
     update orders set payment_status=case when operation='verify' then 'paid' else 'failed' end where id=o.id;
   elsif operation='cash' and o.fulfillment_method='pickup' and o.status<>'cancelled' and o.payment_status in ('unpaid','failed') then
     insert into payments(order_id,method,status,kind,amount_centavos,verified_by,verified_at,idempotency_key) values(o.id,'cash','verified','payment',o.total_centavos,actor,now(),gen_random_uuid());
     update orders set payment_status='paid' where id=o.id;
   elsif operation='refund' and o.payment_status='paid' then
     select * into strict pending from payments where order_id=o.id and kind='payment' and status='verified';
     insert into payments(order_id,method,status,kind,amount_centavos,parent_payment_id,verified_by,verified_at,idempotency_key) values(o.id,pending.method,'verified','refund',pending.amount_centavos,pending.id,actor,now(),gen_random_uuid());
     update orders set payment_status='refunded' where id=o.id;
   else raise exception 'Unavailable payment action'; end if;
 end if;
 insert into audit_logs(actor_id,action,entity_type,entity_id) values(actor,'payment_'||operation,'order',o.id);
end $$;

create function public.adjust_inventory(variant uuid, change int, reason_input text, command_key uuid) returns void language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare prior inventory_movements;
begin
 if not private.is_admin() or change=0 or length(trim(reason_input)) not between 2 and 200 then raise exception 'Invalid inventory adjustment'; end if;
 perform pg_advisory_xact_lock(hashtextextended(command_key::text,0));
 select * into prior from inventory_movements where idempotency_key=command_key;
 if found then
   if prior.variant_id is distinct from variant or prior.delta_on_hand<>change or prior.actor_id is distinct from auth.uid() or prior.reason<>reason_input then raise exception 'Adjustment key conflict'; end if;
   return;
 end if;
 update product_variants set stock_on_hand=stock_on_hand+change where id=variant;
 insert into inventory_movements(variant_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id) values(variant,change,0,reason_input,command_key,auth.uid());
end $$;
revoke all on function advance_order(uuid,order_state),record_payment(uuid,text,text,text),adjust_inventory(uuid,int,text,uuid) from public,anon;
grant execute on function advance_order(uuid,order_state),record_payment(uuid,text,text,text),adjust_inventory(uuid,int,text,uuid) to authenticated;
create policy staff_write on categories for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert, update on categories to authenticated;
create policy staff_write on products for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert, update on products to authenticated;
create policy staff_write on product_images for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert, update on product_images to authenticated;
create policy staff_write on customization_options for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert, update on customization_options to authenticated;
create policy staff_write on store_settings for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert, update on store_settings to authenticated;
create policy staff_write on production_capacity for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert(date,max_units),update(max_units) on production_capacity to authenticated;
create policy staff_write on product_variants for all to authenticated using(private.is_admin()) with check(private.is_admin());
grant insert(product_id,sku,label,color,size,price_centavos,is_active),update(sku,label,color,size,price_centavos,is_active) on product_variants to authenticated;
grant select on store_settings to anon;
create policy published_settings on store_settings for select to anon,authenticated using(key in ('fulfillment','payment_instructions','privacy','terms','refund_policy'));
create policy catalog_photo_upload on storage.objects for insert to authenticated with check(bucket_id='product-photos' and private.is_admin());
grant delete on product_images to authenticated;
