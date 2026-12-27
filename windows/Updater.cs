using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace WinterParty
{
    /// <summary>
    /// Lädt eine neue WinterParty.exe von GitHub, prüft sie, tauscht sie gegen die laufende und startet neu. Gesteuert von js/update.js.
    /// Windows erlaubt nicht, eine laufende .exe zu überschreiben, umbenennen geht aber: alt weg, neu hin.
    /// </summary>
    sealed class Updater
    {
        const string From = "https://github.com/yannbull/WinterParty/releases/download/v{0}/WinterParty.exe";
        static string Exe { get { return Assembly.GetExecutingAssembly().Location; } }
        public static string Version { get { return Assembly.GetExecutingAssembly().GetName().Version.ToString(3); } }

        readonly Action<string, int, string> page;
        readonly Action close;
        CancellationTokenSource run;

        public Updater(Action<string, int, string> page, Action close) { this.page = page; this.close = close; }

        public void Stop() { run?.Cancel(); }

        public async void Start(string version, string sha)
        {
            if (!Regex.IsMatch(version, @"^\d+\.\d+\.\d+$") || !Regex.IsMatch(sha, "^[0-9a-f]{64}$")) { page("update", 0, "fehler"); return; }
            Stop();
            var mine = run = new CancellationTokenSource();
            string state = await Task.Run(() => Work(string.Format(From, version), sha, mine.Token));
            if (mine.IsCancellationRequested) return;
            if (state != null) { page("update", 0, state); return; }
            page("update", 100, "einbauen");
            await Task.Delay(900);
            try { Swap(); }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is Win32Exception) { page("update", 0, "fehler"); return; }
            close();
        }

        /// <summary>null = geladen und geprüft</summary>
        string Work(string url, string sha, CancellationToken stop)
        {
            string file = Exe + ".neu";
            try { File.WriteAllBytes(file, new byte[0]); }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { return "ordner"; }
            string got = "";
            try
            {
                var q = (HttpWebRequest)WebRequest.Create(url);
                q.Timeout = 15000;
                q.ReadWriteTimeout = 20000;
                q.UserAgent = "WinterParty";
                using (stop.Register(q.Abort))
                using (WebResponse r = q.GetResponse())
                using (Stream from = r.GetResponseStream())
                using (SHA256 hash = SHA256.Create())
                using (FileStream to = File.Create(file))
                {
                    long done = 0;
                    int last = 0;
                    var b = new byte[64 * 1024];
                    for (int n; (n = from.Read(b, 0, b.Length)) > 0;)
                    {
                        to.Write(b, 0, n);
                        hash.TransformBlock(b, 0, n, null, 0);
                        done += n;
                        int part = r.ContentLength > 0 ? (int)(done * 100 / r.ContentLength) : 0;
                        if (part > last) page("update", last = part, "laden");
                    }
                    hash.TransformFinalBlock(b, 0, 0);
                    got = BitConverter.ToString(hash.Hash).Replace("-", "").ToLowerInvariant();
                }
            }
            catch (Exception e) when (e is WebException || e is IOException || e is UnauthorizedAccessException || stop.IsCancellationRequested) { Delete(file); return "netz"; }
            if (stop.IsCancellationRequested) { Delete(file); return "netz"; }
            if (got == sha) return null;
            Delete(file);
            return "pruefung";
        }

        static void Swap()
        {
            string exe = Exe, old = exe + ".alt", fresh = exe + ".neu";
            Delete(old);
            File.Move(exe, old);
            try
            {
                File.Move(fresh, exe);
                // Die neue Version wartet, bis diese hier beendet ist (siehe After)
                Process.Start(new ProcessStartInfo(exe, "--nach " + Process.GetCurrentProcess().Id) { UseShellExecute = false })?.Dispose();
            }
            catch
            {
                if (File.Exists(exe)) Delete(exe);
                File.Move(old, exe);   // zurück zur alten Version
                throw;
            }
        }

        /// <summary>Beim Start: nach einem Update auf das Ende der alten Version warten und ihre Datei wegräumen</summary>
        public static void After(string[] args)
        {
            if (args.Length == 2 && args[0] == "--nach" && int.TryParse(args[1], out int id))
                try { using (Process p = Process.GetProcessById(id)) p.WaitForExit(15000); } catch (Exception e) when (e is ArgumentException || e is InvalidOperationException || e is Win32Exception) { /* schon beendet */ }
            for (int i = 0; i < 10 && File.Exists(Exe + ".alt"); i++) { Delete(Exe + ".alt"); if (File.Exists(Exe + ".alt")) Thread.Sleep(100); }
            Delete(Exe + ".neu");
        }

        static void Delete(string file) { try { File.Delete(file); } catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { /* dann beim nächsten Start */ } }
    }
}
