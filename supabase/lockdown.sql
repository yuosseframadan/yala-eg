-- شغّل الملف ده بعد ما تنشر دالة login (Edge Function) وتجرّب إن دخول التجار والطيارين شغال بيها.
-- بيقفل الدخول المباشر للزوار على دالة البحث عن الإيميل بالهاتف، فمفيش حد يقدر يعرف إيميلات التجار والطيارين.
revoke execute on function public.login_email(text) from anon, authenticated;
