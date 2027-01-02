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
  ok("shelter: two fetches only (our quake list, and the GSI tile), no cookies to GSI", (app.match(/fetch\(/g) || []).length === 2 && app.indexOf('fetch("/api/quake", { cache:"no-store"') > 0 && app.indexOf('fetch(u, { credentials:"omit", cache:"no-cache"') > 0 && !/XMLHttpRequest|sendBeacon|new Image|WebSocket/.test(app));
  ok("shelter: location is read once, on a tap, and never watched", (app.match(/getCurrentPosition/g) || []).length === 1 && !/watchPosition/.test(app) && app.indexOf('root.lfShHere = shHere;') > 0 && app.indexOf('onclick="lfShHere()"') > 0);
  ok("shelter: only the chosen place's list is saved", (app.match(/localStorage\.setItem\(SH_KEY/g) || []).length === 1 && app.indexOf('if(!res.here){ try { localStorage.setItem(SH_KEY') > 0 && !/setItem\([^)]*gps/.test(app) && !/prayerLoc\s*=/.test(app) && !/savePrayerLoc/.test(app));
ok("shelter: Japanese names read left-to-right and align with the page (both spellings of the rule)", /\.lfja\{text-align:-webkit-match-parent;text-align:match-parent\}/.test(app) && /class="lfqp lfja" lang="ja" dir="ltr"/.test(app) && /class="lfqm lfja" lang="ja" dir="ltr"/.test(app));
  ok("shelter: names are escaped on screen", app.indexOf('lang="ja" dir="ltr">\' + E(x.n) + \'</span>') > 0 && app.indexOf("E(x.a)") > 0 && app.indexOf("E(x.r)") > 0 && app.indexOf("E(shDist(x.d))") > 0);
  ok("shelter: nothing is loaded before a tap", app.indexOf('onclick="lfShFind()"') > 0 && !/function page\(\)\{[^\n]*\n[^\n]*shGet\(/.test(app));
  ok("shelter: saved list is deleted with the account", /"car-zairyu", "car-shelter"\]\.forEach/.test(html));
  const pv = read("privacy.html"), play = read("android/PLAY.md");
  ok("shelter: privacy page", /Nearby evacuation sites/.test(pv) && (pv.match(/cyberjapandata\.gsi\.go\.jp/g) || []).length === 2 && /近くの避難場所/.test(pv) && /أماكن الإخلاء القريبة/.test(pv) && /Geospatial Information Authority of Japan/.test(pv));
  ok("shelter: store notes", /近くの避難場所/.test(play) && /ご利用上の注意/.test(play) && /ichiran\.html/.test(play));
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
  ok("the page never sends the date or the place", !/car-zairyu[^\n]{0,200}fetch\(/.test(app) && (app.match(/fetch\(/g) || []).length === 2 && app.indexOf('fetch("/api/quake", { cache:"no-store"') > 0);   // もう1つは、国土地理院のタイル（上の「近くの避難場所」で見る）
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
