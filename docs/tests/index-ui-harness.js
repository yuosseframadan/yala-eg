const {JSDOM}=require("jsdom");const fs=require("fs");
const root="/home/claude/work/yala-eg/";
const startUrl=process.argv[2]||"https://yala-eg.vercel.app/";
let html=fs.readFileSync(root+"index.html","utf8");
const rd=f=>fs.readFileSync(root+f,"utf8").replace(/<\/script>/g,"<\\/script>");
const mk=n=>{const arr=[];for(let i=1;i<=n;i++)arr.push({id:i,name:i===3?"عسل أبيض":"منتج "+i,price:10+i,old_price:i===2?50:null,stock:i===25?0:20,cat:i%2?"ملابس":"أجهزة",seller:"محل أ",merchant_name:"محل أ",image_url:"https://x/img"+i+".jpg",extra_images:[],desc:"وصف منتج "+i,offer_end:i===2?new Date(Date.now()+864e5).toISOString():null,merchant_id:1,merchant_phone:"01012345678",created_at:new Date().toISOString(),city_id:1,m_open:true,m_plan:"p1",sold:i===1?5:0,r_avg:i===1?4.5:null,r_cnt:i===1?3:0});return arr};
const mock=`(function(){
 const PROD=${JSON.stringify(mk(25))};
 const CITIES=[{id:1,name:"بلطيم",areas:["المساكن","الشرق"],ship_base:20,ship_extra:10,ship_window:30,sp_base:20,sp_extra:15,sort:1,is_active:true,governorate_id:10},{id:2,name:"رأس البر",areas:["الكورنيش","وسط البلد"],ship_base:25,ship_extra:12,ship_window:30,sp_base:22,sp_extra:16,sort:2,is_active:true,governorate_id:5}];
 const GOV=[{id:1,name:"القاهرة",sort:1},{id:5,name:"الشرقية",sort:5},{id:10,name:"كفر الشيخ",sort:10}];
 for(let i=2;i<=27;i++){if(![5,10].includes(i)&&!GOV.find(g=>g.id===i))GOV.push({id:i,name:"محافظة "+i,sort:i})}
 const LOG=[];window.__LOG=LOG;window.__PROD=PROD;
 const nz=x=>String(x==null?"":x).toLowerCase().replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
 function listP(a){let r=PROD.filter(p=>(!a.p_ids||a.p_ids.includes(p.id))&&(!a.p_mid||p.merchant_id===a.p_mid)&&(!a.p_cat||p.cat===a.p_cat));
  if(a.p_q){const ts=nz(a.p_q).split(" ").filter(Boolean);r=r.filter(p=>ts.every(t=>nz(p.name+" "+p.merchant_name+" "+p.cat).includes(t)))}
  if(a.p_sort==="offers")r=r.filter(p=>p.offer_end);if(a.p_sort==="best")r=r.filter(p=>p.sold>0);if(a.p_sort==="new")r=r.slice();
  r=[...r].sort((x,y)=>(x.stock<=0)-(y.stock<=0)||y.id-x.id);
  const off=a.p_offset||0,lim=a.p_limit||11;return r.slice(off,off+lim)}
 const rpcH={
  list_products:a=>listP(a),
  home_sections:a=>({offers:listP({p_sort:"offers",p_limit:6}),best:listP({p_sort:"best",p_limit:6}),new:listP({p_sort:"new",p_limit:6})}),
  store_cats:()=>[{cat:"ملابس",cnt:13},{cat:"أجهزة",cnt:12}],
  suggest_terms:()=>["عسل أبيض","منتج 1","ملابس","أجهزة","محل أ"],
  platform_status:()=>({open:true,now:"12:00",manual_on:true,in_hours:true,from:"00:00",to:"00:00"}),
  my_profile:()=>null,save_push:()=>null};
 function q(t){let op="select",f=[],lim=null,single=false;
  const api={select(){return api},eq(c,v){f.push(r=>String(r[c])===String(v));return api},in(c,a){f.push(r=>a.includes(r[c]));return api},order(){return api},limit(n){lim=n;return api},range(){return api},maybeSingle(){single=true;return api},single(){single=true;return api},neq(){return api},gt(){return api},gte(){return api},lte(){return api},or(){return api},is(){return api},
   then(res,rej){return Promise.resolve(run()).then(res,rej)}};
  function run(){LOG.push({t});let rows=[];
   if(t==="products")rows=PROD.filter(r=>f.every(x=>x(r)));
   else if(t==="cities")rows=CITIES.filter(r=>f.every(x=>x(r)));
   else if(t==="governorates")rows=GOV;
   else if(t==="product_stats")rows=[{product_id:1,sold:5,r_avg:4.5,r_cnt:3}].filter(r=>f.every(x=>x(r)));
   else if(t==="settings")rows=[];
   if(lim!=null)rows=rows.slice(0,lim);
   return{data:single?(rows[0]||null):rows,error:null}}
  return api}
 const client={from:q,rpc(n,a){LOG.push({rpc:n,a});const h=rpcH[n];return Promise.resolve({data:h?h(a||{}):null,error:null})},
  auth:{getSession:()=>Promise.resolve({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:()=>Promise.resolve({}),signInWithOAuth:()=>Promise.resolve({})},
  channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
 window.supabase={createClient:()=>client};
 // IntersectionObserver يدوي
 window.__io=[];window.IntersectionObserver=class{constructor(cb){this.cb=cb;window.__io.push(this)}observe(el){this.el=el}disconnect(){this.el=null}unobserve(){}};
 window.fetch=async()=>({ok:true,json:async()=>({})});window.confirm=()=>true;
})();`;
html=html.replace('<script src="/vendor/supabase.js"></script>',"<script>"+mock+"</script>");
html=html.replace('<script src="products.js"></script>',"<script>"+rd("products.js")+"</script>");
for(const n of["core","catalog","account","cart","ui","boot"])html=html.replace(`<script src="js/${n}.js"></script>`,"<script>"+rd("js/"+n+".js")+"</script>");
html=html.replace('<script src="install.js"></script>',"");
const errors=[];
const dom=new JSDOM(html,{url:startUrl,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.addEventListener("error",e=>errors.push("ERR "+e.message));w.console.error=(...a)=>errors.push("console.error "+a.join(" ").slice(0,200));w.scrollTo=()=>{};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.matchMedia=w.matchMedia||(()=>({matches:false,addListener(){},addEventListener(){}}));}});
const w=dom.window,d=w.document;
const tick=(ms=40)=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const T=(n,c)=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n)}};
const $=s=>d.querySelector(s);const click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true,cancelable:true,button:0}));
const LOG=()=>w.__LOG;
const rpcCalls=n=>LOG().filter(x=>x.rpc===n);
module.exports={w,d,tick,T,$,click,LOG,rpcCalls,errors,done:()=>{console.log(`\n${pass} passed, ${fail} failed`);if(errors.length)console.log(errors.slice(0,8));process.exit(fail||errors.length?1:0)}};
