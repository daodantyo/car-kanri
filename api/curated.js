// 「求人」と「賃貸物件」を、ログインした人が入れる入口（Vercel の関数）。
// 入れたものは、運営（管理者）が確かめて「出す」と押すまで、外には出ない。
//
// しまう場所（Vercel Blob の「private（鍵つき）」の入れ物）:
//   curated/pending/<利用者の番号>.json  入れたままの投稿（1人、最大5件）。見られるのは、本人と、管理者だけ
//   curated/approved.json                出すと決めたもの。入れた人の番号（by）も、いっしょにしまう（本人が、あとで消せるように）。
//                                        入れ物は鍵つき。だれでも読める一覧（GET）には、by を出さない
//
// できること:
//   GET    /api/curated                    だれでも: 出しているもの（1〜2分、おぼえる）
//   GET    /api/curated?mine=1             ログインした人: 自分の投稿（確かめ待ちと、出ているもの。出ているものは live: true）
//   POST   /api/curated                    ログインした人: 投稿する（body: { kind: "jobs" | "rent", … }）
//   DELETE /api/curated?sid=…              ログインした人: 自分の投稿を、取り消す（出ているものも）
//   DELETE /api/curated?all=1              ログインした人: 自分の投稿を、ぜんぶ消す（アカウントを消すとき）
//   GET    /api/curated?pending=1&skip=…   管理者だけ: 確かめ待ちの投稿を、見る（10人ずつ）
//   POST   /api/curated?approve=1          管理者だけ: 1件を「出す」（body: { uid, sid }）
//   POST   /api/curated?reject=1           管理者だけ: 1件を、出さずに消す（body: { uid, sid }）
//   DELETE /api/curated?approved=…         管理者だけ: 出している1件を、取り下げる
//
// 管理者 = _admin.js のメールアドレス（メールの確認がすんでいる人）。index.html の ADMIN_EMAILS と同じにする。
// 記録（ログ）には、投稿の中身を、書かない。
//
// 使いすぎを、おさえる（Vercel Blob の無料の枠。こえると、その月は止まる）:
//   - 1人が、1時間に、投稿できる回数を、かぎる（こえたら 429）。取り消しは、数えない。
//   - 出しているものは、サーバーの1台で、1分おぼえる。外からの読みは、1〜2分のあいだ、CDN にためる。

const blob = require("@vercel/blob");
const crypto = require("crypto");
const { verifyIdToken } = require("./_fbauth");
const ADMIN_EMAILS = require("./_admin");

const KINDS = ["jobs", "rent"];
const PERKS = ["prayer", "hijab", "ramadan", "foreign", "muslim"];   // index.html の CUR_PERKS と同じ
// index.html の CUR_FORM_MAX・CUR_FORM_MIN と、同じにする
const MAX = { title: 60, company: 60, place: 80, work: 300, rent: 60, note: 300, msg: 300, url: 200, tel: 16 };
const MIN = { title: 2, place: 2, work: 2, rent: 2 };
const BODY_MAX = 8192;
const PENDING_PER_USER = 5;
const APPROVED_MAX = 200;
const LIST_MAX = 10;                 // 管理者の一覧は、10人ずつ
const PENDING_DIR = "curated/pending/";
const PENDING_RE = /^curated\/pending\/[A-Za-z0-9_-]{1,128}\.json$/;
const APPROVED_PATH = "curated/approved.json";
const SID_RE = /^[a-f0-9]{16}$/;
const URL_RE = /^https:\/\/[^\s<>"'`\\]+\.[^\s<>"'`\\]+$/;
const TEL_RE = /^\+?\d{8,15}$/;
const MEMO_MS = 60 * 1000;
const HOUR_MS = 3600 * 1000;
const LIMITS = { submit: 5, allSubmit: 60, mine: 60, adminRead: 120, adminWrite: 300 };   // 1時間あたり（このサーバー1台で）
const PUBLIC_CACHE = "public, max-age=0, s-maxage=120, stale-while-revalidate=300";
const marks = new Map();   // 数えたもの → [使った時刻…]
let approvedMemo = null;   // { at, items }（1分おぼえる）

// 1時間に max 回まで。使えるなら、1回ぶん数えて true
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
// index.html の msqClean と同じ（見えない文字・改行を空白にして、前後をつめ、長さを切る）
function clean(v, max) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u001f\u007f-\u009f​‎‏‪-‮⁦-⁩﻿]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, max);
}
function uidOk(uid) { return typeof uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(uid); }
function newSid() { return crypto.randomBytes(8).toString("hex"); }
function jstMonth(now) { return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 7); }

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

// 送られてきた投稿を、きれいにして、しまう形にする。足りない・おかしいときは null
function makeItem(input, kind) {
  if (!input || typeof input !== "object" || Array.isArray(input) || KINDS.indexOf(kind) < 0) return null;
  const title = clean(input.title, MAX.title), place = clean(input.place, MAX.place);
  const url = clean(input.url, MAX.url);
  const tel = String(input.tel == null ? "" : input.tel).replace(/[^0-9+]/g, "").slice(0, MAX.tel);
  if (title.length < MIN.title || place.length < MIN.place) return null;
  if (url && !URL_RE.test(url)) return null;                 // ホームページは、https:// で始まるものだけ
  if (tel && !TEL_RE.test(tel)) return null;                 // 電話は、数字（と、先頭の +）だけ
  if (!url && !tel) return null;                             // 連絡先は、電話かホームページのどちらか、いる
  const perks = Array.isArray(input.perks) ? input.perks.filter(function (p) { return PERKS.indexOf(p) >= 0; }) : [];
  const item = { kind: kind, title: title, place: place, url: url, tel: tel,
                 perks: Array.from(new Set(perks)), msg: clean(input.msg, MAX.msg) };
  if (kind === "jobs") {
    item.company = clean(input.company, MAX.company);
    item.work = clean(input.work, MAX.work);
    if (item.work.length < MIN.work) return null;
    item.note = "";
  } else {
    item.rent = clean(input.rent, MAX.rent);
    if (item.rent.length < MIN.rent) return null;
    item.note = clean(input.note, MAX.note);
  }
  return item;
}
// 出してよい形だけを取り出す（知らない項目は、落とす）。msg と、入れた人の番号は、入れない
function pick(o) {
  const out = { kind: String(o.kind || ""), title: clean(o.title, MAX.title), place: clean(o.place, MAX.place),
                url: clean(o.url, MAX.url), tel: String(o.tel || "").slice(0, MAX.tel),
                perks: Array.isArray(o.perks) ? o.perks.filter(function (p) { return PERKS.indexOf(p) >= 0; }) : [],
                note: clean(o.note, MAX.note) };
  if (out.kind === "jobs") { out.company = clean(o.company, MAX.company); out.work = clean(o.work, MAX.work); }
  else { out.rent = clean(o.rent, MAX.rent); }
  return out;
}

async function readJson(pathname) {
  const r = await blob.get(pathname, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  try { return JSON.parse(await new Response(r.stream).text()); } catch (e) { return null; }
}
async function writeJson(pathname, obj) {
  await blob.put(pathname, JSON.stringify(obj), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json; charset=utf-8" });
}
async function readPending(uid) {
  const o = await readJson(PENDING_DIR + uid + ".json");
  return o && Array.isArray(o.items) ? o.items : [];
}
async function writePending(uid, items) {
  const p = PENDING_DIR + uid + ".json";
  if (!items.length) { await blob.del(p); return; }
  await writeJson(p, { v: 1, items: items });
}
async function readApproved(now, fresh) {   // fresh: 書きかえる前は、おぼえたものを使わず、読み直す（ほかのサーバーの分を、消さないため）
  if (!fresh && approvedMemo && now - approvedMemo.at < MEMO_MS) return approvedMemo.items;
  const o = await readJson(APPROVED_PATH);
  const items = o && Array.isArray(o.items) ? o.items : [];
  approvedMemo = { at: now, items: items };
  return items;
}
async function writeApproved(items) { await writeJson(APPROVED_PATH, { v: 1, items: items }); approvedMemo = null; }
function publicView(it) { const o = Object.assign({}, it); delete o.by; return o; }   // だれでも読める形（入れた人の番号は、出さない）
function mineView(rec) {   // 自分の投稿を、見せる形（自分の番号は、見せない）
  return Object.assign(pick(rec), { sid: rec.sid, msg: clean(rec.msg, MAX.msg), ts: Number(rec.ts) || 0 });
}

module.exports = async function (req, res) {
  try {
    const method = req.method;
    if (method !== "GET" && method !== "POST" && method !== "DELETE") {
      res.setHeader("Allow", "GET, POST, DELETE");
      return send(res, 405, { error: "method" });
    }
    const q = new URL(String(req.url || "/"), "http://local").searchParams;
    const now = Date.now();

    // 1. だれでも読める一覧（ログインは、いらない）
    if (method === "GET" && !q.has("mine") && !q.has("pending")) {
      const items = await readApproved(now);
      const out = { jobs: [], rent: [] };
      items.forEach(function (it) { if (it && out[it.kind]) out[it.kind].push(publicView(it)); });
      return send(res, 200, out, PUBLIC_CACHE);
    }

    // 2. ログインの証明を、確かめる
    const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || ""));
    const who = m ? await verifyIdToken(m[1]) : null;
    if (!who || !uidOk(who.uid)) return send(res, 401, { error: "login" });
    const admin = who.emailVerified === true && !!who.email && ADMIN_EMAILS.indexOf(who.email) >= 0;

    // 3. 管理者だけの入口
    if (q.has("pending") || q.has("approve") || q.has("reject") || q.has("approved")) {
      if (!admin) return send(res, 403, { error: "admin" });
      if (method === "GET" && q.has("pending")) {
        if (!allow("adminRead", LIMITS.adminRead, now)) return send(res, 429, { error: "wait" });
        const r = await blob.list({ prefix: PENDING_DIR, limit: 1000 });
        const files = (r.blobs || []).filter(function (b) { return PENDING_RE.test(b.pathname); })
          .sort(function (a, b) { return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(); });
        const skip = Math.max(0, Math.min(100000, parseInt(q.get("skip") || "0", 10) || 0));
        const part = files.slice(skip, skip + LIST_MAX);
        const items = [];
        for (const b of part) {
          const uid = b.pathname.slice(PENDING_DIR.length, -".json".length);
          const list = await readPending(uid);
          list.forEach(function (x) { items.push(Object.assign(mineView(x), { uid: uid })); });
        }
        return send(res, 200, { total: files.length, more: skip + LIST_MAX < files.length, items: items });
      }
      if (method === "POST" && (q.has("approve") || q.has("reject"))) {
        const body = await readBody(req);
        const uid = body && String(body.uid || ""), sid = body && String(body.sid || "");
        if (!uidOk(uid) || !SID_RE.test(sid)) return send(res, 400, { error: "body" });
        if (!allow("adminWrite", LIMITS.adminWrite, now)) return send(res, 429, { error: "wait" });
        const pend = await readPending(uid);
        const found = pend.find(function (x) { return x && x.sid === sid; });
        if (!found) return send(res, 404, { error: "gone" });
        if (q.has("approve")) {
          const approved = await readApproved(now, true);
          if (approved.length >= APPROVED_MAX) return send(res, 409, { error: "full" });
          const rec = Object.assign(pick(found), { sid: sid, checked: jstMonth(now), ts: now, by: uid });
          await writeApproved(approved.concat([rec]));
        }
        await writePending(uid, pend.filter(function (x) { return x.sid !== sid; }));
        return send(res, 200, { ok: true });
      }
      if (method === "DELETE" && q.has("approved")) {
        const sid = String(q.get("approved") || "");
        if (!SID_RE.test(sid)) return send(res, 400, { error: "query" });
        const approved = await readApproved(now, true);
        const left = approved.filter(function (x) { return x && x.sid !== sid; });
        if (left.length === approved.length) return send(res, 404, { error: "gone" });
        await writeApproved(left);
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: "query" });
    }

    // 4. 自分の投稿
    if (method === "GET" && q.has("mine")) {
      if (!allow("mine:" + who.uid, LIMITS.mine, now)) return send(res, 429, { error: "wait" });
      const pend = await readPending(who.uid);
      const live = (await readApproved(now)).filter(function (x) { return x && x.by === who.uid; });
      return send(res, 200, { items: pend.map(mineView).concat(live.map(function (x) { return Object.assign(mineView(x), { live: true }); })) });
    }
    if (method === "DELETE") {   // 取り消しは、数えない
      const sid = String(q.get("sid") || ""), all = q.has("all");
      if (!all && !SID_RE.test(sid)) return send(res, 400, { error: "query" });
      const mineOut = function (x) { return x && (all || x.sid === sid); };
      const pend = await readPending(who.uid), left = pend.filter(function (x) { return !mineOut(x); });
      if (left.length !== pend.length) await writePending(who.uid, left);
      const appr = await readApproved(now, true), keep = appr.filter(function (x) { return !(x && x.by === who.uid && mineOut(x)); });
      if (keep.length !== appr.length) await writeApproved(keep);
      const n = pend.length - left.length + appr.length - keep.length;
      return (n || all) ? send(res, 200, { ok: true, n: n }) : send(res, 404, { error: "gone" });
    }
    // POST: 投稿する
    const input = await readBody(req);
    if (!input) return send(res, 400, { error: "body" });
    const item = makeItem(input, String(input.kind || ""));
    if (!item) return send(res, 400, { error: "fields" });   // おかしな内容は、入れ物を見る前に、断る
    if (!allow("submit:" + who.uid, LIMITS.submit, now) || !allow("allSubmit", LIMITS.allSubmit, now)) return send(res, 429, { error: "wait" });
    const pend = await readPending(who.uid);
    if (pend.length >= PENDING_PER_USER) return send(res, 409, { error: "full" });
    const rec = Object.assign(item, { sid: newSid(), ts: now });
    await writePending(who.uid, pend.concat([rec]));
    return send(res, 200, { ok: true, item: mineView(rec) });
  } catch (e) {
    console.error("curated: " + String((e && e.name) || "error"));   // 中身は、書かない
    return send(res, 503, { error: "storage" });
  }
};
// 試験用（数えたもの・おぼえたものを、空にする）
module.exports._test = { reset: function () { marks.clear(); approvedMemo = null; }, LIMITS: LIMITS, PENDING_PER_USER: PENDING_PER_USER, APPROVED_MAX: APPROVED_MAX };
