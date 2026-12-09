# yala-eg — خطوات التشغيل بالترتيب

> الملف ده مش بيتنشر على الموقع (Vercel بينشر مجلد `dist` اللي بيتبني من الملفات الأساسية بس). ريبو GitHub لازم يكون **Private**.

## 1) قاعدة البيانات (Supabase)
1. Supabase > SQL Editor > New query > الصق محتوى `supabase/schema.sql` كله > Run. آمن لو اتشغّل أكتر من مرة (اتجرّب مرتين ورا بعض على قاعدة جديدة).
2. لو ظهر أي خطأ: الملف كله بيتلغي ومفيش حاجة بتتغير. ابعت نص الخطأ زي ما هو.
3. لو لسه بتظهر أخطاء `row-level security`: شغّل `supabase/diagnose.sql` (للقراءة بس) وابعت النتيجة.
4. **مهم:** النسخة دي فيها إصلاح لخطأ كان بيمنع حفظ أي منتج (`permission denied for function norm_ar`)، ولسباق كان بيرجّع المخزون مرتين لو أوردر اتلغى مرتين في نفس اللحظة. لازم تشغّل الملف الجديد.

## 2) إعدادات Authentication
- Authentication > Sign In / Providers > **Allow new users to sign up** شغّال.
- **Confirm email**: سيبه مقفول (حسابات التجار والطيارين بتتعمل من لوحة الأدمن).
- Authentication > URL Configuration:
  - Site URL = `https://yala-eg.vercel.app`
  - Redirect URLs: ضيف `https://yala-eg.vercel.app/**`

## 3) تسجيل الدخول بجوجل
1. https://console.cloud.google.com > مشروع جديد `yala-eg`.
2. APIs & Services > **OAuth consent screen**: External، الاسم `yala-eg`، إيميلك، وفي الآخر **Publish app**.
3. **Credentials** > Create Credentials > **OAuth client ID** > Web application:
   - Authorized JavaScript origins: `https://yala-eg.vercel.app`
   - Authorized redirect URIs: من Supabase > Authentication > Providers > **Google** > **Callback URL**.
4. الصق Client ID و Client Secret في Supabase > Google > فعّله > Save.
- **ملحوظة:** لو جوجل طلبت رمز على الموبايل أو "تحقق من هويتك" فده من أمان حساب جوجل نفسه (تحقق بخطوتين أو جهاز جديد). مش من الموقع ومحدش يقدر يشيله.

## 4) إزاي تخلي حسابك الشخصي `admin`
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL@gmail.com');
```
- لوحة الأدمن بتدخل بالإيميل والباسورد (`/admin`). لو حسابك جوجل بس: Supabase > Authentication > Users > (الحساب) > Send password recovery.

## 5) دوال Supabase (Edge Functions)
من Supabase > Edge Functions > Deploy a new function. **اقفل Verify JWT** لكل دالة، والكود جوه كل دالة بيتحقق بنفسه.
| الدالة | الغرض | Secrets |
|---|---|---|
| `create-user` | إنشاء/حذف حسابات التجار والطيارين (للأدمن بس)، وبتقبل `city_id` | `ADMIN_UID` (اختياري) |
| `login` | دخول التاجر/الطيار بالهاتف من غير كشف الإيميل | — |
| `notify` | **إشعارات الخلفية** (بتوصل والموقع مقفول) | `VAPID_PUBLIC` `VAPID_PRIVATE` `NOTIFY_SECRET` |
| `broadcast` | بث إدارة وتذكير السلة (اختياري) | `VAPID_PUBLIC` `VAPID_PRIVATE` `CRON_SECRET` `ADMIN_UID` |

بعد ما تجرّب إن دخول التاجر والطيار شغال بالدالة `login`، شغّل `supabase/lockdown.sql`. سيب **Allow new users to sign up** شغّال.

## 6) تشغيل إشعارات الخلفية (على شاشة القفل والتطبيق مقفول)
1. `VAPID_PUBLIC` الموجود في أول `products.js` لازم يكون نفس الـ public key اللي معاك. و`VAPID_PRIVATE` بتاعه حطه في Secrets للدالة `notify`.
2. اختار كلمة سر طويلة عشوائية (`NOTIFY_SECRET`) وحطها في Secrets للدالة `notify`.
3. Supabase > Database > Extensions > فعّل **pg_net**.
4. في SQL Editor (غيّر القيم):
```sql
insert into public.app_secrets(key,value) values
 ('notify_url','https://YOUR_PROJECT_REF.supabase.co/functions/v1/notify'),
 ('notify_secret','نفس NOTIFY_SECRET')
on conflict (key) do update set value=excluded.value;
```
5. كل مستخدم لازم يفتح الموقع مرة ويوافق على الإشعارات: العميل من الموقع، التاجر من `/merchant`، الطيار من `/driver`، الأدمن من `/admin` (أول لمسة بتطلب الإذن).
6. اللي بيوصل: العميل (قبول الطيار، في الطريق، تم التسليم، إلغاء، رسائل المتجر)، التاجر (طلب جديد)، الطيارين في مدينة الأوردر (أوردر جاهز / طلب خاص)، الطيار (رسائل الإدارة)، الأدمن (أي تنبيه).
7. **تنبيه صادق:** الإشعار اللي بيوصل والموقع مقفول بيستخدم صوت الجهاز الافتراضي، المتصفحات مش بتسمح بصوت مخصص أو رنين متكرر وقتها. الرنين المتكرر (`store-ring.mp3`) بيشتغل والصفحة مفتوحة، وصوت `notification.mp3` للعميل.
8. لو مفيش أسرار في `app_secrets` أو الدالة وقعت، الأوردرات بتكمل عادي والإشعار بس مش بيتبعت (ده مقصود).


## 6-ب) تذكير النقاط الأسبوعي وسجل محفظة الطيار
- تذكير العميل اللي عنده 30 نقطة فأكثر: داخل الموقع بيظهر تلقائي مرة كل أسبوع. وعشان يوصله والموقع مقفول: Supabase > Database > Extensions > فعّل **pg_cron** ثم شغّل:
```sql
select cron.schedule('weekly-points','0 15 * * 0','select public.weekly_points_push()');
```
- أي استلام أو دفع أو عهدة لحساب طيار من لوحة الأدمن بيعدّي على نافذة تأكيد مزدوجة (لازم تعلّم "راجعت") وبيتسجل في جدول `wallet_transactions` (التاريخ، المبلغ، الرصيد قبل وبعد، اسم الأدمن). للمراجعة: `select * from public.wallet_transactions order by id desc;`

## 7) المدن والمحافظات وساعات العمل (من لوحة الأدمن)
- كل محافظات مصر (27) متسجلة في الجدول. المدينة بتتربط بمحافظة من لوحة الأدمن > البث والإعدادات > **المدن والمناطق** (اختار المحافظة لكل مدينة، المدن اللي من غير محافظة مش بتظهر للعملاء).
- العميل بيختار: المحافظة ← المدينة/المركز ← المنطقة/القرية، ومعاه بحث. لو مفيش نتيجة بتظهر له "هتضاف قريباً + كلّم الدعم".
- ساعات استقبال الطلبات: مفتاح التشغيل/الإيقاف + من/إلى (توقيت القاهرة). "من" = "إلى" يعني 24 ساعة.
- لوحة الأدمن > **البائعين**: طلبات الترقية وزر "تعديل". **الطيارين**: زر "تعديل". **الحسابات**: أكثر 10 منتجات و5 متاجر.
- لوحة الأدمن > **المستخدمين**: زر **فك ربط الرقم** لو عميل غيّر حساب جوجل ورقمه مربوط بالحساب القديم (الرسالة للعميل بتقول له يدخل بالحساب الأول أو يكلّم الدعم).
- صورة المنتج بالرابط بس (ImageKit). مفيش رفع من الجهاز.
- الصور القديمة في Supabase Storage بتتمسح تلقائياً أول ما تفتح لوحة الأدمن.

## 8) النشر على Vercel
- الريبو **Private**. Vercel بيقرا `vercel.json` (يبني بـ `node build.mjs` وينشر `dist`، ومعاه rewrites للمسارات: `/product/ID` و`/store/ID` و`/orders` و`/checkout` وغيرها، و`/merchant` و`/driver` و`/admin`).
- `sitemap.xml` بيتبني وقت النشر ومعاه المنتجات والمتاجر. سجّل `https://yala-eg.vercel.app/sitemap.xml` في Google Search Console.
- **ترخيص Vercel:** خطة Hobby للاستخدام غير التجاري. مشروع بيبيع فعلياً لازم **Vercel Pro**، أو **Cloudflare Pages** (مجاني للتجاري): Build command `node build.mjs` و Output `dist`، وبدل `vercel.json` حط في `dist/_redirects` الأسطر الموجودة في `docs/cloudflare-pages.md`.

## 9) أول إعدادات من لوحة الأدمن
- الإعدادات: القواعد (حدود الأوردر والنشط والشحن المجاني)، "من نحن"، المدن وأسعار توصيل كل مدينة.
- حط اللوجو والصور الحقيقية للمنتجات.

## مهم قبل الإطلاق
- ابدأ بتشغيل تجريبي مع عدد صغير من التجار والطيارين، وخد نسخة احتياطية (Supabase > Database > Backups).
- جرّب أوردر كامل: عميل ← تاجر ← طيار ← تسليم، وتأكد من الإشعارات على موبايل حقيقي.
- دي فلوس ناس: راجع حسابات أول أسبوعين يدوي مقابل لوحة الأدمن.
