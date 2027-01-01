// 「ハラールマップ」の入口（Vercel の関数）。場所の一覧を、2つの出どころから出す。
//
//   1. 運営の登録（Vercel Blob の鍵つきの入れ物 places/op.json）
//        lv 1 = ハラール認証を、運営が確かめた（認証団体・範囲・確かめた日・情報源が、かならず付く）
//        lv 2 = お店の自己申告（お店が「こうしています」と言った内容。運営は、認証を確かめていない）
//   2. OpenStreetMap（© OpenStreetMap contributors、ODbL）の写し（places/osm.json）
//        ボランティアが地図に書いた情報。運営は、確かめていない（アプリでは「未確認」と出す）
//        6日に1回だけ、Overpass API から取り直す（利用者の情報は、何も送らない。決まった問い合わせの文だけ）
//   ※ 利用者の投稿（③）は、今までどおり Firebase にある。ここでは、あつかわない。
//
// できること:
//   GET    /api/places             だれでも: { at, osm: { at, base, items:[…] } | null, op: [ … ] }
//   GET    /api/places?stats=1     だれでも: 数だけ（点検用）
//   GET    /api/places?refresh=1   だれでも呼べる。ただし、外（OpenStreetMap）に聞くのは、6日に1回まで（Vercel の cron が、毎日1回呼ぶ。新しいときは、何もしない）
//   GET    /api/places?list=1      管理者だけ: 運営の登録の一覧（メモつき）
//   POST   /api/places             管理者だけ: 登録する・直す
//   DELETE /api/places?id=…        管理者だけ: 消す
//
// 記録（ログ）には、中身を書かない。OpenStreetMap の「だれが書いたか」（user・uid）は、取りのぞいて、保存しない。

const blob = require("@vercel/blob");
const crypto = require("crypto");
const { verifyIdToken } = require("./_fbauth");
const ADMIN_EMAILS = require("./_admin");

const OP_PATH = "places/op.json", OSM_PATH = "places/osm.json", PARTS_PATH = "places/osm-parts.json";
const BODY_MAX = 8192, OP_MAX = 2000, OSM_MAX = 6000, PARTS_V = 6;
const MEMO_MS = 5 * 60 * 1000, HOUR_MS = 3600 * 1000, DAY_MS = 24 * HOUR_MS;
const FRESH_MS = 6 * DAY_MS, RETRY_MS = 10 * 60 * 1000;
const OSM_EACH_MS = 28000, OSM_ALL_MS = 52000, OSM_NEED_MS = 8000;   // 1回の問い合わせは28秒まで。ぜんぶで52秒まで（関数は60秒で止められるので、その前に終える）。残りが8秒より少ないときは、次の回にまわす
const PUBLIC_CACHE = "public, max-age=0, s-maxage=1800, stale-while-revalidate=3600";
const UA = "halal-map-data/1.0 (web app)";   // 何のアプリかを名のる。利用者の情報は、入れない
// 公開されている Overpass の入口（OpenStreetMap の写しを持つ、ボランティアや団体のサーバー）。前にうまくいった入口から、順に聞く。
// 混んでいて答えない入口・サーバーの場所によっては断る入口があるので、いくつか持つ。送るのは、決まった問い合わせの文だけ
const OVERPASS = ["https://overpass.osm.jp/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.openstreetmap.fr/api/interpreter", "https://overpass-api.de/api/interpreter"];
// 問い合わせは、「日本をかこむ四角」で、3つに分けて聞く（1つずつが軽いので、時間切れになりにくい）。
// 言葉は「ぴったり同じ」で聞く（あいまいな聞き方は、とても遅い）。四角に入ってしまう、となりの国の場所は、inJapan() で落とす
const PARTS = [
  { k: "food", min: 20, q: 'nwr["diet:halal"="yes"];nwr["diet:halal"="only"];nwr["halal"="yes"];nwr["halal"="only"];nwr["cuisine"="halal"];' },
  // 「礼拝の場所」で聞くと、日本じゅうの神社・寺を見に行くので、時間切れになる。「イスラム教」だけで聞いて、normOsm() で、礼拝の場所だけを残す
  { k: "mosque", min: 20, q: 'nwr["religion"="muslim"];' },
  { k: "prayer", min: 0, q: 'nwr["amenity"="prayer_room"];nwr["room"="prayer"];nwr["religion"="multifaith"];' }   // 空港などの「だれでも使える礼拝室」
];
function queryOf(p) { return '[out:json][timeout:25][bbox:24,122,46,146];(' + p.q + ');out center meta qt;'; }
const CATS = ["rest", "ramen", "yakiniku", "sushi", "super", "butcher", "mosque", "prayer", "hotel"];
const WHERE = ["air", "sta", "mall"];
const FLAGS = ["nopork", "noalcohol", "utensils", "owner", "women", "wudu", "friday", "parking", "family"];
const MAX = { name: 80, city: 40, addr: 120, body: 80, scope: 120, no: 40, src: 200, memo: 200, oh: 160, tel: 20, url: 200, pref: 8 };
const DATE_RE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const URL_RE = /^https:\/\/[^\s<>"'`\\]+\.[^\s<>"'`\\]+$/;
const ID_RE = /^[a-f0-9]{12}$/;
const LIMITS = { read: 600, refresh: 30, adminRead: 120, adminWrite: 300 };
const marks = new Map();
let memo = null;   // { at, op, osm }

function allow(key, max, now) {
  let a = marks.get(key);
  if (!a) { if (marks.size >= 5000) marks.clear(); a = []; marks.set(key, a); }
  while (a.length && now - a[0] >= HOUR_MS) a.shift();
  if (a.length >= max) return false;
  a.push(now);
  return true;
}
function send(res, status, obj, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache || "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(obj));
}
function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function today(now) { return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10); }
// 日本の中か（おおまかな線で見る）。四角（北緯20〜46・東経122〜154）の中から、韓国・北朝鮮・ロシア・中国の側を、のぞく
function inJapan(la, lo) {
  if (!(typeof la === "number" && typeof lo === "number" && isFinite(la) && isFinite(lo) && la >= 20 && la <= 45.6 && lo >= 122 && lo <= 154)) return false;
  if (la > 34.75 && lo < 129.7) return false;                 // 韓国・北朝鮮（対馬・壱岐は、残る）
  if (la > 33.0 && la <= 34.75 && lo < 129.1) return false;    // 済州島・韓国の南の島
  if (la >= 38.7 && lo < 138) return false;                    // 大陸の側（ロシア・北朝鮮・中国）
  if (la > 25.5 && lo < 123.4) return false;                   // 中国の沿岸の島
  if (la >= 43.62 && lo >= 145.4) return false;                // 国後島より先
  return true;
}
function r5(x) { return Math.round(x * 1e5) / 1e5; }
async function readBody(req) {
  if (Number(req.headers["content-length"] || 0) > BODY_MAX) return null;
  let b;
  try { b = req.body; } catch (e) { return null; }
  if (b && typeof b === "object" && !Buffer.isBuffer(b)) return b;
  if (typeof b === "string" || Buffer.isBuffer(b)) { try { const s = String(b); return s.length > BODY_MAX ? null : JSON.parse(s); } catch (e) { return null; } }
  return await new Promise(function (done) {
    let n = 0; const parts = [];
    req.on("data", function (c) { n += c.length; if (n > BODY_MAX) { done(null); try { req.destroy(); } catch (e) {} } else { parts.push(c); } });
    req.on("end", function () { try { done(JSON.parse(Buffer.concat(parts).toString("utf8"))); } catch (e) { done(null); } });
    req.on("error", function () { done(null); });
  });
}
// 入れ物を読む。無いときは null。読めないとき（こわれている・つながらない）は、投げる
async function readJson(path) {
  const r = await blob.get(path, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  return JSON.parse(await new Response(r.stream).text());
}
async function writeJson(path, obj) {
  await blob.put(path, JSON.stringify(obj), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json; charset=utf-8" });
}
async function readAll(now, fresh) {
  if (!fresh && memo && now - memo.at < MEMO_MS) return memo;
  let op = {}, osm = null;
  try {
    const a = await Promise.all([readJson(OP_PATH), readJson(OSM_PATH)]);
    if (a[0] && a[0].items && typeof a[0].items === "object" && !Array.isArray(a[0].items)) op = a[0].items;
    if (a[1] && Array.isArray(a[1].items)) osm = { at: Number(a[1].at) || 0, base: String(a[1].base || ""), items: a[1].items };
  } catch (e) { if (memo && !fresh) return memo; throw e; }
  memo = { at: now, op: op, osm: osm };
  return memo;
}

// おもな空港の、ターミナルのあたり（緯度・経度・半径km）。名前に「空港」がなくても、この中にある場所は「空港」の分類にも出す
const AIRPORTS = [[35.7700, 140.3880, 2.2], [35.5490, 139.7800, 2.2], [34.4347, 135.2441, 2.2], [34.8590, 136.8140, 1.8], [33.5875, 130.4470, 1.6], [42.7876, 141.6806, 1.8], [26.2065, 127.6510, 1.5],
  [34.7880, 135.4410, 1.3], [38.1370, 140.9300, 1.3], [34.4400, 132.9190, 1.3], [31.8000, 130.7170, 1.3], [34.6370, 135.2280, 1.2], [36.4020, 136.4130, 1.2]];
function kmBetween(a, b, c, d) { const R = Math.PI / 180, x = (c - a) * R, y = (d - b) * R, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * R) * Math.cos(c * R) * Math.sin(y / 2) * Math.sin(y / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
function nearAirport(la, lo) { return AIRPORTS.some(function (a) { return Math.abs(a[0] - la) < 0.05 && kmBetween(a[0], a[1], la, lo) <= a[2]; }); }
const PRAYER_NAME_RE = /礼拝室|礼拝所|礼拝スペース|祈祷室|祈とう室|お祈り|プレイヤールーム|プレーヤールーム|prayer\s?(room|space)|musalla|musholla|mushola|surau/i;
const OTHER_FAITH_RE = /教会|チャペル|chapel|church|神社|学会|佼成|葬|統一|アレフ|天理|temple|shrine|cathedral|synagogue/i;
const OTHER_FAITH_WEAK_RE = /寺|堂|神宮|院|跡/;   // 名前に「礼拝室」などがないときだけ、見る
// ---- OpenStreetMap の1件を、アプリの形にする。使わないものは null ----
function osmWhere(s) {
  if (/空港|airport|ターミナル|terminal/i.test(s)) return "air";
  if (/駅|station/i.test(s)) return "sta";
  if (/モール|mall|百貨店|デパート|アウトレット|outlet|イオン|aeon|ショッピング|shopping|プラザ|plaza|ららぽーと|lalaport|パルコ|parco|ルミネ|lumine|タワー|tower|ヒルズ|hills/i.test(s)) return "mall";
  return "";
}
// 住所を組み立てる。日本の書き方（県・市・町・丁目・番・号）。数字どうしは「-」でつなぐ（例: 難波中3-7-3）
function addrOf(t) {
  const head = [t["addr:province"], t["addr:city"], t["addr:suburb"], t["addr:quarter"]].filter(Boolean).map(String);
  const nb = String(t["addr:neighbourhood"] || ""), nums = [t["addr:block_number"], t["addr:housenumber"]].filter(Boolean).map(String);
  const ascii = head.length > 0 && head.every(function (x) { return /^[\x20-\x7e]+$/.test(x); });
  let s = head.join(ascii ? " " : "");
  if (nb) { if (/^\d+$/.test(nb)) nums.unshift(nb); else s += (ascii ? " " : "") + nb; }
  if (nums.length) s += (ascii && s ? " " : "") + nums.join("-");
  return s;
}
function normOsm(e) {
  if (!e || typeof e !== "object") return null;
  const t = e.tags && typeof e.tags === "object" ? e.tags : {};
  const la = typeof e.lat === "number" ? e.lat : (e.center && e.center.lat), lo = typeof e.lon === "number" ? e.lon : (e.center && e.center.lon);
  if (!inJapan(la, lo)) return null;
  if (t["addr:country"] && String(t["addr:country"]).toUpperCase() !== "JP") return null;
  if (!/^(node|way|relation)$/.test(String(e.type)) || !(Number(e.id) > 0)) return null;
  if (t.disused === "yes" || t.abandoned === "yes" || t["disused:amenity"] || t["abandoned:amenity"] || t["disused:shop"] || t.opening_hours === "closed" || t.opening_hours === "off") return null;
  const name = clean(String(t.name || t["name:ja"] || t["name:en"] || "").normalize("NFKC"), MAX.name), nameEn = clean(String(t["name:en"] || "").normalize("NFKC"), MAX.name);
  const cuisine = String(t.cuisine || "").toLowerCase(), pow = String(t.place_of_worship || "").toLowerCase();
  const halal = /^(yes|only)$/.test(String(t["diet:halal"] || "")) ? t["diet:halal"] : /^(yes|only)$/.test(String(t.halal || "")) ? t.halal : /halal/.test(cuisine) ? "yes" : "";
  let c = "";
  if (t.amenity === "place_of_worship" && t.religion === "muslim") {
    c = (/musalla|prayer|musholla/.test(pow) || /礼拝室|祈祷室|お祈り|prayer ?room|musalla|musholla|mushola/i.test(name + " " + nameEn) || t.building === "room" || t.indoor === "room") ? "prayer" : "mosque";
  } else if (t.amenity === "prayer_room" || t.room === "prayer" || (t.amenity === "place_of_worship" && t.religion === "multifaith")) {
    // 「だれでも使える礼拝室」。地図では、ほかの宗教の施設にも、同じ印（multifaith）が付いていることがあるので、きびしく見る:
    //   ・ほかの宗教の名前（教会・寺・神社・葬祭 など）が入っているものは、出さない
    //   ・「だれでも（multifaith）の礼拝所」の印だけのものは、名前に「礼拝室・祈祷室・Prayer Room」などがあるときだけ、出す
    //   ・礼拝室の印（amenity=prayer_room / room=prayer）があるものは、名前がなくても出す（ほかの宗教と書いてあるものは、出さない）
    if (t.religion && !/^(muslim|multifaith)$/.test(String(t.religion))) return null;
    const nm = name + " " + nameEn, named = PRAYER_NAME_RE.test(nm), roomTag = t.amenity === "prayer_room" || t.room === "prayer";
    if (OTHER_FAITH_RE.test(nm)) return null;
    if (!named && (!roomTag || OTHER_FAITH_WEAK_RE.test(nm))) return null;
    c = "prayer";
  } else if (halal) {
    if (t.shop === "butcher") c = "butcher";
    else if (t.shop === "convenience" && halal !== "only") return null;   // ふつうのコンビニに「ハラールあり」と書かれているものは、出さない（店ぜんたいがハラール、と読みまちがえるため）
    else if (t.shop) c = "super";
    else if (/^(hotel|guest_house|hostel|motel|apartment)$/.test(String(t.tourism || ""))) c = "hotel";
    else if (/ramen/.test(cuisine)) c = "ramen";
    else if (/yakiniku|barbecue|bbq/.test(cuisine)) c = "yakiniku";
    else if (/sushi/.test(cuisine)) c = "sushi";
    else if (/^(restaurant|fast_food|cafe|food_court|ice_cream|bar|pub)$/.test(String(t.amenity || ""))) c = "rest";
    else return null;
  } else return null;
  if (!name && c !== "mosque" && c !== "prayer") return null;   // 名前のない店は、出さない
  const o = { id: String(e.type).charAt(0) + e.id, la: r5(la), lo: r5(lo), n: name, c: c };
  if (nameEn && nameEn !== name) o.ne = nameEn;
  if (halal) o.h = halal;
  const cu = clean(cuisine.replace(/;/g, ", ").replace(/_/g, " "), 60); if (cu && c !== "mosque" && c !== "prayer") o.cu = cu;
  const ad = clean(t["addr:full"] || addrOf(t), MAX.addr);
  if (ad) o.ad = ad;
  const oh = clean(t.opening_hours, MAX.oh); if (oh) o.oh = oh;
  const web = clean(t.website || t["contact:website"], MAX.url); if (URL_RE.test(web)) o.web = web;
  const lv = clean(t.level, 8); if (lv && c === "prayer") o.fl = lv;
  const dn = clean(String(t.denomination || "").toLowerCase().replace(/_/g, " "), 30); if (dn && (c === "mosque" || c === "prayer") && /^[a-z ]+$/.test(dn)) o.dn = dn;   // 宗派（地図に書いてあるとおりに出す。運営は、判断しない）
  const f = [];
  if (halal === "only") f.push("only");
  if (t["drink:alcohol"] === "no" || t.alcohol === "no") f.push("noalcohol");
  if (/^(yes|only|separate)$/.test(String(t.female || "")) && (c === "mosque" || c === "prayer")) f.push("women");
  if (f.length) o.f = f;
  const w = osmWhere([name, nameEn, t.description, t.operator, t["addr:full"], t["addr:place"], t.note].filter(Boolean).join(" ")); if (c !== "mosque") { if (w) o.w = w; else if (nearAirport(la, lo)) o.w = "air"; }
  const ts = String(e.timestamp || "").slice(0, 10); if (DATE_RE.test(ts)) o.t = ts;
  return o;
}
function normAll(d) {
  const out = [], seen = {};
  const el = d && Array.isArray(d.elements) ? d.elements : [];
  for (let i = 0; i < el.length && out.length < OSM_MAX; i++) { const o = normOsm(el[i]); if (o && !seen[o.id]) { seen[o.id] = 1; out.push(o); } }
  return out;
}
// 同じ場所が、点と建物の2つで地図に入っていることがある（例: 同じモスクが2回）。60m 以内で、同じ分類・同じ名前（モスクは、名前がちがっても）なら、1つにする。くわしいほうを残し、足りない所を、もう1つから足す
function nk(x) { return String(x || "").normalize("NFKC").toLowerCase().replace(/[\s・,.\-'’()（）]/g, ""); }
function rich(a) { return (a.n ? 2 : 0) + (a.ad ? 1 : 0) + (a.web ? 1 : 0) + (a.ne ? 1 : 0) + (a.oh ? 1 : 0); }
function dedupe(items) {
  const out = [];
  items.forEach(function (o) {
    const k = nk(o.n);
    const j = out.findIndex(function (p) { return p.c === o.c && Math.abs(p.la - o.la) < 0.001 && kmBetween(p.la, p.lo, o.la, o.lo) < 0.06 && (o.c === "mosque" || !k || !nk(p.n) || nk(p.n) === k); });
    if (j < 0) { out.push(Object.assign({}, o)); return; }
    const keep = rich(o) > rich(out[j]) ? Object.assign({}, o) : out[j], other = keep === out[j] ? o : out[j];
    ["ad", "web", "oh", "dn", "fl", "w", "h", "cu"].forEach(function (f) { if (!keep[f] && other[f]) keep[f] = other[f]; });
    if (!keep.n && other.n) keep.n = other.n;
    if (!keep.ne) { if (other.ne && nk(other.ne) !== nk(keep.n)) keep.ne = other.ne; else if (other.n && nk(other.n) !== nk(keep.n)) keep.ne = other.n; }
    out[j] = keep;
  });
  return out;
}
// 3つの部分を、1つの一覧にまとめる（同じ場所は、1回だけ）。日付（base）は、いちばん古い部分のもの
function mergeParts(parts, now) {
  const items = [], seen = {}; let base = "", at = 0;
  PARTS.forEach(function (p) {
    const x = parts[p.k]; if (!x || !Array.isArray(x.items)) return;
    x.items.forEach(function (o) { if (o && o.id && !seen[o.id] && items.length < OSM_MAX) { seen[o.id] = 1; items.push(o); } });
    if (x.base && (!base || x.base < base)) base = x.base;
    if (x.at && (!at || x.at < at)) at = x.at;
  });
  return { v: 2, at: at || now, base: base, items: dedupe(items) };
}
// OpenStreetMap から、取り直す。部分ごとに、6日たったものだけ。時間が足りない部分は、次の回に（cron が、毎日1回呼ぶ）。
// ぜんぶ失敗したときは、10分は、聞き直さない
async function refresh(now, fetchImpl) {
  let st = null;
  try { st = await readJson(PARTS_PATH); } catch (e) { return { err: "store" }; }
  st = st && typeof st === "object" && st.parts && typeof st.parts === "object" ? st : { v: PARTS_V, parts: {}, tried: {}, tryAt: 0 };
  if (!st.tried || typeof st.tried !== "object") st.tried = {};
  // 場所の形の決まり（normOsm）を変えたら、PARTS_V を上げる。前の写しは、新しいものが取れるまで、そのまま使う（「古い」の印だけ付ける）
  if (st.v !== PARTS_V) { Object.keys(st.parts).forEach(function (k) { if (st.parts[k]) { st.parts[k].at = 0; st.parts[k].re = 1; } }); st.v = PARTS_V; st.tryAt = 0; }   // re: えらび方の決まりが変わった（前の件数と、くらべない）
  // 古くなった部分を、「さいきん聞いていない順」に聞く（1つの部分が、いつも時間切れでも、ほかの部分が進むように）
  const due = PARTS.filter(function (p) { const x = st.parts[p.k]; return !x || !(now - Number(x.at) < FRESH_MS); })
    .sort(function (a, b) { return (Number(st.tried[a.k]) || 0) - (Number(st.tried[b.k]) || 0); });
  if (!due.length) return { skipped: "fresh" };
  if (st.tryAt && now - Number(st.tryAt) < RETRY_MS) return { skipped: "wait" };
  st.tryAt = now; await writeJson(PARTS_PATH, st);
  const f = fetchImpl || fetch, t0 = Date.now(), tries = [], done = [];
  let first = Number(st.ep) >= 0 && Number(st.ep) < OVERPASS.length ? Number(st.ep) : 0;   // 前に答えてくれた入口から、先に聞く
  for (let n = 0; n < due.length; n++) {
    const p = due[n], old = st.parts[p.k], oldN = old && !old.re && Array.isArray(old.items) ? old.items.length : 0;
    let got = null; st.tried[p.k] = now + n;
    for (let j = 0; j < OVERPASS.length && !got; j++) {
      const i = (first + j) % OVERPASS.length, left = OSM_ALL_MS - (Date.now() - t0);
      if (left < OSM_NEED_MS) break;
      const ac = typeof AbortController === "function" ? new AbortController() : null;
      const timer = ac ? setTimeout(function () { try { ac.abort(); } catch (e) {} }, Math.min(OSM_EACH_MS, left - 2000)) : null;
      const t1 = Date.now(), note = function (why) { tries.push({ k: p.k, i: i, why: why, ms: Date.now() - t1 }); };
      try {
        const r = await f(OVERPASS[i], { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" }, body: "data=" + encodeURIComponent(queryOf(p)), signal: ac ? ac.signal : undefined });
        if (!r.ok) { note("http " + r.status); continue; }
        const d = await r.json();
        if (!d || d.remark || !Array.isArray(d.elements)) { note("cut"); continue; }   // 途中で切れた答え（時間切れなど）は、使わない
        const items = normAll(d);
        if (items.length < p.min || items.length < oldN * 0.5) { note("few " + items.length); continue; }   // 少なすぎる答えで、前の写しを、こわさない
        const base = String(d.osm3s && d.osm3s.timestamp_osm_base || "").slice(0, 10);
        got = { at: now, base: DATE_RE.test(base) ? base : "", items: items }; first = i; st.ep = i;
      } catch (e) { note(String(e && e.name || "error")); /* 次の入口へ */ }
      finally { if (timer) clearTimeout(timer); }
    }
    if (got) { st.parts[p.k] = got; done.push(p.k + ":" + got.items.length); }
    if (OSM_ALL_MS - (Date.now() - t0) < OSM_NEED_MS) break;
  }
  if (!done.length) { try { st.tryAt = now; await writeJson(PARTS_PATH, st); } catch (e) {} return { err: "fetch", tries: tries }; }
  st.tryAt = 0;
  const all = mergeParts(st.parts, now);
  await writeJson(PARTS_PATH, st);
  await writeJson(OSM_PATH, all);
  memo = null;
  return { ok: true, done: done, n: all.items.length, left: due.length - done.length, ms: Date.now() - t0, tries: tries };
}

// ---- 運営の登録 ----
function publicOp(id, it) {
  const o = { id: "o" + id, lv: it.lv === 1 ? 1 : 2, n: clean(it.name, MAX.name), c: it.cat, pf: clean(it.pref, MAX.pref), at: String(it.at || "") };
  if (it.city) o.ci = clean(it.city, MAX.city);
  if (it.addr) o.ad = clean(it.addr, MAX.addr);
  if (inJapan(it.la, it.lo)) { o.la = it.la; o.lo = it.lo; }
  if (it.where) o.w = it.where;
  if (it.body) o.body = clean(it.body, MAX.body);
  if (it.scope) o.scope = clean(it.scope, MAX.scope);
  if (it.no) o.no = clean(it.no, MAX.no);
  if (it.until) o.until = String(it.until);
  if (it.src) o.src = clean(it.src, MAX.src);
  if (it.url) o.url = it.url;
  if (it.oh) o.oh = clean(it.oh, MAX.oh);
  if (it.price) o.pr = it.price;
  if (it.tel) o.tel = it.tel;
  if (it.web) o.web = it.web;
  if (Array.isArray(it.f) && it.f.length) o.f = it.f.filter(function (x) { return FLAGS.indexOf(x) >= 0; });
  return o;
}
function makeOp(input, now) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const lv = Number(input.lv) === 1 ? 1 : Number(input.lv) === 2 ? 2 : 0;
  const it = { lv: lv, name: clean(input.name, MAX.name), cat: String(input.cat || ""), pref: clean(input.pref, MAX.pref), city: clean(input.city, MAX.city), addr: clean(input.addr, MAX.addr),
               body: clean(input.body, MAX.body), scope: clean(input.scope, MAX.scope), no: clean(input.no, MAX.no), at: String(input.at || ""), until: String(input.until || ""),
               src: clean(input.src, MAX.src), url: clean(input.url, MAX.url), memo: clean(input.memo, MAX.memo), oh: clean(input.oh, MAX.oh), tel: clean(input.tel, MAX.tel).replace(/[^0-9+\-]/g, ""), web: clean(input.web, MAX.url),
               where: WHERE.indexOf(input.where) >= 0 ? input.where : "", price: [1, 2, 3].indexOf(Number(input.price)) >= 0 ? Number(input.price) : 0 };
  if (!lv || it.name.length < 2 || CATS.indexOf(it.cat) < 0 || it.pref.length < 2) return null;
  if (!DATE_RE.test(it.at) || it.at > today(now)) return null;             // 確かめた日（未来の日は、だめ）
  if (it.until && (!DATE_RE.test(it.until) || it.until < it.at)) return null;
  if (it.src.length < 2) return null;                                       // 情報源は、かならず
  if (lv === 1 && (it.body.length < 2 || it.scope.length < 2)) return null;   // 認証を確かめた登録は、団体と範囲が、かならず
  if (it.url && !URL_RE.test(it.url)) return null;
  if (it.web && !URL_RE.test(it.web)) return null;
  const la = Number(input.la), lo = Number(input.lo);
  if (input.la !== undefined && input.la !== "" && input.la !== null || input.lo !== undefined && input.lo !== "" && input.lo !== null) { if (!inJapan(la, lo)) return null; it.la = r5(la); it.lo = r5(lo); }
  const f = Array.isArray(input.f) ? input.f.filter(function (x, i, a) { return FLAGS.indexOf(x) >= 0 && a.indexOf(x) === i; }) : [];
  if (f.length) it.f = f;
  return it;
}

async function handler(req, res, deps) {
  try {
    const method = req.method;
    if (method !== "GET" && method !== "POST" && method !== "DELETE") { res.setHeader("Allow", "GET, POST, DELETE"); return send(res, 405, { error: "method" }); }
    const q = new URL(String(req.url || "/"), "http://local").searchParams;
    const now = Date.now();

    // 1. OpenStreetMap の写しを、取り直す（部分ごとに、6日に1回まで。だれが呼んでも、同じ）
    if (q.has("refresh")) {
      if (!allow("refresh", LIMITS.refresh, now)) return send(res, 429, { error: "wait" });
      const r = await refresh(now, deps && deps.fetch);
      return send(res, r.err ? 502 : 200, r);
    }
    // 2. だれでも: 一覧
    if (method === "GET" && !q.has("list")) {
      if (!allow("read", LIMITS.read, now)) return send(res, 429, { error: "wait" });
      const m = await readAll(now);
      const op = Object.keys(m.op).map(function (id) { return publicOp(id, m.op[id]); });
      const td = today(now); op.forEach(function (o) { if (o.until && o.until < td) o.expired = true; });
      if (q.has("stats")) {
        const by = {}, fl = {}; let oh = 0;
        (m.osm ? m.osm.items : []).forEach(function (x) { by[x.c] = (by[x.c] || 0) + 1; if (x.oh) oh++; (x.f || []).forEach(function (k) { fl[k] = (fl[k] || 0) + 1; }); if (x.w) fl["w:" + x.w] = (fl["w:" + x.w] || 0) + 1; });
        return send(res, 200, { op: op.length, osm: m.osm ? { at: m.osm.at, base: m.osm.base, n: m.osm.items.length, by: by, hours: oh, flags: fl } : null }, "no-store");
      }
      return send(res, 200, { at: now, osm: m.osm, op: op }, PUBLIC_CACHE);
    }

    // 3. ここから下は、管理者だけ
    const mm = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ""));
    const who = mm ? await (deps && deps.verify ? deps.verify : verifyIdToken)(mm[1]) : null;
    if (!who || !who.uid) return send(res, 401, { error: "login" });
    const admin = who.emailVerified === true && !!who.email && ADMIN_EMAILS.indexOf(who.email) >= 0;
    if (!admin) return send(res, 403, { error: "admin" });

    if (method === "GET") {
      if (!allow("adminRead", LIMITS.adminRead, now)) return send(res, 429, { error: "wait" });
      const m = await readAll(now, true);
      const list = Object.keys(m.op).map(function (id) { const o = publicOp(id, m.op[id]); o.memo = clean(m.op[id].memo, MAX.memo); return o; }).sort(function (x, y) { return x.at < y.at ? 1 : -1; });
      return send(res, 200, { items: list });
    }
    if (!allow("adminWrite", LIMITS.adminWrite, now)) return send(res, 429, { error: "wait" });
    if (method === "POST") {
      const b = await readBody(req);
      const it = makeOp(b, now);
      if (!it) return send(res, 400, { error: "form" });
      let id = b && typeof b.id === "string" ? b.id.replace(/^o/, "") : "";
      const m = await readAll(now, true), items = Object.assign({}, m.op);
      if (id) { if (!ID_RE.test(id) || !items[id]) return send(res, 404, { error: "none" }); }
      else { if (Object.keys(items).length >= OP_MAX) return send(res, 409, { error: "full" }); id = crypto.randomBytes(6).toString("hex"); }
      it.by = String(who.uid).slice(0, 128); it.saved = now;
      items[id] = it;
      await writeJson(OP_PATH, { v: 1, items: items });
      memo = null;
      return send(res, 200, { ok: true, item: publicOp(id, it) });
    }
    // DELETE
    const id = String(q.get("id") || "").replace(/^o/, "");
    if (!ID_RE.test(id)) return send(res, 400, { error: "id" });
    const m = await readAll(now, true), items = Object.assign({}, m.op);
    if (!items[id]) return send(res, 404, { error: "none" });
    delete items[id];
    await writeJson(OP_PATH, { v: 1, items: items });
    memo = null;
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error("places api: " + String(e && e.name || "error"));   // 中身は、書かない
    return send(res, 500, { error: "server" });
  }
}
module.exports = function (req, res) { return handler(req, res, null); };
module.exports._test = { handler: handler, normOsm: normOsm, normAll: normAll, makeOp: makeOp, publicOp: publicOp, refresh: refresh, PARTS: PARTS, queryOf: queryOf, mergeParts: mergeParts, dedupe: dedupe, CATS: CATS, FLAGS: FLAGS, reset: function () { marks.clear(); memo = null; } };
