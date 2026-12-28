package com.sheerjp.carmanager;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Base64;

import androidx.core.app.NotificationManagerCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * お祈りの目ざまし。サイトから受け取った設定（場所・ON/OFF・言葉）で時刻を計算して、いつも「つぎの1回」だけを、スマホの目ざまし（AlarmManager）に入れておく。
 * 鳴ったら、つぎを入れる。設定は、このスマホの中だけに置く（どこにも送らない）。
 */
final class AdhanPlan {
    static final String RING = "com.sheerjp.carmanager.RING";
    private static final int DAYS = 3;
    static final long LATE_MAX = 20 * 60000L;

    private AdhanPlan() {}

    /** サイトから受け取った設定。 */
    static final class Cfg {
        boolean on;
        double lat, lng, tz;
        String zone, stop;
        final String[] titles = new String[5];
    }

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("plan", Context.MODE_PRIVATE); }

    /** サイトの覚え書き（base64url の JSON）を受け取る。形がおかしいものは、受け取らない。 */
    static boolean receive(Context c, String text) {
        String json;
        try { json = new String(Base64.decode(text, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING), StandardCharsets.UTF_8); } catch (IllegalArgumentException e) { return false; }
        Cfg was = read(c), now = parse(json);
        if (now == null) return false;
        p(c).edit().putString("cfg", json).apply();
        if (was == null || was.on != now.on) AdhanLog.add(c, now.on ? "目ざましを、ON にした" : "目ざましを、OFF にした");
        if (!now.on) AdhanService.stopNow();
        schedule(c);
        return true;
    }

    static Cfg read(Context c) { String s = p(c).getString("cfg", null); return s == null ? null : parse(s); }

    private static String clean(String s, int max) {
        s = s.replaceAll("[\\p{Cntrl}\\u200b\\u202a-\\u202e\\u2066-\\u2069]", " ").trim();
        return s.length() > max ? s.substring(0, max) : s;
    }

    static Cfg parse(String json) {
        try {
            JSONObject o = new JSONObject(json);
            Cfg g = new Cfg();
            if (o.getInt("v") != 1) return null;
            g.on = o.getInt("on") == 1;
            if (!g.on) return g;
            g.lat = o.getDouble("lat"); g.lng = o.getDouble("lng"); g.tz = o.getDouble("tz");
            if (!(Math.abs(g.lat) <= 90 && Math.abs(g.lng) <= 180 && Math.abs(g.tz) <= 14)) return null;
            g.zone = o.optString("z", "");
            if (!g.zone.matches("[A-Za-z0-9_+/\\-]{0,64}")) return null;
            JSONArray t = o.getJSONArray("t");
            if (t.length() != 5) return null;
            for (int i = 0; i < 5; i++) { g.titles[i] = clean(t.getString(i), 80); if (g.titles[i].isEmpty()) return null; }
            g.stop = clean(o.getString("s"), 30);
            return g.stop.isEmpty() ? null : g;
        } catch (JSONException e) { return null; }
    }

    /** 時間ぴったりの目ざましを、使ってよいか（Android 12 から、使う人の許可が要る）。 */
    static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    /** 目ざましのほうで鳴らす様子になっているか。だめなら、今までどおり、通知の音で鳴らす。 */
    static boolean active(Context c) {
        Cfg g = read(c);
        return g != null && g.on && allowed(c) && NotificationManagerCompat.from(c).areNotificationsEnabled() && AdhanSound.on(c, AdhanSound.ALARM_CHANNEL);
    }

    private static PendingIntent intent(Context c, int code, long atMin, int k, String title, int flags) {
        // 優先の列で届けてもらう。付けないと、スマホが忙しいとき（電源を入れた直後など）に、ほかの用事のあとに回されて、何分もおくれる（Android 9 で確かめた）
        Intent i = new Intent(c, AdhanAlarmReceiver.class).setAction(RING).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).putExtra("at", atMin).putExtra("k", k).putExtra("title", title);
        return PendingIntent.getBroadcast(c, code, i, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    /** つぎのお祈り。[1970年からの分, 番号]。なければ null */
    static long[] next(Context c, long nowMs) {
        Cfg g = read(c);
        if (g == null || !g.on) return null;
        List<long[]> l = PrayerTimes.upcoming(g.lat, g.lng, g.zone, g.tz, nowMs, DAYS);
        long done = p(c).getLong("fired", 0);
        for (long[] x : l) if (x[0] != done) return x;
        return null;
    }

    /** つぎの1回を、目ざましに入れる（前に入れたものは、入れかわる）。OFF・許可なしのときは、消す。 */
    static void schedule(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long[] n = active(c) ? next(c, System.currentTimeMillis()) : null;
        PendingIntent old = intent(c, 1, 0, 0, null, PendingIntent.FLAG_NO_CREATE);
        if (n == null) {
            if (old != null) { am.cancel(old); old.cancel(); }
            return;
        }
        set(c, am, n[0] * 60000L, intent(c, 1, n[0], (int) n[1], null, PendingIntent.FLAG_UPDATE_CURRENT));
    }

    private static boolean set(Context c, AlarmManager am, long at, PendingIntent pi) {
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); return true; }
        catch (SecurityException e) { AdhanLog.add(c, "目ざましの許可が、なくなっている"); return false; }
    }

    /** ためしに、少しあとに鳴らす（本番と、同じ道を通る）。 */
    static boolean ringSoon(Context c, long ms, String title) {
        return allowed(c) && set(c, c.getSystemService(AlarmManager.class), System.currentTimeMillis() + ms, intent(c, 2, 0, -1, title, PendingIntent.FLAG_UPDATE_CURRENT));
    }

    static void cancelSoon(Context c) {
        PendingIntent pi = intent(c, 2, 0, 0, null, PendingIntent.FLAG_NO_CREATE);
        if (pi != null) { c.getSystemService(AlarmManager.class).cancel(pi); pi.cancel(); }
    }

    static void fired(Context c, long atMin) { p(c).edit().putLong("fired", atMin).apply(); }
    static long lastFired(Context c) { return p(c).getLong("fired", 0); }

    /** いま届いたお祈りの通知は、目ざましのほうで、もう鳴らした（または、すぐ鳴らす）ものか。 */
    static boolean covers(Context c, long nowMs) {
        if (Math.abs(nowMs - lastFired(c) * 60000L) < LATE_MAX) return true;
        long[] n = next(c, nowMs - 60000L);
        return n != null && n[0] * 60000L - nowMs < 3 * 60000L;
    }

    /** 通知が届いたのに、まだ鳴らしていないとき（スマホが目ざましを消していた、など）のために、目ざましを入れ直す。同じお祈りで、2回は鳴らない。 */
    static void makeSure(Context c, long nowMs) {
        if (Math.abs(nowMs - lastFired(c) * 60000L) < LATE_MAX) return;
        long[] n = next(c, nowMs - 60000L);
        if (n == null) return;
        if (n[0] * 60000L > nowMs) schedule(c);
        else set(c, c.getSystemService(AlarmManager.class), nowMs + 5000, intent(c, 3, n[0], (int) n[1], null, PendingIntent.FLAG_UPDATE_CURRENT));
    }
}
