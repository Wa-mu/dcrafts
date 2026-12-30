-- Run with an authorized database owner session after migrations.
-- Read-only. Results contain check names and booleans, never customer data.
begin read only;
with active_products as (
  select p.id,p.slug,p.fulfillment_mode,c.slug as category
  from public.products p join public.categories c on c.id=p.category_id
  where p.status='active' and c.is_active
), checks(check_name,ready) as (values
  ('Main flower migration installed', exists(
    select from supabase_migrations.schema_migrations where version='20261230001000'
  )),
  ('Row security enabled on public tables', not exists(
    select from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p') and not relrowsecurity
  )),
  ('Quotes restricted to signed-in users',
    not has_function_privilege('anon','public.order_quote(jsonb)','execute')
    and has_function_privilege('authenticated','public.order_quote(jsonb)','execute')),
  ('Private payment proof bucket',exists(select from storage.buckets where id='payment-proofs' and not public)),
  ('Public catalog photo bucket',exists(select from storage.buckets where id='product-photos' and public)),
  ('One active reservation expiry job',(select count(*)=1 from cron.job where jobname='dcrafts-expire-unpaid' and active)),
  ('Administrator assigned',exists(select from public.admin_memberships)),
  ('No demo catalog or demo users',
    not exists(select from public.products where slug like 'demo-%')
    and not exists(select from auth.users where raw_app_meta_data ? 'dcrafts_demo')),
  ('Published shop product with active variant',exists(
    select from active_products p join public.product_variants v on p.id=v.product_id
    where p.slug<>'bouquet-finishing' and v.is_active
  )),
  ('Available single stem for custom bouquets',exists(
    select from active_products p join public.product_variants v on p.id=v.product_id
    where p.category='single-stems' and p.fulfillment_mode='ready_made' and v.is_active
      and v.stock_on_hand>v.reserved_qty
      and not exists(select from public.customization_options o where o.product_id=p.id and o.active)
  )),
  ('Bouquet assembly with wrap and ribbon',exists(
    select from active_products p where p.slug='bouquet-finishing' and p.fulfillment_mode='made_to_order'
      and (select count(*)=1 from public.product_variants v where v.product_id=p.id and v.is_active)
      and (select count(distinct group_key)=2 from public.customization_options o
           where o.product_id=p.id and active and group_key in ('wrap','ribbon'))
  )),
  ('Payment instructions present',exists(
    select from public.store_settings where key='payment_instructions' and jsonb_typeof(value)='string'
       and length(trim(value #>> '{}'))>0
  )),
  ('Privacy, terms and refund text present',(
    select count(*)=3 from public.store_settings where key in ('privacy','terms','refund_policy')
      and jsonb_typeof(value)='string' and length(trim(value #>> '{}'))>0
  ))
)
select check_name,ready from checks order by ready,check_name;
rollback;
