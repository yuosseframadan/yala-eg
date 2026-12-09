# بديل Vercel: Cloudflare Pages
- Build command: `node build.mjs` — Output directory: `dist`
- أنشئ الملف `dist/_redirects` (أو حطه في جذر المشروع واتأكد إن build.mjs بينسخه) بالمحتوى ده:
```
/product/*   /index.html   200
/store/*     /index.html   200
/checkout    /index.html   200
/orders      /index.html   200
/track       /index.html   200
/fav         /index.html   200
/about       /index.html   200
/contact     /index.html   200
/special     /index.html   200
/account     /index.html   200
/merchant    /brand.html   200
/driver      /rider.html   200
/admin       /admin.html   200
```
- الـ headers (CSP وغيرها) بتتحط في ملف `_headers` بنفس قيم `vercel.json`.
