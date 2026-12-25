// Kulissen für Bomben legen (Burghof), Heiße Bombe (Marktplatz), Felder färben (Malerhof) und Puzzle (Werktisch im Malerhof).
// Das Schneefeld der Schneeballschlacht (mg_schnee.js) und der Wochenmarkt der Doppelgänger (mg_doppel.js) hängen sich hier ein.
// Häuser, Laternen und Bäume kommen von der großen Karte, Steine und Holz aus mg_lichtung.js.
'use strict';

const Hof = {
  // --- Boden: ein Bild von 40 x 40 Metern (große Plätze siehe BIG), es wird immer nur das zuletzt gebrauchte behalten ---
  BIG: { markt: 54, schnee: 58, basar: 50 },
  ground(kind, W, D, lamps) {
    if (this.tex) { if (this.texKind === kind) return this.tex; this.tex.dispose(); }
    const S = HIGH ? 2048 : this.BIG[kind] ? 1536 : 1024, L = this.BIG[kind] || 40, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded({ burg: 411, markt: 422, maler: 433, puzzle: 444, schnee: 455, basar: 466 }[kind]); c.width = c.height = S; g.scale(S / L, S / L); g.translate(L / 2, L / 2); g.lineCap = g.lineJoin = 'round';
    const blob = Lichtung.brush(g);
    for (let i = 0; i < 100; i++) blob((r() - 0.5) * 36, (r() - 0.5) * 34, 1.5 + r() * 3.5, 1 + r() * 2, i % 2 ? '168,184,226' : '255,255,255', 0.2 + r() * 0.16, r() * 3);
    // Ausgetretener Weg hinter dem Feld
    const path = x => -D - 2.1 + Math.sin(x * 0.4) * 0.2;
    for (let i = 0; i < 190; i++) { const x = -18 + i * 0.19; blob(x, path(x) + (r() - 0.5) * 0.6, 0.8 + r() * 0.5, 0.45 + r() * 0.3, '146,122,112', 0.17, r() * 3); if (i % 2) blob(x, path(x) + (r() - 0.5) * 0.7, 0.3 + r() * 0.4, 0.2 + r() * 0.2, '118,88,68', 0.26, r() * 3); }
    for (let i = 0; i < 76; i++) { const x = -18 + i * 0.47, k = i % 2 ? 1 : -1; g.fillStyle = 'rgba(92,80,104,.26)'; g.beginPath(); g.ellipse(x, path(x) + k * 0.2, 0.2, 0.09, 0, 0, 7); g.fill(); }
    this[kind + 'Floor'](g, blob, r, W, D);
    for (const [x, z] of lamps) blob(x, z + 0.3, 3, 2.5, '255,190,96', 0.42);
    g.globalCompositeOperation = 'destination-in'; g.setTransform(S, 0, 0, S, 0, 0); const e = g.createRadialGradient(0.5, 0.5, this.BIG[kind] ? 0.39 : 0.33, 0.5, 0.5, 0.5); e.addColorStop(0, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, 1, 1);
    const t = this.tex = new THREE.CanvasTexture(c); t.keep = true; this.texKind = kind; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4; return t;
  },
  // Festgetretene Erde mit Steinplatten: Jede Platte ist ein Feld, so sieht man, wie weit eine Bombe reicht
  burgFloor(g, blob, r, W, D) {
    const T = Bomben.T; g.fillStyle = '#8d8a9c'; g.beginPath(); g.roundRect(-W - 0.3, -D - 0.3, W * 2 + 0.6, D * 2 + 0.6, 0.4); g.fill();
    for (let j = 0; j < Bomben.R; j++) for (let i = 0; i < Bomben.C; i++) {
      const x = -W + i * T, z = -D + j * T, v = 178 + ((i + j) % 2 ? 0 : 20) + r() * 12; g.fillStyle = `rgb(${v - 4},${v},${v + 16})`; g.beginPath(); g.roundRect(x + 0.05, z + 0.05, T - 0.1, T - 0.1, 0.16); g.fill();
      g.save(); g.clip(); for (let k = 0; k < 5; k++) blob(x + r() * T, z + r() * T, 0.3 + r() * 0.6, 0.2 + r() * 0.4, k % 2 ? '120,122,146' : '236,242,255', 0.28, r() * 3);
      if (r() < 0.4) { let px = x + r() * T, pz = z + r() * T; g.strokeStyle = 'rgba(84,84,108,.55)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(px, pz); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 0.8; pz += (r() - 0.5) * 0.8; g.lineTo(px, pz); } g.stroke(); } g.restore();
    }
    for (let i = 0; i < 120; i++) { const s = r() < 0.5; blob(s ? (r() - 0.5) * W * 2 : (r() < 0.5 ? -W : W) + (r() - 0.5) * 0.6, s ? (r() < 0.5 ? -D : D) + (r() - 0.5) * 0.6 : (r() - 0.5) * D * 2, 0.4 + r() * 0.8, 0.3 + r() * 0.4, '247,250,255', 0.6, r() * 3); }
    for (let i = 0; i < 60; i++) blob((r() - 0.5) * W * 2, (r() - 0.5) * D * 2, 0.3 + r() * 0.5, 0.15 + r() * 0.3, '250,252,255', 0.45, r() * 3);
  },
  // Kopfsteinpflaster in Reihen, zum Rand hin liegt immer mehr Schnee
  marktFloor(g, blob, r, W, D) {
    g.fillStyle = '#77758a'; g.beginPath(); g.roundRect(-W - 0.3, -D - 0.3, W * 2 + 0.6, D * 2 + 0.6, Heiss.R + 0.7); g.fill();
    const h = 0.5; for (let j = 0, z = -D - 0.6; z < D + 0.6; z += h, j++) for (let x = -W - 1 + (j % 2) * 0.3; x < W + 0.8;) {
      const w = 0.46 + r() * 0.24, e = Heiss.edge(x + w / 2, z + 0.25); if (e < 0.6) { const v = 142 + r() * 48, m = r() < 0.18 ? 14 : 0; g.fillStyle = `rgb(${v + m},${v},${v + 14 - m})`; g.beginPath(); g.roundRect(x + 0.03, z + 0.03 + (r() - 0.5) * 0.04, w - 0.06, h - 0.07, 0.15); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(x + w * 0.42, z + 0.16, w * 0.26, 0.07, 0, 0, 7); g.fill(); } x += w;
    }
    for (let i = 0; i < 340; i++) { const [px, pz] = Heiss.rim(r(), 1.3 - r() * 2.2); blob(px, pz, 0.5 + r() * 0.8, 0.35 + r() * 0.4, '246,249,255', 0.5, r() * 3); }
    for (let i = 0; i < 90; i++) blob((r() - 0.5) * W * 1.8, (r() - 0.5) * D * 1.8, 0.3 + r() * 0.7, 0.15 + r() * 0.3, '248,251,255', 0.42, r() * 3);
    // Ausgetretene Wege zu den Türen
    for (const h of Heiss.HOUSES) for (const [x, z, , , , door] of Heiss.walls(h)) if (door) for (let i = 0; i < 16; i++) blob(lerp(x, x * 0.3, i / 16) + (r() - 0.5), lerp(z, z * 0.2, i / 16) + (r() - 0.5), 0.7, 0.45, '104,92,104', 0.16, r() * 3);
    for (const h of Heiss.HOUSES) blob(h.x, h.z + 0.4, h.w * 1.35, h.d * 1.4, '70,66,92', 0.4); for (const [x, z, q] of Heiss.THINGS) blob(x + 0.15, z + 0.2, q * 1.5, q * 1.3, '70,66,92', 0.35);
  },
  // Dunkle Fugen unter den Platten und bunte Kleckse im Schnee
  malerFloor(g, blob, r, W, D) {
    g.fillStyle = '#8f9cc4'; g.fillRect(-W, -D, W * 2, D * 2); const col = ['#e0263c', '#2a7be0', '#159a5f', '#ffb400', '#8747d6', '#d9468f'];
    for (let i = 0; i < 34; i++) { const side = i % 3, x = side === 0 ? -W - 1.2 - r() * 2 : side === 1 ? W + 1.2 + r() * 2 : (r() - 0.5) * W * 1.9, z = side === 2 ? (i % 2 ? D + 1 + r() * 0.9 : -D - 0.9 - r() * 0.5) : (r() - 0.5) * D * 2, q = 0.14 + r() * 0.3; g.fillStyle = col[i % 6]; g.globalAlpha = 0.85; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.283, v = q * (1 + 0.25 * Math.sin(a * 5 + i) + 0.12 * Math.sin(a * 9)); g.lineTo(x + Math.cos(a) * v, z + Math.sin(a) * v * 0.8); } g.fill(); for (let k = 0; k < 5; k++) { const a = r() * 6.28, d = q * (1.5 + r()); g.beginPath(); g.arc(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.03 + r() * 0.05, 0, 7); g.fill(); } g.globalAlpha = 1; }
  },

  // Großer Werktisch aus Dielen mit Maserung und Farbspritzern
  puzzleFloor(g, blob, r, W, D) {
    this.malerFloor(g, blob, r, W, D); const n = 9, h = D * 2 / n; for (let j = 0; j < n; j++) for (let x = -W - r() * 4; x < W;) { const w = 4 + r() * 4, a = Math.max(-W, x), e = Math.min(W, x + w), z = -D + j * h, v = r() * 26; g.save(); g.beginPath(); g.rect(a, z, e - a, h); g.clip(); g.fillStyle = `rgb(${142 + v},${100 + v * 0.9},${66 + v * 0.7})`; g.fillRect(a, z, e - a, h); for (let k = 0; k < 11; k++) { const y = z + r() * h; g.strokeStyle = k % 2 ? 'rgba(84,52,30,.28)' : 'rgba(214,172,124,.24)'; g.lineWidth = 0.02 + r() * 0.03; g.beginPath(); g.moveTo(a, y); for (let q = a; q < e; q += 0.6) g.lineTo(q + 0.6, y + Math.sin(q * 1.3 + k) * 0.05); g.stroke(); } if (r() < 0.6) { const kx = a + r() * (e - a), kz = z + h * (0.3 + r() * 0.4); for (const [q, c] of [[0.17, 'rgba(84,50,28,.5)'], [0.1, 'rgba(58,34,20,.7)']]) { g.fillStyle = c; g.beginPath(); g.ellipse(kx, kz, q * 1.4, q, 0, 0, 7); g.fill(); } } g.strokeStyle = 'rgba(46,28,18,.75)'; g.lineWidth = 0.06; g.strokeRect(a, z, e - a, h); g.restore(); x += w; }
    const col = ['224,38,60', '42,123,224', '255,180,0', '21,154,95']; for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${col[i % 4]},.55)`; g.beginPath(); g.arc((r() - 0.5) * W * 2, (r() - 0.5) * D * 2, 0.03 + r() * 0.1, 0, 7); g.fill(); }
  },
  puzzle(...a) { this.maler(...a); },

  // --- Kleinteile, alle am Ursprung von b.at() ---
  barrel(b, s = 1, snow = true) { b.add(GEO.cyl, 0x8d6040, [0, 0.5 * s, 0], [0, 0, 0], [0.42 * s, s, 0.42 * s]).add(GEO.cyl, 0x99694a, [0, 0.5 * s, 0], [0, 0, 0], [0.47 * s, 0.5 * s, 0.47 * s]); for (const y of [0.2, 0.8]) b.add(GEO.cyl, 0x474d6e, [0, y * s, 0], [0, 0, 0], [0.478 * s, 0.08 * s, 0.478 * s]); if (snow) b.add(GEO.ball, 0xf8fbff, [0, s, 0], [0, 0, 0], [0.42 * s, 0.13 * s, 0.42 * s]); },
  // Holzkiste aus Brettern mit Rahmen, etwas Schnee obenauf. Die Rückseite fehlt, man sieht sie nie
  crate(b, s, h, r) {
    b.add(GEO.box, 0x7a5436, [0, h / 2, 0], [0, 0, 0], [s * 0.9, h * 0.96, s * 0.9]);
    for (let i = 0; i < 4; i++) for (const k of [0, 1, 3]) { const a = k * Math.PI / 2, y = (i + 0.5) / 4 * h, q = s * 0.46; b.add(GEO.box, [0xb98452, 0xa9764a, 0xc18e5b, 0xae7c4d][(i + k) % 4], [Math.sin(a) * q, y, Math.cos(a) * q], [0, a, (r() - 0.5) * 0.02], [s * 0.86, h / 4 - 0.03, 0.05]); }
    for (const k of [0, 1, 3]) { const a = k * Math.PI / 2, q = s * 0.485; for (const e of [-1, 1]) b.add(GEO.box, 0x8a5c39, [Math.sin(a) * q + Math.cos(a) * e * s * 0.42, h / 2, Math.cos(a) * q - Math.sin(a) * e * s * 0.42], [0, a, 0], [s * 0.13, h, 0.07]); b.add(GEO.box, 0x8a5c39, [Math.sin(a) * q, h / 2, Math.cos(a) * q], [0, a, Math.atan2(h, s) * 0.92], [s * 1.02, 0.12, 0.06]); }
    for (let i = 0; i < 4; i++) b.add(GEO.box, i % 2 ? 0xbd8956 : 0xad7a4b, [(-0.375 + i * 0.25) * s * 0.94, h, 0], [0, 0, 0], [s * 0.22, 0.06, s * 0.94]);
    for (const [x, z, w, d, y] of [[-0.12, -0.14, 0.38, 0.33, 0.11], [0.2, -0.2, 0.28, 0.27, 0.09], [-0.22, 0.16, 0.25, 0.27, 0.08], [0.16, 0.1, 0.24, 0.2, 0.07]]) b.add(GEO.ballLow, 0xf8fbff, [x * s, h + 0.02, z * s], [0, x * 9, 0], [s * w, y, s * d]);
  },
  // Eisblock, der am Ende herunterfällt
  block(b, s) { b.add(GEO.box, 0x9fc9ea, [0, 0.62, 0], [0, 0, 0], [s, 1.24, s]).add(GEO.box, 0xc4e2f7, [0, 0.66, 0], [0, 0, 0], [s * 1.02, 0.9, s * 0.8]).add(GEO.box, 0xc4e2f7, [0, 0.66, 0], [0, 0, 0], [s * 0.8, 0.9, s * 1.02]).add(GEO.box, 0xffffff, [0, 1.26, 0], [0, 0, 0], [s * 0.98, 0.14, s * 0.98]).add(GEO.ball, 0xffffff, [0, 1.3, 0], [0, 0, 0], [s * 0.42, 0.14, s * 0.4]); },
  hay(b, q, r) {
    const roll = (x, y, z, a) => { b.add(GEO.cyl, 0xd9b45c, [x, y, z], [Math.PI / 2, 0, a], [0.62, 1.15, 0.62]); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.add(GEO.cyl, i % 2 ? 0xe6c878 : 0xbf9848, [x, y, z + e * (0.575 + i * 0.006)], [Math.PI / 2, 0, 0], [0.56 - i * 0.14, 0.02, 0.56 - i * 0.14]); for (const e of [-0.3, 0.3]) b.add(GEO.cyl, 0x9c7a3a, [x, y, z + e], [Math.PI / 2, 0, 0], [0.632, 0.05, 0.632]); };
    roll(0, 0.6, 0, 0); b.add(GEO.ball, 0xf8fbff, [0, 1.17, 0], [0, 0, 0], [0.4, 0.13, 0.52]); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = q * (0.75 + r() * 0.4); b.add(GEO.box, i % 2 ? 0xe0bf6c : 0xc9a455, [Math.cos(a) * d, 0.04, Math.sin(a) * d], [0, r() * 3, 0], [0.4, 0.025, 0.035]); }
  },
  // Steinbrunnen mit gefrorenem Wasser und Eiszapfen
  fountain(b, r) {
    Lichtung.drift(b, 0, 0, 1.95, 1.85, 0.12); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; for (let y = 0; y < 2; y++) b.add(GEO.box, [0x8d90a8, 0x9ea1b8, 0x7f829b][(i + y) % 3], [Math.cos(a + y * 0.2) * 1.32, 0.19 + y * 0.34, Math.sin(a + y * 0.2) * 1.32], [0, -a - y * 0.2 + Math.PI / 2, 0], [0.53, 0.33, 0.34]); b.add(GEO.ball, 0xf8fbff, [Math.cos(a) * 1.33, 0.72, Math.sin(a) * 1.33], [0, -a, 0], [0.2, 0.08 + r() * 0.04, 0.3]); }
    b.add(MG.disc, 0xa9d6f3, [0, 0.5, 0], [0, 0, 0], [1.2, 0.06, 1.2]).add(MG.disc, 0xd2ebfa, [0.1, 0.52, 0.1], [0, 0, 0], [0.8, 0.06, 0.8]);
    b.add(GEO.cyl, 0x8d90a8, [0, 0.95, 0], [0, 0, 0], [0.2, 0.95, 0.2]).add(GEO.cyl, 0x9ea1b8, [0, 0.62, 0], [0, 0, 0], [0.32, 0.2, 0.32]).add(GEO.cone, 0x9ea1b8, [0, 1.36, 0], [Math.PI, 0, 0], [0.72, 0.34, 0.72]).add(GEO.cyl, 0xaeb1c6, [0, 1.55, 0], [0, 0, 0], [0.74, 0.1, 0.74]).add(MG.disc, 0xc4e4f8, [0, 1.6, 0], [0, 0, 0], [0.62, 0.04, 0.62]).add(GEO.cyl, 0x8d90a8, [0, 1.8, 0], [0, 0, 0], [0.09, 0.5, 0.09]).add(GEO.ball, 0xffc62e, [0, 2.12, 0], [0, 0, 0], 0.15).add(GEO.ball, 0xf8fbff, [0, 2.23, 0], [0, 0, 0], [0.13, 0.06, 0.13]);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, h = 0.22 + r() * 0.42; b.add(GEO.cone, i % 2 ? 0xbfe3f8 : 0xe2f3fd, [Math.cos(a) * 0.72, 1.5 - h / 2, Math.sin(a) * 0.72], [Math.PI, 0, 0], [0.05, h, 0.05]); }
  },
  // Farbeimer, offen und bis zum Rand gefüllt
  bucket(b, color, s = 1) { b.add(GEO.cyl, 0xb9c3da, [0, 0.3 * s, 0], [0, 0, 0], [0.3 * s, 0.6 * s, 0.3 * s]).add(GEO.cyl, 0x8f9bb8, [0, 0.58 * s, 0], [0, 0, 0], [0.325 * s, 0.06 * s, 0.325 * s]).add(GEO.cyl, 0x8f9bb8, [0, 0.04 * s, 0], [0, 0, 0], [0.315 * s, 0.06 * s, 0.315 * s]).add(GEO.cyl, color, [0, 0.6 * s, 0], [0, 0, 0], [0.275 * s, 0.04 * s, 0.275 * s]).add(GEO.cyl, color, [0, 0.33 * s, 0], [0, 0, 0], [0.308 * s, 0.26 * s, 0.308 * s]).add(GEO.hook, 0x5d688a, [0, 0.58 * s, 0], [0.5, 0, 0], [0.29 * s, 0.32 * s, 0.1 * s]); for (const a of [0.4, 2.2, 3.9]) b.add(GEO.ballLow, color, [Math.sin(a) * 0.31 * s, 0.5 * s, Math.cos(a) * 0.31 * s], [0, 0, 0], [0.05 * s, 0.13 * s, 0.05 * s]); },

  // --- Aufbau. kind: burg, markt oder maler. W und D: halbe Größe des Felds ---
  build(G, kind, W, D) {
    const L = Lichtung, r = seeded({ burg: 61, markt: 72, maler: 83, puzzle: 94, schnee: 105, basar: 116 }[kind]), { w, flat, taken } = L.kit(), back = -D - 3.3, lamps = [[-W - 1.8, back], [-W * 0.36, back - 0.2], [W * 0.36, back - 0.2], [W + 1.8, back], [-W - 2.3, D - 1.4], [W + 2.3, D - 1.4]]; lamps.forEach(l => w.lamp(...l));
    for (const [i, k] of [[0, 1], [1, 2], [2, 3]]) w.bulbs(flat(0, 0), [lamps[i][0], 2.85, lamps[i][1]], [lamps[k][0], 2.85, lamps[k][1]], 9, 0.55);
    const b = flat(0, 0), col = { burg: [[0xc9b48f, 0x9c2f3d], [0xb7a6b8, 0x31507e]], markt: [[0xe8b25a, 0x1f7a5a], [0xd9655b, 0x31507e]], maler: [[0x9fc7d8, 0x9c2f3d], [0xf0d48a, 0x5b3f8c]], puzzle: [[0x9fc7d8, 0x9c2f3d], [0xf0d48a, 0x5b3f8c]], schnee: [[0xd98a5b, 0x31507e], [0xa9c4b4, 0x9c2f3d]], basar: [[0xe9c98f, 0x9c2f3d], [0x9db7cf, 0x4a3a5e]] }[kind];
    w.house(-8.8, back - 4.6, 0.16, 1.15, ...col[0]); w.house(9, back - 4.8, -0.2, 1.15, ...col[1]); this[kind](G, w, b, flat, taken, r, W, D, back);
    // Büsche, Steine, Schneewehen und Gras am Rand, vorne nur niedrige
    flat(0, 0); for (const [x, z, s] of [[-W - 3.4, -D * 0.5, 1.1], [W + 3.5, -D * 0.4, 1.1], [-W - 3.2, D * 0.35, 1], [W + 3.2, D * 0.3, 1.1], [-W * 0.75, D + 2.4, 0.7], [W * 0.7, D + 2.4, 0.75], [-4, back - 3.2, 1], [4.2, back - 3.4, 0.9]]) { L.bush(b, x, z, s, r); taken([x, z, s]); }
    for (const [x, z, s] of [[-W - 4.8, -0.6, 1.2], [-W - 4, 0.4, 0.5], [W + 4.9, -1.8, 1.2], [W + 4, -0.8, 0.5], [-W * 0.3, D + 2.3, 0.4], [-W * 0.3 + 0.7, D + 2.5, 0.28], [W * 0.25, D + 2.4, 0.45]]) { L.stone(b, x, z, s, s, s * 0.9, r, Math.round(s * 10)); taken([x, z, s]); }
    for (let i = 0; i < 18; i++) L.drift(b, (r() - 0.5) * W * 2.3, D + 1.7 + r() * 1.6, 0.9 + r(), 0.4 + r() * 0.3, 0.12 + r() * 0.08); for (let i = 0; i < 12; i++) L.tuft(b, (r() - 0.5) * W * 2.3, i % 2 ? D + 1.6 + r() * 1.2 : back + 0.3 - r() * 0.8, r, 1);
    let trees = 0; for (let i = 0; i < 1500 && trees < 62; i++) { const x = (r() * 2 - 1) * 32, z = -31 + r() * 38, s = 1 + r() * 0.75; if (Math.abs(x) < W + 3.6 && z > back - 3.4 || z > 0 && Math.abs(x) < W + 5.5 || w.occupied.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + s * 0.85)) continue; w.tree(x, z, s, trees++); taken([x, z, s * 0.75]); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(this.BIG[kind] || 40, this.BIG[kind] || 40).rotateX(-Math.PI / 2), GFX.snow(new THREE.MeshStandardMaterial({ map: this.ground(kind, W, D, lamps), transparent: true, depthWrite: false, roughness: 0.9 }), 0.35, 0.3)); floor.receiveShadow = true; floor.renderOrder = -1; G.scene.add(floor); L.finish(G, w);
  },
  // Burghof: Mauer aus Feldsteinen, Wachturm, Pulverfässer und Kugelstapel
  burg(G, w, b, flat, taken, r, W, D, back) {
    const L = Lichtung; flat(0, 0); const row = (x1, z1, x2, z2, h) => { const l = Math.hypot(x2 - x1, z2 - z1), n = Math.round(l / 0.92); for (let i = 0; i <= n; i++) { const t = i / n, s = 0.5 + r() * 0.1; L.stone(b, lerp(x1, x2, t) + (r() - 0.5) * 0.1, lerp(z1, z2, t) + (r() - 0.5) * 0.1, s, h * (0.85 + r() * 0.3), s, r, i); } };
    const x = W + 0.62, z = D + 0.62; row(-x, -z, x, -z, 1.05); row(-x, z, x, z, 0.6); row(-x, -z + 0.9, -x, z - 0.9, 0.85); row(x, -z + 0.9, x, z - 0.9, 0.85);
    // Turm mit Zinnen und Fahne
    flat(0, back - 4.8); b.add(GEO.cyl, 0x9396ad, [0, 1.9, 0], [0, 0, 0], [1.55, 3.8, 1.55]).add(GEO.cyl, 0x7f829b, [0, 0.2, 0], [0, 0, 0], [1.72, 0.5, 1.72]).add(GEO.cyl, 0x7f829b, [0, 3.7, 0], [0, 0, 0], [1.75, 0.35, 1.75]);
    for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) { if (r() < 0.45) continue; const a = (i + (y % 2) / 2) / 9 * 6.283; b.add(GEO.box, [0x868aa3, 0xa3a6bb, 0x9094ab][(i + y) % 3], [Math.sin(a) * 1.53, 0.55 + y * 0.34, Math.cos(a) * 1.53], [0, a, 0], [0.6, 0.27, 0.12]); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.add(GEO.box, 0x9396ad, [Math.sin(a) * 1.55, 4.15, Math.cos(a) * 1.55], [0, a, 0], [0.62, 0.6, 0.36]).add(GEO.ball, 0xf8fbff, [Math.sin(a) * 1.55, 4.46, Math.cos(a) * 1.55], [0, a, 0], [0.32, 0.1, 0.2]); }
    b.add(GEO.box, 0x4e3524, [0, 0.95, 1.5], [0, 0, 0], [0.95, 1.6, 0.2]).add(GEO.cyl, 0x4e3524, [0, 1.75, 1.5], [Math.PI / 2, 0, 0], [0.475, 0.2, 0.475]).add(GEO.ball, 0xffc62e, [0.3, 0.95, 1.62], [0, 0, 0], 0.06).add(GEO.cyl, 0x7b563c, [0, 5, 0], [0, 0, 0], [0.06, 2.6, 0.06]).add(GEO.ball, 0xffc62e, [0, 6.3, 0], [0, 0, 0], 0.12); taken([0, back - 4.8, 2.4]);
    w.bright.at(0, 0, back - 4.8).add(GEO.box, 0xffd27a, [0, 2.75, 1.54], [0, 0, 0], [0.4, 0.55, 0.08]); w.glows.push([new THREE.Vector3(0, 2.75, back - 3), 0xffb050, 2.4]);
    const cloth = new THREE.PlaneGeometry(1.5, 0.9, 8, 1).translate(0.75, 0, 0); G.flag = G.mesh(cloth, 0xe0263c, { side: THREE.DoubleSide }); G.flag.position.set(0, 5.75, back - 4.8);
    // Kugelstapel und Fässer
    for (const [px, pz] of [[-5.6, back - 1.1], [5.4, back - 1.2], [W + 2.6, -D * 0.05]]) { flat(px, pz, r()); for (const [bx, by, bz] of [[-0.36, 0.3, -0.2], [0.36, 0.3, -0.2], [0, 0.3, 0.42], [0, 0.86, 0]]) b.add(GEO.ball, 0x343a55, [bx, by, bz], [0, 0, 0], 0.35); b.add(GEO.ball, 0xf8fbff, [0, 1.17, 0], [0, 0, 0], [0.2, 0.07, 0.2]); taken([px, pz, 1.2]); }
    for (const [px, pz, s] of [[-7.4, back - 0.9, 1], [-6.9, back - 1.8, 1.1], [7.3, back - 1.1, 1.05], [-W - 2.7, -D * 0.05, 1]]) { flat(px, pz, r() * 3); this.barrel(b, s); taken([px, pz, 1]); }
  },
  // Marktplatz: Buden, geschmückte Tanne, Sitzbänke
  markt(G, w, b, flat, taken, r, W, D, back) {
    const L = Lichtung; w.stall(-4.6, back - 2.1, 0.1, 0xe0263c); w.stall(4.6, back - 2.1, -0.1, 0x1f9d5c); taken([-4.6, back - 2.1, 1.8], [4.6, back - 2.1, 1.8]); w.snowman(-W - 2.6, -D * 0.1, 1, 0.9, 0xe0263c); w.snowman(W + 2.7, -D * 0.05, 1.05, -0.9, 0x2a7be0);
    w.tree(0, back - 3.4, 2.1, 1); taken([0, back - 3.4, 2.2]); const c = [0xff4757, 0xffd23f, 0x3ddc84, 0x4aa8ff, 0xff7ad9]; w.bright.at(0, 0, back - 3.4); for (let i = 0; i < 34; i++) { const y = i / 34, a = i * 2.4, q = 2.05 * (1 - y * 0.86); w.bright.add(GEO.ballLow, c[i % 5], [Math.cos(a) * q, 1.7 + y * 4.1, Math.sin(a) * q], [0, 0, 0], 0.1); } w.glows.push([new THREE.Vector3(0, 3.4, back - 1.6), 0xffb050, 6]);
    for (const [x, a] of [[-1.9, 0.12], [1.9, -0.12]]) { flat(x, back - 0.9, a); for (let i = 0; i < 3; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x98683f, [0, 0.44, -0.2 + i * 0.2], [0, 0, 0], [1.7, 0.07, 0.17]); for (const k of [-1, 1]) b.add(GEO.box, 0x474d6e, [k * 0.65, 0.22, 0], [0, 0, 0], [0.08, 0.44, 0.5]); b.add(GEO.ball, 0xf8fbff, [0.25, 0.49, 0], [0, 0, 0], [0.5, 0.07, 0.26]); }
    // Rand aus Steinen und Balken, vorne offen
    flat(0, 0); for (let i = 0; i < 74; i++) { const [px, pz] = Heiss.rim(i / 74, 1.15), s = 0.24 + r() * 0.16; L.stone(b, px, pz, s, s * 1.2, s, r, i); }
    for (const [kx, kz, s] of [[-W - 2.4, D * 0.62, 0.9], [W + 2.5, D * 0.6, 0.9]]) { flat(kx, kz - 1.6, 0.4); this.crate(b, s, s * 0.85, r); flat(kx + 0.25, kz - 0.5, 0.1); this.crate(b, s * 0.8, s * 0.7, r); taken([kx, kz - 1, 1.6]); }
    for (const h of Heiss.HOUSES) Heiss.base(b, h, flat, r);
    for (const [x, z, q, kind] of Heiss.THINGS) { flat(x, z, x * 0.6); if (kind === 'brunnen') this.fountain(b, r); else if (kind === 'kiste') this.crate(b, 1.2, 1.05, r); else if (kind === 'heu') this.hay(b, q, r); else { this.barrel(b, 1.15); b.at(x + 0.2, 0, z + 0.5); L.stone(b, x + 0.55, z + 0.42, 0.16, 0.2, 0.16, r, 1); } }
  },
  // Malerhof: Farbeimer, Leiter, Staffelei, Pinsel und ein Rahmen aus Balken
  maler(G, w, b, flat, taken, r, W, D, back) {
    const L = Lichtung, col = [0xe0263c, 0x2a7be0, 0x159a5f, 0xffb400, 0x8747d6, 0xd9468f];
    const beam = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), m = Math.round(l / 2.2), q = l / m; flat(x1, z1, Math.atan2(x2 - x1, z2 - z1)); for (let i = 0; i < m; i++) { const z = (i + 0.5) * q; b.add(GEO.box, [0x9a6a45, 0x8a5c3c, 0xa5754d][i % 3], [0, 0.14, z], [0, 0, 0], [0.4, 0.34, q - 0.03]).add(GEO.ball, 0xf8fbff, [0, 0.3, z + (r() - 0.5) * 0.4], [0, 0, 0], [0.22, 0.08, q * (0.34 + r() * 0.12)]); } }, x = W + 0.24, z = D + 0.24;
    beam(-x, -z, x, -z); beam(-x, z, x, z); beam(-x, -z, -x, z); beam(x, -z, x, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { flat(sx * x, sz * z); b.add(GEO.cyl, 0x75513a, [0, 0.24, 0], [0, 0, 0], [0.3, 0.55, 0.3]).add(GEO.ball, 0xf8fbff, [0, 0.52, 0], [0, 0, 0], [0.31, 0.13, 0.31]); }
    [[-W - 1.5, -3.4, 1.2], [-W - 2.3, -2.6, 1], [-W - 1.6, 2.6, 1.1], [W + 1.5, -3.2, 1.1], [W + 2.2, -2.3, 1.2], [W + 1.6, 2.4, 1], [-3.2, back - 0.6, 1.1], [-2.3, back - 0.9, 1.2], [3, back - 0.7, 1.1]].forEach(([bx, bz, s], i) => { flat(bx, bz, r() * 3); this.bucket(b, col[i % 6], s); if (i % 2) b.add(GEO.cyl, 0xc79a68, [0.1 * s, 0.9 * s, 0], [0, 0, -0.35], [0.035, 0.9 * s, 0.035]).add(GEO.cyl, 0x8f9bb8, [0.25 * s, 1.32 * s, 0], [0, 0, -0.35], [0.05, 0.12, 0.05]); taken([bx, bz, 0.8]); });
    // Umgekippter Eimer mit Farbpfütze
    flat(5.4, back - 0.9, 0.7); b.add(GEO.cyl, 0xb9c3da, [0, 0.33, 0], [0, 0, Math.PI / 2], [0.33, 0.7, 0.33]).add(GEO.cyl, 0x2a7be0, [0.33, 0.31, 0], [0, 0, Math.PI / 2], [0.28, 0.06, 0.28]); for (const [px, pz, q] of [[0.8, 0.1, 0.5], [1.3, 0.25, 0.36], [1.1, -0.25, 0.3]]) b.add(MG.disc, 0x2a7be0, [px, 0.01, pz], [0, 0, 0], [q, 0.03, q * 0.75]);
    // Staffelei mit Landschaftsbild
    flat(0, back - 1.9, 0); for (const [x0, a] of [[-0.55, -0.16], [0.55, 0.16]]) b.add(GEO.cyl, 0x9a6a45, [x0, 1.15, 0], [-0.14, 0, a], [0.05, 2.4, 0.05]); b.add(GEO.cyl, 0x8a5c3c, [0, 1.1, -0.5], [0.35, 0, 0], [0.05, 2.3, 0.05]).add(GEO.box, 0x8a5c3c, [0, 0.86, 0.12], [0, 0, 0], [1.7, 0.09, 0.2]).add(GEO.box, 0xffffff, [0, 1.55, 0.06], [-0.14, 0, 0], [1.75, 1.25, 0.07]).add(GEO.box, 0x8fc9ee, [0, 1.73, 0.08], [-0.14, 0, 0], [1.6, 0.72, 0.05]).add(GEO.box, 0x3f9d63, [0, 1.19, 0.155], [-0.14, 0, 0], [1.6, 0.4, 0.05]).add(GEO.ball, 0xffb400, [0.45, 1.86, 0.08], [0, 0, 0], [0.16, 0.16, 0.05]); for (const [mx, s] of [[-0.4, 0.42], [0.1, 0.32]]) b.add(GEO.crystal, 0x6b78a8, [mx, 1.45, 0.11], [-0.14, 0, 0], [s, s, 0.04]); taken([0, back - 1.9, 1.6]);
    // Leiter am Haus
    flat(-6.1, back - 3.1, 0.16); for (const k of [-1, 1]) b.add(GEO.cyl, 0xa5754d, [k * 0.36, 1.5, 0], [-0.3, 0, 0], [0.05, 3.2, 0.05]); for (let i = 0; i < 7; i++) b.add(GEO.cyl, 0xc79a68, [0, 0.3 + i * 0.4, 0.37 - i * 0.123], [0, 0, Math.PI / 2], [0.035, 0.74, 0.035]);
    w.snowman(-W - 2.9, 0.1, 1, 0.9, 0x8747d6); w.snowman(W + 3, 0, 1.05, -0.9, 0xffb400);
  },
  draw(G) { if (!G.flag) return; const p = G.flag.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, Math.sin(x * 4 - G.time * 5) * 0.15 * x); } p.needsUpdate = true; },

  // Kugelbombe mit Zündschnur und Funken. m.spark flackert, m.shell leuchtet auf
  bomb(G, color, s) {
    const m = new THREE.Group(), shell = m.shell = new THREE.Mesh(GEO.ball, new THREE.MeshStandardMaterial({ color: 0x2b3048, roughness: 0.28, metalness: 0.25, emissive: 0xff2a1a, emissiveIntensity: 0 })); shell.scale.setScalar(s); shell.position.y = s; shell.castShadow = true; m.add(shell);
    const parts = G.solid(b => { b.at().add(GEO.cyl, 0x4c5474, [0, s * 1.98, 0], [0, 0, 0], [s * 0.3, s * 0.26, s * 0.3]).add(GEO.cyl, 0xd9b98a, [s * 0.06, s * 2.26, 0], [0, 0, -0.25], [s * 0.07, s * 0.4, s * 0.07]).add(GEO.cyl, 0xd9b98a, [s * 0.22, s * 2.5, 0], [0, 0, -0.85], [s * 0.07, s * 0.32, s * 0.07]).add(GEO.ball, 0xffffff, [-s * 0.38, s * 1.5, s * 0.66], [0, 0, 0.6], [s * 0.2, s * 0.1, s * 0.08]); if (color) b.add(new THREE.TorusGeometry(s, s * 0.09, 6, 28).rotateX(Math.PI / 2), color, [0, s, 0]); }, { keep: true }); m.add(parts);
    m.spark = new THREE.Group(); for (const [c, q] of [[0xff7a1a, 1], [0xffe07a, 0.6]]) { const f = new THREE.Mesh(GEO.crystal, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); f.scale.setScalar(s * 0.3 * q); f.position.z = (1 - q) * 0.05; m.spark.add(f); } m.spark.position.set(s * 0.38, s * 2.64, 0); m.add(m.spark); G.scene.add(m); return m;
  },
  // hot: 0 ruhig bis 1 gleich knallt es
  tickBomb(G, m, hot, dt) { m.beat = (m.beat || 0) + dt * (5 + hot * hot * 26); const k = 0.5 + 0.5 * Math.sin(m.beat); m.shell.material.emissiveIntensity = k * k * (0.15 + hot * 1.1); m.spark.rotation.set(G.time * 9, G.time * 13, G.time * 7); m.spark.scale.setScalar(0.8 + Math.random() * 0.6); return 1 + k * (0.05 + hot * 0.12); }
};
