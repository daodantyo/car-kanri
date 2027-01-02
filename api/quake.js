// 地震・津波の「気象庁の発表」を、まとめて返す入口（Vercel の関数）。「安全・くらし」のページ（/life/app.js）が使う。（2027-01）
//
// - 出どころ: 気象庁ホームページ。地震 https://www.jma.go.jp/bosai/quake/data/list.json ／ 津波 https://www.jma.go.jp/bosai/tsunami/data/list.json
//   気象庁ホームページのコンテンツは、「公共データ利用規約（第1.0版）」で使える（出典を書く。加工したら、そう書く。国が作ったように見せない）。
//   https://www.jma.go.jp/jma/kishou/info/coment.html
// - 気象業務法: 気象庁のほかは、警報をしてはならない（第23条）。予報の仕事には、許可がいる（第17条）。
//   → ここは、気象庁が発表したものを、うつすだけ。自分で、予想・警報・「安全です」の判断は、作らない。文字（情報の名前・場所の名前）は、気象庁の日本語と英語のまま。
// - していること（加工）: 要るものだけ取り出す／同じ地震の発表（震度速報 → 震源に関する情報 → 震源・震度情報）を、1つにまとめる／新しい順に、数をしぼる。
// - 利用者の場所は、受け取らない。いつも、全国の分を返す（だから、場所は、どこにも送られない）。
// - 「?…」の付いたアドレスは、断る（おぼえた答えを避けて、何度も取りに行かせないため）。
// - 答えは、60秒おぼえる（気象庁の側も、60秒）。気象庁に、つながらないときは、10分前までの答えなら、それを返す（取った時刻 at は、古いまま。画面に出る）。
"use strict";

const SRC_Q = "https://www.jma.go.jp/bosai/quake/data/list.json";
const SRC_T = "https://www.jma.go.jp/bosai/tsunami/data/list.json";
const UA = "Mozilla/5.0 (compatible; quake-relay/1.0)";   // 名前や連絡先は、入れない
const KEEP_SEC = 60;        // おぼえる時間
const STALE_SEC = 600;      // 気象庁に、つながらないとき、ここまで前の答えは返す
const MAX_Q = 40, MAX_O = 5, MAX_T = 5, MAX_KIND = 12;
const MAX_BYTES = 3 * 1024 * 1024;   // これより大きい答えは、読まない
// 地震そのものの発表（これ以外の発表 = 解説・注意の情報は、「そのほかの発表」に入れる）
const QUAKE_TTL = { "震度速報": 1, "震源に関する情報": 1, "震源・震度情報": 1, "遠地地震に関する情報": 1 };
const MAXI = { "1": 1, "2": 1, "3": 1, "4": 1, "5-": 1, "5+": 1, "6-": 1, "6+": 1, "7": 1 };
let memo = null;   // { at, body }

// 文字をきれいにする（制御文字を取る・長さを切る）。文字でないものは、空
function str(v, n) { return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : ""; }
function iso(v) { const s = str(v, 32); return /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(s) && !isNaN(Date.parse(s)) ? s : ""; }
function maxi(v) { const s = str(v, 3); return MAXI[s] ? s : ""; }
function mag(v) { const s = str(v, 8); return /^\d{1,2}(\.\d)?$/.test(s) ? s : ""; }   // 数字のときだけ（「不明」などは、空）
function digits(v, n) { const s = str(v, n); return /^\d+$/.test(s) ? s : ""; }
// 都道府県ごとの、いちばん大きい震度 { "13":"3", … }
function prefs(v) {
  const out = {};
  if (Array.isArray(v)) v.slice(0, 60).forEach(function (x) { if (!x || typeof x !== "object") return; const c = str(x.code, 2), m = maxi(x.maxi); if (/^(0[1-9]|[1-3]\d|4[0-7])$/.test(c) && m) out[c] = m; });
  return out;
}
function byNew(a, b) { return a.ctt < b.ctt ? 1 : a.ctt > b.ctt ? -1 : 0; }
function rows(list) {
  if (!Array.isArray(list)) throw new Error("not a list");
  return list.filter(function (x) { return x && typeof x === "object" && !Array.isArray(x); })
    .map(function (x) { return { x: x, ctt: digits(x.ctt, 14), rdt: iso(x.rdt), ttl: str(x.ttl, 60) }; })
    .filter(function (r) { return r.ctt.length === 14 && r.rdt && r.ttl; }).sort(byNew);
}

// 地震の一覧: 同じ地震（eid）の発表を、1つにまとめる。新しい発表の中身を使い、足りないもの（震度など）だけ、前の発表から足す
function quakes(list) {
  const q = [], o = [], seen = {}, seenO = {};
  rows(list).forEach(function (r) {
    const x = r.x, en = str(x.en_ttl, 90);
    if (!QUAKE_TTL[r.ttl]) {
      const k = r.ttl + "|" + digits(x.eid, 20);
      if (!seenO[k] && o.length < MAX_O) { seenO[k] = 1; o.push({ rdt: r.rdt, ttl: r.ttl, en: en }); }
      return;
    }
    const e = digits(x.eid, 20); if (!e) return;
    const it = { e: e, rdt: r.rdt, at: iso(x.at), ttl: r.ttl, en: en, anm: str(x.anm, 60), ena: str(x.en_anm, 90), mag: mag(x.mag), maxi: maxi(x.maxi), p: prefs(x.int) };
    const old = seen[e];
    if (!old) { if (q.length < MAX_Q) { seen[e] = it; q.push(it); } return; }
    // 同じ地震の、前の発表: 足りないものだけ足す
    if (!old.at) old.at = it.at;
    if (!old.anm) { old.anm = it.anm; old.ena = it.ena; }
    if (!old.mag) old.mag = it.mag;
    if (!old.maxi) old.maxi = it.maxi;
    if (!Object.keys(old.p).length) old.p = it.p;
  });
  return { q: q, o: o };
}
// 津波の発表: 新しい順に、5つまで。種類の文字（「津波注意報」など）は、気象庁の日本語のまま
function tsunamis(list) {
  return rows(list).slice(0, MAX_T).map(function (r) {
    const x = r.x, kinds = [];
    if (Array.isArray(x.kind)) x.kind.slice(0, 200).forEach(function (k) { const s = k && typeof k === "object" ? str(k.kind, 40) : ""; if (s && kinds.indexOf(s) < 0 && kinds.length < MAX_KIND) kinds.push(s); });
    return { rdt: r.rdt, at: iso(x.at), ttl: r.ttl, en: str(x.en_ttl, 90), anm: str(x.anm, 60), ena: str(x.en_anm, 90), mag: mag(x.mag), kinds: kinds };
  });
}

async function get(url) {
  const ctl = new AbortController();
  const timer = setTimeout(function () { ctl.abort(); }, 7000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: ctl.signal, redirect: "error" });
    if (!r.ok) throw new Error("status " + r.status);
    const text = await r.text();
    if (text.length > MAX_BYTES) throw new Error("too big");
    return JSON.parse(text);
  } finally { clearTimeout(timer); }
}

async function build(now) {
  const got = await Promise.all([get(SRC_Q), get(SRC_T).catch(function () { return null; })]);
  const a = quakes(got[0]);
  let t = null;
  try { if (got[1] !== null) t = tsunamis(got[1]); } catch (e) { t = null; }   // 津波だけ読めないときは、null（画面は、気象庁のページへ案内する）
  return JSON.stringify({ v: 1, at: new Date(now).toISOString(), q: a.q, o: a.o, t: t });
}

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(body);
}

module.exports = async function (req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return send(res, 405, '{"error":"method"}', "no-store");
  }
  if (String(req.url || "").indexOf("?") >= 0) return send(res, 400, '{"error":"no_query"}', "no-store");
  const now = Date.now();
  if (memo && now - memo.at >= 0 && now - memo.at < KEEP_SEC * 1000) return send(res, 200, memo.body, "public, max-age=0, s-maxage=" + KEEP_SEC + ", stale-while-revalidate=60");
  try {
    const body = await build(now);
    memo = { at: now, body: body };
    return send(res, 200, body, "public, max-age=0, s-maxage=" + KEEP_SEC + ", stale-while-revalidate=60");
  } catch (e) {
    if (memo && now - memo.at < STALE_SEC * 1000) return send(res, 200, memo.body, "public, max-age=0, s-maxage=20");
    return send(res, 502, '{"error":"upstream"}', "no-store");
  }
};
module.exports._test = { quakes: quakes, tsunamis: tsunamis, str: str, iso: iso, maxi: maxi, mag: mag, prefs: prefs, reset: function () { memo = null; }, SRC_Q: SRC_Q, SRC_T: SRC_T, KEEP_SEC: KEEP_SEC, STALE_SEC: STALE_SEC };
