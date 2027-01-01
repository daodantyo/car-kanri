// ハラールマップの入口（api/places.js）の試験。にせものの入れ物（Blob）と、にせものの OpenStreetMap を使う。外へは、つながない。
//   node tools/places-api-test.js
const path = require("path");
const store = { files: {}, fail: false, puts: [] };
const fakeBlob = {
  get: async function (p, o) { if (store.fail) throw new Error("down"); if (!o || o.access !== "private") throw new Error("bad get"); if (!(p in store.files)) return null; return { statusCode: 200, stream: new Response(store.files[p]).body }; },
  put: async function (p, body, o) { if (store.fail) throw new Error("down"); store.puts.push({ p: p, o: o }); store.files[p] = body; return {}; }
};
const Module = require("module"), realLoad = Module._load;
Module._load = function (request) { return request === "@vercel/blob" ? fakeBlob : realLoad.apply(this, arguments); };
const P = require(path.join(__dirname, "..", "api", "places.js"))._test;
const ADMIN = require(path.join(__dirname, "..", "api", "_admin.js"))[0];
let pass = 0, bad = 0;
function ok(name, cond, more) { if (cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 400)); } }
function mkRes() { return { statusCode: 0, h: {}, body: "", setHeader: function (k, v) { this.h[k.toLowerCase()] = v; }, end: function (b) { this.body = b || ""; } }; }
let realNow = Date.now;
async function call(method, url, o) {
  o = o || {}; const res = mkRes(), calls = [];
  const req = { method: method, url: url, headers: Object.assign({}, o.token ? { authorization: "Bearer " + o.token } : {}, o.headers || {}), body: o.body };
  const fetchImpl = async function (u, opt) { calls.push({ u: u, opt: opt }); const a = typeof o.osm === "function" ? o.osm(u, calls.length) : o.osm; if (a === "throw" || a === undefined) throw new Error("net"); return { status: a.status || 200, ok: !a.status || a.status < 300, json: async function () { return a.json; } }; };
  const verify = async function (t) { return t === "admin" ? { uid: "A1", email: ADMIN, emailVerified: true } : t === "user" ? { uid: "U1", email: "someone@example.com", emailVerified: true } : null; };
  await P.handler(req, res, { fetch: fetchImpl, verify: verify });
  let j = null; try { j = JSON.parse(res.body); } catch (e) {}
  return { s: res.statusCode, j: j, h: res.h, calls: calls };
}
const N = (id, la, lo, tags, more) => Object.assign({ type: "node", id: id, lat: la, lon: lo, timestamp: "2026-03-04T05:06:07Z", version: 3, user: "mapper_name", uid: 4242, changeset: 99, tags: tags }, more || {});
function many(n) { const a = []; for (let i = 0; i < n; i++) a.push(N(1000 + i, 35 + i * 0.001, 139.7, { name: "店" + i, amenity: "restaurant", "diet:halal": "yes" })); return a; }
(async function () {
  // 1. OpenStreetMap の1件を、アプリの形にする
  let o = P.normOsm(N(1, 35.681236, 139.767125, { name: "ケバブ屋", "name:en": "Kebab Ya", amenity: "restaurant", "diet:halal": "only", cuisine: "kebab;turkish", opening_hours: "Mo-Su 11:00-22:00", website: "https://example.com/", "addr:province": "東京都", "addr:city": "千代田区", "addr:quarter": "丸の内", "addr:neighbourhood": "1", "addr:block_number": "9", "addr:housenumber": "1", "drink:alcohol": "no" }));
  ok("restaurant", o && o.id === "n1" && o.la === 35.68124 && o.lo === 139.76713 && o.n === "ケバブ屋" && o.ne === "Kebab Ya" && o.c === "rest" && o.h === "only" && o.cu === "kebab, turkish" && o.oh === "Mo-Su 11:00-22:00" && o.web === "https://example.com/" && o.ad === "東京都千代田区丸の内1-9-1" && o.t === "2026-03-04" && o.f.join() === "only,noalcohol", o);
  ok("mapper's name and number are not kept", !/mapper_name|4242|changeset|version/.test(JSON.stringify(o)));
  ok("ramen", P.normOsm(N(2, 35, 139, { name: "麺", amenity: "restaurant", cuisine: "ramen", "diet:halal": "yes" })).c === "ramen");
  ok("yakiniku", P.normOsm(N(3, 35, 139, { name: "焼肉", amenity: "restaurant", cuisine: "yakiniku", halal: "yes" })).c === "yakiniku" && P.normOsm(N(3, 35, 139, { name: "BBQ", amenity: "restaurant", cuisine: "barbecue", "diet:halal": "yes" })).c === "yakiniku");
  ok("sushi", P.normOsm(N(4, 35, 139, { name: "寿司", amenity: "restaurant", cuisine: "sushi;japanese", "diet:halal": "yes" })).c === "sushi");
  ok("cuisine=halal only", (o = P.normOsm(N(5, 35, 139, { name: "Curry", amenity: "fast_food", cuisine: "indian;halal" }))) && o.c === "rest" && o.h === "yes");
  ok("butcher", P.normOsm(N(6, 35, 139, { name: "肉屋", shop: "butcher", "diet:halal": "only" })).c === "butcher");
  ok("grocery", P.normOsm(N(7, 35, 139, { name: "Halal Food", shop: "supermarket", halal: "yes" })).c === "super" && P.normOsm(N(7, 35, 139, { name: "Spice", shop: "convenience", "diet:halal": "only" })).c === "super");
  ok("ordinary convenience store with 'halal=yes' is dropped", P.normOsm(N(7, 35, 139, { name: "コンビニ", shop: "convenience", "diet:halal": "yes" })) === null);
  ok("address: chome kept as written; romaji joined with spaces; full address wins", P.normOsm(N(7, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes", "addr:city": "富士吉田市", "addr:quarter": "下吉田", "addr:neighbourhood": "三丁目", "addr:block_number": "6", "addr:housenumber": "28" })).ad === "富士吉田市下吉田三丁目6-28"
    && P.normOsm(N(7, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes", "addr:province": "Shizuoka", "addr:city": "Mishima", "addr:quarter": "Yata", "addr:block_number": "1056", "addr:housenumber": "5" })).ad === "Shizuoka Mishima Yata 1056-5"
    && P.normOsm(N(7, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes", "addr:full": "東京都港区1-1", "addr:city": "x" })).ad === "東京都港区1-1" && !("ad" in P.normOsm(N(7, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes" }))));
  ok("hotel", P.normOsm(N(8, 35, 139, { name: "Hotel", tourism: "hotel", "diet:halal": "yes" })).c === "hotel");
  ok("mosque", (o = P.normOsm(N(9, 35.66, 139.69, { name: "東京ジャーミイ", amenity: "place_of_worship", religion: "muslim", female: "yes" }))) && o.c === "mosque" && !o.h && o.f.join() === "women" && !o.cu);
  ok("mosque without name is kept", (o = P.normOsm(N(10, 35, 139, { amenity: "place_of_worship", religion: "muslim" }))) && o.c === "mosque" && o.n === "");
  ok("musalla = prayer room", P.normOsm(N(11, 35, 139, { name: "X", amenity: "place_of_worship", religion: "muslim", place_of_worship: "musalla" })).c === "prayer");
  ok("prayer room by name + airport + floor", (o = P.normOsm(N(12, 35.77, 140.39, { name: "成田空港 第2ターミナル 礼拝室", amenity: "place_of_worship", religion: "muslim", level: "3" }))) && o.c === "prayer" && o.w === "air" && o.fl === "3", o);
  ok("inside a big airport (by position): airport category; just outside: not", P.normOsm(N(13, 35.7735, 140.3877, { name: "Prayer Room", amenity: "place_of_worship", religion: "multifaith" })).w === "air" && P.normOsm(N(13, 35.5450, 139.7690, { name: "そば", amenity: "restaurant", "diet:halal": "yes" })).w === "air" && !("w" in P.normOsm(N(13, 35.7767, 140.3183, { name: "成田の店", amenity: "restaurant", "diet:halal": "yes" }))) && !("w" in P.normOsm(N(13, 35.7735, 140.3877, { name: "x", amenity: "place_of_worship", religion: "muslim" }))));
  ok("prayer room at a station", P.normOsm(N(13, 35.68, 139.76, { name: "Prayer Room", "name:en": "Tokyo Station Prayer Room", amenity: "prayer_room" })).w === "sta");
  ok("prayer room in a mall", P.normOsm(N(14, 35, 139, { name: "イオンモール 礼拝室", amenity: "prayer_room", religion: "multifaith" })).w === "mall");
  ok("multi-faith prayer room / room=prayer", P.normOsm(N(15, 35.55, 139.78, { name: "Prayer Room", amenity: "place_of_worship", religion: "multifaith" })).c === "prayer" && P.normOsm(N(15, 35, 139, { room: "prayer", level: "2" })).c === "prayer" && P.normOsm(N(15, 35, 139, { room: "prayer", religion: "christian" })) === null);
  ok("multi-faith place of another religion is dropped (by its name)", ["創価学会", "立正佼成会", "ＪＡ葬祭", "Chapel Two", "世界平和統一家庭連合 札幌白石家庭教会", "アレフ 札幌白石施設", "千手堂跡"].every(function (nm) { return P.normOsm(N(16, 35, 139, { name: nm, amenity: "place_of_worship", religion: "multifaith" })) === null; }));
  ok("multi-faith place without a prayer-room name is dropped; with the tag it is kept", P.normOsm(N(16, 35, 139, { name: "みんなの広場", amenity: "place_of_worship", religion: "multifaith" })) === null && P.normOsm(N(16, 35, 139, { name: "みんなの広場", amenity: "prayer_room" })).c === "prayer" && P.normOsm(N(16, 35, 139, { name: "観音堂", amenity: "prayer_room" })) === null && P.normOsm(N(16, 35, 139, { name: "祈祷室", "name:en": "Prayer Room", amenity: "place_of_worship", religion: "multifaith" })).c === "prayer");
  ok("half-width kana in a name is made normal", P.normOsm(N(17, 43.07, 141.34, { name: "札幌ﾏｽｼﾞｯﾄﾞ", amenity: "place_of_worship", religion: "muslim" })).n === "札幌マスジッド");
  ok("denomination is passed as written, for mosques only", P.normOsm(N(18, 35.18, 136.77, { name: "M", amenity: "place_of_worship", religion: "muslim", denomination: "Ahmadiyya" })).dn === "ahmadiyya" && P.normOsm(N(18, 35.18, 136.77, { name: "M", amenity: "place_of_worship", religion: "muslim" })).dn === undefined && P.normOsm(N(18, 35.18, 136.77, { name: "R", amenity: "restaurant", "diet:halal": "yes", denomination: "sunni" })).dn === undefined);
  { const d = P.dedupe([
      { id: "n1", la: 35.86847, lo: 139.79161, n: "バイトルアマンモスク", ne: "Baitul Aman Mosque", c: "mosque", t: "2020-05-04" },
      { id: "w1", la: 35.86846, lo: 139.79161, n: "バイトルアマンモスク", ne: "Baitul Aman Mosque", c: "mosque", web: "https://example.org/", t: "2026-12-26" },
      { id: "n2", la: 33.61998, lo: 130.42714, n: "福岡モスク", ne: "Al Noor Islamic Center", c: "mosque", ad: "A", t: "2023-10-24" },
      { id: "w2", la: 33.61999, lo: 130.42712, n: "Al Noor Fukuoka Mosque", c: "mosque", t: "2018-04-28" },
      { id: "n3", la: 34.39443, lo: 132.47634, n: "Halal Food", c: "super", h: "only" },
      { id: "n4", la: 34.39432, lo: 132.47635, n: "STAR MART", c: "super", h: "only" },
      { id: "n5", la: 35.70200, lo: 139.69973, n: "Green Nasco", c: "super" }, { id: "n6", la: 35.70200, lo: 139.69974, n: "green nasco", c: "rest" },
      { id: "n7", la: 35.0, lo: 139.0, n: "", c: "mosque" }, { id: "n8", la: 35.5, lo: 139.0, n: "", c: "mosque" } ]);
    ok("same place entered twice (point + building) becomes one", d.length === 8 && d.filter(function (x) { return /バイトル/.test(x.n); }).length === 1 && d.find(function (x) { return /バイトル/.test(x.n); }).web === "https://example.org/", d.map(function (x) { return x.id; }));
    ok("two names of one mosque: the fuller entry stays, nothing is lost", d.filter(function (x) { return x.c === "mosque" && Math.abs(x.la - 33.62) < 0.01; }).length === 1 && d.find(function (x) { return x.id === "n2"; }).ad === "A");
    ok("different shops next to each other stay separate; different kinds stay separate; far places stay separate", d.some(function (x) { return x.id === "n3"; }) && d.some(function (x) { return x.id === "n4"; }) && d.some(function (x) { return x.id === "n5"; }) && d.some(function (x) { return x.id === "n6"; }) && d.some(function (x) { return x.id === "n7"; }) && d.some(function (x) { return x.id === "n8"; })); }
  ok("prayer room of another religion is dropped", P.normOsm(N(15, 35, 139, { name: "Chapel", amenity: "prayer_room", religion: "christian" })) === null);
  ok("other place of worship is dropped", P.normOsm(N(16, 35, 139, { name: "寺", amenity: "place_of_worship", religion: "buddhist" })) === null);
  ok("no halal tag is dropped", P.normOsm(N(17, 35, 139, { name: "定食", amenity: "restaurant", cuisine: "japanese" })) === null && P.normOsm(N(17, 35, 139, { name: "定食", amenity: "restaurant", "diet:halal": "no" })) === null);
  ok("shop without a name is dropped", P.normOsm(N(18, 35, 139, { amenity: "restaurant", "diet:halal": "yes" })) === null);
  ok("outside Japan is dropped", P.normOsm(N(19, 1.35, 103.8, { name: "SG", amenity: "restaurant", "diet:halal": "yes" })) === null && P.normOsm(N(19, NaN, 139, { name: "x", amenity: "restaurant", "diet:halal": "yes" })) === null);
  ok("closed place is dropped", P.normOsm(N(20, 35, 139, { name: "x", amenity: "restaurant", "diet:halal": "yes", "disused:amenity": "restaurant" })) === null && P.normOsm(N(20, 35, 139, { name: "x", amenity: "restaurant", "diet:halal": "yes", opening_hours: "closed" })) === null);
  ok("way uses its centre", (o = P.normOsm({ type: "way", id: 77, center: { lat: 34.7, lon: 135.5 }, timestamp: "2025-01-02T00:00:00Z", tags: { name: "神戸モスク", amenity: "place_of_worship", religion: "muslim" } })) && o.id === "w77" && o.la === 34.7);
  ok("http website is not kept; odd characters are cleaned", (o = P.normOsm(N(21, 35, 139, { name: " A\u202eB\u0007 ", amenity: "cafe", "diet:halal": "yes", website: "http://example.com" }))) && !o.web && o.n === "A B");
  ok("junk input", P.normOsm(null) === null && P.normOsm({ type: "area", id: 1, lat: 35, lon: 139, tags: {} }) === null);
  ok("normAll: no duplicates", P.normAll({ elements: [N(1, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes" }), N(1, 35, 139, { name: "a", amenity: "cafe", "diet:halal": "yes" }), null, 5] }).length === 1 && P.normAll(null).length === 0);
  ok("queries: box around Japan, exact words only, fixed text", P.PARTS.length === 3 && P.PARTS.every(function (p) { const q = P.queryOf(p); return /bbox:24,122,46,146/.test(q) && /out center meta/.test(q) && !/~/.test(q); }) && /diet:halal/.test(P.queryOf(P.PARTS[0])) && /religion"="muslim/.test(P.queryOf(P.PARTS[1])) && /prayer_room/.test(P.queryOf(P.PARTS[2])) && /multifaith/.test(P.queryOf(P.PARTS[2])));
  // 四角に入ってしまう、となりの国は、落とす。日本の島は、残す
  const at = (la, lo, more) => P.normOsm(N(900, la, lo, Object.assign({ name: "x", amenity: "restaurant", "diet:halal": "yes" }, more || {})));
  for (const [nm, la, lo] of [["Seoul", 37.53, 126.99], ["Busan", 35.1, 129.04], ["Ulsan", 35.54, 129.31], ["Pohang", 36.03, 129.37], ["Jeju", 33.5, 126.53], ["Pyongyang", 39.02, 125.75], ["Vladivostok", 43.12, 131.89], ["Sakhalin", 46.96, 142.73], ["Zhoushan", 30.0, 122.2], ["Shanghai", 31.2, 121.5], ["Taipei", 25.03, 121.56], ["Kunashir", 44.03, 145.86]]) ok("not Japan: " + nm, at(la, lo) === null);
  for (const [nm, la, lo] of [["Tokyo", 35.68, 139.77], ["Sapporo", 43.06, 141.35], ["Wakkanai", 45.41, 141.67], ["Nemuro", 43.33, 145.58], ["Rausu", 44.02, 145.19], ["Fukuoka", 33.59, 130.4], ["Tsushima", 34.2, 129.29], ["Iki", 33.75, 129.69], ["Nagasaki", 32.75, 129.87], ["Goto (Fukue)", 32.7, 128.84], ["Naha", 26.21, 127.68], ["Ishigaki", 24.34, 124.16], ["Yonaguni", 24.47, 123.0], ["Sado", 38.02, 138.37], ["Niigata", 37.9, 139.02], ["Akita", 39.72, 140.1], ["Ogasawara", 27.09, 142.19]]) ok("Japan: " + nm, at(la, lo) !== null);
  ok("addr:country of another country is dropped", at(35.68, 139.77, { "addr:country": "KR" }) === null && at(35.68, 139.77, { "addr:country": "jp" }) !== null);

  // 2. だれでも: 一覧（はじめは、空）
  P.reset(); let r = await call("GET", "/api/places");
  ok("empty at first", r.s === 200 && r.j.osm === null && Array.isArray(r.j.op) && r.j.op.length === 0 && /s-maxage=1800/.test(r.h["cache-control"]) && r.calls.length === 0, r.j);
  r = await call("PUT", "/api/places"); ok("405", r.s === 405);

  // 3. 取り直し（3つの部分: 食べ物の店・モスク・礼拝室）
  const B = "2026-12-30T01:02:03Z";
  const mosques = n => { const a = []; for (let i = 0; i < n; i++) a.push(N(5000 + i, 34 + i * 0.01, 135.5, { name: i ? "モスク" + i : "東京ジャーミイ", amenity: "place_of_worship", religion: "muslim" })); return a; };
  const rooms = [N(7001, 35.77, 140.39, { name: "成田空港 礼拝室", amenity: "prayer_room" })];
  const partOf = body => { const q = decodeURIComponent(String(body).slice(5)); return /diet:halal/.test(q) ? "food" : /prayer_room/.test(q) ? "prayer" : "mosque"; };
  const good = (u, n, opt) => { const k = partOf(opt.body); return { json: { osm3s: { timestamp_osm_base: B }, elements: k === "food" ? many(60) : k === "mosque" ? mosques(25) : rooms } }; };
  const fetchWith = fn => function (u, n) { return fn(u, n, this); };
  // call() の osm は (u, n) しか受け取らないので、body を見るために、少し書きかえる
  async function ref(osmFn) { const res = mkRes(), calls = []; const fetchImpl = async function (u, opt) { calls.push({ u: u, opt: opt }); const a = osmFn(u, calls.length, opt); if (a === "throw") throw new Error("net"); return { status: a.status || 200, ok: !a.status || a.status < 300, json: async function () { return a.json; } }; };
    await P.handler({ method: "GET", url: "/api/places?refresh=1", headers: {} }, res, { fetch: fetchImpl }); return { s: res.statusCode, j: JSON.parse(res.body), calls: calls }; }
  const parts = () => JSON.parse(store.files["places/osm-parts.json"]);
  const unwait = () => { const p = parts(); p.tryAt = 0; store.files["places/osm-parts.json"] = JSON.stringify(p); };
  r = await ref(() => ({ status: 504 })); ok("all endpoints fail = 502, nothing saved", r.s === 502 && r.j.err === "fetch" && r.calls.length === 15 && r.j.tries.length === 15 && r.j.tries[0].why === "http 504" && !store.files["places/osm.json"], r.j);
  const c0 = r.calls[0]; ok("request: fixed query, app name only", /^https:\/\/overpass\./.test(c0.u) && c0.opt.method === "POST" && decodeURIComponent(c0.opt.body.slice(5)) === P.queryOf(P.PARTS[0]) && !/@|muslimsupport|sheer/i.test(JSON.stringify(c0.opt.headers)), c0.opt.headers);
  r = await ref(good); ok("after a failure, waits 10 minutes", r.s === 200 && r.j.skipped === "wait" && r.calls.length === 0, r.j);
  unwait(); r = await ref((u, n, o) => ({ json: { remark: "runtime error: Query timed out", elements: many(60) } })); ok("cut-off answer is not used", r.s === 502 && !store.files["places/osm.json"] && r.j.tries[0].why === "cut");
  unwait(); r = await ref((u, n, o) => partOf(o.body) === "food" ? { json: { elements: many(5) } } : { status: 500 }); ok("too small first answer is not used", r.s === 502 && !store.files["places/osm.json"] && /^few 5/.test(r.j.tries[0].why), r.j);
  // 1つの部分だけ、うまくいく → それだけ保存して、残りは次の回
  unwait(); r = await ref((u, n, o) => partOf(o.body) === "food" ? good(u, n, o) : { status: 504 });
  ok("one part ok: saved, the rest is left for next time", r.s === 200 && r.j.ok === true && r.j.done.join() === "food:60" && r.j.left === 2 && r.j.n === 60, r.j);
  ok("no wait when something worked", parts().tryAt === 0 && Object.keys(parts().parts).join() === "food");
  r = await call("GET", "/api/places"); ok("public list has the first part", r.s === 200 && r.j.osm && r.j.osm.items.length === 60 && r.j.osm.base === "2026-12-30");
  // 次の回: 残りの2つ。1つ目の入口がこわれていても、2つ目の入口で取れる
  r = await ref((u, n, o) => /osm\.jp/.test(u) ? "throw" : good(u, n, o));
  ok("next run: the other two parts, through the second endpoint", r.s === 200 && r.j.done.join() === "mosque:25,prayer:1" && r.j.left === 0 && r.j.n === 86 && r.calls.every(function (c) { return partOf(c.opt.body) !== "food"; }) && r.calls.length === 3 && parts().ep === 1, r.j);
  const saved = JSON.parse(store.files["places/osm.json"]); ok("saved: date, items, no mapper data", saved.base === "2026-12-30" && saved.items.length === 86 && saved.at > 0 && !/mapper_name|"uid"|"user"/.test(store.files["places/osm.json"] + store.files["places/osm-parts.json"]));
  ok("saved privately", store.puts.every(function (x) { return x.o.access === "private" && x.o.addRandomSuffix === false; }));
  r = await ref(good); ok("fresh copy: does not ask again for 6 days", r.s === 200 && r.j.skipped === "fresh" && r.calls.length === 0);
  { const keep = store.files["places/osm-parts.json"], keepO = store.files["places/osm.json"], p = parts(); p.v = 1; store.files["places/osm-parts.json"] = JSON.stringify(p);
    r = await ref(() => ({ status: 504 })); ok("older format + all endpoints fail: the old copy stays as it is", r.s === 502 && store.files["places/osm.json"] === keepO && parts().v === 6 && parts().parts.food.items.length === 60 && parts().parts.food.at === 0, r.j);
    { const q = parts(); q.tryAt = 0; store.files["places/osm-parts.json"] = JSON.stringify(q); }
    r = await ref((u, n, o) => partOf(o.body) === "mosque" ? good(u, n, o) : { status: 504 }); ok("older format + one part works: the other old parts are kept in the list", r.s === 200 && r.j.done.join() === "mosque:25" && r.j.n === 86 && r.j.left === 2, r.j);
    { const q = parts(); q.tryAt = 0; store.files["places/osm-parts.json"] = JSON.stringify(q); }
    r = await ref(good); ok("older format: the rest is fetched again", r.s === 200 && r.j.done.length === 2 && r.j.left === 0, r.j); store.files["places/osm-parts.json"] = keep; store.files["places/osm.json"] = keepO; }
  { const keep = store.files["places/osm-parts.json"], keepO = store.files["places/osm.json"], p = parts(); p.v = 1; p.tryAt = 0; store.files["places/osm-parts.json"] = JSON.stringify(p);
    r = await ref((u, n, o) => partOf(o.body) === "food" ? { json: { elements: many(25) } } : good(u, n, o));
    ok("rules changed: a shorter list is accepted (the old count is not compared), but not one below the minimum", r.s === 200 && r.j.done.indexOf("food:25") >= 0 && r.j.left === 0 && !parts().parts.food.re && parts().parts.food.items.length === 25, r.j);
    { const q = parts(); q.v = 1; q.tryAt = 0; store.files["places/osm-parts.json"] = JSON.stringify(q); }
    r = await ref((u, n, o) => partOf(o.body) === "food" ? { json: { elements: many(5) } } : good(u, n, o));
    ok("rules changed + too few places: the old part stays", r.s === 200 && r.j.left === 1 && parts().parts.food.items.length === 25 && r.j.tries.some(function (t) { return t.k === "food" && /^few 5/.test(t.why); }), r.j);
    store.files["places/osm-parts.json"] = keep; store.files["places/osm.json"] = keepO; }
  // 7日たった: 古い部分から、取り直す。半分より少ない答えは、使わない
  { const p = parts(); p.parts.food.at = Date.now() - 7 * 86400000; p.parts.mosque.at = Date.now() - 8 * 86400000; store.files["places/osm-parts.json"] = JSON.stringify(p); }
  r = await ref((u, n, o) => partOf(o.body) === "mosque" ? { json: { elements: mosques(21) } } : { json: { elements: many(25) } });
  ok("less than half of the old part is rejected", r.s === 200 && r.j.done.join() === "mosque:21" && r.j.left === 1 && r.j.tries.some(function (t) { return t.k === "food" && /^few 25/.test(t.why); }) && JSON.parse(store.files["places/osm.json"]).items.length === 82, r.j);
  ok("a part that just failed is asked last next time", (function () { const t = parts().tried; return t.food > 0 && t.mosque > 0; })());
  ok("prayer part was not asked (still fresh)", r.calls.every(function (c) { return partOf(c.opt.body) !== "prayer"; }));
  ok("mergeParts: same place once, oldest date", (function () { const m = P.mergeParts({ food: { at: 5, base: "2026-12-02", items: [{ id: "n1" }, { id: "n2" }] }, mosque: { at: 3, base: "2026-12-01", items: [{ id: "n2" }, { id: "n3" }] } }, 9); return m.items.length === 3 && m.base === "2026-12-01" && m.at === 3; })());
  r = await call("GET", "/api/places?stats=1"); ok("stats", r.s === 200 && r.j.osm.n === 82 && r.j.osm.by.rest === 60 && r.j.osm.by.mosque === 21 && r.j.osm.by.prayer === 1 && r.j.osm.flags["w:air"] === 1 && r.j.op === 0 && r.h["cache-control"] === "no-store", r.j);

  // 4. 運営の登録（管理者だけ）
  r = await call("GET", "/api/places?list=1"); ok("list 401", r.s === 401);
  r = await call("GET", "/api/places?list=1", { token: "user" }); ok("list 403", r.s === 403);
  const g1 = { lv: 1, name: "ハラール食堂", cat: "rest", pref: "東京都", city: "新宿区", addr: "新宿1-2-3", la: 35.69, lo: 139.7, body: "テスト認証団体", scope: "店全体", no: "A-1", at: "2026-12-20", until: "2099-01-01", src: "認証団体の公式サイトの一覧", url: "https://example.org/list", memo: "電話でも確認", oh: "11:00-22:00", price: 2, tel: "03-1234-5678", web: "https://example.com", f: ["nopork", "noalcohol", "bogus", "nopork"] };
  r = await call("POST", "/api/places", { token: "user", body: g1 }); ok("post 403", r.s === 403);
  for (const [nm, ch] of [["no level", { lv: 0 }], ["level 3", { lv: 3 }], ["no name", { name: "a" }], ["bad category", { cat: "bar" }], ["no prefecture", { pref: "" }], ["no date", { at: "" }], ["future date", { at: "2099-01-01" }], ["until before at", { until: "2026-01-01" }], ["no source", { src: "" }], ["certified without body", { body: "" }], ["certified without scope", { scope: "" }], ["http link", { url: "http://example.org" }], ["bad website", { web: "example" }], ["outside Japan", { la: 1.3, lo: 103.8 }], ["half a position", { la: 35.6, lo: "" }]]) {
    r = await call("POST", "/api/places", { token: "admin", body: Object.assign({}, g1, ch) }); ok("post 400: " + nm, r.s === 400, r.j);
  }
  r = await call("POST", "/api/places", { token: "admin", body: g1 });
  ok("post ok (certified)", r.s === 200 && r.j.item.lv === 1 && /^o[a-f0-9]{12}$/.test(r.j.item.id) && r.j.item.body === "テスト認証団体" && r.j.item.scope === "店全体" && r.j.item.f.join() === "nopork,noalcohol" && r.j.item.pr === 2 && r.j.item.la === 35.69 && !("memo" in r.j.item) && !("by" in r.j.item), r.j);
  const id1 = r.j.item.id;
  const g2 = { lv: 2, name: "自己申告の店", cat: "ramen", pref: "大阪府", at: "2026-11-01", src: "お店の人に聞いた（電話）" };
  r = await call("POST", "/api/places", { token: "admin", body: g2 }); ok("post ok (self-declared: no body needed, no position)", r.s === 200 && r.j.item.lv === 2 && !("body" in r.j.item) && !("la" in r.j.item), r.j);
  const id2 = r.j.item.id;
  r = await call("GET", "/api/places"); ok("public: 2 entries, no private fields", r.j.op.length === 2 && !/電話でも確認|"by"|"saved"|"memo"/.test(JSON.stringify(r.j.op)) && r.j.op.some(function (x) { return x.id === id1 && x.src === "認証団体の公式サイトの一覧" && x.url === "https://example.org/list"; }));
  r = await call("GET", "/api/places?list=1", { token: "admin" }); ok("admin list: memo, newest first", r.s === 200 && r.j.items.length === 2 && r.j.items[0].id === id1 && r.j.items[0].memo === "電話でも確認");
  r = await call("POST", "/api/places", { token: "admin", body: Object.assign({}, g1, { id: id1, name: "ハラール食堂 本店" }) }); ok("update by id", r.s === 200 && r.j.item.id === id1 && Object.keys(JSON.parse(store.files["places/op.json"]).items).length === 2 && r.j.item.n === "ハラール食堂 本店");
  r = await call("POST", "/api/places", { token: "admin", body: Object.assign({}, g1, { id: "oaaaaaaaaaaaa" }) }); ok("update unknown id = 404", r.s === 404);
  r = await call("POST", "/api/places", { token: "admin", body: Object.assign({}, g1, { name: "期限切れ", at: "2024-01-01", until: "2025-01-01" }) }); const id3 = r.j.item.id;
  r = await call("GET", "/api/places"); ok("expired flag", r.j.op.filter(function (x) { return x.expired; }).map(function (x) { return x.id; }).join() === id3);
  r = await call("DELETE", "/api/places?id=zzz", { token: "admin" }); ok("delete 400", r.s === 400);
  r = await call("DELETE", "/api/places?id=oaaaaaaaaaaaa", { token: "admin" }); ok("delete 404", r.s === 404);
  r = await call("DELETE", "/api/places?id=" + id2, { token: "user" }); ok("delete 403", r.s === 403);
  r = await call("DELETE", "/api/places?id=" + id2, { token: "admin" }); ok("delete ok", r.s === 200 && Object.keys(JSON.parse(store.files["places/op.json"]).items).length === 2);
  // 5. 入れ物が読めないとき
  P.reset(); store.fail = true;
  r = await call("GET", "/api/places"); ok("store down: 500 (the app keeps its last copy)", r.s === 500);
  r = await ref(good); ok("store down: refresh does not ask OpenStreetMap", r.s === 502 && r.j.err === "store" && r.calls.length === 0);
  store.fail = false;
  console.log("places api: " + pass + " pass" + (bad ? " / " + bad + " NG" : ""));
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log("ERR", e && e.stack); process.exit(1); });
