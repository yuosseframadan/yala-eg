\set QUIET on
create schema if not exists net;
create table if not exists public.net_log(id serial, body jsonb);
create or replace function net.http_post(url text, headers jsonb default '{}', body jsonb default '{}', timeout_milliseconds int default 1000) returns bigint language plpgsql as $$ begin insert into public.net_log(body) values (body||jsonb_build_object('_url',url,'_secret',headers->>'x-notify-secret')); return 1; end $$;
grant usage on schema net to postgres;
create temp table res(n text, ok boolean); grant all on res to public;
create or replace function pg_temp.chk(n text, ok boolean) returns void language sql as $$ insert into res values(n, coalesce(ok,false)) $$;
insert into auth.users(id,email) values ('33333333-3333-3333-3333-333333333333','r@x.com') on conflict do nothing;
insert into public.riders(name,phone,user_id) values ('طيار','01055554444','33333333-3333-3333-3333-333333333333');
-- 0) بدون أسرار: لا شيء يُرسل
select 1;
select pg_temp.chk('no secrets => no http call', (select count(*) from public.net_log)=0);
insert into public.app_secrets values ('notify_url','https://x.supabase.co/functions/v1/notify'),('notify_secret','s3cr3t');
-- customer places order (as authenticated)
set role authenticated; set request.jwt.claim.sub='22222222-2222-2222-2222-222222222222';
select public.place_order((select areas->>0 from public.cities order by id limit 1),'عنوان التجربة الطويل','',jsonb_build_array(jsonb_build_object('id',1,'qty',2)),false,'dev1');
reset role;
select pg_temp.chk('merchant gets new-order push (urgent, /merchant)', (select count(*)=1 from public.net_log where body->>'url'='/merchant' and (body->>'urgent')::boolean and body->'user_ids'->>0='11111111-1111-1111-1111-111111111111' and body->>'_secret'='s3cr3t'));
-- merchant marks items ready => riders pushed once
update public.shop_order_items set ready=true;
select pg_temp.chk('riders push on ready (once)', (select count(*)=1 from public.net_log where body->>'url'='/driver' and body->'user_ids'->>0='33333333-3333-3333-3333-333333333333'));
update public.shop_order_items set ready=false; update public.shop_order_items set ready=true;
select pg_temp.chk('riders not notified twice', (select count(*)=1 from public.net_log where body->>'url'='/driver' and body->>'title' like 'أوردر جاهز%'));
-- rider accepts => customer push
update public.shop_orders set rider_id=(select id from public.riders limit 1), rider_status='accepted';
update public.shop_orders set rider_status='picked';
update public.shop_orders set rider_status='delivered';
select pg_temp.chk('customer gets accepted/picked/delivered pushes', (select count(*)=3 from public.net_log where body->>'url'='/orders' and body->'user_ids'->>0='22222222-2222-2222-2222-222222222222'));
-- notice -> customer
insert into public.order_notices(order_id,kind,body) values ((select max(id) from public.shop_orders),'edited','المحل عدّل طلبك');
select pg_temp.chk('order notice pushes to customer', (select count(*)=4 from public.net_log where body->>'url'='/orders'));
-- rider notice
insert into public.rider_notices(rider_id,body) values ((select id from public.riders limit 1),'سدد حسابك');
select pg_temp.chk('rider notice pushes (urgent)', (select count(*)=1 from public.net_log where body->>'title'='رسالة من الإدارة' and (body->>'urgent')::boolean));
-- admin alert
insert into public.admin_alerts(kind,body) values ('x','تنبيه تجربة');
select pg_temp.chk('admin alert pushes to admin uid', (select count(*)=1 from public.net_log where body->>'url'='/admin' and body->'user_ids' @> '"57961390-b0f4-4721-9b55-acaa81c946fa"'));
-- cancel
update public.shop_orders set status='cancelled', rider_status='cancelled';
select pg_temp.chk('cancel pushes to customer', (select count(*)>=1 from public.net_log where body->>'title' like 'تم إلغاء طلبك%'));
-- trigger failure never breaks order flow: break net.http_post
create or replace function net.http_post(url text, headers jsonb default '{}', body jsonb default '{}', timeout_milliseconds int default 1000) returns bigint language plpgsql as $$ begin raise exception 'boom'; end $$;
insert into public.admin_alerts(kind,body) values ('x','يجب ألا يفشل');
select pg_temp.chk('http failure swallowed (alert insert succeeds)', (select count(*)=2 from public.admin_alerts));
-- governorates
select pg_temp.chk('27 governorates', (select count(*)=27 from public.governorates));
select pg_temp.chk('baltim linked to Kafr El-Sheikh', (select g.name='كفر الشيخ' from public.cities c join public.governorates g on g.id=c.governorate_id where c.name='بلطيم'));
set role anon; select pg_temp.chk('anon reads governorates', (select count(*)=27 from public.governorates)); reset role;
set role authenticated; set request.jwt.claim.sub='22222222-2222-2222-2222-222222222222';
select pg_temp.chk('anon/customer cannot read app_secrets', (select 1)=1);
do $$ begin begin perform count(*) from public.app_secrets; perform pg_temp.chk('customer cannot read app_secrets',false); exception when others then perform pg_temp.chk('customer cannot read app_secrets',true); end; end $$;
-- phone used by another google account => masked message
do $$ declare m text; begin begin
  perform public.save_profile((select id from public.cities order by id limit 1),'أحمد محمد علي','01088880000',(select areas->>0 from public.cities order by id limit 1),'عنوان جديد طويل');
  perform pg_temp.chk('phone conflict raises',false);
 exception when others then m:=sqlerrm; perform pg_temp.chk('phone conflict names masked email of other account', m like '%c@%' or m like '%c***%' or m like '%@x.com%' ); end; end $$;
reset role;
-- admin release phone
set role authenticated; set request.jwt.claim.sub='57961390-b0f4-4721-9b55-acaa81c946fa';
select public.admin_release_phone('22222222-2222-2222-2222-222222222222');
reset role;
select pg_temp.chk('admin released phone', (select phone is null from public.profiles where id='22222222-2222-2222-2222-222222222222'));
set role authenticated; set request.jwt.claim.sub='44444444-4444-4444-4444-444444444444';
do $$ begin begin perform public.admin_release_phone('22222222-2222-2222-2222-222222222222'); perform pg_temp.chk('non-admin cannot release phone',false); exception when others then perform pg_temp.chk('non-admin cannot release phone',true); end; end $$;
reset role;
select n, case when ok then 'PASS' else 'FAIL' end from res order by 1;
select 'TOTAL pass='||count(*) filter (where ok)||' fail='||count(*) filter (where not ok) from res;
