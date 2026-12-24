// Quizspiele mit Buzzer: Wer zuerst drückt, darf allein antworten. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Benutzt Studio, choices() und shuffled() aus mg_quiz.js, Inhalte aus wissen.js.
'use strict';

const BUZZ = -7, BAR = '<div class="mg-bar"><i data-bar></i></div>';
const badge = (p, text, cls = '') => `<p class="mg-turn ${cls}" style="--c:${p.color}">${text}</p>`;
const photo = id => `<img class="mg-foto" src="img/${id}.jpg" alt="">`;
const preload = list => list.map(id => { const i = new Image(); i.src = `img/${id}.jpg`; return i; });

// Die Antworten sehen immer alle: Auf Geräten, an denen gerade niemand antwortet, erscheinen dieselben Knöpfe nur zum Zuschauen
const watching = (s, i, run) => s.ph === 'a' && !run.players[s.who].local && run.humans[0].index === i;

// Ablauf einer Frage: offen (q) → jemand antwortet (a) → falsch (x), zurück zu q ohne diese Person → Auflösung (r)
// o: rounds, ask, ans, show (Sekunden), setup(n), solve(s, a) → { p: Punkte, say: Text }, view(s, run) → HTML zur Frage,
//    s.l = was gerade ausgewählt oder eingetippt ist, aber noch nicht bestätigt (Acht Sachen, Welches Jahr?),
//    q(s) → Text der Frage, erscheint Wort für Wort. Wer mittendrin drückt, hält ihn an, und der Rest bleibt verdeckt,
//    sol(s, run) → HTML zur Auflösung, field(el, s, send, run) baut die Eingabe, plan() → { at, ok }, reply(s, ok) → Antwort
function buzzerGame(o) {
  MiniGames.register({
    kind: 'buzzer', max: 900, ...o, ctl: { type: 'pad', cls: 'buzz', hint: o.hint }, frueh: true, satz: s => (o.q && s.ph === 'q' ? o.q(s) : null),
    make: n => ({ i: 0, ph: 'q', t: 0, qt: 0, k: 0, who: -1, say: '', out: Array(n).fill(0), got: Array(n).fill(0), pts: Array(n).fill(0), ...o.setup(n) }),
    step(s, dt, I, E) {
      s.t += dt; const to = ph => { s.ph = ph; s.t = 0; s.k++; };
      if (s.ph === 'q') {
        s.qt += dt; const all = I.map((x, i) => i).filter(i => !s.out[i] && I[i].a && I[i].a.q === s.k && I[i].a.v === BUZZ);
        if (all.length) { s.l = []; s.who = all[Math.floor(Math.random() * all.length)]; to('a'); E.ev('buzz', null, s.who); } else if (s.qt > o.ask) { s.who = -1; to('r'); E.ev('ask'); }
      } else if (s.ph === 'a') {
        const a = I[s.who].a, mine = a && a.q === s.k && a.v !== BUZZ ? a : null; if (mine && mine.l) s.l = mine.l.slice(0, 8); if (!(mine && mine.f) && s.t < o.ans) return false;
        const r = mine ? o.solve(s, mine) : { p: 0, say: '' }; s.say = r.say; if (r.p) { s.got[s.who] = r.p; s.pts[s.who] += r.p; to('r'); E.ev('good', null, s.who); } else { s.out[s.who] = 1; to('x'); E.ev('wrong', null, s.who); }
      } else if (s.ph === 'x') { if (s.t > 2) { if (s.out.every(Boolean)) { s.who = -1; to('r'); } else to('q'); } }
      else if (s.t > o.show) { if (s.i + 1 >= o.rounds || o.over && o.over(s)) return true; s.i++; s.qt = 0; s.who = -1; s.say = ''; s.out.fill(0); s.got.fill(0); if (o.next) o.next(s); to('q'); }
      return false;
    },
    bot(s, i, E) {
      const m = E.mem[i]; if (m.i !== s.i) { m.i = s.i; Object.assign(m, o.plan()); m.wait = rnd(1.6, 3.4); }
      if (s.ph === 'q' && !s.out[i] && s.qt > m.at) return { a: { q: s.k, v: BUZZ } };
      if (s.ph !== 'a' || s.who !== i) return {}; if (m.k !== s.k) { m.k = s.k; m.re = o.reply(s, m.ok); }
      const T = m.wait * (o.slow || 1), l = m.re.l; if (s.t > T) return { a: { q: s.k, f: true, ...m.re } };
      return l ? { a: { q: s.k, f: false, v: 0, l: l.slice(0, Math.floor(s.t / T * (l.length + 1))) } } : {};   // wählt nach und nach aus, damit man zusehen kann
    },
    clock: s => (s.ph === 'q' ? [o.ask - s.qt, o.ask] : s.ph === 'a' ? [o.ans - s.t, o.ans] : null),
    panel(s, run) {
      if (run.st.ph === 'count') return ''; const p = run.players[s.who], head = `<small>${o.word || 'Frage'} ${s.i + 1}${o.over ? '' : ` von ${o.rounds}`}</small>`;
      if (s.ph === 'r') return `${head}${o.sol(s, run)}${p ? badge(p, `${esc(p.name)} bekommt ${s.got[s.who]} ${s.got[s.who] === 1 ? 'Punkt' : 'Punkte'}`) : '<p>Diesmal bekommt niemand Punkte.</p>'}`;
      const note = s.ph === 'a' ? badge(p, p.local && run.humans.length === 1 ? 'Du bist dran!' : `${esc(p.name)} antwortet …`, p.local ? 'hier' : '') : s.ph === 'x' ? badge(p, `${s.say ? esc(s.say) + ' ' : 'Zu spät! '}${esc(p.name)} ist für diese Runde raus.`) : '';
      return `${head}${o.view(s, run)}${note}${s.ph === 'x' ? '' : BAR}`;
    },
    padKey: (s, i, run) => (watching(s, i, run) ? `z${s.k}${s.l || ''}` : s.ph === 'q' ? `${s.out[i] ? 'raus' : 'b'}${s.k}` : s.ph === 'a' && s.who === i ? `a${s.k}` : ''),
    pad(el, s, i, send, run) {
      const name = esc(run.players[i].name), q = s.k;
      if (s.ph === 'a' && s.who !== i) { o.field(el, s, () => {}, run); el.querySelectorAll('button').forEach(b => { b.disabled = true; }); el.lastElementChild.classList.add('zusehen'); return; }
      if (s.ph === 'a') return o.field(el, s, a => send({ q, f: true, ...a }), run);
      if (s.out[i]) { el.insertAdjacentHTML('beforeend', `<p class="mg-done">${run.humans.length > 1 ? name + ': ' : ''}Diese Runde raus</p>`); return; }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mg-buzz'; b.innerHTML = `<b>Buzzer</b>${run.humans.length > 1 ? `<span>${name}</span>` : ''}`; b.onpointerdown = b.onclick = () => { if (b.disabled) return; b.disabled = true; Sound.start(); send({ q, v: BUZZ }); }; el.append(b);
    },
    build(G, s) { Studio.build(G); G.pre = o.photos ? preload(o.photos(s)) : null; },
    draw(G, s, dt) { const top = Math.max(1, ...s.pts); Studio.draw(G, dt, i => (s.who === i && s.ph !== 'q' ? 1.7 : 0.4 + s.pts[i] / top * 0.7), i => (s.ph === 'r' && s.got[i] ? 1 : s.ph === 'x' && s.who === i ? -1 : 0)); },
    camera: Studio.camera, onEvent(G, type, i) { const t = { good: 'star', wrong: 'bad' }[type]; if (type === 'buzz') { Sound.play('bell', i); return true; } if (t) { Sound.play(t); return true; } },
    score: o.score || ((s, i) => (s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i])), result: o.result || (s => s.pts)
  });
}
// Antwortknöpfe für die Person, die gedrückt hat
const answerField = (texts, cls) => (el, s, send, run) => { choices(el, texts(s), s.who, -1, -1, v => send({ v }), { ...run, humans: [1] }); if (cls) el.querySelector('.mg-choices').classList.add(cls); };
const pickBot = (list, right, ok) => { if (ok) return right; const k = Math.floor(Math.random() * (list.length - 1)); return k >= right ? k + 1 : k; };

// ==== Acht Sachen ===================================================================================================
(() => {
  const D = k => QUESTIONS.dinge[k];
  buzzerGame({
    id: 'merken', name: 'Acht Sachen', icon: '🧠', word: 'Runde', rounds: 3, ask: 45, ans: 45, show: 5, slow: 2.5, short: 'Merk dir acht Bilder',
    hint: 'Drück den Buzzer erst, wenn du alle acht im Kopf hast.', text: 'Acht Bilder liegen offen da. Wer sie sich zuerst gemerkt hat, drückt den Buzzer. Dann verschwinden die Bilder, und du suchst die acht richtigen aus 25 Wörtern heraus. Alle acht geben drei Punkte, sieben noch einen.',
    setup() { const all = shuffled([...QUESTIONS.dinge.keys()]), li = [0, 1, 2].map(i => all.slice(i * 25, i * 25 + 25)); return { pic: li.map(l => l.slice(0, 8)), li: li.map(shuffled) }; },
    solve(s, a) { const l = new Set((a.l || []).slice(0, 8)), n = s.pic[s.i].filter(k => l.has(k)).length; return { p: n === 8 ? 3 : n === 7 ? 1 : 0, say: `${n} von 8 richtig.` }; },
    view: s => (s.ph === 'q' ? `<div class="mg-acht">${s.pic[s.i].map(k => `<b>${D(k)[0]}</b>`).join('')}</div>` : '<h3>Welche acht Sachen waren es?</h3>'),
    sol: s => `<div class="mg-acht klein">${s.pic[s.i].map(k => `<b>${D(k)[0]}<small>${D(k)[1]}</small></b>`).join('')}</div>${s.say ? `<p class="mg-sol">${s.say}</p>` : ''}`,
    field(el, s, send, run) {
      const box = document.createElement('div'), ok = document.createElement('button'), on = new Set(run.players[s.who].local ? [] : s.l); box.className = 'mg-woerter'; ok.type = 'button'; ok.className = 'big';
      const show = () => { ok.disabled = on.size !== 8; ok.textContent = on.size === 8 ? 'Fertig' : `${on.size} von 8 gewählt`; };
      for (const k of s.li[s.i]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = D(k)[1]; b.setAttribute('aria-pressed', on.has(k)); b.onclick = () => { if (on.has(k)) on.delete(k); else if (on.size < 8) on.add(k); else return; Sound.play('tap'); b.setAttribute('aria-pressed', on.has(k)); show(); send({ v: 0, l: [...on], f: false }); }; box.append(b); }
      ok.onclick = () => { ok.disabled = true; Sound.play('tap'); send({ v: 1, l: [...on] }); }; show(); el.append(box, ok);
    },
    plan: () => ({ at: rnd(11, 26), ok: Math.random() < 0.6 }),
    reply(s, ok) { const p = s.pic[s.i]; return { v: 1, l: ok ? [...p] : [...p.slice(0, 5 + Math.floor(Math.random() * 3)), ...s.li[s.i].filter(k => !p.includes(k))].slice(0, 8) }; }
  });
})();

// ==== Welche Art? ======================================================================================================
(() => {
  const G = QUESTIONS.arten; QUESTIONS.artfoto = G.flatMap(([, l], g) => Object.keys(l).map(k => [g, k]));
  const F = k => QUESTIONS.artfoto[k], name = k => G[F(k)[0]][1][F(k)[1]], texts = s => s.op[s.i].map(name), right = s => s.op[s.i].indexOf(s.qs[s.i]);
  buzzerGame({
    id: 'arten', bank: 'artfoto', name: 'Tierkenner', icon: '🐕', word: 'Bild', rounds: 6, ask: 20, ans: 12, show: 3.5, short: 'Welche Rasse oder Art ist das?',
    hint: 'Drück den Buzzer, wenn du dir sicher bist. Danach wählst du aus acht Antworten.', text: 'Du siehst ein Foto von einem Tier. Weißt du, welche Rasse oder Art es genau ist? Wer zuerst drückt, bekommt acht ähnliche Antworten zur Auswahl. Falsch heißt: raus für diese Runde.',
    setup() { const qs = drawQuestions('artfoto', 6); return { qs, op: qs.map(q => shuffled([q, ...shuffled([...QUESTIONS.artfoto.keys()].filter(k => k !== q && F(k)[0] === F(q)[0])).slice(0, 7)])) }; },
    solve: (s, a) => ({ p: a.v === right(s) ? 1 : 0, say: texts(s)[a.v] ? `${texts(s)[a.v]} stimmt nicht.` : '' }), photos: s => s.qs.map(q => F(q)[1]),
    q: s => G[F(s.qs[s.i])[0]][0], view: s => `${frage(G[F(s.qs[s.i])[0]][0])}${photo(F(s.qs[s.i])[1])}`, sol: s => `<h3>${name(s.qs[s.i])}</h3>${photo(F(s.qs[s.i])[1])}`, field: answerField(texts, 'acht'),
    plan: () => ({ at: rnd(3.5, 14), ok: Math.random() < 0.6 }), reply: (s, ok) => ({ v: pickBot(s.op[s.i], right(s), ok) })
  });
})();

// ==== Schnelldenker und Fünf Kategorien =====================================================================================
(() => {
  const KEYS = Object.keys(WISSEN), five = KEYS.slice(0, 5), Q = s => QUESTIONS[KEYS[s.qs[s.i][0]]][s.qs[s.i][1]], texts = s => s.or[s.i].map(k => Q(s)[1 + k]), right = s => s.or[s.i].indexOf(0);
  // Zieht gleich viele Fragen aus jedem Bereich. order: Reihenfolge der Bereiche
  const draw = order => { const pool = {}; for (const c of order) pool[c] = (pool[c] || 0) + 1; for (const c in pool) pool[c] = drawQuestions(KEYS[c], pool[c]); const qs = order.map(c => [c, pool[c].pop()]); return { qs, or: qs.map(() => shuffled([0, 1, 2, 3])) }; };
  const base = {
    bank: ([c, nr]) => [KEYS[c], nr], q: s => Q(s)[0],
    solve: (s, a) => ({ p: a.v === right(s) ? 1 : 0, say: texts(s)[a.v] ? `„${texts(s)[a.v]}“ stimmt nicht.` : '' }), sol: s => `<h3>${esc(Q(s)[0])}</h3><p class="mg-sol">${esc(Q(s)[1])}</p>`, field: answerField(texts),
    plan: () => ({ at: rnd(4, 13), ok: Math.random() < 0.62 }), reply: (s, ok) => ({ v: pickBot([0, 1, 2, 3], right(s), ok) })
  };
  buzzerGame({
    ...base, id: 'wissen', name: 'Schnell\u00addenker', icon: '💡', rounds: 8, ask: 18, ans: 9, show: 3.5, short: 'Wissensfragen mit Buzzer',
    hint: 'Drück den Buzzer, wenn du die Antwort weißt, auch schon mitten in der Frage. Dann bleibt der Rest verdeckt.', text: 'Acht Wissensfragen aus Film, Musik, Sport, Geschichte und mehr. Wer zuerst drückt, bekommt vier Antworten zur Auswahl. Stimmt sie nicht, dürfen die anderen weitermachen.',
    setup() { const k = [...KEYS.keys()]; return draw(shuffled([...k, ...shuffled(k).slice(0, 2)])); },
    view: s => { const c = WISSEN[KEYS[s.qs[s.i][0]]]; return `<em class="mg-kat" style="--c:${c[2]}">${c[1]} ${c[0]}</em>${frage(Q(s)[0])}`; }
  });

  const best = l => Math.max(...l);
  const board = (s, run) => `<ol class="mg-kats">${five.map((k, c) => `<li class="${s.qs[s.i][0] === c ? 'on' : ''}" style="--c:${WISSEN[k][2]}"><i>${WISSEN[k][1]}</i><b>${WISSEN[k][0]}</b><span>${run.players.map((p, i) => `<u style="--c:${p.color}"></u>`.repeat(s.cs[i][c])).join('')}</span></li>`).join('')}</ol>`;
  buzzerGame({
    ...base, id: 'kategorien', name: 'Fünf Kategorien', icon: '🗂️', rounds: 25, ask: 18, ans: 9, show: 3, short: 'Drei Punkte in einer Kategorie gewinnen',
    hint: 'Drück den Buzzer, wenn du die Antwort weißt, auch schon mitten in der Frage. Du brauchst drei Punkte in derselben Kategorie.', text: 'Film, Kunst, Sport, Wissenschaft und Erdkunde sind von links nach rechts reihum dran. Wer zuerst drückt und richtig antwortet, bekommt einen Punkt in dieser Kategorie. Wer als Erster drei Punkte in einer Kategorie hat, gewinnt.',
    setup: n => ({ ...draw(Array.from({ length: 25 }, (_, i) => i % 5)), cs: Array.from({ length: n }, () => [0, 0, 0, 0, 0]) }),
    solve(s, a) { const r = base.solve(s, a); if (r.p) s.cs[s.who][s.qs[s.i][0]]++; return r; }, over: s => s.cs.some(l => best(l) >= 3),
    view: (s, run) => `${frage(Q(s)[0])}${board(s, run)}`, sol: (s, run) => `${base.sol(s)}${board(s, run)}`,
    score: (s, i) => `${best(s.cs[i])} von 3`, result: s => s.cs.map((l, i) => best(l) * 100 + s.pts[i])
  });
})();

// ==== Welches Jahr? ============================================================================================================
(() => {
  const Q = s => QUESTIONS.jahre[s.qs[s.i]], tol = s => (s.qt < 7 ? 0 : Math.min(5, 1 + Math.floor((s.qt - 7) / 4)));
  // Leiste von −5 bis +5: erlaubte Felder sind voll, das nächste füllt sich gerade (--f, siehe live)
  const scale = t => `<div class="mg-skala" role="img" aria-label="Erlaubt sind ${t} Jahre daneben">${Array.from({ length: 11 }, (_, k) => k - 5).map(d => `<i class="${Math.abs(d) <= t ? 'voll' : Math.abs(d) === t + 1 ? (d < 0 ? 'links' : 'rechts') : ''}"><b>${d < 0 ? '−' + -d : d > 0 ? '+' + d : '0'}</b></i>`).join('')}</div>`;
  buzzerGame({
    id: 'jahr', bank: 'jahre', name: 'Welches Jahr?', icon: '📅', rounds: 6, ask: 34, ans: 14, show: 4, short: 'Wann war das genau?',
    hint: 'Drück den Buzzer und tippe die Jahreszahl ein. Je länger du wartest, desto ungenauer darfst du sein.', text: 'Wann ist das passiert? In den ersten Sekunden zählt nur das genaue Jahr, dafür gibt es drei Punkte. Danach darfst du immer weiter danebenliegen, am Ende bis zu fünf Jahre. Dann gibt es aber nur noch zwei oder einen Punkt.',
    live(s, el) { const b = el.querySelector('.mg-skala'); if (b) b.style.setProperty('--f', `${(s.qt < 7 ? s.qt / 7 : (s.qt - 7) % 4 / 4) * 100}%`); },
    setup: () => ({ qs: drawQuestions('jahre', 6), no: [] }), next: s => { s.no = []; },
    solve(s, a) { const v = Math.round(a.v), d = Math.abs(v - Q(s)[1]), t = tol(s), ok = a.f && d <= t; if (!ok && a.f) s.no.push(v); return { p: ok ? (t === 0 ? 3 : t < 3 ? 2 : 1) : 0, say: a.f ? (ok ? `Getippt: ${v}` : `${v} ist zu weit weg.`) : '' }; },
    q: s => Q(s)[0], view: s => `${frage(Q(s)[0])}<p class="mg-tol t${tol(s)}">${tol(s) ? `Bis zu ${tol(s)} ${tol(s) === 1 ? 'Jahr' : 'Jahre'} daneben erlaubt` : 'Nur das genaue Jahr zählt'}</p>${scale(tol(s))}${s.no.length ? `<p>Falsch waren: ${s.no.join(', ')}</p>` : ''}`,
    sol: s => `<h3>${esc(Q(s)[0])}</h3><p class="mg-sol mg-jahr">${Q(s)[1]}</p>${s.who >= 0 && s.say ? `<p>${s.say}</p>` : ''}`,
    field(el, s, send, run) {
      const box = document.createElement('div'), out = document.createElement('output'), g = document.createElement('div'); let v = run.players[s.who].local ? '' : s.l.join(''); box.className = 'mg-tasten'; g.className = 'mg-nums';
      const show = () => { out.textContent = v.padEnd(4, '–').split('').join(' '); }; show();
      const add = (t, cls, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = cls; b.onclick = () => { Sound.play('tap'); f(); show(); ok.disabled = v.length !== 4; if (b !== ok) send({ v: 0, l: [...v].map(Number), f: false }); }; g.append(b); return b; };
      for (const d of '12345') add(d, '', () => { if (v.length < 4) v += d; }); const del = add('⌫', 'del', () => { v = v.slice(0, -1); }); del.setAttribute('aria-label', 'Löschen');
      for (const d of '67890') add(d, '', () => { if (v.length < 4) v += d; }); const ok = add('OK', 'ok', () => { if (v.length === 4) { send({ v: +v }); g.querySelectorAll('button').forEach(b => { b.disabled = true; }); } }); ok.disabled = true; box.append(out, g); el.append(box);
    },
    plan: () => { const at = rnd(5, 32); return { at, ok: Math.random() < 0.62 }; },
    reply(s, ok) { const t = tol(s), y = Q(s)[1]; const v = ok ? y + Math.round(rnd(-t, t)) : y + (Math.random() < 0.5 ? -1 : 1) * (t + 1 + Math.floor(rnd(0, 9))); return { v, l: [...String(v)].map(Number) }; }
  });
})();
