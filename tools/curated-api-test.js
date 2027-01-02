// 求人・賃貸の入口（api/curated.js）の試験。にせものの入れ物（Blob）と、にせもののログインを使う。外へは、つながない。
//   node tools/curated-api-test.js
const path = require("path");
const store = { files: {}, puts: [], dels: [] };
const fakeBlob = {
  get: async function (p, o) { if (!o || o.access !== "private") throw new Error("bad get"); if (!(p in store.files)) return null; return { statusCode: 200, stream: new Response(store.files[p]).body }; },
  put: async function (p, body, o) { store.puts.push({ p: p, o: o }); store.files[p] = body; return {}; },
  del: async function (p) { store.dels.push(p); delete store.files[p]; },
  list: async function (o) { return { blobs: Object.keys(store.files).filter(function (k) { return k.indexOf(o.prefix) === 0; }).map(function (k) { return { pathname: k, uploadedAt: new Date().toISOString() }; }) }; }
};
const ADMIN = require(path.join(__dirname, "..", "api", "_admin.js"))[0];
const fakeAuth = { verifyIdToken: async function (t) { return t === "admin" ? { uid: "A1", email: ADMIN, emailVerified: true } : /^user\d$/.test(t) ? { uid: "U" + t.slice(4), email: "someone@example.com", emailVerified: true } : null; } };
const Module = require("module"), realLoad = Module._load;
Module._load = function (request) { return request === "@vercel/blob" ? fakeBlob : request === "./_fbauth" ? fakeAuth : realLoad.apply(this, arguments); };
const handler = require(path.join(__dirname, "..", "api", "curated.js")), C = handler._test;
let pass = 0, bad = 0;
function ok(name, cond, more) { if (cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 400)); } }
async function call(method, url, token, body) {
  const res = { statusCode: 0, h: {}, body: "", setHeader: function (k, v) { this.h[k.toLowerCase()] = v; }, end: function (b) { this.body = b || ""; } };
  await handler({ method: method, url: url, headers: token ? { authorization: "Bearer " + token } : {}, body: body }, res);
  let j = null; try { j = JSON.parse(res.body); } catch (e) {}
  return { s: res.statusCode, j: j, h: res.h };
}
const JOB = { kind: "jobs", title: "キッチンスタッフ", company: "テスト食堂", place: "新宿区百人町", work: "調理の手伝い", tel: "0312345678", perks: ["prayer", "hijab"] };
const RENT = { kind: "rent", title: "1K アパート", place: "豊島区南大塚", rent: "月6万円", url: "https://example.com/room", perks: ["foreign"] };
const J = function (o) { return Object.assign({}, JOB, o); }, R = function (o) { return Object.assign({}, RENT, o); };
(async function () {
  // 1. 法人番号の検査（先頭の1けたが、検査用の数字）
  ok("corporate number: check digit", C.corpOk("1180301018771") && !C.corpOk("2180301018771") && !C.corpOk("118030101877") && !C.corpOk("0180301018771") && !C.corpOk("11803010187710") && !C.corpOk("118030101877a"));
  ok("corporate number: every base number has exactly one valid first digit", [123456789012, 700110005901, 999999999999, 100000000000].every(function (b) { const s = String(b); let n = 0; for (let d = 1; d <= 9; d++) if (C.corpOk(d + s)) n++; return n === 1; }));
  ok("prefecture list is the same as the app's", (function () { const s = require("fs").readFileSync(path.join(__dirname, "..", "index.html"), "utf8"); const m = /const PREF_EN\s*=\s*(\{[\s\S]*?\});/.exec(s); return JSON.stringify(Object.keys(eval("(" + m[1] + ")"))) === JSON.stringify(C.PREFS) && C.PREFS.length === 47; })());

  // 2. 投稿の形（前の形は、そのまま通る）
  let it = C.makeItem(JOB, "jobs");
  ok("old-style job post still works", it && it.title === "キッチンスタッフ" && it.perks.join() === "prayer,hijab" && !("pref" in it) && !("payType" in it) && !("corp" in it), it);
  it = C.makeItem(RENT, "rent");
  ok("old-style rental post still works", it && it.rent === "月6万円" && !("rentYen" in it) && !("poster" in it), it);
  it = C.makeItem(J({ pref: "東京都", emp: "part", jp: "n4", payType: "hour", payMin: 1200, payMax: 1500, corp: "1180301018771", perks: ["prayer", "nonexp", "dorm", "meal", "visa", "student", "noguar", "x"] }), "jobs");
  ok("job: new fields", it && it.pref === "東京都" && it.emp === "part" && it.jp === "n4" && it.payType === "hour" && it.payMin === 1200 && it.payMax === 1500 && it.corp === "1180301018771", it);
  ok("job: new marks accepted, rental-only and unknown marks dropped", it && it.perks.join() === "prayer,nonexp,dorm,meal,visa,student", it && it.perks);
  ok("job: numbers as text are read; spaces and hyphens in the corporate number are removed", (it = C.makeItem(J({ payType: "month", payMin: "250000", corp: "1180-3010-18771" }), "jobs")) && it.payMin === 250000 && !("payMax" in it) && it.corp === "1180301018771", it);
  ok("job: same upper amount is not stored twice", (it = C.makeItem(J({ payType: "hour", payMin: 1200, payMax: 1200 }), "jobs")) && !("payMax" in it));
  ok("job: bad values are refused", [{ pref: "東京" }, { emp: "boss" }, { jp: "n6" }, { payType: "week", payMin: 1 }, { payType: "hour" }, { payMin: 1200 }, { payType: "hour", payMin: 0 }, { payType: "hour", payMin: 1500, payMax: 1200 }, { payType: "hour", payMin: 1.5 }, { payType: "hour", payMin: "12a" }, { payType: "hour", payMin: 100000001 }, { corp: "1234567890123" }, { corp: "abc" }].every(function (x) { return C.makeItem(J(x), "jobs") === null; }));
  it = C.makeItem(R({ pref: "東京都", rentYen: 60000, initYen: 0, layout: "1K", st: "大塚駅", stMin: 7, mosqueKm: "0.4", halalKm: 1.25, poster: "agent", lic: "東京都知事（3）第12345号", perks: ["foreign", "noguar", "nodeposit", "furnished", "family", "student", "multi", "dorm"] }), "rent");
  ok("rental: new fields", it && it.pref === "東京都" && it.rentYen === 60000 && it.initYen === 0 && it.layout === "1K" && it.st === "大塚駅" && it.stMin === 7 && it.mosqueKm === 0.4 && it.halalKm === 1.3 && it.poster === "agent" && it.lic === "東京都知事（3）第12345号", it);
  ok("rental: new marks accepted, job-only marks dropped", it && it.perks.join() === "foreign,noguar,nodeposit,furnished,family,student,multi", it && it.perks);
  ok("rental: licence number forms", ["東京都知事(3)第12345号", "国土交通大臣（10）第123号", "大阪府知事 (1) 第 61234 号"].every(function (l) { return C.makeItem(R({ poster: "agent", lic: l }), "rent") !== null; }));
  ok("rental: an agent must give a licence number; an owner need not", C.makeItem(R({ poster: "agent" }), "rent") === null && C.makeItem(R({ poster: "owner" }), "rent").poster === "owner" && C.makeItem(R({ poster: "other" }), "rent") !== null);
  ok("rental: bad values are refused", [{ rentYen: 0 }, { rentYen: 10000001 }, { rentYen: "6万" }, { stMin: 121 }, { stMin: -1 }, { mosqueKm: 100 }, { mosqueKm: "1.25.3" }, { halalKm: "abc" }, { poster: "friend" }, { lic: "12345" }, { poster: "agent", lic: "免許あり" }, { pref: "Tokyo" }].every(function (x) { return C.makeItem(R(x), "rent") === null; }));
  ok("a poster cannot set the operator's marks", (it = C.makeItem(J({ vf: "2027-01", checked: "2027-01", by: "x", sid: "abc", corp: "1180301018771" }), "jobs")) && !("vf" in it) && !("checked" in it) && !("by" in it) && !("sid" in it));
  ok("fields of the other kind are not stored", !("rentYen" in C.makeItem(J({ rentYen: 5, lic: "東京都知事(3)第12345号" }), "jobs")) && !("payMin" in C.makeItem(R({ emp: "full", corp: "1180301018771" }), "rent")) && !("corp" in C.makeItem(R({ corp: "1180301018771" }), "rent")));
  ok("stored odd values are dropped when shown, the rest is kept", (function () { const p = C.pick({ kind: "jobs", title: "a", place: "b", work: "c", perks: ["dorm", "zzz"], pref: "火星", emp: "part", payType: "hour", payMin: -5, corp: "1", jp: "n3" }); return !("pref" in p) && p.emp === "part" && !("payMin" in p) && !("payType" in p) && !("corp" in p) && p.jp === "n3" && p.perks.join() === "dorm"; })());

  // 3. 流れ: 投稿 → 自分の一覧 → 運営の確かめ待ち → 出す（確かめの印）→ だれでも読める一覧
  let r = await call("GET", "/api/curated");
  ok("empty list at first", r.s === 200 && r.j.jobs.length === 0 && r.j.rent.length === 0 && /s-maxage/.test(r.h["cache-control"]));
  ok("posting needs a login", (await call("POST", "/api/curated", "", JOB)).s === 401);
  r = await call("POST", "/api/curated", "user1", J({ pref: "東京都", emp: "part", jp: "n4", payType: "hour", payMin: 1200, corp: "1180301018771", perks: ["prayer", "student"] }));
  ok("post a job", r.s === 200 && r.j.ok && r.j.item.pref === "東京都" && r.j.item.payMin === 1200 && r.j.item.corp === "1180301018771", r.j);
  const sidJ = r.j.item.sid;
  r = await call("POST", "/api/curated", "user1", R({ pref: "東京都", rentYen: 60000, poster: "agent", lic: "東京都知事（3）第12345号", st: "大塚駅", stMin: 7, perks: ["foreign", "noguar"] }));
  ok("post a rental", r.s === 200 && r.j.item.rentYen === 60000 && r.j.item.lic === "東京都知事（3）第12345号", r.j);
  const sidR = r.j.item.sid;
  r = await call("POST", "/api/curated", "user2", J({ title: "番号なしの求人" })); const sidN = r.j.item.sid;
  ok("a post with a bad new field is refused (nothing stored)", (await call("POST", "/api/curated", "user1", J({ payType: "hour" }))).s === 400 && (await call("GET", "/api/curated?mine=1", "user1")).j.items.length === 2);
  ok("not public before the operator approves", (await call("GET", "/api/curated")).j.jobs.length === 0);
  r = await call("GET", "/api/curated?mine=1", "user1");
  ok("my posts show the new fields", r.s === 200 && r.j.items.length === 2 && r.j.items[0].emp === "part" && r.j.items[1].st === "大塚駅" && !r.j.items[0].live, r.j);
  ok("pending list is for the operator only", (await call("GET", "/api/curated?pending=1", "user1")).s === 403 && (await call("POST", "/api/curated?verify=1", "user1", { sid: sidJ, on: true })).s === 403);
  r = await call("GET", "/api/curated?pending=1", "admin");
  ok("operator sees pending posts with the numbers to check", r.s === 200 && r.j.items.length === 3 && r.j.items.some(function (x) { return x.corp === "1180301018771" && x.uid === "U1"; }) && r.j.items.some(function (x) { return x.lic === "東京都知事（3）第12345号"; }), r.j);
  r = await call("POST", "/api/curated?approve=1", "admin", { uid: "U1", sid: sidJ, vf: true });
  ok("approve with the 'number checked' mark", r.s === 200);
  r = await call("POST", "/api/curated?approve=1", "admin", { uid: "U1", sid: sidR });
  ok("approve without the mark", r.s === 200);
  r = await call("POST", "/api/curated?approve=1", "admin", { uid: "U2", sid: sidN, vf: true });
  ok("approve: the mark is not given to a post without a number", r.s === 200);
  C.reset(); r = await call("GET", "/api/curated");
  const pj = r.j.jobs.find(function (x) { return x.sid === sidJ; }), pn = r.j.jobs.find(function (x) { return x.sid === sidN; }), pr = r.j.rent[0];
  ok("public list: job with new fields and the mark", r.s === 200 && r.j.jobs.length === 2 && pj && pj.pref === "東京都" && pj.emp === "part" && pj.jp === "n4" && pj.payType === "hour" && pj.payMin === 1200 && pj.corp === "1180301018771" && /^\d{4}-\d{2}$/.test(pj.vf) && /^\d{4}-\d{2}$/.test(pj.checked) && pj.ts > 0, pj);
  ok("public list: no mark without a number; rental not marked yet", pn && !("vf" in pn) && pr && pr.rentYen === 60000 && pr.lic === "東京都知事（3）第12345号" && !("vf" in pr), [pn, pr]);
  ok("public list never shows who posted, or the note to the operator", !/"by"|"msg"|U1|U2/.test(JSON.stringify(r.j)));
  // あとから、印を付ける・外す
  r = await call("POST", "/api/curated?verify=1", "admin", { sid: sidR, on: true });
  ok("operator marks a rental later", r.s === 200 && /^\d{4}-\d{2}$/.test(r.j.vf));
  ok("mark cannot be given to a post without a number", (await call("POST", "/api/curated?verify=1", "admin", { sid: sidN, on: true })).s === 400);
  ok("verify: bad request / unknown post", (await call("POST", "/api/curated?verify=1", "admin", { sid: sidR })).s === 400 && (await call("POST", "/api/curated?verify=1", "admin", { sid: "0123456789abcdef", on: true })).s === 404);
  C.reset(); ok("rental now shows the mark", /^\d{4}-\d{2}$/.test((await call("GET", "/api/curated")).j.rent[0].vf));
  r = await call("POST", "/api/curated?verify=1", "admin", { sid: sidJ, on: false });
  C.reset(); ok("operator removes a mark", r.s === 200 && r.j.vf === "" && !("vf" in (await call("GET", "/api/curated")).j.jobs.find(function (x) { return x.sid === sidJ; })));
  r = await call("GET", "/api/curated?mine=1", "user1");
  ok("my posts: live ones are marked live", r.j.items.length === 2 && r.j.items.every(function (x) { return x.live === true; }));
  ok("withdraw my live post", (await call("DELETE", "/api/curated?sid=" + sidJ, "user1")).s === 200 && (C.reset(), (await call("GET", "/api/curated")).j.jobs.length === 1));
  ok("another person cannot withdraw it", (await call("DELETE", "/api/curated?sid=" + sidR, "user2")).s === 404);
  ok("operator takes a post down", (await call("DELETE", "/api/curated?approved=" + sidR, "admin")).s === 200 && (C.reset(), (await call("GET", "/api/curated")).j.rent.length === 0));
  ok("everything is stored privately", store.puts.every(function (x) { return x.o.access === "private"; }));
  console.log("curated api: " + pass + " pass" + (bad ? " / " + bad + " NG" : ""));
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log("ERR", e && e.stack); process.exit(1); });
