package com.sheerjp.carmanager;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;

import androidx.core.content.ContextCompat;

/** 目ざましの時刻になった。つぎの目ざましを入れて、アザーンを流す。 */
public class AdhanAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!AdhanPlan.RING.equals(i.getAction())) return;
        long now = System.currentTimeMillis(), at = i.getLongExtra("at", 0);
        int k = i.getIntExtra("k", -1);
        String title = i.getStringExtra("title");
        AdhanPlan.Cfg g = AdhanPlan.read(c);
        if (k >= 0) {
            if (g == null || !g.on || k > 4) return;
            if (at == AdhanPlan.lastFired(c)) { AdhanPlan.schedule(c); return; }   // 同じお祈りで、2回は鳴らさない
            AdhanPlan.fired(c, at);
            AdhanPlan.schedule(c);
            title = g.titles[k];
            long late = now - at * 60000L;
            if (late > AdhanPlan.LATE_MAX) { AdhanLog.add(c, title + "：時刻を20分すぎていたので、鳴らさなかった"); return; }
            if (late > 60000L) AdhanLog.add(c, title + "：目ざましが、" + late / 60000L + "分おくれた");
        }
        if (title == null) return;
        c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "msj:adhan").acquire(15000);   // 流しはじめるまでの間に、スマホが眠らないように
        Intent s = new Intent(c, AdhanService.class).putExtra("title", title).putExtra("stop", g != null && g.stop != null ? g.stop : "■");
        try {
            ContextCompat.startForegroundService(c, s);
        } catch (RuntimeException e) {   // 目ざましから始められなかったら、通知の音で鳴らす
            AdhanLog.add(c, title + "：流せなかったので、通知の音にした（" + e.getClass().getSimpleName() + "）");
            AdhanSound.ensureChannel(c);
            Notification n = AdhanSound.base(c, AdhanSound.CHANNEL, title).build();
            c.getSystemService(NotificationManager.class).notify(AdhanService.ID, n);
        }
    }
}
