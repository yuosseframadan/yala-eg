# yala-eg — خطوات التشغيل بالترتيب

> الملف ده مش بيتنشر على الموقع (Vercel بينشر مجلد `dist` اللي بيتبني من الملفات الأساسية بس). ريبو GitHub لازم يكون **Private**.

## 1) قاعدة البيانات (Supabase)
1. Supabase > SQL Editor > New query > الصق محتوى `supabase/schema.sql` كله > Run. آمن لو اتشغّل أكتر من مرة.
2. لو ظهر أي خطأ: الملف كله بيتلغي ومفيش حاجة بتتغير. ابعت نص الخطأ زي ما هو.
3. لو لسه بتظهر أخطاء `row-level security`: شغّل `supabase/diagnose.sql` (للقراءة بس) وابعت النتيجة.

## 2) إعدادات Authentication
- Authentication > Sign In / Providers > **Allow new users to sign up** شغّال.
- **Confirm email**: سيبه مقفول (حسابات التجار والطيارين بتتعمل من لوحة الأدمن).
- Authentication > URL Configuration:
  - Site URL = `https://yala-eg.vercel.app`
  - Redirect URLs: ضيف `https://yala-eg.vercel.app/**`

## 3) تسجيل الدخول بجوجل (أول مرة تفتح Google Cloud)
1. افتح https://console.cloud.google.com وسجّل بالجيميل. وافق على الشروط.
2. فوق جنب شعار Google Cloud اضغط على اسم المشروع > **New Project** > الاسم `yala-eg` > Create. اتأكد إنه اتختار.
3. من القائمة (☰) > **APIs & Services** > **OAuth consent screen** (أو Google Auth Platform):
   - User Type: **External** > Create.
   - App name: `yala-eg` — User support email: إيميلك — Developer contact: إيميلك. Save and Continue.
   - Scopes: سيب الافتراضي (`email` و `profile` و `openid`) فقط. Save and Continue.
   - في الآخر اضغط **Publish app** (عشان أي حد يقدر يسجّل، مش بس "Test users").
4. **Credentials** > Create Credentials > **OAuth client ID**:
   - Application type: **Web application** — Name: `yala-eg web`.
   - Authorized JavaScript origins: `https://yala-eg.vercel.app`
   - Authorized redirect URIs: انسخه من Supabase: Authentication > Sign In / Providers > **Google** > حقل **Callback URL (for OAuth)** (شكله `https://xxxx.supabase.co/auth/v1/callback`).
   - Create. هيطلعلك **Client ID** و **Client Secret**، انسخهم.
5. في Supabase: Authentication > Sign In / Providers > **Google** > فعّله > الصق Client ID و Client Secret > Save.
6. جرّب: افتح الموقع > دخول. المفروض يحوّلك لجوجل ويرجعك، وتظهر نافذة إكمال البيانات.

## 4) إزاي تخلي حسابك الشخصي `admin`
- حسابك الحالي (UID اللي في الـ SQL) أدمن تلقائياً.
- لأي حساب تاني: سجّل دخول بيه على الموقع مرة (عشان يتعمله صف في profiles)، وبعدين في SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL@gmail.com');
```
- لوحة الأدمن (`/admin.html`) بتدخل بالإيميل والباسورد. لو حسابك جوجل بس، اعمله باسورد من Supabase > Authentication > Users > (الحساب) > Send password recovery.

## 5) دوال Supabase (Edge Functions)
من Supabase > Edge Functions > Deploy a new function (Via Editor). **اقفل Verify JWT** لكل دالة، والكود جوه كل دالة بيتحقق بنفسه.
| الدالة | الغرض | Secrets |
|---|---|---|
| `create-user` | إنشاء/حذف حسابات التجار والطيارين (للأدمن بس) | `ADMIN_UID` (اختياري) |
| `login` | دخول التاجر/الطيار بالهاتف من غير كشف الإيميل | — |
| `broadcast` | إشعارات الموبايل (اختياري) | `VAPID_PUBLIC` `VAPID_PRIVATE` `CRON_SECRET` `ADMIN_UID` |

بعد ما تجرّب إن دخول التاجر والطيار شغال بالدالة `login`، شغّل `supabase/lockdown.sql` (بيقفل البحث العلني عن إيميلات التجار). **ملحوظة:** سيب **Allow new users to sign up** شغّال، لأن العملاء بيسجّلوا بجوجل.

## 6) المدن والمناطق وساعات العمل (من لوحة الأدمن)
- لوحة الأدمن > **البث والإعدادات**:
  - **ساعات استقبال الطلبات**: مفتاح التشغيل/الإيقاف الفوري + من/إلى (توقيت القاهرة). "من" = "إلى" يعني 24 ساعة.
  - **المدن والمناطق وأسعار التوصيل**: إضافة وتعديل المدن (المناطق، سعر التوصيل الأساسي والإضافي، الطلب الخاص، الترتيب، تشغيل/إيقاف). المدينة بتتوقف ومتتحذفش. سعر التوصيل بيتحدد لكل مدينة (الإعدادات العامة القديمة للتوصيل اتشالت لأنها مكانتش بتأثر).
- المدينة الأولى (بلطيم) بتتعمل تلقائياً من ملف الـ SQL.
- لوحة الأدمن > **البائعين**: طلبات ترقية الباقة (موافقة/رفض) فوق، وزر "تعديل" لكل بائع (الاسم، الهاتف، العنوان، المدينة، الباقة، تاريخ الانتهاء، شغال/موقوف). تعديل الاسم أو الهاتف أو المدينة بيتحدّث في كل منتجات البائع تلقائياً.
- لوحة الأدمن > **الطيارين**: زر "تعديل" (الاسم، الهاتف، المدينة، النوع، شغال/موقوف).
- لوحة الأدمن > **الحسابات والأرباح**: أكثر 10 منتجات وأكثر 5 متاجر مبيعاً (حسب الفترة المختارة، من الأوردرات المسلّمة بس).
- الصور القديمة (منتج اتحذف أو صورته اتغيّرت) بتتمسح من Supabase Storage تلقائياً أول ما تفتح لوحة الأدمن، ومش بتتمسح لو لسه فيه منتج أو تاجر بيستخدمها.

## 7) النشر على Vercel
- الريبو **Private**. Vercel بيقرا `vercel.json` (يبني بـ `node build.mjs` وينشر `dist` بس، بحماية CSP وباقي الـ headers).
- ملفات `supabase/` و `docs/` ما بتتنشرش على الموقع.

## 8) أول إعدادات من لوحة الأدمن
- الإعدادات: المناطق (ضيف القرى المجاورة)، سعر التوصيل (20 + 10 لكل محل)، توصيل الطلب الخاص (20 + 15)، الحدود (600 للأوردر، 3 طلبات نشطة، 1500 إجمالي، شحن مجاني من 200).
- "من نحن": اكتب العنوان والمواعيد والحكاية الحقيقية.
- حط اللوجو والصور الحقيقية للمنتجات.

## مهم
- ابدأ بتشغيل تجريبي مع عدد صغير من التجار والطيارين قبل الإطلاق الكامل، وخد نسخة احتياطية (Supabase > Database > Backups).
- دي فلوس ناس: راجع حسابات أول أسبوعين يدوي مقابل لوحة الأدمن.
