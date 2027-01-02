// 「安全・くらし」（/life/app.js と api/quake.js）の試験。外へは、つながない。
//   node tools/life-test.js
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..");
const A = require(path.join(ROOT, "life", "app.js"));
const H = require(path.join(ROOT, "api", "quake.js")), T = H._test;
let pass = 0, bad = 0;
function ok(name, cond, more){ if(cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 400)); } }
function eq(name, a, b){ ok(name, JSON.stringify(a) === JSON.stringify(b), { got:a, want:b }); }
const read = function(f){ return fs.readFileSync(path.join(ROOT, f), "utf8"); };
const LANGS = ["ja","en","ar","ur","id","bn","ms","tr","fa","uz"];

// ---------- 1. 言葉: 10の言葉に、同じ名前・同じ穴（{n} など）がある ----------
const W = A.WORDS, keys = Object.keys(W.ja);
eq("10 languages", Object.keys(W).sort(), LANGS.slice().sort());
LANGS.forEach(function(l){
  eq("same keys " + l, Object.keys(W[l]).sort(), keys.slice().sort());
  keys.forEach(function(k){
    const a = (W.ja[k].match(/\{[a-z]\}/g) || []).sort().join(), b = (String(W[l][k]).match(/\{[a-z]\}/g) || []).sort().join();
    ok("placeholders " + l + "." + k, a === b, [a, b]);
    ok("not empty " + l + "." + k, String(W[l][k]).trim().length > 0);
    ok("no html " + l + "." + k, !/[<>]/.test(W[l][k]));
  });
  // 電話番号・数字を、文の中に、書きまちがえていない（番号は、TEL から出す。文には、入れない）
  ok("no phone numbers in text " + l, !keys.some(function(k){ return /0570|050-3816|\b110\b|\b119\b/.test(W[l][k]); }));
  // 「3か月」「90日」の数字が、どの言葉にも入っている（ペルシア語・ベンガル語は、その言葉の数字）
  ok("rule says 3 months " + l, /3|٣|۳|৩/.test(W[l].zrRule) && /6|٦|۶|৬/.test(W[l].zrRule) && /16|١٦|۱۶|১৬/.test(W[l].zrRule), W[l].zrRule);
  ok("home notice says 90 days " + l, /90|٩٠|۹۰|৯০/.test(W[l].zrTopNote), W[l].zrTopNote);
  ok("24 hours " + l, /24|٢٤|۲۴|২৪/.test(W[l].tsNone) && /24|٢٤|۲۴|২৪/.test(W[l].emHotD));
  ok("7 days " + l, /7|٧|۷|৭/.test(W[l].oH));
});
// 公式の数字（出どころは、android/PLAY.md）
eq("phone numbers", A.TEL, { police:"110", fire:"119", dial171:"171", hot:"050-3816-2787", isa:"0570-013904", fresc:"0570-011000" });
Object.keys(A.URLS).forEach(function(k){ ok("official url " + k, /^https:\/\/(www\.jma\.go\.jp|www\.data\.jma\.go\.jp|www\.moj\.go\.jp|www\.web171\.jp)\//.test(A.URLS[k]), A.URLS[k]); });
ok("hours in ja text", /8:30〜17:15/.test(W.ja.askIsaD) && /9:00〜17:00/.test(W.ja.askFrD));
LANGS.forEach(function(l){ ok("hours " + l, /8:30|۸:۳۰|৮:৩০/.test(W[l].askIsaD) && /17:15|۱۷:۱۵|১৭:১৫/.test(W[l].askIsaD) && /9:00|۹:۰۰|৯:০০/.test(W[l].askFrD) && /17:00|۱۷:۰۰|১৭:০০/.test(W[l].askFrD), [W[l].askIsaD, W[l].askFrD]); });

// ---------- 2. 日付の計算（在留期間） ----------
eq("dateOk", [A.dateOk("2027-02-28"), A.dateOk("2027-02-29"), A.dateOk("2028-02-29"), A.dateOk("2027-13-01"), A.dateOk("1999-12-31"), A.dateOk("2101-01-01"), A.dateOk("2027-1-1"), A.dateOk(""), A.dateOk(null), A.dateOk("2027-04-31")], [true, false, true, false, false, false, false, false, false, false]);
eq("daysLeft", [A.daysLeft("2027-01-02", "2027-01-02"), A.daysLeft("2027-01-03", "2027-01-02"), A.daysLeft("2027-01-01", "2027-01-02"), A.daysLeft("2028-01-02", "2027-01-02"), A.daysLeft("2027-03-01", "2027-01-02"), A.daysLeft("x", "2027-01-02")], [0, 1, -1, 365, 58, null]);
eq("monthsBefore", [A.monthsBefore("2027-05-31", 3), A.monthsBefore("2027-04-10", 3), A.monthsBefore("2027-02-15", 3), A.monthsBefore("2027-03-31", 3), A.monthsBefore("2028-05-30", 3), A.monthsBefore("2027-05-30", 3), A.monthsBefore("2027-01-01", 3), A.monthsBefore("bad", 3)], ["2027-02-28", "2027-01-10", "2026-11-15", "2026-12-31", "2028-02-29", "2027-02-28", "2026-10-01", ""]);
eq("zrInfo far", A.zrInfo("2027-06-30", "2027-01-02"), { left:179, from:"2027-03-30", can:false, near:false });
eq("zrInfo first day you can apply", A.zrInfo("2027-04-02", "2027-01-02"), { left:90, from:"2027-01-02", can:true, near:true });
eq("zrInfo day before", A.zrInfo("2027-04-03", "2027-01-02"), { left:91, from:"2027-01-03", can:false, near:false });
eq("zrInfo today", A.zrInfo("2027-01-02", "2027-01-02"), { left:0, from:"2026-10-02", can:true, near:true });
eq("zrInfo over", A.zrInfo("2026-12-31", "2027-01-02"), { left:-2, from:"2026-09-30", can:false, near:true });
eq("zrInfo bad", A.zrInfo("2027-02-30", "2027-01-02"), null);
eq("zrRead", [A.zrRead('{"d":"2027-03-01"}'), A.zrRead('{"d":"2027-02-30"}'), A.zrRead("null"), A.zrRead("{"), A.zrRead('{"d":["2027-03-01"]}'), A.zrRead('"2027-03-01"'), A.zrRead(null)], ["2027-03-01", "", "", "", "", "", ""]);
eq("today", A.today(new Date(2027, 0, 2, 23, 59)), "2027-01-02");
ok("storage key is deleted with the account", /"car-work-fav", "car-zairyu"\]/.test(read("index.html")) && A.ZKEY === "car-zairyu");

// ---------- 3. 震度・時刻 ----------
eq("shTxt ja", ["1","2","3","4","5-","5+","6-","6+","7","0","8","","5"].map(function(m){ return A.shTxt(m, true); }), ["1","2","3","4","5弱","5強","6弱","6強","7","","","",""]);
eq("shTxt other", ["5-","5+","6-","6+","7"].map(function(m){ return A.shTxt(m, false); }), ["5−","5+","6−","6+","7"]);
eq("lvl order", ["1","2","3","4","5-","5+","6-","6+","7"].map(A.lvl), [1,2,3,4,5,6,7,8,9]);
eq("jst", [A.jst("2027-01-02T09:13:00+09:00"), A.jst("2027-01-01T15:30:00Z"), A.jst("2026-12-31T23:59:00+09:00"), A.jst("x")], ["2027-01-02 09:13", "2027-01-02 00:30", "2026-12-31 23:59", ""]);
eq("jmaLang", LANGS.map(A.jmaLang), ["en","en","en","en","id","en","en","en","en","en"]);

// ---------- 4. 津波の文字の読み方 ----------
eq("tsLevel", [A.tsLevel(["津波予報（若干の海面変動）"]), A.tsLevel(["津波注意報"]), A.tsLevel(["津波注意報", "津波警報"]), A.tsLevel(["大津波警報", "津波注意報"]), A.tsLevel(["津波注意報解除"]), A.tsLevel(["津波警報解除", "津波注意報"]), A.tsLevel([]), A.tsLevel(null), A.tsLevel(["大津波警報：発表"])], [0, 1, 2, 3, 0, 1, 0, 0, 3]);
const NOW = Date.parse("2027-01-02T12:00:00+09:00");
eq("fresh", [!!A.fresh([{ rdt:"2027-01-02T11:00:00+09:00" }], NOW, 24), !!A.fresh([{ rdt:"2027-01-01T12:00:01+09:00" }], NOW, 24), !!A.fresh([{ rdt:"2027-01-01T12:00:00+09:00" }], NOW, 24), !!A.fresh([{ rdt:"2026-12-18T22:00:00+09:00" }], NOW, 24), !!A.fresh([], NOW, 24), !!A.fresh(null, NOW, 24), !!A.fresh([{ rdt:"bad" }], NOW, 24), !!A.fresh([{ rdt:"2027-01-03T12:00:00+09:00" }], NOW, 24)], [true, true, false, false, false, false, false, false]);
eq("recent 7 days", A.recent([{ rdt:"2027-01-01T00:00:00+09:00" }, { rdt:"2026-12-26T12:00:01+09:00" }, { rdt:"2026-12-26T12:00:00+09:00" }, { rdt:"x" }], NOW, 7).length, 2);

// ---------- 5. サーバー（api/quake.js）: 気象庁の形のデータを、取り出す ----------
function raw(o){ return Object.assign({ ctt:"20270102091533", eid:"20270102091305", rdt:"2027-01-02T09:15:00+09:00", ttl:"震源・震度情報", ift:"発表", ser:"1", at:"2027-01-02T09:13:00+09:00", anm:"熊本県熊本地方", acd:"741", cod:"+32.5+130.6-10000/", mag:"2.7", maxi:"1", int:[{ code:"43", maxi:"1", city:[{ code:"4320200", maxi:"1" }] }], json:"x.json", en_ttl:"Earthquake and Seismic Intensity Information", en_anm:"Kumamoto Region, Kumamoto Prefecture" }, o || {}); }
let q = T.quakes([raw()]);
eq("one quake", q.q, [{ e:"20270102091305", rdt:"2027-01-02T09:15:00+09:00", at:"2027-01-02T09:13:00+09:00", ttl:"震源・震度情報", en:"Earthquake and Seismic Intensity Information", anm:"熊本県熊本地方", ena:"Kumamoto Region, Kumamoto Prefecture", mag:"2.7", maxi:"1", p:{ "43":"1" } }]);
eq("no others", q.o, []);
// 同じ地震の3つの発表 → 1つ。新しい発表の中身。足りないもの（震度）は、前の発表から
q = T.quakes([
  raw({ ctt:"20270102091400", rdt:"2027-01-02T09:14:00+09:00", ttl:"震度速報", en_ttl:"Seismic Intensity Information", anm:"", en_anm:"", mag:"", maxi:"5-", int:[{ code:"43", maxi:"5-" }, { code:"44", maxi:"3" }] }),
  raw({ ctt:"20270102091600", rdt:"2027-01-02T09:16:00+09:00", ttl:"震源に関する情報", en_ttl:"Earthquake Information", mag:"5.1", maxi:"", int:[] })
]);
eq("merged", q.q, [{ e:"20270102091305", rdt:"2027-01-02T09:16:00+09:00", at:"2027-01-02T09:13:00+09:00", ttl:"震源に関する情報", en:"Earthquake Information", anm:"熊本県熊本地方", ena:"Kumamoto Region, Kumamoto Prefecture", mag:"5.1", maxi:"5-", p:{ "43":"5-", "44":"3" } }]);
// 並び: 新しい発表が先（もとの順番が、ばらばらでも）
q = T.quakes([raw({ ctt:"20270101000000", eid:"1", rdt:"2027-01-01T00:00:00+09:00" }), raw({ ctt:"20270102000000", eid:"2", rdt:"2027-01-02T00:00:00+09:00" }), raw({ ctt:"20261231000000", eid:"3", rdt:"2026-12-31T00:00:00+09:00" })]);
eq("newest first", q.q.map(function(x){ return x.e; }), ["2", "1", "3"]);
// そのほかの発表は、別の一覧（5つまで）
q = T.quakes([raw({ ttl:"北海道・三陸沖後発地震注意情報", en_ttl:"Advisory", eid:"9" }), raw({ ttl:"南海トラフ地震関連解説情報", en_ttl:"", eid:"8", ctt:"20270101091533" })].concat([1, 2, 3, 4, 5, 6].map(function(i){ return raw({ ttl:"べつの発表" + i, eid:"7" + i, ctt:"2026120" + i + "000000" }); })));
eq("others", [q.q.length, q.o.length, q.o[0].ttl, q.o[0].en, q.o[1].en], [0, 5, "北海道・三陸沖後発地震注意情報", "Advisory", ""]);
// 数: 40まで
q = T.quakes(Array.from({ length:70 }, function(_, i){ return raw({ eid:String(1000 + i), ctt:String(20270101000000 + i) }); }));
eq("max 40", q.q.length, 40);
// おかしなデータは、捨てる・空にする（こわれない）
q = T.quakes([null, 5, "x", [], {}, raw({ ctt:"bad" }), raw({ rdt:"2027-01-02" }), raw({ eid:"<b>" }), raw({ ttl:"" }),
  raw({ eid:"77", mag:"M不明", maxi:"9", at:"きのう", anm:"<img src=x onerror=alert(1)>\u0000\n\u2028" + "あ".repeat(200), en_anm:{ a:1 }, int:"x" }),
  raw({ eid:"78", int:[{ code:"99", maxi:"3" }, { code:"13", maxi:"8" }, { code:"01", maxi:"6+" }, null, { code:"47", maxi:"1" }, { code:"48", maxi:"1" }, { code:"00", maxi:"1" }] })]);
eq("bad rows dropped", q.q.map(function(x){ return x.e; }), ["77", "78"]);
eq("bad values emptied", [q.q[0].mag, q.q[0].maxi, q.q[0].at, q.q[0].ena, q.q[0].p, q.q[0].anm.length, /[\u0000-\u001f\u2028]/.test(q.q[0].anm)], ["", "", "", "", {}, 60, false]);
eq("prefecture codes 01-47 only", q.q[1].p, { "01":"6+", "47":"1" });
let threw = false; try { T.quakes({ a:1 }); } catch(e){ threw = true; } ok("not a list → error", threw);
// 津波
let t = T.tsunamis([{ ctt:"20261218220055", eid:"20261218215508", rdt:"2026-12-18T22:00:00+09:00", ttl:"津波予報", ift:"発表", ser:0, at:"2026-12-18T21:55:00+09:00", anm:"北海道東方沖", mag:"7.2", kind:[{ code:"100", kind:"津波予報（若干の海面変動）" }, { code:"101", kind:"津波予報（若干の海面変動）" }, { code:"102", kind:"津波注意報" }, null, { kind:5 }], en_ttl:"Tsunami Forecast", en_anm:"Off the east Coast of Hokkaido" }]);
eq("tsunami", t, [{ rdt:"2026-12-18T22:00:00+09:00", at:"2026-12-18T21:55:00+09:00", ttl:"津波予報", en:"Tsunami Forecast", anm:"北海道東方沖", ena:"Off the east Coast of Hokkaido", mag:"7.2", kinds:["津波予報（若干の海面変動）", "津波注意報"] }]);
eq("tsunami max 5", T.tsunamis(Array.from({ length:9 }, function(_, i){ return { ctt:String(20270101000000 + i), rdt:"2027-01-01T00:00:00+09:00", ttl:"津波予報" }; })).length, 5);

// ---------- 6. サーバーの入口: 取りに行く先・おぼえ方・だめなとき ----------
const realFetch = global.fetch, realNow = Date.now;
let calls = [], mode = "ok", clock = Date.parse("2027-01-02T12:00:00+09:00");
Date.now = function(){ return clock; };
global.fetch = async function(url, o){
  calls.push({ url:String(url), ua:o && o.headers && o.headers["User-Agent"], redirect:o && o.redirect });
  const isT = String(url) === T.SRC_T;
  if(mode === "down" || (mode === "tdown" && isT)) throw new Error("network");
  if(mode === "500") return { ok:false, status:500, text:async function(){ return ""; } };
  if(mode === "html") return { ok:true, status:200, text:async function(){ return "<html>busy</html>"; } };
  if(mode === "tbad" && isT) return { ok:true, status:200, text:async function(){ return '{"a":1}'; } };
  return { ok:true, status:200, text:async function(){ return JSON.stringify(isT ? [{ ctt:"20261218220055", rdt:"2026-12-18T22:00:00+09:00", ttl:"津波予報", kind:[{ kind:"津波予報（若干の海面変動）" }] }] : [raw()]); } };
};
async function call(method, url){
  const res = { statusCode:0, h:{}, body:"", setHeader:function(k, v){ this.h[k.toLowerCase()] = v; }, end:function(b){ this.body = b || ""; } };
  await H({ method:method || "GET", url:url || "/api/quake", headers:{} }, res);
  let j = null; try { j = JSON.parse(res.body); } catch(e){}
  return { s:res.statusCode, j:j, h:res.h };
}
(async function(){
  T.reset();
  let r = await call();
  eq("200", [r.s, r.j.v, r.j.q.length, r.j.t.length, r.j.at], [200, 1, 1, 1, "2027-01-02T03:00:00.000Z"]);
  eq("only the two JMA addresses", calls.map(function(c){ return c.url; }).sort(), ["https://www.jma.go.jp/bosai/quake/data/list.json", "https://www.jma.go.jp/bosai/tsunami/data/list.json"]);
  ok("no name or contact in the User-Agent", calls.every(function(c){ return c.ua && !/@|muslim|sheer|car-?kanri|carmanager|http/i.test(c.ua) && c.redirect === "error"; }), calls);
  eq("cache headers", [r.h["cache-control"], r.h["content-type"], r.h["x-content-type-options"]], ["public, max-age=0, s-maxage=60, stale-while-revalidate=60", "application/json; charset=utf-8", "nosniff"]);
  ok("client can read it", !!A.clean(r.j) && A.clean(r.j).q[0].e === "20270102091305");
  calls = []; clock += 59000; r = await call(); eq("remembered for 60 s", [r.s, calls.length], [200, 0]);
  clock += 2000; r = await call(); eq("asks again after 60 s", [r.s, calls.length], [200, 2]);
  // 気象庁に、つながらない: 10分までは、前の答え（取った時刻は、前のまま）。それより古ければ 502
  mode = "down"; calls = []; clock += 5 * 60000; r = await call();
  eq("JMA down → old answer with its old time", [r.s, r.j.at, r.h["cache-control"]], [200, "2027-01-02T03:01:01.000Z", "public, max-age=0, s-maxage=20"]);
  clock += 6 * 60000; r = await call(); eq("JMA down for long → 502", [r.s, r.j.error, r.h["cache-control"]], [502, "upstream", "no-store"]);
  T.reset(); mode = "500"; r = await call(); eq("JMA 500 → 502", r.s, 502);
  T.reset(); mode = "html"; r = await call(); eq("JMA sends a web page → 502", r.s, 502);
  // 津波だけ読めない → 地震は出す。津波は null（画面は、気象庁のページへ案内する）
  T.reset(); mode = "tdown"; r = await call(); eq("tsunami down → t:null", [r.s, r.j.q.length, r.j.t], [200, 1, null]);
  T.reset(); mode = "tbad"; r = await call(); eq("tsunami bad shape → t:null", [r.s, r.j.t], [200, null]);
  // 断るもの
  T.reset(); mode = "ok"; calls = [];
  r = await call("GET", "/api/quake?x=1"); eq("query is refused", [r.s, r.j.error, calls.length], [400, "no_query", 0]);
  r = await call("GET", "/api/quake?"); eq("bare ? is refused", r.s, 400);
  r = await call("POST"); eq("POST is refused", [r.s, r.h.allow, calls.length], [405, "GET, HEAD", 0]);
  r = await call("DELETE"); eq("DELETE is refused", r.s, 405);
  global.fetch = realFetch; Date.now = realNow;

  // ---------- 7. 画面の側の、形のたしかめ（clean）----------
  const good = { v:1, at:"2027-01-02T03:00:00.000Z", q:[{ e:"1", rdt:"2027-01-02T09:15:00+09:00", at:"2027-01-02T09:13:00+09:00", ttl:"震源・震度情報", en:"E", anm:"あ", ena:"A", mag:"2.7", maxi:"5-", p:{ "13":"3", "xx":"1", "14":"9" } }], o:[{ rdt:"2027-01-02T09:15:00+09:00", ttl:"T", en:"" }], t:[{ rdt:"2027-01-02T09:15:00+09:00", ttl:"津波注意報", en:"", kinds:["津波注意報", 5, ""] }] };
  let c = A.clean(good);
  eq("clean ok", [c.q.length, c.q[0].p, c.q[0].maxi, c.o.length, c.t[0].kinds], [1, { "13":"3" }, "5-", 1, ["津波注意報"]]);
  eq("clean refuses", [A.clean(null), A.clean("x"), A.clean({ v:2, at:good.at, q:[] }), A.clean({ v:1, at:"x", q:[] }), A.clean({ v:1, at:good.at, q:"x" }), A.clean({ v:1, at:good.at })], [null, null, null, null, null, null]);
  c = A.clean({ v:1, at:good.at, q:[null, 5, { e:"x", rdt:good.at }, { e:"2", rdt:"bad" }, { e:"3", rdt:good.at, mag:"<b>", maxi:"<i>", anm:5, p:"x" }, { e:"3", rdt:good.at }], o:"x", t:"x" });
  eq("clean drops bad rows", [c.q.length, c.q[0].e, c.q[0].mag, c.q[0].maxi, c.q[0].anm, c.q[0].p, c.o, c.t], [1, "3", "", "", "", {}, [], null]);
  eq("clean t null stays null", A.clean({ v:1, at:good.at, q:[], t:null }).t, null);
  const Q3 = [{ e:"1", maxi:"2", p:{ "13":"1" } }, { e:"2", maxi:"3", p:{} }, { e:"3", maxi:"6+", p:{ "13":"4" } }, { e:"4", maxi:"", p:{} }];
  eq("filter", [A.filt(Q3, "all").length, A.filt(Q3, "i3").map(function(x){ return x.e; }), A.filt(Q3, "me", "13").map(function(x){ return x.e; }), A.filt(Q3, "me", "").length, A.filt(null, "all").length], [4, ["2", "3"], ["1", "3"], 0, 0]);

  // ---------- 8. つなぎ（index.html・sw.js・プライバシー）----------
  const html = read("index.html"), sw = read("sw.js"), app = read("life/app.js");
  ok("loader", /var LIFE_VER = \d+, lifeSt = 0;/.test(html) && html.indexOf('carxLoad("/life/app.js?v="+LIFE_VER') > 0);
  ok("page branch", html.indexOf('} else if(ui.tab==="life"){') > 0 && html.indexOf('life:"home"') > 0);
  ok("home card + notice", html.indexOf('id="liv_life"') > 0 && html.indexOf("carDueTopHtml() + lifeTopHtml()") > 0);
  ok("me page", html.indexOf('["life","life","tabLife"]') > 0);
  const m = /var LIFEL = (\{.*\});\n/.exec(html); let LL = null; try { LL = JSON.parse(m[1]); } catch(e){}
  ok("LIFEL parses", !!LL);
  if(LL) LANGS.forEach(function(l){ eq("LIFEL keys " + l, Object.keys(LL[l] || {}).sort(), ["see", "sub", "tab", "top", "topOver", "topToday"]); ok("LIFEL {n} " + l, LL[l] && LL[l].top.indexOf("{n}") >= 0 && LL[l].topOver.indexOf("{") < 0 && LL[l].topToday.indexOf("{") < 0); });
  ok("same storage key in index.html", html.indexOf('localStorage.getItem("car-zairyu")') > 0);
  ok("sw keeps /life/", (function(){ var K = new RegExp(/var KEEP = (\/.*\/);/.exec(sw)[1].slice(1, -1)); return K.test("/life/app.js") && !K.test("/life/x/y.js") && !K.test("/api/quake"); })());
  ok("the page never sends the date or the place", !/car-zairyu[^\n]{0,200}fetch\(/.test(app) && (app.match(/fetch\(/g) || []).length === 1 && app.indexOf('fetch("/api/quake", { cache:"no-store"') > 0);
  ok("no geolocation in the page", !/geolocation|getCurrentPosition/.test(app));
  ok("tel links", app.indexOf('href="tel:\' + num.replace(/-/g, "")') > 0 && Object.keys(A.TEL).every(function(k){ return /^[0-9-]+$/.test(A.TEL[k]); }));
  ok("outside links open safely", (app.match(/target="_blank"/g) || []).length === (app.match(/rel="noopener noreferrer"/g) || []).length);
  ok("credit to JMA in every language", LANGS.every(function(l){ return W[l].qkSrc.indexOf("{u}") >= 0; }) && /気象庁ホームページ/.test(W.ja.qkSrc) && /加工して作成/.test(W.ja.qkSrc));
  ok("says it does not issue warnings", /予想や警報を出しません/.test(W.ja.qkNote) && /does not make forecasts or warnings/.test(W.en.qkNote));
  const priv = read("privacy.html");
  ok("privacy page mentions the new page", /Safety (&amp;|and) Living/.test(priv) && /安全・くらし/.test(priv) && /jma\.go\.jp|Japan Meteorological Agency/.test(priv), "privacy.html");
  console.log("life: " + pass + " pass, " + bad + " fail");
  process.exit(bad ? 1 : 0);
})().catch(function(e){ console.log("ERR", e && e.stack); process.exit(1); });
