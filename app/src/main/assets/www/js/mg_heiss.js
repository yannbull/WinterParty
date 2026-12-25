// Heiße Bombe: großer Dorfplatz mit vier Häusern, in denen man sich verstecken kann. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Den Platz selbst (Boden, Buden, Bäume) baut Hof.markt in mg_hof.js, die begehbaren Häuser stehen hier.
'use strict';

const Heiss = {
  W: 17, D: 10.8, R: 4, H: 2.6, GAP: 1.2,   // halbe Größe des Platzes, runde Ecken, Wandhöhe, halbe Türbreite
  // Häuser: Mitte, halbe Größe, Türen (n, s, w, o = Himmelsrichtung, s ist vorne), Farben, Einrichtung in den Ecken
  HOUSES: [
    { x: -10.4, z: -5.6, w: 3.2, d: 2.5, doors: 'sw', wall: 0xb5483c, beam: 0xf3ead8, roof: 0x4a3a4a, sign: 0xffc62e, in: [[2.4, -1.7, 'heu'], [2.4, 1.7, 'fass']] },
    { x: 10.4, z: -5.6, w: 3.2, d: 2.5, doors: 'wn', wall: 0xf0d9a8, beam: 0x7a4e32, roof: 0x9c2f3d, sign: 0x1f9d5c, in: [[2.35, -1.65, 'ofen'], [2.4, 1.7, 'kiste']] },
    { x: -10.4, z: 5.6, w: 3.2, d: 2.5, doors: 'on', wall: 0x8fa9c4, beam: 0x5b4334, roof: 0x31507e, sign: 0xe0263c, in: [[-2.4, -1.7, 'kiste'], [-2.4, 1.7, 'fass']] },
    { x: 10.4, z: 5.6, w: 3.2, d: 2.5, doors: 'no', wall: 0xc9a27a, beam: 0x5b3a28, roof: 0x3f6b55, sign: 0x2a7be0, in: [[-2.35, -1.65, 'ofen'], [-2.4, 1.7, 'heu']] }
  ],
  // Hindernisse auf dem Platz: [x, z, Radius, Art]
  THINGS: [[0, 0, 1.6, 'brunnen'], [-4.9, -7.4, 0.68, 'fass'], [4.9, 7.4, 0.68, 'fass'], [-4.6, 3.9, 0.92, 'heu'], [4.6, -3.9, 0.92, 'heu'], [0.4, -6.4, 0.82, 'kiste'], [-0.4, 6.4, 0.82, 'kiste'], [-14.6, 0, 0.68, 'fass'], [14.6, 0, 0.82, 'kiste']],
  // Abstand zum Rand, negativ = drinnen
  edge(x, z) { return Math.hypot(Math.max(Math.abs(x) - this.W + this.R, 0), Math.max(Math.abs(z) - this.D + this.R, 0)) - this.R; },
  // Punkt auf dem Rand, u läuft von 0 bis 1 einmal herum
  rim(u, off = 0) {
    const { W, D, R } = this, a = 2 * (W - R), b = 2 * (D - R), c = R * Math.PI / 2; let t = u * (2 * a + 2 * b + 4 * c);
    for (const [len, x, z, dx, dz] of [[a, -W + R, -D, 1, 0], [b, W, -D + R, 0, 1], [a, W - R, D, -1, 0], [b, -W, D - R, 0, -1]]) {
      if (t < len) return [x + dx * t + dz * off, z + dz * t - dx * off]; t -= len;
      if (t < c) { const w = t / c * Math.PI / 2, ex = x + dx * len - dz * R, ez = z + dz * len + dx * R, r = R + off; return [ex + (dz * Math.cos(w) + dx * Math.sin(w)) * r, ez + (-dx * Math.cos(w) + dz * Math.sin(w)) * r]; } t -= c;
    } return [-W + R, -D - off];
  },
  // Wandstücke eines Hauses: [Mitte x, Mitte z, halbe Länge, 1 = läuft von links nach rechts, Seite, ist Tür]
  walls(h) {
    const out = []; for (const [side, len] of [['n', h.w], ['s', h.w], ['w', h.d], ['o', h.d]]) {
      const flat = len === h.w, x = side === 'w' ? -h.w : side === 'o' ? h.w : 0, z = side === 'n' ? -h.d : side === 's' ? h.d : 0;
      if (!h.doors.includes(side)) { out.push([h.x + x, h.z + z, len, flat, side, false]); continue; }
      const q = (len - this.GAP) / 2, m = this.GAP + q; for (const e of [-1, 1]) out.push([h.x + x + (flat ? e * m : 0), h.z + z + (flat ? 0 : e * m), q, flat, side, false]); out.push([h.x + x, h.z + z, this.GAP, flat, side, true]);
    } return out;
  },
  inside(p) { return this.HOUSES.findIndex(h => Math.abs(p.x - h.x) < h.w && Math.abs(p.z - h.z) < h.d); }
};
Heiss.ROUND = [...Heiss.THINGS, ...Heiss.HOUSES.flatMap(h => h.in.map(([x, z]) => [h.x + x, h.z + z, 0.6]))];
Heiss.SOLID = Heiss.HOUSES.flatMap(h => Heiss.walls(h)).filter(w => !w[5]).map(([x, z, l, flat]) => (flat ? [x - l, z, x + l, z] : [x, z - l, x, z + l]));

// --- Aussehen der Häuser ---------------------------------------------------------------------------------------------
Object.assign(Heiss, {
  // Untere Wandhälfte, Dielen und Einrichtung: bleiben immer stehen
  base(b, h, flat, r) {
    flat(0, 0); const cut = 1.05; for (let i = 0, n = 11, q = h.d * 2 / n; i < n; i++) b.add(GEO.box, [0x9a6d48, 0x8a5f3e, 0xa67850][i % 3], [h.x, 0.008, h.z - h.d + (i + 0.5) * q], [0, 0, 0], [h.w * 2, 0.04, q - 0.03]);
    b.add(MG.disc, h.roof, [h.x, 0.032, h.z], [0, 0, 0], [1.35, 0.01, 1]).add(MG.disc, h.sign, [h.x, 0.036, h.z], [0, 0, 0], [1.05, 0.01, 0.75]);
    for (const [x, z, l, f, , door] of this.walls(h)) {
      if (door) { for (const e of [-1, 1]) b.add(GEO.box, h.beam, [x + (f ? e * l : 0), cut / 2, z + (f ? 0 : e * l)], [0, 0, 0], [0.4, cut, 0.4]); b.add(GEO.box, 0x8d90a8, [x, 0.012, z], [0, 0, 0], f ? [l * 2 - 0.4, 0.05, 0.9] : [0.9, 0.05, l * 2 - 0.4]); continue; }
      b.add(GEO.box, h.wall, [x, 0.72, z], [0, 0, 0], f ? [l * 2, cut - 0.39, 0.3] : [0.3, cut - 0.39, l * 2]); const n = Math.max(2, Math.round(l * 2 / 0.62));
      for (let i = 0; i < n; i++) for (let y = 0; y < 2; y++) { const k = (i + 0.5) / n * 2 - 1, q = l * 2 / n; b.add(GEO.box, [0x8d90a8, 0x9ea1b8, 0x7f829b][(i * 2 + y) % 3], [x + (f ? k * l : 0), 0.1 + y * 0.21, z + (f ? 0 : k * l)], [0, 0, 0], f ? [q - 0.03, 0.19, 0.38 + r() * 0.05] : [0.38 + r() * 0.05, 0.19, q - 0.03]); }
      b.add(GEO.box, h.beam, [x, cut, z], [0, 0, 0], f ? [l * 2, 0.1, 0.36] : [0.36, 0.1, l * 2]);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(GEO.box, h.beam, [h.x + sx * h.w, cut / 2, h.z + sz * h.d], [0, 0, 0], [0.42, cut, 0.42]);
    for (const [x, z, kind] of h.in) {
      flat(h.x + x, h.z + z, 0); if (kind === 'fass') Hof.barrel(b, 1, false); else if (kind === 'kiste') { b.add(GEO.box, 0xb98452, [0, 0.4, 0], [0, 0, 0], [0.92, 0.8, 0.92]).add(GEO.box, 0x8a5c39, [0, 0.8, 0], [0, 0, 0], [1, 0.07, 1]).add(GEO.box, 0x8a5c39, [0, 0.06, 0], [0, 0, 0], [1, 0.1, 1]).add(GEO.box, 0xc18e5b, [0.05, 1.05, 0], [0, 0.4, 0], [0.55, 0.46, 0.55]); }
      else if (kind === 'heu') { b.add(GEO.box, 0xd9b45c, [0, 0.35, 0], [0, 0.1, 0], [1.05, 0.7, 0.85]).add(GEO.box, 0xe6c878, [0.02, 0.92, 0], [0, -0.2, 0], [0.85, 0.46, 0.7]); for (const e of [-0.27, 0.27]) b.add(GEO.box, 0x9c7a3a, [e, 0.35, 0], [0, 0.1, 0], [0.05, 0.72, 0.88]); }
      else { b.add(GEO.box, 0x7f829b, [0, 0.55, 0], [0, 0, 0], [1.05, 1.1, 0.95]).add(GEO.box, 0x9ea1b8, [0, 1.13, 0], [0, 0, 0], [1.16, 0.1, 1.05]).add(GEO.box, 0x2a2230, [0, 0.45, 0.48], [0, 0, 0], [0.62, 0.55, 0.04]).add(GEO.box, 0xff9a3a, [0, 0.33, 0.5], [0, 0, 0], [0.5, 0.26, 0.04]).add(GEO.box, 0xffd76a, [0, 0.28, 0.52], [0, 0, 0], [0.3, 0.14, 0.04]).add(GEO.cyl, 0x4b4f66, [0, 1.6, -0.2], [0, 0, 0], [0.15, 0.9, 0.15]); }
    }
    flat(0, 0);
  },
  // Obere Wandhälfte und Dach: verschwinden, solange man selbst drin ist
  top(b, h, r) {
    b.at(0, 0, 0); const H = this.H, cut = 1.05, mid = (H + cut) / 2, tall = H - cut;
    for (const [x, z, l, f, side, door] of this.walls(h)) {
      const o = side === 'n' || side === 'w' ? -1 : 1, box = (c, k, y, dep, len, hh, th) => b.add(GEO.box, c, [x + (f ? k : o * dep), y, z + (f ? o * dep : k)], [0, 0, 0], f ? [len, hh, th] : [th, hh, len]);
      if (door) {
        box(h.wall, 0, H - 0.17, 0, l * 2, 0.34, 0.3); box(h.beam, 0, H - 0.4, 0, l * 2 + 0.3, 0.16, 0.42); for (const e of [-1, 1]) box(h.beam, e * l, mid, 0, 0.36, tall, 0.4);
        box(h.sign, 0, H - 0.1, 0.26, 1.15, 0.42, 0.08); box(0xffffff, 0, H - 0.1, 0.31, 0.8, 0.07, 0.03); box(0xf8fbff, 0, H - 0.28, 0.24, l * 2 + 0.2, 0.08, 0.26); continue;
      }
      box(h.wall, 0, mid, 0, l * 2, tall, 0.3); box(h.beam, 0, H - 0.07, 0.03, l * 2, 0.16, 0.34);
      const n = l > 2 ? 2 : l > 0.6 ? 1 : 0; for (let i = 0; i < n; i++) { const k = n === 2 ? (i ? 0.5 : -0.5) * l : 0, q = l > 2 ? 0.95 : Math.min(0.8, l * 1.1); box(0xffffff, k, 1.75, 0.17, q + 0.16, 0.86, 0.06); box(0xffd27a, k, 1.75, 0.2, q, 0.7, 0.05); box(0xffffff, k, 1.75, 0.225, 0.05, 0.7, 0.03); box(0xffffff, k, 1.75, 0.225, q, 0.05, 0.03); box(0xf8fbff, k, 1.31, 0.25, q + 0.26, 0.1, 0.2); }
      if (n === 2) for (const e of [-1, 0, 1]) box(h.beam, e * l * 0.98, mid, 0.03, 0.14, tall, 0.34);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(GEO.box, h.beam, [h.x + sx * h.w, mid, h.z + sz * h.d], [0, 0, 0], [0.42, tall, 0.42]);
    // Dach mit First von links nach rechts
    const up = 1.75, a = Math.atan2(up, h.d), len = Math.hypot(up, h.d) + 0.5, long = h.w * 2 + 0.8; b.at(h.x, 0, h.z, Math.PI / 2); b.add(GEO.roof, h.wall, [0, H, 0], [0, 0, 0], [h.d * 2, up, h.w * 2 + 0.2]);
    for (const k of [-1, 1]) {
      const at = (t, n) => [k * (Math.cos(a) * t + Math.sin(a) * n), H + up - Math.sin(a) * t + Math.cos(a) * n, 0]; b.add(GEO.box, h.roof, at(len / 2, 0.06), [0, 0, -k * a], [len, 0.14, long]).add(GEO.box, 0xf8fbff, at(len / 2 - 0.42, 0.2), [0, 0, -k * a], [len - 0.84, 0.2, long - 0.5]); for (let i = 0; i < 14; i++) b.add(GEO.ballLow, 0xf8fbff, [...at(len - 0.86 + r() * 0.16, 0.17).slice(0, 2), (i / 13 - 0.5) * (long - 0.9)], [0, 0, -k * a], [0.24 + r() * 0.2, 0.13, 0.4]); for (const t of [0.12, 0.4]) b.add(GEO.box, h.beam, at(len - t, 0.14), [0, 0, -k * a], [0.05, 0.04, long]);
      for (let i = 0; i < 9; i++) { const p = at(0.4 + r() * (len - 1.6), 0.28); b.add(GEO.ballLow, 0xffffff, [p[0], p[1], (r() - 0.5) * (long - 1.4)], [0, 0, -k * a], [0.35 + r() * 0.3, 0.09, 0.4 + r() * 0.4]); }
      for (let i = 0; i < (HIGH ? 24 : 12); i++) { const l = 0.14 + r() * 0.3, p = at(len - 0.05, 0); b.add(GEO.cone, 0xcfeaff, [p[0], p[1] - l / 2, (i / (HIGH ? 23 : 11) - 0.5) * (long - 0.2)], [Math.PI, 0, 0], [0.05, l, 0.05]); }
    }
    b.add(GEO.cyl, 0xffffff, [0, H + up + 0.24, 0], [Math.PI / 2, 0, 0], [0.17, long - 0.1, 0.17]).add(GEO.box, 0x9c5a4a, [0.95, H + up + 0.2, h.w * 0.5], [0, 0, 0], [0.62, 1.7, 0.62]).add(GEO.box, 0x7d4438, [0.95, H + up + 1.02, h.w * 0.5], [0, 0, 0], [0.74, 0.14, 0.74]).add(GEO.box, 0xffffff, [0.95, H + up + 1.14, h.w * 0.5], [0, 0, 0], [0.7, 0.14, 0.7]);
  }
});

(() => {
  const { W, D, R, ROUND, SOLID, HOUSES } = Heiss, THICK = 0.17, BODY = 0.5, RUN = 5.9, HOT = 7;
  // Schiebt eine Figur aus Wänden, Möbeln und Hindernissen heraus und zurück auf den Platz
  const once = p => {
    for (const [x, z, q] of ROUND) { const dx = p.x - x, dz = p.z - z, m = q + BODY; if (Math.abs(dx) >= m || Math.abs(dz) >= m) continue; const d = Math.hypot(dx, dz) || 0.01; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
    for (const [ax, az, bx, bz] of SOLID) { const dx = p.x - clamp(p.x, ax, bx), dz = p.z - clamp(p.z, az, bz), m = THICK + BODY, d = Math.hypot(dx, dz) || 0.01; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
    p.x = clamp(p.x, -W, W); p.z = clamp(p.z, -D, D); const ex = Math.max(Math.abs(p.x) - W + R, 0), ez = Math.max(Math.abs(p.z) - D + R, 0), e = Math.hypot(ex, ez); if (e > R) { p.x -= Math.sign(p.x) * ex * (1 - R / e); p.z -= Math.sign(p.z) * ez * (1 - R / e); }
  }, keep = p => { once(p); once(p); };
  // Steht eine Wand zwischen zwei Figuren? Sonst könnte man die Bombe durch die Wand weitergeben
  const blocked = (a, b) => SOLID.some(([ax, az, bx, bz]) => { if (ax === bx) { if ((a.x - ax) * (b.x - ax) >= 0) return false; const z = a.z + (b.z - a.z) * (ax - a.x) / (b.x - a.x); return z > az - THICK && z < bz + THICK; } if ((a.z - az) * (b.z - az) >= 0) return false; const x = a.x + (b.x - a.x) * (az - a.z) / (b.z - a.z); return x > ax - THICK && x < bx + THICK; });

  // --- Wegsuche der Computergegner auf einem Raster ---
  const T = 0.5, C = Math.round(W * 2 / T) + 1, L = Math.round(D * 2 / T) + 1, N = C * L, cx = k => (k % C) * T - W, cz = k => Math.floor(k / C) * T - D, cell = (x, z) => clamp(Math.round((z + D) / T), 0, L - 1) * C + clamp(Math.round((x + W) / T), 0, C - 1);
  const FREE = Uint8Array.from({ length: N }, (_, k) => { const p = { x: cx(k), z: cz(k) }; once(p); return Math.hypot(p.x - cx(k), p.z - cz(k)) < 0.12 ? 1 : 0; }), ROOM = Int8Array.from({ length: N }, (_, k) => Heiss.inside({ x: cx(k), z: cz(k) })), OPEN = [...FREE.keys()].filter(k => FREE[k]), queue = new Int32Array(N);
  const near = k => { if (FREE[k]) return k; const x = cx(k), z = cz(k); let best = k, d = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const n = cell(x + i * T, z + j * T), e = i * i + j * j; if (FREE[n] && e < d) { d = e; best = n; } } return best; };
  // Entfernung jedes Feldes von einem Punkt, in Schritten
  const field = (x, z) => {
    const f = new Int16Array(N).fill(-1), start = near(cell(x, z)); let a = 0, b = 0; f[start] = 0; queue[b++] = start;
    while (a < b) { const k = queue[a++], i = k % C, j = Math.floor(k / C), v = f[k] + 1, go = n => { if (FREE[n] && f[n] < 0) { f[n] = v; queue[b++] = n; } }, l = i > 0, r = i < C - 1, u = j > 0, d = j < L - 1; if (l) go(k - 1); if (r) go(k + 1); if (u) go(k - C); if (d) go(k + C); if (l && u && FREE[k - 1] && FREE[k - C]) go(k - C - 1); if (r && u && FREE[k + 1] && FREE[k - C]) go(k - C + 1); if (l && d && FREE[k - 1] && FREE[k + C]) go(k + C - 1); if (r && d && FREE[k + 1] && FREE[k + C]) go(k + C + 1); }
    return f;
  };
  const straight = (x, z, k) => { const dx = cx(k) - x, dz = cz(k) - z, n = Math.ceil(Math.hypot(dx, dz) / 0.3); for (let i = 1; i <= n; i++) if (!FREE[cell(x + dx * i / n, z + dz * i / n)]) return false; return true; };
  const down = (f, k) => { const i = k % C, j = Math.floor(k / C); let best = k; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (i + a < 0 || i + a >= C || j + b < 0 || j + b >= L) continue; const n = k + b * C + a; if (f[n] >= 0 && f[n] < f[best] && (!a || !b || FREE[k + a] && FREE[k + b * C])) best = n; } return best; };
  // Nächster Wegpunkt zum Ziel (f = Entfernung vom Ziel), so weit vorne, wie der Weg gerade ist
  const ahead = (p, f) => { let k = near(cell(p.x, p.z)), out = k; for (let i = 0; i < 14 && f[k] > 0; i++) { k = down(f, k); if (i < 2 || straight(p.x, p.z, k)) out = k; else break; } return out; };
  // Dasselbe rückwärts: f = Entfernung von der Figur selbst
  const toward = (p, f, goal) => { let k = goal; for (let i = 0; i < 80 && f[k] > 2 && !straight(p.x, p.z, k); i++) k = down(f, k); return k; };
  let hotKey = -1, hot = null; const danger = big => { const k = cell(big.x, big.z); if (k !== hotKey) { hotKey = k; hot = field(big.x, big.z); } return hot; };

  MiniGames.register({
    id: 'heiss', name: 'Heiße Bombe', icon: '🧨', kind: 'action', short: 'Gib die Bombe schnell weiter', ctl: { type: 'stick', btn: 'Sprinten', cls: 'unten', hint: 'Links laufen, rechts kurz sprinten. In den vier Häusern kannst du dich verstecken.' },
    text: 'Eine Figur bekommt eine brennende Bombe. Berühre jemand anderen, dann hat der sie. Lauf weg oder versteck dich in einem der Häuser: Unter dem Dach sieht dich von draußen niemand. Je schneller die Bombe blinkt, desto knapper wird es. Wer sie beim Knall trägt, verliert ein Herz. Bis zu fünft hat jeder zwei Herzen, mit mehr Figuren nur eins. Wer zuletzt übrig ist, gewinnt.',
    make: n => ({ t: 0, h: -1, l: -1, w: 1.8, b: 0, u: 0, p: MG.ring(n, 5, () => ({ life: n > 5 ? 1 : 2, cd: 0, da: 0, st: 0, im: 0 })) }),   // h: wer die Bombe hat, l: wen es zuletzt traf, b: Restzeit, u: 0 bis 1 wie weit die Lunte ist
    step(s, dt, I, E) {
      s.t += dt; const on = MG.alive(s);
      s.p.forEach((p, i) => {
        if (p.out) return; p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); p.st = Math.max(0, p.st - dt); p.im = Math.max(0, p.im - dt); if (I[i].p && !p.cd && !p.st) { p.cd = 2.4; p.da = 0.3; E.ev('dash', p, i); }
        if (p.da) { p.x += Math.sin(p.r) * 11.5 * dt; p.z += Math.cos(p.r) * 11.5 * dt; } else MG.drive(p, p.st ? { x: 0, y: 0 } : I[i], i === s.h ? HOT : RUN, 11, dt); keep(p);
      });
      if (s.h < 0) { s.w -= dt; if (s.w <= 0) { const l = s.p.map((p, i) => i).filter(i => !s.p[i].out && i !== s.l); s.h = pick2(l); s.f = s.b = rnd(10, 16); s.u = 0; E.ev('heiss', s.p[s.h], s.h); } }
      else {
        const p = s.p[s.h]; s.b -= dt; s.u = clamp(1 - s.b / s.f, 0, 1);
        if (s.b <= 0) {
          p.life--; s.l = s.h; s.h = -1; s.w = 2.2; s.u = 0; E.ev('peng', p, s.l); if (!p.life) { p.out = s.t; E.ev('out', p, s.l); } else p.st = 1.1;
          for (const q of on) if (q !== p && !blocked(p, q)) { const d = MG.dist(p, q); if (d < 4) { q.vx += (q.x - p.x) / (d || 1) * 9; q.vz += (q.z - p.z) / (d || 1) * 9; } }
        } else if (!p.st) { const k = s.p.findIndex((q, j) => j !== s.h && !q.out && !q.im && MG.dist(p, q) < 1.4 && !blocked(p, q)); if (k >= 0) { p.im = 1.1; s.h = k; s.p[k].st = 0.45; s.p[k].da = 0; s.b = Math.max(s.b, 0.9); E.ev('weiter', s.p[k], k); } }
      }
      const live = MG.alive(s); for (let i = 0; i < live.length; i++) for (let k = i + 1; k < live.length; k++) if (!blocked(live[i], live[k])) MG.apart([live[i], live[k]], 1.15); live.forEach(keep); return live.length < 2;
    },
    // Computergegner sehen nicht in Häuser hinein: Sie suchen dort, wo sie jemanden zuletzt gesehen haben
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (p.out || p.st) return {}; m.w ??= rnd(0.88, 1); m.seen ||= {}; const room = Heiss.inside(p), sees = q => { const h = Heiss.inside(q); return h < 0 || h === room || MG.dist(p, q) < 2.4; }; let dash = false;
      s.p.forEach((q, j) => { if (j !== i && !q.out && (sees(q) || !m.seen[j])) m.seen[j] = { x: q.x, z: q.z, ok: true }; else if (m.seen[j]) m.seen[j].ok = false; });
      const role = s.h < 0 ? 'frei' : i === s.h ? 'jagd' : 'flucht'; if (role !== m.role) { m.role = role; m.t = 0; m.go = null; }
      if (!((m.t = (m.t || 0) - dt) > 0)) {
        m.t = rnd(0.2, 0.36); m.slow = 1;
        if (role === 'frei') { if (m.go == null || Math.hypot(cx(m.go) - p.x, cz(m.go) - p.z) < 1.2 || Math.random() < 0.05) { m.go = OPEN[Math.floor(Math.random() * OPEN.length)]; m.f = field(cx(m.go), cz(m.go)); } m.to = ahead(p, m.f); m.slow = 0.7; }
        else if (role === 'jagd') {
          const f = field(p.x, p.z), l = s.p.map((q, j) => j).filter(j => j !== i && !s.p[j].out), can = l.filter(j => !s.p[j].im), cost = j => f[near(cell(m.seen[j].x, m.seen[j].z))] + (m.seen[j].ok ? 0 : 5) + (j === m.aim ? -3 : 0), j = (can.length ? can : l).sort((a, b) => cost(a) - cost(b))[0]; if (j === undefined) return {}; m.aim = j;
          const q = s.p[j], e = m.seen[j], d = Math.hypot(e.x - p.x, e.z - p.z); if (!e.ok && d < 1.5) { const h = pick2(HOUSES.filter((_, k) => k !== room)); e.x = h.x; e.z = h.z; }
          const t = e.ok ? clamp(d / 10, 0, 0.6) : 0; m.to = toward(p, f, near(cell(e.x + q.vx * t, e.z + q.vz * t)));
        } else {   // Weglaufen: das Feld suchen, das man vor der Bombe erreicht und das am weitesten von ihr weg ist
          const big = s.p[s.h], b = danger(big), f = field(p.x, p.z), far = b[near(cell(p.x, p.z))]; if (!((m.mood = (m.mood || 0) - 1) > 0)) { m.mood = rnd(10, 26); m.hide = Math.random() < 0.45; } let best = -1e9, goal = near(cell(p.x, p.z));
          for (let n = Math.floor(Math.random() * 3); n < OPEN.length; n += 3) { const k = OPEN[n], o = f[k]; if (o < 0 || o > 26) continue; const lead = b[k] - o * 1.2, v = Math.min(b[k], 34) + Math.min(lead, 8) * 0.9 - o * 0.3 + (lead < 1 ? -30 : 0) + (ROOM[k] >= 0 ? (m.hide && far > 12 ? 9 : -3) : 0) + (k === m.go ? 2 : 0) + Math.random() * 1.5; if (v > best) { best = v; goal = k; } }
          m.go = goal; m.to = toward(p, f, goal); m.slow = far > 24 ? 0.6 : 1; m.near = far;
        }
      }
      const g = MG.toward(p, cx(m.to), cz(m.to), 0.3); if (role === 'jagd') { const q = s.p[m.aim], d = q ? MG.dist(p, q) : 9; if (q && !q.out && d < 3.6 && sees(q) && !blocked(p, q)) { const e = MG.toward(p, q.x + q.vx * 0.15, q.z + q.vz * 0.15, 0.05); g.x = e.x; g.y = e.y; dash = d > 1.7 && Math.random() < dt * 2.5; } } else if (role === 'flucht') dash = m.near < 6 && Math.random() < dt * 2.5;
      return { x: g.x * m.w * m.slow, y: g.y * m.w * m.slow, p: dash };
    },
    build(G) {
      Hof.build(G, 'markt', W + 0.4, D + 0.4); const r = seeded(505); G.huts = HOUSES.map(h => { const m = G.solid(b => Heiss.top(b, h, r), { alpha: 1 }); m.o = 1; return m; });
      G.bomb = Hof.bomb(G, 0xe0263c, 0.62); G.bomb.visible = false; const m = G.warn = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.32, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, opacity: 0.8, depthWrite: false })); m.position.y = 0.045; m.visible = false; G.scene.add(m);
      // Pfeil neben der eigenen Figur, der zur weit entfernten Bombe zeigt
      const a = G.hint = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1), new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, depthTest: false })); a.renderOrder = 4; a.visible = false; G.scene.add(a); const l = G.players.map((p, i) => i).filter(i => G.players[i].local); G.me = l.length === 1 ? l[0] : -1;
    },
    draw(G, s, dt) {
      Hof.draw(G); s.p.forEach((p, i) => { const has = i === s.h; G.place(i, p, dt, { hide: !!p.out, lean: p.da ? 0.4 : p.st && !has ? -0.3 : 0.05, up: has ? 1.5 : 0 }); G.chars[i].body.rotation.y = p.st && !has ? G.time * 12 : 0; });
      const rooms = s.p.map(p => (p.out ? -1 : Heiss.inside(p))); G.huts.forEach((m, k) => { const open = s.p.some((p, i) => G.players[i].local && rooms[i] === k); m.o = clamp(m.o + (open ? -dt : dt) * 5, 0, 1); m.material.opacity = m.o; m.visible = m.o > 0.01; m.castShadow = m.o > 0.5; });
      const p = s.p[s.h]; G.bomb.visible = G.warn.visible = !!p; G.hint.visible = false; if (!p) { G.at = null; return; }
      const roof = rooms[s.h] >= 0 ? G.huts[rooms[s.h]].o : 0, y = 2.55 + roof * 2.6 + (p.y || 0) + Math.abs(Math.sin(G.time * 8)) * 0.12, a = G.at; if (!a) { G.at = new THREE.Vector3(p.x, 7, p.z); G.bomb.beat = 0; } else { const k = Math.min(1, dt * 16); a.x += (p.x - a.x) * k; a.z += (p.z - a.z) * k; a.y += (y - a.y) * Math.min(1, dt * 9); }
      G.bomb.position.copy(G.at); const q = Hof.tickBomb(G, G.bomb, s.u, dt); G.bomb.scale.setScalar(q * (1 + s.u * 0.3)); G.warn.position.x = p.x; G.warn.position.z = p.z; G.warn.scale.setScalar(0.9 + (q - 1) * 2.4);
      if (Math.random() < dt * 24) G.fx.add({ p: new THREE.Vector3(G.at.x + 0.25, G.at.y + 1.7, G.at.z), v: new THREE.Vector3(rnd(-1.5, 1.5), rnd(1, 3), rnd(-1, 1)), size: 0.13, life: 0.4, color: 0xffc44a });
      const me = s.p[G.me]; if (me && !me.out && G.me !== s.h && MG.dist(me, p) > 7) { const w = Math.atan2(p.x - me.x, p.z - me.z), d = 1.75 + Math.sin(G.time * 6) * 0.12; G.hint.visible = true; G.hint.position.set(me.x + Math.sin(w) * d, 0.3, me.z + Math.cos(w) * d); G.hint.rotation.y = w; }
    },
    onEvent(G, type, i, x, y, z) {
      const mine = G.players[i] && G.players[i].local, v = new THREE.Vector3(x, y + 0.6, z);
      if (type === 'heiss') { Sound.play(mine ? 'bad' : 'event'); return true; } if (type === 'weiter') { Sound.play(mine ? 'bad' : 'hop'); G.fx.burst(v, 8, { color: 0xff7a4a, speed: 4, size: 0.18 }); return true; }
      if (type === 'peng') { Sound.play('boom'); G.fx.burst(v, 26, { color: 0xffb43a, speed: 8, size: 0.32 }); G.fx.burst(v, 16, { color: 0xff5a1a, speed: 5.5, size: 0.3 }); G.fx.burst(v, 12, { color: 0x5c5674, speed: 3.5, size: 0.42, life: 1.3 }); G.shake = 0.7; return true; }
    },
    // Allein an einem Gerät fährt die Kamera mit, sonst ist der ganze Platz zu sehen
    camera(G, s) {
      const p = s.p[G.me], wide = innerWidth > innerHeight; if (!p || p.out) return { x: 0, y: 0.6, z: wide ? 1.8 : 0, w: wide ? 37 : 35.5, d: 26.5, pitch: 1.02, k: 3 };
      const w = wide ? 25 : 17, d = wide ? 16 : 20; return { x: clamp(p.x, -Math.max(0, W + 1.5 - w / 2), Math.max(0, W + 1.5 - w / 2)), y: 0.6, z: clamp(p.z, -Math.max(0, D + 1.5 - d / 2), Math.max(0, D + 3.5 - d / 2)), w, d, pitch: 1.02, k: 4 };
    },
    score: (s, i) => ('❤️'.repeat(Math.max(0, s.p[i].life)) || 'raus') + (i === s.h ? ' 💣' : ''), result: s => survived(s, p => p.life)
  });
})();
