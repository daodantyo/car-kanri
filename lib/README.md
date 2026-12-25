# lib — よその人が作った部品（公式の配布元 npm から取ったものを、そのまま置いている）

| ファイル | 何か | もと | 使ってよい約束 |
| --- | --- | --- | --- |
| firebase-app-compat-10.12.5.js / firebase-auth-compat-10.12.5.js | ログイン | npm `firebase@10.12.5` | Apache License 2.0（Google LLC） |
| html2canvas-1.4.1.min.js | 画面を絵にする（PDF 用） | npm `html2canvas@1.4.1` | MIT（Niklas von Hertzen） |
| jspdf-2.5.1.umd.min.js | PDF を作る | npm `jspdf@2.5.1` | MIT（James Hall, yWorks GmbH ほか） |

- 2026-12-25 から、このサイトに置いた（前は、gstatic.com と cdnjs.cloudflare.com から読んでいた）。よそのサイトが止まっても・電波がなくても、アプリが開くように。
- 新しい版にするときは、ファイルの名前の版の番号も変える（`index.html` と `sw.js` の名前も、いっしょに変える）。
- 最後の行の `sourceMappingURL`（開発用の地図の場所）だけ、消してある。
