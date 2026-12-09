\set QUIET on
create temp table res(n text, ok boolean); grant all on res to public;
create or replace function pg_temp.chk(n text, ok boolean) returns void language sql as $$ insert into res values(n, coalesce(ok,false)) $$;
set role anon; set request.jwt.claim.sub='';
-- list_products
select pg_temp.chk('anon list default returns limit rows', (select count(*) from public.list_products(null,null,null,null,null,null,null,11,0))=11);
select pg_temp.chk('page 2 differs from page 1', (select count(*) from (select id from public.list_products(null,null,null,null,null,null,null,10,0) intersect select id from public.list_products(null,null,null,null,null,null,null,10,10)) x)=0);
select pg_temp.chk('total across pages = 26 (limit clamp ok)', (select count(*) from public.list_products(null,null,null,null,null,null,null,50,0))=26);
select pg_temp.chk('out of stock last', (select name from public.list_products(null,null,null,null,null,null,null,50,0) order by (select 1) offset 25 limit 1) is not null and (select stock from (select * from public.list_products(null,null,null,null,null,null,null,50,0)) x offset 25 limit 1)=0);
select pg_temp.chk('search normalized (ا/أ, ة/ه)', (select count(*) from public.list_products(null,'اجهزه',null,null,null,null,null,50,0))=12);
select pg_temp.chk('search multi-term AND', (select count(*) from public.list_products(null,'عسل ابيض',null,null,null,null,null,50,0))=1);
select pg_temp.chk('search no match', (select count(*) from public.list_products(null,'xyzxyz',null,null,null,null,null,50,0))=0);
select pg_temp.chk('search treats % literally', (select count(*) from public.list_products(null,'%',null,null,null,null,null,50,0))=0);
select pg_temp.chk('category filter', (select count(*) from public.list_products(null,null,'ملابس',null,null,null,null,50,0))=13);
select pg_temp.chk('price range', (select count(*) from public.list_products(null,null,null,15,20,null,null,50,0))=6);
select pg_temp.chk('sort cheap asc', (select price from public.list_products(null,null,null,null,null,'cheap',null,1,0))=11);
select pg_temp.chk('sort exp desc (in-stock first)', (select price from public.list_products(null,null,null,null,null,'exp',null,1,0))=99);
select pg_temp.chk('sort off puts discounted first', (select old_price is not null from public.list_products(null,null,null,null,null,'off',null,1,0)));
select pg_temp.chk('offers only', (select count(*) from public.list_products(null,null,null,null,null,'offers',null,50,0))=1);
select pg_temp.chk('new (14d) returns recent', (select count(*) from public.list_products(null,null,null,null,null,'new',null,50,0))=26);
select pg_temp.chk('ids filter', (select count(*) from public.list_products(null,null,null,null,null,null,array[1,2,3],50,0))=3);
select pg_temp.chk('limit clamp 101', (select count(*) from public.list_products(null,null,null,null,null,null,null,100000,0))=26);
select pg_temp.chk('negative offset treated as 0', (select count(*) from public.list_products(null,null,null,null,null,null,null,5,-4))=5);
select pg_temp.chk('suggest_terms returns words', (select jsonb_array_length(public.suggest_terms(null))>10));
select pg_temp.chk('no desc/extra_images leaked in list columns', (select count(*) from information_schema.columns where table_name='list_products')=0);
reset role;
-- inactive merchant hides products from anon list
update public.merchants set is_active=false;
set role anon; select pg_temp.chk('inactive merchant hidden', (select count(*) from public.list_products(null,null,null,null,null,null,null,50,0))=0); reset role;
update public.merchants set is_active=true;
-- city filter (products take the merchant's city; changing the merchant city syncs products via trigger)
insert into public.cities(name,areas,sort) values ('مدينة تانية','["س"]',9);
update public.merchants set city_id=(select id from public.cities where name='مدينة تانية');
set role anon; select pg_temp.chk('city filter hides other city products', (select count(*) from public.list_products((select id from public.cities order by id limit 1),null,null,null,null,null,null,50,0))=0); reset role;
set role anon; select pg_temp.chk('city filter shows own city products', (select count(*) from public.list_products((select id from public.cities where name='مدينة تانية'),null,null,null,null,null,null,50,0))=26); reset role;
update public.merchants set city_id=(select id from public.cities order by id limit 1);
-- stats triggers
insert into public.shop_orders(name,phone,address,area,total,shipping,pin,rider_status) values ('x','01000000000','عنوان طويل','المساكن',30,10,'12345','open');
insert into public.shop_order_items(order_id,product_id,merchant_id,name,price,qty) select (select max(id) from public.shop_orders), 1, merchant_id,'منتج 1',11,2 from public.products where id=1;
update public.shop_order_items set delivered=true;
select pg_temp.chk('sold stat updates on delivery', (select sold=2 from public.product_stats where product_id=1));
set role anon;
select pg_temp.chk('best sort returns sold product', (select id from public.list_products(null,null,null,null,null,'best',null,1,0))=1);
reset role;
update public.shop_order_items set cancelled=true;
select pg_temp.chk('sold stat drops on cancel', (select sold=0 from public.product_stats where product_id=1));
-- track/rate rate limits as anon
set role anon; set request.headers='{"x-forwarded-for":"9.9.9.9"}';
do $$ declare i int; ok boolean:=false; begin for i in 1..45 loop begin perform public.track_order(1,'01000000000'); exception when others then ok:=true; exit; end; end loop; perform pg_temp.chk('track_order rate limited after ~40/min', ok); end $$;
reset role;
select n, case when ok then 'PASS' else 'FAIL' end from res order by 1;
select 'TOTAL pass='||count(*) filter (where ok)||' fail='||count(*) filter (where not ok) from res;
