// Effekte: Schneeklumpen, Funken, fliegende Münzen und der Schlitten.
'use strict';

// Schlitten mit Rentieren, Fahrtrichtung +z. santa = mit Weihnachtsmann, sonst leeres Taxi
function makeSleigh(santa) {
  const b = new Builder(), red = 0xd8243a, gold = 0xffc94d, pairs = santa ? 3 : 1;
  b.add(GEO.box, red, [0, 0.5, -0.2], [0, 0, 0], [1.1, 0.6, 1.9]).add(GEO.box, red, [0, 1, -1.05], [-0.2, 0, 0], [1.1, 0.9, 0.22]).add(GEO.box, gold, [0, 1.46, -1.15], [-0.2, 0, 0], [1.2, 0.1, 0.28]);
  if (santa) b.add(GEO.ball, 0x7a4a2e, [0, 1.2, -0.65], [0, 0, 0], [0.5, 0.6, 0.42])
    .add(GEO.ball, red, [0, 1.15, 0.2], [0, 0, 0], [0.38, 0.45, 0.35]).add(GEO.ball, 0xffd9bd, [0, 1.7, 0.22], [0, 0, 0], 0.24).add(GEO.ball, 0xffffff, [0, 1.56, 0.34], [0, 0, 0], [0.22, 0.24, 0.18]).add(GEO.cone, red, [0, 2.02, 0.16], [-0.3, 0, 0], [0.24, 0.5, 0.24]).add(GEO.ball, 0xffffff, [0, 2.25, 0.06], [0, 0, 0], 0.09);
  for (const k of [-1, 1]) b.add(GEO.box, gold, [k * 0.5, 0.05, 0], [0, 0, 0], [0.09, 0.09, 2.5]).add(GEO.hook, gold, [k * 0.5, 0.35, 1.25], [0, Math.PI / 2, 0], [0.3, 0.3, 0.2]);
  for (let i = 0; i < pairs; i++) for (const k of [-1, 1]) {
    const z = 2.8 + i * 2.1, x = k * 0.5, fur = 0x9a6642, dark = 0x6b4128;
    b.add(GEO.ball, fur, [x, 0.8, z], [0, 0, 0], [0.26, 0.29, 0.68]).add(GEO.ball, 0xf3e2c8, [x, 0.92, z - 0.68], [0, 0, 0], 0.12)
      .add(GEO.cyl, fur, [x, 1.12, z + 0.62], [0.6, 0, 0], [0.12, 0.6, 0.12]).add(GEO.ball, fur, [x, 1.42, z + 0.88], [0.25, 0, 0], [0.16, 0.17, 0.3])
      .add(GEO.ball, i === pairs - 1 ? 0xff2f3f : dark, [x, 1.36, z + 1.17], [0, 0, 0], i === pairs - 1 ? 0.1 : 0.07);
    for (const q of [-1, 1]) b.add(GEO.cyl, dark, [x + q * 0.12, 0.38, z + 0.6], [-0.9, 0, 0], [0.05, 0.62, 0.05]).add(GEO.cyl, dark, [x + q * 0.12, 0.38, z - 0.6], [0.9, 0, 0], [0.05, 0.62, 0.05])
      .add(GEO.cyl, 0xe8cfa6, [x + q * 0.14, 1.78, z + 0.74], [-0.3, 0, -q * 0.45], [0.03, 0.55, 0.03]).add(GEO.cyl, 0xe8cfa6, [x + q * 0.24, 1.86, z + 0.82], [0.6, 0, -q * 0.3], [0.025, 0.28, 0.025]);
    b.add(GEO.ring, red, [x, 1.02, z + 0.5], [0.9, 0, 0], [0.16, 0.16, 0.4]).add(GEO.cyl, gold, [x * 0.8, 0.85, z - 1], [Math.PI / 2, 0, 0], [0.025, 1.5, 0.025]);
  }
  const m = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}

class Effects {
  constructor(scene) {
    this.scene = scene; this.max = 260; this.list = []; this.dummy = new THREE.Object3D(); this.color = new THREE.Color();
    this.mesh = new THREE.InstancedMesh(GEO.ballLow, new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.12 }), this.max);
    this.mesh.setColorAt(0, this.color); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.count = 0; scene.add(this.mesh);

    const b = new Builder(), coin = new THREE.CylinderGeometry(1, 1, 1, 24);
    b.add(coin, 0xffb813, [0, 0, 0], [Math.PI / 2, 0, 0], [0.42, 0.13, 0.42]).add(coin, 0xffe07a, [0, 0, 0], [Math.PI / 2, 0, 0], [0.31, 0.155, 0.31]);
    b.add(coin, 0xe08a00, [0, 0, 0], [Math.PI / 2, 0, 0], [0.2, 0.17, 0.2]).add(coin, 0xffd552, [0, 0, 0], [Math.PI / 2, 0, 0], [0.13, 0.185, 0.13]);
    this.coinProto = b.mesh(GFX.shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: HIGH ? 0.2 : 0.3, metalness: HIGH ? 0.5 : 0.15, emissive: 0xff9d00, emissiveIntensity: 0.3 })));
    this.pool = [];
  }
  coin() { const c = this.pool.pop() || this.coinProto.clone(); c.castShadow = true; c.visible = true; this.scene.add(c); return c; }
  freeCoin(c) { this.scene.remove(c); if (!this.pool.includes(c)) this.pool.push(c); }
  // path(u, pos) bestimmt die Bahn, sonst Wurf mit Schwerkraft
  add(o) { if (this.list.length < this.max) this.list.push(Object.assign({ t: -(o.delay || 0), size: 0.2, life: 1, color: 0xffffff, g: 9 }, o)); }
  burst(at, n, { color = 0xffffff, speed = 4, size = 0.18, life = 0.8 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      this.add({ p: at.clone(), v: new THREE.Vector3(Math.cos(a) * v * 0.7, v * (0.6 + Math.random() * 0.7), Math.sin(a) * v * 0.7), size: size * (0.5 + Math.random()), life: life * (0.7 + Math.random() * 0.5), color });
    }
  }
  update(dt) {
    const d = this.dummy; let n = 0;
    this.list = this.list.filter(o => (o.t += dt) < o.life);
    for (const o of this.list) {
      if (o.t < 0) continue;
      const u = o.t / o.life;
      if (o.path) o.path(u, d.position); else { o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); d.position.copy(o.p); }
      d.rotation.set(o.t * 5, o.size * 9, 0); d.scale.setScalar(o.size * (o.path ? Math.min(1, u * 8, (1 - u) * 8) : 1 - u * u));
      d.updateMatrix(); this.mesh.setMatrixAt(n, d.matrix); this.mesh.setColorAt(n++, this.color.set(o.color));
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  clear() { this.list = []; }
}
