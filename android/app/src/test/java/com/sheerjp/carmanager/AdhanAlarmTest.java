package com.sheerjp.carmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Parcelable;
import android.service.notification.StatusBarNotification;
import android.util.Base64;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.shadows.ShadowLooper;
import org.robolectric.shadows.ShadowMediaPlayer;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.TimeUnit;

/** お祈りの目ざまし: サイトから設定を受け取る → 目ざましを入れる → 時刻に流す → つぎを入れる。鳴らさないとき・止めるとき・予備のときも。 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 33, 34, 36})
public class AdhanAlarmTest {
    private static final String O = "p#https://muslimsupportjapan.com/#1";   // 本物の Chrome の形（手元の Chrome の記録で確かめた）
    private Context c;
    private AlarmManager am;
    private NotificationManager nm;
    private AudioManager audio;
    private AdhanDelegationService sites;
    private MediaPlayer player;

    @Before public void start() {
        c = RuntimeEnvironment.getApplication();
        am = c.getSystemService(AlarmManager.class);
        nm = c.getSystemService(NotificationManager.class);
        audio = c.getSystemService(AudioManager.class);
        Shadows.shadowOf(nm).setNotificationsEnabled(true);
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        audio.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
        audio.setMode(AudioManager.MODE_NORMAL);
        audio.setStreamVolume(AudioManager.STREAM_ALARM, 5, 0);
        ShadowMediaPlayer.setMediaInfoProvider(d -> new ShadowMediaPlayer.MediaInfo(86000, 0));
        ShadowMediaPlayer.setCreateListener((p, s) -> player = p);
        sites = Robolectric.setupService(AdhanDelegationService.class);
    }

    @After public void end() { ShadowMediaPlayer.setCreateListener(null); }

    private static String[] fromThePage() throws Exception {
        try (BufferedReader r = new BufferedReader(new InputStreamReader(AdhanAlarmTest.class.getResourceAsStream("/messages.txt"), StandardCharsets.UTF_8))) {
            return new String[]{r.readLine(), r.readLine()};
        }
    }

    private boolean site(String tag) { return sites.onNotifyNotificationWithChannel(O + tag, -1, chrome("x"), "General"); }
    private static String msg(String json) { return "msj-cfg:" + Base64.encodeToString(json.getBytes(StandardCharsets.UTF_8), Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING); }
    private Notification chrome(String title) { return new Notification.Builder(c, "s").setSmallIcon(R.drawable.ic_notify).setContentTitle(title).build(); }
    private List<ShadowAlarmManager.ScheduledAlarm> alarms() { return Shadows.shadowOf(am).getScheduledAlarms(); }
    private Notification shown() { return Shadows.shadowOf(nm).getNotification(AdhanService.ID); }
    private boolean logged(String s) { return AdhanLog.all(c).contains(s); }

    /** 目ざましの時刻が来たことにする。AdhanService が始まれば、それを返す。 */
    private ServiceController<AdhanService> ring(long at, int k) {
        new AdhanAlarmReceiver().onReceive(c, new Intent(AdhanPlan.RING).putExtra("at", at).putExtra("k", k));
        Intent i = Shadows.shadowOf(RuntimeEnvironment.getApplication()).getNextStartedService();
        if (i == null) return null;
        ServiceController<AdhanService> s = Robolectric.buildService(AdhanService.class, i).create();
        s.get().onStartCommand(i, 0, 1);
        ShadowLooper.idleMainLooper(300, TimeUnit.MILLISECONDS);
        return s;
    }
    private long nowMin() { return System.currentTimeMillis() / 60000; }
    private void on() throws Exception { assertTrue(site(fromThePage()[0])); }

    // ---- 設定の受けわたし ----
    @Test public void thePagesOwnMessageSetsTheNextAlarm() throws Exception {
        on();
        AdhanPlan.Cfg g = AdhanPlan.read(c);
        assertTrue(g.on);
        assertEquals(35.68, g.lat, 0); assertEquals(9, g.tz, 0);
        assertEquals("ファジュルの時間です", g.titles[0]); assertEquals("止める", g.stop);
        assertEquals(1, alarms().size());
        long[] n = AdhanPlan.next(c, System.currentTimeMillis());
        assertEquals(n[0] * 60000L, alarms().get(0).getTriggerAtMs());
        assertEquals(AlarmManager.RTC_WAKEUP, alarms().get(0).getType());
        assertTrue(alarms().get(0).isAllowWhileIdle());
        assertTrue("delivered first, even when the phone is busy", (Shadows.shadowOf(alarms().get(0).operation).getSavedIntent().getFlags() & Intent.FLAG_RECEIVER_FOREGROUND) != 0);
        assertTrue(n[0] * 60000L > System.currentTimeMillis() && n[0] - nowMin() < 1440);
        assertEquals("nothing is shown for a message", 0, Shadows.shadowOf(nm).getAllNotifications().size());
        on();
        assertEquals("the same settings again: still one alarm", 1, alarms().size());
    }

    @Test public void anotherLanguageArrivesWhole() throws Exception {
        assertTrue(site(fromThePage()[1]));
        assertEquals("روکیں", AdhanPlan.read(c).stop);
        assertTrue(AdhanPlan.read(c).titles[4].contains("وقت"));
    }

    @Test public void offRemovesTheAlarmAndStopsTheSound() throws Exception {
        on();
        ServiceController<AdhanService> s = ring(nowMin(), 2);
        assertTrue(AdhanService.playing());
        assertTrue(site(msg("{\"v\":1,\"on\":0}")));
        ShadowLooper.idleMainLooper();
        assertEquals(0, alarms().size());
        assertFalse(AdhanService.playing());
        assertNull(AdhanPlan.next(c, System.currentTimeMillis()));
        s.destroy();
    }

    @Test public void brokenMessagesChangeNothing() throws Exception {
        on();
        String was = AdhanPlan.read(c).titles[0];
        for (String j : new String[]{"", "{", "[]", "{\"v\":2,\"on\":0}", "{\"v\":1}", "{\"v\":1,\"on\":1}", "{\"v\":1,\"on\":1,\"lat\":95,\"lng\":0,\"tz\":0,\"z\":\"\",\"t\":[\"a\",\"b\",\"c\",\"d\",\"e\"],\"s\":\"x\"}",
                "{\"v\":1,\"on\":1,\"lat\":5,\"lng\":0,\"tz\":0,\"z\":\"a b\",\"t\":[\"a\",\"b\",\"c\",\"d\",\"e\"],\"s\":\"x\"}", "{\"v\":1,\"on\":1,\"lat\":5,\"lng\":0,\"tz\":0,\"z\":\"\",\"t\":[\"a\",\"b\"],\"s\":\"x\"}"}) assertTrue(site(msg(j)));
        assertTrue(site("msj-cfg:***"));
        assertEquals(was, AdhanPlan.read(c).titles[0]);
        assertEquals(1, alarms().size());
    }

    @Test public void onlyOurAddressMayTalkToTheApp() {
        String m = msg("{\"v\":1,\"on\":1,\"lat\":5,\"lng\":0,\"tz\":0,\"z\":\"\",\"t\":[\"a\",\"b\",\"c\",\"d\",\"e\"],\"s\":\"x\"}");
        for (String h : new String[]{"p#https://car-kanri-sigma.vercel.app/#1", "p#https://car-kanri-sigma.vercel.app#1", "p#https://evil.example/#1", "p#https://muslimsupportjapan.com.evil.example/#1", "p#https://muslimsupportjapan.com/#0", "p#https://evil.example/#1p#https://muslimsupportjapan.com/#1", "n#https://muslimsupportjapan.com/#1", "p#http://muslimsupportjapan.com/#1"}) {
            assertNull(AdhanDelegationService.own(c, h + m));
        }
        assertNull(AdhanPlan.read(c));
    }

    @Test public void everyShapeOfTheNameIsUnderstood() {
        for (String h : new String[]{"p#https://muslimsupportjapan.com/#1", "p#https://muslimsupportjapan.com#1", "pb#https://muslimsupportjapan.com/#1"}) assertEquals("msj-stop", AdhanDelegationService.own(c, h + "msj-stop"));
        assertNull(AdhanDelegationService.own(c, null));
        assertEquals("the place is never written in the log", "p#https://muslimsupportjapan.com/#1msj-cfg:…", AdhanDelegationService.shape(O + "msj-cfg:eyJsYXQiOjM1"));
    }

    // ---- 許可 ----
    @Test public void withoutPermissionThereIsNoAlarmAndTheNotificationRings() throws Exception {
        if (Build.VERSION.SDK_INT < 31) return;
        ShadowAlarmManager.setCanScheduleExactAlarms(false);
        on();
        assertEquals(0, alarms().size());
        assertFalse(AdhanPlan.active(c));
        assertTrue(site("adhan-on"));
        assertEquals(AdhanSound.CHANNEL, Shadows.shadowOf(nm).getNotification(O + "adhan-on", -1).getChannelId());
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        new RescheduleReceiver().onReceive(c, new Intent("android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"));
        assertEquals("allowed later: the alarm is set at once", 1, alarms().size());
    }

    @Test public void theAlarmComesBackAfterARestartOrAnUpdate() throws Exception {
        on();
        for (String a : new String[]{Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_TIME_CHANGED}) {
            am.cancel(alarms().get(0).operation);
            assertEquals(0, alarms().size());
            new RescheduleReceiver().onReceive(c, new Intent(a));
            assertEquals(a, 1, alarms().size());
        }
        Shadows.shadowOf(nm).setNotificationsEnabled(false);
        AdhanPlan.schedule(c);
        assertEquals("notifications blocked: no alarm", 0, alarms().size());
    }

    // ---- 流す ----
    @Test public void atThePrayerTimeItPlaysToTheEnd() throws Exception {
        on();
        long at = nowMin();
        ServiceController<AdhanService> s = ring(at, 2);
        assertTrue(AdhanService.playing());
        assertTrue(player.isPlaying());
        assertEquals(AudioAttributes.USAGE_ALARM, Shadows.shadowOf(player).getAudioAttributes().getUsage());
        Notification n = shown();
        assertEquals("アスルの時間です", n.extras.getString(Notification.EXTRA_TITLE));
        assertEquals(1, n.actions.length); assertEquals("■ 止める", n.actions[0].title.toString());
        assertNotNull(n.contentIntent);
        assertEquals(AdhanSound.ALARM_CHANNEL, n.getChannelId());
        assertNull("the channel itself is silent (the app plays)", nm.getNotificationChannel(AdhanSound.ALARM_CHANNEL).getSound());
        assertEquals("the next prayer is already set", 1, alarms().size());
        assertTrue(alarms().get(0).getTriggerAtMs() > at * 60000L);
        ShadowLooper.idleMainLooper(87, TimeUnit.SECONDS);
        assertFalse(AdhanService.playing());
        assertTrue(AdhanLog.all(c), logged("最後まで流した"));
        assertEquals("the notice stays, without the stop button", null, shown().actions);
        assertTrue(Shadows.shadowOf(s.get()).isStoppedBySelf());
        assertNull("the same prayer never rings twice", ring(at, 2));
        s.destroy();
    }

    @Test public void anotherNotificationDoesNotStopIt() throws Exception {
        on();
        ServiceController<AdhanService> s = ring(nowMin(), 1);
        nm.notify("line", 5, chrome("LINE"));
        assertTrue(site("adhan-on"));   // サーバーからの、同じお祈りの通知
        ShadowLooper.idleMainLooper(20, TimeUnit.SECONDS);
        assertTrue(player.isPlaying());
        assertNull("the server's notification is not shown on top", Shadows.shadowOf(nm).getNotification(O + "adhan-on", -1));
        assertTrue("but Chrome is told it is there", has(O + "adhan-on"));
        s.destroy();
        assertTrue(logged("とちゅうで、スマホに止められた"));
    }

    private boolean has(String tag) {
        for (Parcelable p : sites.onGetActiveNotifications()) if (tag.equals(((StatusBarNotification) p).getTag())) return true;
        return false;
    }

    @Test public void stopButtonsStopIt() throws Exception {
        on();
        ServiceController<AdhanService> s = ring(nowMin(), 0);
        s.get().onStartCommand(new Intent("com.sheerjp.carmanager.STOP"), 0, 2);
        assertFalse(AdhanService.playing()); assertNotNull(shown()); assertTrue(logged("止めた"));
        s.destroy();
        s = ring(nowMin() + 1, 1);
        assertTrue(site("msj-stop")); ShadowLooper.idleMainLooper();
        assertFalse(AdhanService.playing());
        s.destroy();
        s = ring(nowMin() + 2, 2);
        assertTrue(site("adhan-on"));
        sites.onCancelNotification(O + "adhan-on", -1); ShadowLooper.idleMainLooper();   // 画面の「止める」（通知を消す）
        assertFalse(AdhanService.playing()); assertFalse(has(O + "adhan-on"));
        s.destroy();
        s = ring(nowMin() + 3, 3);
        s.get().onStartCommand(new Intent("com.sheerjp.carmanager.SWIPE"), 0, 2);
        assertFalse(AdhanService.playing());
        s.destroy();
    }

    @Test public void silentModesShowTheNoticeWithoutSound() throws Exception {
        on();
        long at = nowMin();
        audio.setRingerMode(AudioManager.RINGER_MODE_VIBRATE);
        quiet(at, "マナーモードなので"); audio.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        quiet(at + 1, "おやすみモードなので"); nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
        audio.setMode(AudioManager.MODE_IN_CALL);
        quiet(at + 2, "電話中なので"); audio.setMode(AudioManager.MODE_NORMAL);
    }
    private void quiet(long at, String why) {
        player = null; nm.cancelAll();
        ServiceController<AdhanService> s = ring(at, 4);
        assertNull(player); assertFalse(AdhanService.playing()); assertNotNull(shown()); assertTrue(AdhanLog.all(c), logged(why));
        s.destroy();
    }

    @Test public void aCallInTheMiddleStopsIt() throws Exception {
        on();
        ServiceController<AdhanService> s = ring(nowMin(), 3);
        ShadowLooper.idleMainLooper(5, TimeUnit.SECONDS);
        audio.setMode(AudioManager.MODE_RINGTONE);
        ShadowLooper.idleMainLooper(2, TimeUnit.SECONDS);
        assertFalse(AdhanService.playing()); assertTrue(logged("とちゅうで電話中になったので、止めた"));
        s.destroy();
    }

    /** 音の部品がこわれて、終わりの知らせが来なくても、ずっと残らない。 */
    @Test public void aStuckPlayerEndsByItself() throws Exception {
        ShadowMediaPlayer.setMediaInfoProvider(d -> new ShadowMediaPlayer.MediaInfo(3600000, 0));
        on();
        ServiceController<AdhanService> s = ring(nowMin(), 3);
        ShadowLooper.idleMainLooper(200, TimeUnit.SECONDS);
        assertTrue(AdhanService.playing());
        ShadowLooper.idleMainLooper(60, TimeUnit.SECONDS);
        assertFalse(AdhanService.playing()); assertTrue(AdhanLog.all(c), logged("終わらないので、止めた"));
        s.destroy();
    }

    @Test public void tooLateOrSwitchedOffStaysSilent() throws Exception {
        on();
        assertNull(ring(nowMin() - 30, 1));
        assertTrue(logged("20分すぎていたので、鳴らさなかった"));
        assertEquals(1, alarms().size());
        site(msg("{\"v\":1,\"on\":0}"));
        assertNull(ring(nowMin(), 2));
    }

    // ---- 予備の通知 ----
    @Test public void aNotificationForAnotherTimeStillRings() throws Exception {
        on();
        long[] n = AdhanPlan.next(c, System.currentTimeMillis());
        if (n[0] - nowMin() < 5) return;   // ちょうど、つぎのお祈りの直前に試験したとき
        assertTrue(site("adhan-on"));
        assertEquals(AdhanSound.CHANNEL, Shadows.shadowOf(nm).getNotification(O + "adhan-on", -1).getChannelId());
    }

    /** スマホが目ざましを消していても、通知が届いたら、鳴らし直す。もう鳴らしたお祈りは、鳴らさない。 */
    @Test public void aNotificationBringsBackALostAlarm() throws Exception {
        on();
        long[] n = AdhanPlan.next(c, System.currentTimeMillis());
        am.cancel(alarms().get(0).operation);
        AdhanPlan.makeSure(c, n[0] * 60000L - 90000);
        assertEquals("a minute before: the usual alarm is set again", n[0] * 60000L, alarms().get(0).getTriggerAtMs());
        am.cancel(alarms().get(0).operation);
        AdhanPlan.makeSure(c, n[0] * 60000L + 3000);
        assertEquals("just after: rings at once", n[0] * 60000L + 8000, alarms().get(0).getTriggerAtMs());
        am.cancel(alarms().get(0).operation);
        AdhanPlan.fired(c, n[0]);
        AdhanPlan.makeSure(c, n[0] * 60000L + 3000);
        assertEquals("already rung: nothing", 0, alarms().size());
    }

    @Test public void theTestNotificationGoesThroughTheAlarm() throws Exception {
        on();
        assertTrue(sites.onNotifyNotificationWithChannel(O + "adhan-test-on", -1, chrome("ためしの通知です"), "General"));
        assertEquals(2, alarms().size());
        assertNull(Shadows.shadowOf(nm).getNotification(O + "adhan-test-on", -1));
        new AdhanAlarmReceiver().onReceive(c, new Intent(AdhanPlan.RING).putExtra("k", -1).putExtra("title", "ためしの通知です"));
        assertEquals("ためしの通知です", Shadows.shadowOf(RuntimeEnvironment.getApplication()).getNextStartedService().getStringExtra("title"));
    }

    @Test public void theLogKeepsTheLastTwenty() {
        for (int i = 0; i < 30; i++) AdhanLog.add(c, "n" + i);
        String[] l = AdhanLog.all(c).split("\n");
        assertEquals(20, l.length); assertTrue(l[0].endsWith("n29")); assertTrue(l[19].endsWith("n10"));
    }
}
