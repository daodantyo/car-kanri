package com.sheerjp.carmanager;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class AdhanSoundTest {
    private static final String O = "p#https://car-kanri-sigma.vercel.app#";

    @Test public void onlyMarkedPrayerNotificationsSound() {
        assertTrue(AdhanSound.isAdhan(O + "1adhan-on"));
        assertTrue(AdhanSound.isAdhan(O + "1adhan-test-on"));
    }

    @Test public void othersKeepTheOrdinarySound() {
        assertFalse(AdhanSound.isAdhan(O + "1adhan"));
        assertFalse(AdhanSound.isAdhan(O + "1adhan-test"));
        assertFalse(AdhanSound.isAdhan(O + "1xadhan-on"));
        assertFalse(AdhanSound.isAdhan(O + "012345"));
        assertFalse(AdhanSound.isAdhan(""));
        assertFalse(AdhanSound.isAdhan(null));
    }
}
