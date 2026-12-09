import { transform } from "esbuild";
import { minify } from "html-minifier-terser";
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, existsSync } from "node:fs";

const OUT = "dist";
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/js`, { recursive: true });

const html = readdirSync(".").filter((f) => f.endsWith(".html"));
for (const f of html) {
  const src = readFileSync(f, "utf8");
  const out = await minify(src, {
    collapseWhitespace: true, conservativeCollapse: true, removeComments: true, minifyCSS: true,
    minifyJS: { compress: { drop_console: false }, mangle: true, format: { comments: false } },
  });
  writeFileSync(`${OUT}/${f}`, out);
}
const min = async (f) => {
  const r = await transform(readFileSync(f, "utf8"), { minify: true, legalComments: "none", target: "es2020" });
  writeFileSync(`${OUT}/${f}`, r.code);
};
for (const f of ["products.js", "install.js", "sw.js"]) await min(f);
for (const f of readdirSync("js")) if (f.endsWith(".js")) await min(`js/${f}`);
const css = await transform(readFileSync("panel.css", "utf8"), { loader: "css", minify: true, legalComments: "none" });
writeFileSync(`${OUT}/panel.css`, css.code);
for (const f of readdirSync(".")) {
  if (/^manifest.*\.json$/.test(f) || /\.(png|ico|svg|webp|jpg|mp3)$/.test(f) || f === "robots.txt") cpSync(f, `${OUT}/${f}`);
}
for (const d of ["images", "vendor"]) if (existsSync(d)) cpSync(d, `${OUT}/${d}`, { recursive: true });

// sitemap.xml: الصفحات الثابتة + المنتجات والمتاجر من قاعدة البيانات (لو الاتصال متاح وقت البناء، وإلا بنكتفي بالثابتة)
const SITE = "https://yala-eg.vercel.app";
const urls = ["/", "/about", "/contact", "/special", "/privacy.html", "/returns.html"].map((u) => ({ loc: SITE + u }));
try {
  const p = readFileSync("products.js", "utf8");
  const base = (p.match(/https:\/\/[a-z0-9]+\.supabase\.co/) || [])[0];
  const key = (p.match(/["'](sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]{40,})["']/) || [])[1];
  if (base && key) {
    const stores = new Set();
    for (let off = 0; off < 1000; off += 100) {
      const r = await fetch(`${base}/rest/v1/rpc/list_products`, {
        method: "POST", signal: AbortSignal.timeout(8000),
        headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_limit: 100, p_offset: off }),
      });
      if (!r.ok) throw new Error("rpc " + r.status);
      const rows = await r.json();
      for (const x of rows) { urls.push({ loc: `${SITE}/product/${x.id}` }); if (x.merchant_id) stores.add(x.merchant_id); }
      if (rows.length < 100) break;
    }
    for (const id of stores) urls.push({ loc: `${SITE}/store/${id}` });
  }
} catch (e) { console.warn("sitemap: using static pages only (" + e.message + ")"); }
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log("built:", readdirSync(OUT).join(", "), "| sitemap urls:", urls.length);
