package de.winterparty.app;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.zip.Deflater;
import java.util.zip.DeflaterOutputStream;
import java.util.zip.InflaterInputStream;

/**
 * Verbindung zwischen Geräten im selben WLAN: ein Host (TCP-Server), mehrere Mitspieler.
 * Nachrichten sind Textzeilen. Spiele werden per UDP-Rundruf gefunden.
 * Für Bluetooth liefert BtLink fertige Leitungen, siehe accept() und attach().
 * Reines Java ohne Android-Klassen, damit es sich am PC testen lässt.
 */
public class LanLink {
    public interface Listener {
        /** type: found (text = "ip\nname"), hosting, open, msg, close, error */
        void onEvent(String type, int id, String text);
    }

    static final int TCP_PORT = 47810, UDP_PORT = 47811;
    static final int MAX_LINE = 64 * 1024, MAX_CLIENTS = 16;
    static final int PING_MS = 2500, TIMEOUT_MS = 9000;
    static final String ASK = "WINTERPARTY?1", ANSWER = "WINTERPARTY!1\n";
    /** Kennung des Hosts aus Sicht eines Mitspielers */
    static final int HOST_ID = 0;

    private final Listener listener;
    private final Map<Integer, Conn> conns = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(1);
    private volatile ServerSocket server;
    private volatile DatagramSocket answerSocket, searchSocket;
    /** Steigt bei jedem Neustart, damit alte Threads sich beenden */
    private volatile int session = 0;

    public LanLink(Listener listener) { this.listener = listener; }

    /** null = alle Netzwerke (wird nur in Tests überschrieben) */
    protected InetAddress bindAddress() { return null; }

    // --- Host ---------------------------------------------------------------------
    public synchronized void host(String name) {
        stop();
        final int run = session;
        try {
            ServerSocket s = new ServerSocket();
            s.setReuseAddress(true);
            s.bind(new InetSocketAddress(bindAddress(), TCP_PORT));
            server = s;
        } catch (IOException e) {
            listener.onEvent("error", 0, "host");
            return;
        }
        final ServerSocket s = server;
        thread("accept", () -> {
            while (run == session) {
                try {
                    Socket c = s.accept();
                    if (conns.size() >= MAX_CLIENTS) { c.close(); continue; }
                    open(nextId.getAndIncrement(), c, run);
                } catch (IOException e) {
                    if (s.isClosed()) return;
                }
            }
        });
        thread("answer", () -> answer(name, run));
        listener.onEvent("hosting", 0, address());
    }

    private void answer(String name, int run) {
        try (DatagramSocket u = new DatagramSocket(null)) {
            u.setReuseAddress(true);
            u.bind(new InetSocketAddress(bindAddress(), UDP_PORT));
            answerSocket = u;
            if (run != session) return;
            byte[] reply = (ANSWER + name).getBytes(StandardCharsets.UTF_8), buf = new byte[256];
            while (run == session) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                u.receive(p);
                if (ASK.equals(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8))) {
                    try { u.send(new DatagramPacket(reply, reply.length, p.getSocketAddress())); } catch (IOException ignored) { }
                }
            }
        } catch (IOException ignored) {
            // Suche nicht möglich: Beitritt über die Adresse funktioniert trotzdem
        }
    }

    // --- Mitspieler -----------------------------------------------------------------
    public synchronized void search() {
        stopSearch();
        final DatagramSocket u;
        try {
            u = new DatagramSocket(new InetSocketAddress(bindAddress(), 0));
            u.setBroadcast(true);
        } catch (IOException e) {
            return;
        }
        searchSocket = u;
        thread("ask", () -> {
            byte[] ask = ASK.getBytes(StandardCharsets.UTF_8);
            while (!u.isClosed()) {
                for (InetAddress a : searchTargets()) {
                    try { u.send(new DatagramPacket(ask, ask.length, a, UDP_PORT)); } catch (IOException ignored) { }
                }
                sleep(1200);
            }
        });
        thread("found", () -> {
            byte[] buf = new byte[512];
            while (!u.isClosed()) {
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    u.receive(p);
                    String t = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                    if (t.startsWith(ANSWER)) {
                        listener.onEvent("found", 0, p.getAddress().getHostAddress() + "\n" + t.substring(ANSWER.length()));
                    }
                } catch (IOException ignored) { }
            }
        });
    }

    public synchronized void stopSearch() {
        DatagramSocket u = searchSocket;
        searchSocket = null;
        if (u != null) u.close();
    }

    public synchronized void join(String ip) {
        stop();
        final int run = session;
        thread("join", () -> {
            Socket s = new Socket();
            try {
                s.connect(new InetSocketAddress(ip, TCP_PORT), 4000);
            } catch (IOException | RuntimeException e) {
                close(s);
                if (run == session) listener.onEvent("error", 0, "join");
                return;
            }
            if (run != session) { close(s); return; }
            try { open(HOST_ID, s, run); } catch (IOException e) { listener.onEvent("error", 0, "join"); }
        });
    }

    // --- Fremde Leitungen (Bluetooth) ---------------------------------------------------
    /** Alles beenden und die Nummer der neuen Sitzung liefern */
    synchronized int begin() { stop(); return session; }

    /** Host: ein Mitspieler hat sich verbunden */
    void accept(InputStream in, OutputStream os, Closeable line, int run) throws IOException {
        if (conns.size() >= MAX_CLIENTS) { line.close(); return; }
        attach(nextId.getAndIncrement(), in, os, line, run);
    }

    /** Bluetooth ist viel langsamer als WLAN, darum wird hier alles gepackt */
    void attach(int id, InputStream in, OutputStream os, Closeable line, int run) throws IOException {
        new Conn(id, new InflaterInputStream(in), new DeflaterOutputStream(os, new Deflater(Deflater.DEFAULT_COMPRESSION), 4096, true), line, run, true).start();
    }

    private void open(int id, Socket s, int run) throws IOException {
        s.setTcpNoDelay(true);
        s.setSoTimeout(TIMEOUT_MS);
        new Conn(id, s.getInputStream(), s.getOutputStream(), s, run, false).start();
    }

    // --- Gemeinsam --------------------------------------------------------------------
    /** id -1 = an alle */
    public void send(int id, String text) {
        String line = text.replace('\n', ' ').replace('\r', ' ');
        if (id == -1) { for (Conn c : conns.values()) c.put(line); return; }
        Conn c = conns.get(id);
        if (c != null) c.put(line);
    }

    public void drop(int id) {
        Conn c = conns.get(id);
        if (c != null) c.end();
    }

    public synchronized void stop() {
        session++;
        stopSearch();
        ServerSocket s = server;
        server = null;
        if (s != null) { try { s.close(); } catch (IOException ignored) { } }
        DatagramSocket u = answerSocket;
        answerSocket = null;
        if (u != null) u.close();
        for (Conn c : new ArrayList<>(conns.values())) c.finish();
        conns.clear();
    }

    private class Conn {
        final int id, run;
        final Closeable socket;
        final boolean slow;
        final InputStream in;
        final OutputStream os;
        final LinkedBlockingQueue<String> out = new LinkedBlockingQueue<>();
        private volatile boolean ended;
        private volatile long heard = System.nanoTime();

        Conn(int id, InputStream in, OutputStream os, Closeable socket, int run, boolean slow) {
            this.id = id; this.socket = socket; this.run = run; this.slow = slow; this.os = os;
            this.in = new BufferedInputStream(in);
        }

        /** Minispiele: Zustand (ms) und Eingabe (mi) sind immer vollständig, auf langsamer Leitung zählt nur der neueste */
        void put(String line) {
            if (slow) for (String kind : new String[]{"{\"t\":\"ms\"", "{\"t\":\"mi\""}) if (line.startsWith(kind)) out.removeIf(o -> o.startsWith(kind));
            out.add(line);
        }

        void start() {
            synchronized (LanLink.this) {
                if (run != session) { close(socket); return; }
                conns.put(id, this);
            }
            listener.onEvent("open", id, "");
            thread("read" + id, this::read);
            thread("write" + id, this::write);
        }

        private void read() {
            ByteArrayOutputStream line = new ByteArrayOutputStream();
            try {
                int b;
                while ((b = in.read()) != -1) {
                    if (b == '\n') heard = System.nanoTime();
                    if (b != '\n') {
                        if (line.size() >= MAX_LINE) break;
                        line.write(b);
                        continue;
                    }
                    String t = new String(line.toByteArray(), StandardCharsets.UTF_8);
                    line.reset();
                    if (!t.isEmpty() && run == session) listener.onEvent("msg", id, t);
                }
            } catch (IOException ignored) { }
            end();
        }

        /** Leere Zeile = Lebenszeichen, "\0" = nach dem Senden schließen */
        private void write() {
            try {
                while (!ended && System.nanoTime() - heard < TIMEOUT_MS * 1_000_000L) {
                    String t = out.poll(PING_MS, TimeUnit.MILLISECONDS);
                    if ("\0".equals(t)) break;
                    os.write(((t == null ? "" : t) + "\n").getBytes(StandardCharsets.UTF_8));
                    os.flush();
                }
                if (slow && !ended) sleep(250);   // Bluetooth verwirft beim Schließen, was noch nicht gesendet ist
            } catch (IOException | InterruptedException ignored) { }
            end();
        }

        /** Noch wartende Nachrichten (z. B. die Abmeldung) senden, dann schließen */
        void finish() { out.add("\0"); }

        void end() {
            synchronized (this) { if (ended) return; ended = true; }
            close(socket);
            out.add("\0");
            if (conns.remove(id, this) && run == session) listener.onEvent("close", id, "");
        }
    }

    // --- Netzwerkadressen ---------------------------------------------------------------
    /** Eigene Adresse im WLAN, leer wenn keine Verbindung besteht */
    public String address() {
        String best = "";
        int score = -1;
        for (NetworkInterface n : interfaces()) {
            String name = n.getName().toLowerCase();
            int s = name.startsWith("wlan") ? 4 : name.startsWith("swlan") || name.startsWith("ap") ? 3 : name.startsWith("eth") ? 2
                    : name.startsWith("rmnet") || name.startsWith("tun") || name.startsWith("ccmni") ? 0 : 1;
            for (InterfaceAddress a : n.getInterfaceAddresses()) {
                if (a.getAddress() instanceof Inet4Address && a.getAddress().isSiteLocalAddress() && s > score && s > 0) {
                    score = s;
                    best = a.getAddress().getHostAddress();
                }
            }
        }
        return best;
    }

    protected List<InetAddress> searchTargets() {
        List<InetAddress> list = new ArrayList<>();
        for (NetworkInterface n : interfaces()) {
            for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) list.add(a.getBroadcast());
        }
        try { list.add(InetAddress.getByAddress(new byte[]{-1, -1, -1, -1})); } catch (IOException ignored) { }
        return list;
    }

    private static List<NetworkInterface> interfaces() {
        List<NetworkInterface> list = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (n.isUp() && !n.isLoopback()) list.add(n);
            }
        } catch (IOException | NullPointerException ignored) { }
        return list;
    }

    private static void close(Closeable s) { try { s.close(); } catch (IOException ignored) { } }

    private static void sleep(int ms) { try { Thread.sleep(ms); } catch (InterruptedException ignored) { } }

    private static void thread(String name, Runnable r) {
        Thread t = new Thread(r, "lan-" + name);
        t.setDaemon(true);
        t.start();
    }
}
