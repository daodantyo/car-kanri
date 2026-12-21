// スマホへ「通知」を送る部品（Web Push）。「お祈りの時間の通知」（api/push.js・api/push-run.js）が使う。
// ファイル名が「_」で始まるので、これ自体は、入口（URL）にならない。
//
// やること（公開されている決まりのとおり。RFC 8030・8291・8292）:
//   - 通知の中身を、そのスマホだけが読める形に、暗号にする（aes128gcm）
//   - 「このアプリのサーバーが送った」という印（VAPID）を付ける
//   - 通知サービス（Google・Apple・Mozilla・Microsoft のもの）へ、送る
// サーバーの鍵は、サーバーが自分で作って、非公開の入れ物（Vercel Blob）に置く。人は、見ない。
// 外の部品は、使わない（Node に入っている crypto と fetch だけ）。

const crypto = require("crypto");

const KEY_PATH = "push/vapid-v1.json";   // サーバーの鍵の、置き場所（非公開）
const SUBJECT = "https://car-kanri-sigma.vercel.app";   // 通知サービスに伝える、送り主の連絡先（アプリのアドレス）
const ENDPOINT_MAX = 700;
// 通知を送ってよい相手（通知サービス）。ここにない所へは、送らない（サーバーを、よその所への踏み台にさせない）
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,                         // Chrome・Edge（Android）・Samsung など
  /^[a-z0-9-]+\.push\.services\.mozilla\.com$/,     // Firefox
  /^[a-z0-9-]+\.push\.apple\.com$/,                 // Safari（iPhone・Mac）
  /^[a-z0-9-]+\.notify\.windows\.com$/              // Edge（Windows）
];

function b64u(buf) { return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { return Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64"); }
function isB64u(s, max) { return typeof s === "string" && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s); }

// 通知の宛先（ブラウザが作るもの）が、正しい形か。正しければ { endpoint, p256dh, auth } を返す。だめなら null
function cleanSub(sub) {
  if (!sub || typeof sub !== "object") return null;
  const endpoint = sub.endpoint, keys = sub.keys || {};
  const p256dh = sub.p256dh || keys.p256dh, auth = sub.auth || keys.auth;
  if (typeof endpoint !== "string" || endpoint.length > ENDPOINT_MAX) return null;
  let u;
  try { u = new URL(endpoint); } catch (e) { return null; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  const host = u.hostname.toLowerCase();
  if (!PUSH_HOSTS.some(function (re) { return re.test(host); })) return null;
  if (!isB64u(p256dh, 100) || !isB64u(auth, 40)) return null;
  const pub = unb64u(p256dh), sec = unb64u(auth);
  if (pub.length !== 65 || pub[0] !== 4 || sec.length !== 16) return null;
  return { endpoint: u.href, p256dh: b64u(pub), auth: b64u(sec) };
}

// ---- サーバーの鍵（VAPID）----
function makeKeys() {
  const pair = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = pair.privateKey.export({ format: "jwk" });
  const pub = Buffer.concat([Buffer.from([4]), unb64u(jwk.x), unb64u(jwk.y)]);
  return { pub: b64u(pub), d: jwk.d };
}
function keysOk(k) {
  if (!k || typeof k !== "object" || !isB64u(k.pub, 100) || !isB64u(k.d, 60)) return false;
  const pub = unb64u(k.pub);
  return pub.length === 65 && pub[0] === 4 && unb64u(k.d).length === 32;
}
let keyMemo = null;       // 1回読んだら、このサーバーが動いている間、おぼえておく
async function readKeys(blob) {
  const r = await blob.get(KEY_PATH, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  let k = null;
  try { k = JSON.parse(await new Response(r.stream).text()); } catch (e) { k = null; }
  return keysOk(k) ? k : null;
}
// 鍵を読む。まだなければ、作って、しまう（すでにあるものは、上書きしない）
async function loadKeys(blob) {
  if (keyMemo) return keyMemo;
  let k = await readKeys(blob);
  if (!k) {
    const fresh = makeKeys();
    try {
      await blob.put(KEY_PATH, JSON.stringify(fresh), { access: "private", allowOverwrite: false, addRandomSuffix: false, contentType: "application/json; charset=utf-8" });
      k = fresh;
    } catch (e) {
      k = await readKeys(blob);     // ほかの1台が、先に作っていた
      if (!k) throw e;
    }
  }
  keyMemo = k;
  return k;
}

function privateKeyOf(keys) {
  const pub = unb64u(keys.pub);
  return crypto.createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)), d: keys.d } });
}
const authMemo = new Map();   // 送り先（通知サービス）ごとの印。しばらく、使い回す
function vapidAuth(keys, audience, nowMs) {
  const hit = authMemo.get(audience);
  if (hit && hit.pub === keys.pub && hit.until > nowMs) return hit.value;
  const nowSec = Math.floor(nowMs / 1000);
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const body = b64u(JSON.stringify({ aud: audience, exp: nowSec + 12 * 3600, sub: SUBJECT }));
  const sig = crypto.sign("sha256", Buffer.from(head + "." + body), { key: privateKeyOf(keys), dsaEncoding: "ieee-p1363" });
  const value = "vapid t=" + head + "." + body + "." + b64u(sig) + ", k=" + keys.pub;
  if (authMemo.size > 50) authMemo.clear();
  authMemo.set(audience, { pub: keys.pub, until: nowMs + 3600 * 1000, value: value });
  return value;
}

// ---- 中身を、暗号にする（RFC 8291。aes128gcm）----
// opts は、試験用（asPrivate: 送る側の、1回かぎりの鍵。salt: 16バイト）
function encrypt(p256dh, auth, plain, opts) {
  opts = opts || {};
  const uaPub = unb64u(p256dh), secret = unb64u(auth);
  if (uaPub.length !== 65 || uaPub[0] !== 4 || secret.length !== 16) throw new Error("bad_sub");
  const text = Buffer.from(plain);
  if (text.length > 3000) throw new Error("too_long");
  const ecdh = crypto.createECDH("prime256v1");
  if (opts.asPrivate) ecdh.setPrivateKey(opts.asPrivate); else ecdh.generateKeys();
  const asPub = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPub);
  const salt = opts.salt || crypto.randomBytes(16);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", shared, secret, Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]), 32));
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const c = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const sealed = Buffer.concat([c.update(Buffer.concat([text, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head, 0); head.writeUInt32BE(4096, 16); head[20] = asPub.length;
  return Buffer.concat([head, asPub, sealed]);
}

// 通知を1つ送る。通知サービスの返事の番号（201 など）を返す。つながらなかったら 0
//   sub: cleanSub() を通したもの。payload: 通知の中身（小さな JSON）
//   opts: { keys, ttl（秒。この間に届かなければ、すてる）, fetch・now（試験用）}
async function sendPush(sub, payload, opts) {
  opts = opts || {};
  const now = opts.now || Date.now();
  const origin = new URL(sub.endpoint).origin;
  const body = encrypt(sub.p256dh, sub.auth, Buffer.from(JSON.stringify(payload), "utf8"));
  const ttl = Math.max(0, Math.min(86400, Math.floor(Number(opts.ttl) || 0)));
  try {
    const r = await (opts.fetch || fetch)(sub.endpoint, {
      method: "POST",
      headers: {
        "Authorization": vapidAuth(opts.keys, origin, now),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        "TTL": String(ttl),
        "Urgency": "high"
      },
      body: body,
      redirect: "manual",
      signal: AbortSignal.timeout(8000)
    });
    return Number(r && r.status) || 0;
  } catch (e) { return 0; }
}

module.exports = { cleanSub: cleanSub, loadKeys: loadKeys, sendPush: sendPush, KEY_PATH: KEY_PATH,
  _test: { encrypt: encrypt, vapidAuth: vapidAuth, makeKeys: makeKeys, keysOk: keysOk, b64u: b64u, unb64u: unb64u, reset: function () { keyMemo = null; authMemo.clear(); } } };
