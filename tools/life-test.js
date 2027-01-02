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
ok("storage key is deleted with the account", /"car-work-fav", "car-zairyu", "car-shelter"\]/.test(read("index.html")) && A.ZKEY === "car-zairyu");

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
// ---------- 近くの避難場所（国土地理院のデータ） ----------
(function(){
  const SW = A.SH_WORDS, sk = Object.keys(SW.ja);
  eq("shelter: 10 languages", Object.keys(SW).sort(), LANGS.slice().sort());
  LANGS.forEach(function(l){
    eq("shelter: same keys " + l, Object.keys(SW[l]).sort(), sk.slice().sort());
    sk.forEach(function(k){
      const a = (SW.ja[k].match(/\{[a-z]+\}/g) || []).sort().join(), b = (String(SW[l][k]).match(/\{[a-z]+\}/g) || []).sort().join();
      ok("shelter: placeholders " + l + "." + k, a === b, [a, b]);
      ok("shelter: not empty " + l + "." + k, String(SW[l][k]).trim().length > 0);
      ok("shelter: no html " + l + "." + k, !/[<>]/.test(SW[l][k]));
    });
    ok("shelter: no key clashes with the other words " + l, sk.every(function(k){ return !(k in W[l]); }));
    // 国土地理院の「ご利用上の注意」の3つと、出典が、どの言葉にもある
    ok("shelter: cautions " + l, ["shC1", "shC2", "shC3", "shC4", "shCH", "shPriv"].every(function(k){ return SW[l][k].length > 20 || k === "shCH"; }) && SW[l].shC3.indexOf("{r}") >= 0);
    ok("shelter: credit " + l, SW[l].shSrc.indexOf("{u}") >= 0 && /GSI|国土地理院/.test(SW[l].shSrc));
    ok("shelter: 9 kinds have a name " + l, A.SHK.every(function(k){ return SW[l]["k" + k]; }));
  });
  ok("shelter: ja cautions say what GSI asks", /市町村/.test(SW.ja.shC1) && /最新でない/.test(SW.ja.shC1) && /のっていない/.test(SW.ja.shC1) && /かならず/.test(SW.ja.shC1) && /確かめて/.test(SW.ja.shC1)
    && /「指定緊急避難場所」と「指定避難所」は、ちがいます/.test(SW.ja.shC2) && /災害の種類ごと/.test(SW.ja.shC2) && /新しくなります/.test(SW.ja.shC3));
  ok("shelter: en cautions say what GSI asks", /municipality/.test(SW.en.shC1) && /may not be the latest/.test(SW.en.shC1) && /missing/.test(SW.en.shC1) && /are different/.test(SW.en.shC2) && /each type of disaster/.test(SW.en.shC2) && /updated/.test(SW.en.shC3));
  ok("shelter: ja credit", /出典：国土地理院/.test(SW.ja.shSrc) && /加工して作成/.test(SW.ja.shSrc));
  ok("shelter: definitions (Cabinet Office wording)", /命を守るために/.test(SW.ja.shEvNote) && /急いで逃げる/.test(SW.ja.shEvNote) && /危険がなくなるまで/.test(SW.ja.shSihNote) && /家に戻れなくなった/.test(SW.ja.shSihNote) && /滞在する施設/.test(SW.ja.shSihNote));
  // 名前と、データの場所（国土地理院の一覧のまま）
  eq("shelter: official names", A.SH_JA, { "01":"洪水", "02":"崖崩れ、土石流及び地滑り", "03":"高潮", "04":"地震", "05":"津波", "06":"大規模な火事", "07":"内水氾濫", "08":"火山現象" });
  eq("shelter: kinds", A.SHK.slice().sort(), ["01", "02", "03", "04", "05", "06", "07", "08", "sih"]);
  ok("shelter: earthquake first", A.SHK[0] === "04");
  eq("shelter: ja name", [A.shJaName("04"), A.shJaName("02"), A.shJaName("sih")], ["指定緊急避難場所（地震）", "指定緊急避難場所（崖崩れ、土石流及び地滑り）", "指定避難所"]);
  eq("shelter: layers", A.SHK.map(A.shLayer), ["skhb04", "skhb05", "skhb01", "skhb02", "skhb03", "skhb06", "skhb07", "skhb08", "sih"]);
  eq("shelter: url", A.shUrl("04", 909, 403), "https://cyberjapandata.gsi.go.jp/xyz/skhb04/10/909/403.geojson");
  eq("shelter: url (shelter)", A.shUrl("sih", 897, 406), "https://cyberjapandata.gsi.go.jp/xyz/sih/10/897/406.geojson");
  ok("shelter: official pages", A.SH_URLS.list === "https://maps.gsi.go.jp/development/ichiran.html" && A.SH_URLS.about === "https://www.gsi.go.jp/bousaichiri/hinanbasho.html" && A.SH_Z === 10);
  ok("shelter: kind check", A.shKind("04") === "04" && A.shKind("sih") === "sih" && A.shKind("09") === "" && A.shKind("../x") === "" && A.shKind(undefined) === "");
  // タイルの番号（別のプログラムで計算して、本物のファイルで、中の点が、ぜんぶ その四角に入ることを見た番号）
  [["sapporo", 43.0621, 141.3544, 914, 376], ["sendai", 38.2682, 140.8694, 912, 394], ["tokyo", 35.6895, 139.6917, 909, 403], ["nagoya", 35.1815, 136.9066, 901, 404], ["osaka", 34.6937, 135.5023, 897, 406],
   ["fukuoka", 33.5902, 130.4017, 882, 410], ["naha", 26.2124, 127.6809, 875, 434], ["wajima", 37.3906, 136.8992, 901, 397], ["ishigaki", 24.3448, 124.1572, 865, 440], ["wakkanai", 45.4156, 141.6731, 914, 366], ["hida", 36.2381, 137.1862, 902, 401]].forEach(function(c){
    const t = A.shTile(c[1], c[2]), b = A.shBox(t[0], t[1]);
    eq("shelter: tile " + c[0], t, [c[3], c[4]]);
    ok("shelter: box holds the point " + c[0], b.w <= c[2] && c[2] < b.e && b.s <= c[1] && c[1] < b.n && A.shBoxKm(c[1], c[2], b) === 0);
    const up = A.shBox(t[0], t[1] - 1), right = A.shBox(t[0] + 1, t[1]);
    ok("shelter: boxes touch " + c[0], Math.abs(up.s - b.n) < 1e-9 && Math.abs(right.w - b.e) < 1e-9);
    ok("shelter: box size is about 25-36 km " + c[0], A.shKm(b.s, b.w, b.s, b.e) > 24 && A.shKm(b.s, b.w, b.s, b.e) < 37 && A.shKm(b.s, b.w, b.n, b.w) > 24 && A.shKm(b.s, b.w, b.n, b.w) < 37);
  });
  ok("shelter: distance Tokyo-Osaka", Math.abs(A.shKm(35.6895, 139.6917, 34.6937, 135.5023) - 396) < 3, A.shKm(35.6895, 139.6917, 34.6937, 135.5023));
  ok("shelter: one degree of latitude", Math.abs(A.shKm(35, 139, 36, 139) - 111.19) < 0.1 && A.shKm(35, 139, 35, 139) === 0);
  (function(){
    const b = A.shBox(909, 403), mid = [(b.s + b.n) / 2, (b.w + b.e) / 2];
    eq("shelter: middle of a tile needs 1 tile", A.shTiles(mid[0], mid[1], 5), [[909, 403]]);
    eq("shelter: near the top edge", A.shTiles(b.n - 0.001, mid[1], 1).map(String).sort(), ["909,402", "909,403"]);
    eq("shelter: near a corner", A.shTiles(b.n - 0.001, b.e - 0.001, 1).map(String).sort(), ["909,402", "909,403", "910,402", "910,403"]);
    ok("shelter: home tile comes first", String(A.shTiles(b.n - 0.001, b.e - 0.001, 1)[0]) === "909,403");
    let most = 0; for(let la = 24; la <= 45.5; la += 0.37) for(let lo = 123; lo <= 146; lo += 0.41) most = Math.max(most, A.shTiles(la, lo, A.SH_CAP).length);
    ok("shelter: never more than 4 tiles", most <= 4 && most >= 2, most);
  })();
  ok("shelter: Japan only", A.shInJapan(35.6, 139.7) && A.shInJapan(24.3, 124.1) && A.shInJapan(45.5, 141.9) && !A.shInJapan(51.5, -0.1) && !A.shInJapan(21.4, 39.8) && !A.shInJapan(NaN, 139) && !A.shInJapan("35", 139) && !A.shInJapan(null, null));
  // データの読み方: 名前・住所・メモは、そのまま。おかしいものは、すてる
  (function(){
    const f = function(n, la, lo, p, g){ return { type:"Feature", geometry:g || { type:"Point", coordinates:[lo, la] }, properties:Object.assign({ name:n, address:"東京都新宿区1-2-3", remarks:null }, p || {}) }; };
    const j = { type:"FeatureCollection", features:[
      f("〇〇公民館", 35.69, 139.70, { disaster1:1, disaster6:1 }), f("文字の1", 35.691, 139.701, { disaster4:"1", disaster5:true, disaster2:2, disaster3:"yes", disaster8:0 }),
      f("  前後の  空白　", 35.692, 139.702, { address:" 住所 ", remarks:"洪水は２階以上が対象" }), f("", 35.693, 139.703), f(null, 35.693, 139.703), f(123, 35.693, 139.703),
      f("外国", 51.5, -0.1), f("線", 35.69, 139.7, null, { type:"LineString", coordinates:[[139.7, 35.69], [139.8, 35.7]] }), f("点が文字", 35.69, 139.7, null, { type:"Point", coordinates:["139.7", "35.69"] }), f("点がない", 35.69, 139.7, null, { type:"Point" }),
      f("見えない\u202e記号\u200b\u0007と<b>タグ</b>", 35.694, 139.704, { address:"<img src=x onerror=alert(1)>", remarks:"\"'&<script>" }), f("な".repeat(300), 35.695, 139.705, { address:"じ".repeat(300), remarks:"め".repeat(900) }),
      null, 5, "x", { geometry:null }, { geometry:{ type:"Point", coordinates:[139.7, 35.69] } }, { geometry:{ type:"Point", coordinates:[139.7, 35.69] }, properties:"x" } ] };
    const a = A.shClean(j, "01");
    eq("shelter: kept", a.map(function(x){ return x.n.slice(0, 12); }), ["〇〇公民館", "文字の1", "前後の 空白", "見えない記号 と<b>タ", "な".repeat(12)]);
    eq("shelter: flags", [a[0].f, a[1].f, a[2].f], [1 | 32, 8, 0]);
    eq("shelter: flag names", [A.shFlags(a[0].f), A.shFlags(a[1].f), A.shFlags(255), A.shFlags(0)], [["01", "06"], ["04"], ["01", "02", "03", "04", "05", "06", "07", "08"], []]);
    eq("shelter: text is unchanged apart from spaces", [a[2].n, a[2].a, a[2].r], ["前後の 空白", "住所", "洪水は２階以上が対象"]);
    eq("shelter: html stays text (escaped on screen)", [a[3].n, a[3].a, a[3].r], ["見えない記号 と<b>タグ</b>", "<img src=x onerror=alert(1)>", "\"'&<script>"]);
    eq("shelter: long text is cut", [a[4].n.length, a[4].a.length, a[4].r.length], [80, 100, 240]);
    eq("shelter: coordinates", [a[0].la, a[0].lo], [35.69, 139.7]);
    const s = A.shClean({ features:[f("体育館", 35.69, 139.7, { accept:"要配慮者", remarks:"メモ", disaster1:1 }), f("学校", 35.69, 139.71, { accept:"", necessary_matters:"" })] }, "sih");
    eq("shelter: stay shelters", s.map(function(x){ return [x.n, x.r, x.f]; }), [["体育館", "受入対象者: 要配慮者 ／ メモ", 0], ["学校", "", 0]]);
    eq("shelter: bad shapes", [A.shClean(null, "04"), A.shClean("x", "04"), A.shClean({}, "04"), A.shClean({ features:{} }, "04"), A.shClean([], "04")], [null, null, null, null, null]);
    eq("shelter: empty is fine", A.shClean({ features:[] }, "04"), []);
    const big = []; for(let i = 0; i < 9000; i++) big.push(f("n" + i, 35.5 + i / 1e5, 139.6));
    ok("shelter: at most 8000 places are read", A.shClean({ features:big }, "04").length === 8000);
    // 近い順
    const so = A.shSort([{ n:"遠い", a:"", r:"", la:35.70, lo:139.70, f:0 }, { n:"近い", a:"", r:"", la:35.6901, lo:139.70, f:0 }, { n:"近い", a:"", r:"", la:35.6901, lo:139.70, f:0 }, { n:"い", a:"", r:"", la:35.69, lo:139.705, f:0 }, { n:"あ", a:"", r:"", la:35.69, lo:139.695, f:0 }], 35.69, 139.70);
    eq("shelter: nearest first, same place once, same distance by name", so.map(function(x){ return x.n; }), ["近い", "あ", "い", "遠い"]);
    ok("shelter: distance is filled", Math.abs(so[0].d - 0.0111) < 0.001 && Math.abs(so[1].d - so[2].d) < 1e-9 && Math.abs(so[3].d - 1.112) < 0.01, so.map(function(x){ return x.d; }));
    ok("shelter: sort does not change its input", A.shSort([], 35, 139).length === 0);
  })();
  (function(){
    const mk = function(n, step){ const a = []; for(let i = 0; i < n; i++) a.push({ n:"p" + i, d:(i + 1) * step }); return a; };
    eq("shelter: radius = 20th place", [A.shRadius(mk(25, 0.1)), A.shPick(mk(25, 0.1), A.shRadius(mk(25, 0.1))).length], [2, 20]);
    eq("shelter: radius is capped at 10 km", [A.shRadius(mk(25, 1)), A.shPick(mk(25, 1), 10).length, A.shRadius(mk(5, 0.1)), A.shPick(mk(5, 0.1), 10).length, A.shRadius([]), A.shPick([], 10).length], [10, 10, 10, 5, 10, 0]);
    ok("shelter: numbers", A.SH_WANT === 20 && A.SH_CAP === 10 && A.SH_FIRST === 8 && A.SH_KEY === "car-shelter");
    eq("shelter: distance text", [0.004, 0.014, 0.354, 0.994, 0.996, 1.04, 1.25, 9.94, 9.96, 12.4].map(A.shDist), ["10 m", "10 m", "350 m", "990 m", "1.0 km", "1.0 km", "1.3 km", "9.9 km", "10 km", "12 km"]);
    eq("shelter: origin", [A.shOrigin(35.6938, 139.7036), A.shOrigin(24.3448, 124.1572), A.shOrigin(35.69384, 139.70364)], ["35.6938,139.7036", "24.3448,124.1572", "35.6938,139.7036"]);
    eq("shelter: file date", [A.shDay(Date.parse("2026-12-25T00:13:55Z")), A.shDay(Date.parse("2026-12-24T15:00:00Z")), A.shDay(0)], ["2026-12-25", "2026-12-25", ""]);
  })();
  // 「近い順」が正しいこと: タイルを、画面と同じ手順で読んだ答え = 9つのタイルを、ぜんぶ読んだ答え（でたらめな場所で、400回）
  (function(){
    let seed = 12345; const rnd = function(){ seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    let same = 0, multi = 0, capped = 0, trials = 400;
    for(let t = 0; t < trials; t++){
      const la = 26 + rnd() * 18, lo = 128 + rnd() * 14, home = A.shTile(la, lo), tiles = {}, n = [3, 30, 300, 1500][t % 4];
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
        const b = A.shBox(home[0] + dx, home[1] + dy), list = [], m = (dx || dy) ? Math.round(n * rnd() * 1.5) : n;
        for(let i = 0; i < m; i++) list.push({ n:"p" + dx + dy + "_" + i, a:"", r:"", la:Math.round((b.s + rnd() * (b.n - b.s)) * 1e6) / 1e6, lo:Math.round((b.w + rnd() * (b.e - b.w)) * 1e6) / 1e6, f:0 });
        tiles[(home[0] + dx) + "," + (home[1] + dy)] = list.filter(function(x){ return x.la >= b.s && x.la < b.n && x.lo >= b.w && x.lo < b.e; });
      }
      // 画面と同じ手順
      const h = tiles[home.join()], r = A.shRadius(A.shSort(h, la, lo)), need = A.shTiles(la, lo, r); let all = h;
      need.slice(1).forEach(function(q){ all = all.concat(tiles[q.join()]); });
      const sorted = A.shSort(all, la, lo), r2 = Math.min(r, A.shRadius(sorted)), got = A.shPick(sorted, r2);
      // ぜんぶ読む
      let every = []; Object.keys(tiles).forEach(function(k){ every = every.concat(tiles[k]); });
      const want = A.shSort(every, la, lo).filter(function(x){ return x.d <= A.SH_CAP; }).slice(0, A.SH_WANT);
      if(JSON.stringify(got.map(function(x){ return x.n; })) === JSON.stringify(want.map(function(x){ return x.n; }))) same++; else if(same === t) console.log("NG sample", t, la, lo, got.length, want.length);
      if(need.length > 1) multi++; if(r === A.SH_CAP) capped++;
    }
    ok("shelter: the list is exactly the nearest places (" + same + "/" + trials + ", " + multi + " needed neighbours, " + capped + " hit the 10 km cap)", same === trials && multi > 40 && capped > 40, [same, multi, capped]);
  })();
  // スマホにおぼえる一覧
  (function(){
    const res = { k:"04", o:"35.6938,139.7036", here:false, at:1798900000000, lm:1798157635000, r:3.3756172, list:[{ n:"新宿御苑", a:"東京都新宿区内藤町", r:"", la:35.684842, lo:139.711762, f:40, d:1.23456789 }, { n:"<b>x</b>", a:"", r:"メモ", la:35.69, lo:139.69, f:1, d:1.5 }] };
    let c = A.shCachePut(null, res.o, "04", res); const raw = A.shCacheJson(c), back = A.shCacheRead(raw);
    eq("shelter: saved list comes back", back, { v:1, o:res.o, p:{ "04":{ at:res.at, lm:res.lm, r:3.376, list:[{ n:"新宿御苑", a:"東京都新宿区内藤町", r:"", la:35.684842, lo:139.711762, f:40, d:1.234568 }, { n:"<b>x</b>", a:"", r:"メモ", la:35.69, lo:139.69, f:1, d:1.5 }] } } });
    c = A.shCachePut(back, res.o, "05", Object.assign({}, res, { k:"05", list:[] })); ok("shelter: a second kind is added", Object.keys(A.shCacheRead(A.shCacheJson(c)).p).sort().join() === "04,05");
    c = A.shCachePut(c, "34.6937,135.5023", "04", res); ok("shelter: another place starts a new list", Object.keys(c.p).join() === "04" && c.o === "34.6937,135.5023");
    ok("shelter: saved text holds no more than the list", raw.length < 400 && !/here|gps/.test(raw));
    eq("shelter: broken saved data", [A.shCacheRead(null), A.shCacheRead(""), A.shCacheRead("{"), A.shCacheRead("[]"), A.shCacheRead('{"v":2,"o":"35.0000,139.0000","p":{}}'), A.shCacheRead('{"v":1,"o":"x","p":{}}'), A.shCacheRead('{"v":1,"o":"35.0000,139.0000"}'), A.shCacheRead('{"v":1,"o":"35.0000,139.0000","p":5}')], [null, null, null, null, null, null, null, null]);
    const odd = A.shCacheRead(JSON.stringify({ v:1, o:"35.0000,139.0000", p:{ "04":{ at:1, r:99, list:[["a", "b", "c", 35, 139, 3, 0.5], ["", "b", "c", 35, 139, 3, 0.5], ["far", "", "", 51, 0, 0, 1], ["neg", "", "", 35, 139, 0, -1], "x", null, ["f", "", "", 35, 139, "7", 2]] }, "09":{ at:1, list:[] }, "05":{ at:"x", list:[] }, "01":{ at:1, list:"x" }, sih:{ at:2, lm:"z", r:4, list:[] } } }));
    eq("shelter: odd saved data is cleaned", odd, { v:1, o:"35.0000,139.0000", p:{ "04":{ at:1, lm:0, r:10, list:[{ n:"a", a:"b", r:"c", la:35, lo:139, f:3, d:0.5 }, { n:"f", a:"", r:"", la:35, lo:139, f:0, d:2 }] }, sih:{ at:2, lm:0, r:4, list:[] } } });
    const many = []; for(let i = 0; i < 50; i++) many.push(["n" + i, "", "", 35, 139, 0, i]);
    ok("shelter: at most 20 saved places are read", A.shCacheRead(JSON.stringify({ v:1, o:"35.0000,139.0000", p:{ "04":{ at:1, list:many } } })).p["04"].list.length === 20);
  })();
  // プログラムの決まり: 場所を、どこにも送らない・「今いる場所」を、しまわない
  const app = read("life/app.js"), html = read("index.html");
  ok("shelter: the tile address is made only from the kind and the tile numbers", app.indexOf('function shUrl(k, x, y){ return SH_BASE + shLayer(k) + "/" + SH_Z + "/" + x + "/" + y + ".geojson"; }') > 0);
  ok("shelter: the GSI tile is fetched without cookies (the other two requests go to our own site)", (app.match(/fetch\(/g) || []).length === 3 && app.indexOf('fetch("/api/quake", { cache:"no-store"') > 0 && app.indexOf('fetch(u, { credentials:"omit", cache:"no-cache"') > 0 && !/XMLHttpRequest|sendBeacon|new Image|WebSocket/.test(app));
  ok("shelter: location is read once, on a tap, and never watched", (app.match(/getCurrentPosition/g) || []).length === 1 && !/watchPosition/.test(app) && app.indexOf('root.lfShHere = function(){ shHere(""); };') > 0 && app.indexOf('onclick="lfShHere()"') > 0);
  ok("shelter: only the chosen place's list is saved", (app.match(/localStorage\.setItem\(SH_KEY/g) || []).length === 1 && app.indexOf('if(!res.here){ try { localStorage.setItem(SH_KEY') > 0 && !/setItem\([^)]*gps/.test(app) && !/prayerLoc\s*=/.test(app) && !/savePrayerLoc/.test(app));
ok("shelter: Japanese names read left-to-right and align with the page (both spellings of the rule)", /\.lfja\{text-align:-webkit-match-parent;text-align:match-parent\}/.test(app) && /class="lfqp lfja" lang="ja" dir="ltr"/.test(app) && /class="lfqm lfja" lang="ja" dir="ltr"/.test(app));
  ok("shelter: names are escaped on screen", app.indexOf('lang="ja" dir="ltr">\' + E(x.n) + \'</span>') > 0 && app.indexOf("E(x.a)") > 0 && app.indexOf("E(x.r)") > 0 && app.indexOf("E(shDist(x.d))") > 0);
  ok("shelter: nothing is loaded before a tap", app.indexOf('onclick="lfShFind()"') > 0 && !/function page\(\)\{[^\n]*\n[^\n]*shGet\(/.test(app));
  ok("shelter: saved list is deleted with the account", /"car-zairyu", "car-shelter"\]\.forEach/.test(html));
  const pv = read("privacy.html"), play = read("android/PLAY.md");
  ok("shelter: privacy page", /Nearby evacuation sites/.test(pv) && (pv.match(/cyberjapandata\.gsi\.go\.jp/g) || []).length === 2 && /近くの避難場所/.test(pv) && /أماكن الإخلاء القريبة/.test(pv) && /Geospatial Information Authority of Japan/.test(pv));
  ok("shelter: store notes", /近くの避難場所/.test(play) && /ご利用上の注意/.test(play) && /ichiran\.html/.test(play));
})();

// ---------- 外国語で受診できる病院（言葉・決まり・データ・近い順） ----------
(function(){
  const HW = A.HP_WORDS, hk = Object.keys(HW.ja), app = read("life/app.js"), html = read("index.html");
  eq("hospital: 10 languages", Object.keys(HW).sort(), LANGS.slice().sort());
  LANGS.forEach(function(l){
    eq("hospital: same keys " + l, Object.keys(HW[l]).sort(), hk.slice().sort());
    hk.forEach(function(k){
      const a = (HW.ja[k].match(/\{[a-z0-9]+\}/g) || []).sort().join(), b = (String(HW[l][k]).match(/\{[a-z0-9]+\}/g) || []).sort().join();
      ok("hospital: placeholders " + l + "." + k, a === b, [a, b]);
      ok("hospital: not empty " + l + "." + k, String(HW[l][k]).trim().length > 0);
      ok("hospital: no html " + l + "." + k, !/[<>]/.test(HW[l][k]));
    });
    ok("hospital: 119 for emergencies, and no other phone number in the words " + l, /119/.test(HW[l].hpC5) && !hk.some(function(k){ return k !== "hpC5" && /\b11[09]\b|0570|050-/.test(HW[l][k]); }));
    ok("hospital: explains the ≈ mark " + l, HW[l].hpC4.indexOf("≈") >= 0);
    ok("hospital: both sources by their official names " + l, HW[l].hpSrc.indexOf("外国人患者を受け入れる医療機関の情報を取りまとめたリスト") >= 0 && HW[l].hpSrc.indexOf("医療情報ネットのオープンデータ") >= 0 && HW[l].hpSrc.indexOf("{u1}") >= 0 && HW[l].hpSrc.indexOf("{u2}") >= 0);
    ok("hospital: 24 hours 365 days " + l, /24|۲۴|২৪/.test(HW[l].hp24) && /365|۳۶۵|৩৬৫/.test(HW[l].hp24), HW[l].hp24);
  });
  ok("hospital: credit follows the ministry's terms (source, and that it was edited)", /^出典：/.test(HW.ja.hpSrc) && (HW.ja.hpSrc.match(/厚生労働省ホームページ/g) || []).length === 2 && /を加工して作成/.test(HW.ja.hpSrc) && /Edited and processed by this app/.test(HW.en.hpSrc));
  ok("hospital: unlisted hospitals can be visited too", /のっていない病院でも、受診できます/.test(HW.ja.hpC1) && /You can also visit hospitals that are not on the list/.test(HW.en.hpC1));
  ok("hospital: call before you go", /電話/.test(HW.ja.hpLead) && /電話/.test(HW.ja.hpC2) && /call/.test(HW.en.hpLead) && /call/.test(HW.en.hpC2));
  ok("hospital: says exactly what is loaded and that the place is not sent", /どこにも送りません/.test(HW.ja.hpPriv) && /全国の一覧と、近くの都道府県のデータ/.test(HW.ja.hpPriv) && /not sent anywhere/.test(HW.en.hpPriv) && /nearby prefectures/.test(HW.en.hpPriv));
  eq("hospital: official links", A.HP_URLS, { list:"https://www.mhlw.go.jp/stf/newpage_05774.html", open:"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html", jnto:"https://www.jnto.go.jp/emergency/jpn/mi_guide.html", map:"https://www.google.com/maps/search/?api=1&query=" });
  // 言葉の表
  const codes = A.HP_LANGS.map(function(x){ return x[0]; });
  ok("hospital: 29 languages, each once, with its own name", codes.length === 29 && new Set(codes).size === 29 && A.HP_LANGS.every(function(x){ return /^[A-Z]{2}$/.test(x[0]) && x[1].trim().length > 0 && !/[<>"]/.test(x[1]); }));
  eq("hospital: the app's own languages come first", codes.slice(0, 9), ["EN", "AR", "UR", "ID", "BN", "MS", "TR", "FA", "UZ"]);
  eq("hospital: language code", [A.hpLang("EN"), A.hpLang("en"), A.hpLang("XX"), A.hpLang("__proto__"), A.hpLang("constructor"), A.hpLang(null), A.hpLang(5)], ["EN", "", "", "", "", "", ""]);
  eq("hospital: language name", [A.hpLangName("KO"), A.hpLangName("toString"), A.hpLangName("")], ["한국어", "", ""]);
  eq("hospital: codes from the data", [A.hpCodes("ENZHKO"), A.hpCodes("ENxxENZH"), A.hpCodes("E"), A.hpCodes(""), A.hpCodes(null), A.hpCodes(["EN"])], [["EN", "ZH", "KO"], ["EN", "ZH"], [], [], [], []]);
  // 文は、変えない（見えない記号だけ取る）
  eq("hospital: text is kept as it is", [A.hpT("医療法人　森歯科\n2行目  ", 50), A.hpT1("a\nb\n\nc　d", 50), A.hpT("abcdef", 3), A.hpT(null, 5), A.hpT(12, 5)], ["医療法人　森歯科\n2行目  ", "a b c　d", "abc", "", ""]);
  eq("hospital: direction-changing and hidden marks are removed", A.hpT("a\u202eb\u2066c\u200fd\u200be\u0000f\ufeffg\u2028h", 50), "abcdefgh");
  eq("hospital: web address", [A.hpUrl("https://www.example.jp/a/b?c=1#d"), A.hpUrl("http://example.jp"), A.hpUrl("javascript:alert(1)"), A.hpUrl("https://localhost/x"), A.hpUrl("https://a.jp/\"onclick=x"), A.hpUrl("https://a.jp/ b"), A.hpUrl("//a.jp/x"), A.hpUrl("https://a.jp/<b>"), A.hpUrl("https://a.jp/" + "x".repeat(300)), A.hpUrl(null), A.hpUrl(" https://a.jp/ ")],
    ["https://www.example.jp/a/b?c=1#d", "http://example.jp", "", "", "", "", "", "", "", "", "https://a.jp/"]);
  eq("hospital: phone number for the call button",
    ["011-681-8111", "０３－３５４１－５１５１（代表）", "03(3541)5151", "代表 0120 123 456", "0297-39 -2011", "03- 5734-8000", "075ｰ352-2100", "06-6777-3663（代表）090-8538-5583", "①　月～金（祝日及び12/29～1/3を除く）0166-65-2111 ②　①以外0166-66-9901", "+81 3 5372 6686　英語", "+81-(0)3-1234-5678", "047-712-8570　+81-80-6856-2717"].map(A.hpTel),
    ["0116818111", "0335415151", "0335415151", "0120123456", "0297392011", "0357348000", "0753522100", "0667773663", "0166652111", "+81353726686", "+81312345678", "0477128570"]);
  eq("hospital: a number that cannot be read is not guessed", ["O238-85-2422", "5806-3077", "81-3-6912-1565", "3795ｰ9005", "359253855", "055-68-5599", "057/29-6507", "06-6480-836", "内線 1234", "", null, "00000000000000"].map(A.hpTel), ["", "", "", "", "", "", "", "", "", "", "", ""]);
  eq("hospital: approximate distances are rounded up (town 0.5 km steps, city 1 km steps)", [[0.1, 1], [0.5, 1], [0.51, 1], [1.2, 1], [9.9, 1], [10.2, 1], [0.1, 2], [1.2, 2], [7.01, 2], [0.21, 0]].map(function(x){ return A.hpDistText(A.hpApprox(x[0], x[1]), x[1]); }),
    ["≈ 0.5 km", "≈ 0.5 km", "≈ 1 km", "≈ 1.5 km", "≈ 10 km", "≈ 11 km", "≈ 1 km", "≈ 2 km", "≈ 8 km", "210 m"]);
  eq("hospital: card names", ["VISA", "MASTER", "GINREI", "JCB"].map(A.hpCard), ["VISA", "Mastercard", "UnionPay（銀聯）", "JCB"]);
  eq("hospital: website by language", [A.hpWeb({ w:["https://a.jp/ja", "https://a.jp/en", ""] }, true), A.hpWeb({ w:["https://a.jp/ja", "https://a.jp/en", ""] }, false), A.hpWeb({ w:["https://a.jp/ja", "", ""] }, false), A.hpWeb({ w:["", "", "https://a.jp/o"] }, true), A.hpWeb({ w:["", "", ""] }, false), A.hpWeb({}, true)], ["https://a.jp/ja", "https://a.jp/en", "https://a.jp/ja", "https://a.jp/o", "", ""]);
  eq("hospital: the map opens by name and address, never by a position", A.hpMapUrl({ n:"あ&い病院", a:"東京都 新宿区1-2" }), "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("あ&い病院 東京都 新宿区1-2"));
  // 全国の一覧の形
  const cnt0 = function(){ const c = []; for(let i = 0; i < 47; i++) c.push(0); return c; };
  const B1 = "0123456789ab", mk = function(c, list){ return { v:1, b:B1, pub:"2026-12-24", od:"2026-12-01", cnt:c, list:list }; };
  const c2 = cnt0(); c2[0] = 2; c2[12] = 3;
  const L5 = [[43.06, 141.35, 0, 0, 1, "ENZH"], [43.07, 141.36, 1, 1, 0, "EN"], [35.69, 139.70, 0, 2, 0, "ENUR"], [35.70, 139.71, 2, 1, 0, ""], [0, 0, 3, 0, 1, "ENKO"]];
  const ix = A.hpIndex(mk(c2, L5));
  ok("hospital: index is read", !!ix && ix.b === B1 && ix.list.length === 5 && ix.pub === "2026-12-24" && ix.od === "2026-12-01" && ix.off[1] === 2 && ix.off[13] === 5 && ix.off[47] === 5);
  eq("hospital: which prefecture an entry belongs to", [A.hpWhere(ix, 0), A.hpWhere(ix, 1), A.hpWhere(ix, 2), A.hpWhere(ix, 4), A.hpWhere(ix, 5), A.hpWhere(ix, -1), A.hpWhere(ix, 1.5)], [[1, 0], [1, 1], [13, 0], [13, 2], [0, -1], [0, -1], [0, -1]]);
  const badCnt = cnt0(); badCnt[0] = 1.5;
  eq("hospital: a broken index is refused", [null, "x", { v:2, b:B1, cnt:c2, list:L5 }, { v:1, cnt:c2, list:L5 }, { v:1, b:"0123456789AB", cnt:c2, list:L5 }, { v:1, b:"<b>", cnt:c2, list:L5 }, mk(c2.slice(0, 46), L5), mk(c2, L5.slice(0, 4)), mk(badCnt, [L5[0]]), mk(c2, [L5[0], L5[1], L5[2], L5[3], "x"]), mk(c2, [L5[0], L5[1], L5[2], L5[3], [1, 2, 3]]), { v:1, b:B1, cnt:c2 }].map(function(j){ return A.hpIndex(j); }), [null, null, null, null, null, null, null, null, null, null, null, null]);
  const odd = A.hpIndex(mk(c2, [[99, 999, 0, 7, "1", 5], ["a", "b", 1, 0, 1, "EN"], [35, 139, 9, 0, 0, "EN"], [35, 139, 0, 0, 0, "ENXX"], [35, 139, 0, 0, 0, "EN"]]));
  eq("hospital: odd entries are made safe (no position outside Japan, no unknown codes)", odd.list.map(function(e){ return [e.la, e.lo, e.ap, e.k, e.h, e.g.join("")]; }), [[0, 0, 3, 9, 0, ""], [0, 0, 3, 0, 1, "EN"], [0, 0, 3, 0, 0, "EN"], [35, 139, 0, 0, 0, "EN"], [35, 139, 0, 0, 0, "EN"]]);
  ok("hospital: bad dates are dropped", A.hpIndex(mk(c2, L5.map(function(x){ return x; }))).pub === "2026-12-24" && A.hpIndex({ v:1, b:B1, pub:"<b>", od:5, cnt:c2, list:L5 }).pub === "" && A.hpIndex({ v:1, b:B1, pub:"<b>", od:5, cnt:c2, list:L5 }).od === "");
  // しぼりこみ
  const e0 = ix.list[0], e2 = ix.list[2];
  eq("hospital: filters", [A.hpMatch(e0, {}), A.hpMatch(e0, { lg:"ZH" }), A.hpMatch(e0, { lg:"UR" }), A.hpMatch(e2, { lg:"UR", kd:2 }), A.hpMatch(e2, { kd:0 }), A.hpMatch(e0, { kd:0, h24:true }), A.hpMatch(e2, { h24:true }), A.hpMatch(e0, { kd:-1 })], [true, true, false, true, false, true, false, true]);
  // 近い順（別の計算で、答えを出して、くらべる）
  const R = 6371.0088, rad = Math.PI / 180;
  const km = function(a, b, c, d){ const x = Math.sin((c - a) * rad / 2), y = Math.sin((d - b) * rad / 2); return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * rad) * Math.cos(c * rad) * y * y)); };
  const near5 = A.hpNear(ix, 35.6938, 139.7036, {});
  eq("hospital: nearest first, approximate ones rounded up, unknown positions apart", [near5.near.map(function(x){ return x.i; }), near5.nopos, near5.total, near5.near[1].d], [[2, 3, 0, 1], [4], 4, 1]);
  eq("hospital: the filter is applied before the search", [A.hpNear(ix, 35.6938, 139.7036, { lg:"ZH" }).near.map(function(x){ return x.i; }), A.hpNear(ix, 35.6938, 139.7036, { lg:"KO" }).nopos, A.hpNear(ix, 35.6938, 139.7036, { kd:1 }).near.map(function(x){ return x.i; }), A.hpNear(ix, 35.6938, 139.7036, { h24:true }).near.map(function(x){ return x.i; })], [[0], [4], [3, 1], [0]]);
  // 都道府県のファイルの形
  const rec = { n:"あ病院", e:"A Hospital", z:"100-0001", a:"東京都千代田区1-1", b:"1-1 Chiyoda", t:"03-1111-2222", o:"月-金\n9:00-17:00", w:["https://a.jp/", "", "javascript:x"], d:"内科：EN", c:["VISA", "JCB"], cx:"○", q:"", h:0, hx:"1（救急搬送のみ）", dp:0, jm:0, ji:0, ct:"", k:0, em:"", r:"区中央部", s:[[0, "英語"], [9, "x"], "y", [3, "電話通訳"]], g:"ENZHXX", la:35.68, lo:139.76, ap:0 };
  const pf = A.hpPref({ v:1, p:13, b:B1, pub:"2026-12-24", list:[rec, null, { n:5, w:"x", s:"y", c:"z", h:"1", k:7 }] }, 13, 3, B1);
  ok("hospital: a prefecture file is read", !!pf && pf.length === 3);
  eq("hospital: record, cleaned", pf[0], { n:"あ病院", e:"A Hospital", a:"東京都千代田区1-1", b:"1-1 Chiyoda", t:"03-1111-2222", o:"月-金\n9:00-17:00", w:["https://a.jp/", "", ""], d:"内科：EN", c:["VISA", "JCB"], cx:"○", q:"", h:0, hx:"1（救急搬送のみ）", k:0, em:"", g:"ENZH", s:[[0, "英語"], [3, "電話通訳"]] });
  eq("hospital: an odd record becomes an empty one, not an error", pf[2], { n:"", e:"", a:"", b:"", t:"", o:"", w:["", "", ""], d:"", c:[], cx:"", q:"", h:0, hx:"", k:9, em:"", g:"", s:[] });
  eq("hospital: a broken prefecture file is refused", [A.hpPref(null, 13, 0, B1), A.hpPref({ v:1, b:B1, p:12, list:[] }, 13, 0, B1), A.hpPref({ v:1, b:B1, p:13, list:[rec] }, 13, 2, B1), A.hpPref({ v:2, b:B1, p:13, list:[] }, 13, 0, B1), A.hpPref({ v:1, b:B1, p:13 }, 13, 0, B1)], [null, null, null, null, null]);
  eq("hospital: a prefecture file from another build is never mixed in", [A.hpPref({ v:1, b:"ba9876543210", p:13, list:[rec] }, 13, 1, B1), A.hpPref({ v:1, p:13, list:[rec] }, 13, 1, B1), A.hpPref({ v:1, b:B1, p:13, list:[rec] }, 13, 1, ""), A.hpPref({ v:1, b:B1, p:13, list:[rec] }, 13, 1), !!A.hpPref({ v:1, b:B1, p:13, list:[rec] }, 13, 1, B1)], [null, null, null, null, true]);

  // ---- 本物のデータ（life/hosp-*.json）: 全件が、画面の決まりに入る ----
  const J = function(f){ return JSON.parse(read("life/" + f)); };
  const files = fs.readdirSync(path.join(ROOT, "life")).filter(function(f){ return /^hosp-/.test(f); }).sort();
  const want = ["hosp-index.json", "hosp-meta.json"]; for(let p = 1; p <= 47; p++) want.push("hosp-" + (p < 10 ? "0" : "") + p + ".json");
  eq("data: exactly the 49 files", files, want.sort());
  const meta = J("hosp-meta.json"), rawIx = J("hosp-index.json"), IX = A.hpIndex(rawIx);
  ok("data: index is accepted by the app", !!IX);
  ok("data: 2,681 institutions, as in the ministry's list", meta.n === 2681 && IX.list.length === 2681 && rawIx.cnt.reduce(function(a, b){ return a + b; }, 0) === 2681 && JSON.stringify(meta.cnt) === JSON.stringify(rawIx.cnt));
  ok("data: dates and the source file are recorded", meta.pub === "2026-12-24" && meta.od === "2026-12-01" && IX.pub === "2026-12-24" && IX.od === "2026-12-01" && meta.src.list.sha256 === "ef5388f359480988bec38ad0a50495d1bc159f473866b9f8b3acfaf1d66d09d0" && meta.src.list.bytes === 1938179 && meta.src.open.length === 3);
  let total = 0, big = 0; files.forEach(function(f){ const n = fs.statSync(path.join(ROOT, "life", f)).size; total += n; big = Math.max(big, n); });
  ok("data: small enough for a phone (each file under 400 KB, all under 3 MB)", big < 400000 && total < 3000000, [big, total]);
  let n = 0, changed = 0, mism = 0, noName = 0, noAddr = 0, outJp = 0, badUrl = 0, noTel = 0, noLang = 0, unk = 0, kinds = [0, 0, 0], aps = [0, 0, 0, 0], h24 = 0, notes = 0, both = 0, urls = 0; const lc = {}, perPref = [];
  for(let p = 1; p <= 47; p++){
    const raw = J("hosp-" + (p < 10 ? "0" : "") + p + ".json"), cl = A.hpPref(raw, p, IX.cnt[p - 1], IX.b);
    if(!cl){ ok("data: prefecture file " + p + " is accepted by the app", false); continue; }
    perPref.push(cl.length);
    ok("data: prefecture file " + p + " carries the date and the same build stamp as the index", raw.pub === "2026-12-24" && raw.p === p && raw.b === rawIx.b && raw.b === meta.b && A.hpStamp(raw.b));
    raw.list.forEach(function(r, i){
      const c = cl[i], e = rawIx.list[IX.off[p - 1] + i]; n++;
      if(["n", "e", "a", "b", "t", "o", "d", "cx", "q", "em", "g", "hx"].some(function(k){ return (c[k] || "") !== (r[k] || ""); }) || JSON.stringify(c.w) !== JSON.stringify(r.w) || JSON.stringify(c.s) !== JSON.stringify(r.s) || JSON.stringify(c.c) !== JSON.stringify(r.c) || c.h !== r.h || c.k !== r.k) changed++;
      // 全国の一覧と、都道府県のファイルが、同じことを言っている
      const la = r.ap < 3 ? r.la : 0, lo = r.ap < 3 ? r.lo : 0;
      if(e[0] !== la || e[1] !== lo || e[2] !== r.ap || e[3] !== r.k || e[4] !== r.h || e[5] !== r.g) mism++;
      if(!r.n) noName++; if(!r.a) noAddr++;
      if(r.ap < 3 && !A.shInJapan(r.la, r.lo)) outJp++; if(r.ap === 3 && (r.la !== undefined || r.lo !== undefined)) outJp++;
      r.w.forEach(function(u){ if(u && !A.hpUrl(u)) badUrl++; });
      if(!A.hpTel(r.t)) noTel++;
      const g = A.hpCodes(r.g); if(!g.length) noLang++; if(g.join("") !== r.g) unk++; g.forEach(function(x){ lc[x] = (lc[x] || 0) + 1; });
      kinds[r.k]++; aps[r.ap]++; h24 += r.h; if(r.hx){ notes++; if(r.h) both++; } r.w.forEach(function(u){ if(u) urls++; });
    });
  }
  ok("data: every record was read", n === 2681 && JSON.stringify(perPref) === JSON.stringify(rawIx.cnt), n);
  ok("data: the screen changes no text of any record", changed === 0, changed);
  ok("data: index and prefecture files agree for every record", mism === 0, mism);
  ok("data: every record has a name and an address", noName === 0 && noAddr === 0, [noName, noAddr]);
  ok("data: every position is inside Japan, and records without one carry none", outJp === 0, outJp);
  ok("data: every web address is a plain http(s) address", badUrl === 0, badUrl);
  ok("data: only known language codes", unk === 0, unk);
  eq("data: kinds (hospital / clinic / dentist), as counted in the ministry's list", kinds, [1005, 1103, 573]);
  eq("data: how exact the positions are (facility / town / city / none)", aps, [2343, 239, 89, 10]);
  ok("data: positions add up with the record of how they were found", aps[0] === meta.how.name + meta.how.web + meta.how["name~"] + meta.how.addr + meta.how["name+town"] && aps[1] === meta.how.town && aps[2] === meta.how.city && aps[3] === meta.how.none, meta.how);
  eq("data: numbers written in the store notes (no call button / no language read)", [noTel, noLang], [11, 117]);
  // ホームページ: そのまま 1,306・ととのえた 979・ホスト名だけ 8・こわれていてトップだけ（確かめた）332 ／ 出さない: こわれていて確かめられない 154・アドレスでない 14
  eq("data: how the website addresses were read, as written in the store notes", meta.web, { same:1306, tidy:979, "cut-drop":154, cut:332, bare:8, drop:14 });
  ok("data: every website link on the screen is one of those that were kept", urls === meta.web.same + meta.web.tidy + meta.web.cut + meta.web.bare, urls);
  // 「24時間365日」の列に、丸印でなく文が書いてあるもの（「救急搬送のみ」など）は、「24時間」の印にしないで、文のまま出す
  eq("data: notes in the 24-hour column are kept as text and never counted as 24 hours", [notes, both, meta.odd["24h"], meta.odd.support], [31, 0, 31, 19]);
  eq("data: the languages found equal the record made by the tool", Object.keys(lc).sort(), meta.langs.slice().sort());
  eq("data: every language in the data can be chosen, and every choice exists in the data", Object.keys(lc).sort(), codes.slice().sort());
  eq("data: how many institutions list each of the app's languages", ["EN", "AR", "UR", "ID", "BN", "MS", "TR", "FA", "UZ"].map(function(c){ return lc[c]; }), [2515, 95, 114, 352, 123, 234, 96, 107, 7]);
  // 近い順: 本物のデータで、別の計算とくらべる（東京・大阪・稚内・石垣・飛騨 × しぼりこみ）
  [[35.6938, 139.7036], [34.6937, 135.5023], [45.4156, 141.6731], [24.3448, 124.1572], [36.2381, 137.1862]].forEach(function(o){
    [{}, { lg:"UR" }, { lg:"ID", kd:0 }, { kd:2 }, { h24:true }, { lg:"UZ" }].forEach(function(f){
      const all = [];
      IX.list.forEach(function(e, i){ if(f.lg && e.g.indexOf(f.lg) < 0) return; if(f.kd >= 0 && e.k !== f.kd) return; if(f.h24 && !e.h) return; if(e.ap === 3) return;
        let d = km(o[0], o[1], e.la, e.lo); if(e.ap === 1) d = d < 10 ? Math.max(0.5, Math.ceil(d * 2) / 2) : Math.ceil(d); else if(e.ap === 2) d = Math.max(1, Math.ceil(d)); all.push([d, i]); });
      all.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
      const got = A.hpNear(IX, o[0], o[1], f);
      ok("near: same as an independent calculation " + o.join(",") + " " + JSON.stringify(f), JSON.stringify(got.near.map(function(x){ return x.i; })) === JSON.stringify(all.slice(0, 20).map(function(x){ return x[1]; })) && got.total === all.length && got.near.every(function(x, j){ return Math.abs(x.d - all[j][0]) < 0.02; }), [got.near.length, all.length]);
    });
  });
  // プログラムの決まり
  ok("hospital: the only requests are our own quake list, the GSI tile, and our own hospital files", (app.match(/fetch\(/g) || []).length === 3 && app.indexOf('return fetch(u, { signal:ctl ? ctl.signal : undefined }).then(function(r){ if(!r.ok) throw new Error("status"); return r.json(); })') > 0);
  ok("hospital: file addresses are made only from the prefecture number and the version (no place, no filter)", (app.match(/hpJson\(/g) || []).length === 3 && app.indexOf('hpJson(HP_BASE + "index.json?v=" + HP_VER)') > 0 && app.indexOf('hpJson(HP_BASE + pad(p) + ".json?v=" + HP_VER)') > 0 && A.HP_BASE === "/life/hosp-");
  ok("hospital: nothing is loaded before a tap", (app.match(/hpLoadIx\(\)/g) || []).length === 2 && app.indexOf('onclick="lfHpFind()"') > 0 && !/function page\(\)\{[^\n]*\n[^\n]*hpLoadIx\(/.test(app));
  const hpCode = app.slice(app.indexOf("// ---------- 外国語で受診できる病院 ----------"), app.indexOf("function page(){"));
  ok("hospital: nothing is saved on the device", hpCode.length > 3000 && !/localStorage|sessionStorage|indexedDB|document\.cookie/.test(hpCode));
  ok("hospital: a place change from this card never asks GSI", app.indexOf('if(who === "hp"){ drawSh(); if(shFromNow()) hpFind(fh); else drawHp(fh); return; }') > 0 && app.indexOf('if(H.on && who !== "hp") setTimeout(function(){ shFind(); }, 0);') > 0 && !/shFind\(|shGet\(|cyberjapandata|SH_BASE/.test(hpCode));
  ok("hospital: every text from the data is escaped on screen", ["E(r.n)", "E(r.e)", "E(r.a)", "E(r.b)", "E(r.t)", "E(hpMapUrl(r))", "E(web)", "E(hpLangName(c))", "E(hpDistText(x.d, x.ap))", "jp(r.hx, 1)", "jp(r.d, 1)", "jp(r.o, 1)", "jp(r.q, 1)", "jp(r.em, 1)", "jp(s[1], 1)"].every(function(s){ return hpCode.indexOf(s) > 0; }) && hpCode.indexOf("return '<span' + (pre ? ' class=\"lfhppre\"' : '') + ' lang=\"ja\" dir=\"ltr\">' + E(s) + '</span>';") > 0 && !/\+ r\.[a-z]+ \+/.test(hpCode));
  ok("hospital: the call link holds digits only", hpCode.indexOf("href=\"tel:' + tel + '\"") > 0 && /^\+?\d+$/.test(A.hpTel("011-681-8111")) && /^\+\d+$/.test(A.hpTel("+81 3 5372 6686")));
  ok("hospital: Japanese text reads left-to-right and aligns with the page", hpCode.indexOf('class="lfqp lfja" lang="ja" dir="ltr"') > 0 && /\.lfhpd \.lfhppre\{display:block;text-align:-webkit-match-parent;text-align:match-parent\}/.test(app));
  ok("hospital: the place buttons are shared with the shelter card", app.indexOf('root.lfHpHere = function(){ shHere("hp"); };') > 0 && app.indexOf('root.lfHpBack = function(){ backGo("hp"); };') > 0 && app.indexOf('root.lfHpPlace = function(){ placeGo("hp"); };') > 0);
  ok("hospital: version numbers", A.VER === 4 && A.HP_VER === 1 && /var LIFE_VER = 4,/.test(html));
  const LL = JSON.parse(/var LIFEL = (\{.*\});\n/.exec(html)[1]);
  ok("hospital: the home card says hospitals, in every language", /病院/.test(LL.ja.sub) && /hospitals/.test(LL.en.sub) && /المستشفيات/.test(LL.ar.sub) && /ہسپتال/.test(LL.ur.sub) && /rumah sakit/.test(LL.id.sub) && /হাসপাতাল/.test(LL.bn.sub) && /hospital/.test(LL.ms.sub) && /hastaneler/.test(LL.tr.sub) && /بیمارستان/.test(LL.fa.sub) && /shifoxonalar/.test(LL.uz.sub));
  const pv = read("privacy.html"), play = read("android/PLAY.md"), tool = read("tools/hosp-build.py");
  ok("hospital: privacy page", /Hospitals that accept foreign patients \(in the Safety &amp; Living page\)/.test(pv) && /外国語で受診できる病院（「安全・くらし」のページの中）/.test(pv) && /مستشفيات تستقبل المرضى الأجانب/.test(pv) && /Ministry of Health, Labour and Welfare/.test(pv));
  ok("hospital: store notes (sources, terms, how to rebuild, limits)", /外国語で受診できる病院/.test(play) && /newpage_05774\.html/.test(play) && /newpage_43373\.html/.test(play) && /chosakuken/.test(play) && /tools\/hosp-build\.py/.test(play) && /ef5388f359480988bec38ad0a50495d1bc159f473866b9f8b3acfaf1d66d09d0/.test(play) && /2,343件/.test(play) && /117件/.test(play) && /11件/.test(play));
  ok("hospital: the notes say what is kept for offline use and how old files are kept apart", play.indexOf("同じ回に作ったデータの印") > 0 && play.indexOf("1回さがした地域は、電波がなくても出る") > 0);
  ok("hospital: after a file from another build, the index is loaded again", app.indexOf('if(!l){ if(P.ix === ix){ P.ix = null; P.ixp = null; P.pf = {}; P.pfp = {}; } throw new Error("shape"); }') > 0);
  ok("hospital: the building tool never goes online and never cuts a text", !/urllib|requests|http\.client|socket|subprocess|os\.system/.test(tool) && (tool.match(/never cut the text/g) || []).length === 2 && !/\)\[:cap\]/.test(tool) && /if why == "cut" and host\(u\) not in hosts: rec\["w"\]\[k\] = ""/.test(tool));
})();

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

  // ---------- くらしの手続き（市役所・銀行口座・携帯電話）。出どころ: 出入国在留管理庁「生活・就労ガイドブック」第8版 ----------
  {
    const PW = A.PR_WORDS, pk = Object.keys(PW.ja), appSrc = read("life/app.js"), HL = JSON.parse(/var LIFEL = (\{.*\});\n/.exec(read("index.html"))[1]);
    eq("procedures: 10 languages", Object.keys(PW).sort(), LANGS.slice().sort());
    eq("procedures: 54 keys", pk.length, 54);
    LANGS.forEach(function(l){
      eq("procedures: same keys " + l, Object.keys(PW[l]).sort(), pk.slice().sort());
      pk.forEach(function(k){
        const v = PW[l][k];
        ok("procedures: a text " + l + "." + k, typeof v === "string" && (v.trim().length > 0 || (l === "ja" && /^prSay[ABC]$/.test(k))), v);
        ok("procedures: no html, no holes " + l + "." + k, !/[<>{}]/.test(v) && !/undefined|NaN|\[object/.test(v) && v === v.trim() && !/[\u2028\u2029\u200e\u200f]/.test(v), v);
      });
    });
    // 章の形: どの文も、ちょうど1回、画面に出る
    const used = {}; let twice = [];
    const use = function(k){ if(used[k]) twice.push(k); used[k] = 1; };
    A.PR_PLAN.forEach(function(sec){ use(sec.t); use(sec.say); sec.parts.forEach(function(pt){ use(pt[0]); pt[1].forEach(use); }); sec.links.forEach(function(ln){ use(ln[1]); ok("procedures: link target exists " + ln[0], !!A.PR_URLS[ln[0]]); }); });
    ["hPr", "prLead", "prShow", "prNote", "prSrc", "prBookT"].forEach(use);
    eq("procedures: every text is shown exactly once", [pk.filter(function(k){ return !used[k]; }), Object.keys(used).filter(function(k){ return pk.indexOf(k) < 0; }), twice], [[], [], []]);
    eq("procedures: three chapters", A.PR_PLAN.map(function(x){ return x.k + ":" + x.t + ":" + x.parts.length; }), ["a:prA:4", "b:prB:4", "c:prC:2"]);
    ok("procedures: the highlighted lines are real lines", Object.keys(A.PR_WARN).every(function(k){ return A.PR_PLAN.some(function(sec){ return sec.parts.some(function(pt){ return pt[1].indexOf(k) >= 0; }); }); }));
    eq("procedures: highlighted lines", Object.keys(A.PR_WARN).sort(), ["prA5", "prB2b", "prB3b", "prC2a", "prC2c"]);
    // 公式の数字が、どの言葉にも、同じに入っている（ベンガル語・ペルシア語は、その言葉の数字）
    const DG = { bn:"০১২৩৪৫৬৭৮৯", fa:"۰۱۲۳۴۵۶۷۸۹" };
    const loc = function(l, n){ const d = DG[l]; return d ? String(n).replace(/[0-9]/g, function(c){ return d[+c]; }) : String(n); };
    const nums = function(l, t){ return (t.match(/[0-9০-৯۰-۹]+/g) || []).map(function(x){ return x.replace(/[০-৯]/g, function(c){ return "০১২৩৪৫৬৭৮৯".indexOf(c); }).replace(/[۰-۹]/g, function(c){ return "۰۱۲۳۴۵۶۷۸۹".indexOf(c); }); }).join(","); };
    const MILLION = { ja:"100万円", en:"1 million yen", ar:"1 مليون ين", ur:"10 لاکھ ین", id:"1 juta yen", bn:"১০ লাখ ইয়েন", ms:"1 juta yen", tr:"1 milyon yen", fa:"۱ میلیون ین", uz:"1 million iyen" };
    const WANT = { prA1a:"14", prA1d:"12", prA2a:"14", prA2b:"14", prA4a:"75,3", prA4b:"20,60" };
    LANGS.forEach(function(l){
      Object.keys(WANT).forEach(function(k){ eq("procedures: numbers " + l + "." + k, nums(l, PW[l][k]), WANT[k]); });
      ok("procedures: numbers are written in the language's own digits " + l, PW[l].prA1a.indexOf(loc(l, 14)) >= 0 && PW[l].prA4a.indexOf(loc(l, 75)) >= 0 && PW[l].prA4b.indexOf(loc(l, 60)) >= 0, PW[l].prA1a);
      ok("procedures: penalty (1 year, 1 million yen) " + l, PW[l].prB3b.indexOf(MILLION[l]) >= 0 && PW[l].prB3b.indexOf(loc(l, 1)) >= 0 && nums(l, PW[l].prB3b) === (l === "ja" ? "1,100" : (l === "ur" || l === "bn") ? "1,10" : "1,1"), PW[l].prB3b);
      ok("procedures: edition and date in the credit " + l, nums(l, PW[l].prSrc) === (l === "ja" ? "8,2026,2" : "8,2026") && PW[l].prSrc.indexOf(loc(l, A.PR_ED)) >= 0 && PW[l].prSrc.indexOf(loc(l, 2026)) >= 0, PW[l].prSrc);
      // 数字が入っていては、いけない文（書きまちがいを、見つける）
      ["prA1b", "prA1c", "prA2c", "prA3a", "prA3b", "prA5", "prB1a", "prB1c", "prB2a", "prB2b", "prB3a", "prB4a", "prC1a", "prC1b", "prC1c", "prC1d", "prC1e", "prC2a", "prC2b", "prC2c", "prC2d", "prNote"].forEach(function(k){ eq("procedures: no stray number " + l + "." + k, nums(l, PW[l][k]), ""); });
      // 窓口で通じる日本語の名前が、どの言葉の文にも入っている
      ok("procedures: Japanese names of the forms " + l, PW[l].prA1a.indexOf("転入届") >= 0 && PW[l].prA2a.indexOf("転出届") >= 0 && PW[l].prA2a.indexOf("転入届") >= 0 && PW[l].prA2b.indexOf("転居届") >= 0 && PW[l].prA2c.indexOf("転出届") >= 0 && PW[l].prA1d.indexOf("住民票") >= 0 && PW[l].prB1b.indexOf("印鑑") >= 0);
      ok("procedures: the meaning of the counter phrases " + l, l === "ja" ? (PW.ja.prSayA === "" && PW.ja.prSayB === "" && PW.ja.prSayC === "") : (PW[l].prSayA.length > 8 && PW[l].prSayB.length > 8 && PW[l].prSayC.length > 8 && !/[ぁ-んァ-ヶ一-龠]/.test(PW[l].prSayA + PW[l].prSayB + PW[l].prSayC)));
      ok("procedures: three items to bring to the bank " + l, l === "ja" ? /①.*②.*③/.test(PW.ja.prB1b) : new RegExp("\\(" + loc(l, 1) + "\\).*\\(" + loc(l, 2) + "\\).*\\(" + loc(l, 3) + "\\)").test(PW[l].prB1b), PW[l].prB1b);
    });
    ok("procedures: the credit names the agency and says it is not the government's own text", /出入国在留管理庁「生活・就労ガイドブック」第8版（2026年2月）/.test(PW.ja.prSrc) && /国が作った文そのものでは、ありません/.test(PW.ja.prSrc) && /Immigration Services Agency of Japan/.test(PW.en.prSrc) && /not the government's own text/.test(PW.en.prSrc) && /8th edition \(February 2026\)/.test(PW.en.prSrc));
    ok("procedures: edition constants", A.PR_ED === 8 && A.PR_YM === "2026-02");
    ok("procedures: says rules differ by office, bank and company, in every language", LANGS.every(function(l){ return PW[l].prNote.length > 30; }) && /市区町村・銀行・携帯電話会社で、ちがうことがあります/.test(PW.ja.prNote) && /can differ by city office, bank and phone company/.test(PW.en.prNote));
    // 外のリンク: 国の公式のページだけ
    const flat = []; Object.keys(A.PR_URLS).forEach(function(k){ const u = A.PR_URLS[k]; if(typeof u === "string") flat.push(u); else Object.keys(u).forEach(function(q){ flat.push(u[q]); }); });
    ok("procedures: links are official pages only", flat.length === 7 && flat.every(function(u){ return /^https:\/\/www\.(moj|soumu|fsa)\.go\.jp\/[\w\/.\-]+$|^https:\/\/www\.kojinbango-card\.go\.jp\/[\w\/.\-]+$/.test(u); }), flat);
    eq("procedures: the link follows the language, with English as the fallback", [A.prUrl("soumu", "ja"), A.prUrl("soumu", "id"), A.prUrl("soumu", "ar"), A.prUrl("fsa", "ja"), A.prUrl("fsa", "uz"), A.prUrl("myna", "bn"), A.prUrl("book", "tr"), A.prUrl("nothing", "ja")],
      [A.PR_URLS.soumu.ja, A.PR_URLS.soumu.id, A.PR_URLS.soumu.en, A.PR_URLS.fsa.ja, A.PR_URLS.fsa.en, A.PR_URLS.myna, A.PR_URLS.book, ""]);
    ok("procedures: the guidebook link is the same page as in the guide card", A.PR_URLS.book === A.URLS.book);
    eq("procedures: the Japanese to show at the counter", A.PR_SAY, { a:"転入届を出したいです。", b:"銀行口座を開きたいです。", c:"携帯電話を契約したいです。" });
    // 画面: 何も保存しない・何も送らない。カードの場所
    const a0 = appSrc.indexOf("// ---------- くらしの手続き ----------"), a1 = appSrc.indexOf("function page(){"), scr = appSrc.slice(a0, a1);
    ok("procedures: the screen part saves nothing and sends nothing", a0 > 0 && a1 > a0 && !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|navigator\.|document\.cookie|sendBeacon/.test(scr), scr.length);
    ok("procedures: every text goes through the escaper", (scr.match(/LR\(/g) || []).length >= 8 && !/'\s*\+\s*LR\(/.test(scr.replace(/E\(LR\([^)]*\)\)/g, "").replace(/\(LR\(s\.say\) \?/g, "").replace(/more\([^;]*;/g, "").replace(/function LR[^\n]*\n/, "")), "raw LR");
    ok("procedures: the card sits between the visa card and the help card", appSrc.indexOf('id="lf_zr"') < appSrc.indexOf('id="lf_pr"') && appSrc.indexOf('id="lf_pr"') < appSrc.indexOf('id="lf_ask"'));
    ok("procedures: only the three chapters can be remembered as open", appSrc.indexOf('root.lfPrTog = function(k, on){ if(k === "a" || k === "b" || k === "c") R.open[k] = !!on; };') > 0);
    ok("procedures: the home card says paperwork, in every language", /手続き/.test(HL.ja.sub) && /paperwork/.test(HL.en.sub) && /الإجراءات/.test(HL.ar.sub) && /کارروائی/.test(HL.ur.sub) && /prosedur/.test(HL.id.sub) && /দাপ্তরিক/.test(HL.bn.sub) && /urusan rasmi/.test(HL.ms.sub) && /işlemler/.test(HL.tr.sub) && /کارهای اداری/.test(HL.fa.sub) && /tartiblar/.test(HL.uz.sub));
    // 版が新しくなったときに使う道具: 文の鍵が、本物か
    const gc = read("tools/guide-check.py"), gk = []; gc.replace(/\("(pr[A-C][0-9][a-e]?|prA5)", "/g, function(m, k){ gk.push(k); return m; });
    const content = []; A.PR_PLAN.forEach(function(sec){ sec.parts.forEach(function(pt){ pt[1].forEach(function(k){ content.push(k); }); }); });
    ok("procedures: the checking tool covers every line of the card", gk.length >= 40 && gk.every(function(k){ return content.indexOf(k) >= 0; }) && content.every(function(k){ return gk.indexOf(k) >= 0; }), content.filter(function(k){ return gk.indexOf(k) < 0; }));
    ok("procedures: the checking tool never goes online", !/urllib|requests|http\.client|socket|subprocess|os\.system/.test(gc));
    const play2 = read("android/PLAY.md");
    ok("procedures: the notes file records the source, the edition and the terms", play2.indexOf("くらしの手続き") > 0 && play2.indexOf("生活・就労ガイドブック") > 0 && play2.indexOf("第8版") > 0 && play2.indexOf("公共データ利用規約") > 0 && play2.indexOf("tools/guide-check.py") > 0);
  }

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
  ok("the page never sends the date or the place", !/car-zairyu[^\n]{0,200}fetch\(/.test(app) && (app.match(/fetch\(/g) || []).length === 3 && app.indexOf('fetch("/api/quake", { cache:"no-store"') > 0);   // あとの2つは、国土地理院のタイル（「近くの避難場所」）と、このアプリの病院のファイル（「外国語で受診できる病院」）
  ok("geolocation only in the evacuation-site search", (app.match(/navigator\.geolocation/g) || []).length === 2 && (app.match(/getCurrentPosition/g) || []).length === 1);
  ok("tel links", app.indexOf('href="tel:\' + num.replace(/-/g, "")') > 0 && Object.keys(A.TEL).every(function(k){ return /^[0-9-]+$/.test(A.TEL[k]); }));
  ok("outside links open safely", (app.match(/target="_blank"/g) || []).length === (app.match(/rel="noopener noreferrer"/g) || []).length);
  ok("credit to JMA in every language", LANGS.every(function(l){ return W[l].qkSrc.indexOf("{u}") >= 0; }) && /気象庁ホームページ/.test(W.ja.qkSrc) && /加工して作成/.test(W.ja.qkSrc));
  ok("says it does not issue warnings", /予想や警報を出しません/.test(W.ja.qkNote) && /does not make forecasts or warnings/.test(W.en.qkNote));
  const priv = read("privacy.html");
  ok("privacy page mentions the new page", /Safety (&amp;|and) Living/.test(priv) && /安全・くらし/.test(priv) && /jma\.go\.jp|Japan Meteorological Agency/.test(priv), "privacy.html");
  console.log("life: " + pass + " pass, " + bad + " fail");
  process.exit(bad ? 1 : 0);
})().catch(function(e){ console.log("ERR", e && e.stack); process.exit(1); });
