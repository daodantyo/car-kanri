package com.sheerjp.carmanager;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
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

import com.google.androidbrowserhelper.trusted.LauncherActivity;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** ためしの画面（持ち主だけが使う。日本語だけ）。上から順に押すと、アザーンが自動で鳴るかを、確かめられる。 */
public class TameshiActivity extends Activity {
    private static final String TAG = "p#tameshi#1adhan-test-on";
    private static final int WAIT = 10;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView say, info;
    private Button allow;
    private int left = 0;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        AdhanSound.ensureChannel(this);
        LinearLayout v = new LinearLayout(this);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setPadding(dp(20), dp(20), dp(20), dp(28));

        v.addView(text("アザーンのためし", 26, true, "#0B4D33"));
        v.addView(text("上から順に、押してください。", 17, false, "#475569"));
        allow = button("① 通知を許可する", "#0B4D33", x -> askPermission());
        v.addView(allow);
        v.addView(button("② 10秒後に、アザーンを鳴らす", "#0B4D33", x -> startCount()));
        say = text("②を押したら、すぐ画面を消して、待ってください。", 17, false, "#0F172A");
        v.addView(say);
        v.addView(button("■ 音を止める", "#64748B", x -> stop()));
        v.addView(button("③ アプリを開く", "#0F766E", x -> openApp()));
        info = text("", 15, false, "#334155");
        GradientDrawable box = new GradientDrawable();
        box.setColor(Color.WHITE);
        box.setCornerRadius(dp(14));
        box.setStroke(dp(1), Color.parseColor("#CBD5E1"));
        info.setBackground(box);
        info.setPadding(dp(14), dp(12), dp(14), dp(12));
        info.setLineSpacing(0, 1.35f);
        info.setLayoutParams(lp(20));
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
    protected void onResume() { super.onResume(); refresh(); }

    @Override
    protected void onDestroy() { handler.removeCallbacksAndMessages(null); super.onDestroy(); }

    @Override
    public void onRequestPermissionsResult(int c, String[] p, int[] r) { super.onRequestPermissionsResult(c, p, r); refresh(); }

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

    private void startCount() {
        if (!notifyOn()) { say.setText("先に、①を押して、通知を許可してください。"); return; }
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) { say.setText("いま、マナーモードです。マナーモードをやめてから、もう一度②を押してください。"); return; }
        if (am.getStreamVolume(AudioManager.STREAM_NOTIFICATION) == 0) { say.setText("通知の音量が0です。スマホの設定で「通知の音量」を上げてから、もう一度②を押してください。"); return; }
        handler.removeCallbacksAndMessages(null);
        left = WAIT;
        tick();
    }

    private void tick() {
        if (left > 0) {
            say.setText("あと " + left + " 秒で鳴ります。画面を消して、待ってください。");
            left--;
            handler.postDelayed(this::tick, 1000);
        } else {
            play();
            say.setText("アザーンを鳴らしました。最後まで（約1分26秒）鳴ったか、聞いてください。");
        }
    }

    private void play() {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, TameshiActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, AdhanSound.CHANNEL) : new Notification.Builder(this);
        Notification n = b.setSmallIcon(R.drawable.ic_notify).setColor(Color.parseColor("#0B4D33"))
                .setContentTitle("アザーンのためし").setContentText("アザーンが流れています。")
                .setContentIntent(open).setAutoCancel(true).build();
        ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(TAG, 1, AdhanSound.withAdhan(this, n));
    }

    private void stop() {
        handler.removeCallbacksAndMessages(null);
        ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(TAG, 1);
        say.setText("止めました。");
    }

    /** 写真を送ってもらえば、うまくいかない理由が分かるように、スマホの様子を出す。 */
    private void refresh() {
        allow.setText(notifyOn() ? "① 通知は、許可ずみ ✓" : "① 通知を許可する");
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        int mode = am.getRingerMode();
        String m = mode == AudioManager.RINGER_MODE_NORMAL ? "ふつう（鳴る）" : mode == AudioManager.RINGER_MODE_VIBRATE ? "バイブ（鳴らない）" : "サイレント（鳴らない）";
        long at = LastArrived.at(this);
        String last = at == 0 ? "まだ、ない" : new SimpleDateFormat("M/d H:mm:ss", Locale.JAPAN).format(new Date(at)) + (LastArrived.adhan(this) ? "（アザーンつき）" : "（ふつうの音）");
        info.setText("【スマホの様子】\n通知の許可：" + (notifyOn() ? "ある" : "ない")
                + "\nアザーンの通知：" + (AdhanSound.channelOn(this) ? "ON" : "OFF（スマホの設定で止まっています）")
                + "\n音のモード：" + m
                + "\n通知の音量：" + am.getStreamVolume(AudioManager.STREAM_NOTIFICATION) + " / " + am.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION)
                + "\nサイトとのつながり：" + link()
                + "\nさいごに届いた知らせ：" + last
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
