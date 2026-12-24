// Quizspiele, bei denen alle gleichzeitig antworten. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Benutzt Studio und shuffled() aus mg_quiz.js, BAR und preload() aus mg_buzzer.js, Inhalte aus wissen.js.
'use strict';

// Was man bei „Entweder oder“ sieht: #name = Foto, !v oder !h = Flagge mit Streifen, sonst Zeichen oder Text
const seeing = v => {
  if (v[0] === '#') return photo(v.slice(1));
  if (v[0] === '!') { const [d, ...c] = v.slice(1).split(','), n = c.length; return `<div class="mg-flagge" style="background:linear-gradient(to ${d === 'v' ? 'right' : 'bottom'},${c.map((x, i) => `${x} ${i / n * 100}% ${(i + 1) / n * 100}%`).join(',')})"></div>`; }
  return `<b class="${/[a-zß]/i.test(v) ? 'mg-wort' : 'mg-zeichen'}">${esc(v)}</b>`;
};

// Alle antworten einmal. o: rounds, time, show, setup(n), right(s), opts(s) → [HTML], ask(s) → Frage, extra(s) → HTML darunter, sol(s), pay(Platz unter den Richtigen) → Punkte,
// skill, from, to (Computergegner), cls = Aussehen der Knöpfe, own = jeder bekommt immer eigene beschriftete Knöpfe

function tapGame(o) {
  const kids = (s, i, letters) => o.opts(s).map((h, k) => { const r = s.ph === 'r' ? o.right(s) : -1, c = i >= 0 ? s.a[i] : -1; return [`c${k}${r >= 0 ? (k === r ? ' right' : k === c ? ' wrong' : ' dim') : c >= 0 ? (k === c ? ' mine' : ' dim') : ''}`, letters ? `<i>${LETTERS[k]}</i>` : h]; });
  MiniGames.register({
    kind: 'quiz', max: 600, ...o, ctl: { type: 'pad', hint: o.hint }, satz: s => (s.ph === 'q' ? o.ask(s) : null),
    make: n => ({ ...askState(n), ...o.setup(n) }),
    step(s, dt, I, E) {
      s.t += dt;
      if (s.ph === 'q') {
        I.forEach((x, i) => { if (s.a[i] < 0 && x.a && x.a.q === s.i && x.a.v >= 0 && x.a.v < o.opts(s).length) { s.a[i] = x.a.v | 0; s.at[i] = s.t; } });
        if (s.t > o.time || s.a.every(v => v >= 0) && s.t > 0.6) { const r = o.right(s), good = s.at.filter((_, i) => s.a[i] === r).sort((a, b) => a - b); s.ph = 'r'; s.t = 0; s.a.forEach((v, i) => { s.got[i] = v === r ? o.pay(good.indexOf(s.at[i])) : 0; s.pts[i] += s.got[i]; }); E.ev('reveal'); }
      } else if (s.t > o.show) { if (s.i + 1 >= o.rounds) return true; s.i++; s.ph = 'q'; s.t = 0; s.a.fill(-1); s.got.fill(0); E.mem.forEach(m => { m.plan = null; }); E.ev('ask'); }
      return false;
    },
    bot(s, i, E) { if (s.ph !== 'q') return {}; const m = E.mem[i], n = o.opts(s).length; m.plan ||= { at: rnd(o.from, o.to), v: Math.random() < o.skill ? o.right(s) : Math.floor(Math.random() * n) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v } } : {}; },
    clock: s => (s.ph === 'q' ? [o.time - s.t, o.time] : null),
    panel(s, run) {
      if (run.st.ph === 'count') return ''; const list = !o.own && run.humans.length !== 1 ? `<div class="mg-kacheln ${o.cls} zeigen">${kids(s, -1).map(([c, h], k) => `<div class="${c}" style="--n:${k}"><i>${LETTERS[k]}</i>${h}</div>`).join('')}</div>` : '';
      return `<small>${o.word || 'Frage'} ${s.i + 1} von ${o.rounds}</small>${frage(o.ask(s))}${o.extra ? o.extra(s) : ''}${list}${s.ph === 'q' ? BAR : `<p class="mg-sol">${o.sol(s)}</p>`}`;
    },
    padKey: (s, i) => `${s.i}${s.ph}${s.a[i]}`,
    pad(el, s, i, send, run) {
      const many = run.humans.length > 1, letters = many && !o.own, g = document.createElement('div'), q = s.i, off = s.ph !== 'q' || s.a[i] >= 0; if (many) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
      g.className = `mg-kacheln ${letters ? 'tiny' : o.cls}${off ? ' still' : ''}`;
      kids(s, i, letters).forEach(([c, h], k) => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.style.setProperty('--n', k); b.innerHTML = h; b.disabled = off; b.onpointerdown = b.onclick = () => { if (b.disabled) return; Sound.start(); Sound.play('tap'); [...g.children].forEach(x => { x.disabled = true; x.classList.add(x === b ? 'mine' : 'dim'); }); g.classList.add('still'); send({ q, v: k }); }; g.append(b); }); el.append(g);
    },
    build(G, s) { Studio.build(G); G.pre = o.photos ? preload(o.photos(s)) : null; },
    draw(G, s, dt) { const top = Math.max(1, ...s.pts); Studio.draw(G, dt, i => 0.4 + s.pts[i] / top * 1.1, s.ph === 'r' ? i => (s.got[i] ? 1 : -1) : null); }, camera: Studio.camera,
    onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i]); return true; } },
    score: (s, i) => (s.ph === 'q' && s.a[i] >= 0 ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
  });
}
const RACE = place => [3, 2, 1, 1][place], CALM = place => (place === 0 ? 3 : 2);

// ==== Was passt nicht? =============================================================================================
(() => {
  const Q = s => QUESTIONS.passtfoto[s.qs[s.i]], ja = q => QUESTIONS.passtfoto[q].ja, item = (s, v) => (v < 0 ? Q(s).nein[-1 - v] : Q(s).ja[v]);
  tapGame({
    id: 'passt', bank: 'passtfoto', name: 'Was passt nicht?', icon: '🍎', word: 'Runde', rounds: 8, time: 18, show: 4.5, skill: 0.6, from: 3, to: 11, cls: 'bilder', short: 'Finde das falsche Bild',
    hint: 'Tippe so schnell wie möglich auf das Bild, das nicht passt.', text: 'Oben steht ein Oberbegriff, zum Beispiel Nagetiere. Drei Fotos passen dazu, eines nicht. Manchmal muss man zweimal hinsehen. Tippe es an. Wer am schnellsten richtig liegt, bekommt drei Punkte, danach gibt es zwei und einen.',
    // Einträge ab 0 passen, −1, −2 … sind die falschen
    setup() { const qs = drawQuestions('passtfoto', 8); return { qs, op: qs.map(q => shuffled([-1 - Math.floor(Math.random() * QUESTIONS.passtfoto[q].nein.length), ...shuffled([...ja(q).keys()]).slice(0, 3)])) }; },
    right: s => s.op[s.i].findIndex(v => v < 0), opts: s => s.op[s.i].map(v => { const [e, n] = item(s, v); return `<u style="background-image:url(img/${e}.jpg)"></u><img src="img/${e}.jpg" alt="">${s.ph === 'r' ? `<span>${esc(n)}</span>` : ''}`; }), pay: RACE,
    photos: s => s.qs.flatMap((q, i) => s.op[i].map(v => (v < 0 ? QUESTIONS.passtfoto[q].nein[-1 - v] : QUESTIONS.passtfoto[q].ja[v])[0])),
    ask: s => Q(s).t, sol: s => { const [, n, why] = item(s, s.op[s.i].find(v => v < 0)); return `${esc(n)} passt nicht. ${esc(why)}.`; }
  });
})();

// ==== Stimmt das? ==================================================================================================
(() => {
  const Q = s => QUESTIONS.stimmt[s.qs[s.i]];
  tapGame({
    id: 'stimmt', bank: 'stimmt', name: 'Stimmt das?', icon: '✅', word: 'Behauptung', rounds: 8, time: 14, show: 4, skill: 0.64, from: 2.5, to: 8, cls: 'zwei ja', own: true, short: 'Richtig oder falsch?',
    hint: 'Tippe auf „Stimmt“ oder „Stimmt nicht“.', text: 'Acht Behauptungen aus Film, Sport, Musik, Natur und Geschichte. Jeder entscheidet für sich, ob sie stimmen. Richtig gibt zwei Punkte, der Schnellste bekommt noch einen dazu.',
    setup: () => ({ qs: drawQuestions('stimmt', 8) }), right: s => (Q(s)[1] ? 0 : 1), opts: () => ['Stimmt', 'Stimmt nicht'], pay: CALM, ask: s => Q(s)[0], sol: s => `${Q(s)[1] ? 'Stimmt!' : 'Stimmt nicht!'} ${esc(Q(s)[2])}`
  });
})();

// ==== Entweder oder ===================================================================================================
(() => {
  const Q = s => QUESTIONS.entweder[s.qs[s.i]];
  tapGame({
    id: 'entweder', bank: 'entweder', name: 'Entweder oder', icon: '↔️', rounds: 8, time: 14, show: 4, skill: 0.62, from: 2.5, to: 8, cls: 'zwei', own: true, short: 'Zwei Antworten, eine stimmt',
    hint: 'Schau genau hin und tippe auf eine der beiden Antworten.', text: 'Spanien oder Frankreich? Krähe oder Rabe? Standart oder Standard? Du siehst ein Foto, eine Flagge oder ein Wort und hast nur zwei Antworten. Richtig gibt zwei Punkte, der Schnellste bekommt noch einen dazu.',
    setup() { const qs = drawQuestions('entweder', 8); return { qs, fl: qs.map(() => Math.round(Math.random())) }; }, right: s => s.fl[s.i], opts: s => { const o = [esc(Q(s)[2]), esc(Q(s)[3])]; return s.fl[s.i] ? o.reverse() : o; }, pay: CALM,
    photos: s => s.qs.map(q => QUESTIONS.entweder[q][1]).filter(v => v[0] === '#').map(v => v.slice(1)), ask: s => Q(s)[0], extra: s => seeing(Q(s)[1]), sol: s => `${esc(Q(s)[2])}. ${esc(Q(s)[4])}.`
  });
})();

// ==== Ich bin … =======================================================================================================
// Zehn Begriffe laufen zweimal durch, vom schwierigsten zum einfachsten. w: wievielter Begriff gerade dran ist (−1 = erst nur der Satz),
// ph: q = läuft, x = jemand lag falsch, r = Auflösung, no: Begriffe, die schon als falsch aufgedeckt sind
(() => {
  const LEAD = 1.2, SHOW = 2.9, SLOT = 3.4, N = 10, LAST = N * 2 - 1, ROUNDS = 5, WRONG = 2.4, REVEAL = 6;
  const Q = s => QUESTIONS.ichbin[s.qs[s.i]], raw = (s, w) => Q(s)[1][s.op[s.i][w % N]], fits = (s, w) => raw(s, w)[0] === '+', text = (s, w) => esc(raw(s, w).slice(1)), gone = (s, w) => s.no.includes(w % N);
  const card = (s, w, cls = '') => `<b class="${raw(s, w).length > 17 ? 'lang ' : ''}${cls}">${text(s, w)}</b>`;
  MiniGames.register({
    id: 'ichbin', bank: 'ichbin', name: 'Ich bin …', icon: '🎭', kind: 'quiz', max: 900, short: 'Drücke bei einem passenden Wort', ctl: { type: 'pad', cls: 'buzz', hint: 'Drücke „Das passt!“, sobald ein Wort zu sehen ist, das zum Satz passt. Bei einem Fehler bist du für die Runde gesperrt.' },
    text: 'Oben steht ein Satz, zum Beispiel „Ich bin ein Film von Christopher Nolan“. Dann kommen zehn Wörter nacheinander, erst schwierige, dann immer einfachere. Mehrere können passen. Wer zuerst bei einem passenden Wort drückt, bekommt den Punkt. Nach zwei Durchgängen ist die Runde vorbei.',
    make(n) { const qs = drawQuestions('ichbin', ROUNDS); return { i: 0, ph: 'q', t: 0, w: -1, k: 0, who: -1, no: [], out: Array(n).fill(0), got: Array(n).fill(0), pts: Array(n).fill(0), qs, op: qs.map(() => [...Array(N).keys()].map(k => [k + rnd(0, 2.2), k]).sort((a, b) => a[0] - b[0]).map(v => v[1])) }; },
    step(s, dt, I, E) {
      s.t += dt; const to = ph => { s.ph = ph; s.t = 0; s.k++; }, end = () => { s.who = -1; to('r'); E.ev('ask'); };
      if (s.ph === 'q') {
        const all = s.w < 0 || gone(s, s.w) ? [] : I.map((x, i) => i).filter(i => !s.out[i] && I[i].a && I[i].a.q === s.k && I[i].a.v === s.w);
        if (all.length) {
          const i = s.who = all[Math.floor(Math.random() * all.length)];
          if (fits(s, s.w)) { s.got[i] = 1; s.pts[i]++; to('r'); E.ev('good', null, i); } else { s.out[i] = 1; s.no.push(s.w % N); to('x'); E.ev('wrong', null, i); }
        } else if (s.t > (s.w < 0 ? LEAD : SLOT)) { if (s.w >= LAST) end(); else { s.w++; s.t = 0; } }
      } else if (s.ph === 'x') { if (s.t > WRONG) { if (s.w >= LAST || s.out.every(Boolean)) end(); else { s.w++; s.who = -1; to('q'); } } }
      else if (s.t > REVEAL) { if (s.i + 1 >= ROUNDS) return true; s.i++; s.w = -1; s.who = -1; s.no = []; s.out.fill(0); s.got.fill(0); to('q'); }
      return false;
    },
    bot(s, i, E) {
      if (s.ph !== 'q' || s.w < 0 || s.out[i] || gone(s, s.w)) return {}; const m = E.mem[i], key = s.i * 100 + s.w;
      if (m.key !== key) { const u = s.w % N, again = s.w >= N ? 1.3 : 1; m.key = key; m.at = Math.random() < (fits(s, s.w) ? 0.015 + u * 0.024 : 0.04 - u * 0.003) * again ? rnd(1, 2.8) : 99; }
      return s.t > m.at ? { a: { q: s.k, v: s.w } } : {};
    },
    satz: s => (s.ph === 'q' && s.w < 0 ? `„${Q(s)[0]}“` : null),
    clock: s => (s.ph === 'q' ? (s.w < 0 ? [SLOT, SLOT, true] : [SLOT - s.t, SLOT]) : null),
    panel(s, run) {
      if (run.st.ph === 'count') return ''; const p = run.players[s.who], w = s.w;
      const head = `<small>Runde ${s.i + 1} von ${ROUNDS}${s.ph !== 'r' && w >= 0 ? `, Wort ${w % N + 1} von ${N}${w >= N ? ', 2. Durchgang' : ''}` : ''}</small>${frage(`„${Q(s)[0]}“`)}`;
      if (s.ph === 'r') return `${head}${p ? badge(p, `${text(s, w)} passt! Ein Punkt für ${esc(p.name)}`) : '<p>Diesmal bekommt niemand einen Punkt.</p>'}<ul class="mg-ichliste">${s.op[s.i].map((_, k) => `<li class="${fits(s, k) ? 'ja' : ''}">${text(s, k)}</li>`).join('')}</ul>`;
      if (s.ph === 'x') return `${head}<p class="mg-einwort">${card(s, w, 'nein')}</p>${p ? badge(p, `Passt nicht! ${esc(p.name)} ist für diese Runde gesperrt.`) : ''}`;
      return `${head}<p class="mg-einwort">${w >= 0 && s.t < SHOW ? card(s, w, gone(s, w) ? 'nein' : '') : ''}</p>${BAR}`;
    },
    padKey: (s, i) => `${s.i}${s.ph}${s.out[i]}${s.ph === 'q' && !s.out[i] ? `w${s.w}` : ''}`,
    pad(el, s, i, send, run) {
      const q = s.k, v = s.w; if (s.ph === 'r') return; if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
      if (s.out[i]) { el.insertAdjacentHTML('beforeend', '<p class="mg-done">Für diese Runde gesperrt</p>'); return; }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'big mg-dasistes'; b.textContent = 'Das passt!'; b.disabled = s.ph !== 'q' || v < 0 || gone(s, v);
      b.onpointerdown = b.onclick = () => { if (b.disabled) return; b.disabled = true; Sound.start(); send({ q, v }); }; el.append(b);
    },
    build: G => Studio.build(G),
    draw(G, s, dt) { const top = Math.max(1, ...s.pts); Studio.draw(G, dt, i => (s.who === i && s.ph !== 'q' ? 1.7 : 0.4 + s.pts[i] / top * 0.7), i => (s.ph === 'r' && s.got[i] ? 1 : s.ph === 'x' && s.who === i ? -1 : 0)); }, camera: Studio.camera,
    onEvent(G, type) { const t = { good: 'star', wrong: 'bad' }[type]; if (t) { Sound.play(t); return true; } },
    score: (s, i) => (s.got[i] ? `${s.pts[i]} (+1)` : s.out[i] && s.ph !== 'r' ? `${s.pts[i]}, gesperrt` : s.pts[i]), result: s => s.pts
  });
})();
