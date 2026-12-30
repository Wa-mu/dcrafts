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
  ('bouquets','sky','Sky Blue Posy','A pipe-cleaner sunflower and ivory rose in a powder blue wrap. AI-generated sample image.',0,false,array['Graduation','Thank you']),
  ('stems','daisy','Blush Daisy','A single pink pipe-cleaner daisy with a golden center. AI-generated sample image.',0,false,array['Thank you']),
  ('custom','sunshine','Golden Sunflowers','Choose a finish for three golden pipe-cleaner sunflowers. AI-generated sample image.',1,false,array['Graduation','Birthday'])
 ) as x(category,s,n,description,lead,featured,tags) join categories c on c.slug='demo-'||x.category;
 insert into product_images(product_id,object_path,alt_text,sort_order)
 select p.id,'demo/'||photo||'.webp',alt,rank from (values
  ('crimson','bouquet-crimson-tulip','Red and pink handmade bouquet in crimson paper',0),
  ('violet','bouquet-lavender-lilies','Purple lilies in lilac wrapping',0),
  ('garden','bouquet-mixed-garden','Blue, yellow, pink and red chenille flowers',0),
  ('garden','bouquet-mixed-garden-wide','Mixed bouquet in woven mesh tied with a white bow',1),
  ('sky','sky','Pipe-cleaner sunflower and rose in sky blue paper',0),
  ('daisy','daisy','Pink pipe-cleaner daisy with a yellow center',0),
  ('sunshine','sunshine','Golden pipe-cleaner sunflowers in kraft paper',0)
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

-- Upgrade the original six-item demo in place. Keep order IDs, edits, rates
-- and inventory when the demo restarts.
do $$
declare
 staff uuid:=current_setting('demo.staff')::uuid;
 today date:=(now() at time zone 'Asia/Manila')::date;
 stem record; pid uuid; vid uuid; oid uuid;
begin
 if exists(select from store_settings where key='demo_stems_v2') then return; end if;
 update products set description=case slug
   when 'demo-sky' then 'A pipe-cleaner sunflower and ivory rose in a powder blue wrap. AI-generated sample image.'
   when 'demo-daisy' then 'A single pink pipe-cleaner daisy with a golden center. AI-generated sample image.'
   when 'demo-sunshine' then 'Choose a finish for three golden pipe-cleaner sunflowers. AI-generated sample image.'
 end where slug in ('demo-sky','demo-daisy','demo-sunshine') and description like '%on Unsplash.';
 update product_images set alt_text=case object_path
   when 'demo/sky.webp' then 'Pipe-cleaner sunflower and rose in sky blue paper'
   when 'demo/daisy.webp' then 'Pink pipe-cleaner daisy with a yellow center'
   when 'demo/sunshine.webp' then 'Golden pipe-cleaner sunflowers in kraft paper'
 end where object_path in ('demo/sky.webp','demo/daisy.webp','demo/sunshine.webp');
 for stem in select * from (values
   ('rose','Velvet Rose','Red',150,12),
   ('tulip','Peach Tulip','Peach',120,16),
   ('sunflower','Sunbeam Sunflower','Yellow',160,20),
   ('lily','Stargazer Lily','Pink',175,24),
   ('poppy','Coral Poppy','Coral',135,28),
   ('lavender','French Lavender','Purple',90,12),
   ('forget','Forget-Me-Not','Blue',110,16),
   ('orchid','Violet Orchid','Purple',190,20),
   ('peony','Candy Peony','Pink',180,24),
   ('dahlia','Plum Dahlia','Burgundy',175,28),
   ('cosmos','Ivory Cosmos','White',105,12),
   ('hydrangea','Misty Hydrangea','Blue',195,16),
   ('carnation','Apricot Carnation','Peach',130,20),
   ('daffodil','Lemon Daffodil','Yellow',130,24),
   ('anemone','Lilac Anemone','Lavender',145,28),
   ('calla','Pearl Calla Lily','White',150,12),
   ('iris','Indigo Iris','Blue',165,16),
   ('cherry','Cherry Blossom','Pink',115,20),
   ('marigold','Amber Marigold','Orange',125,24)
 ) as s(slug,name,color,price,stock) loop
   insert into products(category_id,slug,name,description,fulfillment_mode,lead_time_days,occasion_tags,status,published_at)
   select id,'demo-'||stem.slug,stem.name,'One '||lower(stem.color)||' pipe-cleaner stem. Order it on its own or mix it into a custom bouquet. AI-generated sample image.',
      'ready_made',0,array['Birthday','Thank you'],'active',now() from categories where slug='demo-stems'
   returning id into pid;
   insert into product_images(product_id,object_path,alt_text)
     values(pid,'demo/'||stem.slug||'.webp',stem.name||' · single '||lower(stem.color)||' pipe-cleaner flower');
   insert into product_variants(product_id,sku,label,color,price_centavos,stock_on_hand,is_active)
     values(pid,'DEMO-STEM-'||upper(stem.slug),'Single stem',stem.color,stem.price*100,stem.stock,true) returning id into vid;
   insert into inventory_movements(variant_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id)
     values(vid,stem.stock,0,'Sample opening stock',gen_random_uuid(),staff);
   insert into standard_costs(variant_id,material_cost_centavos,effective_from,created_by,note)
     values(vid,stem.price*30,today,staff,'Sample stem cost');
 end loop;
 insert into products(category_id,slug,name,description,fulfillment_mode,lead_time_days,status,published_at)
   select id,'bouquet-finishing','Custom arrangement','Assembly and finishing for a bouquet of single stems.',
   'made_to_order',1,'active',now() from categories where slug='demo-custom' returning id into pid;
 insert into product_variants(product_id,sku,label,price_centavos,is_active)
   values(pid,'DEMO-FINISH','Hand tied',0,true) returning id into vid;
 insert into standard_costs(variant_id,material_cost_centavos,effective_from,created_by,note)
   values(vid,0,today,staff,'Sample assembly included');
 for stem in select * from (values
   ('wrap','kraft','Kraft paper',0),('wrap','blush','Blush paper',20),('wrap','mesh','Woven mesh',40),
   ('ribbon','ivory','Ivory satin',0),('ribbon','sage','Sage satin',10),('ribbon','rose','Rose velvet',25)
 ) as f(grp,key,label,price) loop
   insert into customization_options(product_id,group_key,option_key,label,price_delta_centavos,active)
     values(pid,stem.grp,stem.key,stem.label,stem.price*100,true) returning id into oid;
   insert into standard_costs(option_id,wrap_cost_centavos,effective_from,created_by,note)
     values(oid,500+stem.price*50,today,staff,'Sample finish cost');
 end loop;
 insert into store_settings(key,value) values ('demo_stems_v2','true');
end $$;

-- Each sample color has its own SKU, opening movement and cost. Never
-- replenish stock or overwrite edits on subsequent demo starts.
do $$
declare
 staff uuid:=current_setting('demo.staff')::uuid;
 today date:=(now() at time zone 'Asia/Manila')::date;
 base record; shade text; vid uuid; oid uuid;
begin
 if exists(select from store_settings where key='demo_colors_v1') then return; end if;
 for base in
   select v.*, c.slug='demo-stems' as stem from product_variants v
   join products p on p.id=v.product_id join categories c on c.id=p.category_id
   where (v.sku='DEMO-DAI' or v.sku like 'DEMO-STEM-%' or v.sku in
     ('DEMO-RED','DEMO-RED-L','DEMO-VIO','DEMO-LIL','DEMO-SKY'))
     and p.slug like 'demo-%' and v.is_active
 loop
   if base.stem and base.label='Single stem' then
     update product_variants set label=base.color where id=base.id;
   elsif not base.stem and base.label in ('Classic','Deluxe','Mini','Petite') then
     update product_variants set label=base.label||' · '||base.color where id=base.id;
   end if;
   for shade in select name from unnest(array['Pink','White','Lavender','Blue','Red','Yellow'])
     with ordinality palette(name,n) where name<>base.color order by n limit (case when base.stem then 5 else 2 end)
   loop
     insert into product_variants(product_id,sku,label,color,price_centavos,stock_on_hand,is_active)
       values(base.product_id,base.sku||'-'||upper(shade),case when base.stem then shade else base.label||' · '||shade end,
         shade,base.price_centavos,12,true) returning id into vid;
     insert into inventory_movements(variant_id,delta_on_hand,delta_reserved,reason,idempotency_key,actor_id)
       values(vid,12,0,'Sample color opening stock',gen_random_uuid(),staff);
     insert into standard_costs(variant_id,material_cost_centavos,wrap_cost_centavos,effective_from,created_by,note)
       values(vid,base.price_centavos*3/10,case when base.stem then 0 else 3000 end,today,staff,'Sample color cost');
   end loop;
 end loop;
 for base in
   select p.id, x.* from products p cross join (values
     ('wrap','ivory','Ivory paper'),('wrap','sage','Sage paper'),('wrap','lilac','Lavender paper'),
     ('wrap','blue','Blue paper'),('wrap','pink','Pink paper'),
     ('ribbon','pink','Pink satin'),('ribbon','lilac','Lavender satin'),('ribbon','blue','Blue satin'),
     ('ribbon','red','Red satin'),('ribbon','gold','Gold satin'),
     ('flower_color','pink','Pink flowers'),('flower_color','yellow','Yellow flowers'),
     ('flower_color','lilac','Lavender flowers'),('flower_color','white','White flowers'),
     ('flower_color','red','Red flowers'),('flower_color','blue','Blue flowers'),
     ('flower_color','mixed','Mixed colors')
   ) x(grp,key,label)
   where p.slug in ('bouquet-finishing','demo-garden','demo-sunshine')
     and (p.slug<>'bouquet-finishing' or grp<>'flower_color')
 loop
   insert into customization_options(product_id,group_key,option_key,label,price_delta_centavos,active)
     values(base.id,base.grp,base.key,base.label,0,true) returning id into oid;
   insert into standard_costs(option_id,wrap_cost_centavos,effective_from,created_by,note)
     values(oid,case when base.grp='flower_color' then 0 else 500 end,today,staff,'Sample color choice');
 end loop;
 insert into store_settings(key,value) values ('demo_colors_v1','true');
end $$;
commit;
