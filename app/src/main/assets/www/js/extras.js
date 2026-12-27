// Extras auf der Karte: Fallen, Frostkopf (wandernder Schneemann), brüchiges Eis, Geheimgang,
// Finale, Siegerehrung und Emojis.
// Wie überall gilt fürs WLAN: Was den Spielstand ändert, nutzt Rng/pick(), reine Optik Math.random().
'use strict';
// Bonussterne der Siegerehrung, ausgelost wird immer nur einer: [Zählwert in stats, Name, Einheit, Zeichen und Text in der Auswahl]
const BONUS = [['steps', 'Wandervogel', 'Felder gelaufen', '🥾', 'am weitesten gelaufen'], ['items', 'Item-Profi', 'Items benutzt', '🎒', 'die meisten Items'], ['bad', 'Pechvogel', 'Münzen durch Pech verloren', '🌧️', 'am meisten Pech gehabt']];

const EXTRA = {
  finaleRounds: 3,      // so viele letzte Runden gelten die Finalregeln
  iceLimit: 2,          // beim wievielten Überqueren das Eis bricht
  iceRounds: 3,         // so lange ist der See danach gesperrt
  iceLoss: 3, trap: 5, frostGift: 6, frostLoss: 4, treasure: 8,
  frostStart: 12
};
const EMOTES = ['😂', '😎', '😭', '😡', '😱', '👏', '❤️', '🎉'];
const newStats = () => ({ steps: 0, items: 0, bad: 0 });

function makeFrost() {
  const b = new Builder(), B = GEO.ball, dark = 0x20233c;
  b.add(B, 0xdcecff, [0, 0.6, 0], [0, 0, 0], [0.75, 0.68, 0.75]).add(B, 0xeaf4ff, [0, 1.5, 0], [0, 0, 0], 0.55).add(B, 0xf6faff, [0, 2.25, 0], [0, 0, 0], 0.44)
    .add(GEO.cone, 0xff8a2b, [0, 2.2, 0.62], [Math.PI / 2, 0, 0], [0.1, 0.6, 0.1])
    .add(GEO.cyl, 0x4b1f8c, [0, 2.6, 0], [0, 0, 0.08], [0.6, 0.07, 0.6]).add(GEO.cyl, 0x4b1f8c, [-0.03, 2.95, 0], [0, 0, 0.08], [0.38, 0.65, 0.38]).add(GEO.cyl, 0xffc62e, [-0.01, 2.72, 0], [0, 0, 0.08], [0.4, 0.14, 0.4])
    .add(GEO.ring, 0x8747d6, [0, 1.92, 0], [Math.PI / 2, 0, 0], [0.42, 0.42, 0.8]).add(GEO.box, 0x8747d6, [0.25, 1.6, 0.5], [0.2, 0, -0.15], [0.22, 0.55, 0.09]);
  for (const k of [-1, 1]) b.add(B, dark, [k * 0.17, 2.36, 0.38], [0, 0, 0], 0.07).add(GEO.box, dark, [k * 0.17, 2.49, 0.42], [0, 0, k * 0.4], [0.2, 0.05, 0.05])
    .add(GEO.cyl, 0x6b4634, [k * 0.85, 1.75, 0], [0, 0, k * -0.9], [0.05, 0.9, 0.05]).add(GEO.cyl, 0x6b4634, [k * 1.2, 2.15, 0], [0, 0, k * -0.2], [0.035, 0.35, 0.035]);
  for (const y of [1.3, 1.55]) b.add(B, dark, [0, y, 0.54], [0, 0, 0], 0.06);
  const m = b.mesh(GFX.rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }))); m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.body = m; return g;
}
function makeTrap(color) {
  const b = new Builder();
  b.add(GEO.cyl, 0x14204a, [0, 0.03, 0], [0, 0, 0], [0.72, 0.03, 0.72]).add(GEO.ring, color, [0, 0.07, 0], [Math.PI / 2, 0, 0], [0.82, 0.82, 0.7]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(GEO.cone, 0xd8f0ff, [Math.cos(a) * 0.72, 0.24, Math.sin(a) * 0.72], [-Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5], [0.13, 0.5, 0.13]); }
  const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); m.castShadow = true; return m;
}
function makeChest() {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), a = new Builder(), l = new Builder(), wood = 0x8a5a2b, gold = 0xffc62e;
  a.add(GEO.box, wood, [0, 0.4, 0], [0, 0, 0], [1.5, 0.8, 1]).add(GEO.box, 0xffe07a, [0, 0.78, 0], [0, 0, 0], [1.3, 0.08, 0.8]);
  l.add(GEO.box, wood, [0, 0.15, 0.5], [0, 0, 0], [1.54, 0.3, 1.04]).add(GEO.box, gold, [0, 0.05, 1.03], [0, 0, 0], [0.26, 0.34, 0.08]);
  for (const k of [-1, 1]) { a.add(GEO.box, gold, [k * 0.55, 0.4, 0], [0, 0, 0], [0.14, 0.82, 1.03]); l.add(GEO.box, gold, [k * 0.55, 0.15, 0.5], [0, 0, 0], [0.14, 0.33, 1.07]); }
  const base = a.mesh(mat), lid = l.mesh(mat); lid.position.set(0, 0.82, -0.5); base.castShadow = lid.castShadow = true; g.add(base, lid); g.lid = lid; return g;
}

Object.assign(Game.prototype, {
  // --- Zustand auf die Szene übertragen (Spielstart, Laden, Abgleich im WLAN) ---------------
  applyExtras() {
    const s = this.state, w = this.world;
    if (!this.frost) { this.frost = makeFrost(); w.scene.add(this.frost); this.trapMeshes = []; }
    this.frost.visible = !!s; if (s) this.frost.position.copy(this.frostSpot(s.snowman));
    this.trapMeshes.forEach(m => w.scene.remove(m));
    this.trapMeshes = s ? [...s.traps.map(t => [t, makeTrap]), ...s.tolls.map(t => [t, makeToll])].map(([t, make]) => { const n = BOARD.nodes[t.node], m = make(this.players[t.by].color); m.position.set(n.x, n.top, n.z); w.scene.add(m); return m; }) : [];
    BOARD.blocked.clear(); if (s && s.ice.closed) BOARD.ice.forEach(id => BOARD.blocked.add(id));
    w.setIce(!s ? 0 : s.ice.closed ? 2 : s.ice.wear); this.setFinale(!!(s && s.finale));
  },
  frostSpot(id) { const n = BOARD.nodes[id]; return new THREE.Vector3(n.x, n.top, n.z); },
  setFinale(on) { this.world.night = on ? 1 : 0; this.world.windBase = on ? 0.3 : 0; if (this.world.wind < 1) this.world.wind = this.world.windBase; },
  starPrice() { return this.state.finale ? RULES.starFinale : RULES.starPrice; },
  fieldCoins(n) { return this.state.finale ? n * 2 : n; },
  // Münzverlust durch Pech, zählt für den Bonusstern
  lose(p, n) { p.stats.bad += Math.min(n, p.coins); return this.coins(p, -n); },

  // --- Falle ---------------------------------------------------------------------------------
  trapSpots(p) {
    const seen = new Map([[p.node, 0]]), queue = [p.node];
    while (queue.length) { const id = queue.shift(); if (seen.get(id) < 6) for (const n of BOARD.open(id)) if (!seen.has(n)) { seen.set(n, seen.get(id) + 1); queue.push(n); } }
    return [...seen.keys()].filter(id => !'sh'.includes(BOARD.nodes[id].type) && BOARD.nodes[id].area !== 'see' && ![...this.state.traps, ...this.state.tolls].some(t => t.node === id));
  },
  // kind: falle oder maut, beide werden gleich ausgelegt
  async layTrap(p, run, kind = 'falle') {
    const maut = kind === 'maut', spots = this.trapSpots(p); if (!spots.length) { p.items.push(kind); this.drawHud(); return; }
    // Computer: dorthin, wo die meisten anderen bald landen können
    const auto = () => { const near = id => this.players.filter(q => { const d = q === p ? 0 : BOARD.distance(q.node, id); return d > 0 && d <= 6; }).length; return spots.reduce((a, b) => (near(b) > near(a) ? b : a)); };
    if (!p.isBot) this.wide = this.viewOf(spots.map(id => ({ position: BOARD.nodes[id] }))); let marks = [];
    const ask = () => new Promise(done => {
      this.note(maut ? 'Tippe auf ein Feld für deine Schranke' : 'Tippe auf ein Feld für deine Falle');
      marks = spots.map(id => { const b = this.button('', 'spot'), n = BOARD.nodes[id]; b.setAttribute('aria-label', maut ? 'Schranke hier aufstellen' : 'Falle hier legen'); b.onclick = () => { Sound.play('tap'); done(id); }; return this.label(b, new THREE.Vector3(n.x, n.top + 0.2, n.z)); });
    });
    const id = await this.decide(p, ask, auto, spots, run); this.check(run); marks.forEach(l => this.unlabel(l)); $('action').replaceChildren(); this.toggleMap(false);
    this.wide = null; const n = BOARD.nodes[id], at = this.frostSpot(id), a = p.mesh.position.clone().setY(p.mesh.position.y + 1.5), m = this.prop((maut ? makeToll : makeTrap)(p.color)); this.focus = at; await this.wait(0.3); this.check(run); Sound.play('whoosh');
    await this.tween(0.8, t => { m.position.lerpVectors(a, at, t); m.position.y += Math.sin(t * Math.PI) * 4; m.rotation.y = maut ? t * Math.PI * 2 : t * 9; }); this.check(run);
    this.unprop(m); if (maut) this.state.tolls.push({ node: n.id, by: p.index, left: SPECIAL.tollRounds }); else this.state.traps.push({ node: n.id, by: p.index }); this.applyExtras(); Sound.play('splat'); this.fx.burst(at, 14, { speed: 4, size: 0.2 }); await this.wait(0.8);
  },
  async springTrap(p, run) {
    const i = this.state.traps.findIndex(t => t.node === p.node && t.by !== p.index); if (i < 0) return;
    const owner = this.players[this.state.traps[i].by]; Sound.play('splat'); this.shake = 0.4; this.closeUp = true;
    this.showCard('Reingetappt!', `${p.name} sitzt in der Falle von ${owner.name}.`, 'item_falle'); this.fx.burst(p.mesh.position, 20, { speed: 5, size: 0.26 });
    await this.tween(1.3, t => { p.mesh.body.position.y = -Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.9; p.mesh.body.rotation.y = Math.sin(t * Math.PI * 5) * 0.5 * (1 - t); }); this.check(run);
    p.mesh.body.rotation.y = 0; this.state.traps.splice(i, 1); this.applyExtras();
    const got = await this.hurt(p, EXTRA.trap, owner); this.check(run); $('card').hidden = true; this.closeUp = false;
    if (got) { this.follow(owner); await this.wait(0.7); this.check(run); await this.coins(owner, got); this.check(run); this.follow(p); await this.wait(0.6); this.check(run); }
  },

  // --- Frostkopf, der wandernde Schneemann ------------------------------------------------------
  async walkFrost(run) {
    const s = this.state, taken = id => this.players.some(p => p.node === id); let left = 2 + Math.floor(Rng.next() * 3), id = s.snowman; const path = [];
    while ((left-- > 0 || taken(id)) && path.length < 12) { const next = BOARD.open(id).filter(n => BOARD.nodes[n].area !== 'see'); path.push(id = pick(next)); }
    s.snowman = id; this.focus = this.frost.position; this.note('Frostkopf wandert weiter'); await this.wait(0.5); this.check(run);
    for (const n of path) {
      const a = this.frost.position.clone(), b = this.frostSpot(n); this.frost.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); Sound.play('hop');
      await this.tween(0.24, t => { this.frost.position.lerpVectors(a, b, t); this.frost.position.y += Math.sin(t * Math.PI) * 0.9; }); this.check(run);
    }
    this.frost.rotation.y = 0; await this.wait(0.5); this.check(run); $('action').replaceChildren();
  },
  async meetFrost(p, run) {
    const s = this.state, nice = Rng.next() < 0.5, m = this.frost, at = m.position.clone(); Sound.play('event'); this.closeUp = true;
    this.tween(0.4, t => { m.position.set(at.x - 1.5 * t, at.y + Math.sin(t * Math.PI) * 0.8, at.z - 0.5 * t); m.rotation.y = t * 1.1; });
    await this.card('Frostkopf!', nice ? `Er hat gute Laune und schenkt ${p.name} ${EXTRA.frostGift} Münzen.` : `Er hat schlechte Laune und schnappt sich ${EXTRA.frostLoss} Münzen von ${p.name}.`, p, run);
    if (nice) { await this.openGift(p, 6, 1, run); await this.coins(p, EXTRA.frostGift); }
    else { const a = m.position.clone(); await this.tween(0.6, t => { m.position.y = a.y + Math.abs(Math.sin(t * Math.PI * 2)) * 0.8; m.rotation.z = Math.sin(t * Math.PI * 4) * 0.2; }); this.check(run); m.rotation.z = 0; this.swirl(p, 0xffffff, 30, 1, 0.22); await this.hurt(p, EXTRA.frostLoss); }
    this.check(run); this.closeUp = false;
    // Danach löst er sich in Schnee auf und taucht woanders wieder auf
    Sound.play('whoosh'); this.fx.burst(m.position.clone().setY(at.y + 1.2), 34, { speed: 5, size: 0.34 }); m.visible = false;
    s.snowman = pick(BOARD.nodes.filter(n => n.area !== 'see' && !s.stars.includes(n.id) && BOARD.distance(p.node, n.id) > 12 && !this.players.some(q => q.node === n.id))).id;
    await this.wait(0.6); this.check(run); m.visible = true; m.rotation.y = 0; m.position.copy(this.frostSpot(s.snowman));
  },

  // --- Brüchiges Eis -------------------------------------------------------------------------------
  async crossIce(p, run) {
    const s = this.state, w = this.world; if (s.ice.closed) return; s.ice.wear++;
    Sound.play('splat'); this.shake = 0.3; this.fx.burst(new THREE.Vector3(LAKE.x, LAKE.y, LAKE.z), 16, { color: 0xcfeaff, speed: 5, size: 0.25 });
    if (s.ice.wear < EXTRA.iceLimit) { w.setIce(s.ice.wear); await this.float(p, 'Das Eis knackt!', 'bad'); this.check(run); return; }
    s.ice = { wear: 0, closed: EXTRA.iceRounds }; const lake = { x: LAKE.x, z: LAKE.z, w: 26, d: 20 };
    this.showCard('Das Eis bricht!', `Der See ist jetzt ${EXTRA.iceRounds} Runden lang gesperrt.`); this.wide = lake; await this.wait(0.9); this.check(run);
    Sound.play('rumble'); this.shake = 1.1; for (let i = 0; i < 7; i++) this.fx.burst(new THREE.Vector3(LAKE.x + (Math.random() - 0.5) * 11, LAKE.y, LAKE.z + (Math.random() - 0.5) * 9), 14, { color: i % 2 ? 0x8fd0ff : 0xffffff, speed: 8, size: 0.36, life: 1 });
    const wet = this.players.filter(q => BOARD.ice.includes(q.node)); s.traps = s.traps.filter(t => !BOARD.ice.includes(t.node)); this.applyExtras();
    await Promise.all(wet.map(q => { q.node = BOARD.shore; const a = q.mesh.position.clone(), b = this.spot(q); return this.tween(1.4, t => { q.mesh.position.lerpVectors(a, b, t); q.mesh.position.y += Math.sin(t * Math.PI) * 5; q.mesh.body.rotation.y = t * Math.PI * 4; }).then(() => { q.mesh.body.rotation.y = 0; }); }));
    await this.wait(0.9); this.check(run); if (wet.length) { await Promise.all(wet.map(q => this.hurt(q, EXTRA.iceLoss))); this.check(run); await this.arrange(p); }
    $('card').hidden = true; this.wide = null;
    for (let i = 0; i < STARS; i++) if (BOARD.ice.includes(s.stars[i])) { await this.moveStar(i, run); this.check(run); }
    this.follow(p); await this.wait(0.5); this.check(run);
  },
  async freezeLake(run) {
    const s = this.state; if (!s.ice.closed || --s.ice.closed) return;
    this.wide = { x: LAKE.x, z: LAKE.z, w: 26, d: 20 }; await this.wait(0.8); this.check(run); this.applyExtras(); Sound.play('star');
    for (let i = 0; i < 5; i++) this.fx.burst(new THREE.Vector3(LAKE.x + (Math.random() - 0.5) * 11, LAKE.y, LAKE.z + (Math.random() - 0.5) * 9), 10, { color: 0xcfeaff, speed: 4, size: 0.22 });
    this.note('Der See ist wieder zugefroren.'); await this.wait(1.6); this.check(run); $('action').replaceChildren(); this.wide = null;
  },

  // --- Geheimgang -------------------------------------------------------------------------------------
  async cave(p, run) {
    const from = BOARD.nodes[p.node], to = BOARD.nodes[BOARD.caves[p.node]];
    if (!p.isBot) this.showCard('Geheimgang', p.local ? `Mit dem Schlüssel hinein? Drinnen wartet ein Schatz, und du kommst ${to.x > from.x ? 'im Osten beim Eisschloss' : 'am Bergpass im Westen'} heraus.` : `Benutzt ${p.name} den Schlüssel?`, 'item_schluessel');
    const go = await this.decide(p, () => this.ask([['Hineingehen', true, 'gold'], ['Weitergehen', false, 'quiet']]), () => true, [true, false], run);
    this.check(run); $('card').hidden = true; if (!go) return;
    this.toggleMap(false); this.dropItem(p, 'schluessel'); p.stats.items++; Sound.play('dice');
    const walk = async (a, b, s0, s1) => { this.turnTo(p, Math.atan2(b.x - a.x, b.z - a.z)); await this.tween(0.8, t => { p.mesh.position.lerpVectors(a, b, t); p.mesh.position.y += Math.abs(Math.sin(t * Math.PI * 3)) * 0.35; p.mesh.scale.setScalar(Math.max(0.01, lerp(s0, s1, t * t))); }); this.check(run); };
    const door = n => new THREE.Vector3(n.x, n.top, n.z - 2.5);
    await walk(p.mesh.position.clone(), door(from), 1, 0.01); p.node = to.id; this.focus = this.frostSpot(to.id); Sound.play('slide'); await this.wait(1.3); this.check(run);
    p.mesh.position.copy(door(to)); this.follow(p); await walk(door(to), this.spot(p), 0.01, 1); p.mesh.scale.setScalar(1); this.closeUp = true; this.turnTo(p, 0.6);
    const c = this.prop(makeChest()), at = p.mesh.position.clone().add(new THREE.Vector3(1.5, 0, 0.9)); c.rotation.y = -0.3; Sound.play('event');
    await this.tween(0.5, t => { c.position.copy(at); c.position.y += (1 - t * t) * 4; }); await this.tween(0.6, t => { c.lid.rotation.x = -t * 1.9; }); this.check(run);
    this.fx.burst(at.clone().setY(at.y + 0.9), 22, { color: 0xffd552, speed: 6, size: 0.15 }); await this.coins(p, EXTRA.treasure); this.check(run); this.unprop(c); this.closeUp = false; await this.arrange(p); this.check(run);
  },

  // --- Finale ----------------------------------------------------------------------------------------------
  async startFinale(run) {
    const s = this.state; s.finale = true; this.toggleMap(false); this.wide = BOARD.view; this.setFinale(true); this.drawHud(); Sound.play('wind');
    this.showCard('Finale!', `Die letzten ${EXTRA.finaleRounds} Runden: Münzfelder zählen doppelt, und ein Stern kostet nur noch ${this.starPrice()} Münzen.`); await this.wait(4.2); this.check(run); this.wide = null;
    const last = this.ranking().pop(), full = last.items.length >= MAX_ITEMS, id = drawItem(ITEM_IDS); this.follow(last); this.showCard('Aufholhilfe', `${last.name} liegt hinten und bekommt ${full ? '5 Münzen' : 'ein Item'} geschenkt.`); this.closeUp = true;
    await this.openGift(last, 8, 1.1, run); if (full) await this.coins(last, 5); else { await this.showItem(last, this.itemSprite(id), 1.7, run); last.items.push(id); this.drawHud(); }
    this.check(run); await this.wait(1); this.check(run); $('card').hidden = true; this.closeUp = false;
  },
  ranking() { return [...this.players].sort((a, b) => b.stars - a.stars || b.coins - a.coins || a.index - b.index); },

  // --- Siegerehrung -------------------------------------------------------------------------------------------
  async ceremony(run) {
    this.toggleMap(false); this.clearTurnUI(); this.players.forEach(p => { p.shield = p.mirror = p.frozen = 0; }); this.state.turn = -1; this.stage = true; this.drawHud();
    const c = { x: -4, z: 22.5 }, base = heightAt(c.x, c.z) + 0.05, all = this.players; this.focus = new THREE.Vector3(c.x, base, c.z); Sound.play('star');
    const jump = (p, b, d, high) => { const a = p.mesh.position.clone(); this.turnTo(p, 0); return this.tween(d, t => { p.mesh.position.lerpVectors(a, b, t); p.mesh.position.y += Math.sin(t * Math.PI) * high; }); };
    await Promise.all(all.map((p, i) => { const x = c.x + (i - (all.length - 1) / 2) * (all.length > 4 ? 1.8 : 2); return jump(p, new THREE.Vector3(x, Math.max(base, heightAt(x, c.z)), c.z), 1.4, 5); })); this.check(run);
    const open = BONUS.filter(b => !this.state.noBonus.includes(b[0]) && all.some(p => p.stats[b[0]])), extra = open.length ? [pick(open)] : [];   // nur einer, sonst zählen sie mehr als die gekauften Sterne
    this.showCard('Siegerehrung', extra.length ? 'Jetzt gibt es noch einen Bonusstern!' : 'Wer hat gewonnen?'); await this.wait(2.4); this.check(run);
    for (const [key, title, unit] of extra) {
      const best = Math.max(...all.map(p => p.stats[key])); if (!best) continue; const who = all.filter(p => p.stats[key] === best);
      this.showCard(title, `Wer hat die meisten ${unit.split(' ')[0]} ${unit.split(' ').slice(1).join(' ')}?`); Sound.play('roll'); await this.wait(2); this.check(run);
      this.showCard(title, `${who.map(p => p.name).join(' und ')}: ${best} ${unit}`, 'star'); Sound.play('star');
      await Promise.all(who.map(async p => {
        const s = this.prop(starMesh(0.6)), m = p.mesh.position;
        await this.tween(1.2, t => { s.position.set(m.x, m.y + 2.6 + (1 - t) ** 2 * 7, m.z); s.rotation.y = t * 8; }); if (run !== this.run) return;
        p.stars++; this.drawHud(); this.fx.burst(s.position, 16, { color: 0xffd552, speed: 5, size: 0.14 }); this.tween(0.5, t => { p.mesh.body.position.y = Math.sin(t * Math.PI) * 0.8; }); this.unprop(s); await this.float(p, '+1 Stern', 'good');
      })); this.check(run); await this.wait(0.9); this.check(run);
    }
    $('card').hidden = true;
    // Podest fährt hoch, dann springen alle vom letzten bis zum ersten Platz darauf
    const rank = this.ranking(), place = rank.map((p, i) => (i && p.stars === rank[i - 1].stars && p.coins === rank[i - 1].coins ? null : i)); place.forEach((v, i) => { if (v === null) place[i] = place[i - 1]; });
    const many = all.length > 4, W = many ? 1.72 : 2, X = many ? [0, -1, 1, -2, 2, -3, 3, -4].map(v => (v + (all.length % 2 ? 0 : 0.5)) * 1.8) : [0, -2.1, 2.1, 4.2].map(v => v + (all.length > 3 ? -1 : all.length === 2 ? 1 : 0));
    const HIGHS = many ? [2, 1.6, 1.3, 1.08, 1.02, 0.97, 0.92, 0.88] : [1.7, 1.15, 0.75, 0.25], COL = ['#ffc62e', '#cfd8ea', '#d08a4a', '#8fa0d8'], steps = rank.map((p, i) => {
      const k = place[i], h = HIGHS[k], g = this.prop(new THREE.Group()), box = new THREE.Mesh(new THREE.BoxGeometry(W, 3, 2), new THREE.MeshStandardMaterial({ color: COL[Math.min(k, 3)], roughness: 0.4 })), top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.12, 2.06), new THREE.MeshStandardMaterial({ color: 0xffffff })); box.position.y = -1.5; top.position.y = -0.04;
      const num = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(128, (q, S) => { q.fillStyle = '#1b2158'; q.font = '900 110px "Lilita One", system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(k + 1), S / 2, S / 2 + 6); }) })); num.position.set(0, -0.48, 1.02);
      box.castShadow = box.receiveShadow = true; g.add(box, top, num); return { p, g, h, x: c.x + X[i] };
    });
    Sound.play('rumble'); await Promise.all([...all.map(p => jump(p, p.mesh.position.clone().setZ(c.z + 2.6), 0.6, 0.6)), this.tween(1.3, t => { const e = t * t * (3 - 2 * t); steps.forEach(s => s.g.position.set(s.x, base + s.h * e - 0.3 * (1 - e), c.z - 0.6)); })]); this.check(run);
    for (const s of [...steps].reverse()) { Sound.play('hop'); await jump(s.p, new THREE.Vector3(s.x, base + s.h + 0.02, c.z - 0.6), 0.7, 2.6); this.check(run); Sound.play('dice'); this.fx.burst(s.p.mesh.position, 10, { speed: 3, size: 0.18 }); await this.wait(0.25); this.check(run); }
    this.party = true; this.fireworks(run); steps.filter(s => s.p.stars === rank[0].stars && s.p.coins === rank[0].coins).forEach(s => this.dance(s.p, run)); Sound.play('star'); await this.wait(2.2); this.check(run);
  },
  async fireworks(run) {
    const colors = [0xff4757, 0xffd23f, 0x3ddc84, 0x4aa8ff, 0xff7ad9]; let n = 0;
    while (this.party && run === this.run) {
      const at = new THREE.Vector3(this.focus.x + (Math.random() - 0.5) * 16, this.focus.y + 5.5 + Math.random() * 3.5, this.focus.z - 5 - Math.random() * 4), color = new THREE.Color(colors[n % 5]).multiplyScalar(4); if (n++ < 6) Sound.play('boom');
      for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, k = Math.sqrt(1 - u * u), v = 3.2; this.fx.add({ p: at.clone(), v: new THREE.Vector3(Math.cos(a) * k * v, u * v + 1, Math.sin(a) * k * v), g: 2.4, size: 0.13 + Math.random() * 0.08, life: 1.1 + Math.random() * 0.5, color }); }
      await this.wait(0.55);
    }
  },
  async dance(p, run) { while (this.party && run === this.run) await this.tween(0.9, t => { p.mesh.body.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.55; p.mesh.body.rotation.y = Math.sin(t * Math.PI * 2) * 0.5; }); },

  // --- Emojis im WLAN ----------------------------------------------------------------------------------------------
  setupEmotes() {
    $('emotes').replaceChildren(...EMOTES.map((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.onclick = () => { $('emotes').hidden = true; Net.emote(i); }; return b; }));
    $('emobtn').addEventListener('click', () => { Sound.start(); Sound.play('tap'); $('emotes').hidden = !$('emotes').hidden; });
  },
  showEmote(i, e) {
    const p = this.players[i]; if (!p || !EMOTES[e]) return; if (p.emo) this.unlabel(p.emo);
    const el = document.createElement('div'), name = document.createElement('small'); el.className = 'emo'; el.style.setProperty('--c', p.color); el.textContent = EMOTES[e]; name.textContent = p.name; el.append(name); Sound.play('tap');
    const l = p.emo = this.label(el, () => p.mesh.position.clone().add(new THREE.Vector3(0, 4, 0)), true); $('hud').append(el); setTimeout(() => { this.unlabel(l); if (p.emo === l) p.emo = null; }, 2600);
  }
});
