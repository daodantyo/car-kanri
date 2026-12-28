package com.sheerjp.carmanager;

import android.net.Uri;

/**
 * アイコンを押したときに、サイトを開く画面。名前は、いま Google Play に出ているアプリと同じにしておく（ホーム画面に置いたアイコンが、新しい版にしても残るように）。
 * サイトには、「目ざましで鳴らせるアプリから開いた」（?app=3）ことと、目ざましの許可があるか（al）、アプリの名前（pk）を伝える。
 */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri u = super.getLaunchingUrl();
        if (u == null || !u.toString().equals(getString(R.string.site_url))) return u;
        AdhanPlan.schedule(this);
        return u.buildUpon().appendQueryParameter("al", AdhanPlan.allowed(this) ? "1" : "0").appendQueryParameter("pk", getPackageName()).build();
    }
}
