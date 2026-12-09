/* ===== الملاحظات والإشعارات ===== */
function notesR(){$("#notesB").innerHTML=`<textarea id="nt1" rows="3" placeholder="اكتب حاجة تفتكرها (مثلاً: أطلب هدية بكرة)"></textarea><label class="mu" for="nd">فكّرني في (اختياري)</label><input id="nd" type="datetime-local"><button class="btn p" id="nadd">إضافة ملاحظة</button>`+notes.map((n,i)=>`<div class="ci"><div><b>${e(n.t)}</b>${n.at?`<small>⏰ ${new Date(n.at).toLocaleString("ar-EG")}${n.done?" ✔":""}</small>`:""}</div><button data-delnote="${i}">🗑</button></div>`).join("")}
function due(){let c=0;notes.forEach(x=>{if(x.at&&!x.done&&new Date(x.at)<=Date.now()){x.done=1;c=1;notify("تذكير",x.t)}});if(c)save()}
setInterval(due,30000);
function enableNotif(){if(!("Notification" in window))return toast("متصفحك مش بيدعم الإشعارات");
  Notification.requestPermission().then(p=>{if(p==="granted"){L.s("lastRemind",Date.now());periodic();pushSub();bellR()}toast(p==="granted"?"تم تفعيل الإشعارات ✅":"الإشعارات مقفولة من إعدادات المتصفح")})}
let BC=L.g("bc",[]);
const okU=u=>/^(#|\.\/|\/|https?:)/.test(u||"");
function bellR(){
  const on="Notification" in window&&Notification.permission==="granted";
  $("#bellB").innerHTML=(on?'<div class="mu" style="margin-bottom:10px">✅ الإشعارات شغالة</div>':'<button class="btn p" data-notif style="margin-bottom:12px">🔔 فعّل الإشعارات</button>')
    +(BC.map(b=>`<div class="ci"><div><b>${e(b.title)}</b>${b.body?`<small>${e(b.body)}</small>`:""}<small>${new Date(b.created_at).toLocaleString("ar-EG")}</small></div>${okU(b.url)?`<a class="btn s sm" href="${e(b.url)}" data-close>افتح</a>`:""}</div>`).join("")||'<div class="empty">مفيش إشعارات لسه</div>');
  L.s("bcSeen",BC.length?BC[0].id:0);badge("bbc",0)}
async function loadBC(){try{const r=await sb.from("broadcasts").select("*").order("id",{ascending:false}).limit(10);if(r.error||!r.data)return;
  BC=r.data;L.s("bc",BC);const seen=+L.g("bcSeen",0);
  if(!seen){L.s("bcSeen",BC.length?BC[0].id:0);badge("bbc",0);return}
  const nw=BC.filter(b=>b.id>seen);badge("bbc",nw.length);if(nw.length){toast("📣 "+nw[0].title+(nw[0].body?" — "+nw[0].body:""));try{Snd.note()}catch(x){}}}catch(x){}}

/* ===== أزرار عامة ===== */
function openD(k){if(k==="pts"){ptsOpen();return}closeAll(true);if(k==="co"){
    if(!AUTH.u){toast("هنحوّلك لتسجيل الدخول بجوجل");setTimeout(gLogin,700);return}
    if(banned()){toast(banMsg());return}
    if(!isCust()){toast("الطلب متاح لحسابات العملاء بس");return}
    if(!pfOk(AUTH.pf)){openPf(true);return}
    if(items().length){const f=$("#cof").elements,p=AUTH.pf;$("#cof").hidden=false;$("#cod").hidden=true;
      $("#cinfo").textContent=p.full_name+" · "+p.phone;f.ar.innerHTML=areaOpts(p.area,p.city_id);f.ad.value=p.address||"";
      const fd=p.free_deliveries||0;$("#frz").innerHTML=fd?`<label class="rw"><input type="checkbox" name="fr"> استخدم توصيلة مجانية (متاح ${fd}) لأوردرات 250 جنيه فأكثر</label>`:`<div class="mu">نقاطك: ${p.points||0}. كل 3 جنيه توصيل = نقطة. استبدلها من <a href="/account" data-close>حسابي</a>.</div>`;
      $("#co").hidden=false;if(curPath()!=="/checkout")history.pushState(null,"","/checkout");psUi()}
    return}
  k==="cart"?cartR():k==="bell"?bellR():k==="menu"?menuR():notesR();$("#"+k+"D").classList.add("open");$("#ov").hidden=false}
function closeAll(keep){document.querySelectorAll(".dr").forEach(x=>x.classList.remove("open"));$("#ov").hidden=true;$("#co").hidden=true;if(keep!==true&&curPath()==="/checkout")history.replaceState(null,"","/")}
document.addEventListener("click",ev=>{
  if(!ev.target.closest(".sgw")){const g=$("#sg");if(g)g.hidden=true}
  const t=ev.target.closest("[data-sg],[data-star],[data-rate],[data-notif],[data-th],.pimg>img,[data-retry],[data-more],[data-add],[data-fav],[data-share],[data-cat],[data-open],[data-close],[data-inc],[data-dec],[data-del],[data-delnote],#nadd");if(!t)return;const d=t.dataset;
  if(d.sg!=null){st.q=d.sg;const q=$("#q");if(q)q.value=d.sg;$("#sg").hidden=true;list()}
  else if(d.star!=null){const c=t.closest(".stars"),n=+d.star;TR.rt[c.dataset.o+":"+c.dataset.k]=n;c.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i<n))}
  else if(d.rate!=null){rateSend(+d.rate)}
  else if(d.notif!=null){enableNotif()}
  else if(d.th!=null||t.matches(".pimg>img")){const w=t.closest(".pimg"),p=find(w.dataset.gal),ths=[...w.querySelectorAll(".thumbs img")];if(!p||p.imgs.length<2)return;const i=d.th!=null?+d.th:(ths.findIndex(x=>x.classList.contains("on"))+1)%p.imgs.length;w.querySelector(":scope>img").src=imgUrl(p.imgs[i],900);ths.forEach((x,k)=>x.classList.toggle("on",k===i))}
  else if(d.retry!=null){PG.err?listMore():boot()}
  else if(d.more!=null){listMore()}
  else if(d.add!=null){const p=find(d.add);if(p&&closedS(p))return toast("المتجر مغلق حالياً");if(p&&out(p))return toast("المنتج ده نفد");if(p&&p.stock!=null&&(cart[d.add]||0)+1>p.stock)return toast("الكمية المتاحة "+p.stock+" بس");cart[d.add]=(cart[d.add]||0)+1;save();toast("اتضاف للسلة ✅")}
  else if(d.fav!=null){const i=fav.indexOf(d.fav);i<0?fav.push(d.fav):fav.splice(i,1);save();toast(i<0?"اتضاف للمفضلة ❤":"اتشال من المفضلة");
    if(curPath()==="/fav")favV();else document.querySelectorAll(`[data-fav="${d.fav}"]`).forEach(b=>b.classList.toggle("on",i<0))}
  else if(d.share!=null){const p=find(d.share),u=site()+"product/"+p.id;
    if(navigator.share)navigator.share({title:p.name,text:p.name+" — "+p.price+" ج.م على yala-eg",url:u}).catch(()=>{});
    else(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("اتنسخ رابط المنتج 🔗")).catch(()=>prompt("انسخ الرابط",u))}
  else if(d.cat!=null){st.cat=d.cat;home()}
  else if(d.open!=null)openD(d.open);
  else if(d.close!=null)closeAll();
  else if(d.inc!=null){const p=find(d.inc);if(p&&p.stock!=null&&cart[d.inc]+1>p.stock)return toast("الكمية المتاحة "+p.stock+" بس");cart[d.inc]++;save();cartR()}
  else if(d.dec!=null){if(--cart[d.dec]<1)delete cart[d.dec];save();cartR()}
  else if(d.del!=null){delete cart[d.del];save();cartR()}
  else if(d.delnote!=null){notes.splice(+d.delnote,1);save();notesR()}
  else if(t.id==="nadd"){const v=$("#nt1").value.trim(),w=$("#nd").value;if(!v)return toast("اكتب الملاحظة الأول");notes.unshift({t:v,at:w||""});save();notesR();toast("اتحفظت الملاحظة 📝")}
});
