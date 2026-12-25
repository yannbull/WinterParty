// Schneeballschlacht: großes Feld mit Schneeburg, zwei begehbaren Iglus, Eisteichen und Mauern, die unter Treffern zerbröseln.
// Aufbau eines Spiels: siehe Kopf von minigames.js. Der Rahmen (Häuser, Wald, Laternen) kommt aus Hof.build in mg_hof.js.
'use strict';

const Schnee = (() => {
  // Alles ist doppelt da: Die zweite Hälfte liegt genau gegenüber, damit keine Seite besser ist
  const both = l => [...l, ...l.map(([x, z, ...more]) => [-x, -z, ...more])], wall = (ax, az, bx, bz) => [[ax, az, bx, bz], [-bx, -bz, -ax, -az]];
  return {
    W: 19, D: 12, R: 5, H: 1.45, TH: 0.42, HP: 5,   // halbe Größe des Felds, runde Ecken, Höhe und halbe Dicke der Mauern, Treffer bis sie weg sind
    WALLS: [wall(-4.3, -3.9, -1.7, -3.9), wall(1.7, -3.9, 4.3, -3.9), wall(-5, -3.2, -5, -1.7), wall(-5, 1.7, -5, 3.2), wall(-1.4, -8, 1.4, -8), wall(-8.6, -7.6, -6, -7.6), wall(7.4, -10, 7.4, -7.4)].flat(),
    // Feste Hindernisse: [x, z, Radius, Art]
    THINGS: both([[-5, -3.9, 0.78, 'turm'], [5, -3.9, 0.78, 'turm'], [-8, 0.2, 0.5, 'baum'], [-4.2, -10.4, 0.5, 'baum'], [-17.2, 3.4, 0.5, 'baum'], [3.4, -10.3, 0.9, 'fels'], [-10.4, 9.4, 0.92, 'mann'], [-10.6, -9.8, 0.85, 'kiste']]),
    LOGS: both([[-15.4, -0.7]]), PONDS: both([[-12, -4.4, 3.7, 2.4]]),
    IGLOOS: [{ x: -12.4, z: 4.2, doors: [0, Math.PI / 2] }, { x: 12.4, z: -4.2, doors: [Math.PI, -Math.PI / 2] }], IR: 2.35,   // doors: Richtung der Eingänge, 0 = rechts, PI/2 = vorne
    SPOTS: [[0, 0], ...both([[-12.4, 4.2], [-12, -4.4], [0, -10.2]])],   // hier erscheinen die Extras
    turn(a, b) { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; },
    rim: Heiss.rim, inside(p) { return this.IGLOOS.findIndex(h => Math.hypot(p.x - h.x, p.z - h.z) < this.IR); },
    ice(p) { return this.PONDS.some(([x, z, w, d]) => ((p.x - x) / w) ** 2 + ((p.z - z) / d) ** 2 < 1); }
  };
})();
// Wände der Iglus als Kette kleiner Kreise, mit Lücken an den Eingängen
Schnee.ROUND = [...Schnee.THINGS, ...Schnee.LOGS.flatMap(([x, z]) => [-0.85, 0, 0.85].map(k => [x + k, z, 0.48])),
  ...Schnee.IGLOOS.flatMap(h => Array.from({ length: 32 }, (_, i) => i / 32 * Math.PI * 2).filter(a => h.doors.every(d => Schnee.turn(a, d) > 0.56)).map(a => [h.x + Math.cos(a) * Schnee.IR, h.z + Math.sin(a) * Schnee.IR, 0.28]))];

// --- Aussehen --------------------------------------------------------------------------------------------------------
Object.assign(Schnee, {
  WHITE: [0xf6f9ff, 0xe4edfb, 0xd5e2f6, 0xecf2fd],
  // Mauer aus Schneeblöcken mit Zinnen, liegt entlang x um den Ursprung. l: halbe Länge
  bricks(b, l, r) {
    b.at(0, 0, 0); const L = l + 0.36, rows = 3, h = 0.37; b.add(GEO.box, 0xb4c6e6, [0, rows * h / 2, 0], [0, 0, 0], [L * 2 - 0.12, rows * h - 0.05, 0.62]);
    for (let y = 0; y < rows; y++) { const n = Math.max(2, Math.round(L * 2 / 0.72)), q = L * 2 / n; for (let i = 0; i < n + y % 2; i++) { const a = Math.max(-L, -L + (i - (y % 2) / 2) * q), e = Math.min(L, -L + (i + 1 - (y % 2) / 2) * q); b.add(GEO.box, this.WHITE[(i * 3 + y + Math.floor(r() * 2)) % 4], [(a + e) / 2, (y + 0.5) * h, (r() - 0.5) * 0.03], [0, (r() - 0.5) * 0.04, 0], [e - a - 0.035, h - 0.035, 0.76 + r() * 0.05]); } }
    const m = Math.max(2, Math.round(L * 2 / 0.95)); for (let i = 0; i < m; i++) { const x = ((i + 0.5) / m * 2 - 1) * L; b.add(GEO.box, this.WHITE[i % 4], [x, 1.26, 0], [0, (r() - 0.5) * 0.08, 0], [0.52, 0.34, 0.72]).add(GEO.ball, 0xffffff, [x, 1.42, 0], [0, 0, 0], [0.27, 0.1, 0.36]); if (i) b.add(GEO.ball, 0xffffff, [x - L / m, 1.12, 0], [0, 0, 0], [0.24, 0.07, 0.34]); }
  },
  tower(b, x, z, r, color) {
    b.add(GEO.cyl, 0xb4c6e6, [0, 0.95, 0], [0, 0, 0], [0.72, 1.9, 0.72]); for (let y = 0; y < 5; y++) for (let i = 0; i < 7; i++) { const a = (i + (y % 2) / 2) / 7 * 6.283; b.add(GEO.box, this.WHITE[(i + y * 2) % 4], [Math.cos(a) * 0.66, 0.19 + y * 0.38, Math.sin(a) * 0.66], [0, -a, 0], [0.32, 0.345, 0.6]); }
    b.add(GEO.cyl, 0xe4edfb, [0, 1.95, 0], [0, 0, 0], [0.9, 0.14, 0.9]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; b.add(GEO.box, this.WHITE[i % 4], [Math.cos(a) * 0.74, 2.16, Math.sin(a) * 0.74], [0, -a, 0], [0.28, 0.32, 0.44]).add(GEO.ball, 0xffffff, [Math.cos(a) * 0.74, 2.33, Math.sin(a) * 0.74], [0, -a, 0], [0.16, 0.07, 0.23]); }
    b.add(GEO.cyl, 0x7b563c, [0, 2.7, 0], [0, 0, 0], [0.045, 1.6, 0.045]).add(GEO.ball, 0xffc62e, [0, 3.52, 0], [0, 0, 0], 0.09).add(GEO.cone, color, [0.42, 3.22, 0], [0, 0, -Math.PI / 2], [0.24, 0.8, 0.03]); Lichtung.drift(b, 0, 0, 1.15, 1.1, 0.16);
  },
  // Iglu. top: obere Hälfte, sie verschwindet, solange man selbst drin ist. at(x, z, Winkel) setzt den Ursprung
  igloo(b, h, top, r, at) {
    const ROWS = 7, O = 2.6, H = 2.55; at(h.x, h.z, 0);
    if (top) b.add(new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2 * 4 / 7), 0xb4c6e6, [0, 0, 0], [0, 0, 0], [O - 0.1, H - 0.08, O - 0.1]);
    else { b.add(MG.disc, 0xcfe0f5, [0, 0.01, 0], [0, 0, 0], [2.3, 0.03, 2.3]).add(MG.disc, 0x9c2f3d, [0, 0.025, 0], [0, 0, 0], [1.4, 0.03, 1.4]).add(MG.disc, 0xf3ead8, [0, 0.03, 0], [0, 0, 0], [1.22, 0.03, 1.22]).add(MG.disc, 0x2f6f8f, [0, 0.035, 0], [0, 0, 0], [1.02, 0.03, 1.02]); }
    for (let y = 0; y < ROWS; y++) {
      if (y > 1 !== top) continue; const f = (y + 0.5) / ROWS * Math.PI / 2, R = Math.cos(f) * O, Y = Math.sin(f) * H, n = Math.max(4, Math.round(R * 6.283 / 0.78)), hh = O * Math.PI / 2 / ROWS;
      for (let i = 0; i < n; i++) { const a = (i + (y % 2) / 2) / n * 6.283; if (y < 3 && h.doors.some(d => this.turn(a, d) * R < 1.28)) continue; b.add(GEO.box, this.WHITE[(i * 3 + y) % 4], [Math.cos(a) * (R - 0.14), Y, Math.sin(a) * (R - 0.14)], [0, -a, f], [0.42 + r() * 0.05, hh - 0.035, R * 6.283 / n - 0.035]); }
    }
    if (top) b.add(GEO.ball, 0xffffff, [0, H - 0.06, 0], [0, 0, 0], [0.6, 0.14, 0.6]);
    for (const d of h.doors) { at(h.x, h.z, -d); for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 * Math.PI, y = Math.sin(t) * 1.72; if (y > 1 !== top) continue; for (const k of [0, 1]) b.add(GEO.box, this.WHITE[(i + k) % 4], [2.42 + k * 0.4, y, Math.cos(t) * 1.36], [Math.PI / 2 - t, 0, 0], [0.38, 0.36, 0.62]); } if (top) b.add(GEO.ball, 0xffffff, [2.62, 1.88, 0], [0, 0, 0], [0.42, 0.1, 0.62]); }
  },
  // Schwebendes Extra: 1 Riesenball, 2 Dreifachwurf, 3 Herz
  item(G) {
    const g = new THREE.Group(), snow = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), kinds = [new THREE.Group(), new THREE.Group(), new THREE.Group()], ball = (p, x, y, z, s, m = snow) => { const q = new THREE.Mesh(GEO.ball, m); q.position.set(x, y, z); q.scale.setScalar(s); q.castShadow = true; p.add(q); return q; };
    ball(kinds[0], 0, 0, 0, 0.58); for (let i = 0; i < 3; i++) ball(kinds[1], Math.cos(i * 2.094) * 0.34, i === 2 ? 0.3 : -0.08, Math.sin(i * 2.094) * 0.34, 0.29);
    const s = new THREE.Shape(); s.moveTo(0, -0.55); s.bezierCurveTo(-0.95, 0.05, -0.55, 0.75, 0, 0.34); s.bezierCurveTo(0.55, 0.75, 0.95, 0.05, 0, -0.55); const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.08), new THREE.MeshStandardMaterial({ color: 0xf0304a, roughness: 0.35, emissive: 0xa01028, emissiveIntensity: 0.4 })); heart.castShadow = true; kinds[2].add(heart);
    const ring = g.ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.07; g.kinds = kinds; g.add(ring, ...kinds); g.visible = false; G.scene.add(g); return g;
  },
  COLORS: [0x2a9df0, 0xffb400, 0xf0304a]
});

// Umgebung und Boden, werden von Hof.build und Hof.ground aufgerufen
Object.assign(Hof, {
  schnee(G, w, b, flat, taken, r, W, D, back) {
    const L = Lichtung, S = Schnee;
    // Wall aus zusammengeschobenem Schnee rund ums Feld
    flat(0, 0); for (let i = 0; i < 120; i++) { const [x, z] = S.rim(i / 120, 1.15 + r() * 0.3), s = 0.72 + r() * 0.3; b.add(GEO.ballLow, [0xffffff, 0xeaf1fd, 0xf6f9ff][i % 3], [x, 0.04, z], [r(), r() * 6, 0], [s, z > S.D - 1 ? 0.34 + r() * 0.12 : 0.5 + r() * 0.28, s * 0.86]); }
    for (const [x, z, , kind] of S.THINGS) {
      if (kind === 'turm') { flat(x, z); S.tower(b, x, z, r, x < 0 === z < 0 ? 0xe0263c : 0x2a7be0); } else if (kind === 'baum') { flat(0, 0); L.drift(b, x, z, 1.1, 1, 0.16); w.tree(x, z, 1.02, Math.round(Math.abs(x))); } else if (kind === 'mann') w.snowman(x, z, 1.38, x < 0 ? 2.5 : -0.4, x < 0 ? 0x1f9d5c : 0xe0263c);
      else if (kind === 'fels') { flat(x, z, x); L.rock(b, 0, 0.82, r); } else { flat(x, z, 0.35); this.crate(b, 1.3, 1.1, r); }
    }
    for (const [x, z] of S.LOGS) { flat(x, z, Math.PI / 2); L.log(b, 0.95, 0.44, r); }
    for (const h of S.IGLOOS) S.igloo(b, h, false, r, flat);
    // Haufen am Fuß jeder Mauer, sie bleiben liegen, wenn die Mauer weg ist
    flat(0, 0); for (const [x, z, X, Z] of S.WALLS) { const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(GEO.ballLow, i % 2 ? 0xffffff : 0xe8f0fc, [lerp(x, X, t), -0.02, lerp(z, Z, t)], [0, r() * 6, 0], [0.62 + r() * 0.12, 0.15 + r() * 0.08, 0.58 + r() * 0.1]); } }
    // Schneebrocken am Ufer der Teiche
    for (const [x, z, pw, pd] of S.PONDS) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = 0.16 + r() * 0.16; b.add(GEO.ballLow, i % 3 ? 0xffffff : 0xdfe9fa, [x + Math.cos(a) * (pw + 0.12), 0, z + Math.sin(a) * (pd + 0.12)], [0, r() * 6, 0], [q * 1.5, q * 0.55, q]); }
    // Lagerfeuer mit Sitzstämmen und Schlitten hinter dem Feld
    const fz = back - 2.4; flat(0, fz); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; L.stone(b, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.2, 0.26, 0.2, r, i); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; b.add(GEO.cyl, 0x4b3226, [Math.cos(a) * 0.26, 0.3, Math.sin(a) * 0.26], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75], [0.075, 0.8, 0.075]); }
    for (const [x, a] of [[-2.1, 0.2], [2.1, -0.2]]) { flat(x, fz, a); L.log(b, 0.6, 0.3, r); } w.glows.push([new THREE.Vector3(0, 0.7, fz + 0.1), 0xff8a2b, 6]); G.scene.add(G.fire = L.flames(0, 0, fz)); taken([0, fz, 3]);
    for (const [x, z, a, c] of [[-14.6, back - 1.4, 1.2, 0xe0263c], [14.4, back - 1.6, -1.1, 0x2a7be0]]) { flat(x, z, a); for (const k of [-1, 1]) { b.add(GEO.cyl, c, [k * 0.42, 0.1, 0], [Math.PI / 2, 0, 0], [0.05, 2, 0.05]).add(GEO.hook, c, [k * 0.42, 0.34, 1], [0, Math.PI / 2, -Math.PI / 2], [0.24, 0.24, 0.2]); for (const y of [-0.55, 0.55]) b.add(GEO.cyl, 0x75513a, [k * 0.42, 0.26, y], [0, 0, 0], [0.045, 0.34, 0.045]); } for (let i = 0; i < 4; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x98683f, [-0.4 + i * 0.27, 0.45, 0], [0, 0, 0], [0.24, 0.07, 1.9]); taken([x, z, 1.5]); }
    // Vorrat an Schneebällen, gestapelt wie Kanonenkugeln, und zwei Zuschauer
    for (const [x, z] of [[-9.6, back + 0.7], [9.2, back + 0.6], [-W - 2.7, -D * 0.12], [W + 2.8, -D * 0.1]]) { flat(x, z, r()); for (let y = 0; y < 3; y++) for (let i = 0; i < 3 - y; i++) for (let k = 0; k < 3 - y; k++) b.add(GEO.ball, S.WHITE[(i + k + y) % 4], [(i - (2 - y) / 2) * 0.5, 0.24 + y * 0.38, (k - (2 - y) / 2) * 0.5], [0, 0, 0], 0.26); taken([x, z, 1.1]); }
    w.snowman(-W - 3.1, D * 0.62, 1, 1.2, 0xffb400); w.snowman(W + 3.1, D * 0.62, 1.05, -1.2, 0x8747d6);
  },
  schneeFloor(g, blob, r, W, D) {
    const S = Schnee, inner = () => [(r() - 0.5) * W * 1.9, (r() - 0.5) * D * 1.9], R = S.R + 0.7;
    // Festgetretener Schnee, etwas dunkler als drumherum
    g.save(); g.fillStyle = 'rgba(196,210,240,.75)'; g.beginPath(); g.roundRect(-W - 0.3, -D - 0.3, W * 2 + 0.6, D * 2 + 0.6, R); g.fill(); g.clip();
    for (let i = 0; i < 230; i++) { const [x, z] = inner(); blob(x, z, 0.8 + r() * 2, 0.5 + r() * 1.2, ['255,255,255', '166,184,224', '240,245,255'][i % 3], 0.34, r() * 3); }
    // Trampelpfade: rund um die Burg, durch ihre Tore und zu den Iglus
    const paths = [t => [Math.cos(t * 6.283) * 7, Math.sin(t * 6.283) * 5.9], t => [lerp(-17, 17, t), Math.sin(t * 6.283) * -1.1], t => [Math.sin(t * 6.283) * 1.2, lerp(-6.4, 6.4, t)]]; for (const k of [-1, 1]) paths.push(t => [k * lerp(6.4, 16, t), k * (lerp(5, 8.6, t) + Math.sin(t * 5) * 0.6)], t => [-k * lerp(6.6, 15.8, t), k * lerp(4.4, 8.8, t) + k * Math.sin(t * 3.1) * 2]);
    for (const f of paths) { for (let i = 0; i <= 90; i++) { const [x, z] = f(i / 90); blob(x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.6, 0.7 + r() * 0.5, 0.5 + r() * 0.4, '140,158,204', 0.2, r() * 3); } }
    const step = (x, z, a, k) => { g.save(); g.translate(x - Math.sin(a) * k * 0.2, z + Math.cos(a) * k * 0.2); g.rotate(a); g.fillStyle = 'rgba(96,112,164,.34)'; g.beginPath(); g.ellipse(0.05, 0, 0.13, 0.085, 0, 0, 7); g.ellipse(-0.13, 0, 0.08, 0.07, 0, 0, 7); g.fill(); g.restore(); };
    for (const f of paths) for (let i = 1; i < 44; i++) { const [x, z] = f(i / 45), [u, v] = f((i + 0.5) / 45); step(x, z, Math.atan2(v - z, u - x), i % 2 ? 1 : -1); }
    for (let k = 0; k < 16; k++) { let [x, z] = inner(), a = r() * 6.28; for (let i = 0; i < 14; i++) { step(x, z, a, i % 2 ? 1 : -1); a += (r() - 0.5) * 0.4; x += Math.cos(a) * 0.42; z += Math.sin(a) * 0.42; } }
    // Abdrücke geplatzter Schneebälle
    for (let i = 0; i < 46; i++) { const [x, z] = inner(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, z, 0.12 + r() * 0.1, 0, 7); g.fill(); for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = 0.22 + r() * 0.3; g.beginPath(); g.arc(x + Math.cos(a) * d, z + Math.sin(a) * d * 0.8, 0.03 + r() * 0.05, 0, 7); g.fill(); } }
    for (const [x, z, X, Z] of S.WALLS) blob((x + X) / 2 + 0.1, (z + Z) / 2 + 0.15, (X - x) / 2 + 1, (Z - z) / 2 + 0.95, '112,130,186', 0.45); for (const [x, z, q] of S.THINGS) blob(x + 0.1, z + 0.15, q * 1.7, q * 1.5, '112,130,186', 0.45); for (const h of S.IGLOOS) blob(h.x, h.z + 0.2, 3.6, 3.4, '112,130,186', 0.42); for (const [x, z] of S.LOGS) blob(x, z + 0.15, 2, 1, '112,130,186', 0.42);
    // Gefrorene Teiche mit Rissen, Kratzern und Blasen im Eis
    for (const [x, z, w, d] of S.PONDS) {
      g.save(); g.translate(x, z); g.beginPath(); g.ellipse(0, 0, w + 0.1, d + 0.1, 0, 0, 7); g.fillStyle = '#7db4e2'; g.fill(); g.clip(); blob(0, 0, w * 0.95, d * 0.95, '70,134,196', 0.55); blob(-w * 0.3, -d * 0.35, w * 0.7, d * 0.4, '214,240,255', 0.75, -0.2); blob(w * 0.4, d * 0.4, w * 0.4, d * 0.25, '206,234,255', 0.6, 0.3);
      for (let i = 0; i < 26; i++) { const a = r() * 6.28, px = (r() - 0.5) * w * 1.8, pz = (r() - 0.5) * d * 1.8; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.03; g.beginPath(); g.ellipse(px, pz, 0.6 + r() * 1.4, 0.3 + r() * 0.8, a, 0, 1 + r() * 1.4); g.stroke(); }
      for (let i = 0; i < 7; i++) { let a = i / 7 * 6.283 + r(), px = w * 0.15, pz = 0; g.strokeStyle = 'rgba(246,252,255,.9)'; g.lineWidth = 0.055; g.beginPath(); g.moveTo(px, pz); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * 0.65; pz += Math.sin(a) * 0.45; g.lineTo(px, pz); } g.stroke(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(236,248,255,.5)'; g.beginPath(); g.arc((r() - 0.5) * w * 1.7, (r() - 0.5) * d * 1.7, 0.03 + r() * 0.07, 0, 7); g.fill(); } g.restore(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.22; g.beginPath(); g.ellipse(x, z, w + 0.1, d + 0.1, 0, 0, 7); g.stroke();
    }
    // Stern im Burghof
    g.save(); g.fillStyle = 'rgba(42,123,224,.4)'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.arc(0, 0, 1.95, 0, 7, true); g.fill(); g.lineWidth = 0.16; g.strokeStyle = 'rgba(42,123,224,.4)'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0.3); g.lineTo(0, 1.7); g.moveTo(-0.4, 1.45); g.lineTo(0, 1.05); g.lineTo(0.4, 1.45); g.stroke(); } g.restore(); g.restore();
  }
});

(() => {
  const { W, D, R, H, TH, HP, WALLS, ROUND, SPOTS } = Schnee, BODY = 0.5, FAST = 17, TIME = 90, START = [[-15.4, -8], [15.4, 8], [15.4, -8], [-15.4, 8], [0.9, -10], [-0.9, 10], [-15.6, 0], [15.6, 0]], TRIO = [[0.9, -10], [-15.2, 8.2], [15.6, 7.6]], FULL = WALLS.map(() => HP);
  // m: Zustand der Mauern, 0 = weg
  const once = (p, m) => {
    for (const [x, z, q] of ROUND) { const dx = p.x - x, dz = p.z - z, e = q + BODY; if (Math.abs(dx) >= e || Math.abs(dz) >= e) continue; const d = Math.hypot(dx, dz) || 0.01; if (d < e) { p.x += dx / d * (e - d); p.z += dz / d * (e - d); } }
    WALLS.forEach(([ax, az, bx, bz], k) => { if (m[k] <= 0) return; const dx = p.x - clamp(p.x, ax, bx), dz = p.z - clamp(p.z, az, bz), e = TH + BODY, d = Math.hypot(dx, dz); if (d < e) { if (d < 0.01) p[ax === bx ? 'x' : 'z'] += e; else { p.x += dx / d * (e - d); p.z += dz / d * (e - d); } } });
    p.x = clamp(p.x, -W, W); p.z = clamp(p.z, -D, D); const ex = Math.max(Math.abs(p.x) - W + R, 0), ez = Math.max(Math.abs(p.z) - D + R, 0), e = Math.hypot(ex, ez); if (e > R) { p.x -= Math.sign(p.x) * ex * (1 - R / e); p.z -= Math.sign(p.z) * ez * (1 - R / e); }
  }, keep = (p, m) => { once(p, m); once(p, m); };
  // Was trifft ein Ball an dieser Stelle? -1 nichts, 0 bis n Mauer, 99 etwas Festes
  const solid = (x, z, r, m) => { for (const [a, b, q] of ROUND) if ((x - a) ** 2 + (z - b) ** 2 < (q + r) ** 2) return 99; return WALLS.findIndex(([ax, az, bx, bz], k) => m[k] > 0 && Math.hypot(x - clamp(x, ax, bx), z - clamp(z, az, bz)) < TH + r); };
  const clear = (a, b, m) => { const d = MG.dist(a, b), n = Math.ceil(d / 0.35); for (let i = 1; i < n; i++) if (solid(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n), 0.15, m) >= 0) return false; return true; };

  // --- Wegsuche der Computergegner auf einem Raster (mit heilen Mauern) ---
  const T = 0.5, C = Math.round(W * 2 / T) + 1, L = Math.round(D * 2 / T) + 1, N = C * L, cx = k => (k % C) * T - W, cz = k => Math.floor(k / C) * T - D, cell = (x, z) => clamp(Math.round((z + D) / T), 0, L - 1) * C + clamp(Math.round((x + W) / T), 0, C - 1);
  const FREE = Uint8Array.from({ length: N }, (_, k) => { const p = { x: cx(k), z: cz(k) }; once(p, FULL); return Math.hypot(p.x - cx(k), p.z - cz(k)) < 0.12 ? 1 : 0; }), queue = new Int32Array(N);
  const near = k => { if (FREE[k]) return k; const x = cx(k), z = cz(k); let best = k, d = 99; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const n = cell(x + i * T, z + j * T), e = i * i + j * j; if (FREE[n] && e < d) { d = e; best = n; } } return best; };
  // Entfernung jedes Feldes von einem Punkt, in Schritten
  const field = (x, z) => {
    const f = new Int16Array(N).fill(-1), start = near(cell(x, z)); let a = 0, b = 0; f[start] = 0; queue[b++] = start;
    while (a < b) { const k = queue[a++], i = k % C, j = Math.floor(k / C), v = f[k] + 1, go = n => { if (FREE[n] && f[n] < 0) { f[n] = v; queue[b++] = n; } }, l = i > 0, r = i < C - 1, u = j > 0, d = j < L - 1; if (l) go(k - 1); if (r) go(k + 1); if (u) go(k - C); if (d) go(k + C); if (l && u && FREE[k - 1] && FREE[k - C]) go(k - C - 1); if (r && u && FREE[k + 1] && FREE[k - C]) go(k - C + 1); if (l && d && FREE[k - 1] && FREE[k + C]) go(k + C - 1); if (r && d && FREE[k + 1] && FREE[k + C]) go(k + C + 1); }
    return f;
  };
  const straight = (x, z, k) => { const dx = cx(k) - x, dz = cz(k) - z, n = Math.ceil(Math.hypot(dx, dz) / 0.3); for (let i = 1; i <= n; i++) if (!FREE[cell(x + dx * i / n, z + dz * i / n)]) return false; return true; };
  const down = (f, k) => { const i = k % C, j = Math.floor(k / C); let best = k; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (i + a < 0 || i + a >= C || j + b < 0 || j + b >= L) continue; const n = k + b * C + a; if (f[n] >= 0 && f[n] < f[best] && (!a || !b || FREE[k + a] && FREE[k + b * C])) best = n; } return best; };
  const toward = (p, f, goal) => { let k = goal; for (let i = 0; i < 90 && f[k] > 2 && !straight(p.x, p.z, k); i++) k = down(f, k); return k; };
  Schnee.reach = (x, z) => field(START[0][0], START[0][1])[near(cell(x, z))];   // nur zum Prüfen der Karte

  MiniGames.register({
    id: 'schneeball', name: 'Schneeball\u00adschlacht', icon: '☃️', kind: 'action', short: 'Triff die anderen', ctl: { type: 'stick', btn: 'Werfen', cls: 'unten', hint: 'Links laufen, rechts werfen. Der Wurf zielt auf Figuren in deiner Blickrichtung.' },
    text: 'Jede Figur hat drei Herzen, jeder Treffer kostet eines. Mauern, Burg und Iglus schützen dich, aber Mauern zerfallen nach fünf Treffern. Auf dem Eis rutschst du. Sammle Extras: Der Riesenball nimmt zwei Herzen und bricht durch Mauern, der Dreifachwurf wirft drei Bälle auf einmal, das Herz heilt dich. Wer am längsten durchhält, gewinnt.',
    // m: Mauern, k: Extras auf dem Feld, w: Zeit bis zum nächsten. a und an an der Figur: Extra und wie oft es noch reicht
    make: n => ({ t: 0, id: 0, w: 3, m: [...FULL], k: [], b: [], p: Array.from({ length: n }, (_, i) => { const [x, z] = (n === 3 ? TRIO : START)[i], p = MG.man(x, z, { life: 3, inv: 0, cd: 0, hits: 0, a: 0, an: 0 }); p.r = Math.atan2(-x, -z); return p; }) }),
    step(s, dt, I, E) {
      s.t += dt;
      s.p.forEach((p, i) => {
        if (p.out) return; MG.drive(p, I[i], 6.4, Schnee.ice(p) ? 2.2 : 14, dt); keep(p, s.m); p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt);
        const g = s.k.findIndex(q => MG.dist(p, q) < 1.25); if (g >= 0) { const q = s.k[g]; if (q.a !== 3) { p.a = q.a; p.an = q.a === 1 ? 1 : 5; s.k.splice(g, 1); E.ev('extra', p, i); } else if (p.life < 3) { p.life++; s.k.splice(g, 1); E.ev('heil', p, i); } }
        if (!I[i].p || p.cd) return;
        const moving = Math.hypot(I[i].x, I[i].y) > 0.2; let dir = p.r, best = moving ? 0.95 : 9;
        for (const q of s.p) { const d = MG.dist(p, q); if (q === p || q.out || d > 16 || !clear(p, q, s.m)) continue; const t = Math.min(d / FAST, 0.5) * 0.8, a = Math.atan2(q.x + q.vx * t - p.x, q.z + q.vz * t - p.z), v = moving ? Schnee.turn(a, p.r) : d / 16; if (v < best) { best = v; dir = a; } }
        if (E.auto(i)) dir += rnd(-0.25, 0.25); p.r = dir; p.cd = 0.5; const big = p.a === 1; for (const e of p.a === 2 ? [0, -0.2, 0.2] : [0]) { const u = Math.sin(dir + e), v = Math.cos(dir + e), q = big ? 14 : FAST; s.b.push({ id: s.id++, o: i, g: big ? 1 : 0, x: p.x + u * 0.4, y: 1.3, z: p.z + v * 0.4, vx: u * q, vz: v * q, vy: 1.2 }); }
        if (p.a && --p.an <= 0) p.a = 0; E.ev('throw', p, i);
      });
      MG.apart(MG.alive(s), 1.1); MG.alive(s).forEach(p => keep(p, s.m));
      s.b = s.b.filter(b => {
        b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy -= 4 * dt; const puff = () => { E.ev(b.g ? 'platz' : 'puff', { x: b.x, y: b.y - 1, z: b.z }); return false; }; if (b.y < 0.12 || Math.abs(b.x) > W + 2 || Math.abs(b.z) > D + 2) return puff();
        const k = solid(b.x, b.z, b.g ? 0.35 : 0.1, s.m); if (k === 99) return puff(); if (k >= 0) { s.m[k] = Math.max(0, s.m[k] - (b.g ? HP : 1)); if (!s.m[k]) { const [x, z, X, Z] = WALLS[k]; E.ev('mauer', { x: (x + X) / 2, y: 0, z: (z + Z) / 2 }, k); } if (!b.g) return puff(); }
        const q = s.p.find((p, i) => i !== b.o && !p.out && !p.inv && Math.hypot(p.x - b.x, p.z - b.z) < (b.g ? 1.35 : 0.85)); if (!q) return true;
        q.life = Math.max(0, q.life - (b.g ? 2 : 1)); q.inv = 1.3; q.vx = b.vx * 0.6; q.vz = b.vz * 0.6; s.p[b.o].hits++; const i = s.p.indexOf(q); if (!q.life) { q.out = s.t; E.ev('out', q, i); } E.ev('hit', q, i); return false;
      });
      if ((s.w -= dt) <= 0) { s.w = rnd(4, 6); const live = MG.alive(s), l = SPOTS.filter(([x, z]) => !s.k.some(q => q.x === x && q.z === z) && live.every(p => Math.hypot(p.x - x, p.z - z) > 3)); if (s.k.length < 3 && l.length) { const [x, z] = pick2(l), hurt = live.some(p => p.life < 3) && !s.k.some(q => q.a === 3), a = hurt && Math.random() < 0.25 ? 3 : Math.random() < 0.5 ? 1 : 2; s.k.push({ id: s.id++, x, z, a }); E.ev('neu', { x, y: 0, z }, a); } }
      return MG.alive(s).length < 2 || s.t > TIME;
    },
    // Computergegner sehen nicht in Iglus hinein, suchen Extras, weichen aus und gehen verletzt in Deckung
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (p.out) return {}; m.w ??= rnd(0.84, 0.95); const room = Schnee.inside(p), foes = s.p.filter(q => q !== p && !q.out && (Schnee.inside(q) < 0 || Schnee.inside(q) === room || MG.dist(p, q) < 4)), foe = MG.nearest(p, foes);
      if (!((m.t = (m.t || 0) - dt) > 0)) {
        m.t = rnd(0.3, 0.55); const f = field(p.x, p.z), way = q => f[near(cell(q.x, q.z))], see = m.see = !!foe && MG.dist(p, foe) < 13 && clear(p, foe, s.m); let goal = -1;
        const item = s.k.filter(q => q.a !== 3 ? !p.a : p.life < 3).sort((a, b) => way(a) - way(b))[0]; if (item && way(item) < (item.a === 3 ? 60 : see ? 14 : 44)) goal = near(cell(item.x, item.z));
        else if (foe && (see || way(foe) < 18)) {
          const shy = p.life === 1 && p.cd > 0.2; let best = -1e9; for (let n = 0; n < 16; n++) { const a = Math.random() * 6.283, d = rnd(1, 4), k = cell(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); if (!FREE[k] || f[k] < 0 || f[k] > 12) continue; const q = { x: cx(k), z: cz(k) }, e = MG.dist(q, foe), v = -Math.abs(e - 6.5) * 0.8 + (clear(q, foe, s.m) === !shy ? 3 : 0) + Math.random() * 2; if (v > best) { best = v; goal = k; } } m.t = rnd(0.4, 0.8);
        } else if (foe) goal = near(cell(foe.x, foe.z));
        else { if (m.go == null || Math.hypot(cx(m.go) - p.x, cz(m.go) - p.z) < 1.5) { const [x, z] = pick2(SPOTS); m.go = near(cell(x, z)); } goal = m.go; }
        m.to = goal < 0 || f[goal] < 0 ? null : toward(p, f, goal);
      }
      const g = m.to == null ? { x: 0, y: 0 } : MG.toward(p, cx(m.to), cz(m.to), 0.3);
      for (const b of s.b) { if (b.o === i) continue; const v = Math.hypot(b.vx, b.vz), dx = p.x - b.x, dz = p.z - b.z, t = (dx * b.vx + dz * b.vz) / v; if (t < 0 || t > 6) continue; const off = (dx * b.vz - dz * b.vx) / v; if (Math.abs(off) > 1.1) continue; if (m.last !== b.id) { m.last = b.id; m.duck = Math.random() < 0.58; } if (m.duck) { const k = off < 0 ? -1 : 1; g.x = b.vz / v * k; g.y = -b.vx / v * k; } break; }
      return { x: g.x * m.w, y: g.y * m.w, p: !!foe && m.see && MG.dist(p, foe) < 12.5 && Math.random() < dt * 1.15 };
    },
    build(G) {
      Hof.build(G, 'schnee', W + 0.4, D + 0.4); const r = seeded(808);
      G.walls = WALLS.map(([ax, az, bx, bz]) => { const m = G.solid(b => Schnee.bricks(b, Math.max(bx - ax, bz - az) / 2, r)); m.position.set((ax + bx) / 2, 0, (az + bz) / 2); if (ax === bx) m.rotation.y = Math.PI / 2; return m; });
      G.huts = Schnee.IGLOOS.map(h => { const m = G.solid(b => Schnee.igloo(b, h, true, r, (x, z, a) => b.at(x, 0, z, a)), { alpha: 1 }); m.o = 1; return m; });
      G.balls = Array.from({ length: 30 }, () => { const m = G.mesh(GEO.ball, 0xffffff); m.visible = false; return m; }); G.items = [0, 1, 2].map(() => Schnee.item(G));
      G.held = G.players.map(() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(GEO.ball, G.balls[0].material); m.castShadow = true; g.add(m); } G.scene.add(g); return g; });
      const a = G.hint = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false })); a.renderOrder = 4; a.visible = false; G.scene.add(a); const l = G.players.map((p, i) => i).filter(i => G.players[i].local); G.me = l.length === 1 ? l[0] : -1;
    },
    draw(G, s, dt) {
      const t = G.time; Lichtung.flicker(G);
      s.p.forEach((p, i) => { const hide = !!(p.out || p.inv > 0 && Math.sin(s.t * 34) > 0.3), g = G.held[i]; G.place(i, p, dt, { hide, up: p.a ? 1.1 : 0 }); g.visible = !p.out && p.a > 0; if (!g.visible) return; g.position.set(p.x, 3.15, p.z); g.rotation.y = t * 2.4; g.children.forEach((m, k) => { m.visible = p.a === 2 || !k; if (p.a === 1) { m.position.set(0, 0.05, 0); m.scale.setScalar(0.55); } else { m.position.set(Math.cos(k * 2.094) * 0.42, 0, Math.sin(k * 2.094) * 0.42); m.scale.setScalar(0.22); } }); });
      G.balls.forEach((m, i) => { const b = s.b[i]; m.visible = !!b; if (b) { m.position.set(b.x, b.y + (b.g ? 0.15 : 0), b.z); m.scale.setScalar(b.g ? 0.72 : 0.25); if (b.g && Math.random() < dt * 40) G.fx.add({ p: new THREE.Vector3(b.x, b.y, b.z), v: new THREE.Vector3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), size: 0.18, life: 0.45, color: 0xffffff }); } });
      // Angeschlagene Mauern sacken in den Schnee
      G.walls.forEach((m, k) => { const y = s.m[k] <= 0 ? -H - 0.2 : -(1 - s.m[k] / HP) * H * 0.62; m.position.y += (y - m.position.y) * Math.min(1, dt * 12); m.visible = m.position.y > -H - 0.1; });
      G.items.forEach((g, i) => { const q = s.k[i]; g.visible = !!q; if (!q) return; g.position.set(q.x, 0, q.z); g.kinds.forEach((k, n) => { k.visible = q.a === n + 1; k.position.y = 1.15 + Math.sin(t * 3 + i) * 0.14; k.rotation.y = t * 1.8; }); g.ring.material.color.setHex(Schnee.COLORS[q.a - 1]); g.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.09); });
      const room = s.p.map(p => (p.out ? -1 : Schnee.inside(p))), me = s.p[G.me]; G.huts.forEach((m, k) => { const open = s.p.some((p, i) => G.players[i].local && room[i] === k); m.o = clamp(m.o + (open ? -dt : dt) * 5, 0, 1); m.material.opacity = m.o; m.visible = m.o > 0.01; m.castShadow = m.o > 0.5; });
      // Pfeil zur nächsten Figur, wenn sie weit weg ist
      const foe = me && !me.out ? MG.nearest(me, s.p.filter((p, i) => p !== me && !p.out && (room[i] < 0 || room[i] === room[G.me]))) : null; G.hint.visible = !!foe && MG.dist(me, foe) > 9; if (G.hint.visible) { const w = Math.atan2(foe.x - me.x, foe.z - me.z), d = 1.7 + Math.sin(t * 6) * 0.1; G.hint.material.color.set(G.players[s.p.indexOf(foe)].color); G.hint.position.set(me.x + Math.sin(w) * d, 0.3, me.z + Math.cos(w) * d); G.hint.rotation.y = w; }
    },
    onEvent(G, type, i, x, y, z) {
      const mine = G.players[i] && G.players[i].local, v = new THREE.Vector3(x, y + 0.2, z); if (type === 'neu') { Sound.play('tap'); G.fx.burst(v, 8, { color: Schnee.COLORS[i - 1], speed: 3, size: 0.16 }); return true; }
      if (type === 'extra' || type === 'heil') { Sound.play(mine ? 'star' : 'coin'); G.fx.burst(v, 14, { color: type === 'heil' ? 0xf0304a : 0xffd552, speed: 4, size: 0.18 }); return true; }
      if (type === 'platz') { Sound.play('splat'); G.fx.burst(v, 22, { color: 0xffffff, speed: 6, size: 0.3 }); return true; }
      if (type === 'mauer') { Sound.play('rumble'); const [ax, az, bx, bz] = WALLS[i]; for (let k = 0; k < 4; k++) G.fx.burst(new THREE.Vector3(lerp(ax, bx, k / 3), 0.7, lerp(az, bz, k / 3)), 9, { color: k % 2 ? 0xffffff : 0xdfe9fa, speed: 4.5, size: 0.34 }); return true; }
    },
    // Allein an einem Gerät fährt die Kamera mit, sonst ist das ganze Feld zu sehen
    camera(G, s) {
      const p = s.p[G.me], wide = innerWidth > innerHeight; if (!p || p.out) return wide && innerHeight < 500 && G.me < 0 ? { x: 0, y: 0.6, z: 4, w: 41, d: 33.5, pitch: 1.02, k: 3 } : { x: 0, y: 0.6, z: wide ? 1.9 : 0, w: wide ? 41 : 39.5, d: 29, pitch: 1.02, k: 3 };
      const w = wide ? 26 : 18, d = wide ? 16.5 : 21; return { x: clamp(p.x, -Math.max(0, W + 1.8 - w / 2), Math.max(0, W + 1.8 - w / 2)), y: 0.6, z: clamp(p.z, -Math.max(0, D + 1.8 - d / 2), Math.max(0, D + 3.5 - d / 2)), w, d, pitch: 1.02, k: 4 };
    },
    score: (s, i) => ('❤️'.repeat(Math.max(0, s.p[i].life)) || 'raus') + (s.p[i].out ? '' : ['', ' ⚪', ' ×3'][s.p[i].a]), left: s => TIME - s.t, result: s => survived(s, p => p.life * 50 + p.hits)
  });
  MiniGames.list.unshift(MiniGames.list.pop());   // steht in den Listen weiter ganz vorne
})();
