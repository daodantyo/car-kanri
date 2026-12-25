# Android のアプリ（枠）

サイト（このリポジトリ）を、Android のアプリの枠に入れたもの（Trusted Web Activity）。

ふつうの枠とのちがい: お祈りの時間の通知が届いたとき、アプリの「アザーン」が ON の人には、アザーンの音で鳴らす。

## しくみ

1. アプリは、サイトを `/?app=2` で開く。ページ（`index.html` の `adhanNote`）が、このスマホの中の覚え書き（Cache Storage `msj-cfg` の `/__adhan`）に、「新しい枠から開いた時刻」と「アザーンのスイッチ」を書く。
2. 通知が届くと、`sw.js` が覚え書きを見る。スイッチが ON で、31日以内に新しい枠から開いていて、アプリの画面が見えていなければ、通知の名前（tag）を `adhan-on`（ためしの通知は `adhan-test-on`）にする。
3. Chrome が、通知をこのアプリに渡す。`AdhanDelegationService` が、名前の終わりを見て、アザーンの音のチャンネル（`adhan_v1`）で出す。

ほかの人（ブラウザ・前のアプリ・iPhone・OFF の人）の通知は、変わらない。

音とアイコンは、サイトのファイル（`audio/adhan.mp3`・`icon-maskable-512.png`）を、組み立てるときに写す。**音を替えたら、`AdhanSound.CHANNEL` の数字を上げる**（チャンネルの音は、あとから変えられない）。

## 種類

- `tameshi`: ためしのアプリ（`com.sheerjp.carmanager.tameshi`）。持ち主のスマホにだけ入れる。Google Play のアプリとは別のアプリになる。
- `play`: Google Play に出すアプリ（`com.sheerjp.carmanager`。いま出ているアプリの、新しい版）。開くと、すぐサイトが出る。署名は付けずに組み立てて（`gradle :app:bundlePlayRelease`）、持ち主のパソコンで、持ち主の鍵で付ける。出すたびに、`versionCode` を上げる。 出すときの順番と、Play Console の答えは、`PLAY.md`。

## 組み立て

Android SDK（platform 36・build-tools 36.0.0）と JDK 17 以上が要る。

```bash
gradle :app:testTameshiReleaseUnitTest :app:lintTameshiRelease :app:assembleTameshiRelease
```

署名の鍵は、環境変数 `TAMESHI_KEYSTORE`（ファイルの場所）と `TAMESHI_PASS`（合言葉）で渡す。**鍵も合言葉も、このリポジトリに入れない**（だれでも見られるため）。鍵を替えたら、`/.well-known/assetlinks.json` の指紋も替える。
