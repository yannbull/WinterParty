// „Guess the Song“: Ein Lied beginnt mit einem kurzen Stück, das in jeder Stufe länger wird. Wer zuerst buzzert, sucht allein nach dem Titel.
// Liste, Suche und Laden der Hörproben: hits.js, Abspielen: audio.js. Jedes Gerät lädt und spielt die Musik selbst. Das Lied ist HITS[s.qs[s.i]].
// Phasen s.ph: w = Lied lädt noch, q = hören, b = eine Person sucht den Titel, f = falsch, n = nächste Stufe, r = Auflösung, x = kein Internet
'use strict';

(() => {
  // CLIP: Länge der Ausschnitte in Sekunden, PAY: Punkte dafür, THINK: Bedenkzeit nach dem Ausschnitt, ANS: Zeit zum Suchen
  const CLIP = [2, 4, 7, 11, 16], PAY = [5, 4, 3, 2, 1], LOSS = 2, ROUNDS = 5, SPARE = 3, SKIP = 9, FIRST = 100, THINK = 12, ANS = 25, SHOW = 7.5;
  // code: gehört zu jeder Eingabe, damit ein alter Tipp nach einem Fehlversuch nicht mehr zählt. open: Beim ersten Mal geht der Buzzer erst mit der Musik an
  const lead = s => (s.lv || s.k ? 0.5 : 1.4), time = s => lead(s) + CLIP[s.lv] + THINK, song = s => HITS[s.qs[s.i]], code = s => s.i * 100 + s.lv * 10 + s.k, open = s => s.lv > 0 || s.k > 0 || s.t >= lead(s);
  const codes = t => Array.from({ length: t.length }, (_, i) => t.charCodeAt(i)), seher = (s, i, run) => s.ph === 'b' && !run.players[s.who].local && run.humans[0].index === i;   // seher: schaut auf diesem Gerät beim Suchen zu
  const signed = n => (n > 0 ? '+' + n : '−' + -n);
  const KEYS = ['1234567890', 'qwertzuiop', 'asdfghjkl', 'yxcvbnm'];

  // Suchfeld mit eigener Tastatur. Die Tastatur des Handys bleibt zu (sie würde alles verdecken), eine echte Tastatur geht trotzdem
  // send(v, text): v = geratenes Lied oder -1, text = was gerade im Feld steht. Ohne send schaut man nur zu
  function searchField(el, s, name, send) {
    const box = document.createElement('div'), input = document.createElement('input'), list = document.createElement('div'), keys = document.createElement('div'); let done = !send;
    box.className = 'mg-suche'; list.className = 'mg-treffer'; keys.className = 'mg-abc'; input.type = 'text'; input.inputMode = 'none'; input.autocomplete = 'off'; input.spellcheck = false; input.maxLength = 40; input.placeholder = `${name ? name + ': ' : ''}Titel oder Künstler suchen`; input.setAttribute('aria-label', 'Titel oder Künstler suchen');
    const show = () => {
      const found = Hits.find(input.value); if (send) send(-1, input.value); list.replaceChildren(); list.scrollTop = 0;
      if (!found.length) { list.innerHTML = `<p>${input.value.trim() ? 'Dazu gibt es kein Lied. Versuch es mit weniger Buchstaben.' : 'Tippe ein paar Buchstaben und wähle dann das Lied aus.'}</p>`; return; }
      for (const k of found) {
        const b = document.createElement('button'), h = HITS[k]; b.type = 'button'; b.innerHTML = `<b>${esc(h.t)}</b><small>${esc(h.a)}</small>`; b.disabled = !send; if (s.no.includes(k)) { b.disabled = true; b.classList.add('weg'); }
        b.onclick = () => { if (done) return; done = true; Sound.play('tap'); b.classList.add('mine'); box.querySelectorAll('button,input').forEach(x => { x.disabled = true; }); send(FIRST + k, input.value); }; list.append(b);
      }
    };
    if (!send) { box.classList.add('zusehen'); input.readOnly = true; input.tabIndex = -1; input.value = s.tx; input.placeholder = `${name} tippt gleich …`; show(); if (!s.tx) list.replaceChildren(); box.append(input, list); el.append(box); return; }
    const type = c => { if (done) return; const v = input.value, a = input.selectionStart ?? v.length, z = input.selectionEnd ?? a, from = c || a !== z ? a : Math.max(0, a - 1); if (c && v.length - (z - a) >= 40) return; input.value = v.slice(0, from) + c + v.slice(z); input.setSelectionRange(from + c.length, from + c.length); show(); };
    const key = (row, c, text, label, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = cls; b.tabIndex = -1; if (label) b.setAttribute('aria-label', label); b.onpointerdown = e => { e.preventDefault(); type(c); }; b.onmousedown = e => e.preventDefault(); b.onclick = e => { if (!e.detail) type(c); }; row.append(b); };
    KEYS.forEach((l, r) => { const row = document.createElement('div'); for (const c of l) key(row, c, c.toUpperCase()); if (r === 3) { key(row, ' ', 'Leer', 'Leerzeichen', 'leer'); key(row, '', '⌫', 'Löschen', 'del'); } keys.append(row); });
    input.oninput = show; input.onkeydown = e => { if (e.key !== 'Enter') return; const l = list.querySelectorAll('button:not(:disabled)'); e.preventDefault(); if (l.length === 1) l[0].click(); else if (l.length) l[0].focus(); };
    box.append(input, list, keys); el.append(box); show(); input.focus({ preventScroll: true });
  }

  MiniGames.register({
    id: 'song', bank: 'hits', note: 'braucht Internet', name: 'Guess the Song', icon: '🎵', kind: 'buzzer', max: 1500, still: true, short: 'Erkenne das Lied am Anfang',
    ctl: { type: 'pad', cls: 'buzz', hint: 'Mach den Ton an! Drück den Buzzer, wenn du das Lied kennst, und such dann nach Titel oder Künstler.' },
    text: `Klassiker und Hits aus den 70ern bis zu den 2010ern. Zuerst hörst du nur ein ganz kurzes Stück. Wer es erkennt, drückt den Buzzer. Nur wer am schnellsten war, darf den Titel suchen. Falsch geraten kostet ${LOSS} Punkte, und du bist für dieses Lied gesperrt. Dann sind die anderen dran. Wollen alle überspringen, kommt ein längeres Stück, das aber weniger Punkte bringt: erst ${PAY[0]}, am Ende nur noch ${PAY.at(-1)}.`,
    // k: Fehlversuche bei diesem Lied, who: wer gerade sucht, v: geratenes Lied (-1 = keins), tx: was gerade im Suchfeld steht, no: schon falsch geratene Lieder, got: Punkte bei diesem Lied
    make: n => ({ i: 0, lv: 0, k: 0, bad: 0, ph: 'w', t: 0, who: -1, v: -1, tx: '', skip: Array(n).fill(false), lock: Array(n).fill(false), got: Array(n).fill(0), pts: Array(n).fill(0), no: [], qs: drawQuestions('hits', ROUNDS + SPARE) }),   // SPARE: Ersatz, falls eine Hörprobe nicht lädt
    step(s, dt, I, E) {
      s.t += dt; const to = ph => { s.ph = ph; s.t = 0; }, hear = () => { s.who = -1; s.v = -1; s.tx = ''; s.skip.fill(false); to('q'); }, tip = i => (I[i].a && I[i].a.q === code(s) ? I[i].a.v : -1);
      if (s.ph === 'w') {
        const k = s.qs[s.i]; Hits.want(k); const st = Hits.state(k);
        if (st === 'ready') hear(); else if (st === 'bad') { s.bad++; if (s.bad > SPARE) to('x'); else s.qs.splice(s.i, 1); }
      } else if (s.ph === 'x') return s.t > 4;
      else if (s.ph === 'q') {
        const free = I.map((x, i) => i).filter(i => !s.lock[i]), fast = open(s) ? free.filter(i => tip(i) === BUZZ) : []; for (const i of free) if (tip(i) === SKIP) s.skip[i] = true;
        if (fast.length) { s.who = fast[Math.floor(Math.random() * fast.length)]; to('b'); E.ev('buzz', null, s.who); }
        else if (s.t > time(s) || s.t > 0.8 && free.every(i => s.skip[i])) { const end = s.lv + 1 >= CLIP.length; to(end ? 'r' : 'n'); E.ev(end ? 'ask' : 'more'); }
      } else if (s.ph === 'b') {
        const v = tip(s.who) - FIRST, w = s.who, a = I[w].a; if (a && a.q === code(s) && Array.isArray(a.l)) s.tx = String.fromCharCode(...a.l.slice(0, 40)); if (!(v >= 0 && v < HITS.length) && s.t < ANS) return false;
        s.v = v >= 0 && v < HITS.length ? v | 0 : -1; const ok = s.v === s.qs[s.i], p = ok ? PAY[s.lv] : -LOSS; s.got[w] += p; s.pts[w] += p; if (!ok) { s.lock[w] = true; if (s.v >= 0) s.no.push(s.v); } to(ok ? 'r' : 'f'); E.ev(ok ? 'good' : 'wrong', null, w);
      } else if (s.ph === 'f') { if (s.t > 2.8) { s.k++; if (s.lock.every(Boolean)) { s.who = -1; to('r'); } else hear(); } }
      else if (s.ph === 'n') { if (s.t > 1.8) { s.lv++; hear(); } }
      else if (s.t > SHOW) { if (s.i + 1 >= ROUNDS) return true; s.i++; s.lv = 0; s.k = 0; s.who = -1; s.lock.fill(false); s.got.fill(0); s.no = []; to('w'); }
      return false;
    },
    bot(s, i, E) {
      const m = E.mem[i], q = code(s);
      if (s.ph === 'q' && !s.lock[i]) { if (!m.plan || m.plan.q !== q) m.plan = { q, at: lead(s) + CLIP[s.lv] * 0.7 + rnd(1, 5), v: Math.random() < [0.05, 0.1, 0.18, 0.26, 0.38][s.lv] ? BUZZ : SKIP }; return s.t > m.plan.at ? { a: { q, v: m.plan.v } } : {}; }
      if (s.ph !== 'b' || s.who !== i) return {};
      // Ohne eigenen Plan ist der Computer für jemanden eingesprungen und weiß es seltener
      if (!m.re || m.re.q !== q) { const r = s.qs[s.i], ok = Math.random() < (m.plan && m.plan.q === q && m.plan.v === BUZZ ? 0.85 : 0.3), near = shuffled([...HITS.keys()].filter(k => k !== r && !s.no.includes(k) && Math.abs(HITS[k].y - HITS[r].y) < 9)); m.re = { q, at: rnd(2.5, 5.5), v: FIRST + (ok ? r : near[0]) }; }
      const h = HITS[m.re.v - FIRST], text = codes(m.re.v % 2 ? h.t : h.a).slice(0, 7); return { a: { q, v: s.t > m.re.at ? m.re.v : -1, l: text.slice(0, Math.floor(s.t / m.re.at * 9)) } };
    },
    clock: s => (s.ph === 'q' ? [Math.min(THINK, time(s) - s.t), THINK, s.t < time(s) - THINK] : s.ph === 'b' ? [ANS - s.t, ANS] : null),
    panel(s, run) {
      if (s.ph === 'x') return '<h3>Hier fehlt das Internet</h3><p>Ohne Internet gibt es keine Musik. Das Spiel geht gleich weiter.</p>';
      const head = `<small>Lied ${s.i + 1} von ${ROUNDS}</small>`, S = song(s), p = run.players[s.who], sum = CLIP.at(-1); if (s.ph === 'w') return `${head}<h3>Das Lied wird geladen …</h3>`;
      if (s.ph === 'r') return `${head}<h3>${esc(S.t)}</h3><p>${esc(S.a)}, ${S.y}</p>${p ? badge(p, `${esc(p.name)} bekommt ${PAY[s.lv]} ${PAY[s.lv] === 1 ? 'Punkt' : 'Punkte'}`) : '<p class="mg-sol">Niemand hat es erkannt</p>'}<small class="mg-quelle">Hörprobe von Apple Music</small>`;
      if (s.ph === 'b') return `${head}${badge(p, p.local && run.humans.length === 1 ? 'Du bist dran!' : `${esc(p.name)} sucht den Titel …`, p.local ? 'hier' : '')}${BAR}`;
      if (s.ph === 'f') { const h = HITS[s.v]; return `${head}<h3>${h ? `„${esc(h.t)}“ stimmt nicht` : 'Zu spät!'}</h3>${h ? `<p>${esc(h.a)}</p>` : ''}${badge(p, `${esc(p.name)}: −${LOSS} Punkte und für dieses Lied gesperrt`)}`; }
      const strip = `<div class="mg-lied" aria-hidden="true">${CLIP.map((c, k) => `<i class="${k < s.lv ? 'war' : k === s.lv ? 'ist' : ''}" style="flex:${(c - (CLIP[k - 1] || 0)) / sum + 0.05}"><b></b></i>`).join('')}</div>`;
      return `${head}<h3>Welches Lied ist das?</h3>${strip}${s.ph === 'n' ? '<p class="mg-sol">Noch niemand weiß es. Jetzt kommt ein längeres Stück.</p>' : `<p>${Hits.state(s.qs[s.i]) === 'bad' ? 'Auf diesem Gerät lädt das Lied nicht, hör bei den anderen mit' : `Richtig: <b>+${PAY[s.lv]}</b>, falsch: <b>−${LOSS}</b> und gesperrt`}</p>${BAR}`}`;
    },
    // Füllt den Streifen so weit, wie der Ausschnitt gerade läuft, und schaltet den Buzzer mit der Musik frei
    live(s, el) {
      el.parentElement.querySelectorAll('.mg-buzz').forEach(b => b.classList.toggle('bald', !open(s))); const box = el.querySelector('.mg-lied'); if (!box) return;
      const at = s.ph === 'q' ? Sound.clipPos() : -1; [...box.children].forEach((x, k) => { const from = CLIP[k - 1] || 0; x.firstChild.style.transform = `scaleX(${clamp((at - from) / (CLIP[k] - from), 0, 1).toFixed(3)})`; });
    },
    // Wer übersprungen hat, steht nicht im Schlüssel: Sonst wären die Knöpfe der anderen am selben Gerät kurz gesperrt
    padKey: (s, i, run) => seher(s, i, run) ? `z${code(s)}${s.tx}` : (s.ph === 'q' ? `q${code(s)}${s.lock[i]}${Sound.on}` : s.ph === 'b' && s.who === i ? `b${code(s)}` : ''),
    pad(el, s, i, send, run) {
      const many = run.humans.length > 1, q = code(s), name = many ? run.players[i].name : ''; if (seher(s, i, run)) { searchField(el, s, run.players[s.who].name); el.lastElementChild.style.setProperty('--c', run.players[s.who].color); return; } if (s.ph === 'b') return searchField(el, s, name, (v, text) => send({ q, v, l: codes(text) }));
      const row = document.createElement('div'); row.className = 'mg-liedknopf';
      if (s.lock[i]) el.insertAdjacentHTML('beforeend', `<p class="mg-done">${name ? esc(name) + ': ' : ''}Für dieses Lied gesperrt</p>`);
      else { const b = document.createElement('button'); b.type = 'button'; b.className = 'mg-buzz' + (open(s) ? '' : ' bald'); b.innerHTML = `<b>Buzzer</b>${name ? `<span>${esc(name)}</span>` : ''}`; b.onpointerdown = b.onclick = () => { if (b.disabled || !open(run.st.s)) return; b.disabled = true; Sound.start(); send({ q, v: BUZZ }); }; el.append(b); }
      if (run.humans[0].index === i) {
        const b = document.createElement('button'), off = !Sound.on; b.type = 'button'; b.className = 'big quiet' + (many ? ' klein' : ''); b.textContent = off ? (many ? '🔇' : 'Ton einschalten') : many ? '↻' : 'Nochmal hören'; b.setAttribute('aria-label', off ? 'Ton einschalten' : 'Nochmal hören');
        b.onclick = () => { Sound.start(); if (!Sound.on) { Sound.setOn(true); run.app.savePrefs(); $('sound').setAttribute('aria-pressed', true); } const now = run.st.s; if (now.ph === 'q' && Hits.sound(now.qs[now.i])) Sound.clip(Hits.sound(now.qs[now.i]), CLIP[now.lv]); }; row.append(b);
      }
      if (!s.lock[i]) { const b = document.createElement('button'), set = () => { b.disabled = true; b.classList.add('mine'); b.textContent = 'Übersprungen'; }; b.type = 'button'; b.className = 'big quiet'; b.textContent = 'Überspringen'; b.onclick = () => { set(); Sound.start(); Sound.play('tap'); send({ q, v: SKIP }); }; if (s.skip[i]) set(); row.append(b); }
      if (row.firstChild) el.append(row);
    },
    free: () => Hits.clear(),
    build(G, s) {
      Studio.build(G); G.heard = ''; Hits.clear();
      // Zwei Lautsprecher, deren Membranen im Takt wippen
      G.cones = []; for (const k of [-1, 1]) {
        const x = k * 7.1, z = -2.1; G.solid(b => { b.at(x, 0.2, z, -k * 0.35, 1); b.add(GEO.box, 0x2a2438, [0, 1.75, 0], [0, 0, 0], [1.9, 3.5, 1.3]).add(GEO.box, 0x7b4f35, [0, 3.56, 0], [0, 0, 0], [2.05, 0.14, 1.45]).add(GEO.box, 0x7b4f35, [0, 0.06, 0], [0, 0, 0], [2.05, 0.14, 1.45]).add(GEO.ball, 0xf6faff, [0, 3.66, 0], [0, 0, 0], [0.95, 0.16, 0.66]); for (const [y, r] of [[1.15, 0.74], [2.62, 0.48]]) b.add(MG.disc, 0xd8a441, [0, y, 0.62], [Math.PI / 2, 0, 0], [r, 0.12, r]).add(MG.disc, 0x14111e, [0, y, 0.65], [Math.PI / 2, 0, 0], [r * 0.88, 0.12, r * 0.88]); });
        for (const [y, r] of [[1.15, 0.6], [2.62, 0.38]]) { const g = new THREE.Group(), m = G.mesh(GEO.ball, 0x4b4560, { roughness: 0.45 }); g.position.set(x, 0.2 + y, z); g.rotation.y = -k * 0.35; m.position.z = 0.68; m.scale.set(r, r, 0.12); g.add(m); G.scene.add(g); G.cones.push([m, r]); }
      }
    },
    draw(G, s, dt) {
      Studio.draw(G, dt, i => (s.who === i && s.ph !== 'q' ? 1.7 : 0.4 + clamp(s.pts[i], -1, 25) * 0.05), i => (s.ph === 'r' ? (s.got[i] > 0 ? 1 : s.lock[i] ? -1 : 0) : s.ph === 'f' && s.who === i ? -1 : 0));
      const now = s.qs[s.i], next = s.i + 1 < ROUNDS ? s.qs[s.i + 1] : undefined; Hits.want(now); if (Hits.state(now) === 'ready') Hits.want(next); Hits.keep([now, next]);
      if (G.run.st.ph === 'play') {
        // Während jemand sucht, ist es still
        const go = s.ph === 'q' ? s.t >= lead(s) : s.ph === 'r' && s.t >= 0.9, key = s.ph + code(s);
        if (go && G.heard !== key) { if (Hits.sound(now)) { G.heard = key; Sound.clip(Hits.sound(now), s.ph === 'r' ? SHOW - 1.1 : CLIP[s.lv], s.ph === 'r' ? CLIP[s.lv] : 0); } } else if (!go && s.ph !== 'q') Sound.clipStop();
      } else Sound.clipStop();
      const p = Sound.pulse(); for (const [m, r] of G.cones) { m.scale.set(r * (1 + p * 0.1), r * (1 + p * 0.1), 0.12 + p * 0.22); }
      if (p > 0.45 && G.time - (G.puffed || 0) > 0.4) { G.puffed = G.time; G.fx.burst(new THREE.Vector3((Math.random() < 0.5 ? -1 : 1) * 6.7, 3.2, -1.2), 2, { color: pick2([0xffd552, 0x4aa8ff, 0xff6b7d, 0x6fe0a0]), speed: 2.4, size: 0.16, life: 0.9 }); }
    },
    camera: Studio.camera,
    onEvent(G, type, i) { const t = { good: 'star', wrong: 'bad', more: 'event' }[type]; if (type === 'buzz') Sound.play('bell', i); else if (t) Sound.play(t); return type === 'buzz' || !!t; },
    score: (s, i) => (s.pts[i] < 0 ? '−' + -s.pts[i] : s.pts[i]) + (s.ph === 'r' || s.ph === 'f' ? (s.got[i] ? ` (${signed(s.got[i])})` : '') : s.lock[i] ? ' 🔒' : s.ph === 'q' && s.skip[i] ? ' ⏭' : ''), result: s => s.pts
  });
})();
