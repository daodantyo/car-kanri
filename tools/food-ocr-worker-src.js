// MUSLIM SUPPORT JAPAN — 食品チェック：写真から文字を読む（スマホの中だけで動く。写真は、どこにも送らない）
// このファイルは、tools/food-ocr-build.sh が作る（もとは tools/food-ocr-core.js と、onnxruntime-web）。手で直さない。
import * as ort from "onnxruntime-web";
/*CORE*/
var ready = null;
self.onmessage = async function (e) {
  var m = e.data;
  try {
    if (m.op === "init") { ready = OCR.init(ort, m.base, m.files); await ready; self.postMessage({ id: m.id, ok: 1 }); }
    else if (m.op === "read") { await ready; var t0 = Date.now(), bmp = await createImageBitmap(m.blob || new Blob([m.bytes])); var r = await OCR.read(bmp, function (d, t) { self.postMessage({ id: m.id, prog: [d, t] }); }); try { bmp.close(); } catch (_) {} r.ms = Date.now() - t0; r.id = m.id; r.ok = 1; self.postMessage(r); }
  } catch (x) { self.postMessage({ id: m.id, ok: 0, err: String(x && x.message || x).slice(0, 300) }); }
};
