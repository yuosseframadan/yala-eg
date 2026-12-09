/* ===== تشغيل ===== */
{const y=$("#yr");if(y)y.textContent=new Date().getFullYear()}
function links(){["jb","mjb"].forEach(i=>{const x=$("#"+i);if(x)x.href=waLink("seller")});["jr","mjr"].forEach(i=>{const x=$("#"+i);if(x)x.href=waLink("pilot")})}
function applyS(o){if(!o)return;const b=o.banner,f=o.footer;
  if(o.ship){const x=+o.ship.base,y=+o.ship.extra,w=+o.ship.window_min;if(x>=0)FEE=x;if(y>=0)FEE_X=y;if(w>=0)FEE_W=w}
  if(o.about){ABOUT=o.about;if(curPath()==="/about")aboutV()}
  if(o.areas&&Array.isArray(o.areas.list)&&o.areas.list.length)AREAS=o.areas.list.map(String);
  if(o.ship_special){const x=+o.ship_special.base,y=+o.ship_special.extra;if(x>=0)SPB=x;if(y>=0)SPX=y}
  cityFees();
  if(o.rules&&+o.rules.max_order>0){MAXO=+o.rules.max_order;const m=$("#mxo");if(m)m.textContent=MAXO}
  if(o.support&&o.support.phone){WA=waNum(o.support.phone);TEL=String(o.support.phone).replace(/\s/g,"")}
  if(o.logo){LOGO=o.logo.url?imgUrl(o.logo.url,400):"logo.png";document.querySelectorAll("#hlogo,.hero img").forEach(i=>{i.onerror=()=>{i.onerror=null;i.src="logo.png"};i.src=LOGO})}
  if(o.hero&&o.hero.text){HERO=o.hero.text;const h=$("#herot");if(h)h.textContent=HERO}
  links();
  if(b){const t=$("#topb");t.hidden=b.on===false||!b.text;if(b.text)t.textContent=b.text}
  if(f){const t=$("#ftx");t.hidden=f.on===false||!f.text;if(f.text)t.textContent=f.text}}
applyS(L.g("settings",null));
async function loadS(){try{const r=await sb.from("settings").select("*");if(r.error||!r.data)return;const o={};r.data.forEach(x=>o[x.key]=x.value);L.s("settings",o);applyS(o)}catch(x){}}
function periodic(){try{navigator.serviceWorker.ready.then(r=>{if(r.periodicSync){r.periodicSync.register("yala-remind",{minInterval:48*36e5}).catch(()=>{});r.periodicSync.register("yala-cart",{minInterval:12*36e5}).catch(()=>{})}})}catch(x){}}
function remind(){if(!("Notification" in window)||Notification.permission!=="granted")return;periodic();const l=+L.g("lastRemind",0);if(!l)return L.s("lastRemind",Date.now());if(Date.now()-l>=48*36e5){L.s("lastRemind",Date.now());notify("وحشتنا في yala-eg","في عروض ومنتجات جديدة، تعالى شوفها")}}
async function boot(re){
  loading=true;loadErr=false;
  try{localStorage.removeItem("pcache");localStorage.removeItem("stats")}catch(x){}
  try{
    await ensure(Object.keys(cart).concat(fav));
    Object.keys(cart).forEach(k=>{if(!find(k))delete cart[k]});fav=fav.filter(k=>find(k))
  }catch(x){console.error(x);loadErr=true}
  loading=false;save();if(re!==false)route(true)}
window.CITY_ID=L.g("city",null)||undefined;
(function(){const h=location.hash;if(h.startsWith("#/")){const[a,b]=h.slice(2).split("/"),t={"":"/",p:"/product/"+b,fav:"/fav",about:"/about",contact:"/contact",track:"/orders",special:"/special",account:"/account"}[a];if(t)history.replaceState(null,"",t)}})();
save();route();loadS();syncState(Object.keys(cart).length>0);links();boot(false).then(()=>{initCities();loadPS();setInterval(loadPS,60000);loadBC();pushSub();cartRemind();
setTimeout(()=>{due();remind();const c=Object.keys(cart).length;
  if(c)notify("سلتك مستنياك","عندك "+c+" منتج في السلة، كمّل طلبك");
  else if(HOMEOFF)notify("عروض لفترة محدودة","اشوف العروض قبل ما تخلص")},1500)});

document.addEventListener("keydown",ev=>{if(ev.key==="Enter"&&ev.target.id==="hq"){st.q=ev.target.value.trim();const q=$("#q");if(q)q.value=st.q;list();const l=$("#list");if(l)l.scrollIntoView({behavior:"smooth"})}});
document.addEventListener("click",async ev=>{
  const ro=ev.target.closest("[data-reorder]");
  if(ro){const o=TR.ords.find(x=>x.id===+ro.dataset.reorder);if(!o)return;let n=0;try{await ensure(o.items.map(i=>i.product_id).filter(Boolean))}catch(x){}
    o.items.forEach(i=>{const p=i.product_id&&find(String(i.product_id));if(!p||out(p))return;cart[p.id]=Math.min((cart[p.id]||0)+i.qty,p.stock||i.qty);n++});
    if(!n)return toast("المنتجات دي مش متاحة دلوقتي");save();openD("cart");toast("اتضافت للسلة");return}
  const rd=ev.target.closest("[data-redeem]");
  if(rd)busy(rd,async()=>{const r=await sb.rpc("redeem_points",{p_cost:+rd.dataset.redeem});if(r.error)return toast(friendly(r.error.message));AUTH.pf=r.data;toast("تم الاستبدال");closeModal();authUi()})});
if(window.sb){
  sb.auth.getSession().then(({data})=>{AUTH.u=data.session?data.session.user:null;loadProfile()});
  sb.auth.onAuthStateChange((ev,ss)=>{const n=ss?ss.user:null;if((n&&n.id)!==(AUTH.u&&AUTH.u.id)){AUTH.u=n;setTimeout(loadProfile,0)}})}
/* ===== تثبيت التطبيق (PWA) ===== */
if("serviceWorker" in navigator){addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))}
