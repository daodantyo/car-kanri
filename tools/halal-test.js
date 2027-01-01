// ハラールマップの計算（halal/app.js の上の半分）の試験。  node tools/halal-test.js
const H = require("../halal/app.js");
let pass = 0, bad = 0;
function ok(name, cond, more){ if(cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 300)); } }
// 日本の時刻で、曜日と時刻を指定して、その時刻（UTC の Date）を作る。2027-01-03 は日曜
function jst(dow, hh, mm){ return new Date(Date.UTC(2027, 0, 3 + dow, hh - 9, mm || 0)); }
const SU = 0, MO = 1, TU = 2, WE = 3, TH = 4, FR = 5, SA = 6;
function on(oh, d, h, m){ return H.openNow(oh, jst(d, h, m)); }

// 1. 営業時間（本物の OpenStreetMap にあった書き方）
ok("24/7", on("24/7", MO, 3) === true);
ok("simple range", on("09:00-21:00", MO, 9) === true && on("09:00-21:00", MO, 8, 59) === false && on("09:00-21:00", SU, 20, 59) === true && on("09:00-21:00", SU, 21) === false);
ok("two ranges ;", on("11:00-15:00; 17:00-22:00", TU, 16) === false && on("11:00-15:00; 17:00-22:00", TU, 17) === true && on("11:00-15:00; 17:00-22:00", TU, 12) === false, "later rule for the same days replaces the earlier one (OSM rule)");
ok("two ranges ,", on("11:00-15:00,17:00-22:00", TU, 12) === true && on("11:00-15:00,17:00-22:00", TU, 16) === false && on("11:15-15:00, 17:15-23:00", TU, 22, 59) === true);
ok("Mo-Su", on("Mo-Su 11:00-22:00", SU, 11) === true && on("Mo-Su 11:00-22:00", SA, 22) === false);
ok("days + off", on("Mo, Fr-Su 12:00-20:00; Tu-Th off", MO, 13) === true && on("Mo, Fr-Su 12:00-20:00; Tu-Th off", WE, 13) === false && on("Mo, Fr-Su 12:00-20:00; Tu-Th off", SA, 19, 59) === true);
ok("weekday / weekend", on("Mo-Sa 11:30-21:00; Su,PH 11:30-18:00", SU, 19) === false && on("Mo-Sa 11:30-21:00; Su,PH 11:30-18:00", SA, 19) === true && on("Mo-Sa 11:30-21:00; Su,PH 11:30-18:00", SU, 17) === true);
ok("one day off", on("Mo-Tu,Th-Su 11:00-20:00; We off", WE, 12) === false && on("Mo-Tu,Th-Su 11:00-20:00; We off", TH, 12) === true);
ok("wrap day range Th-Tu", on("Th-Tu 12:00-15:00, 17:00-21:00", WE, 13) === false && on("Th-Tu 12:00-15:00, 17:00-21:00", TU, 13) === true && on("Th-Tu 12:00-15:00, 17:00-21:00", TH, 20) === true && on("Th-Tu 12:00-15:00, 17:00-21:00", SU, 16) === false);
ok("Su-We / Th-Sa", on("Su-We 12:00-23:00; Th-Sa 12:00-16:30", TH, 17) === false && on("Su-We 12:00-23:00; Th-Sa 12:00-16:30", WE, 17) === true);
ok("past midnight", on("18:00-02:00", MO, 1, 30) === true && on("18:00-02:00", MO, 2) === false && on("18:00-02:00", MO, 17, 59) === false && on("18:00-02:00", MO, 23) === true);
ok("past midnight from yesterday only", on("Fr 18:00-02:00", SA, 1) === true && on("Fr 18:00-02:00", SA, 19) === false && on("Fr 18:00-02:00", FR, 1) === false);
ok("until 03:00", on("Mo-Su 11:00-03:00", TU, 2, 59) === true && on("Mo-Su 11:00-03:00", TU, 3) === false);
ok("24:00", on("Mo-Su,PH 09:00-24:00", FR, 23, 59) === true && on("Mo-Su 09:00-24:00", FR, 8) === false);
ok("Sunday missing = closed", on("Mo-Fr 08:00-18:00; Sa 08:00-16:00", SU, 10) === false && on("Mo-Fr 08:00-18:00; Sa 08:00-16:00", SA, 15) === true);
ok("comma then days", on("Mo-Fr 11:00-14:00,18:00-22:00, Sa,Su 11:00-22:00", SA, 15) === true && on("Mo-Fr 11:00-14:00,18:00-22:00, Sa,Su 11:00-22:00", MO, 15) === false && on("Mo-Fr 11:00-14:00,18:00-22:00, Sa,Su 11:00-22:00", MO, 19) === true);
ok("days only = all day", on("Mo-Fr", TU, 4) === true && on("Mo-Fr", SA, 4) === false);
ok("full-width and dashes", on("１１：００〜２２：００".normalize("NFKC"), MO, 12) === true && on("11:00–22:00", MO, 12) === true);
// 読めない書き方は「分からない」
for (const s of ["Mo-Fr 11:00-14:00+,18:00-24:00+, Sa,Su 11:00-24:00+", "sunrise-sunset", "Jan-Mar 10:00-18:00", "Mo[1] 10:00-12:00", "10:00-18:00 \"by appointment\"", "open", "abc", "", null, "25:00-26:00", "10:70-11:00", "PH off", "PH-Mo 10:00-12:00", "week 1-53/2 Mo 10:00-12:00", "x".repeat(300)]) ok("unknown: " + String(s).slice(0, 30), H.openNow(s, jst(MO, 12)) === null, H.openNow(s, jst(MO, 12)));
ok("PH rule is ignored, the rest is used", on("Mo-Su 10:00-20:00; PH off", MO, 12) === true);
ok("parseHours shape", H.parseHours("24/7").all === true && Array.isArray(H.parseHours("Mo 10:00-12:00").days[1]) && H.parseHours("Mo off").days[1] === "off");

// 2. 一覧を作る
const api = { op: [
  { id: "oaaaaaaaaaaaa", lv: 1, n: "認証の店", c: "rest", pf: "東京都", ci: "新宿区", ad: "1-2-3", la: 35.69, lo: 139.7, body: "テスト認証団体", scope: "店全体", no: "A-1", at: "2026-12-20", until: "2099-01-01", src: "認証団体の一覧", url: "https://example.org/list", oh: "11:00-22:00", pr: 2, f: ["nopork", "noalcohol", "zzz"], web: "https://example.com/", tel: "03-1234-5678" },
  { id: "obbbbbbbbbbbb", lv: 2, n: "自己申告の店", c: "ramen", pf: "大阪府", at: "2026-11-01", src: "お店に電話", f: ["nopork"], url: "javascript:alert(1)", web: "http://example.com" },
  { id: "occcccccccccc", lv: 1, n: "期限切れ", c: "rest", pf: "東京都", body: "団体", scope: "店全体", at: "2024-01-01", until: "2025-01-01", src: "x", expired: true },
  { id: "odddddddddddd", lv: 1, n: "分類がおかしい", c: "bar", pf: "東京都" }, null, "x", { lv: 1, n: "id なし", c: "rest" } ],
  osm: { at: 1, base: "2027-01-01", items: [
    { id: "n1", la: 35.7017, lo: 139.7704, n: "ケバブA", ne: "Kebab A", c: "rest", h: "yes", cu: "kebab", oh: "11:00-22:00", t: "2026-06-07" },
    { id: "n2", la: 35.7021, lo: 139.6995, n: "Halal Food", c: "super", h: "only", f: ["only"], t: "2026-04-04" },
    { id: "n3", la: 35.6901, lo: 139.7001, n: "認証の店", c: "rest", h: "yes" },                       // 運営の登録と同じ場所・同じ名前 → 出さない
    { id: "n4", la: 34.69, lo: 135.19, n: "認証の店", c: "rest", h: "yes" },                           // 同じ名前でも、遠い → 出す
    { id: "n5", la: 35.77, lo: 140.39, n: "成田空港 礼拝室", c: "prayer", w: "air", fl: "3" },
    { id: "w6", la: 35.66, lo: 139.69, n: "", c: "mosque", f: ["women"] },
    { id: "n7", n: "位置なし", c: "rest" }, { id: "n8", la: 35, lo: 139, n: "x", c: "zzz" }, { id: "n9", la: 35, lo: 139, n: "w だめ", c: "rest", w: "zzz", web: "http://a.example" } ] } };
const users = [{ key: "-Nabc", name: "利用者の店", kind: "rest", pref: "東京都", city: "豊島区", owner: "U1" }, { key: "-Nabd", name: "利用者の食材店", kind: "shop", pref: "愛知県", city: "", owner: "U2" }, { name: "key なし" }, null];
const all = H.build(api, users), by = id => all.find(x => x.id === id);
ok("count", all.length === 3 + 6 + 2, all.map(x => x.id));
ok("op: certified", by("oaaaaaaaaaaaa").lv === 1 && by("oaaaaaaaaaaaa").tl === 1 && by("oaaaaaaaaaaaa").f.join() === "nopork,noalcohol" && by("oaaaaaaaaaaaa").pr === 2 && by("oaaaaaaaaaaaa").url === "https://example.org/list");
ok("op: self-declared; bad links are dropped", by("obbbbbbbbbbbb").lv === 2 && by("obbbbbbbbbbbb").tl === 2 && by("obbbbbbbbbbbb").url === "" && by("obbbbbbbbbbbb").web === "" && by("obbbbbbbbbbbb").la === null);
ok("op: expired certification is not counted as certified", by("occcccccccccc").lv === 1 && by("occcccccccccc").expired === true && by("occcccccccccc").tl === 4);
ok("osm: always level 4", ["n1", "n2", "n4", "n5", "w6", "n9"].every(id => by(id) && by(id).lv === 4 && by(id).tl === 4));
ok("osm: same place as an operator entry is hidden; far one is kept", !by("n3") && !!by("n4"));
ok("osm: only flag, where, floor", by("n2").f.join() === "only" && by("n2").h === "only" && by("n5").w === "air" && by("n5").fl === "3" && by("n9").w === "" && by("n9").web === "");
ok("osm: no position / bad category are dropped", !by("n7") && !by("n8"));
ok("user posts: level 3, kind → category", by("u-Nabc").lv === 3 && by("u-Nabc").c === "rest" && by("u-Nabd").c === "super" && by("u-Nabc").owner === "U1" && by("u-Nabc").la === null);
ok("a Google/OSM listing can never be level 1", all.filter(x => x.lv === 1).every(x => /^o/.test(x.id)) && all.filter(x => x.tl === 1).length === 1);
{ const d = H.build({ osm: { items: [{ id: "n900", la: 35.18, lo: 136.77, n: "M1", c: "mosque", dn: "ahmadiyya" }, { id: "n901", la: 35.28, lo: 136.77, n: "M2", c: "mosque", dn: "<b>x</b>" }, { id: "n902", la: 35.38, lo: 136.77, n: "M3", c: "mosque" }] } }, []);
  ok("group written on the map is passed through; odd text is dropped", d.length === 3 && d[0].dn === "ahmadiyya" && d[1].dn === "" && d[2].dn === ""); }
ok("junk input", H.build(null, null).length === 0 && H.build({ op: "x", osm: { items: "y" } }, "z").length === 0);

// 3. しぼる・数える・並べる
const here = { lat: 35.6895, lng: 139.6917 };
all.forEach(x => { x.km = x.la !== null ? H.km2(here.lat, here.lng, x.la, x.lo) : null; x.open = x.oh ? H.openNow(x.oh, jst(MO, 12)) : null; });
const ids = F => all.filter(x => H.match(x, F)).map(x => x.id).sort().join();
ok("no filter = all", all.filter(x => H.match(x, {})).length === all.length && all.filter(x => H.match(x, { cat: "all" })).length === all.length);
ok("category", ids({ cat: "rest" }) === ["n1", "n4", "n9", "oaaaaaaaaaaaa", "occcccccccccc", "u-Nabc"].sort().join() && ids({ cat: "ramen" }) === "obbbbbbbbbbbb" && ids({ cat: "mosque" }) === "w6" && ids({ cat: "prayer" }) === "n5");
ok("where (airport)", ids({ cat: "air" }) === "n5" && ids({ cat: "sta" }) === "" && ids({ cat: "hotel" }) === "");
ok("prefecture", ids({ pref: "大阪府" }) === "obbbbbbbbbbbb" && ids({ pref: "愛知県" }) === "u-Nabd");
ok("name search (kana / case / english name)", ids({ q: "kebab" }) === "n1" && ids({ q: "ケバブ" }) === "n1" && ids({ q: "HALAL food" }) === "n2" && ids({ q: "豊島" }) === "u-Nabc" && ids({ q: "zzzz" }) === "");
ok("distance", ids({ km: 1 }) === "oaaaaaaaaaaaa" && ids({ km: 3 }) === "n2,oaaaaaaaaaaaa" && ids({ km: 10 }).split(",").length === 4 && !/u-N|obbb/.test(ids({ km: 30 })), ids({ km: 10 }));
ok("open now", ids({ open: true }) === ["n1", "oaaaaaaaaaaaa"].sort().join());
ok("trust levels", ids({ lv: { 1: true } }) === "oaaaaaaaaaaaa" && ids({ lv: { 2: true } }) === "obbbbbbbbbbbb" && ids({ lv: { 3: true } }) === "u-Nabc,u-Nabd" && ids({ lv: { 1: true, 2: true } }) === "oaaaaaaaaaaaa,obbbbbbbbbbbb" && ids({ lv: { 4: true } }).split(",").length === 7 && ids({ lv: { 1: false } }).split(",").length === all.length);
ok("price", ids({ price: 2 }) === "oaaaaaaaaaaaa" && ids({ price: 3 }) === "");
ok("conditions (all must hold)", ids({ f: { nopork: true } }) === "oaaaaaaaaaaaa,obbbbbbbbbbbb" && ids({ f: { nopork: true, noalcohol: true } }) === "oaaaaaaaaaaaa" && ids({ f: { women: true } }) === "w6" && ids({ f: { parking: true } }) === "" && ids({ f: { nopork: false } }).split(",").length === all.length);
ok("skip (for counts)", all.filter(x => H.match(x, { km: 1, open: true }, "km")).length === 2 && all.filter(x => H.match(x, { f: { parking: true } }, "f:parking")).length === all.length);
const sorted = H.sortItems(all.slice()).map(x => x.id);
ok("sort: nearest first, then unknown distance by trust level", sorted[0] === "oaaaaaaaaaaaa" && sorted[1] === "n2" && sorted.indexOf("n4") < sorted.indexOf("obbbbbbbbbbbb") && sorted.slice(-4).join() === "obbbbbbbbbbbb,u-Nabc,u-Nabd,occcccccccccc".split(",").sort((a, b) => by(a).tl - by(b).tl || (by(a).n < by(b).n ? -1 : 1)).join(), sorted);

// 4. 地図を開く住所
ok("google: category + place", H.gUrl("ramen", "", here) === "https://www.google.com/maps/search/halal%20ramen/@35.69,139.69,13z" && H.gUrl("mosque", "大阪府", here) === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("mosque 大阪府") && H.gUrl("zzz", "", null) === "https://www.google.com/maps/search/?api=1&query=halal%20food");
ok("google: all 12 categories have a search word", H.CATS.every(c => H.GQ[c] && /^https:\/\/www\.google\.com\/maps\/search\//.test(H.gUrl(c, "", null))) && H.CATS.length === 12);
ok("google: the place is rounded (about 1 km)", !/35\.6895/.test(H.gUrl("rest", "", here)));
ok("map link: point / name", H.mapUrl(by("n1")) === "https://www.google.com/maps/search/?api=1&query=35.7017%2C139.7704" && H.mapUrl(by("u-Nabc")) === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("利用者の店 東京都豊島区"));
console.log("halal map: " + pass + " pass" + (bad ? " / " + bad + " NG" : ""));
process.exit(bad ? 1 : 0);
