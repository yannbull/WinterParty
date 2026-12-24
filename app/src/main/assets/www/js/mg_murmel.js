// Murmelbahn: Das Gerät kippen, damit die Murmel im Zickzack nach unten rollt. Aufbau eines Spiels: siehe Kopf von minigames.js.
'use strict';

// Neigung des Geräts. x: rechte Seite nach unten = 1, y: untere Kante nach unten = 1, bezogen auf die Haltung bei zero()
// In der App liefert MainActivity die Werte, im Browser das Ereignis devicemotion (falls erlaubt).
const Tilt = {
  on: false, x: 0, y: 0, g: null, base: 0, FULL: Math.sin(17 * Math.PI / 180),
  start() {
    if (this.running) return; this.running = true; this.on = false; this.g = null; const b = window.LanBridge;
    if (b && b.tilt) { b.tilt(true); return; }
    this.web = e => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; const r = screen.orientation ? screen.orientation.angle : 0, [x, y] = r === 90 ? [-a.y, a.x] : r === 180 ? [-a.x, -a.y] : r === 270 ? [a.y, -a.x] : [a.x, a.y]; this.feed(x, y, a.z); };
    addEventListener('devicemotion', this.web);
  },
  stop() { if (!this.running) return; this.running = this.on = false; this.x = this.y = 0; const b = window.LanBridge; if (b && b.tilt) b.tilt(false); if (this.web) { removeEventListener('devicemotion', this.web); this.web = null; } },
  feed(x, y, z) {
    if (!this.running) return; const l = Math.hypot(x, y, z); if (!(l > 1)) return; const n = [x / l, y / l, z / l]; this.g = this.g ? this.g.map((v, i) => v + (n[i] - v) * 0.35) : n; if (!this.on) { this.on = true; this.zero(); }
    const c = v => clamp(v / this.FULL, -1, 1); this.x = c(-this.g[0]); this.y = c(Math.sin(this.angle() - this.base));
  },
  angle() { return Math.atan2(this.g[1], this.g[2]); },
  zero() { if (this.g) { this.base = this.angle(); this.y = 0; } }
};

(() => {
  const N = 5, W = 4.7, H = 1.75, GAP = 1.55, T = 0.11, R = 0.34, HOLE = 0.39, TIME = 120, REST = 20, MARBLES = 3, STEP = 11.6, UP = 1.4, LEAN = 0.11;   // UP: so hoch, dass die Bahn auch ganz gekippt nicht in den Schnee taucht
  const lz = j => (j - (N - 1) / 2) * H, dir = j => (j % 2 ? -1 : 1), startX = j => -dir(j) * (W - 0.62), laneAt = z => clamp(Math.round(z / H + (N - 1) / 2), 0, N - 1);
  const WALLS = Array.from({ length: N - 1 }, (_, j) => ({ z: (lz(j) + lz(j + 1)) / 2, a: dir(j) > 0 ? -W : -W + GAP, b: dir(j) > 0 ? W - GAP : W })), cache = new Map();
  // Löcher [x, z, Seite] je Bahn, aus einer Zahl berechnet, für alle gleich
  function holes(seed) {
    if (cache.has(seed)) return cache.get(seed); const r = seeded(seed), l = [];
    for (let j = 0; j < N; j++) for (const x of j ? [-1.45, 1.45] : [0.4]) { const side = r() < 0.5 ? -1 : 1; l.push({ j, x: x + (r() - 0.5) * 1.2, z: lz(j) + side * 0.3, side }); }
    if (cache.size > 9) cache.clear(); cache.set(seed, l); return l;
  }
  const put = (p, j) => { p.x = startX(j); p.z = lz(j); p.vx = p.vz = 0; };
  const part = p => { const j = laneAt(p.z); return j + clamp((p.x * dir(j) + W) / (2 * W), 0, 0.99); }, offset = (n, i) => (i - (n - 1) / 2) * STEP;
  MiniGames.register({
    id: 'murmel', name: 'Murmelbahn', icon: '🔮', kind: 'action', max: 200, short: 'Kippe dein Gerät und lenke die Murmel',
    ctl: { type: 'stick', tilt: true, hint: 'Halte dein Gerät bequem vor dich und kippe es, damit die Murmel rollt. Ohne Neigungssensor oder zu mehreren an einem Gerät lenkst du mit dem Steuerkreis.' },
    text: 'Bring deine Murmel im Zickzack von oben links nach unten rechts. Fällt sie in ein Loch, beginnt sie am Anfang der Bahn neu. Wer zuerst drei Murmeln ins Ziel gebracht hat, gewinnt.',
    make: n => ({ t: 0, seed: 1 + Math.floor(Math.random() * 1e6), end: 0, p: Array.from({ length: n }, () => ({ x: startX(0), z: lz(0), vx: 0, vz: 0, n: 0, f: 0, fin: 0, tx: 0, tz: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; const L = holes(s.seed);
      s.p.forEach((p, i) => {
        if (p.fin) { p.tx = p.tz = 0; return; } p.tx = I[i].x; p.tz = I[i].y; const at = { x: p.x + offset(s.p.length, i), z: p.z };
        if (p.f > 0) { p.f -= dt; if (p.f <= 0) { p.f = 0; put(p, p.j); } return; }
        const damp = Math.exp(-0.65 * dt); p.vx = clamp((p.vx + I[i].x * 11 * dt) * damp, -7, 7); p.vz = clamp((p.vz + I[i].y * 11 * dt) * damp, -7, 7); p.x += p.vx * dt; p.z += p.vz * dt;
        const mx = W - R, mz = N * H / 2 - R; if (Math.abs(p.x) > mx) { p.x = clamp(p.x, -mx, mx); p.vx *= -0.3; } if (Math.abs(p.z) > mz) { p.z = clamp(p.z, -mz, mz); p.vz *= -0.3; }
        for (const w of WALLS) { const qx = clamp(p.x, w.a, w.b), qz = clamp(p.z, w.z - T, w.z + T), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz); if (d >= R || d < 1e-6) continue; const nx = dx / d, nz = dz / d, v = p.vx * nx + p.vz * nz; p.x = qx + nx * R; p.z = qz + nz * R; if (v < 0) { p.vx -= 1.3 * v * nx; p.vz -= 1.3 * v * nz; } }
        if (L.some(h => Math.hypot(h.x - p.x, h.z - p.z) < 0.29)) { p.j = laneAt(p.z); p.f = 0.7; p.vx = p.vz = 0; E.ev('hole', at, i); return; }
        if (laneAt(p.z) === N - 1 && p.x > W - 0.85) { p.n++; E.ev('goal', at, i); if (p.n >= MARBLES) { p.fin = s.t; if (!s.end) s.end = s.t; } else put(p, 0); }
      });
      return s.t > TIME || !!s.end && (s.t > s.end + REST || s.p.every(p => p.fin));
    },
    bot(s, i, E) {
      const p = s.p[i], m = E.mem[i]; if (p.f) m.key = ''; if (p.fin || p.f) return {}; m.v ??= rnd(1.9, 2.6); const j = laneAt(p.z), d = dir(j), ahead = holes(s.seed).filter(h => h.j === j && (h.x - p.x) * d > -0.35).sort((a, b) => (a.x - b.x) * d)[0], key = `${p.n}${j}${ahead ? ahead.x : ''}`;
      if (m.key !== key) { m.key = key; m.err = Math.random() < 0.09 ? rnd(0.3, 0.55) : rnd(0, 0.08); } let z = lz(j), v = m.v * d; if (ahead) z -= ahead.side * (0.4 - m.err);
      if (j < N - 1 && p.x * d > W - GAP + 0.55) { z = lz(j + 1); v = ((W - 0.7) * d - p.x) * 2; } else if (Math.abs(p.z - z) > 0.22 && ahead && Math.abs(ahead.x - p.x) < 1.1) v *= 0.12;
      return { x: clamp((v - p.vx) * 0.55, -1, 1), y: clamp((z - p.z) * 1.5 - p.vz * 0.6, -1, 1) };
    },
    build(G, s) {
      const n = G.players.length, L = holes(s.seed); G.woods(n * STEP / 2, 6, 40); G.tl = G.players.map(() => [0, 0]);
      G.boards = G.players.map((p, i) => {
        const g = new THREE.Group(), box = (b, c, x, y, z, w, h, d) => b.add(GEO.box, c, [x, y, z], [0, 0, 0], [w, h, d]), hh = N * H / 2; g.position.set(offset(n, i), UP, 0.6); G.scene.add(g); G.solid(b => { b.at(offset(n, i), 0, 0).add(MG.disc, 0x9a6338, [0, UP / 2 - 0.2, 0.6], [0, 0, 0], [0.5, UP - 0.3, 0.5]).add(MG.disc, p.color, [0, 0.35, -5.6], [0, 0, 0], [1.1, 0.8, 1.1]); });
        g.add(G.solid(b => {
          b.at(); box(b, 0xf0d9b0, 0, -0.12, 0, W * 2, 0.24, hh * 2); for (const k of [-1, 1]) { box(b, p.color, k * (W + 0.17), 0.12, 0, 0.34, 0.8, hh * 2 + 0.68); box(b, p.color, 0, 0.12, k * (hh + 0.17), W * 2, 0.8, 0.34); } WALLS.forEach(w => box(b, 0x9a6338, (w.a + w.b) / 2, 0.22, w.z, w.b - w.a, 0.5, T * 2));
          for (let j = 0; j < N; j++) for (let k = -3; k <= 3; k++) for (const q of [-1, 1]) b.add(GEO.box, 0xdcbf8c, [k * 1.15, 0.005, lz(j) + q * 0.13], [0, q * dir(j) * 0.7, 0], [0.36, 0.014, 0.08]);
          L.forEach(h => b.add(MG.disc, 0xb98a52, [h.x, 0.006, h.z], [0, 0, 0], [HOLE + 0.07, 0.03, HOLE + 0.07]).add(MG.disc, 0x15162b, [h.x, 0.012, h.z], [0, 0, 0], [HOLE, 0.034, HOLE]));
          b.add(MG.disc, 0x7fd6ff, [startX(0), 0.006, lz(0)], [0, 0, 0], [0.5, 0.03, 0.5]).add(MG.disc, 0xffffff, [W - 0.62, 0.006, lz(N - 1)], [0, 0, 0], [0.62, 0.03, 0.62]).add(MG.disc, 0x18a866, [W - 0.62, 0.012, lz(N - 1)], [0, 0, 0], [0.5, 0.034, 0.5]);
        }, { keep: true }));
        g.ball = new THREE.Mesh(GEO.ball, new THREE.MeshStandardMaterial({ color: 0xd9e4f5, metalness: HIGH ? 0.75 : 0.3, roughness: 0.18 })); g.ball.castShadow = true; g.ball.scale.setScalar(R); g.add(g.ball);
        g.done = [0, 1, 2].map(k => { const m = new THREE.Mesh(GEO.ball, g.ball.material); m.scale.setScalar(R * 0.9); m.position.set(W + 0.9, 0, hh - 0.4 - k * 0.8); m.castShadow = true; g.add(m); return m; }); return g;
      });
    },
    draw(G, s, dt) {
      s.p.forEach((p, i) => {
        const g = G.boards[i], t = G.tl[i], k = Math.min(1, dt * 9); t[0] += (p.tx - t[0]) * k; t[1] += (p.tz - t[1]) * k; g.rotation.set(t[1] * LEAN, 0, -t[0] * LEAN);
        const u = p.f > 0 ? clamp((0.7 - p.f) / 0.3, 0, 1) : 0; g.ball.visible = !p.fin && u < 1; g.ball.position.set(p.x, R - u * 0.5, p.z); g.ball.scale.setScalar(R * (1 - u * 0.6)); g.done.forEach((m, q) => { m.visible = q < p.n; });
        G.place(i, { x: offset(s.p.length, i), y: 0.75, z: -5.6, r: 0 }, dt, { still: true, noRing: true }); G.chars[i].body.position.y = p.fin ? Math.abs(Math.sin(G.time * 7)) * 0.8 : 0; G.chars[i].body.rotation.z = -t[0] * 0.2;
      });
    },
    onEvent(G, type, i) { if (type !== 'hole' && type !== 'goal') return; if (G.players[i].local || !G.run.humans.length) Sound.play(type === 'goal' ? 'star' : 'bad'); return true; },
    camera(G) { const l = G.players.map((p, i) => i).filter(i => G.players[i].local), n = G.players.length; return l.length === 1 ? { x: offset(n, l[0]) + 1.1, y: UP - 0.5, z: 0.1, w: 11.6, d: 11.4, pitch: 1.15 } : { x: 0, y: UP - 0.5, z: 0.1, w: n * STEP, d: 11.6, pitch: 1.12 }; },
    left: s => (s.end ? Math.min(TIME, s.end + REST) : TIME) - s.t, score: (s, i) => (s.p[i].fin ? 'fertig' : `${s.p[i].n} von ${MARBLES}`), result: s => s.p.map(p => (p.fin ? 1000 - p.fin : Math.round((p.n * N + part(p)) * 100) / 100))
  });
})();
