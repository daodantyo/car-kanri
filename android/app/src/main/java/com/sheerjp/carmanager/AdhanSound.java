package com.sheerjp.carmanager;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** アザーンの音の通知。Android 8 から、音は「通知の種類（チャンネル）」ごとに決まるので、アザーン用のチャンネルを1つ作る。 */
final class AdhanSound {
    /** 音を替えたら、数字を上げる（チャンネルの音は、作ったあとは、アプリから変えられないため）。 */
    static final String CHANNEL = "adhan_v2";
    /** 前のチャンネル（ためしのアプリ 0.1〜0.4）。音を「番号」でおぼえていて、アプリを新しくすると鳴らなくなるので、消す。 */
    private static final String OLD_CHANNEL = "adhan_v1";

    /** 目ざましで鳴らすときの、お知らせのチャンネル。音は、アプリが自分で流すので、チャンネルには付けない（付けると、二重に鳴る）。 */
    static final String ALARM_CHANNEL = "adhan_alarm_v1";

    private AdhanSound() {}

    /**
     * サイト（sw.js）が付けた印を見る。アザーンが ON の人の通知は、名前（tag）の終わりが「-on」。
     * Chrome は、名前を「p#https://…#1adhan-on」の形にして渡す。
     */
    static boolean isAdhan(String platformTag) {
        return platformTag != null && (platformTag.endsWith("#1adhan-on") || platformTag.endsWith("#1adhan-test-on"));
    }

    /**
     * 音の場所。かならず「名前」で書く（R.raw.adhan の番号で書かない）。
     * チャンネルは、作ったときの場所を、ずっとおぼえている。番号は、アプリを作り直すとずれるので、番号で書くと、
     * 新しい版では別のもの（アイコンの絵など）を指して、音が出なくなる（2026-12-26 に、本物のスマホで起きた）。
     */
    static Uri uri(Context c) {
        return Uri.parse("android.resource://" + c.getPackageName() + "/raw/adhan");
    }

    static AudioAttributes audio() {
        // 「通知」の音として鳴らす: 音量は通知の音量。マナーモード・おやすみモードでは、鳴らない
        return new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
    }

    /** チャンネルを作る（もうあれば、何も変わらない）。 */
    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, c.getString(R.string.channel_adhan), NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(c.getString(R.string.channel_adhan_desc));
        ch.setSound(uri(c), audio());
        ch.enableVibration(true);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(ch);
        nm.deleteNotificationChannel(OLD_CHANNEL);
    }

    /** 使う人が、スマホの設定で、アザーンの通知を止めていないか。 */
    static boolean channelOn(Context c) { return on(c, CHANNEL); }

    static boolean on(Context c, String channel) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationChannel ch = c.getSystemService(NotificationManager.class).getNotificationChannel(channel);
        return ch == null || ch.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** 届いた通知を、アザーンの音の通知に変える。 */
    @SuppressWarnings("deprecation")
    static Notification withAdhan(Context c, Notification n) {
        Notification.Builder b = Notification.Builder.recoverBuilder(c, n);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ensureChannel(c);
            b.setChannelId(CHANNEL);
            b.setGroupAlertBehavior(Notification.GROUP_ALERT_ALL); // 「まとまりの代表だけ鳴る」になっていても、鳴るようにする
        } else {
            b.setDefaults(n.defaults & ~Notification.DEFAULT_SOUND);
            b.setSound(uri(c), audio());
        }
        return b.build();
    }

    static void ensureAlarmChannel(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel ch = new NotificationChannel(ALARM_CHANNEL, c.getString(R.string.channel_alarm), NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(c.getString(R.string.channel_alarm_desc));
        ch.setSound(null, null);
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }

    /** アプリが自分で出す、お祈りの時間のお知らせ。押すと、アプリが前に出る。 */
    @SuppressWarnings("deprecation")
    static Notification.Builder base(Context c, String channel, String title) {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(c, channel) : new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH);
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return b.setSmallIcon(R.drawable.ic_notify).setColor(c.getColor(R.color.brand)).setContentTitle(title)
                .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(true).setAutoCancel(true);
    }
}
