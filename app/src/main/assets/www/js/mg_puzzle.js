// Puzzle: neun Teile an die richtige Stelle schieben und drehen. Aufbau eines Spiels: siehe Kopf von minigames.js.
// Die Fotos sind so ausgesucht, dass sich alle neun Teile in jeder Drehung deutlich unterscheiden. Neue nur hinten anfügen.
'use strict';

QUESTIONS.puzzle = `wecker steeldrum erdnuss felsenpinguin pfifferling kapuziner gibbon p_burger banane schneeleopard malaienbaer schimpanse skorpion schaeferhund chihuahua panda
lipizzaner p_dolby tajine venusfliegenfalle mandrill bordercollie labrador p_db5 aubergine tukan appaloosa bernhardiner mikroskop p_chiron vogelspinne murmeltier p_kaefer husky p_pferd p_pizza p_tulpe2 plasmakugel
gruenfink bernersenn p_gto jaguar roterpanda borobudur lavalampe birma dalmatiner adelie dohle trakai erdbeere biber p_modelt tordalk faultier p_zug rafflesia corgi taschenuhr aquaedukt kohlmeise gepard chillon p_weinberg`.split(/\s+/);

(() => {
  // Ein Brett ist eine Liste: an Stelle k liegt Teil Math.floor(b[k] / 4), gedreht um b[k] % 4 Vierteldrehungen
  const N = 2, TIME = 120, REST = 25, SHOW = 6, WIN = [6, 4, 3, 2], pic = s => QUESTIONS.puzzle[s.qs[s.i]], right = b => b.filter((v, k) => v === k * 4).length, valid = l => l.length === 9 && new Set(l.map(v => v >> 2)).size === 9 && l.every(v => v >= 0 && v < 36);
  const mix = () => { for (;;) { const l = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8]).map(k => k * 4 + Math.floor(Math.random() * 4)); if (!right(l)) return l; } };
  const deal = n => { const l = mix(); return Array.from({ length: n }, () => l.slice()); };   // alle beginnen gleich
  // Baut ein Brett aus neun Teilen. set(b) legt sie um, jedes Teil gleitet an seinen Platz
  function board(el, foto) {
    el.innerHTML = Array.from({ length: 9 }, (_, k) => `<div><span><img src="img/${foto}.jpg" alt="" draggable="false" style="left:${-(k % 3) * 100}%;top:${-Math.floor(k / 3) * 100}%"></span></div>`).join(''); const tiles = [...el.children], turn = Array(9).fill(null); el.now = null;
    el.put = (t, k, dx = 0, dy = 0) => { tiles[t].style.transform = `translate(calc(${k % 3 * 100}% + ${dx}px), calc(${Math.floor(k / 3) * 100}% + ${dy}px)) rotate(${turn[t] * 90}deg)`; };
    el.set = b => { const key = b.join(); if (key === el.now) return; el.now = key; b.forEach((v, k) => { const t = v >> 2, r = v & 3; turn[t] = turn[t] === null ? r : turn[t] + (r - turn[t] % 4 + 4) % 4; el.put(t, k); }); }; return tiles;
  }
  MiniGames.register({
    id: 'puzzle', bank: 'puzzle', name: 'Puzzle', icon: '🧩', kind: 'ruhig', max: 290, short: 'Bau das Bild richtig zusammen', ctl: { type: 'pad', cls: 'puzzle', hint: 'Tippe ein Teil an, um es zu drehen. Zieh es auf ein anderes, um die beiden zu tauschen.' },
    text: 'Oben siehst du das fertige Bild. Deine neun Teile liegen durcheinander und sind verdreht: Dreh sie und schieb sie an die richtige Stelle. Wer zuerst fertig ist, bekommt sechs Punkte, danach gibt es vier, drei und zwei. Sobald jemand fertig ist, haben die anderen noch 25 Sekunden. Gespielt werden zwei Bilder.',
    make: n => ({ i: 0, ph: 'q', t: 0, end: TIME, qs: drawQuestions('puzzle', N), b: deal(n), f: Array(n).fill(0), got: Array(n).fill(0), pts: Array(n).fill(0) }),   // f: wann fertig
    step(s, dt, I, E) {
      s.t += dt;
      if (s.ph === 'q') {
        I.forEach((x, i) => { const a = x.a; if (s.f[i] || !a || a.q !== s.i || !Array.isArray(a.l) || !valid(a.l)) return; s.b[i] = a.l.slice(); if (right(s.b[i]) === 9) { s.f[i] = s.t; s.end = Math.min(s.end, s.t + REST); E.ev('fertig', null, i); } });
        if (s.t > s.end || s.f.every(Boolean)) { s.ph = 'r'; s.t = 0; s.got = s.f.map((f, i) => (f ? WIN[Math.min(3, s.f.filter(g => g && g < f).length)] : right(s.b[i]) >= 5 ? 1 : 0)); s.got.forEach((g, i) => { s.pts[i] += g; }); E.ev('reveal'); }
      } else if (s.t > SHOW) { if (s.i + 1 >= N) return true; s.i++; s.ph = 'q'; s.t = 0; s.end = TIME; s.b = deal(s.b.length); s.f.fill(0); s.got.fill(0); E.mem.forEach(m => { m.at = null; }); E.ev('ask'); }
      return false;
    },
    // Legt Teil für Teil richtig, in menschlichem Tempo und mit kleinen Umwegen
    bot(s, i, E) {
      if (s.ph !== 'q' || s.f[i]) return {}; const m = E.mem[i]; m.pace ??= rnd(2.7, 4.6); m.at ??= rnd(4, 7); if (s.t < m.at) return {}; m.at = s.t + m.pace * rnd(0.55, 1.45);
      const b = s.b[i].slice(), wrong = b.map((v, k) => k).filter(k => b[k] >> 2 === k && b[k] & 3), lost = b.map((v, k) => k).filter(k => b[k] >> 2 !== k); if (Math.random() < 0.1) { const k = pick2(wrong.length ? wrong : lost); b[k] = (b[k] & ~3) | (b[k] + 1 & 3); }
      else if (wrong.length) b[pick2(wrong)] &= ~3; else if (lost.length) { const k = pick2(lost), j = b.findIndex(v => v >> 2 === k); [b[k], b[j]] = [b[j], b[k]]; } return { a: { q: s.i, l: b } };
    },
    panel(s, run) {
      const img = `<img src="img/${pic(s)}.jpg" alt="Vorlage">`; if (s.ph === 'q') return `<div class="mg-vorlage">${img}<small>Bild ${s.i + 1} von ${N}</small></div><div class="mg-minis">${run.players.map((p, i) => (p.local ? '' : `<figure style="--c:${p.color}"><figcaption>${esc(p.name)}</figcaption><div class="puz" data-i="${i}"></div></figure>`)).join('')}</div>`;
      return `<small>Bild ${s.i + 1} von ${N}</small><div class="mg-loesung">${img}</div><ol class="mg-guess">${run.players.map((p, i) => i).sort((a, b) => s.got[b] - s.got[a]).map(i => `<li style="--c:${run.players[i].color}"><b>${esc(run.players[i].name)}</b>${s.f[i] ? `${Math.round(s.f[i])} Sekunden` : `${right(s.b[i])} von 9 richtig`}</li>`).join('')}</ol>`;
    },
    // Die kleinen Bretter der anderen laufen mit
    live(s, el) { if (s.ph !== 'q') return; for (const m of el.querySelectorAll('.puz')) { if (!m.set) board(m, pic(s)); m.set(s.b[m.dataset.i]); m.classList.toggle('gut', !!s.f[m.dataset.i]); } },
    padKey: (s, i) => (s.ph === 'q' ? `${s.i}${!!s.f[i]}` : ''),
    pad(el, s, i, send, run) {
      const q = s.i, done = !!s.f[i], box = document.createElement('div'); box.className = 'puz gross' + (done ? ' gut' : ''); box.style.setProperty('--c', run.players[i].color); if (run.humans.length > 1) el.insertAdjacentHTML('beforeend', `<small>${esc(run.players[i].name)}</small>`); el.append(box);
      let b = (done ? [0, 4, 8, 12, 16, 20, 24, 28, 32] : s.b[i]).slice(), on = null; const tiles = board(box, pic(s)); box.set(b); if (done) { box.insertAdjacentHTML('beforeend', '<p>Fertig!</p>'); return; }
      const cell = e => { const r = box.getBoundingClientRect(), c = Math.floor((e.clientX - r.x) / r.width * 3), w = Math.floor((e.clientY - r.y) / r.height * 3); return c < 0 || w < 0 || c > 2 || w > 2 ? -1 : w * 3 + c; };
      const over = k => tiles.forEach((t, n) => t.classList.toggle('ziel', k >= 0 && b[k] >> 2 === n && n !== on.t));
      box.addEventListener('pointerdown', e => { const t = tiles.indexOf(e.target.closest('.puz>div')); if (on || t < 0) return; e.preventDefault(); Sound.start(); try { box.setPointerCapture(e.pointerId); } catch { /* egal */ } on = { id: e.pointerId, t, k: b.findIndex(v => v >> 2 === t), x: e.clientX, y: e.clientY, go: false }; tiles[t].classList.add('an'); });
      box.addEventListener('pointermove', e => { if (!on || e.pointerId !== on.id) return; const dx = e.clientX - on.x, dy = e.clientY - on.y; if (!on.go && Math.hypot(dx, dy) < 12) return; if (!on.go) { on.go = true; tiles[on.t].classList.add('zieh'); } box.put(on.t, on.k, dx, dy); over(cell(e)); });
      const end = (e, ok) => {
        if (!on || e.pointerId !== on.id) return; const { t, k, go } = on, to = go ? cell(e) : k; over(-1); on = null; tiles[t].classList.remove('an', 'zieh'); if (!ok || go && (to < 0 || to === k)) { box.put(t, k); return; }
        b = b.slice(); if (go) [b[k], b[to]] = [b[to], b[k]]; else b[k] = (b[k] & ~3) | (b[k] + 1 & 3); Sound.play(go ? 'hop' : 'tap'); box.set(b); send({ q, l: b });
      };
      box.addEventListener('pointerup', e => end(e, true)); box.addEventListener('pointercancel', e => end(e, false));
    },
    build(G, s) { Hof.build(G, 'puzzle', 10.5, 6.3); G.pre = preload(s.qs.map(q => QUESTIONS.puzzle[q])); },
    draw(G, s, dt) { const n = s.b.length; s.b.forEach((b, i) => { G.place(i, { x: -8.9 + i % 2 * 1.7, y: 0, z: (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 3.4 + i % 2 * 1.2, r: 0.5 }, dt, { still: true }); G.arrows[i].visible = false; if (s.ph === 'q' ? s.f[i] : s.got[i] >= 4) G.chars[i].body.position.y = Math.abs(Math.sin(G.time * 7 + i)) * 0.6; }); },
    onEvent(G, type, i) { if (type === 'fertig') { Sound.play(G.players[i].local ? 'star' : 'event'); return true; } if (type === 'reveal') { const s = G.run.st.s; soundFor(G, i => s.got[i] >= 3); return true; } },
    camera: () => ({ x: 0, y: 0, z: 0, w: 25, d: 15.4, pitch: 1.36 }), left: s => (s.ph === 'q' ? s.end - s.t : 0), score: (s, i) => (s.ph === 'q' && s.f[i] ? s.pts[i] + ' ✓' : s.got[i] ? `${s.pts[i]} (+${s.got[i]})` : s.pts[i]), result: s => s.pts
  });
})();
