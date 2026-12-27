using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace WinterParty
{
    static class Program
    {
        /// <summary>Nur für Tests: Ordner für die Daten. Dann bleibt das Netzwerk auf diesem PC und das Fenster unsichtbar am Rand.</summary>
        public static readonly string Test = Environment.GetEnvironmentVariable("WINTERPARTY_TEST");
        public static readonly string Data = Test ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WinterParty");

        [STAThread]
        static void Main(string[] args)
        {
            // Die Hilfsdateien stecken in der .exe, damit es bei einer einzigen Datei bleibt
            AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
            {
                byte[] b = Resource(new AssemblyName(e.Name).Name + ".dll");
                return b == null ? null : Assembly.Load(b);
            };
            using (var once = Once(args, out bool first))
            {
                if (!first && Test == null) { ShowOther(); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Start();
                GC.KeepAlive(once);
            }
        }

        static Mutex Once(string[] args, out bool first)
        {
            if (args.Length > 0) Updater.After(args);   // gleich nach einem Update läuft die alte Version noch kurz
            var m = new Mutex(true, "WinterParty.Spiel", out first);
            if (first && args.Length == 0) Updater.After(args);
            return m;
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static void Start()
        {
            string loader;
            try { loader = Unpack(); }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { Fail("Winter Party kann seinen Ordner nicht anlegen:\n" + Data); return; }
            Application.Run(new MainWindow(loader));
        }

        public static void Fail(string text) { MessageBox.Show(text, "Winter Party", MessageBoxButtons.OK, MessageBoxIcon.Warning); }

        public static byte[] Resource(string name)
        {
            using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (s == null) return null;
                var m = new MemoryStream();
                s.CopyTo(m);
                return m.ToArray();
            }
        }

        /// <summary>WebView2Loader.dll passend zum Prozessor ablegen, Windows kann sie nur aus einer Datei laden</summary>
        static string Unpack()
        {
            string arch = RuntimeInformation.ProcessArchitecture.ToString().ToLowerInvariant();   // x64, x86 oder arm64
            byte[] b = Resource("loader." + arch);
            string dir = Path.Combine(Data, "Hilfsdateien", Assembly.GetExecutingAssembly().GetName().Version.ToString(3), arch), file = Path.Combine(dir, "WebView2Loader.dll");
            Directory.CreateDirectory(dir);
            if (!File.Exists(file) || new FileInfo(file).Length != b.Length) File.WriteAllBytes(file, b);
            return dir;
        }

        // Läuft es schon, das vorhandene Fenster nach vorn holen
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int how);
        static void ShowOther()
        {
            using (Process me = Process.GetCurrentProcess())
                foreach (Process p in Process.GetProcessesByName(me.ProcessName))
                    if (p.Id != me.Id && p.MainWindowHandle != IntPtr.Zero)
                    {
                        if (IsIconic(p.MainWindowHandle)) ShowWindow(p.MainWindowHandle, 9);
                        SetForegroundWindow(p.MainWindowHandle);
                        return;
                    }
        }
    }
}
