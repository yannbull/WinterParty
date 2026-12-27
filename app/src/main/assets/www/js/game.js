// Spielablauf, Kamera und Bedienung.
'use strict';

const $ = id => document.getElementById(id);
const ICON = {
  coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d98200"/><circle cx="12" cy="11" r="10" fill="#ffc62e"/><circle cx="12" cy="11" r="6.6" fill="none" stroke="#d98200" stroke-width="2"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l3.2 6.6 7.2 1-5.2 5.1 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2L1.6 9.2l7.2-1z" fill="#ffc62e" stroke="#c96f00" stroke-width="1.6" stroke-linejoin="round"/></svg>'
};
const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8c-6 4-5 14 0 14h8c5 0 6-10 0-14zM7 3h10l-2 4H9z" fill="#c98a4e" stroke="#6b4020" stroke-width="1.600" stroke-linejoin="round"/></svg>';
const SAVE_KEY = 'winterparty.save.v1', PREF_KEY = 'winterparty.prefs.v1';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* Speicher nicht verfügbar */ } }
};
// Spielstände. localStorage kommt manchmal erst nach einer Minute auf der Festplatte an, bei einem Absturz fehlt dann der Schluss.
// Darum legt die App eine eigene Kopie an, es gilt die neuere. Gelöscht wird mit einem Vermerk, sonst käme die ältere Kopie zurück
const saves = {
  get(k) {
    let a = store.get(k), b = null; try { b = JSON.parse(LanBridge.kept(k)); } catch { /* im Browser oder noch nichts da */ }
    if (b && (!a || (b.at || 0) > (a.at || 0))) a = b; return a && !a.gone ? a : null;
  },
  set(k, v) { v = { ...v, at: Date.now() }; store.set(k, v); try { LanBridge.keep(k, JSON.stringify(v)); } catch { /* im Browser */ } },
  del(k) { this.set(k, { gone: true }); }
};
const pick = list => list[Math.floor(Rng.next() * list.length)];   // Rng: auf allen Geräten gleich, siehe net.js
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const STARS = 3, STAR_GAP = 14, STAR_NEXT = 8;   // Anzahl der Sterne auf der Karte, ihr Mindestabstand und Mindestweg bis zum neuen Stern, in Feldern

class Game {
  constructor() {
    this.world = new World($('view'));
    this.dice = makeDice(); this.world.scene.add(this.dice);
    this.fx = new Effects(this.world.scene);
    this.taxi = makeSleigh(false); this.taxi.scale.setScalar(0.8); this.taxi.visible = false; this.world.scene.add(this.taxi);
    this.wide = null; this.shake = 0;
    this.tweens = []; this.players = []; this.run = 0; this.mode = 'title'; this.speed = 1;
    this.focus = new THREE.Vector3(-4, 1, 4);
    this.cam = { target: new THREE.Vector3(-4, 2, 2), dist: 46, pitch: 0.42, yaw: 0 };
    this.map = { x: BOARD.view.x, z: BOARD.view.z, zoom: 1 };
    this.labels = [];
    this.previews = []; this.editing = null;
    this.world.placeStar(0, 37); this.world.placeStar(1, 41); this.world.placeStar(2, 58);
    this.visit = makeSleigh(true); this.visit.visible = false; this.world.scene.add(this.visit);
    this.props = []; this.turnNo = 1; this.step = 0; this.fixes = 0;
    this.applyExtras(); this.bindUI(); this.setupTraining(); this.setupLooks(); this.setupEmotes(); this.setupMenu(); this.setupLan(); this.setupRejoin();
    this.lastT = performance.now(); this.due = this.touched = 0; for (const n of ['pointerdown', 'pointermove', 'wheel']) addEventListener(n, () => { this.touched = performance.now(); }, { passive: true });
    this.world.renderer.setAnimationLoop(t => this.frame(t));
  }

  // --- Zeit & Animation --------------------------------------------------------
  // Bilder pro Sekunde: 60 bei Bewegung, 30 wenn fast nichts passiert. Mehr kostet Akku und macht das Gerät warm.
  // Wer "120 Hz" einschaltet, bekommt jeweils das Doppelte
  fps() { return this.baseFps() * (this.fast ? 2 : 1); }
  baseFps() {
    if (this.mode === 'title' || !$('pause').hidden || !$('end').hidden) return 30;
    if (this.mini) { const m = this.mini, g = m.game, st = m.st; return !g || st.ph !== 'play' || g.ctl.type === 'pad' && !(g.moving && g.moving(st.s)) ? 30 : 60; }
    if (this.eco) return 30;
    return this.tweens.length || this.fx.list.length || this.camMoves || this.shake || performance.now() - this.touched < 800 ? 60 : 30;
  }
  frame(t) {
    if (this.rate) this.measure(t); const fps = this.fps(), step = 1000 / (fps * 1.03); if (t < this.due - 3) return; this.due = Math.max(this.due + step, t + step - 3); this.world.fps = fps; this.stayAwake();
    const real = clamp((t - this.lastT) / 1000, 0, 0.1); this.lastT = t;
    const dt = this.paused ? 0 : real * this.speed;
    for (const w of [...this.tweens]) {
      w.t += dt; const k = Math.min(1, w.t / w.d); w.f(k);
      if (k === 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.done(); }
    }
    if (this.mini) { this.mini.frame(dt, real); return; }
    this.players.forEach((p, i) => { p.mesh.body.scale.y = 1 + Math.sin(this.world.time * 3 + i) * 0.018; });
    this.players.forEach(p => this.showShield(p));
    this.previews.forEach((m, i) => { m.body.position.y = Math.abs(Math.sin(this.world.time * 2.6 + i * 0.8)) * (i === this.editing && !Net.role ? 0.7 : 0.25); });
    this.fx.update(dt);
    const big = this.mode === 'map' ? 2.8 : 1; for (const g of this.world.stars) g.star.scale.setScalar(lerp(g.star.scale.x, big, 0.1));
    this.updateCamera(real); this.world.render(real, this.cam.target); this.placeLabels();
  }
  // Der Bildschirm bleibt nur im laufenden Spiel und in der Lobby an, sonst darf das Gerät schlafen
  stayAwake() { const on = !!Net.role || this.mode !== 'title' && !this.paused, b = window.LanBridge; if (on !== this.awake && b && b.awake) b.awake(on); this.awake = on; }
  setRate(eco, fast) { this.eco = eco; this.fast = fast; this.useRate(); this.savePrefs(); this.drawMenu(); }
  useRate() { this.world.setEco(this.eco); const b = window.LanBridge; if (b && b.fast) b.fast(this.fast); }
  // Im Browser verrät nur der Takt der Bilder, wie schnell der Bildschirm ist
  measure(t) { const r = this.rate; r.push(t); if (r.length < 40) return; const d = r.slice(1).map((v, i) => v - r[i]).sort((a, b) => a - b); this.rate = null; if (d[d.length >> 1] < 13) { this.quick = true; this.drawMenu(); } }
  tween(d, f) { return new Promise(done => this.tweens.push({ t: 0, d, f, done })); }
  wait(s) { return this.tween(s, () => {}); }
  // Bricht den laufenden Spielablauf ab, wenn inzwischen ein anderes Spiel gestartet wurde
  check(run) { if (run !== this.run) throw Game.STOP; }

  updateCamera(dt) {
    const c = this.cam, asp = this.world.camera.aspect, half = Math.tan(this.world.camera.fov * Math.PI / 360);
    const fit = v => Math.max(v.w / 2 / (half * asp), v.d / 2 / half);
    let tx, ty, tz, dist, pitch, yaw = 0;
    if (this.mode === 'title') {
      yaw = Math.sin(this.world.time * 0.1) * 0.22; tx = -4; ty = asp < 1 ? 0.6 : asp > 1.9 ? -0.6 : 1.6; tz = 15; dist = asp < 1 ? 27 : 17; pitch = 0.24;
    } else if (this.mode === 'map') {
      tx = this.map.x; ty = 1; tz = this.map.z; pitch = 0.98; dist = fit(BOARD.view) / this.map.zoom;
    } else if (this.stage) {   // Siegerehrung
      tx = this.focus.x + (asp > 1.9 ? 4.2 : 0); ty = this.focus.y + (asp < 1 ? 0.6 : asp > 1.9 ? 0.9 : 0.2); tz = this.focus.z; pitch = 0.2; dist = asp < 1 ? 25 : 14.8;
      if (this.players.length > 4) { const w = this.players.length * 1.8 + 1; dist = Math.max(dist, fit({ w: asp > 1.9 ? w * 1.7 : w, d: 0 })); if (asp > 1.9) tx = this.focus.x + w * 0.35; if (asp < 1) { pitch = 0.34; ty -= dist * 0.12; } }
    } else if (this.wide) {
      tx = this.wide.x; ty = 1; tz = this.wide.z; pitch = 0.92; dist = fit(this.wide);
    } else {
      tx = this.focus.x; ty = this.focus.y + 1.2; tz = this.focus.z; pitch = 0.8;
      dist = this.closeUp > 1 ? Math.max(11, fit({ w: this.closeUp, d: 0 })) : (this.closeUp ? 11 : this.choosing ? 21 : 16) * (asp < 1 ? 1.35 : 1);   // Zahl = so breit muss es passen
    }
    const k = 1 - Math.exp(-dt * (this.mode === 'title' ? 1.6 : 4.2));
    this.camMoves = Math.abs(c.target.x - tx) + Math.abs(c.target.y - ty) + Math.abs(c.target.z - tz) + Math.abs(c.dist - dist) > 0.05;
    c.target.lerp(new THREE.Vector3(tx, ty, tz), k);
    c.dist = lerp(c.dist, dist, k); c.pitch = lerp(c.pitch, pitch, k); c.yaw = lerp(c.yaw, yaw, k);
    const cam = this.world.camera, h = Math.cos(c.pitch) * c.dist;
    cam.position.set(c.target.x + Math.sin(c.yaw) * h, c.target.y + Math.sin(c.pitch) * c.dist, c.target.z + Math.cos(c.yaw) * h);
    this.shake = Math.max(0, this.shake - dt * 0.6);
    if (this.shake) cam.position.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(this.shake));
    cam.lookAt(c.target); cam.updateMatrixWorld();
    const f = this.world.scene.fog; f.near = Math.max(70, c.dist * 1.25); f.far = f.near + 130;
    if (c.dist > 45) this.world.shadowArea(BOARD.view.x, BOARD.view.z, 72); else this.world.shadowArea(c.target.x, c.target.z - 6, 40);
  }

  // --- Beschriftungen in der Szene ----------------------------------------------
  label(el, pos, clampIn = false) { $('labels').append(el); const l = { el, pos, clampIn }; this.labels.push(l); return l; }
  unlabel(l) { l.el.remove(); this.labels = this.labels.filter(x => x !== l); }
  placeLabels() {
    const v = new THREE.Vector3(), W = innerWidth, H = innerHeight;
    for (const { el, pos, clampIn } of this.labels) {
      v.copy(typeof pos === 'function' ? pos() : pos).project(this.world.camera);
      let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      if (clampIn) { const w = el.offsetWidth / 2 + 14; x = clamp(x, w, W - w); y = clamp(y, H * 0.26, H - 60); }
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  float(p, text, cls, icon) {
    const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text; if (icon) el.insertAdjacentHTML('beforeend', ICON[icon]);
    const y0 = p.mesh.position.y + 2.6; let k = 0;
    const l = this.label(el, () => new THREE.Vector3(p.mesh.position.x, y0 + k * 1.6, p.mesh.position.z));
    return this.tween(1.1, t => { k = t; el.style.opacity = t < 0.6 ? 1 : (1 - t) / 0.4; }).then(() => this.unlabel(l));
  }

  // --- Menü ---------------------------------------------------------------------
  setupMenu() {
    const pref = store.get(PREF_KEY) || {};
    this.kinds = Array.isArray(pref.kinds) && pref.kinds.length === 4 ? pref.kinds : ['mensch', 'bot', 'bot', 'bot'];
    this.looks = this.cleanLooks(pref.looks);
    this.rounds = [5, 10, 15, 20].includes(pref.rounds) ? pref.rounds : 10;
    this.off = Array.isArray(pref.off) ? pref.off.filter(id => MiniGames.get(id)) : [];   // abgewählte Minispiele
    this.noBonus = Array.isArray(pref.noBonus) ? pref.noBonus.filter(k => BONUS.some(b => b[0] === k)) : [];   // abgewählte Bonussterne
    Sound.setOn(pref.sound !== false); this.eco = !!pref.eco; this.fast = !!pref.fast && !this.eco; const b = window.LanBridge; this.quick = !!(b && b.maxHz && b.maxHz() > 75); this.rate = b && b.maxHz ? null : []; this.useRate();
    this.drawMenu();
  }
  savePrefs(gfx = GFX.level) { store.set(PREF_KEY, { kinds: this.kinds, looks: this.looks, rounds: this.rounds, off: this.off, noBonus: this.noBonus, sound: Sound.on, eco: this.eco, fast: this.fast, gfx }); }
  // Die Welt wird je nach Stufe anders gebaut, darum lädt das Spiel dafür kurz neu
  setGraphics(gfx) { if (gfx === GFX.level) return; this.savePrefs(gfx); GFX.started(); location.reload(); }
  drawMenu() {
    const text = { mensch: 'Spieler', bot: 'Computer', aus: 'Nicht dabei' };
    $('cast').innerHTML = this.looks.map((l, i) => { const c = CHARACTERS[l.char]; return `<button type="button" id="cast-${i}" data-v="${i}" class="pick ${this.kinds[i]}" style="--c:${c.color}"><b>${c.name}</b><span>${text[this.kinds[i]]}</span></button>`; }).join('');
    this.setPreviews(this.looks);
    $('rounds').innerHTML = [5, 10, 15, 20].map(n => `<button type="button" id="rounds-${n}" aria-pressed="${n === this.rounds}">${n}</button>`).join('');
    for (const g of ['normal', 'hoch']) $('gfx-' + g).setAttribute('aria-pressed', g === GFX.level);
    $('eco').setAttribute('aria-pressed', this.eco); $('fast').setAttribute('aria-pressed', this.fast); $('fast').hidden = !this.quick && !this.fast;
    const n = this.kinds.filter(k => k !== 'aus').length;
    $('start').disabled = n < 2; $('start').textContent = n < 2 ? 'Mindestens zwei Figuren' : 'Spiel starten';
    $('resume').hidden = !saves.get(SAVE_KEY);
    $('sound').setAttribute('aria-pressed', Sound.on);
  }
  bindUI() {
    const tap = (id, f) => $(id).addEventListener('click', e => { Sound.start(); Sound.play('tap'); f(e); });

    tap('rounds', e => { const b = e.target.closest('button'); if (!b) return; this.rounds = +b.id.slice(7); this.savePrefs(); this.drawMenu(); });
    for (const g of ['normal', 'hoch']) tap('gfx-' + g, () => this.setGraphics(g));
    tap('eco', () => this.setRate(!this.eco, false)); tap('fast', () => this.setRate(false, !this.fast));
    tap('start', () => this.openMinis('start'));
    tap('resume', () => this.resume());
    tap('sound', () => { Sound.setOn(!Sound.on); this.savePrefs(); $('sound').setAttribute('aria-pressed', Sound.on); });
    tap('mapbtn', () => this.toggleMap());
    tap('menubtn', () => this.pause(true));
    tap('tab-felder', () => this.showHelp('felder')); tap('tab-items', () => this.showHelp('items')); tap('tab-extras', () => this.showHelp('extras')); tap('tab-minis', () => this.showHelp('minis')); tap('helpback', () => this.showHelp(this.helpTab));
    tap('continue', () => this.pause(false));
    tap('quit', () => this.askQuit());
    tap('again', () => this.leaveEnd());
    addEventListener('resize', () => this.world.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.pause(); else if (Sound.ctx) Sound.start(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') this.back(); });

    // Karte verschieben und zoomen
    const pts = new Map(), view = $('view'); let gap = 0;
    view.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
    addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.mode !== 'map') return;
      const s = this.cam.dist * 2 * Math.tan(this.world.camera.fov * Math.PI / 360) / innerHeight / pts.size;
      this.map.x = clamp(this.map.x - dx * s, -30, 66); this.map.z = clamp(this.map.z - dy * s * 1.2, -24, 38);
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(g / gap); gap = g; }
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { pts.delete(e.pointerId); gap = 0; });
    view.addEventListener('wheel', e => { if (this.mode === 'map') this.zoom(e.deltaY < 0 ? 1.12 : 0.89); }, { passive: true });
  }
  zoom(f) { this.map.zoom = clamp(this.map.zoom * f, 1, 5); }
  toggleMap(on = this.mode !== 'map') {
    if (this.mode === 'title') return;
    this.mode = on ? 'map' : 'follow'; Object.assign(this.map, { x: BOARD.view.x, z: BOARD.view.z, zoom: 1 });
    $('mapbtn').setAttribute('aria-pressed', on); $('mapbtn').querySelector('span').textContent = on ? 'Zurück' : 'Karte';
    document.body.classList.toggle('mapmode', on);
  }
  pause(on) { this.paused = on && !Net.role;   // im WLAN läuft das Spiel für die anderen weiter
    if (on) this.showHelp(); $('pause').hidden = !on; }
  // Zurück-Taste (Android). true = im Spiel behandelt, false = App darf schließen
  back() {
    if (!$('update').hidden) { if (!$('updateno').hidden) $('updateno').click(); return true; }
    if (!$('sure').hidden) { $('sure').hidden = true; return true; }
    if (this.mode === 'title') { if (!$('training').hidden) { this.closeMinis(); return true; } if (!$('edit').hidden) { this.closeEdit(); return true; } return this.closeLan(); }
    if (!$('end').hidden) this.leaveEnd();
    else if (!$('pause').hidden && this.helpOpen) this.showHelp(this.helpTab);
    else if (this.mode === 'map') this.toggleMap(false);
    else this.pause($('pause').hidden);
    return true;
  }

  toTitle() { Net.leave(); this.reset(); this.showPanel('main'); this.drawMenu(); }
  reset() {
    this.run++; $('sure').hidden = true; this.closeMini(); this.hideLot(); this.toggleMap(false); this.clearTurnUI(); this.tweens = [];
    this.players.forEach(p => this.world.scene.remove(p.mesh)); this.players = [];
    this.previews.forEach(m => { m.visible = true; }); this.state = null; this.applyExtras();
    this.mode = 'title'; $('end').hidden = $('hud').hidden = true; $('title').hidden = false;
  }
  clearTurnUI() {
    this.props.forEach(m => this.world.scene.remove(m)); this.props = []; this.visit.visible = false; this.setStorm(false);
    this.wide = null; this.shake = 0; this.stage = this.party = false; this.taxi.visible = false; this.fx.clear(); this.world.unmark();
    (this.flying || []).forEach(c => this.fx.freeCoin(c)); this.flying = [];
    this.labels.forEach(l => l.el.remove()); this.labels = []; this.dice.visible = false; this.choosing = this.closeUp = false;
    $('action').replaceChildren(); $('card').hidden = true;
  }

  // --- Spielstart -----------------------------------------------------------------
  newGame() {
    const list = this.kinds.map((k, i) => ({ ...this.looks[i], isBot: k === 'bot', coins: RULES.startCoins, stars: 0, node: 0, double: false, shield: 0, mirror: 0, frozen: 0, items: [], on: k !== 'aus' })).filter(p => p.on);
    this.begin({ players: list, round: 1, turn: 0, order: null, rounds: this.rounds, off: this.offNow(this.off), noBonus: [...this.noBonus], old: MiniGames.history(), stars: this.newStars() });
  }
  newStars(first = pick(BOARD.starSpots.filter(s => BOARD.distance(0, s) >= 8))) { return this.fillStars([first]); }
  // Fehlende Sterne ergänzen, auch bei Spielständen aus der Zeit mit zwei Sternen. taken: Felder, auf denen Figuren stehen
  fillStars(stars, taken = []) { const s = [...stars]; while (s.length < STARS) s.push(this.starSpot(BOARD.starSpots.filter(id => !s.includes(id) && !taken.includes(id)), s, 0)); return s; }
  // Zufälliger Platz weit weg von den anderen Sternen und nicht direkt vor der Nase: from ist der Start oder der Ort, an dem gerade gekauft wurde
  starSpot(list, others, from) {
    const far = new Map(list.map(id => [id, Math.min(...others.map(o => BOARD.gap(id, o)), BOARD.distance(from, id) + STAR_GAP - STAR_NEXT)])), best = Math.min(STAR_GAP, Math.max(...far.values()));
    return pick(list.filter(id => far.get(id) >= best));
  }
  starDistance(from) { return Math.min(...this.state.stars.map(s => BOARD.distance(from, s))); }
  resume() { const s = saves.get(SAVE_KEY); if (s) this.begin(s); }
  begin(s) {
    this.reset(); const run = this.run; this.turnNo = 1; $('emobtn').hidden = !Net.role; $('emotes').hidden = true;
    this.previews.forEach(m => { m.visible = false; });
    this.state = { round: s.round, turn: s.turn, rounds: s.rounds, stars: this.fillStars(s.stars || this.newStars(s.star), s.players.map(p => p.node)), snowman: s.snowman ?? EXTRA.frostStart, ice: s.ice || { wear: 0, closed: 0 }, traps: s.traps || [], tolls: s.tolls || [], finale: !!s.finale, mini: [...(s.mini || [])], off: s.off || [], noBonus: s.noBonus || [], old: s.old || [] };
    this.players = s.players.map((p, index) => {
      const c = CHARACTERS[p.char], hat = HATS[p.hat] ? p.hat : defaultHat(p.char), mesh = makeCharacter(c.id, c.color, hat); this.world.scene.add(mesh);
      return { index, char: p.char, hat, stats: { ...newStats(), ...p.stats }, name: p.name || c.name, id: p.id, local: Net.role ? p.id === Net.id : !p.isBot, away: !!p.away, character: c.id, color: c.color, isBot: p.isBot, coins: p.coins, stars: p.stars, node: p.node, double: p.double, shield: p.shield || 0, mirror: p.mirror || 0, frozen: p.frozen || 0, items: (p.items || []).map(id => (ITEMS[id] ? id : 'doppel')), mesh };   // alte Spielstände: Den Wunschwürfel gibt es nicht mehr
    });
    // order: Zugreihenfolge als Figuren-Nummern, null = wird noch ausgewürfelt (alte Spielstände kennen sie nicht)
    this.state.order = s.order === undefined ? this.players.map(p => p.index) : s.order;
    this.arrange(null, true); this.applyExtras(); this.state.stars.forEach((id, i) => this.world.placeStar(i, id));
    $('title').hidden = true; $('hud').hidden = false; this.mode = 'follow'; this.drawHud();
    this.loop(run).catch(e => { if (e !== Game.STOP) throw e; });
  }
  save() {
    saves.set(SAVE_KEY, { ...this.state, players: this.players.map(p => ({ char: p.char, hat: p.hat, isBot: p.isBot, ...this.pack(p) })) });
  }

  // Was sich an einer Figur und auf der Karte im Lauf des Spiels ändert
  pack(p) { return { coins: p.coins, stars: p.stars, node: p.node, double: p.double, shield: p.shield, mirror: p.mirror, frozen: p.frozen, items: [...p.items], stats: { ...p.stats } }; }
  packMap() { const s = this.state; return JSON.parse(JSON.stringify({ stars: s.stars, snowman: s.snowman, ice: s.ice, traps: s.traps, tolls: s.tolls, finale: s.finale, mini: s.mini, old: s.old })); }

  drawHud(changed) {
    const rank = p => 1 + this.players.filter(q => q.stars > p.stars || (q.stars === p.stars && q.coins > p.coins)).length;
    const order = this.state.order;
    const many = this.players.length > 4; $('players').classList.toggle('viele', many); $('players').hidden = many && (!this.state.order || !!this.stage);   // stehen alle in einer Reihe, würde die Liste einige verdecken
    $('players').innerHTML = (order ? order.map(i => this.players[i]) : this.players).map((p, i) => `<li class="${order && i === this.state.turn ? 'now' : ''}${p.away ? ' away' : ''}" style="--c:${p.color}"><i>${rank(p)}</i><img src="${this.portrait(p)}" alt=""><b>${esc(p.name)}</b><span>${ICON.star}${p.stars}</span><span class="${p === changed ? 'pop' : ''}">${ICON.coin}${p.coins}</span><span class="bag">${BAG}${p.items.length}</span>${p.shield ? `<span class="guard" title="Schild aktiv">${ITEMS.schild.svg}<em>${p.shield}</em></span>` : ''}${p.mirror ? `<span class="guard" title="Spiegel aktiv">${ITEMS.spiegel.svg}<em>${p.mirror}</em></span>` : ''}${p.frozen ? `<span class="guard" title="Eingefroren">${ITEMS.eisblock.svg}</span>` : ''}</li>`).join('') + this.inventory();
    $('round').textContent = `${this.state.finale ? 'Finale: ' : ''}Runde ${Math.min(this.state.round, this.state.rounds)} von ${this.state.rounds}`;
  }

  // Eigene Items: im WLAN die der eigenen Figur, sonst die des Menschen am Zug
  inventory() {
    const now = this.state.order && this.players[this.state.order[this.state.turn]], me = Net.role ? this.players.find(p => p.local) : now && !now.isBot ? now : this.players.find(p => !p.isBot);
    return me ? `<li class="inv" style="--c:${me.color}">${Array.from({ length: MAX_ITEMS }, (_, i) => `<span>${me.items[i] ? ITEMS[me.items[i]].svg : ''}</span>`).join('')}</li>` : '';
  }

  // Mehrere Figuren auf einem Feld nebeneinander stellen
  spot(p, node = p.node) {
    const n = BOARD.nodes[node], mates = this.players.filter(q => q.node === node), i = mates.indexOf(p);
    if (mates.length < 2) return new THREE.Vector3(n.x, n.top, n.z);
    const a = i / mates.length * Math.PI * 2 + 0.6, r = Math.max(0, mates.length - 4) * 0.12;
    return new THREE.Vector3(n.x + Math.cos(a) * (0.78 + r), n.top, n.z + Math.sin(a) * (0.72 + r));
  }
  arrange(skip, instant) {
    return Promise.all(this.players.filter(p => p !== skip).map(p => {
      const a = p.mesh.position.clone(), b = this.spot(p);
      if (instant) { p.mesh.position.copy(b); return null; }
      return a.distanceTo(b) < 0.02 ? null : this.tween(0.25, t => p.mesh.position.lerpVectors(a, b, t));
    }));
  }

  // --- Ablauf -----------------------------------------------------------------------
  async loop(run) {
    const s = this.state;
    if (!s.order) {
      await this.sync(run); this.check(run);
      if (!s.order) { await this.rollOrder(run); this.check(run); this.turnNo++; }   // sonst: mitten im Spiel zurückgekommen
    }
    while (s.round <= s.rounds) {
      if (s.turn === 0 && !s.finale && s.round === s.rounds - EXTRA.finaleRounds + 1) { await this.startFinale(run); this.check(run); }
      while (s.turn < this.players.length) {
        await this.sync(run); this.check(run); this.drawHud();
        await this.turn(this.players[s.order[s.turn]], run); this.check(run);
        s.turn++; this.turnNo++;
      }
      s.turn = -1; this.drawHud();
      await this.roundEnd(run); this.check(run);
      s.turn = 0; s.round++;
    }
    await this.ceremony(run); this.check(run); this.finish();
  }

  // Zugbeginn: allein speichern, als Host den Stand verteilen, als Mitspieler übernehmen
  async sync(run) {
    const s = this.state; this.step = 0;
    if (!Net.role) return this.save();
    if (Net.role === 'host') {
      Net.publishTurn({ no: this.turnNo, round: s.round, turn: s.turn, order: s.order, map: this.packMap(), rng: Rng.s, players: this.players.map(p => this.pack(p)) });
      this.rememberHost(); return;
    }
    const snap = await Net.nextTurn(this.turnNo); this.check(run);
    const mine = JSON.stringify([this.packMap(), this.players.map(p => this.pack(p))]), real = JSON.stringify([snap.map, snap.players]);
    this.turnNo = snap.no; s.round = snap.round; s.turn = snap.turn; s.order = snap.order; Rng.s = snap.rng;
    if (mine === real) return;
    this.fixes++; Object.assign(s, JSON.parse(JSON.stringify(snap.map))); snap.players.forEach((p, i) => Object.assign(this.players[i], p, { items: [...p.items], stats: { ...p.stats } }));
    this.arrange(null, true); this.applyExtras(); s.stars.forEach((id, i) => this.world.placeStar(i, id));
  }

  // Entscheidung eines Menschen: ui() fragt an diesem Gerät, auto() entscheidet für Computer und Abwesende
  async decide(p, ui, auto, options, run) {
    if (p.isBot) return auto();
    if (!Net.role) return ui();
    const k = this.turnNo + ':' + ++this.step, saved = () => { const s = Rng.s, v = auto(); Rng.s = s; return v; };
    const answer = Net.expect(k, Net.players[p.index], options, saved);
    if (p.local) { Sound.play('event'); ui().then(v => Net.input(k, v)); } else this.note(`${p.name} ist am Zug`);
    const v = await answer; this.check(run); $('action').replaceChildren(); return v;
  }

  // Vor der ersten Runde: alle würfeln, die höchste Zahl beginnt. Bei Gleichstand würfeln nur die Betroffenen erneut.
  async rollOrder(run) {
    this.drawHud(); const n = BOARD.nodes[0], all = this.players, tags = [];
    this.focus = new THREE.Vector3(n.x, n.top, n.z + 0.4); this.closeUp = all.length > 4 ? all.length * 1.75 + 1.6 : this.world.camera.aspect >= 1;
    await Promise.all(all.map((p, i) => {   // nebeneinander aufstellen
      const a = p.mesh.position.clone(), x = n.x + (i - (all.length - 1) / 2) * (all.length > 4 ? 1.75 : 1.9), b = new THREE.Vector3(x, Math.max(heightAt(x, n.z + 0.4), n.top) + 0.02, n.z + 0.4);
      this.turnTo(p, 0); return this.tween(0.5, t => { p.mesh.position.lerpVectors(a, b, t); p.mesh.position.y += Math.sin(t * Math.PI); });
    })); this.check(run);
    this.showCard('Wer fängt an?', 'Alle würfeln. Die höchste Zahl beginnt.'); await this.wait(1.9); this.check(run); $('card').hidden = true;
    // Jede Figur hat einen eigenen Würfel, alle dürfen gleichzeitig werfen
    const dice = all.map(() => { const d = makeDice(); d.scale.setScalar(0.85); d.rotation.set(Math.random() * 6, Math.random() * 6, 0); return this.prop(d); });
    const rolls = all.map(() => []), key = i => rolls[i].join(), tag = (i, text) => {
      if (!tags[i]) { const el = document.createElement('div'); el.className = 'steps'; tags[i] = this.label(el, () => all[i].mesh.position.clone().add(new THREE.Vector3(0, 2.9, 0))); }
      tags[i].el.textContent = text;
    };
    let open = all.map(p => p.index);
    while (open.length) {
      // Zahlen stehen vorher fest, damit es egal ist, wer zuerst drückt
      const values = open.map(() => 1 + Math.floor(Rng.next() * 6)), pressed = this.pressAll(open.map(i => all[i]), run);
      await Promise.all(open.map(async (i, n) => {
        const p = all[i], d = dice[i]; if (tags[i]) tag(i, ''); let on = true; d.visible = true; this.spinDie(d, p, () => on, run);
        await pressed[n]; if (run !== this.run) return; Sound.play('roll');
        await this.tween(0.35, t => { p.mesh.body.position.y = Math.sin(t * Math.PI) * 1.15; }); on = false;
        await this.landDie(d, values[n], 0.85); if (run !== this.run) return;
        d.visible = false; rolls[i].push(values[n]); tag(i, values[n]);
      })); this.check(run); $('action').replaceChildren(); await this.wait(0.8); this.check(run);
      open = open.filter(i => open.some(k => k !== i && key(k) === key(i)));
      if (open.length) { this.showCard('Gleichstand!', `${open.map(i => all[i].name).join(', ')} würfeln noch einmal.`); await this.wait(2); this.check(run); $('card').hidden = true; }
    }
    const order = all.map(p => p.index).sort((a, b) => { const k = rolls[a].findIndex((v, i) => v !== rolls[b][i]); return rolls[b][k] - rolls[a][k]; });
    this.state.order = order; order.forEach((i, place) => tag(i, `${place + 1}.`)); if (all.length < 5) this.drawHud(); Sound.play('star');
    this.showCard(`${all[order[0]].name} beginnt!`, `Danach: ${order.slice(1).map(i => all[i].name).join(', ')}`);
    await this.wait(2.8); this.check(run); $('card').hidden = true; tags.forEach(l => this.unlabel(l)); dice.forEach(d => this.unprop(d)); this.closeUp = false; this.drawHud(); await this.arrange(null);
  }

  // Alle genannten Figuren dürfen gleichzeitig drücken. Liefert je Figur ein Versprechen
  pressAll(list, run) {
    const mine = new Map(); let open = list.length;
    const draw = () => {
      if (run !== this.run) return;
      if (!mine.size) { if (open) this.note('Warte auf die anderen'); else $('action').replaceChildren(); return; }
      $('action').replaceChildren(...[...mine].map(([p, press]) => {
        const b = this.button(Net.role || mine.size === 1 && list.filter(q => !q.isBot).length === 1 ? 'Würfeln!' : `${p.name}: würfeln!`, 'roll'); b.style.background = p.color;
        b.onclick = () => { Sound.start(); mine.delete(p); draw(); press(); }; return b;
      }));
    };
    const all = list.map(p => {
      let wait;
      if (p.isBot) wait = this.wait(0.5 + Math.random() * 1.6);
      else if (!Net.role) wait = new Promise(done => mine.set(p, done));
      else { const k = this.turnNo + ':' + ++this.step; wait = Net.expect(k, Net.players[p.index], [1], () => 1); if (p.local) mine.set(p, () => Net.input(k, 1)); }
      return wait.then(() => { open--; mine.delete(p); draw(); });
    });
    draw(); return all;
  }

  async roundEnd(run) {
    const g = MiniGames.choose(this.players.length, this.state.mini, this.state.off, this.state.old);
    if (g) {   // null = alle passenden abgewählt
      MiniGames.remember(g.id);
      const coins = await this.playMini(g, run); this.check(run);
      this.wide = this.viewOf(this.players); await this.wait(0.9); this.check(run);
      await Promise.all(this.players.map((p, i) => this.coins(p, coins[i]))); this.check(run); await this.wait(0.4); this.check(run); this.wide = null;
    }
    if (this.state.round < this.state.rounds) { await this.freezeLake(run); this.check(run); await this.walkFrost(run); this.check(run); }
  }

  async turn(p, run) {
    this.toggleMap(false); this.follow(p); this.turnTo(p, 0, 0.3);
    await this.wait(0.55); this.check(run); await this.ageShield(p); this.check(run);
    let count = p.double ? 2 : 1, first = null, use = {}, item = p.isBot ? this.botItem(p) : null, steps = 0; p.double = false;
    if (!item) { first = await this.roll(p, run, { left: count, usable: p.isBot ? [] : this.usable(p) }); this.check(run); }
    if (typeof first === 'string') { item = first; first = null; }
    if (item) { use = await this.useItem(p, item, run); this.check(run); if (use.double) count = 2; }
    for (let i = 0; i < count; i++) { steps += i === 0 && first ? first : await this.roll(p, run, { left: count - i, before: steps }); this.check(run); }
    await this.thaw(p, run); await this.move(p, steps, run); this.check(run); await this.springTrap(p, run); this.check(run);
    await this.land(p, run); this.check(run);
    await this.wait(0.5); this.check(run);
  }
  follow(p) { this.focus = p.mesh.position; }
  turnTo(p, angle, d = 0.15) {
    const a = p.mesh.rotation.y; let diff = (angle - a) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2; if (diff < -Math.PI) diff += Math.PI * 2;
    return this.tween(d, t => { p.mesh.rotation.y = a + diff * t; });
  }

  button(text, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'big ' + cls; b.textContent = text; return b; }
  // Zeigt Knöpfe unten an und wartet auf einen Klick
  ask(options) {
    return new Promise(done => $('action').replaceChildren(...options.map(([text, value, cls]) => {
      const b = this.button(text, cls); b.onclick = () => { Sound.start(); Sound.play('tap'); $('action').replaceChildren(); done(value); }; return b;
    })));
  }
  note(text) { const n = document.createElement('p'); n.className = 'note'; n.textContent = text; $('action').replaceChildren(n); }

  // Lässt einen Würfel über der Figur kreisen, solange on() gilt.
  // Drehung nach Zeit statt pro Bild, damit sie auf 60- und 120-Hz-Displays gleich schnell ist
  async spinDie(d, p, on, run) {
    let last = this.world.time; const m = p.mesh.position; d.position.set(m.x, m.y + 3.5, m.z);
    while (on() && run === this.run) await this.tween(0.5, () => { if (!on()) return; const dt = this.world.time - last; last = this.world.time; d.position.set(m.x, m.y + 3.5 + Math.sin(last * 3) * 0.12, m.z); d.rotation.x += dt * 5; d.rotation.y += dt * 7.5; });
  }
  // Hochspringen und sanft auf die Zahl drehen
  async landDie(d, value, size = 1) {
    const from = d.quaternion.clone(), y = d.position.y, face = new THREE.Quaternion().setFromEuler(new THREE.Euler(...DICE_ROT[value])), to = new THREE.Quaternion();
    Sound.play('dice');
    await this.tween(0.85, t => {
      const e = t * t * (3 - 2 * t); to.copy(this.world.camera.quaternion).multiply(face); d.quaternion.copy(from).slerp(to, e);
      d.position.y = y + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.9; d.scale.setScalar(size * (1 + Math.sin(t * Math.PI) * 0.22));
    });
    await this.tween(0.75, () => { d.quaternion.copy(this.world.camera.quaternion).multiply(face); });
  }

  // Liefert die Zahl oder, wenn stattdessen ein Item gewählt wurde, dessen Namen
  async roll(p, run, { left = 1, before = 0, usable = [] }) {
    const d = this.dice; let spinning = true, choice = 1; d.visible = true;
    this.spinDie(d, p, () => spinning, run);
    if (p.isBot) { this.note(`${p.name} würfelt`); await this.wait(0.9); }
    else choice = await this.decide(p, () => this.askRoll(p, left > 1 ? 'Doppelwürfel werfen' : Net.role ? 'Du bist dran: würfeln!' : `${p.name}, würfeln!`, usable), () => 1, [1, ...usable], run);
    this.check(run); if (choice !== 1) { spinning = false; d.visible = false; return choice; }
    this.toggleMap(false); Sound.play('roll');
    await this.tween(0.35, t => { p.mesh.body.position.y = Math.sin(t * Math.PI) * 1.15; }); this.check(run);
    spinning = false;
    const value = 1 + Math.floor(Rng.next() * (p.frozen ? SPECIAL.ice : 6)); $('action').replaceChildren();
    await this.landDie(d, value); this.check(run);
    d.visible = false; d.scale.setScalar(1);
    if (left > 1 || before) this.float(p, String(before + value), 'num');
    return value;
  }

  async move(p, steps, run) {
    const el = document.createElement('div'); el.className = 'steps'; el.textContent = steps;
    const l = this.label(el, () => p.mesh.position.clone().add(new THREE.Vector3(0, 3.1, 0)));
    while (steps > 0) {
      const from = p.node, open = BOARD.open(from); let next = open[0];
      if (open.length > 1) { next = await this.chooseWay(p, run, steps); this.check(run); }   // Restschritte bleiben über der Figur sichtbar
      await this.hop(p, next); this.check(run);
      steps--; p.stats.steps++; el.textContent = steps || '';
      if (this.state.tolls.some(t => t.node === next && t.by !== p.index)) { el.hidden = true; await this.payToll(p, run); this.check(run); el.hidden = false; }
      if (this.state.stars.includes(next)) { el.hidden = true; await this.offerStar(p, run); this.check(run); el.hidden = false; }
      if (BOARD.nodes[next].type === 'h') { el.hidden = true; await this.shop(p, run); this.check(run); el.hidden = false; }
      if (this.state.snowman === next) { el.hidden = true; await this.meetFrost(p, run); this.check(run); el.hidden = false; }
      if (next === BOARD.shore && BOARD.ice.includes(from)) { el.hidden = true; await this.crossIce(p, run); this.check(run); el.hidden = false; }
      if (BOARD.caves[next] !== undefined && p.items.includes('schluessel')) { el.hidden = true; await this.cave(p, run); this.check(run); el.hidden = false; }
    }
    this.unlabel(l);
  }
  async hop(p, next) {
    const from = p.mesh.position.clone(), old = p.node; p.node = next;
    const n = BOARD.nodes[next], to = new THREE.Vector3(n.x, n.top, n.z);
    this.turnTo(p, Math.atan2(to.x - from.x, to.z - from.z)); Sound.play('hop');
    if (this.players.some(q => q !== p && q.node === old)) this.arrange(p);
    await this.tween(0.36, t => { p.mesh.position.lerpVectors(from, to, t); p.mesh.position.y += Math.sin(t * Math.PI) * 1.2; });
    await this.wait(0.05);
  }
  async slide(p, path, settle = true) {
    Sound.play('slide');
    for (const id of path) {
      const from = p.mesh.position.clone(), n = BOARD.nodes[id], to = new THREE.Vector3(n.x, n.top, n.z); p.node = id;
      const a = p.mesh.rotation.y; await this.tween(0.24, t => { p.mesh.position.lerpVectors(from, to, t); p.mesh.rotation.y = a + t * Math.PI * 2; });
      this.fx.burst(p.mesh.position, 7, { color: 0xd6efff, speed: 3.5, size: 0.16, life: 0.6 });
    }
    if (settle) await this.arrange(null);
  }

  async chooseWay(p, run, steps) {
    const open = BOARD.open(p.node), ways = open.map(id => ({ id, d: this.starDistance(id) + 1 }));
    const auto = () => (p.coins >= this.starPrice() - 6 ? ways.reduce((a, b) => (b.d < a.d ? b : a)).id : pick(ways).id);
    if (p.isBot) {
      this.note(`${p.name} überlegt`); await this.wait(0.7); this.check(run); $('action').replaceChildren();
      return auto();
    }
    this.choosing = true; this.ways = [];
    const ask = () => new Promise(done => {
      this.note(`Noch ${steps} ${steps === 1 ? 'Schritt' : 'Schritte'}: Welchen Weg nimmst du?`);
      this.ways = ways.map(w => {
        const b = this.button('', 'way'), s = document.createElement('small');
        b.append(BOARD.signs[w.id], s); s.textContent = `Stern in ${w.d} ${w.d === 1 ? 'Feld' : 'Feldern'}`;
        b.onclick = () => { Sound.play('tap'); done(w.id); };
        const far = BOARD.nodes[BOARD.nodes[w.id].next[0]];
        return this.label(b, new THREE.Vector3(far.x, far.top + 1.2, far.z), true);
      });
    });
    const id = await this.decide(p, ask, auto, open, run);
    this.check(run); this.ways.forEach(l => this.unlabel(l)); this.choosing = false; $('action').replaceChildren(); this.toggleMap(false);
    return id;
  }

  async offerStar(p, run) {
    const price = this.starPrice();
    if (p.coins < price) { await this.card('Der Stern!', `${p.name} braucht ${price} Münzen und hat erst ${p.coins}.`, p, run); return; }
    if (!p.isBot) {
      this.note(''); $('action').replaceChildren();
      this.showCard('Der Stern!', p.local ? `Für ${price} Münzen gehört er dir.` : `Kauft ${p.name} den Stern?`, 'star');
      const yes = await this.decide(p, () => this.ask([['Stern kaufen', true, 'gold'], ['Weitergehen', false, 'quiet']]), () => true, [true, false], run); this.check(run); $('card').hidden = true;
      if (!yes) return;
    }
    p.coins -= price; p.stars++; this.drawHud(); Sound.play('star'); this.closeUp = true;
    const which = this.state.stars.indexOf(p.node), g = this.world.stars[which], y = g.position.y;
    await Promise.all([this.turnTo(p, 0), this.tween(1.3, t => { p.mesh.body.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.9; g.position.y = y + t * t * 9; g.scale.setScalar(1 - t * 0.7); }), this.float(p, '+1 Stern', 'good')]);
    this.check(run); this.closeUp = false; await this.moveStar(which, run); this.check(run); this.follow(p); await this.wait(0.8);
  }
  async moveStar(i, run, fly) {
    const s = this.state.stars, g = this.world.stars[i], from = g.position.clone();
    s[i] = this.starSpot(BOARD.starSpots.filter(id => !s.includes(id) && !BOARD.blocked.has(id) && !this.players.some(p => p.node === id)), s.filter((_, k) => k !== i), s[i]);
    const n = BOARD.nodes[s[i]];
    if (fly) await this.shootStar(g, from, n, run);
    this.world.placeStar(i, n.id); this.focus = new THREE.Vector3(n.x, n.top, n.z);
    if (!fly) g.scale.setScalar(0.01);
    await this.wait(0.7); this.check(run); Sound.play('event'); this.note('Der Stern leuchtet jetzt hier.');
    if (!fly) await this.tween(0.5, t => g.scale.setScalar(Math.max(0.01, t)));
    this.fx.burst(new THREE.Vector3(n.x, n.top + 2.5, n.z), 18, { color: 0xffc62e, speed: 5, size: 0.14 });
    await this.wait(1.1); this.check(run); $('action').replaceChildren();
  }

  // Münzen fliegen sichtbar zur Figur (oder von ihr weg), der Zähler läuft mit
  async coins(p, n) {
    const real = Math.max(-p.coins, n), count = Math.min(Math.abs(real), 10), run = this.run, home = p.mesh.position;
    if (!real) { Sound.play('bad'); return this.float(p, 'Keine Münzen', 'bad'); }
    const coins = Array.from({ length: count }, () => this.fx.coin()); this.flying = [...(this.flying || []), ...coins];
    const drop = c => { this.fx.freeCoin(c); this.flying = this.flying.filter(x => x !== c); };
    const smoothStep = t => t * t * (3 - 2 * t);
    if (real > 0) {
      const goal = p.coins + real, start = p.coins, R = 1.35;
      // 1. Münzen springen aus dem Feld und kreisen, 2. nacheinander in die Figur
      await Promise.all(coins.map(async (c, i) => {
        const a0 = i / count * Math.PI * 2; c.visible = false; await this.wait(i * 0.05); if (run !== this.run) return; c.visible = true;
        const place = (t, r, y) => { const a = a0 + t * 2.6; c.position.set(home.x + Math.cos(a) * r, home.y + y, home.z + Math.sin(a) * r); };
        let spin = i;
        await this.tween(0.6, t => { const e = 1 - (1 - t) ** 3; place(t, R * e, 0.2 + e * 2.1 + Math.sin(t * Math.PI) * 0.6); c.scale.setScalar(0.4 + 0.8 * Math.min(1, t * 2)); c.rotation.y = spin + t * 5; });
        const wait = 0.12 + i * 0.05, len = wait + 0.32; spin += 5;
        await this.tween(len, t => { const s = Math.max(0, (t * len - wait) / 0.32), k = s * s; place(1 + t * len / 0.6 * 0.6, R * (1 - k), 2.3 - k * 1.3 + Math.sin(s * Math.PI) * 0.5); c.scale.setScalar(1.2 - k * 0.8); c.rotation.y = spin + t * len * 7; });
        drop(c); if (run !== this.run) return;
        p.coins = i === count - 1 ? goal : Math.min(goal, start + Math.round(real * (i + 1) / count));
        Sound.play('coin', i); this.drawHud(p); this.fx.burst(new THREE.Vector3(home.x, home.y + 1.1, home.z), 3, { color: 0xffd552, speed: 3.4, size: 0.1, life: 0.5 });
      }));
      this.check(run); p.coins = goal; this.drawHud(p);
      this.fx.burst(new THREE.Vector3(home.x, home.y + 1.4, home.z), 14, { color: 0xffc62e, speed: 5, size: 0.12, life: 0.7 });
      this.tween(0.45, t => { p.mesh.body.position.y = Math.sin(t * Math.PI) * 0.8; p.mesh.body.rotation.y = smoothStep(t) * Math.PI * 2; });
      return this.float(p, '+' + real, 'good', 'coin');
    }
    p.coins += real; this.drawHud(p); Sound.play('bad');
    coins.forEach((c, i) => {   // Münzen purzeln heraus und verschwinden im Schnee
      const a = i / count * Math.PI * 2 + 0.4, x = home.x, y = home.y, z = home.z, r = 1.7 + (i % 3) * 0.35;
      this.tween(0.95, t => { c.position.set(x + Math.cos(a) * r * t, y + 1.2 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.5 - t * 1.1, z + Math.sin(a) * r * t); c.rotation.set(t * 7, t * 5, 0); c.scale.setScalar(t > 0.8 ? (1 - t) * 5 : 1); }).then(() => drop(c));
    });
    this.tween(0.5, t => { p.mesh.body.rotation.z = Math.sin(t * Math.PI * 4) * 0.22 * (1 - t); });
    return this.float(p, '\u2212' + -real, 'bad', 'coin');
  }

  // --- Gefahren und Reisen ---------------------------------------------------------
  async avalanche(p, run) {
    const zone = BOARD.avalanches.find(z => z.triggers.includes(p.node)); Sound.play('event');
    await this.card('Lawine!', `Alle auf den markierten Feldern verlieren ${RULES.hit} Münzen und rutschen zwei Felder zurück.`, p, run);
    this.toggleMap(false); this.wide = zone.view; this.world.mark(zone.nodes); this.note('Achtung, Lawine!'); await this.wait(1.5); this.check(run);
    Sound.play('rumble'); this.shake = 1.6;
    const v = zone.view;
    for (let i = 0; i < 130; i++) {
      const x0 = v.x + (Math.random() - 0.5) * v.w * 0.75, x1 = x0 + (Math.random() - 0.5) * 7, size = 0.35 + Math.random() * 0.85, z1 = v.z + 5 + Math.random() * 3, bump = Math.random() * 6;
      this.fx.add({ delay: Math.random() * 1.1, life: 1.7 + Math.random() * 0.5, size, color: i % 4 ? 0xffffff : 0xd3e4ff, path: (u, pos) => {
        const e = u * u * 0.6 + u * 0.4, x = lerp(x0, x1, e), z = lerp(-26, z1, e); pos.set(x, Math.max(heightAt(x, z), LAKE.y) + size * 0.7 + Math.abs(Math.sin(u * 11 + bump)) * 0.9, z);
      } });
    }
    await this.wait(1.5); this.check(run);
    const hit = this.players.filter(q => zone.nodes.includes(q.node));
    await Promise.all(hit.map(q => { const a = BOARD.previous(q.node); return this.slide(q, [a, BOARD.previous(a)], false); })); this.check(run);
    this.world.unmark(); await this.arrange(null); await Promise.all(hit.map(q => this.hurt(q, RULES.hit))); this.check(run);
    $('action').replaceChildren(); this.wide = null; this.follow(p); await this.wait(0.7);
  }

  async cannon(p, run) {
    Sound.play('event');
    await this.card('Schneekanone!', `Fünf Felder werden beschossen. Wer getroffen wird, verliert ${RULES.hit} Münzen.`, p, run);
    // Ein Schuss zielt immer auf den Bestplatzierten unter den anderen, der Rest ist Zufall
    const others = this.players.filter(q => q !== p), best = others.reduce((a, b) => (b.stars > a.stars || (b.stars === a.stars && b.coins > a.coins) ? b : a)), targets = [best.node];
    while (targets.length < 5) { const id = Rng.next() < 0.35 ? pick(others).node : pick(BOARD.nodes).id; if (!targets.includes(id) && id !== p.node) targets.push(id); else if (Rng.next() < 0.2) { const free = pick(BOARD.nodes.filter(n => n.id !== p.node && !targets.includes(n.id))).id; targets.push(free); } }
    this.toggleMap(false); this.wide = BOARD.view; this.world.mark(targets); this.note('Die Kanone lädt'); await this.wait(1.7); this.check(run);
    const c = BOARD.cannon, from = new THREE.Vector3(c.x - 0.8, heightAt(c.x, c.z) + 2.2, c.z + 0.9), hits = [];
    await Promise.all(targets.map(async (id, i) => {
      await this.wait(i * 0.4); if (run !== this.run) return;
      const n = BOARD.nodes[id], to = new THREE.Vector3(n.x, n.top + 0.5, n.z), high = 9 + from.distanceTo(to) * 0.16;
      Sound.play('boom'); this.shake = 0.35; this.fx.burst(from, 8, { speed: 5, size: 0.4 });
      this.fx.add({ life: 1.3, size: 1.25, path: (u, pos) => { pos.lerpVectors(from, to, u); pos.y += Math.sin(u * Math.PI) * high; } });
      await this.wait(1.25); if (run !== this.run) return;
      Sound.play('splat'); this.shake = 0.5; this.fx.burst(to, 22, { speed: 7, size: 0.5, life: 0.9 });
      await Promise.all(this.players.filter(q => q.node === id).map(q => { hits.push(q.name); return this.hurt(q, RULES.hit); }));
    })); this.check(run);
    this.world.unmark(); this.note(hits.length ? `Getroffen: ${hits.join(', ')}` : 'Alle daneben!'); await this.wait(1.2); this.check(run);
    $('action').replaceChildren(); this.wide = null; this.follow(p); await this.wait(0.6);
  }

  async rideTaxi(p, run) {
    Sound.play('event');
    const stops = Object.keys(BOARD.stations).map(Number).filter(id => id !== p.node); let to = null;
    const auto = () => {
      const best = stops.reduce((a, b) => (this.starDistance(b) < this.starDistance(a) ? b : a));
      return (p.coins < 14 ? Rng.next() < 0.5 : this.starDistance(best) < this.starDistance(p.node)) ? best : null;
    };
    if (p.isBot) {
      to = auto();
      await this.card('Schlittentaxi', to === null ? `${p.name} bleibt lieber hier.` : `${p.name} fliegt zur Haltestelle ${BOARD.stations[to]}.`, p, run);
    } else {
      this.showCard('Schlittentaxi', p.local ? 'Kostenlos zu einer anderen Haltestelle fliegen?' : `Wohin fliegt ${p.name}?`);
      to = await this.decide(p, () => this.ask([...stops.map(id => [`${BOARD.stations[id]} (Stern: ${this.starDistance(id)})`, id]), ['Hierbleiben', null, 'quiet']]), auto, [...stops, null], run);
      this.check(run); $('card').hidden = true;
    }
    if (to !== null) await this.flyTo(p, to, run);
  }
  async flyTo(p, to, run) {
    this.toggleMap(false); p.node = to;
    const a = p.mesh.position.clone(), b = this.spot(p), dir = Math.atan2(b.x - a.x, b.z - a.z), s = this.taxi;
    await this.turnTo(p, dir); this.check(run); Sound.play('star'); s.visible = true; s.rotation.set(0, dir, 0);
    await this.tween(3.2, t => {
      const e = t * t * (3 - 2 * t); p.mesh.position.lerpVectors(a, b, e); p.mesh.position.y += Math.sin(t * Math.PI) * 11 + 0.5 * Math.min(1, t * 9, (1 - t) * 9);
      s.position.copy(p.mesh.position); s.position.y -= 0.45; s.rotation.x = -Math.cos(t * Math.PI) * 0.3;
    }); this.check(run);
    s.visible = false; this.fx.burst(p.mesh.position, 14, { speed: 4, size: 0.25 }); await this.arrange(null);
  }
  showCard(title, text, icon) {
    $('card').innerHTML = icon ? ICON[icon] : ''; const h = document.createElement('h2'), t = document.createElement('p');
    h.textContent = title; t.textContent = text; $('card').append(h, t); $('card').hidden = false;
  }
  async card(title, text, p, run, icon) {
    this.showCard(title, text, icon);
    if (p && !p.isBot && !Net.role) await this.ask([['Weiter', 1]]); else await this.wait(Net.role ? 2.6 : 1.9);
    this.check(run); $('card').hidden = true;
  }

  async land(p, run) {
    this.arrange(null);
    const type = BOARD.nodes[p.node].type;
    if (type === 'b' || type === 's') return this.coins(p, this.fieldCoins(RULES.blue));
    if (type === 'r') return this.lose(p, this.fieldCoins(RULES.red));
    if (type === 'g') return this.gift(p, run);
    if (type === 'l') return this.avalanche(p, run);
    if (type === 'k') return this.cannon(p, run);
    if (type === 't') return this.rideTaxi(p, run);
    if (type === 'i') return this.itemField(p, run);
    if (type === 'h') return this.wait(0.2);
    return this.event(p, run);
  }

  finish() {
    if (Net.role) { Net.phase = 'over'; this.dropBack(); } else saves.del(SAVE_KEY);
    $('again').textContent = Net.role ? 'Zurück zur Lobby' : 'Neues Spiel'; this.toggleMap(false); $('card').hidden = true; $('action').replaceChildren(); $('emotes').hidden = true;
    const order = [...this.players].sort((a, b) => b.stars - a.stars || b.coins - a.coins);
    const top = order.filter(p => p.stars === order[0].stars && p.coins === order[0].coins);

    $('winner').textContent = top.length > 1 ? 'Unentschieden!' : `${order[0].name} gewinnt!`;
    $('ranking').innerHTML = order.map(p => `<li style="--c:${p.color}"><b>${esc(p.name)}</b><span>${ICON.star}${p.stars}</span><span>${ICON.coin}${p.coins}</span></li>`).join('');
    $('end').hidden = false; $('hud').hidden = true;
  }
}
Game.STOP = Symbol('stop');
