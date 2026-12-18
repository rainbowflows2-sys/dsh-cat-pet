package com.rainbowflows2.greencatpet;

import android.app.Activity;
import android.os.Bundle;

/**
 * Invisible, transparent foreground activity that exists only while an overlay menu / game dialog is open.
 * It gives the floating overlay reliable Back / Home handling:
 *   - Back key  -> onBackPressed() -> ask the service to close the dialog / menu
 *   - Home key or switching to another app -> onPause() -> same
 * The service finishes this activity as soon as the dialog closes.
 */
public class OverlayGameActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        OverlayService.currentGameActivity = this;
        try {
            overridePendingTransition(0, 0);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onBackPressed() {
        OverlayService svc = OverlayService.instance;
        if (svc != null) {
            svc.handleBackKey();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        OverlayService svc = OverlayService.instance;
        if (svc != null) {
            // Home key / switching to another app: close the dialog and quit the floating pet too.
            svc.handleHomeOrLeave();
        }
    }

    @Override
    protected void onDestroy() {
        if (OverlayService.currentGameActivity == this) {
            OverlayService.currentGameActivity = null;
        }
        super.onDestroy();
    }
}
