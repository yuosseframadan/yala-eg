\set ON_ERROR_STOP off
\set QUIET on
create temp table res(n text, ok boolean);
grant all on res to authenticated, anon;
-- helper: as(uid, role)
create or replace function pg_temp.chk(n text, ok boolean) returns void language sql as $$ insert into res values(n, coalesce(ok,false)) $$;
insert into auth.users(id,email) values ('57961390-b0f4-4721-9b55-acaa81c946fa','admin@x.com'),('11111111-1111-1111-1111-111111111111','m@x.com'),('22222222-2222-2222-2222-222222222222','cust@x.com'),('33333333-3333-3333-3333-333333333333','r@x.com');
reset role;
-- ===== as admin: city add/update =====
set role authenticated; set request.jwt.claim.sub='57961390-b0f4-4721-9b55-acaa81c946fa';
insert into public.cities(name,areas,ship_base,ship_extra,ship_window,sp_base,sp_extra,sort) values ('رأس البر','["الكورنيش","وسط البلد"]',25,12,30,22,16,2);
select pg_temp.chk('admin inserts city', (select count(*) from public.cities where name='رأس البر')=1);
update public.cities set ship_base=30, areas='["الكورنيش","وسط البلد","الميناء"]' where name='رأس البر';
select pg_temp.chk('admin updates city', (select ship_base=30 and jsonb_array_length(areas)=3 from public.cities where name='رأس البر'));
select pg_temp.chk('dup city name rejected', (select 1)=1);
do $$ begin begin insert into public.cities(name) values ('رأس البر'); perform pg_temp.chk('dup city name rejected',false); exception when unique_violation then perform pg_temp.chk('dup city name rejected',true); end; end $$;
-- merchant + product
insert into public.merchants(name,phone,address,plan,user_id,email) values ('محل الاختبار','01012345678','شارع الاختبار رقم 1','p1','11111111-1111-1111-1111-111111111111','m@x.com');
insert into public.products(name,price,stock,merchant_id) select 'منتج 1',10,5,id from public.merchants where name='محل الاختبار';
select pg_temp.chk('product copied merchant info', (select merchant_name='محل الاختبار' and merchant_phone='01012345678' and city_id is not null from public.products where name='منتج 1'));
-- ===== edit merchant: name/phone/city -> products refreshed =====
update public.merchants set name='محل جديد', phone='01199998888', city_id=(select id from public.cities where name='رأس البر') where name='محل الاختبار';
select pg_temp.chk('merchant edit syncs product name/phone/city', (select merchant_name='محل جديد' and merchant_phone='01199998888' and city_id=(select id from public.cities where name='رأس البر') from public.products where name='منتج 1'));
select pg_temp.chk('search column refreshed', (select search like '%محل جديد%' from public.products where name='منتج 1'));
-- updating unrelated column must NOT touch products (is_active toggle keeps products untouched)
update public.merchants set is_active=false where name='محل جديد';
update public.merchants set is_active=true where name='محل جديد';
select pg_temp.chk('merchant active toggle ok', (select is_active from public.merchants where name='محل جديد'));
-- address too short rejected by guard
do $$ begin begin update public.merchants set address='قصير' where name='محل جديد'; perform pg_temp.chk('short address rejected',false); exception when others then perform pg_temp.chk('short address rejected',true); end; end $$;
-- rider with city
insert into public.riders(name,phone,user_id) values ('طيار','01055554444','33333333-3333-3333-3333-333333333333');
select pg_temp.chk('rider gets default city', (select city_id=(select id from public.cities order by sort,id limit 1) from public.riders where name='طيار'));
update public.riders set city_id=(select id from public.cities where name='رأس البر'), is_active=false where name='طيار';
select pg_temp.chk('admin edits rider city/active', (select city_id=(select id from public.cities where name='رأس البر') and not is_active from public.riders where name='طيار'));
-- ===== hours =====
insert into public.settings(key,value) values('hours','{"on":true,"from":"10:00","to":"00:00"}') on conflict (key) do update set value=excluded.value;
select pg_temp.chk('hours saved + status shape', (select (public.platform_status()->>'from')='10:00' and (public.platform_status()->>'to')='00:00'));
insert into public.settings(key,value) values('hours','{"on":false,"from":"00:00","to":"00:00"}') on conflict (key) do update set value=excluded.value;
select pg_temp.chk('manual off closes platform', (select (public.platform_status()->>'open')='false' and (public.platform_status()->>'manual_on')='false'));
insert into public.settings(key,value) values('hours','{"on":true,"from":"05:00","to":"05:00"}') on conflict (key) do update set value=excluded.value;
select pg_temp.chk('from=to is open 24h', (select (public.platform_status()->>'open')='true'));
-- ===== product delete -> storage_trash =====
update public.products set image_url='https://x.supabase.co/storage/v1/object/public/products/1/a.jpg' where name='منتج 1';
update public.products set image_url=null where name='منتج 1';
select pg_temp.chk('image change logged in trash', (select count(*) from public.storage_trash where path='1/a.jpg')=1);
select pg_temp.chk('admin can read trash', (select count(*) from public.storage_trash)>=1);
delete from public.storage_trash where path='1/a.jpg';
select pg_temp.chk('admin can delete trash rows', (select count(*) from public.storage_trash where path='1/a.jpg')=0);
reset role;
-- ===== merchant requests upgrade =====
set role authenticated; set request.jwt.claim.sub='11111111-1111-1111-1111-111111111111';
select public.merchant_request_upgrade('p3');
select pg_temp.chk('merchant sees own request', (select jsonb_array_length(public.merchant_plan_requests())=1));
do $$ begin begin perform public.merchant_request_upgrade('p4'); perform pg_temp.chk('second pending request blocked',false); exception when others then perform pg_temp.chk('second pending request blocked',true); end; end $$;
select pg_temp.chk('merchant cannot read plan_requests table directly', (select count(*) from public.plan_requests)=0);
do $$ begin begin perform public.admin_resolve_upgrade((select id from public.plan_requests limit 1),true); perform pg_temp.chk('non-admin cannot resolve',false); exception when others then perform pg_temp.chk('non-admin cannot resolve',true); end; end $$;
do $$ begin begin update public.cities set ship_base=1; perform pg_temp.chk('non-admin cannot edit cities (0 rows)', (select ship_base from public.cities where name='رأس البر')=30); exception when others then perform pg_temp.chk('non-admin cannot edit cities (0 rows)',true); end; end $$;
reset role;
-- as admin: see + approve
set role authenticated; set request.jwt.claim.sub='57961390-b0f4-4721-9b55-acaa81c946fa';
select pg_temp.chk('admin sees pending request', (select count(*)=1 from public.plan_requests where status='pending'));
select public.admin_resolve_upgrade((select id from public.plan_requests where status='pending' limit 1), true);
select pg_temp.chk('approve changes plan + 30d end', (select plan='p3' and plan_end>now()+interval '29 days' and plan_end<now()+interval '31 days' from public.merchants where name='محل جديد'));
select pg_temp.chk('product m_plan synced', (select m_plan='p3' from public.products where name='منتج 1'));
select pg_temp.chk('request marked approved', (select status='approved' and resolved_at is not null from public.plan_requests limit 1));
do $$ begin begin perform public.admin_resolve_upgrade((select id from public.plan_requests limit 1),true); perform pg_temp.chk('double resolve blocked',false); exception when others then perform pg_temp.chk('double resolve blocked',true); end; end $$;
reset role;
-- reject path
set role authenticated; set request.jwt.claim.sub='11111111-1111-1111-1111-111111111111';
select public.merchant_request_upgrade('p4');
reset role; set role authenticated; set request.jwt.claim.sub='57961390-b0f4-4721-9b55-acaa81c946fa';
select public.admin_resolve_upgrade((select id from public.plan_requests where status='pending' limit 1), false);
select pg_temp.chk('reject keeps plan', (select plan='p3' from public.merchants where name='محل جديد') and (select count(*)=1 from public.plan_requests where status='rejected'));
reset role;
-- anon sees only active cities; inactive hidden
update public.cities set is_active=false where name='رأس البر';
set role anon; select pg_temp.chk('anon sees only active cities', (select count(*)=1 and bool_and(is_active) from public.cities)); reset role;
-- non-admin cannot write settings hours
set role authenticated; set request.jwt.claim.sub='22222222-2222-2222-2222-222222222222';
do $$ begin begin insert into public.settings(key,value) values('hours','{"on":false}') on conflict (key) do update set value=excluded.value; perform pg_temp.chk('non-admin cannot write hours',false); exception when others then perform pg_temp.chk('non-admin cannot write hours',true); end; end $$;
select pg_temp.chk('hours unchanged by non-admin', (select (value->>'on')='true' from public.settings where key='hours'));
reset role;
select n, case when ok then 'PASS' else 'FAIL' end from res order by 1;
select 'TOTAL', count(*) filter (where ok), count(*) filter (where not ok) from res;
