// 「留学生の応募」を、受け取る・見せる・消す入口（Vercel の関数）。
//
// しまう場所: Vercel Blob の「private（鍵つき）」の入れ物。1人につき、1つ（apply/<利用者の番号>.json）。
//   - 外からは、読めない。読み書きできるのは、この関数だけ。
//   - 関数は、まず、ログインの証明（Firebase の ID トークン）を確かめる（_fbauth.js）。
//
// できること:
//   POST   /api/apply            自分の応募を、送る・直す（1人1つ。送り直すと、上書き）
//   GET    /api/apply            自分の応募を、見る
//   DELETE /api/apply            自分の応募を、取り消す（アカウントを消すときも、ここを呼ぶ）
//   GET    /api/apply?all=1      管理者だけ: みんなの応募を、新しい順に見る（?skip=50 で、つづき）
//   DELETE /api/apply?uid=…     管理者だけ: 1人の応募を、消す
//
// 管理者 = _admin.js のメールアドレスで、メールの確認がすんでいる人（index.html の ADMIN_EMAILS と同じ）。
// 記録（ログ）には、応募の中身を、書かない。

const blob = require("@vercel/blob");
const { verifyIdToken } = require("./_fbauth");
const ADMIN_EMAILS = require("./_admin");

// index.html の APPLY_MAX・APPLY_OPTS・LANGS と、同じにする
const MAX = { name: 60, nat: 40, area: 60, msg: 300, contact: 100 };
const OPTS = { where: ["jp", "out"], jp: ["none", "basic", "n3", "n2"], start: ["apr", "jul", "oct", "jan", "und"] };
const LANGS = ["en", "ar", "ur", "id", "bn", "ms", "tr", "fa", "uz", "ja"];
const BODY_MAX = 8192;      // 送られてくる文の大きさ（これより大きいものは、断る）
const LIST_MAX = 50;        // 管理者に、1回で返す件数
const WAIT_MS = 15 * 1000;  // 同じ人が、つづけて送り直せるまでの時間
const PREFIX = "apply/";
const PATH_RE = /^apply\/[A-Za-z0-9_-]{1,128}\.json$/;

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(obj));
}
// index.html の msqClean と同じ（見えない文字・改行を空白にして、前後をつめ、長さを切る）
function clean(v, max) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u001f\u007f-\u009f​‎‏‪-‮⁦-⁩﻿]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, max);
}
function uidOk(uid) { return typeof uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(uid); }
function pathOf(uid) { return PREFIX + uid + ".json"; }

async function readBody(req) {
  if (Number(req.headers["content-length"] || 0) > BODY_MAX) return null;
  let b;
  try { b = req.body; } catch (e) { return null; }   // Vercel が、先に読んでくれていることがある
  if (b && typeof b === "object" && !Buffer.isBuffer(b)) return b;
  if (typeof b === "string" || Buffer.isBuffer(b)) {
    try { const s = String(b); return s.length > BODY_MAX ? null : JSON.parse(s); } catch (e) { return null; }
  }
  return await new Promise(function (done) {
    let n = 0; const parts = [];
    req.on("data", function (c) { n += c.length; if (n > BODY_MAX) { done(null); try { req.destroy(); } catch (e) {} } else { parts.push(c); } });
    req.on("end", function () { try { done(JSON.parse(Buffer.concat(parts).toString("utf8"))); } catch (e) { done(null); } });
    req.on("error", function () { done(null); });
  });
}

// 送られてきた内容を、きれいにして、しまう形にする。足りない・おかしいときは null
function makeRecord(input, uid, old, now) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const name = clean(input.name, MAX.name), nat = clean(input.nat, MAX.nat), contact = clean(input.contact, MAX.contact);
  const where = String(input.where || ""), jp = String(input.jp || ""), start = String(input.start || "");
  if (name.length < 2 || nat.length < 2 || contact.length < 3) return null;
  if (OPTS.where.indexOf(where) < 0 || OPTS.jp.indexOf(jp) < 0 || OPTS.start.indexOf(start) < 0) return null;
  const lang = String(input.lang || "");
  const first = (old && Number(old.ts) > 0) ? Number(old.ts) : now;
  return { v: 1, uid: uid, name: name, nat: nat, where: where, jp: jp, start: start,
           area: clean(input.area, MAX.area), msg: clean(input.msg, MAX.msg), contact: contact,
           lang: LANGS.indexOf(lang) >= 0 ? lang : "", ts: first, edited: old ? now : 0 };
}
// しまってあるものを、返す形にする（知らない項目は、落とす）
function tidy(o) {
  if (!o || typeof o !== "object" || !uidOk(o.uid)) return null;
  return { uid: o.uid, name: clean(o.name, MAX.name), nat: clean(o.nat, MAX.nat), where: String(o.where || ""), jp: String(o.jp || ""), start: String(o.start || ""),
           area: clean(o.area, MAX.area), msg: clean(o.msg, MAX.msg), contact: clean(o.contact, MAX.contact), lang: String(o.lang || ""),
           ts: Number(o.ts) || 0, edited: Number(o.edited) || 0 };
}

async function readPath(pathname) {
  const r = await blob.get(pathname, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  try { return tidy(JSON.parse(await new Response(r.stream).text())); } catch (e) { return null; }
}

module.exports = async function (req, res) {
  try {
    const method = req.method;
    if (method !== "GET" && method !== "POST" && method !== "DELETE") {
      res.setHeader("Allow", "GET, POST, DELETE");
      return send(res, 405, { error: "method" });
    }
    // 1. ログインの証明を、確かめる
    const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ""));
    const who = m ? await verifyIdToken(m[1]) : null;
    if (!who || !uidOk(who.uid)) return send(res, 401, { error: "login" });
    const admin = who.emailVerified === true && !!who.email && ADMIN_EMAILS.indexOf(who.email) >= 0;
    const q = new URL(String(req.url || "/"), "http://local").searchParams;

    // 2. 管理者だけの入口
    if (q.has("all") || q.has("uid")) {
      if (!admin) return send(res, 403, { error: "admin" });
      if (method === "GET" && q.has("all")) {
        const r = await blob.list({ prefix: PREFIX, limit: 1000 });
        const all = (r.blobs || []).filter(function (b) { return PATH_RE.test(b.pathname); })
          .sort(function (a, b) { return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(); });
        const skip = Math.max(0, Math.min(100000, parseInt(q.get("skip") || "0", 10) || 0));
        const part = all.slice(skip, skip + LIST_MAX);
        const items = (await Promise.all(part.map(function (b) { return readPath(b.pathname); }))).filter(Boolean);
        return send(res, 200, { total: all.length, more: !!r.hasMore || skip + LIST_MAX < all.length, items: items });
      }
      if (method === "DELETE" && q.has("uid")) {
        const uid = String(q.get("uid") || "");
        if (!uidOk(uid)) return send(res, 400, { error: "uid" });
        await blob.del(pathOf(uid));
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "query" });
    }

    // 3. 自分の応募
    const mine = pathOf(who.uid);
    if (method === "GET") {
      return send(res, 200, { item: await readPath(mine) });
    }
    if (method === "DELETE") {
      await blob.del(mine);
      return send(res, 200, { ok: true });
    }
    // POST: 送る・直す
    const input = await readBody(req);
    if (!input) return send(res, 400, { error: "body" });
    const now = Date.now();
    const old = await readPath(mine);
    if (old && now - Math.max(old.ts, old.edited) < WAIT_MS) return send(res, 429, { error: "wait" });
    const rec = makeRecord(input, who.uid, old, now);
    if (!rec) return send(res, 400, { error: "fields" });
    await blob.put(mine, JSON.stringify(rec), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json; charset=utf-8" });
    return send(res, 200, { ok: true, item: tidy(rec) });
  } catch (e) {
    console.error("apply: " + String((e && e.name) || "error"));   // 中身は、書かない
    return send(res, 503, { error: "storage" });
  }
};
