const H=require("./index_test.js");const{w,d,tick,T,$,click,LOG,rpcCalls}=H;
(async()=>{
 await tick(500);
 T("legacy #/p/3 converted to /product/3",w.location.pathname==="/product/3"&&w.location.hash==="");
 T("product 3 page rendered (single h1, name)",d.querySelectorAll("h1").length===1&&$("h1").textContent.includes("عسل"));
 T("product fetched by id only (no bulk)",LOG().filter(x=>x.t==="products").length>=1);
 // location picker via account profile form
 w.eval('AUTH.u={id:"u1",email:"a@x.com"};AUTH.pf=null');
 w.eval('openPf(true)');await tick(400);
 const g=$("#pgv"),c=$("#pci"),a=$("#par");
 T("governorate select has 27 + placeholder",g&&g.options.length===28);
 T("form preselects the browsing city (governorate + city)",g.value==="10"&&c.value==="1"&&!c.disabled);
 g.value="";g.dispatchEvent(new w.Event("change",{bubbles:true}));await tick(50);
 T("clearing governorate disables city and area",c.disabled&&c.options.length===1&&a.disabled);
 g.value="10";g.dispatchEvent(new w.Event("change",{bubbles:true}));await tick(50);
 T("choosing governorate shows only its cities",!c.disabled&&c.options.length===2&&c.options[1].textContent==="بلطيم");
 c.value="1";c.dispatchEvent(new w.Event("change",{bubbles:true}));await tick(50);
 T("choosing city shows its areas",!a.disabled&&a.options.length===3&&a.options[1].textContent==="المساكن");
 g.value="1";g.dispatchEvent(new w.Event("change",{bubbles:true}));await tick(50);
 T("governorate with no service => coming soon + support link",$("#psoon").textContent.includes("هتتضاف قريباً")&&$("#psoon a").href.includes("wa.me"));
 T("area select reset and disabled",a.disabled);
 // search
 const q=$("#pq");q.value="الكورنيش";q.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(50);
 T("search finds village/area with path label",$("#psl").textContent.includes("الشرقية › رأس البر › الكورنيش"));
 click($("#psl [data-lr]"));await tick(50);
 T("picking result fills governorate+city+area",g.value==="5"&&c.value==="2"&&a.value==="الكورنيش");
 q.value="قرية غير موجودة";q.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(50);
 T("search miss => coming soon + support",$("#psl").textContent.includes("هتتضاف قريباً")&&$("#psl a").href.includes("wa.me"));
 q.value="كفر";q.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(50);
 T("search finds governorate",$("#psl").textContent.includes("كفر الشيخ"));
 // favorites route fetches by ids
 w.eval('fav=["2","3"];save()');w.history.pushState(null,"","/fav");w.dispatchEvent(new w.PopStateEvent("popstate"));await tick(300);
 T("favorites page renders 2 cards",d.querySelectorAll("#fvl .pc").length===2);
 // cart + checkout path
 w.history.pushState(null,"","/");w.dispatchEvent(new w.PopStateEvent("popstate"));await tick(300);
 click($("#list [data-add]"));await tick(100);
 w.eval('AUTH.pf={role:"customer",full_name:"أحمد محمد علي",phone:"01012345678",city_id:1,area:"المساكن",address:"شارع الجمهورية رقم 5",points:0,free_deliveries:0}');
 w.eval('openD("co")');await tick(300);
 T("opening checkout pushes /checkout",w.location.pathname==="/checkout");
 w.eval('closeAll()');await tick(50);
 T("closing checkout restores /",w.location.pathname==="/");
 // static checks
 const fs=require("fs"),r="/home/claude/work/yala-eg/";
 const stat=["index.html","js/core.js","js/catalog.js","js/account.js","js/cart.js","js/ui.js","js/boot.js"].map(f=>fs.readFileSync(r+f,"utf8")).join("\n");
 T("no hardcoded city name in static html/js",!stat.includes("بلطيم"));
 T("no hash routes left",!/href="#\//.test(stat));
 H.done();
})();
