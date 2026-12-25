using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace WinterParty
{
    /// <summary>
    /// Verbindung im WLAN, Gegenstück zu LanLink.java. Beide müssen dieselbe Sprache sprechen:
    /// TCP mit einer Textzeile je Nachricht, leere Zeile = Lebenszeichen, Suche per UDP-Rundruf.
    /// Ereignisse: found (ip\nname), hosting, open, msg, close, error
    /// </summary>
    sealed class LanLink
    {
        const int TcpPort = 47810, UdpPort = 47811, MaxLine = 64 * 1024, MaxClients = 16, PingMs = 2500, TimeoutMs = 9000, HostId = 0;
        const string Ask = "WINTERPARTY?1", Answer = "WINTERPARTY!1\n";

        readonly Action<string, int, string> listener;
        readonly IPAddress bind;   // nur in Tests nicht "alle"
        readonly ConcurrentDictionary<int, Conn> conns = new ConcurrentDictionary<int, Conn>();
        readonly object gate = new object();
        TcpListener server;
        UdpClient answerSocket, searchSocket;
        int nextId;
        volatile int session;   // steigt bei jedem Neustart, damit alte Threads sich beenden

        public LanLink(Action<string, int, string> listener, bool test)
        {
            this.listener = listener;
            bind = test ? IPAddress.Loopback : IPAddress.Any;
        }

        // --- Host ----------------------------------------------------------------
        public void Host(string name)
        {
            lock (gate)
            {
                Stop();
                int run = session;
                TcpListener s;
                try
                {
                    s = new TcpListener(bind, TcpPort) { ExclusiveAddressUse = true };
                    s.Start();
                }
                catch (SocketException) { listener("error", 0, "host"); return; }
                server = s;
                Run("accept", () =>
                {
                    while (run == session)
                    {
                        try
                        {
                            TcpClient c = s.AcceptTcpClient();
                            if (conns.Count >= MaxClients) { c.Close(); continue; }
                            Open(Interlocked.Increment(ref nextId), c, run);
                        }
                        catch (Exception e) when (e is SocketException || e is ObjectDisposedException || e is InvalidOperationException || e is IOException)
                        {
                            if (run != session) return;
                            Thread.Sleep(50);
                        }
                    }
                });
                try
                {
                    UdpClient u = Udp(new IPEndPoint(bind, UdpPort));
                    answerSocket = u;
                    byte[] reply = Encoding.UTF8.GetBytes(Answer + name);
                    Run("answer", () => Receive(u, (data, from) =>
                    {
                        if (data == Ask) try { u.Send(reply, reply.Length, from); } catch (SocketException) { }
                    }));
                }
                catch (SocketException) { /* Suche nicht möglich: Beitritt über die Adresse funktioniert trotzdem */ }
                listener("hosting", 0, Address());
            }
        }

        // --- Mitspieler ------------------------------------------------------------
        public void Search()
        {
            lock (gate)
            {
                StopSearch();
                UdpClient u;
                try { u = Udp(new IPEndPoint(bind, 0)); u.EnableBroadcast = true; } catch (SocketException) { return; }
                searchSocket = u;
                byte[] ask = Encoding.UTF8.GetBytes(Ask);
                Run("ask", () =>
                {
                    while (searchSocket == u)
                    {
                        foreach (IPAddress a in Targets())
                            try { u.Send(ask, ask.Length, new IPEndPoint(a, UdpPort)); }
                            catch (SocketException) { }
                            catch (ObjectDisposedException) { return; }
                        Thread.Sleep(1200);
                    }
                });
                Run("found", () => Receive(u, (data, from) =>
                {
                    if (data.StartsWith(Answer, StringComparison.Ordinal)) listener("found", 0, from.Address + "\n" + data.Substring(Answer.Length));
                }));
            }
        }

        void StopSearch() { UdpClient u = searchSocket; searchSocket = null; if (u != null) u.Close(); }

        static UdpClient Udp(IPEndPoint at)
        {
            var u = new UdpClient(at);
            // Sonst bricht Windows den Empfang ab, sobald ein Gerät "niemand da" meldet
            try { u.Client.IOControl(unchecked((int)0x9800000C), new byte[] { 0, 0, 0, 0 }, null); } catch (SocketException) { }
            return u;
        }

        static void Receive(UdpClient u, Action<string, IPEndPoint> got)
        {
            while (true)
            {
                var from = new IPEndPoint(IPAddress.Any, 0);
                byte[] b;
                try { b = u.Receive(ref from); }
                catch (ObjectDisposedException) { return; }
                catch (NullReferenceException) { return; }
                catch (SocketException) { if (u.Client == null) return; Thread.Sleep(20); continue; }
                got(Encoding.UTF8.GetString(b), from);
            }
        }

        public void Join(string ip)
        {
            lock (gate)
            {
                Stop();
                int run = session;
                Run("join", () =>
                {
                    var c = new TcpClient();
                    try
                    {
                        IPAddress a = IPAddress.Parse(ip);
                        if (!c.ConnectAsync(a, TcpPort).Wait(4000)) throw new IOException();
                        if (run != session) { c.Close(); return; }
                        Open(HostId, c, run);
                    }
                    catch (Exception)
                    {
                        c.Close();
                        if (run == session) listener("error", 0, "join");
                    }
                });
            }
        }

        void Open(int id, TcpClient c, int run)
        {
            c.NoDelay = true;
            c.ReceiveTimeout = c.SendTimeout = TimeoutMs;
            new Conn(this, id, c, run).Start();
        }

        // --- Gemeinsam ---------------------------------------------------------------
        /// <summary>id -1 = an alle</summary>
        public void Send(int id, string text)
        {
            string line = text.Replace('\n', ' ').Replace('\r', ' ');
            if (id == -1) { foreach (Conn c in conns.Values) c.Put(line); return; }
            if (conns.TryGetValue(id, out Conn one)) one.Put(line);
        }

        public void Drop(int id) { if (conns.TryGetValue(id, out Conn c)) c.End(); }

        public void Stop()
        {
            lock (gate)
            {
                session++;
                StopSearch();
                TcpListener s = server; server = null; if (s != null) s.Stop();
                UdpClient u = answerSocket; answerSocket = null; if (u != null) u.Close();
                foreach (Conn c in conns.Values) c.Finish();
                conns.Clear();
            }
        }

        sealed class Conn
        {
            readonly LanLink link;
            readonly int id, run;
            readonly TcpClient socket;
            readonly Stream stream;
            readonly BlockingCollection<string> queue = new BlockingCollection<string>();
            int ended;

            public Conn(LanLink link, int id, TcpClient socket, int run) { this.link = link; this.id = id; this.socket = socket; this.run = run; stream = socket.GetStream(); }

            public void Put(string line) { queue.Add(line); }

            public void Start()
            {
                lock (link.gate)
                {
                    if (run != link.session) { socket.Close(); return; }
                    link.conns[id] = this;
                }
                link.listener("open", id, "");
                Run("read" + id, Read);
                Run("write" + id, Write);
            }

            void Read()
            {
                try
                {
                    var input = new BufferedStream(stream, 8192);
                    var line = new MemoryStream();
                    int b;
                    while ((b = input.ReadByte()) != -1)
                    {
                        if (b != '\n') { if (line.Length >= MaxLine) break; line.WriteByte((byte)b); continue; }
                        if (line.Length == 0) continue;
                        string t = Encoding.UTF8.GetString(line.GetBuffer(), 0, (int)line.Length);
                        line.SetLength(0);
                        if (run == link.session) link.listener("msg", id, t);
                    }
                }
                catch (Exception e) when (e is IOException || e is ObjectDisposedException || e is SocketException) { }
                End();
            }

            /// <summary>"\0" = nach dem Senden schließen</summary>
            void Write()
            {
                try
                {
                    while (Volatile.Read(ref ended) == 0)
                    {
                        if (!queue.TryTake(out string t, PingMs)) t = "";
                        if (t == "\0") break;
                        byte[] b = Encoding.UTF8.GetBytes(t + "\n");
                        stream.Write(b, 0, b.Length);
                    }
                }
                catch (Exception e) when (e is IOException || e is ObjectDisposedException || e is SocketException) { }
                End();
            }

            /// <summary>Noch wartende Nachrichten (z. B. die Abmeldung) senden, dann schließen</summary>
            public void Finish() { queue.Add("\0"); }

            public void End()
            {
                if (Interlocked.Exchange(ref ended, 1) == 1) return;
                socket.Close();
                queue.Add("\0");
                if (((ICollection<KeyValuePair<int, Conn>>)link.conns).Remove(new KeyValuePair<int, Conn>(id, this)) && run == link.session) link.listener("close", id, "");
            }
        }

        // --- Netzwerkadressen ----------------------------------------------------------
        static IEnumerable<NetworkInterface> Interfaces()
        {
            try
            {
                return NetworkInterface.GetAllNetworkInterfaces().Where(n => n.OperationalStatus == OperationalStatus.Up
                    && n.NetworkInterfaceType != NetworkInterfaceType.Loopback && n.NetworkInterfaceType != NetworkInterfaceType.Tunnel).ToList();
            }
            catch (NetworkInformationException) { return new NetworkInterface[0]; }
        }

        static bool IsHome(IPAddress a)
        {
            byte[] b = a.GetAddressBytes();
            return b.Length == 4 && (b[0] == 10 || b[0] == 192 && b[1] == 168 || b[0] == 172 && b[1] >= 16 && b[1] < 32);
        }

        /// <summary>Eigene Adresse im WLAN, leer wenn keine Verbindung besteht. Netze mit Router zuerst, virtuelle haben keinen.</summary>
        public string Address()
        {
            if (IPAddress.IsLoopback(bind)) return bind.ToString();
            string best = "";
            int score = -1;
            foreach (NetworkInterface n in Interfaces())
            {
                IPInterfaceProperties p;
                try { p = n.GetIPProperties(); } catch (NetworkInformationException) { continue; }
                int s = (p.GatewayAddresses.Any(g => g.Address.AddressFamily == AddressFamily.InterNetwork && !g.Address.Equals(IPAddress.Any)) ? 4 : 0)
                    + (n.NetworkInterfaceType == NetworkInterfaceType.Wireless80211 ? 2 : n.NetworkInterfaceType == NetworkInterfaceType.Ethernet ? 1 : 0);
                foreach (UnicastIPAddressInformation a in p.UnicastAddresses)
                    if (IsHome(a.Address) && s > score) { score = s; best = a.Address.ToString(); }
            }
            return best;
        }

        List<IPAddress> Targets()
        {
            var list = new List<IPAddress>();
            if (IPAddress.IsLoopback(bind)) { list.Add(bind); return list; }
            foreach (NetworkInterface n in Interfaces())
            {
                try
                {
                    foreach (UnicastIPAddressInformation a in n.GetIPProperties().UnicastAddresses)
                    {
                        if (!IsHome(a.Address)) continue;
                        byte[] ip = a.Address.GetAddressBytes(), mask = a.IPv4Mask.GetAddressBytes();
                        list.Add(new IPAddress(ip.Select((v, i) => (byte)(v | ~mask[i])).ToArray()));
                    }
                }
                catch (NetworkInformationException) { }
            }
            list.Add(IPAddress.Broadcast);
            return list;
        }

        static void Run(string name, ThreadStart work) { new Thread(work) { IsBackground = true, Name = "lan-" + name }.Start(); }
    }
}
