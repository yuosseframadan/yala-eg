/* ===== عرض المنتجات ===== */
const card=(p,x="")=>`<div class="pc"><a href="/product/${e(p.id)}">${im(p)}</a><button class="hrt${fav.includes(String(p.id))?" on":""}" data-fav="${e(p.id)}" aria-label="مفضلة">❤</button>${out(p)?'<span class="tag" style="background:#555;color:#fff">نفد</span>':isOff(p)?'<span class="tag">عرض</span>':""}${closedS(p)?'<span class="tag" style="background:#c0392b;color:#fff;top:auto;bottom:8px">المتجر مغلق حالياً</span>':feat(p)?'<span class="tag" style="background:#ffb400;color:#111;top:auto;bottom:8px">متجر مميز ⭐</span>':""}<div><a href="/product/${e(p.id)}"><h3>${e(p.name)}</h3></a><small>${e(p.seller)}${p.cat?" · "+e(p.cat):""}</small><div class="pr">${pr(p)}</div>${rtg(p)}${isOff(p)?`<small class="cdw">⏳ ينتهي خلال <span data-end="${e(p.offerEnd)}">${cd(p.offerEnd)}</span></small>`:""}${p.stock>0&&p.stock<=5?`<small class="cdw">⚠️ متبقي ${p.stock} فقط</small>`:""}<button class="btn p sm" data-add="${e(p.id)}"${out(p)||closedS(p)?' disabled style="opacity:.45;cursor:not-allowed"':""}>${out(p)?"نفد المخزون":closedS(p)?"المتجر مغلق حالياً":"أضف للسلة 🛒"}</button>${x}</div></div>`;
const grid=(a,x)=>`<div class="grid">${a.map(p=>card(p,x?x(p):"")).join("")}</div>`;
const slider=a=>`<div class="slider">${a.map(p=>card(p)).join("")}</div>`;
const SITE_DESC="yala-eg منصة تسوق وتوصيل سريع من المتاجر القريبة منك. اطلب أونلاين والدفع عند الاستلام.";

/* ===== الكاش (30 دقيقة) ===== */
const TTL=18e5;
const C={
  get(k,stale){try{const o=JSON.parse(localStorage.getItem("yc:"+k));if(o&&(stale||Date.now()-o.t<TTL))return o.v}catch(x){}return null},
  set(k,v){const o=JSON.stringify({t:Date.now(),v});try{localStorage.setItem("yc:"+k,o)}catch(x){C.trim();try{localStorage.setItem("yc:"+k,o)}catch(y){}}},
  trim(){try{const ks=Object.keys(localStorage).filter(k=>k.startsWith("yc:")).map(k=>{let t=0;try{t=JSON.parse(localStorage.getItem(k)).t}catch(x){}return[k,t]}).sort((a,b)=>a[1]-b[1]);ks.slice(0,Math.ceil(ks.length/2)).forEach(([k])=>localStorage.removeItem(k))}catch(x){}},
  clear(){try{Object.keys(localStorage).filter(k=>k.startsWith("yc:")).forEach(k=>localStorage.removeItem(k))}catch(x){}}
};

/* ===== جلب المنتجات بصفحات (10 كل مرة) من غير تحميل الكتالوج كله ===== */
const PAGE=10;
const mapList=r=>({id:r.id,name:r.name,price:+r.price,oldPrice:r.old_price?+r.old_price:null,stock:r.stock,cat:r.cat||"",seller:r.merchant_name||r.seller||"yala-eg",img:r.image_url||"",imgs:r.image_url?[r.image_url]:[],desc:"",offerEnd:r.offer_end||null,mid:r.merchant_id,mphone:r.merchant_phone||"",created:r.created_at,city:r.city_id,mopen:r.m_open!==false,mplan:r.m_plan||"",sold:r.sold||0,rAvg:r.r_avg!=null?+r.r_avg:null,rCnt:r.r_cnt||0});
function addP(rows){return rows.map(r=>{const o=mapList(r),i=P.findIndex(x=>String(x.id)===String(o.id));if(i<0){P.push(o);return o}
  const old=P[i];if(old.full){o.full=true;o.desc=old.desc;o.imgs=old.imgs;o.img=old.img||o.img}
  if(old.rAvg!=null&&o.rAvg==null){o.rAvg=old.rAvg;o.rCnt=old.rCnt}P[i]=o;return o})}
async function rpcRows(args){const r=await sb.rpc("list_products",args);if(r.error)throw r.error;return r.data||[]}
async function getRows(args){const key="l:"+JSON.stringify(args),c=C.get(key);if(c)return c;
  try{const d=await rpcRows(args);C.set(key,d);return d}catch(x){const s=C.get(key,true);if(s)return s;throw x}}
async function ensure(ids){const need=[...new Set(ids.map(String).filter(i=>/^\d+$/.test(i)&&!find(i)))];
  for(let i=0;i<need.length;i+=50)addP(await rpcRows({p_ids:need.slice(i,i+50).map(Number),p_limit:50}));return need}
async function getTerms(){const k="t:"+(CITY||0),c=C.get(k);if(c)return c;
  try{const r=await sb.rpc("suggest_terms",{p_city:CITY||null});const d=r.data||[];C.set(k,d);return d}catch(x){return C.get(k,true)||[]}}
async function getCats(){const k="c:"+(CITY||0),c=C.get(k);if(c)return c;
  try{const r=await sb.rpc("store_cats",{p_city:CITY||null});const d=(r.data||[]).map(x=>x.cat).filter(Boolean);C.set(k,d);return d}catch(x){return C.get(k,true)||[]}}

/* ===== الصفحات التدريجية (تمرير لا نهائي) ===== */
const PG={rows:[],off:0,more:false,busy:false,seq:0,err:false,shown:0,box:"#list",argsFn:()=>({}),onRows:null,empty:null};
let IOb=null;
function list(){PG.seq++;PG.rows=[];PG.off=0;PG.more=false;PG.err=false;PG.busy=false;PG.shown=0;const b=$(PG.box);if(b)b.innerHTML="";listMore()}
async function listMore(){
  if(PG.busy||(!PG.more&&PG.off>0&&!PG.err))return;
  const seq=PG.seq;PG.busy=true;PG.err=false;listR();
  try{
    const raw=await getRows({...PG.argsFn(),p_limit:PAGE+1,p_offset:PG.off});
    if(seq!==PG.seq)return;
    const rows=addP(raw);PG.more=rows.length>PAGE;PG.rows=PG.rows.concat(rows.slice(0,PAGE));PG.off+=PAGE;
    if(PG.onRows)PG.onRows(PG.rows)
  }catch(x){if(seq!==PG.seq)return;console.error(x);PG.err=true}
  PG.busy=false;listR()}
function emptyHome(){const f=st.q||st.cat||st.mn||st.mx;return`<div class="empty"><strong>${f?"مفيش نتايج":"المنتجات هتتضاف قريباً"}</strong>${f?"جرّب كلمة أو سعر تاني.":"لسه في البداية. لو عندك منتجات انضم كبائع."}<div id="dym"></div></div>`}
function listR(){
  const b=$(PG.box);if(!b)return;
  if(!b.querySelector("#lg")){b.innerHTML='<div class="grid" id="lg"></div><div id="lf"></div>';PG.shown=0}
  const g=b.querySelector("#lg"),f=b.querySelector("#lf");
  if(PG.rows.length>PG.shown){g.insertAdjacentHTML("beforeend",PG.rows.slice(PG.shown).map(p=>card(p)).join(""));PG.shown=PG.rows.length}
  if(PG.busy)f.innerHTML='<div class="mu" style="text-align:center;padding:14px">⏳ جاري التحميل…</div>';
  else if(PG.err)f.innerHTML='<div class="empty"><strong>تعذر تحميل المنتجات</strong>اتأكد من النت وجرب تاني.<br><button class="btn p" style="margin-top:12px" data-retry>إعادة المحاولة</button></div>';
  else if(PG.more)f.innerHTML='<div id="more" style="text-align:center;padding:14px">'+("IntersectionObserver" in window?"":'<button class="btn s" data-more>عرض المزيد</button>')+'</div>';
  else if(!PG.rows.length){f.innerHTML=PG.empty?PG.empty():emptyHome();dym()}
  else f.innerHTML="";
  watchMore()}
function watchMore(){const m=$("#more");if(!m||!("IntersectionObserver" in window))return;
  if(!IOb)IOb=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&PG.more&&!PG.busy)listMore()},{rootMargin:"500px"});
  IOb.disconnect();IOb.observe(m)}

/* ===== الرئيسية ===== */
function home(){
  const q0=new URLSearchParams(location.search).get("q");if(q0!=null&&!home.q){home.q=1;st.q=q0}
  seo({});
  app.innerHTML=`<div class="hero"><h1>كل حاجة في بلدك بين إيدك، وفي ثواني توصل بيتك</h1><div class="hs"><input id="hq" autocomplete="off" aria-label="ابحث عن أي منتج" placeholder="ابحث عن أي منتج…"><a class="btn p" href="/special">طلبات خاصة</a></div><div class="chips" id="hc"></div></div><div id="hrec"></div><div id="hsec"></div>`
  +`<section><h2>المنتجات</h2><div class="flt"><div class="sgw"><input id="q" autocomplete="off" aria-label="بحث" placeholder="ابحث بالاسم أو البائع أو السعر" value="${e(st.q)}"><div class="sg" id="sg" hidden></div></div><input id="mn" type="number" min="0" aria-label="من سعر" placeholder="من سعر" value="${e(st.mn)}"><input id="mx" type="number" min="0" aria-label="لحد سعر" placeholder="لحد سعر" value="${e(st.mx)}"><select id="so" aria-label="الترتيب"><option value="">الأحدث</option><option value="cheap"${st.so==="cheap"?" selected":""}>الأرخص</option><option value="exp"${st.so==="exp"?" selected":""}>الأغلى</option><option value="off"${st.so==="off"?" selected":""}>الخصومات أولاً</option></select></div><div class="chips" id="fc2"></div><div id="list"></div></section>`;
  ["q","mn","mx"].forEach(i=>$("#"+i).oninput=ev=>{st[i]=ev.target.value;clearTimeout(st.t);st.t=setTimeout(list,350);if(i==="q")sug()});
  $("#so").onchange=ev=>{st.so=ev.target.value;list()};
  PG.box="#list";PG.empty=null;PG.onRows=null;
  PG.argsFn=()=>({p_city:CITY||null,p_q:st.q.trim()||null,p_cat:st.cat||null,p_min:st.mn!==""&&+st.mn>=0?+st.mn:null,p_max:st.mx!==""&&+st.mx>0?+st.mx:null,p_sort:st.so||null});
  fillCats();fillHome();list()}
async function fillCats(){const cats=await getCats();const h=$("#hc"),f=$("#fc2");
  if(h)h.innerHTML='<button data-cat="">الكل</button>'+cats.slice(0,12).map(c=>`<button data-cat="${e(c)}">${e(c)}</button>`).join("");
  if(f)f.innerHTML=["",...cats].map(c=>`<button class="chip${st.cat===c?" on":""}" data-cat="${e(c)}">${c?e(c):"الكل"}</button>`).join("")}
let HOMEOFF=false;
async function fillHome(){
  if(!$("#hsec"))return;const key="h:"+(CITY||0);let d=C.get(key);
  const draw=d=>{const b=$("#hsec");if(!b)return;const off=addP(d.offers||[]),best=addP(d.best||[]),nw=addP(d.new||[]);HOMEOFF=off.length>0;
    b.innerHTML=(off.length?`<section><h2>🔥 عروض مقترحة لفترة محدودة</h2>${grid(off)}</section>`:"")+(best.length?`<section><h2>🏆 الأكثر مبيعاً</h2>${grid(best)}</section>`:"")+(nw.length?`<section><h2>✨ وصل حديثاً</h2>${grid(nw)}</section>`:"")};
  if(d)draw(d);
  else{try{const r=await sb.rpc("home_sections",{p_city:CITY||null});if(r.error)throw r.error;d=r.data||{};C.set(key,d);draw(d)}catch(x){const s=C.get(key,true);if(s)draw(s)}}
  const rows=await recRows(6).catch(()=>[]);const b=$("#hrec");if(b&&rows.length)b.innerHTML='<section><h2>✨ مقترحات لك</h2>'+slider(rows)+'</section>'}
async function sug(){const b=$("#sg");if(!b)return;const ts=nz(st.q).trim().split(/\s+/).filter(Boolean);if(!ts.length||nz(st.q).trim().length<2){b.hidden=true;return}
  const terms=await getTerms();const top=terms.filter(w=>{const h=nz(w);return ts.every(t=>h.includes(t))}).slice(0,6);const g=$("#sg");if(!g)return;
  g.hidden=!top.length;g.innerHTML=top.map(w=>`<button type="button" data-sg="${e(w)}">${e(w)}</button>`).join("")}
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const m=[];for(let i=0;i<=a.length;i++)m[i]=[i];for(let j=1;j<=b.length;j++)m[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
const nz=x=>String(x==null?"":x).toLowerCase().replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-1632).replace(/[\u064B-\u065F\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
async function dym(){const ts=nz(st.q).split(/\s+/).filter(t=>t.length>2);if(!ts.length||PG.box!=="#list"||!$("#dym"))return;
  const terms=await getTerms(),res=[];terms.forEach(w=>{if(nz(w).split(/\s+/).some(x=>ts.some(t=>lev(x,t)<=(t.length>5?2:1))))res.push(w)});
  const b=$("#dym");if(b&&res.length)b.innerHTML='<div class="mu" style="margin:10px 0 6px">يمكن تقصد:</div><div class="chips">'+[...new Set(res)].slice(0,5).map(w=>`<button type="button" class="chip" data-sg="${e(w)}">${e(w)}</button>`).join("")+'</div>'}

/* ===== المقترحات (بتتبع الوقوف 3 ثواني على المنتج، محلياً على الجهاز بس) ===== */
const INT=()=>L.g("interest",{c:{},seen:[]});
function dwell(p){const t=INT();if(p.cat)t.c[p.cat]=(t.c[p.cat]||0)+1;t.seen=[String(p.id),...t.seen.filter(x=>x!==String(p.id))].slice(0,40);
  if(Object.values(t.c).reduce((a,b)=>a+b,0)>200)Object.keys(t.c).forEach(k=>t.c[k]=Math.floor(t.c[k]/2));L.s("interest",t)}
async function recRows(limit){const t=INT(),cats=Object.entries(t.c).filter(([k])=>k).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);let res=[];
  for(const c of cats){try{res=res.concat(addP(await getRows({p_city:CITY||null,p_cat:c,p_limit:14})))}catch(x){}}
  const skip=new Set(t.seen.concat(Object.keys(cart))),done=new Set();
  return res.filter(p=>{const k=String(p.id);if(skip.has(k)||done.has(k)||out(p)||closedS(p))return false;done.add(k);return true}).slice(0,limit)}

/* ===== صفحة المنتج ===== */
async function prod(id){
  const path=location.pathname;let p=find(id);
  if(!p||!p.full)app.innerHTML='<div class="empty" style="margin-top:30px"><strong>⏳ جاري التحميل…</strong></div>';
  try{
    const[a,s]=await Promise.all([sb.from("products").select(COLS).eq("id",id).maybeSingle(),sb.from("product_stats").select("sold,r_avg,r_cnt").eq("product_id",id).maybeSingle()]);
    if(location.pathname!==path)return;
    if(a.data){const m=window.mapRow(a.data);m.full=true;if(s.data){m.sold=s.data.sold||0;m.rAvg=s.data.r_avg!=null?+s.data.r_avg:null;m.rCnt=s.data.r_cnt||0}
      const i=P.findIndex(x=>String(x.id)===String(m.id));if(i>=0)P[i]=m;else P.push(m);p=m}
    else if(!a.error)p=null
  }catch(x){if(!p)return nf()}
  if(!p)return nf();
  app.innerHTML=`<a class="back" href="/">→ رجوع للمنتجات</a><div class="pg"><div class="pimg" data-gal="${e(p.id)}">${im(p,900)}${p.imgs.length>1?`<div class="thumbs">${p.imgs.map((u,i)=>`<img src="${e(imgUrl(u,120))}" data-th="${i}" class="${i?"":"on"}" alt="" draggable="false" onerror="this.onerror=null;this.src=PH">`).join("")}</div>`:""}</div><div><h1>${e(p.name)}</h1><div class="pr big">${pr(p)}</div>${rtg(p)}${isOff(p)?`<small class="cdw">⏳ العرض ينتهي خلال <span data-end="${e(p.offerEnd)}">${cd(p.offerEnd)}</span></small>`:""}<p>${e(p.desc)}</p><p class="mu">البائع: ${p.mid?`<a href="/store/${e(p.mid)}">${e(p.seller)}</a>`:e(p.seller)} · التصنيف: ${e(p.cat)}</p><p>💵 الدفع عند الاستلام · 🛵 توصيل لحد باب بيتك</p><div class="row"><button class="btn p" data-add="${e(p.id)}"${out(p)?' disabled style="opacity:.45;cursor:not-allowed"':""}>${out(p)?"نفد المخزون":"أضف للسلة 🛒"}</button><button class="btn s${fav.includes(String(p.id))?" on":""}" data-fav="${e(p.id)}">❤ المفضلة</button><button class="btn s" data-share="${e(p.id)}">🔗 مشاركة</button>${A("product","💬 اسأل عن المنتج","s",p.id)}</div></div></div><div id="sl1"></div><div id="sl2"></div><div id="sl3"></div>`;
  const desc=(p.desc||p.name).replace(/\s+/g," ").slice(0,150)+" — "+p.price+" ج.م على yala-eg. الدفع عند الاستلام.";
  seo({title:p.name+" | yala-eg",desc,path:"/product/"+p.id,type:"product",image:p.img?imgUrl(p.img,900):"",
    ld:{"@context":"https://schema.org","@type":"Product",name:p.name,description:(p.desc||p.name).slice(0,300),image:p.imgs.map(u=>imgUrl(u,900)),category:p.cat||undefined,brand:{"@type":"Brand",name:p.seller},
      offers:{"@type":"Offer",priceCurrency:"EGP",price:String(p.price),availability:out(p)?"https://schema.org/OutOfStock":"https://schema.org/InStock",url:location.origin+"/product/"+p.id},
      aggregateRating:p.rCnt>0&&p.rAvg?{"@type":"AggregateRating",ratingValue:String(p.rAvg),reviewCount:String(p.rCnt)}:undefined}});
  clearTimeout(prod.t);prod.t=setTimeout(()=>{if(location.pathname===path&&!document.hidden)dwell(p)},3000);
  sliderFill(p,path)}
async function sliderFill(p,path){
  const put=(id,h,rows)=>{if(location.pathname!==path)return;const b=$("#"+id);if(b&&rows.length)b.innerHTML=`<section><h2>${h}</h2>${slider(rows)}</section>`};
  const ok=x=>String(x.id)!==String(p.id)&&!out(x);
  try{if(p.cat)put("sl1","منتجات مشابهة",addP(await getRows({p_city:CITY||null,p_cat:p.cat,p_limit:12})).filter(ok).slice(0,8))}catch(x){}
  try{if(p.mid)put("sl2","من نفس المتجر",addP(await getRows({p_city:CITY||null,p_mid:p.mid,p_limit:12})).filter(ok).slice(0,8))}catch(x){}
  try{put("sl3","✨ مقترحات لك",(await recRows(8)).filter(x=>String(x.id)!==String(p.id)))}catch(x){}}

/* ===== المفضلة وصفحة المتجر ===== */
async function favV(){
  seo({title:"المفضلة | yala-eg",path:"/fav",noindex:true});
  app.innerHTML='<section><h1 class="st">❤️ المفضلة</h1><div id="fvl"><div class="empty"><strong>⏳ جاري التحميل…</strong></div></div></section>';
  try{await ensure(fav)}catch(x){}
  const a=P.filter(p=>fav.includes(String(p.id))),b=$("#fvl");if(!b)return;
  b.innerHTML=a.length?grid(a,p=>`<button class="btn s sm" data-fav="${e(p.id)}">🗑 إزالة من المفضلة</button>`):'<div class="empty"><strong>مفيش مفضلة لسه</strong>دوس على ❤ في أي منتج وهيتحفظ هنا.</div>'}
function storeV(id){
  app.innerHTML='<a class="back" href="/">→ رجوع للمنتجات</a><section><h1 class="st" id="sth">🏪 المتجر</h1><div id="list"></div></section>';
  seo({title:"متجر | yala-eg",path:"/store/"+id});
  PG.box="#list";PG.argsFn=()=>({p_city:CITY||null,p_mid:+id||0});
  PG.empty=()=>'<div class="empty"><strong>المتجر مش موجود أو مفيهوش منتجات حالياً</strong><a class="btn p" href="/" style="margin-top:12px">رجوع للمنتجات</a></div>';
  PG.onRows=rows=>{const n=rows[0]&&rows[0].seller;if(!n)return;const h=$("#sth");if(h)h.textContent="🏪 "+n;seo({title:n+" | yala-eg",desc:"تسوق من "+n+" على yala-eg. توصيل لحد باب بيتك والدفع عند الاستلام.",path:"/store/"+id})};
  list()}

/* ===== SEO ديناميكي لكل صفحة ===== */
function seo(o){
  const t=o.title||"yala-eg | يلا إي جي للتجارة السريعة والتوصيل",d=o.desc||SITE_DESC,u=location.origin+(o.path||(location.pathname==="/"?"/":location.pathname));
  document.title=t;
  const set=(sel,attr,val,tag,at)=>{let el=document.head.querySelector(sel);if(!el){el=document.createElement(tag);for(const k in at)el.setAttribute(k,at[k]);document.head.appendChild(el)}el.setAttribute(attr,val)};
  set('meta[name="description"]',"content",d,"meta",{name:"description"});
  set('link[rel="canonical"]',"href",u,"link",{rel:"canonical"});
  set('meta[property="og:title"]',"content",t,"meta",{property:"og:title"});
  set('meta[property="og:description"]',"content",d,"meta",{property:"og:description"});
  set('meta[property="og:url"]',"content",u,"meta",{property:"og:url"});
  set('meta[property="og:type"]',"content",o.type||"website","meta",{property:"og:type"});
  if(o.image)set('meta[property="og:image"]',"content",o.image,"meta",{property:"og:image"});
  set('meta[name="robots"]',"content",o.noindex?"noindex,nofollow":"index,follow","meta",{name:"robots"});
  let ld=document.getElementById("ld-page");
  if(o.ld){if(!ld){ld=document.createElement("script");ld.type="application/ld+json";ld.id="ld-page";document.head.appendChild(ld)}ld.textContent=JSON.stringify(o.ld)}else if(ld)ld.remove()}

function aboutV(){seo({title:"من نحن | yala-eg",desc:"تعرّف على yala-eg: منصة تسوق وتوصيل سريع من المتاجر القريبة منك، والدفع عند الاستلام.",path:"/about"});const a=ABOUT||{};
  const story=a.story?a.story.split(/\n+/).map(x=>`<p>${e(x)}</p>`).join(""):`<p><b>yala-eg</b> شركة بيع منتجات أونلاين وتوصيل. بنجمع البائعين المحليين في مكان واحد، وبنوصّل طلبك لحد باب بيتك.</p>`;
  const li=[a.address?`<li>📍 ${e(a.address)}</li>`:"",a.hours?`<li>⏱ ${e(a.hours)}</li>`:"",`<li>📍 بنغطي حالياً <b>${e(cityNames())}</b></li>`,`<li>💵 الدفع عند الاستلام</li>`].filter((x,i)=>i!==2||!a.address).join("");
  app.innerHTML=`<section><h2>${e(a.title||"من نحن")}</h2><div class="abt">${story}<ul>${li}</ul></div></section>`}
function contactV(){seo({title:"تواصل معنا | yala-eg",desc:"تواصل مع فريق yala-eg عبر واتساب أو الاتصال، أو انضم كبائع أو طيار.",path:"/contact"});app.innerHTML=`<section><h2>تواصل معنا</h2><div class="join"><div class="jc"><div class="ic">💬</div><h3>واتساب</h3><p>راسلنا وهنرد عليك بسرعة.</p>${A("general","ابعت رسالة واتساب","p")}</div><div class="jc"><div class="ic">📞</div><h3>اتصال</h3><p dir="ltr">${TEL}</p><a class="btn s" href="tel:${TEL}">اتصل بينا</a></div></div><div class="join"><div class="jc"><div class="ic">🛍️</div><h3>عايز تبيع معانا؟</h3>${A("seller","انضم كبائع","p")}</div><div class="jc"><div class="ic">🛵</div><h3>عايز تشتغل طيار؟</h3>${A("pilot","انضم كطيار","s")}</div></div><p class="mu c">📍 التوصيل متاح حالياً في ${e(cityNames())} · 💵 الدفع عند الاستلام</p></section>`}
const cityNames=()=>CITIES.length?CITIES.map(c=>c.name).join("، "):"مدن ومراكز مختارة";
const STG=["قيد المراجعة ⏳","جاري التجهيز 📦","مع الطيار في الطريق 🛵","تم التسليم ✅"],STI=["⏳","📦","🛵","✅"],SI={review:0,prep:1,way:2,done:3};
function trackV(){seo({title:"طلباتي وتتبع الأوردر | yala-eg",path:"/orders",noindex:true});
  if(AUTH.u&&isCust()){app.innerHTML='<section><h2>📦 طلباتي</h2><div id="tres"></div></section>';return loadMine()}
  app.innerHTML=`<section><h2>📦 تتبع طلبك</h2><div class="ct"><p class="mu" style="margin-bottom:8px">سجّل دخولك بجوجل عشان تشوف كل طلباتك، أو تتبع طلب برقمه ورقم الموبايل.</p><button class="btn p" id="gl">تسجيل الدخول بجوجل</button></div><div class="ct"><div class="flt" style="grid-template-columns:1fr 1fr 1fr"><input id="tid" placeholder="رقم الأوردر" inputmode="numeric"><input id="tph" placeholder="رقم الموبايل" inputmode="numeric" dir="ltr" value="${e(CUST.phone||"")}"><button class="btn p" id="tgo" style="margin:4px 0 10px">تتبع</button></div></div><div id="tres"></div></section>`;
  $("#gl").onclick=gLogin;$("#tgo").onclick=()=>trackGo($("#tid").value,$("#tph").value)}
let CW=null;
async function custWatch(){
  if(!window.sb||!AUTH.u||!isCust()||document.hidden)return;
  try{const r=await sb.rpc("my_orders");if(r.error||!r.data)return;
    const sig={};r.data.forEach(o=>{sig[o.id]=o.stage+":"+((o.notices||[]).length)});
    const prev=L.g("osig",null);L.s("osig",sig);
    if(prev&&r.data.some(o=>prev[o.id]!==sig[o.id])){Snd.note();toast("فيه تحديث على طلبك");if(curPath()==="/orders"){TR.ords=r.data;renderTr()}}
  }catch(x){}}
setInterval(custWatch,20000);
async function loadMine(){
  const box=$("#tres");if(!box||!window.sb)return;box.innerHTML='<div class="empty"><strong>⏳ جاري التحميل…</strong></div>';
  const r=await sb.rpc("my_orders");if(r.error){box.innerHTML='<div class="empty"><strong>تعذر التحميل</strong>'+e(friendly(r.error.message))+'</div>';return}
  TR.ords=r.data||[];renderTr()}
async function trackGo(id,phone){
  const box=$("#tres");if(!box)return;
  if(!window.sb){box.innerHTML='<div class="empty">التتبع محتاج اتصال بالنت</div>';return}
  const i=String(id||"").trim().replace(/\s/g,""),ph=String(phone||"").trim().replace(/\s/g,"");
  if(!/^\d{1,9}$/.test(i)||!/^(\+?20|0)?1\d{9}$/.test(ph)){box.innerHTML='<div class="empty">اكتب رقم الأوردر ورقم موبايل صحيح</div>';return}
  box.innerHTML='<div class="empty"><strong>⏳ جاري التحميل…</strong></div>';
  const r=await sb.rpc("track_order",{p_id:+i,p_phone:ph});
  if(r.error){box.innerHTML='<div class="empty"><strong>تعذر التحميل</strong>'+e(friendly(r.error.message))+'</div>';return}
  TR.ords=r.data||[];if(TR.ords.length){CUST.phone=ph;L.s("cust",CUST)}renderTr()}
function stars(o,k){return`<span class="stars" data-o="${o}" data-k="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" aria-label="${n}">★</button>`).join("")}</span>`}
function renderTr(){
  const box=$("#tres");if(!box)return;
  box.innerHTML=TR.ords.map(o=>{const si=SI[o.stage]||0,sp=o.kind==="special";
    const money=sp?`🚚 التوصيل: ${o.shipping} ج.م · 🧾 المنتجات: ${o.special_cost!=null?o.special_cost+" ج.م":"بتتحدد بعد الشراء"} · 💵 الإجمالي: <b>${o.special_cost!=null?o.total+" ج.م":o.shipping+" ج.م + المنتجات"}</b> · الدفع عند الاستلام`:`🚚 التوصيل: ${o.shipping} ج.م · 💵 الإجمالي: <b>${o.total} ج.م</b> · الدفع عند الاستلام`;
    return`<div class="ct"><div class="row" style="display:flex;justify-content:space-between;flex-wrap:wrap"><b>${sp?"طلب خاص":"أوردر"} #${o.id}</b><span class="mu">${new Date(o.created_at).toLocaleString("ar-EG")}</span></div>
${o.stage==="cancelled"?'<div class="empty" style="padding:14px;margin:10px 0;border-color:#e0405a"><strong>❌ تم إلغاء الأوردر</strong>لو عندك أي استفسار كلّمنا على خدمة العملاء.</div>':`<div class="tl4">${STG.map((t,i)=>`<div class="${i===si?"on":i<si?"dn":""}"><i>${STI[i]}</i>${t}</div>`).join("")}</div>`}
${(o.notices||[]).map(n=>`<div class="notice">${e(n.body)}</div>`).join("")}
<div>${o.items.map(i=>`<div>• ${e(i.name)} × ${i.qty} ${sp?`<span class="mu">(${e(i.shop||"")})</span>`:`<span class="mu">(${i.price*i.qty} ج.م)</span>`}</div>`).join("")}</div>
<div class="mu" style="margin-top:6px">${money}</div>${o.pin?`<div class="pinbox">كود التسليم<b dir="ltr">${e(o.pin)}</b><small>قوله للطيار لما يوصلك، ومتقوله لحد قبل ما تستلم طلبك.</small></div>`:""}
${o.stage==="done"&&!o.rated?`<div class="ct" style="margin:10px 0 0;border-color:var(--o)"><h3>⭐ قيّم طلبك</h3>${sp?"":`<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap"><span>🏪 المحل</span>${stars(o.id,"shop")}</div>`}<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap"><span>🛵 الطيار</span>${stars(o.id,"rider")}</div><button class="btn p" data-rate="${o.id}" style="margin-top:8px;width:100%">إرسال التقييم</button></div>`:o.stage==="done"?'<div class="mu" style="margin-top:6px">شكراً لتقييمك 💛</div>':""}${sp||!o.items.some(i=>i.product_id)?"":`<button class="btn s" data-reorder="${o.id}" style="margin-top:8px;width:100%">🔁 أعد نفس الطلب</button>`}</div>`}).join("")||'<div class="empty"><strong>مفيش طلبات لسه</strong>لما تطلب هتظهر هنا.</div>'}
async function rateSend(id){
  const o=TR.ords.find(x=>x.id===id);if(!o)return;
  const shop=TR.rt[id+":shop"]||0,rider=TR.rt[id+":rider"]||0;
  if(!shop&&!rider)return toast("اختار نجوم الأول");
  let ph=(AUTH.pf&&AUTH.pf.phone)||CUST.phone;if(!ph){ph=(prompt("اكتب رقم الموبايل اللي طلبت بيه")||"").replace(/\s/g,"");if(!ph)return}
  const r=await sb.rpc("rate_order",{p_id:id,p_phone:ph,p_rider:rider||null,p_shop:o.kind==="special"?null:(shop||null)});
  if(r.error)return toast(friendly(r.error.message));
  toast("شكراً لتقييمك 💛");o.rated=true;renderTr();C.clear()}
function nf(){seo({title:"الصفحة مش موجودة | yala-eg",noindex:true});app.innerHTML='<div class="empty" style="margin-top:30px"><strong>الصفحة مش موجودة</strong><a class="btn p" href="/">رجوع للمنتجات</a></div>'}
const curPath=()=>location.pathname.replace(/\/+$/,"")||"/";
function go(path,replace){if(location.pathname+location.search===path)return route();history[replace?"replaceState":"pushState"](null,"",path);route()}
async function checkoutRoute(){
  home();seo({title:"إتمام الطلب | yala-eg",path:"/checkout",noindex:true});
  try{await ensure(Object.keys(cart))}catch(x){}
  if(curPath()!=="/checkout")return;
  if(!Object.keys(cart).length){history.replaceState(null,"","/");toast("السلة فاضية");return}
  openD("co")}
function route(keep){
  const[a,b]=location.pathname.split("/").filter(Boolean);
  if(a==="track"){history.replaceState(null,"","/orders"+location.search);return route(keep)}
  closeAll(true);closeModal();clearTimeout(prod.t);
  ({"":home,product:()=>prod(b),store:()=>storeV(b),fav:favV,about:aboutV,contact:contactV,orders:trackV,special:specialV,account:accountV,checkout:checkoutRoute}[a||""]||nf)();
  if(keep!==true)scrollTo(0,0);const k=!a||a==="product"||a==="store"?"/":"/"+a;
  document.querySelectorAll("#nav a").forEach(x=>x.classList.toggle("on",x.getAttribute("href")===k))}
addEventListener("popstate",()=>route());
document.addEventListener("click",ev=>{
  if(ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  const a=ev.target.closest("a[href]");if(!a||a.target==="_blank"||a.hasAttribute("download"))return;
  const h=a.getAttribute("href");
  if(!/^\/(product\/\d+|store\/\d+|fav|about|contact|orders|special|account|checkout)?(\?.*)?$/.test(h))return;
  ev.preventDefault();closeAll(true);go(h)});

/* ===== نافذة المنتج (الضغط على صورة أي منتج) ===== */
async function pmProd(id){
  const p0=find(id);if(!p0)return false;
  const body=p=>`<div class="pmi">${im(p,900)}</div><div class="pmt"><h2>${e(p.name)}</h2><div class="pr big">${pr(p)}</div>${rtg(p)}<p class="mu">${p.mid?`<a href="/store/${e(p.mid)}">🏪 ${e(p.seller)}</a>`:"🏪 "+e(p.seller)}</p><p class="pmd">${p.full?e(p.desc||"مفيش وصف للمنتج ده."):"⏳ جاري تحميل الوصف…"}</p><div class="row"><button class="btn p" data-add="${e(p.id)}"${out(p)||closedS(p)?' disabled style="opacity:.45;cursor:not-allowed"':""}>${out(p)?"نفد المخزون":closedS(p)?"المتجر مغلق حالياً":"أضف للسلة 🛒"}</button><a class="btn s" href="/product/${e(p.id)}">كل التفاصيل</a></div></div>`;
  const d=modal(body(p0),"pmprod");d.dataset.pid=String(id);
  if(!p0.full){
    try{const r=await sb.from("products").select(COLS).eq("id",id).maybeSingle();
      if(r.data){const m=window.mapRow(r.data);m.full=true;const old=find(id);if(old){m.sold=old.sold;m.rAvg=old.rAvg;m.rCnt=old.rCnt}
        const i=P.findIndex(x=>String(x.id)===String(id));if(i>=0)P[i]=m;else P.push(m);
        const cur=document.getElementById("pm");
        if(cur&&cur.dataset.pid===String(id))cur.querySelector(".pmb").innerHTML='<button type="button" class="pmx" data-pmx aria-label="إغلاق">✕</button>'+body(m)}}catch(x){}}
  clearTimeout(pmProd.t);pmProd.t=setTimeout(()=>{const cur=document.getElementById("pm"),q=find(id);if(cur&&cur.dataset.pid===String(id)&&q)dwell(q)},3000);
  return true}
document.addEventListener("click",ev=>{
  if(ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  const a=ev.target.closest(".pc>a:first-child");if(!a)return;
  const m=/^\/product\/(\d+)$/.exec(a.getAttribute("href")||"");if(!m||!find(m[1]))return;
  ev.preventDefault();ev.stopPropagation();pmProd(m[1])},true);
