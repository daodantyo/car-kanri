package com.sheerjp.carmanager;

import android.content.Context;
import android.content.SharedPreferences;

/** さいごに届いた通知の時刻と、アザーンつきだったか。このスマホの中だけに残す（中身や名前は、残さない）。 */
final class LastArrived {
    private LastArrived() {}

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("last", Context.MODE_PRIVATE); }

    static void save(Context c, boolean adhan) {
        p(c).edit().putLong("at", System.currentTimeMillis()).putBoolean("adhan", adhan).apply();
    }

    static long at(Context c) { return p(c).getLong("at", 0); }

    static boolean adhan(Context c) { return p(c).getBoolean("adhan", false); }
}
