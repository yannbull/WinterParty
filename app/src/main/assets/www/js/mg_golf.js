// Minigolf: drei von acht Bahnen, alle spielen gleichzeitig mit eigenem Ball. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Kulisse und Hindernisse kommen aus mg_lichtung.js. Maße in Metern, x nach rechts, z zur Kamera, die Bahn passt in x ±10,5 und z ±4,8.
'use strict';

const Golf = (() => {
  const R = 0.25, CUP = 0.36, EDGE = 0.17, box = (w, d) => [[-w, -d], [w, -d], [w, d], [-w, d]], ROT = 1.05;
  // border: Umriss, tee: Abschlag [x, z, wohin sich die Bälle aufreihen], cup: Loch
  // things: Hindernisse [Art, x1, z1, x2, z2, Radius], Art log, rock, stump oder wall. sand, water, ice: Flecken [x, z, halbe Breite, halbe Tiefe]
  // slope: Gefälle [x1, z1, x2, z2, Schub x, Schub z], mill: Windmühle [x, z], sleds: Schlitten [x, Weg, Tempo, Versatz]
  const HOLES = [
    { name: 'Windmühle', border: [[-4, -4.6], [9.6, -4.6], [9.6, 0.2], [4, 0.2], [4, 4.6], [-4, 4.6]], tee: [0, 3.6, 'x'], cup: [7.6, -2.5], mill: [0, 0.2], things: [['wall', -4, 0.2, -0.95, 0.2, 0.17], ['wall', 0.95, 0.2, 4, 0.2, 0.17], ['stump', 4.6, -1.6, 4.6, -1.6, 0.5]] },
    { name: 'Schlangenlinie', border: box(10, 4.2), tee: [-8.6, 2.2, 'z'], cup: [8.4, -2.4], things: [['log', -3.6, 4, -3.6, -1.1, 0.34], ['log', 3.2, -4, 3.2, 1.1, 0.34], ['rock', 6.4, -0.4, 6.4, -0.4, 0.5]] },
    { name: 'Ententeich', border: box(10, 3.6), tee: [-8.6, 0, 'z'], cup: [8.3, 0], water: [[0, 0, 3.4, 1.75]], things: [['rock', 5.6, 0, 5.6, 0, 0.55]] },
    { name: 'Um die Ecke', border: [[-10, -4.4], [7.6, -4.4], [10, -2], [10, 4.4], [4.6, 4.4], [4.6, -0.2], [-10, -0.2]], tee: [-8.6, -2.3, 'z'], cup: [7.3, 3.1], sand: [[-1.5, -3.4, 2, 0.8]], things: [['stump', 1.8, -1.5, 1.8, -1.5, 0.5]] },
    { name: 'Rodelbahn', border: box(10, 2.9), tee: [-8.6, 0, 'z'], cup: [8.4, 0], sleds: [[-2.6, 1.9, 0.95, 0], [3, 1.9, 1.1, 2]], things: [] },
    { name: 'Eis und Sand', border: box(10, 3.7), tee: [-8.6, 0, 'z'], cup: [8.2, 0.2], ice: [[-2.6, 0.2, 3, 2.7]], sand: [[4.6, -1.7, 1.5, 1.4], [5, 2.1, 1.7, 1.2]], things: [['rock', -2.4, 0.2, -2.4, 0.2, 0.6], ['stump', 1.7, 0.9, 1.7, 0.9, 0.5]] },
    { name: 'Schräger Hang', border: box(10, 4.2), tee: [-8.6, 1.4, 'z'], cup: [8.2, -1.6], slope: [[-4, -4.2, 3.4, 4.2, 0, 2.5]], water: [[0, 3.1, 2.7, 0.8]], things: [['rock', 5.4, -1.2, 5.4, -1.2, 0.5]] },
    { name: 'Holzweg', border: box(10, 4), tee: [-8.6, -2, 'z'], cup: [8.4, 2.3], things: [['log', -5, -4, -2.6, 0.6, 0.32], ['log', 0, 4, 1.9, -0.6, 0.32], ['log', 4.6, -4, 6.6, 0.4, 0.32], ['rock', -0.8, -2.6, -0.8, -2.6, 0.5]] }
  ];
  for (const h of HOLES) {
    // Alles, woran ein Ball abprallt, als Strecke mit Radius
    h.caps = [...h.border.map((p, i) => [...p, ...h.border[(i + 1) % h.border.length], EDGE]), ...h.things.map(t => t.slice(1))]; if (h.mill) for (const k of [-1, 1]) h.caps.push([h.mill[0] + k * 1.2, h.mill[1] - 0.45, h.mill[0] + k * 1.2, h.mill[1] + 0.45, 0.34]);
  }
  const inside = (b, x, z) => { let c = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if ((b[i][1] > z) !== (b[j][1] > z) && x < (b[j][0] - b[i][0]) * (z - b[i][1]) / (b[j][1] - b[i][1]) + b[i][0]) c = !c; return c; };
  const spot = (l, x, z) => !!l && l.some(([a, b, w, d]) => ((x - a) / w) ** 2 + ((z - b) / d) ** 2 < 1);
  const sledZ = (q, t) => Math.sin(t * q[2] + q[3]) * q[1], blade = t => t * ROT;
  const shut = t => { const a = blade(t) % (Math.PI / 2); return a < 0.3 || a > Math.PI / 2 - 0.3; };   // ein Flügel steht gerade vor dem Tor
  const near = (c, x, z) => { const dx = c[2] - c[0], dz = c[3] - c[1], l = dx * dx + dz * dz, k = l ? clamp(((x - c[0]) * dx + (z - c[1]) * dz) / l, 0, 1) : 0; return [c[0] + dx * k, c[1] + dz * k]; };
  // Bewegt einen Ball um dt. Gibt 'in', 'wet', 'stop', 'tok' (abgeprallt) oder '' zurück
  function roll(h, b, t, dt) {
    let hit = ''; const N = 2, d = dt / N;
    for (let n = 0; n < N; n++) {
      const v = Math.hypot(b.vx, b.vz), sand = spot(h.sand, b.x, b.z), ice = !sand && spot(h.ice, b.x, b.z), slow = (sand ? 7.5 : ice ? 0.35 : 1.7) + v * (sand ? 1.6 : ice ? 0.1 : 0.5), k = v > 0 ? Math.max(0, v - slow * d) / v : 0; b.vx *= k; b.vz *= k;
      if (h.slope) for (const s of h.slope) if (b.x > s[0] && b.x < s[2] && b.z > s[1] && b.z < s[3]) { b.vx += s[4] * d; b.vz += s[5] * d; }
      b.x += b.vx * d; b.z += b.vz * d;
      const push = (c, mvz = 0) => {
        const [qx, qz] = near(c, b.x, b.z), dx = b.x - qx, dz = b.z - qz, l = Math.hypot(dx, dz), m = c[4] + R; if (l >= m || l < 1e-6) return; const nx = dx / l, nz = dz / l, u = b.vx * nx + (b.vz - mvz) * nz; b.x = qx + nx * m; b.z = qz + nz * m;
        if (u < 0) { b.vx -= 1.72 * u * nx; b.vz -= 1.72 * u * nz; if (u < -0.8) hit = 'tok'; }
      };
      for (const c of h.caps) push(c);
      if (h.mill && shut(t)) push([h.mill[0] - 0.8, h.mill[1] + 0.8, h.mill[0] + 0.8, h.mill[1] + 0.8, 0.08]);
      if (h.sleds) for (const q of h.sleds) { const z = sledZ(q, t); push([q[0], z - 0.45, q[0], z + 0.45, 0.48], Math.cos(t * q[2] + q[3]) * q[1] * q[2]); }
      if (spot(h.water, b.x, b.z)) return 'wet';
      if (Math.hypot(b.x - h.cup[0], b.z - h.cup[1]) < CUP && Math.hypot(b.vx, b.vz) < 7.5) return 'in';
    }
    b.still = Math.hypot(b.vx, b.vz) < 0.14 ? (b.still || 0) + dt : 0; return b.still > 0.12 ? 'stop' : hit;
  }
  // Weg zum Loch um alle Hindernisse herum, für die Computergegner
  const CELL = 0.4, NX = 54, NZ = 25;
  function field(h) {
    if (h.field) return h.field; const X = i => (i - NX / 2) * CELL, Z = j => (j - NZ / 2) * CELL, f = new Float32Array(NX * NZ).fill(1e3), free = new Uint8Array(NX * NZ), todo = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X(i), z = Z(j); if (inside(h.border, x, z) && !spot(h.water, x, z) && h.caps.every(c => { const [a, b] = near(c, x, z); return Math.hypot(x - a, z - b) > c[4] + 0.12; })) free[j * NX + i] = 1; }
    const s = Math.round(h.cup[1] / CELL + NZ / 2) * NX + Math.round(h.cup[0] / CELL + NX / 2); f[s] = 0; todo.push(s);
    for (let n = 0; n < todo.length; n++) { const c = todo[n], i = c % NX, j = (c - i) / NX; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, w = j + b, q = w * NX + u, l = f[c] + Math.hypot(a, b) * CELL; if ((a || b) && u >= 0 && w >= 0 && u < NX && w < NZ && free[q] && l < f[q] - 1e-4) { f[q] = l; todo.push(q); } } }
    return h.field = f;
  }
  const far = (h, x, z) => { const f = field(h), i = clamp(Math.round(x / CELL + NX / 2), 1, NX - 2), j = clamp(Math.round(z / CELL + NZ / 2), 1, NZ - 2); let best = 1e3; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) best = Math.min(best, f[(j + b) * NX + i + a] + Math.hypot(a, b) * CELL); return best; };
  return { R, CUP, EDGE, HOLES, inside, spot, sledZ, blade, roll, far, near };
})();

(() => {
  const { R, HOLES } = Golf, N = 3, TIME = 50, SHOW = 3.6, MAX = 7, speed = pw => 1.6 + pw * 13.4;
  const place = (p, h, i, n) => {   // ab fünf Bällen zwei Reihen, die hintere weiter weg vom Loch
    const [x, z, along] = h.tee, two = n > 4, back = two ? i % 2 * 0.56 - 0.1 : 0, o = two ? (i - (n - 1) / 2) * 0.42 : (i - (n - 1) / 2) * 0.62; p.x = x + (along === 'x' ? o : -back); p.z = z + (along === 'z' ? o : back); p.vx = p.vz = 0; p.r = along === 'x' ? Math.PI : Math.PI / 2; p.n = 0; p.st = 'aim'; p.pw = 0; p.w = 0; p.still = 0; };
  MiniGames.register({
    id: 'golf', name: 'Minigolf', icon: '⛳', kind: 'ruhig', max: 240, short: 'Mit wenigen Schlägen ins Loch',
    ctl: { type: 'stick', btn: 'Schlagen', hold: true, cls: 'unten', hint: 'Mit dem Steuerkreis drehst du den Pfeil. Halte „Schlagen“ gedrückt, bis die Kraft passt, und lass dann los.' },
    text: 'Drei Bahnen, und alle spielen gleichzeitig. Im Wasser geht es zurück zur letzten Stelle, und nach sieben Schlägen ist auf jeder Bahn Schluss. Wer insgesamt die wenigsten Schläge braucht, gewinnt.',
    make(n) { const s = { i: 0, ph: 'q', t: 0, u: 0, hs: shuffled([...HOLES.keys()]).slice(0, N), sum: Array(n).fill(0), last: Array(n).fill(0), p: Array.from({ length: n }, () => ({})) }; s.p.forEach((p, i) => place(p, HOLES[s.hs[0]], i, n)); return s; },
    step(s, dt, I, E) {
      s.t += dt; s.u += dt; const h = HOLES[s.hs[s.i]], done = p => p.st === 'in' || p.st === 'aus';   // s.u läuft durch und treibt Mühle und Schlitten
      if (s.ph === 'r') { if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.p.forEach((p, i) => place(p, HOLES[s.hs[s.i]], i, s.p.length)); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); } return false; }
      s.p.forEach((p, i) => {
        const x = I[i];
        if (p.w > 0) { p.w -= dt; if (p.w <= 0) { p.w = 0; p.x = p.ox; p.z = p.oz; p.st = p.n >= MAX ? 'aus' : 'aim'; } return; }
        if (p.st === 'aim') {
          // Zielen: erst langsam, dann schneller, damit kleine Korrekturen gelingen
          if (Math.hypot(x.x, x.y) > 0.3) { let d = Math.atan2(x.x, x.y) - p.r; d = Math.atan2(Math.sin(d), Math.cos(d)); p.k = Math.min(1, (p.k || 0) + dt * 1.6); p.r += clamp(d * 6, -1, 1) * (0.35 + p.k * 3.2) * dt; } else p.k = 0;
          if (x.p) { p.hold = 0.0001; p.pw = 0; }
          if (p.hold) {
            if (x.h) { p.hold += dt; const q = p.hold / 1.25 % 2; p.pw = q < 1 ? q : 2 - q; }   // Kraft steigt und fällt wieder
            else { const v = speed(p.pw), ok = p.pw > 0.04; p.hold = 0; if (ok) { p.n++; p.ox = p.x; p.oz = p.z; p.vx = Math.sin(p.r) * v; p.vz = Math.cos(p.r) * v; p.st = 'roll'; p.go = 0; p.still = 0; E.ev('putt', p, i); } p.pw = 0; }
          }
        } else if (p.st === 'roll') {
          p.go += dt; const o = Golf.roll(h, p, s.u, dt);
          if (o === 'in') { p.st = 'in'; p.x = h.cup[0]; p.z = h.cup[1]; p.vx = p.vz = 0; E.ev('loch', p, i); }
          else if (o === 'wet') { p.w = 0.9; E.ev('nass', p, i); }
          else if (o === 'stop' || p.go > 9) { p.vx = p.vz = 0; p.st = p.n >= MAX ? 'aus' : 'aim'; if (p.st === 'aus') E.ev('zuviel', p, i); }
          else if (o === 'tok') E.ev('tok', p, i);
        }
      });
      if (s.p.every(done) || s.t > TIME) { s.last = s.p.map(p => (p.st === 'in' ? p.n : MAX + 1)); s.last.forEach((v, i) => { s.sum[i] += v; }); s.p.forEach(p => { p.hold = p.pw = p.w = 0; }); s.ph = 'r'; s.t = 0; }
      return false;
    },
    // Probiert ein paar Schläge im Kopf durch, nimmt den besten und trifft ihn nicht ganz genau
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (s.ph !== 'q' || p.st !== 'aim' || p.w > 0) { m.plan = null; return {}; }
      const h = HOLES[s.hs[s.i]], q = m.plan ||= { n: 0, best: Infinity, a: p.r, pw: 0.5, t: 0, wait: rnd(0.4, 1.4) }; q.t += dt;
      if (q.n < 90) {
        for (let k = 0; k < 2; k++) {
          q.n++; const a = q.n % 3 || q.best === Infinity ? Math.random() * Math.PI * 2 : q.a + rnd(-0.2, 0.2), pw = rnd(0.12, 1), v = speed(pw), b = { x: p.x, z: p.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v }; let o = '', t = 0; for (; t < 7; t += 1 / 60) { o = Golf.roll(h, b, s.u + 1 + t, 1 / 60); if (o === 'in' || o === 'wet' || o === 'stop') break; }
          const c = o === 'in' ? t * 0.1 : o === 'wet' ? 60 : 3 + Golf.far(h, b.x, b.z); if (c < q.best) Object.assign(q, { best: c, a, pw });
        }
        if (q.n >= 90) { m.skill ??= rnd(0.7, 1.3); const z = () => Math.random() + Math.random() + Math.random() - 1.5; q.a += z() * 0.1 * m.skill; q.pw = clamp(q.pw + z() * 0.1 * m.skill, 0.06, 0.99); } return {};
      }
      if (q.t < 0.8 + q.wait) return {}; const d = Math.atan2(Math.sin(q.a - p.r), Math.cos(q.a - p.r)); if (!q.on && Math.abs(d) > 0.012 && q.t < 6) return { x: Math.sin(q.a), y: Math.cos(q.a) };
      if (!q.on) { q.on = true; return { p: true, h: true }; } return { h: p.pw < q.pw && p.hold < 1.25 };
    },
    panel(s, run) {
      if (s.ph !== 'r') return ''; const l = run.players.map((p, i) => i).sort((a, b) => s.last[a] - s.last[b]);
      return `<small>Bahn ${s.i + 1} von ${N}</small><h3>${HOLES[s.hs[s.i]].name}</h3><ol class="mg-guess">${l.map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b>${s.last[i] > MAX ? 'nicht im Loch' : s.last[i] === 1 ? 'Ass! 1 Schlag' : `${s.last[i]} Schläge`}</li>`).join('')}</ol>`;
    },
    left: s => (s.ph === 'q' ? TIME - s.t : 0), score: (s, i) => { const v = s.sum[i] + (s.ph === 'q' ? s.p[i].n : 0); return `${v} ${v === 1 ? 'Schlag' : 'Schläge'}${s.p[i].st === 'in' ? ' ✓' : ''}`; }, result: s => s.sum.map(v => -v),

    // --- Bild ---------------------------------------------------------------------------------------------------------
    build(G, s) {
      const n = G.players.length; GolfPark.build(G); G.lanes = s.hs.map(k => GolfPark.lane(G, HOLES[k])); G.lanes.forEach((g, i) => { g.visible = i === s.i; });
      G.balls = G.players.map(p => { const g = new THREE.Group(), m = new THREE.Mesh(GEO.ball, new THREE.MeshStandardMaterial({ color: new THREE.Color(p.color).lerp(new THREE.Color(0xffffff), 0.12), roughness: 0.25 })), dot = new THREE.Mesh(GEO.ball, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); m.castShadow = true; m.scale.setScalar(R * 1.12); dot.scale.set(0.42, 0.2, 0.42); dot.position.y = 0.9; m.add(dot); g.add(m); g.ball = m; G.scene.add(g); return g; });
      // Zielpfeil aus Punkten, er füllt sich beim Aufziehen
      const disc = GEO.golfDot ||= new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), tip = GEO.golfTip ||= new THREE.CircleGeometry(1, 3).rotateX(-Math.PI / 2); G.shared.add(disc); G.shared.add(tip);
      G.aims = G.players.map(p => { const g = new THREE.Group(); g.dots = Array.from({ length: 9 }, (_, k) => { const m = new THREE.Mesh(k < 8 ? disc : tip, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); if (k === 8) m.rotation.y = -Math.PI / 2; m.position.set(0, 0, 0.75 + k * 0.42); m.scale.setScalar(k < 8 ? 0.1 : 0.27); g.add(m); return m; }); g.color2 = new THREE.Color(p.color); G.scene.add(g); return g; });
      G.halo = G.players.map(p => { const m = new THREE.Mesh(MiniStage.ringGeo, new THREE.MeshBasicMaterial({ color: p.color })); m.scale.setScalar(0.52); G.scene.add(m); return m; }); G.sink = G.players.map(() => 0); G.walkers = G.players.map((p, i) => ({ x: -8 + i * 1.5, z: -6.1, r: 0 })); G.cheer = G.players.map(() => 0);
    },
    draw(G, s, dt) {
      const h = HOLES[s.hs[s.i]], n = s.p.length, now = G.lanes[s.i], solo = G.players.filter(p => p.local).length; G.lanes.forEach(g => { g.visible = g === now; }); GolfPark.draw(G, dt);
      G.gu = G.gu === undefined || Math.abs(G.gu - s.u) > 0.5 ? s.u : G.gu + dt + (s.u - G.gu - dt) * Math.min(1, dt * 6); if (now.blades) now.blades.rotation.z = Golf.blade(G.gu); if (now.sleds) now.sleds.forEach((m, k) => { m.position.z = Golf.sledZ(h.sleds[k], G.gu); });
      if (now.flag) { const P = now.flag.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k); P.setZ(k, Math.sin(x * 4.5 - G.time * 5) * 0.13 * x); } P.needsUpdate = true; }
      // Plätze der Figuren: in der Reihenfolge der Bälle, mit Abstand
      const spots = []; let edge = -Infinity; s.p.map((p, i) => i).sort((a, b) => Math.round(s.p[a].x) - Math.round(s.p[b].x) || a - b).forEach((i, k) => { edge = spots[i] = Math.max(clamp(s.p[i].x, -10, 10 - (n - 1 - k) * 1.45), edge + 1.45); });
      s.p.forEach((p, i) => {
        const b = G.balls[i], l = b.last || p, dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); b.last = { x: p.x, z: p.z }; if (d > 1e-4 && d < 2) { b.axis ||= new THREE.Vector3(); b.ball.rotateOnWorldAxis(b.axis.set(dz / d, 0, -dx / d), d / R); }
        G.sink[i] = p.st === 'in' ? Math.min(1, G.sink[i] + dt * 4) : 0; const wet = p.w > 0; b.visible = !(p.st === 'in' && G.sink[i] >= 1) && !wet; b.position.set(p.x, GolfPark.Y + R - G.sink[i] * 0.6, p.z);
        G.halo[i].visible = b.visible && p.st !== 'in' && !!G.players[i].local; G.halo[i].position.set(p.x, GolfPark.Y + 0.02, p.z);
        // Pfeil: eigene deutlich, andere klein
        const a = G.aims[i], me = G.players[i].local || !solo; a.visible = s.ph === 'q' && p.st === 'aim' && !wet && (me || p.pw > 0); if (a.visible) { a.position.set(p.x, GolfPark.Y + 0.05, p.z); a.rotation.y = p.r; a.scale.setScalar(me ? 1.15 : 0.7); a.dots.forEach((m, k) => { const full = p.pw * 9 > k; m.material.color.copy(full ? (k > 6 ? GolfPark.red : k > 3 ? GolfPark.gold : GolfPark.green) : GolfPark.white); m.material.opacity = full ? 1 : 0.8; if (k < 8) m.scale.setScalar(full ? 0.17 : 0.1); }); }
        // Die Figuren gehen hinter der Bahn neben ihrem Ball her
        const w = G.walkers[i], tx = spots[i], mx = clamp(tx - w.x, -5.5 * dt, 5.5 * dt), go = Math.abs(tx - w.x) > 0.25; if (go) w.x += mx; let r = go ? Math.sign(mx) * Math.PI / 2 : 0; w.r += (r - w.r) * Math.min(1, dt * 8);
        G.place(i, w, dt, { still: !go, noRing: true }); if (p.st === 'in' && !go) G.chars[i].body.position.y = Math.abs(Math.sin(G.time * 7)) * 0.7; G.arrows[i].visible = false;
      });
    },
    onEvent(G, type, i, x, y, z) {
      const mine = G.players[i] && (G.players[i].local || !G.run.humans.length), at = new THREE.Vector3(x, GolfPark.Y + 0.4, z);
      if (type === 'putt') { Sound.play('hop'); return true; } if (type === 'tok') { if (mine) Sound.play('tap'); return true; }
      if (type === 'loch') { Sound.play(mine ? 'star' : 'coin'); G.fx.burst(at, 20, { color: 0xffc62e, speed: 4.5, size: 0.2 }); return true; }
      if (type === 'nass') { Sound.play('splat'); G.fx.burst(at, 18, { color: 0x9fd8ff, speed: 4, size: 0.2 }); return true; } if (type === 'zuviel') { if (mine) Sound.play('bad'); return true; }
    },
    camera: () => ({ x: 0, y: 0, z: -0.7, w: 22.6, d: 13.4, pitch: 0.98 })
  });
})();

// Verschneiter Park rund um die Bahn und die Bahnen selbst
const GolfPark = {
  Y: 0.12, white: new THREE.Color(0xffffff), green: new THREE.Color(0x35d07f), gold: new THREE.Color(0xffc62e), red: new THREE.Color(0xff3b4e),

  // Belag einer Bahn: Filz mit Mähstreifen, Sand, Eis, Teich und Gefälle, alles in einem Bild
  felt(h) {
    const K = HIGH ? 88 : 46, W = 22, D = 11, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(Math.round(h.cup[0] * 100 + h.cup[1] * 1000 + h.border.length)); c.width = W * K; c.height = D * K; g.scale(K, K); g.translate(W / 2, D / 2); g.lineCap = g.lineJoin = 'round'; const blob = Lichtung.brush(g);
    g.fillStyle = '#2f8f5b'; g.fillRect(-W / 2, -D / 2, W, D); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(0,30,20,.05)'; g.fillRect(-W / 2 + i, -D / 2, 1, D); }
    for (let i = 0; i < 70; i++) blob((r() - 0.5) * W, (r() - 0.5) * D, 0.8 + r() * 1.6, 0.5 + r(), i % 2 ? '28,110,72' : '88,176,120', 0.16, r() * 3);
    for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(190,235,200,.16)' : 'rgba(10,60,40,.18)'; g.fillRect((r() - 0.5) * W, (r() - 0.5) * D, 0.05, 0.05); }
    const shape = ([x, z, w, d], k = 1, wob = 0.05) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.2832, q = k * (1 + wob * Math.sin(a * 3 + x) + wob * 0.6 * Math.sin(a * 5 + z)); g.lineTo(x + Math.cos(a) * w * q, z + Math.sin(a) * d * q); } g.closePath(); };
    for (const q of h.slope || []) {
      const [x1, z1, x2, z2] = q, l = g.createLinearGradient(0, z1, 0, z2); l.addColorStop(0, 'rgba(225,255,232,.42)'); l.addColorStop(0.5, 'rgba(225,255,232,.05)'); l.addColorStop(1, 'rgba(4,44,34,.42)'); g.fillStyle = l; g.fillRect(x1, z1, x2 - x1, z2 - z1);
      g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 0.11; for (let x = x1 + 0.75; x < x2; x += 1.45) for (let z = z1 + 0.9; z < z2 - 1.2; z += 1.5) { g.beginPath(); g.moveTo(x - 0.24, z - 0.12); g.lineTo(x, z + 0.14); g.lineTo(x + 0.24, z - 0.12); g.stroke(); }
    }
    for (const q of h.ice || []) { shape(q, 1.04); g.fillStyle = 'rgba(244,250,255,.9)'; g.fill(); shape(q, 0.98); g.fillStyle = '#a5d2f3'; g.fill(); g.save(); g.clip(); for (let i = 0; i < 16; i++) blob(q[0] + (r() - 0.5) * q[2] * 2, q[1] + (r() - 0.5) * q[3] * 2, 0.9, 0.3, i % 2 ? '255,255,255' : '120,180,226', 0.4, -0.6); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.035; for (let i = 0; i < 11; i++) { let x = q[0] + (r() - 0.5) * q[2] * 1.6, z = q[1] + (r() - 0.5) * q[3] * 1.6; g.beginPath(); g.moveTo(x, z); for (let k = 0; k < 4; k++) { x += (r() - 0.4) * 0.7; z += (r() - 0.5) * 0.6; g.lineTo(x, z); } g.stroke(); } g.restore(); }
    for (const q of h.sand || []) { shape(q, 1.05); g.fillStyle = 'rgba(94,74,40,.5)'; g.fill(); shape(q, 1); g.fillStyle = '#e6cd94'; g.fill(); g.save(); g.clip(); blob(q[0], q[1] - q[3] * 0.7, q[2] * 1.2, q[3] * 0.7, '150,118,68', 0.5); g.strokeStyle = 'rgba(168,136,82,.6)'; g.lineWidth = 0.05; for (let k = -7; k < 8; k++) { g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(q[0] - q[2] + i / 10 * q[2], q[1] + k * 0.24 + Math.sin(i * 0.7 + k) * 0.06); g.stroke(); } for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,244,214,.7)' : 'rgba(140,108,60,.5)'; g.fillRect(q[0] + (r() - 0.5) * q[2] * 2, q[1] + (r() - 0.5) * q[3] * 2, 0.045, 0.045); } g.restore(); }
    for (const q of h.water || []) { shape(q, 1.13, 0.03); g.fillStyle = '#8b7a5c'; g.fill(); shape(q, 1.02, 0.03); g.fillStyle = '#2f86b8'; g.fill(); g.save(); g.clip(); blob(q[0], q[1], q[2] * 0.95, q[3] * 0.95, '16,72,124', 0.75); g.strokeStyle = 'rgba(214,242,255,.55)'; g.lineWidth = 0.05; for (let i = 0; i < 16; i++) { const x = q[0] + (r() - 0.5) * q[2] * 1.7, z = q[1] + (r() - 0.5) * q[3] * 1.6; g.beginPath(); g.ellipse(x, z, 0.35 + r() * 0.35, 0.09, 0, 0.3, 2.6); g.stroke(); } g.restore(); }
    const [tx, tz, along] = h.tee; g.fillStyle = 'rgba(12,58,40,.75)'; const a = along === 'x' ? [1.5, 0.45] : [0.45, 1.5]; g.beginPath(); g.roundRect(tx - a[0], tz - a[1], a[0] * 2, a[1] * 2, 0.2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.06; g.stroke();
    // Raureif und Schnee am Rand
    h.border.forEach((p, i) => { const e = h.border[(i + 1) % h.border.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]); for (let k = 0; k < L * 2.2; k++) { const t = r(); blob(lerp(p[0], e[0], t), lerp(p[1], e[1], t), 0.3 + r() * 0.5, 0.22 + r() * 0.25, '244,250,255', 0.5, r() * 3); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4; return t;
  },

  lane(G, h) {
    const Y = this.Y, g = new THREE.Group(), r = seeded(Math.round(50 + h.tee[1] * 10 + h.cup[1] * 7)), L = Lichtung; G.scene.add(g);
    const sh = new THREE.Shape(h.border.map(([x, z]) => new THREE.Vector2(x, -z))), hole = new THREE.Path(); hole.absarc(h.cup[0], -h.cup[1], Golf.CUP, 0, Math.PI * 2, true); sh.holes.push(hole); const geo = new THREE.ShapeGeometry(sh, 28), P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 22 + 0.5, P.getY(i) / 11 + 0.5); geo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.felt(h), roughness: h.water || h.ice ? 0.6 : 0.85 })); floor.position.y = Y; floor.receiveShadow = true; g.add(floor);
    g.add(G.solid(b => {
      // Bande aus Holzbalken mit Schnee
      const beam = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), m = Math.max(1, Math.round(l / 2.2)); b.at(x1, 0, z1, a); for (let i = 0; i < m; i++) { const q = l / m, z = (i + 0.5) * q; b.add(GEO.box, [0x9a6a45, 0x8a5c3c, 0xa5754d][(i + m) % 3], [0, 0.2, z], [0, 0, 0], [0.33, 0.44, q - 0.03]); b.add(GEO.ball, 0xf8fbff, [(r() - 0.5) * 0.06, 0.42, z + (r() - 0.5) * 0.3], [0, 0, 0], [0.19, 0.07 + r() * 0.03, q * (0.36 + r() * 0.12)]); } };
      h.border.forEach((p, i) => { const e = h.border[(i + 1) % h.border.length]; beam(...p, ...e); b.at(p[0], 0, p[1]).add(GEO.cyl, 0x75513a, [0, 0.28, 0], [0, 0, 0], [0.24, 0.6, 0.24]).add(GEO.ball, 0xf8fbff, [0, 0.58, 0], [0, 0, 0], [0.25, 0.12, 0.25]); });
      for (const [kind, x1, z1, x2, z2, q] of h.things) {
        if (kind === 'wall') { beam(x1, z1, x2, z2); continue; } const l = Math.hypot(x2 - x1, z2 - z1) / 2; b.at((x1 + x2) / 2, Y - 0.02, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1));
        if (kind === 'log') { const y = q * 0.85; L.dusted(b, L.bark(q, l, r), 0x75513a, 0.68, r, [0, y, 0], [0, 0, 0], [1, 1, 1], 0.05, y + q * 0.62); L.rings(b, [0, y, l - 0.02], [Math.PI / 2, 0, 0], q * 0.95); L.rings(b, [0, y, -l - 0.01], [Math.PI / 2, 0, 0], q * 0.8); for (let i = 0; i < 4; i++) b.add(GEO.ballLow, 0x6f8a3c, [(i % 2 ? 1 : -1) * q * 0.85, y, (r() * 1.5 - 0.75) * l], [0, 0, 0], [0.07, 0.1, 0.2]); }
        else if (kind === 'rock') { L.stone(b, 0, 0, q * 1.08, 0.72, q * 1.06, r, 0); L.stone(b, q * 0.75, q * 0.5, 0.16, 0.2, 0.16, r, 1); }
        else { L.dusted(b, L.bark(q, 0.3, r, 4), 0x75513a, 0.9, r, [0, 0.3, 0], [-Math.PI / 2, 0, 0]); L.rings(b, [0, 0.6, 0], [0, 0, 0], q * 0.88); b.add(GEO.ball, 0xf8fbff, [-q * 0.3, 0.6, -q * 0.32], [0, 0.6, 0], [q * 0.6, 0.12, q * 0.42]); }
      }
      // Steine und Schilf am Teich, flach im Wasser, damit kein Ball scheinbar durch sie rollt
      for (const [x, z, w, d] of h.water || []) for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.2, k = 0.86, q = 0.13 + r() * 0.12; b.at(0, Y - 0.05, 0); L.stone(b, x + Math.cos(a) * w * k, z + Math.sin(a) * d * k, q, q * 1.1, q, r, i); if (i % 5 === 0) for (let j = 0; j < 4; j++) b.add(GEO.cyl, 0x6f8a3c, [x + Math.cos(a) * w * 0.76 + r() * 0.2, 0.3, z + Math.sin(a) * d * 0.72], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], [0.02, 0.55 + r() * 0.3, 0.02]); }
      // Lochrand und Tiefe
      b.at(h.cup[0], 0, h.cup[1]).add(MG.disc, 0x14182c, [0, 0.0, 0], [0, 0, 0], [Golf.CUP, 0.03, Golf.CUP]).add(GEO.cyl, 0xe9eefc, [0, 0.72, -Golf.CUP - 0.05], [0, 0, 0], [0.035, 1.4, 0.035]).add(GEO.ball, 0xffc62e, [0, 1.46, -Golf.CUP - 0.05], [0, 0, 0], 0.08);
      if (h.mill) {   // Mühle: zwei Pfeiler, Turm, Dach. Die Flügel drehen sich extra
        b.at(h.mill[0], 0, h.mill[1]); for (const k of [-1, 1]) b.add(GEO.box, 0xe9dcc6, [k * 1.2, 0.6, 0], [0, 0, 0], [0.68, 1.2, 1.5]).add(GEO.box, 0x8a5c3c, [k * 1.2, 0.09, 0], [0, 0, 0], [0.76, 0.2, 1.58]); b.add(GEO.box, 0x8a5c3c, [0, 1.24, 0], [0, 0, 0], [3.2, 0.16, 1.62]);
        b.add(GEO.cyl, 0xf3e8d4, [0, 1.95, 0], [0, 0, 0], [0.9, 1.3, 0.75]).add(GEO.cone, 0xb9483f, [0, 3.0, 0], [0, 0, 0], [1.15, 0.9, 1.0]).add(GEO.cone, 0xf8fbff, [0, 3.16, 0], [0, 0, 0], [0.86, 0.68, 0.74]).add(GEO.box, 0x5b3324, [0.45, 1.6, 0.62], [0, 0.5, 0], [0.26, 0.34, 0.12]); for (const k of [-1, 1]) b.add(GEO.ball, 0xf8fbff, [k * 1.3, 1.34, 0.1], [0, 0, 0], [0.34, 0.1, 0.72]);
      }
    }, { keep: true }));
    const cloth = new THREE.PlaneGeometry(0.75, 0.46, 6, 1).translate(0.375, 0, 0), flag = g.flag = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: 0xe0263c, side: THREE.DoubleSide, roughness: 0.7 })); flag.position.set(h.cup[0], 1.18, h.cup[1] - Golf.CUP - 0.05); flag.castShadow = true; g.add(flag);
    if (h.mill) {
      const w = g.blades = G.solid(b => { b.at(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0]; b.add(GEO.box, 0x75513a, at(0, 0.82), [0, 0, a], [0.09, 1.65, 0.07]); for (let k = 0; k < 6; k++) b.add(GEO.box, 0xfff4df, at(0.18, 0.4 + k * 0.23), [0, 0, a], [0.36, 0.17, 0.03]); b.add(GEO.box, 0xe0263c, at(0.36, 0.98), [0, 0, a], [0.05, 1.34, 0.05]); } b.add(GEO.ball, 0xffc62e, [0, 0, 0.05], [0, 0, 0], 0.15); }, { keep: true }); w.position.set(h.mill[0], 1.88, h.mill[1] + 0.86); g.add(w);
    }
    if (h.sleds) g.sleds = h.sleds.map((q, i) => { const m = G.solid(b => { b.at(); for (const k of [-1, 1]) { b.add(GEO.cyl, 0x9c2f3d, [k * 0.32, 0.06, 0], [Math.PI / 2, 0, 0], [0.045, 1.7, 0.045]); for (const e of [-1, 1]) b.add(GEO.cyl, 0x75513a, [k * 0.32, 0.18, e * 0.5], [0, 0, 0], [0.04, 0.26, 0.04]).add(GEO.cyl, 0x9c2f3d, [k * 0.32, 0.16, e * 0.92], [e * 0.9, 0, 0], [0.045, 0.3, 0.045]); } for (let k = 0; k < 3; k++) b.add(GEO.box, k % 2 ? 0xa9764c : 0x98683f, [-0.27 + k * 0.27, 0.33, 0], [0, 0, 0], [0.24, 0.06, 1.6]); const c = [0x2a7be0, 0x1f9d5c][i % 2]; b.add(GEO.box, c, [0, 0.62, -0.22], [0, 0.1, 0], [0.56, 0.52, 0.56]).add(GEO.box, 0xffffff, [0, 0.63, -0.22], [0, 0.1, 0], [0.58, 0.52, 0.13]).add(GEO.box, 0xffffff, [0, 0.63, -0.22], [0, 0.1, 0], [0.13, 0.52, 0.58]).add(GEO.box, 0xffc62e, [0.02, 0.52, 0.4], [0, -0.2, 0], [0.4, 0.34, 0.4]); }, { keep: true }); m.position.set(q[0], Y, 0); g.add(m); return m; });
    if (h.sleds) for (const q of h.sleds) { const t = new THREE.Mesh(GEO.box, new THREE.MeshStandardMaterial({ color: 0xe8f1ff, roughness: 0.8 })); t.scale.set(0.86, 0.012, (q[1] + 0.85) * 2); t.position.set(q[0], Y + 0.004, 0); t.receiveShadow = true; g.add(t); }   // Schneespur
    return g;
  },

  // Schneeboden rundherum: Weg hinter der Bahn, Fußspuren, Lichtschein
  ground(lamps) {
    if (this.tex) return this.tex; const S = HIGH ? 2048 : 1024, W = 40, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(733); c.width = c.height = S; g.scale(S / W, S / W); g.translate(W / 2, W / 2); const blob = Lichtung.brush(g);
    for (let i = 0; i < 110; i++) blob((r() - 0.5) * 36, (r() - 0.5) * 34, 1.5 + r() * 3.5, 1 + r() * 2, i % 2 ? '168,184,226' : '255,255,255', 0.2 + r() * 0.16, r() * 3);
    const f = x => -6.2 + Math.sin(x * 0.35) * 0.25; for (let i = 0; i < 210; i++) { const x = -19 + i * 0.18; blob(x, f(x) + (r() - 0.5) * 0.7, 0.8 + r() * 0.5, 0.5 + r() * 0.35, '146,122,112', 0.17, r() * 3); if (i % 2) blob(x, f(x) + (r() - 0.5) * 0.8, 0.3 + r() * 0.4, 0.2 + r() * 0.2, '118,88,68', 0.26, r() * 3); }
    for (let i = 0; i < 80; i++) { const x = -19 + i * 0.47, k = i % 2 ? 1 : -1; g.fillStyle = 'rgba(92,80,104,.26)'; g.beginPath(); g.ellipse(x, f(x) + k * 0.2, 0.2, 0.09, 0, 0, 7); g.fill(); }
    for (const [x, z] of lamps) blob(x, z + 0.3, 3, 2.5, '255,190,96', 0.42);
    g.globalCompositeOperation = 'destination-in'; g.setTransform(S, 0, 0, S, 0, 0); const e = g.createRadialGradient(0.5, 0.5, 0.3, 0.5, 0.5, 0.5); e.addColorStop(0, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.fillRect(0, 0, 1, 1);
    const t = this.tex = new THREE.CanvasTexture(c); t.keep = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4; return t;
  },
  build(G) {
    const L = Lichtung, r = seeded(58), { w, flat, taken } = L.kit(), lamps = [[-12.2, -7.4], [-4.2, -7.6], [4.2, -7.6], [12.2, -7.4], [-12.6, 5.4], [12.6, 5.4]]; lamps.forEach(l => w.lamp(...l));
    w.house(-9.4, -12.2, 0.16, 1.1, 0xe8b25a, 0x9c2f3d); w.house(9.8, -12.4, -0.2, 1.1, 0xd9655b, 0x1f7a5a); w.stall(0, -10.2, 0, 0x1f9d5c); w.snowman(-13.4, -2.4, 1, 0.9, 0xe0263c); w.snowman(13.6, 0.8, 1.05, -0.9, 0x2a7be0);
    for (const [i, k] of [[0, 1], [1, 2], [2, 3]]) w.bulbs(flat(0, 0), [lamps[i][0], 2.85, lamps[i][1]], [lamps[k][0], 2.85, lamps[k][1]], 9, 0.55);
    const b = flat(0, 0);
    // Bänke am Weg und ein Ständer mit Schlägern
    for (const [x, a] of [[-7.6, 0.05], [7.6, -0.05]]) { flat(x, -8.1, a); for (const y of [0.44]) for (let i = 0; i < 3; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x98683f, [0, y, -0.2 + i * 0.2], [0, 0, 0], [1.9, 0.07, 0.17]); for (let i = 0; i < 2; i++) b.add(GEO.box, 0xa9764c, [0, 0.68 + i * 0.22, -0.36], [-0.12, 0, 0], [1.9, 0.15, 0.06]); for (const k of [-1, 1]) b.add(GEO.box, 0x474d6e, [k * 0.75, 0.22, 0], [0, 0, 0], [0.08, 0.44, 0.5]).add(GEO.box, 0x474d6e, [k * 0.75, 0.6, -0.39], [-0.12, 0, 0], [0.08, 0.8, 0.05]); b.add(GEO.ball, 0xf8fbff, [0.3, 0.49, 0], [0, 0, 0], [0.55, 0.07, 0.26]).add(GEO.ball, 0xf8fbff, [-0.2, 0.99, -0.38], [0, 0, 0], [0.7, 0.05, 0.07]); taken([x, -8.1, 1.3]); }
    flat(2.7, -8.7, 0.1); for (const k of [-1, 1]) b.add(GEO.box, 0x7b563c, [k * 0.65, 0.5, 0], [0, 0, 0], [0.09, 1, 0.3]); for (const y of [0.35, 0.95]) b.add(GEO.box, 0x8d6547, [0, y, 0], [0, 0, 0], [1.4, 0.08, 0.12]); const eng = G.players.length > 4 ? 1.1 / (G.players.length - 1) : 0.28, first = G.players.length > 4 ? -0.55 : -0.42; G.players.forEach((p, i) => b.add(GEO.cyl, 0xd3dcef, [first + i * eng, 0.62, 0.12], [0.12, 0, 0], [0.025, 1.15, 0.025]).add(GEO.cyl, p.color, [first + i * eng, 1.15, 0.06], [0.12, 0, 0], [0.04, 0.3, 0.04]).add(GEO.box, 0xaab6d2, [first + 0.06 + i * eng, 0.07, 0.2], [0, 0, 0], [0.2, 0.09, 0.08])); taken([2.7, -8.7, 1.2]);
    // Büsche, Steine und Schneewehen, vorne nur niedrige
    flat(0, 0); for (const [x, z, s] of [[-12.6, -5.2, 1], [12.8, -4.8, 1.1], [-13, 1.6, 1.1], [13.2, 3.4, 0.9], [-11.6, 6.8, 0.8], [11.4, 7, 0.8], [-4.8, 6.9, 0.65], [5.6, 6.9, 0.7], [-3.4, -11, 1], [3.8, -11.4, 0.9]]) { L.bush(b, x, z, s, r); taken([x, z, s]); }
    for (const [x, z, s] of [[-14.6, -0.4, 1.1], [-13.7, 0.2, 0.5], [14.8, -2.2, 1.2], [-8.2, 6.9, 0.45], [-7.6, 7.1, 0.3], [0.4, 7, 0.4], [8.6, 7, 0.5], [12, -6.2, 0.5]]) { L.stone(b, x, z, s, s, s * 0.9, r, Math.round(s * 10)); taken([x, z, s]); }
    for (let i = 0; i < 16; i++) L.drift(b, (r() - 0.5) * 24, 5.6 + r() * 1.8, 0.9 + r(), 0.4 + r() * 0.3, 0.12 + r() * 0.08); for (let i = 0; i < 10; i++) L.tuft(b, (r() - 0.5) * 24, i % 2 ? 5.7 + r() * 1.4 : -7 - r() * 0.8, r, 1);
    let trees = 0; for (let i = 0; i < 1500 && trees < 66; i++) { const x = (r() * 2 - 1) * 31, z = -28 + r() * 36, s = 1 + r() * 0.75; if (Math.abs(x) < 14 && z > -11.6 || z > 0 && Math.abs(x) < 16.5 || Math.abs(x) < 3 && z > -13.5 || w.occupied.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + s * 0.85)) continue; w.tree(x, z, s, trees++); taken([x, z, s * 0.75]); }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), GFX.snow(new THREE.MeshStandardMaterial({ map: this.ground(lamps), transparent: true, depthWrite: false, roughness: 0.9 }), 0.35, 0.3)); ground.receiveShadow = true; ground.renderOrder = -1; G.scene.add(ground); L.finish(G, w);
  },
  draw() {}
};
