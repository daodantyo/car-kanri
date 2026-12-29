# Android のアプリ（枠）

サイト（このリポジトリ）を、Android のアプリの枠に入れたもの（Trusted Web Activity）。

ふつうの枠とのちがい: お祈りの時刻になると、アプリが自分で「目ざまし」としてアザーンを流す（アプリの「アザーン」と「通知で知らせる」が、両方 ON の人だけ）。

## しくみ（目ざまし方式。2026-12-28 から）

前は、サーバーからの通知の「音」としてアザーンを鳴らしていた。それだと、ほかのアプリの通知が来たときに、とちゅうで音が消える（Android 9 で確かめた）。いまは、通知の音は「予備」。

1. アプリは、サイトを `/?app=3&al=<1か0>&pk=<アプリの名前>` で開く（`LauncherActivity`）。`al` は、Android の「アラームとリマインダー」の許可があるか。ページ（`index.html` の `alarmRec`）が、これを覚える（31日）。
2. ページ（`appSync`）が、設定（場所・時間帯・お知らせの言葉5つ・「止める」の言葉。または OFF）を、アプリに渡す。渡し方は、サイトの通知を使った伝言＝名前が `msj-cfg:<中身>` の通知。`AdhanDelegationService` が受け取って、画面には出さない。サーバーは通らない。 Chrome がアプリに渡す名前は `p#https://muslimsupportjapan.com/#1msj-cfg:…`（住所のあとに「/」が付く。パソコンの Chrome の記録で確かめた）。形を思いこみで書かない（0.6 は「/」を見落として、設定を受け取れなかった）。
3. アプリ（`AdhanPlan`）が、時刻を自分で計算して（`PrayerTimes`。サイトの `computePrayer` と同じ式）、つぎの1回を、時間ぴったりの目ざましに入れる。スマホの電源を入れ直した・アプリを新しくした・時計や国が変わった・許可が変わったときは、`RescheduleReceiver` が入れ直す。
4. 時刻になると、`AdhanAlarmReceiver` が、つぎの1回を入れてから、`AdhanService` を始める。アザーンを、**アラームの音量**で、最後まで流す。流している間は、「■ 止める」の付いたお知らせを出す。マナーモード・おやすみモード・電話中・アラームの音量0のときは、音は流さず、お知らせだけ出す。
5. サーバーからの同じお祈りの通知（`adhan-on`）は、目ざましにまかせて、出さない。目ざましが消えていたら、このとき鳴らし直す（`makeSure`）。目ざましの許可がない・設定が届いていないときは、前と同じように、アザーンの音のチャンネル（`adhan_v2`）の通知で鳴らす（予備）。
6. アプリを画面に出しているときも、鳴らすのはアプリ。ページは、「止める」の付いた帯だけ出す。「止める」を押すと、`msj-stop` の伝言で、アプリが止める。

きろく（最後の20回）は、`AdhanLog` が、スマホの中にだけ残す。ためしのアプリの画面で見られる。

**`index.html` の `computePrayer`・`adhanMin`・時間帯の扱いを変えたら、`PrayerTimes.java` も同じに変える。** 答えの表は、`node android/app/src/test/times.js > android/app/src/test/resources/times.txt` で作り直し、`PrayerTimesTest` で、同じか確かめる。

ほかの人（ブラウザ・前のアプリ・iPhone・OFF の人）は、変わらない。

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
