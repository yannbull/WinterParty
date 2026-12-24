package de.winterparty.app;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.ParcelUuid;
import android.os.SystemClock;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Spiel über Bluetooth, ohne Kopplung (ab Android 10).
 * Der Host sendet eine Kennung (Bluetooth LE) mit Spielname und Kanalnummer aus. Mitspieler finden sie und
 * öffnen einen L2CAP-Kanal. Ab da übernimmt LanLink die Verbindung wie im WLAN.
 * Berechtigungen und eingeschaltetes Bluetooth prüft MainActivity vorher.
 */
@SuppressLint("MissingPermission")
@TargetApi(29)
class BtLink {
    static final String PREFIX = "bt:";
    private static final ParcelUuid SERVICE = new ParcelUuid(UUID.fromString("6b1d7c52-3f0e-4a57-9c1e-2d8f5a40b716"));
    /** 0xFFFF ist für eigene Zwecke ohne Firmenkennung vorgesehen */
    private static final int MAKER = 0xFFFF, NAME_BYTES = 23;

    private static class Seen { BluetoothDevice device; int psm; long at, told; }

    private final Context context;
    private final LanLink link;
    private final LanLink.Listener listener;
    private final Map<String, Seen> seen = new ConcurrentHashMap<>();
    /** Android erlaubt höchstens fünf Suchstarts in 30 Sekunden */
    private final ArrayDeque<Long> starts = new ArrayDeque<>();
    private volatile int session = 0;
    private BluetoothServerSocket server;
    private AdvertiseCallback advert;
    private ScanCallback scan;
    private BluetoothGatt gatt;

    BtLink(Context context, LanLink link, LanLink.Listener listener) {
        this.context = context; this.link = link; this.listener = listener;
    }

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
        return m == null ? null : m.getAdapter();
    }

    // --- Host ---------------------------------------------------------------------
    synchronized void host(String name) {
        stop();
        final int mine = session, run = link.begin();
        final BluetoothServerSocket s;
        final byte[] data;
        try {
            s = adapter().listenUsingInsecureL2capChannel();
            server = s;
            data = card(s.getPsm(), 1 + new Random().nextInt(65535), name);
        } catch (IOException | RuntimeException e) {
            listener.onEvent("error", 0, "host");
            return;
        }
        advertise(data, mine, true);
        thread("accept", () -> {
            while (mine == session) {
                try {
                    BluetoothSocket c = s.accept();
                    link.accept(c.getInputStream(), c.getOutputStream(), c, run);
                    // Manche Geräte hören nach einer Verbindung auf zu senden
                    sleep(300);
                    advertise(data, mine, false);
                } catch (IOException e) {
                    if (mine != session) return;
                    sleep(300);
                }
            }
        });
    }

    /** Kanalnummer, Spielnummer, Name. Passt in ein einzelnes Funkpaket */
    private static byte[] card(int psm, int game, String name) {
        StringBuilder t = new StringBuilder(name);
        while (t.toString().getBytes(StandardCharsets.UTF_8).length > NAME_BYTES) t.setLength(t.offsetByCodePoints(t.length(), -1));
        byte[] n = t.toString().getBytes(StandardCharsets.UTF_8), b = new byte[4 + n.length];
        b[0] = (byte) (psm >> 8); b[1] = (byte) psm; b[2] = (byte) (game >> 8); b[3] = (byte) game;
        System.arraycopy(n, 0, b, 4, n.length);
        return b;
    }

    private synchronized void advertise(byte[] data, int mine, boolean first) {
        if (mine != session) return;
        stopAdvert();
        AdvertiseCallback cb = new AdvertiseCallback() {
            @Override public void onStartSuccess(AdvertiseSettings s) { if (first && mine == session) listener.onEvent("hosting", 0, ""); }
            @Override public void onStartFailure(int code) { if (first && mine == session) listener.onEvent("error", 0, "host"); }
        };
        try {
            BluetoothLeAdvertiser a = adapter().getBluetoothLeAdvertiser();
            if (a == null) { cb.onStartFailure(0); return; }
            AdvertiseSettings set = new AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                    .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH).setConnectable(true).setTimeout(0).build();
            a.startAdvertising(set, new AdvertiseData.Builder().addServiceUuid(SERVICE).build(),
                    new AdvertiseData.Builder().addManufacturerData(MAKER, data).build(), cb);
            advert = cb;
        } catch (RuntimeException e) {
            cb.onStartFailure(0);
        }
    }

    private void stopAdvert() {
        AdvertiseCallback cb = advert;
        advert = null;
        if (cb == null) return;
        try { adapter().getBluetoothLeAdvertiser().stopAdvertising(cb); } catch (RuntimeException ignored) { }
    }

    // --- Mitspieler -----------------------------------------------------------------
    synchronized void search() {
        final int mine = session;
        thread("search", () -> { while (mine == session && !startScan(mine)) sleep(400); });
    }

    /** false = gerade nicht möglich, später noch einmal versuchen */
    private synchronized boolean startScan(int mine) {
        if (scan != null || mine != session) return true;
        long now = SystemClock.elapsedRealtime();
        while (!starts.isEmpty() && now - starts.peek() > 31000) starts.poll();
        if (starts.size() >= 4) return false;
        ScanCallback cb = new ScanCallback() {
            @Override public void onScanResult(int type, ScanResult r) { note(r); }
        };
        try {
            BluetoothLeScanner s = adapter().getBluetoothLeScanner();
            if (s == null) return false;
            s.startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(SERVICE).build()),
                    new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), cb);
        } catch (RuntimeException e) {
            return false;
        }
        starts.add(now);
        scan = cb;
        return true;
    }

    private synchronized void stopScan() {
        ScanCallback cb = scan;
        scan = null;
        if (cb == null) return;
        try { adapter().getBluetoothLeScanner().stopScan(cb); } catch (RuntimeException ignored) { }
    }

    private void note(ScanResult r) {
        byte[] b = r.getScanRecord() == null ? null : r.getScanRecord().getManufacturerSpecificData(MAKER);
        if (b == null || b.length < 4) return;
        String key = PREFIX + ((b[2] & 255) << 8 | b[3] & 255);
        Seen s = seen.get(key);
        if (s == null) s = new Seen();
        long now = SystemClock.elapsedRealtime();
        s.device = r.getDevice();
        s.psm = (b[0] & 255) << 8 | b[1] & 255;
        s.at = now;
        seen.put(key, s);
        if (now - s.told < 800) return;
        s.told = now;
        listener.onEvent("found", 0, key + "\n" + new String(b, 4, b.length - 4, StandardCharsets.UTF_8));
    }

    void join(String key) {
        final int mine, run;
        synchronized (this) { halt(); mine = session; run = link.begin(); }
        thread("join", () -> {
            for (int attempt = 0; attempt < 3 && mine == session; attempt++) {
                Seen s = find(key, mine);
                if (s == null) break;
                stopScan();
                sleep(120);
                BluetoothSocket k = connect(s);
                if (k == null) { s.at = 0; continue; }
                if (mine != session) { close(k); return; }
                try { link.attach(LanLink.HOST_ID, k.getInputStream(), k.getOutputStream(), k, run); } catch (IOException e) { close(k); continue; }
                hurry(s.device, mine);
                return;
            }
            if (mine == session) listener.onEvent("error", 0, "join");
        });
    }

    /** Die Funkadresse des Hosts wechselt ab und zu, darum zählt nur ein frischer Fund */
    private Seen find(String key, int mine) {
        long end = SystemClock.elapsedRealtime() + 8000;
        while (mine == session && SystemClock.elapsedRealtime() < end) {
            Seen s = seen.get(key);
            if (s != null && SystemClock.elapsedRealtime() - s.at < 2500) return s;
            startScan(mine);
            sleep(150);
        }
        return null;
    }

    private BluetoothSocket connect(Seen s) {
        final BluetoothSocket k;
        try { k = s.device.createInsecureL2capChannel(s.psm); } catch (IOException | RuntimeException e) { return null; }
        final boolean[] done = {false};
        thread("limit", () -> { sleep(7000); synchronized (done) { if (!done[0]) { done[0] = true; close(k); } } });
        try { k.connect(); } catch (IOException | RuntimeException e) { close(k); synchronized (done) { done[0] = true; } return null; }
        synchronized (done) { if (done[0]) return null; done[0] = true; }
        return k;
    }

    /** Kürzere Funkabstände, damit Minispiele flüssig bleiben. Klappt es nicht, läuft das Spiel trotzdem */
    private synchronized void hurry(BluetoothDevice d, int mine) {
        if (mine != session) return;
        try {
            gatt = d.connectGatt(context, false, new BluetoothGattCallback() {
                @Override public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
                    if (state != BluetoothProfile.STATE_CONNECTED) return;
                    try {
                        g.requestConnectionPriority(BluetoothGatt.CONNECTION_PRIORITY_HIGH);
                        g.setPreferredPhy(BluetoothDevice.PHY_LE_2M_MASK, BluetoothDevice.PHY_LE_2M_MASK, BluetoothDevice.PHY_OPTION_NO_PREFERRED);
                    } catch (RuntimeException ignored) { }
                }
            }, BluetoothDevice.TRANSPORT_LE);
        } catch (RuntimeException ignored) { }
    }

    // --- Ende -------------------------------------------------------------------------
    /** Alles außer der Suche beenden. Bestehende Verbindungen schließt LanLink */
    private void halt() {
        session++;
        stopAdvert();
        BluetoothServerSocket s = server;
        server = null;
        if (s != null) { try { s.close(); } catch (IOException ignored) { } }
        BluetoothGatt g = gatt;
        gatt = null;
        // Erst nach der Abmeldung trennen, die LanLink noch sendet
        if (g != null) thread("gatt", () -> { sleep(600); try { g.close(); } catch (RuntimeException ignored) { } });
    }

    synchronized void stop() { halt(); stopScan(); seen.clear(); }

    private static void close(BluetoothSocket s) { try { s.close(); } catch (IOException ignored) { } }

    private static void sleep(int ms) { SystemClock.sleep(ms); }

    private static void thread(String name, Runnable r) {
        Thread t = new Thread(r, "bt-" + name);
        t.setDaemon(true);
        t.start();
    }
}
