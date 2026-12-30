-- Invoked only by the loopback demo runner, never by Supabase migrations.
begin;
select set_config('demo.staff', :'staff', true), set_config('demo.buyer', :'buyer', true);
do $$
declare
 staff uuid:=current_setting('demo.staff')::uuid;
 buyer uuid:=current_setting('demo.buyer')::uuid;
 today date:=(now() at time zone 'Asia/Manila')::date;
 sale uuid; payload jsonb;
begin
 if not exists(select from auth.users where id=staff and raw_app_meta_data->>'dcrafts_demo'='staff')
    or not exists(select from auth.users where id=buyer and raw_app_meta_data->>'dcrafts_demo'='buyer')
    then raise exception 'Local demo identities required'; end if;
 insert into admin_memberships(user_id) values(staff) on conflict do nothing;
 -- Do not reinsert orders, restore stock or overwrite owner edits on restart.
 if exists(select from categories where slug='demo-bouquets') then return; end if;
 insert into categories(slug,name,is_active) values
   ('demo-bouquets','Bouquets',true),('demo-stems','Single stems',true),('demo-custom','Custom bouquets',true);
 insert into products(category_id,slug,name,description,fulfillment_mode,lead_time_days,featured,occasion_tags,status,published_at)
 select c.id, 'demo-'||s, n, x.description, case when lead=0 then 'ready_made' else 'made_to_order' end,
   lead, featured, tags, 'active',now()
 from (values
  ('bouquets','crimson','Crimson Kiss','Velvet red blooms, pink lilies and tiny white flowers in a deep red wrap.',0,true,array['Anniversary','Valentine''s Day']),
  ('bouquets','violet','Violet Lilies','Hand-shaped purple and white chenille lilies tied with a sheer ribbon.',0,true,array['Birthday','Graduation']),
  ('custom','garden','Mixed Garden','Choose a wrap and ribbon for a hand-tied mix of bright flowers and little white daisies.',2,true,array['Birthday','Thank you']),
  ('bouquets','sky','Sky Blue Posy','Sunflower and ivory rose in a powder blue wrap. Sample photo by MERAKI BOUQUET on Unsplash.',0,false,array['Graduation','Thank you']),
  ('stems','daisy','Blush Daisy','A pink gerbera stem for a tiny vase. Fresh flower reference photo by Maria Lupan on Unsplash.',0,false,array['Thank you']),
  ('custom','sunshine','Golden Sunflowers','Choose a finish for a sunny yellow bouquet. Fresh flower reference photo by Nur demirbaş on Unsplash.',1,false,array['Graduation','Birthday'])
 ) as x(category,s,n,description,lead,featured,tags) join categories c on c.slug='demo-'||x.category;
 insert into product_images(product_id,object_path,alt_text,sort_order)
 select p.id,'demo/'||photo||'.webp',alt,rank from (values
  ('crimson','bouquet-crimson-tulip','Red and pink handmade bouquet in crimson paper',0),
  ('violet','bouquet-lavender-lilies','Purple lilies in lilac wrapping',0),
  ('garden','bouquet-mixed-garden','Blue, yellow, pink and red chenille flowers',0),
  ('garden','bouquet-mixed-garden-wide','Mixed bouquet in woven mesh tied with a white bow',1),
  ('sky','sky','Artificial sunflower and rose in sky blue paper',0),
  ('daisy','daisy','Single pink gerbera on a pale background',0),
  ('sunshine','sunshine','Yellow sunflowers wrapped in brown paper',0)
 ) as x(s,photo,alt,rank) join products p on p.slug='demo-'||s;
 insert into product_variants(product_id,sku,label,color,price_centavos,stock_on_hand,is_active)
 select p.id,'DEMO-'||code,label,color,price*100,stock,true from (values
   ('crimson','RED','Classic','Red',600,18),('crimson','RED-L','Deluxe','Red',890,6),
   ('violet','VIO','Classic','Purple',750,12),('violet','LIL','Petite','Lavender',450,4),
   ('garden','MIX','7 stems','Multicolor',720,0),('garden','MIX-L','12 stems','Multicolor',1050,0),
   ('daisy','DAI','Single stem','Pink',120,24),('sky','SKY','Mini','Blue',350,8),
   ('sunshine','SUN','3 stems','Yellow',490,0)
 ) as x(s,code,label,color,price,stock) join products p on p.slug='demo-'||s;
 insert into inventory_movements(variant_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id)
 select id,stock_on_hand,0,'Sample opening stock',gen_random_uuid(),staff from product_variants where sku like 'DEMO-%' and stock_on_hand>0;
 insert into customization_options(product_id,group_key,option_key,label,price_delta_centavos,active)
 select p.id,g,k,l,price*100,true from products p cross join (values
   ('wrap','kraft','Kraft paper',0),('wrap','mesh','Woven mesh',40),
   ('ribbon','ivory','Ivory satin',0),('ribbon','rose','Rose velvet',25)
 ) as x(g,k,l,price) where p.slug in ('demo-garden','demo-sunshine');
 insert into standard_costs(variant_id,material_cost_centavos,wrap_cost_centavos,effective_from,created_by,note)
 select id,price_centavos*3/10,case when sku in ('DEMO-DAI','DEMO-SUN','DEMO-MIX','DEMO-MIX-L') then 0 else 3000 end,today,staff,'Sample cost'
 from product_variants where sku like 'DEMO-%';
 insert into standard_costs(option_id,wrap_cost_centavos,effective_from,created_by,note)
 select o.id,500+o.price_delta_centavos/2,today,staff,'Sample cost'
 from customization_options o join products p on p.id=o.product_id where p.slug in ('demo-garden','demo-sunshine');
 insert into store_settings(key,value) values ('fulfillment','{"delivery_centavos": 9500}'),
   ('payment_instructions','"Local test only. Do not send money. Use a sample reference and a test image."') on conflict do nothing;
 perform set_config('request.jwt.claim.sub',staff::text,true);
 payload:=jsonb_build_object('source','pos','payment','cash','method','pickup','tendered',100000,'date',today,
   'lines',jsonb_build_array(jsonb_build_object('quantity',1,'variant',(select id from product_variants where sku='DEMO-RED'))));
 sale:=place_order(payload,order_quote(payload),gen_random_uuid());
 perform post_finance('expense',jsonb_build_object('day',today,'category','overhead','amount',8000,'method','cash',
   'drawer',true,'reason','Sample studio supplies'),gen_random_uuid());
 payload:=jsonb_build_object('source','instagram','payment','transfer','reference','DEMO-IG-750','method','pickup','date',today,
   'lines',jsonb_build_array(jsonb_build_object('quantity',1,'variant',(select id from product_variants where sku='DEMO-VIO'))));
 sale:=place_order(payload,order_quote(payload),gen_random_uuid());
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 payload:=jsonb_build_object('source','website','payment','transfer','method','pickup','date',today+3,'name','Demo buyer','phone','00000000000',
   'lines',jsonb_build_array(jsonb_build_object('quantity',1,'variant',(select id from product_variants where sku='DEMO-MIX'),
   'options',(select jsonb_agg(o.id) from customization_options o join products p on o.product_id=p.id
     where p.slug='demo-garden' and option_key in ('mesh','ivory')))));
 sale:=place_order(payload,order_quote(payload),gen_random_uuid());
end $$;
commit;
