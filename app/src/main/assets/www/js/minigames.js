// Grundgerüst für alle Minispiele: Auswahl, Ablauf, Bühne, Steuerung, WLAN und Belohnung.
// Die Spiele selbst stehen in den Dateien mg_*.js, die Fragen in questions.js und wissen.js.
//
// Der Host (oder das einzelne Gerät) rechnet das Spiel mit step() und schickt den Zustand 20-mal pro Sekunde
// an die Mitspieler. Diese schicken nur ihre Eingaben und zeichnen mit draw(), was sie bekommen.
// Darum darf step() Math.random() benutzen, aber alles für draw() muss im Zustand s stehen (nur einfache Werte).
//
// MiniGames.register({ id, name, icon, kind: 'action' | 'quiz' | 'buzzer' | 'team' | 'ruhig', needs: [erlaubte Spielerzahlen], needsText: dasselbe in Worten, max: Zeitgrenze in Sekunden (sonst 200),
//   short, text, ctl: { type: 'stick' | 'run' | 'pad', btn, jump: Aufschrift für einen zweiten Knopf (kommt als I.q an), hint, hold: true = I.h sagt, ob der Knopf gerade gehalten wird, tilt: true = mit Neigung steuern, cls: CSS-Klasse },
//   clock(s) → [Sekunden übrig, Sekunden gesamt, true = steht still] oder null für den Zeitbalken [data-bar] in panel(), live(s, el) ändert panel() bei jedem Bild,
//   moving(s) → true wenn ein Spiel vom Typ 'pad' gerade flüssige 60 Bilder braucht,
//   satz(s) → Text, der gerade Wort für Wort zum Mitlesen erscheint, sonst null. In panel() steht er als frage(Text). So lange steht das Spiel still.
//   frueh: true = step() läuft beim Lesen trotzdem weiter, nur die Uhren s.t und s.qt stehen, satzKey(s): Kennung des Satzes, sonst s.i,
//   still: true = ohne Hintergrundmusik, note: Hinweis in der Auswahl, free() räumt am Ende auf,
//   bank: Liste in QUESTIONS, aus der s.qs[s.i] die Nummer der aktuellen Frage ist, oder Funktion: Eintrag → [Liste, Nummer],
//   make(n, E) → s, step(s, dt, I, E) → true wenn fertig, bot(s, i, E, dt) → Eingabe,
//   build(G, s), draw(G, s, dt), camera(G, s), score(s, i), left(s), result(s) → Punkte | { win: Team }, team(s) })
'use strict';

const MiniGames = {
  list: [],
  NEW: ['karte', 'doppel'],   // bekommen in den Listen das Schild „Neu“. Beim nächsten Zuwachs hier austauschen
  badge(id) { return this.NEW.includes(id) ? ' <em class="neu">Neu</em>' : ''; },
  register(game) { this.list.push(game); },
  get(id) { return this.list.find(g => g.id === id); },
  fits(n, off = []) { return this.list.filter(g => (!g.needs || g.needs.includes(n)) && !off.includes(g.id)); },
  // Was auf diesem Gerät zuletzt im Spiel vorkam, das neueste am Ende. Geht beim Start an alle Geräte, damit alle dasselbe wählen
  history() { const l = store.get('winterparty.minis.v1'); return Array.isArray(l) ? l.filter(id => this.get(id)) : []; },
  remember(id) { store.set('winterparty.minis.v1', [...this.history().filter(x => x !== id), id]); },
  // Erst wenn alle dran waren, wiederholt sich eines. Möglichst nie zwei Quizze hintereinander, und lieber etwas, das lange nicht dran war
  // seen: in diesem Spiel schon gespielt, old: davor
  choose(n, seen, off, old = []) {
    const all = this.fits(n, off), last = seen[seen.length - 1], times = g => seen.filter(id => id === g.id).length, few = Math.min(...all.map(times)); if (!all.length) return null;
    let pool = all.filter(g => times(g) === few); if (pool.some(g => g.id !== last)) pool = pool.filter(g => g.id !== last);
    const lastGame = this.get(last), quiz = g => g.kind === 'quiz' || g.kind === 'buzzer', mix = pool.filter(g => !lastGame || !quiz(lastGame) || !quiz(g)); if (mix.length) pool = mix;
    const past = [...old, ...seen], ago = pool.map(g => [past.lastIndexOf(g.id), g]).sort((a, b) => a[0] - b[0]), fresh = ago.filter(a => a[0] < 0).length;
    const g = pick(ago.slice(0, Math.max(fresh, Math.ceil(ago.length / 2))))[1]; seen.push(g.id); return g;
  },
  // Münzen nach Platz. Bei Gleichstand wird der gemeinsame Anteil geteilt
  payout(points) {
    const table = points.length > 4 ? RULES.mini8 : RULES.mini, order = points.map((_, i) => i).sort((a, b) => points[b] - points[a]), coins = [], places = [];
    for (let i = 0; i < order.length;) {
      let k = i; while (k < order.length && points[order[k]] === points[order[i]]) k++;
      const sum = table.slice(i, k).reduce((a, b) => a + b, 0), each = Math.max(1, Math.floor(sum / (k - i)));
      for (let j = i; j < k; j++) { coins[order[j]] = each; places[order[j]] = i + 1; } i = k;
    }
    return { coins, places };
  },
  payTeams(team, win) {
    const size = t => team.filter(x => x === t).length;
    return { win, coins: team.map(t => (win < 0 ? 5 : t !== win ? 2 : size(t) === 1 && team.length > 2 ? 10 : size(t) >= 3 || team.length === 3 ? 6 : 8)), places: team.map(t => (win < 0 || t === win ? 1 : 2)) };
  }
};
// Fragen zum Mitlesen: Jedes Wort bekommt seine Zeit nach der Länge, am Ende gibt es eine kurze Pause
const Lesen = {
  START: 0.5, PAUSE: 0.4, word: w => 0.14 + w.length * 0.032, cache: new Map(),
  // Wann welches Wort erscheint, der letzte Wert ist das Ende
  marks(text) { let m = this.cache.get(text); if (!m) { let t = this.START; m = text.trim().split(/\s+/).map(w => { const at = t; t += this.word(w); return at; }); m.push(t + this.PAUSE); if (this.cache.size > 60) this.cache.clear(); this.cache.set(text, m); } return m; },
  at: (g, s) => (s.rk === (g.satzKey ? g.satzKey(s) : s.i) ? s.rd : 0),
  // Wird gerade eine Frage enthüllt?
  runs(g, s) { const t = g.satz && g.satz(s); return !!t && this.at(g, s) < this.marks(t).at(-1); },
  // Blendet die Wörter ein. Ist die Anzeige gerade neu gebaut worden, stehen die schon gelesenen sofort da
  show(el, g, s) { const h = el.querySelector('.mg-lesen'); if (!h) return; h.marks ||= this.marks(h.dataset.t); const t = this.at(g, s), n = h.marks.findIndex((m, k) => k === h.marks.length - 1 || m > t); if (h.n === n) return; [...h.children].forEach((w, k) => { w.classList.toggle('da', k < n); w.classList.toggle('sanft', h.n !== undefined && k >= h.n); }); h.n = n; }
};
const frage = text => `<h3 class="mg-lesen" data-t="${esc(text)}" aria-label="${esc(text)}">${text.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' ')}</h3>`;
const TEAM_COLORS = ['#e0263c', '#2a7be0'], TEAM_NAMES = ['Team Rot', 'Team Blau'];

// --- Rechenhelfer für die Spiele --------------------------------------------------------------
const MG = {
  STEP: 1 / 60, disc: new THREE.CylinderGeometry(1, 1, 1, 56),
  man(x, z, more = {}) { return { x, y: 0, z, vx: 0, vz: 0, r: 0, out: 0, ...more }; },
  // Laufen: acc hoch = direkt, niedrig = rutschig
  drive(p, I, speed, acc, dt) {
    const l = Math.hypot(I.x, I.y), k = l > 1 ? 1 / l : 1, f = 1 - Math.exp(-acc * dt);
    p.vx += (I.x * k * speed - p.vx) * f; p.vz += (I.y * k * speed - p.vz) * f; p.x += p.vx * dt; p.z += p.vz * dt; if (l > 0.15) p.r = Math.atan2(I.x, I.y);
  },
  bounds(p, w, d) { p.x = clamp(p.x, -w, w); p.z = clamp(p.z, -d, d); },
  apart(list, min) {
    for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
      const a = list[i], b = list[k], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d >= min) continue;
      const m = (min - d) / 2 / d; a.x -= dx * m; a.z -= dz * m; b.x += dx * m; b.z += dz * m;
    }
  },
  dist: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  nearest(p, list) { let best = null, d = Infinity; for (const q of list) { const e = MG.dist(p, q); if (q !== p && e < d) { d = e; best = q; } } return best; },
  toward(p, x, z, stop = 0.2) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < stop ? { x: 0, y: 0 } : { x: dx / d, y: dz / d }; },
  alive: s => s.p.filter(p => !p.out),
  // Figuren gleichmäßig im Kreis
  ring(n, r, more) { return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / 4; const p = MG.man(Math.cos(a) * r, Math.sin(a) * r, more && more(i)); p.r = Math.atan2(-p.x, -p.z); return p; }); }
};
const MG_LERP = new Set(['x', 'y', 'z', 'd', 'off', 'av']);
// Gleitet vom gezeichneten zum gerechneten Zustand, damit es auf jedem Bildschirm flüssig aussieht
function mgBlend(a, b, k) {
  if (Array.isArray(b)) return b.map((v, i) => (v && typeof v === 'object' ? mgBlend(!Array.isArray(a) ? null : v.id !== undefined ? a.find(o => o && o.id === v.id) : a[i], v, k) : v));
  if (!b || typeof b !== 'object') return b;
  const o = {};
  for (const n in b) {
    const v = b[n], w = a ? a[n] : undefined;
    if (v && typeof v === 'object') o[n] = mgBlend(w, v, k);
    else if (typeof v === 'number' && typeof w === 'number' && MG_LERP.has(n)) o[n] = Math.abs(v - w) > 7 ? v : w + (v - w) * k;
    else if (n === 'r' && typeof w === 'number') { let d = (v - w) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; o[n] = w + d * k; }
    else o[n] = v;
  }
  return o;
}

// --- Bühne: eigene kleine Szene, wird statt der Karte gezeichnet ----------------------------------
class MiniStage {
  constructor(world, players) {
    this.world = world; this.players = players; const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400); this.cam = null; this.time = 0;
    s.fog = new THREE.Fog(0x8f97d0, 46, 150);
    s.add(new THREE.HemisphereLight(0xc3d0ff, 0x7a80c0, 1.7));
    const sun = this.sun = new THREE.DirectionalLight(0xffdcb4, 2.2); sun.castShadow = true; sun.shadow.mapSize.setScalar(HIGH ? 4096 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 5, far: 110 }); s.add(sun, sun.target);
    // Himmel und Schneefall von der Karte mitbenutzen
    for (const o of world.scene.children) { const u = o.material && o.material.uniforms; if (!u) continue; if (u.n === world.skyN) s.add(this.sky = new THREE.Mesh(o.geometry, o.material)); if (u === world.snowU) { const f = new THREE.Points(o.geometry, o.material); f.frustumCulled = false; s.add(f); } }
    this.shared = new Set(s.children.map(o => o.geometry).filter(Boolean)); Object.values(GEO).forEach(g => this.shared.add(g)); this.shared.add(MG.disc);
    const ground = this.ground = new THREE.Mesh(new THREE.CircleGeometry(230, 48).rotateX(-Math.PI / 2), GFX.snow(new THREE.MeshStandardMaterial({ color: 0xeef3ff, roughness: 0.9 }), 0.5, 0.5)); ground.receiveShadow = true; ground.position.y = -0.02; s.add(ground);
    if (!MiniStage.fx) MiniStage.fx = new Effects(s); this.fx = MiniStage.fx; this.fx.scene = s; this.fx.clear(); s.add(this.fx.mesh);
    this.walk = players.map(() => 0); this.last = players.map(() => null);
    this.chars = players.map(p => {
      const key = [p.character, p.hat, p.color].join(), pool = MiniStage.cache; let m = pool.get(key); if (!m) { if (pool.size > 23) pool.clear(); pool.set(key, m = makeCharacter(p.character, p.color, p.hat)); }
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.visible = true; m.body.position.set(0, 0, 0); m.body.rotation.set(0, 0, 0); m.body.scale.setScalar(1); s.add(m); return m;
    });
    this.rings = players.map(p => { const r = new THREE.Mesh(MiniStage.ringGeo ||= new THREE.TorusGeometry(0.82, 0.09, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.color })); s.add(r); return r; });
    const only = players.filter(p => p.local).length === 1;
    this.arrows = players.map(p => { const a = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: p.color })); a.scale.set(0.24, 0.42, 0.24); a.rotation.x = Math.PI; a.visible = only && !!p.local; a.on = a.visible; s.add(a); return a; });
    this.shared.add(MiniStage.ringGeo);
  }
  // Fester Aufbau aus Einzelteilen
  solid(draw, opt = {}) {
    const b = new Builder(); draw(b); const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opt.rough ?? 0.7, transparent: !!opt.alpha, opacity: opt.alpha || 1 })); m.castShadow = !opt.flat; m.receiveShadow = true; if (!opt.keep) this.scene.add(m); return m;
  }
  mesh(geo, color, more = {}) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...more })); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; }
  static tree(b, x, z, s) {
    b.at(x, -0.1, z, x * 7, s).add(GEO.cyl, 0x6b4634, [0, 0.3, 0], [0, 0, 0], [0.16, 0.7, 0.16]); const geo = HIGH ? GEO.fir : GEO.tree, green = [0x1f6b52, 0x2a7a56, 0x185a55][Math.abs(Math.round(x * 3 + z)) % 3];
    for (let i = 0; i < 3; i++) { const w = 1.05 - i * 0.27, h = 1.2 + i * 0.74; b.add(geo, green, [0, h, 0], [0, i, 0], [w, 1.25, w]).add(geo, 0xf6faff, [0, h + 0.23, 0], [0, i, 0], [w * 0.74, 0.9, w * 0.74]); }
  }
  trees(list) { this.solid(b => list.forEach(t => MiniStage.tree(b, ...t))); }
  // Tannen rund um das Spielfeld, vorne bleibt es frei
  woods(w, d, n = 34) {
    const r = seeded(77), list = [];
    for (let i = 0; i < 400 && list.length < n; i++) { const x = (r() * 2 - 1) * (w + 16), z = -d - 14 + r() * (2 * d + 16); if (Math.abs(x) < w + 2 && z > -d - 2.5) continue; if (z > d - 2 || list.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.9)) continue; list.push([x, z, 1.1 + r() * 0.9]); }
    this.trees(list);
  }
  cane(b, x, z, s, rot = 0) {
    b.at(x, 0, z, rot, s); for (let i = 0; i < 9; i++) b.add(GEO.cyl, i % 2 ? 0xffffff : 0xe0263c, [0, 0.15 + i * 0.3, 0], [0, 0, 0], [0.2, 0.3, 0.2]);
    for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.55, 0.2, 8, 4, Math.PI / 6 + 0.02), i % 2 ? 0xffffff : 0xe0263c, [0.55, 2.69, 0], [0, 0, i * Math.PI / 6]);
  }
  // Figur zeichnen: Laufhüpfen, Ring am Boden, Pfeil über der eigenen Figur. o.unit: Maßstab, wenn das Spielfeld verkleinert gezeichnet wird
  place(i, p, dt, o = {}) {
    const m = this.chars[i], l = this.last[i], y = p.y || 0, moved = l ? Math.hypot(p.x - l.x, p.z - l.z) : 0, e = o.unit || 1; this.last[i] = { x: p.x, z: p.z };
    this.walk[i] += moved; const v = dt > 0 ? moved / dt : 0; m.visible = !o.hide; m.position.set(p.x * e, y * e, p.z * e); m.rotation.y = p.r || 0;
    m.body.position.y = o.still || y > 0.05 ? 0 : Math.abs(Math.sin(this.walk[i] * 1.7)) * 0.32 * Math.min(1, v / 3); m.body.rotation.z = o.still ? 0 : Math.sin(this.walk[i] * 1.7) * 0.09 * Math.min(1, v / 3);
    m.body.rotation.x = o.lean || 0; m.scale.set(e, (o.flat || 1) * e, e);
    this.rings[i].visible = !o.hide && !o.noRing && y > -0.3; this.rings[i].position.set(p.x * e, (o.ground || 0) + 0.05, p.z * e); if (e !== 1) this.rings[i].scale.setScalar(e);
    this.arrows[i].visible = this.arrows[i].on && !o.hide && y > -1; this.arrows[i].position.set(p.x * e, (y + 3.1 * (o.flat || 1) + (o.up || 0)) * e + Math.sin(this.time * 5) * 0.14, p.z * e);
  }
  // c: { x, y, z, w, d, pitch } passt einen Ausschnitt ein, oder { from: [x,y,z], to: [x,y,z] }
  view(c, dt) {
    const cam = this.camera, asp = innerWidth / innerHeight, k = this.cam ? 1 - Math.exp(-dt * (c.k || 5)) : 1; if (cam.aspect !== asp) { cam.aspect = asp; cam.updateProjectionMatrix(); }
    let from, to;
    if (c.from) { from = new THREE.Vector3(...c.from); to = new THREE.Vector3(...c.to); } else { const h = Math.tan(cam.fov * Math.PI / 360), D = Math.max(c.w / 2 / (h * asp), c.d / 2 / h) * 1.06; to = new THREE.Vector3(c.x || 0, c.y || 0, c.z || 0); from = new THREE.Vector3(to.x, to.y + Math.sin(c.pitch) * D, to.z + Math.cos(c.pitch) * D); }
    if (!this.cam) this.cam = { from, to }; else { this.cam.from.lerp(from, k); this.cam.to.lerp(to, k); }
    cam.position.copy(this.cam.from); this.shake = Math.max(0, (this.shake || 0) - dt * 1.4); if (this.shake) cam.position.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(this.shake)); cam.lookAt(this.cam.to); cam.updateMatrixWorld();
    // Boden und Himmel wandern mit, sonst ist auf langen Strecken irgendwann Schluss
    this.ground.position.x = cam.position.x; this.ground.position.z = cam.position.z; if (this.sky) this.sky.position.set(cam.position.x, 0, cam.position.z);
    const x = Math.round(this.cam.to.x), z = Math.round(this.cam.to.z); this.sun.target.position.set(x, 0, z); this.sun.position.set(x - 22, 40, z + 22); this.dist = cam.position.distanceTo(this.cam.to);
    this.scene.fog.near = Math.max(46, this.dist * 1.3); this.scene.fog.far = this.scene.fog.near + 105;
  }
  close() {
    this.fx.clear(); this.fx.update(0); this.scene.remove(this.fx.mesh); this.chars.forEach(m => { m.scale.setScalar(1); this.scene.remove(m); });
    this.scene.traverse(o => { if (o.geometry && !this.shared.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const t = o.material && !Array.isArray(o.material) && o.material.map; if (t && !t.keep) t.dispose(); }); this.sun.shadow.dispose();   // keep: Bild wird beim nächsten Mal wieder gebraucht
  }
}
MiniStage.cache = new Map();

// Was bei einem Ereignis zu hören und zu sehen ist: [Ton, Farbe, Anzahl, Wackeln]
const MG_FX = {
  throw: ['whoosh'], hit: ['splat', 0xffffff, 16, 0.25], puff: [null, 0xffffff, 8], ram: ['boom', 0xffffff, 10, 0.3], dash: ['whoosh', 0xffffff, 6], jump: ['hop'], fall: ['slide', 0x9fd8ff, 18, 0.2],
  crack: ['tap', 0xcfeaff, 4], gift: ['coin', 0xffd552, 8], gold: ['star', 0xffc62e, 18], coal: ['bad', 0x33344a, 14, 0.2], crash: ['splat', 0xffffff, 20, 0.35], boost: ['whoosh', 0xffd552, 10], finish: ['star', 0xffc62e, 22], part: ['dice', 0xffffff, 18],
  out: ['bad', 0xffffff, 22, 0.4], drop: ['rumble', 0xcfeaff, 30, 0.6], ask: ['event'], tick: ['tap'], reveal: ['dice'], bell: ['bell']
};

// --- Ein laufendes Minispiel ----------------------------------------------------------------------------
class MiniRun {
  // duel: Einsatz in Münzen, wenn nur zwei Figuren gegeneinander antreten. gi an den Figuren: ihre Nummer im ganzen Spiel
  constructor(app, game, players, key, practice, duel = 0) {
    this.duel = duel;
    this.app = app; this.players = players; this.key = key; this.practice = practice; this.host = Net.role !== 'guest'; this.humans = players.filter(p => p.local);
    this.done = new Promise((ok, no) => { this.ok = ok; this.no = no; }); this.done.catch(() => {});
    // r: bereit, w: will Testrunde, e: will sie beenden, jeweils Nummer des Durchgangs + 1
    this.inputs = players.map(() => ({ x: 0, y: 0, b: 0, d: 0, h: false, a: null, r: 0, w: 0, e: 0 })); this.used = players.map(() => 0); this.ducks = players.map(() => 0); this.heard = players.map(() => performance.now());
    this.seenEv = 0; this.acc = 0; this.sent = 0; this.html = {};
    this.root = document.createElement('div'); this.root.className = 'minigame'; this.root.innerHTML = '<div class="mg-pads"></div><header><b></b><span class="mg-time"></span><button type="button" class="mg-stop" hidden></button><button type="button" class="mg-pause" aria-label="Pause"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button></header><ul class="mg-score"></ul><div class="mg-q" hidden></div><p class="mg-big" aria-live="assertive"></p><div class="mg-panel" hidden></div>';
    this.el = c => this.root.querySelector(c); $('hud').after(this.root); this.el('.mg-pause').onclick = () => { Sound.play('tap'); app.pause(true); };
    this.el('.mg-stop').onclick = () => { if (!this.st) return; Sound.play('tap'); this.humans.forEach(p => { this.inputs[p.index].e = this.st.no + 1; }); this.flush(); };
    this.keys = e => this.onKey(e); addEventListener('keydown', this.keys); addEventListener('keyup', this.keys); this.held = new Set();
    if (this.host) {
      this.E = { mem: players.map(() => ({})), ev: (type, p, i = -1) => this.event(type, p, i), auto: i => this.auto(i) };
      this.st = { id: game.id, ph: 'intro', t: 0, no: 0, test: false, want: [], quit: [], n: 0, ev: [], ready: players.map(p => p.isBot), s: game.make(players.length, this.E), res: null }; this.open(game);
    } else { this.root.classList.add('wait'); this.el('.mg-big').textContent = 'Gleich geht es los …'; Net.onMini = snap => { this.st = snap; if (!this.game) this.open(MiniGames.get(snap.id)); else if (snap.no !== this.pass) this.reopen(); }; }
    if (Net.role === 'host') Net.onMini = (n, v) => { const i = players.findIndex(p => (p.gi ?? p.index) === n); if (!this.players[i] || this.players[i].isBot) return; this.inputs[i] = v; this.heard[i] = performance.now(); };
  }
  auto(i) { const p = this.players[i], q = this.app.players[p.gi ?? i]; return p.isBot || !this.practice && !!(q && q.away) || Net.role === 'host' && !p.local && this.st.ph === 'play' && performance.now() - this.heard[i] > 4000; }
  event(type, p, i) { this.st.n++; this.st.ev.push([this.st.n, type, p ? p.x : 0, p ? (p.y || 0) + 1 : 1, p ? p.z : 0, i]); if (this.st.ev.length > 14) this.st.ev.shift(); }

  // Nach einer Testrunde fängt alles neu an, mit neuen Fragen und neu gelosten Teams
  again() {
    const st = this.st; this.E.mem = this.players.map(() => ({})); Object.assign(st, { ph: 'intro', t: 0, no: st.no + 1, test: false, want: [], quit: [], ready: this.players.map(p => p.isBot), s: this.game.make(this.players.length, this.E) }); this.reopen();
  }
  reopen() { this.stage.close(); this.humans.forEach(p => Object.assign(this.inputs[p.index], { x: 0, y: 0, h: false, a: null })); this.asked = undefined; this.panelKey = null; this.open(this.game); this.flush(); }
  open(game) {
    this.pass = this.st.no; this.game = game; Sound.hush(!!game.still); this.root.classList.remove('wait'); this.el('.mg-big').textContent = ''; this.stage = new MiniStage(this.app.world, this.players); this.stage.run = this; game.build(this.stage, this.st.s); this.view = this.st.s; this.app.world.alt = this.stage;
    if (game.ctl.tilt && this.humans.length === 1) Tilt.start(); this.el('header b').textContent = game.name; this.buildPads(); this.flash = 0;
  }

  // --- Steuerung: jeder Mensch an diesem Gerät bekommt einen eigenen Bereich ---------------------------------
  // Knöpfe wechseln oft genau unter dem Finger. Ein Tipp zählt darum nur, wenn er auf demselben Knopf begonnen hat,
  // und direkt nach dem Buzzern ist kurz alles gesperrt, damit ein Doppeltipp nichts auswählt
  guardPads(box) {
    this.guarded = true; let on = null; const at = e => e.target.closest('button'), no = e => { e.stopPropagation(); e.preventDefault(); };
    box.addEventListener('pointerdown', e => { on = null; if (performance.now() < (this.lockPads || 0)) return no(e); on = at(e); }, true);
    box.addEventListener('click', e => { if (e.detail && at(e) !== on) no(e); }, true);   // detail 0 = Tastatur
  }
  buildPads() {
    if (!this.guarded) this.guardPads(this.el('.mg-pads')); const box = this.el('.mg-pads'), c = this.game.ctl; box.className = `mg-pads ${c.type}${c.board ? ' board' : ''}${c.cls ? ' ' + c.cls : ''} n${this.humans.length}`; box.replaceChildren(); this.pads = []; this.tilting = !!c.tilt && this.humans.length === 1 && Tilt.on;
    for (const p of this.humans) {
      let el = document.createElement('div'); el.className = 'pad'; el.style.setProperty('--c', p.color); box.append(el); const I = this.inputs[p.index], tag = this.humans.length > 1 ? `<small>${esc(p.name)}</small>` : ''; this.pads.push({ p, el, key: null });
      const zone = (cls, html, down, move, up) => {
        const z = document.createElement('div'); z.className = 'zone ' + cls; z.innerHTML = html; el.append(z); let id = null;
        z.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch { /* egal */ } Sound.start(); z.classList.add('on'); down(e, z); this.flush(); });
        z.addEventListener('pointermove', e => { if (e.pointerId === id && move) move(e, z); });
        for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; z.classList.remove('on'); if (up) up(e, z); this.flush(); });
      };
      if (this.tilting) zone('act tilt', '<div class="knob">Neu ausrichten</div>', () => Tilt.zero());
      else if (c.type === 'stick') {
        let ox = 0, oy = 0; const put = (z, dx, dy) => { z.querySelector('i').style.transform = `translate(${dx}px,${dy}px)`; };
        zone('stick', `<div class="base"><i></i>${tag}</div>`, (e, z) => { const r = z.getBoundingClientRect(), b = z.querySelector('.base'); ox = e.clientX; oy = e.clientY; b.style.cssText = `left:${ox - r.left}px;top:${oy - r.top}px;bottom:auto;transform:translate(-50%,-50%)`; },
          (e, z) => { const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy), m = 46, k = l > m ? m / l : 1; I.x = l < 7 ? 0 : dx * k / m; I.y = l < 7 ? 0 : dy * k / m; put(z, dx * k, dy * k); },
          (e, z) => { I.x = I.y = 0; put(z, 0, 0); z.querySelector('.base').style.cssText = ''; });
        const wide = el; if (c.jump) { el = document.createElement('div'); el.className = 'two'; wide.append(el); zone('act', `<div class="knob">${c.jump}</div>`, () => { I.d++; }); }
        if (this.btn(p.index)) zone('act', `<div class="knob">${this.btn(p.index)}</div>`, () => { I.b++; if (c.hold) I.h = true; }, null, () => { if (c.hold) I.h = false; }); el = wide;
      }
      if (c.type === 'run') { zone('act left', '<div class="knob">Ducken</div>', () => { I.h = true; I.d++; }, null, () => { I.h = false; }); zone('act', `<div class="knob">Springen</div>${tag}`, () => { I.b++; }); }
    }
  }
  btn(i) { const b = this.game.ctl.btn; return typeof b === 'function' ? b(this.st.s, i) : b; }
  // Tastatur für den ersten Menschen (praktisch am PC)
  onKey(e) {
    const p = this.humans[0], c = this.game && this.game.ctl; if (!p || !c || !$('pause').hidden || c.type === 'pad') return; const I = this.inputs[p.index], on = e.type === 'keydown', k = e.code, first = on && !e.repeat;
    if (!['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ...(c.jump ? ['Enter'] : [])].includes(k) || e.target.closest && e.target.closest('button') && k === 'Space') return;
    if (on && this.tilting) { Tilt.stop(); this.buildPads(); }   // Laptop mit Neigungssensor: Wer die Tastatur nimmt, will nicht kippen
    if (on) this.held.add(k); else this.held.delete(k); const h = (...a) => a.some(x => this.held.has(x)); e.preventDefault();
    if (c.type === 'stick') { I.x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'); I.y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp'); if (first && k === 'Space') I.b++; if (c.hold && k === 'Space') I.h = on; if (first && k === 'Enter' && c.jump) I.d++; } else { I.h = h('KeyS', 'ArrowDown'); if (first && ['KeyS', 'ArrowDown'].includes(k)) I.d++; if (first && ['Space', 'KeyW', 'ArrowUp'].includes(k)) I.b++; }
    this.flush();
  }
  answer(i, a) { this.inputs[i].a = a; this.flush(); }
  flush() { if (Net.role === 'guest' && this.humans[0]) { const I = this.inputs[this.humans[0].index]; Net.send(0, { t: 'mi', k: this.key, v: { ...I, x: +I.x.toFixed(2), y: +I.y.toFixed(2) } }); this.sent = performance.now(); } }

  // --- Rechnen (nur Host) ----------------------------------------------------------------------------------------
  read(dt) {
    return this.players.map((p, i) => {
      const I = this.inputs[i]; if (this.auto(i)) { this.used[i] = I.b; return { x: 0, y: 0, p: false, h: false, a: null, ...this.game.bot(this.st.s, i, this.E, dt) }; }
      const pressed = I.b > this.used[i], duck = I.d > this.ducks[i]; this.used[i] = I.b; this.ducks[i] = I.d; return { x: I.x, y: I.y, h: I.h, a: I.a, p: pressed, q: duck };
    });
  }
  // Ein Rechenschritt des Spiels. Solange eine Frage noch zum Mitlesen erscheint, laufen ihre Uhren nicht
  step(dt) {
    const g = this.game, s = this.st.s; if (!Lesen.runs(g, s)) return g.step(s, dt, this.read(dt), this.E);
    s.rd = +(Lesen.at(g, s) + dt).toFixed(3); s.rk = g.satzKey ? g.satzKey(s) : s.i; if (!g.frueh) return false;
    const { t, qt, ph } = s, end = g.step(s, dt, this.read(dt), this.E); if (s.ph === ph) { s.t = t; if (qt !== undefined) s.qt = qt; } return end;
  }
  tick(dt) {
    const st = this.st, g = this.game; st.t += dt;
    if (st.ph === 'intro') {
      // Es geht erst los, wenn alle zugestimmt haben. Ausgenommen sind Computer, Abwesende und Geräte, die sich 20 s nicht gemeldet haben (App im Hintergrund)
      const asleep = i => Net.role === 'host' && !this.players[i].local && performance.now() - this.heard[i] > 20000;
      this.players.forEach((p, i) => { st.ready[i] = this.auto(i) || asleep(i) || this.inputs[i].r > st.no; st.want[i] = !p.isBot && this.inputs[i].w > st.no; });
      if (st.t > (this.humans.length || Net.role ? 0.8 : 3) && st.ready.every(Boolean)) { st.ph = 'count'; st.t = 0; st.test = st.want.some(Boolean); this.players.forEach((p, i) => { this.used[i] = this.inputs[i].b; }); }
    } else if (st.ph === 'count') { if (st.t > 3) { st.ph = 'play'; st.t = 0; this.players.forEach((p, i) => { this.used[i] = this.inputs[i].b; this.ducks[i] = this.inputs[i].d; }); } }
    else if (st.ph === 'play') {
      if (st.test) {
        st.quit = this.players.map((p, i) => this.auto(i) || this.inputs[i].e > st.no);
        if (this.step(dt) || st.t > 60 || st.quit.every(Boolean)) { st.ph = 'end'; st.t = 0; this.event('finish', null, -1); }
      } else if (this.step(dt) || st.t > (g.max || 200)) { const r = g.result(st.s); st.res = this.duel ? { coins: r.map((v, i) => Math.sign(v - r[1 - i]) * this.duel), places: r.map((v, i) => (v < r[1 - i] ? 2 : 1)) } : Array.isArray(r) ? MiniGames.payout(r) : MiniGames.payTeams(g.team(st.s), r.win); st.ph = 'end'; st.t = 0; this.event('finish', null, -1); }
    } else if (st.test) { if (st.t > 1.8) this.again(); }
    else if (st.t > (this.practice ? 1e9 : 6) && !this.closed) { this.closed = true; this.ok(st.res.coins); }
  }

  // --- Bild ----------------------------------------------------------------------------------------------------------
  frame(dt, real) {
    const w = this.app.world;
    if (Tilt.on && this.game && this.game.ctl.tilt && this.humans.length === 1) { if (!this.tilting) this.buildPads(); if (this.st.ph !== 'play') Tilt.zero(); const I = this.inputs[this.humans[0].index]; I.x = Tilt.x; I.y = Tilt.y; }
    if (this.host) {
      this.acc += dt; while (this.acc >= MG.STEP) { this.acc -= MG.STEP; this.tick(MG.STEP); }
      if (Net.role === 'host' && performance.now() - this.sent > (Net.bt && Net.guests.size > 3 ? 90 : 48)) { this.sent = performance.now(); Net.sendMini(this.key, this.st); }
    } else { if (performance.now() - this.sent > (this.inputs.some(I => I.x || I.y) ? 60 : 300)) this.flush(); if (this.st && this.st.ph === 'play' && this.game && this.game.ahead) this.game.ahead(this.st.s, dt); }
    if (!this.game) { w.render(real, this.app.cam.target, this.app.cam.dist); return; }
    const G = this.stage, g = this.game; G.time += dt; this.view = mgBlend(this.view, this.st.s, 1 - Math.exp(-dt * (this.host ? 34 : 17)));
    if (g.bank && this.st.ph === 'play' && this.st.s.i !== this.asked) { const s = this.st.s, q = s.qs[this.asked = s.i]; if (typeof g.bank === 'string') markQuestion(g.bank, q); else markQuestion(...g.bank(q)); }
    for (const e of this.st.ev) if (e[0] > this.seenEv) { this.seenEv = e[0]; this.show(e); }
    g.draw(G, this.view, dt); G.fx.update(dt); G.view(g.camera(G, this.view), dt); this.hud(); w.render(real, G.cam.to, G.dist);
  }
  show([, type, x, y, z, i]) {
    const e = this.stage.unit; if (e) { x *= e; y *= e; z *= e; }
    if (this.game.onEvent && this.game.onEvent(this.stage, type, i, x, y, z)) return; const f = MG_FX[type]; if (!f) return; const p = this.players[i];
    if (f[0] && !(['coal', 'out'].includes(type) && p && !p.local)) Sound.play(f[0], i);
    if (f[1] !== undefined) this.stage.fx.burst(new THREE.Vector3(x, y, z), f[2], { color: f[1], speed: 4.5, size: 0.2 }); if (f[3]) this.stage.shake = Math.max(this.stage.shake || 0, f[3]);
  }
  put(sel, html) { if (this.html[sel] === html) return; this.html[sel] = html; this.el(sel).innerHTML = html; }
  hud() {
    const st = this.st, g = this.game, s = st.s, left = st.ph === 'play' && g.left ? Math.max(0, Math.ceil(g.left(s))) : null, team = g.team && g.team(s);
    this.put('.mg-time', left === null ? '' : String(left)); this.el('.mg-time').classList.toggle('low', left !== null && left <= 5);
    this.put('.mg-score', this.players.map((p, i) => `<li class="${s.p && s.p[i] && s.p[i].out ? 'out' : ''}" style="--c:${p.color}${team ? `;--tm:${TEAM_COLORS[team[i]]}` : ''}"><b>${esc(p.name)}</b><span>${g.score ? g.score(s, i) : ''}</span></li>`).join(''));
    // Die Frage erscheint erst nach 3, 2, 1
    MiniGames.bar = null; const q = g.panel && st.ph === 'play' ? g.panel(s, this) : ''; this.el('.mg-q').hidden = !q; this.put('.mg-q', q);
    const lies = st.ph === 'play' && Lesen.runs(g, s), wait = lies && !g.frueh, c = g.clock ? st.ph === 'play' && g.clock(s) : MiniGames.bar; this.el('.mg-q').classList.toggle('liest', wait); if (q) Lesen.show(this.el('.mg-q'), g, s);
    this.timeBar(c && lies ? [c[0], c[1], true] : c); if (q && g.live) g.live(s, this.el('.mg-q'));
    const n = Math.ceil(3 - st.t), big = st.ph === 'count' ? String(n) : st.ph === 'play' && st.t < 0.7 ? 'Los!' : st.test && st.ph === 'end' ? 'Testrunde vorbei!' : ''; this.el('.mg-big').classList.toggle('lang', big.length > 4); if (big && big !== this.html['.mg-big']) Sound.play(big === 'Los!' ? 'star' : 'tap'); this.put('.mg-big', big);
    if (g.ctl.type === 'pad') for (const pad of this.pads) { const k = st.ph === 'play' && !wait ? g.padKey(s, pad.p.index, this) : ''; if (k !== pad.key) { if (g.kind === 'buzzer' && k && pad.key) this.lockPads = performance.now() + 400; pad.key = k; pad.el.replaceChildren(); if (k) g.pad(pad.el, s, pad.p.index, a => this.answer(pad.p.index, a), this); } }
    const stop = this.el('.mg-stop'), on = st.test && st.ph === 'play', mine = on && this.humans.some(p => this.inputs[p.index].e > st.no), people = this.players.map((p, i) => i).filter(i => !this.players[i].isBot);
    this.put('header b', st.test ? 'Testrunde' : g.name); stop.hidden = !on || !this.humans.length; stop.disabled = mine; if (on) this.put('.mg-stop', people.length > this.humans.length ? `Beenden ${people.filter(i => st.quit[i]).length}/${people.length}` : 'Beenden');
    this.el('.mg-pads').hidden = st.ph === 'intro' || st.ph === 'end'; this.panel(team);
  }
  // Zeitbalken: Der Browser schiebt ihn selbst gleichmäßig bis zum Ende, in voller Bildrate des Bildschirms und auch wenn das Spiel gerade
  // weniger Bilder zeichnet oder Daten aus dem WLAN ruckeln. Hier wird nur eingegriffen, wenn er merklich falsch läuft
  timeBar(c) {
    const el = c && this.el('.mg-q [data-bar]'); if (!el) { this.bar = null; return; }
    const now = performance.now(), all = c[1], left = clamp(c[0], 0, all), still = !!(this.app.paused || c[2]), o = this.bar, at = x => `translateX(${((x / all - 1) * 100).toFixed(3)}%)`;
    const seen = o && o.all === all ? (o.still ? o.from : o.from * Math.max(0, 1 - (now - o.t) / o.ms)) : null;   // was gerade zu sehen ist
    if (o && o.el === el && o.still === still && seen !== null && Math.abs(seen - left) < 0.25) return;
    const from = seen !== null && Math.abs(seen - left) < 1.2 ? seen : left, ms = Math.max(1, left * 1000 / this.app.speed); this.bar = { el, all, still, from, ms, t: now };
    if (o && o.el === el && o.run) o.run.cancel(); el.style.transform = at(still ? from : 0); if (!still) this.bar.run = el.animate([{ transform: at(from) }, { transform: at(0) }], { duration: ms, easing: 'linear' });
  }
  panel(team) {
    const st = this.st, g = this.game, box = this.el('.mg-panel'); box.hidden = st.ph !== 'intro' && st.ph !== 'end' || st.ph === 'end' && (st.test || st.t < 0.9); if (box.hidden) return;
    const me = this.humans.map(p => p.index), ready = me.every(i => st.ready[i] || this.inputs[i].r > st.no), key = [st.ph, st.no, ready, st.ph === 'intro' ? [st.want, ready && st.ready] : ''].join('|'); if (key === this.panelKey) return; this.panelKey = key;
    const kind = this.duel ? `Duell um ${this.duel} ${this.duel === 1 ? 'Münze' : 'Münzen'}` : team ? (g.solo ? '1 gegen alle' : 'Team gegen Team') : g.kind === 'quiz' ? 'Quiz' : g.kind === 'buzzer' ? 'Quiz mit Buzzer' : 'Alle gegen alle';
    if (st.ph === 'intro') {
      const teams = team ? `<p class="mg-teams">${[0, 1].map(t => `<span style="--c:${TEAM_COLORS[t]}">${this.players.filter((p, i) => team[i] === t).map(p => esc(p.name)).join(' + ')}</span>`).join('gegen')}</p>` : '', wait = this.players.filter((p, i) => !st.ready[i] && !me.includes(i)).map(p => esc(p.name));
      const test = this.players.filter((p, i) => st.want[i] && !me.includes(i)).map(p => esc(p.name)), wish = me.some(i => this.inputs[i].w > st.no) ? 'Gleich kommt die Testrunde.' : test.length ? `${test.join(' und ')} ${test.length > 1 ? 'möchten' : 'möchte'} zuerst eine Testrunde.` : '';
      const go = me.length && !ready ? `<div class="row go">${this.practice ? '' : `<button type="button" class="big quiet">${st.no ? 'Nochmal testen' : 'Testrunde'}</button>`}<button type="button" class="big">Los geht’s!</button></div>` : `<p>${wait.length ? 'Warte auf ' + wait.join(', ') : 'Gleich geht es los …'}</p>`;
      box.innerHTML = `<section class="panel"><em>${st.no ? 'Jetzt zählt es' : kind}</em><h2>${g.name}</h2><p>${g.text}</p>${teams}<p class="mg-hint">${typeof g.ctl.hint === 'function' ? g.ctl.hint(st.s, me) : g.ctl.hint}</p>${wish ? `<p class="mg-wish">${wish}</p>` : ''}${go}</section>`;
      for (const b of box.querySelectorAll('button')) b.onclick = () => { Sound.start(); Sound.play('tap'); me.forEach(i => { this.inputs[i].r = st.no + 1; if (b.classList.contains('quiet')) this.inputs[i].w = st.no + 1; }); this.flush(); };
    } else {
      const r = st.res, order = this.players.map((p, i) => i).sort((a, b) => r.places[a] - r.places[b] || r.coins[b] - r.coins[a]), first = order.filter(i => r.places[i] === 1);
      const title = team ? (r.win < 0 ? 'Unentschieden!' : g.solo ? (team.filter(t => t === r.win).length === 1 ? `${esc(this.players[first[0]].name)} gewinnt!` : 'Die Gejagten gewinnen!') : `${TEAM_NAMES[r.win]} gewinnt!`) : first.length === 1 ? `${esc(this.players[first[0]].name)} gewinnt!` : 'Unentschieden!';
      box.innerHTML = `<section class="panel"><h2>${title}</h2><ol>${order.map(i => `<li style="--c:${this.players[i].color}"><i>${r.places[i]}</i><b>${esc(this.players[i].name)}</b><span>${r.coins[i] < 0 ? '\u2212' + -r.coins[i] : '+' + r.coins[i]}${ICON.coin}</span></li>`).join('')}</ol>${this.practice ? '<div class="row go"><button type="button" class="big quiet">Andere Spiele</button><button type="button" class="big">Nochmal</button></div>' : ''}</section>`;
      if (this.practice) { const [a, b] = box.querySelectorAll('button'); a.onclick = () => { Sound.play('tap'); this.ok(false); }; b.onclick = () => { Sound.play('tap'); this.ok(true); }; }
    }
  }
  close() {
    this.no(Game.STOP); Tilt.stop(); Sound.hush(false); if (this.game && this.game.free) this.game.free(); Net.onMini = null; removeEventListener('keydown', this.keys); removeEventListener('keyup', this.keys); this.root.remove(); if (this.stage) { this.app.world.alt = null; this.stage.close(); }
  }
}

Object.assign(Game.prototype, {
  // Spielt ein Minispiel und liefert die Münzen je Figur. duel: { list: [zwei Figuren], stake }, alle anderen schauen zu
  async playMini(g, run, duel = null) {
    const k = this.turnNo + (duel ? ':duell' : ':mini'), who = duel ? duel.list : this.players; if (Net.role === 'guest' && Net.decs.has(k)) return Net.expect(k);   // Rückkehrer: schon vorbei
    this.toggleMap(false); $('hud').hidden = true; this.wide = this.viewOf(who); await this.drawLots(g, duel); this.check(run); await this.cover(); this.check(run);
    const m = this.mini = new MiniRun(this, g, who.map((p, index) => ({ index, gi: p.index, name: p.name, character: p.character, hat: p.hat, color: p.color, isBot: p.isBot, local: p.local })), k, false, duel ? duel.stake : 0); let coins;
    try {
      await this.reveal(m); this.check(run);
      if (Net.role === 'guest') coins = await Promise.race([Net.expect(k), m.done]); else { coins = await m.done; if (Net.role) Net.decide(k, coins); }
      this.check(run); this.showLot('🎲', 'Weiter geht’s!', 'Zurück aufs Spielfeld'); await this.cover();
    } finally { if (this.mini === m) this.closeMini(); }
    this.check(run); $('hud').hidden = false; await this.reveal(); this.check(run); return coins;
  },
  // Karte vor dem Spielbrett. how: Animation des Bildes, tick = beim Auslosen, da = steht fest
  showLot(icon, name, text = '', head = '', how = '') {
    const box = $('blende'), [em, b, h, p] = box.querySelector('section').children; if (box.hidden) { box.hidden = false; void box.offsetWidth; } box.classList.add('karte');
    em.textContent = head; b.textContent = icon; h.textContent = name; p.textContent = text; b.className = ''; if (how) { void b.offsetWidth; b.className = how; }
  },
  // Lost sichtbar aus: Die Bilder laufen erst schnell durch, werden langsamer und bleiben beim gewählten Spiel stehen
  async drawLots(g, duel) {
    const head = duel ? duel.list.map(p => p.name).join(' gegen ') : 'Minispiel', all = shuffled(MiniGames.fits(duel ? 2 : this.players.length, this.state.off).filter(x => x !== g && (!duel || x.kind === 'action'))), steps = all.length ? 13 : 0; Sound.play('event');
    for (let i = 0; i < steps; i++) { const x = all[i % all.length]; this.showLot(x.icon, x.name, '', head, 'tick'); Sound.play('tap'); await this.wait(0.06 + 0.2 * (i / steps) ** 2); }
    this.showLot(g.icon, g.name, g.short, head, 'da'); Sound.play('star'); await this.wait(1.1);
  },
  async cover() { $('blende').hidden = false; void $('blende').offsetWidth; $('blende').classList.add('zu'); await this.wait(0.55); },
  // Öffnet den Vorhang erst, wenn das Minispiel dahinter fertig aufgebaut ist (Gäste warten auf den Host)
  async reveal(m) {
    for (let t = 0; m && !m.game && t < 5; t += 0.1) await this.wait(0.1);
    await this.wait(0.35); $('blende').className = ''; await this.wait(0.45); $('blende').hidden = true;
  },
  hideLot() { $('blende').className = ''; $('blende').hidden = true; },
  closeMini() { if (this.mini) { this.mini.close(); this.mini = null; } },

  // --- Auswählen für das Spiel und Üben, vom Titelbild oder als Host aus der Lobby -------------------------
  // mode: wahl = auswählen, ueben, start = letzte Abfrage vor dem Spiel, mit Bonussternen und Startknopf
  openMinis(mode = this.miniMode === 'ueben' ? 'ueben' : 'wahl') {
    const start = mode === 'start'; this.miniMode = mode; $('minimode').hidden = !!Net.role || start; $('startbar').hidden = $('bonuswahl').hidden = !start; $('training').classList.toggle('start', start); $('credits').hidden = start; $('minititle').textContent = start ? 'Was soll vorkommen?' : 'Minispiele';
    if (start) Hits.check().then(() => { if (!$('training').hidden) this.drawMinis(); }); this.drawMinis(); this.showPanel('training'); $('training').scrollTop = 0;
  },
  // Startknopf der Abfrage. Sind in der Lobby inzwischen alle gegangen, geht es dorthin zurück
  startGame() { if (!Net.role) return this.newGame(); if (this.lanReady()) this.startLan(); else this.closeMinis(); },
  // Was im Spiel nicht vorkommen darf: das Abgewählte und ohne Internet auch „Guess the Song“
  offNow(off) { return Hits.online === false && !off.includes('song') ? [...off, 'song'] : [...off]; },
  setBonus(list) { this.noBonus = list; this.savePrefs(); this.drawMinis(); },
  closeMinis() { if (Net.role) { this.drawLobby(); this.showPanel('lobby'); } else this.showPanel('main'); },
  setOff(off) { this.off = off; this.savePrefs(); if (Net.role === 'host') { Net.lobby.off = [...off]; Net.pushLobby(); } this.drawMinis(); },
  drawMinis() {
    const pickMode = this.miniMode !== 'ueben', all = MiniGames.list.length, on = all - this.off.length, L = Net.lobby;
    const n = L ? this.lanCount() : this.kinds.filter(k => k !== 'aus').length;
    for (const m of ['wahl', 'ueben']) $('mode-' + m).setAttribute('aria-pressed', m === this.miniMode);
    $('mini-alle').hidden = $('mini-keine').hidden = !pickMode; $('mini-alle').disabled = on === all; $('mini-keine').disabled = !on; $('traininglist').classList.toggle('wahl', pickMode);
    $('minihint').textContent = !pickMode ? 'Tippe auf ein Spiel, um es zu üben.' : !on ? 'Ihr spielt ohne Minispiele.' : n > 1 && !MiniGames.fits(n, this.off).length ? `Zu ${['zweit', 'dritt', 'viert', 'fünft', 'sechst', 'siebt', 'acht'][n - 2]} geht keines davon, bitte noch eins anschalten.` : `${on} von ${all} kommen im Spiel vor.${Hits.online === false && !this.off.includes('song') ? ' Guess the Song fällt aus, weil das Internet fehlt.' : ''}`;
    for (const b of $('traininglist').querySelectorAll('.gruppe')) {
      const list = this.groupOf(b.dataset.kind), off = b.dataset.kind === 'bonus' ? this.noBonus : this.off, n = list.filter(id => !off.includes(id)).length;
      b.disabled = !pickMode; if (pickMode) b.setAttribute('aria-checked', n === list.length ? 'true' : n ? 'mixed' : 'false'); else b.removeAttribute('aria-checked'); b.lastElementChild.textContent = pickMode ? `${n} von ${list.length}` : '';
    }
    for (const b of $('bonuswahl').querySelectorAll('[data-bonus]')) b.setAttribute('aria-pressed', !this.noBonus.includes(b.dataset.bonus));
    for (const b of $('traininglist').querySelectorAll('[data-id]')) if (pickMode) b.setAttribute('aria-pressed', !this.off.includes(b.dataset.id)); else b.removeAttribute('aria-pressed');
  },
  groupOf(kind) { return kind === 'bonus' ? BONUS.map(b => b[0]) : MiniGames.list.filter(g => g.kind === kind).map(g => g.id); },
  setupTraining() {
    const head = (k, t) => `<button type="button" class="gruppe" role="checkbox" data-kind="${k}"><b>${t}</b><small></small></button>`;
    const names = { action: 'Action', team: 'Team', quiz: 'Quiz und Köpfchen', buzzer: 'Quiz mit Buzzer', ruhig: 'Gemütlich' };
    $('traininglist').innerHTML = `<div id="bonuswahl" hidden>${head('bonus', 'Zufälliger Bonusstern')}<div class="minigrid">${BONUS.map(([k, t, , e, s]) => `<button type="button" data-bonus="${k}"><i>${e}</i><span>${t}<small>${s}</small></span></button>`).join('')}</div></div>` + Object.entries(names).map(([k, t]) => `${head(k, t)}<div class="minigrid">${MiniGames.list.filter(g => g.kind === k).map(g => `<button type="button" data-id="${g.id}"><i>${g.icon}</i><span>${g.name}${MiniGames.badge(g.id)}${g.needs ? `<small>${g.needsText}</small>` : ''}${g.note ? `<small>${g.note}</small>` : ''}</span></button>`).join('')}</div>`).join('');
    $('credits').addEventListener('toggle', () => { $('creditlist').innerHTML = PHOTO_CREDITS.map(([f, a, l]) => `<li>${esc(f.replaceAll('_', ' '))}: ${esc(a)}, ${esc(l)}</li>`).join('') + TIER_CREDITS; }, { once: true });
    const tap = (id, f) => $(id).addEventListener('click', e => { Sound.start(); Sound.play('tap'); f(e); });
    tap('training-open', () => this.openMinis()); tap('trainingback', () => this.closeMinis()); for (const m of ['wahl', 'ueben']) tap('mode-' + m, () => this.openMinis(m));
    tap('mini-alle', () => this.setOff([])); tap('mini-keine', () => this.setOff(MiniGames.list.map(g => g.id)));
    tap('startgo', () => this.startGame());
    tap('traininglist', e => {
      const b = e.target.closest('button'), id = b && b.dataset.id, flip = (list, x) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x]); if (!b) return;
      if (b.dataset.bonus) return this.setBonus(flip(this.noBonus, b.dataset.bonus));
      // Ganze Gruppe: Sind alle an, gehen alle aus, sonst gehen alle an
      if (b.dataset.kind) { const k = b.dataset.kind, list = this.groupOf(k), old = k === 'bonus' ? this.noBonus : this.off, rest = old.filter(x => !list.includes(x)), next = rest.length === old.length ? [...rest, ...list] : rest; return k === 'bonus' ? this.setBonus(next) : this.setOff(next); }
      if (!id) return; if (this.miniMode === 'ueben') return this.practice(id);
      this.setOff(this.off.includes(id) ? this.off.filter(x => x !== id) : [...this.off, id]);
    });
  },
  async practice(id) {
    const g = MiniGames.get(id), run = ++this.run; let list = this.kinds.map((k, i) => ({ ...this.looks[i], isBot: k !== 'mensch', on: k !== 'aus' })).filter(p => p.on), n = list.length;
    const ok = (g.needs || [2, 3, 4]).filter(x => x < 5); if (!ok.includes(n)) n = ok.find(x => x > n) || ok[ok.length - 1];
    list = list.slice(0, n); for (const c of CHARACTERS.keys()) if (list.length < n && !list.some(p => p.char === c)) list.push({ char: c, hat: defaultHat(c), isBot: true }); if (list.every(p => p.isBot)) list[0].isBot = false;
    const players = list.map((p, index) => { const c = CHARACTERS[p.char]; return { index, name: c.name, character: c.id, hat: p.hat, color: c.color, isBot: p.isBot, local: !p.isBot }; });
    try {
      for (let again = true; again;) {
        this.showLot(g.icon, g.name, g.short, 'Üben', 'da'); await this.cover(); this.check(run); this.closeMini(); $('title').hidden = true; this.mode = 'mini';
        const m = this.mini = new MiniRun(this, g, players, 'train', true); await this.reveal(m); this.check(run); again = await m.done; this.check(run);
      }
      await this.cover(); this.check(run);
    } catch (e) { if (e !== Game.STOP) throw e; return; }
    this.closeMini(); this.mode = 'title'; $('title').hidden = false; this.showPanel('training'); await this.reveal();
  }
});
