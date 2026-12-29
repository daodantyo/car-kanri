package com.sheerjp.carmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;

import java.io.InputStream;

/** Chrome が渡してくる通知のまねをして、アザーンの音に変わるかを、確かめる。 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 34, 36})
public class AdhanDelegationServiceTest {
    private static final String P = "p#https://muslimsupportjapan.com/#1";
    private Context c;
    private NotificationManager nm;
    private AdhanDelegationService service;
    private PendingIntent tap, gone;

    @Before public void start() {
        c = RuntimeEnvironment.getApplication();
        nm = c.getSystemService(NotificationManager.class);
        Shadows.shadowOf(nm).setNotificationsEnabled(true);
        service = Robolectric.setupService(AdhanDelegationService.class);
        tap = PendingIntent.getBroadcast(c, 1, new Intent("tap"), PendingIntent.FLAG_IMMUTABLE);
        gone = PendingIntent.getBroadcast(c, 2, new Intent("gone"), PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification fromChrome() {
        return new Notification.Builder(c, "sites").setSmallIcon(R.drawable.ic_notify)
                .setContentTitle("ファジュルの時間です").setContentText("押すと、アプリが開いて、アザーンを聞けます。")
                .setContentIntent(tap).setDeleteIntent(gone).build();
    }

    private Notification shown(String tag) { return Shadows.shadowOf(nm).getNotification(tag, -1); }

    @Test public void adhanOnPlaysTheAdhan() throws Exception {
        assertTrue(service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General"));
        Notification n = shown(P + "adhan-on");
        assertNotNull(n);
        assertEquals(AdhanSound.CHANNEL, n.getChannelId());
        assertEquals("ファジュルの時間です", n.extras.getString(Notification.EXTRA_TITLE));
        assertEquals(tap, n.contentIntent);
        assertEquals(gone, n.deleteIntent);
        NotificationChannel ch = nm.getNotificationChannel(AdhanSound.CHANNEL);
        assertEquals(NotificationManager.IMPORTANCE_HIGH, ch.getImportance());
        assertEquals("android.resource://" + c.getPackageName() + "/raw/adhan", ch.getSound().toString());
        assertEquals(AudioAttributes.USAGE_NOTIFICATION, ch.getAudioAttributes().getUsage());
        try (InputStream in = c.getContentResolver().openInputStream(ch.getSound())) {
            assertNotNull(in);
            int size = 0; byte[] buf = new byte[65536];
            for (int k; (k = in.read(buf)) > 0; ) size += k;
            assertEquals(692697, size);
        }
        assertTrue(LastArrived.adhan(c));
    }

    /** チャンネルは、作ったときの音の場所をずっとおぼえている。番号で書くと、アプリを新しくしたとき、別のものを指して、音が出なくなる（0.4 で起きた）。 */
    @Test public void theSoundIsRememberedByNameSoAnUpdateDoesNotSilenceIt() {
        AdhanSound.ensureChannel(c);
        String sound = nm.getNotificationChannel(AdhanSound.CHANNEL).getSound().toString();
        assertFalse(sound, sound.contains(String.valueOf(R.raw.adhan)));
        assertFalse(sound, sound.matches(".*/\\d+$"));
    }

    /** 前の版（0.1〜0.4）を入れていたスマホ: 番号で書いたチャンネルは消えて、新しいチャンネルで鳴る。 */
    @Test public void theOldSilentChannelIsReplaced() {
        nm.createNotificationChannel(new NotificationChannel("adhan_v1", "x", NotificationManager.IMPORTANCE_HIGH));
        assertTrue(service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General"));
        assertNull(nm.getNotificationChannel("adhan_v1"));
        assertEquals("adhan_v2", shown(P + "adhan-on").getChannelId());
    }

    @Test public void adhanOffKeepsTheOrdinaryNotification() {
        assertTrue(service.onNotifyNotificationWithChannel(P + "adhan", -1, fromChrome(), "General"));
        Notification n = shown(P + "adhan");
        assertNotNull(n);
        assertFalse(AdhanSound.CHANNEL.equals(n.getChannelId()));
        assertNull(nm.getNotificationChannel(AdhanSound.CHANNEL));
        assertFalse(LastArrived.adhan(c));
    }

    @Test public void adhanChannelTurnedOffStillTellsTheTime() {
        nm.createNotificationChannel(new NotificationChannel(AdhanSound.CHANNEL, "x", NotificationManager.IMPORTANCE_NONE));
        assertTrue(service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General"));
        assertFalse(AdhanSound.CHANNEL.equals(shown(P + "adhan-on").getChannelId()));
    }

    @Test public void allNotificationsBlockedShowsNothing() {
        Shadows.shadowOf(nm).setNotificationsEnabled(false);
        service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General");
        assertNull(shown(P + "adhan-on"));
    }

    @Test public void theNextPrayerReplacesTheLastOne() {
        service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General");
        service.onNotifyNotificationWithChannel(P + "adhan-on", -1, fromChrome(), "General");
        assertEquals(1, Shadows.shadowOf(nm).getAllNotifications().size());
    }
}
