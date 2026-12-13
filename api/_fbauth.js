// Firebase の ID トークン（「この人は、ログインしている」という証明）を、確かめる部品。
// 「留学生の応募」（api/apply.js）が使う。ファイル名が「_」で始まるので、これ自体は、入口（URL）にならない。
//
// 確かめること（Firebase の公式の手順と同じ）:
//   - 署名が、Google の公開鍵で作られたものか（RS256）
//   - このアプリ（プロジェクト）あてのトークンか（aud / iss）
//   - 期限が切れていないか（exp）、未来の時刻で作られていないか（iat / auth_time）
//   - 利用者の番号（sub）が入っているか
// 外の部品は、使わない（Node に入っている crypto と fetch だけ）。

const crypto = require("crypto");

const PROJECT = "shift-app-fa13d";   // index.html の firebaseConfig.projectId と同じ
const CERT_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const SKEW_SEC = 60;                 // 時計のずれを、60秒まで許す
const TOKEN_MAX = 4096;              // これより長いトークンは、見ない
const REFETCH_MIN_MS = 60 * 1000;    // 「知らない鍵の番号」のために、公開鍵を取り直すのは、1分に1回まで（でたらめなトークンを大量に送られても、Google に、何度も取りに行かない）

let certMemo = null;                 // { until, map, at }  Google の公開鍵（しばらく、おぼえておく）

async function loadCerts(force, fetchImpl) {
  const now = Date.now();
  if (!force && certMemo && certMemo.until > now) return certMemo.map;
  const r = await (fetchImpl || fetch)(CERT_URL);
  if (!r.ok) throw new Error("certs");
  const map = await r.json();
  if (!map || typeof map !== "object") throw new Error("certs");
  let keep = 3600;
  const cc = String((r.headers && r.headers.get && r.headers.get("cache-control")) || "");
  const m = /max-age=(\d+)/.exec(cc);
  if (m) keep = Math.max(60, Math.min(24 * 3600, Number(m[1])));
  certMemo = { until: now + keep * 1000, map: map, at: now };
  return map;
}

function b64uToBuf(s) {
  return Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
}
function b64uJson(s) {
  try { const o = JSON.parse(b64uToBuf(s).toString("utf8")); return (o && typeof o === "object") ? o : null; }
  catch (e) { return null; }
}

// 正しければ { uid, email, emailVerified } を返す。だめなら null（理由は、返さない）。
// opts は、試験用（fetch: 公開鍵を取る関数、now: いまの時刻〔ミリ秒〕）。
async function verifyIdToken(token, opts) {
  opts = opts || {};
  if (typeof token !== "string" || !token || token.length > TOKEN_MAX) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const head = b64uJson(parts[0]), body = b64uJson(parts[1]);
  if (!head || !body) return null;
  if (head.alg !== "RS256" || typeof head.kid !== "string" || !head.kid) return null;

  const now = Math.floor((opts.now || Date.now()) / 1000);
  if (body.aud !== PROJECT) return null;
  if (body.iss !== "https://securetoken.google.com/" + PROJECT) return null;
  if (typeof body.exp !== "number" || body.exp <= now) return null;
  if (typeof body.iat !== "number" || body.iat > now + SKEW_SEC) return null;
  if (typeof body.auth_time === "number" && body.auth_time > now + SKEW_SEC) return null;
  if (typeof body.sub !== "string" || !body.sub || body.sub.length > 128) return null;

  let map;
  try {
    map = await loadCerts(false, opts.fetch);
    // 鍵が入れかわった直後かもしれないので、取り直す（ただし、1分に1回まで）
    if (!Object.prototype.hasOwnProperty.call(map, head.kid) && certMemo && Date.now() - certMemo.at >= REFETCH_MIN_MS) map = await loadCerts(true, opts.fetch);
  } catch (e) { return null; }
  if (!Object.prototype.hasOwnProperty.call(map, head.kid)) return null;
  const pem = map[head.kid];
  if (typeof pem !== "string") return null;

  let ok = false;
  try {
    const v = crypto.createVerify("RSA-SHA256");
    v.update(parts[0] + "." + parts[1]);
    ok = v.verify(pem, b64uToBuf(parts[2]));
  } catch (e) { ok = false; }
  if (!ok) return null;

  return {
    uid: body.sub,
    email: (typeof body.email === "string") ? body.email.toLowerCase() : "",
    emailVerified: body.email_verified === true,
  };
}

function resetCerts() { certMemo = null; }   // 試験用

module.exports = { verifyIdToken, resetCerts, PROJECT, CERT_URL };
