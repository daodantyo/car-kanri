// 「お祈りの時間の通知」の入口。アプリを閉じていても、お祈りの時間に、スマホへ通知を出すためのもの。
//
//   GET  /api/push?op=key                         … サーバーの公開鍵（ブラウザが、通知の宛先を作るときに使う）
//   POST /api/push  { op:"set",  sub, times, texts } … 登録。お祈りの時刻（30日ぶん）を受け取って、最初の1回を予約する
//   POST /api/push  { op:"test", sub, texts }        … ためしの通知を、20秒後に送る
//
// しくみ: 時刻になると、Vercel の Queue が api/push-run.js を呼ぶ。そこで通知を送り、つぎの時刻を、また予約する。
// サーバーに置くもの: 通知の宛先（スマホごとの長い文字）・お祈りの時刻・通知に出す言葉。予約の中にだけ入っていて、
//   送り終わったら消える。場所（緯度・経度）・名前・ログインの情報は、受け取らない。
// 止め方: アプリで OFF にすると、ブラウザが宛先を取り消す。つぎに送ろうとしたとき、通知サービスが「もう無い」と答えるので、予約は、そこで終わる。
// ログインしていない人も使う（お祈りの時間は、ログインなしで見られるため）ので、ログインの確かめは、しない。
//   そのかわり、宛先は、知っている通知サービスのものだけ・大きさと回数に上限、にしている。

const crypto = require("crypto");
const blob = require("@vercel/blob");
const { QueueClient } = require("@vercel/queue");
const W = require("./_webpush");
const P = require("./_pushplan");

const BODY_MAX = 12 * 1024;
const TEST_DELAY_SEC = 20;
const HOUR_MS = 3600 * 1000;
// 1時間あたりの上限（このサーバー1台で）。ふつうの使い方では、当たらない
const LIMITS = { ipSets: 20, ipTests: 6, subSets: 10, subTests: 6, allSets: 600, allTests: 120 };
const marks = new Map();
let queueMemo = null;
function queueOf() { if (!queueMemo) queueMemo = new QueueClient(); return queueMemo; }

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
function ipOf(req) {
  const h = req.headers || {};
  return String(h["x-real-ip"] || String(h["x-forwarded-for"] || "").split(",")[0] || "").trim().slice(0, 60) || "?";
}
// ほかのサイトのページから、この入口を呼ばせない（ブラウザが付ける Origin が、このアプリのアドレスと同じか）
function sameOrigin(req) {
  const o = (req.headers || {}).origin;
  if (!o) return true;                       // ブラウザ以外（試験など）は、付けない
  try { return new URL(String(o)).host === String(req.headers.host || ""); } catch (e) { return false; }
}

module.exports = async function (req, res) {
  const now = Date.now();
  try {
    if (req.method === "GET") {
      const op = String((req.query && req.query.op) || "");
      if (op !== "key") return send(res, 400, { error: "bad_request" });
      const keys = await W.loadKeys(blob);
      return send(res, 200, { key: keys.pub }, "public, max-age=3600");
    }
    if (req.method !== "POST") { res.setHeader("Allow", "GET, POST"); return send(res, 405, { error: "method" }); }
    if (!sameOrigin(req)) return send(res, 403, { error: "origin" });
    const body = await readBody(req);
    if (!body || typeof body !== "object" || Array.isArray(body)) return send(res, 400, { error: "bad_request" });
    const ip = ipOf(req);

    if (body.op === "test") {
      const msg = P.testFromInput(body);
      if (!msg) return send(res, 400, { error: "bad_request" });
      const mark = P.endpointMark(msg.s.endpoint);
      if (!allow("T", LIMITS.allTests, now) || !allow("t:" + ip, LIMITS.ipTests, now) || !allow("ts:" + mark, LIMITS.subTests, now)) return send(res, 429, { error: "busy" });
      await W.loadKeys(blob);                   // 鍵が使えないなら、ここで分かる
      await P.enqueue(queueOf(), msg, now + TEST_DELAY_SEC * 1000, now, "test:" + now + ":" + crypto.randomBytes(4).toString("hex"));   // ためしは、まとめない
      return send(res, 200, { ok: true, wait: TEST_DELAY_SEC });
    }

    if (body.op === "set") {
      const msg = P.planFromInput(body, now);
      if (!msg) return send(res, 400, { error: "bad_request" });
      const mark = P.endpointMark(msg.s.endpoint);
      if (!allow("S", LIMITS.allSets, now) || !allow("s:" + ip, LIMITS.ipSets, now) || !allow("ss:" + mark, LIMITS.subSets, now)) return send(res, 429, { error: "busy" });
      await W.loadKeys(blob);
      await P.enqueue(queueOf(), msg, msg.q[0][0] * 60000, now);
      return send(res, 200, { ok: true, n: msg.q.length, first: msg.q[0][0], last: msg.q[msg.q.length - 1][0] });
    }
    return send(res, 400, { error: "bad_request" });
  } catch (e) {
    console.error("push", e && e.name ? e.name : "error");
    return send(res, 503, { error: "unavailable" });
  }
};
module.exports._test = { reset: function () { marks.clear(); queueMemo = null; }, setQueue: function (q) { queueMemo = q; }, LIMITS: LIMITS, BODY_MAX: BODY_MAX, TEST_DELAY_SEC: TEST_DELAY_SEC };
