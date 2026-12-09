/* ===== السلة والطلب ===== */
const items=()=>Object.keys(cart).map(id=>({p:find(id),n:cart[id]})).filter(x=>x.p);
function totals(){const it=items(),sub=it.reduce((s,x)=>s+x.p.price*x.n,0),sh=new Set(it.map(x=>x.p.mid||0)).size,fee=sh?FEE+FEE_X*(sh-1):0;return{it,sub,fee,tot:sub+fee,sh}}
function cartR(){const t=totals();
  $("#cartB").innerHTML=t.it.length?t.it.map(x=>`<div class="ci"><div><b>${e(x.p.name)}</b><small>${x.p.price} ج.م · ${e(x.p.seller)}</small></div><div class="qt"><button data-dec="${e(x.p.id)}">−</button><span>${x.n}</span><button data-inc="${e(x.p.id)}">+</button><button data-del="${e(x.p.id)}">🗑</button></div></div>`).join("")
  +`<div class="sum"><div><span>المنتجات</span><span>${t.sub} ج.م</span></div><div><span>التوصيل</span><span>${t.fee} ج.م</span></div><div class="t"><span>الإجمالي</span><span>${t.tot} ج.م</span></div><div class="mu" style="font-size:13px"><span>التوصيل ${FEE} جنيه للمحل الواحد، و${FEE_X} جنيه عن كل محل زيادة. لو طلبت من أكتر من محل بيتقسّم طلبك وكل محل بيجيله طلبه. الدفع عند الاستلام، وأقصى قيمة للأوردر الواحد ${MAXO} جنيه.</span></div></div><button class="btn p" data-open="co">إتمام الطلب</button>`
  :'<div class="empty"><strong>السلة فاضية</strong>ضيف منتجات وهتظهر هنا.</div>'}
const grp=t=>{const g={};t.it.forEach(x=>{const k=x.p.mid||0;(g[k]=g[k]||{mid:k,to:x.p.mphone?waNum(x.p.mphone):WA,seller:x.p.seller,it:[]}).it.push(x)});return Object.values(g)};
$("#cof").onsubmit=ev=>{ev.preventDefault();const f=ev.target,p=AUTH.pf,btn=f.querySelector(".btn.p");
  return busy(btn,async()=>{
    if(!PS.open)return toast(psMsg());
    if(!pfOk(p))return openPf(true);
    const t=totals();if(!t.it.length)return;
    const ar=f.elements.ar.value,ad=f.elements.ad.value.trim(),nt=f.elements.nt.value.trim(),fr=!!(f.elements.fr&&f.elements.fr.checked);
    if("Notification" in window&&Notification.permission==="default")Notification.requestPermission().then(x=>{if(x==="granted")L.s("lastRemind",Date.now())});
    let res=null;
    try{
      const r=await sb.rpc("place_order",{p_area:ar,p_address:ad,p_note:nt,p_items:t.it.map(x=>({id:x.p.id,qty:x.n})),p_use_free:fr,p_device:await devHash()});
      if(r.error)throw r.error;res=r.data
    }catch(x){console.error(x);const m=friendly(x&&x.message);toast(m);if(/الكمية/.test(m)){C.clear();boot()}return}
    $("#cof").hidden=true;const dv=$("#cod");dv.hidden=false;
    dv.innerHTML='<h3 style="text-align:center">تم تسجيل طلبك</h3><div class="pinbox">كود التسليم<b dir="ltr">'+e(res.pin)+'</b><small>قوله للطيار لما يوصلك، ومتقوله لحد قبل ما تستلم طلبك. '+(res.orders.length>1?'نفس الكود لكل أوردرات الطلب ('+res.orders.map(o=>"#"+o.id).join("، ")+'). ':'أوردر #'+res.orders[0].id+'. ')+'التوصيل '+(+res.ship?res.ship+' ج.م':'مجاني')+' والإجمالي '+res.total+' ج.م.</small></div><p class="mu" style="text-align:center;margin:6px 0 10px">التاجر هيجهّز طلبك ونبلّغك بأي تحديث في تتبع طلبك.</p><a class="btn p" style="width:100%;margin-top:8px" href="/orders" data-close>تتبع طلبك</a><button type="button" class="btn s" style="width:100%;margin-top:8px" data-close>تم</button>';
    cart={};save();f.reset();C.clear();loadProfile();boot(false)})};

/* ===== طلبات خاصة ===== */
const SP={items:[],grp:-1,done:null};
const spShops=()=>{const g=new Set(SP.items.map(x=>x.grp)),l=new Set(SP.items.map(x=>x.shop.trim().toLowerCase()));return Math.max(g.size,l.size)};
function specialV(){seo({title:"طلبات خاصة | yala-eg",desc:"اطلب أي حاجة من أي مكان وإحنا نجيبهالك لحد باب بيتك. الدفع عند الاستلام.",path:"/special"});
  if(SP.done){app.innerHTML=`<section><h2>طلبات خاصة</h2><div class="ct"><h3 style="text-align:center">تم تسجيل طلبك الخاص #${SP.done.id}</h3><div class="pinbox">كود التسليم<b dir="ltr">${e(SP.done.pin)}</b><small>قوله للطيار لما يوصلك. التوصيل ${SP.done.ship} ج.م. تمن المنتجات بيتحدد بعد ما الطيار يشتريها وهتدفعه كاش عند الاستلام.</small></div><p class="mu">الطيار هيتصل بيك قبل ما يشتري عشان يأكد الطلب. تقدر تتابعه من تتبع طلبك.</p><div class="rw"><a class="btn p" href="/orders">تتبع طلبك</a><button class="btn s" id="spn">طلب خاص جديد</button></div></div></section>`;$("#spn").onclick=()=>{SP.done=null;specialV()};return}
  app.innerHTML=`<section><h2>طلبات خاصة</h2><div class="ct"><p>اطلب أي حاجة في بالك من أي مكان خارج المحلات المسجّلة. الطيار بيشتريها وبيوصلها لحد بابك. التوصيل ${SPB} جنيه للمكان الأول و${SPX} جنيه لكل مكان زيادة. تمن المنتجات بتدفعه كاش للطيار عند الاستلام، وأقصى قيمة للأوردر ${MAXO} جنيه.</p></div>
  <div class="ct" id="spl"></div>
  <form class="ct fm" id="spf"><h3>إضافة منتج</h3>
    <label>اسم المنتج / الطلب</label><input name="sn" required maxlength="100">
    <div id="spw" class="rw" hidden><label><input type="radio" name="sw" value="same" checked> من نفس المحل السابق</label><label><input type="radio" name="sw" value="new"> من محل جديد / مختلف</label></div>
    <label>المكان أو اسم المحل (مثال: صيدلية كذا في شارع السوق)</label><input name="ss" required maxlength="100">
    <label>الكمية</label><input name="sq" type="number" min="1" max="99" value="1" required>
    <button class="btn s" style="margin-top:10px">+ إضافة منتج آخر</button></form>
  <div id="spo"></div></section>`;
  const f=$("#spf").elements,sync=()=>{const last=SP.items[SP.items.length-1],same=SP.items.length&&f.sw.value==="same";if(same){f.ss.value=last.shop;f.ss.readOnly=true}else{if(f.ss.readOnly)f.ss.value="";f.ss.readOnly=false}};
  document.querySelectorAll('#spf [name=sw]').forEach(r=>r.onchange=sync);
  $("#spf").onsubmit=ev=>{ev.preventDefault();if(SP.items.length>=20)return toast("أقصى عدد 20 منتج");
    const same=SP.items.length&&f.sw.value==="same",shop=f.ss.value.trim(),name=f.sn.value.trim();
    if(name.length<2||shop.length<2)return toast("اكتب اسم المنتج واسم المكان");
    if(!same)SP.grp++;SP.items.push({name,shop,qty:Math.max(1,Math.min(99,+f.sq.value||1)),grp:SP.grp});
    f.sn.value="";f.sq.value=1;f.sw.value="same";if(!same)f.ss.value="";spR()};
  spR()}
function spR(){
  const l=$("#spl");if(!l)return;const f=$("#spf").elements;
  l.innerHTML=SP.items.length?SP.items.map((x,i)=>`<div class="ci"><div><b>${e(x.name)}</b><small>× ${x.qty} · ${e(x.shop)}</small></div><div class="qt"><button data-spdel="${i}" aria-label="حذف">🗑</button></div></div>`).join("")+`<div class="sum"><div class="t"><span>التوصيل (${spShops()} ${spShops()>1?"أماكن":"مكان"})</span><span>${SPB+SPX*(spShops()-1)} ج.م</span></div></div>`:'<div class="mu">لسه مضفتش منتجات.</div>';
  l.querySelectorAll("[data-spdel]").forEach(b=>b.onclick=()=>{SP.items.splice(+b.dataset.spdel,1);if(!SP.items.length)SP.grp=-1;spR()});
  $("#spw").hidden=!SP.items.length;
  if(SP.items.length&&f.sw.value==="same"){f.ss.value=SP.items[SP.items.length-1].shop;f.ss.readOnly=true}else if(!SP.items.length){f.ss.readOnly=false}
  const o=$("#spo");
  if(!SP.items.length){o.innerHTML="";return}
  if(!AUTH.u){o.innerHTML='<div class="ct"><p>سجّل دخول بحساب جوجل عشان تبعت الطلب.</p><button class="btn p" id="spl2">تسجيل الدخول بجوجل</button></div>';$("#spl2").onclick=gLogin;return}
  if(banned()){o.innerHTML=`<div class="notice">${e(banMsg())}</div>`;return}
  if(!isCust()){o.innerHTML='<div class="notice">الطلب متاح لحسابات العملاء بس.</div>';return}
  if(!pfOk(AUTH.pf)){o.innerHTML='<div class="ct"><p>كمّل بياناتك الأول.</p><button class="btn p" id="spp">كمّل بياناتي</button></div>';$("#spp").onclick=()=>openPf(true);return}
  const p=AUTH.pf;
  o.innerHTML=`<form class="ct fm" id="spc"><div class="notice psb" hidden></div><h3>بيانات التوصيل</h3><div class="mu">${e(p.full_name)} · ${e(p.phone)}</div>
    <label>المنطقة</label><select name="ar" required>${areaOpts(p.area,p.city_id)}</select><label>العنوان بالتفصيل</label><input name="ad" required value="${e(p.address||"")}">
    <label>ملاحظات (اختياري)</label><input name="nt"><button class="btn p" style="width:100%;margin-top:10px">إرسال الطلب الخاص</button></form>`;
  psUi();
  $("#spc").onsubmit=ev=>{ev.preventDefault();const g=ev.target.elements,b=ev.target.querySelector(".btn.p");
    return busy(b,async()=>{if(!PS.open)return toast(psMsg());const r=await sb.rpc("place_special_order",{p_area:g.ar.value,p_address:g.ad.value.trim(),p_note:g.nt.value.trim(),p_items:SP.items,p_device:await devHash()});
      if(r.error){const m=friendly(r.error.message);toast(m);return}
      SP.done=r.data;SP.items=[];SP.grp=-1;loadProfile();specialV()})}}
