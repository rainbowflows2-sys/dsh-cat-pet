package com.rainbowflows2.greencatpet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.util.DisplayMetrics;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import android.view.ContextThemeWrapper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowMetrics;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Floating "desktop pet" overlay for Android.
 *
 * Two windows are used so the pet can float above other apps while the rest of the
 * screen stays usable:
 *   - webView: full-screen, transparent WebView. Pass-through (FLAG_NOT_TOUCHABLE) by default.
 *   - touchPad: a small transparent window sitting exactly over the pet; touch there is forwarded
 *     to the page as pointer events. It exists only in "pet mode".
 *
 * The page reports (via androidBridge) when a menu / dialog is open; in that state the
 * WebView itself becomes touchable (interactive mode) and the touchPad is removed.
 */
public class OverlayService extends Service {
    public static volatile boolean running = false;
    public static OverlayService instance = null;
    public static OverlayGameActivity currentGameActivity = null;
    public static final String ACTION_STOP = "com.rainbowflows2.greencatpet.STOP_OVERLAY";

    private static final String TAG = "GreenCatPet";
    private static final String CHANNEL_ID = "green_cat_overlay";
    private static final int NOTIF_ID = 1001;
    private static final int ARROW_POINTER_ID = 101;

    private WindowManager wm;
    private WebView webView;
    private View touchPad;
    private WindowManager.LayoutParams webLp;
    private WindowManager.LayoutParams padLp;
    private Handler main;
    private float density = 1f;

    private boolean interactive = false;
    private boolean padAttached = false;
    private boolean pointerDown = false;

    private int rectX = 0, rectY = 0, rectW = 1, rectH = 1;
    private int pendingX = -1, pendingY = -1, pendingW = 0, pendingH = 0;
    private int screenW = 0, screenH = 0;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        main = new Handler(Looper.getMainLooper());
        density = getResources().getDisplayMetrics().density;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        instance = this;
        running = true;
        startForegroundCompat();
        try {
            createOverlay();
        } catch (Exception e) {
            Log.e(TAG, "cannot create overlay window", e);
            running = false;
            stopSelf();
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Another app rotated the screen: resize the overlay window and tell the page again.
        if (webView == null) {
            return;
        }
        main.post(new Runnable() {
            @Override
            public void run() {
                computeScreenSize();
                if (screenW > 0 && screenH > 0 && webLp != null) {
                    webLp.width = screenW;
                    webLp.height = screenH;
                    try {
                        wm.updateViewLayout(webView, webLp);
                    } catch (Exception ignored) {
                    }
                }
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        sendInsets();
                    }
                }, 350);
            }
        });
    }

    @Override
    public void onDestroy() {
        running = false;
        if (instance == this) {
            instance = null;
        }
        finishGameActivity();
        detachPad();
        try {
            if (webView != null) {
                wm.removeView(webView);
                webView.destroy();
            }
        } catch (Exception ignored) {
        }
        webView = null;
        touchPad = null;
        super.onDestroy();
    }

    // ------------------------------------------------------------------ notification

    private void startForegroundCompat() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "绿猫桌宠悬浮窗", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("悬浮在桌面上的绿猫桌宠");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Notification n = buildNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, n);
        }
    }

    private Notification buildNotification() {
        PendingIntent openPi = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stopPi = PendingIntent.getService(this, 1,
                new Intent(this, OverlayService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(this, CHANNEL_ID);
        } else {
            b = new Notification.Builder(this);
        }
        b.setSmallIcon(R.drawable.ic_stat_pet)
                .setContentTitle("绿猫桌宠")
                .setContentText("悬浮窗运行中 · 点一下绿猫说话，长按出菜单")
                .setContentIntent(openPi)
                .setOngoing(true)
                .setShowWhen(false)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_menu_close_clear_cancel, "关闭悬浮窗", stopPi).build());
        return b.build();
    }

    // ------------------------------------------------------------------ windows

    private int overlayType() {
        if (Build.VERSION.SDK_INT >= 26) {
            return WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        }
        return WindowManager.LayoutParams.TYPE_PHONE;
    }

    private void createOverlay() {
        Context themed = new ContextThemeWrapper(this, android.R.style.Theme_DeviceDefault_NoActionBar);
        webView = new PetWebView(themed);
        webView.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                Log.d(TAG, "overlay: " + cm.message() + " (" + cm.lineNumber() + ")");
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        sendInsets();
                    }
                }, 300);
            }
        });
        webView.addJavascriptInterface(new Bridge(), "androidBridge");

        computeScreenSize();
        webLp = new WindowManager.LayoutParams();
        webLp.type = overlayType();
        webLp.format = PixelFormat.TRANSLUCENT;
        webLp.flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS;
        webLp.width = screenW > 0 ? screenW : WindowManager.LayoutParams.MATCH_PARENT;
        webLp.height = screenH > 0 ? screenH : WindowManager.LayoutParams.MATCH_PARENT;
        webLp.gravity = Gravity.TOP | Gravity.START;
        webLp.x = 0;
        webLp.y = 0;
        if (Build.VERSION.SDK_INT >= 28) {
            webLp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        if (Build.VERSION.SDK_INT >= 30) {
            // cover the whole screen: do not let the system shrink the window for status bar / nav bar
            webLp.setFitInsetsTypes(0);
            webLp.setFitInsetsSides(0);
        }
        wm.addView(webView, webLp);


        touchPad = new View(this) {
            @Override
            public boolean onTouchEvent(MotionEvent e) {
                return OverlayService.this.handlePadTouch(e);
            }
        };
        touchPad.setBackgroundColor(Color.TRANSPARENT);
        padLp = new WindowManager.LayoutParams();
        padLp.type = overlayType();
        padLp.format = PixelFormat.TRANSLUCENT;
        padLp.flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
        padLp.width = 1;
        padLp.height = 1;
        padLp.gravity = Gravity.TOP | Gravity.START;
        padLp.x = 0;
        padLp.y = 0;

        webView.loadUrl("file:///android_asset/www/index.html?overlay=1");
    }

    private void computeScreenSize() {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                WindowMetrics metrics = wm.getMaximumWindowMetrics();
                Rect bounds = metrics.getBounds();
                screenW = bounds.width();
                screenH = bounds.height();
            } else {
                DisplayMetrics dm = new DisplayMetrics();
                wm.getDefaultDisplay().getRealMetrics(dm);
                screenW = dm.widthPixels;
                screenH = dm.heightPixels;
            }
        } catch (Exception e) {
            screenW = 0;
            screenH = 0;
        }
    }

    /** Send the system-bar insets (in CSS px) to the page so text never hides behind the status bar. */
    private void sendInsets() {
        if (webView == null) {
            return;
        }
        int top = 0, right = 0, bottom = 0, left = 0;
        try {
            WindowInsets wi = webView.getRootWindowInsets();
            if (wi != null) {
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets in = wi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    top = in.top;
                    right = in.right;
                    bottom = in.bottom;
                    left = in.left;
                } else {
                    top = wi.getSystemWindowInsetTop();
                    right = wi.getSystemWindowInsetRight();
                    bottom = wi.getSystemWindowInsetBottom();
                    left = wi.getSystemWindowInsetLeft();
                }
            }
        } catch (Exception ignored) {
        }
        if (top == 0 && bottom == 0) {
            top = dimen("status_bar_height");
            bottom = dimen("navigation_bar_height");
        }
        float d = density > 0 ? density : 1f;
        String js = "window.__androidInsets&&window.__androidInsets(" + (top / d) + "," + (right / d) + "," + (bottom / d) + "," + (left / d) + ")";
        webView.evaluateJavascript(js, null);
    }

    private int dimen(String name) {
        int id = getResources().getIdentifier(name, "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : 0;
    }

    public void handleBackKey() {
        if (webView == null) {
            return;
        }
        webView.evaluateJavascript("window.__androidBack&&window.__androidBack()", null);
    }

    /**
     * Home key / switching away while a dialog is open: close it, and exit the pet overlay
     * program altogether (stop the service + remove the floating pet).
     */
    public void handleHomeOrLeave() {
        if (webView == null) {
            return;
        }
        webView.evaluateJavascript("(window.__androidBack&&window.__androidBack())||false", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if ("true".equals(value)) {
                    stopSelf();
                }
            }
        });
    }

    /** Foreground (invisible) activity that gives us Back / Home callbacks while a dialog is open. */
    private void startGameActivity() {
        if (currentGameActivity != null) {
            return;
        }
        try {
            Intent i = new Intent(this, OverlayGameActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION);
            startActivity(i);
        } catch (Exception e) {
            Log.w(TAG, "cannot start overlay game activity", e);
        }
    }

    private void finishGameActivity() {
        OverlayGameActivity act = currentGameActivity;
        currentGameActivity = null;
        if (act != null) {
            try {
                act.finish();
            } catch (Exception ignored) {
            }
        }
    }

    /** WebView that eats the hardware Back key while the game dialog / menu is up. */
    private class PetWebView extends WebView {
        PetWebView(Context context) {
            super(context);
        }

        @Override
        public boolean dispatchKeyEvent(KeyEvent event) {
            if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
                if (event.getAction() == KeyEvent.ACTION_UP) {
                    handleBackKey();
                }
                return true;
            }
            return super.dispatchKeyEvent(event);
        }
    }

    // ------------------------------------------------------------------ touch forwarding (pet mode)

    private boolean handlePadTouch(MotionEvent e) {
        int action = e.getActionMasked();
        float x = e.getRawX() / density;
        float y = e.getRawY() / density;
        switch (action) {
            case MotionEvent.ACTION_DOWN:
                pointerDown = true;
                sendPointer("down", x, y);
                return true;
            case MotionEvent.ACTION_MOVE:
                if (pointerDown) {
                    sendPointer("move", x, y);
                }
                return true;
            case MotionEvent.ACTION_UP:
                pointerDown = false;
                sendPointer("up", x, y);
                applyPendingRect();
                return true;
            case MotionEvent.ACTION_CANCEL:
                if (pointerDown) {
                    pointerDown = false;
                    sendPointer("up", x, y);
                }
                applyPendingRect();
                return true;
            default:
                return true;
        }
    }

    private void sendPointer(String type, float x, float y) {
        if (webView == null) {
            return;
        }
        String js = "window.__androidPointer&&window.__androidPointer('" + type + "'," + x + "," + y + ")";
        webView.evaluateJavascript(js, null);
    }

    private void setPadRect(int x, int y, int w, int h) {
        rectX = x;
        rectY = y;
        rectW = Math.max(1, w);
        rectH = Math.max(1, h);
        if (pointerDown) {
            pendingX = x;
            pendingY = y;
            pendingW = w;
            pendingH = h;
            return;
        }
        applyRectToPad();
    }

    private void applyPendingRect() {
        if (pendingX >= 0) {
            rectX = pendingX;
            rectY = pendingY;
            rectW = Math.max(1, pendingW);
            rectH = Math.max(1, pendingH);
            pendingX = -1;
            applyRectToPad();
        }
    }

    private void applyRectToPad() {
        if (touchPad == null || interactive) {
            return;
        }
        int pad = Math.round(8 * density);
        int px = Math.max(0, Math.round(rectX * density) - pad);
        int py = Math.max(0, Math.round(rectY * density) - pad);
        padLp.x = px;
        padLp.y = py;
        padLp.width = Math.max(1, Math.round(rectW * density) + pad * 2);
        padLp.height = Math.max(1, Math.round(rectH * density) + pad * 2);
        try {
            if (padAttached) {
                wm.updateViewLayout(touchPad, padLp);
            } else {
                wm.addView(touchPad, padLp);
                padAttached = true;
            }
        } catch (Exception e) {
            Log.w(TAG, "touch pad layout failed", e);
        }
    }

    private void detachPad() {
        if (!padAttached || touchPad == null) {
            return;
        }
        try {
            wm.removeView(touchPad);
        } catch (Exception ignored) {
        }
        padAttached = false;
    }

    // ------------------------------------------------------------------ interactive mode switching

    private void setInteractiveMain(boolean full) {
        if (full == interactive || webView == null) {
            return;
        }
        interactive = full;
        if (full) {
            webLp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try {
                wm.updateViewLayout(webView, webLp);
            } catch (Exception ignored) {
            }
            detachPad();
            startGameActivity();
        } else {
            webLp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try {
                wm.updateViewLayout(webView, webLp);
            } catch (Exception ignored) {
            }
            finishGameActivity();
            // re-attach the touch pad at the pet's current position
            applyRectToPad();
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void setInteractive(final String value) {
            final boolean full = "1".equals(value);
            main.post(new Runnable() {
                @Override
                public void run() {
                    setInteractiveMain(full);
                }
            });
        }

        @JavascriptInterface
        public void setPetRect(final int x, final int y, final int w, final int h) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    setPadRect(x, y, w, h);
                }
            });
        }

        @JavascriptInterface
        public void stopOverlay() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    stopSelf();
                }
            });
        }
    }
}
