// Die Actionspiele und Teamspiele. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Einheiten: Meter und Sekunden, x nach rechts, z zur Kamera hin.
'use strict';

const rnd = (a, b) => a + Math.random() * (b - a);
// Punkte beim Ausscheiden: wer länger dabei ist, liegt vorne
const survived = (s, extra = () => 0) => s.p.map(p => (p.out ? p.out : 1000 + extra(p)));

// ==== Eisschollen-Sumo ================================================================================
(() => {
  const wide = n => (n > 4 ? 1.25 : 1), size = t => (t < 5 ? 8 : t < 50 ? 8 - (t - 5) / 45 * 4.6 : Math.max(1, 3.4 - (t - 50) * 0.15));
  MiniGames.register({
    id: 'sumo', name: 'Eisschollen-Sumo', icon: '🧊', kind: 'action', short: 'Schubs die anderen runter', ctl: { type: 'stick', btn: 'Rammen', hint: 'Links rutschen, rechts mit Schwung rammen.' },
    text: 'Ihr rutscht auf einer Eisscholle, die immer kleiner wird. Schubse die anderen ins Wasser. Wer zuletzt oben steht, gewinnt.',
    make: n => ({ t: 0, R: 8 * wide(n), p: MG.ring(n, 4.6 * wide(n) ** 1.6, () => ({ cd: 0, da: 0, vy: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; s.R = size(s.t) * wide(s.p.length);
      s.p.forEach((p, i) => {
        if (p.out) { if (p.y > -8) { p.vy -= 20 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt; } return; }
        const a = I[i], l = Math.max(1, Math.hypot(a.x, a.y)); p.vx += a.x / l * 13 * dt; p.vz += a.y / l * 13 * dt; const f = Math.exp(-1.35 * dt); p.vx *= f; p.vz *= f; if (Math.hypot(a.x, a.y) > 0.15) p.r = Math.atan2(a.x, a.y);
        p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); if (a.p && !p.cd) { p.cd = 1.3; p.da = 0.4; p.vx += Math.sin(p.r) * 6.5; p.vz += Math.cos(p.r) * 6.5; E.ev('dash', p, i); }
        p.x += p.vx * dt; p.z += p.vz * dt; if (Math.hypot(p.x, p.z) > s.R + 0.15) { p.out = s.t; E.ev('fall', p, i); }
      });
      const on = MG.alive(s);
      for (let i = 0; i < on.length; i++) for (let k = i + 1; k < on.length; k++) {
        const a = on[i], b = on[k], d = MG.dist(a, b); if (d >= 1.45 || d < 0.001) continue; const nx = (b.x - a.x) / d, nz = (b.z - a.z) / d, m = (1.45 - d) / 2; a.x -= nx * m; a.z -= nz * m; b.x += nx * m; b.z += nz * m;
        const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const ja = v * 0.95 + (b.da ? 3 : 0), jb = v * 0.95 + (a.da ? 3 : 0); a.vx -= nx * ja; a.vz -= nz * ja; b.vx += nx * jb; b.vz += nz * jb; if (v > 2.5) E.ev('ram', { x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2 });
      }
      return on.length < 2;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (p.out) return {}; const foe = MG.nearest(p, MG.alive(s)), far = Math.hypot(p.x + p.vx * 0.5, p.z + p.vz * 0.5); if (far > s.R * 0.72 || !foe) return MG.toward(p, 0, 0);
      if (!(m.t > 0)) { m.t = rnd(0.3, 0.8); m.lazy = Math.random() < 0.3; } m.t -= dt; const g = MG.toward(p, foe.x, foe.z), d = MG.dist(p, foe); if (m.lazy) return MG.toward(p, Math.sin(s.t + i) * s.R * 0.3, Math.cos(s.t + i) * s.R * 0.3);
      return { ...g, p: d < 3.2 && Math.random() < dt * 2.4 && far < s.R * 0.6 };
    },
    build(G) {
      G.ground.material.color.set(0x1d4f8f); G.ground.position.y = -1.6; G.ground.material.roughness = 0.25;
      G.floe = G.solid(b => { b.add(MG.disc, 0xe9f6ff, [0, -0.3, 0], [0, 0, 0], [1, 0.6, 1]).add(MG.disc, 0x9fd4f5, [0, -0.95, 0], [0, 0, 0], [0.965, 0.8, 0.965]); }, { rough: 0.25 });
      G.solid(b => { const r = seeded(5); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 12 + r() * 22; b.at(Math.cos(a) * d, -1.7, Math.sin(a) * d - 3, r() * 6).add(GEO.box, 0xf4faff, [0, 0.2, 0], [0, 0, 0], [1 + r() * 3, 0.5, 1 + r() * 2]); if (r() < 0.4) b.add(GEO.crystal, 0xbfe4fb, [0, 1, 0], [0.2, 0, 0.1], [0.8, 1.6, 0.8]); } });
      for (let i = 0; i < 9; i++) { const c = G.mesh(new THREE.TorusGeometry(1, 0.012, 4, 40).rotateX(Math.PI / 2), 0x8cc6ee); c.scale.setScalar((i + 1) / 9.5); c.position.y = 0.01; c.castShadow = false; G.floe.add(c); if (i % 3 !== 2) c.visible = false; }
    },
    draw(G, s, dt) { G.floe.scale.set(s.R, 1, s.R); G.floe.position.y = 0; s.p.forEach((p, i) => G.place(i, p, dt, { still: true, hide: p.y < -6, lean: p.da ? 0.35 : 0 })); },
    camera: (G, s) => ({ x: 0, y: 0, z: 0.4, w: 11 + s.R * 1.3, d: 8 + s.R * 1.05, pitch: 0.85, k: 2 }), score: (s, i) => (s.p[i].out ? 'raus' : 'drauf'), result: s => survived(s)
  });
})();

// ==== Brüchiges Eis ===========================================================================================
(() => {
  let C = 9, R = 7; const fit = n => { C = n > 4 ? 13 : 9; R = n > 4 ? 10 : 7; };   // mehr Platten für mehr als vier Figuren
  const T = 2.1, at = (x, z) => { const c = Math.round(x / T + (C - 1) / 2), r = Math.round(z / T + (R - 1) / 2); return c < 0 || r < 0 || c >= C || r >= R ? -1 : r * C + c; }, pos = k => [(k % C - (C - 1) / 2) * T, (Math.floor(k / C) - (R - 1) / 2) * T];
  const good = (s, k) => k >= 0 && s.g[k] >= 0;
  MiniGames.register({
    id: 'eis', name: 'Brüchiges Eis', icon: '💥', kind: 'action', short: 'Bleib in Bewegung', ctl: { type: 'stick', btn: 'Springen', hint: 'Links laufen, rechts über Löcher springen.' },
    text: 'Jeder Schritt macht eine Platte brüchiger: Zweimal hält sie, beim dritten Betreten bricht sie weg. Auch wer zu lange stehen bleibt, bricht ein. Wer ins Wasser fällt, ist raus.',
    make(n) { fit(n); return { t: 0, g: Array(C * R).fill(0), nx: 22, p: MG.ring(n, n > 4 ? 6.8 : 5, () => ({ vy: 0, up: 0, k: -1, kt: 0 })) }; },   // g: 0 heil, 9 und 8 angeknackst, unter 2 bricht gerade, -1 weg
    step(s, dt, I, E) {
      s.t += dt; s.g.forEach((v, k) => { if (v > 0 && v < 2) { s.g[k] = v - dt; if (s.g[k] <= 0.02) { s.g[k] = -1; const [x, z] = pos(k); E.ev('puff', { x, y: -1, z }); } } });
      if (s.t > s.nx) { s.nx = s.t + Math.max(0.12, 1.2 - s.t * 0.02); const rest = s.g.flatMap((v, k) => (v === 0 || v > 2 ? [k] : [])); if (rest.length) s.g[pick2(rest)] = 1.1; }
      s.p.forEach((p, i) => {
        if (p.out) { if (p.y > -8) { p.vy -= 20 * dt; p.y += p.vy * dt; } return; }
        MG.drive(p, I[i], 5.2, 12, dt); if (I[i].p && !p.up) { p.up = 1; p.vy = 7; E.ev('jump', p, i); } if (p.up) { p.y += p.vy * dt; p.vy -= 18 * dt; if (p.y <= 0) { p.y = 0; p.up = 0; p.vy = 0; } }
        if (p.up) return; const k = at(p.x, p.z); if (!good(s, k)) { p.out = s.t; p.vy = 0; E.ev('fall', p, i); return; } p.kt += dt; if (k !== p.k || p.kt > 1.3) { p.k = k; p.kt = 0; const v = s.g[k]; if (v === 0 || v > 2) { s.g[k] = v === 0 ? 9 : v === 9 ? 8 : 0.9; E.ev('crack', p, i); } }
      });
      MG.apart(MG.alive(s), 1); return MG.alive(s).length < 2;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; if (p.out) return {}; const here = at(p.x, p.z), c = here % C, r = Math.floor(here / C); m.t = (m.t || 0) - dt;
      if (m.to === undefined || m.t <= 0 || !good(s, m.to) || here === m.to) {
        let best = -1e9; m.t = 0.7; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
          const a = c + x, b = r + y; if (!x && !y || a < 0 || b < 0 || a >= C || b >= R) continue; const k = b * C + a, whole = q => (s.g[q] === 0 ? 1 : s.g[q] === 9 ? 0.75 : s.g[q] === 8 ? 0.3 : 0); if (!whole(k)) continue; let free = whole(k) * 3; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const e = a + u, f = b + v; if (e >= 0 && f >= 0 && e < C && f < R) free += whole(f * C + e); }
          const v = free * 0.7 - Math.hypot(x, y) * 2.4 + rnd(0, 2.2); if (v > best) { best = v; m.to = k; }
        }
      }
      if (m.to === undefined || !good(s, m.to)) return { x: Math.sin(s.t), y: Math.cos(s.t), p: Math.random() < dt * 4 };
      const [x, z] = pos(m.to), g = MG.toward(p, x, z, 0.15), k = at(p.x + g.x * 0.95, p.z + g.y * 0.95); return { ...g, p: !p.up && !good(s, k) && Math.random() < 0.6 };
    },
    build(G) {
      fit(G.players.length); G.ground.material.color.set(0x174a8a); G.ground.position.y = -2.4; G.ground.material.roughness = 0.25;
      G.tiles = Array.from({ length: C * R }, (_, k) => { const m = G.mesh(MG.tileGeo ||= new THREE.BoxGeometry(T - 0.1, 0.5, T - 0.1), 0xe6f5ff, { roughness: 0.3 }), [x, z] = pos(k); m.position.set(x, -0.25, z); return m; }); G.fallen = G.tiles.map(() => 0);
      G.solid(b => { const r = seeded(9); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 14 + r() * 20; b.at(Math.cos(a) * d * 1.2, -2.5, Math.sin(a) * d - 4, r() * 6).add(GEO.crystal, 0xd8eefc, [0, 0.8, 0], [0.1, 0, 0.1], [1 + r(), 1.5 + r() * 2.5, 1 + r()]); } });
    },
    draw(G, s, dt) {
      s.g.forEach((v, k) => { const m = G.tiles[k], [x, z] = pos(k); if (v < 0) { G.fallen[k] += dt; m.position.y = -0.25 - G.fallen[k] ** 2 * 9; m.rotation.x = G.fallen[k]; m.visible = G.fallen[k] < 1; } else { const now = v > 0 && v < 2; m.position.set(x + (now ? Math.sin(s.t * 60 + k) * 0.05 : 0), now ? -0.35 : v === 8 ? -0.3 : -0.25, z); m.material.color.setHex(now ? 0xff8f9d : v === 8 ? 0x58a3de : v === 9 ? 0xa4d3f3 : (k + Math.floor(k / C)) % 2 ? 0xf2faff : 0xe3f2fd); } });
      s.p.forEach((p, i) => G.place(i, p, dt, { hide: p.y < -6 }));
    },
    camera: () => ({ x: 0, y: -0.4, z: 0, w: C * T + 3.1, d: R * T + 0.8, pitch: 0.95 }), score: (s, i) => (s.p[i].out ? 'raus' : 'dabei'), result: s => survived(s)
  });
})();
function pick2(list) { return list[Math.floor(Math.random() * list.length)]; }   // Zufall nur für den Host

// ==== Geschenke fangen ===================================================================================================
(() => {
  const W = 10, D = 4.8, END = 45;
  MiniGames.register({
    id: 'geschenke', name: 'Geschenke fangen', icon: '🎁', kind: 'action', short: 'Fang, was herunterfällt', ctl: { type: 'stick', btn: 'Sprinten', hint: 'Links laufen, rechts kurz sprinten.' },
    text: 'Der Weihnachtsmann verliert seine Geschenke. Jedes zählt einen Punkt, ein goldenes drei. Kohle kostet zwei Punkte und macht dich kurz schwindelig.',
    make: n => ({ t: 0, id: 0, nx: 0.4, x: 0, it: [], p: Array.from({ length: n }, (_, i) => MG.man((i - (n - 1) / 2) * Math.min(4, 17 / (n - 1)), 1.5, { sc: 0, cd: 0, da: 0, st: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; s.x = Math.sin(s.t * 0.75) * 9; if (s.t > s.nx && s.t < END - 1.5) { s.nx = s.t + Math.max(0.36, 0.95 - s.t * 0.014) * Math.min(1, 4 / s.p.length); const k = Math.random(); s.it.push({ id: s.id++, k: k < 0.13 ? 'g' : k < 0.36 ? 'c' : 'n', c: Math.floor(Math.random() * 4), a: 0, x0: s.x, tx: clamp(s.x + rnd(-4, 4), -W + 0.5, W - 0.5), tz: rnd(-D + 0.4, D - 0.4) }); }
      s.p.forEach((p, i) => { p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); p.st = Math.max(0, p.st - dt); if (I[i].p && !p.cd && !p.st) { p.cd = 1.8; p.da = 0.35; E.ev('dash', p, i); } MG.drive(p, p.st ? { x: 0, y: 0 } : I[i], p.da ? 13 : 6.2, 12, dt); MG.bounds(p, W, D); }); MG.apart(s.p, 1.2);
      s.it = s.it.filter(o => {
        o.a += dt; if (o.a > 1.35) { const d = s.p.map(p => (p.st ? 99 : Math.hypot(p.x - o.tx, p.z - o.tz))), i = d.indexOf(Math.min(...d)); if (d[i] < 1.15) { const p = s.p[i]; if (o.k === 'c') { p.sc = Math.max(0, p.sc - 2); p.st = 0.9; } else p.sc += o.k === 'g' ? 3 : 1; E.ev(o.k === 'c' ? 'coal' : o.k === 'g' ? 'gold' : 'gift', p, i); return false; } }
        return o.a < 3.6;
      });
      return s.t > END;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; let best = null, v = 0; for (const o of s.it) { if (o.k === 'c') continue; const d = Math.hypot(o.tx - p.x, o.tz - p.z), rival = Math.min(...s.p.map((q, k) => (k === i ? 99 : Math.hypot(o.tx - q.x, o.tz - q.z)))), w = (o.k === 'g' ? 2.4 : 1) / (1 + d) * (rival < d ? 0.3 : 1); if (w > v && d < (3.6 - o.a) * 6) { v = w; best = o; } }
      m.w ??= rnd(0.7, 0.92); let g = best ? MG.toward(p, best.tx, best.tz, 0.3) : MG.toward(p, s.x * 0.45 + (i - (s.p.length - 1) / 2) * Math.min(3.4, 15 / (s.p.length - 1)), i % 2 ? 2 : -2, 1.2); for (const o of s.it) if (o.k === 'c' && o.a > 0.9 && Math.hypot(o.tx - p.x, o.tz - p.z) < 1.9) { const a = MG.toward(p, o.tx, o.tz); g = { x: g.x * 0.3 - a.x + 0.2, y: g.y * 0.3 - a.y }; } return { x: g.x * m.w, y: g.y * m.w, p: !!best && best.k === 'g' && Math.random() < dt * 1.5 };
    },
    build(G) {
      G.woods(W, D); G.sleigh = makeSleigh(true); G.sleigh.scale.setScalar(0.8); G.scene.add(G.sleigh); const col = [0xd8203a, 0x159a5f, 0x2a7be0, 0x8747d6];
      const box = (c, r) => G.solid(b => b.add(GEO.box, c, [0, 0.45, 0], [0, 0, 0], [0.9, 0.9, 0.9]).add(GEO.box, r, [0, 0.46, 0], [0, 0, 0], [0.94, 0.92, 0.2]).add(GEO.box, r, [0, 0.46, 0], [0, 0, 0], [0.2, 0.92, 0.94]).add(GEO.ring, r, [-0.17, 1.02, 0], [0, 0, 0.5], [0.17, 0.13, 0.2]).add(GEO.ring, r, [0.17, 1.02, 0], [0, 0, -0.5], [0.17, 0.13, 0.2]), { keep: true });
      G.proto = { g: box(0xffc62e, 0xffffff), c: G.solid(b => { b.add(GEO.crystal, 0x2a2b3d, [0, 0.4, 0], [0.3, 0.2, 0], [0.55, 0.45, 0.5]).add(GEO.crystal, 0x3b3d55, [0.3, 0.3, 0.2], [0.8, 0.2, 0.4], [0.35, 0.35, 0.35]).add(GEO.crystal, 0x3b3d55, [-0.3, 0.3, 0.1], [0.1, 0.9, 0.4], [0.35, 0.32, 0.35]); }, { keep: true }) }; col.forEach((c, i) => { G.proto['n' + i] = box(c, i ? 0xffffff : 0xffd35c); }); G.items = new Map();
      G.markGeo = new THREE.RingGeometry(0.72, 0.95, 28).rotateX(-Math.PI / 2);
    },
    draw(G, s, dt) {
      const live = new Set(s.it.map(o => o.id)); for (const [id, m] of G.items) if (!live.has(id)) { G.scene.remove(m.box, m.mark); G.items.delete(id); }
      for (const o of s.it) { let m = G.items.get(o.id); if (!m) { m = { box: G.proto[o.k === 'n' ? 'n' + o.c : o.k].clone(), mark: new THREE.Mesh(G.markGeo, new THREE.MeshBasicMaterial({ color: o.k === 'c' ? 0x20233c : o.k === 'g' ? 0xffb400 : 0x2a7be0, transparent: true, opacity: 0.75 })) }; G.scene.add(m.box, m.mark); G.items.set(o.id, m); } const u = Math.min(1, o.a / 1.6); m.box.position.set(lerp(o.x0, o.tx, u), 8.2 * (1 - u * u), lerp(-7, o.tz, u)); m.box.rotation.y = o.id + (1 - u) * 6; m.box.rotation.x = (1 - u) * 4; m.box.visible = o.a < 3 || Math.sin(o.a * 30) > 0; m.mark.position.set(o.tx, 0.03, o.tz); m.mark.visible = u < 1; m.mark.scale.setScalar(1.6 - u * 0.6); }
      const v = Math.cos(s.t * 0.75); G.sleigh.position.set(s.x, 7.2 + Math.sin(s.t * 2) * 0.2, -7); G.sleigh.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2;
      s.p.forEach((p, i) => { G.place(i, p, dt, { lean: p.da ? 0.3 : 0 }); if (p.st) G.chars[i].body.rotation.y = s.t * 12; else G.chars[i].body.rotation.y = 0; });
    },
    camera: () => ({ x: 0, y: 3.6, z: -1.8, w: 24, d: 17, pitch: 0.5 }), score: (s, i) => s.p[i].sc, left: s => END - s.t, result: s => s.p.map(p => p.sc)
  });
})();

// ==== Lawinenflucht ============================================================================================================
(() => {
  const SAFE = 30, DUCK = 0.55, UP = 0.25;   // so lange holt die Lawine niemanden, höchste Dauer beim Ducken, Pause danach
  const maps = new Map(), course = seed => { if (maps.has(seed)) return maps.get(seed); const r = seeded(seed), list = []; let d = 26; for (let i = 0; i < 130; i++) { list.push({ d, k: r() < 0.55 ? 'l' : 'h' }); d += Math.max(12.5, 20 - i * 0.16) + r() * 6; } maps.clear(); maps.set(seed, list); return list; };
  MiniGames.register({
    id: 'lawine', name: 'Lawinen\u00adflucht', icon: '🏔️', kind: 'action', short: 'Lauf vor der Lawine weg', ctl: { type: 'run', hint: 'Rechts tippen: springen. Links tippen: ducken. Du kommst nach kurzer Zeit von selbst wieder hoch.' },
    text: 'Hinter euch rollt eine Lawine! Spring über Baumstämme und duck dich unter den Eiszapfen. Ducken hält nur kurz, also warte auf den richtigen Moment. Wer stolpert, fällt zurück. Nach 30 Sekunden wird die Lawine gefährlich: Wen sie dann erwischt, der ist raus.',
    make: n => ({ t: 0, d: 0, v: 9, av: -9.5, seed: Math.floor(Math.random() * 1e6), p: Array.from({ length: n }, (_, i) => ({ z: (i - (n - 1) / 2) * (n > 4 ? Math.min(1.9, 11.2 / (n - 1)) : 2.1), off: 0, y: 0, vy: 0, du: 0, dk: 0, up: 0, tap: 0, hh: 0, st: 0, oi: 0, out: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; s.v = 9 + Math.min(6, s.t * 0.1); s.d += s.v * dt; s.av += (0.06 + Math.max(0, s.t - 40) * 0.012) * dt; const list = course(s.seed);
      s.p.forEach((p, i) => {
        if (p.out) return; p.st = Math.max(0, p.st - dt);         // Jedes Ducken braucht einen neuen Tipp. Loslassen beendet es früher
        const h = I[i].h ? 1 : 0; p.up = Math.max(0, p.up - dt); p.tap = I[i].q || h && !p.hh ? 0.2 : Math.max(0, p.tap - dt); p.hh = h;
        if (p.du) { p.dk += dt; if (p.st || p.dk > DUCK || !h && p.dk > 0.25) { p.du = 0; p.up = UP; } } else if (p.tap && !p.up && !p.st) { p.du = 1; p.dk = p.tap = 0; }
        if (I[i].p && p.y <= 0 && !p.st) { p.vy = 8.2; p.y = 0.01; E.ev('jump', { x: p.off, z: p.z }, i); } if (p.y > 0) { p.y += p.vy * dt; p.vy -= (p.du ? 46 : 23) * dt; if (p.y <= 0) p.y = 0; } p.off = Math.min(2.5, p.off + 0.22 * dt);
        while (list[p.oi] && list[p.oi].d < s.d + p.off - 0.55) p.oi++; const o = list[p.oi]; if (o && Math.abs(o.d - s.d - p.off) < 0.5 && (o.k === 'l' ? p.y < 0.55 : !p.du || p.y > 0.4)) { p.oi++; p.off -= 2.7; p.st = 0.45; E.ev('crash', { x: p.off, y: 0, z: p.z }, i); }
        if (s.t < SAFE) p.off = Math.max(p.off, s.av + 1.4); if (p.off < s.av + 1) { p.out = s.t; E.ev('out', { x: p.off, y: 0, z: p.z }, i); }
      });
      return MG.alive(s).length < 2 || s.t > 90;
    },
    ahead(s, dt) { s.d += s.v * dt; },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i], o = course(s.seed)[p.oi]; if (p.out || !o) return {}; m.skill ??= rnd(0.8, 0.9); if (m.o !== p.oi) { m.o = p.oi; m.ok = Math.random() < m.skill - Math.max(0, s.t - 25) * 0.004; m.when = rnd(0.16, 0.24); }
      const wait = (o.d - s.d - p.off) / s.v; return { p: o.k === 'l' && m.ok && wait < m.when && wait > 0 && p.y <= 0, h: o.k === 'h' && m.ok && wait < m.when + 0.12 };
    },
    build(G) {
      const r = seeded(3), many = G.many = G.players.length > 4; G.back = Array.from({ length: 26 }, (_, i) => { const g = new THREE.Group(); g.x0 = i * 4 + r() * 2; g.position.z = (many ? -9 : -7) - r() * 13; const s = 1.4 + r() * 1.1; g.add(G.solid(b => MiniStage.tree(b, 0, 0, s), { keep: true })); G.scene.add(g); return g; });
      G.logs = [0, 1, 2, 3, 4].map(() => G.solid(b => { b.add(GEO.cyl, 0x7a5236, [0, 0.34, 0], [Math.PI / 2, 0, 0], [0.34, 9.4, 0.34]).add(GEO.box, 0xffffff, [0, 0.66, 0], [0, 0, 0], [0.36, 0.1, 8.6]); for (const k of [-1, 1]) b.add(GEO.cyl, 0xe0bd8c, [0, 0.34, k * 4.72], [Math.PI / 2, 0, 0], [0.28, 0.05, 0.28]); }));
      G.bars = [0, 1, 2, 3, 4].map(() => G.solid(b => { for (const k of [-1, 1]) b.add(GEO.cyl, 0x8a5a3c, [0, 1.8, k * 4.9], [0, 0, 0], [0.16, 3.6, 0.16]); b.add(GEO.cyl, 0x8a5a3c, [0, 3.3, 0], [Math.PI / 2, 0, 0], [0.14, 10, 0.14]); for (let i = 0; i < 17; i++) b.add(GEO.cone, i % 2 ? 0x9fdcff : 0xd9f2ff, [0, 2.45 - i % 3 * 0.08, -4.5 + i * 0.56], [Math.PI, 0, 0], [0.24, 1.7, 0.24]); }));
      if (many) for (const m of [...G.logs, ...G.bars]) m.scale.z = 1.28;
      G.cloud = new THREE.InstancedMesh(GEO.ballLow, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8fa4d8, emissiveIntensity: 0.25 }), 150); G.cloud.castShadow = true; G.cloud.frustumCulled = false; G.scene.add(G.cloud); G.seeds = Array.from({ length: 150 }, () => [r(), r(), r(), r()]); G.dummy = new THREE.Object3D();
    },
    draw(G, s, dt) {
      const list = course(s.seed); for (const g of G.back) g.position.x = ((g.x0 - s.d) % 104 + 104) % 104 - 38; const near = k => list.filter(o => o.k === k && o.d > s.d - 16 && o.d < s.d + 34).slice(0, 5);
      for (const [k, pool] of [['l', G.logs], ['h', G.bars]]) { const n = near(k); pool.forEach((m, i) => { m.visible = !!n[i]; if (n[i]) m.position.x = n[i].d - s.d; }); }
      G.seeds.forEach(([a, b, c, e], i) => { const u = (a + G.time * (0.8 + e * 0.7)) % 1, size = 0.7 + c * 1.5, h = Math.sin(u * Math.PI); G.dummy.position.set(s.av - 9 * b - 0.8 + u * 1.6 * (1 - b) - (1 - h) * 0.5, h * (2.4 + b * 3.6) + size * 0.2, (c * 2 - 1) * (G.many ? 7.6 : 6.5) + Math.sin(i) * 0.8); G.dummy.scale.setScalar(size * (0.55 + h * 0.5)); G.dummy.updateMatrix(); G.cloud.setMatrixAt(i, G.dummy.matrix); }); G.cloud.instanceMatrix.needsUpdate = true;
      s.p.forEach((p, i) => { G.walkOff = s.d; G.place(i, { x: p.off, y: p.y, z: p.z, r: Math.PI / 2 }, dt, { hide: !!p.out, flat: p.du ? 0.52 : 1, still: true, lean: p.st ? 0.9 : 0.1 }); if (p.y < 0.05 && !p.st) G.chars[i].body.position.y = Math.abs(Math.sin(s.d * 0.75 + i)) * 0.3; });
      if (Math.random() < dt * 20) G.fx.add({ p: new THREE.Vector3(s.av + rnd(-1, 1), rnd(0.2, 3), rnd(-5, 5)), v: new THREE.Vector3(rnd(1, 4), rnd(1, 4), 0), size: 0.25, life: 0.8 });
    },
    camera: G => ({ x: 0.5, y: 1.6, z: 0, w: 23, d: G.many ? 14 : 11.5, pitch: G.many ? 0.5 : 0.42 }), score: (s, i) => (s.p[i].out ? 'raus' : 'läuft'), result: s => survived(s, p => p.off)
  });
})();

// ==== Team: Schneemann bauen ======================================================================================================
(() => {
  const W = 11, D = 5.8, END = 75, base = t => ({ x: t ? 9 : -9, z: 0 }), ballAt = p => ({ x: p.x + Math.sin(p.r) * (0.55 + p.g * 0.95), z: p.z + Math.cos(p.r) * (0.55 + p.g * 0.95) });
  MiniGames.register({
    id: 'schneemann', name: 'Schneemann bauen', icon: '⛄', kind: 'team', needs: [2, 4, 6, 8], needsText: 'nur mit gerader Anzahl', short: 'Team gegen Team', ctl: { type: 'stick', btn: 'Rempeln', hint: 'Links rollen, rechts rempeln. Gerempelte verlieren einen Teil ihrer Kugel.' },
    text: 'Lauf herum und roll eine Schneekugel, bis sie leuchtet. Bring sie zu eurem Kreis. Drei Kugeln ergeben einen Schneemann. Das schnellere Team gewinnt.',
    make(n) { const ids = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5), tm = []; ids.forEach((id, k) => { tm[id] = k % 2; }); return { t: 0, tm, goal: n > 6 ? 15 : n > 4 ? 12 : n > 2 ? 9 : 6, pt: [0, 0], p: tm.map((t, i) => MG.man(base(t).x * 0.6, n > 4 ? (tm.slice(0, i).filter(v => v === t).length - (n / 2 - 1) / 2) * 3 : tm.slice(0, i).includes(t) ? 2.5 : -2.5, { g: 0, cd: 0, da: 0, st: 0, r: t ? -Math.PI / 2 : Math.PI / 2 })) }; },
    team: s => s.tm,
    step(s, dt, I, E) {
      s.t += dt;
      s.p.forEach((p, i) => {
        p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); p.st = Math.max(0, p.st - dt); if (I[i].p && !p.cd && !p.st) { p.cd = 1.6; p.da = 0.3; E.ev('dash', p, i); } const x = p.x, z = p.z; MG.drive(p, p.st ? { x: 0, y: 0 } : I[i], (p.da ? 13 : 6.2) * (1 - p.g * 0.3), 9, dt); MG.bounds(p, W, D);
        const had = p.g; p.g = Math.min(1, p.g + Math.hypot(p.x - x, p.z - z) * 0.05); if (had < 1 && p.g === 1) E.ev('tick', p, i); const b = base(s.tm[i]); if (p.g === 1 && Math.hypot(ballAt(p).x - b.x, ballAt(p).z - b.z) < 2.4) { p.g = 0; s.pt[s.tm[i]]++; E.ev('part', { x: b.x, y: 0.5, z: b.z }, i); }
        if (p.da) s.p.forEach((q, k) => { if (s.tm[k] !== s.tm[i] && !q.st && MG.dist(p, q) < 1.6) { q.g *= 0.35; q.st = 0.6; q.vx = Math.sin(p.r) * 7; q.vz = Math.cos(p.r) * 7; p.da = 0; E.ev('ram', q, k); } });
      });
      MG.apart(s.p, 1.3); return s.pt.some(v => v >= s.goal) || s.t > END;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i], b = base(s.tm[i]); m.w ??= rnd(0.72, 0.9); let g; if (p.g >= 1) g = MG.toward(p, b.x, b.z, 0.1); else { if (!m.to || Math.hypot(m.to[0] - p.x, m.to[1] - p.z) < 1 || (m.t -= dt) < 0) { m.t = 2.5; const near = p.g > 0.55; m.to = [clamp((near ? b.x * 0.55 : 0) + rnd(-6, 6), -W + 1, W - 1), rnd(-D + 0.8, D - 0.8)]; } g = MG.toward(p, ...m.to); }
      const foe = s.p.find((q, k) => s.tm[k] !== s.tm[i] && q.g > 0.5 && MG.dist(p, q) < 2.6); if (foe && Math.random() < dt * 1.2) return { ...MG.toward(p, foe.x, foe.z), p: true }; return { x: g.x * m.w, y: g.y * m.w };
    },
    build(G, s) {
      G.woods(W + 1.5, D); G.rolls = G.players.map((p, i) => { const m = G.mesh(GEO.ball, 0xffffff, { emissive: TEAM_COLORS[s.tm[i]], emissiveIntensity: 0 }); G.rings[i].material.color.set(TEAM_COLORS[s.tm[i]]); return m; }); G.men = [[], []];
      for (const t of [0, 1]) { const b = base(t), r = G.mesh(new THREE.TorusGeometry(2, 0.14, 8, 40).rotateX(Math.PI / 2), TEAM_COLORS[t]); r.position.set(b.x, 0.05, b.z); const disc = G.mesh(new THREE.CircleGeometry(1.9, 32).rotateX(-Math.PI / 2), TEAM_COLORS[t], { transparent: true, opacity: 0.28 }); disc.castShadow = false; disc.position.set(b.x, 0.02, b.z);
        for (let k = 0; k < s.goal; k++) { const c = k % 3, size = [0.95, 0.7, 0.5][c], m = c < 2 ? G.mesh(GEO.ball, 0xffffff) : G.solid(q => { q.add(GEO.ball, 0xffffff, [0, 0, 0], [0, 0, 0], 1).add(GEO.cone, 0xff8a2b, [0, 0, 1.2], [Math.PI / 2, 0, 0], [0.2, 1, 0.2]).add(GEO.cyl, 0x272b4a, [0, 0.8, 0], [0, 0, 0], [1.15, 0.14, 1.15]).add(GEO.cyl, 0x272b4a, [0, 1.35, 0], [0, 0, 0], [0.75, 1.1, 0.75]).add(GEO.cyl, TEAM_COLORS[t], [0, 1, 0], [0, 0, 0], [0.79, 0.3, 0.79]); for (const e of [-1, 1]) q.add(GEO.ball, 0x20233c, [e * 0.35, 0.3, 0.85], [0, 0, 0], 0.13); }); m.scale.setScalar(size); m.position.set((t ? 1 : -1) * 12.4, [0.75, 1.95, 2.95][c], (Math.floor(k / 3) - (s.goal / 3 - 1) / 2) * Math.min(2.9, 11 / (s.goal / 3))); m.visible = false; G.men[t].push(m); } }
    },
    draw(G, s, dt) { s.p.forEach((p, i) => { G.place(i, p, dt, { lean: p.st ? -0.4 : 0.12 }); const m = G.rolls[i], b = ballAt(p), r = 0.12 + p.g * 0.85; m.visible = p.g > 0.02; m.scale.setScalar(r); m.position.set(b.x, r * 0.95, b.z); m.rotation.x = G.walk[i] * 1.2; m.material.emissiveIntensity = p.g >= 1 ? 0.35 + Math.sin(s.t * 9) * 0.2 : 0; }); for (const t of [0, 1]) G.men[t].forEach((m, k) => { m.visible = k < s.pt[t]; }); },
    camera: () => ({ x: 0, y: 0.8, z: 0, w: 29, d: 14.5, pitch: 0.85 }), score: (s, i) => `${s.pt[s.tm[i]]}/${s.goal}`, left: s => END - s.t, result: s => ({ win: s.pt[0] === s.pt[1] ? -1 : s.pt[0] > s.pt[1] ? 0 : 1 })
  });
})();

// ==== Team: Riesenschneeball, einer gegen alle ========================================================================================
(() => {
  const R = 9.6, B = 1.75, END = 30;
  MiniGames.register({
    id: 'riese', name: 'Riesen\u00adschneeball', icon: '⚪', kind: 'team', solo: true, needs: [3, 4, 5, 6, 7, 8], needsText: 'erst ab drei Figuren', short: '1 gegen alle', ctl: { type: 'stick', btn: (s, i) => (i === s.solo ? 'Schwung' : 'Ausweichen'), hint: (s, me) => (me.length === 1 ? (me[0] === s.solo ? 'Du bist die Kugel! Links rollen, rechts Schwung holen.' : 'Links laufen, rechts zur Seite springen.') : 'Links bewegen, rechts Schwung holen oder ausweichen.') },
    text: `Eine Figur rollt auf einer riesigen Schneekugel und will alle anderen platt machen. Steht nach ${END} Sekunden noch jemand, gewinnen die Gejagten.`,
    make(n) { const solo = Math.floor(Math.random() * n); let k = 0; return { t: 0, solo, tm: Array.from({ length: n }, (_, i) => (i === solo ? 0 : 1)), p: Array.from({ length: n }, (_, i) => { if (i === solo) return MG.man(0, -5.5, { cd: 0, da: 0 }); const a = n > 4 ? Math.PI * (k++ / (n - 2) * 1.1 - 0.05) : Math.PI * (0.2 + 0.3 * k++), d = n > 4 ? 6.8 : 6; return MG.man(Math.cos(a) * d, Math.sin(a) * d, { cd: 0, da: 0, r: Math.PI }); }) }; },
    team: s => s.tm,
    step(s, dt, I, E) {
      s.t += dt; const big = s.p[s.solo];
      s.p.forEach((p, i) => {
        if (p.out) return; p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); const a = I[i], far = i === s.solo ? R - B + 0.6 : R - 0.4;
        if (i === s.solo) { const l = Math.max(1, Math.hypot(a.x, a.y)); const pw = [7.6, 9.5, 9.3, 9.5, 9.3, 9.2][s.p.length - 3]; p.vx += a.x / l * pw * dt; p.vz += a.y / l * pw * dt; const f = Math.exp(-1.25 * dt); p.vx *= f; p.vz *= f; if (Math.hypot(a.x, a.y) > 0.15) p.r = Math.atan2(a.x, a.y); if (a.p && !p.cd) { p.cd = 2.6; p.vx += Math.sin(p.r) * 6; p.vz += Math.cos(p.r) * 6; E.ev('dash', p, i); } p.x += p.vx * dt; p.z += p.vz * dt; }
        else { if (a.p && !p.cd) { p.cd = 2; p.da = 0.22; E.ev('jump', p, i); } MG.drive(p, p.da ? { x: Math.sin(p.r), y: Math.cos(p.r) } : a, p.da ? 14 : 5.8, p.da ? 30 : 12, dt); }
        const d = Math.hypot(p.x, p.z); if (d > far) { const nx = p.x / d, nz = p.z / d, v = p.vx * nx + p.vz * nz; p.x = nx * far; p.z = nz * far; if (v > 0) { const e = i === s.solo ? 1.5 : 1; p.vx -= nx * v * e; p.vz -= nz * v * e; } }
        if (i !== s.solo && MG.dist(p, big) < B + 0.25) { p.out = s.t; E.ev('out', p, i); E.ev('hit', p, i); }
      });
      MG.apart(s.p.filter((p, i) => i !== s.solo && !p.out), 1.1); return s.t > END || !s.p.some((p, i) => i !== s.solo && !p.out);
    },
    bot(s, i, E, dt) {
      const p = s.p[i], big = s.p[s.solo], m = E.mem[i]; if (p.out) return {};
      if (i === s.solo) { const prey = MG.nearest(p, s.p.filter((q, k) => k !== i && !q.out)); if (!prey) return {}; const d = MG.dist(p, prey), t = clamp(d / 9, 0, 0.7); return { ...MG.toward(p, prey.x + prey.vx * t - p.vx * 0.25, prey.z + prey.vz * t - p.vz * 0.25), p: d < 5 && Math.random() < dt * 1.6 }; }
      if (!((m.t -= dt) > 0)) {   // aus 16 Richtungen die wählen, bei der die Kugel in der nächsten Sekunde am weitesten weg bleibt
        m.t = rnd(0.12, 0.3); let best = -1e9; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a); let v = 0, low = 99; for (const t of [0.25, 0.5, 0.8, 1.1]) { const x = p.x + ux * 5.6 * t, z = p.z + uz * 5.6 * t; low = Math.min(low, Math.hypot(x - big.x - big.vx * t, z - big.z - big.vz * t)); v -= Math.max(0, Math.hypot(x, z) - R + 1.6) * 0.8; } v += Math.min(low, 6) * 2 + (ux * m.x + uz * m.y || 0) * 0.5 + rnd(0, 0.8); if (v > best) { best = v; m.gx = ux; m.gy = uz; } } m.x = m.gx; m.y = m.gy;
      }
      return { x: m.x, y: m.y, p: MG.dist(p, big) < 3.3 && Math.random() < dt * 4 };
    },
    build(G, s) {
      G.woods(R + 2, R, 40); G.big = G.mesh(GEO.ball, 0xffffff); G.big.scale.setScalar(B); G.solid(b => { for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; b.add(GEO.ball, i % 2 ? 0xffffff : 0xdce8ff, [Math.cos(a) * (R + 0.8), 0.15, Math.sin(a) * (R + 0.8)], [0, 0, 0], [0.75, 0.6, 0.75]); } }); const spots = G.solid(b => { const r = seeded(4); for (let i = 0; i < 34; i++) { const u = r() * 2 - 1, a = r() * 6.28, k = Math.sqrt(1 - u * u); b.add(GEO.ball, 0xc9dbf7, [Math.cos(a) * k * 0.95, u * 0.95, Math.sin(a) * k * 0.95], [0, 0, 0], 0.09 + r() * 0.05); } }, { keep: true }); G.big.add(spots); G.lastBig = null; G.axis = new THREE.Vector3();
    },
    draw(G, s, dt) {
      const q = s.p[s.solo], l = G.lastBig || q; G.axis.set(q.z - l.z, 0, -(q.x - l.x)); const way = G.axis.length(); if (way > 0.0001) G.big.rotateOnWorldAxis(G.axis.normalize(), way / B); G.lastBig = { x: q.x, z: q.z }; G.big.position.set(q.x, B * 0.97, q.z);
      s.p.forEach((p, i) => { if (i === s.solo) { G.place(i, { x: p.x, y: B * 1.92, z: p.z, r: p.r }, dt, { still: true, noRing: true }); G.chars[i].body.position.y = Math.abs(Math.sin(G.walk[i] * 2)) * 0.25; } else G.place(i, p, dt, { flat: p.out ? 0.09 : 1, still: !!p.out }); });
    },
    camera: () => ({ x: 0, y: 0.8, z: 0, w: 23, d: 18, pitch: 0.95 }), score: (s, i) => (i === s.solo ? 'Kugel' : s.p[i].out ? 'platt' : 'läuft'), left: s => END - s.t, result: s => ({ win: s.p.some((p, i) => i !== s.solo && !p.out) ? 1 : 0 })
  });
})();

// ==== Geschenkeklau ====================================================================================================
(() => {
  const W = 12, D = 8.9, END = 60, R = 2.1, HOME = { 2: [[-9.4, 0], [9.4, 0]], 3: [[-9.4, -5.2], [9.4, -5.2], [0, 6.3]], 4: [[-9.4, -6.3], [9.4, -6.3], [-9.4, 6.3], [9.4, 6.3]],
    5: [[0, -6.9], [-10, -3.2], [10, -3.2], [-6.2, 6.7], [6.2, 6.7]], 6: [[-10, -6.8], [0, -6.8], [10, -6.8], [-10, 6.6], [0, 6.6], [10, 6.6]], 7: [[-10, -6.8], [0, -6.8], [10, -6.8], [-10, 0.6], [10, 0.6], [-5, 6.9], [5, 6.9]], 8: [[-10, -6.9], [0, -6.9], [10, -6.9], [-10, 0], [10, 0], [-10, 6.9], [0, 6.9], [10, 6.9]] };
  // Ab fünf Figuren ist das Spielfeld 1,3-mal so groß. Gezeichnet wird es in der alten Größe mit kleineren Figuren, so passt die Kulisse weiter dazu
  const big = n => (n > 4 ? 1.3 : 1);
  // Hindernisse je Spielerzahl: [Art, x, z, Winkel (0 = längs zur Kamera), halbe Länge, Radius]. Wer höher als LOW springt, kommt darüber. Aussehen: mg_lichtung.js
  const LOW = 0.55, THINGS = {
    2: [['rock', 0, 0, 0.12, 1.7, 0.52], ['log', 0.2, -6, 0.25, 1.4, 0.42], ['log', -0.2, 6, 0.25, 1.4, 0.42], ['log', -4.8, -3.6, 1.35, 1.4, 0.42], ['log', 4.8, 3.6, 1.35, 1.4, 0.42], ['stump', 4.6, -4.8, 0.4, 0, 0.5], ['stump', -4.6, 4.8, 2, 0, 0.5], ['rock', 9, -6.6, 0, 0, 0.6], ['rock', -9, 6.6, 1, 0, 0.6]],
    3: [['log', 0, -5.6, 0.18, 1.5, 0.42], ['rock', 0, 0, 1.45, 1.4, 0.52], ['log', -6, 2.2, 1.3, 1.4, 0.42], ['log', 6, 2.2, -1.3, 1.4, 0.42], ['stump', -4.8, -7, 0.4, 0, 0.5], ['stump', 4.8, -7, 2, 0, 0.5], ['rock', -9.6, 6.4, 0, 0, 0.6], ['rock', 9.6, 6.4, 1, 0, 0.6]],
    4: [['log', 0, -5.7, 0.2, 1.5, 0.42], ['log', 0, 5.7, -0.2, 1.5, 0.42], ['log', -8.5, 0, 1.42, 1.4, 0.42], ['log', 8.5, 0, -1.42, 1.4, 0.42], ['rock', -3.4, 0, -0.2, 1.2, 0.52], ['rock', 3.4, 0, 0.2, 1.2, 0.52], ['stump', 4.4, -4.3, 0.4, 0, 0.5], ['stump', -4.4, 4.3, 2, 0, 0.5], ['rock', -4.4, -4.3, 0, 0, 0.55], ['rock', 4.4, 4.3, 1, 0, 0.55]]
  };
  const MANY = [['rock', 0, 0, 1.45, 1.9, 0.52], ['log', -5, -6.4, 0.3, 1.4, 0.42], ['log', 5, 6.4, 0.3, 1.4, 0.42], ['stump', 5, -7, 0.4, 0, 0.5], ['stump', -5, 7, 2, 0, 0.5], ['log', -4.9, -2.4, -0.9, 1.5, 0.42], ['log', 4.9, 2.4, -0.9, 1.5, 0.42], ['rock', 4.9, -2.6, 0.5, 1.1, 0.52], ['rock', -4.9, 2.6, 0.5, 1.1, 0.52], ['stump', 0, -3.4, 1, 0, 0.5], ['stump', 0, 3.4, 3, 0, 0.5], ['rock', -10.6, -3.5, 0, 0, 0.55], ['rock', 10.6, 3.5, 1, 0, 0.55]];
  for (const n of [5, 6, 7, 8]) { const k = big(n); HOME[n] = HOME[n].map(([x, z]) => [x * k, z * k]); THINGS[n] = MANY.map(([a, x, z, ...o]) => [a, x * k, z * k, ...o]).filter(o => HOME[n].every(h => Math.hypot(h[0] - o[1], h[1] - o[2]) > R + 1.4 + o[4])); }
  // Abstand zur Mittellinie eines Hindernisses: [Abstand, Richtung x, Richtung z]
  const gap = ([, x, z, a, l], ox, oz) => { const ux = Math.sin(a), uz = Math.cos(a), t = clamp((ox - x) * ux + (oz - z) * uz, -l, l), dx = ox - x - ux * t, dz = oz - z - uz * t, d = Math.hypot(dx, dz); return d > 1e-4 ? [d, dx / d, dz / d] : [0, uz, -ux]; };
  const free = (s, o, r) => { for (const q of THINGS[s.p.length]) { const [d, nx, nz] = gap(q, o.x, o.z), m = q[5] + r - d; if (m > 0) { o.x += nx * m; o.z += nz * m; } } };
  const SLOT = [[-0.65, 0], [0.65, 0], [0, -1.05], [0, 1.05], [-1.2, -0.95], [1.2, -0.95], [-1.2, 0.95], [1.2, 0.95]], home = (s, i) => HOME[s.p.length][i], own = (s, i) => s.g.filter(g => g.o === i).length;
  const inside = (s, p, i) => Math.hypot(p.x - home(s, i)[0], p.z - home(s, i)[1]) < R;
  const store = (s, g, i) => { const [x, z] = home(s, i), k = [...SLOT.keys()].find(k => !s.g.some(o => o.o === i && o.k === k)) ?? 0; Object.assign(g, { o: i, c: -1, k, x: x + SLOT[k][0], z: z + SLOT[k][1] }); };
  MiniGames.register({
    id: 'raub', name: 'Geschenke\u00adklau', icon: '🥷', kind: 'action', short: 'Klau dir die Geschenke der anderen', ctl: { type: 'stick', btn: 'Rempeln', jump: 'Springen', hint: 'Links laufen, rechts springen und rempeln. Aufheben und Ablegen geht von selbst.' },
    text: 'Jeder hat einen Bereich mit zwei Geschenken. Lauf zu den anderen, schnapp dir eins und bring es in deinen Bereich. Wer etwas trägt, ist langsamer und kann nicht rempeln. Rempelst du ihn, lässt er es fallen. Über Baumstämme, Felsen und Baumstümpfe kannst du springen, auch mit Geschenk, und so auch einem Rempler ausweichen. Nach 60 Sekunden zählt nur, was in deinem Bereich liegt.',
    make(n) { const s = { t: 0, g: [], p: HOME[n].map(([x, z]) => MG.man(x * 0.72, z * 0.6, { cd: 0, da: 0, st: 0, c: -1, vy: 0, r: Math.atan2(-x, -z) })) }; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const g = { id: i * 2 + k, h: i, cd: 0 }; s.g.push(g); store(s, g, i); } return s; },
    step(s, dt, I, E) {
      s.t += dt;
      s.p.forEach((p, i) => {
        p.cd = Math.max(0, p.cd - dt); p.da = Math.max(0, p.da - dt); p.st = Math.max(0, p.st - dt); if (I[i].p && !p.cd && !p.st && p.c < 0) { p.cd = 1.3; p.da = 0.3; E.ev('dash', p, i); }
        if (I[i].q && p.y <= 0 && !p.st) { p.vy = 8.2; p.y = 0.01; E.ev('jump', p, i); } if (p.y > 0) { p.y += p.vy * dt; p.vy -= 23 * dt; if (p.y <= 0) p.y = p.vy = 0; }
        if (p.da) { p.x += Math.sin(p.r) * 12.5 * dt; p.z += Math.cos(p.r) * 12.5 * dt; } else MG.drive(p, p.st ? { x: 0, y: 0 } : I[i], p.c >= 0 ? 4.7 : 6.3, 11, dt); MG.bounds(p, W * big(s.p.length), D * big(s.p.length));
      });
      s.p.forEach((p, i) => { if (p.da) s.p.forEach((q, k) => { if (k === i || q.st || MG.dist(p, q) > 1.5 || Math.abs(p.y - q.y) > 0.8) return; q.st = 0.8; p.da = 0; E.ev('ram', q, k); const g = q.c >= 0 && s.g.find(o => o.id === q.c); if (g) { q.c = -1; Object.assign(g, { c: -1, o: -1, x: q.x, z: q.z, cd: 0.45 }); free(s, g, 0.5); } }); }); MG.apart(s.p, 1.2);
      s.p.forEach(p => { if (p.y < LOW) free(s, p, 0.5); });
      for (const g of s.g) {
        g.cd = Math.max(0, g.cd - dt); if (g.c >= 0) { const p = s.p[g.c]; g.x = p.x; g.z = p.z; if (inside(s, p, g.c)) { const i = g.c; p.c = -1; store(s, g, i); E.ev('gift', p, i); } continue; }
        if (g.cd) continue; let best = -1, d = 1.05; s.p.forEach((p, i) => { const e = MG.dist(p, g); if (p.c < 0 && !p.st && !p.da && g.o !== i && e < d) { d = e; best = i; } }); if (best >= 0) { g.c = best; g.o = -1; s.p[best].c = g.id; E.ev('grab', g, best); }
      }
      return s.t >= END;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i], [hx, hz] = home(s, i); m.w ??= rnd(0.78, 0.95); let g, hit = false;
      if (p.c >= 0) g = MG.toward(p, hx, hz, 0.1);
      else {
        const thief = s.p.find((q, k) => k !== i && q.c >= 0 && MG.dist(p, q) < (s.g.find(o => o.id === q.c).h === i ? 6 : 3)); m.t = (m.t || 0) - dt;
        if (thief && m.brave) { g = MG.toward(p, thief.x, thief.z); hit = MG.dist(p, thief) < 2.6 && Math.random() < dt * 5; }
        const t = s.g.find(o => o.id === m.g); if (!t || t.c >= 0 || t.o === i || m.t <= 0) { m.t = rnd(2, 4); m.brave = Math.random() < 0.6; let v = -1; for (const o of s.g) { if (o.c >= 0 || o.o === i) continue; const w = (o.o < 0 ? 2 : 0.6 + own(s, o.o) * 0.35) / (3 + MG.dist(p, o)) * rnd(0.6, 1.4); if (w > v) { v = w; m.g = o.id; } } if (v < 0) m.g = -1; }
        const o = s.g.find(o => o.id === m.g); g ||= o ? MG.toward(p, o.x, o.z, 0.1) : MG.toward(p, hx, hz, 1);
      }
      // Kommt jemand entgegen, nach rechts ausweichen
      if (!hit && s.p.some((q, k) => { const d = MG.dist(p, q); return k !== i && d < 2.2 && ((q.x - p.x) * g.x + (q.z - p.z) * g.y) > d * 0.6; })) g = { x: g.x * 0.5 - g.y * 0.85, y: g.y * 0.5 + g.x * 0.85 };
      // Vor einem Hindernis springen, mal früher, mal später
      const ahead = p.y <= 0 && (g.x || g.y) && THINGS[s.p.length].some(q => gap(q, p.x + g.x * 1.1, p.z + g.y * 1.1)[0] < q[5] + 0.3);
      return { x: g.x * m.w, y: g.y * m.w, p: hit, q: ahead && Math.random() < dt * 9 };
    },
    build(G, s) {
      const n = G.players.length; Lichtung.build(G, HOME[n], THINGS[n], R, G.unit = 1 / big(n));
      G.gifts = s.g.map(g => { const c = G.players[g.h].color, r = 0xffffff; return G.solid(b => b.add(GEO.box, c, [0, 0.45, 0], [0, 0, 0], [0.9, 0.9, 0.9]).add(GEO.box, r, [0, 0.46, 0], [0, 0, 0], [0.94, 0.92, 0.2]).add(GEO.box, r, [0, 0.46, 0], [0, 0, 0], [0.2, 0.92, 0.94]).add(GEO.ring, 0xffc62e, [-0.17, 1.02, 0], [0, 0, 0.5], [0.17, 0.13, 0.2]).add(GEO.ring, 0xffc62e, [0.17, 1.02, 0], [0, 0, -0.5], [0.17, 0.13, 0.2])); });
    },
    draw(G, s, dt) {
      const e = G.unit; Lichtung.draw(G); s.p.forEach((p, i) => { G.place(i, p, dt, { unit: e, lean: p.da ? 0.4 : 0, up: p.c >= 0 ? 1.1 : 0 }); G.chars[i].body.rotation.y = p.st ? G.time * 14 : 0; });
      s.g.forEach((g, k) => { const m = G.gifts[k], p = g.c >= 0 && s.p[g.c]; if (p) m.position.set(p.x, 2.45 + p.y + Math.sin(G.time * 9) * 0.06, p.z); else m.position.set(g.x, g.o < 0 ? 0.12 + Math.abs(Math.sin(G.time * 4)) * 0.25 : 0.05, g.z); m.position.multiplyScalar(e); m.scale.setScalar((p ? 0.85 : 1) * e); m.rotation.y = p ? p.r : g.id * 0.7; });
    },
    onEvent(G, type, i) { if (type === 'grab') { Sound.play(G.players[i].local ? 'hop' : 'tap'); return true; } },
    camera: () => ({ x: 0, y: 0, z: 0.4, w: 25.9, d: 21.3, pitch: 0.92 }), score: (s, i) => `${own(s, i)} 🎁`, left: s => END - s.t, result: s => s.p.map((p, i) => own(s, i))
  });
})();

// ==== Eis-Pong ===============================================================================================================
(() => {
  // Quadratisches Feld, jede Figur hütet eine Seite. Leere Seiten sind Banden. n = Richtung nach außen
  // Ab fünf Figuren ist das Feld größer und jede Seite in zwei Hälften geteilt: [Seite, Hälfte], -1 = links oder oben, 1 = rechts oder unten, 0 = ganze Seite
  const C = 1.5, LEN = 1.4, BR = 0.42, END = 75, SIDE = [[0, 1], [0, -1], [-1, 0], [1, 0]], ALL = [[0, -1], [1, 1], [0, 1], [1, -1], [2, -1], [3, 1], [2, 1], [3, -1]], USE = { 2: [[0, 0], [1, 0]], 3: [[0, 0], [2, 0], [3, 0]], 4: [[0, 0], [1, 0], [2, 0], [3, 0]] };
  let S, LINE, IN; const fit = n => { S = n > 4 ? 9.6 : 7; LINE = S - 0.7; IN = n > 4 ? [0.6, 7, 15, 25, 36] : [0.6, 14, 28]; };
  const use = n => USE[n] || ALL.slice(0, n), zone = p => [p.hf > 0 ? 0 : C - S, p.hf < 0 ? 0 : S - C], mine = (p, sd, a) => p.sd === sd && (!p.hf || p.hf * a >= 0), bar = n => (n > 4 ? 1.25 : 1.4);
  const out = (sd, o) => o.x * SIDE[sd][0] + o.z * SIDE[sd][1], along = (sd, o) => (SIDE[sd][0] ? o.z : o.x);
  const speed = b => Math.hypot(b.vx, b.vz), put = p => { const [x, z] = SIDE[p.sd]; p.x = x ? x * (LINE + 1.05) : p.q; p.z = z ? z * (LINE + 1.05) : p.q; };
  const serve = (s, b) => { const [x, z] = SIDE[s.p[Math.floor(Math.random() * s.p.length)].sd], a = Math.atan2(x, z) + rnd(-0.5, 0.5), v = S - 1; Object.assign(b, { x: 0, z: 0, vx: Math.sin(a) * v, vz: Math.cos(a) * v, l: -1, w: 1.1 }); };
  const steady = (b, v) => { const k = v / (speed(b) || 1); b.vx *= k; b.vz *= k; };
  MiniGames.register({
    id: 'pong', name: 'Eis-Pong', icon: '🏒', kind: 'action', short: 'Halte deine Seite dicht', ctl: { type: 'stick', hint: 'Bewege deine Figur an ihrer Seite entlang. Oben und unten: links und rechts. An den Seiten: hoch und runter.' },
    text: 'Jeder bewacht eine Seite vom Eisfeld. Schlag die Pucks bei den anderen rein: Ein Treffer bringt einen Punkt, ein Puck auf deiner Seite kostet einen. Nach und nach kommen mehr Pucks ins Spiel. Ab fünf Figuren teilen sich zwei eine Seite.',
    make: n => (fit(n), { t: 0, b: [], p: use(n).map(([sd, hf]) => { const p = MG.man(0, 0, { sd, hf, q: hf * (S - C) / 2, v: 0, sc: 10, hit: 0, r: Math.atan2(-SIDE[sd][0], -SIDE[sd][1]) }); put(p); return p; }) }),
    step(s, dt, I, E) {
      const LEN = bar(s.p.length); s.t += dt; if (s.b.length < IN.length && s.t > IN[s.b.length]) { const b = { id: s.b.length }; serve(s, b); s.b.push(b); E.ev('ask'); }
      s.p.forEach((p, i) => { const a = clamp(SIDE[p.sd][0] ? I[i].y : I[i].x, -1, 1), q = p.q; p.v += (a * 9.5 - p.v) * (1 - Math.exp(-16 * dt)); const [lo, hi] = zone(p); p.q = clamp(p.q + p.v * dt, lo + LEN, hi - LEN); if (p.q === q) p.v = 0; p.hit = Math.max(0, p.hit - dt); put(p); });
      for (const b of s.b) {
        if (b.w > 0) { b.w -= dt; continue; } b.x += b.vx * dt; b.z += b.vz * dt;
        // Eckblöcke
        const ax = Math.abs(b.x) - (S - C - BR), az = Math.abs(b.z) - (S - C - BR); if (ax > 0 && az > 0) { if (ax < az) { b.vx = -Math.sign(b.x) * Math.abs(b.vx); b.x = Math.sign(b.x) * (S - C - BR); } else { b.vz = -Math.sign(b.z) * Math.abs(b.vz); b.z = Math.sign(b.z) * (S - C - BR); } E.ev('tick'); }
        for (let sd = 0; sd < 4; sd++) {
          const [nx, nz] = SIDE[sd], n = out(sd, b), vn = b.vx * nx + b.vz * nz; if (vn <= 0 || n < LINE - BR) continue; const i = s.p.findIndex(p => mine(p, sd, along(sd, b))), p = s.p[i];
          if (!p) { b.vx -= 2 * vn * nx; b.vz -= 2 * vn * nz; b.x += nx * (LINE - BR - n); b.z += nz * (LINE - BR - n); if (s.p.length === 2 && Math.abs(b.vz) < 2.4) { b.vz = (Math.sign(b.vz) || 1) * 2.4; } if (s.p.length > 4) { const o = nx ? 'vz' : 'vx'; if (Math.abs(b[o]) < 2.4) b[o] = (Math.sign(b[o]) || 1) * 2.4; } E.ev('tick'); continue; }
          const off = along(sd, b) - p.q;
          if (n < LINE + 0.35 && Math.abs(off) < LEN + BR * 0.7) { const v = Math.min(12.5, speed(b) * 1.06), a = clamp(off / LEN * 0.85 + p.v * 0.025, -1, 1), side = Math.sin(a) * v, back = Math.cos(a) * v; b.vx = nx ? -nx * back : side; b.vz = nz ? -nz * back : side; b.l = i; p.hit = 0.25; E.ev('puck', b, i); }
          else if (n > S + 1.7) { p.sc--; if (b.l >= 0 && b.l !== i) s.p[b.l].sc++; E.ev('goal', { x: nx * S + (nx ? 0 : b.x), y: 0, z: nz * S + (nz ? 0 : b.z) }, i); serve(s, b); break; }
        }
        steady(b, Math.max(S - 1, speed(b)));
      }
      return s.t >= END;
    },
    bot(s, i, E, dt) {
      const p = s.p[i], m = E.mem[i]; let best = null, T = 9; for (const b of s.b) { const vn = b.vx * SIDE[p.sd][0] + b.vz * SIDE[p.sd][1]; if (b.w > 0 || vn < 0.5) continue; const t = (LINE - out(p.sd, b)) / vn; if (t > -0.05 && t < T) { T = t; best = b; } }
      m.t = (m.t || 0) - dt; if (m.t <= 0) { m.t = rnd(0.5, 1); m.e = rnd(-1.45, 1.45); m.w ??= rnd(0.6, 0.78); } if (!best || T > 1.6) { const v = clamp((p.hf * (S - C) / 2 - p.q) * 0.3, -0.4, 0.4); return { x: v, y: v }; }
      const aim = along(p.sd, best) + (SIDE[p.sd][0] ? best.vz : best.vx) * T + m.e, [lo, hi] = zone(p), d = p.hf && (aim < lo - 1 || aim > hi + 1) ? 0 : clamp((aim - p.q) * 1.6, -1, 1) * m.w; return { x: d, y: d };
    },
    build(G, s) {
      fit(s.p.length); const LEN = bar(s.p.length); G.woods(S + 3, S + 1); const rink = canvasTexture(512, (g, Z) => { g.fillStyle = '#d3ecfb'; g.fillRect(0, 0, Z, Z); g.strokeStyle = '#ffffff'; g.lineWidth = 3; const r = seeded(4); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * Z, r() * Z, 30 + r() * 110, 20 + r() * 60, r() * 6, 0, 1 + r() * 2); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = '#d8203a'; g.lineWidth = 7; g.beginPath(); g.arc(Z / 2, Z / 2, 74, 0, 7); g.stroke(); g.fillStyle = '#2a7be0'; g.beginPath(); g.arc(Z / 2, Z / 2, 12, 0, 7); g.fill(); });
      const ice = G.mesh(new THREE.PlaneGeometry(S * 2, S * 2).rotateX(-Math.PI / 2), 0xffffff, { map: rink, roughness: 0.25 }); ice.position.y = 0.03; ice.castShadow = false;
      G.solid(b => {
        for (const x of [-1, 1]) for (const z of [-1, 1]) b.at(x * (S - C / 2), 0, z * (S - C / 2)).add(GEO.box, 0xbfe0f5, [0, 0.55, 0], [0, 0, 0], [C, 1.1, C]).add(GEO.box, 0xffffff, [0, 1.18, 0], [0, 0, 0], [C * 1.08, 0.22, C * 1.08]);
        SIDE.forEach(([x, z], sd) => { for (const h of s.p.length > 4 ? [-1, 1] : [0]) {
          const m = h * (S - C) / 2, L = (S - C) * (h ? 1 : 2), i = s.p.findIndex(p => mine(p, sd, m)), at = d => b.at(x ? x * d : m, 0, x ? m : z * d, x ? Math.PI / 2 : 0);
          if (i < 0) at(LINE + 0.35).add(GEO.box, 0x8fc4ea, [0, 0.45, 0], [0, 0, 0], [L, 0.9, 0.7]).add(GEO.box, 0xffffff, [0, 0.95, 0], [0, 0, 0], [L, 0.16, 0.8]); else at(LINE + 0.05).add(GEO.box, G.players[i].color, [0, 0.05, 0], [0, 0, 0], [L, 0.04, 0.16]);
          if (h > 0) b.at(x * (LINE + 0.7), 0, z * (LINE + 0.7)).add(GEO.cyl, 0xbfe0f5, [0, 0.4, 0], [0, 0, 0], [0.16, 0.8, 0.16]).add(GEO.ball, 0xffffff, [0, 0.85, 0], [0, 0, 0], 0.22);
        } });
      });
      G.bats = s.p.map((p, i) => { const g = G.solid(b => b.add(GEO.box, G.players[i].color, [0, 0.42, 0], [0, 0, 0], [LEN * 2, 0.7, 0.42]).add(GEO.box, 0xffffff, [0, 0.8, 0], [0, 0, 0], [LEN * 2.02, 0.12, 0.5])); g.rotation.y = SIDE[p.sd][0] ? Math.PI / 2 : 0; return g; });
      G.pucks = [0x20233c, 0xd8203a, 0xffb400, 0x2a7be0, 0x8747d6].slice(0, IN.length).map(c => { const m = G.solid(b => b.add(MG.disc, c, [0, 0.2, 0], [0, 0, 0], [BR, 0.32, BR]).add(MG.disc, 0xffffff, [0, 0.37, 0], [0, 0, 0], [BR * 0.55, 0.03, BR * 0.55])); m.visible = false; return m; });
    },
    draw(G, s, dt) {
      s.p.forEach((p, i) => { const [x, z] = SIDE[p.sd], k = p.hit > 0 ? p.hit * 1.4 : 0; G.place(i, p, dt, { still: true, noRing: true, lean: k }); G.bats[i].position.set(x ? x * (LINE + 0.2 - k * 0.4) : p.x, 0, z ? z * (LINE + 0.2 - k * 0.4) : p.z); });
      G.pucks.forEach((m, i) => { const b = s.b[i]; m.visible = !!b; if (!b) return; const w = b.w > 0 ? clamp(1.1 - b.w, 0, 1) : 1; m.position.set(b.x, (1 - w) * 5, b.z); m.scale.setScalar(0.4 + w * 0.6); m.rotation.y = G.time * 5; });
    },
    onEvent(G, type, i, x, y, z) { if (type === 'puck') { Sound.play('hop'); return true; } if (type === 'goal') { Sound.play(G.players[i].local ? 'bad' : 'coin', 5); G.fx.burst(new THREE.Vector3(x, 0.8, z), 18, { color: 0xffffff, speed: 5, size: 0.2 }); if (G.players[i].local) G.shake = 0.3; return true; } },
    camera: () => ({ x: 0, y: 0, z: 0.2, w: S * 2 + 5, d: S * 2 + 3.5, pitch: 1.02 }), score: (s, i) => s.p[i].sc, left: s => END - s.t, result: s => s.p.map(p => p.sc)
  });
})();