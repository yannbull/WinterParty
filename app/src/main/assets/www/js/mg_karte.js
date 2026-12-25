// „Wo liegt das?“: Alle sehen ein Foto und setzen auf ihrer Weltkarte eine Nadel. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Benutzt Studio, bar() und soundFor() aus mg_quiz.js, die Karte aus weltkarte.js und die Orte aus orte.js.
// Nadeln stehen im Zustand als [Länge, Breite] in hundertstel Grad, null = keine gesetzt.
'use strict';

(() => {
  const TIME = 45, HINT = 18, SHOW = 10, N = 5, U = WELT.U, W = 360 * U, TOP = WELT.y(83.8), H = WELT.y(-56.5) - TOP, RAD = Math.PI / 180, COLORS = ['#8fb573', '#dcc67d', '#cf9a69', '#93bda4', '#b8a9d2', '#dba9a2', '#b3c57f'];
  const ort = s => { const [img, name, land, lat, lon] = QUESTIONS.orte[s.qs[s.i]]; return { img, name, land, lat, lon }; }, tap = p => [p[0] / 100, p[1] / 100];
  const km = (lat, lon, [x, y]) => { const a = Math.sin((y - lat) * RAD / 2) ** 2 + Math.cos(lat * RAD) * Math.cos(y * RAD) * Math.sin((x - lon) * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(a))); };
  // 100 Punkte bis 30 km daneben, 500 km geben noch 73, 2000 km noch 27
  const points = d => Math.round(100 * Math.exp(-Math.max(0, d - 30) / 1500)), weit = d => (d < 10 ? 'unter 10 km' : `${Math.round(d < 100 ? d : d < 1000 ? Math.round(d / 10) * 10 : Math.round(d / 50) * 50).toLocaleString('de-DE', { useGrouping: true })} km`);
  let land = null; const lands = () => land ||= WELT.LAND.trim().split('\n').map(l => {
    // Umrandung des Landes ausrechnen, damit beim Heranzoomen nur gezeichnet wird, was zu sehen ist
    const box = [1e9, 1e9, -1e9, -1e9], hit = (x, y) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); };
    for (const ring of l.slice(1).split('z')) { const n = ring.match(/-?\d+/g); if (!n) continue; let x = +n[0], y = +n[1]; hit(x, y); for (let i = 2; i < n.length; i += 2) hit(x += +n[i], y += +n[i + 1]); }
    return { c: COLORS[+l[0]], p: new Path2D(l.slice(1)), box };
  });
  // Kürzester Weg auf der Kugel, als Punkte zum Zeichnen
  const bogen = (a, b) => {
    const v = ([x, y]) => [Math.cos(y * RAD) * Math.cos(x * RAD), Math.cos(y * RAD) * Math.sin(x * RAD), Math.sin(y * RAD)], p = v(a), q = v(b), w = Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)); if (w < 1e-4) return [a, b];
    return Array.from({ length: 41 }, (_, i) => { const t = i / 40, k = Math.sin((1 - t) * w) / Math.sin(w), m = Math.sin(t * w) / Math.sin(w), [x, y, z] = p.map((c, j) => c * k + q[j] * m); return [Math.atan2(y, x) / RAD, Math.asin(clamp(z, -1, 1)) / RAD]; });
  };

  // Karte auf einer Zeichenfläche. x, y: Mitte in Kartenpunkten, z: Bildpunkte je Kartenpunkt
  function karte() {
    const box = document.createElement('div'), cv = document.createElement('canvas'), g = cv.getContext('2d'); box.className = 'mg-mass mg-karte'; box.append(cv);
    const K = { box, w: 0, h: 0, x: 0, y: TOP + H * 0.45, z: 0, to: null, pins: [], lines: [], t: 0, dirty: true,
      min: () => Math.min(K.w / W, K.h / H), max: () => Math.max(K.min() * 30, 0.32),
      size() { const w = box.clientWidth, h = box.clientHeight; if (w < 20 || h < 20 || w === K.w && h === K.h) return; const first = !K.w; K.w = w; K.h = h; const r = Math.min(2, devicePixelRatio || 1); K.r = r; cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.width = w + 'px'; cv.style.height = h + 'px'; if (first) K.z = Math.min(Math.max(w / W, h / H), K.min() * 1.7); K.keep(); },
      keep() { K.z = clamp(K.z, K.min(), K.max()); const mx = Math.max(0, W / 2 - K.w / 2 / K.z), my = Math.max(0, H / 2 - K.h / 2 / K.z); K.x = clamp(K.x, -mx, mx); K.y = clamp(K.y, TOP + H / 2 - my, TOP + H / 2 + my); K.dirty = true; },
      px: ([lon, lat]) => [(lon * U - K.x) * K.z + K.w / 2, (WELT.y(lat) - K.y) * K.z + K.h / 2], geo: (px, py) => [clamp(((px - K.w / 2) / K.z + K.x) / U, -180, 180), clamp(WELT.lat((py - K.h / 2) / K.z + K.y), -56.5, 83.8)],
      zoom(k, px = K.w / 2, py = K.h / 2) { const a = (px - K.w / 2) / K.z + K.x, b = (py - K.h / 2) / K.z + K.y; K.z = clamp(K.z * k, K.min(), K.max()); K.x = a - (px - K.w / 2) / K.z; K.y = b - (py - K.h / 2) / K.z; K.keep(); },
      draw() {
        const { w, h, z, r } = K, line = Math.max(0.8, Math.min(1.8, Math.sqrt(z * 30))); g.setTransform(r, 0, 0, r, 0, 0); const sea = g.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#2b5f9e'); sea.addColorStop(0.5, '#3a7fbd'); sea.addColorStop(1, '#2b5f9e'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
        g.lineWidth = 1; g.strokeStyle = '#ffffff1f'; g.beginPath(); for (let l = -180; l <= 180; l += 30) { const [x] = K.px([l, 0]); g.moveTo(x, 0); g.lineTo(x, h); } for (let l = -30; l <= 60; l += 30) { const [, y] = K.px([0, l]); g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
        const x0 = K.x - w / 2 / z, x1 = K.x + w / 2 / z, y0 = K.y - h / 2 / z, y1 = K.y + h / 2 / z, see = lands().filter(l => l.box[2] > x0 && l.box[0] < x1 && l.box[3] > y0 && l.box[1] < y1);
        g.setTransform(r * z, 0, 0, r * z, r * (w / 2 - K.x * z), r * (h / 2 - K.y * z)); g.lineJoin = 'round';
        g.strokeStyle = '#9fd3f055'; g.lineWidth = line * 4 / z; for (const l of see) g.stroke(l.p); g.strokeStyle = '#4b4a5c'; g.lineWidth = line * 0.75 / z; for (const l of see) { g.fillStyle = l.c; g.fill(l.p); g.stroke(l.p); }
        g.setTransform(r, 0, 0, r, 0, 0); g.lineCap = 'round';
        for (const { pts, color, k } of K.lines) for (const [c, q] of [['#10163fcc', 5.5], [color, 3]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); let old = null; for (const p of pts.slice(0, Math.max(2, Math.ceil(pts.length * k)))) { const [x, y] = K.px(p); if (!old || Math.abs(p[0] - old) > 180) g.moveTo(x, y); else g.lineTo(x, y); old = p[0] || 1e-6; } g.stroke(); }
        for (const p of K.pins) pin(p);
      },
      // Nadel mit der Spitze genau auf der Stelle
      tick(dt) {
        K.size(); if (!K.w) return; K.t += dt; if (K.to) { const k = Math.min(1, dt * 3.4); K.x += (K.to.x - K.x) * k; K.y += (K.to.y - K.y) * k; K.z *= (K.to.z / K.z) ** k; K.keep(); if (Math.abs(K.to.z / K.z - 1) < 0.003 && Math.hypot(K.to.x - K.x, K.to.y - K.y) * K.z < 0.5) K.to = null; }
        for (const p of K.pins) if (p.a < 1) { p.a = Math.min(1, p.a + dt * 4); K.dirty = true; } for (const l of K.lines) if (l.k < 1) { l.k = Math.min(1, l.k + dt * 1.6); K.dirty = true; } if (K.dirty) { K.dirty = false; K.draw(); }
      },
      // Ausschnitt, der alle Stellen zeigt
      fit(list) { const p = list.map(([x, y]) => [x * U, WELT.y(y)]), a = [0, 1].map(k => Math.min(...p.map(q => q[k]))), b = [0, 1].map(k => Math.max(...p.map(q => q[k]))); K.to = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: clamp(Math.min(K.w * 0.72 / Math.max(b[0] - a[0], 12 * U), K.h * 0.6 / Math.max(b[1] - a[1], 8 * U)), K.min(), K.max()) }; K.to.y -= 14 / K.to.z; const mx = Math.max(0, W / 2 - K.w / 2 / K.to.z), my = Math.max(0, H / 2 - K.h / 2 / K.to.z); K.to.x = clamp(K.to.x, -mx, mx); K.to.y = clamp(K.to.y, TOP + H / 2 - my, TOP + H / 2 + my); } };
    function pin({ at, color, gold, a }) {
      const [x, y] = K.px(at), q = (gold ? 1.3 : 1) * Math.min(1, Math.max(0.6, K.w / 420)), lift = (1 - a) ** 2 * 60; g.save(); g.translate(x, y); g.globalAlpha = Math.min(1, a * 2); g.fillStyle = '#0006'; g.beginPath(); g.ellipse(0, 0, 6 * q, 2.6 * q, 0, 0, 7); g.fill(); g.translate(0, -lift); g.scale(q, q);
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-3, -10, -13, -14, -13, -25); g.arc(0, -25, 13, Math.PI, 0); g.bezierCurveTo(13, -14, 3, -10, 0, 0); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = color; g.fill(); g.fillStyle = '#fff';
      if (gold) { g.beginPath(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? 3.6 : 8.4; g.lineTo(Math.cos(w) * d, -25 + Math.sin(w) * d); } g.fill(); } else { g.beginPath(); g.arc(0, -25, 5, 0, 7); g.fill(); } g.restore();
    }
    return K;
  }

  // Zum Raten: ziehen verschiebt, zwei Finger zoomen, tippen setzt die Nadel
  function raten(el, s, i, send, run) {
    const q = s.i, p = run.players[i], many = run.humans.length > 1, K = karte(), { box } = K, row = document.createElement('div'), tip = document.createElement('p'); let done = s.f[i], mine = s.v[i]; row.className = 'mg-massknopf'; tip.className = 'mg-kartentipp'; tip.textContent = 'Tippe auf die Karte'; box.tick = K.tick;
    const set = () => { K.pins = mine ? [{ at: tap(mine), color: p.color, a: 0 }] : []; K.dirty = true; tip.hidden = !!mine; ok.disabled = done || !mine; ok.textContent = done ? 'Fertig ✓' : 'Fertig'; }, tell = f => send({ q, v: 0, f, l: mine });
    const button = (text, label, cls, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = f; row.append(b); return b; }, look = k => { Sound.play('tap'); const at = mine ? K.px(tap(mine)) : null, near = at && k > 1 && at[0] > 0 && at[0] < K.w && at[1] > 0 && at[1] < K.h; K.to = null; if (near) K.zoom(k, ...at); else K.zoom(k); };
    button('−', 'Karte kleiner', 'lupe', () => look(1 / 1.7)); button('+', 'Karte größer', 'lupe', () => look(1.7)); if (many) row.insertAdjacentHTML('beforeend', `<b>${esc(p.name)}</b>`);
    const ok = button('Fertig', '', 'big', () => { if (done || !mine) return; Sound.start(); Sound.play('tap'); done = true; tell(true); set(); }); box.append(tip); el.append(box, row); set();
    const on = new Map(); let far = 0, moved = false; const at = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, span = () => { const [a, b] = [...on.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    box.addEventListener('pointerdown', e => { if (on.size > 1) return; e.preventDefault(); Sound.start(); try { box.setPointerCapture(e.pointerId); } catch { /* egal */ } if (!on.size) { moved = false; far = 0; } else moved = true; on.set(e.pointerId, at(e)); K.to = null; });
    box.addEventListener('pointermove', e => {
      const old = on.get(e.pointerId); if (!old) return; const now = at(e), two = on.size > 1 ? span() : null; if (!two) { far = Math.max(far, 0) + Math.hypot(now[0] - old[0], now[1] - old[1]); if (!moved && far < 9) { return; } if (!moved) { moved = true; } }
      on.set(e.pointerId, now); if (two) { const n = span(); K.x -= (n[1] - two[1]) / K.z; K.y -= (n[2] - two[2]) / K.z; K.zoom(n[0] / Math.max(20, two[0]), n[1], n[2]); } else { K.x -= (now[0] - old[0]) / K.z; K.y -= (now[1] - old[1]) / K.z; K.keep(); }
    });
    for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, e => { if (!on.has(e.pointerId)) return; on.delete(e.pointerId); if (n === 'pointercancel' || moved || done || !K.w) return; const [x, y] = at(e); mine = K.geo(x, y).map(v => Math.round(v * 100)); Sound.play('tap'); set(); tell(false); });
    box.addEventListener('wheel', e => { e.preventDefault(); K.to = null; K.zoom(Math.exp(-e.deltaY * 0.002), ...at(e)); }, { passive: false });
  }

  // Auflösung: goldene Nadel und die Wege dorthin
  function reveal(el, s, run) {
    const K = karte(), o = ort(s), ziel = [o.lon, o.lat], all = run.players.map((p, i) => i).filter(i => s.v[i]); let step = 0; K.box.classList.add('fertig'); el.append(K.box);
    for (const i of all) K.pins.push({ at: tap(s.v[i]), color: run.players[i].color, a: 1 });
    K.box.tick = (dt, t) => {
      if (!step && K.w) { step = 1; K.z = K.min() * 1.2; K.keep(); } if (step === 1 && t > 0.5) { step = 2; K.fit([ziel, ...all.map(i => tap(s.v[i]))]); }
      if (step === 2 && t > 1.3) { step = 3; K.pins.push({ at: ziel, color: '#f2a516', gold: true, a: 0 }); K.lines = all.map(i => ({ pts: bogen(tap(s.v[i]), ziel), color: run.players[i].color, k: 0 })); Sound.play('dice'); } K.tick(dt);
    };
  }

  MiniGames.register({
    id: 'karte', bank: 'orte', name: 'Wo liegt das?', icon: '🌍', kind: 'quiz', max: 330, short: 'Finde den Ort auf der Weltkarte', ctl: { type: 'pad', cls: 'mass karte', hint: 'Tippe auf die Karte, um deine Nadel zu setzen. Mit zwei Fingern oder − und + zoomst du, mit einem verschiebst du die Karte.' },
    text: 'Du siehst ein Foto von einem berühmten Ort. Wo auf der Welt ist das? Setz deine Nadel auf die Karte und tippe auf „Fertig“. Nach einer Weile steht der Name dabei. Je näher du dran bist, desto mehr Punkte bekommst du, bis zu 100 in jeder der fünf Runden.',
    make: n => ({ i: 0, ph: 'q', t: 0, qs: drawQuestions('orte', N), v: Array(n).fill(null), f: Array(n).fill(false), d: Array(n).fill(0), got: Array(n).fill(0), pts: Array(n).fill(0) }),
    step(s, dt, I, E) {
      s.t += dt;
      if (s.ph === 'q') {
        I.forEach((x, i) => { const a = x.a; if (!s.f[i] && a && a.q === s.i && a.l && a.l.length === 2) { s.v[i] = [clamp(a.l[0], -18000, 18000), clamp(a.l[1], -9000, 9000)]; s.f[i] = !!a.f; } });
        if (s.t > TIME || s.f.every(Boolean)) { const o = ort(s); s.ph = 'r'; s.t = 0; s.d = s.v.map(v => (v ? Math.round(km(o.lat, o.lon, tap(v))) : 0)); s.got = s.v.map((v, i) => (v ? points(s.d[i]) : 0)); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal'); }
      } else if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.v.fill(null); s.f.fill(false); s.got.fill(0); s.d.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    // Computergegner kennen manche Orte genau, bei anderen liegen sie ein paar tausend Kilometer daneben
    bot(s, i, E) {
      if (s.ph !== 'q') return {}; const m = E.mem[i]; if (!m.plan) { const o = ort(s), d = Math.random() < 0.3 ? rnd(0.5, 4) : -Math.log(1 - Math.random() * 0.95) * 14 + 2, w = rnd(0, 6.283); m.plan = { at: rnd(7, 20), l: [clamp(o.lon + Math.cos(w) * d / Math.max(0.3, Math.cos(o.lat * RAD)), -179, 179), clamp(o.lat + Math.sin(w) * d, -55, 78)].map(v => Math.round(v * 100)) }; }
      return s.t > m.plan.at ? { a: { q: s.i, l: m.plan.l, f: true } } : {};
    },
    panel(s, run) {
      const o = ort(s), foto = `<img class="mg-ortsfoto" src="img/${o.img}.jpg" alt="">`; if (s.ph === 'q') return `${foto}<div><small>Runde ${s.i + 1} von ${N}</small><h3>Wo liegt das?</h3><p class="mg-ortsname">${s.t > HINT ? esc(o.name) : 'Der Name kommt gleich'}</p>${bar(TIME - s.t, TIME)}</div>`;
      return `${foto}<div><h3>${esc(o.name)}</h3><p class="mg-sol">${esc(o.land)}</p><ol class="mg-guess">${run.players.map((p, i) => i).sort((x, y) => s.got[y] - s.got[x]).map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b><span>${s.v[i] ? weit(s.d[i]) : 'nichts'}</span><b class="plus">+${s.got[i]}</b></li>`).join('')}</ol></div>`;
    },
    // Im Querformat steht das Foto links neben den Karten, im Hochformat darüber
    live(s, el) { const y = `${el.offsetTop + (innerWidth > innerHeight ? 0 : el.offsetHeight + 8)}px`, r = el.parentElement; if (r.style.getPropertyValue('--mt') !== y) r.style.setProperty('--mt', y); },
    padKey: (s, i, run) => (s.ph === 'q' || run.humans[0].index === i ? s.ph + s.i : ''),
    pad(el, s, i, send, run) { if (s.ph === 'q') raten(el, s, i, send, run); else reveal(el, s, run); },
    build(G, s) { Studio.build(G); lands(); G.pre = preload(s.qs.map(q => QUESTIONS.orte[q][0])); },
    draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.0036, s.ph === 'r' ? i => (s.got[i] >= 70 ? 1 : s.got[i] >= 30 ? 0 : -1) : null); for (const p of G.run.pads || []) { const b = p.el.firstElementChild; if (b && b.tick) b.tick(dt, s.t); } },
    camera: Studio.camera, onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] >= 50); return true; } },
    score: (s, i) => (s.ph === 'q' ? s.pts[i] + (s.f[i] ? ' ✓' : '') : `${s.pts[i]} (+${s.got[i]})`), result: s => s.pts
  });
})();
