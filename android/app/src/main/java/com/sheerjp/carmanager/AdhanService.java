package com.sheerjp.carmanager;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;

import androidx.core.app.ServiceCompat;

/**
 * アザーンを、最後まで流す。通知の音ではなく、アプリが自分で「目ざまし」の音として流すので、ほかの通知が来ても、とちゅうで消えない。
 * マナーモード・おやすみモード・電話中は、流さない（お知らせだけ出す）。流している間は、「止める」の付いたお知らせを出す。
 */
public class AdhanService extends Service {
    static final int ID = 7;
    private static final String STOP = "com.sheerjp.carmanager.STOP", SWIPE = "com.sheerjp.carmanager.SWIPE";
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static AdhanService now;

    private AudioManager am;
    private MediaPlayer player;
    private AudioFocusRequest focus;
    private String title = "", stop = "";
    private long since;
    /** アザーンは、約1分半。これだけたっても終わらないときは、こわれているので、終わりにする（お知らせが、ずっと残らないように）。 */
    private static final long LONGEST = 4 * 60000L;

    @Override public void onCreate() { super.onCreate(); am = getSystemService(AudioManager.class); now = this; }
    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        String a = i == null ? STOP : i.getAction();
        if (STOP.equals(a) || SWIPE.equals(a)) { end("止めた", STOP.equals(a)); return START_NOT_STICKY; }
        quiet();
        title = i.getStringExtra("title");
        stop = i.getStringExtra("stop");
        AdhanSound.ensureAlarmChannel(this);
        try {
            ServiceCompat.startForeground(this, ID, note(true), Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED : 0);
        } catch (RuntimeException e) {
            AdhanLog.add(this, title + "：流せなかったので、通知の音にした（" + e.getClass().getSimpleName() + "）");
            AdhanSound.ensureChannel(this);
            getSystemService(NotificationManager.class).notify(ID, AdhanSound.base(this, AdhanSound.CHANNEL, title).build());
            stopSelf();
            return START_NOT_STICKY;
        }
        String why = mute();
        if (why != null) { end(why + "なので、音は流さなかった", true); return START_NOT_STICKY; }
        play();
        return START_NOT_STICKY;
    }

    /** いま、音を流さないほうがよい理由。なければ null */
    private String mute() {
        int m = am.getMode();
        if (m == AudioManager.MODE_IN_CALL || m == AudioManager.MODE_IN_COMMUNICATION || m == AudioManager.MODE_RINGTONE) return "電話中";
        int f = getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        if (f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN) return "おやすみモード";
        if (am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return "マナーモード";
        if (am.getStreamVolume(AudioManager.STREAM_ALARM) == 0) return "アラームの音量が0";
        return null;
    }

    private void play() {
        AudioAttributes as = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {   // 音楽や動画は、流している間、止まってもらう。ほかのアプリに取られても、アザーンは続ける（目ざましと同じ）
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(as).setOnAudioFocusChangeListener(x -> { }, MAIN).build();
            am.requestAudioFocus(focus);
        }
        player = new MediaPlayer();
        final MediaPlayer mine = player;
        player.setAudioAttributes(as);
        player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
        player.setOnPreparedListener(p -> { if (p == player) { p.start(); since = SystemClock.elapsedRealtime(); MAIN.postDelayed(watch, 1000); AdhanLog.add(this, title + "：流しはじめた"); } });
        player.setOnCompletionListener(p -> { if (p == mine && p == player) end("最後まで流した", true); });
        player.setOnErrorListener((p, w, x) -> { if (p == player) end("音を出せなかった（" + w + "）", true); return true; });
        try (AssetFileDescriptor f = getResources().openRawResourceFd(R.raw.adhan)) {
            player.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            player.prepareAsync();
        } catch (Exception e) { end("音を出せなかった（" + e.getClass().getSimpleName() + "）", true); }
    }

    /** 流している間に、電話が来た・マナーモードにした、を見る。 */
    private final Runnable watch = new Runnable() {
        @Override public void run() {
            if (player == null) return;
            String why = mute();
            if (why != null) end("とちゅうで" + why + "になったので、止めた", true);
            else if (SystemClock.elapsedRealtime() - since > LONGEST) end("終わらないので、止めた", true);
            else MAIN.postDelayed(this, 1000);
        }
    };

    private void quiet() {
        MAIN.removeCallbacks(watch);
        MediaPlayer p = player;
        player = null;
        if (p != null) { p.release(); }
        if (focus != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) { am.abandonAudioFocusRequest(focus); focus = null; }
    }

    /** 終わり。お知らせは、「止める」を取って、残す（はらって消したときは、残さない）。 */
    private void end(String why, boolean keep) {
        boolean said = !title.isEmpty();
        quiet();
        if (said) AdhanLog.add(this, title + "：" + why);
        ServiceCompat.stopForeground(this, keep && said ? ServiceCompat.STOP_FOREGROUND_DETACH : ServiceCompat.STOP_FOREGROUND_REMOVE);
        if (keep && said) getSystemService(NotificationManager.class).notify(ID, note(false));
        title = "";
        stopSelf();
    }

    /** サイトの画面の「止める」・ためしの画面の「音を止める」から。 */
    static void stopNow() { MAIN.post(() -> { if (now != null && now.player != null) now.end("止めた", true); }); }

    static boolean playing() { return now != null && now.player != null; }

    @Override
    public void onDestroy() {
        if (player != null) { quiet(); AdhanLog.add(this, title + "：とちゅうで、スマホに止められた"); }
        if (now == this) now = null;
        super.onDestroy();
    }

    private PendingIntent self(String action) {
        return PendingIntent.getService(this, 0, new Intent(this, AdhanService.class).setAction(action), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification note(boolean ringing) {
        Notification.Builder b = AdhanSound.base(this, AdhanSound.ALARM_CHANNEL, title).setOnlyAlertOnce(!ringing);
        if (ringing) {
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_notify), "■ " + stop, self(STOP)).build()).setDeleteIntent(self(SWIPE));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        return b.build();
    }
}
