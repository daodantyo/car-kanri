# Android のアプリ（枠）

サイト（このリポジトリ）を、Android のアプリの枠に入れたもの（Trusted Web Activity）。

ふつうの枠とのちがい: お祈りの時間の通知が届いたとき、アプリの「アザーン」が ON の人には、アザーンの音で鳴らす。

## しくみ

1. アプリは、サイトを `/?app=2` で開く。ページ（`index.html` の `adhanNote`）が、このスマホの中の覚え書き（Cache Storage `msj-cfg` の `/__adhan`）に、「新しい枠から開いた時刻」と「アザーンのスイッチ」を書く。
2. 通知が届くと、`sw.js` が覚え書きを見る。スイッチが ON で、31日以内に新しい枠から開いていれば、通知の名前（tag）を `adhan-on`（ためしの通知は `adhan-test-on`）にする。
3. Chrome が、通知をこのアプリに渡す。`AdhanDelegationService` が、名前の終わりを見て、アザーンの音のチャンネル（`adhan_v2`。音は、番号ではなく名前で指す）で出す。

アプリを画面に出している最中でも、同じように、通知のほうが鳴る（ページは、「止める」の付いた帯だけ出す）。時刻から90秒待っても通知が来ないときだけ、ページの中で鳴らす。

ほかの人（ブラウザ・前のアプリ・iPhone・OFF の人）の通知は、変わらない。

音とアイコンは、サイトのファイル（`audio/adhan.mp3`・`icon-maskable-512.png`）を、組み立てるときに写す。**音を替えたら、`AdhanSound.CHANNEL` の数字を上げる**（チャンネルの音は、あとから変えられない）。音の場所は、かならず名前（`raw/adhan`）で書く。番号（`R.raw.adhan`）で書くと、アプリを新しくしたときに番号がずれて、音が出なくなる。

**版を上げたら、「前の版を入れたスマホに、上から入れて、鳴るか」を、かならず確かめる**（はじめて入れたスマホだけで試すと、見つからない）。

## 住所

- `app/build.gradle` の `siteHost`（`muslimsupportjapan.com`）を開く。前の住所 `oldHost`（`car-kanri-sigma.vercel.app`）も、同じアプリの中で開けるように、信頼する住所に入れてある（`additional_trusted_origins`）。
- はじめて開いたとき、`index.html` の先頭が、前の住所につながるかを確かめてから、`move.html` を開く。`move.html` は、2つの住所を行き来して、スマホの中だけにあるもの（写真・都市・タスビーフの数・メモなど）を、鍵をかけて運ぶ。サーバーには送らない。前の住所の中身は消さない。3回だめなら、あきらめて、ふつうに開く。
- `/.well-known/assetlinks.json` は、2つの住所で同じもの（同じサイトなので）。

## 種類

- `tameshi`: ためしのアプリ（`com.sheerjp.carmanager.tameshi`）。持ち主のスマホにだけ入れる。Google Play のアプリとは別のアプリになる。
- `play`: Google Play に出すアプリ（`com.sheerjp.carmanager`。いま出ているアプリの、新しい版）。開くと、すぐサイトが出る。署名は付けずに組み立てて（`gradle :app:bundlePlayRelease`）、持ち主のパソコンで、持ち主の鍵で付ける。出すたびに、`versionCode` を上げる。 出すときの順番と、Play Console の答えは、`PLAY.md`。

## 組み立て

Android SDK（platform 36・build-tools 36.0.0）と JDK 17 以上が要る。

```bash
gradle :app:testTameshiReleaseUnitTest :app:lintTameshiRelease :app:assembleTameshiRelease
```

署名の鍵は、環境変数 `TAMESHI_KEYSTORE`（ファイルの場所）と `TAMESHI_PASS`（合言葉）で渡す。**鍵も合言葉も、このリポジトリに入れない**（だれでも見られるため）。鍵を替えたら、`/.well-known/assetlinks.json` の指紋も替える。
