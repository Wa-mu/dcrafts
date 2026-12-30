-- Fully isolated even when the local sample catalog is installed.
begin;
insert into auth.users(id,raw_user_meta_data) values ('00000000-0000-4000-8000-000000000777','{"name":"Stem test buyer"}');
update products set slug='finish-before-test' where slug='bouquet-finishing';
insert into categories(slug,name,is_active) values('single-stems','Single stems',true),('test-assembly','Assembly',true)
 on conflict(slug) do update set is_active=true;
insert into products(slug,name,category_id,fulfillment_mode,lead_time_days,status)
select x.slug,x.slug,c.id,x.mode,x.lead,'active'
from (values ('test-rose','single-stems','ready_made',0),('test-iris','single-stems','ready_made',0),
 ('test-posy','test-assembly','ready_made',0),('bouquet-finishing','test-assembly','made_to_order',1)) x(slug,category,mode,lead)
join categories c on c.slug=x.category;
insert into product_variants(product_id,sku,label,price_centavos,stock_on_hand,is_active)
select id,'TEST-STEM-'||slug,case when slug='test-rose' then 'Pink' else 'Test' end,case when slug='bouquet-finishing' then 0 else 10000 end,5,true
from products where slug in ('test-rose','test-iris','test-posy','bouquet-finishing');
insert into customization_options(product_id,group_key,option_key,label,price_delta_centavos,active)
select id,g,k,l,price,true from products cross join (values
  ('wrap','silk','Blue silk',2500),('ribbon','sage','Sage satin',0)
) f(g,k,l,price) where slug='bouquet-finishing';

set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000777';
do $$
declare
 rose uuid:=(select id from product_variants where sku='TEST-STEM-test-rose');
 iris uuid:=(select id from product_variants where sku='TEST-STEM-test-iris');
 posy uuid:=(select id from product_variants where sku='TEST-STEM-test-posy');
 finish uuid:=(select id from product_variants where sku='TEST-STEM-bouquet-finishing');
 wrapping uuid:=(select o.id from customization_options o join products p on p.id=o.product_id where p.slug='bouquet-finishing' and o.group_key='wrap');
 ribbon uuid:=(select o.id from customization_options o join products p on p.id=o.product_id where p.slug='bouquet-finishing' and o.group_key='ribbon');
 line jsonb; payload jsonb; quote jsonb; oid uuid; tomorrow date:=(now() at time zone 'Asia/Manila')::date+1;
begin
 line:=jsonb_build_object('variant',finish,'quantity',2,'options',jsonb_build_array(wrapping,ribbon),'message','For you',
    'stems',jsonb_build_array(jsonb_build_object('variant',rose,'quantity',2,'price',1),jsonb_build_object('variant',iris,'quantity',1)));
 payload:=jsonb_build_object('lines',jsonb_build_array(line),'method','pickup','payment','cash','date',tomorrow,'name','Demo','phone','00000000000');
 quote:=order_quote(payload);
 if (quote->>'total')::int<>65000 or (quote->>'earliest')::date<>tomorrow or jsonb_array_length(quote->'items')<>3 then raise exception 'Wrong bouquet quote'; end if;
 begin perform order_quote(jsonb_set(payload,'{lines,0,stems}','[]')); raise exception 'Empty bouquet accepted';
 exception when others then if sqlerrm<>'Choose at least one stem' then raise; end if; end;
 begin perform order_quote(jsonb_set(payload,'{lines,0,stems,0,variant}',to_jsonb(posy))); raise exception 'Non-stem accepted';
 exception when others then if sqlerrm<>'Choose single stems only' then raise; end if; end;
 begin perform order_quote(jsonb_set(payload,'{lines}',jsonb_build_array(line,line))); raise exception 'Aggregate overbooking';
 exception when others then if sqlerrm not like 'Insufficient available stock%' then raise; end if; end;
 begin perform order_quote(jsonb_set(payload,'{lines}',jsonb_build_array(line,jsonb_build_object('variant',rose,'quantity',2)))); raise exception 'Loose stem overbooking';
 exception when others then if sqlerrm not like 'Insufficient available stock%' then raise; end if; end;
 if exists(select from jsonb_array_elements(quote->'items') i where i->'customization' ? 'main_flower')
   then raise exception 'Legacy quote changed'; end if;
 begin perform order_quote(jsonb_set(payload,'{lines,0,main_variant}',to_jsonb(posy))); raise exception 'Unselected main accepted';
 exception when others then if sqlerrm<>'Choose a main flower from this bouquet' then raise; end if; end;
 begin perform order_quote(jsonb_set(payload,'{lines,0,main_variant}','null')); raise exception 'Null main accepted';
 exception when others then if sqlerrm<>'Choose a main flower from this bouquet' then raise; end if; end;
 payload:=jsonb_set(payload,'{lines,0,main_variant}',to_jsonb(iris));
 quote:=order_quote(payload);
 if (quote->>'total')::int<>65000 or jsonb_array_length(quote->'items')<>3
    or (select count(*) from jsonb_array_elements(quote->'items') i where i->'customization'->>'main_flower'='true')<>1
    then raise exception 'Main flower pricing or selection incorrect'; end if;
 oid:=place_order(payload,quote,gen_random_uuid());
 if (select count(*) from order_items where order_id=oid and customization_snapshot->>'bouquet'='1')<>3
   or not exists(select from order_items where order_id=oid and variant_id=finish and customization_snapshot->>'message'='For you'
     and customization_snapshot->'options' @> '{"wrap":"Blue silk","ribbon":"Sage satin"}')
   or not exists(select from order_items where order_id=oid and variant_id=iris and customization_snapshot->>'main_flower'='true')
   or not exists(select from order_items where order_id=oid and variant_id=rose and product_name_snapshot like '% / Pink')
   or (select reserved_qty from product_variants where id=rose)<>4 then raise exception 'Incorrect snapshot or reserve'; end if;
 perform advance_order(oid,'cancelled');
 if exists(select from product_variants where id in (rose,iris) and reserved_qty<>0) then raise exception 'Reservation not released'; end if;
end $$;
rollback;
