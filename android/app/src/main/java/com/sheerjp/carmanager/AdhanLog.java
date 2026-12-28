package com.sheerjp.carmanager;

import android.content.Context;
import android.content.SharedPreferences;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** いつ鳴ったか・なぜ鳴らなかったかの記録（新しい順に20こ）。このスマホの中だけに残す。場所や名前は、書かない。 */
final class AdhanLog {
    private static final int MAX = 20;
    private AdhanLog() {}

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("log", Context.MODE_PRIVATE); }

    static synchronized void add(Context c, String what) {
        String line = new SimpleDateFormat("M/d H:mm:ss", Locale.JAPAN).format(new Date()) + " " + what.replace('\n', ' ');
        String[] old = all(c).split("\n");
        StringBuilder b = new StringBuilder(line);
        for (int i = 0; i < old.length && i < MAX - 1; i++) if (!old[i].isEmpty()) b.append('\n').append(old[i]);
        p(c).edit().putString("l", b.toString()).apply();
    }

    static String all(Context c) { return p(c).getString("l", ""); }
}
