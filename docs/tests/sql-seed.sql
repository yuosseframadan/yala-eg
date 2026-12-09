\set QUIET on
insert into auth.users(id,email) values ('57961390-b0f4-4721-9b55-acaa81c946fa','admin@x.com'),('11111111-1111-1111-1111-111111111111','m@x.com'),('22222222-2222-2222-2222-222222222222','c@x.com'),('44444444-4444-4444-4444-444444444444','c2@x.com') on conflict do nothing;
insert into public.merchants(name,phone,address,plan,user_id,email) values ('محل الاختبار','01012345678','شارع الاختبار رقم 1','p2','11111111-1111-1111-1111-111111111111','m@x.com');
-- 25 منتج
insert into public.products(name,price,stock,cat,merchant_id,old_price,offer_end)
select 'منتج '||g, 10+g, case when g=25 then 0 else 50 end, case when g%2=0 then 'أجهزة' else 'ملابس' end, (select id from public.merchants limit 1),
       case when g=3 then 100 end, case when g=4 then now()+interval '2 days' end from generate_series(1,25) g;
insert into public.products(name,price,stock,cat,merchant_id) select 'عسل أبيض',99,5,'أطعمة',(select id from public.merchants limit 1);
-- customer profile (superuser insert to bypass)
update public.profiles set full_name='أحمد محمد علي', phone='01099990000', area=(select areas->>0 from public.cities limit 1), address='شارع التجربة رقم 5', city_id=(select id from public.cities limit 1) where id='22222222-2222-2222-2222-222222222222';
update public.profiles set full_name='سعيد محمد علي', phone='01088880000', area=(select areas->>0 from public.cities limit 1), address='شارع التجربة رقم 6', city_id=(select id from public.cities limit 1) where id='44444444-4444-4444-4444-444444444444';
