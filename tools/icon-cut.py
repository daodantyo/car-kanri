#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# アーチ形のアイコンが 3×3 に並んだ絵（背景が透明の PNG）から、1個ずつ切り出す道具（手で動かす。ネットは使わない）。
#
#   python3 -I -B tools/icon-cut.py <絵.png> <出す所> 名前1 名前2 … 名前9
#
# 名前は、左上から右へ、上の段から下の段へ（9個）。出すもの: <出す所>/n-<名前>.webp（192×192・まわりは透明）。
# すること:
#   1. ますの真ん中から、つながっている所だけを取る（となりの絵・まわりに散ったごみを、入れない）。
#   2. ふちの、うすい色（背景を消したときの残り）を消す。透明度を、0〜255 に のばす。
#   3. 絵を、同じ大きさの四角（まわりに少しの余白）に、まん中で入れて、192×192 に小さくする。
# /ico/ の絵は、ブラウザが30日おぼえる（vercel.json）。絵を差しかえたら、index.html の NEW_ICO_VER を1つ上げること。
import sys, collections
import numpy as np
from PIL import Image

SIZE, PAD = 192, 3          # できあがりの大きさ・まわりの余白（px）
SOLID, SOFT = 96, 10        # つながりを見るときの透明度・ふちに残してよい透明度

def component(solid, seed):
    # seed から、つながっている所（4方向）
    h, w = solid.shape; seen = np.zeros((h, w), bool); q = collections.deque()
    for y, x in seed:
        if solid[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < h and 0 <= xx < w and solid[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
    return seen

def grow(mask, n):
    m = mask.copy()
    for _ in range(n):
        g = m.copy(); g[1:, :] |= m[:-1, :]; g[:-1, :] |= m[1:, :]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
    return m

def main():
    if len(sys.argv) != 12:
        print(__doc__ or "usage: icon-cut.py sheet.png outdir name1 … name9"); return 2
    sheet, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
    a = np.array(Image.open(sheet).convert("RGBA")); H, W = a.shape[:2]; al = a[..., 3].astype(np.float32)
    top = float(np.percentile(al[al > 128], 50))          # 絵の中の、ふつうの透明度（253 など）
    solid = al >= SOLID
    for i, name in enumerate(names):
        r, c = divmod(i, 3); cy, cx = int((r + 0.5) * H / 3), int((c + 0.5) * W / 3)
        seed = [(y, x) for y in range(cy - 30, cy + 31, 6) for x in range(cx - 30, cx + 31, 6)]
        m = component(solid, seed)
        ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        keep = grow(m, 2) & (al >= SOFT)                   # ふちの、なめらかな所（2px）は残す
        cell = a.copy(); na = np.clip(al * 255.0 / top, 0, 255); na[~keep] = 0; cell[..., 3] = na.round().astype(np.uint8)
        cell[na == 0, :3] = 0
        y0, y1, x0, x1 = max(0, y0 - 2), min(H - 1, y1 + 2), max(0, x0 - 2), min(W - 1, x1 + 2)
        crop = Image.fromarray(cell[y0:y1 + 1, x0:x1 + 1]); w, h = crop.size; side = max(w, h)
        sq = Image.new("RGBA", (side, side), (0, 0, 0, 0)); sq.paste(crop, ((side - w) // 2, (side - h) // 2))
        inner = SIZE - 2 * PAD
        small = sq.convert("RGBa").resize((inner, inner), Image.LANCZOS).convert("RGBA")   # 色がにじまないように、透明度をかけてから小さくする
        fin = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0)); fin.paste(small, (PAD, PAD))
        f = np.array(fin); f[f[..., 3] == 0, :3] = 0; fin = Image.fromarray(f)
        fin.save("%s/n-%s.webp" % (out, name), "WEBP", quality=90, method=6, alpha_quality=100, exact=False)
        fin.save("%s/n-%s.png" % (out, name), "PNG")
        lost = int((solid & ~m)[max(0, cy - H // 6):cy + H // 6, max(0, cx - W // 6):cx + W // 6].sum())
        print("%-9s box %dx%d at (%d,%d)  solid %d  dropped-in-cell %d" % (name, w, h, x0, y0, int(m.sum()), lost))
    return 0

if __name__ == "__main__":
    sys.exit(main())
