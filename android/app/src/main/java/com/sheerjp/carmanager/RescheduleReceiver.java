package com.sheerjp.carmanager;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** スマホを入れ直した・アプリを新しくした・時計や時間帯が変わった・目ざましの許可が変わったとき、目ざましを入れ直す（消えてしまうため）。 */
public class RescheduleReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (a == null) return;
        switch (a) {
            case Intent.ACTION_BOOT_COMPLETED:
            case Intent.ACTION_MY_PACKAGE_REPLACED:
            case Intent.ACTION_TIMEZONE_CHANGED:
            case Intent.ACTION_TIME_CHANGED:
            case "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED":
                AdhanPlan.schedule(c);
                break;
            default:
        }
    }
}
