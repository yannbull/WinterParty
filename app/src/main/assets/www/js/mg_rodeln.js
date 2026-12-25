// Schlittenrennen: kurvige Abfahrt mit Schlucht, Eissee, Weggabelung, rollenden Kugeln, Eishöhle und Schanzen.
// Gerechnet wird auf einer geraden Strecke: d = Meter seit dem Start, x = Abstand von der Mitte. Rodeln.spot() biegt sie erst beim Zeichnen
// in Kurven und Hügel. Aufbau eines Spiels: siehe Kopf von minigames.js.
'use strict';

const Rodeln = {
  W: 6, EDGE: 7.2, tracks: new Map(),
  // Strecke aus einer Zahl, auf allen Geräten gleich. list: Hindernisse nach d sortiert, secs: Abschnitte
  // k: t Baum oder Eiszacken, l Baumstamm, b Schwungpfeile, r Schanze, c Schlucht, g Felsgrat, k rollende Kugel
  track(seed) {
    const old = this.tracks.get(seed); if (old) return old; const r = seeded(seed), list = [], secs = [], side = () => (r() < 0.5 ? -1 : 1); let d = 34;
    const wald = len => {
      const a = d, end = d + len; while (d < end) { const k = r(); if (k < 0.6) { const n = r() < 0.45 ? 2 : 1, x = (r() * 2 - 1) * 5; list.push({ k: 't', x, d }); if (n > 1) list.push({ k: 't', x: x > 0 ? x - 4.6 - r() : x + 4.6 + r(), d: d + r() * 2 }); } else if (k < 0.8) list.push({ k: 'l', x: (r() * 2 - 1) * 3, d }); else list.push({ k: 'b', x: (r() * 2 - 1) * 4.4, d }); d += 7.5 + r() * 5; } secs.push({ k: 'wald', a, b: d });
    };
    const teile = {
      schlucht() { const e = side(), rx = e * (2 + r() * 1.8); d += 15; list.push({ k: 'r', x: rx, d }, { k: 'c', x: -e * 3.8, rx, d: d + 0.7, len: 9 }); d += 32; },
      eis() { for (let i = 0; i < 5; i++) { d += 11; if (i % 2) list.push({ k: 'b', x: (r() * 2 - 1) * 4, d }); else { const x = (r() * 2 - 1) * 4.5; list.push({ k: 't', x, d, eis: 1 }); if (r() < 0.5) list.push({ k: 't', x: x > 0 ? x - 5 : x + 5, d: d + 2, eis: 1 }); } } d += 9; },
      gabel() { const e = side(); d += 13; list.push({ k: 'g', x: 0, d, len: 38, s: e }, { k: 'b', x: e * 3.6, d: d + 7 }, { k: 't', x: -e * (r() < 0.5 ? 2.6 : 5), d: d + 15 }, { k: 'l', x: e * 4.6, d: d + 18, half: 2 }, { k: 'b', x: e * 3.6, d: d + 27 }, { k: 't', x: -e * (r() < 0.5 ? 2.6 : 5), d: d + 28 }); d += 50; },
      kugeln() { for (let i = 0; i < 4; i++) { d += 12; list.push({ k: 'k', x: 0, d, w: (0.9 + r() * 0.5) * side(), f: r() * 6.28 }); } d += 12; },
      hoehle() { for (let i = 0; i < 5; i++) { d += 10.5; const x = [-4.6, 0, 4.6][Math.floor(r() * 3)] + (r() - 0.5); list.push({ k: 't', x, d, eis: 1 }); if (i % 2) list.push({ k: 'b', x: x > 1 ? x - 4.6 : x + 4.6, d: d + 3 }); } d += 11; },
      schanzen() { for (let i = 0; i < 3; i++) { d += i ? 25 : 13; const x = (r() * 2 - 1) * 3.6; list.push({ k: 'r', x, d }, { k: 'l', x, d: d + 8 }); } d += 26; }
    };
    wald(44); for (const k of Object.keys(teile).map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1])) { const a = d; teile[k](); secs.push({ k, a, b: d }); wald(17); }
    list.sort((a, b) => a.d - b.d); const f = [r() * 6.28, r() * 6.28, r() * 6.28], t = { list, secs, L: d + 26, f, ice: secs.filter(s => s.k === 'eis') }; this.tracks.clear(); this.tracks.set(seed, t); return t;
  },
  // Kurvenlinie und Höhe an der Stelle d
  mid(t, d) { const u = clamp((d - 10) / 150, 0, 1), k = u * u * (3 - 2 * u); return k * (11 * (Math.sin(d * 0.044 + t.f[0]) - Math.sin(10 * 0.044 + t.f[0])) + 7 * Math.sin(d * 0.021 + t.f[1])); },
  high(t, d) { return -d * 0.1 + 1.5 * Math.sin(d * 0.085 + t.f[2]) + 0.9 * Math.sin(d * 0.043); },
  turn(t, d) { return this.mid(t, d + 0.5) - this.mid(t, d - 0.5); },
  slope(t, d) { return this.high(t, d + 0.5) - this.high(t, d - 0.5); },
  bend(t, d) { return this.mid(t, d + 2) / 4 - this.mid(t, d) / 2 + this.mid(t, d - 2) / 4; },
  // Böschung neben der Bahn
  bank(x, d) { const a = Math.abs(x) - this.EDGE; return a <= 0 ? 0 : 0.11 * a + 0.0135 * a * a + Math.sin(d * 0.21 + x) * 0.25 * Math.min(1, a / 3); },
  // Echter Ort in der Szene. a: Drehung, damit Dinge quer zur Bahn stehen
  spot(t, x, d) { const c = this.turn(t, d), n = 1 / Math.hypot(1, c); return { x: this.mid(t, d) + x * n, y: this.high(t, d) + this.bank(x, d), z: -d + x * c * n, a: -Math.atan(c) }; },
  roll: (o, s) => 4.5 * Math.sin(s * o.w + o.f)
};

// --- Aussehen ----------------------------------------------------------------------------------------------------------
Object.assign(Rodeln, {
  // Band entlang der Strecke. rows: Reihen [d, Tiefe], X: Querschnitt, color(x, d, tief) → [r, g, b]. Jede Lücke (null) trennt die Fläche
  band(t, rows, X, color, up = 0) {
    const P = [], C = [], I = [], n = X.length; let last = false;
    for (const row of rows) { if (!row) { last = false; continue; } const [d, deep] = row, base = P.length / 3; for (const x of X) { const xx = typeof x === 'function' ? x(d) : x, q = this.spot(t, xx, d); P.push(q.x, q.y + up - deep, q.z); C.push(...color(xx, d, deep)); } if (last) for (let j = 0; j < n - 1; j++) { const a = base - n + j, c = base + j; I.push(a, a + 1, c, a + 1, c + 1, c); } last = true; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  },
  // Schanze: Keil aus Eis, die Kante liegt bei d
  wedge() { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.lineTo(3, -0.5); s.lineTo(3, 1.1); s.lineTo(0, 0.02); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }).translate(-3, 0, -1.8).rotateY(Math.PI / 2); },
  sign(text, w, h, bg = null) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(256, (g, S) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, S, S); } g.fillStyle = '#fff'; g.font = '900 60px "Lilita One", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.scale(0.55, 2.6); g.fillText(text, S / 2 / 0.55, S / 2 / 2.6); g.restore(); }) })); },

  build(G, seed) {
    const t = this.track(seed), { list, secs, L } = t, r = seeded(seed + 5), land = G.land = new THREE.Group(), keep = m => { land.add(m); return m; }; G.scene.add(land); G.ground.position.y = -40;
    const { w } = Lichtung.kit(), b = w.solid, at = Builder.prototype.at; let lift = 0; w.solid.at = (x, y, z, ...m) => at.call(b, x, y - heightAt(x, z) + lift, z, ...m);
    const set = (x, d, rot = 0, s = 1, up = 0) => { const q = this.spot(t, x, d); return at.call(b, q.x, q.y + up, q.z, q.a + rot, s); }, pitch = d => Math.atan(this.slope(t, d)), world = (x, d, up, f) => { const q = this.spot(t, x, d); lift = q.y + up; f(q); };

    // Gelände mit Böschungen, in der Schlucht fällt es senkrecht ab
    const chasms = list.filter(o => o.k === 'c'), rows = [], flat = []; let d = -26; const end = L + 70;
    for (const c of [...chasms, null]) { const stop = c ? c.d : end; for (; d < stop - 0.4; d += 2.5) { rows.push([d, 0]); flat.push([d, 0]); } rows.push([stop, 0]); flat.push([stop, 0], null); if (!c) break; const e = c.d + c.len; rows.push(null, [c.d, 0], [c.d, 9], null, [c.d, 9], [e, 9], null, [e, 9], [e, 0], null); d = e; }
    const white = [0.86, 0.9, 1], X = [36, 28, 21, 16, 12, 9, 7.2, 3.6]; const terrain = new THREE.Mesh(this.band(t, rows, [...X.map(x => -x), 0, ...[...X].reverse()], (x, d, deep) => (deep ? [0.2, 0.46, 0.78] : Math.abs(x) < 7.5 ? [0.8, 0.86, 0.98] : white)), GFX.snow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.5, 0.5)); terrain.receiveShadow = true; keep(terrain);
    const ribbon = (rows, x, wide, c, up, more = {}) => { const m = new THREE.Mesh(this.band(t, rows, [d => x(d) - wide / 2, d => x(d) + wide / 2], () => c, up), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...more })); m.receiveShadow = true; return keep(m); };
    for (const [x, f] of [[-3.9, 0], [0.7, 2], [3.4, 4]]) for (const e of [-0.42, 0.42]) ribbon(flat, d => x + e + Math.sin(d * 0.06 + f) * 1.1, 0.13, [0.6, 0.69, 0.9], 0.025);
    // Eissee: glatte Fläche mit Rissen
    for (const s of t.ice) { const q = []; for (let d = s.a + 3; d <= s.b - 3; d += 2.5) q.push([d, 0]); ribbon(q, () => 0, 14.2, [0.36, 0.63, 0.88], 0.035, { roughness: 0.18, metalness: 0.1 }); for (let i = 0; i < 14; i++) { const a = Math.floor(r() * (q.length - 5)), x = (r() * 2 - 1) * 6, v = (r() - 0.5) * 0.7, k = r() * 6; ribbon(q.slice(a, a + 5), d => clamp(x + (d - q[a][0]) * v + Math.sin(d * 1.7 + k) * 0.35, -7, 7), 0.07, [0.95, 0.98, 1], 0.05); } }

    // Wald auf den Böschungen, in Stücken, damit nur gezeichnet wird, was in der Nähe ist
    const cave = secs.find(s => s.k === 'hoehle'), gate = chasms.map(c => [c.d - 4, c.d + c.len + 4]), home = L - 52, tree = (b, x, d, s) => { const q = this.spot(t, x, d); lift = q.y; MiniStage.tree(b, q.x, q.z, s); };
    for (let a = -24; a < L + 60; a += 70) keep(G.solid(b => {
      const old = b.at; b.at = (x, y, z, ...m) => old.call(b, x, y + lift, z, ...m);
      for (let d = a; d < a + 70; d += 4.4) for (const k of [-1, 1]) { const x = this.EDGE + 2.6 + r() * 2.6, far = this.EDGE + 7 + r() * 12; if (gate.some(g => d > g[0] - 2 && d < g[1] + 1)) continue; if (d < home && !(d > cave.a - 3 && d < cave.b)) tree(b, k * x, d + r() * 2, 1.1 + r() * 0.8); if (r() < 0.8 && (d < home || far > 17)) tree(b, k * far, d + r() * 3, 1.4 + r()); }
      for (const o of list) if (o.k === 't' && !o.eis && o.d >= a && o.d < a + 70) tree(b, o.x, o.d, 1.25);
      lift = 0;
    }));

    // Hindernisse
    const ice = [0x9fd4f7, 0xc9eafc, 0x7dbdf0], wedge = this.wedge(), arrow = new THREE.ShapeGeometry(new THREE.Shape([[-1.2, -0.7], [0, 0.3], [1.2, -0.7], [1.2, 0], [0, 1], [-1.2, 0]].map(q => new THREE.Vector2(...q)))).rotateX(-Math.PI / 2), marks = new Builder(), mark = (x, d, up, c, s = 1) => { const q = this.spot(t, x, d); marks.at(q.x, q.y + up, q.z, q.a, s).add(arrow, c, [0, 0, 0], [pitch(d), 0, 0]); };
    for (const o of list) {
      if (o.k === 'l') { const h = o.half || 2.5; set(o.x, o.d); b.add(GEO.cyl, 0x7a5236, [0, 0.35, 0], [0, 0, Math.PI / 2], [0.38, h * 2, 0.38]); for (const k of [-1, 1]) b.add(GEO.cyl, 0xe0bd8c, [k * (h + 0.01), 0.35, 0], [0, 0, Math.PI / 2], [0.31, 0.05, 0.31]).add(GEO.cyl, 0xb98a5c, [k * (h + 0.03), 0.35, 0], [0, 0, Math.PI / 2], [0.14, 0.05, 0.14]); for (let i = 0; i < 5; i++) b.add(GEO.ballLow, 0xffffff, [(i / 4 - 0.5) * h * 1.7, 0.67, 0], [0, i, 0], [h * 0.24, 0.12, 0.3]); b.add(GEO.cyl, 0x6a4733, [h * 0.4, 0.8, 0.05], [0.2, 0, -0.5], [0.08, 0.5, 0.08]); }
      if (o.k === 't' && o.eis) { set(o.x, o.d, r() * 3); b.add(GEO.crystal, ice[1], [0, 1.1, 0], [0.06, 0, 0.05], [0.62, 1.9, 0.62]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.add(GEO.crystal, ice[i % 3], [Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55], [Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4], [0.32, 0.75 + r() * 0.6, 0.32]); } b.add(GEO.ball, 0xffffff, [0, 0, 0], [0, 0, 0], [1.1, 0.2, 1]); }
      if (o.k === 'b') for (const k of [0, 1.1]) mark(o.x, o.d - 0.6 + k, 0.06, 0xffb400);
      if (o.k === 'r') {
        set(o.x, o.d); b.add(wedge, 0xa8d8f8, [0, 0, 0], [pitch(o.d - 1.5), 0, 0]); for (const k of [-1, 1]) { b.add(GEO.cyl, 0xe0263c, [k * 1.95, 1, 0], [0, 0, 0], [0.07, 2.4, 0.07]).add(GEO.box, k > 0 ? 0xffc62e : 0xe0263c, [k * 1.95 + 0.36, 1.95, 0], [0, 0, 0], [0.7, 0.42, 0.04]); }
        const h = this.slope(t, o.d - 1.5); for (const m of [2.2, 1.1]) { const q = this.spot(t, o.x, o.d); marks.at(q.x, q.y, q.z, q.a, 1).add(arrow, 0xff8a1e, [0, 0.12 + (3 - m) * 0.36 - m * h, m], [Math.atan(h) + 0.345, 0, 0], [1.1, 1, 0.8]); }
      }
      if (o.k === 'c') {
        // Holzbrücke mit Geländer, an den Kanten Eiszacken
        for (let i = 0; i < 16; i++) { set(o.x, o.d - 0.3 + i * 0.64); b.add(GEO.box, [0xa9764c, 0x98683f, 0xb98452][i % 3], [0, -0.03, 0], [pitch(o.d), (r() - 0.5) * 0.04, 0], [3.7, 0.16, 0.58]); if (i % 3 === 0) for (const k of [-1, 1]) b.add(GEO.cyl, 0x75513a, [k * 1.85, 0.4, 0], [0, 0, 0], [0.09, 1.1, 0.09]).add(GEO.ball, 0xffffff, [k * 1.85, 0.97, 0], [0, 0, 0], [0.15, 0.09, 0.15]); }
        for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { set(o.x + k * 1.85, o.d + 0.65 + i * 1.92); b.add(GEO.box, 0x8d6547, [0, 0.72, 0], [pitch(o.d), 0, 0], [0.1, 0.12, 2]); }
        for (let i = 0; i < 34; i++) { const x = (i / 33 * 2 - 1) * 13, far = i % 2; if (Math.abs(x - o.x) < 2.3) continue; set(x, far ? o.d + o.len - 0.1 : o.d - 0.05); const h = 0.8 + r() * 1.8; b.add(GEO.cone, ice[i % 3], [0, -h / 2 - 0.02, far ? 0.15 : -0.1], [Math.PI, 0, 0], [0.28 + r() * 0.2, h, 0.25]).add(GEO.ballLow, 0xffffff, [0, 0, 0], [0, i, 0], [0.55, 0.14, 0.35]); }
        for (const k of [-1, 1]) { set(k * 7.6, o.d - 7); b.add(GEO.cyl, 0x75513a, [0, 1, 0], [0, 0, 0], [0.09, 2, 0.09]).add(GEO.box, 0xffc62e, [0, 1.8, 0.05], [0, 0, Math.PI / 4], [1, 1, 0.08]).add(GEO.box, 0x20233c, [0, 1.9, 0.11], [0, 0, 0], [0.13, 0.5, 0.04]).add(GEO.box, 0x20233c, [0, 1.5, 0.11], [0, 0, 0], [0.13, 0.13, 0.04]); }
      }
      if (o.k === 'g') {
        // Felsgrat teilt die Bahn, das Schild zeigt zur schnellen Seite mit den Pfeilen
        for (let e = 0; e <= o.len; e += 1.7) { set(0, o.d + e, r() * 3); const s = 0.95 + r() * 0.25, h = 1.5 + r() * 1.3; Lichtung.stone(b, (r() - 0.5) * 0.3, 0, s, h, s, r, Math.round(e)); if (Math.round(e) % 5 === 0) Lichtung.tuft(b, 1.1, 0.4, r); }
        for (const e of [9, 20, 31]) { const q = this.spot(t, 0, o.d + e); at.call(b, q.x, q.y + 1.6, q.z, 0, 0.75); for (let i = 0; i < 3; i++) { const v = 1.05 - i * 0.27; b.add(GEO.tree, 0x2a7a56, [0, 0.9 + i * 0.74, 0], [0, i, 0], [v, 1.25, v]).add(GEO.tree, 0xf6faff, [0, 1.13 + i * 0.74, 0], [0, i, 0], [v * 0.74, 0.9, v * 0.74]); } }
        set(0, o.d - 1.6); b.add(GEO.cyl, 0x75513a, [0, 1.3, 0], [0, 0, 0], [0.1, 2.6, 0.1]).add(GEO.box, 0xffb400, [o.s * 0.35, 2.3, 0.08], [0, 0, 0], [1.9, 0.62, 0.1]).add(GEO.crystal, 0xffb400, [o.s * 1.3, 2.3, 0.08], [0, 0, 0], [0.55, 0.55, 0.05]); for (const k of [0, 1]) b.add(GEO.crystal, 0xffffff, [o.s * (0.1 + k * 0.55), 2.3, 0.14], [0, 0, 0], [0.24, 0.2, 0.02]); b.add(GEO.ball, 0xffffff, [o.s * 0.3, 2.64, 0.05], [0, 0, 0], [0.8, 0.1, 0.12]);
      }
    }
    const arrows = marks.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); keep(arrows);

    // Eishöhle: Rippen aus Eis und leuchtende Kristalle an den Wänden
    for (let e = cave.a + 2; e < cave.b - 2; e += 5.2) { set(0, e); for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13 * Math.PI; b.add(GEO.box, ice[(i + Math.round(e)) % 3], [Math.cos(u) * 9.4, Math.sin(u) * 11.2 - 0.4, (r() - 0.5) * 0.3], [0, 0, Math.atan2(Math.cos(u) * 11.2, -Math.sin(u) * 9.4) + Math.PI / 2], [1.1 + r() * 0.5, 2.7, 1.1]); if (i > 2 && i < 10 && i % 2) b.add(GEO.cone, 0xdff3ff, [Math.cos(u) * 8.6, Math.sin(u) * 11.2 - 1.9, 0], [Math.PI, 0, 0], [0.22, 1.5, 0.22]); } }
    for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1, d = cave.a + 2 + i * (cave.b - cave.a - 4) / 26, x = k * (8 + r() * 1.2), q = this.spot(t, x, d), c = [0x6fe0ff, 0xb98cff, 0x7dffd8][i % 3], h = 1 + r() * 1.3; set(x, d); b.add(GEO.ballLow, 0xdcebfb, [k * 0.9, 0.2, 0], [0, i, 0], [1.6, 1 + r(), 1.5]); w.bright.at(q.x, q.y, q.z, i).add(GEO.crystal, c, [0, h * 0.6, 0], [0.2, 0, -0.2 * k], [0.32, h, 0.32]).add(GEO.crystal, c, [0.4, h * 0.3, 0.3], [0.4, 1, 0.3], [0.2, h * 0.55, 0.2]); if (i % 2 === 0 || r() < 0.4) w.glows.push([new THREE.Vector3(q.x, q.y + 1, q.z), c, 3.4]); }

    // Pistenstangen, in engen Kurven Pfeiltafeln an der Außenseite
    for (let d = 6; d < L; d += 8) { if (d > cave.a - 2 && d < cave.b || gate.some(g => d > g[0] && d < g[1])) continue; for (const k of [-1, 1]) { set(k * 7.35, d); b.add(GEO.cyl, k < 0 ? 0xe0263c : 0x2a7be0, [0, 0.75, 0], [0, 0, 0], [0.06, 1.6, 0.06]).add(GEO.cyl, 0xffffff, [0, 1.2, 0], [0, 0, 0], [0.066, 0.25, 0.066]); } const q = this.bend(t, d) * 4; if (Math.abs(q) > 0.055) { const k = -Math.sign(q); set(k * 8.5, d + 2, k * 0.5); b.add(GEO.cyl, 0x75513a, [0, 0.6, 0], [0, 0, 0], [0.07, 1.4, 0.07]).add(GEO.box, 0xffffff, [0, 1.3, 0], [0, 0, 0], [1.7, 0.75, 0.08]); for (const e of [-0.45, 0.2]) for (const v of [-1, 1]) b.add(GEO.box, 0xe0263c, [e * -k + 0.1 * -k, 1.3 + v * 0.14, 0.05], [0, 0, v * 0.75 * k], [0.5, 0.16, 0.04]); } }
    // Dorf am Ziel mit Zuschauern
    for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, d = home + 6 + i * 11; world(k * (15.5 + i % 3), d, -0.75, q => w.house(q.x, q.z, q.a - k * Math.PI / 2, 1.35, [0xd9655b, 0xe8b25a, 0x9fc7d8, 0xc9b48f][i % 4], [0x1f7a5a, 0x9c2f3d, 0x31507e][i % 3])); }
    for (let i = 0; i < 12; i++) { const k = i % 2 ? 1 : -1, d = home + 4 + Math.floor(i / 2) * 10; world(k * 8.7, d, 0, q => w.lamp(q.x, q.z)); if (d < L + 6) world(k * (9.6 + r()), d + 4 + r() * 2, 0, q => w.snowman(q.x, q.z, 0.85 + r() * 0.3, q.a - k * 1.2, [0xe0263c, 0x2a7be0, 0x1f9d5c, 0xffb400][i % 4])); }
    lift = 0; const n0 = G.scene.children.length; Lichtung.finish(G, w); [...G.scene.children].slice(n0).forEach(keep);

    // Start und Ziel
    const line = (d, gate) => { const q = this.spot(t, 0, d), g = new THREE.Group(); g.position.set(q.x, q.y, q.z); g.rotation.set(pitch(d), q.a, 0, 'YXZ'); g.add(G.solid(b => { for (let i = 0; i < 15; i++) for (let k = 0; k < 2; k++) b.at(0, 0, 0).add(GEO.box, (i + k) % 2 ? 0xffffff : 0x20233c, [-7 + i, 0.03, -k], [0, 0, 0], [1, 0.05, 1]); if (gate) { for (const k of [-1, 1]) G.cane(b, k * 7.8, 0, 1.5, k > 0 ? Math.PI : 0); b.at(0, 0, 0).add(GEO.box, 0xd8203a, [0, 5.4, 0], [0, 0, 0], [13.4, 1.2, 0.3]); for (let i = 0; i < 9; i++) b.add(GEO.ball, 0xffffff, [(i / 8 - 0.5) * 12.6, 6.02, 0], [0, 0, 0], [0.9, 0.14, 0.24]); } })); if (gate) { const m = this.sign('ZIEL', 6, 1.2); m.position.set(0, 5.4, 0.2); g.add(m); } keep(g); }; line(3, false); line(L, true);

    // Rollende Schneekugeln und Schlitten
    G.kugeln = list.filter(o => o.k === 'k').map(o => { const m = G.mesh(new THREE.IcosahedronGeometry(1.3, 2), 0xffffff, { flatShading: true }); keep(m); m.o = o; return m; });
    G.sleds = G.players.map(p => { const m = G.solid(b => { b.add(GEO.box, p.color, [0, 0.34, 0], [0, 0, 0], [1, 0.14, 1.9]); for (const k of [-1, 1]) b.add(GEO.box, 0xffc62e, [k * 0.42, 0.07, 0], [0, 0, 0], [0.09, 0.09, 2.1]).add(GEO.box, 0x8a5a2b, [k * 0.42, 0.2, 0.5], [0, 0, 0], [0.08, 0.24, 0.1]).add(GEO.box, 0x8a5a2b, [k * 0.42, 0.2, -0.5], [0, 0, 0], [0.08, 0.24, 0.1]); }); m.rotation.order = 'YXZ'; return m; });
  }
});

(() => {
  const { W } = Rodeln, RAMP = 3;
  // Wem die Kamera folgt: den eigenen Figuren, sonst der vordersten
  const seen = (G, s) => { const mine = s.p.filter((p, i) => G.players[i].local); return mine.length ? mine : [...s.p].sort((a, b) => b.d - a.d).slice(0, 1); };
  const ramp = (t, x, d) => { for (const o of t.list) if (o.k === 'r' && d > o.d - RAMP && d < o.d && Math.abs(x - o.x) < 1.9) return 1.1 * (1 - (o.d - d) / RAMP); return 0; };
  MiniGames.register({
    id: 'schlitten', name: 'Schlitten\u00adrennen', icon: '🛷', kind: 'action', short: 'Als Erstes ins Ziel', ctl: { type: 'stick', btn: 'Springen', hint: 'Links lenken, rechts springen.' },
    text: 'Rast den kurvigen Berg hinunter ins Ziel. Weicht Bäumen und rollenden Schneekugeln aus und springt über Baumstämme. Gelbe Pfeile geben Schwung, über Schanzen fliegt ihr weit. Die Schlucht schafft ihr über die Schanze oder die Brücke. In Kurven zieht es euch nach außen, auf Eis lenkt es sich schwer. Die Strecke ist jedes Mal anders.',
    // sv: Tempo zur Seite, f: Restzeit eines Sturzes in die Schlucht, o: zuletzt berührtes Hindernis
    make: n => ({ t: 0, seed: Math.floor(Math.random() * 1e6), p: Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * Math.min(2.6, 10.6 / (n - 1)), y: 0, d: 0, v: 0, vy: 0, sv: 0, st: 0, f: 0, o: -1, fin: 0, tilt: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; const T = Rodeln.track(s.seed), { list, L } = T, lead = Math.max(...s.p.map(p => p.d));
      s.p.forEach((p, i) => {
        const a = I[i], old = p.d, ev = t => E.ev(t, { x: p.x, y: p.y, z: -p.d }, i); if (p.fin) { p.v *= Math.exp(-1.4 * dt); p.d += p.v * dt; p.y = Math.max(0, p.y - 6 * dt); p.tilt = 0; return; }
        if (p.f > 0) { p.f -= dt; p.y -= 9 * dt; if (p.f <= 0) { const c = list[p.o]; p.f = 0; p.y = 0; p.vy = 0; p.d = c.d + c.len + 0.8; p.v = 2; p.st = 0.5; p.sv = 0; } return; }
        const want = p.st > 0 ? 3 : 14 + clamp((lead - p.d) * 0.13, 0, 2.6) + clamp((-Rodeln.slope(T, p.d) - 0.1) * 14, -1.5, 2); p.st = Math.max(0, p.st - dt); p.v += (want - p.v) * (1 - Math.exp(-(p.v > want ? 0.9 : 1.7) * dt));
        const x = clamp(a.x, -1, 1), air = p.y > 0.05 && p.vy !== 0, ice = !air && T.ice.some(q => p.d > q.a + 3 && p.d < q.b - 3); p.tilt = x; p.sv += (x * 8 * Math.min(1, p.v / 6) - p.sv) * (1 - Math.exp(-(ice ? 2.2 : 14) * dt));
        p.x += (p.sv - (air ? 0 : Rodeln.bend(T, p.d) * p.v * p.v * 0.32)) * dt; if (Math.abs(p.x) > W) { p.x = Math.sign(p.x) * W; p.sv = 0; } p.d += p.v * dt;
        // Höhe: am Boden, auf einer Schanze oder in der Luft
        const base = ramp(T, p.x, p.d), was = ramp(T, p.x, old); if (p.vy === 0) { if (was > 0.5 && !base && !p.st) { p.vy = 8.4; p.v = Math.max(p.v, 18.5); ev('boost'); } else p.y = base; }
        if (a.p && p.vy === 0) { p.vy = 6.6; ev('jump'); } if (p.vy !== 0) { p.y += p.vy * dt; p.vy -= 17 * dt; if (p.y <= base && p.vy < 0) { p.y = base; p.vy = 0; } }
        for (let k = 0; k < list.length; k++) {
          const o = list[k]; if (o.d > p.d + 1.4) break; const dx = p.x - o.x;
          if (o.k === 'c') { if (p.vy === 0 && p.y <= 0 && p.d > o.d + 0.5 && p.d < o.d + o.len - 0.4 && Math.abs(dx) > 1.75) { p.o = k; p.f = 0.8; p.v = 0; ev('fall'); return; } continue; }
          if (o.k === 'g') { if (p.d > o.d - 0.6 && p.d < o.d + o.len + 0.6 && Math.abs(p.x) < 1.55) { const e = Math.sign(p.x) || 1; if (old <= o.d - 0.6 && p.o !== k && Math.abs(p.x) < 1.25 && p.y < 1.8) { p.v = 2; p.st = 0.5; ev('crash'); } p.o = k; p.x = e * 1.55; p.sv = 0; } continue; }
          if (k <= p.o - 3 || p.o === k) continue;
          if (o.k === 'k') { const e = p.x - Rodeln.roll(o, s.t); if (Math.abs(o.d - p.d) < 1.2 && Math.abs(e) < 1.65 && p.y < 2) { p.o = k; p.v = 2; p.st = 0.55; p.x = clamp(p.x + Math.sign(e || 1) * 1.1, -W, W); ev('crash'); } continue; }
          if (o.d < old - 0.7 || o.d > p.d + 0.7 || Math.abs(dx) > (o.k === 't' ? 1.05 : o.k === 'l' ? (o.half || 2.5) + 0.2 : 1.5)) continue;
          if (o.k === 't' && p.y < 1.9) { p.o = k; p.v = 2; p.st = 0.55; p.x = clamp(p.x + Math.sign(dx || 1) * 0.9, -W, W); ev('crash'); } if (o.k === 'l' && p.y < 0.5) { p.o = k; p.v *= 0.4; p.st = 0.2; ev('crash'); } if (o.k === 'b' && p.y < 0.6) { p.o = k; p.v = 22; ev('boost'); }
        }
        if (p.d >= L) { p.fin = s.t; ev('finish'); }
      });
      const first = Math.min(...s.p.filter(p => p.fin).map(p => p.fin)); return s.p.every(p => p.fin) || s.t > 110 || s.t > first + 10;
    },
    ahead(s, dt) { s.t += dt; s.p.forEach(p => { p.d += p.v * dt; }); },
    bot(s, i, E) {
      const p = s.p[i], m = E.mem[i], T = Rodeln.track(s.seed), list = T.list; m.skill ??= rnd(0.74, 0.94); m.see ??= {}; let to = m.lane ??= rnd(-3, 3), jump = false; if (p.f > 0) return {};
      for (let k = 0; k < list.length; k++) {
        const o = list[k], gap = o.d - p.d; if (gap > 30) break; if (o.k === 'g' && gap < 0 && gap > -o.len) { const e = Math.sign(p.x) || 1; if (to * e < 2.6) to = e * 3.6; } if (gap < 0) continue; m.see[k] ??= Math.random() < m.skill ? 1 + Math.random() : 0; const see = m.see[k];
        if (o.k === 'c') { const x = see > 1.45 || !see ? o.rx : o.x; if (gap < 26) { if (see) to = x; if (gap < 1.4 && Math.abs(p.x - o.x) > 1.6 && see) jump = true; break; } }
        if (o.k === 'g' && gap < 24) { to = (Math.abs(p.x) > 1.5 ? Math.sign(p.x) : see > 1.3 ? o.s : -o.s) * 3.7; if (gap > 6) break; }
        if (!see) continue; if (o.k === 'r' && gap < 17 && (!list[k + 1] || list[k + 1].k !== 'c')) { to = o.x; break; }
        if (o.k === 'k' && gap < 13) { const q = Rodeln.roll(o, s.t + gap / Math.max(6, p.v)); if (Math.abs(q - p.x) < 2.6) to = q > 0 ? q - 4 : q + 4; break; }
        if (o.k === 't' && Math.abs(o.x - p.x) < 1.9 && gap < 11) { to = o.x + (p.x > o.x && o.x < W - 2.2 || o.x < -W + 2.2 ? 2.4 : -2.4); break; } if (o.k === 'l' && Math.abs(o.x - p.x) < 2.9 && gap < 2.4 && p.vy === 0) jump = true; if (o.k === 'b' && gap < 13 && Math.abs(o.x - p.x) < 4) { to = o.x; break; }
      }
      return { x: clamp((to - p.x) * 1.2 - p.sv * 0.08 + Rodeln.bend(T, p.d) * p.v * p.v * 0.04, -1, 1), y: 0, p: jump };
    },
    build(G, s) { Rodeln.build(G, s.seed); },
    draw(G, s, dt) {
      const T = Rodeln.track(s.seed), lo = Math.min(...seen(G, s).map(p => p.d)); G.off = -Rodeln.high(T, lo); G.land.position.y = G.off;   // Der Berg hebt sich, statt dass alles nach unten wandert: So bleiben Himmel, Schnee und Schatten, wo sie sind
      s.p.forEach((p, i) => {
        const q = Rodeln.spot(T, p.x, p.d), y = q.y + G.off + p.y, spin = p.st > 0.2 ? p.st * 9 : p.f > 0 ? p.f * 8 : 0, yaw = Math.PI + q.a + spin - p.tilt * 0.35, dip = p.vy ? -p.vy * 0.035 : -Math.atan(Rodeln.slope(T, p.d)); G.place(i, { x: q.x, y: y + 0.38, z: q.z, r: yaw }, dt, { still: true, noRing: true, lean: 0.12 + dip }); const m = G.sleds[i]; m.position.set(q.x, y, q.z); m.rotation.set(dip, yaw, p.tilt * 0.1);
        if (p.v > 6 && p.y < 0.05 && !p.f && Math.random() < dt * 22) G.fx.add({ p: new THREE.Vector3(q.x + rnd(-0.5, 0.5), y + 0.1, q.z + 1), v: new THREE.Vector3(rnd(-1, 1), rnd(2, 3.6), 3), size: 0.18, life: 0.5 });
      });
      G.kugeln.forEach(m => { const x = Rodeln.roll(m.o, s.t), q = Rodeln.spot(T, x, m.o.d); m.position.set(q.x, q.y + 1.2, q.z); m.rotation.set(0, q.a, -x / 1.3); });
    },
    // Ereignisse kommen in Streckenmetern an
    onEvent(G, type, i, x, y, z) {
      const f = MG_FX[type], T = Rodeln.track(G.run.st.s.seed); if (!f || !G.players[i]) return; const q = Rodeln.spot(T, x, -z), mine = G.players[i].local; if (f[0] && (mine || !G.run.humans.length || type === 'finish')) Sound.play(f[0], i);
      if (f[1] !== undefined) G.fx.burst(new THREE.Vector3(q.x, q.y + (G.off || 0) + y, q.z), f[2], { color: f[1], speed: 4.5, size: 0.2 }); if (f[3] && mine) G.shake = Math.max(G.shake || 0, f[3]); return true;
    },
    camera(G, s) {
      const T = Rodeln.track(s.seed), list = seen(G, s), hi = Math.max(...list.map(p => p.d)), lo = Math.min(...list.map(p => p.d)), x = list.reduce((a, p) => a + p.x, 0) / list.length * (innerWidth < innerHeight ? 0.85 : 0.45), back = 9.5 + Math.min(16, hi - lo) * 0.9, tall = innerWidth < innerHeight ? 1.5 : 1, a = Rodeln.spot(T, x, lo - back * tall + Math.min(0, lo - hi + 16)), b = Rodeln.spot(T, x, hi + 9), off = G.off || 0;
      return { from: [a.x, a.y + off + 6.2 * tall + (hi - lo) * 0.25, a.z], to: [b.x, b.y + off + 1.2, b.z], k: 9 };
    },
    score: (s, i) => (s.p[i].fin ? s.p[i].fin.toFixed(1) + ' s' : Math.max(0, Math.round(Rodeln.track(s.seed).L - s.p[i].d)) + ' m'), result: s => s.p.map(p => (p.fin ? 1000 - p.fin : p.d - 1000))
  });
  const l = MiniGames.list, g = l.pop(); l.splice(l.findIndex(q => q.id === 'eis') + 1, 0, g);   // steht in den Listen an der alten Stelle
})();
