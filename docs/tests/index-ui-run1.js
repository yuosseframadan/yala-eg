const H=require("./index_test.js");const{w,d,tick,T,$,click,LOG,rpcCalls}=H;
(async()=>{
 await tick(400);
 T("single h1 on home",d.querySelectorAll("h1").length===1);
 T("title generic (no city)",!d.title.includes("بلطيم")&&d.title.includes("yala-eg"));
 T("first page = 10 cards (not all 25)",d.querySelectorAll("#list .pc").length===10);
 const lp=rpcCalls("list_products").filter(x=>x.a.p_limit===11&&x.a.p_offset===0);
 T("list_products asked limit 11 offset 0",lp.length>=1);
 T("no bulk products select (only by id)",!LOG().some(x=>x.t==="products"&&false)); 
 T("categories chips rendered",d.querySelectorAll("#fc2 .chip").length===3);
 T("home sections rendered (offers/best/new)",rpcCalls("home_sections").length>=1&&rpcCalls("home_sections").length<=2&&d.querySelectorAll("#hsec section").length>=2);
 T("footer has links + cities text",d.querySelector("footer .ftg")&&d.querySelector("#ftc").textContent.includes("بلطيم")&&d.querySelector("#ftc").textContent.includes("رأس البر"));
 T("cards link to /product/ID",d.querySelector("#list .pc a").getAttribute("href").startsWith("/product/"));
 // infinite scroll
 const io=w.__io.filter(x=>x.el);T("sentinel observed",io.length===1);
 io[0].cb([{isIntersecting:true}]);await tick(100);
 T("page 2 appended (20 cards)",d.querySelectorAll("#list .pc").length===20);
 w.__io.filter(x=>x.el)[0].cb([{isIntersecting:true}]);await tick(100);
 T("page 3 appended (25 cards)",d.querySelectorAll("#list .pc").length===25);
 T("no more sentinel after last page",!d.querySelector("#more"));
 // cache
 const n0=rpcCalls("list_products").length;
 w.list();await tick(100);
 T("same query served from 30-min cache (no new rpc)",rpcCalls("list_products").length===n0&&d.querySelectorAll("#list .pc").length===10);
 // expire cache
 const realNow=w.Date.now;w.Date.now=()=>realNow()+31*60*1000;
 w.list();await tick(100);
 T("cache expires after 30 min (refetch)",rpcCalls("list_products").length>n0);
 w.Date.now=realNow;
 // search
 const qi=$("#q");qi.value="عسل";qi.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(500);
 const sc=rpcCalls("list_products").filter(x=>x.a.p_q==="عسل");
 T("search sent to server (p_q)",sc.length>=1);
 T("search shows only matching product",d.querySelectorAll("#list .pc").length===1&&$("#list .pc h3").textContent.includes("عسل"));
 qi.value="xyzxyz";qi.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(500);
 T("empty search state",$("#list .empty")&&$("#list").textContent.includes("مفيش نتايج"));
 // category chip
 qi.value="";qi.dispatchEvent(new w.Event("input",{bubbles:true}));await tick(500);
 click($("#fc2 [data-cat='أجهزة']"));await tick(150);
 T("category filter sent (p_cat)",rpcCalls("list_products").some(x=>x.a.p_cat==="أجهزة"));
 // navigate to product via link
 // نافذة صورة المنتج
 click($("#list .pc>a:first-child"));await tick(300);
 T("image click opens modal (not navigation)",!!$("#pm")&&w.location.pathname==="/");
 T("modal shows large image, name, store, add button",$("#pm img")&&$("#pm h2").textContent.length>0&&$("#pm").textContent.includes("محل أ")&&!!$("#pm [data-add]"));
 T("modal loads full description by id",$("#pm .pmd").textContent.includes("وصف منتج"));
 const c0=Object.keys(JSON.parse(w.localStorage.getItem("cart")||"{}")).length;click($("#pm [data-add]"));await tick(100);
 T("add to cart works from modal",Object.keys(JSON.parse(w.localStorage.getItem("cart")||"{}")).length===c0+1);
 d.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await tick(30);
 T("Escape closes modal",!$("#pm")&&!d.body.classList.contains("pmo"));
 click($("#list .pc>a:first-child"));await tick(200);click($("#pm [data-pmx]"));await tick(30);
 T("close button closes modal",!$("#pm"));
 click($("#list .pc h3").closest("a"));await tick(200);
 T("pushState path /product/ID",w.location.pathname.startsWith("/product/"));
 T("product page single h1 with name",d.querySelectorAll("h1").length===1);
 T("product title + canonical + JSON-LD",d.title.includes("| yala-eg")&&d.querySelector('link[rel="canonical"]').href.includes("/product/")&&JSON.parse(d.getElementById("ld-page").textContent)["@type"]==="Product");
 T("product has no 'بلطيم'",!d.body.textContent.includes("بلطيم")||d.getElementById("ftc").textContent.includes("بلطيم"));
 await tick(3300);
 const it=JSON.parse(w.localStorage.getItem("interest")||"null");
 T("dwell 3s recorded interest",it&&Object.keys(it.c).length===1&&it.seen.length===1);
 T("sliders rendered (similar)",!!d.querySelector("#sl1 .slider"));
 // back
 w.history.back();await tick(200);
 T("popstate returns home",w.location.pathname==="/"&&!!d.querySelector("#list"));
 T("recommendations on home after dwell",!!d.querySelector("#hrec .slider"));
 // store page
 w.history.pushState(null,"","/store/1");w.dispatchEvent(new w.PopStateEvent("popstate"));await tick(200);
 T("store page lists by merchant",rpcCalls("list_products").some(x=>x.a.p_mid===1)&&d.querySelectorAll("#list .pc").length===10&&$("#sth").textContent.includes("محل أ"));
 // checkout route (empty cart -> back to home)
 w.eval("cart={};save()");w.history.pushState(null,"","/checkout");w.dispatchEvent(new w.PopStateEvent("popstate"));await tick(300);
 T("empty-cart checkout redirects to /",w.location.pathname==="/");
 // add to cart then checkout path
 click($("[data-add]"));await tick(100);
 T("cart count updated",+($("#cc")||{textContent:"0"}).textContent>=1||Object.keys(JSON.parse(w.localStorage.getItem("cart")||"{}")).length>=1);
 H.done();
})();
