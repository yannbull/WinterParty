// Mehrspieler im WLAN oder über Bluetooth.
//
// Der Host entscheidet, alle Geräte spielen denselben Ablauf mit demselben Zufallsgenerator ab.
//  - Zu Beginn jedes Zuges schickt der Host den vollständigen Spielstand ("turn").
//  - Entscheidungen (würfeln, Weg, Stern, Taxi) gehen als "in" an den Host und kommen
//    als "dec" an alle zurück. Erst dann geht es auf allen Geräten weiter.
//  - Wer die Verbindung verliert, wird vom Host automatisch gespielt und kann zurückkommen.
//  - Fällt der Host aus, suchen ihn die anderen. Er kann das Spiel fortsetzen (resumeHost), siehe rejoin.js.
// Die eigentliche Verbindung stellt die App bereit (LanLink.java und BtLink.java, unter Windows LanLink.cs, in JS als LanBridge).
'use strict';

// Zufall für alles, was den Spielstand betrifft. Reine Optik benutzt weiter Math.random().
const Rng = {
  s: (Math.random() * 2 ** 31) | 0,
  next() {
    let t = this.s = (this.s + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
};

const Net = {
  PROTO: 46,           // erhöhen, wenn alte und neue App-Versionen nicht mehr zusammenpassen
  bridge: window.LanBridge || null,
  role: null,          // null | 'host' | 'guest'
  phase: 'lobby',      // lobby | game | over
  ui: null,            // Rückmeldungen an die Oberfläche, siehe Game.setupLan()
  bt: false,           // über Bluetooth statt WLAN
  id: '', name: '', ip: '',   // ip: Adresse im WLAN oder "bt:Spielnummer"
  gid: '', hostName: '',      // Kennung des Spiels, damit man genau dieses wiederfindet
  holding: false,      // Host: hat ein Spiel fortgesetzt und wartet auf die anderen
  SEATS: 8,            // Plätze im Spiel mit mehreren Geräten, an einem Gerät bleibt es bei vier
  lobby: null,         // { gid, host, rounds, bots: Computer füllen bis zu dieser Zahl auf (0 = keine), off: [abgewählte Minispiele], seats: [{ id, name } | null] }

  clean(name) { return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 12); },
  newId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); },

  // --- Verbindung -------------------------------------------------------------------
  host(name, id, rounds, look, off, bt) {
    this.leave(); this.bt = !!bt; this.role = 'host'; this.name = name; this.id = id; this.phase = 'lobby'; this.guests = new Map(); this.gid = this.newId();
    this.lobby = { gid: this.gid, host: name, rounds, bots: 4, off, seats: [{ id, name, ...this.freeLook(look, []) }, ...Array(this.SEATS - 1).fill(null)] };
    this.openHost();
  },
  openHost() { if (this.bt) this.bridge.hostBt(this.name); else this.bridge.host(this.name + '\n' + this.gid); },
  // Gespeichertes Spiel fortsetzen (siehe rememberHost): Alle anderen gelten als weg, bis sie sich melden
  resumeHost(b) {
    this.leave(); this.bt = b.bt; this.role = 'host'; this.name = b.name; this.id = b.id; this.gid = b.gid; this.phase = 'game'; this.guests = new Map(); this.lobby = b.lobby; this.lobby.address = '';
    this.startData = b.data; this.players = b.data.players; this.inbox = new Map(); this.holding = true; this.tries = 0;
    for (const p of this.players) { p.away = !p.isBot && p.id !== this.id; p.awaySince = Date.now(); p.lastEmote = 0; } this.openHost();
  },
  // back: gemerktes Spiel, in das man zurück will. Dann wird gesucht, bis es gefunden ist
  join(ip, name, id, look, back) {
    this.leave(); this.look = { char: look.char, hat: look.hat }; this.role = 'guest'; this.bt = ip.startsWith('bt:'); this.name = name; this.id = id; this.ip = ip; this.phase = 'lobby'; this.lobby = null; this.tries = 0; this.since = 0; this.joined = this.back = !!back; this.gid = back ? back.gid : ''; this.hostName = back ? back.host : '';
    this.bridge.join(ip);
  },
  leave() {
    if (this.role === 'host') this.send(-1, { t: 'bye' });
    if (this.role === 'guest') this.send(0, { t: 'leave' });
    clearTimeout(this.retry);
    if (this.role) this.bridge.stop();
    this.role = null; this.lobby = null; this.holding = this.seek = this.hostLeft = false; this.clearTurn(); this.turn = null;
  },
  send(id, msg) { this.bridge.send(id, JSON.stringify(msg)); },

  // Aufruf aus der App
  onNative(type, id, text) {
    if (type === 'found') { const [ip, name, gid] = text.split('\n'); if (this.role !== 'guest') this.ui.found(ip, this.clean(name), gid); else if (this.seek) this.sought(ip, this.clean(name), gid); return; }
    if (type === 'bt') { this.ui.bluetooth(text); return; }
    if (type === 'update') { Update.on(id, text); return; }
    if (!this.role) return;
    if (type === 'hosting') { this.lobby.address = text; if (this.holding) this.ui.hosting(); else if (this.phase !== 'game') this.ui.lobby(); }
    if (type === 'error') { if (this.holding && ++this.tries < 5) { clearTimeout(this.retry); this.retry = setTimeout(() => this.openHost(), 1500); }   // nach einem Absturz ist der Anschluss manchmal noch kurz belegt
    else if (this.role === 'host') this.fail(this.bt ? 'Dieses Gerät kann kein Spiel über Bluetooth eröffnen. Lass jemand anderen hosten oder nutzt das WLAN.' : 'Das Spiel konnte nicht eröffnet werden. Ist das WLAN eingeschaltet?'); else this.lost(); }
    if (type === 'open' && this.role === 'guest') this.send(0, { t: 'hello', v: this.PROTO, id: this.id, name: this.name, look: this.look });
    if (type === 'close') { if (this.role === 'host') this.guestGone(id); else this.lost(); }
    if (type === 'msg') {
      let m; try { m = JSON.parse(text); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (this.role === 'host') this.fromGuest(id, m); else this.fromHost(m);
    }
  },
  fail(text) { this.leave(); this.ui.failed(text); },

  // --- Host ---------------------------------------------------------------------------
  fromGuest(conn, m) {
    if (m.t === 'hello') return this.hello(conn, m);
    const g = this.guests.get(conn); if (!g) return;
    if (m.t === 'leave') { this.guestGone(conn, true); this.bridge.drop(conn); }
    if (m.t === 'look' && this.phase !== 'game') this.setLook(g.id, m.char, m.hat);
    if (m.t === 'emo' && this.phase !== 'lobby') this.spreadEmote(this.players.findIndex(p => p.id === g.id), m.e);
    if (m.t === 'mi' && this.phase === 'game' && this.onMini && this.app && m.k === this.app()) this.onMini(this.players.findIndex(p => p.id === g.id), this.cleanInput(m.v));
    if (m.t === 'in' && this.phase === 'game' && typeof m.k === 'string') { if (this.inbox.size < 50) this.inbox.set(m.k, { id: g.id, v: m.v }); this.tryInput(m.k); }
  },
  // Minispiele: Eingaben zum Host, Zustand an alle. Zahlen werden für die Leitung gerundet
  onMini: null, app: null,
  cleanInput(v) {
    const o = v && typeof v === 'object' ? v : {}, num = x => (Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0), a = o.a && typeof o.a === 'object' ? o.a : null;
    return { x: num(o.x), y: num(o.y), b: Number.isInteger(o.b) ? o.b : 0, d: Number.isInteger(o.d) ? o.d : 0, h: !!o.h, r: o.r | 0, w: o.w | 0, e: o.e | 0, a: a && { q: a.q | 0, v: Number.isFinite(a.v) ? a.v : null, f: !!a.f, l: Array.isArray(a.l) ? a.l.slice(0, 150).map(n => n | 0) : null } };
  },
  sendMini(k, st) { const text = JSON.stringify({ t: 'ms', k, s: st }, (n, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)); for (const c of this.guests.keys()) this.bridge.send(c, text); },
  hello(conn, m) {
    if (m.v !== this.PROTO) return this.send(conn, { t: 'no', why: 'Die App-Versionen passen nicht zusammen. Bitte überall dieselbe Version installieren.' });
    let id = String(m.id || '').slice(0, 24), name = this.clean(m.name) || 'Gast';
    if (this.phase === 'game') {
      const i = this.players.findIndex(p => p.id === id && !p.isBot && id !== this.id);
      if (i < 0) return this.send(conn, { t: 'no', why: 'Dieses Spiel läuft schon. Warte, bis die Runde vorbei ist.' });
      for (const [c, g] of this.guests) if (g.id === id) { this.guests.delete(c); this.bridge.drop(c); }   // alte, tote Verbindung
      this.guests.set(conn, { id, name: this.players[i].name });
      this.send(conn, { t: 'you', id }); this.send(conn, { t: 'lobby', lobby: this.lobby });
      this.send(conn, { t: 'start', data: this.startData });
      if (this.turn) { this.send(conn, { t: 'turn', snap: this.turn }); for (const [k, v] of this.decs) this.send(conn, { t: 'dec', k, v }); }
      this.setAway(i, false); return;
    }
    // Gleiche Kennung kann nach einem Gerätewechsel mit Datenübernahme vorkommen
    if (!id || id === this.id || this.lobby.seats.some(s => s && s.id === id)) id = this.newId();
    const free = this.lobby.seats.indexOf(null);
    if (free < 0) return this.send(conn, { t: 'no', why: 'Das Spiel ist schon voll.' });
    const names = this.lobby.seats.filter(Boolean).map(s => s.name); let n = 2, unique = name;
    while (names.includes(unique)) unique = name.slice(0, 10) + ' ' + n++;
    this.guests.set(conn, { id, name: unique }); this.lobby.seats[free] = { id, name: unique, ...this.freeLook(m.look, this.lobby.seats) };
    this.send(conn, { t: 'you', id }); this.pushLobby();
  },
  // Wunschfigur, falls noch frei, sonst die nächste freie
  freeLook(look, seats) {
    const l = look && typeof look === 'object' ? look : {}, used = seats.filter(Boolean).map(s => s.char);
    const char = Number.isInteger(l.char) && CHARACTERS[l.char] && !used.includes(l.char) ? l.char : [...CHARACTERS.keys()].find(c => !used.includes(c));
    return { char, hat: Object.hasOwn(HATS, l.hat) ? l.hat : defaultHat(char) };
  },
  setLook(id, char, hat) {
    const s = this.lobby.seats.find(x => x && x.id === id); if (!s) return;
    if (Number.isInteger(char) && CHARACTERS[char] && !this.lobby.seats.some(x => x && x !== s && x.char === char)) s.char = char;
    if (Object.hasOwn(HATS, hat)) s.hat = hat; this.pushLobby();
  },
  // Emojis: Mitspieler → Host → alle. Zu schnelles Tippen wird ignoriert
  emote(e) { if (this.role === 'host') this.spreadEmote(this.players.findIndex(p => p.id === this.id), e); else if (this.role) this.send(0, { t: 'emo', e }); },
  spreadEmote(i, e) {
    const p = this.players[i]; if (!p || !Number.isInteger(e) || !EMOTES[e] || Date.now() - (p.lastEmote || 0) < 600) return;
    p.lastEmote = Date.now(); this.all({ t: 'emo', i, e }); this.ui.emote(i, e);
  },
  guestGone(conn, onPurpose) {
    const g = this.guests.get(conn); if (!g) return; this.guests.delete(conn);
    if (this.phase === 'game') this.setAway(this.players.findIndex(p => p.id === g.id), true, onPurpose);
    else { this.lobby.seats = this.lobby.seats.map(s => (s && s.id === g.id ? null : s)); this.pushLobby(); }
  },
  pushLobby() { this.all({ t: 'lobby', lobby: this.lobby }); this.ui.lobby(); },
  all(msg) { for (const c of this.guests.keys()) this.send(c, msg); },
  setAway(i, on, now) {
    const p = this.players[i]; if (!p) return; const news = !!p.away !== on;
    p.away = on; p.awaySince = now ? 0 : Date.now(); this.all({ t: 'away', i, on, bye: !!now, news }); if (news) this.ui.away(i, on, !!now); else this.ui.away();
  },
  start(data) {
    this.phase = 'game'; this.startData = data; this.players = data.players; this.inbox = new Map(); this.turn = null; this.clearTurn();
    this.all({ t: 'start', data }); this.ui.start(data);
  },
  // Zurück in die Lobby, gegangene Mitspieler geben ihren Platz frei
  reopen() {
    if (this.role !== 'host') return;
    this.phase = 'lobby'; const here = new Set([this.id, ...[...this.guests.values()].map(g => g.id)]);
    this.lobby.seats = this.lobby.seats.map(s => (s && here.has(s.id) ? s : null)); this.pushLobby();
  },
  publishTurn(snap) { this.clearTurn(); this.turn = snap; this.all({ t: 'turn', snap }); },

  // --- Mitspieler ------------------------------------------------------------------------
  fromHost(m) {
    if (m.t === 'you') { this.id = m.id; this.joined = true; this.tries = this.since = 0; this.hostLeft = false; this.ui.joined(m.id); }
    if (m.t === 'no') this.fail(this.clean2(m.why));
    if (m.t === 'bye') { if (this.phase !== 'game') return this.fail('Der Host hat das Spiel beendet.'); this.hostLeft = true; this.lost(); }
    if (m.t === 'lobby') { this.lobby = m.lobby; this.gid = m.lobby.gid || ''; this.hostName = m.lobby.host; this.ui.lobby(); }
    if (m.t === 'start') { this.phase = 'game'; this.players = m.data.players; this.turn = null; this.clearTurn(); this.ui.start(m.data); }
    if (m.t === 'turn') { this.turn = m.snap; if (this.onTurn) this.onTurn(); }
    if (m.t === 'ms' && this.onMini && this.app && m.k === this.app()) this.onMini(m.s);
    if (m.t === 'dec') { this.decs.set(m.k, m.v); this.settle(m.k); }
    if (m.t === 'emo') this.ui.emote(m.i, m.e);
    if (m.t === 'away' && this.players && this.players[m.i]) { this.players[m.i].away = !!m.on; if (m.news) this.ui.away(m.i, !!m.on, m.bye); else this.ui.away(); }
  },
  clean2(t) { return String(t || 'Beitritt nicht möglich.').slice(0, 160); },
  lost() {
    if (!this.joined) return this.fail(this.bt ? 'Die Verbindung über Bluetooth hat nicht geklappt. Geht näher zusammen und versucht es noch einmal.' : 'Unter dieser Adresse wurde kein Spiel gefunden. Sind beide Geräte im selben WLAN?');
    if (this.phase === 'over') return this.fail('Die Verbindung zum Host ist beendet.');
    // In einem laufenden Spiel lange warten, der Host kann es fortsetzen
    if (!this.since) this.since = Date.now(); if (Date.now() - this.since > (this.phase === 'game' || this.back ? 15 * 60000 : 40000)) return this.fail('Die Verbindung zum Host ist verloren gegangen.');
    this.ui.reconnecting(this.hostLeft); clearTimeout(this.retry); this.seek = false; const direct = () => { this.seek = false; this.bridge.join(this.ip); };
    // Abwechselnd die alte Adresse versuchen und neu suchen, denn der Host kann eine neue bekommen haben
    this.retry = setTimeout(() => {
      if (++this.tries % 2) return direct(); this.seek = true; if (this.bt) this.bridge.searchBt(); else this.bridge.search(); this.retry = setTimeout(direct, this.bt ? 7000 : 2600);
    }, 1200);
  },
  sought(ip, name, gid) {
    if (gid ? gid !== this.gid : !name || !this.hostName.startsWith(name)) return;   // über Bluetooth kommt nur der Name an
    this.seek = false; clearTimeout(this.retry); this.ip = ip; this.bridge.join(ip);
  },
  // Wartet auf den Spielstand für Zug "no". Wer hinterherhinkt, springt direkt zum neuesten.
  nextTurn(no) {
    return new Promise(done => {
      const look = () => { if (this.turn && this.turn.no >= no) {
        for (const k of [...this.decs.keys()]) if (parseInt(k, 10) < this.turn.no) this.decs.delete(k);   // erledigte Züge vergessen
        this.onTurn = null; done(this.turn);
      } };
      this.onTurn = look; look();
    });
  },

  // --- Entscheidungen -----------------------------------------------------------------------
  decs: new Map(), waiting: new Map(), inbox: new Map(), open: new Map(), watches: new Set(), players: null, onTurn: null,
  clearTurn() { this.decs = new Map(); this.waiting = new Map(); this.open = new Map(); this.watches.forEach(clearInterval); this.watches.clear(); },
  // Liefert die gültige Entscheidung k. auto() springt ein, wenn der Spieler weg ist (nur beim Host).
  expect(k, player, options, auto) {
    return new Promise(done => {
      this.waiting.set(k, done); if (this.decs.has(k)) return this.settle(k);
      if (this.role !== 'host') return;
      this.open.set(k, { player, options }); this.tryInput(k); if (this.decs.has(k)) return;
      const watch = setInterval(() => {
        if (this.decs.has(k)) { clearInterval(watch); this.watches.delete(watch); return; }
        if (player.away && Date.now() - player.awaySince > 6000) this.decide(k, auto());
      }, 700);
      this.watches.add(watch);
    });
  },
  input(k, v) { if (this.role === 'host') { this.inbox.set(k, { id: this.id, v }); this.tryInput(k); } else if (this.role) this.send(0, { t: 'in', k, v }); },
  tryInput(k) {
    const o = this.open.get(k), m = this.inbox.get(k); if (!o || !m) return;
    this.inbox.delete(k); if (m.id === o.player.id && o.options.includes(m.v)) this.decide(k, m.v);
  },
  decide(k, v) { if (this.decs.has(k)) return; this.open.delete(k); this.decs.set(k, v); this.all({ t: 'dec', k, v }); this.settle(k); },
  settle(k) { const w = this.waiting.get(k); if (w) { this.waiting.delete(k); w(this.decs.get(k)); } }
};
