const {JSDOM}=require("jsdom");const fs=require("fs");const root="/home/claude/work/yala-eg/";
async function run(page){
  let html=fs.readFileSync(root+page,"utf8");
  const mock=`(function(){const q=()=>{const a={select(){return a},eq(){return a},in(){return a},order(){return a},limit(){return a},range(){return a},maybeSingle(){return a},single(){return a},then(r,j){return Promise.resolve({data:[],error:null}).then(r,j)}};return a};
   const c={from:q,rpc:()=>Promise.resolve({data:null,error:null}),auth:{getSession:()=>Promise.resolve({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:()=>Promise.resolve({}),signInWithPassword:()=>Promise.resolve({data:{},error:{message:"x"}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},storage:{from:()=>({})}};
   window.supabase={createClient:()=>c};})();`;
  html=html.replace('<script src="/vendor/supabase.js"></script>',"<script>"+mock+"</script>");
  html=html.replace('<script src="products.js"></script>',"<script>"+fs.readFileSync(root+"products.js","utf8").replace(/<\/script>/g,"<\\/script>")+"</script>");
  html=html.replace('<script src="install.js"></script>',"");
  const errors=[];const dom=new JSDOM(html,{url:"https://yala-eg.vercel.app/"+page,runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.addEventListener("error",e=>errors.push("ERR "+e.message));w.console.error=(...a)=>errors.push("console.error "+a.join(" ").slice(0,200));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.scrollTo=()=>{};}});
  await new Promise(r=>setTimeout(r,500));
  const d=dom.window.document;
  const labelsOk=[...d.querySelectorAll("label[for]")].every(l=>d.getElementById(l.getAttribute("for")));
  const ids=[...d.querySelectorAll("[id]")].map(x=>x.id);const dup=ids.filter((x,i)=>ids.indexOf(x)!==i);
  console.log(page,"errors:",errors.length?errors:"none","| label-for targets exist:",labelsOk,"| duplicate ids:",dup.length?[...new Set(dup)]:"none","| file input present:",!!d.querySelector('input[type=file]'));
}
(async()=>{for(const p of["brand.html","rider.html","admin.html","index.html"])await run(p);process.exit(0)})();
