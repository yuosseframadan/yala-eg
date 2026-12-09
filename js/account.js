/* ===== الحساب ===== */
/* ===== اختيار الموقع: محافظة ← مدينة ← منطقة (من قاعدة البيانات) + بحث ===== */
let GOVS=[];
async function loadGovs(){if(GOVS.length)return;const c=C.get("gov");if(c){GOVS=c;return}
  try{const r=await sb.from("governorates").select("id,name,sort").order("sort");if(r.data&&r.data.length){GOVS=r.data;C.set("gov",GOVS)}}catch(x){GOVS=C.get("gov",true)||[]}}
const soonMsg=what=>`<div class="soon">📍 ${e(what)} هتتضاف قريباً. <a href="https://wa.me/${WA}?text=${encodeURIComponent("السلام عليكم، عايز أطلب إضافة: "+what)}" target="_blank" rel="noopener">كلّم الدعم</a> لتسريع الإضافة.</div>`;
function locHtml(p){return`<div class="loc"><label for="${p}q">ابحث عن محافظتك أو مدينتك أو قريتك</label><div class="lsr"><input id="${p}q" type="search" autocomplete="off" placeholder="اكتب اسم المحافظة أو المدينة أو القرية…"><div class="lsl" id="${p}sl" hidden></div></div>
<label for="${p}gv">المحافظة</label><select name="gv" id="${p}gv" required></select>
<label for="${p}ci">المدينة / المركز</label><select name="ci" id="${p}ci" required></select>
<label for="${p}ar">المنطقة / القرية</label><select name="ar" id="${p}ar" required></select><div id="${p}soon"></div></div>`}
async function locInit(p,init){
  await loadGovs();if(!CITIES.length){try{CITIES=await loadCities()}catch(x){}}
  const g=$("#"+p+"gv"),c=$("#"+p+"ci"),a=$("#"+p+"ar"),soon=$("#"+p+"soon"),q=$("#"+p+"q"),sl=$("#"+p+"sl");if(!g||!c||!a)return;
  const gname=id=>(GOVS.find(x=>x.id===+id)||{}).name||"";
  const citiesOf=gv=>CITIES.filter(x=>x.governorate_id===+gv);
  const fillC=(gv,sel)=>{const cs=citiesOf(gv);
    c.innerHTML='<option value="">'+(gv?"اختار المدينة":"اختار المحافظة أولاً")+'</option>'+cs.map(x=>`<option value="${x.id}"${+sel===x.id?" selected":""}>${e(x.name)}</option>`).join("");
    c.disabled=!gv||!cs.length;soon.innerHTML=gv&&!cs.length?soonMsg("الخدمة في محافظة "+gname(gv)):""};
  const fillA=(cid,sel)=>{const x=CITIES.find(y=>y.id===+cid),ar=x&&Array.isArray(x.areas)?x.areas:[];
    a.innerHTML='<option value="">'+(cid?"اختار المنطقة":"اختار المدينة أولاً")+'</option>'+ar.map(n=>`<option value="${e(n)}"${n===sel?" selected":""}>${e(n)}</option>`).join("");
    a.disabled=!cid||!ar.length;if(cid&&!ar.length)soon.innerHTML=soonMsg("مناطق "+x.name)};
  const ci0=init&&init.city_id?CITIES.find(x=>x.id===+init.city_id):null,gv0=ci0&&ci0.governorate_id?ci0.governorate_id:"";
  g.innerHTML='<option value="">اختار المحافظة</option>'+GOVS.map(x=>`<option value="${x.id}"${+gv0===x.id?" selected":""}>${e(x.name)}</option>`).join("");
  fillC(gv0,ci0&&ci0.id);fillA(ci0&&ci0.id,init&&init.area);
  g.onchange=()=>{fillC(g.value,"");fillA("","")};
  c.onchange=()=>{soon.innerHTML="";fillA(c.value,"")};
  const hide=()=>{sl.hidden=true;sl.innerHTML=""};
  q.oninput=()=>{const t=nz(q.value).trim();if(t.length<2){hide();return}const res=[];
    GOVS.forEach(x=>{if(nz(x.name).includes(t))res.push({l:x.name,gv:x.id})});
    CITIES.forEach(ct=>{if(!ct.governorate_id)return;const gn=gname(ct.governorate_id),pre=(gn?gn+" › ":"")+ct.name;
      if(nz(ct.name).includes(t))res.push({l:pre,gv:ct.governorate_id,ci:ct.id});
      (ct.areas||[]).forEach(ar=>{if(nz(ar).includes(t))res.push({l:pre+" › "+ar,gv:ct.governorate_id,ci:ct.id,ar})})});
    const top=res.slice(0,8);sl.hidden=false;sl._r=top;
    sl.innerHTML=top.length?top.map((r,i)=>`<button type="button" data-lr="${i}">${e(r.l)}</button>`).join(""):`<div style="padding:10px 12px">${soonMsg("«"+q.value.trim()+"»")}</div>`};
  sl.onclick=ev=>{const b=ev.target.closest("[data-lr]");if(!b)return;const r=sl._r[+b.dataset.lr];
    g.value=r.gv;fillC(r.gv,r.ci||"");fillA(r.ci||"",r.ar||"");q.value=r.l;hide()};
  q.onblur=()=>setTimeout(hide,250)}

const pfOk=p=>!!p&&(p.full_name||"").trim().split(/\s+/).length>=2&&/^01[0125]\d{8}$/.test(p.phone||"")&&!!p.city_id&&!!p.area&&(p.address||"").trim().length>=5;
const cityOpts=sel=>CITIES.map(c=>`<option value="${c.id}"${+sel===c.id?" selected":""}>${e(c.name)}</option>`).join("");
const areasOf=c=>{const x=CITIES.find(y=>y.id===+(c||CITY));return x&&Array.isArray(x.areas)&&x.areas.length?x.areas:(window.AREAS||[])};
const areaOpts=(sel,cid)=>areasOf(cid).map(a=>`<option value="${e(a)}"${a===sel?" selected":""}>${e(a)}</option>`).join("");
function cityFees(){const c=CITIES.find(y=>y.id===+CITY);if(c){FEE=+c.ship_base;FEE_X=+c.ship_extra;FEE_W=+c.ship_window;SPB=+c.sp_base;SPX=+c.sp_extra}}
function cityUi(){const s=$("#cityp");const f=$("#ftc");if(f)f.textContent=CITIES.length?"نخدم حالياً: "+CITIES.map(c=>c.name).join("، "):"";cityFees();if(!s)return;s.hidden=CITIES.length<2;s.innerHTML=cityOpts(CITY)}
function applyCity(id){CITY=+id||null;window.CITY_ID=CITY||undefined;L.s("city",CITY);AREAS=areasOf(CITY);cityUi()}
async function initCities(){
  try{CITIES=await loadCities()}catch(x){CITIES=[]}
  const pc=AUTH.pf&&AUTH.pf.city_id,pick=CITIES.find(c=>c.id===+(pc||L.g("city",null)))||CITIES[0];
  if(pick){const changed=window.CITY_ID!==pick.id;applyCity(pick.id);if(changed&&!loading)boot()}}
$("#cityp").onchange=async ev=>{const id=+ev.target.value;
  if(AUTH.u&&isCust()){const r=await sb.rpc("set_my_city",{p_city:id});if(r.error){toast(friendly(r.error.message));cityUi();return}AUTH.pf=r.data;applyCity(id);authUi();needPf()}
  else applyCity(id);
  boot()};
const isCust=()=>!!AUTH.u&&(!AUTH.pf||AUTH.pf.role==="customer");
const banned=()=>!!(AUTH.pf&&AUTH.pf.is_banned);
const banMsg=()=>"حسابك محظور من الطلب. السبب: "+((AUTH.pf&&AUTH.pf.ban_reason)||"غير محدد");
async function gLogin(){
  if(!window.sb)return toast("تسجيل الدخول محتاج اتصال بالنت");
  const r=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+"/"}});
  if(r.error)toast(friendly(r.error.message))}
async function gOut(){try{await sb.auth.signOut()}catch(x){}AUTH.u=null;AUTH.pf=null;authUi();toast("تم تسجيل الخروج");go("/")}
async function loadPS(){try{const r=await sb.rpc("platform_status");if(!r.error&&r.data)PS=r.data}catch(x){}psUi()}
const psMsg=()=>PS.open?"":(PS.manual_on===false?"استقبال الطلبات متوقف مؤقتاً. جرّب بعد شوية.":"المنصة مقفولة دلوقتي. مواعيد استقبال الطلبات من "+PS.from+" إلى "+PS.to+".");
function psUi(){
  document.querySelectorAll("#cof .btn.p,#spc .btn.p").forEach(b=>{b.disabled=!PS.open;b.title=psMsg()});
  document.querySelectorAll(".psb").forEach(x=>{x.hidden=PS.open;x.textContent=psMsg()});
  const h=$("#fth");if(h)h.textContent=PS.from?("مواعيد استقبال الطلبات: من "+PS.from+" إلى "+PS.to+(PS.from===PS.to?" (على مدار الساعة)":"")):""}
function authUi(){
  const nm=AUTH.u?(((AUTH.pf&&AUTH.pf.full_name)||"").split(" ")[0]||"حسابي"):"دخول";
  document.querySelectorAll("a.acb").forEach(b=>{b.textContent=nm});
  const pb=$("#ptsb");if(pb){const show=!!AUTH.u&&!!AUTH.pf&&AUTH.pf.role==="customer";pb.hidden=!show;if(show){const n=$("#ptsn");if(n)n.textContent=+AUTH.pf.points||0}}
  if(/^\/(account|orders|special)/.test(location.pathname))route(true)}
async function loadProfile(){
  if(!window.sb||!AUTH.u){AUTH.pf=null;authUi();return}
  const r=await sb.from("profiles").select("*").eq("id",AUTH.u.id).maybeSingle();
  AUTH.pf=r.data||null;authUi();
  if(AUTH.pf&&AUTH.pf.city_id&&AUTH.pf.city_id!==CITY&&CITIES.length){applyCity(AUTH.pf.city_id);boot()}
  if(banned())toast(banMsg());else{needPf();weeklyRemind()}}
function needPf(){if(isCust()&&!pfOk(AUTH.pf))openPf(true)}
function openPf(must){
  const f=$("#pff").elements,p=AUTH.pf||{},m=(AUTH.u&&AUTH.u.user_metadata)||{},gn=(m.full_name||m.name||"").trim();
  f.nm.value=p.full_name||(gn.split(/\s+/).length>=2?gn:"");
  f.ph.value=p.phone||"";$("#pfloc").innerHTML=locHtml("p");locInit("p",p.city_id?p:{city_id:CITY});f.ad.value=p.address||"";
  $("#pfx").hidden=!!must;$("#pfs").textContent=must?"لازم تكمّل بياناتك مرة واحدة قبل ما تطلب أي أوردر.":"عدّل بياناتك.";
  $("#pfm").hidden=false}
async function savePf(f,btn){
  btn.disabled=true;
  const r=await sb.rpc("save_profile",{p_city:+f.ci.value,p_name:f.nm.value.trim(),p_phone:f.ph.value.replace(/\s/g,""),p_area:f.ar.value,p_address:f.ad.value.trim()});
  btn.disabled=false;if(r.error){toast(friendly(r.error.message));return false}
  AUTH.pf=r.data;authUi();toast("تم حفظ بياناتك");if(AUTH.pf.city_id&&AUTH.pf.city_id!==CITY&&CITIES.length){applyCity(AUTH.pf.city_id);boot()}return true}
$("#pff").onsubmit=async ev=>{ev.preventDefault();if(await savePf(ev.target.elements,ev.target.querySelector(".btn.p")))$("#pfm").hidden=true};
$("#pfx").onclick=()=>{$("#pfm").hidden=true};
$("#pfo").onclick=()=>{$("#pfm").hidden=true;gOut()};

function accountV(){seo({title:"حسابي | yala-eg",path:"/account",noindex:true});
  if(!AUTH.u){app.innerHTML='<section><h2>حسابي</h2><div class="ct"><p>سجّل دخولك بحساب جوجل عشان تطلب وتتابع طلباتك.</p><button class="btn p" id="gl">تسجيل الدخول بجوجل</button></div></section>';$("#gl").onclick=gLogin;return}
  const p=AUTH.pf||{};
  if(p.role&&p.role!=="customer"){app.innerHTML='<section><h2>حسابي</h2><div class="ct"><p>الحساب ده مش حساب عميل. سجّل خروج وادخل بحساب جوجل للعملاء.</p><button class="btn s" id="go">تسجيل خروج</button></div></section>';$("#go").onclick=gOut;return}
  const pts=+p.points||0,pct=Math.min(100,Math.round(pts/30*100)),need=Math.max(0,30-pts);
  app.innerHTML=`<section class="acct"><h2>حسابي</h2>${banned()?`<div class="notice"><b>حسابك محظور من الطلب</b><br>السبب: ${e(p.ban_reason||"غير محدد")}</div>`:""}
  <div class="ct"><h3>بياناتي</h3><div class="mu">${e(AUTH.u.email||"")}</div><form id="acf" class="fm"><label>الاسم بالكامل (ثنائي أو ثلاثي)</label><input name="nm" required value="${e(p.full_name||"")}">
  <label>رقم الموبايل (11 رقم)</label><input name="ph" type="tel" inputmode="numeric" required dir="ltr" value="${e(p.phone||"")}">
  <div id="aloc"></div>
  <label>العنوان بالتفصيل</label><input name="ad" required autocomplete="address-line1" value="${e(p.address||"")}"><button class="btn p" style="margin-top:10px"${banned()?" disabled":""}>حفظ التعديلات</button></form></div>
  <div class="ct"><h3>محفظة النقاط</h3><div>نقاطك: <b>${pts}</b> · توصيلات مجانية متاحة: <b>${p.free_deliveries||0}</b></div>
  <div class="bar" style="margin:10px 0"><i style="width:${pct}%"></i></div><div class="mu">${need?`باقي ${need} نقطة على أول توصيلة مجانية (30 نقطة)`:"تقدر تستبدل نقاطك بتوصيلة مجانية دلوقتي"}</div>
  <div class="rw" style="margin-top:8px">${[[30,1],[80,3],[130,5]].map(([c,n])=>`<button class="btn s" data-redeem="${c}"${pts<c||banned()?" disabled":""}>${c} نقطة = ${n} ${n===1?"توصيل":"توصيلات"} مجاني</button>`).join("")}</div>
  <div class="mu" style="margin-top:6px">كل 3 جنيه من التوصيل = نقطة بتتضاف بعد تسليم الأوردر بالكود. التوصيل المجاني بيتطبق لأوردرات 250 جنيه فأكثر وبتختاره عند إتمام الطلب.</div></div>
  <div class="ct"><h3>طلباتي السابقة</h3><div id="tres"><div class="mu">⏳ جاري التحميل…</div></div><a class="btn s" href="/orders" style="margin-top:8px">كل الطلبات وتتبعها</a></div>
  <div class="ct rw"><button class="btn s" id="go">تسجيل خروج</button></div>
  <div class="ct danger"><h3>حذف الحساب</h3><p class="mu">هيتمسح حسابك وبياناتك نهائياً. ${banned()?"الحساب المحظور مينفعش يتحذف.":"لازم متكونش عندك أوردرات لسه شغالة."}</p><button class="btn s" id="del"${banned()?" disabled":""}>حذف حسابي</button></div></section>`;
  $("#aloc").innerHTML=locHtml("a");locInit("a",p.city_id?p:{city_id:CITY});
  $("#acf").onsubmit=async ev=>{ev.preventDefault();await savePf(ev.target.elements,ev.target.querySelector(".btn.p"))};
  $("#go").onclick=gOut;
  sb.rpc("my_orders").then(r=>{const b=$("#tres");if(!b)return;TR.ords=(r.data||[]).slice(0,5);b.innerHTML=TR.ords.map(o=>`<div class="irow"><b>#${o.id}</b> · ${e(({prep:"بيتجهز",way:"في الطريق",done:"تم التسليم",cancelled:"ملغي",review:"قيد المراجعة"})[o.stage]||o.stage)} · ${o.total} ج.م ${o.kind!=="special"&&o.items.some(i=>i.product_id)?`<button class="btn s sm" data-reorder="${o.id}">🔁 أعد نفس الطلب</button>`:""}</div>`).join("")||'<div class="mu">مفيش طلبات لسه</div>'});
  $("#del").onclick=async()=>{
    if(!confirm("متأكد إنك عايز تحذف حسابك نهائياً؟ هيتمسح كل بياناتك ومينفعش نرجّعها."))return;
    const r=await sb.rpc("delete_my_account");if(r.error)return toast(friendly(r.error.message));
    try{await sb.auth.signOut()}catch(x){}AUTH.u=null;AUTH.pf=null;authUi();toast("تم حذف حسابك");go("/")}}
function menuR(){
  const jb=$("#jb")?$("#jb").getAttribute("href")||"#":"#",jr=$("#jr")?$("#jr").getAttribute("href")||"#":"#";
  $("#menuB").innerHTML=`<a class="mi" href="/" data-close>🏠 المنتجات</a><a class="mi" href="/special" data-close>🛍️ طلبات خاصة</a><a class="mi" href="/orders" data-close>📦 تتبع طلبك</a><a class="mi" href="/account" data-close>👤 ${AUTH.u?"حسابي":"تسجيل الدخول"}</a>
  <a class="mi" href="${e(jb)}" target="_blank" rel="noopener">🛍️ انضم كبائع</a><a class="mi" href="${e(jr)}" target="_blank" rel="noopener">🛵 انضم كطيار</a>
  <a class="mi" href="/about" data-close>ℹ️ من نحن</a><a class="mi" href="/contact" data-close>📞 تواصل معنا</a>
  <div class="faq"><h3 style="margin:14px 0 6px">أسئلة شائعة</h3>
  <details><summary>إزاي أطلب؟</summary><p>سجّل دخول بحساب جوجل وكمّل بياناتك مرة واحدة، ضيف المنتجات للسلة وادوس إتمام الطلب. ولأي حاجة من مكان مش مسجّل عندنا استخدم «طلبات خاصة».</p></details>
  <details><summary>التوصيل بكام؟</summary><p>${FEE} جنيه للمحل الواحد، و${FEE_X} جنيه عن كل محل زيادة. الطلبات الخاصة: ${SPB} جنيه للمكان الأول و${SPX} جنيه لكل مكان زيادة.</p></details>
  <details><summary>الدفع إزاي؟</summary><p>الدفع كاش عند الاستلام، وأقصى قيمة للأوردر الواحد ${MAXO} جنيه.</p></details></div>`}

/* ===== نقاطي (الشارة في الهيدر) + التذكير الأسبوعي ===== */
function ptsOpen(){
  const p=AUTH.pf||{},pts=+p.points||0,fd=+p.free_deliveries||0;
  modal(`<h2>⭐ نقاطي</h2><p>رصيدك: <b>${pts}</b> نقطة · توصيلات مجانية متاحة: <b>${fd}</b></p><p class="mu">كل 3 جنيه توصيل = نقطة. استبدل نقاطك بتوصيلات مجانية:</p><div class="rw">${[[30,1],[80,3],[130,5]].map(([c,n])=>`<button type="button" class="btn s" data-redeem="${c}"${pts<c?" disabled":""}>${c} نقطة ← ${n} توصيل مجاني</button>`).join("")}</div><a class="btn p" href="/account" style="margin-top:12px">تفاصيل حسابي</a>`,"pmpts")}
function weeklyRemind(){
  const p=AUTH.pf;if(!p||p.role!=="customer"||(+p.points||0)<30)return;
  const t=+L.g("wk_pts",0);if(Date.now()-t<6.5*864e5)return;
  L.s("wk_pts",Date.now());notify("نقاطك مستنياك ⭐","عندك "+p.points+" نقطة تكفي توصيلة مجانية. استخدمها في أوردرك الجاي.")}
