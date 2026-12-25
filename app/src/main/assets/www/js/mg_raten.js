// „Was kostet das?“ und „Sortieren“. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Benutzt Studio, bar(), soundFor() und shuffled() aus mg_quiz.js, preload() aus mg_buzzer.js, Inhalte aus preise.js und sortieren.js.
'use strict';

// ==== Was kostet das? ==============================================================================================
(() => {
  // Der Regler springt über glatte Preise: je Zehnerschritt diese 30 Werte, los geht es bei 0,10
  const NICE = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 33, 36, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95], SPAN = 90, TIME = 24, SHOW = 6.5, N = 6;
  const value = k => +(NICE[k % 30] * 10 ** (Math.floor(k / 30) - 2)).toPrecision(2), Q = s => QUESTIONS.preis[s.qs[s.i]], off = (k, price) => Math.abs(Math.log(value(k) / price));
  const nearest = price => { let best = 0; for (let k = 1; k < 420; k++) if (off(k, price) < off(best, price)) best = k; return best; };
  const de = (v, d) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const price = (v, u) => `${v >= 1e9 ? `${+(v / 1e9).toPrecision(4)}`.replace('.', ',') + (v === 1e9 ? ' Milliarde' : ' Milliarden') : v >= 1e6 ? `${+(v / 1e6).toPrecision(4)}`.replace('.', ',') + (v === 1e6 ? ' Million' : ' Millionen') : v % 1 ? de(v, 2) : v.toLocaleString('de-DE')} ${u}`;
  MiniGames.register({
    id: 'preis', bank: 'preis', name: 'Was kostet das?', icon: '🏷️', kind: 'quiz', max: 300, short: 'Schätze den Preis', ctl: { type: 'pad', hint: 'Zieh den Regler auf deinen Preis und tippe auf „Fertig“.' },
    text: 'Von der Maß Bier bis zum Dinosaurier: Sechs Dinge, und du schätzt, was sie kosten oder gekostet haben. Wer am nächsten dran ist, bekommt vier Punkte, danach gibt es zwei und einen. Ein Volltreffer bringt zwei extra.',
    // lo: Anfang des Reglers, zufällig, damit seine Mitte nichts verrät
    make: n => { const qs = drawQuestions('preis', N); return { i: 0, ph: 'q', t: 0, qs, lo: qs.map(q => Math.max(0, nearest(QUESTIONS.preis[q].price) - 12 - Math.floor(Math.random() * (SPAN - 24)))), v: Array(n).fill(null), f: Array(n).fill(false), got: Array(n).fill(0), top: Array(n).fill(false), pts: Array(n).fill(0) }; },
    step(s, dt, I, E) {
      s.t += dt; const lo = s.lo[s.i];
      if (s.ph === 'q') {
        I.forEach((x, i) => { if (!s.f[i] && x.a && x.a.q === s.i && Number.isFinite(x.a.v)) { s.v[i] = clamp(Math.round(x.a.v), lo, lo + SPAN); s.f[i] = !!x.a.f; } });
        if (s.t > TIME || s.f.every(Boolean)) {
          s.ph = 'r'; s.t = 0; const p = Q(s).price, d = s.v.map(v => (v === null ? Infinity : +off(v, p).toFixed(6)));
          s.top = d.map(x => x < 0.105); s.got = d.map((x, i) => (x === Infinity ? 0 : ([4, 2, 1][d.filter(y => y < x).length] || 0) + (s.top[i] ? 2 : 0))); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal');
        }
      } else if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.v.fill(null); s.f.fill(false); s.got.fill(0); s.top.fill(false); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i], lo = s.lo[s.i]; m.plan ||= { at: rnd(5, 13), v: clamp(Math.round(nearest(Q(s).price) + (Math.random() + Math.random() + Math.random() - 1.5) * 32), lo, lo + SPAN) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v, f: true } } : {}; },
    satz: s => (s.ph === 'q' ? Q(s).q : null),
    panel(s, run) {
      const q = Q(s), r = s.ph === 'r';
      return `<small>Preis ${s.i + 1} von ${N}</small><div class="mg-ware"><img src="img/${q.foto}.jpg" alt=""><div>${frage(q.q)}${r ? `<p class="mg-sol">${price(q.price, q.unit)}</p><p>${esc(q.why)}</p>` : ''}</div></div>${r ? `<ol class="mg-guess">${run.players.map((p, i) => i).sort((a, b) => s.got[b] - s.got[a]).map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b>${s.v[i] === null ? 'nichts' : price(value(s.v[i]), q.unit)}${s.top[i] ? ' 🎯' : ''}</li>`).join('')}</ol>` : bar(TIME - s.t, TIME)}`;
    },
    padKey: (s, i) => (s.ph === 'q' ? `${s.i}${s.f[i]}` : ''),
    pad(el, s, i, send, run) {
      const q = s.i, lo = s.lo[q], u = Q(s).unit, show = k => price(value(k), u); if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
      if (s.f[i]) { el.insertAdjacentHTML('beforeend', `<p class="mg-done">Dein Preis: ${show(s.v[i])}</p>`); return; }
      const box = document.createElement('div'); box.className = 'mg-slide'; box.innerHTML = `<output></output><button type="button" aria-label="weniger">−</button><input type="range" min="${lo}" max="${lo + SPAN}" step="1" aria-label="Preis"><button type="button" aria-label="mehr">+</button><button type="button" class="big">Fertig</button>`;
      const [out, less, r, more, ok] = box.children; let v = lo + SPAN / 2;
      const set = (x, tell = true) => { v = clamp(x, lo, lo + SPAN); r.value = v; out.textContent = show(v); if (tell) send({ q, v, f: false }); };
      r.oninput = () => set(+r.value); less.onclick = () => set(v - 1); more.onclick = () => set(v + 1); ok.onclick = () => { Sound.play('tap'); send({ q, v, f: true }); }; set(v, false); el.append(box);
    },
    build(G, s) { Studio.build(G); G.pre = preload(s.qs.map(q => QUESTIONS.preis[q].foto)); }, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.09, s.ph === 'r' ? i => (s.got[i] >= 4 ? 1 : s.got[i] ? 0 : -1) : null); }, camera: Studio.camera,
    onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] > 1); return true; } }, score: (s, i) => (s.ph === 'q' && s.f[i] ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
  });
})();

// ==== Sortieren ========================================================================================================
(() => {
  const TIME = 35, SHOW = 7, N = 5, Q = s => QUESTIONS.sortier[s.qs[s.i]], item = (s, k) => Q(s).l[s.op[s.i][k]];
  // Fünf Einträge, die alle weit genug auseinanderliegen
  function five(q) {
    const { l, gap } = QUESTIONS.sortier[q], g = +gap.slice(1), far = (a, b) => (gap[0] === 'x' ? Math.max(a, b) / Math.min(a, b) >= g : Math.abs(a - b) >= g);
    for (let k = 0; k < 200; k++) { const out = []; for (const i of shuffled([...l.keys()])) if (out.length < 5 && out.every(j => far(l[i][1], l[j][1]))) out.push(i); if (out.length === 5) return out; } throw Error('Zu wenig Auswahl: ' + QUESTIONS.sortier[q].t);
  }
  const order = s => [0, 1, 2, 3, 4].sort((a, b) => item(s, a)[1] - item(s, b)[1]);
  const show = (v, u) => (u === 'Jahr' ? (v < 0 ? `${-v} v. Chr.` : `${v}`) : `${v.toLocaleString('de-DE', { maximumFractionDigits: 3 })} ${u}`.trim());
  // Zehn Paare gibt es: Geraten sind meist fünf richtig, darum zählen erst die darüber. Fehlerfrei gibt zwei extra
  function points(s, l) { let ok = 0; for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (item(s, l[a])[1] < item(s, l[b])[1]) ok++; return ok === 10 ? 7 : Math.max(0, ok - 5); }
  MiniGames.register({
    id: 'sortieren', bank: 'sortier', name: 'Sortieren', icon: '🔢', kind: 'quiz', max: 300, short: 'Bring fünf Dinge in die richtige Reihenfolge', ctl: { type: 'pad', hint: 'Tippe die fünf Dinge der Reihe nach an und dann auf „Fertig“. Noch einmal antippen nimmt etwas zurück.' },
    text: 'Fünf Dinge gehören in die richtige Reihenfolge, zum Beispiel Flüsse nach ihrer Länge. Je besser deine Reihenfolge stimmt, desto mehr Punkte bekommst du, höchstens vier. Ganz ohne Fehler sind es sieben.',
    make: n => { const qs = drawQuestions('sortier', N); return { i: 0, ph: 'q', t: 0, qs, op: qs.map(five), l: Array.from({ length: n }, () => []), f: Array(n).fill(false), got: Array(n).fill(0), pts: Array(n).fill(0) }; },
    step(s, dt, I, E) {
      s.t += dt;
      if (s.ph === 'q') {
        I.forEach((x, i) => { const a = x.a; if (s.f[i] || !a || a.q !== s.i || !Array.isArray(a.l)) return; s.l[i] = [...new Set(a.l)].filter(k => k >= 0 && k < 5); s.f[i] = !!a.f && s.l[i].length === 5; });
        if (s.t > TIME || s.f.every(Boolean)) { s.ph = 'r'; s.t = 0; s.got = s.l.map(l => points(s, l)); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal'); }
      } else if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.l = s.l.map(() => []); s.f.fill(false); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i]; if (!m.plan) { const l = order(s); for (let k = Math.floor(Math.random() * 6) + (Math.random() < 0.7 ? 1 : 0); k > 0; k--) { const a = Math.floor(Math.random() * 4); [l[a], l[a + 1]] = [l[a + 1], l[a]]; } m.plan = { at: rnd(9, 20), l }; } const n = clamp(Math.floor((s.t - m.plan.at) / 0.8) + 5, 0, 5); return n > 0 ? { a: { q: s.i, l: m.plan.l.slice(0, n), f: s.t > m.plan.at + 0.6 } } : {}; },
    satz: s => (s.ph === 'q' ? Q(s).t : null),
    panel(s, run) {
      const q = Q(s), r = s.ph === 'r', list = r ? `<ol class="mg-reihe">${order(s).map((k, n) => `<li><i>${n + 1}</i><b>${esc(item(s, k)[0])}</b><span>${show(item(s, k)[1], q.unit)}</span></li>`).join('')}</ol>` : run.humans.length !== 1 ? `<ol class="mg-abcd fuenf">${[0, 1, 2, 3, 4].map(k => `<li class="c${k}"><i>${LETTERS[k]}</i>${esc(item(s, k)[0])}</li>`).join('')}</ol>` : '';
      return `<small>Runde ${s.i + 1} von ${N}</small>${frage(q.t)}${r ? '' : `<p class="mg-richtung"><b>1</b> ${esc(q.from)} <span>→</span> <b>5</b> ${esc(q.to)}</p>`}${list}${r ? '' : bar(TIME - s.t, TIME)}`;
    },
    padKey: (s, i) => `${s.i}${s.ph}${s.f[i]}`,
    pad(el, s, i, send, run) {
      const many = run.humans.length > 1, q = s.i, r = s.ph === 'r', name = k => (many ? LETTERS[k] : esc(item(s, k)[0])); if (many) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
      // Auflösung und Warten: die eigene Reihenfolge
      if (r || s.f[i]) { const good = order(s); el.insertAdjacentHTML('beforeend', s.l[i].length ? `<ol class="mg-meine${many ? ' tiny' : ''}">${s.l[i].map((k, n) => `<li class="c${k}${r ? (good[n] === k ? ' ja' : ' nein') : ''}"><i>${n + 1}</i>${name(k)}</li>`).join('')}</ol>` : ''); return; }
      let l = s.l[i].slice(); const g = document.createElement('div'), ok = document.createElement('button'); g.className = 'mg-ordnen' + (many ? ' tiny' : ''); ok.type = 'button'; ok.className = 'big'; ok.textContent = 'Fertig';
      const keys = [0, 1, 2, 3, 4].map(k => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i></i><span>${name(k)}</span>`; b.onclick = () => { Sound.play('tap'); l = l.includes(k) ? l.filter(x => x !== k) : [...l, k]; paint(); send({ q, l, f: false }); }; g.append(b); return b; });
      const paint = () => { keys.forEach((b, k) => { const n = l.indexOf(k); b.className = `c${k}${n >= 0 ? ' an' : ''}`; b.firstChild.textContent = n >= 0 ? n + 1 : ''; b.setAttribute('aria-pressed', n >= 0); }); ok.disabled = l.length < 5; };
      ok.onclick = () => { Sound.play('tap'); send({ q, l, f: true }); }; paint(); el.append(g, ok);
    },
    build: Studio.build, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.075, s.ph === 'r' ? i => (s.got[i] >= 4 ? 1 : s.got[i] ? 0 : -1) : null); }, camera: Studio.camera,
    onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] >= 4); return true; } }, score: (s, i) => (s.ph === 'q' && s.f[i] ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
  });
})();
