package de.winterparty.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;

/**
 * Lädt eine neue Version von GitHub, prüft sie und übergibt sie Android zum Einbauen. Gesteuert von js/update.js.
 * Android fragt immer noch einmal nach und nimmt nur Dateien mit derselben Signatur wie die installierte App.
 */
final class Updater {
    interface Listener { void on(String type, int part, String state); }

    static final int ASK = 8;
    private static final String DONE = "de.winterparty.app.UPDATE";
    private static final String FROM = "https://github.com/yannbull/WinterParty/releases/download/v%s/WinterParty.apk";

    private final Activity app;
    private final Listener page;
    private volatile int run;   // zählt hoch, damit ein abgebrochener Download nichts mehr meldet
    private String version = "", sha = "";

    private final BroadcastReceiver answer = new BroadcastReceiver() {
        @Override
        @SuppressWarnings("deprecation")
        public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                try { app.startActivity(ask); } catch (RuntimeException e) { tell(0, "fehler"); }
            } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) tell(0, "nein");
            else if (status != PackageInstaller.STATUS_SUCCESS) tell(0, "fehler");
        }
    };

    Updater(Activity app, Listener page) {
        this.app = app;
        this.page = page;
        IntentFilter f = new IntentFilter(DONE);
        if (Build.VERSION.SDK_INT >= 33) app.registerReceiver(answer, f, Context.RECEIVER_NOT_EXPORTED);
        else app.registerReceiver(answer, f);
    }

    private void tell(int part, String state) { page.on("update", part, state); }

    void start(String version, String sha) {
        if (!version.matches("\\d+\\.\\d+\\.\\d+") || !sha.matches("[0-9a-f]{64}")) { tell(0, "fehler"); return; }
        this.version = version;
        this.sha = sha;
        if (!app.getPackageManager().canRequestPackageInstalls()) { tell(0, "erlauben"); return; }
        int mine = ++run;
        new Thread(() -> work(mine, version, sha), "Update").start();
    }

    void stop() { run++; }

    /** Einstellung öffnen, in der man Winter Party das Einbauen erlaubt */
    void allow() {
        try {
            app.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName())), ASK);
        } catch (RuntimeException e) { tell(0, "erlaubnis"); }
    }

    /** Zurück aus der Einstellung */
    void allowed() {
        if (app.getPackageManager().canRequestPackageInstalls()) start(version, sha); else tell(0, "erlaubnis");
    }

    void close() {
        stop();
        app.unregisterReceiver(answer);
    }

    private void work(int mine, String version, String sha) {
        File file = new File(app.getCacheDir(), "update-" + mine + ".apk");
        try {
            String got;
            try { got = load(mine, String.format(FROM, version), file); }
            catch (IOException e) { if (run == mine) tell(0, "netz"); return; }
            if (run != mine) return;
            if (!sha.equals(got)) { tell(0, "pruefung"); return; }
            tell(100, "einbauen");
            install(file);
        } catch (IOException | GeneralSecurityException | RuntimeException e) {
            if (run == mine) tell(0, "fehler");
        } finally {
            if (!file.delete()) file.deleteOnExit();
        }
    }

    private String load(int mine, String url, File file) throws IOException, GeneralSecurityException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        try {
            if (c.getResponseCode() != 200) throw new IOException("Antwort " + c.getResponseCode());
            long all = c.getContentLengthLong(), done = 0;
            int last = 0;
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            byte[] b = new byte[64 * 1024];
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(file)) {
                for (int n; (n = in.read(b)) > 0; ) {
                    if (run != mine) return "";
                    out.write(b, 0, n);
                    hash.update(b, 0, n);
                    done += n;
                    int part = all > 0 ? (int) (done * 100 / all) : 0;
                    if (part > last) tell(last = part, "laden");
                }
            }
            StringBuilder hex = new StringBuilder();
            for (byte v : hash.digest()) hex.append(String.format("%02x", v));
            return hex.toString();
        } finally { c.disconnect(); }
    }

    private void install(File file) throws IOException {
        PackageInstaller installer = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());   // etwas anderes als Winter Party lehnt Android dann ab
        int id = installer.createSession(p);
        try (PackageInstaller.Session s = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(file); OutputStream out = s.openWrite("WinterParty", 0, file.length())) {
                byte[] b = new byte[64 * 1024];
                for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                s.fsync(out);
            }
            // Android trägt das Ergebnis in die Antwort ein, darum muss sie veränderbar sein
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(app, id, new Intent(DONE).setPackage(app.getPackageName()), flags).getIntentSender());
        } catch (IOException | RuntimeException e) {
            try { installer.abandonSession(id); } catch (RuntimeException ignored) { }
            throw e;
        }
    }
}
