// Sucht beim Start auf GitHub nach einer neueren Version und bietet sie an. Gibt es kein Internet, passiert einfach nichts.
// Laden, prüfen und einbauen übernimmt die App selbst: Updater.java (Android) und Updater.cs (Windows).
'use strict';

const Update = {
  URL: 'https://api.github.com/repos/yannbull/WinterParty/releases/latest',
  found: null,   // { v: Version, sha: Prüfsumme, mb }
  // Ist Version a neuer als b? Zahl für Zahl, damit 0.10 nach 0.9 kommt
  newer(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; },
  // Liest die Antwort von GitHub. null = nichts Neues für dieses Gerät
  read(r, now, file) {
    const m = /^v(\d+\.\d+\.\d+)$/.exec(r && r.tag_name || ''), a = m && Array.isArray(r.assets) && r.assets.find(x => x.name === file), h = a && /^sha256:([0-9a-f]{64})$/.exec(a.digest || '');
    return h && this.newer(m[1], now) ? { v: m[1], sha: h[1], mb: Math.max(1, Math.round(a.size / 1e6)) } : null;
  },
  async start() {
    const b = Net.bridge; if (!b || !b.version) return;   // im Browser oder in einer alten App
    this.now = b.version(); this.pc = !!b.quit;
    try { const stop = new AbortController(); setTimeout(() => stop.abort(), 8000); const r = await fetch(this.URL, { cache: 'no-store', signal: stop.signal }); if (r.ok) this.found = this.read(await r.json(), this.now, this.pc ? 'WinterParty.exe' : 'WinterParty.apk'); } catch { /* kein Internet */ }
    if (this.found) this.offer();
  },
  // Nur auf dem Titelbild fragen, nie mitten im Spiel
  offer() {
    if (WP.mode !== 'title' || Net.role || $('main').hidden || [...document.querySelectorAll('.veil')].some(v => !v.hidden)) return setTimeout(() => this.offer(), 1500);
    const f = this.found; this.show('Neue Version', `Winter Party ${f.v} ist da, du hast ${this.now}. Der Download ist etwa ${f.mb} MB groß. Deine Spielstände bleiben erhalten.`, ['Später', () => this.close()], ['Aktualisieren', () => this.load()]);
  },
  show(title, text, no, yes, part = null) {
    $('updatetitle').textContent = title; $('updatetext').textContent = text; $('updatebar').hidden = part === null; if (part !== null) $('updatebar').firstElementChild.style.transform = `translateX(${part - 100}%)`;
    for (const [id, b] of [['updateno', no], ['updateyes', yes]]) { $(id).hidden = !b; if (b) { $(id).textContent = b[0]; $(id).onclick = () => { Sound.start(); Sound.play('tap'); b[1](); }; } } $('update').hidden = false;
  },
  close() { $('update').hidden = true; this.busy = false; },
  load() { this.busy = true; this.progress(0); Net.bridge.update(this.found.v, this.found.sha); },
  progress(part) { this.show('Wird geladen', `Winter Party ${this.found.v}: ${part} %`, ['Abbrechen', () => { Net.bridge.updateStop(); this.close(); }], null, part); },
  // Rückmeldung der App: laden (part = Prozent), erlauben, einbauen oder was schiefging
  on(part, state) {
    if (!this.busy) return; const again = ['Nochmal', () => this.load()], later = ['Später', () => this.close()];
    if (state === 'laden') this.progress(part);
    else if (state === 'erlauben') this.show('Kurz erlauben', 'Android braucht einmal deine Erlaubnis: Schalte im nächsten Fenster „Aus dieser Quelle zulassen“ für Winter Party ein und geh dann zurück.', later, ['Weiter', () => Net.bridge.updateAllow()]);
    else if (state === 'einbauen') this.show('Fast fertig', this.pc ? 'Winter Party startet gleich neu …' : 'Bestätige das Update im Fenster von Android. Danach schließt sich das Spiel, öffne es dann einfach wieder.', this.pc ? null : later, null, 100);
    else this.show('Das hat nicht geklappt', { netz: 'Der Download wurde unterbrochen. Prüfe das Internet und versuch es noch einmal.', pruefung: 'Die geladene Datei ist beschädigt und wurde nicht eingebaut.', ordner: 'In den Ordner von WinterParty.exe darf nicht geschrieben werden. Verschiebe die Datei zum Beispiel auf den Desktop.', erlaubnis: 'Ohne die Erlaubnis geht es nicht. Du kannst die neue Version auch selbst von GitHub laden.', nein: 'Das Update wurde nicht eingebaut.' }[state] || 'Das Update konnte nicht eingebaut werden. Du kannst die neue Version auch selbst von GitHub laden.', later, again);
  }
};
