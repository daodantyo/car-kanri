package com.sheerjp.carmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.media.AudioManager;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.shadows.ShadowLooper;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 34, 36})
public class TameshiActivityTest {
    private TameshiActivity a;
    private NotificationManager nm;
    private AudioManager am;

    @Before public void open() {
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        a = Robolectric.setupActivity(TameshiActivity.class);
        nm = a.getSystemService(NotificationManager.class);
        Shadows.shadowOf(nm).setNotificationsEnabled(true);
        am = a.getSystemService(AudioManager.class);
        am.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
        am.setStreamVolume(AudioManager.STREAM_ALARM, 5, 0);
    }

    private static void all(View v, List<TextView> out) {
        if (v instanceof TextView) out.add((TextView) v);
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) all(((ViewGroup) v).getChildAt(i), out);
    }

    private TextView find(String part) {
        List<TextView> l = new ArrayList<>();
        all(a.getWindow().getDecorView(), l);
        for (TextView t : l) if (t.getText().toString().contains(part)) return t;
        return null;
    }

    /** ③を押したときの流れを、サイトを開く画面（LauncherActivity）まで、つづけて動かす。閉じずに残れば、サイトが開く。 */
    @Test public void openAppReallyOpens() {
        find("③ ").performClick();
        Intent i = Shadows.shadowOf(a).getNextStartedActivity();
        assertEquals(LauncherActivity.class.getName(), i.getComponent().getClassName());
        assertFalse(closesByItself(i));
    }

    /** 前の版の③（目印なし）では、ひらいた画面が、すぐ閉じてしまう。 */
    @Test public void withoutTheFlagItClosesByItself() {
        assertTrue(closesByItself(new Intent(a, LauncherActivity.class)));
    }

    /**
     * サイトを開く部品が使う画面・受け口が、ぜんぶ一覧（マニフェスト）にあるか。
     * ないと、本物のスマホでは「そんな画面はない」と止まる（にせものの Android は、止まらずに通してしまうので、ここで確かめる）。
     */
    @Test public void everyPartTheLibraryNeedsIsDeclared() throws Exception {
        String p = "com.google.androidbrowserhelper.trusted.";
        for (String c : new String[]{"ManageDataLauncherActivity", "FocusActivity", "NotificationPermissionRequestActivity"}) {
            assertNotNull(c, a.getPackageManager().getActivityInfo(new ComponentName(a, p + c), 0));
        }
        assertNotNull(a.getPackageManager().getServiceInfo(new ComponentName(a, AdhanDelegationService.class), 0));
    }

    private boolean closesByItself(Intent i) {
        ActivityController<LauncherActivity> c = Robolectric.buildActivity(LauncherActivity.class, i).create();
        LauncherActivity l = c.get();
        if (!l.isFinishing()) { c.destroy(); return false; }
        Intent again = Shadows.shadowOf(l).getNextStartedActivity();   // 自分を、もう1つ開く
        if (again == null) { c.destroy(); return true; }
        ActivityController<LauncherActivity> c2 = Robolectric.buildActivity(LauncherActivity.class, again).create();
        boolean closed = c2.get().isFinishing();
        c2.destroy(); c.destroy();
        return closed;
    }

    private List<ShadowAlarmManager.ScheduledAlarm> alarms() { return Shadows.shadowOf(a.getSystemService(AlarmManager.class)).getScheduledAlarms(); }

    /** ④は、本番と同じ「目ざまし」で、10秒後に鳴らす。 */
    @Test public void setsAnAlarmTenSecondsLaterAndCanCancelIt() {
        long now = System.currentTimeMillis();
        find("④ ").performClick();
        assertEquals(1, alarms().size());
        assertEquals(10000, alarms().get(0).getTriggerAtMs() - now, 2000);
        assertNotNull(find("10秒後に鳴ります"));
        find("■ ").performClick();
        assertEquals(0, alarms().size());
    }

    @Test public void withoutPermissionItSaysSo() {
        Shadows.shadowOf(nm).setNotificationsEnabled(false);
        find("④ ").performClick();
        assertNotNull(find("先に、①を押して"));
        Shadows.shadowOf(nm).setNotificationsEnabled(true);
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            ShadowAlarmManager.setCanScheduleExactAlarms(false);
            find("④ ").performClick();
            assertNotNull(find("先に、②を押して"));
            find("② ").performClick();
            Intent i = Shadows.shadowOf(a).getNextStartedActivity();
            assertEquals("android.settings.REQUEST_SCHEDULE_EXACT_ALARM", i.getAction());
            assertEquals("package:" + a.getPackageName(), i.getDataString());
        }
        assertEquals(0, alarms().size());
    }

    @Test public void silentPhoneOrZeroVolumeSaysWhy() {
        am.setRingerMode(AudioManager.RINGER_MODE_VIBRATE);
        find("④ ").performClick();
        assertNotNull(find("いま、マナーモードです"));
        am.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        find("④ ").performClick();
        assertNotNull(find("いま、おやすみモード"));
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
        assertEquals(0, alarms().size());
    }

    /** つぎの時刻と、記録が、画面に出る。 */
    @Test public void showsTheNextTimeAndTheLog() throws Exception {
        assertNotNull(find("まだ、設定が届いていません"));
        String m; try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(getClass().getResourceAsStream("/messages.txt"), java.nio.charset.StandardCharsets.UTF_8))) { m = r.readLine(); }
        assertTrue(AdhanPlan.receive(a, m.substring(8)));
        ShadowLooper.idleMainLooper(3, TimeUnit.SECONDS);
        String s = find("【つぎのアザーン】").getText().toString();
        assertTrue(s, s.matches("(?s).*\\d+/\\d+ \\d+:\\d\\d  .+の時間です"));
        assertTrue(find("【きろく】").getText().toString().contains("目ざましを、ON にした"));
    }

    @Test public void opensTheSiteWithTheMark() {
        find("③ ").performClick();
        assertEquals(LauncherActivity.class.getName(), Shadows.shadowOf(a).getNextStartedActivity().getComponent().getClassName());
        assertEquals("https://muslimsupportjapan.com/?app=3", a.getString(R.string.site_url));
        assertTrue(a.getString(R.string.asset_statements).contains("\"site\":\"https://muslimsupportjapan.com\""));
    }

    @Test public void showsThePhoneState() {
        String s = find("【スマホの様子】").getText().toString();
        for (String k : new String[]{"通知の許可：", "目ざましの許可：ある", "お祈りのお知らせ：ON", "音のモード：", "おやすみモード：OFF", "アラームの音量：", "電池の制限：ない", "サイトとのつながり：", "さいごに届いた通知：まだ、ない", "Android "}) assertTrue(k + " / " + s, s.contains(k));
    }

    /** 新しい住所を開く。前の住所も、信頼する住所に入っている（写真などを運ぶとき、アプリの中で開くため） */
    @Test public void opensTheNewAddressAndTrustsTheOldOne() throws Exception {
        String now = "https://muslimsupportjapan.com", old = "https://car-kanri-sigma.vercel.app";
        assertEquals(now + "/?app=3", a.getString(R.string.site_url));
        org.json.JSONArray st = new org.json.JSONArray(a.getString(R.string.asset_statements));
        assertEquals(2, st.length());
        for (int i = 0; i < 2; i++) {
            org.json.JSONObject o = st.getJSONObject(i);
            assertEquals("delegate_permission/common.handle_all_urls", o.getJSONArray("relation").getString(0));
            assertEquals("web", o.getJSONObject("target").getString("namespace"));
            assertEquals(i == 0 ? now : old, o.getJSONObject("target").getString("site"));
        }
        android.os.Bundle m = a.getPackageManager().getActivityInfo(new ComponentName(a, LauncherActivity.class), android.content.pm.PackageManager.GET_META_DATA).metaData;
        assertEquals(now + "/?app=3", m.getString("android.support.customtabs.trusted.DEFAULT_URL"));
        String[] more = a.getResources().getStringArray(m.getInt("android.support.customtabs.trusted.ADDITIONAL_TRUSTED_ORIGINS"));
        assertEquals(1, more.length);
        assertEquals(old, more[0]);
    }
}
