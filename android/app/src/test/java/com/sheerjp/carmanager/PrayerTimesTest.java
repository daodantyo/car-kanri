package com.sheerjp.carmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** アプリの計算が、サイトの計算（画面に出す時刻）と、1分もちがわないか。答えは times.js が、サイトの式で作ったもの。 */
public class PrayerTimesTest {
    @Test public void sameAsTheSiteInEveryPlace() throws Exception {
        int lines = 0, times = 0;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(getClass().getResourceAsStream("/times.txt"), StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null; lines++) {
                String[] f = l.split("\\|", -1);
                List<long[]> got = PrayerTimes.upcoming(Double.parseDouble(f[0]), Double.parseDouble(f[1]), f[2], Double.parseDouble(f[3]), Long.parseLong(f[4]), 3);
                StringBuilder b = new StringBuilder();
                for (int i = 0; i < got.size(); i++) b.append(i > 0 ? "," : "").append(i > 0 ? got.get(i)[0] - got.get(i - 1)[0] : 0).append(':').append(got.get(i)[1]);
                assertEquals(l, f[5] + "|" + f[6], (got.isEmpty() ? 0 : got.get(0)[0]) + "|" + b);
                times += got.size();
            }
        }
        assertTrue(lines >= 392 && times > 5000);
    }

    @Test public void unknownZoneUsesTheGivenOffset() {
        assertEquals(540, PrayerTimes.offset("Nowhere/City", 9, 0));
        assertEquals(330, PrayerTimes.offset("", 5.5, 0));
        assertEquals(60, PrayerTimes.offset("Europe/London", 0, 1782864000000L));   // 夏時間（2026-07-01）
    }
}
