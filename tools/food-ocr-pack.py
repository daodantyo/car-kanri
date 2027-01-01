# 文字を読むモデル（PP-OCRv6 small。Apache-2.0）を、スマホで落としやすい大きさに詰める。
#   python3 tools/food-ocr-pack.py <rapidocr/models の場所> food/ocr
# 形（.onnx）と重みを分けて、重みを小さくする:
#   文字の場所をさがすモデル（det）… 8ビット（出力チャンネルごとに、最小と幅）→ det.w8 / det.qn / det.lo / det.sc
#   文字を読むモデル（rec）      … 16ビットの小数 → rec.w16     文字の表 → dict.txt
# 試験（作った写真24枚）で、もとのモデルと、読める言葉の数が同じことを確かめた（tools/food-test の説明を見る）
import onnx, numpy as np, sys, os
from onnx import numpy_helper, TensorProto
src, out = sys.argv[1], sys.argv[2]
def pack(path, name, mode):
    m = onnx.load(path); blob = bytearray(); pos = 0; qn = []; lo = []; sc = []
    for init in m.graph.initializer:
        if init.data_type != TensorProto.FLOAT: continue
        a = numpy_helper.to_array(init).astype(np.float32)
        if a.size < 64: continue
        n = a.size
        if mode == 'f16': blob += a.astype(np.float16).tobytes()
        else:
            ch = a.shape[0] if a.ndim >= 2 else 1
            r = a.reshape(ch, -1); l = r.min(1, keepdims=True); h = r.max(1, keepdims=True); s = (h - l) / 255.0; s[s == 0] = 1
            blob += np.clip(np.round((r - l) / s), 0, 255).astype(np.uint8).tobytes(); qn += [n, ch]; lo += list(l.ravel()); sc += list(s.ravel())
        init.ClearField('raw_data'); init.ClearField('float_data'); init.data_location = TensorProto.EXTERNAL
        for k, v in (('location', 'w.bin'), ('offset', str(pos * 4)), ('length', str(n * 4))):
            e = init.external_data.add(); e.key = k; e.value = v
        pos += n
    for p in list(m.metadata_props):
        if p.key == 'character':
            open(os.path.join(out, 'dict.txt'), 'w', encoding='utf8').write(p.value); m.metadata_props.remove(p)
    open(os.path.join(out, name + '.onnx'), 'wb').write(m.SerializeToString())
    if mode == 'f16': open(os.path.join(out, name + '.w16'), 'wb').write(bytes(blob))
    else:
        open(os.path.join(out, name + '.w8'), 'wb').write(bytes(blob)); np.array(qn, dtype=np.uint32).tofile(os.path.join(out, name + '.qn'))
        np.array(lo, dtype=np.float32).tofile(os.path.join(out, name + '.lo')); np.array(sc, dtype=np.float32).tofile(os.path.join(out, name + '.sc'))
    print(name, mode, 'floats', pos, 'bytes', len(blob))
os.makedirs(out, exist_ok=True)
pack(os.path.join(src, 'PP-OCRv6_det_small.onnx'), 'det', 'q8')
pack(os.path.join(src, 'PP-OCRv6_rec_small.onnx'), 'rec', 'f16')
