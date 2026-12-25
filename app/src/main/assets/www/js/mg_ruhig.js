// Ruhige Spiele ohne Zeitdruck: nur tippen, viel Bedenkzeit. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Benutzt Studio, choices() und answerStep() aus mg_quiz.js.
'use strict';

// ==== Memory ==================================================================================================
(() => {
  const PAIRS = 12, THINK = 30, pairs = (s, i) => s.own.filter(o => o === i).length / 2;
  // Karten als Knöpfe. tap fehlt = nur zuschauen
  const cards = (s, run) => s.deck.map((d, k) => {
    const up = s.own[k] >= 0 || s.open.includes(k), fresh = s.open[s.open.length - 1] === k && s.ph !== 'show' || s.ph === 'show' && s.open[1] === k;
    return `<button type="button" data-k="${k}" class="${up ? 'up' : ''}${fresh ? ' fresh' : ''}${s.own[k] >= 0 ? ' own' : ''}" ${s.own[k] >= 0 ? `style="--c:${run.players[s.own[k]].color}"` : ''} aria-label="${up ? QUESTIONS.bild[d][1] : 'Verdeckte Karte ' + (k + 1)}">${up ? QUESTIONS.bild[d][0] : ''}</button>`;
  }).join('');
  MiniGames.register({
    id: 'memory', name: 'Winter-Memory', icon: '🃏', kind: 'ruhig', max: 1500, short: 'Finde die gleichen Bilder', ctl: { type: 'pad', board: true, hint: 'Bist du dran, tippe zwei Karten an.' }, text: 'Reihum deckt ihr zwei Karten auf. Sind sie gleich, gehört dir das Paar und du bist nochmal dran. Wer die meisten Paare hat, gewinnt.',
    make(n) { const d = shuffled([...QUESTIONS.bild.keys()]).slice(0, PAIRS); return { ph: 'pick', t: 0, k: 0, turn: Math.floor(Math.random() * n), n, deck: shuffled([...d, ...d]), own: Array(PAIRS * 2).fill(-1), open: [] }; },
    step(s, dt, I, E) {
      s.t += dt; const next = () => { s.turn = (s.turn + 1) % s.n; E.ev('ask', null, s.turn); };
      if (s.ph === 'pick') {
        const a = I[s.turn].a;
        if (a && a.q === s.k && s.own[a.v] === -1 && !s.open.includes(a.v)) {
          s.open.push(a.v); s.k++; s.t = 0; E.mem.forEach(m => { m.know ||= {}; if (Math.random() < 0.4) m.know[a.v] = s.deck[a.v]; });
          if (s.open.length === 2) { s.ph = 'show'; s.hit = s.deck[s.open[0]] === s.deck[s.open[1]]; E.ev(s.hit ? 'pair' : 'card', null, s.turn); } else E.ev('card', null, s.turn);
        } else if (s.t > THINK) { s.open = []; s.k++; s.t = 0; next(); }
        return false;
      }
      if (s.t < (s.hit ? 1.5 : 2.8)) return false;
      if (s.hit) s.open.forEach(k => { s.own[k] = s.turn; }); s.open = []; s.ph = 'pick'; s.t = 0; s.k++; if (s.own.every(o => o >= 0)) return true; if (!s.hit) next();
      return false;
    },
    bot(s, i, E) {
      if (s.ph !== 'pick' || s.turn !== i || s.t < 1.3) return {}; const m = E.mem[i], know = m.know ||= {}, free = s.own.map((o, k) => k).filter(k => s.own[k] < 0 && !s.open.includes(k)), twin = k => free.find(q => q !== k && know[q] === (s.open.length ? s.deck[k] : know[k]));
      if (m.k !== s.k) { m.k = s.k; const first = s.open[0], known = first === undefined ? free.find(k => know[k] !== undefined && twin(k) !== undefined) : twin(first), fresh = free.filter(k => know[k] === undefined), list = fresh.length ? fresh : free; m.v = known !== undefined ? known : list[Math.floor(Math.random() * list.length)]; }
      return { a: { q: s.k, v: m.v } };
    },
    panel(s, run) {
      const p = run.players[s.turn], text = s.ph === 'show' ? (s.hit ? 'Ein Paar!' : 'Leider kein Paar') : p.local ? (run.humans.length > 1 ? `${esc(p.name)}, du bist dran` : 'Du bist dran') : `${esc(p.name)} ist dran`;
      return `<h3 class="mg-turn" style="--c:${p.color}">${text}</h3>${s.ph === 'pick' && s.t > THINK - 12 ? bar(THINK - s.t, 12) : ''}${run.humans.length ? '' : `<div class="mg-mem">${cards(s, run)}</div>`}`;
    },
    // Ein gemeinsames Spielfeld: Es liegt beim Menschen, der dran ist, sonst beim ersten an diesem Gerät
    padKey: (s, i, run) => (i === (run.players[s.turn].local ? s.turn : run.humans[0].index) ? `${s.k}${s.ph}${s.turn}` : ''),
    pad(el, s, i, send, run) {
      const box = document.createElement('div'), mine = s.ph === 'pick' && s.turn === i; let done = false; box.className = 'mg-mem' + (mine ? ' mine' : ''); box.innerHTML = cards(s, run); el.append(box);
      if (mine) box.onclick = e => { const b = e.target.closest('button'); if (!b || done || b.classList.contains('up')) return; done = true; Sound.start(); b.classList.add('press'); send({ q: s.k, v: +b.dataset.k }); };
    },
    build: Studio.build, draw(G, s, dt) { Studio.draw(G, dt, i => (i === s.turn ? 1.3 : 0.3), s.ph === 'show' ? i => (i === s.turn ? (s.hit ? 1 : -1) : 0) : null); }, camera: Studio.camera,
    onEvent(G, type, i) { if (type === 'card') { Sound.play('tap'); return true; } if (type === 'pair') { Sound.play('coin', 4); return true; } if (type === 'ask') { if (G.players[i].local) Sound.play('dice'); return true; } },
    score: (s, i) => pairs(s, i), result: s => Array.from({ length: s.n }, (_, i) => pairs(s, i))
  });
})();

// ==== Glückswürfeln ===============================================================================================
(() => {
  const ROUNDS = 5, THINK = 20, ROLL = 1.7;
  MiniGames.register({
    id: 'wuerfeln', name: 'Glücks\u00adwürfeln', icon: '🎲', kind: 'ruhig', max: 900, short: 'Weiter würfeln oder aufhören?', ctl: { type: 'pad', hint: 'Entscheide nach jedem Wurf: weiter oder Punkte sichern.' }, text: 'Ein Würfel für alle, seine Augen wandern in den Topf. Hör rechtzeitig auf, um die Punkte im Topf zu sichern. Bei einer Eins bekommt jeder, der noch dabei ist, nichts. Fünf Runden.',
    make: n => ({ i: 0, ph: 'roll', t: 0, k: 0, die: 2 + Math.floor(Math.random() * 5), pot: 0, on: Array(n).fill(true), ch: Array(n).fill(-1), got: Array(n).fill(0), pts: Array(n).fill(0) }),
    step(s, dt, I, E) {
      s.t += dt; const end = () => { s.ph = 'r'; s.t = 0; }, roll = first => { s.ph = 'roll'; s.t = 0; s.k++; s.ch.fill(-1); s.die = first ? 2 + Math.floor(Math.random() * 5) : 1 + Math.floor(Math.random() * 6); E.ev('roll'); };   // der erste Wurf einer Runde ist nie eine Eins
      if (s.ph === 'roll') { if (s.t < ROLL) return false; if (s.die === 1) { E.ev('bust'); end(); } else { s.pot += s.die; s.ph = 'q'; s.t = 0; E.ev('land'); } return false; }
      if (s.ph === 'q') {
        I.forEach((x, i) => { if (s.on[i] && s.ch[i] < 0 && x.a && x.a.q === s.k && (x.a.v === 0 || x.a.v === 1)) s.ch[i] = x.a.v; });
        const wait = s.on.some((on, i) => on && s.ch[i] < 0); if (wait && s.t < THINK || s.t < 0.9) return false;
        s.on.forEach((on, i) => { if (on && s.ch[i] !== 1) { s.on[i] = false; s.got[i] = s.pot; s.pts[i] += s.pot; } });   // wer nichts sagt, sichert
        if (s.on.some(Boolean)) roll(); else { E.ev('safe'); end(); } return false;
      }
      if (s.t < 3) return false; if (s.i + 1 >= ROUNDS) return true;
      s.i++; s.pot = 0; s.on.fill(true); s.got.fill(0); E.mem.forEach(m => { m.goal = 0; }); roll(true); return false;
    },
    bot(s, i, E) { if (s.ph !== 'q' || !s.on[i]) return {}; const m = E.mem[i]; m.goal ||= rnd(11, 23); if (m.k !== s.k) { m.k = s.k; m.at = rnd(1, 3); } if (s.t < m.at) return {}; const lead = Math.max(...s.pts.filter((_, k) => k !== i)) - s.pts[i], goal = s.i === ROUNDS - 1 && lead > 0 ? Math.max(m.goal, lead + 1) : m.goal; return { a: { q: s.k, v: s.pot >= goal ? 0 : 1 } }; },
    panel: s => `<small>Runde ${s.i + 1} von ${ROUNDS}</small><h3>${s.ph === 'r' ? (s.die === 1 && s.on.some(Boolean) ? 'Eine Eins! Der Topf ist weg' : 'Alle haben gesichert') : `Im Topf: ${s.pot} ${s.pot === 1 ? 'Punkt' : 'Punkte'}`}</h3>${s.ph === 'q' && s.t > THINK - 10 ? bar(THINK - s.t, 10) : ''}`,
    padKey: (s, i) => `${s.k}${s.ph}${s.on[i]}${s.ch[i]}`,
    pad(el, s, i, send, run) {
      if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`);
      const say = t => el.insertAdjacentHTML('beforeend', `<p class="mg-done">${t}</p>`);
      if (s.got[i]) return say(`${s.got[i]} Punkte gesichert`); if (s.ph === 'r') return say('Diese Runde leider nichts'); if (s.ph === 'roll') return say('Der Würfel rollt …'); if (s.ch[i] >= 0) return say(s.ch[i] ? 'Du würfelst weiter' : 'Du sicherst deine Punkte');
      const row = document.createElement('div'); row.className = 'mg-two'; for (const [v, t, c] of [[1, 'Weiter würfeln', 'big'], [0, `${s.pot} Punkte sichern`, 'big gold']]) { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.onclick = () => { Sound.start(); Sound.play('tap'); row.querySelectorAll('button').forEach(x => { x.disabled = true; }); send({ q: s.k, v }); }; row.append(b); } el.append(row);
    },
    build(G) { Studio.build(G); const d = G.die = MG.die ||= makeDice(); d.visible = true; d.castShadow = true; d.scale.setScalar(1.35); d.position.set(0, 4.5, 1); d.quaternion.identity(); G.scene.add(d); },
    draw(G, s, dt) {
      const d = G.die, u = s.ph === 'roll' ? clamp(s.t / ROLL, 0, 1) : 1, want = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...DICE_ROT[s.die])));
      if (u < 0.72) { d.rotateX(dt * 13); d.rotateY(dt * 9); } else d.quaternion.slerp(want, 1 - Math.exp(-dt * 16)); d.position.y = 4.5 + (u < 1 ? Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.8 * (1 - u) : 0);
      const bust = s.ph === 'r' && s.die === 1; Studio.draw(G, dt, i => (s.on[i] ? (bust ? -0.4 : 1) : 0.4), s.ph === 'r' ? i => (s.on[i] ? -1 : 1) : i => (s.got[i] ? 1 : 0));
    },
    camera: G => ({ x: 0, y: 3.2, z: 0, w: Studio.breit(G.players.length), d: 10.5, pitch: 0.12 }),
    onEvent(G, type) { const t = { roll: 'roll', land: 'dice', bust: 'bad', safe: 'star' }[type]; if (t) { Sound.play(t); return true; } },
    score: (s, i) => (s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.ph === 'q' && s.ch[i] >= 0 ? s.pts[i] + ' ✓' : s.pts[i]), result: s => s.pts
  });
})();

// ==== Früher oder später ============================================================================================
(() => {
  const N = 7, TIME = 25, Z = () => QUESTIONS.zeit;
  MiniGames.register({
    id: 'zeit', bank: 'zeit', name: 'Früher oder später', icon: '⏳', kind: 'quiz', max: 400, short: 'Was war zuerst?', ctl: { type: 'pad', hint: 'Tippe auf das, was es zuerst gab. Lass dir ruhig Zeit.' }, text: 'Drei Erfindungen oder Ereignisse: Was war zuerst? Jede richtige Antwort gibt einen Punkt. Schnelligkeit zählt nicht.',
    make(n) {
      const qs = drawQuestions('zeit', N), used = new Set(qs), op = qs.map(q => {
        const set = [q]; for (const far of [70, 400]) for (const k of shuffled([...Z().keys()])) { if (set.length > 2) break; if (!used.has(k) && Math.abs(Z()[k][2] - Z()[q][2]) <= far && set.every(o => Math.abs(Z()[k][2] - Z()[o][2]) >= 8)) { set.push(k); used.add(k); } } return shuffled(set);
      });
      return { ...askState(n), qs, op, right: op.map(o => o.indexOf(o.reduce((a, b) => (Z()[a][2] < Z()[b][2] ? a : b)))) };
    },
    step: (s, dt, I, E) => answerStep(s, dt, I, E, TIME, 5.5, () => 1),
    bot(s, i, E) { const m = E.mem[i]; if (s.ph !== 'q') return {}; m.plan ||= { at: rnd(3, 8), v: Math.random() < 0.45 ? s.right[s.i] : Math.floor(Math.random() * 3) }; return s.t > m.plan.at ? { a: { q: s.i, v: m.plan.v } } : {}; },
    satz: s => (s.ph === 'q' ? 'Was war zuerst?' : null), texts: s => s.op[s.i].map(k => `${Z()[k][0]} ${Z()[k][1]}`),
    panel(s, run) { const r = s.ph === 'r' ? s.right[s.i] : -1; return `<small>Frage ${s.i + 1} von ${N}</small>${frage('Was war zuerst?')}${s.ph === 'q' ? answerList(this.texts(s), run, r) + (s.t > TIME - 12 ? bar(TIME - s.t, 12) : '') : `<ol class="mg-years">${[...s.op[s.i]].sort((a, b) => Z()[a][2] - Z()[b][2]).map(k => `<li><b>${Z()[k][2]}</b>${Z()[k][0]} ${esc(Z()[k][1])}</li>`).join('')}</ol>`}`; },
    padKey: (s, i) => `${s.i}${s.ph}${s.a[i]}`, pad(el, s, i, send, run) { choices(el, this.texts(s), i, s.a[i], s.ph === 'r' ? s.right[s.i] : -1, v => send({ q: s.i, v }), run); el.querySelector('.mg-choices').classList.add('three'); },
    build: Studio.build, draw(G, s, dt) { Studio.draw(G, dt, i => 0.4 + s.pts[i] * 0.25, s.ph === 'r' ? i => (s.got[i] ? 1 : -1) : null); }, camera: Studio.camera,
    onEvent(G, type) { if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i]); return true; } }, score: (s, i) => (s.ph === 'q' && s.a[i] >= 0 ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+1)` : s.pts[i]), result: s => s.pts
  });
})();
