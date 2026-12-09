// Supabase Edge Function: إرسال Web Push لمستخدمين محددين (عميل / تاجر / طيار / أدمن).
// بتتنادى من قاعدة البيانات (pg_net) عن طريق دالة push_to، ومحمية بسرّ مشترك.
// نشر:  supabase functions deploy notify --no-verify-jwt
// Secrets: VAPID_PUBLIC, VAPID_PRIVATE, NOTIFY_SECRET (نفس القيمة اللي في جدول app_secrets تحت notify_secret)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const safeEq = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const secret = Deno.env.get("NOTIFY_SECRET") || "";
  if (!secret || !safeEq(secret, req.headers.get("x-notify-secret") || "")) return json({ error: "unauthorized" }, 401);
  try {
    const b = await req.json().catch(() => null);
    if (!b) return json({ error: "bad json" }, 400);
    const ids = (Array.isArray(b.user_ids) ? b.user_ids : []).map(String).filter((x: string) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 500);
    if (!ids.length) return json({ sent: 0, failed: 0 });
    const url = String(b.url || "/");
    if (!/^\/[A-Za-z0-9_\-\/?=&.#]*$/.test(url)) return json({ error: "url" }, 400);
    const payload = {
      title: String(b.title || "yala-eg").slice(0, 120), body: String(b.body || "").slice(0, 300), url,
      tag: b.tag ? String(b.tag).slice(0, 60) : undefined, urgent: !!b.urgent,
    };
    webpush.setVapidDetails("mailto:admin@yala-eg.vercel.app", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: subs, error } = await admin.from("push_subs").select("id,endpoint,p256dh,auth").in("user_id", ids).limit(2000);
    if (error) return json({ error: error.message }, 500);
    let sent = 0, failed = 0;
    const gone: number[] = [];
    await Promise.all((subs || []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload),
          { TTL: 3600, urgency: payload.urgent ? "high" : "normal" });
        sent++;
      } catch (e) {
        failed++;
        const code = (e as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) gone.push(s.id);
      }
    }));
    if (gone.length) await admin.from("push_subs").delete().in("id", gone);
    return json({ sent, failed, removed: gone.length });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
