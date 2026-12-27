package de.winterparty.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.LocationManager;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONObject;

import java.util.Locale;

/** Zeigt das Spiel aus assets/www im Vollbild. WLAN und Bluetooth dienen nur dem Spiel mit mehreren Geräten. */
public class MainActivity extends Activity implements SensorEventListener {
    private WebView web;
    private LanLink lan;
    private BtLink bt;
    private Updater updater;
    private WifiManager.MulticastLock multicast;
    private SensorManager sensors;
    private boolean tilting;
    private long lastTilt;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        displayRate(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        web = new WebView(this);
        web.setBackgroundColor(0xFF1B2158);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        lan = new LanLink(this::toPage);
        bt = new BtLink(getApplicationContext(), lan, this::toPage);
        updater = new Updater(this, this::toPage);
        WifiManager wifi = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wifi != null) {
            multicast = wifi.createMulticastLock("winterparty");
            multicast.setReferenceCounted(false);
        }
        sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        web.addJavascriptInterface(new Bridge(), "LanBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    /** Schnellster Modus oder der nächste an 60 Hz, bei gleicher Auflösung */
    @SuppressWarnings("deprecation")
    private Display.Mode displayMode(boolean fast) {
        Display.Mode now = getWindowManager().getDefaultDisplay().getMode(), best = now;
        for (Display.Mode m : getWindowManager().getDefaultDisplay().getSupportedModes()) {
            if (m.getPhysicalWidth() != now.getPhysicalWidth() || m.getPhysicalHeight() != now.getPhysicalHeight()) continue;
            if (fast ? m.getRefreshRate() > best.getRefreshRate() : Math.abs(m.getRefreshRate() - 60) < Math.abs(best.getRefreshRate() - 60)) best = m;
        }
        return best;
    }

    /** Ohne "120 Hz" bittet die App den Bildschirm auf 60 Hz, das spart Akku */
    private void displayRate(boolean fast) {
        Display.Mode m = displayMode(fast);
        WindowManager.LayoutParams a = getWindow().getAttributes();
        a.preferredRefreshRate = m.getRefreshRate();
        a.preferredDisplayModeId = m.getModeId();
        getWindow().setAttributes(a);
    }

    private void toPage(String type, int id, String text) {
        String js = "Net.onNative(" + JSONObject.quote(type) + "," + id + "," + JSONObject.quote(text) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    /** Wird von js/net.js benutzt. Die Aufrufe kommen nicht im UI-Thread an. */
    private class Bridge {
        @JavascriptInterface public void host(String name) { listen(true); lan.host(name); }
        @JavascriptInterface public void search() { listen(true); lan.search(); }
        @JavascriptInterface public void join(String ip) { if (ip.startsWith(BtLink.PREFIX)) bt.join(ip); else lan.join(ip); }
        /** Antwort als Ereignis "bt": ok, old, none, denied, off oder place */
        @JavascriptInterface public void btReady() { runOnUiThread(() -> checkBluetooth(true)); }
        @JavascriptInterface public void hostBt(String name) { bt.host(name); }
        @JavascriptInterface public void searchBt() { bt.search(); }
        @JavascriptInterface public void send(int id, String text) { lan.send(id, text); }
        @JavascriptInterface public void drop(int id) { lan.drop(id); }
        @JavascriptInterface public void stop() { bt.stop(); lan.stop(); listen(false); }
        @JavascriptInterface public String address() { return lan.address(); }
        /** Spielstände sofort sichern, siehe saves in js/game.js */
        @JavascriptInterface public void keep(String key, String text) { getSharedPreferences("saves", MODE_PRIVATE).edit().putString(key, text).apply(); }
        @JavascriptInterface public String kept(String key) { return getSharedPreferences("saves", MODE_PRIVATE).getString(key, ""); }
        /** 120 Hz erlauben (true) oder auf 60 Hz bleiben */
        @JavascriptInterface public void fast(boolean on) { runOnUiThread(() -> displayRate(on)); }
        @JavascriptInterface public int maxHz() { return Math.round(displayMode(true).getRefreshRate()); }
        /** Neue Version von GitHub, siehe js/update.js und Updater.java */
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "0"; }
        }
        @JavascriptInterface public void update(String version, String sha) { runOnUiThread(() -> updater.start(version, sha)); }
        @JavascriptInterface public void updateStop() { runOnUiThread(() -> updater.stop()); }
        @JavascriptInterface public void updateAllow() { runOnUiThread(() -> updater.allow()); }
        /** Bildschirm während des Spiels anlassen */
        @JavascriptInterface public void awake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        /** Neigung an Tilt in js/mg_murmel.js liefern. Solange dreht sich das Bild nicht mit. */
        @JavascriptInterface public void tilt(boolean on) {
            runOnUiThread(() -> {
                tilting = on;
                setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_LOCKED : ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                watchTilt(on);
            });
        }
    }

    // --- Bluetooth: Berechtigung holen, einschalten lassen, dann der Seite Bescheid geben ---------------------
    private static final int ASK_BT = 7;

    private String[] btPermissions() {
        return Build.VERSION.SDK_INT >= 31
                ? new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE}
                : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }

    @SuppressLint("MissingPermission")
    @SuppressWarnings("deprecation")
    private void checkBluetooth(boolean ask) {
        BluetoothManager m = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter a = m == null ? null : m.getAdapter();
        String state = "ok";
        if (Build.VERSION.SDK_INT < 29) state = "old";
        else if (a == null || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)) state = "none";
        else {
            for (String p : btPermissions()) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) state = "denied";
            if (state.equals("denied")) {
                if (ask) { requestPermissions(btPermissions(), ASK_BT); return; }
            } else if (!a.isEnabled()) {
                if (ask) {
                    try { startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), ASK_BT); return; } catch (RuntimeException ignored) { }
                }
                state = "off";
            } else if (Build.VERSION.SDK_INT < 31) {
                LocationManager l = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                if (l != null && !l.isLocationEnabled()) state = "place";
            }
        }
        toPage("bt", 0, state);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != ASK_BT) return;
        boolean ok = results.length > 0;
        for (int r : results) ok &= r == PackageManager.PERMISSION_GRANTED;
        checkBluetooth(ok);
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == ASK_BT) checkBluetooth(false);
        if (code == Updater.ASK) updater.allowed();
    }

    private void watchTilt(boolean on) {
        if (sensors == null) return;
        sensors.unregisterListener(this);
        Sensor s = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (s == null) s = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (on && s != null) sensors.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME);
    }

    /** Achsen des Geräts auf die Achsen des Bildes umrechnen: x nach rechts, y nach oben */
    @Override
    @SuppressWarnings("deprecation")
    public void onSensorChanged(SensorEvent e) {
        if (web == null || e.timestamp - lastTilt < 15_000_000L) return;
        lastTilt = e.timestamp;
        float x = e.values[0], y = e.values[1], sx = x, sy = y;
        switch (getWindowManager().getDefaultDisplay().getRotation()) {
            case Surface.ROTATION_90: sx = -y; sy = x; break;
            case Surface.ROTATION_180: sx = -x; sy = -y; break;
            case Surface.ROTATION_270: sx = y; sy = -x; break;
            default: break;
        }
        web.evaluateJavascript(String.format(Locale.ROOT, "Tilt.feed(%.3f,%.3f,%.3f)", sx, sy, e.values[2]), null);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    /** Rundrufe im WLAN empfangen dürfen (kostet Akku, daher nur bei Bedarf) */
    private void listen(boolean on) {
        if (multicast == null) return;
        if (on) multicast.acquire(); else if (multicast.isHeld()) multicast.release();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onPause() { watchTilt(false); web.onPause(); super.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); if (tilting) watchTilt(true); }

    @Override
    protected void onDestroy() {
        updater.close();
        bt.stop();
        lan.stop();
        listen(false);
        web.destroy();
        web = null;
        super.onDestroy();
    }

    /** Zurück-Taste: erst das Spiel fragen (Pause, Karte schließen), auf dem Titelbild App beenden. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.WP ? WP.back() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
}
