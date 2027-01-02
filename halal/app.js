// MUSLIM SUPPORT JAPAN — ハラールマップ（2027-01。第2段階）
//   ハラールの店・モスク・礼拝室を、12の分類でさがす。情報の確かさを、4つの印で分ける:
//     ① ハラール認証 確認済み（運営が、認証を確かめた）  ② お店の自己申告  ③ 利用者の投稿  ④ 未確認（OpenStreetMap の情報）
//   ★ Google マップや OpenStreetMap に出ているだけの店を、「認証済み」とは出さない。店・口コミ・点数は、作らない。
// このファイルは、index.html が「ハラール」のページを開いたときに読み込む（halalHtml）。言葉は /halal/l-xx.js（window.__HMAPL[xx] = { ui:{…} }）
// 上の半分は、計算（画面に関係ない。試験は tools/halal-test.js）。下の半分は、画面。
(function(){
"use strict";

// ====== 1. 決まった値 ======
var CATS = ["rest","ramen","yakiniku","sushi","super","butcher","mosque","prayer","air","sta","mall","hotel"];   // 12の分類（air・sta・mall は「どこにあるか」）
var KINDS = { rest:1, ramen:1, yakiniku:1, sushi:1, super:1, butcher:1, mosque:1, prayer:1, hotel:1 }, WHERE = { air:1, sta:1, mall:1 };
var FLAGS = ["nopork","noalcohol","utensils","owner","women","wudu","friday","parking","family"];
var KMS = [1, 3, 10, 30];
// Google マップでさがす言葉（英語。Google マップは、どの言葉の画面でも、これで見つけられる）
var GQ = { all:"halal food", rest:"halal restaurant", ramen:"halal ramen", yakiniku:"halal yakiniku", sushi:"halal sushi", super:"halal grocery store", butcher:"halal meat shop", mosque:"mosque", prayer:"muslim prayer room", air:"prayer room airport", sta:"prayer room station", mall:"prayer room shopping mall", hotel:"muslim friendly hotel" };

// ====== 2. 営業時間（OpenStreetMap の書き方）を読む。読めない書き方は、null（「分からない」）にする ======
var DAYS = { Su:0, Mo:1, Tu:2, We:3, Th:4, Fr:5, Sa:6 };
function parseHours(oh){
  var s = String(oh == null ? "" : oh).replace(/[\u2013\u2014\u2212\uff0d\u301c\uff5e]/g, "-").replace(/\uff1a/g, ":").replace(/\s+/g, " ").trim();
  if(!s || s.length > 200) return null;
  if(s === "24/7") return { all:true };
  var days = {}, any = false, rules = s.split(";");
  for(var r = 0; r < rules.length; r++){
    var toks = rules[r].trim().split(/[\s,]+/).filter(Boolean), segs = [], cur = null, m;
    for(var i = 0; i < toks.length; i++){
      var k = toks[i];
      if((m = /^(Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?$/.exec(k))){
        if(!cur || cur.t.length || cur.off){ cur = { d:[], t:[], off:false, hasD:true }; segs.push(cur); }
        if(m[1] === "PH"){ if(m[2]) return null; continue; }   // 祝日の決まりは、使わない（祝日かどうかを、知らないため）
        var a = DAYS[m[1]], b = m[2] ? DAYS[m[2]] : a;
        for(var x = a, n = 0; n < 7; x = (x + 1) % 7, n++){ if(cur.d.indexOf(x) < 0) cur.d.push(x); if(x === b) break; }
      } else if((m = /^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/.exec(k))){
        var st = +m[1] * 60 + +m[2], en = +m[3] * 60 + +m[4];
        if(+m[2] > 59 || +m[4] > 59 || st >= 1440 || en > 2880) return null;
        if(!cur){ cur = { d:[], t:[], off:false, hasD:false }; segs.push(cur); }
        cur.t.push([st, en <= st ? en + 1440 : en]);      // 終わりが始まりより前＝次の日まで（例 18:00-02:00）
      } else if(/^(off|closed)$/i.test(k)){
        if(!cur){ cur = { d:[], t:[], off:false, hasD:false }; segs.push(cur); }
        cur.off = true;
      } else return null;                                   // 知らない書き方（「+」・月の名前・日の出など）が1つでもあれば、分からない
    }
    var inRule = {};
    for(var g = 0; g < segs.length; g++){
      var sg = segs[g]; if(sg.hasD && !sg.d.length) continue;   // 祝日だけの決まり
      var tt = sg.off ? "off" : (sg.t.length ? sg.t : [[0, 1440]]);
      (sg.hasD ? sg.d : [0,1,2,3,4,5,6]).forEach(function(d){
        days[d] = (inRule[d] && tt !== "off" && Array.isArray(days[d])) ? days[d].concat(tt) : tt; inRule[d] = 1; });
      any = true;
    }
  }
  return any ? { days:days } : null;
}
// いま（日本の時刻）、開いているか: true / false / null（分からない）
function openNow(oh, now){
  var p = parseHours(oh); if(!p) return null; if(p.all) return true;
  var j = new Date((now || new Date()).getTime() + 9 * 3600000), d = j.getUTCDay(), mi = j.getUTCHours() * 60 + j.getUTCMinutes();
  var t = p.days[d], y = p.days[(d + 6) % 7];
  if(Array.isArray(y) && y.some(function(r){ return r[1] > 1440 && mi < r[1] - 1440; })) return true;   // きのうからの続き
  return Array.isArray(t) ? t.some(function(r){ return mi >= r[0] && mi < r[1]; }) : false;
}

// ====== 3. 一覧を作る・しぼる・並べる ======
function num(v){ return typeof v === "number" && isFinite(v) ? v : null; }
function str(v, n){ return typeof v === "string" ? v.slice(0, n || 200) : ""; }
function flagsOf(a, extra){ return Array.isArray(a) ? a.filter(function(k){ return FLAGS.indexOf(k) >= 0 || (extra && extra.indexOf(k) >= 0); }) : []; }
function httpsUrl(u){ return /^https:\/\/[^\s<>"'`\\]+$/.test(String(u || "")) ? String(u) : ""; }
function dateOk(s){ return /^20\d\d-\d\d-\d\d$/.test(String(s || "")) ? String(s) : ""; }
function km2(a, b, c, d){ var R = Math.PI / 180, x = (c - a) * R, y = (d - b) * R, h = Math.sin(x/2) * Math.sin(x/2) + Math.cos(a*R) * Math.cos(c*R) * Math.sin(y/2) * Math.sin(y/2); return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
function nameKey(s){ return String(s || "").normalize("NFKC").toLowerCase().replace(/[\s・,.\-'’()（）]/g, ""); }
// api = /api/places の答え、users = 利用者の投稿（index.html の halalPlaces）。1つの並びにする。tl = しぼりこみに使う「確かさ」（期限切れの認証は、④ と同じあつかい）
function build(api, users){
  var out = [], a = api && typeof api === "object" ? api : {};
  (Array.isArray(a.op) ? a.op : []).forEach(function(o){
    if(!o || typeof o !== "object" || !o.id || !str(o.n) || !KINDS[o.c]) return;
    var lv = o.lv === 1 ? 1 : 2, exp = lv === 1 && !!o.expired;
    out.push({ id:String(o.id), lv:lv, tl:exp ? 4 : lv, expired:exp, n:str(o.n, 80), c:o.c, w:WHERE[o.w] ? o.w : "", la:num(o.la), lo:num(o.lo), pf:str(o.pf, 8), ci:str(o.ci, 40), ad:str(o.ad, 120), oh:str(o.oh, 160), web:httpsUrl(o.web), tel:str(o.tel, 20),
               f:flagsOf(o.f), pr:[1,2,3].indexOf(o.pr) >= 0 ? o.pr : 0, body:str(o.body, 80), scope:str(o.scope, 120), no:str(o.no, 40), at:dateOk(o.at), until:dateOk(o.until), src:str(o.src), url:httpsUrl(o.url) });
  });
  var ops = out.slice();
  ((a.osm && Array.isArray(a.osm.items)) ? a.osm.items : []).forEach(function(o){
    if(!o || typeof o !== "object" || !o.id || !KINDS[o.c] || num(o.la) === null || num(o.lo) === null) return;
    var nk = nameKey(o.n);   // 運営が登録した店と、同じ場所（150m 以内・同じ名前）なら、運営のほうだけを出す
    if(nk && ops.some(function(p){ return p.la !== null && nameKey(p.n) === nk && km2(p.la, p.lo, o.la, o.lo) < 0.15; })) return;
    out.push({ id:String(o.id), lv:4, tl:4, n:str(o.n, 80), ne:str(o.ne, 80), c:o.c, w:WHERE[o.w] ? o.w : "", la:o.la, lo:o.lo, pf:"", ci:"", ad:str(o.ad, 120), oh:str(o.oh, 160), web:httpsUrl(o.web), tel:"",
               f:flagsOf(o.f, ["only"]), pr:0, h:o.h === "only" ? "only" : o.h === "yes" ? "yes" : "", cu:str(o.cu, 60), fl:str(o.fl, 8), dn:/^[a-z ]{2,30}$/.test(String(o.dn || "")) ? String(o.dn) : "", t:dateOk(o.t) });
  });
  (Array.isArray(users) ? users : []).forEach(function(u){
    if(!u || !u.key || !str(u.name)) return;
    out.push({ id:"u" + u.key, key:String(u.key), owner:u.owner || "", lv:3, tl:3, n:str(u.name, 80), c:u.kind === "shop" ? "super" : "rest", w:"", la:null, lo:null, pf:str(u.pref, 8), ci:str(u.city, 40), ad:"", oh:"", web:"", tel:"", f:[], pr:0 });
  });
  return out;
}
function inCat(x, cat){ return !cat || cat === "all" ? true : WHERE[cat] ? x.w === cat : x.c === cat; }
// F = { cat, pref, q, km, open, lv:{1:true…}, price, f:{nopork:true…} }。skip = 数えるときに、外す条件の名前
function match(x, F, skip){
  if(!inCat(x, F.cat)) return false;
  if(F.pref && x.pf !== F.pref) return false;
  if(F.q){ var q = nameKey(F.q); if(q && nameKey(x.n).indexOf(q) < 0 && nameKey(x.ne).indexOf(q) < 0 && nameKey(x.ci + x.ad).indexOf(q) < 0) return false; }
  if(F.km && skip !== "km" && (x.km == null || x.km > F.km)) return false;
  if(F.open && skip !== "open" && x.open !== true) return false;
  if(skip !== "lv" && F.lv){ var on = Object.keys(F.lv).filter(function(k){ return F.lv[k]; }); if(on.length && on.indexOf(String(x.tl)) < 0) return false; }
  if(F.price && skip !== "price" && x.pr !== F.price) return false;
  if(F.f){ for(var k in F.f){ if(F.f[k] && skip !== "f:" + k && x.f.indexOf(k) < 0) return false; } }
  return true;
}
// 近い順（距離が分かるもの）→ 確かさ（①が先）→ 名前
function sortItems(a){
  return a.sort(function(x, y){ var dx = x.km == null ? 1e9 : x.km, dy = y.km == null ? 1e9 : y.km; return dx !== dy ? dx - dy : x.tl !== y.tl ? x.tl - y.tl : x.n < y.n ? -1 : x.n > y.n ? 1 : 0; });
}
function gUrl(cat, pref, loc){
  var q = GQ[cat] || GQ.all;
  if(pref) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q + " " + pref);
  if(loc && num(loc.lat) !== null && num(loc.lng) !== null && Math.abs(loc.lat) <= 90 && Math.abs(loc.lng) <= 180) return "https://www.google.com/maps/search/" + encodeURIComponent(q) + "/@" + loc.lat.toFixed(2) + "," + loc.lng.toFixed(2) + ",13z";
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}
function mapUrl(x){
  if(x.la !== null && x.lo !== null) return "https://www.google.com/maps/search/?api=1&query=" + x.la + "%2C" + x.lo;   // 場所が分かるものは、その点を出す（同じ名前の、別の店に飛ばないように）
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.n + " " + x.pf + (x.ci || ""));
}
var HM = { CATS:CATS, FLAGS:FLAGS, KMS:KMS, GQ:GQ, parseHours:parseHours, openNow:openNow, build:build, match:match, sortItems:sortItems, inCat:inCat, gUrl:gUrl, mapUrl:mapUrl, km2:km2, nameKey:nameKey };
if(typeof module !== "undefined" && module.exports){ module.exports = HM; return; }
window.HalalMap = HM;

// ====== 4. 画面（ここから下は、ブラウザだけ） ======
// index.html の中のものを使う: lang・ui・render・esc・ic・carxLoad・prayerLoc・placeOpen・jpcLoad・prefOf・jcName・prefT・areaOptionsHtml・halalPref・halalPlaces・halalState・openHalalTab・openHalalForm・
//   removeHalal・reportHalal・hideHalalOwner・getBlockedOwners・blockNote・blk・rulesLinkHtml・currentUser・isAdminUser・curToken・navTo・HLL・MSQL・HMAP_VER
var HL = window.__HMAPL = window.__HMAPL || {}, langSt = {};
var H = { cat:"all", q:"", km:0, open:false, lv:{}, price:0, f:{}, fo:false, n:30 };
var D = { st:0, api:null, at:0, err:false, items:null, key:"", geo:0 };
var VER = function(){ return window.HMAP_VER || 1; }, STALE_MS = 6 * 3600000, LSKEY = "car-hmap";
function langLoad(l){
  if(HL[l]){ langSt[l] = 2; return true; }
  if(!langSt[l]){ langSt[l] = 1; carxLoad("/halal/l-" + l + ".js?v=" + VER(), function(ok){ langSt[l] = (ok && HL[l]) ? 2 : 3; if(ui.tab === "halal") render(); }); }
  return langSt[l] >= 2;
}
function T(k, v){
  var a = HL[lang], b = HL.en, s = (a && a.ui && a.ui[k] != null) ? a.ui[k] : ((b && b.ui && b.ui[k]) || "");
  if(v) Object.keys(v).forEach(function(x){ s = s.split("{" + x + "}").join(v[x]); });
  return s;
}
function $(id){ return document.getElementById(id); }
function css(){
  if($("hmcss")) return;
  var s = document.createElement("style"); s.id = "hmcss";
  s.textContent = '.hmlead{font-size:14px;line-height:1.65;color:var(--sub);margin:0 2px 10px}'
  + '.hmtop{padding:14px;margin-bottom:12px}.hmplace{display:flex;align-items:center;gap:8px;font-size:14.5px;line-height:1.5;margin-bottom:12px}.hmplace .ic{width:20px;height:20px;flex:none;color:var(--em)}.hmplace span{flex:1;min-width:0;overflow-wrap:anywhere}'
  + '.hmplace button,.hmfo,.hmclr,.hmmore,.hmact button,.hmact a{min-height:44px;border-radius:12px;border:1.5px solid #c9d6cd;background:var(--card);color:var(--emd);font-family:inherit;font-size:14px;font-weight:700;padding:8px 14px;cursor:pointer;line-height:1.3;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center}'
  + '.hmcats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:12px}.hmcats button{min-height:50px;border-radius:13px;border:1.5px solid #c9d6cd;background:var(--card);color:var(--ink);font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.3;padding:6px 4px;cursor:pointer;overflow-wrap:anywhere;text-align:center}'
  + '.hmcats button small{display:block;font-size:11.5px;font-weight:600;color:var(--sub);margin-top:1px}.hmcats button[aria-pressed="true"]{background:#0f6e4d;border-color:#0f6e4d;color:#fff}.hmcats button[aria-pressed="true"] small{color:#d9f2e6}'
  + '.hmg{width:100%;margin:0;font-size:16px;line-height:1.4;padding:14px 12px}.hmgn{font-size:13px;line-height:1.6;color:#7a4a00;background:#fff6dd;border:1px solid #ecd28a;border-radius:12px;padding:8px 11px;margin:10px 0 0}'
  + '.hmfilt{padding:14px;margin-bottom:12px}.hmfilt label,.hmgrp>b{display:block;font-size:13.5px;font-weight:700;color:var(--sub);margin:0 0 6px}.hmfilt input[type=search],.hmfilt select{width:100%;box-sizing:border-box;margin-bottom:12px}'
  + '.hmfo{width:100%;justify-content:space-between}.hmfo i{font-style:normal;font-size:12px}.hmgrp{margin-top:14px}.hmchips{display:flex;flex-wrap:wrap;gap:7px}'
  + '.hmchips button{min-height:44px;border-radius:999px;border:1.5px solid #c9d6cd;background:var(--card);color:var(--ink);font-family:inherit;font-size:13.5px;font-weight:700;padding:7px 13px;cursor:pointer;line-height:1.3;text-align:center;overflow-wrap:anywhere}'
  + '.hmchips button small{font-weight:600;color:var(--sub);margin-inline-start:4px}.hmchips button[aria-pressed="true"]{background:#0f6e4d;border-color:#0f6e4d;color:#fff}.hmchips button[aria-pressed="true"] small{color:#d9f2e6}.hmchips button:disabled{opacity:.5;cursor:default}'
  + '.hmhint{font-size:12.5px;line-height:1.6;color:var(--sub);margin:10px 0 0}.hmclr{margin-top:12px}'
  + '.hmc{padding:13px 14px;margin-bottom:10px;border-inline-start:5px solid #9aa5ae}.hmc.hm-l1{border-inline-start-color:#1c8a4e}.hmc.hm-l2{border-inline-start-color:#2b6cc4}.hmc.hm-l3{border-inline-start-color:#c79200}'
  + '.hmh{display:flex;align-items:flex-start;gap:10px}.hmn{flex:1;min-width:0;font-size:16.5px;line-height:1.4;overflow-wrap:anywhere}.hmkm{flex:none;font-size:13.5px;font-weight:800;color:var(--emd);background:#e6f4ec;border-radius:999px;padding:3px 10px;white-space:nowrap}'
  + '.hmne{font-size:13.5px;color:var(--sub);line-height:1.45;overflow-wrap:anywhere;margin-top:1px}.hmtags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}'
  + '.hmb{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:3px 10px 3px 4px;font-size:12.5px;font-weight:800;line-height:1.35;border:1.5px solid}.hmb i{font-style:normal;width:19px;height:19px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff;flex:none}'
  + '.hmb1{background:#e3f6ea;border-color:#1c8a4e;color:#0c4d2a}.hmb1 i{background:#12703c}.hmb2{background:#e4effc;border-color:#2b6cc4;color:#123c78}.hmb2 i{background:#2b6cc4}.hmb3{background:#fff3cc;border-color:#c79200;color:#5e4200}.hmb3 i{background:#7d5a00}.hmb4{background:#eef0f2;border-color:#7b858f;color:#333c45}.hmb4 i{background:#6b7580}'
  + '.hmt{display:inline-block;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700;line-height:1.35;background:#eef3f0;color:#274435}.hmt.op{background:#d9f5e4;color:#0c5a32}.hmt.cl{background:#eceef0;color:#4a545e}.hmt.ex{background:#fde5e3;color:#7c1710}'
  + '.hmad{font-size:14px;line-height:1.55;margin:8px 0 0;overflow-wrap:anywhere}.hmcav{font-size:13px;line-height:1.6;color:#5e4200;background:#fff8e3;border-radius:10px;padding:7px 10px;margin:8px 0 0}.hm-l1 .hmcav{color:#0c4d2a;background:#eaf7ef}'
  + '.hmi{margin:8px 0 0;font-size:13.5px;line-height:1.6}.hmi div{display:flex;gap:8px;padding:2px 0}.hmi dt{flex:none;color:var(--sub);font-weight:700;max-width:46%}.hmi dd{margin:0;flex:1;min-width:0;overflow-wrap:anywhere}'
  + '.hmact{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.hmact .go{background:#0f6e4d;border-color:#0f6e4d;color:#fff}.hmact .sm{min-height:40px;font-size:13px;font-weight:600;color:var(--sub);padding:6px 11px}'
  + '.hmmore{width:100%;margin:2px 0 12px}.hmleg{margin:4px 0 12px;padding:4px 14px}.hmleg summary{min-height:46px;display:flex;align-items:center;font-size:14.5px;font-weight:800;cursor:pointer}.hmleg p{font-size:13.5px;line-height:1.65;margin:0 0 10px}.hmleg .hmb{margin-bottom:4px}'
  + '.hmcred{font-size:12.5px;line-height:1.6;color:var(--sub);margin:0 2px 14px}.hmcred a{color:inherit}.hmcred a,.hmi a,#hm_err a,#hm_msq a{display:inline-block;padding:8px 2px;margin:-8px 0}'
  + '.hmadm{padding:14px;margin:14px 0}.hmadm input,.hmadm select,.hmadm textarea{width:100%;box-sizing:border-box;margin-bottom:8px;font-size:16px}.hmadm label{display:block;font-size:13px;font-weight:700;margin:2px 0 3px}.hmadm .fl{display:flex;flex-wrap:wrap;gap:4px 12px;margin-bottom:8px}.hmadm .fl label{display:inline-flex;align-items:center;gap:5px;font-weight:500;min-height:36px}.hmadm .fl input{width:auto;margin:0}'
  + '.hmadm .it{display:flex;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:8px 0;font-size:13.5px;line-height:1.5}.hmadm .it span{flex:1;min-width:0;overflow-wrap:anywhere}.hmadm .it button,.hmadm .b2{min-height:40px;border-radius:10px;border:1.5px solid #c9d6cd;background:var(--card);color:var(--ink);font-family:inherit;padding:6px 12px;cursor:pointer}'
  + '.hmadm .save{width:100%;min-height:48px;border-radius:14px;border:0;background:#0f6e4d;color:#fff;font-family:inherit;font-size:15.5px;font-weight:800;cursor:pointer}.hmmsg{font-size:13.5px;line-height:1.6;margin:8px 0}'
  + '@media(max-width:340px){.hmcats button{font-size:12.5px}.hmi div{flex-direction:column;gap:0}.hmi dt{max-width:none}}';
  document.head.appendChild(s);
}
// ---- データを読む（/api/places）。6時間は、この端末の写しを使う。読めないときも、写しがあれば出す ----
function load(force){
  if(D.st === 1) return;
  if(!D.api){ try{ var c = JSON.parse(localStorage.getItem(LSKEY) || "null"); if(c && c.d && Array.isArray(c.d.op)){ D.api = c.d; D.at = Number(c.at) || 0; } }catch(_){} }
  if(!force && D.api && Date.now() - D.at < STALE_MS){ D.st = 2; return; }
  D.st = 1;
  // 「もう一度」と、運営が保存したあとは、途中の控え（CDN）を通さずに、取り直す
  fetch("/api/places" + (force ? "?r=" + Date.now() : "")).then(function(r){ if(!r.ok) throw new Error("http"); return r.json(); }).then(function(d){
    if(!d || !Array.isArray(d.op)) throw new Error("shape");
    D.api = { op:d.op, osm:(d.osm && Array.isArray(d.osm.items)) ? d.osm : null }; D.at = Date.now(); D.err = false; D.st = 2; D.items = null;
    try{ localStorage.setItem(LSKEY, JSON.stringify({ at:D.at, d:D.api })); }catch(_){}
  }).catch(function(){ D.err = true; D.st = D.api ? 2 : 3; }).then(function(){ if(ui.tab === "halal") render(); });
}
function hasLoc(){ var p = prayerLoc; return !!(p && typeof p.lat === "number" && typeof p.lng === "number" && isFinite(p.lat) && isFinite(p.lng)); }
// 一覧（場所からの距離・いま開いているか・いちばん近い市区町村も、ここで付ける）
function items(){
  var key = D.at + "|" + halalState + "|" + halalPlaces.length + "|" + (window.jpc ? 1 : 0) + "|" + D.geo;
  if(!D.items || D.key !== key){
    D.items = build(D.api, halalPlaces); D.key = key;
    var J = (typeof jpc !== "undefined") ? jpc : null;
    var PN = (typeof PREF_EN !== "undefined") ? Object.keys(PREF_EN) : [];
    if(J){ D.items.forEach(function(x){ if(x.la === null || x.pf) return; var best = null, km = 30;
      var pa = ""; if(x.ad) PN.some(function(n){ if(x.ad.indexOf(n) >= 0){ pa = n; return true; } return false; });   // 住所に都道府県が書いてあれば、そちらを使う（いちばん近い市区町村は、となりの区になることがある）
      Object.keys(J).forEach(function(k){ J[k].forEach(function(c){ var dl = Math.abs(c[3] - x.la); if(dl > 0.3) return; var d = km2(x.la, x.lo, c[3], c[4]); if(d < km){ km = d; best = [k, c[0], c[1]]; } }); });
      if(best){ x.jc = best; x.pf = prefOf(best[0]); }
      if(pa){ x.pf = pa; x.adp = 1; } }); }
    else if(!D.geo){ D.geo = 1; jpcLoad().then(function(){ D.geo = 2; D.items = null; if(ui.tab === "halal") render(); }, function(){ D.geo = 3; }); }
  }
  var here = hasLoc() ? prayerLoc : null, now = new Date();
  D.items.forEach(function(x){ x.km = (here && x.la !== null) ? km2(here.lat, here.lng, x.la, x.lo) : null; x.open = x.oh ? openNow(x.oh, now) : null; });
  return D.items;
}
function byId(id){ var a = D.items || []; for(var i = 0; i < a.length; i++) if(a[i].id === id) return a[i]; return null; }
function kmTxt(k){ return k < 1 ? T("mAway", { n:String(Math.max(10, Math.round(k * 100) * 10)) }) : T("kmAway", { n:k < 10 ? k.toFixed(1) : String(Math.round(k)) }); }
function filt(){ return { cat:H.cat, pref:halalPref, q:H.q, km:hasLoc() ? H.km : 0, open:H.open, lv:H.lv, price:H.price, f:H.f }; }
function nFilt(){ var n = (H.km && hasLoc() ? 1 : 0) + (H.open ? 1 : 0) + (H.price ? 1 : 0); Object.keys(H.lv).forEach(function(k){ if(H.lv[k]) n++; }); Object.keys(H.f).forEach(function(k){ if(H.f[k]) n++; }); return n; }
function visible(){   // 利用者がブロックした人の投稿は、出さない
  var bl = getBlockedOwners(), hid = [];
  var a = items().filter(function(x){ if(x.lv === 3 && x.owner && x.owner !== currentUser && bl.indexOf(x.owner) >= 0){ if(hid.indexOf(x.owner) < 0) hid.push(x.owner); return false; } return true; });
  return { a:a, hid:hid.length };
}
function placeName(){ var p = prayerLoc; if(!hasLoc()) return ""; if(p.here && !Array.isArray(p.jc)) return t("useLocation"); return Array.isArray(p.jc) ? jcName(p.jc) : (typeof p.name === "string" ? p.name : ""); }
function badge(x){
  if(x.expired) return '<span class="hmt ex">' + esc(T("expired", { d:x.until })) + '</span>';
  return '<span class="hmb hmb' + x.lv + '"><i aria-hidden="true">' + x.lv + '</i>' + esc(T("lv" + x.lv)) + '</span>';
}
function row(k, v, ltr){ return v ? '<div><dt>' + esc(k) + '</dt><dd' + (ltr ? ' dir="ltr" style="text-align:start"' : ' dir="auto"') + '>' + v + '</dd></div>' : ''; }
function cardHtml(x){
  var nm = x.n || T(x.c === "mosque" ? "noNameMosque" : "noNamePrayer"), M = MSQL[lang] || MSQL.en;
  var h = '<div class="card hmc hm-l' + (x.expired ? 4 : x.lv) + '" id="hmc_' + esc(x.id) + '"><div class="hmh"><b class="hmn" dir="auto">' + esc(nm) + '</b>' + (x.km != null ? '<span class="hmkm" dir="ltr">' + esc(kmTxt(x.km)) + '</span>' : '') + '</div>';
  if(x.ne && lang !== "ja") h += '<div class="hmne" dir="auto">' + esc(x.ne) + '</div>';
  h += '<div class="hmtags">' + badge(x) + '<span class="hmt">' + esc(T("c_" + x.c)) + '</span>' + (x.w ? '<span class="hmt">' + esc(T("c_" + x.w)) + '</span>' : '')
    + (x.open === true ? '<span class="hmt op">' + esc(T("openNow")) + '</span>' : x.open === false ? '<span class="hmt cl">' + esc(T("closedNow")) + '</span>' : '')
    + (x.pr ? '<span class="hmt" dir="ltr">' + "¥¥¥".slice(0, x.pr) + '</span>' : '') + '</div>';
  var place = x.ad ? x.ad : (x.pf && !x.jc) ? (lang === "ja" ? x.pf + (x.ci ? " " + x.ci : "") : prefT(x.pf) + (x.ci ? " · " + x.ci : "")) : "";
  if(x.lv !== 4 && x.ad && x.pf) place = (lang === "ja" ? x.pf : prefT(x.pf) + " · ") + (x.ci || "") + x.ad;
  if(place) h += '<p class="hmad" dir="auto">' + esc(place) + '</p>';
  if(x.jc && !x.adp && !(x.ad && x.ad.indexOf(x.jc[1]) >= 0)) h += '<p class="hmad" dir="auto"' + (place ? ' style="margin-top:2px;color:var(--sub);font-size:13px"' : '') + '>' + esc(T("near", { c:jcName(x.jc) })) + '</p>';   // 住所に市区町村が入っていないときだけ、いちばん近い市区町村を出す
  // 確かさの、ひとこと
  if(x.lv === 1 && !x.expired) h += '<p class="hmcav">' + esc(T("lv1s")) + '</p>';
  else if(x.expired) h += '<p class="hmcav">' + esc(T("expiredS")) + '</p>';
  else if(x.lv === 2) h += '<p class="hmcav">' + esc(T("lv2s")) + '</p>';
  else if(x.lv === 3) h += '<p class="hmcav">' + esc(T("lv3s")) + '</p>';
  else h += '<p class="hmcav">' + esc(x.h === "only" ? T("osmOnly") : x.h === "yes" ? T("osmYes") : T("lv4s")) + '</p>';
  var dl = "";
  if(x.lv === 1){ dl += row(T("body"), esc(x.body)) + row(T("scope"), esc(x.scope)) + row(T("certNo"), esc(x.no), 1) + row(T("checked"), esc(x.at), 1) + row(T("until"), esc(x.until), 1); }
  if(x.lv === 2) dl += row(T("checked"), esc(x.at), 1);
  if(x.lv <= 2) dl += row(T("src"), esc(x.src) + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(T("srcLink")) + '</a>' : ''));
  if(x.lv === 3) dl += row(T("src"), esc(T("srcUser")));
  if(x.lv === 4) dl += row(T("src"), esc(T("srcOsm"))) + row(T("edited"), esc(x.t), 1) + row(T("cuisine"), esc(x.cu), 1) + row(T("floor"), esc(x.fl), 1) + row(T("denom"), esc(x.dn ? x.dn.charAt(0).toUpperCase() + x.dn.slice(1) : ""), 1);
  if(x.oh) dl += row(T(x.lv === 4 ? "hoursOsm" : "hours"), esc(x.oh), 1);
  if(x.tel) dl += row(T("tel"), '<a href="tel:' + esc(x.tel) + '">' + esc(x.tel) + '</a>', 1);
  var fl = x.f.map(function(k){ return '<span class="hmt">' + esc(T("f_" + k)) + '</span>'; }).join("");
  if(dl) h += '<dl class="hmi">' + dl + '</dl>';
  if(fl) h += '<div class="hmtags">' + fl + '</div>';
  h += '<div class="hmact"><button type="button" class="go" onclick="hmMap(\'' + esc(x.id) + '\')">' + ic("pin") + ' ' + esc(T("map")) + '</button>';
  if(typeof socReady === "function" && socReady(socAgain) && socOk()) h += '<button type="button" class="hmsh" onclick="hmShare(\'' + esc(x.id) + '\')">' + esc(sx("share", "placeBtn")) + '</button>';   // 共有（2027-01。言葉 /soc/ がそろってから出す）
  if(x.web) h += '<a href="' + esc(x.web) + '" target="_blank" rel="noopener noreferrer">' + esc(T("web")) + '</a>';
  if(x.lv === 4){ var ty = { n:"node", w:"way", r:"relation" }[x.id.charAt(0)]; if(ty) h += '<a class="sm" href="https://www.openstreetmap.org/' + ty + '/' + esc(x.id.slice(1)) + '" target="_blank" rel="noopener noreferrer">' + esc(T("osmLink")) + '</a>'; }
  if(x.lv === 3){
    if((x.owner && x.owner === currentUser) || isAdminUser()) h += '<button type="button" class="sm" onclick="removeHalal(\'' + esc(x.key) + '\')">' + esc(M.del) + '</button>';
    else h += '<button type="button" class="sm" onclick="reportHalal(\'' + esc(x.key) + '\')">' + esc(M.report) + '</button>' + (x.owner ? '<button type="button" class="sm btnblock" onclick="hideHalalOwner(\'' + esc(x.key) + '\')">' + esc(blk("btn")) + '</button>' : '');
  }
  return h + '</div></div>';
}
function listHtml(V){
  V = V || visible();
  var F = filt(), a = sortItems(V.a.filter(function(x){ return match(x, F); })), h = "";
  h += '<div class="listhead" id="hm_count">' + esc(T("count", { n:String(a.length) })) + '</div>';
  if(D.st === 1 && !D.api) h += '<div class="empty" id="hm_wait">' + esc(t("loading")) + '</div>';
  if(D.err) h += '<div class="govnote" id="hm_err">' + esc(T(D.api ? "loadErr" : "loadErr0")) + ' <a href="#" onclick="hmRetry();return false;">' + esc(T("retry")) + '</a></div>';
  if(halalState === "err") h += '<div class="govnote">' + esc((HLL[lang] || HLL.en).loadErr) + '</div>';
  if(V.hid) h += blockNote(V.hid);
  if(F.km){ var np = V.a.filter(function(x){ return x.km == null && match(x, F, "km"); }).length; if(np) h += '<p class="hmhint" id="hm_nopos" style="margin:0 2px 10px">' + esc(T("noPos", { n:String(np) })) + '</p>'; }
  if(!a.length && !(D.st === 1 && !D.api)) h += '<div class="empty" id="hm_none" style="margin-bottom:12px">' + esc(T("none")) + '</div>';
  a.slice(0, H.n).forEach(function(x){ h += cardHtml(x); });
  if(a.length > H.n) h += '<button type="button" class="hmmore" id="hm_more" onclick="hmMore()">' + esc(T("more", { n:String(a.length - H.n) })) + '</button>';
  if(H.cat === "mosque") h += '<div class="govnote" id="hm_msq">' + esc(T("mosqueMore")) + ' <a href="#" onclick="navTo(\'mosque\');return false;">' + esc(T("mosqueGo")) + '</a></div>';
  return h;
}
function chip(id, label, on, n, click, dis){
  return '<button type="button" id="' + id + '" aria-pressed="' + (on ? "true" : "false") + '"' + (dis && !on ? ' disabled' : '') + ' onclick="' + click + '">' + esc(label) + (n == null ? '' : '<small dir="ltr">' + n + '</small>') + '</button>';
}
function page(){
  css();
  var ready = langLoad(lang) & (lang === "en" || langLoad("en"));
  if(!ready || (!HL[lang] && !HL.en)) return '<div class="empty" id="hm_wait0">' + esc(t("loading")) + '</div>';
  if(D.st === 0) load();
  if(halalState === "") openHalalTab();
  var V = visible(), F = filt(), L = HLL[lang] || HLL.en, M = MSQL[lang] || MSQL.en, loc = hasLoc();
  var h = '<div class="listhead">' + esc(T("title")) + '</div><p class="hmlead">' + esc(T("lead")) + '</p>';
  // 場所・分類・Google マップ
  h += '<div class="card hmtop"><div class="hmplace">' + ic("pin") + '<span id="hm_place" dir="auto">' + esc(loc ? T("placeAt", { p:placeName() }) : T("placeNone")) + '</span><button type="button" id="hm_setplace" onclick="placeOpen()">' + esc(T(loc ? "placeChange" : "placeSet")) + '</button></div>';
  var base = V.a.filter(function(x){ return !halalPref || x.pf === halalPref; });
  h += '<div class="hmcats" role="group" aria-label="' + esc(T("cats")) + '">';
  ["all"].concat(CATS).forEach(function(c){ var n = base.filter(function(x){ return inCat(x, c); }).length;
    h += '<button type="button" id="hm_c_' + c + '" aria-pressed="' + (H.cat === c) + '" onclick="hmCat(\'' + c + '\')">' + esc(T("c_" + c)) + '<small dir="ltr">' + n + '</small></button>'; });
  h += '</div><button type="button" class="submit dark hmg" id="hm_g" onclick="hmGoogle()">' + esc(H.cat === "all" ? T("gAll") : T("gBtn", { c:T("c_" + H.cat) })) + '</button><p class="hmgn">' + esc(T("gNote")) + '</p></div>';
  // さがす・しぼりこみ
  var nf = nFilt();
  h += '<div class="card hmfilt"><label for="hm_q">' + esc(T("find")) + '</label><input type="search" id="hm_q" value="' + esc(H.q) + '" oninput="hmQ(this.value)" autocomplete="off" maxlength="40">'
    + '<label for="hm_pref">' + esc(M.pref) + '</label><select id="hm_pref" onchange="hmPref(this.value)">' + areaOptionsHtml(halalPref) + '</select>'
    + '<button type="button" class="hmfo" id="hm_fo" aria-expanded="' + (H.fo ? "true" : "false") + '" onclick="hmFo()"><span>' + esc(nf ? T("filtOn", { n:String(nf) }) : T("filt")) + '</span><i aria-hidden="true">' + (H.fo ? "▲" : "▼") + '</i></button>';
  if(H.fo){
    var S = V.a.filter(function(x){ return match(x, { cat:F.cat, pref:F.pref, q:F.q }); }), cnt = function(f2){ return S.filter(function(x){ return match(x, f2); }).length; };   // 「これを選んだら、何件になるか」
    var G = function(extra){ var o = { cat:F.cat, pref:F.pref, q:F.q, km:F.km, open:F.open, lv:F.lv, price:F.price, f:F.f }; Object.keys(extra).forEach(function(k){ o[k] = extra[k]; }); return o; };
    h += '<div class="hmgrp"><b>' + esc(T("dist")) + '</b>';
    if(loc){ h += '<div class="hmchips">' + chip("hm_km_0", T("distAll"), !H.km, null, "hmKm(0)");
      KMS.forEach(function(k){ h += chip("hm_km_" + k, T("kmMax", { n:String(k) }), H.km === k, cnt(G({ km:k })), "hmKm(" + k + ")"); }); h += '</div>'; }
    else h += '<p class="hmhint" style="margin-top:0">' + esc(T("distNeed")) + '</p>';
    h += '</div><div class="hmgrp"><b>' + esc(T("hours")) + '</b><div class="hmchips">' + chip("hm_open", T("openF"), H.open, cnt(G({ open:true })), "hmOpen()", !cnt(G({ open:true }))) + '</div></div>';
    h += '<div class="hmgrp"><b>' + esc(T("trust")) + '</b><div class="hmchips">';
    [1,2,3,4].forEach(function(l){ var o = {}; o[l] = true; var n = cnt(G({ lv:o })); h += chip("hm_lv_" + l, l + " " + T("lv" + l), !!H.lv[l], n, "hmLv(" + l + ")", !n); });
    h += '</div></div><div class="hmgrp"><b>' + esc(T("price")) + '</b><div class="hmchips">';
    [1,2,3].forEach(function(p){ var n = cnt(G({ price:p })); h += chip("hm_pr_" + p, "¥¥¥".slice(0, p) + " " + T("pr" + p), H.price === p, n, "hmPrice(" + p + ")", !n); });
    h += '</div></div><div class="hmgrp"><b>' + esc(T("conds")) + '</b><div class="hmchips">';
    FLAGS.forEach(function(k){ var o = {}; Object.keys(F.f).forEach(function(q){ o[q] = F.f[q]; }); o[k] = true; var n = cnt(G({ f:o })); h += chip("hm_f_" + k, T("f_" + k), !!H.f[k], n, "hmFlag('" + k + "')", !n); });
    h += '</div></div><p class="hmhint">' + esc(T("zeroNote")) + '</p>' + (nf ? '<button type="button" class="hmclr" id="hm_clr" onclick="hmClear()">' + esc(T("clear")) + '</button>' : '');
  }
  h += '</div><div id="hm_list">' + listHtml(V) + '</div>';
  // 4つの印の意味・出どころ
  h += '<details class="card hmleg" id="hm_leg"><summary>' + esc(T("legend")) + '</summary>';
  [1,2,3,4].forEach(function(l){ h += '<span class="hmb hmb' + l + '"><i aria-hidden="true">' + l + '</i>' + esc(T("lv" + l)) + '</span><p>' + esc(T("lv" + l + "d")) + '</p>'; });
  h += '</details><div class="govnote">' + esc(T("warn")) + '</div>';
  var osm = D.api && D.api.osm;
  h += '<p class="hmcred" id="hm_cred">' + (osm && osm.base ? esc(T("dataAt", { d:osm.base })) + '<br>' : '') + esc(T("credit")) + ' <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors (ODbL)</a></p>';
  // 利用者の投稿（今までの機能）
  h += '<div class="card" style="padding:14px;margin-bottom:12px"><button class="addrow msqadd" id="hm_add" style="margin-top:0" onclick="openHalalForm()">' + esc(L.add) + '</button>' + rulesLinkHtml() + '<p class="hmhint">' + esc(L.note) + '</p></div>';
  if(isAdminUser()) h += admHtml();
  return h;
}
window.halalMapPage = page;
function paintList(){ var b = $("hm_list"); if(b) b.innerHTML = listHtml(); }
window.hmCat = function(c){ if(c !== "all" && CATS.indexOf(c) < 0) return; H.cat = c; H.n = 30; render(); };
window.hmQ = function(v){ H.q = String(v || "").slice(0, 40); H.n = 30; paintList(); };
window.hmPref = function(v){ halalPref = v; H.n = 30; render(); };
window.hmFo = function(){ H.fo = !H.fo; render(); var b = $("hm_fo"); if(b) b.focus(); };
window.hmKm = function(k){ H.km = KMS.indexOf(k) >= 0 ? k : 0; H.n = 30; render(); };
window.hmOpen = function(){ H.open = !H.open; H.n = 30; render(); };
window.hmLv = function(l){ H.lv[l] = !H.lv[l]; H.n = 30; render(); };
window.hmPrice = function(p){ H.price = H.price === p ? 0 : p; H.n = 30; render(); };
window.hmFlag = function(k){ if(FLAGS.indexOf(k) < 0) return; H.f[k] = !H.f[k]; H.n = 30; render(); };
window.hmClear = function(){ H.km = 0; H.open = false; H.lv = {}; H.price = 0; H.f = {}; H.n = 30; render(); };
window.hmMore = function(){ H.n += 30; paintList(); };
window.hmRetry = function(){ D.err = false; load(true); render(); };
window.hmGoogle = function(){ window.open(gUrl(H.cat, halalPref, hasLoc() ? prayerLoc : null), "_blank"); };
window.hmMap = function(id){ var x = byId(id); if(x) window.open(mapUrl(x), "_blank"); };
function socAgain(){ if(ui.tab === "halal" && !socTyping()) render(); }
window.hmShare = function(id){ var x = byId(id); if(!x) return; var nm = x.n || T(x.c === "mosque" ? "noNameMosque" : "noNamePrayer"), ad = x.ad ? (x.pf && x.lv !== 4 ? x.pf + (x.ci || "") : "") + x.ad : (x.pf ? x.pf + (x.ci ? " " + x.ci : "") : ""); sharePlace(nm, ad, mapUrl(x)); };

// ---- 運営だけ：確かめた店（①認証を確かめた・②お店の自己申告）を、登録する・直す・消す ----
var adm = { items:null, st:0, msg:"", edit:"" };
var CAT_JA = { rest:"レストラン", ramen:"ラーメン", yakiniku:"焼肉", sushi:"寿司", super:"スーパー・食材店", butcher:"精肉店", mosque:"モスク", prayer:"礼拝室", hotel:"ホテル" };
var FLAG_JA = { nopork:"豚肉を使わない", noalcohol:"お酒を出さない", utensils:"調理器具を分けている", owner:"ムスリムのオーナー", women:"女性用の礼拝スペース", wudu:"ウドゥーの設備", friday:"金曜礼拝", parking:"駐車場", family:"家族向け" };
function admApi(method, q, body){
  return curToken().then(function(tok){ if(!tok) throw new Error("login");
    return fetch("/api/places" + (q || ""), { method:method, headers:{ "Authorization":"Bearer " + tok, "Content-Type":"application/json" }, body:body ? JSON.stringify(body) : undefined }); })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(!r.ok) throw new Error(d.error || ("http " + r.status)); return d; }); });
}
function admLoad(){ adm.st = 1; admPaint(); admApi("GET", "?list=1").then(function(d){ adm.items = d.items || []; adm.st = 2; admPaint(); }, function(e){ adm.st = 3; adm.msg = "読めませんでした（" + e.message + "）"; admPaint(); }); }
function admPaint(){ var a = $("hm_adm"); if(a) a.outerHTML = admHtml(); }
function admHtml(){
  var today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), e = null;
  if(adm.edit && adm.items) adm.items.forEach(function(x){ if(x.id === adm.edit) e = x; });
  var v = function(k){ return e && e[k] != null ? esc(String(e[k])) : ""; }, sel = function(a, b){ return a === b ? " selected" : ""; };
  var h = '<div class="card hmadm" id="hm_adm"><h3 style="margin:0 0 6px;font-size:15px">運営：確かめた店を登録する</h3><p class="hmhint" style="margin:0 0 10px">「① 認証を確かめた」は、認証書や、認証団体の公式の一覧を、自分の目で見た店だけ。うわさ・ネットの書きこみ・Google マップだけでは、入れません。「② 自己申告」は、お店の人から、直接聞いた内容です。</p>';
  if(e) h += '<p class="hmmsg"><b>直しています：' + esc(e.n) + '</b> <button type="button" class="b2" onclick="hmAdmEdit(\'\')">やめる</button></p>';
  h += '<label for="ha_lv">確かさ</label><select id="ha_lv"><option value="1"' + sel(e && e.lv, 1) + '>① ハラール認証を確かめた</option><option value="2"' + sel(e && e.lv, 2) + '>② お店の自己申告</option></select>'
    + '<label for="ha_name">名前</label><input id="ha_name" maxlength="80" value="' + v("n") + '" autocomplete="off">'
    + '<label for="ha_cat">分類</label><select id="ha_cat">' + Object.keys(CAT_JA).map(function(c){ return '<option value="' + c + '"' + sel(e && e.c, c) + '>' + CAT_JA[c] + '</option>'; }).join("") + '</select>'
    + '<label for="ha_where">どこにあるか（あれば）</label><select id="ha_where"><option value="">—</option><option value="air"' + sel(e && e.w, "air") + '>空港の中</option><option value="sta"' + sel(e && e.w, "sta") + '>駅の中</option><option value="mall"' + sel(e && e.w, "mall") + '>商業施設の中</option></select>'
    + '<label for="ha_pref">都道府県</label><select id="ha_pref">' + areaOptionsHtml(e ? e.pf : "") + '</select>'
    + '<label for="ha_city">市区町村</label><input id="ha_city" maxlength="40" value="' + v("ci") + '" autocomplete="off"><label for="ha_addr">そのあとの住所</label><input id="ha_addr" maxlength="120" value="' + v("ad") + '" autocomplete="off">'
    + '<label for="ha_pos">位置（緯度, 経度。Google マップで、その場所を長押しすると出ます。例: 35.6895, 139.6917）</label><input id="ha_pos" dir="ltr" maxlength="40" value="' + (e && e.la != null ? esc(e.la + ", " + e.lo) : "") + '" autocomplete="off">'
    + '<label for="ha_body">認証の団体（①は、かならず）</label><input id="ha_body" maxlength="80" value="' + v("body") + '" autocomplete="off"><label for="ha_scope">認証の範囲（①は、かならず。例：店全体・ハラールメニューだけ・キッチン）</label><input id="ha_scope" maxlength="120" value="' + v("scope") + '" autocomplete="off">'
    + '<label for="ha_no">認証番号（あれば）</label><input id="ha_no" maxlength="40" value="' + v("no") + '" autocomplete="off">'
    + '<label for="ha_at">確かめた日</label><input id="ha_at" type="date" value="' + (v("at") || today) + '" max="' + today + '"><label for="ha_until">認証の期限（分かるとき）</label><input id="ha_until" type="date" value="' + v("until") + '">'
    + '<label for="ha_src">情報源（みんなに見えます。例：○○協会の公式サイトの一覧・お店に電話で確認）</label><input id="ha_src" maxlength="200" value="' + v("src") + '" autocomplete="off"><label for="ha_url">情報源のページ（https://… あれば）</label><input id="ha_url" dir="ltr" maxlength="200" value="' + v("url") + '" autocomplete="off">'
    + '<label for="ha_oh">営業時間（あれば。例：11:00-22:00 / Mo-Sa 11:00-15:00,17:00-22:00; Su off）</label><input id="ha_oh" dir="ltr" maxlength="160" value="' + v("oh") + '" autocomplete="off">'
    + '<label for="ha_price">値段</label><select id="ha_price"><option value="0">—</option><option value="1"' + sel(e && e.pr, 1) + '>¥ 安い</option><option value="2"' + sel(e && e.pr, 2) + '>¥¥ ふつう</option><option value="3"' + sel(e && e.pr, 3) + '>¥¥¥ 高い</option></select>'
    + '<label for="ha_tel">電話（お店の番号。あれば）</label><input id="ha_tel" dir="ltr" inputmode="tel" maxlength="20" value="' + v("tel") + '" autocomplete="off"><label for="ha_web">お店のホームページ（https://… あれば）</label><input id="ha_web" dir="ltr" maxlength="200" value="' + v("web") + '" autocomplete="off">'
    + '<label>確かめた条件（確かめたものだけ）</label><div class="fl">' + FLAGS.map(function(k){ return '<label><input type="checkbox" id="ha_f_' + k + '"' + (e && e.f && e.f.indexOf(k) >= 0 ? " checked" : "") + '>' + FLAG_JA[k] + '</label>'; }).join("") + '</div>'
    + '<label for="ha_memo">メモ（外には出ません）</label><input id="ha_memo" maxlength="200" value="' + v("memo") + '" autocomplete="off">'
    + '<button type="button" class="save" id="ha_save" onclick="hmAdmSave()">' + (e ? "直した内容を保存する" : "登録する") + '</button><p class="hmmsg" id="ha_msg" role="status">' + esc(adm.msg) + '</p>';
  if(adm.st === 0) h += '<button type="button" class="b2" id="ha_load" onclick="hmAdmLoad()">登録した店を見る</button>';
  else if(adm.st === 1) h += '<p class="hmhint">読み込み中…</p>';
  else if(adm.items) h += '<p class="hmhint" style="margin:6px 0">登録: ' + adm.items.length + ' 件</p>' + adm.items.map(function(x){
    return '<div class="it"><span dir="auto"><b>' + (x.lv === 1 ? "①" : "②") + ' ' + esc(x.n) + '</b>' + (x.expired ? '（期限切れ）' : '') + '<br>' + esc(CAT_JA[x.c] || x.c) + ' ／ ' + esc(x.pf) + esc(x.ci || "") + ' ／ ' + esc(x.at) + (x.until ? ' 〜 ' + esc(x.until) : '') + '</span>'
      + '<button type="button" onclick="hmAdmEdit(\'' + esc(x.id) + '\')">直す</button><button type="button" onclick="hmAdmDel(\'' + esc(x.id) + '\')">消す</button></div>'; }).join("");
  return h + '</div>';
}
window.hmAdmLoad = admLoad;
window.hmAdmEdit = function(id){ adm.edit = id; adm.msg = ""; admPaint(); var a = $("hm_adm"); if(a && a.scrollIntoView) a.scrollIntoView(); };
window.hmAdmSave = function(){
  var v = function(id){ var e = $(id); return e ? e.value.trim() : ""; }, m = $("ha_msg"), say = function(s){ if(m) m.textContent = s; };
  var b = { lv:Number(v("ha_lv")), name:v("ha_name"), cat:v("ha_cat"), where:v("ha_where"), pref:v("ha_pref"), city:v("ha_city"), addr:v("ha_addr"), body:v("ha_body"), scope:v("ha_scope"), no:v("ha_no"), at:v("ha_at"), until:v("ha_until"), src:v("ha_src"), url:v("ha_url"), oh:v("ha_oh"), price:Number(v("ha_price")), tel:v("ha_tel"), web:v("ha_web"), memo:v("ha_memo"),
            f:FLAGS.filter(function(k){ var e = $("ha_f_" + k); return e && e.checked; }) };
  if(adm.edit) b.id = adm.edit;
  var pos = v("ha_pos");
  if(pos){ var pm = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(pos); if(!pm) return say("位置は、「35.6895, 139.6917」の形で入れてください。"); b.la = Number(pm[1]); b.lo = Number(pm[2]); }
  if(b.name.length < 2 || !b.pref || !b.at || b.src.length < 2) return say("名前・都道府県・確かめた日・情報源は、かならず入れてください。");
  if(b.lv === 1 && (b.body.length < 2 || b.scope.length < 2)) return say("「① 認証を確かめた」は、認証の団体と、認証の範囲を、かならず入れてください。");
  if((b.url && !/^https:\/\//.test(b.url)) || (b.web && !/^https:\/\//.test(b.web))) return say("ページの住所は、https:// で始まるものを入れてください。");
  if(b.oh && !parseHours(b.oh)) return say("営業時間の書き方を、読めません。例：11:00-22:00 / Mo-Sa 11:00-15:00,17:00-22:00; Su off（読めないときは、空にしてください）");
  var s = $("ha_save"); if(s) s.disabled = true;
  admApi("POST", "", b).then(function(){ adm.msg = "保存しました（" + b.name + "）。みんなの画面に出るまで、30分ほどかかることがあります。"; adm.edit = ""; admLoad(); load(true); }, function(e){ if(s) s.disabled = false; say("保存できませんでした（" + e.message + "）"); });
};
window.hmAdmDel = function(id){ var x = null; (adm.items || []).forEach(function(q){ if(q.id === id) x = q; }); if(!x || !window.confirm("「" + x.n + "」を消しますか？")) return;
  admApi("DELETE", "?id=" + encodeURIComponent(id)).then(function(){ adm.msg = "消しました（" + x.n + "）。"; if(adm.edit === id) adm.edit = ""; admLoad(); load(true); }, function(e){ adm.msg = "消せませんでした（" + e.message + "）"; admPaint(); }); };
})();
