// „Wie groß ist das?“: Ein Ding steht in echter Größe da, das zweite zieht jeder an der Ecke so groß, wie es daneben wirklich wäre.
// Aufbau eines Spiels: siehe Kopf von minigames.js. Benutzt Studio, bar() und soundFor() aus mg_quiz.js, Zeichnungen und Maße aus umrisse.js.
// Größen stehen im Zustand als ganze Zahl v: 0 = längste Seite so lang wie beim Vergleichsding, 1000 = doppelt so lang, −1000 = halb so lang.
'use strict';

(() => {
  const TIME = 45, SHOW = 9, N = 5, MAX = 5000, NEXT = 10, SVG = 'http://www.w3.org/2000/svg', U = k => UMRISSE[k], ziel = s => U(s.qs[s.i]), ref = s => U(s.rf[s.i]);
  const grow = v => 2 ** (v / 1000), right = s => 1000 * Math.log2(ziel(s).max / ref(s).max), meters = (s, v) => ziel(s).m * grow(v - right(s));
  // 100 Punkte, wenn es genau stimmt. Halb oder doppelt so groß gibt noch 33
  const points = (s, v) => Math.round(100 * grow(-Math.abs(v - right(s))) ** 1.6), off = (s, v) => Math.round(Math.abs(grow(v - right(s)) - 1) * 100);
  const zahl = x => x.toLocaleString('de-DE', { maximumSignificantDigits: 3 });
  const mass = (m, exact) => { const [f, u] = m < 0.01 ? [1000, 'mm'] : m < 1 ? [100, 'cm'] : m < 3000 ? [1, 'm'] : [0.001, 'km']; return `${exact ? (m * f).toLocaleString('de-DE', { maximumFractionDigits: 2 }) : zahl(m * f)} ${u}`; };
  // Vergleichsding: höchstens zehnmal so groß oder klein, aber nicht fast gleich groß. Für sehr Großes gelten die vier nächsten
  function partner(q, used) {
    const far = k => Math.abs(Math.log(U(k).max / U(q).max)), all = [...UMRISSE.keys()].filter(k => k !== q && !used.includes(k) && far(k) > 0.29).sort((a, b) => far(a) - far(b)), near = all.filter(k => far(k) < Math.log(NEXT));
    return shuffled(near.length < 4 ? all.slice(0, 4) : near)[0];
  }

  // Zeichenfläche. Der Maßstab z sagt, wie viele Pixel die längste Seite des Vergleichsdings hat
  function board(s, o) {
    const a = ref(s), b = ziel(s), box = document.createElement('div'), svg = document.createElementNS(SVG, 'svg'), names = document.createElement('div'); box.className = 'mg-mass'; names.className = 'mg-massname'; box.append(svg, names);
    const unit = u => [u.w / Math.max(u.w, u.h), u.h / Math.max(u.w, u.h)], [aw, ah] = unit(a), [bw, bh] = unit(b), GAP = 0.12;
    const put = (u, cls, color) => { const g = document.createElementNS(SVG, 'g'); g.setAttribute('class', cls); if (color) g.style.setProperty('--c', color); g.innerHTML = u.svg; svg.append(g); return g; };
    const boden = document.createElementNS(SVG, 'rect'); boden.setAttribute('class', 'boden'); svg.append(boden);
    const B = { box, svg, names, put, W: 0, H: 0, z: 0, left: 0, base: 0, first: put(a, 'ref'), aw, ah, bw, bh,
      size() { const W = box.clientWidth, H = box.clientHeight - names.offsetHeight; if (H < 20 || W === B.W && H === B.H) return; B.W = W; B.H = H; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; B.base = H - 6; boden.setAttribute('y', B.base); boden.setAttribute('width', W); boden.setAttribute('height', 6); },
      // größter Maßstab, bei dem das Vergleichsding und das zweite mit der Größe m ganz zu sehen sind
      fit: m => Math.min((B.W - 44) / (aw + GAP + bw * m), (B.base - 30) / Math.max(ah, bh * m)),
      place(g, u, x, f) { const t = `translate(${x.toFixed(2)} ${(B.base - u.h * f).toFixed(2)}) scale(${f.toFixed(6)})`; if (g.at !== t) g.setAttribute('transform', g.at = t); },
      left0: () => 16 + (aw + GAP) * B.z, target(g, m, x) { B.place(g, b, x, B.z * m / Math.max(b.w, b.h)); }, ref() { B.place(B.first, a, 16, B.z / Math.max(a.w, a.h)); } };
    return Object.assign(B, o);
  }

  // Zum Ziehen: an der Ecke größer und kleiner, in der Mitte zur Seite
  function drag(el, s, i, send, run) {
    const q = s.i, p = run.players[i], many = run.humans.length > 1, B = board(s), g = B.put(ziel(s), 'mein', p.color), knob = document.createElement('div'), row = document.createElement('div'); let v = s.v[i] ?? 0, dx = 0, on = null, want = 0, done = s.f[i];
    B.names.innerHTML = `<span class="ref">${esc(ref(s).t)}</span><span style="--c:${p.color}">${esc(ziel(s).t)}</span>`; knob.className = 'mg-ecke'; knob.style.setProperty('--c', p.color); knob.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h11v11M20 4L4 20M4 9v11h11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; row.className = 'mg-massknopf';
    const button = (text, label, cls, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; if (label) b.setAttribute('aria-label', label); b.onclick = f; row.append(b); return b; };
    const tell = f => send({ q, v: Math.round(v), f }), zoom = k => { Sound.play('tap'); want = clamp(want * k, Math.min(B.W, B.H) * 0.02, B.fit(0)); };
    button('−', 'Weiter weg', 'lupe', () => zoom(1 / 1.4)); button('+', 'Näher ran', 'lupe', () => zoom(1.4)); if (many) row.insertAdjacentHTML('beforeend', `<b>${esc(p.name)}</b>`);
    const ok = button('Fertig', '', 'big', () => { if (done) return; Sound.start(); Sound.play('tap'); on = null; tell(true); lock(); }), lock = () => { done = true; ok.disabled = true; ok.textContent = 'Fertig ✓'; box.classList.add('fertig'); }, box = B.box;
    box.append(knob); el.append(box, row); if (done) lock();
    const at = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // Wie groß wäre es, wenn die Ecke unter dem Finger läge?
    const reach = ([x, y]) => Math.max(1, ((x - B.left) * B.bw + (B.base - y) * B.bh) / (B.bw ** 2 + B.bh ** 2)), near = ([x, y]) => { const m = grow(v) * B.z; return Math.hypot(x - B.left - m * B.bw, y - B.base + m * B.bh) < 46; };
    box.addEventListener('pointerdown', e => {
      if (done || on) return; const t = at(e), m = grow(v) * B.z, body = t[0] > B.left - 14 && t[0] < B.left + m * B.bw + 14 && t[1] > B.base - m * B.bh - 14, corner = e.target.closest('.mg-ecke') || near(t) && !(body && m > 130 && t[0] < B.left + m * B.bw - 30); if (!corner && !body) return;
      e.preventDefault(); Sound.start(); try { box.setPointerCapture(e.pointerId); } catch { /* egal */ } on = { id: e.pointerId, at: t, k: corner ? m / reach(t) : 0, x: t[0], dx }; box.classList.add(corner ? 'zieht' : 'schiebt');
    });
    box.addEventListener('pointermove', e => { if (on && e.pointerId === on.id) on.at = at(e); });
    for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, e => { if (!on || e.pointerId !== on.id) return; on.at = at(e); if (n === 'pointerup') pull(); on = null; want = B.z; box.classList.remove('zieht', 'schiebt'); if (!done) tell(false); });
    const pull = () => { if (on.k) v = clamp(1000 * Math.log2(reach(on.at) * on.k / B.z), -MAX, MAX); else dx = on.dx + (on.at[0] - on.x) / B.z; };
    box.addEventListener('wheel', e => { e.preventDefault(); if (!on) want = clamp(want * Math.exp(-e.deltaY * 0.0015), Math.min(B.W, B.H) * 0.02, B.fit(0)); }, { passive: false });
    let told = 0; box.tick = dt => {
      B.size(); if (!B.W) return; if (!B.z) B.z = want = B.fit(1) * 0.62;
      if (on && !done) { pull(); told += dt; if (told > 0.12) { told = 0; tell(false); } }
      // Was über den Rand wächst, rückt weiter weg. So kommt man beim Ziehen immer weiter
      const m = grow(v), room = B.fit(m); if (room < want) want = room; B.z += (Math.min(want, room) - B.z) * Math.min(1, dt * (on ? 1.8 : 7));
      B.left = clamp(B.left0() + dx * B.z, 8, Math.max(8, B.W - m * B.z * B.bw - 12)); B.ref(); B.target(g, m, B.left);
      const x = clamp(B.left + m * B.z * B.bw + 12, 24, B.W - 24), y = clamp(B.base - m * B.z * B.bh - 12, 24, B.H - 24), t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (knob.at !== t) knob.style.transform = knob.at = t;
    };
  }

  // Auflösung: die echte Größe in Gold, dazu der Umriss von jedem
  // Wer weit danebenliegt, ragt oben hinaus, damit die anderen erkennbar bleiben
  function reveal(el, s, run) {
    const B = board(s), g = B.put(ziel(s), 'echt'), all = run.players.map((p, i) => i).filter(i => s.v[i] !== null).map(i => [grow(s.v[i]), B.put(ziel(s), 'tipp', run.players[i].color)]), m = grow(right(s)); B.names.innerHTML = `<span class="ref">${esc(ref(s).t)}: ${mass(ref(s).m, true)}</span><span class="echt">So groß ist es wirklich</span>`; el.append(B.box);
    B.box.tick = (dt, t) => {
      B.size(); if (!B.W) return; const top = Math.max(0.01, ...all.map(x => x[0])), show = t > 0.9, z = B.fit(show ? Math.max(Math.min(top, m * 2.6), m) : top) * 0.97; B.z = B.z ? B.z + (z - B.z) * Math.min(1, dt * 4) : z; g.classList.toggle('da', show);
      B.ref(); B.target(g, m, B.left0()); for (const [v, o] of all) B.target(o, v, B.left0());
    };
  }

  MiniGames.register({
    id: 'groesse', bank: 'groesse', name: 'Wie groß ist das?', icon: '📐', kind: 'quiz', max: 330, short: 'Zieh Dinge auf ihre echte Größe', ctl: { type: 'pad', cls: 'mass', hint: 'Zieh an der Ecke, bis die Größe passt, und tippe auf „Fertig“. Mit − und + gehst du weiter weg oder näher ran.' },
    text: 'Das helle Ding steht in seiner echten Größe da. Wie groß wäre das zweite daneben? Alle ziehen es gleichzeitig auf die richtige Größe. Je näher du dran bist, desto mehr Punkte bekommst du, bis zu 100 in jeder der fünf Runden.',
    make: n => { const qs = drawQuestions('groesse', N), rf = []; for (const q of qs) rf.push(partner(q, [...qs, ...rf])); return { i: 0, ph: 'q', t: 0, qs, rf, v: Array(n).fill(null), f: Array(n).fill(false), got: Array(n).fill(0), pts: Array(n).fill(0) }; },
    step(s, dt, I, E) {
      s.t += dt;
      if (s.ph === 'q') {
        I.forEach((x, i) => { if (!s.f[i] && x.a && x.a.q === s.i && Number.isFinite(x.a.v)) { s.v[i] = clamp(Math.round(x.a.v), -MAX, MAX); s.f[i] = !!x.a.f; } });
        if (s.t > TIME || s.f.every(Boolean)) { s.ph = 'r'; s.t = 0; s.got = s.v.map(v => (v === null ? 0 : points(s, v))); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal'); }
      } else if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.v.fill(null); s.f.fill(false); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i]; m.plan ||= { at: rnd(6, 16), v: clamp(Math.round(right(s) + (Math.random() + Math.random() + Math.random() - 1.5) * 1500), -MAX, MAX) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v, f: true } } : {}; },
    panel(s, run) {
      const b = ziel(s), head = `<small>Runde ${s.i + 1} von ${N}</small>`; if (s.ph === 'q') return `${head}<h3>${esc(b.t)}</h3><p class="mg-massfrage">Wie groß ist das neben: ${esc(ref(s).t)}?</p>${bar(TIME - s.t, TIME)}`;
      return `${head}<h3>${esc(b.t)}</h3><p class="mg-sol">${b.art}: ${mass(b.m, true)}</p><ol class="mg-guess">${run.players.map((p, i) => i).sort((x, y) => s.got[y] - s.got[x]).map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b>${s.v[i] === null ? 'nichts' : `${mass(meters(s, s.v[i]))}${off(s, s.v[i]) ? '' : ' 🎯'}`}<b class="plus">+${s.got[i]}</b></li>`).join('')}</ol>`;
    },
    // Die Zeichenflächen fangen direkt unter der Tafel an
    live(s, el) { const y = `${el.offsetTop + el.offsetHeight + 8}px`, r = el.parentElement; if (r.style.getPropertyValue('--mt') !== y) r.style.setProperty('--mt', y); },
    padKey: (s, i, run) => (s.ph === 'q' || run.humans[0].index === i ? s.ph + s.i : ''),
    pad(el, s, i, send, run) { if (s.ph === 'q') drag(el, s, i, send, run); else reveal(el, s, run); },
    build: Studio.build,
    draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.0036, s.ph === 'r' ? i => (s.got[i] >= 75 ? 1 : s.got[i] >= 35 ? 0 : -1) : null); for (const p of G.run.pads || []) { const b = p.el.firstElementChild; if (b && b.tick) b.tick(dt, s.t); } },
    camera: Studio.camera, onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] >= 50); return true; } },
    score: (s, i) => (s.ph === 'q' ? s.pts[i] + (s.f[i] ? ' ✓' : '') : `${s.pts[i]} (+${s.got[i]})`), result: s => s.pts
  });
})();
