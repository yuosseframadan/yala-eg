const {JSDOM}=require("jsdom");const fs=require("fs");
const root="/home/claude/work/yala-eg/";
let html=fs.readFileSync(root+"admin.html","utf8");
const productsJs=fs.readFileSync(root+"products.js","utf8");
const now=Date.now(),future=new Date(now+10*864e5).toISOString(),iso=new Date(now-3600e3).toISOString();
const seed=()=>({
 governorates:[{id:5,name:"الشرقية",sort:5},{id:10,name:"كفر الشيخ",sort:10}],
 cities:[{id:1,governorate_id:10,name:"بلطيم",areas:["المساكن","الشرق"],ship_base:20,ship_extra:10,ship_window:30,sp_base:20,sp_extra:15,sort:1,is_active:true},{id:2,governorate_id:null,name:"رأس البر",areas:["الكورنيش"],ship_base:25,ship_extra:12,ship_window:30,sp_base:22,sp_extra:16,sort:2,is_active:true}],
 merchants:[{id:1,name:"محل أ",phone:"01012345678",address:"شارع النصر رقم 5",plan:"p1",plan_end:future,is_active:true,city_id:1,user_id:"u1",email:"a@x.com",owner_name:"س",created_at:iso},{id:2,name:"محل ب",phone:"01112345678",address:"شارع البحر رقم 9",plan:"p2",plan_end:future,is_active:true,city_id:2,user_id:"u2",email:"b@x.com",created_at:iso}],
 products:[{id:1,name:"منتج 1",price:10,stock:3,merchant_id:1,merchant_name:"محل أ",cat:"x",image_url:"https://x.supabase.co/storage/v1/object/public/products/1/used.jpg"},{id:2,name:"منتج 2",price:20,stock:3,merchant_id:2,merchant_name:"محل ب",cat:"x"}],
 shop_order_items:[
  {id:1,order_id:1,product_id:1,merchant_id:1,name:"منتج 1",price:10,qty:5,delivered:true,cancelled:false,delivered_at:iso},
  {id:2,order_id:1,product_id:2,merchant_id:2,name:"منتج 2",price:20,qty:3,delivered:true,cancelled:false,delivered_at:iso},
  {id:3,order_id:2,product_id:1,merchant_id:1,name:"منتج 1",price:10,qty:2,delivered:true,cancelled:false,delivered_at:iso},
  {id:4,order_id:2,product_id:2,merchant_id:2,name:"منتج 2",price:20,qty:1,delivered:false,cancelled:false}],
 shop_orders:[],shop_payments:[],rider_payments:[],rider_reviews:[],broadcasts:[],push_subs:[],admin_alerts:[],
 riders:[{id:1,name:"طيار",phone:"01055554444",email:"r@x.com",is_active:true,city_id:1,merchant_id:null,user_id:"ru"}],
 settings:[{key:"hours",value:{on:true,from:"10:00",to:"00:00"}},{key:"rules",value:{expire_hours:12,rider_cap:450,max_qty:20,max_pending:5,max_order:600,free_min:250,max_active_orders:3,max_active_value:1500,place_per_min:4,require_otp:1}}],
 plan_requests:[{id:1,merchant_id:1,plan:"p3",status:"pending",created_at:iso},{id:2,merchant_id:2,plan:"p4",status:"approved",created_at:iso}],
 storage_trash:[{id:1,bucket:"products",path:"1/used.jpg"},{id:2,bucket:"products",path:"1/old.jpg"}]
});
function mockCode(){return `(function(){
 const DB=${JSON.stringify(seed())};const LOG=[];window.__DB=DB;window.__LOG=LOG;window.__FAIL={};
 function q(t){let op="select",f=[],pl=null,o={},ord=null,lim=null,rg=null,ret=false;
  const api={select(c,opts){if(op==="select")o=opts||{};else ret=true;return api},insert(x){op="insert";pl=x;return api},update(x){op="update";pl=x;return api},upsert(x){op="upsert";pl=x;return api},delete(){op="delete";return api},
   eq(c,v){f.push(r=>r[c]===v);return api},in(c,a){f.push(r=>a.includes(r[c]));return api},order(c,opt){ord=[c,opt];return api},limit(n){lim=n;return api},range(a,b){rg=[a,b];return api},maybeSingle(){api._single=true;return api},single(){api._single=true;return api},
   then(res,rej){return Promise.resolve(run()).then(res,rej)}};
  function run(){
   if(window.__FAIL[t]&&(op!=="select"||window.__FAIL[t].reads))return{data:null,error:{message:window.__FAIL[t].msg}};
   DB[t]=DB[t]||[];let rows=DB[t].filter(r=>f.every(x=>x(r)));
   if(op==="select"){LOG.push({t,op});if(o.head)return{data:null,count:rows.length,error:null};
     if(ord){const[c,p]=ord;rows=[...rows].sort((a,b)=>(a[c]>b[c]?1:a[c]<b[c]?-1:0)*(p&&p.ascending===false?-1:1))}
     if(rg)rows=rows.slice(rg[0],rg[1]+1);if(lim!=null)rows=rows.slice(0,lim);
     return{data:api._single?(rows[0]||null):rows,error:null}}
   if(op==="insert"){const arr=Array.isArray(pl)?pl:[pl];const out=arr.map(x=>{const r={id:(DB[t].reduce((m,y)=>Math.max(m,y.id||0),0))+1,...x};DB[t].push(r);return r});LOG.push({t,op,pl});return{data:ret?out:null,error:null}}
   if(op==="update"){rows.forEach(r=>Object.assign(r,pl));LOG.push({t,op,pl,n:rows.length});return{data:ret?rows:null,error:null}}
   if(op==="upsert"){const arr=Array.isArray(pl)?pl:[pl];arr.forEach(x=>{const k=t==="settings"?"key":"id";const e=DB[t].find(r=>r[k]===x[k]);e?Object.assign(e,x):DB[t].push({...x})});LOG.push({t,op,pl});return{data:null,error:null}}
   if(op==="delete"){DB[t]=DB[t].filter(r=>!f.every(x=>x(r)));LOG.push({t,op,n:rows.length});return{data:null,error:null}}}
  return api}
 const rpcH={is_admin:()=>true,platform_status:()=>({open:true,now:"12:00",manual_on:true,in_hours:true}),admin_reviews:()=>({riders:{},shops:{},recent:[]}),admin_rider_accounts:()=>[],admin_users:()=>({rows:[],total:0,page:1,size:20}),
  admin_resolve_upgrade:a=>{const r=DB.plan_requests.find(x=>x.id===a.p_id);r.status=a.p_ok?"approved":"rejected";if(a.p_ok)DB.merchants.find(m=>m.id===r.merchant_id).plan=r.plan;return null}};
 const client={from:q,rpc(n,a){LOG.push({rpc:n,a});if(window.__FAIL["rpc:"+n])return Promise.resolve({data:null,error:{message:window.__FAIL["rpc:"+n]}});const h=rpcH[n];return Promise.resolve({data:h?h(a||{}):null,error:null})},
  auth:{getSession:()=>Promise.resolve({data:{session:{access_token:"tok",user:{id:"admin",email:"admin@x.com"}}}}),signOut:()=>Promise.resolve({}),signInWithPassword:()=>Promise.resolve({data:{user:{}}})},
  storage:{from:b=>({remove:p=>{LOG.push({rm:b,p});if(window.__FAIL.storage)return Promise.resolve({data:null,error:{message:"x"}});return Promise.resolve({data:p.map(n=>({name:n})),error:null})}})}};
 window.supabase={createClient:()=>client};
 window.fetch=async(u,o)=>{LOG.push({fetch:u,body:o&&o.body});return{ok:true,status:200,json:async()=>({ok:true})}};
 window.confirm=()=>true;window.__SUPA=client;
})();`}
html=html.replace(/<script src="\/vendor\/supabase.js"><\/script>/,"<script>"+mockCode()+"</script>");
html=html.replace('<script src="products.js"></script>',"<script>"+productsJs.replace(/<\/script>/g,"<\\/script>")+"</script>");
html=html.replace('<script src="install.js"></script>',"");
html=html.replace('<link href="https://fonts.googleapis.com','<link data-x href="https://fonts.googleapis.com');
const errors=[];
const dom=new JSDOM(html,{url:"https://yala-eg.vercel.app/admin.html",runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.addEventListener("error",e=>errors.push("ERR "+e.message));w.console.error=(...a)=>errors.push("console.error "+a.join(" "));w.scrollTo=()=>{};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
const w=dom.window,d=w.document;
const tick=(ms=30)=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const T=(n,c)=>{if(c){pass++;console.log("PASS",n)}else{fail++;console.log("FAIL",n)}};
const $=id=>d.getElementById(id);
const click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true,cancelable:true}));
const dlgEl=()=>[...d.querySelectorAll("div")].filter(x=>x.style.cssText.includes("z-index: 50")||x.style.cssText.includes("z-index:50")).pop();
const msgTxt=()=>$("m").textContent;
const GVok=()=>w.eval("GV.length")===2;
(async()=>{
 await tick(200);
 T("panel shown after admin check",!$("panel").hidden);
 T("cities table renders 2 cities",$("ct_box").querySelectorAll("tbody tr").length===2);
 T("s_city select filled with 2 cities",$("s_city").options.length===2&&$("r_city").options.length===2);
 T("upgrade card shows pending request",$("upg").textContent.includes("طلبات ترقية")&&$("upg").querySelectorAll("[data-up]").length===2);
 T("pending alerts include upgrade",$("pend").textContent.includes("طلب ترقية"));
 T("hours fields from settings",$("hr_on").checked&&$("hr_f").value==="10:00"&&$("hr_t").value==="00:00");
 T("hours status line shown",$("hr_st").textContent.includes("مفتوحة"));
 T("cities table shows governorate and warns when missing",$("ct_box").textContent.includes("كفر الشيخ")&&$("ct_box").textContent.includes("اختار المحافظة"));
 T("governorates loaded for dialog",GVok());
 T("sellers table shows city name",$("stb").textContent.includes("رأس البر")&&$("stb").textContent.includes("بلطيم"));
 T("riders table shows city",$("rtb").textContent.includes("بلطيم"));
 T("no OTP checkbox",!$("ru_otp"));
 T("old areas card gone",!$("ar_list"));
 // top lists
 click(d.querySelector('#tabs [data-t="acc"]'));await tick();
 const acc=$("acc").textContent;
 T("top products card",acc.includes("أكثر 10 منتجات")&&acc.includes("منتج 1"));
 const rows=[...$("acc").querySelectorAll(".card")].find(c=>c.textContent.includes("أكثر 10 منتجات")).querySelectorAll("tbody tr");
 T("top products sorted by qty (منتج 1: 7 first)",rows[0].textContent.includes("منتج 1")&&rows[0].textContent.includes("7")&&rows.length===2);
 const st=[...$("acc").querySelectorAll(".card")].find(c=>c.textContent.includes("أكثر 5 متاجر")).querySelectorAll("tbody tr");
 T("top stores sorted by value (محل ب 60 > محل أ 70?)",st.length===2&&st[0].textContent.includes("محل أ")&&st[0].textContent.includes("70"));
 T("undelivered item excluded",!rows[1].textContent.includes("80")&&rows[1].textContent.includes("60"));
 // cleanTrash
 const L=w.__LOG,DB=w.__DB;
 T("trash: only unused file removed",L.filter(x=>x.rm).length===1&&L.find(x=>x.rm).p.length===1&&L.find(x=>x.rm).p[0]==="1/old.jpg");
 T("trash: rows cleared",DB.storage_trash.length===0);
 // city add: validation
 click($("ct_add"));await tick();let D=dlgEl();
 D.querySelector("#e_cn").value="مدينة جديدة";D.querySelector("#e_ca").value="   ";click(D.querySelector("[data-ok]"));await tick(50);
 T("city add requires governorate first",msgTxt().includes("اختار المحافظة")&&!!dlgEl());
 D.querySelector("#e_gv").value="5";await tick(900);click(D.querySelector("[data-ok]"));await tick(50);
 T("city add rejects empty areas, dialog stays",msgTxt().includes("منطقة واحدة")&&!!dlgEl());
 D.querySelector("#e_ca").value="أ\nب\nأ";D.querySelector("#e_sb").value="999";await tick(900);click(D.querySelector("[data-ok]"));await tick(50);
 T("city add rejects out-of-range price",msgTxt().includes("رقم غلط")&&!!dlgEl());
 D.querySelector("#e_sb").value="30";await tick(900);click(D.querySelector("[data-ok]"));await tick(100);
 const ins=L.find(x=>x.t==="cities"&&x.op==="insert");
 T("city insert payload ok (dedup areas, numbers, governorate)",ins&&ins.pl.governorate_id===5&&ins.pl.name==="مدينة جديدة"&&JSON.stringify(ins.pl.areas)==='["أ","ب"]'&&ins.pl.ship_base===30&&ins.pl.ship_window===30&&ins.pl.sort===3);
 T("dialog closed after save",!dlgEl());
 await tick(900);
 T("cities reloaded (3 rows)",$("ct_box").querySelectorAll("tbody tr").length===3);
 // city edit: removing area asks confirm; deactivate last active blocked
 w.__DB.cities.forEach(c=>{if(c.id!==1)c.is_active=false});click($("rf5")||$("ct_add")); // keep
 await tick(100);
 click($("ct_box").querySelector('[data-ct="1"]'));await tick();D=dlgEl();
 D.querySelector("#e_ac").checked=false;click(D.querySelector("[data-ok]"));await tick(100);
 T("cannot deactivate the only active city",msgTxt().includes("مدينة واحدة شغالة")&&!!dlgEl());
 click(D.querySelector("[data-x]"));await tick();
 // merchant edit
 click(d.querySelector('#stb [data-a="med"][data-id="1"]'));await tick();D=dlgEl();
 T("merchant dialog prefilled",D.querySelector("#e_n").value==="محل أ"&&D.querySelector("#e_p").value==="01012345678"&&D.querySelector("#e_pl").value==="p1");
 D.querySelector("#e_p").value="12345";click(D.querySelector("[data-ok]"));await tick(100);
 T("merchant bad phone rejected",msgTxt().includes("11 رقم")&&!!dlgEl());
 D.querySelector("#e_p").value="01099998888";D.querySelector("#e_a").value="قصير";await tick(900);click(D.querySelector("[data-ok]"));await tick(100);
 T("merchant short address rejected",msgTxt().includes("بالتفصيل")&&!!dlgEl());
 D.querySelector("#e_a").value="شارع الجمهورية رقم 10";D.querySelector("#e_pl").value="p3";D.querySelector("#e_ac").checked=false;await tick(900);click(D.querySelector("[data-ok]"));await tick(100);
 const mu=L.filter(x=>x.t==="merchants"&&x.op==="update").pop();
 T("merchant update payload",mu&&mu.pl.phone==="01099998888"&&mu.pl.plan==="p3"&&mu.pl.is_active===false&&mu.pl.address==="شارع الجمهورية رقم 10"&&mu.pl.city_id===1&&mu.n===1);
 await tick(900);
 // rider edit
 click(d.querySelector('#rtb [data-a="re"]'));await tick();D=dlgEl();
 D.querySelector("#e_n").value="طيار جديد";D.querySelector("#e_m").value="2";D.querySelector("#e_c").value="1";click(D.querySelector("[data-ok]"));await tick(100);
 const ru=L.filter(x=>x.t==="riders"&&x.op==="update").pop();
 T("rider update payload",ru&&ru.pl.name==="طيار جديد"&&ru.pl.merchant_id===2&&ru.pl.is_active===true&&ru.pl.phone==="01055554444");
 await tick(900);
 // upgrade approve via card and via alert box
 click($("upg").querySelector('[data-up="1"][data-ok="1"]'));await tick(100);
 const rp=L.find(x=>x.rpc==="admin_resolve_upgrade");
 T("approve calls RPC",rp&&rp.a.p_id===1&&rp.a.p_ok===true);
 await tick(900);
 T("after approve card shows approved + no pending alert",!$("pend").textContent.includes("طلب ترقية")&&$("upg").textContent.includes("اتقبل"));
 // hours save
 $("hr_f").value="09:30";$("hr_t").value="23:00";$("hr_on").checked=false;click($("hr_sv"));await tick(100);
 const hs=L.filter(x=>x.t==="settings"&&x.op==="upsert"&&x.pl.key==="hours").pop();
 T("hours saved",hs&&hs.pl.value.on===false&&hs.pl.value.from==="09:30"&&hs.pl.value.to==="23:00");
 $("hr_f").value="";click($("hr_sv"));await tick(50);
 T("hours rejects empty time",msgTxt().includes("الوقت"));
 w.__DB.cities.forEach(c=>c.is_active=true);click($("rf5"));await tick(900);
 // create seller with city via edge
 $("s_brand").value="محل ج";$("s_email").value="c@x.com";$("s_phone").value="01233334444";$("s_addr").value="شارع السلام رقم 3";$("s_pw").value="password1";$("s_city").value="2";
 $("sf").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));await tick(100);
 const fe=L.filter(x=>x.fetch&&x.fetch.includes("create-user")).pop();const fb=fe&&JSON.parse(fe.body);
 T("create seller sends city_id",fb&&fb.role==="merchant"&&fb.city_id===2&&fb.address==="شارع السلام رقم 3");
 $("r_name").value="طيار ج";$("r_phone").value="01544445555";$("r_email").value="d@x.com";$("r_pw").value="password2";$("r_city").value="1";
 $("rf").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));await tick(100);
 const fr=L.filter(x=>x.fetch&&x.fetch.includes("create-user")).pop();const rb=fr&&JSON.parse(fr.body);
 T("create rider sends city_id",rb&&rb.role==="rider"&&rb.city_id===1);
 // rules save: no otp / ship keys
 await tick(900);click($("rl_sv"));await tick(100);
 const rs=L.filter(x=>x.t==="settings"&&x.op==="upsert"&&x.pl.key==="rules").pop();
 T("rules save: only rules key, no otp/ship",rs&&!("require_otp" in rs.pl.value)&&rs.pl.value.free_min===250&&rs.pl.value.max_order===600);
 T("no ship/ship_special writes",!L.some(x=>x.t==="settings"&&x.op==="upsert"&&(x.pl.key==="ship"||x.pl.key==="ship_special"||Array.isArray(x.pl))));
 // cleanTrash must not run when load had an error
 const before=L.filter(x=>x.rm).length;w.__DB.storage_trash.push({id:9,bucket:"products",path:"9/z.jpg"});
 w.__FAIL.products={msg:"boom",reads:true};
 // new trash run is gated by trashDone (once per session) -> verify no extra removals
 click($("rf5"));await tick(200);
 T("trash cleanup runs once per session",L.filter(x=>x.rm).length===before);
 const sb0=$("sndb").textContent;click($("sndb"));await tick(50);
 T("admin sound toggle persists",w.localStorage.getItem("admSnd")==="0"&&$("sndb").textContent!==sb0);
 const pr1=w.eval('confirmMoney("تأكيد",[["الطيار","س"],["المبلغ","3"]],"تأكيد الاستلام")');await tick(30);
 T("confirm modal: OK disabled until reviewed",$("cm_ok")&&$("cm_ok").disabled&&$("cm_chk"));
 $("cm_chk").checked=true;$("cm_chk").dispatchEvent(new w.Event("change",{bubbles:true}));click($("cm_ok"));
 T("confirm modal resolves true after tick + OK",(await pr1)===true&&!$("cm_ok"));
 const pr2=w.eval('confirmMoney("x",[["a","b"]],"ok")');await tick(30);click($("cm_x"));
 T("confirm modal cancel resolves false",(await pr2)===false&&!$("cm_ok"));
 const srcAdmin=require("fs").readFileSync(root+"admin.html","utf8");
 T("collect/payout/advance all pass through confirmMoney then RPC",["admin_rider_collect","admin_rider_payout","admin_rider_advance"].every(n=>{const i=srcAdmin.indexOf('rpc("'+n+'"');return i>0&&srcAdmin.lastIndexOf("await confirmMoney(",i)>srcAdmin.lastIndexOf("box.onclick=",i)}));
 T("no direct rider_payments insert left",!srcAdmin.includes('from("rider_payments").insert'));
 T("no JS errors during run",errors.length===0);
 if(errors.length)console.log(errors.slice(0,8));
 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})();
