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
//
// 使いすぎを、おさえる（Vercel Blob の無料の枠は、1か月に、読み出し 1万回・書き込みと一覧 2千回まで。こえると、その月は、止まる）:
//   - 1人が、1時間に、読める回数・送れる回数を、かぎる（こえたら 429）。取り消し（DELETE）は、数えない（回数の枠を使わない。アカウントの削除でも使うので、止めない）。
//   - 管理者の一覧は、10件ずつ。1回読んだ応募は、中身が変わるまで、読み直さない。
//   - 数えているのは、サーバーの1台ごと（台が入れかわると、数え直し）。わざと大量に送る人を、完全には、止められない。

const blob = require("@vercel/blob");
const { verifyIdToken } = require("./_fbauth");
const ADMIN_EMAILS = require("./_admin");

// index.html の APPLY_MAX・APPLY_OPTS・LANGS と、同じにする
const MAX = { name: 60, nat: 40, area: 60, msg: 300, contact: 100 };
const OPTS = { where: ["jp", "out"], jp: ["none", "basic", "n3", "n2"], start: ["apr", "jul", "oct", "jan", "und"] };
const LANGS = ["en", "ar", "ur", "id", "bn", "ms", "tr", "fa", "uz", "ja"];
// 同意の版。1＝「合同会社SHEER に送る」だけ（前の文）。2＝「SHEER がえらんだ留学の代理店に渡す」ことにも、同意した。
// 画面（index.html の APPLY_AGREE）が、いまの同意の文にチェックして送ったときだけ、2 が来る。来ないとき・前に送ったものは、1 として扱う。
// 送り直すたびに、そのときの値で、上書きする（前の画面から直したら、1 に戻る＝渡す前に、本人に聞く）。
const AGREE_NOW = 2;
const BODY_MAX = 8192;      // 送られてくる文の大きさ（これより大きいものは、断る）
const LIST_MAX = 10;        // 管理者に、1回で返す件数（少なくして、読み出しの回数を、おさえる）
const WAIT_MS = 15 * 1000;  // 同じ人が、つづけて送り直せるまでの時間
const PREFIX = "apply/";
const PATH_RE = /^apply\/[A-Za-z0-9_-]{1,128}\.json$/;
const HOUR_MS = 3600 * 1000;
// 1時間あたりの上限（このサーバー1台で）。ふつうの使い方では、当たらない
const LIMITS = { uidReads: 12, uidSaves: 4, allReads: 240, allSaves: 40, allLists: 40 };
const marks = new Map();    // "r:<番号>" "s:<番号>" "R" "S" "L" → [使った時刻…]
const recMemo = new Map();  // 管理者の一覧用: しまってある場所 → { ver: 中身の印（しまった時刻・大きさ・etag）, rec: 中身 }

// 1時間に max 回まで。使えるなら、1回ぶん数えて true
function allow(key, max, now) {
  let a = marks.get(key);
  if (!a) { if (marks.size >= 5000) marks.clear(); a = []; marks.set(key, a); }
  while (a.length && now - a[0] >= HOUR_MS) a.shift();
  if (a.length >= max) return false;
  a.push(now);
  return true;
}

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
           lang: LANGS.indexOf(lang) >= 0 ? lang : "", ts: first, edited: old ? now : 0,
           agree: input.agree === AGREE_NOW ? AGREE_NOW : 1 };
}
// しまってあるものを、返す形にする（知らない項目は、落とす）
function tidy(o) {
  if (!o || typeof o !== "object" || !uidOk(o.uid)) return null;
  return { uid: o.uid, name: clean(o.name, MAX.name), nat: clean(o.nat, MAX.nat), where: String(o.where || ""), jp: String(o.jp || ""), start: String(o.start || ""),
           area: clean(o.area, MAX.area), msg: clean(o.msg, MAX.msg), contact: clean(o.contact, MAX.contact), lang: String(o.lang || ""),
           ts: Number(o.ts) || 0, edited: Number(o.edited) || 0, agree: Number(o.agree) === AGREE_NOW ? AGREE_NOW : 1 };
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
        if (!allow("L", LIMITS.allLists, Date.now())) return send(res, 429, { error: "wait" });
        const r = await blob.list({ prefix: PREFIX, limit: 1000 });
        const all = (r.blobs || []).filter(function (b) { return PATH_RE.test(b.pathname); })
          .sort(function (a, b) { return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(); });
        const skip = Math.max(0, Math.min(100000, parseInt(q.get("skip") || "0", 10) || 0));
        const part = all.slice(skip, skip + LIST_MAX);
        if (!r.hasMore) {   // もう無い応募（取り消されたもの）は、おぼえているぶんも、捨てる
          const live = new Set(all.map(function (b) { return b.pathname; }));
          Array.from(recMemo.keys()).forEach(function (k) { if (!live.has(k)) recMemo.delete(k); });
        }
        const items = (await Promise.all(part.map(async function (b) {
          const ver = new Date(b.uploadedAt).getTime() + "|" + b.size + "|" + (b.etag || "");
          const hit = recMemo.get(b.pathname);
          if (hit && hit.ver === ver) return hit.rec;        // 中身が変わっていないものは、読み直さない
          const rec = await readPath(b.pathname);
          if (recMemo.size >= 500) recMemo.clear();
          recMemo.set(b.pathname, { ver: ver, rec: rec });
          return rec;
        }))).filter(Boolean);
        return send(res, 200, { total: all.length, more: !!r.hasMore || skip + LIST_MAX < all.length, items: items });
      }
      if (method === "DELETE" && q.has("uid")) {
        const uid = String(q.get("uid") || "");
        if (!uidOk(uid)) return send(res, 400, { error: "uid" });
        await blob.del(pathOf(uid));
        recMemo.delete(pathOf(uid));
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "query" });
    }

    // 3. 自分の応募
    const mine = pathOf(who.uid);
    if (method === "GET") {
      const t = Date.now();
      if (!allow("r:" + who.uid, LIMITS.uidReads, t) || !allow("R", LIMITS.allReads, t)) return send(res, 429, { error: "wait" });
      return send(res, 200, { item: await readPath(mine) });
    }
    if (method === "DELETE") {   // 回数は、数えない（アカウントの削除でも使う。消すのは、枠を使わない）
      await blob.del(mine);
      recMemo.delete(mine);
      return send(res, 200, { ok: true });
    }
    // POST: 送る・直す
    const input = await readBody(req);
    if (!input) return send(res, 400, { error: "body" });
    const now = Date.now();
    if (!makeRecord(input, who.uid, null, now)) return send(res, 400, { error: "fields" });   // おかしな内容は、入れ物を見る前に、断る
    if (!allow("s:" + who.uid, LIMITS.uidSaves, now) || !allow("S", LIMITS.allSaves, now)) return send(res, 429, { error: "wait" });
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
// 試験用（数えたもの・おぼえたものを、空にする）
module.exports._test = { reset: function () { marks.clear(); recMemo.clear(); }, LIMITS: LIMITS, LIST_MAX: LIST_MAX };
