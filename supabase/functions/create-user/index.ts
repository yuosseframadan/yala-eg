// إنشاء وحذف حسابات التجار والطيارين. للمشرف بس (التحقق من التوكن جوه الدالة).
// نشر: supabase functions deploy create-user --no-verify-jwt
// Secrets: ADMIN_UID (اختياري لو حسابك admin في جدول profiles)
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const str = (v: unknown, max: number) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: who } = await admin.auth.getUser(token);
    if (!who?.user) return json({ error: "غير مصرح" }, 401);
    const { data: prof } = await admin.from("profiles").select("role").eq("id", who.user.id).maybeSingle();
    const isAdmin = prof?.role === "admin" || who.user.id === Deno.env.get("ADMIN_UID");
    if (!isAdmin) return json({ error: "غير مصرح" }, 401);

    const b = await req.json().catch(() => ({}));

    if (b.action === "delete") {
      const id = str(b.user_id, 64);
      if (!/^[0-9a-f-]{36}$/i.test(id) || id === who.user.id) return json({ error: "طلب غير صالح" }, 400);
      const { error } = await admin.auth.admin.deleteUser(id);
      return error ? json({ error: "تعذر حذف الحساب" }, 400) : json({ ok: true });
    }

    const role = b.role === "rider" ? "rider" : b.role === "merchant" ? "merchant" : "";
    const email = str(b.email, 200).toLowerCase();
    const password = String(b.password ?? "");
    if (!role) return json({ error: "طلب غير صالح" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "البريد الإلكتروني غير صحيح" }, 400);
    if (password.length < 8) return json({ error: "كلمة المرور لازم تكون 8 حروف على الأقل" }, 400);

    // المدينة: لازم تكون موجودة وشغالة. لو مش مبعوتة، قاعدة البيانات بتحط المدينة الافتراضية.
    let cityId: number | null = null;
    if (b.city_id !== undefined && b.city_id !== null && b.city_id !== "") {
      const cid = Number(b.city_id);
      const { data: city } = Number.isInteger(cid) && cid > 0
        ? await admin.from("cities").select("id").eq("id", cid).eq("is_active", true).maybeSingle()
        : { data: null };
      if (!city) return json({ error: "المدينة غير صحيحة أو موقوفة" }, 400);
      cityId = cid;
    }

    let row: Record<string, unknown>;
    let table: string;
    if (role === "merchant") {
      table = "merchants";
      const plan = ["p0", "p1", "p2", "p3", "p4"].includes(b.plan) ? b.plan : "p1";
      const end = b.plan_end ? new Date(b.plan_end) : null;
      row = {
        name: str(b.name, 100), owner_name: str(b.owner_name, 100) || null, logo_url: str(b.logo_url, 500) || null,
        email, phone: str(b.phone, 20), address: str(b.address, 300), plan, plan_end: end && !isNaN(+end) ? end.toISOString() : null,
      };
      if (!row.name || !row.phone) return json({ error: "الاسم والهاتف مطلوبين" }, 400);
      if (String(row.address).length < 8) return json({ error: "عنوان المحل بالتفصيل مطلوب (8 حروف على الأقل)" }, 400);
    } else {
      table = "riders";
      const mid = Number(b.merchant_id);
      row = { name: str(b.name, 100), phone: str(b.phone, 20), email, merchant_id: Number.isInteger(mid) && mid > 0 ? mid : null };
      if (!row.name || !row.phone) return json({ error: "الاسم والهاتف مطلوبين" }, 400);
    }

    if (cityId) row.city_id = cityId;

    const { data: created, error: ce } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (ce || !created?.user) {
      return json({ error: /already|registered|exists/i.test(ce?.message || "") ? "الإيميل ده مسجّل قبل كده" : "تعذر إنشاء الحساب" }, 400);
    }
    const { error: ie } = await admin.from(table).insert({ ...row, user_id: created.user.id });
    if (ie) {
      await admin.auth.admin.deleteUser(created.user.id); // مفيش حسابات يتيمة
      return json({ error: /لمرة واحدة|عنوان/.test(ie.message) ? ie.message : "تعذر حفظ البيانات" }, 400);
    }
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "حصلت مشكلة، حاول تاني" }, 500);
  }
});
