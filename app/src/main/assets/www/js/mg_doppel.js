// Doppelgänger: Auf dem Wochenmarkt laufen 40 gleiche Figuren herum, nur wenige davon sind echte Spieler.
// Aufbau eines Spiels: siehe Kopf von minigames.js. Der Rahmen (Häuser, Wald, Laternen) kommt aus Hof.build in mg_hof.js.
'use strict';

const Basar = {
  W: 15, D: 9, R: 3, SW: 1.3, SD: 0.75,   // halbe Größe des Platzes, runde Ecken, halbe Größe eines Marktstands
  // Marktstände: x, z, Farbe, Ware
  STALLS: [[-10, -4.3, 0xe0263c, 'obst'], [-5, -4.7, 0x1f9d5c, 'brot'], [5, -4.7, 0x2a7be0, 'blumen'], [10, -4.3, 0xe08a00, 'kaese'], [-9.2, 3.5, 0x8747d6, 'blumen'], [-3.9, 5.2, 0xe08a00, 'kaese'], [4.3, 5, 0xe0263c, 'obst'], [9.4, 3.6, 0x1f9d5c, 'brot']],
  // Runde Hindernisse: x, z, Radius, Art
  THINGS: [[0, -0.2, 1.6, 'brunnen'], [-6.1, 0.2, 0.8, 'karren'], [6.3, -0.4, 0.8, 'karren'], [-13.2, 0.4, 0.62, 'fass'], [13.1, -0.5, 0.7, 'kiste'], [0.2, -6.6, 0.7, 'kiste'], [0.6, 7.2, 0.62, 'fass'], [-12.6, 6.2, 0.7, 'kiste'], [12.7, 6.3, 0.62, 'fass']],
  edge(x, z) { return Math.hypot(Math.max(Math.abs(x) - this.W + this.R, 0), Math.max(Math.abs(z) - this.D + this.R, 0)) - this.R; },
  free(x, z, gap = 0.6) { return this.edge(x, z) < -gap && !this.THINGS.some(([a, b, q]) => (x - a) ** 2 + (z - b) ** 2 < (q + gap) ** 2) && !this.STALLS.some(([a, b]) => Math.abs(x - a) < this.SW + gap && Math.abs(z - b) < this.SD + gap); },
  clear(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4); for (let i = 1; i <= n; i++) if (!this.free(lerp(ax, bx, i / n), lerp(az, bz, i / n), 0.45)) return false; return true; },
  // Schiebt eine Figur aus Ständen und Hindernissen heraus und zurück auf den Platz
  keep(p) {
    const B = 0.45; for (const [x, z, q] of this.THINGS) { const dx = p.x - x, dz = p.z - z, m = q + B, d = Math.hypot(dx, dz) || 0.01; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
    for (const [x, z] of this.STALLS) { const dx = p.x - clamp(p.x, x - this.SW, x + this.SW), dz = p.z - clamp(p.z, z - this.SD, z + this.SD), d = Math.hypot(dx, dz); if (d < 1e-4) p.z = z + (p.z < z ? -1 : 1) * (this.SD + B); else if (d < B) { p.x += dx / d * (B - d); p.z += dz / d * (B - d); } }
    const { W, D, R } = this; p.x = clamp(p.x, -W, W); p.z = clamp(p.z, -D, D); const ex = Math.max(Math.abs(p.x) - W + R, 0), ez = Math.max(Math.abs(p.z) - D + R, 0), e = Math.hypot(ex, ez); if (e > R) { p.x -= Math.sign(p.x) * ex * (1 - R / e); p.z -= Math.sign(p.z) * ez * (1 - R / e); }
  },

  // --- Aussehen: alle am Ursprung von b.at() ---
  stall(b, color, ware, r) {
    const wood = [0x9a6a45, 0x8a5c3b, 0xa87850]; for (let i = 0; i < 9; i++) b.add(GEO.box, wood[i % 3], [-1.12 + i * 0.28, 0.46, 0.52], [0, 0, 0], [0.26, 0.92, 0.07]); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.add(GEO.box, wood[(i + 1) % 3], [k * 1.23, 0.46, -0.38 + i * 0.28], [0, 0, 0], [0.07, 0.92, 0.26]);
    b.add(GEO.box, 0x6f4a30, [0, 0.95, 0.06], [0, 0, 0], [2.62, 0.09, 1.16]).add(GEO.box, 0xf6efe0, [0, 1.005, 0.06], [0, 0, 0], [2.4, 0.03, 1]); for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.58]) b.add(GEO.cyl, 0x6b4634, [x, 1.25, z], [0, 0, 0], [0.055, 2.5, 0.055]);
    // Gestreiftes Dach mit Bogenkante und etwas Schnee
    for (let i = 0; i < 9; i++) { const x = -1.24 + i * 0.31, c = i % 2 ? 0xffffff : color; b.add(GEO.box, c, [x, 2.5, 0.1], [0.3, 0, 0], [0.312, 0.06, 1.62]).add(GEO.cyl, c, [x, 2.22, 0.88], [Math.PI / 2, 0, 0], [0.155, 0.04, 0.155]).add(GEO.box, c, [x, 2.28, 0.88], [0, 0, 0], [0.312, 0.13, 0.04]); }
    for (let i = 0; i < 7; i++) b.add(GEO.ballLow, 0xf8fbff, [-1.1 + i * 0.37 + r() * 0.1, 2.72, -0.42 + r() * 0.14], [0.3, r() * 3, 0], [0.3, 0.08, 0.2 + r() * 0.14]);
    const box = (x, z, w, d) => b.add(GEO.box, 0xb98452, [x, 1.09, z], [0.16, 0, 0], [w, 0.14, d]).add(GEO.box, 0x7a5436, [x, 1.15, z], [0.16, 0, 0], [w - 0.07, 0.06, d - 0.07]);
    for (let k = 0; k < 4; k++) {
      const x = -0.9 + k * 0.6; if (ware === 'obst') { box(x, 0.12, 0.54, 0.74); const c = [0xd8303c, 0xff9f2e, 0x7fc241, 0xffd23f][k]; for (let i = 0; i < 9; i++) b.add(GEO.ballLow, c, [x - 0.16 + i % 3 * 0.16, 1.24 - Math.floor(i / 3) * 0.045 + (i === 4 ? 0.07 : 0), -0.1 + Math.floor(i / 3) * 0.21], [r(), r(), 0], 0.095); }
      else if (ware === 'brot') { box(x, 0.12, 0.54, 0.74); for (let i = 0; i < 3; i++) b.add(GEO.ball, [0xc98a45, 0xb87333, 0xdba45c][(i + k) % 3], [x, 1.24 - i * 0.03, -0.1 + i * 0.21], [0, k % 2 ? 0.2 : -0.1, 0], [0.22, 0.09, 0.09]); }
      else if (ware === 'kaese') { b.add(GEO.cyl, k % 2 ? 0xffc93d : 0xf3b42a, [x, 1.1, -0.04], [0, 0, 0], [0.24, 0.17, 0.24]).add(GEO.cyl, k % 2 ? 0xd8303c : 0xffdf7a, [x + 0.05, 1.25, -0.04], [0, 0, 0], [0.18, 0.13, 0.18]).add(GEO.box, 0xffd95e, [x, 1.08, 0.4], [0, 0.4 * k, 0], [0.3, 0.13, 0.18]); }
      else { b.add(GEO.cyl, 0x9fb0cf, [x, 1.15, 0.1], [0, 0, 0], [0.15, 0.28, 0.15]); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = i ? 0.17 : 0; b.add(GEO.ballLow, [0xff6fae, 0xffd23f, 0xffffff, 0xd8303c][(k + i % 2) % 4], [x + Math.cos(a) * q, 1.42 - q * 0.4, 0.1 + Math.sin(a) * q], [0, 0, 0], 0.085); } for (let i = 0; i < 5; i++) { const a = i * 1.26; b.add(GEO.ballLow, 0x3f8f4e, [x + Math.cos(a) * 0.16, 1.3, 0.1 + Math.sin(a) * 0.16], [0, 0, 0], [0.1, 0.06, 0.1]); } }
    }
  },
  // Handkarren mit Säcken
  cart(b, r) {
    for (let i = 0; i < 5; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x8f5f3c, [-0.4 + i * 0.2, 0.62, 0], [0, 0, 0], [0.18, 0.07, 1.15]); for (const k of [-1, 1]) { b.add(GEO.box, 0x7b5236, [k * 0.52, 0.76, 0], [0, 0, 0], [0.06, 0.26, 1.2]).add(GEO.box, 0x7b5236, [0, 0.76, k * 0.6], [0, 0, 0], [1.08, 0.26, 0.06]).add(GEO.box, 0x6b4634, [k * 0.36, 0.55, 0.95], [0.2, 0, 0], [0.06, 0.06, 0.9]); b.add(GEO.ring, 0x5b3a28, [k * 0.62, 0.36, -0.1], [0, Math.PI / 2, 0], [0.32, 0.32, 0.3]).add(GEO.cyl, 0x474d6e, [k * 0.62, 0.36, -0.1], [0, 0, Math.PI / 2], [0.09, 0.14, 0.09]); for (let i = 0; i < 3; i++) b.add(GEO.box, 0x7b5236, [k * 0.62, 0.36, -0.1], [i * 1.047, 0, 0], [0.04, 0.6, 0.05]); }
    for (const [x, z, s] of [[-0.22, -0.25, 0.3], [0.24, -0.2, 0.28], [0, 0.24, 0.3]]) b.add(GEO.ball, 0xcdb48a, [x, 0.86, z], [0, r() * 3, 0], [s, s * 0.95, s * 0.88]).add(GEO.cone, 0xbfa477, [x, 1.17, z], [Math.PI, 0, 0], [0.13, 0.2, 0.13]).add(GEO.cyl, 0x8a5c39, [x, 1.1, z], [0, 0, 0], [0.09, 0.04, 0.09]);
  }
};
Object.assign(Hof, {
  basar(G, w, b, flat, taken, r, W, D, back) {
    const L = Lichtung; for (const [x, z, c, ware] of Basar.STALLS) { flat(x, z); Basar.stall(b, c, ware, r); w.bulbs(flat(0, 0), [x - 1.2, 2.2, z + 0.95], [x + 1.2, 2.2, z + 0.95], 7, 0.1); const k = x < 0 ? 1 : -1; if (z < 0) { flat(x + k * 1.65, z - 0.3, r()); this.crate(b, 0.55, 0.5, r); } }
    for (const [x, z, , kind] of Basar.THINGS) { flat(x, z, x * 0.3); if (kind === 'brunnen') this.fountain(b, r); else if (kind === 'karren') Basar.cart(b, r); else if (kind === 'kiste') { this.crate(b, 1, 0.85, r); } else this.barrel(b, 1.05); }
    // Randsteine, Zuschauerbänke und zwei Schneefiguren
    flat(0, 0); const n = 72; for (let i = 0; i < n; i++) { const a = i / n * 6.283, dx = Math.cos(a), dz = Math.sin(a); let lo = 5, hi = 24; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (Basar.edge(dx * m, dz * m) < 0.95) lo = m; else hi = m; } const s = 0.24 + r() * 0.14; L.stone(b, dx * lo, dz * lo, s, s * 1.2, s, r, i); }
    for (const [x, a] of [[-7.4, 0.1], [0, 0], [7.4, -0.1]]) { flat(x, back - 0.6, a); for (let i = 0; i < 3; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x98683f, [0, 0.44, -0.2 + i * 0.2], [0, 0, 0], [1.7, 0.07, 0.17]); for (const k of [-1, 1]) b.add(GEO.box, 0x474d6e, [k * 0.65, 0.22, 0], [0, 0, 0], [0.08, 0.44, 0.5]); taken([x, back - 0.6, 1.2]); }
    w.snowman(-W - 2.6, -D * 0.15, 1, 0.9, 0x1f9d5c); w.snowman(W + 2.7, D * 0.1, 1.05, -0.9, 0x8747d6); w.tree(0, back - 3.6, 1.9, 1); taken([0, back - 3.6, 2.1]);
  },
  // Pflaster in Kreisen um den Brunnen
  basarFloor(g, blob, r, W, D) {
    const in0 = (x, z) => Basar.edge(x, z) < 0.55; g.fillStyle = '#7d7a86'; g.beginPath(); g.roundRect(-W - 0.2, -D - 0.2, W * 2 + 0.4, D * 2 + 0.4, Basar.R + 0.5); g.fill();
    for (let j = 0, q = 1.5; q < W + D; q += 0.5, j++) { const m = Math.round(q * 6.283 / 0.6); for (let i = 0; i < m; i++) { const a = (i + (j % 2) / 2) / m * 6.283, x = Math.cos(a) * q, z = Math.sin(a) * q - 0.2; if (!in0(x, z)) continue; const ring = j % 7 === 3, v = (ring ? 118 : 158) + r() * 38, warm = r() < 0.25 ? 12 : 2; g.save(); g.translate(x, z); g.rotate(a + Math.PI / 2); g.fillStyle = `rgb(${v + warm},${v + 2},${v + 10 - warm})`; g.beginPath(); g.roundRect(-0.27, -0.215, 0.54, 0.43, 0.13); g.fill(); g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.ellipse(-0.04, -0.09, 0.15, 0.06, 0, 0, 7); g.fill(); g.restore(); } }
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, q = 8 + r() * 10, x = Math.cos(a) * q * 1.05, z = Math.sin(a) * q * 0.72, e = Basar.edge(x, z); if (e > -1.3 && e < 1.4) blob(x, z, 0.5 + r() * 0.8, 0.35 + r() * 0.4, '246,249,255', 0.5, r() * 3); }
    for (let i = 0; i < 70; i++) blob((r() - 0.5) * W * 1.8, (r() - 0.5) * D * 1.8, 0.3 + r() * 0.6, 0.15 + r() * 0.3, '248,251,255', 0.34, r() * 3);
    for (const [x, z] of Basar.STALLS) { blob(x + 0.1, z + 0.1, 1.9, 1.2, '62,58,82', 0.45); for (let i = 0; i < 9; i++) blob(x + (r() - 0.5) * 2.6, z + 1.1 + r() * 0.7, 0.5, 0.25, '110,92,84', 0.2, r() * 3); for (let i = 0; i < 9; i++) { g.fillStyle = ['#d9b45c', '#6fa04c', '#c9803c'][i % 3]; g.fillRect(x + (r() - 0.5) * 3, z + 0.9 + r() * 0.8, 0.09, 0.04); } }
    for (const [x, z, q] of Basar.THINGS) blob(x + 0.12, z + 0.16, q * 1.5, q * 1.3, '62,58,82', 0.38);
  }
});

(() => {
  const { W, D } = Basar, N = 40, TIME = 90, RUN = 2.9, REACH = 1.9, CATCH = 3, FREEZE = 3.2, COIN = 1;
  const spot = (ok = () => true) => { for (let i = 0; i < 200; i++) { const x = rnd(-W, W), z = rnd(-D, D); if (Basar.free(x, z, 0.7) && ok(x, z)) return [x, z]; } return [0, 2.6]; };
  // Herumlaufen wie die Leute auf dem Markt: ein Stück gehen, stehen bleiben, umschauen. Die Computergegner benutzen es auch
  function bummel(m, p, dt, stop) {
    if (stop) { m.wait = Math.max(m.wait || 0, rnd(0.1, 0.7)); return { x: 0, y: 0 }; }
    if (m.wait > 0) { m.wait -= dt; m.go = null; return { x: 0, y: 0 }; }
    if (!m.go) { for (let i = 0; i < 12 && !m.go; i++) { const a = Math.random() < 0.45 ? Math.floor(Math.random() * 8) * Math.PI / 4 : rnd(0, 6.283), d = rnd(1.2, 7), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Basar.clear(p.x, p.z, x, z)) m.go = [x, z]; } if (!m.go) m.go = spot(); m.left = 4; }
    m.left -= dt; const g = MG.toward(p, ...m.go, 0.25), slow = Math.hypot(p.vx, p.vz) < 0.6; m.stuck = slow ? (m.stuck || 0) + dt : 0; if (!g.x && !g.y || m.left < 0 || m.stuck > 0.5) { m.go = null; m.stuck = 0; m.wait = Math.random() < 0.35 ? 0 : rnd(0.3, 2.6); } return g;
  }

  MiniGames.register({
    id: 'doppel', name: 'Doppelgänger', icon: '🕵️', kind: 'action', short: 'Finde die echten Spieler in der Menge', ctl: { type: 'stick', btn: 'Fangen', cls: 'unten', hint: (s, me) => (me.length > 1 ? 'Links laufen, rechts fangen. Niemand bekommt einen Pfeil: Beweg dich ein wenig, um deine Figur zu finden.' : 'Links laufen, rechts fangen. Der Pfeil über deiner Figur ist nur auf deinem Gerät zu sehen.') },
    text: `Auf dem Markt sind ${N} Figuren, die alle gleich aussehen. Nur wenige davon werden gespielt. Misch dich unter die Leute und fang die anderen: Das bringt drei Punkte. Fängst du den Falschen, verlierst du einen Punkt und alle sehen dich. Münzen bringen einen Punkt, verraten dich aber vielleicht. Wenn die Glocke läutet, bleiben alle stehen, also du besser auch.`,
    // c: Stelle und Richtung jeder Figur in ganzen Zahlen, f: wer gerade umgefallen ist, m: Münzen, g: Zeit bis zur Glocke, fr: so lange stehen alle still, say: [Meldung, wer, wen], sy: wie lange sie noch steht, lc: [wer zuletzt eine Münze nahm, wie viele es waren]
    make(n) {
      const list = []; for (let j = 0; j < N; j++) { const [x, z] = spot((x, z) => list.every(q => Math.hypot(q.x - x, q.z - z) > 1.2)); list.push(MG.man(x, z, { r: rnd(0, 6.283), own: -1, down: 0, m: { wait: rnd(0, 2) } })); }
      const s = { t: 0, k: Math.floor(Math.random() * CHARACTERS.length), h: Math.floor(Math.random() * 4), c: [], f: [], m: [], w: 5, id: 0, g: rnd(15, 20), fr: 0, say: null, sy: 0, lc: [-1, 0], p: Array.from({ length: n }, () => ({ b: -1, pts: 0, cd: 0, sh: 0, inv: 1.5, da: 0, wt: 0, nu: 3.5 })) };
      Object.defineProperty(s, 'all', { value: list });   // nur zum Rechnen beim Host, wird nicht verschickt
      s.p.forEach((p, i) => { p.b = this.body(s, i); list[p.b].own = i; }); this.pack(s); return s;
    },
    // Eine Figur aus der Menge, möglichst weit weg von allen anderen Spielern
    body(s, i) { const all = s.all, others = s.p.filter((p, k) => k !== i && p.b >= 0).map(p => all[p.b]), l = all.map((q, j) => j).filter(j => all[j].own < 0 && !all[j].down), far = l.filter(j => others.every(o => MG.dist(o, all[j]) > 6)); return pick2(far.length ? far : l); },
    pack(s) { s.c = s.all.flatMap(q => [Math.round(q.x * 100), Math.round(q.z * 100), Math.round((q.r % 6.2832) * 50)]); },
    step(s, dt, I, E) {
      const all = s.all; s.t += dt; s.sy = Math.max(0, s.sy - dt); if (s.fr) s.fr = Math.max(0, s.fr - dt); else if ((s.g -= dt) <= 0 && s.t < TIME - 5) { s.g = rnd(15, 21); s.fr = FREEZE; for (const q of all) q.late = rnd(0.05, 0.4); E.ev('glocke'); }
      s.p.forEach((p, i) => {
        for (const k of ['cd', 'sh', 'inv', 'da', 'nu']) p[k] = Math.max(0, p[k] - dt);
        if (p.b < 0) { if ((p.wt -= dt) <= 0) { p.b = this.body(s, i); all[p.b].own = i; p.inv = 1.5; p.nu = 3.5; } return; }
        const q = all[p.b], a = I[i], l = Math.hypot(a.x, a.y), g = l > 0.3 ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 }; MG.drive(q, g, RUN, 14, dt); if (p.da) { q.x += Math.sin(q.r) * 4 * dt; q.z += Math.cos(q.r) * 4 * dt; }
        const c = s.m.findIndex(o => Math.hypot(o.x - q.x, o.z - q.z) < 0.85); if (c >= 0) { const o = s.m[c]; s.m.splice(c, 1); p.pts += COIN; s.lc = [i, s.lc[1] + 1]; E.ev('muenze', { x: o.x, y: 0, z: o.z }, i); }
        if (!a.p || p.cd) return; let best = null, v = 9; for (const o of all) { if (o === q || o.down) continue; const d = MG.dist(q, o); if (d > REACH) continue; let t = Math.abs(Math.atan2(o.x - q.x, o.z - q.z) - q.r) % 6.2832; if (t > Math.PI) t = 6.2832 - t; const w = d + t * 0.7; if ((t < 1.1 || d < 1.1) && w < v) { v = w; best = o; } }
        p.da = 0.25; p.cd = 1.2; E.ev('griff', q, i); if (!best) return; q.r = Math.atan2(best.x - q.x, best.z - q.z); const k = best.own;
        if (k >= 0) { const o = s.p[k]; if (o.inv) return; p.pts += CATCH; o.b = -1; o.wt = 1.4; o.sh = 0; best.own = -1; best.down = 1.7; s.say = [1, i, k]; s.sy = 3; E.ev('erwischt', best, i); }
        else { best.down = 1.5; p.pts = Math.max(0, p.pts - 1); p.sh = 3; p.cd = 2.4; s.say = [0, i, -1]; s.sy = 2.4; E.ev('falsch', best, i); }
      });
      for (const q of all) { if (q.down) { q.down = Math.max(0, q.down - dt); q.vx = q.vz = 0; continue; } if (q.own >= 0) continue; const late = q.late > 0 && s.fr; if (late) q.late -= dt; MG.drive(q, bummel(q.m, q, dt, s.fr && !late), RUN, 14, dt); }
      MG.apart(all, 0.92); for (const q of all) Basar.keep(q);
      if ((s.w -= dt) <= 0) { s.w = rnd(4, 7); if (s.m.length < 2) { const [x, z] = spot((x, z) => s.p.every(p => p.b < 0 || Math.hypot(all[p.b].x - x, all[p.b].z - z) > 3)); s.m.push({ id: s.id++, x, z }); E.ev('neu', { x, y: 0, z }); } }
      this.pack(s); s.f = all.map((q, j) => j).filter(j => all[j].down); return s.t > TIME;
    },
    // Computergegner bummeln mit. Sie jagen nur, wer sich verraten hat: durch eine Münze, einen Fehlgriff oder Laufen beim Glockenläuten
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i], all = s.all; if (p.b < 0) { m.aim = -1; m.walk = null; return {}; } const q = all[p.b]; m.walk ||= { wait: rnd(0, 1) }; m.aim ??= -1; m.seen ??= 0;
      const see = k => { m.aim = k; m.from = s.t + rnd(0.5, 1.3); m.till = m.from + rnd(3, 6); };
      if (s.lc[1] !== m.seen) { m.seen = s.lc[1]; if (s.lc[0] !== i && Math.random() < 0.4) see(s.lc[0]); }
      s.p.forEach((o, k) => { if (k === i || o.b < 0 || m.aim === k) return; const v = all[o.b], run = s.fr && s.fr < FREEZE - 0.9 && Math.hypot(v.vx, v.vz) > 1; if (o.sh > 0 && Math.random() < dt * 0.9 || run && Math.random() < dt * 0.8) see(k); });
      if (s.fr && s.fr < FREEZE - 0.3) { if (m.fr !== true) { m.fr = true; m.calm = Math.random() < 0.9; } if (m.calm) return bummel(m.walk, q, dt, true); } else m.fr = false;
      const o = s.p[m.aim]; if (o && (o.b < 0 || s.t > m.till)) m.aim = -1;
      if (o && o.b >= 0 && s.t > m.from && s.t < m.till) { const v = all[o.b], d = MG.dist(q, v), g = Basar.clear(q.x, q.z, v.x, v.z) || d < 2 ? MG.toward(q, v.x, v.z, 0.8) : bummel(m.walk, q, dt, false); return { ...g, p: d < REACH * 0.85 && !o.inv && Math.random() < dt * 5 }; }
      const c = s.m[0]; if (c && m.coin !== c.id) { m.coin = c.id; m.want = Math.random() < 0.5; m.when = s.t + rnd(0.5, 4); } if (c && m.want && s.t > m.when && MG.dist(q, c) < 9 && Basar.clear(q.x, q.z, c.x, c.z)) return MG.toward(q, c.x, c.z, 0.1);
      return { ...bummel(m.walk, q, dt, false), p: Math.random() < dt * 0.012 };
    },
    build(G, s) {
      Hof.build(G, 'basar', W, D); G.chars.forEach(m => { m.visible = false; }); G.rings.forEach(m => { m.visible = false; }); const l = G.players.map((p, i) => i).filter(i => G.players[i].local); G.me = l.length === 1 ? l[0] : -1;
      // Eine Figur für alle, aus einfacheren Kugeln gebaut, damit 40 Stück schnell gezeichnet sind
      const keep = { ball: GEO.ball, cyl: GEO.cyl, cone: GEO.cone, ring: GEO.ring, dome: GEO.dome }, q = HIGH ? [16, 11] : [12, 8]; Object.assign(GEO, { ball: new THREE.SphereGeometry(1, ...q), cyl: new THREE.CylinderGeometry(1, 1, 1, 12), cone: new THREE.ConeGeometry(1, 1, 12), ring: new THREE.TorusGeometry(1, 0.18, 6, 18), dome: new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2) });
      let one; try { one = makeCharacter(CHARACTERS[s.k].id, '#6f86c4', ['zipfel', 'bommel', 'zylinder', 'keine'][s.h]).body; } finally { for (const k in keep) { GEO[k].dispose(); GEO[k] = keep[k]; } }
      const m = G.crowd = new THREE.InstancedMesh(one.geometry, one.material, N); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.scene.add(m); G.dummy = new THREE.Object3D(); G.dummy.rotation.order = 'YXZ'; G.at = null;
      G.coins = [0, 1].map(() => { const c = new THREE.Group(), a = G.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24).rotateX(Math.PI / 2), 0xffc62e, { metalness: 0.3, roughness: 0.35, emissive: 0x6a4400 }), b = G.mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 24), 0xffe58a); b.position.z = 0; c.add(a, b); c.visible = false; G.scene.add(c); return c; });
    },
    draw(G, s, dt) {
      const o = G.dummy, k = 1 - Math.exp(-dt * 16), end = G.run.st.ph === 'end'; G.at ||= Array.from({ length: N }, (_, j) => ({ x: s.c[j * 3] / 100, z: s.c[j * 3 + 1] / 100, r: s.c[j * 3 + 2] / 50, w: j, v: 0, d: 0 }));
      const grab = new Map(s.p.filter(p => p.b >= 0 && p.da > 0).map(p => [p.b, p.da]));
      G.at.forEach((a, j) => {
        const x = s.c[j * 3] / 100, z = s.c[j * 3 + 1] / 100; let t = (s.c[j * 3 + 2] / 50 - a.r) % 6.2832; if (t > Math.PI) t -= 6.2832; if (t < -Math.PI) t += 6.2832; const dx = (x - a.x) * k, dz = (z - a.z) * k, go = Math.hypot(dx, dz); a.x += dx; a.z += dz; a.r += t * Math.min(1, dt * 11); a.w += go; a.v += ((dt > 0 ? go / dt : 0) - a.v) * Math.min(1, dt * 12); a.d += ((s.f.includes(j) ? 1 : 0) - a.d) * Math.min(1, dt * 10);
        const hop = Math.min(1, a.v / 2.4); o.position.set(a.x, Math.abs(Math.sin(a.w * 2.1)) * 0.26 * hop * (1 - a.d) + a.d * 0.42, a.z); o.rotation.set(-a.d * 1.45 + (grab.has(j) ? 0.5 : 0), a.r, Math.sin(a.w * 2.1) * 0.08 * hop); o.scale.setScalar(0.92); o.updateMatrix(); G.crowd.setMatrixAt(j, o.matrix);
      }); G.crowd.instanceMatrix.needsUpdate = true;
      // Pfeil nur für die eigene Figur am eigenen Gerät. Wer sich verraten hat, bekommt für alle Ring und Pfeil, am Ende alle
      s.p.forEach((p, i) => { const a = G.at[p.b], show = !!a && (end || p.sh > 0), mine = !!a && i === G.me, ring = G.rings[i], arrow = G.arrows[i], big = mine && p.nu > 0 ? 1.5 + Math.sin(G.time * 9) * 0.25 : show ? 1.35 : 1; ring.visible = show || mine && p.nu > 0; arrow.visible = show || mine; if (!a) return; ring.position.set(a.x, 0.06, a.z); ring.scale.setScalar(show ? 1.1 + Math.sin(G.time * 8) * 0.1 : 1); arrow.position.set(a.x, 3 + Math.sin(G.time * 5) * 0.14, a.z); arrow.scale.set(0.26 * big, 0.45 * big, 0.26 * big); });
      G.coins.forEach((c, j) => { const q = s.m[j]; c.visible = !!q; if (q) { c.position.set(q.x, 0.75 + Math.sin(G.time * 3 + j) * 0.1, q.z); c.rotation.y = G.time * 2.4; } });
    },
    onEvent(G, type, i, x, y, z) {
      const mine = G.players[i] && G.players[i].local, v = new THREE.Vector3(x, y + 0.2, z), s = G.run.st.s;
      if (type === 'glocke') { Sound.play('bell'); return true; } if (type === 'griff') { if (mine) Sound.play('whoosh'); return true; } if (type === 'neu') { G.fx.burst(v, 6, { color: 0xffd552, speed: 2.5, size: 0.14 }); return true; }
      if (type === 'muenze') { if (mine) Sound.play('coin'); G.fx.burst(v, 7, { color: 0xffd552, speed: 3, size: 0.15 }); return true; }
      if (type === 'erwischt') { const hurt = s.say && G.players[s.say[2]] && G.players[s.say[2]].local; Sound.play(mine ? 'star' : hurt ? 'bad' : 'event'); G.fx.burst(v, 22, { color: new THREE.Color(G.players[s.say ? s.say[2] : i]?.color || '#fff').getHex(), speed: 5.5, size: 0.24 }); G.fx.burst(v, 10, { color: 0xffffff, speed: 4, size: 0.2 }); if (mine || hurt) G.shake = 0.35; return true; }
      if (type === 'falsch') { Sound.play(mine ? 'bad' : 'tap'); G.fx.burst(v, 10, { color: 0xffffff, speed: 3.5, size: 0.2 }); return true; }
    },
    panel(s, run) {
      if (s.fr > 0) return '<p class="mg-ruf">🔔 Alle bleiben stehen! Wer läuft jetzt noch?</p>'; if (!s.sy || !s.say) return ''; const [ok, a, b] = s.say, n = k => `<b style="--c:${run.players[k].color}">${esc(run.players[k].name)}</b>`; return `<p class="mg-ruf">${ok ? `${n(a)} hat ${n(b)} erwischt!` : `${n(a)} hat den Falschen gefangen!`}</p>`;
    },
    // Allein an einem Gerät fährt die Kamera mit, sonst ist der ganze Platz zu sehen
    camera(G, s) {
      const p = s.p[G.me], wide = innerWidth > innerHeight, me = p && G.at && (G.at[p.b] || G.last); if (!me || G.run.st.ph === 'end') return { x: 0, y: 0.6, z: wide ? 1.2 : 0, w: wide ? 32 : 31, d: 21.5, pitch: 1.0, k: 3 };
      G.last = me; const w = wide ? 24 : 16, d = wide ? 14.5 : 19; return { x: clamp(me.x, -Math.max(0, W + 1.2 - w / 2), Math.max(0, W + 1.2 - w / 2)), y: 0.6, z: clamp(me.z, -Math.max(0, D + 1.2 - d / 2), Math.max(0, D + 3 - d / 2)), w, d, pitch: 1.0, k: 3.4 };
    },
    score: (s, i) => String(s.p[i].pts), left: s => TIME - s.t, result: s => s.p.map(p => p.pts)
  });
})();
