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
}
