create schema if not exists private;
create domain public.centavos as bigint check(value between 0 and 9007199254740991);
create type public.order_state as enum ('pending','confirmed','in_production','ready','out_for_delivery','completed','cancelled');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
display_name text check(length(display_name)<=120),
  avatar_url text,
  phone text check(length(phone)<=32),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;

create table public.admin_memberships (
  user_id uuid primary key references auth.users on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_memberships enable row level security;
revoke all on public.admin_memberships from public, anon, authenticated;

create table public.account_deletion_requests (
  user_id uuid primary key references auth.users on delete cascade,
  requested_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from public, anon, authenticated;

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  label text not null,
  recipient text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  barangay text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  country text not null default 'PH',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.addresses enable row level security;
revoke all on public.addresses from public, anon, authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.categories enable row level security;
revoke all on public.categories from public, anon, authenticated;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories,
  slug text not null unique,
  name text not null,
  description text,
  status text not null default 'draft' check(status in ('draft','active','archived')),
  fulfillment_mode text not null check(fulfillment_mode in ('ready_made','made_to_order')),
  lead_time_days int not null check(lead_time_days>=0),
  featured boolean not null default false,
  occasion_tags text[] not null default '{}',
  published_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;
revoke all on public.products from public, anon, authenticated;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products,
  object_path text not null unique,
  alt_text text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.product_images enable row level security;
revoke all on public.product_images from public, anon, authenticated;

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products,
  sku text not null unique,
  label text not null,
  color text,
  size text,
  price_centavos centavos not null,
  stock_on_hand int not null default 0 check(stock_on_hand>=0),
  reserved_qty int not null default 0 check(reserved_qty between 0 and stock_on_hand),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.product_variants enable row level security;
revoke all on public.product_variants from public, anon, authenticated;

create table public.customization_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products,
  group_key text not null,
  option_key text not null,
  label text not null,
  price_delta_centavos centavos not null,
  active boolean not null default false,
  config jsonb not null default '{}',
  unique nulls not distinct(product_id,group_key,option_key),
  created_at timestamptz not null default now()
);
alter table public.customization_options enable row level security;
revoke all on public.customization_options from public, anon, authenticated;

create table public.favorites (
  user_id uuid not null references profiles on delete cascade,
  product_id uuid not null references products,
  primary key(user_id,product_id),
  created_at timestamptz not null default now()
);
alter table public.favorites enable row level security;
revoke all on public.favorites from public, anon, authenticated;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references profiles,
  source text not null check(source in ('website','instagram','pos')),
  status order_state not null default 'pending',
  payment_status text not null default 'unpaid' check(payment_status in ('unpaid','awaiting_verification','paid','failed','refunded')),
  currency text not null default 'PHP' check(currency='PHP'),
  subtotal_centavos centavos not null,
  discount_centavos centavos not null check(discount_centavos<=subtotal_centavos),
  delivery_fee_centavos centavos not null,
  total_centavos centavos not null check(total_centavos=subtotal_centavos-discount_centavos+delivery_fee_centavos),
  contact_snapshot jsonb not null,
  address_snapshot jsonb,
  fulfillment_method text not null,
  requested_date date,
  confirmed_date date,
  reservation_expires_at timestamptz,
  idempotency_key uuid not null,
  request_hash text not null,
  created_by uuid references profiles,
  notes text,
  check(case when source='website' then customer_id is not null else created_by is not null end),
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
revoke all on public.orders from public, anon, authenticated;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders,
  product_id uuid references products,
  variant_id uuid references product_variants,
  product_name_snapshot text not null,
  sku_snapshot text,
  customization_snapshot jsonb,
  quantity int not null check(quantity>0),
  unit_price_centavos centavos not null,
  line_total_centavos centavos not null check(line_total_centavos=quantity*unit_price_centavos),
  stock_state text not null check(stock_state in ('reserved','consumed','released','none')),
  created_at timestamptz not null default now()
);
alter table public.order_items enable row level security;
revoke all on public.order_items from public, anon, authenticated;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders,
  method text not null,
  status text not null check(status in ('pending','verified','rejected')),
  kind text not null check(kind in ('payment','refund')),
  amount_centavos centavos not null check(amount_centavos>0),
  normalized_reference text,
  provider_payment_id text unique,
  proof_object_path text,
  verified_by uuid references profiles,
  verified_at timestamptz,
  rejection_reason text,
  idempotency_key uuid not null unique,
  parent_payment_id uuid references payments,
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;
revoke all on public.payments from public, anon, authenticated;

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references product_variants,
  order_item_id uuid references order_items,
  delta_on_hand int not null,
  delta_reserved int not null,
  reason text not null,
  idempotency_key uuid not null unique,
  actor_id uuid references profiles,
  created_at timestamptz not null default now()
);
alter table public.inventory_movements enable row level security;
revoke all on public.inventory_movements from public, anon, authenticated;

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders,
  from_status order_state,
  to_status order_state not null,
  actor_id uuid references profiles,
  note text,
  created_at timestamptz not null default now()
);
alter table public.order_status_history enable row level security;
revoke all on public.order_status_history from public, anon, authenticated;

create table public.store_settings (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
revoke all on public.store_settings from public, anon, authenticated;

create table public.production_capacity (
  date date primary key,
  max_units int not null check(max_units>=0),
  booked_units int not null default 0 check(booked_units between 0 and max_units),
  created_at timestamptz not null default now()
);
alter table public.production_capacity enable row level security;
revoke all on public.production_capacity from public, anon, authenticated;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public, anon, authenticated;

create unique index addresses_default on addresses(user_id) where is_default;
create unique index orders_web_retry on orders(customer_id,idempotency_key) where source='website';
create unique index orders_staff_retry on orders(created_by,idempotency_key,source) where source<>'website';
create unique index payments_verified_ref on payments(method,normalized_reference) where status='verified' and kind='payment';
create index on orders(customer_id,created_at);
create index on orders(status,confirmed_date);
create index on orders(source,created_at);
create index on payments(order_id,status);
create index on product_variants(product_id,is_active);
create index on products(category_id,status);
create index on order_items(order_id);
create index on order_status_history(order_id);
create index on product_images(product_id);
create index on addresses(user_id);

create function private.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,display_name) values(new.id,left(new.raw_user_meta_data->>'name',120));
  return new;
end $$;
revoke all on function private.create_profile() from public,anon,authenticated;
create trigger create_profile after insert on auth.users for each row execute function private.create_profile();
insert into profiles(id,display_name) select id,left(raw_user_meta_data->>'name',120) from auth.users on conflict do nothing;

create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.admin_memberships where user_id=(select auth.uid()))
$$;
revoke all on function private.is_admin() from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant select on categories to anon,authenticated;
create policy published on categories for select to anon,authenticated using (is_active);
grant select on products to anon,authenticated;
create policy published on products for select to anon,authenticated using (status='active' and exists(select 1 from categories c where c.id=category_id and c.is_active));
grant select on product_images to anon,authenticated;
create policy published on product_images for select to anon,authenticated using (exists(select 1 from products p where p.id=product_id));
grant select on product_variants to anon,authenticated;
create policy published on product_variants for select to anon,authenticated using (is_active and exists(select 1 from products p where p.id=product_id));
grant select on customization_options to anon,authenticated;
create policy published on customization_options for select to anon,authenticated using (active and (product_id is null or exists(select 1 from products p where p.id=product_id)));
grant select on profiles to authenticated;
create policy own_record on profiles for select to authenticated using (id=(select auth.uid()));
grant select on addresses to authenticated;
create policy own_record on addresses for select to authenticated using (user_id=(select auth.uid()));
grant select on favorites to authenticated;
create policy own_record on favorites for select to authenticated using (user_id=(select auth.uid()));
grant select on account_deletion_requests to authenticated;
create policy own_record on account_deletion_requests for select to authenticated using (user_id=(select auth.uid()));
grant select on admin_memberships to authenticated;
create policy own_record on admin_memberships for select to authenticated using (user_id=(select auth.uid()));
grant select on orders to authenticated;
create policy own_record on orders for select to authenticated using (customer_id=(select auth.uid()));
grant select on profiles to authenticated;
create policy staff_read on profiles for select to authenticated using ((select private.is_admin()));
grant select on admin_memberships to authenticated;
create policy staff_read on admin_memberships for select to authenticated using ((select private.is_admin()));
grant select on account_deletion_requests to authenticated;
create policy staff_read on account_deletion_requests for select to authenticated using ((select private.is_admin()));
grant select on addresses to authenticated;
create policy staff_read on addresses for select to authenticated using ((select private.is_admin()));
grant select on categories to authenticated;
create policy staff_read on categories for select to authenticated using ((select private.is_admin()));
grant select on products to authenticated;
create policy staff_read on products for select to authenticated using ((select private.is_admin()));
grant select on product_images to authenticated;
create policy staff_read on product_images for select to authenticated using ((select private.is_admin()));
grant select on product_variants to authenticated;
create policy staff_read on product_variants for select to authenticated using ((select private.is_admin()));
grant select on customization_options to authenticated;
create policy staff_read on customization_options for select to authenticated using ((select private.is_admin()));
grant select on favorites to authenticated;
create policy staff_read on favorites for select to authenticated using ((select private.is_admin()));
grant select on orders to authenticated;
create policy staff_read on orders for select to authenticated using ((select private.is_admin()));
grant select on order_items to authenticated;
create policy staff_read on order_items for select to authenticated using ((select private.is_admin()));
grant select on payments to authenticated;
create policy staff_read on payments for select to authenticated using ((select private.is_admin()));
grant select on inventory_movements to authenticated;
create policy staff_read on inventory_movements for select to authenticated using ((select private.is_admin()));
grant select on order_status_history to authenticated;
create policy staff_read on order_status_history for select to authenticated using ((select private.is_admin()));
grant select on store_settings to authenticated;
create policy staff_read on store_settings for select to authenticated using ((select private.is_admin()));
grant select on production_capacity to authenticated;
create policy staff_read on production_capacity for select to authenticated using ((select private.is_admin()));
grant select on audit_logs to authenticated;
create policy staff_read on audit_logs for select to authenticated using ((select private.is_admin()));
create policy own_order on order_items for select to authenticated using (exists(select 1 from orders o where o.id=order_id and o.customer_id=(select auth.uid())));
create policy own_order on order_status_history for select to authenticated using (exists(select 1 from orders o where o.id=order_id and o.customer_id=(select auth.uid())));
create policy own_order on payments for select to authenticated using (exists(select 1 from orders o where o.id=order_id and o.customer_id=(select auth.uid())));
grant update(display_name,avatar_url,phone) on profiles to authenticated;
create policy edit_self on profiles for update to authenticated using (id=(select auth.uid())) with check(id=(select auth.uid()));
grant insert(user_id) on account_deletion_requests to authenticated;
create policy request_deletion on account_deletion_requests for insert to authenticated with check(user_id=(select auth.uid()));
grant insert(user_id,product_id),delete on favorites to authenticated;
grant insert(user_id,label,recipient,phone,line1,line2,barangay,city,province,postal_code,country,is_default),update(label,recipient,phone,line1,line2,barangay,city,province,postal_code,country,is_default),delete on addresses to authenticated;
create policy own_changes on addresses for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_changes on favorites for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('product-photos','product-photos',true,5242880,array['image/jpeg','image/png','image/webp']),
('payment-proofs','payment-proofs',false,5242880,array['image/jpeg','image/png','image/webp']);

-- Proof writes are reserved for the signature-validating payment handler in Phase 07.
create policy read_own_proofs on storage.objects for select to authenticated using (
  bucket_id='payment-proofs' and ((select private.is_admin()) or (
    (storage.foldername(name))[1]=(select auth.uid())::text and
    exists(select 1 from orders o where o.id::text=(storage.foldername(name))[2] and o.customer_id=(select auth.uid()))
  ))
);
