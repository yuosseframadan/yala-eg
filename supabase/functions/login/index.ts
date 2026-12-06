// تسجيل دخول التجار والطيارين برقم الهاتف أو الإيميل من غير ما الإيميل يظهر لأي حد.
// نشر: supabase functions deploy login --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const BAD = { error: "بيانات الدخول غلط" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const b = await req.json().catch(() => ({}));
    const id = String(b.id ?? "").trim().slice(0, 200);
    const password = String(b.password ?? "").slice(0, 200);
    if (id.length < 6 || !password) return json(BAD, 401);

    const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const lim = await admin.rpc("hit", { p_key: "login:" + ip, p_limit: 20, p_win: "10 minutes" });
    if (lim.error) return json({ error: "محاولات كتير، استنى شوية وجرّب تاني" }, 429);

    let email = id.toLowerCase();
    if (!id.includes("@")) {
      const r = await admin.rpc("login_email", { p: id });
      if (r.error || !r.data) return json(BAD, 401);
      email = String(r.data);
    }
    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (error || !data.session) return json(BAD, 401);
    return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (e) {
    console.error(e);
    return json({ error: "حصلت مشكلة، حاول تاني" }, 500);
  }
});
