// 「食品チェック」の入口（Vercel の関数）。バーコードの数字から、商品の情報をさがす。
//
// 2つの場所を見る:
//   1. 運営が、ハラール認証を「自分で確かめた」商品（Vercel Blob の鍵つきの入れ物 food/verified.json）。アプリでは、これだけが「緑」になる
//   2. Open Food Facts（ボランティアが書いている、無料の食品データベース。https://world.openfoodfacts.org  データの決まり: ODbL）
//      ★ ここの情報は、利用者の投稿。まちがい・古い情報が、あり得る。アプリは、これだけで「ハラール」とは言わない
//
// できること:
//   GET    /api/food?code=4901234567894   だれでも: { code, verified: {…}|null, off: {…}|null, offErr?: true }
//   GET    /api/food?list=1               管理者だけ: 確かめた商品の一覧
//   POST   /api/food                      管理者だけ: 確かめた商品を、登録する・直す（body: { code, name, body, scope, no, at, until, ingredients, src }）
//   DELETE /api/food?code=…               管理者だけ: 消す
//
// 送るもの・残すもの: Open Food Facts へ送るのは、バーコードの数字だけ（利用者の番号・名前・場所は、送らない）。記録（ログ）に、数字も中身も書かない。
// 使いすぎを、おさえる: 同じ数字の答えは、CDN に、しばらくためる。1つの接続元（IP）からは、1時間に 120 回まで。
// 管理者 = _admin.js のメールアドレス（メールの確認がすんでいる人）。

const blob = require("@vercel/blob");
const crypto = require("crypto");
const { verifyIdToken } = require("./_fbauth");
const ADMIN_EMAILS = require("./_admin");

const PATH = "food/verified.json";
const MAX_ITEMS = 3000;
const BODY_MAX = 8192;
const MEMO_MS = 60 * 1000;
const HOUR_MS = 3600 * 1000;
const OFF_URL = "https://world.openfoodfacts.org/api/v2/product/";
const OFF_FIELDS = "code,product_name,product_name_ja,generic_name_ja,brands,ingredients_text,ingredients_text_ja,labels_tags,last_modified_t";
const OFF_MS = 6500;
const UA = "food-label-check/1.0 (web app)";   // 決まり: 何のアプリかを名のる。利用者の情報は、入れない
const HIT_CACHE = "public, max-age=0, s-maxage=600, stale-while-revalidate=3600";
const VER_CACHE = "public, max-age=0, s-maxage=300";   // 運営が確かめた商品: 消した・直したときに、古い答えが長く残らないように、短くする
const MISS_CACHE = "public, max-age=0, s-maxage=120";
const LIMITS = { look: 120, adminRead: 120, adminWrite: 300 };
const MAX = { name: 80, body: 80, scope: 120, no: 40, ingredients: 2000, src: 200 };
const DATE_RE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const marks = new Map();
let memo = null;   // { at, items }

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
// バーコードの数字（8・12・13・14けた）で、さいごの数字（確かめの数字）が合うか
function codeOk(c) {
  if (typeof c !== "string" || !/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c)) return false;
  let s = 0; const n = c.length;
  for (let i = 0; i < n - 1; i++) s += (c.charCodeAt(i) - 48) * (((n - 1 - i) % 2) ? 3 : 1);
  return (10 - s % 10) % 10 === c.charCodeAt(n - 1) - 48;
}
function today(now) { return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10); }   // 日本の日付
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
async function readAll(now, fresh) {
  if (!fresh && memo && now - memo.at < MEMO_MS) return memo.items;
  let items = {};
  try {
    const r = await blob.get(PATH, { access: "private", useCache: false });
    if (r && r.statusCode === 200 && r.stream) { const o = JSON.parse(await new Response(r.stream).text()); if (o && o.items && typeof o.items === "object" && !Array.isArray(o.items)) items = o.items; }
  } catch (e) { if (memo) return memo.items; throw e; }
  memo = { at: now, items: items };
  return items;
}
async function writeAll(items) {
  await blob.put(PATH, JSON.stringify({ v: 1, items: items }), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json; charset=utf-8" });
  memo = { at: Date.now(), items: items };
}
// 外に出してよい形（確かめた方法のメモ src と、入れた人は、出さない）。期限がすぎたら expired: true
function publicView(code, it, now) {
  const o = { code: code, name: clean(it.name, MAX.name), body: clean(it.body, MAX.body), scope: clean(it.scope, MAX.scope), no: clean(it.no, MAX.no), at: String(it.at || ""), until: String(it.until || ""), ingredients: clean(it.ingredients, MAX.ingredients) };
  if (o.until && o.until < today(now)) o.expired = true;
  return o;
}
// 送られてきた登録を、きれいにする。足りない・おかしいときは null
function makeItem(input, now) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const it = { name: clean(input.name, MAX.name), body: clean(input.body, MAX.body), scope: clean(input.scope, MAX.scope), no: clean(input.no, MAX.no),
               at: String(input.at || ""), until: String(input.until || ""), ingredients: clean(input.ingredients, MAX.ingredients), src: clean(input.src, MAX.src) };
  if (it.name.length < 2 || it.body.length < 2 || it.scope.length < 2) return null;   // 名前・認証の団体・範囲は、かならず
  if (!DATE_RE.test(it.at) || it.at > today(now)) return null;                         // 確かめた日（未来の日は、だめ）
  if (it.until && (!DATE_RE.test(it.until) || it.until < it.at)) return null;
  return it;
}
function hasJa(s) { return /[\u3040-\u30ff\u4e00-\u9fff]/.test(s); }
// Open Food Facts に聞く。返す: { found: true, off: {…} } / { found: false } / { err: true }
async function askOff(code, fetchImpl) {
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ac ? setTimeout(function () { try { ac.abort(); } catch (e) {} }, OFF_MS) : null;
  try {
    const r = await (fetchImpl || fetch)(OFF_URL + code + ".json?fields=" + OFF_FIELDS, { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: ac ? ac.signal : undefined });
    if (r.status === 404) return { found: false };
    if (!r.ok) return { err: true };
    const d = await r.json();
    const p = d && d.product;
    if (!d || d.status === 0 || d.status === "failure" || !p || typeof p !== "object") return { found: false };
    const ja = clean(p.ingredients_text_ja, MAX.ingredients), any = clean(p.ingredients_text, MAX.ingredients);
    const tags = Array.isArray(p.labels_tags) ? p.labels_tags : [];
    const t = Number(p.last_modified_t);
    return { found: true, off: {
      name: clean(p.product_name_ja || p.product_name || p.generic_name_ja, MAX.name), brand: clean(p.brands, 60),
      ingredients: ja || (hasJa(any) ? any : ""),            // 日本語の原材料の文だけを使う（ほかの言葉の文は、日本の表示と同じとは、かぎらない）
      halalTag: tags.some(function (x) { return /(^|:)halal/i.test(String(x)); }),   // 利用者が付けた札。確かめたものではない
      modified: (t > 0 && isFinite(t)) ? new Date(t * 1000).toISOString().slice(0, 10) : ""
    } };
  } catch (e) { return { err: true }; }
  finally { if (timer) clearTimeout(timer); }
}
function ipKey(req) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  return "ip:" + crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

async function handler(req, res, deps) {
  try {
    const method = req.method;
    if (method !== "GET" && method !== "POST" && method !== "DELETE") { res.setHeader("Allow", "GET, POST, DELETE"); return send(res, 405, { error: "method" }); }
    const q = new URL(String(req.url || "/"), "http://local").searchParams;
    const now = Date.now();

    // 1. だれでも: バーコードの数字で、さがす
    if (method === "GET" && !q.has("list")) {
      const code = String(q.get("code") || "");
      if (!codeOk(code)) return send(res, 400, { error: "code" });
      if (!allow(ipKey(req), LIMITS.look, now)) return send(res, 429, { error: "wait" });
      let verified = null;
      try { const items = await readAll(now); if (items[code]) verified = publicView(code, items[code], now); } catch (e) { /* 入れ物が読めないときも、Open Food Facts は見る */ }
      const a = await askOff(code, deps && deps.fetch);
      const out = { code: code, verified: verified, off: a.found ? a.off : null };
      if (a.err) out.offErr = true;
      return send(res, 200, out, a.err ? "no-store" : verified ? VER_CACHE : a.found ? HIT_CACHE : MISS_CACHE);
    }

    // 2. ここから下は、管理者だけ
    const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ""));
    const who = m ? await (deps && deps.verify ? deps.verify : verifyIdToken)(m[1]) : null;
    if (!who || !who.uid) return send(res, 401, { error: "login" });
    const admin = who.emailVerified === true && !!who.email && ADMIN_EMAILS.indexOf(who.email) >= 0;
    if (!admin) return send(res, 403, { error: "admin" });

    if (method === "GET") {
      if (!allow("adminRead", LIMITS.adminRead, now)) return send(res, 429, { error: "wait" });
      const items = await readAll(now, true);
      const list = Object.keys(items).map(function (c) { return publicView(c, items[c], now); }).sort(function (x, y) { return x.at < y.at ? 1 : -1; });
      return send(res, 200, { items: list });
    }
    if (!allow("adminWrite", LIMITS.adminWrite, now)) return send(res, 429, { error: "wait" });
    if (method === "POST") {
      const b = await readBody(req);
      const code = b ? String(b.code || "") : "";
      const it = makeItem(b, now);
      if (!codeOk(code) || !it) return send(res, 400, { error: "form" });
      const items = Object.assign({}, await readAll(now, true));
      if (!items[code] && Object.keys(items).length >= MAX_ITEMS) return send(res, 409, { error: "full" });
      it.by = String(who.uid).slice(0, 128); it.saved = now;
      items[code] = it;
      await writeAll(items);
      return send(res, 200, { ok: true, item: publicView(code, it, now) });
    }
    // DELETE
    const code = String(q.get("code") || "");
    if (!codeOk(code)) return send(res, 400, { error: "code" });
    const items = Object.assign({}, await readAll(now, true));
    if (!items[code]) return send(res, 404, { error: "none" });
    delete items[code];
    await writeAll(items);
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error("food api: " + String(e && e.name || "error"));   // 中身は、書かない
    return send(res, 500, { error: "server" });
  }
}
module.exports = function (req, res) { return handler(req, res, null); };
module.exports._test = { handler: handler, codeOk: codeOk, makeItem: makeItem, askOff: askOff, publicView: publicView, reset: function () { marks.clear(); memo = null; }, LIMITS: LIMITS };
