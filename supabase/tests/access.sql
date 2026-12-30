-- Run with psql -v ON_ERROR_STOP=1 against the local development database.
begin;
insert into auth.users(id,raw_user_meta_data) values
 ('00000000-0000-4000-8000-000000000001','{"name":"Test buyer"}'),
 ('00000000-0000-4000-8000-000000000002','{"name":"Other buyer"}'),
 ('00000000-0000-4000-8000-000000000003','{"name":"Test admin"}');
insert into admin_memberships(user_id) values('00000000-0000-4000-8000-000000000003');
insert into categories(slug,name,is_active) values ('test-published','Test',true),('test-private','Draft',false);

insert into orders(id,order_number,customer_id,source,subtotal_centavos,discount_centavos,delivery_fee_centavos,total_centavos,contact_snapshot,fulfillment_method,idempotency_key,request_hash)
values ('00000000-0000-4000-8000-000000000010','test-proof-order','00000000-0000-4000-8000-000000000001','website',100,0,0,100,'{}','pickup',gen_random_uuid(),'test');
insert into storage.objects(bucket_id,name) values ('payment-proofs','00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000010/test.jpg');
do $$ begin
  if (select public from storage.buckets where id='payment-proofs') then raise exception 'public proofs'; end if;
end $$;
set local role anon;
do $$ begin
  if (select count(*) from categories where slug like 'test-%')<>1 then raise exception 'catalog visibility'; end if;
  begin perform id from profiles; raise exception 'anonymous profile access'; exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  if (select count(*) from profiles where id::text like '00000000-0000-4000-8000-%')<>1 then raise exception 'profile isolation'; end if;
  if not exists(select from profiles where id=auth.uid() and display_name='Test buyer') then raise exception 'profile creation'; end if;
  if not exists(select 1 from storage.objects where bucket_id='payment-proofs' and name like '%/test.jpg') then raise exception 'own proof denied'; end if;
  update profiles set display_name='Edited' where id=auth.uid();
  if not found then raise exception 'own edit denied'; end if;
  update profiles set display_name='Wrong' where id<>auth.uid();
  if found then raise exception 'other profile changed'; end if;
  begin insert into admin_memberships(user_id) values(auth.uid()); raise exception 'role escalation'; exception when insufficient_privilege then null; end;
  begin insert into orders default values; raise exception 'order insert'; exception when insufficient_privilege then null; end;
  begin insert into account_deletion_requests(user_id) values('00000000-0000-4000-8000-000000000002'); raise exception 'foreign deletion request'; exception when insufficient_privilege then null; end;
  insert into account_deletion_requests(user_id) values(auth.uid());
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
  if exists(select from account_deletion_requests) then raise exception 'cross-account deletion request read'; end if;
  if exists(select 1 from storage.objects where bucket_id='payment-proofs' and name like '%/test.jpg') then raise exception 'foreign proof visible'; end if;
  if private.is_admin() then raise exception 'unexpected admin'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$ begin
  if not private.is_admin() or (select count(*) from profiles where id::text like '00000000-0000-4000-8000-%')<>3 then raise exception 'staff read denied'; end if;
end $$;
rollback;
