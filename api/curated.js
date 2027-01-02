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
//   POST   /api/curated?verify=1          管理者だけ: 出している1件に「運営が、法人番号（求人）・免許番号（賃貸）を確かめた」の印を付ける・外す（body: { sid, on }）
//
// 2027-01 に足した項目（どれも、なくてもよい。前の投稿は、そのまま読める）:
//   求人: pref（都道府県）・emp（雇用の形）・jp（いる日本語のレベル）・payType / payMin / payMax（給与）・corp（法人番号 13けた）
//   賃貸: pref・rentYen（月の家賃）・initYen（初期費用のめやす）・layout（間取り）・st / stMin（駅と、歩く分）・mosqueKm / halalKm（投稿した人の申告）
//         poster（不動産会社・大家さん本人・そのほか）・lic（宅地建物取引業の免許番号。不動産会社は、かならず）
//   vf: 運営が、法人番号・免許番号を、国の検索で確かめた月（YYYY-MM）。投稿した人は、付けられない
//
// このアプリは、仕事の紹介（あっせん）も、部屋の仲介も、しない。求職者の情報も、集めない（応募フォームは、ない。連絡は、会社に直接）。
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
const PERKS = ["prayer", "hijab", "ramadan", "foreign", "muslim"];   // index.html の CUR_PERKS と同じ（求人・賃貸の両方）
// 2027-01 に足した印（work/app.js の PERKS と、同じにする）
const PERKS_MORE = { jobs: ["nonexp", "dorm", "meal", "visa", "student"], rent: ["noguar", "nodeposit", "furnished", "family", "student", "multi"] };
function perksOf(kind) { return PERKS.concat(PERKS_MORE[kind] || []); }
const OPTS = { emp: ["full", "part", "contract", "other"], jp: ["none", "n5", "n4", "n3", "n2", "n1"], payType: ["hour", "day", "month", "year"], poster: ["agent", "owner", "other"] };
const PREFS = ["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];   // index.html の PREF_EN と同じ
const PAY_MAX = 100000000, RENT_MAX = 10000000, WALK_MAX = 120, KM_MAX = 99.9;
const LIC_RE = /[（(]\s*\d{1,2}\s*[)）]\s*第?\s*\d{1,7}\s*号/;   // 宅地建物取引業の免許番号の形（例: 東京都知事（3）第12345号）
// index.html の CUR_FORM_MAX・CUR_FORM_MIN と、同じにする
const MAX = { title: 60, company: 60, place: 80, work: 300, rent: 60, note: 300, msg: 300, url: 200, tel: 16, layout: 20, st: 40, lic: 50 };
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

// 法人番号（13けた）の、検査用の数字を確かめる。先頭の1けた ＝ 9 −（のこり12けたを、右から 1・2・1・2… を掛けて足したものを、9で割った余り）
function corpOk(v) {
  const s = String(v || "");
  if (!/^[1-9]\d{12}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(s[12 - i]) * (i % 2 === 0 ? 1 : 2);
  return 9 - (sum % 9) === Number(s[0]);
}
// 数（整数）。空は null、おかしい・はんいの外は undefined
function intIn(v, min, max) {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : (/^\d{1,12}$/.test(String(v).trim()) ? Number(String(v).trim()) : NaN);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}
// 数（小数1けたまで）。空は null、おかしい・はんいの外は undefined
function numIn(v, max) {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : (/^\d{1,3}(\.\d)?$/.test(String(v).trim()) ? Number(String(v).trim()) : NaN);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : undefined;
}
function optIn(v, list) { const s = String(v == null ? "" : v); return s === "" ? "" : (list.indexOf(s) >= 0 ? s : undefined); }
// 2027-01 に足した項目を、読む。strict: 送られてきたとき（おかしいものが1つでもあれば null）。strict でないとき（しまってあるものを出すとき）は、おかしい項目だけ落とす
function extraOf(o, kind, strict) {
  const out = {}; let bad = false;
  const put = function (k, v) { if (v === undefined) { bad = true; return; } if (v !== null && v !== "") out[k] = v; };
  put("pref", optIn(o.pref, PREFS));
  if (kind === "jobs") {
    put("emp", optIn(o.emp, OPTS.emp)); put("jp", optIn(o.jp, OPTS.jp));
    const pt = optIn(o.payType, OPTS.payType), lo = intIn(o.payMin, 1, PAY_MAX), hi = intIn(o.payMax, 1, PAY_MAX);
    if (pt === undefined || lo === undefined || hi === undefined) bad = true;
    else if (pt) {   // 給与は、種類と、下の金額の、2つがそろったときだけ
      if (lo === null || (hi !== null && hi < lo)) bad = true;
      else { out.payType = pt; out.payMin = lo; if (hi !== null && hi > lo) out.payMax = hi; }
    } else if (lo !== null || hi !== null) bad = true;
    const corp = String(o.corp == null ? "" : o.corp).replace(/[\s-]/g, "");
    if (corp) { if (corpOk(corp)) out.corp = corp; else bad = true; }
  } else if (kind === "rent") {
    put("rentYen", intIn(o.rentYen, 1, RENT_MAX)); put("initYen", intIn(o.initYen, 0, RENT_MAX * 10));
    const layout = clean(o.layout, MAX.layout), st = clean(o.st, MAX.st);
    if (layout) out.layout = layout;
    if (st) out.st = st;
    put("stMin", intIn(o.stMin, 0, WALK_MAX)); put("mosqueKm", numIn(o.mosqueKm, KM_MAX)); put("halalKm", numIn(o.halalKm, KM_MAX));
    const poster = optIn(o.poster, OPTS.poster), lic = clean(o.lic, MAX.lic);
    if (poster === undefined) bad = true; else if (poster) out.poster = poster;
    if (lic) { if (LIC_RE.test(lic)) out.lic = lic; else bad = true; }
    if (poster === "agent" && !out.lic) bad = true;   // 不動産会社は、免許番号が、かならず いる
  }
  return (bad && strict) ? null : out;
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
  const okPerks = perksOf(kind);
  const perks = Array.isArray(input.perks) ? input.perks.filter(function (p) { return okPerks.indexOf(p) >= 0; }) : [];
  const extra = extraOf(input, kind, true);
  if (!extra) return null;                                   // 2027-01 に足した項目に、おかしいものがある
  const item = Object.assign({ kind: kind, title: title, place: place, url: url, tel: tel,
                 perks: Array.from(new Set(perks)), msg: clean(input.msg, MAX.msg) }, extra);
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
  const kind = String(o.kind || ""), okPerks = perksOf(kind);
  const out = Object.assign({ kind: kind, title: clean(o.title, MAX.title), place: clean(o.place, MAX.place),
                url: clean(o.url, MAX.url), tel: String(o.tel || "").slice(0, MAX.tel),
                perks: Array.isArray(o.perks) ? o.perks.filter(function (p) { return okPerks.indexOf(p) >= 0; }) : [],
                note: clean(o.note, MAX.note) }, extraOf(o, kind, false));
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
    if (q.has("pending") || q.has("approve") || q.has("reject") || q.has("approved") || q.has("verify")) {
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
          if (body.vf === true && (rec.corp || rec.lic)) rec.vf = jstMonth(now);   // 運営が、法人番号・免許番号を、国の検索で確かめた
          await writeApproved(approved.concat([rec]));
        }
        await writePending(uid, pend.filter(function (x) { return x.sid !== sid; }));
        return send(res, 200, { ok: true });
      }
      if (method === "POST" && q.has("verify")) {   // 出している1件に、確かめの印を付ける・外す
        const body = await readBody(req);
        const sid = body && String(body.sid || "");
        if (!SID_RE.test(sid) || typeof body.on !== "boolean") return send(res, 400, { error: "body" });
        if (!allow("adminWrite", LIMITS.adminWrite, now)) return send(res, 429, { error: "wait" });
        const approved = await readApproved(now, true);
        const rec = approved.find(function (x) { return x && x.sid === sid; });
        if (!rec) return send(res, 404, { error: "gone" });
        if (body.on && !(rec.corp || rec.lic)) return send(res, 400, { error: "nonumber" });   // 番号のない投稿には、付けられない
        if (body.on) rec.vf = jstMonth(now); else delete rec.vf;
        await writeApproved(approved);
        return send(res, 200, { ok: true, vf: rec.vf || "" });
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
module.exports._test = { reset: function () { marks.clear(); approvedMemo = null; }, LIMITS: LIMITS, PENDING_PER_USER: PENDING_PER_USER, APPROVED_MAX: APPROVED_MAX,
  makeItem: makeItem, pick: pick, extraOf: extraOf, corpOk: corpOk, perksOf: perksOf, PREFS: PREFS, OPTS: OPTS, LIC_RE: LIC_RE };
