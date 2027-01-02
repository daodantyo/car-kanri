// MUSLIM SUPPORT JAPAN — ラマダン（2027-01）
// index.html が、「ラマダン」のページを開いたときに読み込む（ramadanPageHtml）。直したら、index.html の RMD_VER を1つ上げる。
// 言葉は /soc/l-xx.js（window.__SOCL[xx].rmd）。index.html の socReady・sx を使う。
// この端末の中にだけ、しまうもの: car-fast-<利用者>-<ヒジュラ暦の年>（断食の記録）。サーバーには、送らない。
// ザカートの計算に入れた数字は、どこにも、しまわない（ページを閉じると消える）。金・銀の値段は、利用者が入れる（このアプリは、値段を持っていない）。
// 日にちは、計算（ウンム・アル＝クラー暦）。月の見え方で1日ずれるので、「日付の直し」（礼拝の設定の hj。-2〜+2日）を、ここでも変えられる。
(function(root){
"use strict";
var VER = 1;
var RATE = 0.025;                                         // ザカート: 40分の1
var NISAB = { gold:[85, 87.48], silver:[595, 612.36] };   // ニサーブ（グラム）。どちらの数字を使うかは、学派・地域で違う → 利用者が選ぶ
var MAXN = 1e13;

// ---------- 計算だけ（node の試験でも使う） ----------
function half(s){ return String(s == null ? "" : s).normalize("NFKC").replace(/[,\s\u00a0\u066c\u060c_]/g, "").replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x660); }).replace(/[\u06f0-\u06f9]/g, function(c){ return String(c.charCodeAt(0) - 0x6f0); }); }
// 金額（円）。空 → 0。数字でない → null
function yenIn(v){ var s = half(v); if(s === "") return 0; if(!/^\d{1,13}$/.test(s)) return null; var n = Number(s); return n <= MAXN ? n : null; }
// 1グラムの値段（円）。小数も読む。空 → 0
function priceIn(v){ var s = half(v).replace(/\u066b/g, "."); if(s === "") return 0; if(!/^\d{1,9}(\.\d{1,3})?$/.test(s)) return null; return Number(s); }
var ZK_KEYS = ["cash", "gold", "silver", "invest", "goods", "lent"];
function zakat(d){
  d = d || {}; var total = 0, i, n;
  for(i = 0; i < ZK_KEYS.length; i++){ n = yenIn(d[ZK_KEYS[i]]); if(n === null) return { err:ZK_KEYS[i] }; total += n; }
  var debt = yenIn(d.debt); if(debt === null) return { err:"debt" };
  var basis = d.basis === "gold" ? "gold" : "silver", g = Number(d.grams), grams = NISAB[basis].indexOf(g) >= 0 ? g : NISAB[basis][0];
  var price = priceIn(d.price); if(price === null) return { err:"price" };
  var net = Math.max(0, total - debt), nisab = price > 0 ? Math.round(grams * price) : null, due = nisab !== null && net >= nisab;
  return { total:total, debt:debt, net:net, basis:basis, grams:grams, nisab:nisab, due:due, amount: due ? Math.round(net * RATE) : 0 };
}
// 断食の記録: 0=まだ 1=断食した 2=できなかった（あとで行う） 3=あとで行った
function fastNext(v){ return v === 1 ? 2 : (v === 2 ? 3 : (v === 3 ? 0 : 1)); }
function fastClean(o, days){ var r = {}; if(!o || typeof o !== "object") return r; for(var i = 1; i <= (days || 30); i++){ var v = o[i]; if(v === 1 || v === 2 || v === 3) r[i] = v; } return r; }
function fastSum(o){ var s = { done:0, miss:0, made:0 }; Object.keys(o || {}).forEach(function(k){ var v = o[k]; if(v === 1) s.done++; else if(v === 2) s.miss++; else if(v === 3) s.made++; }); return s; }
function addDays(y, m, d, n){ var x = new Date(Date.UTC(y, m - 1, d + n)); return { y:x.getUTCFullYear(), m:x.getUTCMonth() + 1, d:x.getUTCDate(), wd:x.getUTCDay(), t:x.getTime() }; }
// きょう（y,m,d）から見た、ラマダン。hj(y,m,d) → {y,m,d}（ヒジュラ暦）か null
//   state: "before"（まだ。daysTo 日後） / "on"（day 日目） / "eid"（シャウワール 1〜3日。eidDay） 。start=1日目の西暦、len=29か30、hy=ヒジュラ暦の年
function span(y, m, d, hj){
  var h = hj(y, m, d); if(!h) return null;
  var state, back = null, i, x, g;
  if(h.m === 9){ state = "on"; back = h.d - 1; }
  else if(h.m === 10 && h.d <= 3){ state = "eid"; for(i = h.d; i <= h.d + 31; i++){ x = addDays(y, m, d, -i); g = hj(x.y, x.m, x.d); if(!g) return null; if(g.m === 9 && g.d === 1){ back = i; break; } } }
  else { state = "before"; for(i = 1; i <= 360; i++){ x = addDays(y, m, d, i); g = hj(x.y, x.m, x.d); if(!g) return null; if(g.m === 9){ back = -i; break; } } }
  if(back === null) return null;
  var s = addDays(y, m, d, -back), hs = hj(s.y, s.m, s.d), len = 0; if(!hs || hs.m !== 9) return null;
  for(i = 0; i < 31; i++){ x = addDays(s.y, s.m, s.d, i); g = hj(x.y, x.m, x.d); if(!g || g.m !== 9) break; len++; }
  if(len < 28 || len > 30) return null;
  return { state:state, hy:hs.y, start:s, len:len, day: state === "on" ? back + 1 : 0, daysTo: state === "before" ? -back : 0, eidDay: state === "eid" ? h.d : 0 };
}
// n: 出す日数（なければ len）。計算では29日の年も、モスクが30日目を決めることがあるので、表と記録は30日ぶん出す（30日目に maybe の印）
function rows(sp, n){ var a = []; for(var i = 0; i < (n || sp.len); i++){ var x = addDays(sp.start.y, sp.start.m, sp.start.d, i); x.n = i + 1; if(i >= sp.len) x.maybe = true; a.push(x); } return a; }
// つぎの区切り: h=いまの時刻（時間）、fajr・maghrib=きょう、fajr2=あした（どれも時間）。→ { k:"suhoor"|"iftar", sec }
function nextEvent(h, fajr, maghrib, fajr2){
  function ok(v){ return typeof v === "number" && isFinite(v); }
  if(ok(fajr) && h < fajr) return { k:"suhoor", sec:Math.round((fajr - h) * 3600) };
  if(ok(maghrib) && h < maghrib) return { k:"iftar", sec:Math.round((maghrib - h) * 3600) };
  if(ok(fajr2)) return { k:"suhoor", sec:Math.round((24 - h + fajr2) * 3600) };
  return null;
}
function hms(sec){ sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s; }

var API = { VER:VER, RATE:RATE, NISAB:NISAB, yenIn:yenIn, priceIn:priceIn, zakat:zakat, fastNext:fastNext, fastClean:fastClean, fastSum:fastSum, addDays:addDays, span:span, rows:rows, nextEvent:nextEvent, hms:hms };
if(typeof module !== "undefined" && module.exports){ module.exports = API; return; }
root.RamadanX = API;

// ---------- 画面 ----------
// index.html の中のものを使う: lang・ui・render・esc・t・ic・px・sx・socReady・hijriOf・pset・psetSet・prayerLoc・prayerLocName・computePrayer・tzOf・hm・adhanMin・
//   prayNow・prayDay・fmtDay・placeOpen・navTo・localUid・shareUse・talkGoTopic
var ST = { open:{}, timer:0, at:0, k:"", zk:{ basis:"silver", grams:595 }, eid:{ design:1 }, tblKey:"", tbl:null };
function T(k, v){ return sx("rmd", k, v); }
function el(id){ return document.getElementById(id); }
function today(){ var n = new Date(); if(prayerLoc){ var x = new Date(n.getTime() + tzOf(prayerLoc, n) * 3600000); return { y:x.getUTCFullYear(), m:x.getUTCMonth() + 1, d:x.getUTCDate() }; } return { y:n.getFullYear(), m:n.getMonth() + 1, d:n.getDate() }; }
function spanNow(){ var d = today(); return span(d.y, d.m, d.d, hijriOf); }
function dateText(x, year){ if(lang === "ja") return (year ? x.y + "年" : "") + x.m + "月" + x.d + "日（" + "日月火水木金土".charAt(x.wd) + "）"; return fmtDay(new Date(x.t), true, !!year) || (x.y + "-" + x.m + "-" + x.d); }
function yen(n){ return "¥" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function ltr(s){ return '<bdi dir="ltr">' + esc(s) + '</bdi>'; }

function css(){
  if(el("rmxcss")) return;
  var s = document.createElement("style"); s.id = "rmxcss";
  s.textContent = '.rmx{margin:0 0 14px}'
  + '.rmh{position:relative;overflow:hidden;border-radius:22px;padding:20px 18px 16px;margin:0 0 12px;color:#fff;background:linear-gradient(165deg,#0a2a3c 0%,#0b4d3a 62%,#0d5a3f 100%);box-shadow:0 8px 22px rgba(8,40,30,.22)}'
  + '.rmh:before{content:"";position:absolute;inset:0;opacity:.09;background-image:repeating-linear-gradient(45deg,#f6e3a6 0 1px,transparent 1px 26px),repeating-linear-gradient(-45deg,#f6e3a6 0 1px,transparent 1px 26px);pointer-events:none}'
  + '.rmh>*{position:relative}.rmh .mo{position:absolute;top:14px;inset-inline-end:16px;width:64px;height:64px;opacity:.95}'
  + '.rmh h2{margin:0;font-size:15px;font-weight:800;color:#f6e3a6;letter-spacing:.02em;padding-inline-end:76px}.rmh .big{font-size:34px;font-weight:900;line-height:1.2;margin:6px 0 2px;padding-inline-end:76px;overflow-wrap:anywhere}'
  + '.rmh .sub{font-size:14px;line-height:1.55;opacity:.95;margin:0 0 4px}.rmh .cdl{font-size:13.5px;font-weight:700;color:#f6e3a6;margin-top:12px}.rmh .cd{font-size:38px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.15}'
  + '.rmh .two{display:flex;gap:10px;margin-top:12px}.rmh .two>div{flex:1;min-width:0;background:rgba(255,255,255,.12);border-radius:14px;padding:10px 8px;text-align:center}.rmh .two span{display:block;font-size:13px;font-weight:700}.rmh .two b{display:block;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums}.rmh .two small{display:block;font-size:12px;opacity:.9}'
  + '.rmh .nt{font-size:12.5px;line-height:1.55;opacity:.92;margin-top:12px;border-top:1px solid rgba(255,255,255,.22);padding-top:10px}'
  + '.rmh .hb{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-top:10px;padding:8px 14px;border-radius:999px;border:1.5px solid #f6e3a6;background:none;color:#fff;font-weight:800;font-size:14px}'
  + '.rmh .rmadj{margin-top:10px}.rmh .rmadj .l{font-size:12.5px;font-weight:700;margin-bottom:6px}.rmh .rmadj .b{display:flex;gap:6px}.rmh .rmadj button{flex:1;min-width:0;min-height:44px;border-radius:10px;border:1.5px solid rgba(255,255,255,.45);background:none;color:#fff;font-weight:800;font-size:15px;font-variant-numeric:tabular-nums}.rmh .rmadj button[aria-pressed=true]{background:#f6e3a6;border-color:#f6e3a6;color:#0b3a2b}'
  + '.rmi{margin-bottom:8px;padding:0;overflow:hidden}.rmt{width:100%;display:flex;align-items:center;gap:10px;padding:14px 16px;border:0;background:none;color:var(--ink);font-size:16px;font-weight:800;text-align:start;min-height:56px}.rmt .ic{flex:none;color:var(--emd)}.rmt .l{flex:1;min-width:0}.rmt .ar{flex:none;transition:transform .15s;color:var(--sub)}.rmt[aria-expanded=true] .ar{transform:rotate(90deg)}[dir=rtl] .rmt .ar{transform:scaleX(-1)}[dir=rtl] .rmt[aria-expanded=true] .ar{transform:rotate(90deg)}'
  + '.rmb{padding:0 16px 16px;font-size:14.5px;line-height:1.65;color:var(--ink)}.rmb p{margin:0 0 10px}.rmnote{background:#fff6dc;color:#5c4000;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.55;margin:0 0 10px}html[data-theme=dark] .rmnote{background:#3a3115;color:#f3e2ad}'
  + '.rmtbl{width:100%;border-collapse:collapse;font-size:14.5px;margin:0 0 10px}.rmtbl th{font-size:12.5px;color:var(--sub);font-weight:800;text-align:start;padding:6px 4px;border-bottom:2px solid var(--line)}.rmtbl td{padding:8px 4px;border-bottom:1px solid var(--line);vertical-align:middle}.rmtbl td.n{font-weight:800;color:var(--emd);width:1%;white-space:nowrap;padding-inline-end:10px}.rmtbl td.v,.rmtbl th.v{text-align:end;font-variant-numeric:tabular-nums;font-weight:800;white-space:nowrap}.rmtbl tr.now td{background:#e6f3ea}html[data-theme=dark] .rmtbl tr.now td{background:#1c3a2a}'
  + '.rmbtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;padding:10px 14px;margin:0 0 8px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--emd);font-weight:800;font-size:15px}.rmbtn.on{background:var(--em);border-color:var(--em);color:#fff}html[data-theme=dark] .rmbtn.on{color:var(--bg)}'
  + '.rmfv{display:contents}.rmsr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
  + '.rmgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:0 0 10px}.rmgrid button{min-height:52px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);padding:4px 0;font-size:15px;font-weight:800;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center}.rmgrid button small{font-size:11.5px;font-weight:700;color:var(--sub)}.rmgrid button:disabled{opacity:.4}'
  + '.rmgrid .s1{background:#0b6b4b;border-color:#0b6b4b;color:#fff}.rmgrid .s1 small{color:#d9f2e6}.rmgrid .s2{background:#fff1d6;border-color:#d9a63a;color:#5c4000}.rmgrid .s2 small{color:#5c4000}.rmgrid .s3{background:#e3ecfb;border-color:#6d8fd0;color:#1c3766}.rmgrid .s3 small{color:#1c3766}'
  + '.rmleg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;color:var(--sub);margin:0 0 10px}.rmleg i{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-inline-end:5px;border:1.5px solid var(--line)}.rmleg .s1{background:#0b6b4b;border-color:#0b6b4b}.rmleg .s2{background:#fff1d6;border-color:#d9a63a}.rmleg .s3{background:#e3ecfb;border-color:#6d8fd0}'
  + '.rmsum{display:flex;gap:8px;margin:0 0 10px}.rmsum div{flex:1;min-width:0;background:var(--bg);border-radius:12px;padding:8px 6px;text-align:center;font-size:12.5px;color:var(--sub);line-height:1.35}.rmsum b{display:block;font-size:22px;color:var(--ink)}'
  + '.rmf label{display:block;font-size:13.5px;font-weight:700;margin:10px 0 4px;color:var(--ink)}.rmf input,.rmf select{width:100%;box-sizing:border-box;font-size:16px;margin:0;height:48px}.rmf .h{font-size:12.5px;color:var(--sub);margin:3px 0 0;line-height:1.5}.rmf h3{font-size:14.5px;margin:16px 0 0;color:var(--emd)}'
  + '.rmres{background:var(--bg);border-radius:14px;padding:12px 14px;margin:14px 0 10px}.rmres .r{display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:14.5px}.rmres .r b{font-variant-numeric:tabular-nums;white-space:nowrap}.rmres .t{border-top:1.5px solid var(--line);margin-top:6px;padding-top:8px;font-size:17px;font-weight:900;color:var(--emd)}.rmres .m{font-size:13.5px;margin-top:6px;line-height:1.55}'
  + '.rmseg{display:flex;gap:6px;margin:6px 0 10px}.rmseg button{flex:1;min-width:0;min-height:48px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--ink);font-weight:800;font-size:14px;padding:4px}.rmseg button[aria-pressed=true]{border-color:var(--em);color:var(--emd)}.rmseg i{display:block;height:18px;border-radius:6px;margin:0 6px 4px}';
  document.head.appendChild(s);
}

var MOON = '<svg class="mo" viewBox="0 0 64 64" aria-hidden="true"><path d="M40 6a26 26 0 1 0 18 42A22 22 0 0 1 40 6z" fill="#f6e3a6"/><path d="M49 14l1.6 3.6 3.9.4-2.9 2.6.8 3.8L49 22.5l-3.4 1.9.8-3.8-2.9-2.6 3.9-.4z" fill="#f6e3a6"/></svg>';

function adjHtml(){
  var cur = pset().hj, h = '<div class="rmadj"><div class="l">' + esc(T("adj")) + '</div><div class="b" role="group" aria-label="' + esc(T("adj")) + '">';
  [-2, -1, 0, 1, 2].forEach(function(n){ h += '<button type="button" id="rm_adj' + (n + 2) + '" dir="ltr" aria-pressed="' + (cur === n) + '" onclick="rmAdj(' + n + ')">' + (n > 0 ? "+" + n : (n < 0 ? "\u2212" + (-n) : "0")) + '</button>'; });
  return h + '</div></div>';
}
function headHtml(sp){
  var h = '<div class="rmh" id="rm_head">' + MOON + '<h2>' + esc(T("name")) + ' ' + ltr(String(sp.hy)) + '</h2>';
  if(sp.state === "before"){
    h += '<div class="big" id="rm_big">' + esc(sp.daysTo === 1 ? T("in1") : T("inN", { n:String(sp.daysTo) })) + '</div><div class="sub" id="rm_from">' + esc(T("from", { d:dateText(sp.start, true) })) + '</div>';
  } else if(sp.state === "on"){
    h += '<div class="big" id="rm_big">' + esc(T("dayN", { n:String(sp.day) })) + '</div>';
    var P = prayerLoc ? prayNow(new Date()) : null;
    if(P && P.T){
      h += '<div class="cdl" id="rm_cdl"></div><div class="cd" id="rm_cd" dir="ltr" aria-live="off">--:--:--</div>'
        + '<div class="two"><div><span>' + esc(T("suhoor")) + '</span><b dir="ltr">' + hm(P.T.fajr) + '</b><small>' + esc(T("suhoorS")) + '</small></div><div><span>' + esc(T("iftar")) + '</span><b dir="ltr">' + hm(P.T.maghrib) + '</b><small>' + esc(T("iftarS")) + '</small></div></div>';
    } else h += '<button type="button" class="hb" id="rm_pick" onclick="placeOpen()">' + ic("pin") + esc(T("pick")) + '</button>';
  } else {
    h += '<div class="big" id="rm_big">' + esc(T("eid")) + '</div><div class="sub">' + esc(T("eidS")) + '</div><button type="button" class="hb" id="rm_toeid" onclick="rmOpen(\'eid\',1)">' + ic("card") + esc(T("tEid")) + '</button>';
  }
  return h + '<div class="nt">' + esc(T("note")) + '</div>' + adjHtml() + '</div>';
}
// ---- 30日の時刻表 ----
function tblData(sp){
  if(!prayerLoc) return null;
  var key = [prayerLoc.lat, prayerLoc.lng, sp.start.t, sp.len, JSON.stringify(pset())].join("|");
  if(ST.tblKey === key && ST.tbl) return ST.tbl;
  var a = rows(sp, 30).map(function(x){
    var tz = tzOf(prayerLoc, new Date(Date.UTC(x.y, x.m - 1, x.d, 3))), P = computePrayer(prayerLoc.lat, prayerLoc.lng, tz, new Date(x.y, x.m - 1, x.d, 12));
    return { n:x.n, t:x.t, date:dateText(x), fajr:hm(P.fajr), maghrib:hm(P.maghrib), maybe:!!x.maybe };
  });
  ST.tblKey = key; ST.tbl = a; return a;
}
function tblHtml(sp){
  var a = tblData(sp);
  if(!a) return '<p>' + esc(T("pickLong")) + '</p><button type="button" class="rmbtn on" id="rm_pick2" onclick="placeOpen()">' + ic("pin") + esc(T("pick")) + '</button>';
  var h = '<p id="rm_place">' + ic("pin") + ' <b>' + esc(prayerLocName()) + '</b></p><table class="rmtbl" id="rm_tbl"><thead><tr><th>' + esc(T("cDay")) + '</th><th>' + esc(T("cDate")) + '</th><th class="v">' + esc(T("suhoor")) + '</th><th class="v">' + esc(T("iftar")) + '</th></tr></thead><tbody>';
  a.forEach(function(r){ h += '<tr' + (sp.state === "on" && r.n === sp.day ? ' class="now" aria-current="date"' : '') + '><td class="n">' + r.n + (r.maybe ? '*' : '') + '</td><td>' + esc(r.date) + '</td><td class="v" dir="ltr">' + r.fajr + '</td><td class="v" dir="ltr">' + r.maghrib + '</td></tr>'; });
  return h + '</tbody></table>' + (a[a.length - 1].maybe ? '<p id="rm_30">* ' + esc(T("tbl30")) + '</p>' : '') + '<div class="rmnote">' + esc(T("tblNote")) + '</div>'
    + '<button type="button" class="rmbtn on" id="rm_share" onclick="rmShareCal()">' + ic("next") + esc(T("shareCal")) + '</button><button type="button" class="rmbtn" id="rm_place_btn" onclick="placeOpen()">' + ic("pin") + esc(T("change")) + '</button>';
}
// ---- 断食の記録（この端末の中だけ） ----
// 読み上げ用の名前: 「3日目 (2/10): 断食した」。見える数字（.rmfv）は、読み上げからは外して、この文（.rmsr。見えない）を読ませる
function fastAria(i, d, st){ return T("dayN", { n:String(i) }) + (d ? " (" + d + ")" : "") + ": " + T("f" + st); }
function fastKey(hy){ return "car-fast-" + localUid() + "-" + hy; }
function fastLoad(hy, days){ var o = null; try{ o = JSON.parse(localStorage.getItem(fastKey(hy)) || "null"); }catch(_){} return fastClean(o, days); }
function fastSave(hy, o){ try{ if(Object.keys(o).length) localStorage.setItem(fastKey(hy), JSON.stringify(o)); else localStorage.removeItem(fastKey(hy)); }catch(_){} }
function fastHas(hy){ try{ return !!localStorage.getItem(fastKey(hy)); }catch(_){ return false; } }
function fastView(sp){   // どの年を出すか。→ { hy, len, upto, dates }
  if(sp.state === "on") return { hy:sp.hy, len:30, upto:sp.day, dates:rows(sp, 30) };
  if(sp.state === "eid") return { hy:sp.hy, len:30, upto:30, dates:rows(sp, 30) };
  if(fastHas(sp.hy - 1)) return { hy:sp.hy - 1, len:30, upto:30, dates:null };
  return null;
}
function sumHtml(o){ var s = fastSum(o); return '<div><b id="rm_s1">' + s.done + '</b>' + esc(T("f1")) + '</div><div><b id="rm_s2">' + s.miss + '</b>' + esc(T("f2")) + '</div><div><b id="rm_s3">' + s.made + '</b>' + esc(T("f3")) + '</div>'; }
function fastHtml(sp){
  var v = fastView(sp), h = '<p>' + esc(T("fLead")) + '</p>';
  if(!v) return h + '<div class="rmnote" id="rm_fwait">' + esc(T("fWait")) + '</div>';
  var o = fastLoad(v.hy, v.len);
  h += '<p><b>' + esc(T("name")) + ' ' + ltr(String(v.hy)) + '</b></p><div class="rmsum" id="rm_sum">' + sumHtml(o) + '</div><div class="rmgrid" id="rm_grid">';
  for(var i = 1; i <= v.len; i++){
    var st = o[i] || 0, dt = v.dates ? v.dates[i - 1] : null;
    h += '<button type="button" id="rm_f' + i + '" class="s' + st + '"' + (i > v.upto ? ' disabled' : '') + (dt ? ' data-d="' + dt.m + '/' + dt.d + '"' : '') + ' onclick="rmFast(' + v.hy + ',' + v.len + ',' + i + ')"><span class="rmfv" aria-hidden="true">' + i + (dt ? '<small dir="ltr">' + dt.m + '/' + dt.d + '</small>' : '') + '</span><span class="rmsr">' + esc(fastAria(i, dt ? dt.m + '/' + dt.d : "", st)) + '</span></button>';
  }
  return h + '</div><div class="rmleg"><span><i class="s1"></i>' + esc(T("f1")) + '</span><span><i class="s2"></i>' + esc(T("f2")) + '</span><span><i class="s3"></i>' + esc(T("f3")) + '</span></div><div class="rmnote">' + esc(T("fNote")) + '</div>';
}
// ---- ザカートの計算の手助け ----
function zkField(k, lab){ return '<label for="zk_' + k + '">' + esc(lab) + '</label><input type="text" inputmode="numeric" id="zk_' + k + '" autocomplete="off" placeholder="0" dir="ltr" oninput="rmZk()">'; }
function zakatHtml(){
  var z = ST.zk, h = '<div class="rmnote">' + esc(T("zLead")) + '</div><div class="rmf" id="rm_zf"><h3>' + esc(T("zHave")) + '</h3>'
    + zkField("cash", T("zCash")) + zkField("gold", T("zGold")) + zkField("silver", T("zSilver")) + zkField("invest", T("zInvest")) + zkField("goods", T("zGoods")) + zkField("lent", T("zLent"))
    + '<h3>' + esc(T("zOwe")) + '</h3>' + zkField("debt", T("zDebt"))
    + '<h3>' + esc(T("zNisab")) + '</h3><p class="h">' + esc(T("zNisabH")) + '</p>'
    + '<label for="zk_basis">' + esc(T("zBasis")) + '</label><select id="zk_basis" onchange="rmZkBasis(this.value)"><option value="silver"' + (z.basis === "silver" ? " selected" : "") + '>' + esc(T("zBSilver")) + '</option><option value="gold"' + (z.basis === "gold" ? " selected" : "") + '>' + esc(T("zBGold")) + '</option></select>'
    + '<label for="zk_grams">' + esc(T("zGrams")) + '</label><select id="zk_grams" onchange="rmZk()">' + NISAB[z.basis].map(function(g){ return '<option value="' + g + '"' + (z.grams === g ? " selected" : "") + '>' + g + ' g</option>'; }).join("") + '</select>'
    + '<label for="zk_price">' + esc(T(z.basis === "gold" ? "zPriceG" : "zPriceS")) + '</label><input type="text" inputmode="decimal" id="zk_price" autocomplete="off" placeholder="0" dir="ltr" oninput="rmZk()"><p class="h">' + esc(T("zPriceH")) + '</p></div>'
    + '<div class="rmres" id="zk_res" role="status">' + zkResHtml(zakat({ basis:z.basis, grams:z.grams })) + '</div><div class="rmnote">' + esc(T("zNote")) + '</div><p>' + esc(T("zFitr")) + '</p>';
  return h;
}
function zkResHtml(r){
  if(r.err) return '<div class="m" id="zk_err">' + esc(T("zErr")) + '</div>';
  var h = '<div class="r"><span>' + esc(T("zTotal")) + '</span><b dir="ltr" id="zk_total">' + yen(r.total) + '</b></div><div class="r"><span>' + esc(T("zMinus")) + '</span><b dir="ltr" id="zk_debt_v">\u2212' + yen(r.debt) + '</b></div><div class="r"><span>' + esc(T("zNet")) + '</span><b dir="ltr" id="zk_net">' + yen(r.net) + '</b></div>'
    + '<div class="r"><span>' + esc(T("zNisabV", { g:String(r.grams) })) + '</span><b dir="ltr" id="zk_nisab">' + (r.nisab === null ? "\u2014" : yen(r.nisab)) + '</b></div>';
  if(r.nisab === null) return h + '<div class="m" id="zk_msg">' + esc(T("zNeedPrice")) + '</div>';
  if(!r.due) return h + '<div class="m" id="zk_msg">' + esc(T("zBelow")) + '</div>';
  return h + '<div class="r t"><span>' + esc(T("zDue")) + '</span><b dir="ltr" id="zk_amount">' + yen(r.amount) + '</b></div>';
}
function zkRead(){ var d = { basis:ST.zk.basis, grams:ST.zk.grams }; ["cash", "gold", "silver", "invest", "goods", "lent", "debt", "price"].forEach(function(k){ var e = el("zk_" + k); d[k] = e ? e.value : ""; }); var g = el("zk_grams"); if(g){ d.grams = Number(g.value); ST.zk.grams = d.grams; } return d; }
// ---- イフタール・タラウィーフ・イード礼拝（確かめた一覧は、ない。掲示板とモスクへ） ----
function infoHtml(){
  return '<p>' + esc(T("iLead")) + '</p><div class="rmnote">' + esc(T("iNote")) + '</div>'
    + '<button type="button" class="rmbtn" id="rm_go_iftar" onclick="rmGo(\'iftar\')">' + ic("people") + esc(T("iIftar")) + '</button>'
    + '<button type="button" class="rmbtn" id="rm_go_event" onclick="rmGo(\'event\')">' + ic("cal") + esc(T("iEvent")) + '</button>'
    + '<button type="button" class="rmbtn" id="rm_go_mosque" onclick="rmGo(\'mosque\')">' + ic("mosque") + esc(T("iMosque")) + '</button>';
}
// ---- イードのお祝いカード ----
var EID_COL = ["linear-gradient(135deg,#0a2a3c,#0d5a3f)", "linear-gradient(135deg,#fbf3dc,#ecd9a0)", "linear-gradient(135deg,#fde9ef,#f6c6d4)"];
function eidHtml(){
  var h = '<p>' + esc(T("eLead")) + '</p><div class="rmf"><label>' + esc(T("eDesign")) + '</label><div class="rmseg" role="group" id="eid_designs">';
  [1, 2, 3].forEach(function(n){ h += '<button type="button" id="eid_d' + n + '" aria-pressed="' + (ST.eid.design === n) + '" onclick="rmEidDesign(' + n + ')"><i style="background:' + EID_COL[n - 1] + '"></i>' + n + '</button>'; });
  return h + '</div><label for="eid_msg">' + esc(T("eMsg")) + '</label><input type="text" id="eid_msg" maxlength="60" dir="auto" autocomplete="off"><label for="eid_name">' + esc(T("eName")) + '</label><input type="text" id="eid_name" maxlength="24" dir="auto" autocomplete="off"><p class="h">' + esc(T("eHint")) + '</p></div>'
    + '<button type="button" class="rmbtn on" id="eid_make" style="margin-top:12px" onclick="rmEid()">' + ic("card") + esc(T("eMake")) + '</button>';
}

var ITEMS = [["tbl", "clock", "tTbl"], ["fast", "cal", "tFast"], ["zakat", "card", "tZakat"], ["info", "people", "tInfo"], ["eid", "star", "tEid"]];
function bodyOf(k, sp){ return k === "tbl" ? tblHtml(sp) : k === "fast" ? fastHtml(sp) : k === "zakat" ? zakatHtml() : k === "info" ? infoHtml() : eidHtml(); }
function itemHtml(it, sp){
  var k = it[0], on = !!ST.open[k];
  return '<div class="card rmi" id="rm_i_' + k + '"><button type="button" class="rmt" id="rm_t_' + k + '" aria-expanded="' + on + '" aria-controls="rm_b_' + k + '" onclick="rmOpen(\'' + k + '\')">' + ic(it[1]) + '<span class="l">' + esc(T(it[2])) + '</span>' + ic("next", "ar") + '</button>'
    + '<div class="rmb" id="rm_b_' + k + '"' + (on ? '' : ' hidden') + '>' + (on ? bodyOf(k, sp) : '') + '</div></div>';
}
function tick(){
  var c = el("rm_cd"); if(!c){ if(ST.timer){ clearInterval(ST.timer); ST.timer = 0; } return; }
  var now = Date.now();
  if(!ST.at || now >= ST.at){
    var P = prayNow(new Date()); if(!P || !P.T) return;
    var f = adhanMin(P.T.fajr) / 60, m = adhanMin(P.T.maghrib) / 60, f2 = null;
    try{ f2 = adhanMin(computePrayer(prayerLoc.lat, prayerLoc.lng, P.tz, prayDay(prayerLoc, new Date(), 1)).fajr) / 60; }catch(_){}
    var e = nextEvent(P.h, f, m, f2); if(!e) return;
    ST.at = now + e.sec * 1000; ST.k = e.k;
    var l = el("rm_cdl"); if(l) l.textContent = T(e.k === "iftar" ? "toIftar" : "toSuhoor");
  }
  c.textContent = hms((ST.at - now) / 1000);
}
function page(){
  css();
  if(!socReady(socAgainRmd)) return '<div class="empty" id="rm_wait">' + esc(t("loading")) + '</div>';
  var sp = spanNow();
  var h = '<div class="rmx" id="rmx"><div class="hh" id="rm_title">' + esc(T("title")) + '</div>';
  if(!sp) return h + '<div class="empty" id="rm_none">' + esc(T("noCal")) + '</div></div>';
  if(ST.first !== sp.state + sp.hy){ ST.first = sp.state + sp.hy; if(sp.state === "on" && !("tbl" in ST.open)) ST.open.tbl = false; }
  h += headHtml(sp);
  ITEMS.forEach(function(it){ h += itemHtml(it, sp); });
  ST.at = 0; setTimeout(function(){ if(el("rm_cd")){ if(!ST.timer) ST.timer = setInterval(tick, 1000); tick(); } }, 0);
  return h + '</div>';
}
root.ramadanPage = page;
root.rmOpen = function(k, on){
  var sp = spanNow(); if(!sp) return;
  ST.open[k] = on ? true : !ST.open[k];
  var b = el("rm_b_" + k), tb = el("rm_t_" + k); if(!b || !tb) return;
  tb.setAttribute("aria-expanded", String(!!ST.open[k])); b.hidden = !ST.open[k];
  if(ST.open[k] && !b.innerHTML) b.innerHTML = bodyOf(k, sp);
  if(on){ try{ el("rm_i_" + k).scrollIntoView({ block:"start", behavior:"smooth" }); }catch(_){} }
};
root.rmAdj = function(n){ if([-2, -1, 0, 1, 2].indexOf(n) < 0) return; psetSet("hj", n); ST.tbl = null; render(); };
root.rmFast = function(hy, len, i){
  var o = fastLoad(hy, len), v = fastNext(o[i] || 0); if(v) o[i] = v; else delete o[i];
  fastSave(hy, o);
  var b = el("rm_f" + i); if(b){ b.className = "s" + v; var sr = b.querySelector(".rmsr"); if(sr) sr.textContent = fastAria(i, b.getAttribute("data-d") || "", v); }
  var s = el("rm_sum"); if(s) s.innerHTML = sumHtml(o);
};
root.rmZk = function(){ var r = el("zk_res"); if(r) r.innerHTML = zkResHtml(zakat(zkRead())); };
root.rmZkBasis = function(v){
  ST.zk.basis = v === "gold" ? "gold" : "silver"; ST.zk.grams = NISAB[ST.zk.basis][0];
  var keep = zkRead(), b = el("rm_b_zakat"); if(!b) return;
  b.innerHTML = zakatHtml();
  ["cash", "gold", "silver", "invest", "goods", "lent", "debt"].forEach(function(k){ var e = el("zk_" + k); if(e) e.value = keep[k] || ""; });
  root.rmZk(); var f = el("zk_basis"); if(f) try{ f.focus(); }catch(_){}
};
root.rmEidDesign = function(n){ ST.eid.design = n; [1, 2, 3].forEach(function(x){ var b = el("eid_d" + x); if(b) b.setAttribute("aria-pressed", String(x === n)); }); };
root.rmEid = function(){ var m = el("eid_msg"), n = el("eid_name"), o = { design:ST.eid.design, msg:m ? m.value : "", name:n ? n.value : "" }; shareUse(function(S){ S.image("eid", o); }); };
root.rmShareCal = function(){ var sp = spanNow(), a = sp && tblData(sp); if(!a) return; var o = { hy:sp.hy, place:prayerLocName(), rows:a, today: sp.state === "on" ? sp.day : 0 }; shareUse(function(S){ S.image("ramadan", o); }); };
root.rmGo = function(k){ if(k === "mosque"){ navTo("mosque"); return; } talkGoTopic(k === "iftar" ? "if" : "ev"); };
})(typeof window !== "undefined" ? window : this);
