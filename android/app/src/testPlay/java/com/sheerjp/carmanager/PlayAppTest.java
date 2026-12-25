package com.sheerjp.carmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

/** Google Play に出すアプリ: アイコンを押したら、サイトを開く画面が出て、閉じずに残るか。要る部品が、ぜんぶ一覧にあるか。 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 34, 36})
public class PlayAppTest {
    private final Context c = RuntimeEnvironment.getApplication();

    @Test public void theIconOpensTheSite() {
        assertEquals("com.sheerjp.carmanager", c.getPackageName());
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        assertNotNull(i);
        assertEquals(LauncherActivity.class.getName(), i.getComponent().getClassName());
        ActivityController<LauncherActivity> l = Robolectric.buildActivity(LauncherActivity.class, i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)).create();
        assertFalse(l.get().isFinishing());
        l.destroy();
    }

    @Test public void everyPartTheLibraryNeedsIsDeclared() throws Exception {
        String p = "com.google.androidbrowserhelper.trusted.";
        for (String n : new String[]{"LauncherActivity", "ManageDataLauncherActivity", "FocusActivity", "NotificationPermissionRequestActivity"}) {
            assertNotNull(n, c.getPackageManager().getActivityInfo(new ComponentName(c, p + n), 0));
        }
        assertNotNull(c.getPackageManager().getServiceInfo(new ComponentName(c, AdhanDelegationService.class), 0));
    }

    /** 新しい住所を開く。前の住所も、信頼する住所に入っている（写真などを運ぶとき、アプリの中で開くため） */
    @Test public void opensTheNewAddressAndTrustsTheOldOne() throws Exception {
        String now = "https://muslimsupportjapan.com", old = "https://car-kanri-sigma.vercel.app";
        assertEquals(now + "/?app=2", c.getString(R.string.site_url));
        org.json.JSONArray st = new org.json.JSONArray(c.getString(R.string.asset_statements));
        assertEquals(2, st.length());
        for (int i = 0; i < 2; i++) {
            org.json.JSONObject o = st.getJSONObject(i);
            assertEquals("delegate_permission/common.handle_all_urls", o.getJSONArray("relation").getString(0));
            assertEquals("web", o.getJSONObject("target").getString("namespace"));
            assertEquals(i == 0 ? now : old, o.getJSONObject("target").getString("site"));
        }
        android.os.Bundle m = c.getPackageManager().getActivityInfo(new ComponentName(c, LauncherActivity.class), android.content.pm.PackageManager.GET_META_DATA).metaData;
        assertEquals(now + "/?app=2", m.getString("android.support.customtabs.trusted.DEFAULT_URL"));
        String[] more = c.getResources().getStringArray(m.getInt("android.support.customtabs.trusted.ADDITIONAL_TRUSTED_ORIGINS"));
        assertEquals(1, more.length);
        assertEquals(old, more[0]);
    }
}
