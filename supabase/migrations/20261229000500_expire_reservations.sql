create extension if not exists pg_cron;
create function private.expire_reservations() returns integer language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare o orders; item order_items; released integer:=0;
begin
 for o in select * from orders where status='pending' and payment_status in ('unpaid','failed') and reservation_expires_at<=now() order by reservation_expires_at limit 50 for update skip locked loop
   for item in select * from order_items where order_id=o.id and stock_state='reserved' order by variant_id loop
     update product_variants set reserved_qty=reserved_qty-item.quantity where id=item.variant_id;
     update order_items set stock_state='released' where id=item.id;
     insert into inventory_movements(variant_id,order_item_id,delta_on_hand,delta_reserved,reason,idempotency_key)
       values(item.variant_id,item.id,0,-item.quantity,'reservation expired',gen_random_uuid());
   end loop;
   update production_capacity set booked_units=booked_units-coalesce((o.contact_snapshot->>'capacity_units')::int,0) where date=o.requested_date;
   update orders set status='cancelled',reservation_expires_at=null where id=o.id;
   insert into order_status_history(order_id,from_status,to_status,note) values(o.id,o.status,'cancelled','Payment reservation expired');
   released:=released+1;
 end loop;
 return released;
end $$;
revoke all on function private.expire_reservations() from public,anon,authenticated;
select cron.schedule('dcrafts-expire-unpaid','*/5 * * * *','select private.expire_reservations()');
