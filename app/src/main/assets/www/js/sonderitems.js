// Die ausgefallenen Items: Diebeshandschuh, Eisblock, Rentier, Wundertüte, Duell-Glocke, Mautschranke, Sternenkompass, Spiegel.
// Namen, Preise und Bilder stehen in items.js. Wie überall gilt fürs WLAN: Was den Spielstand ändert, nutzt Rng/pick(), reine Optik Math.random().
'use strict';

const SPECIAL = { mirrorRounds: 2, stake: 10, toll: 3, tollRounds: 3, back: 5, ice: 3, luck: 15 };

// Ein fliegendes Rentier, schaut nach +z
function makeReindeer() {
  const b = new Builder(), fur = 0x9a6642, dark = 0x6b4128, horn = 0xe8cfa6;
  b.add(GEO.ball, fur, [0, 0.9, 0], [0, 0, 0], [0.42, 0.44, 0.95]).add(GEO.ball, 0xc79a6c, [0, 0.72, 0.05], [0, 0, 0], [0.32, 0.32, 0.78]).add(GEO.ball, 0xf3e2c8, [0, 1.1, -0.95], [0, 0, 0], 0.17)
    .add(GEO.cyl, fur, [0, 1.35, 0.86], [0.6, 0, 0], [0.19, 0.85, 0.19]).add(GEO.ball, fur, [0, 1.78, 1.22], [0.25, 0, 0], [0.25, 0.26, 0.42]).add(GEO.ball, 0xff2f3f, [0, 1.7, 1.64], [0, 0, 0], 0.13)
    .add(GEO.ring, 0xe0263c, [0, 1.24, 0.72], [0.9, 0, 0], [0.26, 0.26, 0.55]).add(GEO.ball, 0xffc62e, [0, 1.02, 0.98], [0, 0, 0], 0.1).add(GEO.box, 0xe0263c, [0, 1.33, -0.05], [0, 0, 0], [0.62, 0.08, 0.8]);
  for (const q of [-1, 1]) {
    b.add(GEO.ball, 0x20233c, [q * 0.17, 1.88, 1.47], [0, 0, 0], 0.055).add(GEO.ball, fur, [q * 0.28, 1.95, 1.05], [0, 0, q * -0.7], [0.07, 0.17, 0.05]);
    b.add(GEO.cyl, dark, [q * 0.22, 0.42, 0.95], [-1, 0, 0], [0.075, 0.85, 0.075]).add(GEO.cyl, dark, [q * 0.22, 0.42, -0.95], [1, 0, 0], [0.075, 0.85, 0.075]);
    b.add(GEO.cyl, horn, [q * 0.24, 2.28, 1.02], [-0.3, 0, -q * 0.45], [0.045, 0.75, 0.045]).add(GEO.cyl, horn, [q * 0.36, 2.42, 1.14], [0.6, 0, -q * 0.3], [0.035, 0.4, 0.035]).add(GEO.cyl, horn, [q * 0.46, 2.55, 0.92], [-0.7, 0, -q * 0.9], [0.035, 0.36, 0.035]);
  }
  const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); m.castShadow = true; const g = new THREE.Group(); g.add(m); return g;
}
// Tor mit gestreiftem Balken in der Farbe des Besitzers
function makeToll(color) {
  const b = new Builder(), wood = 0x7b563c;
  for (const k of [-1, 1]) b.add(GEO.cyl, wood, [k * 1.12, 1.15, -0.75], [0, 0, 0], [0.11, 2.3, 0.11]).add(GEO.ball, 0xffffff, [k * 1.12, 2.34, -0.75], [0, 0, 0], [0.18, 0.12, 0.18]);
  for (let i = 0; i < 7; i++) b.add(GEO.box, i % 2 ? 0xffffff : color, [-1.02 + i * 0.34, 1.98, -0.75], [0, 0, 0], [0.34, 0.24, 0.16]);
  b.add(GEO.cyl, 0xb86a00, [0, 2.42, -0.72], [Math.PI / 2, 0, 0], [0.42, 0.12, 0.42]).add(GEO.cyl, 0xffc62e, [0, 2.42, -0.68], [Math.PI / 2, 0, 0], [0.34, 0.12, 0.34]).add(GEO.ring, color, [0, 0.06, 0], [Math.PI / 2, 0, 0], [0.98, 0.98, 0.5]);
  for (let i = 0; i < 3; i++) b.add(GEO.box, 0xb86a00, [(i - 1) * 0.17, 2.42, -0.6], [0, 0, 0], [0.07, 0.3, 0.04]);
  const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); m.castShadow = true; return m;
}

Object.assign(Game.prototype, {
  // Lohnt sich das Item gerade überhaupt?
  canUse(p, id) {
    const o = this.players.filter(q => q !== p);
    return id === 'handschuh' ? o.some(q => q.items.length) : id === 'eisblock' ? o.some(q => !q.frozen) : id === 'duell' ? p.coins > 0 && o.some(q => q.coins > 0) : id === 'spiegel' ? !p.mirror : true;
  },
  farText(q) { return `${q.name}: noch ${this.starDistance(q.node)} bis ⭐`; },
  // Eine andere Figur auswählen. info(q): Text auf dem Knopf
  async pickFigure(p, list, info, auto, run) {
    const i = list.length === 1 ? list[0].index : await this.decide(p, () => this.ask(list.map(q => [info(q), q.index])), auto, list.map(q => q.index), run); this.check(run); return this.players[i];
  },
  async useSpecial(p, id, others, run) {
    const far = q => this.starDistance(q.node), least = (l, f) => l.reduce((a, b) => (f(b) < f(a) ? b : a));
    if (id === 'spiegel') { p.mirror = SPECIAL.mirrorRounds; this.drawHud(); Sound.play('star'); this.swirl(p, 0xd9b3ff, 26, 1, 0.18); await this.float(p, 'Spiegel aktiv!', 'good'); }
    if (id === 'handschuh') { const l = others.filter(q => q.items.length), q = await this.pickFigure(p, l, q => `${q.name} (${q.items.length} ${q.items.length === 1 ? 'Item' : 'Items'})`, () => least(l, q => -q.items.length).index, run); await this.steal(p, q, run); }
    if (id === 'eisblock') { const l = others.filter(q => !q.frozen), q = await this.pickFigure(p, l, q => this.farText(q), () => least(l, far).index, run); await this.freeze(p, q, run); }
    if (id === 'rentier') { const q = await this.pickFigure(p, others, q => this.farText(q), () => least(others, far).index, run); await this.kidnap(p, q, run); }
    if (id === 'wunder') await this.luckyBag(p, others, run);
    if (id === 'duell') { const l = others.filter(q => q.coins > 0), q = await this.pickFigure(p, l, q => `${q.name}: um ${Math.min(SPECIAL.stake, p.coins, q.coins)}`, () => least(l, q => -q.coins).index, run); await this.duel(p, q, run); }
    if (id === 'maut') await this.layTrap(p, run, 'maut');
    if (id === 'kompass') await this.compass(p, others, run);
  },

  // --- Abwehr ----------------------------------------------------------------------------------
  // Spiegel wirft einen Angriff auf p zurück
  async reflect(q, p, run) {
    q.mirror = 0; this.drawHud(); this.wide = null; this.follow(q); Sound.play('star'); this.swirl(q, 0xd9b3ff, 24, 0.9, 0.2);
    await Promise.all([this.float(q, 'Gespiegelt!', 'good'), this.tween(0.6, t => { q.mesh.body.rotation.y = t * Math.PI * 2; })]); this.check(run); q.mesh.body.rotation.y = 0;
    const a = q.mesh.position.clone().setY(q.mesh.position.y + 1.3), b = p.mesh.position.clone().setY(p.mesh.position.y + 1.2); Sound.play('whoosh');
    for (let i = 0; i < 12; i++) this.fx.add({ delay: i * 0.03, life: 0.6, size: 0.26, color: i % 2 ? 0xffffff : 0xc79bff, path: (u, pos) => { pos.lerpVectors(a, b, u); pos.y += Math.sin(u * Math.PI) * 2.5; } });
    this.follow(p); await this.wait(0.8); this.check(run);
  },
  // Angriff ohne Münzen: Liefert [wer handelt, wen es trifft], null = abgewehrt
  async attack(p, q, run) {
    this.follow(q); await this.wait(0.7); this.check(run); let by = p, to = q; if (q.mirror) { await this.reflect(q, p, run); by = q; to = p; }
    if (to.shield) { await this.blockHit(to); this.check(run); return null; } return [by, to];
  },

  // --- Diebeshandschuh ---------------------------------------------------------------------------
  async steal(p, q, run) {
    const hit = await this.attack(p, q, run); if (!hit) return; const [by, to] = hit;
    if (!to.items.length) { await this.float(to, 'Nichts zu holen', 'bad'); this.check(run); return; }
    const id = pick(to.items), full = by.items.length >= MAX_ITEMS; this.dropItem(to, id); Sound.play('bad'); this.tween(0.5, t => { to.mesh.body.rotation.z = Math.sin(t * Math.PI * 4) * 0.22 * (1 - t); });
    if (!full) by.items.push(id); this.drawHud(); this.showCard(full ? 'Weg damit!' : 'Geklaut!', full ? `${to.name} verliert ein Item: ${ITEMS[id].name}.` : `${by.name} schnappt sich von ${to.name}: ${ITEMS[id].name}.`, 'item_' + id);
    const s = this.prop(this.itemSprite(id)), a = to.mesh.position.clone().setY(to.mesh.position.y + 1.4), b = by.mesh.position.clone().setY(by.mesh.position.y + 1.4); this.wide = this.viewOf([to, by]);
    await this.tween(1.6, t => { const e = t * t * (3 - 2 * t); s.position.lerpVectors(a, b, e); s.position.y += Math.sin(e * Math.PI) * 5; s.scale.setScalar(1.7 * Math.min(1, t * 5, (1 - t) * 8 + 0.05)); }); this.check(run); this.unprop(s);
    this.fx.burst(b, 14, { color: 0xffd552, speed: 4.5, size: 0.16 }); Sound.play('coin', 3); await this.wait(1.1); this.check(run); this.wide = null; $('card').hidden = true;
  },

  // --- Eisblock -------------------------------------------------------------------------------------
  async freeze(p, q, run) {
    const hit = await this.attack(p, q, run); if (!hit) return; const to = hit[1]; this.closeUp = true; Sound.play('wind'); this.swirl(to, 0xbfe8ff, 40, 1.1, 0.24); await this.wait(0.9); this.check(run);
    to.frozen = 1; this.drawHud(); Sound.play('splat'); this.shake = 0.25; this.fx.burst(to.mesh.position.clone().setY(to.mesh.position.y + 1.2), 20, { color: 0xcfeaff, speed: 5, size: 0.2 });
    this.showCard('Eingefroren!', `${to.name} würfelt im nächsten Zug höchstens eine ${SPECIAL.ice}.`, 'item_eisblock'); await this.wait(1.9); this.check(run); $('card').hidden = true; this.closeUp = false;
  },
  async thaw(p, run) {
    if (!p.frozen) return; p.frozen = 0; this.drawHud(); Sound.play('splat'); const c = p.mesh.position.clone(); for (const y of [0.5, 1.3, 2.1]) this.fx.burst(c.clone().setY(c.y + y), 12, { color: y > 1 ? 0xe6f6ff : 0x9fd8ff, speed: 6, size: 0.24 }); await this.wait(0.35); this.check(run);
  },
  showFrozen(p) {
    if (!p.frozen) { if (p.cube) p.cube.visible = false; return; }
    if (!p.cube) {
      const g = p.cube = new THREE.Group(), ice = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 1.6), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, depthWrite: false })); ice.position.y = 1.3; ice.renderOrder = 2;
      const b = new Builder(); b.add(GEO.ball, 0xffffff, [0, 2.66, 0], [0, 0, 0], [0.85, 0.13, 0.8]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.add(GEO.crystal, i % 2 ? 0xcfeeff : 0x9fd4f7, [Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.9], [Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4], [0.17, 0.42 + i % 3 * 0.12, 0.17]); } for (const [x, y, r] of [[-0.45, 1.9, 0.6], [0.35, 1, -0.5], [-0.2, 0.7, 0.9]]) b.add(GEO.box, 0xffffff, [x, y, 0.81], [0, 0, r], [0.05, 0.6, 0.02]);
      g.add(ice, b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }))); p.mesh.add(g);
    }
    p.cube.visible = true;
  },

  // --- Rentier-Entführung ---------------------------------------------------------------------------------
  fieldsBack(id, n) { for (let i = 0; i < n; i++) { const from = BOARD.nodes.filter(q => q.next.includes(id) && !BOARD.blocked.has(q.id)); if (!from.length) break; id = from[0].id; } return id; },
  async kidnap(p, q, run) {
    const hit = await this.attack(p, q, run); if (!hit) return; const to = hit[1], home = to.mesh.position.clone(), goal = this.fieldsBack(to.node, SPECIAL.back); this.toggleMap(false);
    const m = this.prop(makeReindeer()), side = new THREE.Vector3(home.x - 15, home.y + 9, home.z - 2), seat = 1.38; m.scale.setScalar(1.15); m.rotation.y = Math.PI / 2; Sound.play('bells'); this.showCard('Rentier-Entführung!', `${to.name} wird ${SPECIAL.back} Felder zurückgetragen.`, 'item_rentier');
    const glitter = () => { if (Math.random() < 0.5) this.fx.add({ p: m.position.clone(), v: new THREE.Vector3(0, -0.5, 0), g: 2, size: 0.13, life: 0.8, color: 0xffd552 }); };
    await this.tween(1.5, t => { const e = 1 - (1 - t) ** 2; m.position.lerpVectors(side, home, e); m.rotation.x = 0.35 * (1 - e); glitter(); }); this.check(run);
    Sound.play('hop'); await this.tween(0.45, t => { to.mesh.position.set(home.x, home.y + seat * t + Math.sin(t * Math.PI) * 1.1, home.z); }); this.check(run);
    to.node = goal; const end = this.spot(to), dir = Math.atan2(end.x - home.x, end.z - home.z), y0 = m.rotation.y; let turn = (dir - y0) % (Math.PI * 2); if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; Sound.play('whoosh'); this.follow(to);
    await this.tween(2.7, t => { const e = t * t * (3 - 2 * t); m.position.lerpVectors(home, end, e); m.position.y += Math.sin(t * Math.PI) * 6.5; m.rotation.set(-Math.cos(t * Math.PI) * 0.3, y0 + turn * Math.min(1, t * 4), 0, 'YXZ'); to.mesh.position.copy(m.position); to.mesh.position.y += seat; to.mesh.rotation.y = m.rotation.y; to.mesh.body.rotation.z = Math.sin(t * 26) * 0.12; glitter(); }); this.check(run);
    to.mesh.body.rotation.z = 0; const top = to.mesh.position.clone(); Sound.play('splat'); this.fx.burst(end, 12, { speed: 4, size: 0.24 }); this.tween(1.3, t => { m.position.set(end.x + Math.sin(dir) * t * t * 24, end.y + t * t * 12, end.z + Math.cos(dir) * t * t * 24); }).then(() => this.unprop(m));
    await this.tween(0.4, t => { to.mesh.position.lerpVectors(top, end, t * t); }); this.check(run); $('card').hidden = true; this.turnTo(to, 0, 0.3); await this.arrange(null); await this.wait(0.8); this.check(run);
  },

  // --- Wundertüte --------------------------------------------------------------------------------------------------
  async luckyBag(p, others, run) {
    const r = Rng.next(), kind = r < 0.25 ? 'coins' : r < 0.45 ? 'item' : r < 0.65 ? 'flight' : r < 0.8 ? 'all' : r < 0.9 ? 'guard' : 'coal', id = kind === 'item' ? drawItem(ITEM_IDS.filter(x => x !== 'wunder')) : null;
    this.closeUp = true; await this.openGift(p, 9, 1.35, run); if (id) await this.showItem(p, this.itemSprite(id), 1.7, run);
    if (kind === 'coal') await this.showItem(p, new THREE.Mesh(GEO.crystal, new THREE.MeshStandardMaterial({ color: 0x23222e, roughness: 0.7, flatShading: true })), 0.7, run);
    const text = { coins: ['Jackpot!', `${SPECIAL.luck} Münzen für ${p.name}!`], item: id && [ITEMS[id].name, `${p.name} zieht ein Item aus der Tüte.`], flight: ['Freiflug!', `${p.name} fliegt irgendwohin auf der Insel.`], all: ['Münzregen!', 'Alle bekommen 5 Münzen, du 10.'], guard: ['Glücksschild!', `${p.name} bekommt einen aktiven Schutzschild.`], coal: ['Nur Kohle', 'Pech gehabt: Fünf Münzen sind weg.'] }[kind]; if (kind === 'all') text[1] = `Alle bekommen 5 Münzen, ${p.name} sogar 10.`;
    await this.card(...text, p, run, id ? 'item_' + id : undefined); this.closeUp = false;
    if (kind === 'coins') await this.coins(p, SPECIAL.luck); if (kind === 'coal') await this.lose(p, 5); if (id) { p.items.push(id); this.drawHud(); }
    if (kind === 'guard') { p.shield = SHIELD_ROUNDS; this.drawHud(); Sound.play('star'); this.swirl(p, 0x6fc0ff, 26, 1, 0.18); await this.float(p, 'Schild aktiv!', 'good'); }
    if (kind === 'all') { this.wide = this.viewOf(this.players); await this.wait(0.7); this.check(run); await Promise.all(this.players.map(q => this.coins(q, q === p ? 10 : 5))); this.check(run); this.wide = null; }
    if (kind === 'flight') { const s = this.state; await this.flyTo(p, pick(BOARD.nodes.filter(n => n.area !== 'see' && n.id !== p.node && n.id !== s.snowman && !s.stars.includes(n.id) && !'lkh'.includes(n.type))).id, run); }
    this.check(run);
  },

  // --- Duell-Glocke -----------------------------------------------------------------------------------------------------
  async duel(p, q, run) {
    const stake = Math.min(SPECIAL.stake, p.coins, q.coins); this.wide = this.viewOf([p, q]); Sound.play('bells'); let win = 0;
    this.showCard('Duell!', `${p.name} fordert ${q.name} heraus. Es geht um ${stake} ${stake === 1 ? 'Münze' : 'Münzen'}.`, 'item_duell');
    this.tween(1.6, t => { for (const m of [p, q]) m.mesh.body.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * 0.5; }); await this.wait(2.2); this.check(run); $('card').hidden = true;
    if (p.isBot && q.isBot) {   // Dafür muss niemand ein ganzes Minispiel lang zuschauen
      win = Rng.next() < 0.5 ? 1 : -1; Sound.play('roll'); for (let i = 0; i < 3; i++) { for (const m of [p, q]) this.fx.burst(m.mesh.position.clone().setY(m.mesh.position.y + 1.2), 10, { speed: 5, size: 0.24 }); Sound.play('splat'); await this.wait(0.45); this.check(run); }
    } else {
      const fun = off => MiniGames.fits(2, off).filter(g => g.kind === 'action'), l = fun(this.state.off), g = pick(l.length ? l : fun([])), res = await this.playMini(g, run, { list: [p, q], stake }); this.check(run); win = Math.sign(res[0]);
    }
    this.wide = this.viewOf([p, q]); const [a, b] = win > 0 ? [p, q] : [q, p]; if (win) this.showCard(`${a.name} gewinnt!`, `${b.name} muss ${stake} ${stake === 1 ? 'Münze' : 'Münzen'} abgeben.`, 'item_duell'); else this.showCard('Unentschieden!', 'Beide behalten ihre Münzen.', 'item_duell');
    await this.wait(1.3); this.check(run); if (win) { await Promise.all([this.coins(b, -stake), this.coins(a, stake)]); this.check(run); } await this.wait(0.5); this.check(run); $('card').hidden = true; this.wide = null;
  },

  // --- Mautschranke ---------------------------------------------------------------------------------------------------------
  async payToll(p, run) {
    const t = this.state.tolls.find(t => t.node === p.node && t.by !== p.index); if (!t) return; const owner = this.players[t.by], n = Math.min(SPECIAL.toll, p.coins); Sound.play('bell', 2); this.showCard('Mautschranke', n ? `${p.name} zahlt ${n} ${n === 1 ? 'Münze' : 'Münzen'} an ${owner.name}.` : `${p.name} hat nichts und darf so durch.`, 'item_maut');
    if (n) { await Promise.all([this.coins(p, -n), this.coins(owner, n)]); this.check(run); } else await this.wait(1.2); this.check(run); $('card').hidden = true;
  },
  // Am Anfang des Zuges vom Besitzer: So steht jede Schranke genau drei volle Runden, egal wer sie wann aufgestellt hat
  ageTolls(p) { const s = this.state, mine = s.tolls.filter(t => t.by === p.index); if (!mine.length) return; mine.forEach(t => { t.left--; }); s.tolls = s.tolls.filter(t => t.left > 0); this.applyExtras(); },

  // --- Sternenkompass -----------------------------------------------------------------------------------------------------------
  // Wer ist diesem Stern am nächsten? [Figur, Felder]
  nearStar(star) { return this.players.map(q => [q, BOARD.distance(q.node, star)]).reduce((a, b) => (b[1] < a[1] ? b : a)); },
  async compass(p, others, run) {
    const stars = this.state.stars, risk = s => Math.min(...others.map(q => BOARD.distance(q.node, s) + (q.coins >= this.starPrice() ? 0 : 12))), auto = () => stars.reduce((a, s, i) => (risk(s) < risk(stars[a]) ? i : a), 0); let marks = []; this.toggleMap(false);
    if (!p.isBot) { this.wide = this.viewOf(stars.map(id => ({ position: BOARD.nodes[id] }))); await this.wait(0.7); this.check(run); }
    const ask = () => new Promise(done => { this.note('Welcher Stern soll wegfliegen?'); marks = stars.map((id, i) => { const b = this.button('', 'way'), s = document.createElement('small'), n = BOARD.nodes[id], [q, d] = this.nearStar(id); b.append('Dieser Stern', s); s.textContent = `${q.name} in ${d} ${d === 1 ? 'Feld' : 'Feldern'}`; b.onclick = () => { Sound.play('tap'); done(i); }; return this.label(b, new THREE.Vector3(n.x, n.top + 1.4, n.z), true); }); });
    const i = await this.decide(p, ask, auto, stars.map((_, i) => i), run); this.check(run); marks.forEach(l => this.unlabel(l)); $('action').replaceChildren(); this.wide = null; await this.moveStar(i, run, true); this.check(run); this.follow(p); await this.wait(0.5);
  }
});
