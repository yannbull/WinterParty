// Die Waldlichtung für Geschenkeklau: natürliche Hindernisse, Boden und alles drumherum.
// Häuser, Laternen und Bäume kommen von der großen Karte (world.js), damit alles zusammenpasst.
'use strict';

const Lichtung = {
  // Zerlegt eine Form in Flächen, auf denen Schnee liegt (oben), und den Rest. So wird die Schneekante unregelmäßig wie in echt
  dusted(b, geo, color, lim, r, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], thick = 0.05, from = null) {   // from: Schnee ab dieser Höhe statt nach Neigung (für gefurchte Rinde)
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)); g.applyMatrix4(m);
    const P = g.attributes.position.array, S = g.attributes.shade, bare = { p: [], s: [] }, snow = { p: [], s: [] }, u = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3();
    for (let i = 0; i < P.length; i += 9) {
      a.fromArray(P, i); u.fromArray(P, i + 3).sub(a); v.fromArray(P, i + 6).sub(a); u.cross(v).normalize(); const s = 0.86 + r() * 0.24, w = 0.97 + r() * 0.03, top = from === null ? u.y > lim + (r() - 0.5) * 0.22 : (P[i + 1] + P[i + 4] + P[i + 7]) / 3 > from + (r() - 0.5) * 0.09;
      for (let k = 0; k < 9; k++) { bare.p.push(P[i + k]); if (top) snow.p.push(P[i + k] + (k % 3 === 1 ? thick : 0)); } for (let k = 0; k < 3; k++) { bare.s.push(s * (S ? S.array[i / 3 + k] : 1)); if (top) snow.s.push(w); }
    }
    for (const [part, c] of [[bare, color], [snow, 0xf8fbff]]) { if (!part.p.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(part.p, 3)); q.setAttribute('shade', new THREE.Float32BufferAttribute(part.s, 1)); q.computeVertexNormals(); b.add(q, c); q.dispose(); }
    g.dispose(); return b;
  },
  // Raue Rinde, leicht gebogen. Der Stamm liegt entlang z
  bark(R, l, r, seg = 16) {
    const n = 18, P = [], S = [], I = [], bend = (r() - 0.5) * 0.3;
    for (let i = 0; i <= seg; i++) for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, k = i / seg, w = R * (1.07 - k * 0.2) * (1 + (j % 2 ? 0.055 : -0.055) + (r() - 0.5) * 0.09); P.push(Math.cos(a) * w + Math.sin(k * Math.PI) * bend, Math.sin(a) * w, (k * 2 - 1) * -l); S.push(j % 2 ? 1.12 : 0.74); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, c = i * n + (j + 1) % n; I.push(a, a + n, c, c, a + n, c + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('shade', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
  },
  rings(b, p, rot, R) { [[1, 0xdcb887], [0.8, 0xc49a68], [0.72, 0xdcb887], [0.46, 0xc49a68], [0.38, 0xd9b07c], [0.13, 0xa87849]].forEach(([k, c], i) => b.add(GEO.cyl, c, [p[0] + Math.sin(rot[1]) * i * 0.004, p[1] + (rot[0] ? 0 : i * 0.004), p[2] + (rot[0] ? i * 0.004 : 0)], rot, [R * k, 0.05, R * k])); },
  drift(b, x, z, w, d, h = 0.13) { b.add(GEO.ball, 0xeff4ff, [x, -0.02, z], [0, 0, 0], [w, h, d]); },
  tuft(b, x, z, r, s = 1) { for (let i = 0; i < 5; i++) { const a = r() * 6.28; b.add(GEO.tree, [0x8d9a55, 0xa89d62, 0x71874a][i % 3], [x + Math.cos(a) * 0.09 * s, 0.13 * s, z + Math.sin(a) * 0.09 * s], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], [0.028 * s, (0.26 + r() * 0.18) * s, 0.028 * s]); } },
  mushroom(b, x, y, z, s) { b.add(GEO.cyl, 0xf3e8d2, [x, y + 0.08 * s, z], [0, 0, 0], [0.035 * s, 0.17 * s, 0.035 * s]).add(GEO.dome, 0xc63a2c, [x, y + 0.14 * s, z], [0, 0, 0], [0.12 * s, 0.1 * s, 0.12 * s]); },

  // Umgestürzter Baum: vorne abgesägt, hinten abgebrochen, mit Aststummeln, Moos und Schnee
  log(b, l, R, r) {
    const L = l + R * 0.7, y = R * 0.78;
    this.drift(b, 0.28, 0, R * 1.5, L * 0.86, 0.15); this.drift(b, -0.3, -L * 0.3, R * 1.3, L * 0.5, 0.2);
    this.dusted(b, this.bark(R, L, r), 0x75513a, 0.68, r, [0, y, 0], [0, 0, 0], [1, 1, 1], 0.06, y + R * 0.66); this.rings(b, [0, y, L - 0.015], [Math.PI / 2, 0, 0], R * 1.0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, q = R * (0.25 + r() * 0.5); b.add(GEO.tree, i % 2 ? 0xc79a68 : 0x9b6e48, [Math.cos(a) * q, y + Math.sin(a) * q, -L - 0.08], [-Math.PI / 2 + (r() - 0.5) * 0.4, 0, 0], [0.12, 0.3 + r() * 0.35, 0.12]); }
    b.add(GEO.cyl, 0x5d3f2c, [0, y, -L + 0.03], [Math.PI / 2, 0, 0], [R * 0.8, 0.06, R * 0.8]);
    for (const [z, k, len] of [[-L * 0.45, 1, 0.55], [L * 0.32, -1, 0.42], [L * 0.05, 1, 0.3]]) { const a = k * -0.95, cx = k * (R * 0.75 + len * 0.36), cy = y + 0.12 + len * 0.26; b.add(GEO.cyl, 0x6a4733, [cx, cy, z], [0.25, 0, a], [0.085, len, 0.085]).add(GEO.cyl, 0xd8b483, [cx + k * len * 0.42, cy + len * 0.29, z + 0.03], [0.25, 0, a], [0.07, 0.03, 0.07]); if (len > 0.4) b.add(GEO.ballLow, 0xf8fbff, [cx, cy + 0.1, z], [0, 0, a], [0.09, len * 0.42, 0.1]); }
    for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, z = (r() * 1.6 - 0.8) * L; b.add(GEO.ballLow, [0x6f8a3c, 0x829b48][i % 3 & 1], [k * R * 0.86, y + 0.02 + r() * 0.16, z], [0, 0, k * 0.5], [0.09, 0.13, 0.2 + r() * 0.16]); }
    for (let i = 0; i < 4; i++) this.tuft(b, (i % 2 ? 1 : -1) * (R + 0.18 + r() * 0.15), (r() * 1.7 - 0.85) * L, r);
    this.mushroom(b, R + 0.14, 0.05, L * 0.55, 1.3); this.mushroom(b, R + 0.3, 0.02, L * 0.62, 0.9);
  },
  stone(b, x, z, w, h, d, r, tone = 0) {
    const g = new THREE.IcosahedronGeometry(1, w < 0.4 ? 1 : 2), P = g.attributes.position, seen = new Map(), ph = r() * 9;
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), key = [X, Y, Z].map(v => v.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 1 + (r() - 0.5) * 0.17 + Math.sin(X * 3.1 + ph) * 0.09 + Math.sin(Z * 3.7 - ph) * 0.09); const k = seen.get(key); P.setXYZ(i, X * k, Math.min(Y * k, 0.86), Z * k); }
    this.dusted(b, g, [0x84889c, 0x747991, 0x918b90][tone % 3], 0.8, r, [x, h * 0.34, z], [0, r() * 6, 0], [w, h * 0.74, d], 0.05); g.dispose();
  },
  // Felsen: h = halbe Länge der Reihe, 0 = einzelner Brocken
  rock(b, l, R, r) {
    this.drift(b, 0.1, 0, R * 1.6, l + R * 1.5, 0.14); const n = l ? Math.round(l * 2 + 0.8) : 1;
    for (let i = 0; i < n; i++) { const z = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * l, k = 0.92 + r() * 0.24; this.stone(b, (r() - 0.5) * 0.16, z, R * k * 1.04, 0.72 + r() * 0.12, R * k * (l ? 1.12 : 1.04), r, i); }
    for (let i = 0; i < 3 + n; i++) { const k = i % 2 ? 1 : -1, s = 0.13 + r() * 0.13; this.stone(b, k * (R + 0.1 + r() * 0.12), (r() * 2 - 1) * (l + R * 0.5), s, s * 1.2, s, r, i); }
    for (let i = 0; i < 4; i++) this.tuft(b, (i % 2 ? 1 : -1) * (R + 0.12), (r() * 2 - 1) * (l + 0.2), r, 1.1);
  },
  stump(b, l, R, r) {
    this.drift(b, 0, 0, R * 1.9, R * 1.8, 0.14); const h = 0.6;
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + r() * 0.4, d = R * 0.95; b.add(GEO.ballLow, 0x6a4733, [Math.cos(a) * d, 0.07, Math.sin(a) * d], [0, -a, 0], [0.34, 0.15 + r() * 0.05, 0.13]); }
    this.dusted(b, this.bark(R, h / 2, r, 4), 0x75513a, 0.9, r, [0, h / 2, 0], [-Math.PI / 2, 0, 0]);
    b.add(GEO.cyl, 0x5d3f2c, [0, h - 0.04, 0], [0, 0, 0], [R * 0.92, 0.06, R * 0.92]); this.rings(b, [0, h, 0], [0, 0, 0], R * 0.86);
    b.add(GEO.ball, 0xf8fbff, [-R * 0.3, h, -R * 0.32], [0, 0.6, 0], [R * 0.62, 0.14, R * 0.44]).add(GEO.ball, 0xf8fbff, [R * 0.12, h, -R * 0.52], [0, 0, 0], [R * 0.4, 0.1, R * 0.3]);
    for (let i = 0; i < 3; i++) b.add(GEO.ballLow, 0x7a9341, [Math.cos(i * 1.3) * R, 0.2 + r() * 0.15, Math.sin(i * 1.3) * R], [0, -i * 1.3, 0], [0.07, 0.14, 0.17]);
    this.mushroom(b, R + 0.12, 0.03, 0.2, 1.4); this.mushroom(b, R + 0.02, 0.03, 0.42, 1); this.tuft(b, -R - 0.15, 0.2, r, 1.2);
  },
  bush(b, x, z, s, r) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + r(), d = i ? 0.42 * s : 0, k = s * (0.42 + r() * 0.16); this.dusted(b, GEO.ballLow, [0x2f6d4a, 0x3b7a4c, 0x2a6150][i % 3], 0.62, r, [x + Math.cos(a) * d, k * 0.75, z + Math.sin(a) * d], [r() * 3, r() * 3, 0], [k, k, k], 0.05); }
    for (let i = 0; i < 7; i++) { const a = r() * 6.28; b.add(GEO.ballLow, 0xd8303c, [x + Math.cos(a) * 0.72 * s, (0.25 + r() * 0.35) * s, z + Math.sin(a) * 0.72 * s], [0, 0, 0], 0.06 * s); }
  },

  // Bausteine der großen Karte auf ebenem Boden benutzen. finish() setzt alles in die Szene
  kit() {
    const w = Object.create(World.prototype), at = Builder.prototype.at; w.solid = new Builder(); w.bright = new Builder(); w.glows = []; w.occupied = []; w.smoke = () => {};
    w.solid.at = function (x, y, z, ...more) { return at.call(this, x, y - heightAt(x, z), z, ...more); };
    return { w, flat: (x, z, rot = 0, s = 1) => at.call(w.solid, x, 0, z, rot, s), taken: (...o) => w.occupied.push(...o) };
  },
  finish(G, w) {
    const solid = w.solid.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), world = G.world; solid.castShadow = solid.receiveShadow = true; G.scene.add(solid, w.bright.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
    // Lichtscheine mit dem Material der Karte
    const old = world.scene.children.find(o => o.isPoints && o.material.uniforms === world.glowU); if (old) {
      const g = new THREE.BufferGeometry(), tint = w.glows.flatMap(([, c]) => new THREE.Color(c).toArray()); g.setAttribute('position', new THREE.Float32BufferAttribute(w.glows.flatMap(([p]) => p.toArray()), 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(w.glows.map(q => q[2]), 1)); G.scene.add(new THREE.Points(g, old.material));
    }
  },
  flames(x, y, z) {
    const f = new THREE.Group(); [[0xff6a1a, 0.34, 1], [0xffa52b, 0.24, 0.78], [0xffe07a, 0.13, 0.5]].forEach(([c, q, h], i) => { const m = new THREE.Mesh(GEO.tree, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.scale.set(q, h, q); m.position.set(0, 0.25 + h / 2, i * 0.09); f.add(m); }); f.position.set(x, y, z); return f;
  },
  flicker(G) { const t = G.time; G.fire.children.forEach((m, i) => { m.scale.y = [1, 0.78, 0.5][i] * (1 + Math.sin(t * (9 + i * 3) + i) * 0.16); m.position.y = 0.25 + m.scale.y / 2; m.rotation.z = Math.sin(t * 6 + i * 2) * 0.09; }); },
  // Weicher Fleck als Stempel. Viele Verläufe direkt übereinander ergäben ein sichtbares Gitter
  brush(g) {
    const stamps = {}, stamp = col => { const q = document.createElement('canvas'), h = q.getContext('2d'), f = h.createRadialGradient(64, 64, 0, 64, 64, 64); q.width = q.height = 128; f.addColorStop(0, `rgba(${col},1)`); f.addColorStop(0.55, `rgba(${col},.72)`); f.addColorStop(1, `rgba(${col},0)`); h.fillStyle = f; h.fillRect(0, 0, 128, 128); return q; };
    return (x, z, w, d, col, a, rot = 0) => { g.save(); g.translate(x, z); g.rotate(rot); g.globalAlpha = a; g.drawImage(stamps[col] ||= stamp(col), -w, -d, w * 2, d * 2); g.restore(); };
  },

  // Boden: ausgetretene Wege, Schneeflecken, Gras, gefrorene Pfützen und der Schein der Laternen
  ground(n, homes, stuff, lights) {
    if (this.tex) { if (this.texN === n) return this.tex; this.tex.dispose(); }
    const S = HIGH ? 2048 : 1024, W = 40, c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(90 + n); c.width = c.height = S; g.scale(S / W, S / W); g.translate(W / 2, W / 2); g.lineCap = g.lineJoin = 'round';
    const blob = this.brush(g);
    for (let i = 0; i < 90; i++) blob((r() - 0.5) * 34, (r() - 0.5) * 32, 1.5 + r() * 3.5, 1 + r() * 2, i % 2 ? '168,184,226' : '255,255,255', 0.2 + r() * 0.16, r() * 3);
    // Wege: viele weiche Flecken entlang geschwungener Linien
    const paths = [], way = (a, b, k) => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * k, mz = (a[1] + b[1]) / 2 - (b[0] - a[0]) * k; paths.push(t => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * mz + t * t * b[1]]); };
    homes.forEach((h, i) => { way(h, [0, 0], i % 2 ? 0.12 : -0.12); const next = homes[(i + 1) % homes.length]; if (n > 2) way(h, next, 0.08); }); way([0, -1], [-1.2, -12], 0.1); if (n === 2) { way(homes[0], homes[1], 0.36); way(homes[0], homes[1], -0.36); }
    for (const f of paths) for (let i = 0; i <= 70; i++) { const [x, z] = f(i / 70); blob(x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7, 0.8 + r() * 0.6, 0.6 + r() * 0.5, '146,122,112', 0.17, r() * 3); if (i % 2) blob(x + (r() - 0.5) * 0.8, z + (r() - 0.5) * 0.8, 0.3 + r() * 0.4, 0.2 + r() * 0.3, '118,88,68', 0.3, r() * 3); }
    blob(0, 0, 4.6, 3.6, '146,122,112', 0.34); blob(0.4, 0.2, 2.6, 2, '118,88,68', 0.22);
    // Fußspuren
    for (const f of paths) for (let i = 2; i < 40; i++) { const [x, z] = f(i / 41), [u, v] = f((i + 0.5) / 41), a = Math.atan2(v - z, u - x), k = i % 2 ? 1 : -1; g.save(); g.translate(x - Math.sin(a) * k * 0.2, z + Math.cos(a) * k * 0.2); g.rotate(a); g.fillStyle = 'rgba(92,80,104,.24)'; g.beginPath(); g.ellipse(0, 0, 0.19, 0.09, 0, 0, 7); g.fill(); g.restore(); }
    // Gras schaut durch den Schnee
    const near = (x, z, d) => stuff.some(o => Math.hypot(o[0] - x, o[1] - z) < d) || homes.some(h => Math.hypot(h[0] - x, h[1] - z) < d + 1.6), grass = [];
    for (let i = 0; i < 200 && grass.length < 17; i++) { const x = (r() - 0.5) * 24, z = (r() - 0.5) * 17.5; if (near(x, z, 1.5) || grass.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.6)) continue; grass.push([x, z]); }
    for (const [x, z] of [...grass, ...stuff.map(o => [o[0] + 0.3, o[1] + 0.4])]) { const w = 0.8 + r() * 0.8; blob(x, z, w, w * 0.7, '126,142,84', 0.5, r()); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w * 0.8, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.7; g.strokeStyle = ['rgba(96,118,58,.6)', 'rgba(150,146,88,.6)', 'rgba(74,98,56,.55)'][i % 3]; g.lineWidth = 0.035; g.beginPath(); g.moveTo(px, pz); g.lineTo(px + (r() - 0.5) * 0.16, pz - 0.1 - r() * 0.16); g.stroke(); } }
    // Gefrorene Pfützen
    let ice = 0; for (let i = 0; i < 200 && ice < 5; i++) { const x = (r() - 0.5) * 21, z = (r() - 0.5) * 15; if (near(x, z, 2) || grass.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.7)) continue; ice++; grass.push([x, z]); const w = 0.8 + r() * 0.5; g.save(); g.translate(x, z); g.rotate(r() - 0.5); g.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.283, q = w * (1 + 0.14 * Math.sin(a * 3 + i) + 0.08 * Math.sin(a * 5)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.6); } g.closePath(); g.fillStyle = '#a9cdee'; g.fill(); g.lineWidth = 0.09; g.strokeStyle = 'rgba(250,253,255,.95)'; g.stroke(); g.lineWidth = 0.035; g.strokeStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 4; k++) { const u = (r() - 0.5) * w; g.beginPath(); g.moveTo(u - 0.3, 0.16); g.lineTo(u, (r() - 0.5) * 0.3); g.lineTo(u + 0.25, -0.2); g.stroke(); } g.restore(); }
    for (const [x, z, w] of lights) blob(x, z, w, w * 0.85, '255,190,96', 0.42);
    // weicher Rand
    g.globalCompositeOperation = 'destination-in'; g.setTransform(S, 0, 0, S, 0, 0); const f = g.createRadialGradient(0.5, 0.5, 0.3, 0.5, 0.5, 0.5); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 1, 1);
    const t = this.tex = new THREE.CanvasTexture(c); t.keep = true; this.texN = n; this.grass = grass.slice(0, -ice || undefined); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4; return t;
  },

  // things: Hindernisse [Art, x, z, Winkel, halbe Länge, Radius]. e: Maßstab, mit dem das Spielfeld gezeichnet wird, die Kulisse bleibt gleich
  build(G, homes, things, R, e = 1) {
    if (e !== 1) { homes = homes.map(([x, z]) => [x * e, z * e]); things = things.map(([k, x, z, ...o]) => [k, x * e, z * e, ...o]); R *= e; }
    const n = homes.length, r = seeded(31 + n), { w, flat, taken } = this.kit();
    G.solid(b => things.forEach(([kind, x, z, a, l, w]) => { b.at(x, 0, z, a, e); this[kind](b, l, w, r); }));

    w.house(-8.6, -14.2, 0.18, 1.15, 0xd9655b, 0x1f7a5a); w.house(8.8, -14.4, -0.2, 1.15, 0xe8b25a, 0x9c2f3d); w.stall(17.2, -5.4, -0.75, 0xe0263c); w.snowman(16, 0.8, 1.05, -0.7, 0x2a7be0); w.snowman(-3.9, -12.4, 0.9, 0.5, 0xe0263c);
    const lamps = [[-13.6, -10.3], [-4.8, -10.4], [4.8, -10.4], [13.6, -10.3], [-14.6, 1.2], [14.6, 5.6]]; lamps.forEach(l => w.lamp(...l));
    for (const [i, k, m] of [[0, 1, 9], [2, 3, 9]]) w.bulbs(flat(0, 0), [lamps[i][0], 2.85, lamps[i][1]], [lamps[k][0], 2.85, lamps[k][1]], m, 0.55);

    const b = flat(0, 0);
    // Zaun: krumm und verschneit, mit Lücken
    const fence = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1), m = Math.max(1, Math.round(L / 1.7)), a = Math.atan2(x2 - x1, z2 - z1); flat(x1, z1, a);
      for (let i = 0; i <= m; i++) { const h = 0.95 + r() * 0.2, z = i / m * L; b.add(GEO.cyl, 0x7b563c, [(r() - 0.5) * 0.08, h / 2 - 0.05, z], [(r() - 0.5) * 0.12, r(), (r() - 0.5) * 0.12], [0.1, h, 0.1]).add(GEO.ball, 0xf8fbff, [0, h - 0.02, z], [0, 0, 0], [0.16, 0.1, 0.16]); if (i < m) for (const y of [0.38, 0.72]) { const t = (r() - 0.5) * 0.09; b.add(GEO.box, y > 0.5 ? 0x8d6547 : 0x7b563c, [0.09, y, z + L / m / 2], [t, 0, 0], [0.06, 0.13, L / m + 0.2]); if (y > 0.5) b.add(GEO.box, 0xf8fbff, [0.09, y + 0.09, z + L / m / 2], [t, 0, 0], [0.1, 0.06, L / m * 0.93]); } }
    };
    fence(-12.6, -10.5, -5.6, -10.7); fence(5.6, -10.7, 12.6, -10.5); fence(-14, -9.2, -14.2, -3.4); fence(14, -9.2, 14.2, -3.6); fence(-14.3, 3, -13.9, 9); fence(14.4, 7, 14, 10);

    // Lagerfeuer mit Sitzstämmen zwischen den Hütten
    flat(0, -12.6); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; this.stone(b, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.2, 0.26, 0.2, r, i); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; b.add(GEO.cyl, 0x4b3226, [Math.cos(a) * 0.26, 0.3, Math.sin(a) * 0.26], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75], [0.075, 0.8, 0.075]); }
    for (const [x, z, a] of [[-2.1, -12.7, 0.2], [2.1, -12.7, -0.2]]) { flat(x, z, a); this.log(b, 0.6, 0.3, r); } taken([0, -12.6, 3.2]); w.glows.push([new THREE.Vector3(0, 0.7, -12.5), 0xff8a2b, 6]);
    G.scene.add(G.fire = this.flames(0, 0, -12.6));

    // Holzstapel, Schlitten mit Geschenken, Fässer, Kisten, Wegweiser
    flat(-16.4, -5.6, 0.5); for (let y = 0; y < 4; y++) for (let i = 0; i < 6 - y; i++) { const p = [(i - (5 - y) / 2) * 0.46, 0.23 + y * 0.4, 0]; b.add(GEO.cyl, i % 2 ? 0x75513a : 0x82593e, p, [Math.PI / 2, 0, 0], [0.225, 1.7 + r() * 0.12, 0.225]).add(GEO.cyl, 0xdcb887, [p[0], p[1], 0.9], [Math.PI / 2, 0, 0], [0.18, 0.05, 0.18]).add(GEO.cyl, 0xb98a5c, [p[0], p[1], 0.92], [Math.PI / 2, 0, 0], [0.08, 0.05, 0.08]); }
    b.add(GEO.ball, 0xf8fbff, [0, 1.66, 0], [0, 0, 0], [0.75, 0.16, 0.85]); for (const k of [-1, 1]) for (let y = 0; y < 3; y++) b.add(GEO.ball, 0xf8fbff, [k * (1.22 - y * 0.23), 0.44 + y * 0.4, 0], [0, 0, 0], [0.22, 0.09, 0.8]); taken([-16.4, -5.6, 2]);
    flat(-16.6, 4.6, 0.9); for (const k of [-1, 1]) { b.add(GEO.cyl, 0x9c2f3d, [k * 0.5, 0.1, 0], [Math.PI / 2, 0, 0], [0.06, 2.6, 0.06]).add(GEO.hook, 0x9c2f3d, [k * 0.5, 0.38, 1.3], [0, Math.PI / 2, -Math.PI / 2], [0.28, 0.28, 0.24]); for (const z of [-0.7, 0.7]) b.add(GEO.cyl, 0x75513a, [k * 0.5, 0.28, z], [0, 0, 0], [0.05, 0.4, 0.05]); } for (let i = 0; i < 4; i++) b.add(GEO.box, i % 2 ? 0xa9764c : 0x98683f, [-0.48 + i * 0.32, 0.5, 0], [0, 0, 0], [0.29, 0.08, 2.3]);
    const box = (x, y, z, s, c, q) => b.add(GEO.box, c, [x, y + s / 2, z], [0, q, 0], [s, s, s]).add(GEO.box, 0xffffff, [x, y + s / 2, z], [0, q, 0], [s * 1.04, s * 1.02, s * 0.2]).add(GEO.box, 0xffffff, [x, y + s / 2, z], [0, q, 0], [s * 0.2, s * 1.02, s * 1.04]); box(-0.1, 0.54, 0.5, 0.8, 0x2a7be0, 0.2); box(0.1, 0.54, -0.5, 0.95, 0xe0263c, -0.15); box(-0.05, 1.34, 0.4, 0.5, 0x1f9d5c, 0.5); taken([-16.6, 4.6, 2]);
    for (const [x, z, s] of [[16.3, 3.3, 1], [17.3, 4, 1.1], [18.3, -2.4, 1]]) { flat(x, z, r() * 3, s); b.add(GEO.cyl, 0x8d6040, [0, 0.5, 0], [0, 0, 0], [0.42, 1, 0.42]).add(GEO.cyl, 0x99694a, [0, 0.5, 0], [0, 0, 0], [0.47, 0.5, 0.47]); for (const y of [0.22, 0.78]) b.add(GEO.cyl, 0x474d6e, [0, y, 0], [0, 0, 0], [0.475, 0.08, 0.475]); b.add(GEO.ball, 0xf8fbff, [0, 1, 0], [0, 0, 0], [0.42, 0.14, 0.42]); taken([x, z, 1]); }
    flat(-12.9, -11.6, 0.3); b.add(GEO.box, 0xa9764c, [0, 0.45, 0], [0, 0, 0], [0.9, 0.9, 0.9]); for (const k of [-1, 1]) b.add(GEO.box, 0x7b563c, [k * 0.4, 0.45, 0.46], [0, 0, 0], [0.12, 0.92, 0.06]).add(GEO.box, 0x7b563c, [0, 0.45 + k * 0.4, 0.46], [0, 0, 0], [0.9, 0.12, 0.06]); b.add(GEO.ball, 0xf8fbff, [0, 0.9, 0], [0, 0, 0], [0.5, 0.13, 0.5]); taken([-12.9, -11.6, 1]);
    flat(3.4, -11, -0.15); b.add(GEO.cyl, 0x75513a, [0, 1, 0], [0, 0, 0.04], [0.09, 2, 0.09]).add(GEO.box, 0xb07d50, [0.3, 1.65, 0.1], [0, 0, 0.06], [1.15, 0.32, 0.07]).add(GEO.box, 0xa06f45, [-0.25, 1.2, 0.1], [0, 0, -0.07], [1.05, 0.3, 0.07]).add(GEO.ball, 0xf8fbff, [0.3, 1.84, 0.08], [0, 0, 0.06], [0.55, 0.07, 0.1]).add(GEO.ball, 0xf8fbff, [0, 2.02, 0], [0, 0, 0], [0.16, 0.09, 0.16]); taken([3.4, -11, 1]);

    // Büsche und Felsen am Rand, vorne nur niedrige
    flat(0, 0); for (const [x, z, s] of [[-15.6, -1.4, 1.2], [15.4, -1.6, 1.1], [-15.2, 8.4, 1.1], [16, 8.2, 1.2], [-10.6, 10.4, 0.9], [-4.2, 10.6, 0.8], [3.6, 10.5, 0.9], [10.8, 10.4, 0.8], [-11.6, -11.6, 0.9], [6.3, -11.7, 1], [12, -11.8, 1]]) { this.bush(b, x, z, s, r); taken([x, z, s]); }
    for (const [x, z, s] of [[-18, 0.6, 1.3], [-17, 1.5, 0.7], [18.4, 7, 1.2], [-7.4, 10.5, 0.55], [-6.7, 10.7, 0.35], [7.2, 10.6, 0.6], [0.4, 10.7, 0.45], [-19, -8, 1.4], [20, -9, 1.5]]) { this.stone(b, x, z, s, s, s * 0.9, r, Math.round(s * 10)); taken([x, z, s]); }

    // Wald drumherum
    let trees = 0; for (let i = 0; i < 1500 && trees < 74; i++) { const x = (r() * 2 - 1) * 32, z = -30 + r() * 38, s = 1 + r() * 0.75; if (Math.abs(x) < 15.4 && z > -13.4 || z > 1 && Math.abs(x) < 17.5 || Math.abs(x) < 3.5 && z > -17 || w.occupied.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + s * 0.85)) continue; w.tree(x, z, s, trees++); taken([x, z, s * 0.75]); }

    // Lager der Spieler: Teppich, Steinkreis und Fahne in der eigenen Farbe
    const white = new THREE.Color(0xffffff); G.flags = [];
    G.solid(q => homes.forEach(([x, z], i) => {
      const c = new THREE.Color(G.players[i].color); q.at(x, 0, z); [[R * 0.93, 0, 0.05], [R * 0.84, 0.75, 0.056], [R * 0.78, 0.18, 0.062], [R * 0.46, 0.75, 0.068], [R * 0.41, 0.3, 0.074]].forEach(([s, k, y]) => q.add(MG.disc, c.clone().lerp(white, k), [0, y - 0.02, 0], [0, 0, 0], [s, 0.04, s]));

    }), { flat: true });
    homes.forEach(([x, z], i) => {
      flat(x, z); for (let k = 0; k < 22; k++) { const a = (k + r() * 0.4) / 22 * 6.283, s = 0.17 + r() * 0.08; this.stone(b, Math.cos(a) * (R + 0.12), Math.sin(a) * (R + 0.12), s, s * 1.15, s, r, k); }
      const side = Math.abs(x) > 8, fx = side ? Math.sign(x) * 12.9 : x + R + 0.6, fz = side ? z : Math.sign(z) * 9.7, c = G.players[i].color; flat(fx, fz); b.add(GEO.cyl, 0x8d6547, [0, 1.5, 0], [0, 0, 0], [0.07, 3, 0.07]).add(GEO.ball, 0xffc62e, [0, 3.05, 0], [0, 0, 0], 0.13); this.drift(b, 0, 0, 0.5, 0.45, 0.2);
      const cloth = new THREE.PlaneGeometry(1.35, 0.85, 8, 1).translate(0.68, 0, 0), m = G.mesh(cloth, c, { side: THREE.DoubleSide }); m.position.set(fx, 2.5, fz); G.flags.push(m);
    });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), GFX.snow(new THREE.MeshStandardMaterial({ map: this.ground(n, homes, things.map(t => [t[1], t[2]]), [...lamps.map(l => [l[0], l[1] + 0.3, 3]), [0, -12.4, 4.5], [-8.6, -11.8, 2.4], [8.6, -11.9, 2.4]]), transparent: true, depthWrite: false, roughness: 0.9 }), 0.35, 0.3)); ground.receiveShadow = true; ground.renderOrder = -1; G.scene.add(ground);
    flat(0, 0); for (const [x, z] of this.grass) for (let i = 0; i < 4; i++) this.tuft(b, x + (r() - 0.5) * 1.1, z + (r() - 0.5) * 0.8, r, 0.8);

    this.finish(G, w);
  },
  draw(G) {
    const t = G.time; this.flicker(G);
    G.flags.forEach((m, i) => { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, Math.sin(x * 4.2 - t * 5 + i) * 0.16 * x); } p.needsUpdate = true; m.rotation.y = Math.sin(t * 0.7 + i) * 0.2; });
  }
};
