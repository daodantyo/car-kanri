// ためしの入口（確認用の場所だけ。本番には、出さない）: 「遅らせて届ける仕組み」が、時間どおりに届くかを見る
const { QueueClient, Queue } = require("@vercel/queue");
module.exports = async function (req, res) {
  const mode = (req.query && req.query.mode) === "follow" ? "follow" : "pin";
  const delays = String((req.query && req.query.d) || "20,60,180").split(",").map(Number).filter(function (n) { return n >= 0 && n <= 3600; }).slice(0, 6);
  const out = { mode: mode, region: process.env.VERCEL_REGION || "", env: process.env.VERCEL_ENV || "", dep: String(process.env.VERCEL_DEPLOYMENT_ID || "").slice(0, 14), sent: [] };
  try {
    const q = mode === "follow" ? new Queue() : new QueueClient();
    for (const d of delays) {
      const now = Date.now();
      const r = await q.send("qprobe", { sentAt: now, dueAt: now + d * 1000, d: d, mode: mode, pad: "x".repeat(3000) }, { delaySeconds: d });
      out.sent.push({ d: d, id: (r && r.messageId) || null, ms: Date.now() - now });
    }
    res.status(200).json(out);
  } catch (e) {
    out.error = String(e && (e.name + ": " + e.message)).slice(0, 400);
    res.status(500).json(out);
  }
};
