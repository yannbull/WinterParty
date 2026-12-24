// Kulisse der Quiz- und Köpfchenspiele: Holzbühne auf einem abendlichen Dorfplatz mit Bergen dahinter.
// Häuser, Laternen und Bäume kommen von der großen Karte (world.js), Steine, Büsche und Schneewehen aus mg_lichtung.js.
'use strict';

const Dorfplatz = {
  W: 9.2, BACK: -3.6, FRONT: 2.5,   // Bühne: halbe Breite, Hinterkante, Vorderkante

  // Bühne aus einzelnen Brettern mit Geländer, Lichterkette und Schnee an den Kanten
  deck(b, bright, glows, r) {
    const { W, BACK, FRONT } = this, D = FRONT - BACK, n = Math.round(D / 0.42), step = D / n, wood = [0xa8744c, 0x9c6943, 0xb27f55, 0x94623f];
    b.add(GEO.box, 0x5b3d2b, [0, 0.02, (BACK + FRONT) / 2], [0, 0, 0], [W * 2 - 0.1, 0.2, D - 0.06]);
    for (let i = 0; i < n; i++) {   // jede Reihe hat versetzte Stöße
      const z = BACK + (i + 0.5) * step, cut = [-W, -W + 2.5 + (i % 3) * 2.3, 1.2 + (i * 5 % 4) * 1.5, W];
      for (let k = 0; k < 3; k++) { const a = cut[k], e = cut[k + 1]; b.add(GEO.box, wood[(i * 3 + k * 2 + (r() * 2 | 0)) % 4], [(a + e) / 2, 0.15 + r() * 0.012, z], [0, 0, 0], [e - a - 0.035, 0.08, step - 0.035]); }
    }
    b.add(GEO.box, 0x7b4f35, [0, 0.03, FRONT + 0.03], [0, 0, 0], [W * 2 + 0.1, 0.32, 0.1]);
    for (const k of [-1, 1]) b.add(GEO.box, 0x7b4f35, [k * (W + 0.02), 0.03, (BACK + FRONT) / 2], [0, 0, 0], [0.1, 0.32, D + 0.1]);
    // Rampenlichter
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.1; b.add(GEO.cyl, 0x2c3358, [x, 0.24, FRONT - 0.22], [0, 0, 0], [0.13, 0.1, 0.13]); bright.add(GEO.ballLow, 0xffd98a, [x, 0.32, FRONT - 0.22], [0, 0, 0], 0.09); glows.push([new THREE.Vector3(x, 0.36, FRONT - 0.2), 0xffa63d, 1.1]); }
    // Geländer hinten mit Tannengirlande
    const posts = 8, gap = (W * 2 - 0.3) / posts, z = BACK + 0.12;
    for (let i = 0; i <= posts; i++) { const x = -W + 0.15 + i * gap; b.add(GEO.box, 0x7b4f35, [x, 0.72, z], [0, 0, 0], [0.16, 1.16, 0.16]).add(GEO.ball, 0xf8fbff, [x, 1.32, z], [0, 0, 0], [0.16, 0.1, 0.16]); }
    b.add(GEO.box, 0x8d5d3e, [0, 1.16, z], [0, 0, 0], [W * 2 - 0.2, 0.1, 0.12]).add(GEO.box, 0x8d5d3e, [0, 0.5, z], [0, 0, 0], [W * 2 - 0.2, 0.08, 0.08]).add(GEO.box, 0xf8fbff, [0, 1.23, z], [0, 0, 0], [W * 2 - 0.5, 0.05, 0.15]);
    const col = [0xff4757, 0xffd23f, 0x4aa8ff];
    for (let i = 0; i < posts; i++) for (let k = 0; k <= 8; k++) {
      const t = k / 8, x = -W + 0.15 + (i + t) * gap, y = 1.08 - Math.sin(t * Math.PI) * 0.34; b.add(GEO.ballLow, k % 2 ? 0x2a7a56 : 0x1f6b52, [x, y, z + 0.11], [r() * 3, r() * 3, 0], [0.17, 0.12, 0.12]);
      if (k % 2) { bright.add(GEO.ballLow, col[(i + k >> 1) % 3], [x, y - 0.03, z + 0.23], [0, 0, 0], 0.055); glows.push([new THREE.Vector3(x, y - 0.03, z + 0.26), col[(i + k >> 1) % 3], 0.5]); }
    }
    // Schneereste auf den Brettern und angewehter Schnee an den Seiten
    for (const [x, q, w, d] of [[-8.3, -2.9, 0.9, 0.5], [8.4, -2.8, 0.8, 0.55], [-8.6, 1.7, 0.6, 0.7], [8.5, 1.5, 0.7, 0.8], [-2.9, -3.1, 0.9, 0.26], [3.4, -3.12, 1.1, 0.24]]) b.add(GEO.ball, 0xf4f8ff, [x, 0.17, q], [0, r(), 0], [w, 0.12, d]);
    for (let i = 0; i < 9; i++) Lichtung.drift(b, (i - 4) * 2.35 + (r() - 0.5), FRONT + 0.34, 1.3 + r() * 0.5, 0.36 + r() * 0.14, 0.13 + r() * 0.07);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) Lichtung.drift(b, k * (W + 0.3), BACK + 0.6 + i * 1.6, 0.55 + r() * 0.2, 1.1, 0.2 + r() * 0.08);
  },

  // Kleine Kirche mit Uhr und spitzem Turm
  church(w, b, bright) {
    b.add(GEO.box, 0xe9dcc6, [0, 1.6, -1.6], [0, 0, 0], [3.4, 3.2, 5]); b.add(GEO.roof, 0xe9dcc6, [0, 3.2, -1.6], [0, 0, 0], [3.4, 1.9, 4.96]);
    const len = Math.hypot(1.7, 1.9) + 0.35, a = Math.atan2(1.9, 1.7); for (const k of [-1, 1]) b.add(GEO.box, 0x3f4a78, [k, 4.02, -1.6], [0, 0, -k * a], [len, 0.14, 5.4]).add(GEO.box, 0xf8fbff, [k * 1.04, 4.18, -1.6], [0, 0, -k * a], [len * 0.94, 0.2, 5.3]);
    b.add(GEO.box, 0xf3e8d4, [0, 3.2, 1.4], [0, 0, 0], [2, 6.4, 2]).add(GEO.box, 0xc9b594, [0, 4.3, 1.4], [0, 0, 0], [2.16, 0.16, 2.16]).add(GEO.box, 0xc9b594, [0, 6.4, 1.4], [0, 0, 0], [2.3, 0.2, 2.3]);
    b.add(GEO.spire ||= new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), 0x3f4a78, [0, 8.2, 1.4], [0, 0, 0], [1.66, 3.5, 1.66]).add(GEO.spire, 0xf8fbff, [0, 8.9, 1.4], [0, 0, 0], [1.22, 2.5, 1.22]);
    b.add(GEO.cyl, 0xffc62e, [0, 10.4, 1.4], [0, 0, 0], [0.05, 0.9, 0.05]).add(GEO.ball, 0xffc62e, [0, 10.8, 1.4], [0, 0, 0], 0.16);
    b.add(GEO.cyl, 0x5b3324, [0, 0.8, 2.41], [Math.PI / 2, 0, 0], [0.5, 0.08, 0.5]).add(GEO.box, 0x5b3324, [0, 0.4, 2.41], [0, 0, 0], [1, 0.9, 0.08]);
    b.add(GEO.cyl, 0x3f4a78, [0, 5.35, 2.42], [Math.PI / 2, 0, 0], [0.68, 0.08, 0.68]); bright.base.copy(b.base);
    bright.add(GEO.cyl, 0xffeec4, [0, 5.35, 2.45], [Math.PI / 2, 0, 0], [0.57, 0.08, 0.57]).add(GEO.box, 0x2c3358, [0, 5.53, 2.51], [0, 0, 0], [0.07, 0.42, 0.03]).add(GEO.box, 0x2c3358, [0.13, 5.35, 2.51], [0, 0, 0], [0.32, 0.07, 0.03]);
    const win = (x, y, z, s = 1) => { b.add(GEO.box, 0xffffff, [x, y, z - 0.02], [0, 0, 0], [0.5 * s, 1.1 * s, 0.05]); bright.add(GEO.box, 0xffc35a, [x, y, z], [0, 0, 0], [0.36 * s, 0.94 * s, 0.06]); w.glows.push([b.point(x, y, z + 0.2), 0xffa63d, 2]); }; win(0, 2.6, 2.42); win(-1.35, 1.9, 0.93, 0.8); win(1.35, 1.9, 0.93, 0.8);
  },

  // Große geschmückte Tanne auf dem Platz
  bigTree(w, b, bright, r) {
    const H = 9.4, geo = GEO.big ||= new THREE.ConeGeometry(1, 1, 14, 1), col = [0xff4757, 0xffd23f, 0x3ddc84, 0x4aa8ff, 0xff7ad9]; b.add(GEO.cyl, 0x6b4634, [0, 0.5, 0], [0, 0, 0], [0.38, 1.2, 0.38]); bright.base.copy(b.base);
    for (let i = 0; i < 6; i++) { const q = 3.1 - i * 0.47, y = 1.9 + i * 1.22; b.add(geo, [0x1f6b52, 0x2a7a56, 0x185a55][i % 3], [0, y, 0], [0, i, 0], [q, 2.3, q]).add(geo, 0xf6faff, [0, y + 0.42, 0], [0, i + 0.2, 0], [q * 0.7, 1.52, q * 0.7]);
      const m = 13 - i * 2; for (let k = 0; k < m; k++) { const a = k / m * 6.283 + i, c = col[(k + i) % 5], p = [Math.cos(a) * q * 0.96, y - 1.06, Math.sin(a) * q * 0.96]; bright.add(GEO.ballLow, c, p, [0, 0, 0], 0.13); if (Math.sin(a) > -0.3) w.glows.push([b.point(...p), c, 1.2]); } }
    for (let i = 0; i < 5; i++) bright.add(GEO.cone, 0xffd84a, [Math.sin(i * 1.2566) * 0.3, H + 0.1 + Math.cos(i * 1.2566) * 0.3, 0], [0, 0, -i * 1.2566], [0.19, 0.62, 0.12]); w.glows.push([b.point(0, H + 0.1, 0.2), 0xffc04a, 6]);
    for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.7, s = 0.6 + r() * 0.4; const x = Math.cos(a) * 2.9, z = Math.sin(a) * 2.6; b.add(GEO.box, col[i % 5], [x, s / 2, z], [0, i, 0], [s, s, s]).add(GEO.box, 0xffffff, [x, s / 2 + 0.01, z], [0, i, 0], [s * 1.03, s, s * 0.2]).add(GEO.box, 0xffffff, [x, s / 2 + 0.01, z], [0, i, 0], [s * 0.2, s, s * 1.03]); }
  },

  // Verschneite Bergkette am Horizont
  mountains(b, r) {
    for (let i = 0; i < 17; i++) {
      const a = (i / 16 - 0.5) * 2.5, d = 98 + (i % 3) * 15, h = 13 + r() * 9 + (i % 2) * 7, q = h * (0.9 + r() * 0.3), geo = new THREE.ConeGeometry(1, 1, 18, 9), P = geo.attributes.position, seen = new Map();
      for (let k = 0; k < P.count; k++) { const key = [P.getX(k), P.getY(k), P.getZ(k)].map(v => v.toFixed(3)).join(), y = P.getY(k) + 0.5; if (!seen.has(key)) seen.set(key, [1 + (r() - 0.5) * 0.26, (r() - 0.5) * 0.05 * (1 - y)]); const [f, g] = seen.get(key); P.setXYZ(k, P.getX(k) * f, y + g, P.getZ(k) * f); }
      b.at(0, 0, 0); Lichtung.dusted(b, geo, [0x969fd0, 0xa0a8d8, 0x8e97c8][i % 3], 0.6, r, [Math.sin(a) * d, -1.5, -Math.cos(a) * d], [0, r() * 6, 0], [q, h, q], 0.12); geo.dispose();
    }
  },

  // Boden: Wege vom Dorf zur Bühne, Fußspuren, Schneeflecken und der Schein der Lichter
  ground(lights) {
    if (this.tex) return this.tex;
    const S = HIGH ? 2048 : 1024, W = 48, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(412); c.width = c.height = S; g.scale(S / W, S / W); g.translate(W / 2, W * 0.62); const blob = Lichtung.brush(g);
    for (let i = 0; i < 120; i++) blob((r() - 0.5) * 44, -28 + r() * 44, 1.6 + r() * 3.6, 0.9 + r() * 2, i % 2 ? '168,184,226' : '255,255,255', 0.2 + r() * 0.16, r() * 3);
    const ways = [[[0, -3.4], [0, -9.5]], [[-15, -9], [0, -9.6]], [[0, -9.6], [15, -9]], [[-9.5, -1], [-13, -9]], [[9.5, -1], [13, -9]], [[0, -9.6], [-1, -22]], [[-9, 4.6], [9, 4.8]]];
    for (const [a, e] of ways) { const L = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.round(L * 5), bend = (r() - 0.5) * 1.6, f = t => [lerp(a[0], e[0], t) + (e[1] - a[1]) / L * bend * Math.sin(t * Math.PI), lerp(a[1], e[1], t) - (e[0] - a[0]) / L * bend * Math.sin(t * Math.PI)];
      for (let i = 0; i <= n; i++) { const [x, z] = f(i / n); blob(x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.6, 0.9 + r() * 0.6, 0.6 + r() * 0.4, '146,122,112', 0.15, r() * 3); if (i % 3 === 0) blob(x + (r() - 0.5), z + (r() - 0.5) * 0.7, 0.3 + r() * 0.4, 0.2 + r() * 0.2, '118,88,68', 0.26, r() * 3); }
      const m = Math.round(L * 1.9), dir = Math.atan2(e[1] - a[1], e[0] - a[0]); for (let i = 0; i < m; i++) { const [x, z] = f((i + 0.5) / m), k = i % 2 ? 1 : -1; g.save(); g.translate(x - Math.sin(dir) * k * 0.2, z + Math.cos(dir) * k * 0.2); g.rotate(dir); g.fillStyle = 'rgba(92,80,104,.26)'; g.beginPath(); g.ellipse(0, 0, 0.2, 0.1, 0, 0, 7); g.fill(); g.restore(); } }
    for (const [x, z, w] of lights) blob(x, z, w, w * 0.85, '255,190,96', 0.42);
    g.globalCompositeOperation = 'destination-in'; g.setTransform(S, 0, 0, S, 0, 0); const f = g.createRadialGradient(0.5, 0.5, 0.32, 0.5, 0.5, 0.5); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 1, 1);
    const t = this.tex = new THREE.CanvasTexture(c); t.keep = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4; return t;
  },

  build(G) {
    const r = seeded(58), { w, flat, taken } = Lichtung.kit(), b = flat(0, 0), bright = w.bright;
    bright.base.identity(); this.deck(b, bright, w.glows, r); taken([0, -0.5, 9.6]);

    // Dorf
    w.house(-10.2, -13.4, 0.3, 1.3, 0xd9655b, 0x1f7a5a); w.house(-3.7, -16.6, 0.08, 1.2, 0xf0c36b, 0x2f6f8f); w.house(3.4, -16.4, -0.1, 1.25, 0x7fb8d8, 0x9c2f3d); w.house(9.8, -13.2, -0.3, 1.3, 0xe8b25a, 0x9c2f3d); w.house(-20.5, -15.5, 0.55, 1.25, 0xb79be0, 0x3f5fa8); w.house(22.5, -14.5, -0.6, 1.25, 0xe8875a, 0x1f7a5a);
    flat(-17.2, -26, 0.25, 1.15); this.church(w, b, bright); taken([-17.2, -27, 5]); flat(16.6, -20.5); this.bigTree(w, b, bright, r); taken([16.6, -20.5, 4.2]);
    w.stall(-13.6, -6.4, 0.6, 0xe0263c); w.stall(13.8, -6.2, -0.6, 0x2a7be0);
    const lamps = [[-6.4, -8], [6.4, -8], [-15.6, -9.4], [15.6, -9.2], [-11.4, 0.4], [11.4, 0.4]]; lamps.forEach(l => w.lamp(...l)); const chain = (i, k, n) => w.bulbs(flat(0, 0), [lamps[i][0], 2.85, lamps[i][1]], [lamps[k][0], 2.85, lamps[k][1]], n, 0.5); chain(2, 0, 10); chain(0, 1, 13); chain(1, 3, 10);

    // Zuckerstangen mit Lichterkette, Geschenke
    G.solid(q => { for (const k of [-1, 1]) G.cane(q, k * 8.3, -2.2, 1.55, k > 0 ? Math.PI : 0); }); w.bulbs(flat(0, 0), [-6.7, 4.5, -2.2], [6.7, 4.5, -2.2], 20, 0.75);
    [[-7.6, 0.5, 1, 0xd8203a, 0xffffff], [-8.5, -0.5, 1.15, 0x159a5f, 0xffc62e], [-8.3, 1, 0.65, 0x2a7be0, 0xffffff], [7.7, 0.4, 1.05, 0x2a7be0, 0xffffff], [8.5, -0.6, 1.1, 0xffc62e, 0xd8203a], [8.4, 0.95, 0.7, 0xd8203a, 0xffffff]].forEach(([x, z, s, c, q]) => { const i = w.solid.pos.length; w.gift(x, z, s, c, q); for (let k = i + 1; k < w.solid.pos.length; k += 3) w.solid.pos[k] += 0.19; });

    // Zuschauer aus Schnee, Zaunreihe, Feuerschale
    for (const [x, z, s, a, c] of [[-10.9, -3.9, 0.95, 0.9, 0x2a7be0], [-12.3, -2.4, 0.72, 0.9, 0xffb52e], [10.9, -3.8, 0.9, -0.9, 0x159a5f], [12.2, -2.3, 0.75, -0.9, 0xe0263c], [-5.5, -12.4, 0.95, 0.25, 0x8747d6], [5.4, -12.6, 0.85, -0.25, 0xe0263c]]) w.snowman(x, z, s, a, c);
    flat(0, -8.4); b.add(GEO.cyl, 0x343a5c, [0, 0.42, 0], [0, 0, 0], [0.62, 0.2, 0.62]).add(GEO.cyl, 0x343a5c, [0, 0.2, 0], [0, 0, 0], [0.16, 0.4, 0.16]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; b.add(GEO.cyl, 0x4b3226, [Math.cos(a) * 0.24, 0.66, Math.sin(a) * 0.24], [Math.sin(a) * -0.7, 0, Math.cos(a) * 0.7], [0.07, 0.7, 0.07]); } G.scene.add(G.fire = Lichtung.flames(0, 0.4, -8.4)); w.glows.push([new THREE.Vector3(0, 1.2, -8.2), 0xff8a2b, 6]); taken([0, -8.4, 2]);

    // Büsche und Felsen, vorne nur niedrige
    flat(0, 0); for (const [x, z, s] of [[-10.6, 2.6, 0.75], [10.7, 2.8, 0.8], [-7.6, -10.6, 0.8], [7.6, -10.8, 0.85], [-14.6, -1.2, 1], [14.8, -1, 1.05]]) { Lichtung.bush(b, x, z, s, r); taken([x, z, s]); }
    for (const [x, z, s] of [[-12.2, 3.2, 0.6], [12.4, 3.4, 0.7], [-7.2, 4.2, 0.28], [6.4, 4.3, 0.32], [-17, 0, 1.2], [17.4, 0.4, 1.3]]) { Lichtung.stone(b, x, z, s, s, s * 0.9, r, Math.round(s * 10)); taken([x, z, s]); }
    for (const [x, z] of [[-9.8, 3.7], [-6.4, 4.5], [7.2, 4.6], [9.7, 3.9], [-11.6, 2], [11.8, 2.1]]) Lichtung.tuft(b, x, z, r, 1.1);

    // Wald: dicht hinter dem Dorf und an den Seiten
    let trees = 0; for (let i = 0; i < 1500 && trees < 60; i++) { const x = (r() * 2 - 1) * 40, z = -38 + r() * 42, s = 1.05 + r() * 0.9; if (Math.abs(x) < 15.4 && z > -18.5 || z > -2 && Math.abs(x) < 17 || Math.abs(x) < 24 && z > -13 && z < -8 && Math.abs(x) < 18 || w.occupied.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + s * 0.9)) continue; w.tree(x, z, s, trees++); taken([x, z, s * 0.8]); }

    const far = G.solid(q => this.mountains(q, r), { rough: 0.95, flat: true }); far.receiveShadow = false; far.material.emissive.set(0x4a5490); far.material.emissiveIntensity = 0.45;   // im Dunst wirken ferne Schatten heller
    const moon = new THREE.Mesh(GEO.ball, new THREE.MeshBasicMaterial({ color: 0xfff3d6, fog: false })); moon.scale.setScalar(7); moon.position.set(-88, 58, -170); G.scene.add(moon); w.glows.push([new THREE.Vector3(-44, 29.4, -85), 0xffe2b0, 34]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(48, 48).rotateX(-Math.PI / 2), GFX.snow(new THREE.MeshStandardMaterial({ map: this.ground([...lamps.map(l => [l[0], l[1] + 0.3, 3]), [0, -8.2, 4.4], [-9.4, -10.8, 2.6], [9.2, -10.6, 2.6], [-3.6, -13.9, 2.4], [3.2, -13.7, 2.4], [0, 3.2, 8.5]]), transparent: true, depthWrite: false, roughness: 0.9 }), 0.35, 0.3)); m.position.z = 24 - 48 * 0.62; m.receiveShadow = true; m.renderOrder = -1; G.scene.add(m);
    Lichtung.finish(G, w);
  },
  draw(G) { Lichtung.flicker(G); }
};

// Eismeer für „Wahr oder falsch“: Wasser mit Schollen, Eisberge, Pinguine und ein verschneites Ufer. Das Wasser liegt auf y = -3
const Eismeer = {
  water() {
    if (this.tex) return this.tex;
    const S = 1024, W = 64, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(77); c.width = c.height = S; g.fillStyle = '#1c5c9e'; g.fillRect(0, 0, S, S); g.scale(S / W, S / W); g.translate(W / 2, W / 2); const blob = Lichtung.brush(g);
    for (let i = 0; i < 90; i++) blob((r() - 0.5) * 62, (r() - 0.5) * 62, 3 + r() * 7, 1.6 + r() * 3, ['16,66,128', '46,134,186', '30,98,164'][i % 3], 0.3, (r() - 0.5) * 0.6);
    for (let i = 0; i < 26; i++) blob((r() - 0.5) * 24, (r() - 0.5) * 15, 3 + r() * 2.5, 2 + r() * 1.5, '84,186,214', 0.2);
    for (let i = -16; i <= 16; i++) blob(i * 2, -18 + Math.sin(i * 0.9) * 1.1, 3, 1.9, '120,206,226', 0.36);
    const t = this.tex = new THREE.CanvasTexture(c); t.keep = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  },
  // Kleine Wellen, die langsam über das Wasser ziehen. Nahtlos wiederholbar
  ripples() {
    if (this.rip) return this.rip;
    const S = 512, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(9); c.width = c.height = S; g.lineCap = 'round';
    for (let i = 0; i < 95; i++) { const x = r() * S, y = r() * S, l = 14 + r() * 34, h = 2 + r() * 5; g.strokeStyle = `rgba(214,240,255,${0.16 + r() * 0.34})`; g.lineWidth = 1.2 + r() * 2; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox - l, y + oy); g.quadraticCurveTo(x + ox, y + oy - h * 2, x + ox + l, y + oy); g.stroke(); } }
    const t = this.rip = new THREE.CanvasTexture(c); t.keep = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  },
  // Unregelmäßige Eisscholle
  floe(b, x, z, s, r) {
    const n = 9, k = Array.from({ length: n }, () => 0.78 + r() * 0.4), a0 = r() * 6, slab = (q, y0, y1, c) => { const P = [], at = (i, y, w) => { const a = a0 + (i % n) / n * 6.283; return [x + Math.cos(a) * k[i % n] * s * q * w, y, z + Math.sin(a) * k[i % n] * s * q * w * 0.8]; }; for (let i = 0; i < n; i++) P.push(...at(i, y0, 1.05), ...at(i, y1, 1), ...at(i + 1, y1, 1), ...at(i, y0, 1.05), ...at(i + 1, y1, 1), ...at(i + 1, y0, 1.05), x, y1, z, ...at(i + 1, y1, 1), ...at(i, y1, 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, c); g.dispose(); };
    slab(1.09, -0.12, 0.04, 0x7cc4e4); slab(1, -0.1, 0.2, 0xb9e2f4); slab(0.9, 0.18, 0.29, 0xf8fbff);
  },
  berg(b, x, z, s, h, r) {
    const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, seen = new Map(), ph = r() * 9;
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), key = [X, Y, Z].map(v => v.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 1 + (r() - 0.5) * 0.22 + Math.sin(X * 4 + ph) * 0.13 + Math.sin(Z * 3 - ph) * 0.13); const k = seen.get(key), top = Math.max(0, Y); P.setXYZ(i, X * k * (1 - top * 0.35), Y * k, Z * k * (1 - top * 0.35)); }
    b.add(GEO.ball, 0x6fc0e0, [x, -0.02, z], [0, 0, 0], [s * 1.3, 0.1, s * 1.15]); Lichtung.dusted(b, g, 0xa4d6ef, 0.5, r, [x, h * 0.2, z], [0, ph, 0], [s, h, s * 0.9], 0.08); g.dispose();
  },
  penguin(b, x, z, a, s) {
    b.at(x, -2.74, z, a, s).add(GEO.ball, 0x232b4d, [0, 0.62, 0], [0, 0, 0], [0.42, 0.62, 0.4]).add(GEO.ball, 0xf8fbff, [0, 0.56, 0.12], [0, 0, 0], [0.32, 0.5, 0.32]).add(GEO.ball, 0x232b4d, [0, 1.3, 0], [0, 0, 0], 0.31).add(GEO.cone, 0xffa52b, [0, 1.27, 0.38], [Math.PI / 2, 0, 0], [0.08, 0.26, 0.08]);
    for (const k of [-1, 1]) b.add(GEO.ball, 0xf8fbff, [k * 0.12, 1.36, 0.22], [0, 0, 0], 0.09).add(GEO.ball, 0x14182c, [k * 0.12, 1.36, 0.29], [0, 0, 0], 0.045).add(GEO.ball, 0x232b4d, [k * 0.42, 0.72, 0], [0, 0, k * 0.4], [0.08, 0.4, 0.2]).add(GEO.ball, 0xffa52b, [k * 0.17, 0.05, 0.16], [0, 0, 0], [0.14, 0.06, 0.22]);
  },
  build(G) {
    const r = seeded(204), used = [], free = (x, z, d) => !used.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + d);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(64, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: this.water(), roughness: 0.3 })); sea.position.y = -2.98; sea.receiveShadow = true; G.scene.add(sea);
    G.waves = new THREE.Mesh(sea.geometry, new THREE.MeshBasicMaterial({ map: this.ripples(), transparent: true, depthWrite: false, opacity: 0.6 })); G.waves.position.y = -2.96; G.scene.add(G.waves);
    G.solid(b => {
      b.at(0, -3, 0);
      for (const [x, z, s, h] of [[-15.5, -9.5, 2.3, 3.6], [-18.6, -3.4, 1.6, 2.3], [15.8, -8.6, 2.5, 4.1], [19.4, -2.2, 1.7, 2.6], [-20, 6, 2, 2.8], [20.4, 7.5, 1.8, 2.4]]) { this.berg(b, x, z, s, h, r); used.push([x, z, s * 1.2]); }
      const spots = [[-12.6, -7.4, 1.5], [12.4, -9.8, 1.35], [13.8, 3.6, 1.5]]; for (const [x, z, s] of spots) { this.floe(b, x, z, s, r); used.push([x, z, s]); }
      for (let i = 0, n = 0; i < 900 && n < 44; i++) { const x = (r() - 0.5) * 50, z = -14.5 + r() * 30, s = 0.35 + r() * r() * 1.5; if (Math.abs(x) < 9.6 + s && Math.abs(z) < 4.6 + s || !free(x, z, s + 0.25)) continue; this.floe(b, x, z, s, r); used.push([x, z, s]); n++; }
      this.penguin(b, -12.9, -7.5, 0.6, 1); this.penguin(b, -11.9, -7.1, 0.1, 0.78); this.penguin(b, 12.3, -9.8, -0.5, 1); this.penguin(b, 13.6, 3.5, -0.9, 0.95); this.penguin(b, 14.5, 3.9, -1.3, 0.72);
    }, { rough: 0.6 });
    // Ufer mit Hütten, Laternen und Wald, alles auf einer eigenen Höhe
    const { w, flat, taken } = Lichtung.kit(), b = flat(0, 0), up = new THREE.Group(); up.position.y = -2.35; G.scene.add(up);
    b.add(GEO.box, 0xeef3ff, [0, -0.6, -110], [0, 0, 0], [400, 1.2, 180]); for (let i = -14; i <= 14; i++) b.add(GEO.ball, 0xeef3ff, [i * 2.7, -0.62, -19.6 + Math.sin(i * 0.9) * 1.1], [0, 0, 0], [2.9 + r() * 0.7, 0.66 + r() * 0.1, 2.4 + r() * 0.6]);
    w.house(-9.5, -24, 0.2, 1.3, 0xd9655b, 0x1f7a5a); w.house(8.8, -24.4, -0.2, 1.3, 0xf0c36b, 0x2f6f8f); w.house(-19.5, -25, 0.4, 1.25, 0x7fb8d8, 0x9c2f3d); w.house(20, -25, -0.4, 1.25, 0xb79be0, 0x9c2f3d); w.snowman(-4.6, -20.6, 1.1, 0.2, 0x2a7be0); w.snowman(14, -20.8, 1, -0.3, 0xe0263c);
    const lamps = [[-14.4, -20.2], [-6.6, -20.6], [6, -20.6], [12.6, -21.6]]; lamps.forEach(l => w.lamp(...l)); w.bulbs(flat(0, 0), [-14.4, 2.85, -20.2], [-6.6, 2.85, -20.6], 10, 0.5); w.bulbs(flat(0, 0), [6, 2.85, -20.6], [12.6, 2.85, -21.6], 9, 0.5);
    // Steg mit Ruderboot
    flat(0, -16.4); for (let i = 0; i < 12; i++) b.add(GEO.box, [0xa8744c, 0x9c6943, 0xb27f55][i % 3], [0, -0.05, 1.6 - i * 0.46], [0, (r() - 0.5) * 0.05, 0], [1.9, 0.1, 0.4]); for (const k of [-1, 1]) for (const z of [1.5, -0.4, -2.2]) b.add(GEO.cyl, 0x6b4634, [k * 0.9, -0.2, z], [0, 0, 0], [0.11, 1.2, 0.11]).add(GEO.ball, 0xf8fbff, [k * 0.9, 0.42, z], [0, 0, 0], [0.15, 0.09, 0.15]);
    flat(2.6, -15.8, 0.25); b.add(GEO.ball, 0xb8323f, [0, -0.42, 0], [0, 0, 0], [0.8, 0.5, 1.8]).add(GEO.ball, 0x6b4634, [0, -0.08, 0], [0, 0, 0], [0.66, 0.2, 1.6]); for (const z of [-0.6, 0.5]) b.add(GEO.box, 0xb27f55, [0, 0.12, z], [0, 0, 0], [1.3, 0.07, 0.3]); b.add(GEO.cyl, 0xd8b483, [0.2, 0.2, 0], [0.15, 0, 1.2], [0.04, 2.6, 0.04]);
    taken([0, -18, 3]); let trees = 0; for (let i = 0; i < 900 && trees < 46; i++) { const x = (r() * 2 - 1) * 38, z = -21 - r() * 18, s = 1.05 + r() * 0.8; if (Math.abs(x) < 15 && z > -26.5 || w.occupied.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + s * 0.9)) continue; w.tree(x, z, s, trees++); taken([x, z, s * 0.8]); }
    Lichtung.finish({ scene: up, world: G.world }, w);
  },
  draw(G) { const t = this.rip; t.offset.set(Math.sin(G.time * 0.12) * 0.12, G.time * 0.018 % 1); }
};
