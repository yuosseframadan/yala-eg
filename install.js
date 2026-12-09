// شاشة تثبيت التطبيق (PWA): عربي بس، تصميم هادي، وبتفتكر لو العميل قال "لاحقاً".
(function () {
  var KEY = "yala_installed", DK = "yala_inst_later", WAIT = 3 * 864e5;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) { ls(KEY, "1"); return; }
  if (ls(KEY) === "1") return;
  var later = +ls(DK) || 0; if (later && Date.now() - later < WAIT) return;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var dp = null, bar = null;
  var css = document.createElement("style");
  css.textContent =
    "#yinst{position:fixed;inset-inline:0;bottom:0;z-index:70;display:flex;justify-content:center;padding:0 10px calc(10px + env(safe-area-inset-bottom,0px));pointer-events:none;font-family:'Cairo',Tahoma,Arial,sans-serif;direction:rtl}" +
    "#yinst .c{pointer-events:auto;width:100%;max-width:520px;background:#161616;border:1px solid #2a2a2a;border-top:3px solid #ff7a00;border-radius:18px;padding:14px;color:#f5f5f5;box-shadow:0 -8px 30px rgba(0,0,0,.55)}" +
    "#yinst .h{display:flex;align-items:center;gap:12px}#yinst img{width:46px;height:46px;border-radius:12px;flex:none;background:#0b0b0b}" +
    "#yinst .t{flex:1;min-width:0}#yinst .t b{display:block;font-size:16px;line-height:1.4}#yinst .t span{display:block;font-size:13px;color:#a8a8a8;line-height:1.5;margin-top:2px}" +
    "#yinst .a{display:flex;gap:8px;margin-top:12px}#yinst button{font:700 15px 'Cairo',Tahoma,sans-serif;border-radius:12px;padding:10px 14px;cursor:pointer;min-height:44px}" +
    "#yinst .go{flex:1;background:#ff7a00;color:#111;border:2px solid #ff7a00}#yinst .lt{background:none;color:#cfcfcf;border:1px solid #2a2a2a}" +
    "#yinst .st{background:#101010;border:1px solid #2a2a2a;border-radius:12px;padding:10px 14px;margin-top:12px;font-size:14px;color:#cfcfcf;max-height:50vh;overflow:auto;line-height:1.8}" +
    "#yinst .st ol{padding-inline-start:20px;margin:6px 0}#yinst .st li{margin:6px 0}#yinst .st svg{width:20px;height:20px;vertical-align:middle;color:#ff7a00;margin:0 3px}" +
    "#yinst .st a{color:#ff7a00;font-size:13px}" +
    "body.yi{padding-bottom:132px!important}body.yi #toast{bottom:150px!important}";
  document.head.appendChild(css);
  var SH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  var AD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
  function close(remember) { if (remember) ls(DK, String(Date.now())); if (bar) { bar.remove(); bar = null; } document.body.classList.remove("yi"); }
  function show() {
    if (bar || document.getElementById("yinst")) return;
    bar = document.createElement("div"); bar.id = "yinst";
    bar.innerHTML = '<div class="c" role="dialog" aria-label="تثبيت التطبيق"><div class="h"><img src="/icon-192.png" alt=""><div class="t"><b>ثبّت yala-eg على موبايلك</b><span>فتح أسرع، وإشعارات بأوردراتك حتى لو التطبيق مقفول.</span></div></div>' +
      '<div class="a"><button type="button" class="go" id="yi-go">' + (ios ? "إزاي أثبّته؟" : "تثبيت التطبيق") + '</button><button type="button" class="lt" id="yi-x">لاحقاً</button></div>' +
      (ios ? '<div class="st" id="yi-st" hidden><b>على الآيفون (من Safari):</b><ol><li>افتح الموقع من متصفح <b>Safari</b>.</li><li>دوس على زر المشاركة ' + SH + ' (المربع اللي فيه سهم لفوق) أسفل الشاشة.</li><li>اختار ' + AD + ' <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>دوس <b>«إضافة»</b> وهتلاقي التطبيق على شاشتك.</li></ol><a href="#" id="yi-done">أنا مثبّت التطبيق بالفعل</a></div>' : "") + '</div>';
    document.body.appendChild(bar); document.body.classList.add("yi");
    document.getElementById("yi-x").onclick = function () { close(true); };
    var dn = document.getElementById("yi-done"); if (dn) dn.onclick = function (e) { e.preventDefault(); ls(KEY, "1"); close(false); };
    document.getElementById("yi-go").onclick = function () {
      if (ios) { var s = document.getElementById("yi-st"); s.hidden = !s.hidden; return; }
      if (!dp) return; dp.prompt(); dp.userChoice.then(function () { dp = null; close(false); });
    };
  }
  function ready(f) { if (document.body) f(); else addEventListener("DOMContentLoaded", f); }
  addEventListener("appinstalled", function () { ls(KEY, "1"); close(false); });
  if (ios) ready(show);
  else addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; ready(show); });
})();
