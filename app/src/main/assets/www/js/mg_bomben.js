// Bomben legen und Felder färben. Aufbau eines Spiels: siehe Kopf von minigames.js, Kulissen: mg_hof.js.
'use strict';

// ==== Bomben legen ====================================================================================
// Spielfeld als Text, ein Zeichen je Feld: . frei, # Felsen, k Kiste, x Eisblock (am Ende), b f s Extras (mehr Bomben, mehr Reichweite, schneller)
const Bomben = (() => {
  const C = 13, R = 9, T = 1.7, N = C * R, W = C * T / 2, D = R * T / 2, X = k => (k % C - (C - 1) / 2) * T, Z = k => (Math.floor(k / C) - (R - 1) / 2) * T, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const at = (x, z) => clamp(Math.floor((z + D) / T), 0, R - 1) * C + clamp(Math.floor((x + W) / T), 0, C - 1), rock = k => k % C % 2 === 1 && Math.floor(k / C) % 2 === 1;
  const go = (k, [a, b]) => { const c = k % C + a, r = Math.floor(k / C) + b; return c < 0 || r < 0 || c >= C || r >= R ? -1 : r * C + c; };
  const wall = c => c === '#' || c === 'x', solid = c => wall(c) || c === 'k', put = (g, k, c) => g.slice(0, k) + c + g.slice(k + 1);
  // Felder, die eine Bombe auf k mit Reichweite n trifft
  const reach = (g, k, n) => { const l = [k]; for (const d of DIR) for (let q = k, i = 0; i < n; i++) { q = go(q, d); if (q < 0 || wall(g[q])) break; l.push(q); if (g[q] === 'k') break; } return l; };
  // Reihenfolge der Eisblöcke am Ende: außen herum und immer weiter nach innen
  const spiral = []; { let a = 0, b = 0, c = C - 1, d = R - 1; const seen = new Set(), add = (x, y) => { const k = y * C + x; if (!seen.has(k)) { seen.add(k); if (!rock(k)) spiral.push(k); } }; while (a <= c && b <= d) { for (let x = a; x <= c; x++) add(x, b); for (let y = b; y <= d; y++) add(c, y); for (let x = c; x >= a; x--) add(x, d); for (let y = d; y >= b; y--) add(a, y); a++; b++; c--; d--; } }
  return { C, R, T, N, W, D, X, Z, DIR, at, go, wall, solid, put, reach, rock, spiral };
})();

(() => {
  const { C, R, T, N, W, D, X, Z, DIR, at, go, solid, put, reach, rock, spiral } = Bomben, PR = 0.52, HALF = 0.76, FUSE = 2.4, FIRE = 0.55, ICE = 60, EACH = 0.3, CORNER = { 2: [0, N - 1], 3: [0, C - 1, N - 1], 4: [0, C - 1, N - C, N - 1] }, H = 4 * C, M = (C - 1) / 2;
  Object.assign(CORNER, { 5: [...CORNER[4], M], 6: [...CORNER[4], M, N - 1 - M], 7: [...CORNER[4], M, H, H + C - 1], 8: [...CORNER[4], M, N - 1 - M, H, H + C - 1] });   // dazu die Mitten der Ränder
  const pace = p => 4.4 + p.sp * 0.55, own = (s, i) => s.b.filter(b => b.o === i).length;
  function field(n) {
    const g = Array.from({ length: N }, (_, k) => (rock(k) ? '#' : Math.random() < 0.72 ? 'k' : '.')); for (const k of CORNER[Math.max(4, n)]) { g[k] = '.'; for (const d of DIR) { const q = go(k, d); if (q >= 0) g[q] = '.'; } } return g.join('');
  }
  // Figur aus Felsen, Kisten und Bomben herausschieben
  function push(s, p, i) {
    const k = at(p.x, p.z); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = go(k, [a, b]); if (q < 0 || !solid(s.g[q])) continue; const cx = X(q), cz = Z(q), nx = clamp(p.x, cx - HALF, cx + HALF), nz = clamp(p.z, cz - HALF, cz + HALF), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d < PR && d > 1e-5) { p.x = nx + dx / d * PR; p.z = nz + dz / d * PR; } }
    for (const o of s.b) { const dx = p.x - X(o.k), dz = p.z - Z(o.k), d = Math.hypot(dx, dz); if (o.w.includes(i)) { if (d > 1.15) o.w = o.w.filter(v => v !== i); } else if (d < 1.1 && d > 1e-5) { p.x += dx / d * (1.1 - d); p.z += dz / d * (1.1 - d); } }
  }
  // Hilft um die Ecken: zieht die Figur beim Laufen sanft in die Mitte der Gasse
  function guide(s, p, a, dt) {
    const h = Math.abs(a.x) > Math.abs(a.y) * 1.4, v = Math.abs(a.y) > Math.abs(a.x) * 1.4; if (!h && !v || Math.hypot(a.x, a.y) < 0.3) return; const k = at(p.x, p.z), d = h ? [Math.sign(a.x), 0] : [0, Math.sign(a.y)], free = q => q >= 0 && !solid(s.g[q]), off = h ? p.z - Z(k) : p.x - X(k), m = 4.2 * dt; let to = 0;
    if (!free(go(k, d))) { const side = h ? [0, Math.sign(off)] : [Math.sign(off), 0], q = go(k, side); if (Math.abs(off) < 0.22 || !free(q) || !free(go(q, d))) return; to = Math.sign(off) * T; } const e = clamp(to - off, -m, m); if (h) p.z += e; else p.x += e;
  }
  function blow(s, b, E) {
    b.dead = 1; const l = reach(s.g, b.k, b.n); for (const k of l) { const c = s.g[k]; if (c === 'k') { const z = Math.random(); s.g = put(s.g, k, z < 0.15 ? 'b' : z < 0.31 ? 'f' : z < 0.42 ? 's' : '.'); } else if (c !== '.') s.g = put(s.g, k, '.'); }
    for (const o of s.b) if (!o.dead && l.includes(o.k)) o.t = Math.min(o.t, 0.09); s.f.push({ id: b.id, t: FIRE, l }); E.ev('knall', { x: X(b.k), y: 0, z: Z(b.k) }, b.o);
  }
  const due = i => ICE + 1.2 + i * EACH;   // Zeitpunkt, an dem der i-te Eisblock aufschlägt

  // --- Computergegner: Wann brennt welches Feld? 9 = nie. m.bad: Stelle, von der man nach dem Legen nicht mehr wegkäme ---
  function danger(s, more) {
    const l = s.b.map(b => ({ k: b.k, t: b.t, c: reach(s.g, b.k, b.n) })); if (more) l.push({ k: more.k, t: FUSE, c: reach(s.g, more.k, more.n) }); const F = Array(N).fill(9);
    for (let n = 0; n < 4; n++) for (const a of l) for (const b of l) if (b.t > a.t && a.c.includes(b.k)) b.t = a.t; for (const b of l) for (const k of b.c) F[k] = Math.min(F[k], b.t); for (const f of s.f) for (const k of f.l) F[k] = 0;
    if (s.t > ICE - 2) for (let i = s.n; i < spiral.length && due(i) < s.t + 3.4; i++) F[spiral[i]] = Math.min(F[spiral[i]], Math.max(0, due(i) - s.t)); return F;
  }
  function paths(s, F, from, v) {
    const far = Array(N).fill(-1), back = Array(N).fill(-1), q = [from], step = T / v * 1.1; far[from] = 0;
    for (let n = 0; n < q.length; n++) { const k = q[n]; for (const d of DIR) { const e = go(k, d); if (e < 0 || far[e] >= 0 || solid(s.g[e]) || s.b.some(b => b.k === e)) continue; const t = far[k] + step; if (F[e] < 9 && F[e] < t + 0.3 && F[e] + FIRE > t - step - 0.1) continue; far[e] = t; back[e] = k; q.push(e); } } return { far, back, q };
  }

  MiniGames.register({
    id: 'bomben', name: 'Bomben legen', icon: '💣', kind: 'action', short: 'Spreng dir den Weg frei', ctl: { type: 'stick', btn: 'Bombe', cls: 'unten', hint: 'Links laufen, rechts eine Bombe legen. Danach schnell um die Ecke!' },
    text: 'Leg Bomben, spreng die Kisten weg und erwische die anderen. Jede Figur hat zwei Herzen. In manchen Kisten steckt etwas: mehr Bomben, mehr Reichweite oder schnellere Schuhe. Nach einer Minute fallen von außen Eisblöcke herunter. Wer zuletzt übrig ist, gewinnt.',
    make(n) { return { t: 0, id: 0, n: 0, g: field(n), b: [], f: [], p: CORNER[n].map(k => MG.man(X(k), Z(k), { life: 2, inv: 0, nb: 1, rg: 2, sp: 0, r: Math.atan2(-X(k), -Z(k)) })) }; },
    step(s, dt, I, E) {
      s.t += dt;
      s.p.forEach((p, i) => {
        if (p.out) return; p.inv = Math.max(0, p.inv - dt); const a = I[i]; MG.drive(p, a, pace(p), 18, dt); guide(s, p, a, dt); push(s, p, i); MG.bounds(p, W - 0.6, D - 0.6); const k = at(p.x, p.z), c = s.g[k];
        if (c === 'b' || c === 'f' || c === 's') { s.g = put(s.g, k, '.'); if (c === 'b') p.nb = Math.min(5, p.nb + 1); else if (c === 'f') p.rg = Math.min(6, p.rg + 1); else p.sp = Math.min(3, p.sp + 1); E.ev('extra', p, i); }
        if (a.p && own(s, i) < p.nb && !solid(s.g[k]) && !s.b.some(b => b.k === k)) { s.b.push({ id: s.id++, k, o: i, n: p.rg, t: FUSE, w: s.p.map((q, j) => j).filter(j => !s.p[j].out && Math.hypot(s.p[j].x - X(k), s.p[j].z - Z(k)) < 1.15) }); E.ev('legen', p, i); }
      });
      for (const b of s.b) b.t -= dt; for (let n = 0; n < 9; n++) { const b = s.b.find(b => !b.dead && b.t <= 0); if (!b) break; blow(s, b, E); } s.b = s.b.filter(b => !b.dead);
      for (const f of s.f) f.t -= dt; s.f = s.f.filter(f => f.t > 0);
      s.p.forEach((p, i) => { if (p.out || p.inv) return; if (!s.f.some(f => f.t > 0.12 && f.l.some(k => Math.abs(p.x - X(k)) < 0.7 && Math.abs(p.z - Z(k)) < 0.7))) return; p.life--; p.inv = 2.2; if (!p.life) { p.out = s.t; E.ev('out', p, i); } else E.ev('treffer', p, i); });
      while (s.n < spiral.length && s.t > due(s.n)) { const k = spiral[s.n++]; s.g = put(s.g, k, 'x'); s.b = s.b.filter(b => b.k !== k); E.ev('block', { x: X(k), y: 0, z: Z(k) }); s.p.forEach((p, i) => { if (!p.out && at(p.x, p.z) === k) { p.life = 0; p.out = s.t; E.ev('out', p, i); } }); }
      return MG.alive(s).length < 2 || s.n >= spiral.length;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (p.out) return {}; const here = at(p.x, p.z), v = pace(p); let drop = false; m.t = (m.t || 0) - dt; m.wait = Math.max(0, (m.wait ?? rnd(0.3, 1.2)) - dt);
      if (m.t <= 0 || m.next === here) {
        m.t = rnd(0.12, 0.26); m.slip = Math.max(0, (m.slip || 0) - 1); if (!m.slip && Math.random() < 0.03) m.slip = 5;   // ab und zu kurz unaufmerksam
        const F = danger(s), P = paths(s, F, here, v), foes = s.p.filter((q, k) => k !== i && !q.out), late = s.t > ICE - 7; let to = here, best = -1e9;
        if (F[here] < 9 && !m.slip) { for (const k of P.q) { const w = (F[k] >= 9 ? 100 : F[k] * 4) - P.far[k] * 6 + Math.random() * 0.4; if (w > best) { best = w; to = k; } } }
        else {
          const hits = k => { if (k === m.bad && s.t < m.till) return 0; const l = reach(s.g, k, p.rg), n = l.filter(q => s.g[q] === 'k').length, f = foes.filter(q => !q.inv && l.includes(at(q.x, q.z))).length; return Math.min(3, n) * 1.5 + f * (late || !s.g.includes('k') ? 4.5 : 3); };
          for (const k of P.q) { if (F[k] < 9 || P.far[k] > 5) continue; const c = s.g[k], foe = foes.length ? Math.min(...foes.map(q => Math.abs(q.x - X(k)) + Math.abs(q.z - Z(k)))) : 0, w = ('bfs'.includes(c) ? 6 : 0) + hits(k) - P.far[k] * 1.5 - foe * 0.07 - (late ? (Math.abs(X(k)) + Math.abs(Z(k)) * 1.3) * 0.55 : 0) + (k === m.to ? 0.9 : 0) + Math.random() * 0.8; if (w > best) { best = w; to = k; } }
          if (!m.wait && own(s, i) < p.nb && !s.b.some(b => b.k === here) && Math.hypot(p.x - X(here), p.z - Z(here)) < 0.5) { const val = hits(here); if (val >= 1.5 && (to === here || val >= 3)) { const G = danger(s, { k: here, n: p.rg }), Q = paths(s, G, here, v); if (Q.q.some(k => G[k] >= 9 && Q.far[k] < 1.9)) { drop = true; m.wait = rnd(0.25, 1.1); m.t = 0; } else { m.bad = here; m.till = s.t + 4; m.t = 0; } } }
        }
        m.to = to; let k = to; while (k !== here && P.back[k] !== here && P.back[k] >= 0) k = P.back[k]; m.next = k;
      }
      const g = MG.toward(p, X(m.next), Z(m.next), 0.07); return { ...g, p: drop };
    },
    build(G, s) {
      Hof.build(G, 'burg', W, D); const r = seeded(19), dummy = G.dummy = new THREE.Object3D();
      G.solid(b => { for (let k = 0; k < N; k++) if (rock(k)) { const x = X(k), z = Z(k); b.at(); Lichtung.drift(b, x, z, 0.98, 0.95, 0.1); Lichtung.stone(b, x, z, 0.76, 1.25, 0.74, r, k); Lichtung.stone(b, x + 0.6, z + 0.56, 0.17, 0.22, 0.17, r, k + 1); if (k % 3 === 0) Lichtung.tuft(b, x - 0.62, z + 0.6, r, 0.9); } });
      const many = (draw, n) => { const m = G.solid(draw, { keep: true }), q = new THREE.InstancedMesh(m.geometry, m.material, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; G.scene.add(q); return q; };
      G.crates = many(b => Hof.crate(b, 1.42, 1.12, r), N); G.ice = many(b => Hof.block(b, T * 0.94), N); G.turn = Array.from({ length: N }, () => [(r() - 0.5) * 0.16, 0.95 + r() * 0.07]); G.crates.count = G.ice.count = 0;
      // Feuer: je Feld drei Bälle, dazu ein rußiger Fleck, der langsam vergeht
      const fire = n => { const m = new THREE.InstancedMesh(GEO.ballLow, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n); m.frustumCulled = false; m.count = 0; G.scene.add(m); return m; }; G.fires = fire(N * 3); G.hue = [0xff5a1a, 0xffa42b, 0xffe98a].map(c => new THREE.Color(c)); for (let i = 0; i < N * 3; i++) G.fires.setColorAt(i, G.hue[i % 3]);
      G.soot = new THREE.InstancedMesh(new THREE.CircleGeometry(0.78, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2540, transparent: true, opacity: 0.34, depthWrite: false }), N); G.soot.frustumCulled = false; G.soot.count = 0; G.scene.add(G.soot); G.burn = Array(N).fill(0);
      G.bombs = Array.from({ length: Math.max(20, G.players.length * 5) }, () => { const m = Hof.bomb(G, null, 0.52); m.visible = false; m.halo = G.mesh(new THREE.TorusGeometry(0.66, 0.06, 6, 28).rotateX(Math.PI / 2), 0xffffff); m.halo.position.y = 0.06; m.halo.castShadow = false; m.add(m.halo); return m; });
      // Extras als schwebende Schilder
      const sign = (icon, col) => { const t = canvasTexture(128, (g, S) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4, 4, S - 8, S - 8, 34); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(12, 12, S - 24, S - 24, 27); g.fill(); g.font = '68px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, S / 2, S / 2 + 5); }); return new THREE.MeshBasicMaterial({ map: t, transparent: true }); };
      const card = new THREE.PlaneGeometry(1.12, 1.12); G.signs = { b: sign('💣', '#8fb8f0'), f: sign('🔥', '#5b3f8c'), s: sign('👟', '#35c07f') }; G.cards = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(card, G.signs.b); m.rotation.x = -0.9; m.visible = false; G.scene.add(m); return m; });
      G.marks = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(T * 0.94, T * 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, opacity: 0.5, depthWrite: false })); m.position.y = 0.04; m.visible = false; G.scene.add(m); return m; }); G.old = '';
    },
    draw(G, s, dt) {
      Hof.draw(G); const d = G.dummy, set = (m, k, x, y, z, a, q) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.scale.setScalar(q); d.updateMatrix(); m.setMatrixAt(k, d.matrix); };
      G.now = G.now === undefined || Math.abs(G.now - s.t) > 0.5 ? s.t : G.now + dt + (s.t - G.now - dt) * Math.min(1, dt * 6);
      if (G.old !== s.g) {
        for (let k = 0; k < N; k++) { const a = G.old[k], b = s.g[k]; if (a !== 'k' || b === 'k' || b === 'x') continue; const v = new THREE.Vector3(X(k), 0.6, Z(k)); G.fx.burst(v, 9, { color: 0xb98452, speed: 5, size: 0.2 }); G.fx.burst(v, 4, { color: 0xffffff, speed: 3.5, size: 0.17 }); }
        let a = 0, b = 0; for (let k = 0; k < N; k++) { if (s.g[k] === 'k') set(G.crates, a++, X(k), 0, Z(k), ...G.turn[k]); if (s.g[k] === 'x') set(G.ice, b++, X(k), 0, Z(k), 0, 1); }
        G.old = s.g; G.crates.count = a; G.lying = G.ice.count = b; G.crates.instanceMatrix.needsUpdate = G.ice.instanceMatrix.needsUpdate = true;
      }
      // Fallende Eisblöcke mit rotem Feld als Warnung
      let fall = 0; for (let i = s.n; i < Math.min(spiral.length, s.n + 5); i++) { const k = spiral[i], w = due(i) - G.now; if (w > 1.2) break; const m = G.marks[fall++]; m.visible = true; m.position.x = X(k); m.position.z = Z(k); m.material.opacity = 0.35 + 0.25 * Math.sin(G.time * 16); set(G.ice, G.lying + fall - 1, X(k), Math.max(0, w) ** 2 * 11, Z(k), 0, 1); G.ice.instanceMatrix.needsUpdate = true; } G.ice.count = G.lying + fall; for (; fall < 5; fall++) G.marks[fall].visible = false;
      G.bombs.forEach((m, i) => { const b = s.b[i]; m.visible = !!b; if (!b) return; if (m.id2 !== b.id) { m.id2 = b.id; m.beat = 0; m.born = G.time; } m.position.set(X(b.k), 0.03, Z(b.k)); m.halo.material.color.set(G.players[b.o].color); m.scale.setScalar(Hof.tickBomb(G, m, clamp(1 - b.t / FUSE, 0, 1), dt) * Math.min(1, 0.4 + (G.time - m.born) * 5)); });
      let n = 0; for (const f of s.f) { const u = 1 - f.t / FIRE, q = Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI); for (const k of f.l) { G.burn[k] = 1; for (let i = 0; i < 3 && n < N * 3; i++) { const a = k * 2.1 + i * 2.1, e = [0.98, 0.76, 0.5][i] * (0.35 + q * 0.75); d.position.set(X(k) + Math.sin(a + G.time * 11) * 0.09, 0.4 + u * 0.4 + i * 0.27, Z(k) + Math.cos(a + G.time * 8) * 0.07 + i * 0.16); d.rotation.set(a, G.time * 7, a); d.scale.set(e, e * (1.05 + 0.2 * Math.sin(a + G.time * 17)), e); d.updateMatrix(); G.fires.setMatrixAt(n++, d.matrix); } } } G.fires.count = n; if (n) G.fires.instanceMatrix.needsUpdate = true;
      let c = 0; G.burn.forEach((v, k) => { if (v <= 0) return; G.burn[k] = v - dt / 7; if (s.g[k] !== 'x') set(G.soot, c++, X(k), 0.025, Z(k), k, Math.min(1, v * 1.6)); }); G.soot.count = c; if (c) G.soot.instanceMatrix.needsUpdate = true;
      let e = 0; for (let k = 0; k < N && e < 24; k++) { const t = G.signs[s.g[k]]; if (!t) continue; const m = G.cards[e++]; m.visible = true; m.material = t; m.position.set(X(k), 0.72 + Math.sin(G.time * 3 + k) * 0.09, Z(k)); } for (; e < 24; e++) G.cards[e].visible = false;
      s.p.forEach((p, i) => G.place(i, p, dt, { hide: !!p.out || p.inv > 0 && Math.sin(s.t * 30) > 0.35 }));
    },
    onEvent(G, type, i, x, y, z) {
      const mine = G.players[i] && G.players[i].local, v = new THREE.Vector3(x, y, z);
      if (type === 'knall') { Sound.play('boom'); G.fx.burst(v, 12, { color: 0xffb43a, speed: 6, size: 0.24 }); G.fx.burst(v, 6, { color: 0x6b6480, speed: 3, size: 0.32, life: 1.1 }); G.shake = Math.max(G.shake || 0, 0.22); return true; }
      if (type === 'legen') { if (mine) Sound.play('hop'); return true; } if (type === 'extra') { Sound.play(mine ? 'coin' : 'tap', 4); G.fx.burst(v, 8, { color: 0xffd552, speed: 4, size: 0.18 }); return true; }
      if (type === 'treffer') { if (mine) Sound.play('bad'); G.fx.burst(v, 14, { color: 0xffffff, speed: 5, size: 0.2 }); return true; } if (type === 'block') { Sound.play('splat'); G.fx.burst(v, 6, { color: 0xe6f4ff, speed: 3.5, size: 0.2 }); return true; }
    },
    // Im Querformat bleibt neben den unteren Ecken Platz für die Knöpfe
    camera: () => ({ x: 0, y: 0, z: 0.1, w: innerWidth > innerHeight ? 31.5 : 24.4, d: 17.6, pitch: 1.04 }), score: (s, i) => '❤️'.repeat(Math.max(0, s.p[i].life)) || 'raus', left: s => due(spiral.length - 1) - s.t, result: s => survived(s, p => p.life)
  });
})();

// ==== Felder färben ==========================================================================================
(() => {
  const C = 20, R = 12, T = 1.05, N = C * R, W = C * T / 2, D = R * T / 2, END = 45, X = k => (k % C - (C - 1) / 2) * T, Z = k => (Math.floor(k / C) - (R - 1) / 2) * T, count = (g, i) => { let n = 0; const c = String(i); for (const v of g) if (v === c) n++; return n; };
  // Färbt alle Felder im Umkreis q
  const paint = (s, x, z, q, i) => { let g = null; const c = String(i); for (let b = Math.max(0, Math.floor((z - q + D) / T)); b <= Math.min(R - 1, Math.floor((z + q + D) / T)); b++) for (let a = Math.max(0, Math.floor((x - q + W) / T)); a <= Math.min(C - 1, Math.floor((x + q + W) / T)); a++) { const k = b * C + a; if (s.g[k] !== c && Math.hypot(X(k) - x, Z(k) - z) < q) { g ||= [...s.g]; g[k] = c; } } if (g) s.g = g.join(''); };
  MiniGames.register({
    id: 'farben', name: 'Felder färben', icon: '🎨', kind: 'action', short: 'Färbe die meisten Felder', ctl: { type: 'stick', btn: 'Rempeln', cls: 'unten', hint: 'Links laufen und färben, rechts rempeln. Gerempelte bleiben kurz stehen.' },
    text: 'Wo du läufst, bekommt der Boden deine Farbe, auch wenn dort schon eine andere war. Ein Farbeimer färbt gleich eine große Fläche. Wer nach 45 Sekunden die meisten Felder hat, gewinnt.',
    make: n => ({ t: 0, id: 0, nx: 4, g: '-'.repeat(N), it: [], p: MG.ring(n, 5.2, () => ({ cd: 0, da: 0, st: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; if (s.t > s.nx && s.t < END - 4) { s.nx = s.t + rnd(4.5, 6.5); if (s.it.length < 3) { let o; for (let n = 0; n < 12; n++) { o = { id: s.id, x: rnd(-W + 1.5, W - 1.5), z: rnd(-D + 1.5, D - 1.5) }; if (s.p.every(p => MG.dist(p, o) > 3.4)) break; } s.id++; s.it.push(o); E.ev('ask'); } }
      s.p.forEach((p, i) => {
        p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); p.st = Math.max(0, p.st - dt); if (I[i].p && !p.cd && !p.st) { p.cd = 1.7; p.da = 0.3; E.ev('dash', p, i); }
        if (p.da) { p.x += Math.sin(p.r) * 12 * dt; p.z += Math.cos(p.r) * 12 * dt; } else MG.drive(p, p.st ? { x: 0, y: 0 } : I[i], 6.2, 13, dt); MG.bounds(p, W - 0.4, D - 0.4);
      });
      s.p.forEach((p, i) => { if (p.da) s.p.forEach((q, k) => { if (k === i || q.st || MG.dist(p, q) > 1.5) return; q.st = 0.8; q.vx = Math.sin(p.r) * 8; q.vz = Math.cos(p.r) * 8; p.da = 0; E.ev('ram', q, k); }); }); MG.apart(s.p, 1.2);
      s.p.forEach((p, i) => paint(s, p.x, p.z, 0.85, i));
      s.it = s.it.filter(o => { const i = s.p.findIndex(p => !p.st && MG.dist(p, o) < 1.1); if (i < 0) return true; paint(s, o.x, o.z, 2.75, i); E.ev('platsch', { x: o.x, y: 0, z: o.z }, i); return false; });
      return s.t >= END;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i], me = String(i); m.w ??= rnd(0.76, 0.92); m.t = (m.t || 0) - dt;
      if (!m.to || m.t <= 0 || Math.hypot(m.to[0] - p.x, m.to[1] - p.z) < 0.5) {   // lohnendes Ziel in der Nähe suchen: möglichst viele fremde oder leere Felder auf dem Weg
        m.t = 1.6; let best = -1e9; for (let n = 0; n < 16; n++) { const o = n < s.it.length ? s.it[n] : { x: clamp(p.x + rnd(-6, 6), -W + 0.8, W - 0.8), z: clamp(p.z + rnd(-5, 5), -D + 0.8, D - 0.8) }, d = Math.hypot(o.x - p.x, o.z - p.z); let v = n < s.it.length ? 7 : 0; for (let k = 1; k <= 6; k++) { const a = Math.floor((lerp(p.x, o.x, k / 6) + W) / T), b = Math.floor((lerp(p.z, o.z, k / 6) + D) / T), c = s.g[b * C + a]; v += c === me ? -0.6 : c === '-' ? 1 : 1.15; } v = v / (1.5 + d) * Math.min(1, d / 2.5) + rnd(0, 0.35); if (v > best) { best = v; m.to = [o.x, o.z]; } }
      }
      const g = MG.toward(p, ...m.to, 0.1), near = s.p.some((q, k) => k !== i && !q.st && MG.dist(p, q) < 2.6 && ((q.x - p.x) * Math.sin(p.r) + (q.z - p.z) * Math.cos(p.r)) > MG.dist(p, q) * 0.85); return { x: g.x * m.w, y: g.y * m.w, p: near && Math.random() < dt * 2 };
    },
    build(G) {
      Hof.build(G, 'maler', W, D); const r = seeded(27), shape = new THREE.Shape(), q = T / 2 - 0.035, e = 0.13; shape.moveTo(-q + e, -q); shape.lineTo(q - e, -q); shape.quadraticCurveTo(q, -q, q, -q + e); shape.lineTo(q, q - e); shape.quadraticCurveTo(q, q, q - e, q); shape.lineTo(-q + e, q); shape.quadraticCurveTo(-q, q, -q, q - e); shape.lineTo(-q, -q + e); shape.quadraticCurveTo(-q, -q, -q + e, -q);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, -0.13).rotateX(-Math.PI / 2);
      const m = G.floor = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 }), N); m.receiveShadow = true; m.frustumCulled = false; G.scene.add(m); G.dummy = new THREE.Object3D(); G.base = []; G.cur = []; G.pop = Array(N).fill(0); G.shade = [];
      for (let k = 0; k < N; k++) { const v = 0.82 + r() * 0.14, c = new THREE.Color(0xe3e9f7).multiplyScalar(v); G.base.push(c); G.cur.push(c.clone()); G.shade.push(0.9 + r() * 0.16); m.setColorAt(k, c); G.dummy.position.set(X(k), 0.045, Z(k)); G.dummy.updateMatrix(); m.setMatrixAt(k, G.dummy.matrix); }
      G.want = Array(N).fill(null); G.old = '-'.repeat(N); G.tint = G.players.map(p => new THREE.Color(p.color)); G.tmp = new THREE.Color(); G.live = new Set(); G.wide = 0;
      G.cans = Array.from({ length: 3 }, () => { const g = new THREE.Group(), can = G.solid(b => Hof.bucket(b.at(), 0xffc62e, 1.5), { keep: true }); g.add(can); const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.92, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb400, transparent: true, opacity: 0.85, depthWrite: false })); ring.position.y = 0.09; g.add(ring); g.can = can; g.ring = ring; g.visible = false; G.scene.add(g); return g; });
    },
    draw(G, s, dt) {
      if (G.old !== s.g) { for (let k = 0; k < N; k++) if (G.old[k] !== s.g[k]) { G.pop[k] = 1; G.live.add(k); } G.old = s.g; }
      for (const k of G.live) { const v = s.g[k], u = G.pop[k] = Math.max(0, G.pop[k] - dt * 3.6); if (v === '-') G.tmp.copy(G.base[k]); else G.tmp.copy(G.tint[v]).multiplyScalar(G.shade[k]); G.cur[k].lerp(G.tmp, u ? Math.min(1, dt * 24) : 1); G.floor.setColorAt(k, G.cur[k]); G.dummy.position.set(X(k), 0.045 - Math.sin(u * Math.PI) * 0.07, Z(k)); G.dummy.updateMatrix(); G.floor.setMatrixAt(k, G.dummy.matrix); if (!u) G.live.delete(k); G.floor.instanceColor.needsUpdate = G.floor.instanceMatrix.needsUpdate = true; }
      G.cans.forEach((m, i) => { const o = s.it[i]; m.visible = !!o; if (!o) return; if (m.id2 !== o.id) { m.id2 = o.id; m.born = G.time; } const u = Math.min(1, (G.time - m.born) * 2.2); m.position.set(o.x, 0, o.z); m.can.position.y = 0.12 + (1 - u) * (1 - u) * 6 + (u === 1 ? Math.abs(Math.sin(G.time * 3.4)) * 0.2 : 0); m.can.rotation.y = G.time * 1.3; m.ring.scale.setScalar(1 + Math.sin(G.time * 5) * 0.09); });
      s.p.forEach((p, i) => { const l = G.last[i], v = l && dt ? Math.hypot(p.x - l.x, p.z - l.z) / dt : 0; G.place(i, p, dt, { lean: p.da ? 0.4 : 0, ground: 0.05 }); G.chars[i].body.rotation.y = p.st ? G.time * 14 : 0; if (v > 2 && Math.random() < dt * 14) G.fx.add({ p: new THREE.Vector3(p.x + rnd(-0.4, 0.4), 0.15, p.z + rnd(-0.4, 0.4)), v: new THREE.Vector3(rnd(-1.4, 1.4), rnd(1.6, 3), rnd(-1.4, 1.4)), size: 0.13, life: 0.45, color: G.players[i].color }); });
    },
    onEvent(G, type, i, x, y, z) { if (type === 'platsch') { Sound.play('splat'); if (G.players[i].local) Sound.play('coin', 5); G.fx.burst(new THREE.Vector3(x, 0.5, z), 30, { color: G.players[i].color, speed: 7, size: 0.26 }); G.shake = Math.max(G.shake || 0, 0.2); return true; } if (type === 'ask') { Sound.play('tap'); return true; } },
    camera: () => ({ x: 0, y: 0.3, z: 0, w: innerWidth > innerHeight ? 27.6 : 23.4, d: 15.6, pitch: 0.98 }), score: (s, i) => { const n = count(s.g, i); return `${n} ${n === 1 ? 'Feld' : 'Felder'}`; }, left: s => END - s.t, result: s => s.p.map((p, i) => count(s.g, i))
  });
})();
