package com.sheerjp.carmanager;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;

import androidx.annotation.NonNull;
import androidx.annotation.RequiresPermission;
import androidx.core.app.NotificationManagerCompat;

import com.google.androidbrowserhelper.trusted.DelegationService;

/** サイトの通知を、このアプリの通知として出す。お祈りの通知で、アザーンが ON の人のものだけ、アザーンの音で鳴らす。 */
public class AdhanDelegationService extends DelegationService {
    @Override
    @RequiresPermission(Manifest.permission.POST_NOTIFICATIONS)
    public boolean onNotifyNotificationWithChannel(@NonNull String platformTag, int platformId,
            @NonNull Notification notification, @NonNull String channelName) {
        boolean adhan = AdhanSound.isAdhan(platformTag);
        LastArrived.save(this, adhan);
        if (adhan && NotificationManagerCompat.from(this).areNotificationsEnabled() && AdhanSound.channelOn(this)) {
            Notification n = null;
            try {
                n = AdhanSound.withAdhan(this, notification);
            } catch (RuntimeException e) {
                n = null; // 作りかえられなかったら、下の「ふつうの通知」で出す（お知らせだけは、必ず届くように）
            }
            if (n != null) {
                ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).notify(platformTag, platformId, n);
                return true;
            }
        }
        return super.onNotifyNotificationWithChannel(platformTag, platformId, notification, channelName);
    }
}
