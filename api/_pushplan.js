// 「お祈りの時間の通知」の、予約の形を、確かめる部品。api/push.js（登録）と api/push-run.js（時間に送る）が使う。
// ファイル名が「_」で始まるので、これ自体は、入口（URL）にならない。
//
// 予約（Vercel の Queue に入れるもの）の形:
//   { v:1, s:{ endpoint, p256dh, auth }, q:[[分, 番号]…], x:{ t:[お祈りごとの題 5つ], b:本文, p:[前ぶれの題 5つ], f:金曜日の題, g:金曜日の本文 } }（p・f・g は、使う人だけ）
//   - 「分」は、1970年からの分（UTC）。番号は 0〜4（ファジュル・ズフル・アスル・マグリブ・イシャー）・5〜9（その前ぶれ。2027-01-02）・10（金曜日の知らせ）
//   - q の先頭が、つぎに送るもの。送ったら、先頭を外して、残りを、つぎの時間に、また予約する
//   ためしの通知は { v:1, s, test:1, x:{ t:題, b:本文 } }
// 場所（緯度・経度）・名前・ログインの情報は、入れない。

const crypto = require("crypto");
const { cleanSub } = require("./_webpush");

const TOPIC = "adhan";
const TIMES_IN_MAX = 400;          // 送られてくる時刻の数（これより多いものは、断る）
const TIMES_MAX = 340;             // しまう時刻の数（30日 ×（5回＋前ぶれ5回）＋ 金曜日 ＋ 少し）
const K_MAX = 10;
const AHEAD_MAX_MIN = 32 * 1440;   // 32日より先の時刻は、受け取らない
const GAP_MAX_MIN = 2 * 1440;      // となりの時刻の間が、2日より空いていたら、断る（1回の予約を、長く寝かせない）
const TITLE_MAX = 80, BODY_MAX = 140;
const LATE_MAX_MS = 20 * 60000;    // 時間から20分すぎたら、その回は、もう送らない
const WEEK_SEC = 7 * 86400;

function clean(v, max) {
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, max);
}

// 時刻の一覧を、きれいにする。すぎた時刻は、落とす。おかしければ null
function cleanTimes(times, nowMs) {
  if (!Array.isArray(times) || times.length < 1 || times.length > TIMES_IN_MAX) return null;
  const nowMin = nowMs / 60000;
  const out = [];
  let prev = -Infinity;
  for (let i = 0; i < times.length; i++) {
    const e = times[i];
    if (!Array.isArray(e) || e.length !== 2) return null;
    const t = e[0], k = e[1];
    if (!Number.isInteger(t) || !Number.isInteger(k) || k < 0 || k > K_MAX) return null;
    if (t <= prev) return null;                       // 時刻は、早い順で、同じものなし
    prev = t;
    if (t > nowMin + AHEAD_MAX_MIN) return null;
    if (t * 60000 <= nowMs + 5000) continue;          // すぎた時刻
    if (out.length ? (t - out[out.length - 1][0] > GAP_MAX_MIN) : (t - nowMin > GAP_MAX_MIN)) return null;
    out.push([t, k]);
    if (out.length > TIMES_MAX) return null;
  }
  return out.length ? out : null;
}
function cleanTexts(x) {
  if (!x || typeof x !== "object" || !Array.isArray(x.t) || x.t.length !== 5) return null;
  const t = x.t.map(function (s) { return clean(s, TITLE_MAX); });
  if (t.some(function (s) { return !s; })) return null;
  const o = { t: t, b: clean(x.b, BODY_MAX) };
  if (Array.isArray(x.p) && x.p.length === 5) {
    const p = x.p.map(function (s) { return clean(s, TITLE_MAX); });
    if (p.every(function (s) { return !!s; })) o.p = p;
  }
  const f = clean(x.f, TITLE_MAX);
  if (f) { o.f = f; o.g = clean(x.g, BODY_MAX); }
  return o;
}
// 番号に合う、題と本文。言葉がない番号（前ぶれ・金曜日の言葉を、送ってきていない）は null
function textOf(x, k) {
  if (k <= 4) return { t: x.t[k], b: x.b };
  if (k <= 9) return x.p ? { t: x.p[k - 5], b: "" } : null;
  return x.f ? { t: x.f, b: x.g || "" } : null;
}
function cleanTestTexts(x) {
  if (!x || typeof x !== "object") return null;
  const t = clean(x.t, TITLE_MAX);
  return t ? { t: t, b: clean(x.b, BODY_MAX) } : null;
}

// アプリから送られてきた「登録」を、予約の形にする。おかしければ null
function planFromInput(input, nowMs) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const s = cleanSub(input.sub), q = cleanTimes(input.times, nowMs), x = cleanTexts(input.texts);
  if (q && x && q.some(function (e) { return !textOf(x, e[1]); })) return null;
  return (s && q && x) ? { v: 1, s: s, q: q, x: x } : null;
}
function testFromInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const s = cleanSub(input.sub), x = cleanTestTexts(input.texts);
  return (s && x) ? { v: 1, s: s, test: 1, x: x } : null;
}
// Queue から届いた予約を、もう一度、確かめる（すぎた時刻は、落とさない。先頭は、いま送るもの）
function cleanMsg(m) {
  if (!m || typeof m !== "object" || m.v !== 1) return null;
  const s = cleanSub(m.s);
  if (!s) return null;
  if (m.test) { const tx = cleanTestTexts(m.x); return tx ? { v: 1, s: s, test: 1, x: tx } : null; }
  const x = cleanTexts(m.x);
  if (!x || !Array.isArray(m.q) || m.q.length < 1 || m.q.length > TIMES_MAX) return null;
  let prev = -Infinity;
  for (const e of m.q) {
    if (!Array.isArray(e) || e.length !== 2 || !Number.isInteger(e[0]) || !Number.isInteger(e[1]) || e[1] < 0 || e[1] > K_MAX || e[0] <= prev) return null;
    prev = e[0];
  }
  return { v: 1, s: s, q: m.q.map(function (e) { return [e[0], e[1]]; }), x: x };
}

function endpointMark(endpoint) { return crypto.createHash("sha256").update(String(endpoint)).digest("hex").slice(0, 40); }

// 予約を、Queue に入れる。dueMs の時刻に、届く。同じ宛先・同じ時刻の予約は、1つにまとまる（二重に鳴らさない）
async function enqueue(queue, msg, dueMs, nowMs, mark) {
  const delay = Math.max(0, Math.min(WEEK_SEC - 7200, Math.ceil((dueMs - nowMs) / 1000)));
  await queue.send(TOPIC, msg, {
    delaySeconds: delay,
    retentionSeconds: Math.min(WEEK_SEC, Math.max(3600, delay + 7200)),
    idempotencyKey: endpointMark(msg.s.endpoint) + ":" + (mark || Math.round(dueMs / 60000))
  });
  return delay;
}

module.exports = { TOPIC: TOPIC, LATE_MAX_MS: LATE_MAX_MS, TIMES_MAX: TIMES_MAX, planFromInput: planFromInput, testFromInput: testFromInput,
  cleanMsg: cleanMsg, cleanTimes: cleanTimes, cleanTexts: cleanTexts, textOf: textOf, enqueue: enqueue, endpointMark: endpointMark, clean: clean };
