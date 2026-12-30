-- Preserve the existing quote and locking rules. A main flower is an
-- optional designation on one chosen stem variant, including its shade.
-- Older clients can still submit bouquets without this field.
create or replace function public.order_quote(payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  line jsonb; part jsonb; item jsonb; parts jsonb:='[]'; items jsonb:='[]';
  subtotal centavos:=0; discount centavos:=coalesce((payload->>'discount')::bigint,0);
  fee centavos:=0; lead_days int:=0; staff boolean:=coalesce(payload->>'source','website') in ('pos','instagram');
  rules jsonb; bouquet int:=0; copies int; product_slug text; category_slug text;
begin
  if auth.uid() is null or (staff and not private.is_admin()) then raise exception 'Access denied'; end if;
  if jsonb_typeof(payload->'lines') is distinct from 'array' or jsonb_array_length(payload->'lines') not between 1 and 30
    or length(payload::text)>32000 then raise exception 'Invalid basket'; end if;
  if not staff and discount<>0 then raise exception 'Invalid discount'; end if;
  if exists(select from jsonb_array_elements(payload->'lines') l where l ? 'variant' and not l ? 'stems'
    group by (l->>'variant')::uuid having count(*)>1) then raise exception 'Combine duplicate variants'; end if;
  select value into rules from store_settings where key='fulfillment' for share;
  if payload->>'method'='delivery' then
    if rules->>'delivery_centavos' is null then raise exception 'Delivery is unavailable'; end if;
    fee:=(rules->>'delivery_centavos')::centavos;
  elsif payload->>'method' is distinct from 'pickup' then raise exception 'Select a fulfillment method'; end if;

  for line in select value from jsonb_array_elements(payload->'lines') loop
    if line ? 'stems' then
      copies:=(line->>'quantity')::int;
      if line ? 'manual' or jsonb_typeof(line->'stems') is distinct from 'array'
        or jsonb_array_length(line->'stems') not between 1 and 99 or copies is null or copies not between 1 and 99
        then raise exception 'Choose at least one stem'; end if;
      if exists(select from jsonb_array_elements(line->'stems') s group by (s->>'variant')::uuid having count(*)>1)
        then raise exception 'Combine matching stems'; end if;
      if line ? 'main_variant' and (jsonb_typeof(line->'main_variant') <> 'string'
        or not exists(select from jsonb_array_elements(line->'stems') s
                      where s->>'variant'=line->>'main_variant'))
        then raise exception 'Choose a main flower from this bouquet'; end if;
      bouquet:=bouquet+1;
      parts:=parts||jsonb_build_object('line',line-'stems','group',bouquet,'finish',true);
      for part in select value from jsonb_array_elements(line->'stems') loop
        parts:=parts||jsonb_build_object('group',bouquet,'finish',false,
          'main',part->>'variant'=line->>'main_variant','line',
          jsonb_build_object('variant',part->>'variant','quantity',copies*(part->>'quantity')::int));
      end loop;
    else
      if line ? 'main_variant' then raise exception 'Only bouquets can have a main flower'; end if;
      parts:=parts||jsonb_build_object('line',line);
    end if;
  end loop;

  -- Lock in variant order across the whole basket, including loose stems.
  for part in select value from jsonb_array_elements(parts)
    order by (value->'line'->>'variant')::uuid,value::text loop
    line:=part->'line';
    item:=private.quote_line(line,staff);
    if item ? 'product' then
      select p.slug,c.slug into product_slug,category_slug from products p join categories c on p.category_id=c.id
       where p.id=(item->>'product')::uuid;
      if (product_slug='bouquet-finishing') is distinct from coalesce((part->>'finish')::boolean,false)
        then raise exception 'Choose a bouquet finish and at least one stem'; end if;
      if part ? 'group' then
        if part->>'finish'='false' and category_slug not in ('single-stems','demo-stems')
          then raise exception 'Choose single stems only'; end if;
        if part->'main'='true'::jsonb then
          item:=jsonb_set(item,'{customization,main_flower}','true'::jsonb);
        end if;
        item:=jsonb_set(item,'{customization,bouquet}',part->'group')||
          jsonb_build_object('name','Bouquet '||(part->>'group')||' · '||(item->>'name'));
      end if;
    end if;
    items:=items||jsonb_build_array(item);
    subtotal:=subtotal+(item->>'unit')::bigint*(item->>'quantity')::int;
    lead_days:=greatest(lead_days,(item->>'lead')::int);
  end loop;
  if exists(select from jsonb_array_elements(items) i join product_variants v on v.id=(i->>'variant')::uuid
    where i->>'stock'='reserved' group by v.id having sum((i->>'quantity')::int)>v.stock_on_hand-v.reserved_qty)
    then raise exception 'Insufficient available stock across bouquets and loose stems'; end if;
  if discount>subtotal then raise exception 'Discount exceeds subtotal'; end if;
  return jsonb_build_object('items',items,'subtotal',subtotal,'fee',fee,'discount',discount,'total',subtotal-discount+fee,'earliest',(now() at time zone 'Asia/Manila')::date+lead_days);
end $$;
revoke all on function public.order_quote(jsonb) from public,anon;
grant execute on function public.order_quote(jsonb) to authenticated;
