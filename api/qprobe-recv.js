// ためしの受け口（確認用の場所だけ）: 届いた時刻と、予定との差を、ログに書く
const { QueueClient } = require("@vercel/queue");
const q = new QueueClient();
module.exports = q.handleNodeCallback(async function (m, meta) {
  const now = Date.now();
  console.log("QPROBE " + JSON.stringify({ d: m && m.d, mode: m && m.mode, lateMs: now - (m && m.dueAt), deliveryCount: meta && meta.deliveryCount, dep: String(process.env.VERCEL_DEPLOYMENT_ID || "").slice(0, 14) }));
});
