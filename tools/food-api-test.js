// 食品チェックの入口（api/food.js）の試験。にせものの入れ物（Blob）と、にせものの Open Food Facts を使う。外へは、つながない。
//   node tools/food-api-test.js
const path = require("path");
const store = { body: null, fail: false, puts: [] };
const fakeBlob = {
  get: async function (p, o) { if (store.fail) throw new Error("down"); if (p !== "food/verified.json" || !o || o.access !== "private") throw new Error("bad get"); if (store.body == null) return null; return { statusCode: 200, stream: new Response(store.body).body }; },
  put: async function (p, body, o) { store.puts.push({ p: p, o: o }); store.body = body; return {}; }
};
const Module = require("module"), realLoad = Module._load;
Module._load = function (request) { return request === "@vercel/blob" ? fakeBlob : realLoad.apply(this, arguments); };   // 本物の部品は、入れていなくてよい
const F = require(path.join(__dirname, "..", "api", "food.js"))._test;
const ADMIN = require(path.join(__dirname, "..", "api", "_admin.js"))[0];   // 名前は、表に出さない
let pass = 0, bad = 0;
function ok(name, cond, more) { if (cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 300)); } }
function mkRes() { return { statusCode: 0, h: {}, body: "", setHeader: function (k, v) { this.h[k.toLowerCase()] = v; }, end: function (b) { this.body = b || ""; } }; }
async function call(method, url, o) {
  o = o || {}; const res = mkRes();
  const req = { method: method, url: url, headers: Object.assign({ "x-forwarded-for": o.ip || "203.0.113.7" }, o.token ? { authorization: "Bearer " + o.token } : {}, o.headers || {}), body: o.body };
  const calls = [];
  const fetchImpl = async function (u, opt) { calls.push({ u: u, opt: opt }); if (o.off === "throw") throw new Error("net"); const r = o.off || { status: 404 }; return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async function () { return r.json; } }; };
  const verify = async function (t) { return t === "admin" ? { uid: "A1", email: ADMIN, emailVerified: true } : t === "admin-unverified" ? { uid: "A2", email: ADMIN, emailVerified: false } : t === "user" ? { uid: "U1", email: "someone@example.com", emailVerified: true } : null; };
  await F.handler(req, res, { fetch: fetchImpl, verify: verify });
  let j = null; try { j = JSON.parse(res.body); } catch (e) {}
  return { s: res.statusCode, j: j, h: res.h, calls: calls };
}
const C13 = "4901234567894", C8 = "49123456", C12 = "036000291452", C14 = "14901234567891";
function prod(p) { return { status: 200, json: { status: 1, product: p } }; }
(async function () {
  // 1. 数字の確かめ
  ok("ean13", F.codeOk(C13)); ok("ean13 bad digit", !F.codeOk("4901234567895")); ok("upc12", F.codeOk(C12)); ok("ean8", F.codeOk("49123454") || F.codeOk(C8));
  let c8 = ""; for (let d = 0; d < 10; d++) if (F.codeOk("4912345" + d)) c8 += d; ok("ean8 exactly one check digit", c8.length === 1, c8);
  let c14 = ""; for (let d = 0; d < 10; d++) if (F.codeOk("1490123456789" + d)) c14 += d; ok("gtin14 exactly one check digit", c14.length === 1, c14);
  ok("not string", !F.codeOk(4901234567894) && !F.codeOk(null) && !F.codeOk("")); ok("letters", !F.codeOk("49012345678AB")); ok("length 10", !F.codeOk("4901234567")); ok("spaces", !F.codeOk(" 4901234567894"));
  // 2. だれでも: さがす
  let r = await call("PUT", "/api/food?code=" + C13); ok("405", r.s === 405 && /GET/.test(r.h.allow));
  r = await call("GET", "/api/food"); ok("400 no code", r.s === 400 && r.calls.length === 0);
  r = await call("GET", "/api/food?code=4901234567895"); ok("400 bad code, nothing sent out", r.s === 400 && r.calls.length === 0);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name: "Snack", product_name_ja: "スナック\u0000菓子", brands: "テスト食品", ingredients_text_ja: "じゃがいも、植物油、食塩、ポークエキス", ingredients_text: "potato, oil", labels_tags: ["en:no-gluten"], last_modified_t: 1793836800 }) });
  ok("found", r.s === 200 && r.j.code === C13 && r.j.verified === null && r.j.off && r.j.off.name === "スナック 菓子" && r.j.off.brand === "テスト食品" && r.j.off.ingredients === "じゃがいも、植物油、食塩、ポークエキス" && r.j.off.halalTag === false && /^20\d\d-\d\d-\d\d$/.test(r.j.off.modified) && !("offErr" in r.j), r.j);
  ok("found: cached by CDN", /s-maxage=600/.test(r.h["cache-control"]) && r.h["x-content-type-options"] === "nosniff");
  const c0 = r.calls[0]; ok("one request to Open Food Facts, only the number", r.calls.length === 1 && c0.u.indexOf("https://world.openfoodfacts.org/api/v2/product/" + C13 + ".json?fields=") === 0 && !/203\.0\.113/.test(c0.u), c0.u);
  ok("request headers: app name only", Object.keys(c0.opt.headers).sort().join() === "Accept,User-Agent" && !/@|http|muslim|sheer/i.test(c0.opt.headers["User-Agent"]), c0.opt.headers);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name: "Cookie", ingredients_text: "wheat flour, sugar, lard", labels_tags: ["en:halal"] }) });
  ok("non-Japanese ingredients are not used; halal tag reported", r.j.off.ingredients === "" && r.j.off.halalTag === true && r.j.off.modified === "", r.j);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name: "x", ingredients_text: "小麦粉、砂糖、ショートニング", labels_tags: ["en:not-halal", "fr:halal-certifie"] }) });
  ok("Japanese text in the general field is used", r.j.off.ingredients === "小麦粉、砂糖、ショートニング" && r.j.off.halalTag === true);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name: "x", labels_tags: ["en:not-halal", "en:vegan"] }) }); ok("not-halal is not a halal tag", r.j.off.halalTag === false);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name: "長".repeat(300), ingredients_text_ja: "あ".repeat(5000) }) }); ok("long texts are cut", r.j.off.name.length === 80 && r.j.off.ingredients.length === 2000);
  r = await call("GET", "/api/food?code=" + C12, { off: { status: 404 } }); ok("404 = not found", r.s === 200 && r.j.off === null && r.j.verified === null && /s-maxage=120/.test(r.h["cache-control"]) && !r.j.offErr);
  r = await call("GET", "/api/food?code=" + C12, { off: { status: 200, json: { status: 0, status_verbose: "product not found" } } }); ok("status 0 = not found", r.j.off === null && !r.j.offErr);
  r = await call("GET", "/api/food?code=" + C12, { off: { status: 200, json: { status: 1, product: "x" } } }); ok("odd answer = not found", r.j.off === null);
  r = await call("GET", "/api/food?code=" + C12, { off: { status: 503 } }); ok("503 = error, not cached", r.s === 200 && r.j.off === null && r.j.offErr === true && r.h["cache-control"] === "no-store");
  r = await call("GET", "/api/food?code=" + C12, { off: "throw" }); ok("network error = error, not cached", r.j.offErr === true && r.h["cache-control"] === "no-store");
  // 3. 使いすぎ
  F.reset(); let last = 0, n429 = 0; for (let i = 0; i < 125; i++) { const x = await call("GET", "/api/food?code=" + C13, { ip: "198.51.100.9" }); if (x.s === 429) n429++; last = x.s; }
  ok("120 an hour per address", n429 === 5 && last === 429, n429); r = await call("GET", "/api/food?code=" + C13, { ip: "198.51.100.10" }); ok("another address is not blocked", r.s === 200);
  // 4. 管理者だけ
  F.reset(); store.body = null; store.puts = [];
  r = await call("GET", "/api/food?list=1"); ok("list: 401 without login", r.s === 401);
  r = await call("GET", "/api/food?list=1", { token: "bad" }); ok("list: 401 bad token", r.s === 401);
  r = await call("GET", "/api/food?list=1", { token: "user" }); ok("list: 403 not admin", r.s === 403);
  r = await call("GET", "/api/food?list=1", { token: "admin-unverified" }); ok("list: 403 mail not verified", r.s === 403);
  r = await call("POST", "/api/food", { token: "user", body: { code: C13, name: "カレー", body: "団体", scope: "この商品", at: "2026-12-01" } }); ok("post: 403 not admin", r.s === 403 && store.puts.length === 0);
  r = await call("DELETE", "/api/food?code=" + C13, { token: "user" }); ok("delete: 403 not admin", r.s === 403);
  r = await call("GET", "/api/food?list=1", { token: "admin" }); ok("list: empty", r.s === 200 && Array.isArray(r.j.items) && r.j.items.length === 0 && r.h["cache-control"] === "no-store");
  const good = { code: C13, name: "認証ずみカレー", body: "テスト認証団体", scope: "この商品（200g）", no: "T-123", at: "2026-12-20", until: "2099-12-31", ingredients: "野菜、小麦粉、植物油脂、食塩、カレー粉", src: "認証団体のサイトの一覧で確認" };
  for (const [nm, ch] of [["no name", { name: "" }], ["no body", { body: " " }], ["no scope", { scope: "x" }], ["no date", { at: "" }], ["bad date", { at: "2026-13-01" }], ["future date", { at: "2099-01-01" }], ["until before at", { until: "2026-01-01" }], ["bad until", { until: "soon" }], ["bad code", { code: "4901234567895" }]]) {
    r = await call("POST", "/api/food", { token: "admin", body: Object.assign({}, good, ch) }); ok("post 400: " + nm, r.s === 400 && store.puts.length === 0, r.j);
  }
  r = await call("POST", "/api/food", { token: "admin", body: "{oops" }); ok("post 400: broken body", r.s === 400);
  r = await call("POST", "/api/food", { token: "admin", body: [good] }); ok("post 400: list body", r.s === 400);
  r = await call("POST", "/api/food", { token: "admin", body: good, headers: { "content-length": "999999" } }); ok("post 400: too big", r.s === 400 && store.puts.length === 0);
  r = await call("POST", "/api/food", { token: "admin", body: JSON.stringify(good) });
  ok("post ok", r.s === 200 && r.j.ok === true && r.j.item.code === C13 && r.j.item.body === "テスト認証団体" && !("src" in r.j.item) && !("by" in r.j.item), r.j);
  ok("saved privately, one file", store.puts.length === 1 && store.puts[0].p === "food/verified.json" && store.puts[0].o.access === "private" && store.puts[0].o.addRandomSuffix === false && store.puts[0].o.allowOverwrite === true);
  const saved = JSON.parse(store.body).items[C13]; ok("stored: memo and who", saved.src === good.src && saved.by === "A1" && saved.saved > 0);
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name_ja: "カレー", ingredients_text_ja: "野菜、小麦粉" }) });
  ok("public view: verified, no private fields, short cache", r.s === 200 && r.j.verified && r.j.verified.body === "テスト認証団体" && r.j.verified.scope === "この商品（200g）" && r.j.verified.no === "T-123" && r.j.verified.at === "2026-12-20" && r.j.verified.until === "2099-12-31" && !r.j.verified.expired && !("src" in r.j.verified) && !("by" in r.j.verified) && !("saved" in r.j.verified) && r.j.off && /s-maxage=300$/.test(r.h["cache-control"]), r.j);
  r = await call("GET", "/api/food?code=" + C13, { off: { status: 503 } }); ok("verified still returned when Open Food Facts is down", r.j.verified && r.j.offErr === true);
  r = await call("POST", "/api/food", { token: "admin", body: Object.assign({}, good, { code: C12, name: "期限切れの商品", at: "2024-01-01", until: "2025-01-01", no: "", ingredients: "", src: "" }) }); ok("post: expired one", r.s === 200 && r.j.item.expired === true);
  r = await call("GET", "/api/food?code=" + C12); ok("public: expired flag", r.j.verified && r.j.verified.expired === true);
  r = await call("GET", "/api/food?list=1", { token: "admin" }); ok("list: 2, newest first", r.j.items.length === 2 && r.j.items[0].code === C13 && r.j.items[1].code === C12 && !("src" in r.j.items[0]));
  r = await call("POST", "/api/food", { token: "admin", body: Object.assign({}, good, { name: "認証ずみカレー（中辛）" }) }); ok("post again = update, not a second entry", r.s === 200 && Object.keys(JSON.parse(store.body).items).length === 2 && JSON.parse(store.body).items[C13].name === "認証ずみカレー（中辛）");
  r = await call("DELETE", "/api/food?code=4901234567895", { token: "admin" }); ok("delete 400 bad code", r.s === 400);
  r = await call("DELETE", "/api/food?code=" + C14.slice(0, 13) + c14, { token: "admin" }); ok("delete 404 none", r.s === 404);
  r = await call("DELETE", "/api/food?code=" + C12, { token: "admin" }); ok("delete ok", r.s === 200 && Object.keys(JSON.parse(store.body).items).join() === C13);
  r = await call("GET", "/api/food?code=" + C12); ok("after delete: not verified", r.j.verified === null);
  // 5. 入れ物が読めないとき
  F.reset(); store.fail = true;
  r = await call("GET", "/api/food?code=" + C13, { off: prod({ product_name_ja: "カレー", ingredients_text_ja: "野菜、小麦粉" }) }); ok("store down: still answers from Open Food Facts, never green", r.s === 200 && r.j.verified === null && r.j.off && r.j.off.ingredients === "野菜、小麦粉");
  r = await call("GET", "/api/food?list=1", { token: "admin" }); ok("store down: admin gets 500, not an empty list", r.s === 500);
  r = await call("POST", "/api/food", { token: "admin", body: good }); ok("store down: nothing overwritten", r.s === 500 && Object.keys(JSON.parse(store.body).items).join() === C13);
  store.fail = false;
  // 6. 小さな部品
  ok("makeItem cleans", F.makeItem({ name: "  a\u202eb\u0007c ", body: "団体", scope: "商品", at: "2026-01-05" }, Date.UTC(2027, 0, 1)).name === "a b c");
  ok("publicView expired by Japan date", F.publicView("1", { name: "n", body: "b", scope: "s", at: "2026-01-01", until: "2026-12-31" }, Date.UTC(2026, 11, 31, 14, 59)).expired === undefined && F.publicView("1", { name: "n", body: "b", scope: "s", at: "2026-01-01", until: "2026-12-31" }, Date.UTC(2026, 11, 31, 15, 1)).expired === true);
  console.log("food api: " + pass + " pass" + (bad ? " / " + bad + " NG" : ""));
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.log("ERR", e && e.stack); process.exit(1); });
