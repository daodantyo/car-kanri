package com.sheerjp.carmanager;

import android.Manifest;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.verify.domain.DomainVerificationManager;
import android.content.pm.verify.domain.DomainVerificationUserState;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.core.app.NotificationManagerCompat;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** ためしの画面（持ち主だけが使う。日本語だけ）。上から順に押すと、お祈りの時間に、アザーンが自動で鳴るかを、確かめられる。 */
public class TameshiActivity extends Activity {
    private static final int WAIT = 10;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView say, next, log, info;
    private Button allow, alarm;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        AdhanSound.ensureChannel(this);
        AdhanSound.ensureAlarmChannel(this);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setPadding(dp(20), dp(20), dp(20), dp(28));

        v.addView(text("アザーンのためし", 26, true, "#0B4D33"));
        v.addView(text("上から順に、押してください。", 17, false, "#475569"));
        allow = button("", "#0B4D33", x -> askPermission());
        v.addView(allow);
        alarm = button("", "#0B4D33", x -> askAlarm());
        v.addView(alarm);
        v.addView(button("③ アプリを開く", "#0F766E", x -> openApp()));
        next = box("#ECFDF5", "#0B4D33");
        next.setTextSize(18);
        v.addView(next);
        v.addView(button("④ 10秒後に、アザーンを鳴らす", "#0B4D33", x -> test()));
        say = text("④を押したら、すぐ画面を消して、待ってください。", 17, false, "#0F172A");
        v.addView(say);
        v.addView(button("■ 音を止める", "#64748B", x -> stop()));
        log = box("#FFFFFF", "#CBD5E1");
        v.addView(log);
        info = box("#FFFFFF", "#CBD5E1");
        v.addView(info);

        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(Color.parseColor("#F4F0E4"));
        s.setClipToPadding(false);
        s.addView(v);
        s.setOnApplyWindowInsetsListener((w, in) -> {
            w.setPadding(0, in.getSystemWindowInsetTop(), 0, in.getSystemWindowInsetBottom());
            return in;
        });
        setContentView(s);
        if (Build.VERSION.SDK_INT >= 26) s.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    @Override
    protected void onResume() { super.onResume(); AdhanPlan.schedule(this); handler.removeCallbacksAndMessages(null); look(); }

    @Override
    protected void onPause() { handler.removeCallbacksAndMessages(null); super.onPause(); }

    /** 見ている間、2秒ごとに、書き直す。 */
    private void look() { refresh(); handler.postDelayed(this::look, 2000); }

    @Override
    public void onRequestPermissionsResult(int c, String[] p, int[] r) { super.onRequestPermissionsResult(c, p, r); AdhanPlan.schedule(this); refresh(); }

    private boolean notifyOn() { return NotificationManagerCompat.from(this).areNotificationsEnabled(); }

    /**
     * サイトを開く。FLAG_ACTIVITY_NEW_TASK が要る。ないと、LauncherActivity が「自分をもう1つ開いて、自分は閉じる」をして、
     * もう1つのほうも「もう開いている」と思って閉じるので、何も出ない（2026-12-25 に、本物のスマホで起きた）。
     */
    private void openApp() {
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.site_url)), this, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private void askPermission() {
        if (notifyOn()) { say.setText("通知は、もう許可されています。②へ進んでください。"); return; }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) || !getPreferences(MODE_PRIVATE).getBoolean("asked", false))) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
            return;
        }
        // 前に断ったあとは、もう聞けないので、このアプリの通知の設定を開く
        Intent i = Build.VERSION.SDK_INT >= 26
                ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
                : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
        startActivity(i);
    }

    private void askAlarm() {
        if (AdhanPlan.allowed(this)) { say.setText("目ざましは、もう許可されています。③へ進んでください。"); return; }
        startActivity(AlarmPermissionActivity.ask(getPackageName()));
    }

    /** いま、鳴らせない理由。なければ null */
    private String why() {
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (!notifyOn()) return "先に、①を押して、通知を許可してください。";
        if (!AdhanPlan.allowed(this)) return "先に、②を押して、目ざましを許可してください。";
        if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return "いま、マナーモードです。マナーモードをやめてから、もう一度④を押してください。";
        if (rest()) return "いま、おやすみモード（サイレント）です。やめてから、もう一度④を押してください。";
        if (am.getStreamVolume(AudioManager.STREAM_ALARM) == 0) return "アラームの音量が0です。スマホの設定で「アラームの音量」を上げてから、もう一度④を押してください。";
        return null;
    }

    private boolean rest() {
        int f = getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        return f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
    }

    private void test() {
        String w = why();
        if (w == null && !AdhanPlan.ringSoon(this, WAIT * 1000L, "アザーンのためし")) w = "目ざましを入れられませんでした。";
        say.setText(w != null ? w : "10秒後に鳴ります。すぐ画面を消して、最後まで（約1分26秒）鳴るか、聞いてください。");
        refresh();
    }

    private void stop() {
        AdhanPlan.cancelSoon(this);
        AdhanService.stopNow();
        say.setText("止めました。");
    }

    private static String when(long ms, String f) { return new SimpleDateFormat(f, Locale.JAPAN).format(new Date(ms)); }

    /** 写真を送ってもらえば、うまくいかない理由が分かるように、つぎの時刻・記録・スマホの様子を出す。 */
    private void refresh() {
        allow.setText(notifyOn() ? "① 通知は、許可ずみ ✓" : "① 通知を許可する");
        alarm.setText(AdhanPlan.allowed(this) ? "② 目ざましは、許可ずみ ✓" : "② 目ざましを許可する");
        AdhanPlan.Cfg g = AdhanPlan.read(this);
        long[] n = AdhanPlan.next(this, System.currentTimeMillis());
        next.setText("【つぎのアザーン】\n" + (g == null ? "まだ、設定が届いていません。③を押して、お祈りの画面で、スイッチを2つとも ON にしてください。"
                : !g.on ? "OFF になっています。③を押して、お祈りの画面で、スイッチを2つとも ON にしてください。"
                : !AdhanPlan.active(this) ? "①と②の許可が、まだです。"
                : n == null ? "時刻を計算できませんでした。" : when(n[0] * 60000L, "M/d H:mm") + "  " + g.titles[(int) n[1]]));
        String l = AdhanLog.all(this);
        log.setText("【きろく】（新しい順）\n" + (l.isEmpty() ? "まだ、ない" : l));

        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        int mode = am.getRingerMode();
        String m = mode == AudioManager.RINGER_MODE_NORMAL ? "ふつう（鳴る）" : mode == AudioManager.RINGER_MODE_VIBRATE ? "バイブ（鳴らない）" : "サイレント（鳴らない）";
        long at = LastArrived.at(this);
        boolean limited = Build.VERSION.SDK_INT >= 28 && getSystemService(ActivityManager.class).isBackgroundRestricted();
        info.setText("【スマホの様子】\n通知の許可：" + (notifyOn() ? "ある" : "ない")
                + "\n目ざましの許可：" + (AdhanPlan.allowed(this) ? "ある" : "ない")
                + "\nお祈りのお知らせ：" + (AdhanSound.on(this, AdhanSound.ALARM_CHANNEL) ? "ON" : "OFF（スマホの設定で止まっています）")
                + "\n音のモード：" + m
                + "\nおやすみモード：" + (rest() ? "ON（鳴らない）" : "OFF")
                + "\nアラームの音量：" + am.getStreamVolume(AudioManager.STREAM_ALARM) + " / " + am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
                + "\n電池の制限：" + (limited ? "ある（鳴らないことがあります）" : "ない")
                + "\nサイトとのつながり：" + link()
                + "\nさいごに届いた通知：" + (at == 0 ? "まだ、ない" : when(at, "M/d H:mm:ss"))
                + "\nAndroid " + Build.VERSION.RELEASE + " ・ " + Build.MODEL + " ・ 版 " + version());
    }

    private String link() {
        if (Build.VERSION.SDK_INT < 31) return "この Android では、分かりません";
        try {
            DomainVerificationUserState st = getSystemService(DomainVerificationManager.class).getDomainVerificationUserState(getPackageName());
            Integer s = st == null ? null : st.getHostToStateMap().get(getString(R.string.site_host));
            return s == null ? "ない" : s == DomainVerificationUserState.DOMAIN_STATE_VERIFIED ? "OK"
                    : s == DomainVerificationUserState.DOMAIN_STATE_SELECTED ? "自分で選んだ" : "まだ";
        } catch (Exception e) { return "分かりません"; }
    }

    private String version() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "?"; }
    }

    private int dp(int x) { return Math.round(x * getResources().getDisplayMetrics().density); }

    private TextView box(String fill, String line) {
        TextView t = text("", 15, false, "#334155");
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(fill)); g.setCornerRadius(dp(14)); g.setStroke(dp(1), Color.parseColor(line));
        t.setBackground(g);
        t.setPadding(dp(14), dp(12), dp(14), dp(12));
        t.setLineSpacing(0, 1.35f);
        t.setLayoutParams(lp(16));
        return t;
    }

    private TextView text(String s, int sp, boolean bold, String color) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(sp); t.setTextColor(Color.parseColor(color));
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setLayoutParams(lp(6));
        return t;
    }

    private Button button(String s, String color, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s); b.setAllCaps(false); b.setTextSize(19); b.setTextColor(Color.WHITE); b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setGravity(Gravity.CENTER); b.setPadding(dp(14), dp(14), dp(14), dp(14));
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.parseColor(color)); g.setCornerRadius(dp(16));
        b.setBackground(g); b.setStateListAnimator(null); b.setOnClickListener(l); b.setLayoutParams(lp(14));
        return b;
    }

    private LinearLayout.LayoutParams lp(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(top);
        return p;
    }
}
