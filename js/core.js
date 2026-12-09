/* ===== إعدادات ===== */
let WA="201556945860",TEL="01556945860",LOGO="logo.png",HERO="بنوصّل طلباتك لحد باب البيت. الدفع عند الاستلام.",ABOUT=null,FEE=20,FEE_X=10,FEE_W=30,AREAS=(window.AREAS||[]).slice(),SPB=20,SPX=15,MAXO=600,AUTH={u:null,pf:null},CITIES=[],CITY=null,PS={open:true,from:"",to:"",manual_on:true};
const $=s=>document.querySelector(s),app=$("#app");
const e=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const L={g(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(x){return d}},s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(x){}}};
CITY=L.g("city",null);
let P=[],loading=true,loadErr=false,MYO=L.g("myOrders",[]),CUST=L.g("cust",{}),TR={ords:[],rt:{}};
let cart=L.g("cart",{}),fav=L.g("fav",[]).map(String),notes=L.g("notes",[]),st={q:"",mn:"",mx:"",cat:"",so:""},rt;
const site=()=>location.origin+"/";
const find=id=>P.find(p=>String(p.id)===String(id));
const out=p=>p.stock!=null&&p.stock<=0;const closedS=p=>p.mopen===false;const feat=p=>isFeatured(p.mplan);
const IK=window.IK_URL||"https://ik.imagekit.io/wz76qvc4n";
const imgUrl=(u,w)=>u.indexOf(IK)===0&&u.indexOf("?")<0?u+"?tr=w-"+(w||600)+",q-80,f-auto":/^(https?:|images\/|data:)/.test(u)?u:IK+"/"+u.replace(/^\/+/,"")+"?tr=w-"+(w||600)+",q-80,f-auto";
const isOff=p=>p.offerEnd&&new Date(p.offerEnd)>Date.now();
const PH="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#1d1d1d"/></svg>');
const im=(p,w,i)=>{const u=(p.imgs&&p.imgs[i||0])||p.img;return u?`<img src="${e(imgUrl(u,w))}" alt="${e(p.name)}" loading="lazy" draggable="false" onerror="this.onerror=null;this.src=PH">`:`<div class="ph">🛍️</div>`};
const rtg=p=>p.rAvg?`<small class="cdw" style="color:#ffb400">${starsTxt(p.rAvg,p.rCnt)}</small>`:"";
const pr=p=>(p.oldPrice?`<s>${p.oldPrice}</s> `:"")+p.price+" ج.م";
function cd(end){let s=Math.max(0,Math.trunc((new Date(end)-Date.now())/1e3));const d=Math.trunc(s/86400);s%=86400;const h=Math.trunc(s/3600);s%=3600;return(d?d+" يوم ":"")+String(h).padStart(2,"0")+":"+String(Math.trunc(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
setInterval(()=>document.querySelectorAll("[data-end]").forEach(x=>x.textContent=cd(x.dataset.end)),1000);
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),3200)}
function notify(t,b){toast(t+" — "+b);try{Snd.note()}catch(x){}if(!("Notification" in window)||Notification.permission!=="granted")return;
  const o={body:b,icon:"icon-192.png",dir:"rtl",lang:"ar"};
  (navigator.serviceWorker?navigator.serviceWorker.ready.then(r=>r.showNotification(t,o)):Promise.reject()).catch(()=>{try{new Notification(t,o)}catch(x){}})}
function waLink(k,id){const s="السلام عليكم و رحمة الله و بركاته انا جاي من موقعكم "+site()+" ";let m,to=WA;
  if(k==="seller")m=s+"وعاوز انضم ك بائع معكم";
  else if(k==="pilot")m=s+"وعاوز اشتغل طيار معاكم";
  else if(k==="product"){const p=find(id);m=s+"وعندي استفسار عن المنتج: "+p.name+" ("+p.price+" ج.م)\n"+site()+"product/"+p.id}
  else m=s+"وعندي استفسار";
  return"https://wa.me/"+to+"?text="+encodeURIComponent(m)}
const A=(k,t,c,id)=>`<a class="btn ${c}" target="_blank" rel="noopener" href="${waLink(k,id)}">${t}</a>`;

/* ===== حفظ وعدادات ===== */
function badge(id,n){const x=$("#"+id);x.textContent=n;x.style.display=n?"grid":"none"}
let lastSig=JSON.stringify(cart);
if(Object.keys(cart).length&&!L.g("cartAt",0))L.s("cartAt",Date.now());
function syncState(has){try{caches.open("yala-state").then(c=>c.put("state",new Response(JSON.stringify({has,cartAt:L.g("cartAt",0),notified:L.g("cartNotified",0)}))))}catch(x){}}
function save(){L.s("cart",cart);L.s("fav",fav);L.s("notes",notes);
  badge("cc",Object.values(cart).reduce((a,b)=>a+b,0));badge("fc",fav.length);badge("nbc",notes.filter(n=>!n.done).length);
  const sig=JSON.stringify(cart);
  if(sig!==lastSig){lastSig=sig;const has=Object.keys(cart).length>0;L.s("cartAt",has?Date.now():0);L.s("cartNotified",0);syncState(has);pushSub(has)}}
async function pushSub(has){try{
  if(!window.sb||!window.VAPID_PUBLIC||!("PushManager" in window)||!("serviceWorker" in navigator)||!("Notification" in window)||Notification.permission!=="granted")return;
  const reg=await navigator.serviceWorker.ready;
  const sub=(await reg.pushManager.getSubscription())||(await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(VAPID_PUBLIC)}));
  const j=sub.toJSON();await sb.rpc("save_push",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_cart:has===undefined?Object.keys(cart).length>0:has})}catch(x){console.warn("push",x)}}
function cartRemind(){const at=+L.g("cartAt",0);
  if(Object.keys(cart).length&&at&&Date.now()-at>=864e5&&!L.g("cartNotified",0)){L.s("cartNotified",1);syncState(true);notify("سلتك لسه مستنياك في yala-eg!","كمل طلبك بسرعة والحق العروض قبل ما تخلص")}}
setInterval(cartRemind,6e5);

/* ===== نافذة منبثقة عامة (صورة المنتج، النقاط) ===== */
function modal(html,cls){closeModal();const d=document.createElement("div");d.id="pm";d.className="pm";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
  d.innerHTML=`<div class="pmb${cls?" "+cls:""}"><button type="button" class="pmx" data-pmx aria-label="إغلاق">✕</button>${html}</div>`;document.body.appendChild(d);document.body.classList.add("pmo");const x=d.querySelector("[data-pmx]");if(x)x.focus();return d}
function closeModal(){const d=document.getElementById("pm");if(d)d.remove();document.body.classList.remove("pmo")}
document.addEventListener("click",ev=>{if(ev.target.id==="pm"||ev.target.closest("[data-pmx]"))closeModal()});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape")closeModal()});
