// Items, Inventar und Shop.
// Pro Zug darf vor dem Würfeln ein Item benutzt werden. Auch der Schutzschild muss aktiviert werden.
'use strict';

const MAX_ITEMS = 5, SHIELD_ROUNDS = 2;
const itemSvg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const pip = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#d8203a"/>`;
const ITEMS = {
  doppel: { name: 'Doppelwürfel', price: 5, text: 'Wirf in diesem Zug zwei Würfel.',
    svg: itemSvg(`<g stroke="#96102a" stroke-width="2"><rect x="4" y="15" width="24" height="24" rx="5" fill="#fff" transform="rotate(-10 16 27)"/><rect x="21" y="9" width="24" height="24" rx="5" fill="#fff" transform="rotate(12 33 21)"/></g>${pip(11, 24)}${pip(20, 32)}${pip(28, 15)}${pip(33, 21)}${pip(38, 27)}`) },

  ball: { name: 'Schneeball', price: 3, text: 'Triff jemanden, dann verliert die Figur bis zu 5 Münzen.',
    svg: itemSvg('<path d="M5 14h13M3 22h11M6 30h10" stroke="#9fc4ff" stroke-width="3.500" stroke-linecap="round"/><circle cx="30" cy="24" r="14" fill="#fff" stroke="#7fa6e0" stroke-width="2.500"/><path d="M25 17a9 9 0 0 1 8-2" fill="none" stroke="#c9dcfb" stroke-width="3" stroke-linecap="round"/>') },
  magnet: { name: 'Münzmagnet', price: 12, text: 'Zieht allen anderen Münzen ab oder einer Figur alles auf einmal.',
    svg: itemSvg('<path d="M10 8v16a14 14 0 0 0 28 0V8h-9v16a5 5 0 0 1-10 0V8z" fill="#d8203a" stroke="#96102a" stroke-width="2.500" stroke-linejoin="round"/><path d="M10 8h9v7h-9zM29 8h9v7h-9z" fill="#fff" stroke="#96102a" stroke-width="2.500"/><circle cx="24" cy="11" r="4" fill="#ffc62e"/>') },
  tausch: { name: 'Tauschstab', price: 10, text: 'Tausche den Platz mit jemandem deiner Wahl.',
    svg: itemSvg('<path d="M9 18h24l-6-7M39 31H15l6 7" fill="none" stroke="#4b1f8c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 18h24l-6-7M39 31H15l6 7" fill="none" stroke="#b98cff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>') },
  schlitten: { name: 'Sternschlitten', price: 20, text: 'Fliegt dich direkt vor den nächsten Stern.',
    svg: itemSvg('<path d="M30 4l2.600 5.300 5.900.8-4.300 4.100 1.100 5.800-5.300-2.800-5.300 2.800 1.100-5.800-4.300-4.100 5.900-.8z" fill="#ffc62e" stroke="#b86a00" stroke-width="1.500"/><path d="M5 17h7l4 9h23l-3 9H10z" fill="#d8203a" stroke="#96102a" stroke-width="2" stroke-linejoin="round"/><path d="M6 41h33a5 5 0 0 0 4-8" fill="none" stroke="#ffc62e" stroke-width="3.500" stroke-linecap="round"/>') },
  falle: { name: 'Falle', price: 4, text: `Leg sie auf ein Feld. Wer darauf landet, verliert ${EXTRA.trap} Münzen an dich.`,
    svg: itemSvg('<ellipse cx="24" cy="30" rx="19" ry="11" fill="#14204a" stroke="#d8203a" stroke-width="4"/><g fill="#d8f0ff" stroke="#6aa5d8" stroke-width="1.500" stroke-linejoin="round"><path d="M8 27l4-15 5 11z"/><path d="M20 20l5-15 5 15z"/><path d="M32 23l5-11 4 15z"/><path d="M13 37l5-12 5 14z"/><path d="M26 39l5-14 5 12z"/></g>') },
  schluessel: { name: 'Schlüssel', price: 4, text: 'Öffnet unterwegs den Geheimgang mit der Schatztruhe.',
    svg: itemSvg('<g fill="none" stroke="#b86a00" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="16" r="8"/><path d="M21 22l18 18M32 33l6-6M37 38l5-5"/></g><g fill="none" stroke="#ffc62e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="16" r="8"/><path d="M21 22l18 18M32 33l6-6M37 38l5-5"/></g>') },
  handschuh: { name: 'Diebeshandschuh', price: 6, text: 'Klaut einer Figur ein zufälliges Item.',
    svg: itemSvg('<path d="M12 44V28L7 19c-1.500-3 2.500-5.500 4.500-3l4 5V9c0-4 6-4 6 0V6c0-4 6-4 6 0v3c0-3.500 5.500-3.500 5.500 0v4c0-3 5-3 5 0v17c0 6-3 8-4 14z" fill="#3a2f63" stroke="#1b1440" stroke-width="2.500" stroke-linejoin="round"/><path d="M21.500 9v11M27.500 9v11M33 13v8" stroke="#1b1440" stroke-width="2" stroke-linecap="round"/><path d="M11 38h24" stroke="#ffc62e" stroke-width="5"/>') },
  eisblock: { name: 'Eisblock', price: 4, text: 'Friert jemanden ein: Der nächste Wurf ist höchstens eine 3.',
    svg: itemSvg('<path d="M9 15l15-8 15 8v18l-15 9-15-9z" fill="#8fd0f7" stroke="#2f7fc0" stroke-width="2.500" stroke-linejoin="round"/><path d="M9 15l15 8 15-8M24 23v19" fill="none" stroke="#2f7fc0" stroke-width="2.500" stroke-linejoin="round"/><path d="M9 15l15-8 15 8-15 8z" fill="#e6f6ff"/><path d="M14 23v8M19 28v5M33 24l-4 7" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>') },
  rentier: { name: 'Rentier-Entführung', price: 6, text: 'Ein Rentier trägt jemanden 5 Felder zurück.',
    svg: itemSvg('<path d="M17 18C9 17 6 11 7 4M9 12L3 9M31 18c8-1 11-7 10-14M39 12l6-3" fill="none" stroke="#8a5a2b" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="24" cy="28" rx="11" ry="14" fill="#a9713f"/><path d="M14 21l-8-1 7 7zM34 21l8-1-7 7z" fill="#a9713f"/><ellipse cx="24" cy="35" rx="8" ry="7" fill="#e8cfa6"/><circle cx="24" cy="33" r="4.500" fill="#ff2f3f"/><circle cx="19.500" cy="23" r="2" fill="#20233c"/><circle cx="28.500" cy="23" r="2" fill="#20233c"/>') },
  wunder: { name: 'Wundertüte', price: 6, text: 'Was drin ist, weiß niemand. Meistens etwas Gutes.',
    svg: itemSvg('<path d="M10 16h28l-3 28H13z" fill="#d9468f" stroke="#8f1f5a" stroke-width="2.500" stroke-linejoin="round"/><path d="M10 16l4-6 5 4 5-7 5 7 5-4 4 6z" fill="#ff8cc6" stroke="#8f1f5a" stroke-width="2" stroke-linejoin="round"/><path d="M19.500 25a4.500 4.500 0 1 1 6.500 4c-1.500.8-2 1.700-2 3.500" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><circle cx="24" cy="38" r="2.200" fill="#fff"/>') },
  duell: { name: 'Duell-Glocke', price: 8, text: 'Minispiel zu zweit um bis zu 10 Münzen.',
    svg: itemSvg('<path d="M24 6c-9 0-12 7-12 14 0 8-2 10-5 13h34c-3-3-5-5-5-13 0-7-3-14-12-14z" fill="#ffc62e" stroke="#b86a00" stroke-width="2.500" stroke-linejoin="round"/><circle cx="24" cy="5" r="3" fill="#b86a00"/><path d="M19 34a5 5 0 0 0 10 0z" fill="#b86a00"/><path d="M3 10l5 3M2 19h5M45 10l-5 3M46 19h-5" stroke="#d8203a" stroke-width="3" stroke-linecap="round"/><path d="M18 14c-1 3-1 5-1 9" stroke="#fff3b0" stroke-width="3" stroke-linecap="round" fill="none"/>') },
  maut: { name: 'Mautschranke', price: 5, text: 'Wer vorbeiläuft, zahlt dir 3 Münzen. Steht 3 Runden.',
    svg: itemSvg('<path d="M9 44V14M39 44V14" stroke="#7b563c" stroke-width="5" stroke-linecap="round"/><rect x="4" y="19" width="40" height="9" rx="3" fill="#fff" stroke="#96102a" stroke-width="2"/><path d="M8 19h6l-4 9H5zM21 19h6l-4 9h-6zM34 19h6l-4 9h-6z" fill="#d8203a"/><circle cx="24" cy="9" r="7" fill="#ffc62e" stroke="#b86a00" stroke-width="2"/><path d="M22 6.500h4L24 9c3 0 3 3.500 0 3.500-1 0-1.700-.3-2-1" fill="none" stroke="#b86a00" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>') },
  kompass: { name: 'Sternenkompass', price: 8, text: 'Schickt einen Stern an einen anderen Ort.',
    svg: itemSvg('<circle cx="24" cy="24" r="19" fill="#1c3f8f" stroke="#ffc62e" stroke-width="4"/><path d="M24 9l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#fff"/><path d="M24 9l4 11-4 4zM39 24l-11 4-4-4zM24 39l-4-11 4-4zM9 24l11-4 4 4z" fill="#ffc62e"/><circle cx="24" cy="24" r="2.500" fill="#d8203a"/>') },
  spiegel: { name: 'Spiegel', price: 6, text: 'Aktivieren: wirft den nächsten Angriff zurück, hält 2 Runden.',
    svg: itemSvg('<path d="M24 32v12" stroke="#5b2fa0" stroke-width="7" stroke-linecap="round"/><ellipse cx="24" cy="19" rx="14" ry="16" fill="#d9ecff" stroke="#8747d6" stroke-width="4.500"/><path d="M17 21l9-11M21 26l10-12" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><circle cx="24" cy="36" r="3" fill="#ffc62e"/>') },
  schild: { name: 'Schutzschild', price: 5, text: `Aktivieren: wehrt den nächsten Treffer ab, hält ${SHIELD_ROUNDS} Runden.`,
    svg: itemSvg('<path d="M24 5l16 5v13c0 10-7 17-16 21C15 40 8 33 8 23V10z" fill="#4aa8ff" stroke="#1c5fae" stroke-width="2.500" stroke-linejoin="round"/><path d="M24 14v19M15.500 19l17 9.500M32.500 19l-17 9.500" stroke="#fff" stroke-width="3" stroke-linecap="round"/>') }
};
for (const id in ITEMS) {
  ICON['item_' + id] = ITEMS[id].svg;
  const img = new Image(), tex = ITEMS[id].tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => { tex.needsUpdate = true; }; img.src = 'data:image/svg+xml,' + encodeURIComponent(ITEMS[id].svg);
}
const ITEM_IDS = Object.keys(ITEMS);
// Häufigkeit auf Item-Feldern und im Shop, starke Items sind selten. Den Sternschlitten hat der Shop immer
const ITEM_WEIGHT = { doppel: 6, ball: 6, magnet: 2, tausch: 3, falle: 4, schluessel: 3, schild: 2, schlitten: 1, handschuh: 4, eisblock: 4, rentier: 3, wunder: 5, duell: 3, maut: 3, kompass: 2, spiegel: 2 };
const SHOP_WEIGHT = { ...ITEM_WEIGHT, magnet: 4 };   // im Shop kostet der Magnet genug, darum liegt er dort öfter
const drawItem = (ids, weight = ITEM_WEIGHT) => { let r = Rng.next() * ids.reduce((a, id) => a + weight[id], 0); return ids.find(id => (r -= weight[id]) < 0) || ids[0]; };

Object.assign(Game.prototype, {
  itemSprite(id) { return new THREE.Sprite(new THREE.SpriteMaterial({ map: ITEMS[id].tex, transparent: true })); },
  usable(p) { return ITEM_IDS.filter(id => id !== 'schluessel' && p.items.includes(id) && !(id === 'schild' && p.shield) && this.canUse(p, id)); },
  dropItem(p, id) { p.items.splice(p.items.indexOf(id), 1); this.drawHud(); },

  // Karten zur Auswahl. list: [{ id, note, off }], foot: weitere Knöpfe wie bei ask()
  itemPanel(title, list, foot) {
    return new Promise(done => {
      const box = document.createElement('div'), h = document.createElement('h2'), grid = document.createElement('div'), row = document.createElement('div');
      const end = v => { Sound.start(); Sound.play('tap'); $('action').replaceChildren(); done(v); };
      box.className = 'itempanel'; h.textContent = title; grid.className = 'itemgrid'; row.className = 'row go';
      for (const o of list) {
        const it = ITEMS[o.id], b = document.createElement('button'); b.type = 'button'; b.className = 'item'; b.disabled = !!o.off;
        b.innerHTML = `${it.svg}<b>${it.name}</b><span>${it.text}</span><em>${o.note}</em>`; b.onclick = () => end(o.id); grid.append(b);
      }
      for (const [text, value, cls] of foot) { const b = this.button(text, cls); b.onclick = () => end(value); row.append(b); }
      box.append(h, grid, row); $('action').replaceChildren(box);
    });
  },
  // Würfelknopf plus Inventar. Liefert 1 oder das gewählte Item
  async askRoll(p, text, usable) {
    for (;;) {
      const v = await this.ask([...(usable.length ? [[`Items (${p.items.length})`, 'open', 'quiet roll']] : []), [text, 1, 'roll']]);
      if (v !== 'open') return v;
      const id = await this.itemPanel('Welches Item benutzt du?', usable.map(id => ({ id, note: p.items.filter(x => x === id).length + '× dabei' })), [['Zurück', null, 'quiet']]);
      if (id) return id;
    }
  },

  // --- Bekommen --------------------------------------------------------------------------
  async itemField(p, run) {
    Sound.play('event'); const id = drawItem(ITEM_IDS), it = ITEMS[id];
    this.closeUp = true; await this.openGift(p, 8, 1.1, run); await this.showItem(p, this.itemSprite(id), 1.7, run);
    if (p.items.length >= MAX_ITEMS) { await this.card('Inventar voll', `${p.name} hat schon ${MAX_ITEMS} Items und bekommt stattdessen 3 Münzen.`, p, run); this.closeUp = false; return this.coins(p, 3); }
    p.items.push(id); this.drawHud(); await this.card(it.name, it.text, p, run, 'item_' + id); this.closeUp = false;
  },

  async shop(p, run) {
    const stock = ['schlitten']; while (stock.length < 3) stock.push(drawItem(ITEM_IDS.filter(id => !stock.includes(id)), SHOP_WEIGHT));
    const cheap = Math.min(...stock.map(id => ITEMS[id].price)); Sound.play('bells'); this.turnTo(p, 0);
    if (p.items.length >= MAX_ITEMS || p.coins < cheap) {
      this.showCard('Shop', p.items.length >= MAX_ITEMS ? `${p.name} hat keinen Platz mehr im Inventar.` : `${p.name} hat zu wenig Münzen zum Einkaufen.`);
      await this.wait(1.5); this.check(run); $('card').hidden = true; return;
    }
    while (stock.length && p.items.length < MAX_ITEMS) {
      const can = stock.filter(id => ITEMS[id].price <= p.coins); if (!can.length) break;
      const auto = () => {   // Computer kauft höchstens ein Item und spart auf nahe Sterne
        const left = p.coins - (this.starDistance(p.node) < 9 ? this.starPrice() : 4), ok = can.filter(id => ITEMS[id].price <= (id === 'schlitten' ? p.coins - this.starPrice() : left));   // der Schlitten lohnt nur, wenn danach noch Geld für den Stern da ist
        return ok.length ? pick(ok) : null;
      };
      if (p.isBot) { this.note(`${p.name} stöbert im Shop`); await this.wait(1); this.check(run); $('action').replaceChildren(); }
      const id = await this.decide(p, () => this.itemPanel(`Shop: Du hast ${p.coins} Münzen und ${MAX_ITEMS - p.items.length} ${MAX_ITEMS - p.items.length === 1 ? 'Platz' : 'Plätze'} frei`,
        stock.map(id => ({ id, note: ITEMS[id].price + ' Münzen', off: ITEMS[id].price > p.coins })), [['Weitergehen', null, 'quiet']]), auto, [...can, null], run);
      this.check(run); if (id === null) break;
      stock.splice(stock.indexOf(id), 1); p.items.push(id); this.showCard(ITEMS[id].name, `${p.name} kauft ein.`, 'item_' + id);
      await Promise.all([this.coins(p, -ITEMS[id].price), this.showItem(p, this.itemSprite(id), 1.6, run)]); this.check(run); $('card').hidden = true;
      if (p.isBot) break;
    }
  },

  // --- Benutzen -----------------------------------------------------------------------------
  // Entscheidung der Computerspieler, ob sie ein Item einsetzen
  botItem(p) {
    const has = id => p.items.includes(id) && this.canUse(p, id), d = this.starDistance(p.node), rich = p.coins >= this.starPrice(), others = this.players.filter(q => q !== p);
    if (has('schlitten') && rich && d > 6) return 'schlitten';

    if (has('tausch') && rich && others.some(q => this.starDistance(q.node) + 8 < d)) return 'tausch';
    if (has('schild') && !p.shield && p.coins >= 10 && Rng.next() < 0.5) return 'schild';
    if (has('spiegel') && p.coins >= 10 && Rng.next() < 0.5) return 'spiegel';
    // Jemand mit genug Münzen steht kurz vor einem Stern, man selbst ist weiter weg
    if (others.some(q => { const e = this.starDistance(q.node); return q.coins >= this.starPrice() && e <= 7 && e < d; })) for (const id of ['rentier', 'eisblock', 'kompass']) if (has(id)) return id;
    const list = ['doppel', 'ball', 'magnet', 'falle', 'handschuh', 'eisblock', 'rentier', 'wunder', 'duell', 'maut'].filter(has);
    return list.length && Rng.next() < 0.55 ? pick(list) : null;
  },
  // Liefert { double } für den folgenden Wurf
  async useItem(p, id, run) {
    this.toggleMap(false); this.dropItem(p, id); p.stats.items++; this.showCard(ITEMS[id].name, `${p.name}: ${ITEMS[id].text}`, 'item_' + id);
    await this.showItem(p, this.itemSprite(id), 1.8, run); await this.wait(0.5); this.check(run); $('card').hidden = true;
    const others = this.players.filter(q => q !== p);
    if (id === 'doppel') return { double: true };
    if (id === 'schild') { p.shield = SHIELD_ROUNDS; this.drawHud(); Sound.play('star'); this.swirl(p, 0x6fc0ff, 26, 1, 0.18); await this.float(p, 'Schild aktiv!', 'good'); this.check(run); return {}; }

    if (id === 'ball' || id === 'tausch') {
      const best = id === 'ball' ? (a, b) => (b.coins > a.coins ? b : a) : (a, b) => (this.starDistance(b.node) < this.starDistance(a.node) ? b : a);
      const info = q => (id === 'ball' ? `${q.name} (${q.coins} Münzen)` : this.farText(q));
      const i = others.length === 1 ? others[0].index : await this.decide(p, () => this.ask(others.map(q => [info(q), q.index])), () => others.reduce(best).index, others.map(q => q.index), run);
      this.check(run); const q = this.players[i];
      if (id === 'ball') await this.snowballs(p, q, run, false); else await this.swapPlaces(p, q, run);
    }
    if (id === 'falle') await this.layTrap(p, run);
    if (id === 'magnet') await this.magnet(p, others, run);
    if (id === 'schlitten') {
      const star = this.state.stars.reduce((a, b) => (BOARD.distance(p.node, b) < BOARD.distance(p.node, a) ? b : a)); await this.flyTo(p, BOARD.previous(star), run);
    }
    await this.useSpecial(p, id, others, run);
    this.check(run); this.follow(p); await this.wait(0.5); this.check(run); return {};
  },
  // Von allen je 5 Münzen oder von einer Figur so viel, wie es von allen zusammen wären. Ab fünf Figuren je 3 oder von einer 15, sonst wäre ein Magnet mehr wert als ein Stern. -1 = alle
  async magnet(p, all, run) {
    const each = all.length > 3 ? 3 : 5, sum = 5 * Math.min(3, all.length), best = all.reduce((a, b) => (b.coins > a.coins ? b : a)), auto = () => (Math.min(sum, best.coins) > all.reduce((a, q) => a + Math.min(each, q.coins), 0) ? best.index : -1);
    if (all.length > 1) this.showCard('Münzmagnet', `Von allen je ${each} Münzen oder von einer Figur bis zu ${sum}?`, 'item_magnet');
    const k = all.length === 1 ? -1 : await this.decide(p, () => this.ask([[`Alle (je ${each})`, -1, 'gold'], ...all.map(q => [`${q.name}: ${Math.min(sum, q.coins)}`, q.index])]), auto, [-1, ...all.map(q => q.index)], run);
    this.check(run); $('card').hidden = true; const aim = k < 0 ? all : [this.players[k]], n = k < 0 ? each : sum, others = aim.filter(q => !q.mirror), back = aim.filter(q => q.mirror);
    this.wide = this.viewOf([p, ...aim]); await this.wait(0.7); this.check(run); Sound.play('whoosh'); this.swirl(p, 0xffd552, 30, 1.3, 0.24);
    const got = (await Promise.all(others.map(q => this.hurt(q, n)))).reduce((a, b) => a + b, 0); this.check(run);
    this.wide = null; this.follow(p); await this.wait(0.7); this.check(run); if (got) await this.coins(p, got);
    for (const q of back) { this.check(run); await this.reflect(q, p, run); const lost = await this.hurt(p, n); this.check(run); if (lost) { this.follow(q); await this.wait(0.5); this.check(run); await this.coins(q, lost); } }
  },

  // Schild läuft zu Beginn der eigenen Züge ab
  async ageShield(p) {
    this.ageTolls(p);
    if (p.mirror) { p.mirror--; this.drawHud(); if (!p.mirror) { Sound.play('bad'); await this.float(p, 'Spiegel vorbei', 'bad'); } }
    if (!p.shield) return;
    p.shield--; this.drawHud(); if (!p.shield) { Sound.play('bad'); await this.float(p, 'Schild vorbei', 'bad'); }
  },
  // Sichtbare Schutzkugel um die Figur, davor kreist das Symbol. In der letzten Runde flackert sie. Der Spiegel hat eine lila Kugel
  showShield(p) { this.guardBall(p, 'bubble', p.shield, 'schild', '.25,.6,1.', 0); this.guardBall(p, 'glass', p.mirror, 'spiegel', '.62,.3,1.', Math.PI); this.showFrozen(p); },
  guardBall(p, key, left, id, tint, phase) {
    if (!left) { if (p[key]) p[key].visible = false; return; }
    if (!p[key]) {
      const g = p[key] = new THREE.Group(), icon = g.icon = this.itemSprite(id); g.k = { value: 1 }; icon.scale.setScalar(0.75);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(phase ? 1.56 : 1.45, 32, 20), new THREE.ShaderMaterial({
        uniforms: { k: g.k }, transparent: true, depthWrite: false,
        vertexShader: 'varying float f; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }',
        fragmentShader: 'varying float f; uniform float k; void main(){ gl_FragColor=vec4(mix(vec3(' + tint + '),vec3(.85,.97,1.),f*f),(.2+pow(f,2.)*.8)*k); }'
      }));
      g.position.y = 1.1; g.add(ball, icon); p.mesh.add(g);
    }
    const t = this.world.time * 2.2 + phase, b = p[key]; b.visible = true; b.rotation.y = -p.mesh.rotation.y; b.icon.position.set(Math.sin(t) * 1.5, 0.1, Math.cos(t) * 1.5);
    b.k.value = left === 1 ? 0.75 + Math.sin(this.world.time * 6) * 0.25 : 1; b.scale.setScalar(1 + Math.sin(t) * 0.02);
  },

  // Schaden durch andere oder Unwetter. Ein aktiver Schild fängt ihn ab. Liefert die verlorenen Münzen
  // from: Wer angreift. Hat p einen Spiegel, trifft es diese Figur stattdessen
  async hurt(p, n, from = null) {
    if (from && p.mirror) { const run = this.run; await this.reflect(p, from, run); await this.hurt(from, n); return 0; }
    if (p.shield) { await this.blockHit(p); return 0; }
    const lost = Math.min(n, p.coins); await this.lose(p, n); return lost;
  },
  // Schild fängt etwas ab und ist danach weg
  async blockHit(p) {
      p.shield = 0; this.drawHud(); const run = this.run, c = p.mesh.position, mat = new THREE.MeshBasicMaterial({ color: 0x6fc0ff, transparent: true, opacity: 0.4, depthWrite: false });
      const b = this.prop(new THREE.Mesh(GEO.ball, mat)); Sound.play('dice');
      this.fx.burst(c.clone().setY(c.y + 1.2), 16, { color: 0x9fd8ff, speed: 5, size: 0.2 });
      await Promise.all([this.float(p, 'Abgewehrt!', 'good'), this.tween(1, t => { b.position.set(c.x, c.y + 1.1, c.z); b.scale.setScalar(1.7 * Math.min(1, t * 6) + Math.sin(t * 14) * 0.06); mat.opacity = 0.42 * (1 - t * t); })]);
      if (run === this.run) this.unprop(b);
  }
});
