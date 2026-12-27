using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace WinterParty
{
    /// <summary>Zeigt das Spiel (dieselben Dateien wie in der Android-App) im Vollbild und verbindet es mit dem WLAN.</summary>
    sealed class MainWindow : Form
    {
        const string Home = "https://winterparty.example/";   // gibt es im Internet nicht, alles kommt aus der .exe
        static readonly Color Night = Color.FromArgb(0x1B, 0x21, 0x58);

        WebView2 web;
        int crashes;
        readonly LanLink lan;
        readonly Updater updater;
        readonly ZipArchive game = new ZipArchive(new MemoryStream(Program.Resource("www.zip")));
        readonly string loader;
        bool full, leaving, ready;
        DateTime crashed;

        /// <summary>
        /// LanBridge wie in MainActivity.java, ohne Bluetooth. Für js/net.js und js/lobby.js.
        /// Neigung und Bildrate liefert hier der Browser selbst, darum fehlen tilt, fast und maxHz.
        /// </summary>
        const string Bridge = @"(() => {
  const w = window.chrome.webview, send = (...a) => w.postMessage(a.join('\n')); let address = '';
  const b = { address: () => address, awake: on => send('awake', on ? 1 : 0), send: (id, text) => send('send', id, text) };
  for (const k of ['host', 'search', 'join', 'drop', 'stop', 'quit', 'window', 'update', 'updateStop']) b[k] = (...a) => send(k, ...a);
  const kept = KEPT; b.kept = k => kept[k] || ''; b.keep = (k, text) => { kept[k] = text; send('keep', k, text); };
  b.version = () => 'VERSION'; window.LanBridge = b;
  w.addEventListener('message', e => { const [type, id, ...text] = e.data.split('\n'); if (type === 'address') address = text[0]; else Net.onNative(type, +id, text.join('\n')); });
})();";

        public MainWindow(string loader)
        {
            this.loader = loader;
            Text = "Winter Party";
            Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
            BackColor = Night;
            AutoScaleMode = AutoScaleMode.None;
            StartPosition = FormStartPosition.CenterScreen;
            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            Size = new Size(area.Width * 4 / 5, area.Height * 4 / 5);
            MinimumSize = new Size(660, 420);
            lan = new LanLink(ToPage, Program.Test != null);
            updater = new Updater(ToPage, () => { if (IsHandleCreated) BeginInvoke((Action)Close); });
            if (Program.Test == null) FullScreen(true);
            else { StartPosition = FormStartPosition.Manual; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; Bounds = new Rectangle(-6000, 0, 1280, 800); }
            Load += async (s, e) => await Begin();
        }

        protected override bool ShowWithoutActivation => Program.Test != null;

        async Task Begin()
        {
            web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Night };
            Controls.Add(web);
            try
            {
                if (!ready) CoreWebView2Environment.SetLoaderDllFolderPath(loader);   // nur einmal erlaubt
                ready = true;
                var options = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required " + Environment.GetEnvironmentVariable("WINTERPARTY_ARGS"));
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "Daten"), options);
                await web.EnsureCoreWebView2Async(env);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show("Auf diesem PC fehlt „Microsoft Edge WebView2“. Es ist kostenlos und kommt von Microsoft.\n\nSoll die Download-Seite geöffnet werden? Danach Winter Party neu starten.", "Winter Party", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                    Process.Start(new ProcessStartInfo("https://developer.microsoft.com/microsoft-edge/webview2/") { UseShellExecute = true });
                Close();
                return;
            }
            catch (Exception e)
            {
                Program.Fail("Das Spiel konnte nicht gestartet werden.\n\n" + e.Message);
                Close();
                return;
            }
            CoreWebView2 core = web.CoreWebView2;
            CoreWebView2Settings s = core.Settings;
            s.AreDefaultContextMenusEnabled = s.AreDevToolsEnabled = s.IsStatusBarEnabled = s.IsZoomControlEnabled = s.IsPinchZoomEnabled = s.IsSwipeNavigationEnabled = false;
            s.AreBrowserAcceleratorKeysEnabled = s.IsGeneralAutofillEnabled = s.IsPasswordAutosaveEnabled = s.AreHostObjectsAllowed = false;
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += Serve;
            core.WebMessageReceived += FromPage;
            core.NewWindowRequested += (o, e) => e.Handled = true;
            core.NavigationStarting += (o, e) => { if (!e.Uri.StartsWith(Home, StringComparison.Ordinal)) e.Cancel = true; };
            core.ProcessFailed += (o, e) => { if (Program.Test != null) File.AppendAllText(Path.Combine(Program.Data, "log.txt"), DateTime.Now.ToString("T") + " " + e.ProcessFailedKind + " " + e.Reason + " " + e.ExitCode + " " + e.ProcessDescription + "\n"); if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) BeginInvoke((Action)Restart); };
            web.PreviewKeyDown += (o, e) => { if (e.KeyCode == Keys.F11) FullScreen(!full); };
            await core.AddScriptToExecuteOnDocumentCreatedAsync(Bridge.Replace("VERSION", Updater.Version).Replace("KEPT", Kept()));
            core.Navigate(Home + "index.html");
            web.Focus();
        }

        /// <summary>
        /// Die Anzeige ist abgestürzt: neu aufbauen, das Spiel beginnt wieder im Titelbild.
        /// Kommt vor allem mit RivaTuner (MSI Afterburner) vor, das sich in alle Fenster einklinkt.
        /// </summary>
        async void Restart()
        {
            if (leaving) return;
            lan.Stop();
            Controls.Remove(web);
            web.Dispose();
            web = null;
            if (DateTime.UtcNow - crashed > TimeSpan.FromMinutes(2)) crashes = 0;
            crashed = DateTime.UtcNow;
            if (++crashes > 4) { Program.Fail("Die Anzeige ist mehrmals abgestürzt. Oft liegt das an Programmen mit Einblendungen wie RivaTuner oder MSI Afterburner. Bitte solche Programme beenden und Winter Party neu starten."); Close(); return; }
            await Begin();
        }

        static readonly Dictionary<string, string> Types = new Dictionary<string, string>
        {
            [".html"] = "text/html; charset=utf-8", [".js"] = "text/javascript; charset=utf-8", [".css"] = "text/css; charset=utf-8",
            [".jpg"] = "image/jpeg", [".png"] = "image/png", [".svg"] = "image/svg+xml", [".woff2"] = "font/woff2"
        };

        void Serve(object sender, CoreWebView2WebResourceRequestedEventArgs e)
        {
            CoreWebView2Environment env = web.CoreWebView2.Environment;
            var url = new Uri(e.Request.Uri);
            if (url.Scheme == "data" || url.Scheme == "blob") return;
            // Nur die Hörproben für „Guess the Song“ dürfen aus dem Internet kommen
            if (url.Scheme == "https" && (url.Host == "itunes.apple.com" || url.Host.EndsWith(".itunes.apple.com", StringComparison.Ordinal))) return;
            if (url.Scheme == "https" && url.Host == "api.github.com" && url.AbsolutePath == "/repos/yannbull/WinterParty/releases/latest") return;   // Suche nach einer neuen Version
            string path = Uri.UnescapeDataString(url.AbsolutePath).TrimStart('/');
            ZipArchiveEntry file = e.Request.Uri.StartsWith(Home, StringComparison.Ordinal) ? game.GetEntry(path) ?? game.GetEntry(path.Replace('/', '\\')) : null;
            if (file == null) { e.Response = env.CreateWebResourceResponse(null, 404, "Not Found", ""); return; }
            var m = new MemoryStream((int)file.Length);
            using (Stream s = file.Open()) s.CopyTo(m);
            m.Position = 0;
            Types.TryGetValue(Path.GetExtension(path), out string type);
            e.Response = env.CreateWebResourceResponse(m, 200, "OK", "Content-Type: " + (type ?? "application/octet-stream") + "\nCache-Control: no-store");
        }

        // --- Spielstände sofort sichern, siehe saves in js/game.js -----------------------
        static string Folder { get { return Path.Combine(Program.Data, "saves"); } }

        static void Keep(string key, string text)
        {
            if (!Regex.IsMatch(key, @"^[a-z0-9.]{1,40}$")) return;
            try
            {
                Directory.CreateDirectory(Folder);
                string file = Path.Combine(Folder, key + ".json"), fresh = file + ".neu";
                File.WriteAllText(fresh, text);   // erst fertig schreiben, dann tauschen: nie ein halber Spielstand
                if (File.Exists(file)) File.Replace(fresh, file, null); else File.Move(fresh, file);
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { /* dann bleibt der Speicher des Browsers */ }
        }

        /// <summary>Alle Spielstände als JavaScript-Objekt { Name: Text }</summary>
        static string Kept()
        {
            try
            {
                if (!Directory.Exists(Folder)) return "{}";
                return "{" + string.Join(",", Directory.GetFiles(Folder, "*.json").Select(f => Quote(Path.GetFileNameWithoutExtension(f)) + ":" + Quote(File.ReadAllText(f)))) + "}";
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { return "{}"; }
        }

        static string Quote(string t) { return "\"" + string.Concat(t.Select(c => c < ' ' || c == '"' || c == '\\' || c > '~' ? "\\u" + ((int)c).ToString("x4") : c.ToString())) + "\""; }

        // --- Seite → Windows ---------------------------------------------------------
        void FromPage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string all;
            try { all = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; }
            string[] a = all.Split(new[] { '\n' }, 2);
            string x = a.Length > 1 ? a[1] : "";
            switch (a[0])
            {
                case "host": lan.Host(x); break;
                case "search": ToPage("address", 0, lan.Address()); lan.Search(); break;
                case "join": lan.Join(x); break;
                case "send": string[] m = x.Split(new[] { '\n' }, 2); if (m.Length == 2 && int.TryParse(m[0], out int to)) lan.Send(to, m[1]); break;
                case "drop": if (int.TryParse(x, out int id)) lan.Drop(id); break;
                case "stop": lan.Stop(); break;
                case "keep": string[] s = x.Split(new[] { '\n' }, 2); if (s.Length == 2) Keep(s[0], s[1]); break;
                case "awake": SetThreadExecutionState(x == "1" ? 0x80000003 : 0x80000000); break;   // Bildschirm während des Spiels anlassen
                case "window": FullScreen(!full); break;
                case "quit": Close(); break;
                case "update": string[] u = x.Split('\n'); if (u.Length == 2) updater.Start(u[0], u[1]); break;
                case "updateStop": updater.Stop(); break;
            }
        }
        [DllImport("kernel32.dll")] static extern uint SetThreadExecutionState(uint flags);

        // --- Windows → Seite. Darf aus jedem Thread kommen, die Reihenfolge bleibt erhalten --------------
        void ToPage(string type, int id, string text)
        {
            try
            {
                BeginInvoke((Action)(() => { if (web?.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsString(type + "\n" + id + "\n" + text); }));
            }
            catch (InvalidOperationException) { /* Fenster ist schon zu */ }
        }

        void FullScreen(bool on)
        {
            full = on;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = on ? FormBorderStyle.None : FormBorderStyle.Sizable;
            if (on) WindowState = FormWindowState.Maximized;
        }

        /// <summary>Den anderen Geräten noch Bescheid geben, erst dann schließen</summary>
        protected override async void OnFormClosing(FormClosingEventArgs e)
        {
            base.OnFormClosing(e);
            if (leaving || web?.CoreWebView2 == null || e.CloseReason == CloseReason.WindowsShutDown) { lan.Stop(); return; }
            e.Cancel = leaving = true;
            Hide();
            try { await Task.WhenAny(web.CoreWebView2.ExecuteScriptAsync("Net.leave()"), Task.Delay(500)); } catch (Exception) { /* Seite antwortet nicht mehr */ }
            await Task.Delay(300);
            Close();
        }
    }
}
