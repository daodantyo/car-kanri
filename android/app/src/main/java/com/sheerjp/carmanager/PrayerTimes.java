package com.sheerjp.carmanager;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.List;
import java.util.TimeZone;

/**
 * お祈りの時刻の計算。サイト（index.html の computePrayer・adhanMin・tzOf・pushTimes）と、同じ式・同じ丸め方。
 * サイトの式を変えたら、ここも変える（試験 PrayerTimesTest が、サイトで計算した時刻と比べる）。
 */
final class PrayerTimes {
    private PrayerTimes() {}

    private static double rad(double x) { return x * Math.PI / 180; }
    private static double deg(double x) { return x * 180 / Math.PI; }
    private static double sin(double x) { return Math.sin(rad(x)); }
    private static double cos(double x) { return Math.cos(rad(x)); }
    private static double turn(double a, double full) { a = a - full * Math.floor(a / full); return a < 0 ? a + full : a; }

    private static double julian(int y, int m, int d) {
        if (m <= 2) { y -= 1; m += 12; }
        double a = Math.floor(y / 100.0), b = 2 - a + Math.floor(a / 4);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
    }

    private static double angle(double a, double lat, double decl) {
        double x = (sin(a) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
        return x < -1 || x > 1 ? Double.NaN : deg(Math.acos(x)) / 15;
    }

    /** その日の5つの時刻（時間。ファジュル・ズフル・アスル・マグリブ・イシャー）。北の国の夏など、時刻が決まらないものは NaN。 */
    static double[] day(double lat, double lng, double tz, int y, int m, int d) {
        double dd = julian(y, m, d) - lng / (15 * 24) - 2451545.0;
        double g = turn(357.529 + 0.98560028 * dd, 360), q = turn(280.459 + 0.98564736 * dd, 360);
        double ls = turn(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * dd;
        double ra = deg(Math.atan2(cos(e) * sin(ls), cos(ls))) / 15, decl = deg(Math.asin(sin(e) * sin(ls)));
        double noon = turn(12 + tz - lng / 15 - (q / 15 - turn(ra, 24)), 24);
        double asr = deg(Math.atan2(1, 1 + Math.tan(rad(Math.abs(lat - decl)))));
        return new double[]{noon - angle(-18, lat, decl), noon, noon + angle(asr, lat, decl), noon + angle(-0.833, lat, decl), noon + angle(-17, lat, decl)};
    }

    /** 画面に出す時刻と同じ丸め方で、1日の「分」にする。 */
    static int minute(double h) {
        h = turn(h, 24);
        double hh = Math.floor(h);
        return (int) ((long) hh * 60 + Math.round((h - hh) * 60)) % 1440;
    }

    /** その場所の、その時の時差（分）。時間帯の名前が分からないときは、渡された時差（時間）を使う。 */
    static int offset(String zone, double tz, long ms) {
        if (zone != null && !zone.isEmpty()) {
            TimeZone z = TimeZone.getTimeZone(zone);
            if (z.getID().equals(zone)) return (int) Math.round(Math.round(z.getOffset(ms) / 900000.0) / 4.0 * 60);
        }
        return (int) Math.round(tz * 60);
    }

    /** いまより後の時刻を、早い順に。[1970年からの分, お祈りの番号（0〜4）] */
    static List<long[]> upcoming(double lat, double lng, String zone, double tz, long nowMs, int days) {
        long nowMin = Math.floorDiv(nowMs, 60000L);
        int off = offset(zone, tz, nowMs);
        long today = Math.floorDiv(nowMs + off * 60000L, 86400000L);
        List<long[]> out = new ArrayList<>();
        Calendar cal = new GregorianCalendar(TimeZone.getTimeZone("UTC"));
        for (int i = 0; i <= days; i++) {
            long u = (today + i) * 86400000L;
            off = offset(zone, tz, u - off * 60000L + 720 * 60000L);
            cal.setTimeInMillis(u);
            double[] t = day(lat, lng, off / 60.0, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH));
            for (int k = 0; k < t.length; k++) {
                if (Double.isNaN(t[k])) continue;
                long at = u / 60000 - off + minute(t[k]);
                if (at > nowMin && at <= nowMin + days * 1440L) out.add(new long[]{at, k});
            }
        }
        out.sort((a, b) -> Long.compare(a[0], b[0]));
        for (int i = out.size() - 1; i > 0; i--) if (out.get(i)[0] == out.get(i - 1)[0]) out.remove(i);
        return out;
    }
}
