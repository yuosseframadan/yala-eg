-- للقراءة بس (مبيغيّر حاجة). شغّله في SQL Editor وابعتلي النتايج لو لسه بتظهر أخطاء الصلاحيات.
select 'دالة is_admin الحالية' as check, pg_get_functiondef('public.is_admin()'::regprocedure) as result
union all
select 'حسابك في Authentication', id::text || ' / ' || coalesce(email,'') from auth.users where email ilike '%yousseframadan2211%'
union all
select 'حساب المشرف حسب الموقع', id::text || ' / ' || coalesce(email,'') from auth.users where id='57961390-b0f4-4721-9b55-acaa81c946fa'
union all
select 'سياسة ' || tablename, policyname || ' [' || cmd || '] ' || coalesce(qual,'') || ' | ' || coalesce(with_check,'')
  from pg_policies where schemaname='public' and tablename in ('settings','products','merchants','riders')
union all
select 'RLS على ' || relname, relrowsecurity::text from pg_class where relnamespace='public'::regnamespace and relname in ('settings','products','merchants','riders','shop_orders');
