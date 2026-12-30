#!/bin/bash
# 「鍵をかける道具」（MuslimJapan-kagi.jar）を作る。先に gradle :app:bundlePlayRelease をしておく。
# 使い方: bash android/kagi/make.sh 出す場所
# 鍵は、ここにも、できた道具にも、入らない（道具が、持ち主のパソコンの中でさがす）。
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); O=$(cd "${1:-.}" && pwd); W=$(mktemp -d); V=4.2.2
curl -sf -o "$W/apksig.jar" "https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/$V/apksig-$V.jar"
mkdir "$W/c"; (cd "$W/c" && unzip -q ../apksig.jar -x 'META-INF/*')
javac -nowarn -encoding UTF-8 --release 8 -cp "$W/c" -d "$W/c" "$R/android/kagi/Kagi.java"
cp "$R/android/app/build/outputs/bundle/playRelease/app-play-release.aab" "$W/c/app.aab"
# いまのアプリの鍵の「しるし」（公開しているもの）。ちがう鍵では、署名しない
python3 -c "
import json,sys
for x in json.load(open(sys.argv[1])):
    if x['target']['package_name']=='com.sheerjp.carmanager': print('\n'.join(x['target']['sha256_cert_fingerprints']))" "$R/.well-known/assetlinks.json" > "$W/c/shirushi.txt"
printf 'This file contains apksig (The Android Open Source Project), licensed under the Apache License, Version 2.0.\nhttps://www.apache.org/licenses/LICENSE-2.0\n' > "$W/c/NOTICE.txt"
jar cfe "$O/MuslimJapan-kagi.jar" Kagi -C "$W/c" .
rm -rf "$W"; ls -la "$O/MuslimJapan-kagi.jar"
# Windows で押すだけの形（MuslimJapan-kagi.zip）にするときは、つぎの3つを zip に入れる（2026-12-30 に、Java がないと開かなかったため）:
#   START.bat … START.bat.txt を、cp932・改行 CRLF で保存したもの
#   MuslimJapan-kagi.jar … この道具
#   java/ … conda-forge の openjdk 8（win-64）の Library/jre（src.zip は、いらない）
