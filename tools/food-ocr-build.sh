#!/bin/sh
# 食品チェックの「写真から文字を読む」部品を作り直す手順（ふだんは、いらない。部品を新しくするときだけ）。
#   1. どこか作業用の場所で:  npm i onnxruntime-web@1.31.1 esbuild   /   pip install rapidocr==3.10.1 onnx onnxruntime
#   2. モデルを小さく詰める:  python3 tools/food-ocr-pack.py <rapidocr の models の場所> food/ocr
#   3. この手順:              sh tools/food-ocr-build.sh <node_modules の場所>
# できるもの: food/ocr-worker.js（読み取りの本体）・food/ocr/ort-wasm-simd-threaded.wasm（計算の部品）
set -e
NM="$1"; [ -d "$NM/onnxruntime-web" ] || { echo "node_modules の場所を、1つ目に書いてください"; exit 1; }
HERE="$(cd "$(dirname "$0")/.." && pwd)"
node -e "const fs=require('fs');fs.writeFileSync('$HERE/tools/.ocr-w.js',fs.readFileSync('$HERE/tools/food-ocr-worker-src.js','utf8').replace('/*CORE*/',fs.readFileSync('$HERE/tools/food-ocr-core.js','utf8')))"
"$NM/.bin/esbuild" "$HERE/tools/.ocr-w.js" --bundle --format=iife --platform=browser --minify --alias:onnxruntime-web="$NM/onnxruntime-web/dist/ort.wasm.bundle.min.mjs" --banner:js="/* MUSLIM SUPPORT JAPAN food check — text reading worker. Includes onnxruntime-web 1.31.1 (MIT License, (c) Microsoft Corporation). See /food/LICENSES.txt */" --outfile="$HERE/food/ocr-worker.js" --log-level=warning
rm -f "$HERE/tools/.ocr-w.js"
cp "$NM/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm" "$HERE/food/ocr/"
ls -la "$HERE/food/ocr-worker.js" "$HERE/food/ocr/"
