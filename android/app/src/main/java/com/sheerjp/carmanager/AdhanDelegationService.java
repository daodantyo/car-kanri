package com.sheerjp.carmanager;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Parcelable;
import android.os.Process;
import android.service.notification.StatusBarNotification;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresPermission;
import androidx.core.app.NotificationManagerCompat;

import com.google.androidbrowserhelper.trusted.DelegationService;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;

/**
 * サイトの通知を、Chrome から受け取る所。
 * 1. お祈りの通知: 目ざましのほうで鳴らしているときは、通知としては出さない（二重に鳴らさない）。目ざましを使えないときは、アザーンの音の通知で出す（予備）。
 * 2. サイトからの伝言（名前が msj- で始まるもの）: 目ざましの設定・「止める」。通知としては、出さない。
 */
public class AdhanDelegationService extends DelegationService {
    private static final long HOLD_MS = 600000;
    /** 出さなかった通知の控え。Chrome が「いま出ている通知」を聞いてきたら、出ていることにして答える（出していないと分かると、Chrome が、別のお知らせを出すことがあるため）。 */
    private static final List<StatusBarNotification> held = new ArrayList<>();

    /**
     * Chrome が渡す名前から、サイトが付けた名前だけを取り出す。新しい住所のものでなければ null
     * 本当の形は「p#https://住所/#1名前」（住所のあとに「/」が付く。2026-12-29 に、パソコンの Chrome の記録で確かめた）。「/」がない形・「pb#」の形も、受け取れるようにしておく。
     */
    static String own(Context c, String platformTag) {
        if (platformTag == null) return null;
        String host = "https://" + c.getString(R.string.site_host);
        for (String head : new String[]{"p#" + host + "/#1", "p#" + host + "#1", "pb#" + host + "/#1", "pb#" + host + "#1"}) {
            if (platformTag.startsWith(head)) return platformTag.substring(head.length());
        }
        return null;
    }

    /** きろくに残す、名前のはじめのほう。場所の入った「設定」の中身は、残さない。 */
    static String shape(String platformTag) {
        if (platformTag == null) return "名前なし";
        String t = platformTag.replaceAll("(msj-cfg:).*", "$1…");
        return t.length() > 60 ? t.substring(0, 60) + "…" : t;
    }

    @Override
    @RequiresPermission(Manifest.permission.POST_NOTIFICATIONS)
    public boolean onNotifyNotificationWithChannel(@NonNull String platformTag, int platformId,
            @NonNull Notification notification, @NonNull String channelName) {
        String own = own(this, platformTag);
        if (own != null && own.startsWith("msj-cfg:")) {
            if (!AdhanPlan.receive(this, own.substring(8))) AdhanLog.add(this, "設定の形がちがったので、受け取らなかった");
            return true;
        }
        if ("msj-stop".equals(own)) { AdhanService.stopNow(); return true; }

        boolean adhan = AdhanSound.isAdhan(platformTag);
        LastArrived.save(this, adhan);
        if (adhan && AdhanPlan.active(this)) {
            boolean test = "adhan-test-on".equals(own);
            if (test ? AdhanPlan.ringSoon(this, 500, String.valueOf(notification.extras.getCharSequence(Notification.EXTRA_TITLE))) : AdhanPlan.covers(this, System.currentTimeMillis())) {
                AdhanLog.add(this, test ? "ためしの通知が届いた" : "通知も届いた（目ざましにまかせた）");
                hold(platformTag, platformId, notification);
                if (!test) AdhanPlan.makeSure(this, System.currentTimeMillis());
                return true;
            }
        }
        if (adhan && NotificationManagerCompat.from(this).areNotificationsEnabled() && AdhanSound.channelOn(this)) {
            Notification n = null;
            try {
                n = AdhanSound.withAdhan(this, notification);
            } catch (RuntimeException e) {
                n = null; // 作りかえられなかったら、下の「ふつうの通知」で出す（お知らせだけは、必ず届くように）
            }
            if (n != null) {
                AdhanLog.add(this, "通知の音で鳴らした（目ざましは、使えなかった）");
                ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(platformTag, platformId, n);
                return true;
            }
        }
        AdhanLog.add(this, "ふつうの通知が届いた（" + shape(platformTag) + "）");
        return super.onNotifyNotificationWithChannel(platformTag, platformId, notification, channelName);
    }

    private static boolean same(StatusBarNotification s, String tag, int id) { return s.getId() == id && tag.equals(s.getTag()); }

    @SuppressWarnings("deprecation")
    private void hold(String tag, int id, Notification n) {
        synchronized (held) {
            drop(tag, id);
            held.add(new StatusBarNotification(getPackageName(), getPackageName(), id, tag, Process.myUid(), 0, 0, n, Process.myUserHandle(), System.currentTimeMillis()));
        }
    }

    private static boolean drop(String tag, int id) {
        boolean was = false;
        for (Iterator<StatusBarNotification> i = held.iterator(); i.hasNext(); ) {
            StatusBarNotification s = i.next();
            boolean hit = same(s, tag, id);
            if (hit || System.currentTimeMillis() - s.getPostTime() > HOLD_MS) i.remove();
            was |= hit;
        }
        return was;
    }

    /** サイトが通知を消した。お祈りの通知なら、アザーンも止める（画面の「止める」）。 */
    @Override
    public void onCancelNotification(@NonNull String platformTag, int platformId) {
        boolean was;
        synchronized (held) { was = drop(platformTag, platformId); }
        if (was) AdhanService.stopNow();
        super.onCancelNotification(platformTag, platformId);
    }

    /**
     * Chrome に「いま出ている通知」を答えるところ。預かった通知も、出ていることにする。
     * ライブラリが「中だけで使う」印を付けている（公開のメソッドで、上書きはできる）。版は build.gradle で決めてあり、版を上げるときは、試験で分かる。
     */
    @SuppressLint("RestrictedApi")
    @NonNull
    @Override
    public Parcelable[] onGetActiveNotifications() {
        List<Parcelable> l = new ArrayList<>(Arrays.asList(super.onGetActiveNotifications()));
        synchronized (held) { drop("", 0); l.addAll(held); }
        return l.toArray(new Parcelable[0]);
    }
}
