// Die Quiz- und Köpfchenspiele. Aufbau eines Spiels: siehe Kopf von minigames.js, Fragen: questions.js.
// Antworten kommen als I.a = { q: Nummer der Runde, v: Wert }, damit verspätete Eingaben nicht zur nächsten Frage zählen.
'use strict';

const LETTERS = [...'ABCDEFGH'], shuffled = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
const fmt = n => Number(n).toLocaleString('de-DE', { useGrouping: Math.abs(n) >= 10000 });

// Gemeinsame Bühne: Figuren auf Eispodesten, Kulisse aus mg_dorfplatz.js
const Studio = {
  gap: n => (n > 4 ? 14.2 / (n - 1) : 3),   // Abstand der Podeste
  breit: n => Math.max(14.5, Studio.gap(n) * (n - 1) + 3.2),   // Bildbreite, in die alle passen
  build(G) {
    const n = G.players.length, k = Math.min(1, Studio.gap(n) / 2.35); Dorfplatz.build(G); G.posts = G.players.map((p, i) => { const m = G.solid(b => { b.add(MG.disc, 0xd9effc, [0, -1.5, 0], [0, 0, 0], [1.05, 3, 1.05]).add(MG.disc, p.color, [0, -0.06, 0], [0, 0, 0], [1.12, 0.14, 1.12]); }, { rough: 0.35 }); m.position.set((i - (n - 1) / 2) * Studio.gap(n), 0.4, 0); m.scale.set(k, 1, k); return m; });
    G.high = G.players.map(() => 0.4);
  },
  // mood: 1 freut sich, -1 ärgert sich
  // Figur auf ihrem Podest: hüpft vor Freude oder schüttelt den Kopf. Gekippt wird nie, sonst steckt sie im Podest
  feel(G, b, v) { b.position.y = v > 0 ? Math.abs(Math.sin(G.time * 7)) * 0.8 : 0; b.rotation.set(0, v < 0 ? Math.sin(G.time * 11) * 0.5 : 0, 0); b.scale.y = v < 0 ? 0.94 : 1; },
  draw(G, dt, height, mood) {
    Dorfplatz.draw(G); G.players.forEach((p, i) => { G.high[i] += (height(i) - G.high[i]) * Math.min(1, dt * 4); const m = G.posts[i], v = mood ? mood(i) : 0; m.position.y = G.high[i]; G.place(i, { x: m.position.x, y: G.high[i], z: 0, r: 0 }, dt, { still: true, noRing: true }); this.feel(G, G.chars[i].body, v); });
  },
  camera: G => ({ x: 0, y: 3.4, z: 0, w: Studio.breit(G.players.length), d: 10.5, pitch: 0.12 })
};
const bar = (left, all) => { MiniGames.bar = [left, all]; return '<div class="mg-bar"><i data-bar></i></div>'; };   // bewegt wird er in minigames.js, timeBar()
// Vier Antwortknöpfe. Teilen sich mehrere ein Gerät, stehen die Antworten oben und jeder hat A bis D
function choices(el, texts, i, chosen, right, send, run) {
  const many = run.humans.length > 1, grid = document.createElement('div'); grid.className = 'mg-choices' + (many ? ' tiny' : ''); if (many) { const n = document.createElement('small'); n.textContent = run.players[i].name; el.append(n); }
  texts.forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'c' + k + (right >= 0 ? (k === right ? ' right' : k === chosen ? ' wrong' : ' dim') : chosen >= 0 ? (k === chosen ? ' mine' : ' dim') : ''); b.innerHTML = `<i>${LETTERS[k]}</i>${many ? '' : `<span>${esc(t)}</span>`}`; b.disabled = chosen >= 0 || right >= 0; b.onpointerdown = () => { if (b.disabled) return; Sound.start(); Sound.play('tap'); send(k); [...grid.children].forEach(x => { x.disabled = true; x.classList.add(x === b ? 'mine' : 'dim'); }); }; b.onclick = b.onpointerdown; grid.append(b); }); el.append(grid);
}
const answerList = (texts, run, right) => (run.humans.length > 1 || !run.humans.length ? `<ol class="mg-abcd">${texts.map((t, k) => `<li class="c${k}${right >= 0 ? (k === right ? ' right' : ' dim') : ''}"><i>${LETTERS[k]}</i>${esc(t)}</li>`).join('')}</ol>` : '');
const soundFor = (G, ok) => { const mine = G.players.map((p, i) => i).filter(i => G.players[i].local); if (mine.length === 1) Sound.play(ok(mine[0]) ? 'star' : 'bad'); else Sound.play('event'); };

// Gemeinsamer Ablauf: Frage (q) → Auflösung (r) → nächste
function answerStep(s, dt, I, E, time, show, points) {
  s.t += dt;
  if (s.ph === 'q') {
    I.forEach((x, i) => { if (s.a[i] < 0 && x.a && x.a.q === s.i && x.a.v >= 0 && x.a.v < 4) { s.a[i] = x.a.v; s.at[i] = s.t; } });
    if (s.t > time || s.a.every(v => v >= 0) && s.t > 0.8) { s.ph = 'r'; s.t = 0; const right = s.right[s.i]; s.a.forEach((v, i) => { s.got[i] = v === right ? points(s.at[i]) : 0; s.pts[i] += s.got[i]; }); E.ev('reveal'); }
  } else if (s.t > show) { if (s.i + 1 >= s.qs.length) return true; s.i++; s.ph = 'q'; s.t = 0; s.a.fill(-1); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
  return false;
}
const askBot = (s, i, E, skill, from, to) => { const m = E.mem[i]; if (s.ph !== 'q') return {}; m.plan ||= { at: rnd(from, to), v: Math.random() < skill ? s.right[s.i] : Math.floor(Math.random() * 4) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v } } : {}; };
const askState = n => ({ i: 0, ph: 'q', t: 0, a: Array(n).fill(-1), at: Array(n).fill(0), got: Array(n).fill(0), pts: Array(n).fill(0) });

// ==== Winterquiz ==============================================================================================
MiniGames.register({
  id: 'quiz', bank: 'quiz', name: 'Winterquiz', icon: '❓', kind: 'quiz', short: 'Schnell und richtig antworten', ctl: { type: 'pad', hint: 'Tippe auf die richtige Antwort.' }, text: 'Fünf Fragen mit je vier Antworten. Richtige Antworten geben Punkte, und wer schneller ist, bekommt mehr.',
  make(n) { const qs = drawQuestions('quiz', 5), or = qs.map(() => shuffled([0, 1, 2, 3])); return { ...askState(n), qs, or, right: or.map(o => o.indexOf(0)) }; },
  step: (s, dt, I, E) => answerStep(s, dt, I, E, 13, 3.6, at => 5 + Math.round(5 * (1 - at / 13))), bot: (s, i, E) => askBot(s, i, E, 0.58, 2.6, 8),
  satz: s => (s.ph === 'q' ? QUESTIONS.quiz[s.qs[s.i]][0] : null), texts: s => s.or[s.i].map(k => QUESTIONS.quiz[s.qs[s.i]][1 + k]),
  panel(s, run) { const r = s.ph === 'r' ? s.right[s.i] : -1; return `<small>Frage ${s.i + 1} von ${s.qs.length}</small>${frage(QUESTIONS.quiz[s.qs[s.i]][0])}${answerList(this.texts(s), run, r)}${s.ph === 'q' ? bar(13 - s.t, 13) : `<p class="mg-sol">Richtig: ${esc(this.texts(s)[r])}</p>`}`; },
  padKey: (s, i) => `${s.i}${s.ph}${s.a[i]}`, pad(el, s, i, send, run) { choices(el, this.texts(s), i, s.a[i], s.ph === 'r' ? s.right[s.i] : -1, v => send({ q: s.i, v }), run); },
  build: Studio.build, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.045, s.ph === 'r' ? i => (s.got[i] ? 1 : -1) : null); }, camera: Studio.camera,
  onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i]); return true; } }, score: (s, i) => (s.ph === 'q' && s.a[i] >= 0 ? s.pts[i] + ' ✓' : s.got[i] && s.ph === 'r' ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
});

// ==== Was ist das? ================================================================================================
MiniGames.register({
  id: 'bild', bank: 'foto', name: 'Was ist das?', icon: '🔍', kind: 'quiz', short: 'Erkenne das verschneite Foto', ctl: { type: 'pad', hint: 'Tippe, sobald du es erkennst. Du hast pro Bild nur einen Versuch.' }, text: 'Ein Foto liegt unter Schnee und wird langsam frei. Manches kennt jeder, manches ist richtig knifflig. Je früher du es richtig erkennst, desto mehr Punkte bekommst du.',
  // op: Reihenfolge der Antworten, 0 = richtig, 1 bis 3 = die falschen
  make(n) { const qs = drawQuestions('foto', 4), op = qs.map(() => shuffled([0, 1, 2, 3])); return { ...askState(n), qs, op, or: Math.floor(Math.random() * 1e6), right: op.map(o => o.indexOf(0)) }; },
  step: (s, dt, I, E) => answerStep(s, dt, I, E, 16, 3, at => Math.max(3, Math.round(12 - at * 0.6))), bot: (s, i, E) => askBot(s, i, E, 0.72, 5.5, 13),
  texts: s => s.op[s.i].map(k => QUESTIONS.foto[s.qs[s.i]][1 + k]),
  panel(s, run) {
    const right = s.ph === 'r' ? s.right[s.i] : -1;
    return `<small>Bild ${s.i + 1} von ${s.qs.length}</small><div class="mg-pic"><img src="img/${QUESTIONS.foto[s.qs[s.i]][0]}.jpg" alt="" decoding="sync"><div>${'<i></i>'.repeat(49)}</div></div>${answerList(this.texts(s), run, right)}${right >= 0 ? `<p class="mg-sol">${[QUESTIONS.foto[s.qs[s.i]][1], QUESTIONS.foto[s.qs[s.i]][5]].filter(Boolean).join(': ')}</p>` : ''}`;
  },
  // Schnee wegnehmen, ohne das Foto neu aufzubauen
  live(s, el) {
    const pic = el.querySelector('.mg-pic'), open = s.ph === 'r' ? 49 : Math.floor(clamp((s.t - 0.6) / 14, 0, 1) * 46); if (!pic || +pic.dataset.n === open) return; pic.dataset.n = open;
    const r = seeded(s.or + s.i * 99), free = new Set([...Array(49).keys()].map(k => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, open).map(v => v[1])); [...pic.lastElementChild.children].forEach((t, k) => t.classList.toggle('off', free.has(k)));
  },
  padKey: (s, i) => `${s.i}${s.ph}${s.a[i]}`, pad(el, s, i, send, run) { choices(el, this.texts(s), i, s.a[i], s.ph === 'r' ? s.right[s.i] : -1, v => send({ q: s.i, v }), run); },
  build(G, s) { Studio.build(G); G.pre = preload(s.qs.map(q => QUESTIONS.foto[q][0])); }, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.045, s.ph === 'r' ? i => (s.got[i] ? 1 : -1) : null); }, camera: Studio.camera,
  onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i]); return true; } }, score: (s, i) => (s.ph === 'q' && s.a[i] >= 0 ? s.pts[i] + ' ✓' : s.got[i] && s.ph === 'r' ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
});

// ==== Schätzfrage ======================================================================================================
MiniGames.register({
  id: 'schaetz', bank: 'schaetz', name: 'Schätzfrage', icon: '📏', kind: 'quiz', short: 'Wer liegt am nächsten dran?', ctl: { type: 'pad', hint: 'Zieh den Regler auf deine Schätzung und tippe auf „Fertig“.' }, text: 'Fünf Schätzfragen. Wer am nächsten dran ist, bekommt vier Punkte, danach gibt es zwei und einen.',
  make: n => ({ i: 0, ph: 'q', t: 0, qs: drawQuestions('schaetz', 5), v: Array(n).fill(null), f: Array(n).fill(false), got: Array(n).fill(0), pts: Array(n).fill(0) }),
  step(s, dt, I, E) {
    s.t += dt; const [, sol, min, max] = QUESTIONS.schaetz[s.qs[s.i]];
    if (s.ph === 'q') {
      I.forEach((x, i) => { if (!s.f[i] && x.a && x.a.q === s.i && Number.isFinite(x.a.v)) { s.v[i] = clamp(x.a.v, min, max); s.f[i] = !!x.a.f; } });
      if (s.t > 20 || s.f.every(Boolean)) { s.ph = 'r'; s.t = 0; const off = s.v.map(v => (v === null ? Infinity : Math.abs(v - sol))); s.got = off.map(o => (o === Infinity ? 0 : [4, 2, 1][off.filter(q => q < o).length] || 0)); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal'); }
    } else if (s.t > 5) { if (s.i + 1 >= s.qs.length) return true; s.i++; s.ph = 'q'; s.t = 0; s.v.fill(null); s.f.fill(false); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
    return false;
  },
  bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i], [, sol, min, max, st] = QUESTIONS.schaetz[s.qs[s.i]]; m.plan ||= { at: rnd(4, 11), v: clamp(Math.round((sol + (Math.random() + Math.random() + Math.random() - 1.5) * (max - min) * 0.26) / st) * st, min, max) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v, f: true } } : {}; },
  panel(s, run) { const [q, sol, , , , u] = QUESTIONS.schaetz[s.qs[s.i]]; return `<small>Frage ${s.i + 1} von ${s.qs.length}</small>${frage(q)}${s.ph === 'q' ? bar(20 - s.t, 20) : `<p class="mg-sol">${this.year(s) ? sol : fmt(sol)} ${u}</p><ol class="mg-guess">${run.players.map((p, i) => i).sort((a, b) => s.got[b] - s.got[a]).map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b>${s.v[i] === null ? 'nichts' : this.year(s) ? s.v[i] : fmt(s.v[i])}</li>`).join('')}</ol>`}`; },
  satz: s => (s.ph === 'q' ? QUESTIONS.schaetz[s.qs[s.i]][0] : null),
  year: s => /Jahr/.test(QUESTIONS.schaetz[s.qs[s.i]][0]),
  padKey: (s, i) => (s.ph === 'q' ? `${s.i}${s.f[i]}` : ''),
  pad(el, s, i, send, run) {
    const q = s.i, [, , min, max, st, u] = QUESTIONS.schaetz[s.qs[q]], show = v => `${this.year(s) ? v : fmt(v)} ${u}`; if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
    if (s.f[i]) { el.insertAdjacentHTML('beforeend', `<p class="mg-done">Deine Schätzung: ${show(s.v[i])}</p>`); return; }
    const box = document.createElement('div'), out = document.createElement('output'), r = document.createElement('input'), ok = document.createElement('button'), less = document.createElement('button'), more = document.createElement('button'); let v = Math.round((min + max) / 2 / st) * st; box.className = 'mg-slide'; Object.assign(r, { type: 'range', min, max, step: st, value: v }); r.setAttribute('aria-label', 'Schätzung'); less.textContent = '−'; more.textContent = '+'; ok.textContent = 'Fertig'; ok.className = 'big'; for (const b of [ok, less, more]) b.type = 'button';
    const set = (x, tell = true) => { v = clamp(x, min, max); r.value = v; out.textContent = show(v); if (tell) send({ q, v, f: false }); }; r.oninput = () => set(+r.value); less.onclick = () => set(v - st); more.onclick = () => set(v + st); ok.onclick = () => { Sound.play('tap'); send({ q, v, f: true }); }; set(v, false); box.append(out, less, r, more, ok); el.append(box);
  },
  build: Studio.build, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.2, s.ph === 'r' ? i => (s.got[i] >= 4 ? 1 : s.got[i] ? 0 : -1) : null); }, camera: Studio.camera,
  onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] > 1); return true; } }, score: (s, i) => (s.ph === 'q' && s.f[i] ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
});

// ==== Wahr oder falsch =====================================================================================================
(() => {
  const X = 9.4, D = 3.6, READ = 9, N = 5;
  MiniGames.register({
    id: 'wahr', bank: 'wahr', name: 'Wahr oder falsch', icon: '⚖️', kind: 'quiz', short: 'Lauf auf die richtige Platte', ctl: { type: 'stick', hint: 'Lauf nach links für „Wahr“ und nach rechts für „Falsch“.' }, text: 'Lies die Behauptung und stell dich auf die richtige Eisplatte, bevor die Zeit um ist. Die falsche Platte bricht ein.',
    make: n => ({ i: 0, ph: 'q', t: 0, qs: drawQuestions('wahr', N), sc: Array(n).fill(0), p: Array.from({ length: n }, (_, i) => MG.man((i - (n - 1) / 2) * 1.6, 0.4, { vy: 0, down: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; const right = QUESTIONS.wahr[s.qs[s.i]][1], side = p => p.x < 0;
      if (s.ph === 'q') { s.p.forEach((p, i) => { MG.drive(p, I[i], 6, 12, dt); MG.bounds(p, X, D); }); MG.apart(s.p, 1.15); if (s.t > READ) { s.ph = 'r'; s.t = 0; s.p.forEach((p, i) => { if (Math.abs(p.x) < 1.2) p.x = side(p) ? -1.4 : 1.4; if (side(p) === right) s.sc[i]++; else { p.down = 1; p.vy = 2; } }); E.ev('drop', { x: right ? 5 : -5, y: -1, z: 0 }); } }
      else if (s.ph === 'r') { s.p.forEach(p => { if (p.down && p.y > -9) { p.vy -= 18 * dt; p.y += p.vy * dt; } }); if (s.t > 3.8) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.p.forEach((p, i) => { p.x = (i - (s.p.length - 1) / 2) * 1.6; p.z = 0.4; p.y = p.vx = p.vz = p.down = 0; }); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); } }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i]; m.plan ||= { at: rnd(2, 6.5), x: (Math.random() < 0.64 ? QUESTIONS.wahr[s.qs[s.i]][1] : Math.random() < 0.5) ? -rnd(3, 7) : rnd(3, 7), z: rnd(-2, 2.5) }; return s.t > m.plan.at ? MG.toward(s.p[i], m.plan.x, m.plan.z, 0.3) : {}; },
    frueh: true, satz: s => (s.ph === 'q' ? QUESTIONS.wahr[s.qs[s.i]][0] : null),
    panel(s) { const [t, ok, why] = QUESTIONS.wahr[s.qs[s.i]]; return `<small>${s.i + 1} von ${N}</small>${frage(t)}${s.ph === 'q' ? bar(READ - s.t, READ) : `<p class="mg-sol">${ok ? 'Wahr' : 'Falsch'}! ${esc(why)}</p>`}`; },
    build(G) {
      G.ground.material.color.set(0x1c5c9e); G.ground.position.y = -3; G.ground.material.roughness = 0.25; const word = (t, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(256, (g, S) => { g.fillStyle = c; g.font = '900 74px "Lilita One", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, S / 2, S / 2); }) })); m.position.y = 0.03; return m; };
      G.plates = [['WAHR', '#0d6b41', 0xc9f2dc, -5.4], ['FALSCH', '#a5162c', 0xffd3da, 5.4]].map(([t, c, col, x]) => { const g = new THREE.Group(); g.position.x = x; const parts = []; for (let k = 0; k < 6; k++) { const m = G.mesh(new THREE.BoxGeometry(2.72, 0.7, 3.95), col, { roughness: 0.3 }); m.position.set((k % 3 - 1) * 2.75, -0.35, (k < 3 ? -1 : 1) * 2); g.add(m); parts.push(m); } const w = word(t, c); g.add(w); g.word = w; g.parts = parts; G.scene.add(g); return g; });
      const mid = G.mesh(new THREE.BoxGeometry(2.4, 0.6, 8), 0xf2f8ff); mid.position.set(0, -0.34, 0); Eismeer.build(G);
    },
    draw(G, s, dt) { Eismeer.draw(G); const right = QUESTIONS.wahr[s.qs[s.i]][1]; G.plates.forEach((g, k) => { const fall = s.ph === 'r' && (k === 0) !== right ? s.t : 0; g.word.visible = !fall; g.parts.forEach((m, j) => { const t = Math.max(0, fall - j * 0.05); m.position.y = -0.35 - t * t * 8; m.rotation.x = t * (j % 2 ? 1 : -1) * 0.8; m.visible = t < 1.3; }); }); s.p.forEach((p, i) => { G.place(i, p, dt, { hide: p.y < -7 }); if (s.ph === 'r' && !p.down) G.chars[i].body.position.y = Math.abs(Math.sin(G.time * 7)) * 0.7; }); },
    camera: () => ({ x: 0, y: 1.9, z: -0.6, w: 23, d: 15, pitch: 0.72 }), score: (s, i) => s.sc[i], result: s => s.sc
  });
})();

// ==== Glocken-Merkspiel ========================================================================================================
(() => {
  const COL = ['#e0263c', '#2a7be0', '#18a866', '#f2a516'], gap = len => Math.max(0.33, 0.72 - len * 0.03), time = len => 2.5 + len * 0.85;
  const lit = s => { if (s.ph !== 'show') return -1; const u = (s.t - 0.9) / gap(s.seq.length), k = Math.floor(u); return u >= 0 && k < s.seq.length && u - k < 0.72 ? s.seq[k] : -1; };
  MiniGames.register({
    id: 'glocken', name: 'Glocken-Merkspiel', icon: '🔔', kind: 'quiz', short: 'Merk dir die Reihenfolge', ctl: { type: 'pad', hint: 'Erst zuhören und zusehen, dann die Farben in derselben Reihenfolge antippen.' }, text: 'Die Glocken läuten in einer bestimmten Reihenfolge. Tippe sie genauso nach. Jede Runde kommt eine Glocke dazu. Ein Fehler, und du bist raus. Wer als Letzter übrig bleibt, gewinnt sofort.', max: 3600,
    make: n => ({ ph: 'show', t: 0, seq: [0, 0, 0].map(() => Math.floor(Math.random() * 4)), res: Array(n).fill(0), n: Array(n).fill(0), last: -1, p: Array.from({ length: n }, () => ({ out: 0 })) }),
    step(s, dt, I, E) {
      s.t += dt; const len = s.seq.length;
      if (s.ph === 'show') { const k = Math.floor((s.t - 0.9) / gap(len)); if (s.t > 0.9 && k > s.last && k < len) { s.last = k; E.ev('bell', null, s.seq[k]); } if (s.t > 0.9 + len * gap(len) + 0.15) { s.ph = 'in'; s.t = 0; } return false; }
      if (s.ph === 'in') {
        s.p.forEach((p, i) => { if (p.out || s.res[i]) return; const l = I[i].a && I[i].a.q === len && Array.isArray(I[i].a.l) ? I[i].a.l : []; s.n[i] = Math.min(l.length, len); if (l.some((v, k) => k < len && v !== s.seq[k])) { s.res[i] = 2; E.ev('coal', null, i); } else if (l.length >= len) { s.res[i] = 1; E.ev('tick', null, i); } });
        if (s.t > time(len) || s.p.every((p, i) => p.out || s.res[i])) { s.ph = 'r'; s.t = 0; s.p.forEach((p, i) => { if (!p.out && s.res[i] !== 1) p.out = len; }); } return false;
      }
      if (s.t < 1.6) return false; if (MG.alive(s).length < 2) return true;
      s.seq.push(Math.floor(Math.random() * 4)); s.ph = 'show'; s.t = 0; s.last = -1; s.res.fill(0); s.n.fill(0); E.mem.forEach(m => { m.plan = null; }); return false;
    },
    bot(s, i, E) { if (s.ph !== 'in' || s.p[i].out) return {}; const m = E.mem[i], len = s.seq.length; m.plan ||= { bad: Math.random() < (len - 1) * 0.045 ? Math.floor(rnd(1, len)) : -1, v: rnd(0.38, 0.55) }; return { a: { q: len, l: s.seq.slice(0, Math.max(0, Math.floor((s.t - 0.4) / m.plan.v))).map((v, k) => (k === m.plan.bad ? (v + 1) % 4 : v)) } }; },
    panel(s, run) { const left = MG.alive(s); return `<h3>${s.ph === 'r' && left.length === 1 ? `${esc(run.players[s.p.indexOf(left[0])].name)} bleibt übrig und gewinnt!` : s.ph === 'show' ? `Gut merken! ${s.seq.length} Glocken` : s.ph === 'in' ? 'Jetzt nachspielen!' : MG.alive(s).length ? `${s.seq.length} Glocken geschafft!` : `${s.seq.length} Glocken hat keiner geschafft`}</h3>${s.ph === 'in' ? bar(time(s.seq.length) - s.t, time(s.seq.length)) : ''}`; },
    padKey: (s, i) => (s.ph === 'in' ? `${s.seq.length}${s.p[i].out ? 'x' : ''}${s.res[i]}` : s.p[i].out ? 'raus' : 'show'),
    pad(el, s, i, send, run) {
      const out = s.p[i].out, on = s.ph === 'in' && !out && !s.res[i], q = s.seq.length, list = []; if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`); if (out || s.ph === 'in' && s.res[i]) { el.insertAdjacentHTML('beforeend', `<p class="mg-done">${out || s.res[i] === 2 ? 'Leider falsch' : 'Richtig!'}</p>`); return; }
      const grid = document.createElement('div'); grid.className = 'mg-bells' + (on ? '' : ' wait'); COL.forEach((c, k) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', ['Rot', 'Blau', 'Grün', 'Gelb'][k]); b.disabled = !on; b.onpointerdown = () => { if (b.disabled || list.length >= q) return; Sound.start(); Sound.play('bell', k); list.push(k); send({ q, l: [...list] }); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }; grid.append(b); }); el.append(grid);
    },
    build(G) {
      Studio.build(G); const shape = new THREE.LatheGeometry([[0, 1], [0.35, 0.95], [0.55, 0.6], [0.62, 0], [0.95, -0.55], [0.98, -0.68], [0.8, -0.68], [0, -0.5]].map(q => new THREE.Vector2(...q)), 28);
      G.bells = COL.map((c, i) => { const g = new THREE.Group(), m = G.mesh(shape, c, { emissive: c, emissiveIntensity: 0, roughness: 0.3, side: THREE.DoubleSide }), clap = G.mesh(GEO.ball, 0xffc62e); clap.scale.setScalar(0.2); clap.position.y = -0.8; m.add(clap); m.position.y = -1.2; g.add(m); g.m = m; g.position.set((i - 1.5) * 2.7, 7.3, -1); G.scene.add(g); return g; }); G.solid(b => { b.add(GEO.cyl, 0x8a5a3c, [0, 7.4, -1], [0, 0, Math.PI / 2], [0.13, 13, 0.13]); for (const k of [-1, 1]) b.add(GEO.cyl, 0x8a5a3c, [k * 6.3, 3.7, -1], [0, 0, 0], [0.16, 7.6, 0.16]); });
    },
    draw(G, s, dt) { const on = lit(s); G.bells.forEach((g, i) => { const m = g.m.material, k = i === on ? 1 : 0; m.emissiveIntensity += (k * 1.3 - m.emissiveIntensity) * Math.min(1, dt * 18); g.rotation.z = Math.sin(G.time * 13) * 0.32 * Math.min(1, m.emissiveIntensity); g.scale.setScalar(1 + m.emissiveIntensity * 0.12); }); Studio.draw(G, dt, i => (s.p[i].out ? 0.32 : 0.9), i => (s.p[i].out ? 0 : s.res[i] === 1 ? 1 : s.res[i] === 2 ? -1 : 0)); },
    onEvent(G, type, i) { if (type === 'tick') { if (G.players[i].local) Sound.play('star'); return true; } if (type === 'coal') { if (G.players[i].local) Sound.play('bad'); return true; } },
    camera: G => ({ x: 0, y: 3.9, z: 0, w: Studio.breit(G.players.length), d: 11.5, pitch: 0.1 }), score: (s, i) => (s.p[i].out ? `raus bei ${s.p[i].out}` : s.ph === 'in' ? `${s.n[i]}/${s.seq.length}` : 'dabei'), result: s => s.p.map(p => p.out || s.seq.length + 1)
  });
})();

// ==== Tierparade ================================================================================================================
(() => {
  // [Mehrzahl, nach „auf“, kann reiten, kann getragen]
  const ART = { hund: ['Hunde', 'Hunden', 1, 0], katze: ['Katzen', 'Katzen', 1, 0], huhn: ['Hühner', 'Hühnern', 1, 0], pinguin: ['Pinguine', 'Pinguinen', 1, 0], pferd: ['Pferde', 'Pferden', 0, 1], kuh: ['Kühe', 'Kühen', 0, 1], schaf: ['Schafe', 'Schafen', 0, 1], schwein: ['Schweine', 'Schweinen', 0, 1] };
  const ALL = Object.keys(ART), ROUNDS = 5, READ = 2.5, THINK = 14, X = 22, LANE = [[-2.5, 1, 5.2], [0, -1, 5.7], [2.5, 1, 4.8]], BACK = { pferd: 1.72, kuh: 1.5, schaf: 1.32, schwein: 1.2 }, cache = new Map();
  // Alles einer Runde folgt aus einer Zahl, so muss der Host die Tiere nicht einzeln übertragen
  function parade(seed, i) {
    const key = seed + ':' + i; if (cache.has(key)) return cache.get(key); const r = seeded(seed + i * 7919), int = (a, b) => a + Math.floor(r() * (b - a + 1)), mix = l => l.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), list = [], add = (n, a, on = null, d = 0) => { for (let k = 0; k < n; k++) list.push({ a, on, d }); };
    // Runde 1 und 2: zwei Arten zusammen oder nur eine Laufrichtung, Runde 3: Reiter oder Fußgänger, Runde 4: Reiter in einer Richtung,
    // Runde 5: Die Frage kommt erst hinterher. Von Runde zu Runde laufen die Tiere schneller und dichter
    let text, of, sol; const kind = i < 2 ? (seeded(seed)() < 0.5 === (i === 0) ? 'beide' : 'richtung') : i === 2 ? (r() < 0.65 ? 'reiter' : 'fuss') : i === 3 ? 'gemischt' : 'nachher', [a, b, c] = mix(ALL.filter(k => ART[k][2])), [m, q] = mix(ALL.filter(k => ART[k][3])), A = ART[a], B = ART[b], M = ART[m];
    if (kind === 'beide') { const x = int(3, 5), y = int(3, 5), u = int(1, 2), v = int(1, 2); sol = x + y; add(x - u, a); add(u, a, m); add(y - v, b); add(v, b, q); add(int(2, 3) + i, m); add(int(2, 3) + i, q); of = `${A[0]} und ${B[0]}`; text = `Zähle alle ${of} zusammen, auch wenn sie reiten!`; }
    if (kind === 'richtung') { const d = r() < 0.5 ? 1 : -1, where = d > 0 ? 'rechts' : 'links'; sol = int(4, 7); add(sol, a, null, d); add(int(3, 5) + i, a, null, -d); add(int(2, 4) + i, b, null, d); add(int(1, 3), b, null, -d); add(int(1, 2), m, null, d); add(int(1, 2), m, null, -d); of = `${A[0]} nach ${where}`; text = `Zähle nur die ${A[0]}, die nach ${where} laufen!`; }
    if (kind === 'reiter') { sol = int(4, 7); add(sol, a, m); add(int(2, 4), a, q); add(int(2, 4), b, m); add(int(1, 2), b, q); add(int(1, 2), a); add(int(1, 2), m); of = `${A[0]} auf ${M[1]}`; text = `Zähle alle ${A[0]}, die auf ${M[1]} reiten!`; }
    if (kind === 'fuss') { sol = int(4, 7); add(sol, a); add(int(2, 4), a, m); add(int(2, 3), a, q); add(int(2, 3), b); add(int(2, 3), b, m); of = `${A[0]} zu Fuß`; text = `Zähle nur die ${A[0]}, die selbst laufen!`; }
    if (kind === 'gemischt') { const d = r() < 0.5 ? 1 : -1, where = d > 0 ? 'rechts' : 'links'; sol = int(4, 7); add(sol, a, m, d); add(int(3, 5), a, m, -d); add(int(2, 3), a, q, d); add(int(2, 3), b, m, d); add(int(1, 2), b, m, -d); add(int(1, 2), a, null, d); add(int(1, 2), m, null, d); of = `${A[0]} auf ${M[1]} nach ${where}`; text = `Zähle nur die ${A[0]}, die auf ${M[1]} nach ${where} reiten!`; }
    if (kind === 'nachher') { const n = [int(3, 5), int(3, 4), int(2, 4), int(2, 3), int(1, 3), int(3, 5)], ask = int(0, 4); add(n[5], c, q); add(n[0], a); add(n[1], a, m); add(n[2], b, m); add(n[3], b); add(n[4], m); sol = [n[0], n[1], n[2] + n[3], n[1] + n[2] + n[4], n[5]][ask]; of = [`${A[0]} zu Fuß`, `${A[0]} auf ${M[1]}`, `${B[0]} insgesamt`, `${M[0]} insgesamt`, `${ART[c][0]} insgesamt`][ask]; text = 'Merk dir alles! Die Frage kommt erst danach.'; }
    const next = LANE.map(() => 0), flip = r() < 0.5 ? 1 : -1, fast = [1.25, 1.4, 1.55, 1.7, 1.6][i], room = 3.9 - i * 0.1; let end = 0;
    for (const o of mix(list)) { const l = next.map((n, k) => [n, k]).filter(([, k]) => !o.d || LANE[k][1] * flip === o.d).sort((x, y) => x[0] - y[0])[0][1], v = LANE[l][2] * fast; o.l = l; o.v = v; o.d = LANE[l][1] * flip; o.t = next[l] + r() * 0.35; next[l] = o.t + room / v + r() * (0.4 - i * 0.05); end = Math.max(end, o.t + X * 2 / v); }
    const out = { text, of, sol, list, end: end - 0.2 }; if (cache.size > 40) cache.clear(); cache.set(key, out); return out;
  }
  // Tiere schauen nach +x, Füße bei y = 0
  function animal(b, k) {
    const B = GEO.ball, dark = 0x20233c, white = 0xffffff, legs = (c, x, z, h, w) => { for (const p of [-1, 1]) for (const q of [-1, 1]) b.add(GEO.cyl, c, [p * x, h / 2, q * z], [0, 0, p * 0.12], [w, h, w]); }, eye = (x, y, z, s = 0.07) => { for (const q of [-1, 1]) b.add(B, dark, [x, y, q * z], [0, 0, 0], s); };
    if (k === 'pferd') { const c = 0x8a4f2a, m = 0x3b2218; legs(c, 0.62, 0.24, 1.1, 0.11); b.add(B, c, [0, 1.3, 0], [0, 0, 0], [0.98, 0.46, 0.42]).add(GEO.cyl, c, [0.95, 1.85, 0], [0, 0, -0.55], [0.22, 1.1, 0.2]).add(B, c, [1.38, 2.32, 0], [0, 0, -0.55], [0.46, 0.22, 0.2]).add(B, 0xd9b08c, [1.68, 2.12, 0], [0, 0, 0], [0.17, 0.15, 0.16]).add(GEO.cyl, m, [-1.05, 1.15, 0], [0, 0, -0.5], [0.13, 0.95, 0.13]); for (let i = 0; i < 5; i++) b.add(B, m, [0.62 + i * 0.13, 1.8 + i * 0.19, 0], [0, 0, 0], [0.16, 0.2, 0.1]); for (const q of [-1, 1]) b.add(GEO.cone, c, [1.16, 2.62, q * 0.12], [0, 0, 0], [0.07, 0.26, 0.07]); eye(1.44, 2.42, 0.18); }
    if (k === 'kuh') { legs(white, 0.58, 0.28, 0.75, 0.13); b.add(B, white, [0, 1.08, 0], [0, 0, 0], [0.98, 0.52, 0.5]).add(B, dark, [-0.35, 1.25, 0.2], [0, 0, 0], [0.36, 0.3, 0.33]).add(B, dark, [0.35, 1.2, -0.2], [0, 0, 0], [0.3, 0.34, 0.33]).add(B, dark, [0.3, 1.02, 0.34], [0, 0, 0], [0.22, 0.24, 0.17]).add(B, white, [1.1, 1.5, 0], [0, 0, 0], [0.36, 0.33, 0.29]).add(B, 0xffa9b8, [1.38, 1.38, 0], [0, 0, 0], [0.2, 0.2, 0.24]).add(B, 0xffa9b8, [-0.15, 0.6, 0], [0, 0, 0], [0.22, 0.16, 0.2]).add(GEO.cyl, white, [-1, 1.05, 0], [0, 0, -0.25], [0.04, 0.75, 0.04]).add(B, dark, [-1.08, 0.68, 0], [0, 0, 0], 0.1); for (const q of [-1, 1]) b.add(GEO.cone, 0xf2dfb4, [1.05, 1.9, q * 0.2], [q * 0.4, 0, 0], [0.07, 0.3, 0.07]).add(B, dark, [0.98, 1.62, q * 0.36], [q * 0.5, 0, 0], [0.09, 0.09, 0.18]); eye(1.28, 1.6, 0.21); }
    if (k === 'schaf') { const f = 0xfaf6ec; legs(dark, 0.4, 0.2, 0.6, 0.085); for (const [x, y, z, r] of [[0, 0.95, 0, 0.55], [-0.42, 0.92, 0.12, 0.42], [0.42, 0.95, -0.1, 0.42], [-0.25, 1.12, -0.24, 0.36], [0.25, 1.12, 0.24, 0.36], [0, 0.82, 0.32, 0.36], [0, 0.82, -0.32, 0.36], [-0.72, 0.98, 0, 0.17]]) b.add(B, f, [x, y, z], [0, 0, 0], r); b.add(B, 0x2f2a3a, [0.95, 1.12, 0], [0, 0, -0.35], [0.33, 0.24, 0.21]).add(B, f, [0.78, 1.36, 0], [0, 0, 0], 0.21); for (const q of [-1, 1]) b.add(B, 0x2f2a3a, [0.8, 1.18, q * 0.29], [0, 0, 0], [0.07, 0.07, 0.17]).add(B, white, [1.08, 1.2, q * 0.17], [0, 0, 0], 0.06); }
    if (k === 'schwein') { const c = 0xf59bb0, d = 0xe07b95; legs(d, 0.38, 0.22, 0.45, 0.11); b.add(B, c, [0, 0.8, 0], [0, 0, 0], [0.76, 0.5, 0.48]).add(B, c, [0.72, 0.95, 0], [0, 0, 0], [0.36, 0.34, 0.33]).add(GEO.cyl, d, [1.06, 0.88, 0], [0, 0, Math.PI / 2], [0.16, 0.16, 0.16]).add(GEO.ring, d, [-0.8, 0.95, 0], [0, 0, 0], [0.11, 0.11, 0.2]); for (const q of [-1, 1]) b.add(GEO.cone, d, [0.68, 1.3, q * 0.2], [q * 0.3, 0, -0.4], [0.12, 0.24, 0.06]); eye(0.98, 1.06, 0.17, 0.06); }
    if (k === 'hund') { const c = 0xc98a45, d = 0x7a4a22; legs(c, 0.3, 0.15, 0.42, 0.085); b.add(B, c, [0, 0.62, 0], [0, 0, 0], [0.52, 0.28, 0.26]).add(B, c, [0.52, 1, 0], [0, 0, 0], [0.3, 0.28, 0.26]).add(B, 0xf3dcb8, [0.78, 0.92, 0], [0, 0, 0], [0.2, 0.14, 0.15]).add(B, dark, [0.95, 0.97, 0], [0, 0, 0], 0.07).add(GEO.cyl, c, [-0.56, 0.86, 0], [0, 0, 0.6], [0.06, 0.46, 0.06]).add(GEO.ring, 0xd8203a, [0.36, 0.8, 0], [0, Math.PI / 2, 0], [0.19, 0.19, 0.4]); for (const q of [-1, 1]) b.add(B, d, [0.44, 0.96, q * 0.27], [q * -0.15, 0, 0], [0.12, 0.26, 0.06]); eye(0.72, 1.1, 0.13, 0.055); }
    if (k === 'katze') { const c = 0x7d84a6, d = 0x5b6186; legs(c, 0.26, 0.12, 0.4, 0.065); b.add(B, c, [0, 0.58, 0], [0, 0, 0], [0.45, 0.23, 0.21]).add(B, c, [0.45, 0.95, 0], [0, 0, 0], [0.27, 0.26, 0.27]).add(B, white, [0.64, 0.87, 0], [0, 0, 0], [0.11, 0.09, 0.13]).add(B, 0xff8fa3, [0.75, 0.9, 0], [0, 0, 0], 0.04).add(GEO.cyl, d, [-0.47, 0.98, 0], [0, 0, 0.12], [0.055, 0.85, 0.055]).add(B, white, [-0.52, 1.42, 0], [0, 0, 0], 0.09); for (const q of [-1, 1]) b.add(GEO.cone, d, [0.42, 1.27, q * 0.16], [q * 0.15, 0, 0], [0.1, 0.26, 0.09]); eye(0.67, 1.02, 0.12, 0.05); }
    if (k === 'huhn') { const y = 0xf2a516; b.add(B, white, [0, 0.62, 0], [0, 0, 0.15], [0.42, 0.36, 0.33]).add(B, white, [0.32, 1, 0], [0, 0, 0], [0.21, 0.27, 0.2]).add(GEO.cone, y, [0.57, 1, 0], [0, 0, -Math.PI / 2], [0.08, 0.2, 0.08]).add(B, 0xd8203a, [0.53, 0.84, 0], [0, 0, 0], [0.06, 0.1, 0.05]).add(GEO.cone, white, [-0.42, 0.88, 0], [0, 0, 0.7], [0.17, 0.45, 0.14]); for (let i = 0; i < 3; i++) b.add(B, 0xd8203a, [0.2 + i * 0.11, 1.28, 0], [0, 0, 0], [0.07, 0.11, 0.05]); for (const q of [-1, 1]) b.add(GEO.cyl, y, [0, 0.16, q * 0.13], [0, 0, 0], [0.035, 0.34, 0.035]).add(B, y, [0.06, 0.03, q * 0.13], [0, 0, 0], [0.14, 0.03, 0.08]).add(B, 0xe4e9f6, [-0.04, 0.64, q * 0.3], [0, 0, 0.2], [0.27, 0.19, 0.08]); eye(0.45, 1.08, 0.13, 0.045); }
    if (k === 'pinguin') { const c = 0x2b3566, y = 0xff9a2b; b.add(B, c, [0, 0.62, 0], [0, 0, 0], [0.36, 0.56, 0.38]).add(B, white, [0.1, 0.56, 0], [0, 0, 0], [0.31, 0.46, 0.3]).add(B, c, [0.03, 1.17, 0], [0, 0, 0], 0.29).add(B, white, [0.14, 1.15, 0], [0, 0, 0], [0.2, 0.2, 0.22]).add(GEO.cone, y, [0.42, 1.12, 0], [0, 0, -Math.PI / 2], [0.08, 0.24, 0.09]); for (const q of [-1, 1]) b.add(B, c, [0, 0.68, q * 0.4], [q * -0.3, 0, 0], [0.14, 0.33, 0.06]).add(B, y, [0.12, 0.05, q * 0.16], [0, 0, 0], [0.18, 0.05, 0.11]); eye(0.31, 1.22, 0.12, 0.05); }
  }
  const pts = off => (off === 0 ? 3 : off === 1 ? 1 : 0);
  MiniGames.register({
    moving: s => s.ph === 'go', id: 'parade', name: 'Tier\u00adparade', icon: '🐴', kind: 'quiz', max: 400, short: 'Zähle die richtigen Tiere', ctl: { type: 'pad', hint: 'Erst nur zuschauen und zählen, danach die Zahl antippen.' }, text: 'Tiere laufen über die Straße, manche reiten sogar aufeinander. Lies die Aufgabe und zähle genau mit. Fünf Runden, und jede ist schwieriger als die davor. In der letzten kommt die Frage erst, wenn alle Tiere vorbei sind. Genau richtig gibt drei Punkte, um eins daneben noch einen.',
    make: n => ({ i: 0, ph: 'read', t: 0, seed: 1 + Math.floor(Math.random() * 1e6), a: Array(n).fill(-1), got: Array(n).fill(0), pts: Array(n).fill(0) }),
    step(s, dt, I, E) {
      s.t += dt; const P = parade(s.seed, s.i), to = ph => { s.ph = ph; s.t = 0; };
      if (s.ph === 'read') { if (s.t > READ) to('go'); } else if (s.ph === 'go') { if (s.t > P.end) { to('q'); E.ev('ask'); } }
      else if (s.ph === 'q') { I.forEach((x, i) => { if (s.a[i] < 0 && x.a && x.a.q === s.i && x.a.v >= 0 && x.a.v < 12) s.a[i] = x.a.v; }); if (s.t > THINK || s.a.every(v => v >= 0) && s.t > 0.6) { to('r'); s.a.forEach((v, i) => { s.got[i] = v < 0 ? 0 : pts(Math.abs(v - P.sol)); s.pts[i] += s.got[i]; }); E.ev('reveal'); } }
      else if (s.t > 4.5) { if (s.i + 1 >= ROUNDS) return true; s.i++; to('read'); s.a.fill(-1); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i], u = Math.random() + s.i * 0.06 - 0.12; m.plan ||= { at: rnd(1.5, 4.5), v: Math.max(0, parade(s.seed, s.i).sol + (u < 0.4 ? 0 : u < 0.65 ? 1 : u < 0.9 ? -1 : 2)) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v } } : {}; },
    satz: s => (s.ph === 'read' ? parade(s.seed, s.i).text : s.ph === 'q' ? `Wie viele ${parade(s.seed, s.i).of}?` : null), satzKey: s => s.i + (s.ph === 'q' ? 'q' : ''),
    panel(s, run) { const P = parade(s.seed, s.i); return `<small>Runde ${s.i + 1} von ${ROUNDS}</small>${s.ph === 'r' ? `<h3>Es waren ${P.sol} ${P.of}</h3>` : frage(s.ph === 'q' ? `Wie viele ${P.of}?` : P.text)}${s.ph === 'q' && s.t > THINK - 10 ? bar(THINK - s.t, 10) : s.ph === 'r' ? `<ol class="mg-guess">${run.players.map((p, i) => `<li style="--c:${p.color}"><b>${esc(p.name)}</b>${s.a[i] < 0 ? 'nichts' : s.a[i]}</li>`).join('')}</ol>` : ''}`; },
    padKey: (s, i) => (s.ph === 'q' ? `${s.i}${s.a[i]}` : ''),
    pad(el, s, i, send, run) {
      if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`); if (s.a[i] >= 0) { el.insertAdjacentHTML('beforeend', `<p class="mg-done">Deine Antwort: ${s.a[i]}</p>`); return; }
      const g = document.createElement('div'), q = s.i; g.className = 'mg-nums'; for (let v = 0; v < 12; v++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => { Sound.start(); Sound.play('tap'); g.querySelectorAll('button').forEach(x => { x.disabled = true; }); b.classList.add('mine'); send({ q, v }); }; g.append(b); } el.append(g);
    },
    build(G) {
      G.trees(Array.from({ length: 26 }, (_, i) => [(i - 12.5) * 2.1 + Math.sin(i * 9) * 0.7, -10.5 - (i * 7 % 5) * 1.5, 1.2 + (i * 3 % 4) * 0.25]));
      G.solid(b => { b.add(GEO.box, 0x5a6178, [0, 0.01, 0], [0, 0, 0], [70, 0.05, 8.4]); for (const z of [-1, 1]) { b.add(GEO.box, 0xffffff, [0, 0.12, z * 4.45], [0, 0, 0], [70, 0.3, 0.6]); for (let x = -34; x < 35; x += 3) b.add(GEO.box, 0xf3f6ff, [x, 0.045, z * 1.25], [0, 0, 0], [1.5, 0.02, 0.16]); } }, { flat: true });
      const many = G.players.length, k = many > 4 ? 0.93 : 1; G.posts = G.players.map((p, i) => { const x = (i - (many - 1) / 2) * (many > 4 ? Studio.gap(many) : 3.1); G.solid(b => b.at(x, 0, -6.6).add(MG.disc, 0xd9effc, [0, 0.35, 0], [0, 0, 0], [1.05 * k, 0.7, 1.05 * k]).add(MG.disc, p.color, [0, 0.72, 0], [0, 0, 0], [1.12 * k, 0.12, 1.12 * k])); return x; });
      G.zoo = {}; for (const k of ALL) G.zoo[k] = G.solid(b => animal(b.at(), k), { keep: true }); G.herd = null;
    },
    draw(G, s, dt) {
      const P = parade(s.seed, s.i); if (G.round !== s.i) { G.round = s.i; if (G.herd) G.scene.remove(G.herd); G.herd = new THREE.Group(); G.scene.add(G.herd); P.list.forEach(o => { const g = new THREE.Group(), low = G.zoo[o.on || o.a].clone(); g.add(low); if (o.on) { const top = G.zoo[o.a].clone(); top.position.set(-0.1, BACK[o.on] - 0.22, 0); g.add(top); } g.scale.setScalar(1.12); g.rotation.y = o.d > 0 ? 0 : Math.PI; G.herd.add(g); }); }
      G.herd.children.forEach((g, k) => { const o = P.list[k], z = LANE[o.l][0], dir = o.d, x = -X + (s.t - o.t) * o.v; g.visible = s.ph === 'go' && x > -X && x < X; if (!g.visible) return; const w = (s.t + k) * 9; g.position.set(x * dir, Math.abs(Math.sin(w)) * 0.16, z); g.rotation.z = Math.sin(w) * 0.05; });
      G.players.forEach((p, i) => { const v = s.ph === 'r' ? (s.got[i] === 3 ? 1 : s.got[i] ? 0 : -1) : 0; G.place(i, { x: G.posts[i], y: 0.78, z: -6.6, r: 0 }, dt, { still: true, noRing: true }); const b = G.chars[i].body; Studio.feel(G, b, v); if (v >= 0) b.rotation.y = s.ph === 'go' ? Math.sin(G.time * 1.6 + i) * 0.5 : 0; });
    },
    onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] === 3); return true; } },
    camera: () => ({ x: 0, y: 1.6, z: -0.6, w: 18, d: 13.5, pitch: 0.42 }), score: (s, i) => (s.ph === 'q' && s.a[i] >= 0 ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
  });
})();