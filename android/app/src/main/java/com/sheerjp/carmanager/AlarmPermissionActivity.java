package com.sheerjp.carmanager;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;

/** サイトの「許可する」から開く。スマホの設定の「アラームとリマインダー」を出して、もどってきたら、サイトを開き直す。画面そのものは、何も出さない。 */
public class AlarmPermissionActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) return;
        if (AdhanPlan.allowed(this) || Build.VERSION.SDK_INT < Build.VERSION_CODES.S) { back(); return; }
        try { startActivityForResult(ask(getPackageName()), 1); } catch (ActivityNotFoundException e) { finish(); }
    }

    static Intent ask(String pkg) { return new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + pkg)); }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (AdhanPlan.allowed(this)) back(); else finish();
    }

    private void back() {
        AdhanPlan.schedule(this);
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.site_url)), this, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }
}
