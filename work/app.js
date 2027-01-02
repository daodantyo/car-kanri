// 求人・賃貸のページ（2027-01。第3段階）。index.html が、求人か賃貸のページを開いたときに読み込む（curatedHtml → workPage）。
// 言葉は /work/l-xx.js（window.__WORKL[xx] = { ui:{…} }）。前からある言葉は、index.html の t("cur…") を、そのまま使う。
//
// 決めごと:
//   ・このアプリは、仕事の紹介（あっせん）も、部屋の仲介も、しない。広告をのせるだけ。連絡は、会社・大家さんに、直接。
//   ・求職者の情報は、集めない。応募フォームは、ない。「お気に入り」は、この端末の中だけ（サーバーに送らない）。
//   ・確認の印は、2つに分ける:「運営が、国のサイトで番号を確かめた」と「確かめていない」。番号があるだけでは、確認済みにしない。
//   ・距離（モスク・ハラールの店まで）は、投稿した人の申告。そう書いて出す。
//   ・上の半分は、画面を使わない計算だけ（tools/work-test.js で試す）。
(function(root){
"use strict";

var PERKS = { jobs:["prayer","hijab","ramadan","foreign","muslim","nonexp","dorm","meal","visa","student"],
              rent:["foreign","muslim","noguar","nodeposit","furnished","family","student","multi"] };   // api/curated.js と、同じにする
var PERKS_OLD = ["prayer","hijab","ramadan","foreign","muslim"];   // 前からある印（言葉は index.html の curPerk_…）
var EMP = ["full","part","contract","other"], JP = ["none","n5","n4","n3","n2","n1"], PAY = ["hour","day","month","year"], POSTER = ["agent","owner","other"];
var OLD_DAYS = 90;   // これより前に出したものには、「古いかもしれない」と出す
var LIC_RE = /[（(]\s*\d{1,2}\s*[)）]\s*第?\s*\d{1,7}\s*号/;

function str(v, max){ return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || 300); }
function pint(v, max){ var n = Number(v); return (typeof v === "number" || (typeof v === "string" && /^\d{1,12}$/.test(v))) && Number.isInteger(n) && n >= 0 && n <= (max || 1e9) ? n : null; }
function pnum(v, max){ var n = Number(v); return (typeof v === "number" || (typeof v === "string" && /^\d{1,3}(\.\d)?$/.test(v))) && isFinite(n) && n >= 0 && n <= (max || 99.9) ? Math.round(n * 10) / 10 : null; }
function opt(v, list){ return list.indexOf(v) >= 0 ? v : ""; }
function corpOk(v){
  var s = String(v || ""); if(!/^[1-9]\d{12}$/.test(s)) return false;
  var sum = 0; for(var i = 0; i < 12; i++) sum += Number(s[12 - i]) * (i % 2 === 0 ? 1 : 2);
  return 9 - (sum % 9) === Number(s[0]);
}
// サーバーから来た1件を、画面で使う形にする（知らない値は、空にする）
function norm(it, kind){
  it = it || {};
  var all = PERKS_OLD.concat(PERKS[kind] || []);
  var x = { kind:kind, sid:/^[a-f0-9]{16}$/.test(String(it.sid || "")) ? String(it.sid) : "", title:str(it.title, 60), place:str(it.place, 80),
            url:/^https:\/\/[^\s<>"'`\\]+\.[^\s<>"'`\\]+$/.test(String(it.url || "")) ? String(it.url) : "", tel:String(it.tel || "").replace(/[^0-9+]/g, "").slice(0, 16),
            perks:(Array.isArray(it.perks) ? it.perks : []).filter(function(p, i, a){ return all.indexOf(p) >= 0 && a.indexOf(p) === i; }),
            note:str(it.note, 300), pref:str(it.pref, 8), vf:/^\d{4}-\d{2}$/.test(String(it.vf || "")) ? String(it.vf) : "",
            checked:/^\d{4}-\d{2}$/.test(String(it.checked || "")) ? String(it.checked) : "", ts:Number(it.ts) > 0 ? Number(it.ts) : 0 };
  if(kind === "jobs"){
    x.company = str(it.company, 60); x.work = str(it.work, 300); x.emp = opt(it.emp, EMP); x.jp = opt(it.jp, JP);
    x.payType = opt(it.payType, PAY); x.payMin = x.payType ? pint(it.payMin, 1e8) : null; x.payMax = x.payType ? pint(it.payMax, 1e8) : null;
    if(!x.payMin){ x.payType = ""; x.payMin = null; x.payMax = null; }
    x.corp = corpOk(it.corp) ? String(it.corp) : "";
    if(!x.corp) x.vf = "";
  } else {
    x.rent = str(it.rent, 60); x.rentYen = pint(it.rentYen, 1e7) || null; x.initYen = pint(it.initYen, 1e8); x.layout = str(it.layout, 20);
    x.st = str(it.st, 40); x.stMin = pint(it.stMin, 120); x.mosqueKm = pnum(it.mosqueKm); x.halalKm = pnum(it.halalKm);
    x.poster = opt(it.poster, POSTER); x.lic = LIC_RE.test(String(it.lic || "")) ? str(it.lic, 50) : "";
    if(!x.lic) x.vf = "";
  }
  return x;
}
// 都道府県: 入っていれば、それ。前の投稿（入っていない）は、場所の文から、さがす
function prefOf(x, prefs){
  if(x.pref && prefs.indexOf(x.pref) >= 0) return x.pref;
  for(var i = 0; i < prefs.length; i++) if(x.place.indexOf(prefs[i]) >= 0) return prefs[i];
  return "";
}
function jpRank(v){ return JP.indexOf(v); }
function ageDays(x, now){ return x.ts ? Math.floor((now - x.ts) / 86400000) : -1; }
function isOld(x, now){ return ageDays(x, now) > OLD_DAYS; }
// しぼりこみ。F: { q, pref, f:{印:true}, vf, fav, emp, jp, payType, payMin, rentMax, walk, mosque }。skip: その条件だけ、見ない（数を数えるとき）
function match(x, F, favs, prefs, skip){
  F = F || {};
  if(F.pref && skip !== "pref" && prefOf(x, prefs || []) !== F.pref) return false;
  if(F.q && skip !== "q"){
    var q = String(F.q).toLowerCase().normalize("NFKC"), hay = [x.title, x.place, x.company, x.work, x.note, x.st, x.layout, x.rent].join(" ").toLowerCase().normalize("NFKC");
    if(!q.split(/\s+/).every(function(w){ return !w || hay.indexOf(w) >= 0; })) return false;
  }
  if(F.vf && skip !== "vf" && !x.vf) return false;
  if(F.fav && skip !== "fav" && !(x.sid && favs && favs.indexOf(x.sid) >= 0)) return false;
  var f = F.f || {};
  for(var k in f) if(f[k] && skip !== "f_" + k && x.perks.indexOf(k) < 0) return false;
  if(x.kind === "jobs"){
    if(F.emp && skip !== "emp" && x.emp !== F.emp) return false;
    if(F.jp && skip !== "jp" && !(x.jp && jpRank(x.jp) <= jpRank(F.jp))) return false;   // 自分のレベルで、できる仕事（いるレベルが、書いてあるものだけ）
    if(F.payType && skip !== "pay"){
      if(x.payType !== F.payType) return false;
      if(F.payMin && (x.payMax || x.payMin) < F.payMin) return false;
    }
  } else {
    if(F.rentMax && skip !== "rent" && !(x.rentYen && x.rentYen <= F.rentMax)) return false;
    if(F.walk && skip !== "walk" && !(x.stMin !== null && x.stMin <= F.walk)) return false;
    if(F.mosque && skip !== "mosque" && !(x.mosqueKm !== null && x.mosqueKm <= F.mosque)) return false;
  }
  return true;
}
// 新しい順（日付のないもの＝運営が手で入れたものは、先に、入れた順のまま）
function sortItems(list){
  return list.map(function(x, i){ return { x:x, i:i }; }).sort(function(a, b){
    if(!a.x.ts !== !b.x.ts) return a.x.ts ? 1 : -1;
    return (b.x.ts - a.x.ts) || (a.i - b.i);
  }).map(function(o){ return o.x; });
}
function active(F){
  F = F || {}; var n = 0;
  ["q","pref","vf","fav","emp","jp","payType","rentMax","walk","mosque"].forEach(function(k){ if(F[k]) n++; });
  Object.keys(F.f || {}).forEach(function(k){ if(F.f[k]) n++; });
  return n;
}
// 送る前の確かめ（api/curated.js と同じ決まり）。いけないところの名前を返す。よければ ""
function check(d){
  if(d.kind === "jobs"){
    if(d.payType || d.payMin !== "" || d.payMax !== ""){
      var lo = pint(String(d.payMin), 1e8), hi = d.payMax === "" ? null : pint(String(d.payMax), 1e8);
      if(PAY.indexOf(d.payType) < 0 || !lo || (d.payMax !== "" && (!hi || hi < lo))) return "alPay";
    }
    if(d.corp && !corpOk(d.corp)) return "alCorp";
  } else {
    if(d.rentYen !== "" && !(pint(String(d.rentYen), 1e7) > 0)) return "alRentYen";
    if(d.initYen !== "" && pint(String(d.initYen), 1e8) === null) return "alNum";
    if(d.stMin !== "" && pint(String(d.stMin), 120) === null) return "alNum";
    if((d.mosqueKm !== "" && pnum(String(d.mosqueKm)) === null) || (d.halalKm !== "" && pnum(String(d.halalKm)) === null)) return "alKm";
    if(d.lic && !LIC_RE.test(d.lic)) return "alLic";
    if(d.poster === "agent" && !d.lic) return "alLicNeed";
  }
  return "";
}
// 送る形にする（空の項目は、送らない）
function payload(d){
  var o = {}; Object.keys(d).forEach(function(k){ var v = d[k]; if(v === "" || v === null || v === undefined) return; o[k] = (["payMin","payMax","rentYen","initYen","stMin"].indexOf(k) >= 0) ? Number(v) : (k === "mosqueKm" || k === "halalKm") ? Number(v) : v; });
  return o;
}
var API = { PERKS:PERKS, PERKS_OLD:PERKS_OLD, EMP:EMP, JP:JP, PAY:PAY, POSTER:POSTER, OLD_DAYS:OLD_DAYS, norm:norm, prefOf:prefOf, jpRank:jpRank, ageDays:ageDays, isOld:isOld,
            match:match, sortItems:sortItems, active:active, check:check, payload:payload, corpOk:corpOk };
if(typeof module !== "undefined" && module.exports){ module.exports = API; return; }
root.WorkX = API;

// ================= ここから下は、画面 =================
// index.html の中のものを使う: lang・ui・render・esc・ic・t・carxLoad・CURATED・CUR_REMOTE・CUR_MINE・CUR_PEND・CUR_BUSY・curApi・curLoggedIn・curLoadMine・curLoadPublic・
// curLoadPending・curWithdraw・curReport・curRemoveApproved・isAdminUser・areaOptionsHtml・prefT・PREF_EN・openModal・closeModal・msqClean・MSQL・halalPref・setTab・needLogin
var WL = root.__WORKL = root.__WORKL || {}, langSt = {};
var VER = 1;
function langLoad(l){
  if(WL[l]) return true;
  if(!langSt[l]){ langSt[l] = 1; carxLoad("/work/l-" + l + ".js?v=" + VER, function(ok){ langSt[l] = (ok && WL[l]) ? 2 : 3; if(ui.tab === "jobs" || ui.tab === "rent") render(); }); }
  return false;
}
function T(k, v){
  var s = (WL[lang] && WL[lang].ui[k]) || (WL.en && WL.en.ui[k]) || k;
  if(v) Object.keys(v).forEach(function(n){ s = s.split("{" + n + "}").join(String(v[n])); });
  return s;
}
// このページだけで使う線のアイコン（index.html の ic() と、同じ太さ・同じ大きさ）
var ICX = { ext:'<path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M12 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5"/>',
            phone:'<path d="M6.6 4h2.9l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v2.9A1.6 1.6 0 0 1 18.4 19 15.4 15.4 0 0 1 5 5.6 1.6 1.6 0 0 1 6.6 4z"/>',
            flag:'<path d="M5 21V4"/><path d="M5 4h12l-2.5 4 2.5 4H5"/>' };
function icx(k){ return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICX[k] + '</svg>'; }
function perkT(p){ return PERKS_OLD.indexOf(p) >= 0 ? t("curPerk_" + p) : T("p_" + p); }
function prefs(){ return Object.keys(PREF_EN); }
function yen(n){ var s = Number(n).toLocaleString("en-US"); return lang === "ja" ? s + "円" : "¥" + s; }
function ltr(s){ return '<span dir="ltr">' + esc(s) + '</span>'; }
function bdi(s){ return s ? '<bdi>' + esc(s) + '</bdi>' : ""; }   // 日本語と、右から左の言葉が、まざっても、順番がくずれないように
function place(x){ return (x.pref && x.place.indexOf(x.pref) < 0 ? bdi(prefT(x.pref)) + " " : "") + bdi(x.place); }
function vfText(k, m){ return esc(T(k, { x:"@@1@@" })).replace("@@1@@", '<bdi class="wknw">' + esc(m) + '</bdi>'); }
function km(n){ return n < 1 ? Math.round(n * 1000) + " m" : n + " km"; }

var ST = { jobs:{ q:"", pref:"", f:{}, vf:false, fav:false, emp:"", jp:"", payType:"", payMin:0, open:false, n:20 },
           rent:{ q:"", pref:"", f:{}, vf:false, fav:false, rentMax:0, walk:0, mosque:0, open:false, n:20 } };
var DRAFT = { jobs:null, rent:null };
var FAV_KEY = "car-work-fav";
function favs(kind){ try{ var o = JSON.parse(localStorage.getItem(FAV_KEY) || "{}"); return Array.isArray(o[kind]) ? o[kind].filter(function(s){ return /^[a-f0-9]{16}$/.test(s); }) : []; } catch(e){ return []; } }
function favSet(kind, list){ try{ var o = JSON.parse(localStorage.getItem(FAV_KEY) || "{}"); if(!o || typeof o !== "object") o = {}; o[kind] = list.slice(0, 200); localStorage.setItem(FAV_KEY, JSON.stringify(o)); } catch(e){} }

function css(){
  if(document.getElementById("wkcss")) return;
  var s = document.createElement("style"); s.id = "wkcss";
  s.textContent = '.wkf{padding:14px;margin-bottom:12px}.wkf input[type=search],.wkf input[type=text],.wkf select{width:100%;box-sizing:border-box;font-size:16px;margin:0 0 8px}'
  + '.wkfo{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px;border:1.5px solid var(--line);border-radius:14px;background:var(--card);color:var(--emd);font-weight:800;font-size:15px;min-height:48px}'
  + '.wkg{font-size:13px;font-weight:800;color:var(--sub);margin:12px 0 6px}.wkch{display:flex;flex-wrap:wrap;gap:8px}'
  + '.wkch button{border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:9px 13px;font-size:14px;font-weight:700;min-height:44px}.wkch button.on{background:var(--em);border-color:var(--em);color:#fff}'
  + '.wkrow{display:flex;gap:8px;align-items:flex-end}.wkrow>*{flex:1;min-width:0}.wkf .wkrow select,.wkf .wkrow input{margin:0;height:48px}.wkch button:disabled{opacity:.45}.wkch button small{font-weight:700;opacity:.75}'
  + '.wkcount{display:inline-block;background:var(--card);border-radius:999px;padding:6px 12px;font-weight:800;font-size:14px;margin:2px 0 10px;color:var(--ink)}'
  + '.wkc{position:relative;padding:16px;margin-bottom:12px}.wkc .wkn{font-size:17px;font-weight:800;line-height:1.35;color:var(--ink);margin:0 52px 6px 0;overflow-wrap:anywhere}[dir=rtl] .wkc .wkn{margin:0 0 6px 52px}'
  + '.wkfav{position:absolute;top:8px;inset-inline-end:8px;width:44px;height:44px;border-radius:50%;border:1.5px solid var(--line);background:var(--card);color:var(--sub);font-size:20px;line-height:1;display:flex;align-items:center;justify-content:center}.wkfav.on{color:#8a5a00;border-color:var(--gold);background:#fff6dc}'
  + '.wkb{display:inline-block;border-radius:14px;line-height:1.45;padding:4px 10px;font-size:12.5px;font-weight:800;margin:0 6px 6px 0}.wknw{white-space:nowrap}.wkb.ok{background:#e3f4ea;color:#12603a;border:1.5px solid #12703c}.wkb.un{background:#eef0f2;color:#3d4650;border:1.5px solid #8b95a1}'
  + '.wkt{display:inline-block;border-radius:999px;background:#e8f1ee;color:#0d4d3a;padding:4px 10px;font-size:12.5px;font-weight:700;margin:0 6px 6px 0}'
  + '.wki{margin:6px 0 0;font-size:14px;line-height:1.6}.wki div{display:flex;gap:8px;padding:2px 0}.wki dt{flex:none;color:var(--sub);font-weight:700;max-width:46%}.wki dd{margin:0;flex:1;min-width:0;overflow-wrap:anywhere}'
  + '.wkold{background:#fff6dc;color:#6b4a00;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.55;margin:8px 0 0}.wkdecl{font-size:12.5px;color:var(--sub);margin:4px 0 0}'
  + '.wkact{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.wkact a,.wkact button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:10px 14px;border-radius:12px;font-weight:800;font-size:14.5px;text-decoration:none;border:1.5px solid var(--line);background:var(--card);color:var(--emd)}'
  + '.wkact a.main{background:var(--em);border-color:var(--em);color:#fff}.wkact button.warn{color:#9a1b1b}.wkact .ic{width:18px;height:18px}'
  + '.wknote{font-size:13.5px;line-height:1.6;color:var(--ink);margin-top:8px}.wknote a{color:var(--emd);display:inline-block;padding:8px 2px;margin:-8px 0}'
  + '.wkform label{display:block}.wkform .wkhint{font-size:12.5px;color:var(--sub);margin:-4px 0 8px;line-height:1.5}.wkform .wksec{font-weight:800;font-size:15px;margin:16px 0 6px;color:var(--emd);border-top:1px solid var(--line);padding-top:12px}'
  + '@media(max-width:340px){.wki div{flex-direction:column;gap:0}.wki dt{max-width:none}.wkrow{flex-direction:column;align-items:stretch}}';
  document.head.appendChild(s);
}

function all(kind){
  var r = CUR_REMOTE[kind];
  var a = (Array.isArray(CURATED[kind]) ? CURATED[kind] : []).concat(Array.isArray(r) ? r : []).filter(function(it){ return it && String(it.title || "").trim(); });
  return sortItems(a.map(function(it){ return norm(it, kind); }));
}
function row(label, html){ return html ? '<div><dt>' + esc(label) + '</dt><dd>' + html + '</dd></div>' : ""; }

function cardHtml(x, mode){   // mode: "" 一覧 / "adm" 運営の確かめ待ち
  var kind = x.kind, jobs = kind === "jobs", fv = favs(kind), h = '<div class="card wkc" id="wk_' + (mode || "c") + '_' + esc(x.sid || "s") + '">';
  if(x.sid && !mode) h += '<button type="button" class="wkfav' + (fv.indexOf(x.sid) >= 0 ? " on" : "") + '" id="wkfav_' + esc(x.sid) + '" aria-pressed="' + (fv.indexOf(x.sid) >= 0) + '" aria-label="' + esc(T("fav")) + '" onclick="wkFav(\'' + kind + '\',\'' + esc(x.sid) + '\')">' + (fv.indexOf(x.sid) >= 0 ? "★" : "☆") + '</button>';
  h += '<div class="wkn" dir="auto">' + esc(x.title) + '</div><div>';
  if(x.vf) h += '<span class="wkb ok">✓ ' + vfText(jobs ? "vfJobs" : "vfRent", x.vf) + '</span>';
  else h += '<span class="wkb un">' + esc(T(jobs ? (x.corp ? "corpUn" : "noCorp") : (x.lic ? "licUn" : "noLic"))) + '</span>';
  if(!jobs && x.poster) h += '<span class="wkt">' + esc(T("poster_" + x.poster)) + '</span>';
  if(jobs && x.emp) h += '<span class="wkt">' + esc(T("emp_" + x.emp)) + '</span>';
  h += '</div>';
  if(x.perks.length) h += '<div>' + x.perks.map(function(p){ return '<span class="chip sky">' + esc(perkT(p)) + '</span>'; }).join(" ") + '</div>';
  var dl = "", pf = prefOf(x, prefs());
  if(jobs){
    dl += row(t("curCompany"), bdi(x.company)) + row(t("curPlace"), place(x))
       + row(T("pay"), x.payType ? bdi(T("pay_" + x.payType)) + " " + ltr(yen(x.payMin) + (x.payMax ? " – " + yen(x.payMax) : (lang === "ja" ? " から" : "+"))) : "") + row(T("jp"), x.jp ? esc(T("jp_" + x.jp)) : "") + row(t("curWork"), bdi(x.work))
       + row(T("corp"), x.corp ? ltr(x.corp) : "");
  } else {
    dl += row(t("curPlace"), place(x))
       + row(t("curRent"), (x.rentYen ? esc(T("perMonth", { a:"@@1@@" })).replace("@@1@@", ltr(yen(x.rentYen))) : "") + (x.rent ? (x.rentYen ? '<br>' : "") + bdi(x.rent) : ""))
       + row(T("init"), x.initYen !== null ? ltr(yen(x.initYen)) : "") + row(T("layout"), bdi(x.layout))
       + row(T("station"), x.st || x.stMin !== null ? bdi(x.st) + (x.stMin !== null ? (x.st ? " · " : "") + bdi(T("walk", { n:x.stMin })) : "") : "")
       + row(T("toMosque"), x.mosqueKm !== null ? ltr(km(x.mosqueKm)) : "") + row(T("toHalal"), x.halalKm !== null ? ltr(km(x.halalKm)) : "")
       + row(T("lic"), bdi(x.lic));
  }
  h += '<dl class="wki">' + dl + '</dl>';
  if(!jobs && (x.mosqueKm !== null || x.halalKm !== null)) h += '<div class="wkdecl">' + esc(T("declared")) + '</div>';
  if(!jobs && x.note) h += '<div class="wknote" dir="auto">' + esc(x.note) + '</div>';
  if(!jobs) h += '<div class="wkdecl">' + esc(t("curRentNote")) + '</div>';
  if(x.checked) h += '<div class="wkdecl">' + esc(t("curChecked").replace("{x}", x.checked)) + '</div>';
  if(!mode && isOld(x, Date.now())) h += '<div class="wkold">' + esc(T(jobs ? "oldJobs" : "oldRent")) + '</div>';
  if((jobs && x.corp) || (!jobs && x.lic)) h += '<div class="wknote">' + esc(T(jobs ? "corpHow" : "licHow")) + ' <a href="' + (jobs ? "https://www.houjin-bangou.nta.go.jp/" : "https://etsuran2.mlit.go.jp/TAKKEN/takkenKensaku.do") + '" target="_blank" rel="noopener noreferrer">' + esc(T(jobs ? "corpSite" : "licSite")) + '</a></div>';
  h += '<div class="wkact">';
  if(x.url) h += '<a class="main" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + icx("ext") + esc(t("curMore")) + '</a>';
  if(x.tel.length >= 8) h += '<a' + (x.url ? "" : ' class="main"') + ' href="tel:' + esc(x.tel) + '">' + icx("phone") + '<span>' + esc(t("curCall")) + '</span> <span dir="ltr">' + esc(x.tel) + '</span></a>';
  if(!mode && !jobs && pf) h += '<button type="button" onclick="wkNear(\'' + esc(pf) + '\')">' + ic("pin") + esc(T("nearMap")) + '</button>';
  if(!mode && x.sid){
    if(isAdminUser()){
      if((jobs && x.corp) || (!jobs && x.lic)) h += '<button type="button" id="wkvf_' + esc(x.sid) + '" onclick="wkVerify(\'' + esc(x.sid) + '\',' + (x.vf ? "false" : "true") + ')">' + (x.vf ? "確認の印を外す" : "番号を確かめた（印を付ける）") + '</button>';
      h += '<button type="button" class="warn" onclick="curRemoveApproved(\'' + esc(x.sid) + '\')">' + esc(t("curRemoveApproved")) + '</button>';
    } else h += '<button type="button" class="warn" id="wkrep_' + esc(x.sid) + '" onclick="curReport(\'' + kind + '\',\'' + esc(x.sid) + '\')">' + icx("flag") + esc((MSQL[lang] || MSQL.en).report) + '</button>';
  }
  return h + '</div></div>';
}

function chip(id, on, label, n, js){ return '<button type="button" id="' + id + '" class="' + (on ? "on" : "") + '" aria-pressed="' + !!on + '"' + (!on && n === 0 ? " disabled" : "") + ' onclick="' + js + '">' + esc(label) + (n === null || on ? "" : ' <small>' + n + '</small>') + '</button>'; }
function filterHtml(kind, list){
  var F = ST[kind], fv = favs(kind), P = prefs(), jobs = kind === "jobs", n = active(F);
  // そのボタンを入れたら、何件になるか（いまの、ほかの条件は、そのまま）
  var cnt = function(patch){ var G = Object.assign({}, F, patch, { f:Object.assign({}, F.f, patch.f || {}) }); return list.filter(function(x){ return match(x, G, fv, P); }).length; };
  var h = '<div class="card wkf" id="wk_filter">'
    + '<label class="wkg" for="wk_q" style="margin-top:0">' + esc(T("search")) + '</label><input type="search" id="wk_q" dir="auto" maxlength="40" value="' + esc(F.q) + '" placeholder="' + esc(T(jobs ? "qJobs" : "qRent")) + '" oninput="wkQ(\'' + kind + '\',this.value)">'
    + '<label class="wkg" for="wk_pref">' + esc(T("area")) + '</label><select id="wk_pref" onchange="wkSet(\'' + kind + '\',\'pref\',this.value)">' + areaOptionsHtml(F.pref) + '</select>'
    + '<button type="button" class="wkfo" id="wk_fo" aria-expanded="' + F.open + '" onclick="wkFo(\'' + kind + '\')"><span>' + esc(T("filters")) + (n ? " (" + n + ")" : "") + '</span><span aria-hidden="true">' + (F.open ? "▲" : "▼") + '</span></button>';
  if(F.open){
    if(jobs){
      h += '<div class="wkg">' + esc(T("empH")) + '</div><div class="wkch">' + EMP.map(function(e){ return chip("wk_emp_" + e, F.emp === e, T("emp_" + e), cnt({ emp:e }), "wkSet('jobs','emp','" + (F.emp === e ? "" : e) + "')"); }).join("") + '</div>'
        + '<label class="wkg" for="wk_jp">' + esc(T("jpH")) + '</label><select id="wk_jp" onchange="wkSet(\'jobs\',\'jp\',this.value)"><option value="">' + esc(T("any")) + '</option>' + JP.map(function(j){ return '<option value="' + j + '"' + (F.jp === j ? " selected" : "") + '>' + esc(T("jpMy_" + j)) + '</option>'; }).join("") + '</select>'
        + '<div class="wkg">' + esc(T("payH")) + '</div><div class="wkrow"><select id="wk_paytype" aria-label="' + esc(T("payH")) + '" onchange="wkSet(\'jobs\',\'payType\',this.value)"><option value="">' + esc(T("any")) + '</option>' + PAY.map(function(p){ return '<option value="' + p + '"' + (F.payType === p ? " selected" : "") + '>' + esc(T("pay_" + p)) + '</option>'; }).join("") + '</select>'
        + '<input type="text" id="wk_paymin" inputmode="numeric" maxlength="10" autocomplete="off" dir="ltr" aria-label="' + esc(T("payMinH")) + '" placeholder="' + esc(T("payMinH")) + '" value="' + (F.payMin || "") + '" onchange="wkSet(\'jobs\',\'payMin\',this.value)"></div>';
    } else {
      h += '<label class="wkg" for="wk_rentmax">' + esc(T("rentMaxH")) + '</label><input type="text" id="wk_rentmax" inputmode="numeric" maxlength="10" autocomplete="off" dir="ltr" placeholder="60000" value="' + (F.rentMax || "") + '" onchange="wkSet(\'rent\',\'rentMax\',this.value)">'
        + '<div class="wkg">' + esc(T("walkH")) + '</div><div class="wkch">' + [5, 10, 15, 20].map(function(m){ return chip("wk_walk_" + m, F.walk === m, T("walkMax", { n:m }), cnt({ walk:m }), "wkSet('rent','walk'," + (F.walk === m ? 0 : m) + ")"); }).join("") + '</div>'
        + '<div class="wkg">' + esc(T("mosqueH")) + '</div><div class="wkch">' + [1, 3, 5].map(function(m){ return chip("wk_mosque_" + m, F.mosque === m, T("kmMax", { n:m }), cnt({ mosque:m }), "wkSet('rent','mosque'," + (F.mosque === m ? 0 : m) + ")"); }).join("") + '</div>';
    }
    h += '<div class="wkg">' + esc(T("condH")) + '</div><div class="wkch">' + PERKS[kind].map(function(p){ var o = {}; o[p] = true; return chip("wk_f_" + p, !!F.f[p], perkT(p), cnt({ f:o }), "wkFlag('" + kind + "','" + p + "')"); }).join("") + '</div>'
      + '<div class="wkg">' + esc(T("moreH")) + '</div><div class="wkch">' + chip("wk_vf", F.vf, T(jobs ? "onlyVfJobs" : "onlyVfRent"), cnt({ vf:true }), "wkSet('" + kind + "','vf'," + !F.vf + ")")
      + chip("wk_fav", F.fav, "★ " + T("onlyFav"), cnt({ fav:true }), "wkSet('" + kind + "','fav'," + !F.fav + ")") + '</div>'
      + (n ? '<div class="wkch" style="margin-top:12px"><button type="button" id="wk_clr" onclick="wkClear(\'' + kind + '\')">' + esc(T("clear")) + '</button></div>' : "");
  }
  return h + '</div>';
}
function listHtml(kind){
  var r = CUR_REMOTE[kind], list = all(kind), F = ST[kind], fv = favs(kind), P = prefs();
  if(!list.length){
    if(r === null) return CUR_REMOTE.err ? '<div class="empty">' + esc(t("curLoadFail")) + '</div>' : '<div class="empty">' + esc(t("loading")) + '</div>';
    return '<div class="empty" id="wk_empty">' + esc(t("curNone")) + '</div>';
  }
  var hit = list.filter(function(x){ return match(x, F, fv, P); });
  var h = '<div class="wkcount" id="wk_count">' + esc(T("count", { n:hit.length })) + '</div>';
  if(!hit.length) return h + '<div class="empty" id="wk_none">' + esc(T("none")) + '</div>';
  hit.slice(0, F.n).forEach(function(x){ h += cardHtml(x, ""); });
  if(hit.length > F.n) h += '<button type="button" class="submit dark" id="wk_more" onclick="wkMore(\'' + kind + '\')">' + esc(t("curMoreList")) + '</button>';
  return h;
}
function mineHtml(kind){
  if(!curLoggedIn() || CUR_MINE.items === null) return (curLoggedIn() && CUR_MINE.err) ? '<div class="govnote">' + esc(t("curLoadFail")) + '</div>' : "";
  var items = CUR_MINE.items.filter(function(x){ return x && x.kind === kind; });
  if(!items.length) return "";
  var h = '<div class="listhead">' + esc(t("curMineTitle")) + '</div>';
  items.forEach(function(it){ var x = norm(it, kind);
    h += '<div class="card advcard curmine" id="wk_mine_' + esc(x.sid) + '"><div class="advname" dir="auto">' + esc(x.title) + '</div><div class="advsub" dir="auto">' + esc(x.place) + '</div>'
      + '<div class="advsub">' + esc(t(it.live ? "curMineLive" : "curMineNote")) + '</div>'
      + '<div class="currow"><button type="button" class="advbtn curdel" onclick="curWithdraw(\'' + esc(x.sid) + '\')">' + esc(t("curWithdraw")) + '</button></div></div>';
  });
  return h;
}
function admHtml(kind){   // 運営だけ（日本語だけ）
  if(!isAdminUser()) return "";
  var h = '<div class="listhead">' + esc(t("curAdmTitle")) + '</div>';
  if(CUR_PEND.st === "err") return h + '<div class="govnote">' + esc(t("curLoadFail")) + '</div>';
  var items = CUR_PEND.items.filter(function(x){ return x && x.kind === kind; });
  if(!items.length && CUR_PEND.st === "ok") return h + '<div class="govnote">' + esc(t("curAdmNone")) + '</div>';
  items.forEach(function(it){ var x = norm(it, kind), num = kind === "jobs" ? x.corp : x.lic;
    if(!x.sid || !/^[A-Za-z0-9_-]{1,128}$/.test(String(it.uid))) return;   // 形のおかしいものは、出さない（ボタンの中に、そのまま入るため）
    h += cardHtml(x, "adm") + '<div class="card advcard curadm">' + (it.msg ? '<div class="advsub" dir="auto">' + esc(t("curAdmMsg")) + ': ' + esc(String(it.msg)) + '</div>' : "")
      + (num ? '<label class="chk"><input type="checkbox" id="wkadm_vf_' + esc(x.sid) + '"><span>' + (kind === "jobs" ? "法人番号を、国税庁のサイトで確かめた（会社の名前・住所が合っている）" : "免許番号を、国土交通省の検索で確かめた（会社の名前が合っている）") + '</span></label>' : '<div class="advsub">番号が入っていないので、「確認済み」の印は、付けられません。</div>')
      + '<div class="currow"><button type="button" class="advbtn tel" id="wkadm_ok_' + esc(x.sid) + '" onclick="wkDecide(\'approve\',\'' + esc(String(it.uid)) + '\',\'' + esc(x.sid) + '\')">' + esc(t("curApprove")) + '</button>'
      + '<button type="button" class="advbtn curdel" onclick="wkDecide(\'reject\',\'' + esc(String(it.uid)) + '\',\'' + esc(x.sid) + '\')">' + esc(t("curReject")) + '</button></div></div>';
  });
  if(CUR_PEND.more) h += '<button type="button" class="submit dark" onclick="curLoadPending(' + (CUR_PEND.skip + 10) + ')">' + esc(t("curMoreList")) + '</button>';
  return h;
}

root.workPage = function(kind){
  css();
  if(!langLoad("en") | !langLoad(lang)) return '<div class="empty" id="wk_wait">' + esc(t("loading")) + '</div>';
  var jobs = kind === "jobs";
  var h = '<div class="listhead">' + esc(t(jobs ? "curTitleJobs" : "curTitleRent")) + '</div>'
    + '<div class="card advlead">' + esc(t(jobs ? "curLeadJobs" : "curLeadRent")) + '<div class="free noref" id="' + (jobs ? "cur_noref" : "wk_noref") + '">' + esc(jobs ? t("curJobsNote") : T("rentNoRef")) + '</div>'
    + '<div class="free">' + esc(T(jobs ? "directJobs" : "directRent")) + '</div></div>';
  h += curLoggedIn() ? '<div class="curbar"><button type="button" class="submit dark" id="wk_post" onclick="wkOpenForm(\'' + kind + '\')">' + esc(t(jobs ? "curInputJobs" : "curInputRent")) + '</button></div>' : '<div class="govnote">' + esc(t("curNeedLogin")) + '</div>';
  h += '<div id="wk_mine">' + mineHtml(kind) + '</div><div id="wk_adm">' + admHtml(kind) + '</div>';
  var list = all(kind);
  if(list.length) h += '<div id="wk_fwrap">' + filterHtml(kind, list) + '</div>';
  return h + '<div id="wk_list">' + listHtml(kind) + '</div>';
};
// 読み込みが終わったとき（index.html の curRefresh から呼ばれる）。入力の途中の内容を、消さないように、場所ごとに描き直す
API.refresh = function(){
  var kind = ui.tab; if(kind !== "jobs" && kind !== "rent") return false;
  if(!document.getElementById("wk_list")) return false;
  var a = document.getElementById("wk_mine"), b = document.getElementById("wk_adm"), c = document.getElementById("wk_list"), d = document.getElementById("wk_fwrap");
  if(a) a.innerHTML = mineHtml(kind); if(b) b.innerHTML = admHtml(kind);
  var list = all(kind);
  if(!d && list.length){ render(); return true; }   // はじめて一覧が来た: しぼりこみの箱ごと、描く
  if(d && document.activeElement && document.activeElement.id === "wk_q"){ /* 入力中は、箱を描き直さない */ } else if(d) d.innerHTML = list.length ? filterHtml(kind, list) : "";
  if(c) c.innerHTML = listHtml(kind);
  return true;
};
// 描き直し。しぼりこみの箱は、次の瞬間に、1回だけ描く（数字の欄から出る「変わった」の知らせの途中で、その欄を消さないため）。
// 描き直したあと、さっきまでいた欄・ボタンに、戻る（キーボードで使う人のため）
var redrawT = 0;
function redraw(kind, keepFilter){
  var c = document.getElementById("wk_list");
  if(c) c.innerHTML = listHtml(kind);
  if(keepFilter) return;
  clearTimeout(redrawT);
  redrawT = setTimeout(function(){
    var d = document.getElementById("wk_fwrap"); if(!d || (ui.tab !== "jobs" && ui.tab !== "rent")) return;
    var a = document.activeElement, id = a && d.contains(a) ? a.id : "";
    d.innerHTML = filterHtml(ui.tab, all(ui.tab));
    var e = id && document.getElementById(id); if(e && !e.disabled){ try{ e.focus({ preventScroll:true }); } catch(_){} }
  }, 0);
}
root.wkQ = function(kind, v){ ST[kind].q = String(v || "").slice(0, 40); ST[kind].n = 20; redraw(kind, true); };
root.wkSet = function(kind, k, v){
  var F = ST[kind];
  if(k === "payMin" || k === "rentMax" || k === "walk" || k === "mosque"){ v = Math.max(0, Math.floor(Number(String(v).normalize("NFKC").replace(/[,\s円¥]/g, "")) || 0)); }
  F[k] = v; F.n = 20;
  if(k === "payType" && !v) F.payMin = 0;
  redraw(kind);
};
root.wkFlag = function(kind, p){ var F = ST[kind]; F.f[p] = !F.f[p]; F.n = 20; redraw(kind); };
root.wkFo = function(kind){ ST[kind].open = !ST[kind].open; redraw(kind); };
root.wkClear = function(kind){ var o = ST[kind].open; ST[kind] = kind === "jobs" ? { q:"", pref:"", f:{}, vf:false, fav:false, emp:"", jp:"", payType:"", payMin:0, open:o, n:20 } : { q:"", pref:"", f:{}, vf:false, fav:false, rentMax:0, walk:0, mosque:0, open:o, n:20 }; redraw(kind); };
root.wkMore = function(kind){ ST[kind].n += 20; redraw(kind, true); };
root.wkFav = function(kind, sid){
  var a = favs(kind), i = a.indexOf(sid); if(i >= 0) a.splice(i, 1); else a.unshift(sid);
  favSet(kind, a); redraw(kind);
  var b = document.getElementById("wkfav_" + sid); if(b) b.focus();
};
// 賃貸: その都道府県の、モスク・ハラールの店を見る（ハラールマップを、その地域で開く）
root.wkNear = function(pref){ try{ halalPref = pref; } catch(e){} setTab("halal", 1); };

// ---- 入れる画面 ----
function fld(id, label, html, hint){ return '<label for="' + id + '">' + label + '</label>' + html + (hint ? '<div class="wkhint">' + esc(hint) + '</div>' : ""); }
root.wkOpenForm = function(kind){
  if(!curLoggedIn()){ alert(t("curAlLogin")); return; }
  var d = DRAFT[kind] || {}, jobs = kind === "jobs", star = ' <span class="req" aria-hidden="true">*</span>';
  var val = function(k){ return esc(d[k] == null ? "" : String(d[k])); };
  var sel = function(id, k, list, pre){ return '<select id="' + id + '"><option value="">' + esc(T("notSay")) + '</option>' + list.map(function(o){ return '<option value="' + o + '"' + (d[k] === o ? " selected" : "") + '>' + esc(T(pre + o)) + '</option>'; }).join("") + '</select>'; };
  var num = function(id, k, ph){ return '<input type="text" id="' + id + '" inputmode="numeric" maxlength="12" autocomplete="off" dir="ltr" placeholder="' + ph + '" value="' + val(k) + '">'; };
  var perks = PERKS[kind].map(function(p){ return '<label class="chk"><input type="checkbox" name="wf_perk" value="' + p + '"' + ((d.perks || []).indexOf(p) >= 0 ? " checked" : "") + '><span>' + esc(perkT(p)) + '</span></label>'; }).join("");
  var m0 = document.getElementById("modal"); if(m0) m0.remove();
  var h = '<div class="overlay" onclick="closeModal(event)"><div class="sheet wkform" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>' + esc(t(jobs ? "curFormJobs" : "curFormRent")) + '</h2><button class="xbtn" aria-label="' + esc(T("close")) + '" onclick="closeModal()">✕</button></div>'
    + fld("wf_title", esc(t(jobs ? "curFTitleJobs" : "curFTitleRent")) + star, '<input type="text" id="wf_title" maxlength="60" dir="auto" value="' + val("title") + '">')
    + (jobs ? fld("wf_company", esc(t("curFCompany")), '<input type="text" id="wf_company" maxlength="60" dir="auto" value="' + val("company") + '">') : "")
    + fld("wf_pref", esc(T("fPref")), '<select id="wf_pref">' + areaOptionsHtml(d.pref || "").replace(/<option value=""[^>]*>[^<]*<\/option>/, '<option value="">' + esc(T("notSay")) + '</option>') + '</select>')
    + fld("wf_place", esc(t("curFPlace")) + star, '<input type="text" id="wf_place" maxlength="80" dir="auto" value="' + val("place") + '">');
  if(jobs){
    h += fld("wf_work", esc(t("curFWork")) + star, '<textarea class="protext" id="wf_work" maxlength="300" dir="auto">' + val("work") + '</textarea>')
      + fld("wf_emp", esc(T("empH")), sel("wf_emp", "emp", EMP, "emp_"))
      + fld("wf_jp", esc(T("fJp")), sel("wf_jp", "jp", JP, "jp_"))
      + '<div class="wksec">' + esc(T("pay")) + '</div>'
      + fld("wf_paytype", esc(T("fPayType")), sel("wf_paytype", "payType", PAY, "pay_"))
      + '<div class="wkrow"><div>' + fld("wf_paymin", esc(T("fPayMin")), num("wf_paymin", "payMin", "1200")) + '</div><div>' + fld("wf_paymax", esc(T("fPayMax")), num("wf_paymax", "payMax", "1500")) + '</div></div>';
  } else {
    h += fld("wf_rent", esc(t("curFRent")) + star, '<input type="text" id="wf_rent" maxlength="60" dir="auto" value="' + val("rent") + '">')
      + '<div class="wkrow"><div>' + fld("wf_rentyen", esc(T("fRentYen")), num("wf_rentyen", "rentYen", "60000")) + '</div><div>' + fld("wf_inityen", esc(T("fInitYen")), num("wf_inityen", "initYen", "120000")) + '</div></div>'
      + fld("wf_layout", esc(T("layout")), '<input type="text" id="wf_layout" maxlength="20" dir="auto" placeholder="1K" value="' + val("layout") + '">')
      + '<div class="wkrow"><div>' + fld("wf_st", esc(T("fSt")), '<input type="text" id="wf_st" maxlength="40" dir="auto" value="' + val("st") + '">') + '</div><div>' + fld("wf_stmin", esc(T("fStMin")), num("wf_stmin", "stMin", "7")) + '</div></div>'
      + '<div class="wkrow"><div>' + fld("wf_mosque", esc(T("fMosqueKm")), '<input type="text" id="wf_mosque" inputmode="decimal" maxlength="4" dir="ltr" placeholder="0.8" value="' + val("mosqueKm") + '">') + '</div><div>' + fld("wf_halal", esc(T("fHalalKm")), '<input type="text" id="wf_halal" inputmode="decimal" maxlength="4" dir="ltr" placeholder="1.2" value="' + val("halalKm") + '">') + '</div></div>'
      + '<div class="wkhint">' + esc(T("fKmHint")) + '</div>'
      + fld("wf_note", esc(t("curFNote")), '<textarea class="protext" id="wf_note" maxlength="300" dir="auto">' + val("note") + '</textarea>');
  }
  h += '<label>' + esc(t("curFPerks")) + '</label>' + perks
    + '<div class="wksec">' + esc(T(jobs ? "secCorp" : "secLic")) + '</div>'
    + (jobs ? fld("wf_corp", esc(T("fCorp")), '<input type="text" id="wf_corp" inputmode="numeric" maxlength="17" dir="ltr" value="' + val("corp") + '">', T("fCorpHint"))
            : fld("wf_poster", esc(T("fPoster")), sel("wf_poster", "poster", POSTER, "poster_")) + fld("wf_lic", esc(T("fLic")), '<input type="text" id="wf_lic" maxlength="50" dir="auto" placeholder="東京都知事（3）第12345号" value="' + val("lic") + '">', T("fLicHint")))
    + '<div class="wksec">' + esc(T("secContact")) + '</div>'
    + fld("wf_tel", esc(t("curFTel")), '<input type="text" id="wf_tel" maxlength="16" dir="ltr" inputmode="tel" value="' + val("tel") + '">')
    + fld("wf_url", esc(t("curFUrl")), '<input type="text" id="wf_url" maxlength="200" dir="ltr" inputmode="url" value="' + val("url") + '">')
    + '<div class="prohint">' + esc(t("curFHint")) + '</div>'
    + fld("wf_msg", esc(t("curFMsg")), '<textarea class="protext" id="wf_msg" maxlength="300" dir="auto">' + val("msg") + '</textarea>')
    + '<div class="prohint" id="wf_rule">' + esc(T(jobs ? "fRuleJobs" : "fRuleRent")) + '</div>'
    + '<label class="chk"><input type="checkbox" id="wf_ok"><span>' + esc(t("curFAgree")) + '</span></label>'
    + '<button type="button" class="submit applygo" id="wf_send" onclick="wkSubmit(\'' + kind + '\')">' + esc(t("curFSend")) + '</button></div></div>';
  openModal(h);
};
function formRead(kind){
  var g = function(id){ var e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; };
  var half = function(s){ return s.normalize("NFKC").replace(/[,，\s]/g, ""); };
  var d = { kind:kind, title:msqClean(g("wf_title"), 60), place:msqClean(g("wf_place"), 80), pref:g("wf_pref"),
            tel:g("wf_tel").normalize("NFKC").replace(/[^0-9+]/g, "").slice(0, 16), url:msqClean(g("wf_url"), 200),
            perks:Array.prototype.map.call(document.querySelectorAll('input[name="wf_perk"]:checked'), function(e){ return e.value; }), msg:msqClean(g("wf_msg"), 300) };
  if(kind === "jobs"){
    d.company = msqClean(g("wf_company"), 60); d.work = msqClean(g("wf_work"), 300); d.emp = g("wf_emp"); d.jp = g("wf_jp");
    d.payType = g("wf_paytype"); d.payMin = half(g("wf_paymin")); d.payMax = half(g("wf_paymax")); d.corp = half(g("wf_corp")).replace(/-/g, "");
  } else {
    d.rent = msqClean(g("wf_rent"), 60); d.note = msqClean(g("wf_note"), 300); d.rentYen = half(g("wf_rentyen")); d.initYen = half(g("wf_inityen"));
    d.layout = msqClean(g("wf_layout"), 20); d.st = msqClean(g("wf_st"), 40); d.stMin = half(g("wf_stmin"));
    d.mosqueKm = half(g("wf_mosque")); d.halalKm = half(g("wf_halal")); d.poster = g("wf_poster"); d.lic = msqClean(g("wf_lic"), 50);
  }
  return d;
}
root.wkSubmit = async function(kind){
  if(CUR_BUSY || !document.getElementById("wf_title")) return;
  var d = formRead(kind); DRAFT[kind] = d;   // 送れなかったときのために、書いた内容を持っておく
  var bad = "";
  if(d.title.length < 2 || d.place.length < 2 || (kind === "jobs" ? d.work.length < 2 : d.rent.length < 2)) bad = t("curAlFields");
  else if(d.url && !/^https:\/\/[^\s<>"'`\\]+\.[^\s<>"'`\\]+$/.test(d.url)) bad = t("curAlUrl");
  else if(d.tel && !/^\+?\d{8,15}$/.test(d.tel)) bad = t("curAlTel");
  else if(!d.url && !d.tel) bad = t("curAlContact");
  else { var c = check(d); if(c) bad = T(c); }
  if(bad){ alert(bad); return; }
  var ok = document.getElementById("wf_ok");
  if(!ok || !ok.checked){ alert(t("curAlAgree")); return; }
  CUR_BUSY = true;
  var btn = document.getElementById("wf_send"); if(btn) btn.disabled = true;
  var x = await curApi("POST", "", payload(d), true);
  CUR_BUSY = false;
  if(x.status === 200){ DRAFT[kind] = null; closeModal(); alert(t("curSent")); await curLoadMine(); return; }
  if(btn) btn.disabled = false;
  alert(t(x.status === 429 ? "curWait" : x.status === 409 ? "curFull" : x.status === 400 ? "curAlFields" : (x.status === 0 || x.status === 401) ? "curAlLogin" : "curSendFail"));
};
// 運営: 出す（番号を確かめたときは、印を付ける）・消す
root.wkDecide = async function(what, uid, sid){
  if(CUR_BUSY || !isAdminUser()) return;
  var c = document.getElementById("wkadm_vf_" + sid), body = { uid:uid, sid:sid };
  if(what === "approve" && c && c.checked) body.vf = true;
  CUR_BUSY = true;
  var x = await curApi("POST", "?" + what + "=1", body, true);
  CUR_BUSY = false;
  if(x.status === 200){ await curLoadPending(0); if(what === "approve") await curLoadPublic(); } else alert(t("curSendFail"));
};
root.wkVerify = async function(sid, on){
  if(CUR_BUSY || !isAdminUser()) return;
  if(on && !confirm("国のサイトで、番号と、会社の名前が合っていることを、確かめましたか？")) return;
  CUR_BUSY = true;
  var x = await curApi("POST", "?verify=1", { sid:sid, on:!!on }, true);
  CUR_BUSY = false;
  if(x.status === 200) await curLoadPublic(); else alert(t("curSendFail"));
};
})(typeof window !== "undefined" ? window : this);
