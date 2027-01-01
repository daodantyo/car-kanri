// 「お祈りの時間の通知」を、時間に送る受け口。人やブラウザからは、呼べない（vercel.json で、Queue だけが呼べる形にしている）。
//
// Queue が、予約した時刻に、ここを呼ぶ。やること:
//   1. 予約の先頭（いまのお祈り）の通知を、スマホへ送る
//   2. 先頭を外して、残りを、つぎのお祈りの時刻に、また予約する（残りがなければ、終わり）
// 通知サービスが「この宛先は、もう無い」（404・410）と答えたら、そこで終わる（アプリで OFF にした・アプリを消した、など）。
// 一時的に送れなかったとき（つながらない・混んでいる）は、少し待って、もう一度。3回だめなら、その回はあきらめて、つぎへ進む。
// つぎの予約を入れられなかったときは、6回まで、やり直す（予約が切れると、通知が止まってしまうため）。

const blob = require("@vercel/blob");
const { QueueClient } = require("@vercel/queue");
const W = require("./_webpush");
const P = require("./_pushplan");

const TRIES = 3;        // 通知を送るのを、やり直す回数
const TRIES_ALL = 6;    // この受け口を、やり直す回数（つぎの予約を入れるところまで）
const queue = new QueueClient();

// deps: { blob, queue, now, fetch }（試験では、にせものを渡す）。返すのは、ログ用の短い文字
async function run(raw, meta, deps) {
  const now = deps.now || Date.now();
  const count = Number(meta && meta.deliveryCount) || 1;
  const m = P.cleanMsg(raw);
  if (!m) return "bad";
  let keys = null;
  try { keys = await W.loadKeys(deps.blob); } catch (e) { if (count < TRIES) throw e; }   // 鍵を読めない: やり直す。だめなら、この回は送らず、つぎへ

  if (m.test) {
    if (!keys) return "test:nokey";
    const st = await W.sendPush(m.s, { t: m.x.t, b: m.x.b, tag: "adhan-test", test: 1 }, { keys: keys, ttl: 600, fetch: deps.fetch, now: now });
    if (!(st >= 200 && st < 300) && st !== 404 && st !== 410 && st !== 400 && st !== 401 && st !== 403 && st !== 413 && count < TRIES) throw new Error("push " + st);
    return "test:" + st;
  }

  const cur = m.q[0], due = cur[0] * 60000, late = now - due;
  if (late < -30000) {                       // 早く届いた（ふつうは、ない）: 同じものを、正しい時刻に入れ直す
    await P.enqueue(deps.queue, m, due, now, cur[0] + ":again:" + Math.floor(now / 1000));
    return "early";
  }
  let st = -1;
  const tx = P.textOf(m.x, cur[1]), max = cur[1] > 4 ? 5 * 60000 : P.LATE_MAX_MS;   // 前ぶれ・金曜日の知らせは、5分おくれたら、送らない（「あと10分」が、うそになるため）
  if (keys && tx && late <= max) {
    st = await W.sendPush(m.s, { t: tx.t, b: tx.b, k: cur[1], at: cur[0], tag: "adhan-" + cur[0] },
      { keys: keys, ttl: Math.max(60, Math.floor((max - late) / 1000)), fetch: deps.fetch, now: now });
    if (st === 404 || st === 410) return "gone";                                              // 宛先が、もう無い: ここで終わり
    if (st === 400 || st === 401 || st === 403 || st === 413) return "refused:" + st;           // 受け取ってもらえない宛先: ここで終わり
    if (!(st >= 200 && st < 300) && count < TRIES) throw new Error("push " + st);              // 一時的な失敗: 少し待って、もう一度
  }
  const next = m.q.slice(1).filter(function (e) { return e[0] * 60000 > now + 5000; });
  if (!next.length) return "end:" + st;
  await P.enqueue(deps.queue, { v: 1, s: m.s, q: next, x: m.x }, next[0][0] * 60000, now);
  return "ok:" + st + " left:" + next.length;
}

module.exports = queue.handleNodeCallback(async function (message, meta) {
  const r = await run(message, meta, { blob: blob, queue: queue });
  console.log("push-run " + r);              // 宛先や言葉は、ログに書かない
}, {
  retry: function (err, meta) { const n = Number(meta && meta.deliveryCount) || 1; return n >= TRIES_ALL ? { acknowledge: true } : { afterSeconds: 15 * n }; }
});
module.exports._test = { run: run, TRIES: TRIES, TRIES_ALL: TRIES_ALL };
