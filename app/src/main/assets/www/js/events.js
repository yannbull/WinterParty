// Geschenke und Ereignisse mit ihren Animationen.
// Wichtig fürs WLAN-Spiel: Was den Spielstand ändert, nutzt pick()/Rng, reine Optik Math.random().
'use strict';

function makeGift(color, ribbon) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), box = new Builder(), lid = new Builder(), g = new THREE.Group();
  box.add(GEO.box, color, [0, 0.45, 0], [0, 0, 0], [1, 0.9, 1]).add(GEO.box, ribbon, [0, 0.45, 0], [0, 0, 0], [1.03, 0.91, 0.2]).add(GEO.box, ribbon, [0, 0.45, 0], [0, 0, 0], [0.2, 0.91, 1.03]);
  lid.add(GEO.box, color, [0, 0.1, 0], [0, 0, 0], [1.14, 0.22, 1.14]).add(GEO.box, ribbon, [0, 0.11, 0], [0, 0, 0], [1.16, 0.24, 0.22]).add(GEO.box, ribbon, [0, 0.11, 0], [0, 0, 0], [0.22, 0.24, 1.16])
    .add(GEO.ring, ribbon, [-0.2, 0.36, 0], [0, 0, 0.5], [0.2, 0.15, 0.24]).add(GEO.ring, ribbon, [0.2, 0.36, 0], [0, 0, -0.5], [0.2, 0.15, 0.24]);
  const b = box.mesh(mat), l = lid.mesh(mat); b.castShadow = l.castShadow = true; l.position.y = 0.9; g.add(b, l); g.lid = l; return g;
}

Object.assign(Game.prototype, {
  prop(mesh) { this.props.push(mesh); this.world.scene.add(mesh); return mesh; },
  unprop(mesh) { this.world.scene.remove(mesh); this.props = this.props.filter(m => m !== mesh); },
  // Kameraausschnitt, der alle genannten Figuren zeigt
  viewOf(list) {
    const xs = list.map(o => (o.mesh || o).position.x), zs = list.map(o => (o.mesh || o).position.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs);
    return { x: (a + b) / 2, z: (c + d) / 2 - 1, w: Math.max(26, b - a + 18), d: Math.max(17, d - c + 15) };
  },
  setStorm(on) { this.world.wind = on ? 1 : this.world.windBase; document.body.classList.toggle('storm', on); },
  // Spirale aus Funken oder Flocken um eine Figur
  swirl(p, color, n, life = 1.1, size = 0.2) {
    const c = p.mesh.position.clone();
    for (let i = 0; i < n; i++) {
      const a0 = Math.random() * Math.PI * 2, r = 0.9 + Math.random() * 1.1, turns = 5 + Math.random() * 4, h = 2.8 + Math.random();
      this.fx.add({ delay: Math.random() * 0.5, life, size: size * (0.6 + Math.random() * 0.8), color, path: (u, pos) => { const a = a0 + u * turns; pos.set(c.x + Math.cos(a) * r * (1 - u * 0.4), c.y + 0.1 + u * h, c.z + Math.sin(a) * r * (1 - u * 0.4)); } });
    }
  },

  // --- Geschenkfeld -------------------------------------------------------------------
  async gift(p, run) {
    Sound.play('event'); const r = Rng.next(), kind = r < 0.4 ? 'small' : r < 0.6 ? 'big' : r < 0.85 ? 'dice' : 'coal';
    const text = {
      small: ['Geschenk', 'Fünf Münzen in Schokopapier!'], big: ['Großes Geschenk', 'Acht Münzen, hübsch verpackt!'],
      dice: ['Doppelwürfel', p.items.length < MAX_ITEMS ? `${p.name} steckt ihn ins Inventar.` : `Das Inventar ist voll, darum gilt er gleich im nächsten Zug.`], coal: ['Ein Stück Kohle', 'Da war wohl jemand unartig. Zwei Münzen weg.']
    }[kind];
    this.closeUp = true; await this.openGift(p, 9, kind === 'big' ? 1.35 : 1, run);
    if (kind === 'coal') await this.showItem(p, new THREE.Mesh(GEO.crystal, new THREE.MeshStandardMaterial({ color: 0x23222e, roughness: 0.7, flatShading: true })), 0.6, run);
    if (kind === 'dice') { if (p.items.length < MAX_ITEMS) { p.items.push('doppel'); this.drawHud(); } else p.double = true; const g = new THREE.Group(), a = makeDice(), b = makeDice(); a.visible = b.visible = true; a.position.x = -0.8; b.position.x = 0.8; b.rotation.set(1, 2, 0); g.add(a, b); await this.showItem(p, g, 0.8, run); }
    await this.card(...text, p, run); this.closeUp = false;
    if (kind === 'small') await this.coins(p, 5);
    if (kind === 'big') await this.coins(p, 8);
    if (kind === 'coal') await this.lose(p, 2);
  },
  // Paket fällt herab, federt, wackelt und springt auf
  async openGift(p, height, size, run) {
    const [c, r] = [[0xd8243a, 0xffd23f], [0x2a7be0, 0xffffff], [0x159a5f, 0xffd23f]][Math.floor(Math.random() * 3)];
    const g = this.prop(makeGift(c, r)), at = p.mesh.position.clone().add(new THREE.Vector3(1.15, 0, 0.95)); g.scale.setScalar(size);
    this.turnTo(p, 0.8);
    await this.tween(0.6, t => { g.position.set(at.x, at.y + height * (1 - t * t), at.z); g.rotation.y = t * 4; }); this.check(run);
    Sound.play('splat'); this.fx.burst(at, 12, { speed: 4, size: 0.22, life: 0.6 });
    await this.tween(0.35, t => { const s = Math.sin(t * Math.PI) * 0.3; g.scale.set(size * (1 + s), size * (1 - s), size * (1 + s)); });
    await this.tween(0.6, t => { g.rotation.z = Math.sin(t * Math.PI * 7) * 0.12; g.lid.position.y = 0.9 + Math.abs(Math.sin(t * Math.PI * 7)) * 0.08; }); this.check(run);
    Sound.play('dice');
    for (const color of [0xffd23f, 0xff5d8f, 0x4aa8ff, 0x3ddc84]) this.fx.burst(at.clone().setY(at.y + 0.9), 8, { color, speed: 6, size: 0.13, life: 0.9 });
    this.tween(0.7, t => { g.lid.position.set(t * 1.6, 0.9 + Math.sin(t * Math.PI) * 2.2 - t * 0.9, t * 0.8); g.lid.rotation.set(t * 5, 0, -t * 4); })
      .then(() => this.tween(0.3, t => g.scale.setScalar(Math.max(0.01, size * (1 - t))))).then(() => this.unprop(g));
    await this.wait(0.3); this.check(run);
  },
  async showItem(p, item, size, run) {
    this.prop(item); const c = p.mesh.position; Sound.play('event');
    await this.tween(1.3, t => { const e = Math.min(1, t * 2.4); item.position.set(c.x + (1 - e) * 1.15, c.y + 0.8 + Math.sin(e * Math.PI / 2) * 2.6, c.z + (1 - e) * 0.95); item.scale.setScalar(size * Math.max(0.01, t > 0.85 ? (1 - t) / 0.15 : e)); item.rotation.y = t * 5; });
    this.unprop(item); this.check(run);
  },

  // --- Ereignisfeld --------------------------------------------------------------------
  async event(p, run) {
    Sound.play('event'); const others = this.players.filter(q => q !== p);
    if (BOARD.nodes[p.node].area === 'see') {
      await this.card('Rutschpartie', `Spiegelglatt! ${p.name} schlittert drei Felder weiter.`, p, run);
      const path = []; let id = p.node; for (let i = 0; i < 3; i++) path.push(id = BOARD.nodes[id].next[0]);
      await this.slide(p, path); this.check(run); return this.crossIce(p, run);
    }
    const kind = pick(['santa', 'snowball', 'storm', 'star', 'swap']);
    if (kind === 'santa') { await this.card('Ho ho ho!', `Der Weihnachtsmann hat zehn Münzen für ${p.name} dabei.`, p, run); await this.santaVisit(p, run); return this.coins(p, 10); }
    if (kind === 'snowball') {
      const q = others.reduce((a, b) => (b.coins > a.coins ? b : a));
      await this.card('Schneeballschlacht', `${p.name} zielt auf ${q.name}. Ein Treffer bringt bis zu fünf Münzen.`, p, run); return this.snowballs(p, q, run);
    }
    if (kind === 'storm') { await this.card('Schneesturm', 'Alle anderen verlieren drei Münzen im Schnee.', p, run); return this.blizzard(p, others, run); }
    if (kind === 'star') { await this.card('Sternschnuppe', 'Ein Stern fliegt an einen neuen Ort.', p, run); await this.moveStar(Math.floor(Rng.next() * STARS), run, true); this.follow(p); return this.wait(0.5); }
    const q = pick(others); await this.card('Platztausch', `${p.name} und ${q.name} tauschen die Plätze.`, p, run); return this.swapPlaces(p, q, run);
  },

  // Schneesturm: Böen über der ganzen Insel, dann trifft es die anderen nacheinander
  async blizzard(p, others, run) {
    this.toggleMap(false); this.setStorm(true); Sound.play('wind'); this.wide = BOARD.view; this.shake = 0.5;
    const v = BOARD.view;
    for (let i = 0; i < 190; i++) {
      const z = v.z + (Math.random() - 0.5) * v.d, y = 3 + Math.random() * 12, wob = Math.random() * 6, size = 0.3 + Math.random() * 0.7;
      this.fx.add({ delay: Math.random() * 1.5, life: 1 + Math.random() * 0.6, size, path: (u, pos) => pos.set(v.x + (u - 0.5) * v.w * 1.15, y + Math.sin(u * 9 + wob) * 1.6 - u * 2, z + Math.sin(u * 6 + wob) * 3) });
    }
    await this.wait(2.1); this.check(run); this.wide = null;
    for (const q of others) {
      this.follow(q); await this.wait(0.6); this.check(run); Sound.play('wind'); this.swirl(q, 0xffffff, 46, 1.2, 0.26);
      await this.tween(0.9, t => { q.mesh.body.rotation.z = -Math.sin(t * Math.PI) * 0.35; q.mesh.body.rotation.y = t * t * Math.PI * 4; q.mesh.body.position.y = Math.sin(t * Math.PI) * 0.9; }); this.check(run);
      q.mesh.body.rotation.y = 0; await this.hurt(q, 3); this.check(run);
    }
    this.setStorm(false); this.follow(p); await this.wait(0.5);
  },

  // Der Weihnachtsmann fliegt vorbei und wirft ein Paket ab
  async santaVisit(p, run) {
    const s = this.visit, c = p.mesh.position; this.toggleMap(false); this.choosing = true; this.world.santaAway = true; s.visible = true; s.scale.setScalar(0.85); s.rotation.set(0, Math.PI / 2, 0); Sound.play('bells');
    const fly = this.tween(3.4, t => {
      s.position.set(c.x + (t - 0.5) * 60, c.y + 5.2 + (t - 0.5) ** 2 * 26, c.z - 2.5); s.rotation.x = 0; s.rotation.z = (0.5 - t) * -0.5;
      if (Math.random() < 0.6) this.fx.add({ p: s.position.clone().add(new THREE.Vector3(-1.6, 0.2, 0)), v: new THREE.Vector3(-2, 0, 0), g: 2, size: 0.13, life: 0.8, color: 0xffd552 });
    }).then(() => { s.visible = false; this.world.santaAway = false; });
    await this.wait(1.65); this.check(run); Sound.play('bells'); this.choosing = false; this.closeUp = true;
    await this.openGift(p, 5, 1.2, run); await fly; this.check(run); this.closeUp = false;
  },

  // p wirft drei Schneebälle, die Kamera folgt ihnen zu q. steal: p bekommt die Münzen (Ereignisfeld), beim Item sind sie einfach weg
  async snowballs(p, q, run, steal = true) {
    this.toggleMap(false); const a = p.mesh.position, b = q.mesh.position, dir = b.clone().sub(a).setY(0); if (dir.length() < 0.1) dir.set(1, 0, 0);
    const far = dir.length(), aim = Math.atan2(dir.x, dir.z); dir.normalize(); this.closeUp = true; await this.turnTo(p, aim, 0.3); this.check(run);
    const reach = Math.min(far, 13), ball = (from, to, high) => this.fx.add({ life: 0.6, size: 0.42, path: (u, pos) => { pos.lerpVectors(from, to, u); pos.y += Math.sin(u * Math.PI) * high; } });
    for (let i = 0; i < 3; i++) {
      Sound.play('whoosh'); const hand = a.clone().setY(a.y + 1.4); ball(hand, hand.clone().addScaledVector(dir, reach), 2);
      await this.tween(0.32, t => { p.mesh.body.rotation.x = Math.sin(t * Math.PI) * 0.4; p.mesh.body.position.y = Math.sin(t * Math.PI) * 0.35; }); this.check(run);
    }
    await this.wait(0.2); this.follow(q); this.turnTo(q, aim + Math.PI, 0.3); await this.wait(far > 14 ? 1 : 0.35); this.check(run);
    for (let i = 0; i < 3; i++) {
      const chest = b.clone().setY(b.y + 1.1); ball(chest.clone().addScaledVector(dir, -Math.min(far, 9)).setY(b.y + 2.4), chest, 1.2);
      this.wait(0.58).then(() => { if (run !== this.run) return; Sound.play('splat'); this.shake = 0.25; this.fx.burst(chest, 13, { speed: 4.5, size: 0.24 }); this.tween(0.2, t => { q.mesh.body.rotation.x = -Math.sin(t * Math.PI) * 0.35; }); });
      await this.wait(0.3); this.check(run);
    }
    await this.wait(0.6); this.check(run); let n = Math.min(5, q.coins);
    if (n || q.shield || q.mirror) n = await this.hurt(q, 5, p); else await this.float(q, 'Nichts zu holen', 'bad');
    this.check(run); this.follow(p); this.closeUp = false; await this.wait(0.7); this.check(run); if (n && steal) await this.coins(p, n);
  },

  // Stern zieht als Sternschnuppe über die Insel
  async shootStar(g, from, n, run) {
    const to = new THREE.Vector3(n.x, n.top - 0.2, n.z); this.toggleMap(false); this.wide = this.viewOf([g, { position: to }]); await this.wait(0.8); this.check(run); Sound.play('star');
    await this.tween(2.1, t => {
      const e = t * t * (3 - 2 * t); g.position.lerpVectors(from, to, e); g.position.y += Math.sin(t * Math.PI) * 13; g.star.rotation.z = t * Math.PI * 4;
      if (this.fx.list.length < 200) this.fx.burst(g.position.clone().setY(g.position.y + 3), 2, { color: Math.random() < 0.5 ? 0xffc62e : 0xfff3b0, speed: 1.6, size: 0.42, life: 0.9 });
    });
    g.star.rotation.z = 0; this.check(run); this.shake = 0.3; this.wide = null;
  },

  async swapPlaces(p, q, run) {
    this.toggleMap(false); this.wide = this.viewOf([p, q]); await this.wait(0.8); this.check(run); Sound.play('event');
    for (const m of [p, q]) { this.swirl(m, 0xb98cff, 34, 1, 0.3); this.swirl(m, 0xffd552, 16, 1, 0.22); }
    await this.tween(1.1, t => { for (const m of [p, q]) { m.mesh.body.rotation.y = t * t * Math.PI * 6; m.mesh.body.position.y = t * t * 1.4; } }); this.check(run);
    [p.node, q.node] = [q.node, p.node]; Sound.play('slide'); const list = [p, q].map(m => [m, m.mesh.position.clone(), this.spot(m)]);
    await this.tween(1.5, t => {
      const e = t * t * (3 - 2 * t);
      list.forEach(([m, a, b], i) => { m.mesh.position.lerpVectors(a, b, e); m.mesh.position.y += Math.sin(t * Math.PI) * (i ? 9 : 6); m.mesh.body.position.y = 1.4 * (1 - t); m.mesh.body.rotation.y = t * Math.PI * 4; });
      if (this.fx.list.length < 200) list.forEach(([m]) => this.fx.burst(m.mesh.position, 1, { color: 0xb98cff, speed: 1.5, size: 0.35, life: 0.7 }));
    }); this.check(run);
    for (const m of [p, q]) { m.mesh.body.rotation.y = 0; this.fx.burst(m.mesh.position, 14, { speed: 5, size: 0.3 }); }
    Sound.play('splat'); await this.wait(0.6); this.check(run); this.wide = null; this.follow(p); await this.arrange(null);
  }
});
