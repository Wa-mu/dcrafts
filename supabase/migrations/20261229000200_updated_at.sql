create function private.touch_updated_at() returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke all on function private.touch_updated_at() from public, anon, authenticated;

do $$
declare relation_name text;
begin
  foreach relation_name in array array['profiles','addresses','categories','products','product_images','product_variants','customization_options','orders','order_items','payments','store_settings','production_capacity'] loop
    execute format('alter table public.%I add column updated_at timestamptz not null default now()',relation_name);
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()',relation_name);
  end loop;
end $$;
create index on favorites(product_id);
create index on orders(created_by);
create index on order_items(product_id);
create index on order_items(variant_id);
create index on payments(parent_payment_id);
create index on payments(verified_by);
create index on inventory_movements(variant_id);
create index on inventory_movements(order_item_id);
create index on inventory_movements(actor_id);
create index on order_status_history(actor_id);
create index on audit_logs(actor_id);
create index on admin_memberships(granted_by);
