// 3D-Welt: Gelände, See, Dorf, Wald, Himmel, Schnee.
// Unbewegte Deko wird zu einem einzigen Mesh verschmolzen (schnell auf Handys).
'use strict';

const LAKE = { x: 7, z: 0.5, rx: 8.5, rz: 7.5, y: 0.35 };
const SEA_Y = -1;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function seeded(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Sammelt Einzelteile und verschmilzt sie zu einer Geometrie mit Farben pro Eckpunkt
class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.base = new THREE.Matrix4(); }
  at(x = 0, y = 0, z = 0, rotY = 0, scale = 1) {
    this.base.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(scale, scale, scale));
    return this;
  }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (typeof s === 'number') s = [s, s, s];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
    g.applyMatrix4(m.premultiply(this.base));
    const P = g.attributes.position.array, N = g.attributes.normal.array, c = new THREE.Color(color), shade = g.attributes.shade;
    for (let i = 0; i < P.length; i += 3) {
      this.pos.push(P[i], P[i + 1], P[i + 2]); this.nor.push(N[i], N[i + 1], N[i + 2]); const k = shade ? shade.array[i / 3] : 1; this.col.push(c.r * k, c.g * k, c.b * k);
    }
    return this;
  }
  point(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.base); }
  // Teilt nach Regionen auf, damit nur Sichtbares gezeichnet wird
  static chunked(size) {
    const b = new Builder(), parts = new Map(), at = b.at;
    b.at = (x = 0, y = 0, z = 0, ...rest) => {
      const key = Math.floor(x / size) + ',' + Math.floor(z / size);
      if (!parts.has(key)) parts.set(key, { pos: [], nor: [], col: [] });
      Object.assign(b, parts.get(key)); return at.call(b, x, y, z, ...rest);
    };
    b.meshes = material => [...parts.values()].map(p => Object.assign(new Builder(), p).mesh(material));
    return b;
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return new THREE.Mesh(g, material);
  }
}

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: HIGH ? new THREE.SphereGeometry(1, 30, 20) : new THREE.SphereGeometry(1, 14, 10),
  ballLow: new THREE.IcosahedronGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, HIGH ? 24 : 12),
  cone: new THREE.ConeGeometry(1, 1, HIGH ? 24 : 12),
  tree: new THREE.ConeGeometry(1, 1, 7),
  fir: HIGH ? GFX.treeCone() : null,
  crystal: new THREE.OctahedronGeometry(1, 0),
  hook: new THREE.TorusGeometry(1, 0.28, 8, HIGH ? 24 : 12, Math.PI),
  ring: new THREE.TorusGeometry(1, 0.18, HIGH ? 12 : 8, HIGH ? 36 : 20),
  dome: new THREE.SphereGeometry(1, HIGH ? 32 : 14, HIGH ? 16 : 7, 0, Math.PI * 2, 0, Math.PI / 2),
  roof: (() => {
    const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
  })()
};

const inLake = (x, z, grow = 1) => ((x - LAKE.x) / (LAKE.rx * grow)) ** 2 + ((z - LAKE.z) / (LAKE.rz * grow)) ** 2 < 1;

// Natürliche Geländehöhe ohne Wege
function rawHeight(x, z) {
  const wob = Math.sin(x * 0.35 + z * 0.2) * 0.03 + Math.sin(z * 0.5 - x * 0.15) * 0.03;
  const oval = (cx, cz, rx, rz) => Math.pow(Math.abs(x - cx) / rx, 2.4) + Math.pow(Math.abs(z - cz) / rz, 2.4);
  const e = Math.min(oval(0, -3, 37, 31), oval(46, -1, 27, 27), oval(4, 24, 30, 15), oval(44, 24, 27, 17)) + wob;
  const land = smooth(1.0, 0.78, e);
  let h = 1 + Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.35 + Math.sin(x * 0.7 + z * 0.6) * 0.12;
  for (const [px, pz, amp, sig] of [[-15, -27, 14, 6], [-27, -20, 9, 4.6], [-4, -27, 10.5, 5], [8, -25, 8, 4.6], [21, -22, 10, 5], [38, -25, 11, 5], [52, -24, 13, 5.5], [65, -16, 8, 4.5]]) {
    const d2 = (x - px) ** 2 + (z - pz) ** 2;
    h += amp * Math.exp(-d2 / (2 * sig * sig)) * (1 + 0.13 * Math.sin(x * 1.3 + z) + 0.1 * Math.sin(z * 1.9 - x * 0.8));
  }
  const q = Math.sqrt(((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2);
  h = lerp(-0.8, h, smooth(0.86, 1.14, q));
  return lerp(-3.5, h, land);
}

// Feldhöhen festlegen und Wegsegmente sammeln
const SEGMENTS = [];
for (const n of BOARD.nodes) n.y = inLake(n.x, n.z, 1.04) ? LAKE.y : Math.max(rawHeight(n.x, n.z), 0.6);
for (const n of BOARD.nodes) for (const id of n.next) SEGMENTS.push([n, BOARD.nodes[id]]);

// Endgültige Höhe: um Wege herum eingeebnet
function heightAt(x, z) {
  const h = rawHeight(x, z);
  let sum = 0, acc = 0, best = 0;
  for (const [a, b] of SEGMENTS) {
    if (Math.min(a.x, b.x) - x > 3.6 || x - Math.max(a.x, b.x) > 3.6 || Math.min(a.z, b.z) - z > 3.6 || z - Math.max(a.z, b.z) > 3.6) continue;
    if (a.y === LAKE.y && b.y === LAKE.y) continue;
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    const w = smooth(3.5, 1.7, d);
    if (w > 0) { sum += w; acc += w * lerp(a.y, b.y, t); best = Math.max(best, w); }
  }
  const y = sum ? lerp(h, acc / sum, best) : h; let all = 1, mix = y;
  // Direkt um jedes Feld liegt der Schnee flach auf Feldhöhe, sonst ragt er am Hang über das Feld
  for (const n of BOARD.nodes) {
    const d = Math.hypot(x - n.x, z - n.z); if (d > 3.6 || (n.y === LAKE.y && y < n.y)) continue;
    const k = (2.5 / Math.max(d, 0.5)) ** 12 * smooth(3.6, 3, d); all += k; mix += k * (n.y === LAKE.y ? n.y - 0.14 : n.y);   // das nächste Feld zählt am meisten. Am Ufer knapp unter das Eis, gleiche Höhe würde flackern
  }
  return mix / all;
}

function pathDistance(x, z) {
  let best = 99;
  for (const [a, b] of SEGMENTS) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

function canvasTexture(size, draw) {
  const c = document.createElement('canvas'), k = HIGH ? 3 : 1, g = c.getContext('2d'); c.width = c.height = size * k;
  g.scale(k, k); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = HIGH ? 16 : 4;
  return t;
}

function starShape(outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer, a = Math.PI / 2 + i * Math.PI / 5;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath(); return s;
}
function starMesh(size) {
  const g = new THREE.ExtrudeGeometry(starShape(size, size * 0.52), { depth: size * 0.22, bevelEnabled: true, bevelSize: size * 0.1, bevelThickness: size * 0.12, bevelSegments: 2 });
  g.center();
  return new THREE.Mesh(g, GFX.shiny(new THREE.MeshStandardMaterial({ color: 0xffc62e, emissive: 0xd97a00, emissiveIntensity: HIGH ? 0.3 : 0.55, roughness: HIGH ? 0.22 : 0.35, metalness: HIGH ? 0.35 : 0 })));
}

const TILE_COLORS = { b: '#2a7be0', r: '#df3147', g: '#159a5f', e: '#8747d6', s: '#f2a516', l: '#f0701a', k: '#0b8d9c', t: '#d9468f', i: '#8f5a2c', h: '#1b2a6b' };

function tileTexture(type) {
  return canvasTexture(192, (g, S) => {
    const c = S / 2;
    g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
    g.fillStyle = TILE_COLORS[type]; g.beginPath(); g.arc(c, c, S * 0.43, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, S * 0.36, 0, 7); g.stroke();
    g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
    const bar = (x, y, w, h) => { g.beginPath(); g.roundRect(c + x - w / 2, c + y - h / 2, w, h, 6); g.fill(); };
    const disc = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); };
    if (type === 'b' || type === 'r') {   // Münze mit +3 oder -3
      disc(0, 5, 50, '#b86a00'); disc(0, -1, 50, '#ffc62e'); disc(0, -1, 39, '#e89a10'); disc(0, 1, 36, '#ffd552');
      g.fillStyle = '#a85f00'; g.font = '900 50px "Lilita One", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(type === 'b' ? '+3' : '\u22123', c - 1, c + 4);
    }
    if (type === 'l') {   // Berg mit rollenden Schneebällen
      g.beginPath(); g.moveTo(c - 54, c + 34); g.lineTo(c - 12, c - 44); g.lineTo(c + 40, c + 34); g.closePath(); g.fill();
      disc(24, -20, 11, '#fff'); disc(42, 2, 14, '#fff'); disc(8, -40, 7, '#fff');
    }
    if (type === 'k') {   // Zielscheibe
      g.lineWidth = 11; g.beginPath(); g.arc(c, c, 36, 0, 7); g.stroke(); disc(0, 0, 13, '#fff');
      for (const [x, y, a, b] of [[0, -42, 11, 26], [0, 42, 11, 26], [-42, 0, 26, 11], [42, 0, 26, 11]]) bar(x, y, a, b);
    }
    if (type === 'i') {   // Geschenksack mit Fragezeichen
      g.beginPath(); g.moveTo(c - 15, c - 26); g.bezierCurveTo(c - 62, c + 4, c - 54, c + 48, c - 26, c + 48); g.lineTo(c + 26, c + 48); g.bezierCurveTo(c + 54, c + 48, c + 62, c + 4, c + 15, c - 26); g.closePath(); g.fill();
      bar(0, -30, 44, 10); g.beginPath(); g.moveTo(c - 12, c - 36); g.lineTo(c - 22, c - 54); g.lineTo(c + 22, c - 54); g.lineTo(c + 12, c - 36); g.closePath(); g.fill();
      g.fillStyle = TILE_COLORS.i; g.font = '900 58px "Lilita One", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', c, c + 16);
    }
    if (type === 'h') {   // Einkaufstasche
      g.beginPath(); g.moveTo(c - 38, c - 18); g.lineTo(c + 38, c - 18); g.lineTo(c + 46, c + 48); g.lineTo(c - 46, c + 48); g.closePath(); g.fill();
      g.lineWidth = 9; g.beginPath(); g.arc(c, c - 20, 21, Math.PI, 0); g.stroke();
      disc(0, 15, 19, '#d98200'); disc(0, 13, 18, '#ffc62e'); disc(0, 13, 10, '#d98200'); disc(0, 13, 7, '#ffc62e');
    }
    if (type === 't') {   // Schlitten
      g.beginPath(); g.moveTo(c - 46, c - 30); g.lineTo(c - 26, c - 30); g.lineTo(c - 16, c - 4); g.lineTo(c + 36, c - 4); g.lineTo(c + 26, c + 20); g.lineTo(c - 36, c + 20); g.closePath(); g.fill();
      g.lineWidth = 9; g.beginPath(); g.moveTo(c - 46, c + 38); g.lineTo(c + 34, c + 38); g.arc(c + 34, c + 22, 16, Math.PI / 2, -0.6, true); g.stroke();
    }
    if (type === 'e') { bar(0, -13, 20, 54); g.beginPath(); g.arc(c, c + 34, 12, 0, 7); g.fill(); }
    if (type === 'g') {
      bar(0, 13, 66, 46); bar(0, -18, 78, 18);
      g.lineWidth = 9; g.beginPath(); g.ellipse(c - 15, c - 36, 14, 9, 0.5, 0, 7); g.stroke();
      g.beginPath(); g.ellipse(c + 15, c - 36, 14, 9, -0.5, 0, 7); g.stroke();
      g.fillStyle = TILE_COLORS.g; g.fillRect(c - 6, c - 27, 12, 63);
    }
    if (type === 's') {
      bar(-22, 4, 11, 84);
      g.beginPath(); g.moveTo(c - 16, c - 36); g.lineTo(c + 40, c - 16); g.lineTo(c - 16, c + 6); g.closePath(); g.fill();
    }
  });
}

class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !HIGH, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.ratio = Math.min(window.devicePixelRatio || 1, 2); this.fps = 60;
    if (HIGH) { GFX.makeEnv(this.renderer); this.post = new Post(this.renderer); }
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x7d86c4, 70, 190);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    this.time = 0;
    this.solid = Builder.chunked(28);     // beleuchtete Deko
    this.bright = new Builder();    // selbstleuchtende Teile (Fenster, Lampen)
    this.glows = [];                // [Position, Farbe, Größe]
    this.updaters = [];
    this.rand = seeded(2412);
    this.occupied = [];             // [x, z, Radius] für die Baumverteilung

    this.lights(); this.sky(); this.terrain(); this.water(); this.paths(); this.tiles();
    this.village(); this.workshop(); this.castle(); this.harbour(); this.market(); this.landmarks(); this.forest();
    this.finishStatic(); this.snow(); this.sleigh(); this.skaters(); this.star();
    this.fit();
  }

  lights() {
    this.scene.add(this.hemi = new THREE.HemisphereLight(0xb9c9ff, 0x6a6fb0, this.hemi0 = 1.7)); this.night = this.nightK = 0; this.windBase = 0;
    const sun = new THREE.DirectionalLight(0xffd3a1, this.sun0 = 2.5);
    sun.position.set(-34, 42, 30); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(HIGH ? 4096 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 40, bottom: -40, near: 5, far: 130 });
    this.scene.add(sun, sun.target); this.sun = sun;
    const warm = (x, y, z, i, d) => { const l = new THREE.PointLight(0xffa040, i, d, 1.6); l.position.set(x, y, z); this.scene.add(l); };
    warm(-16.5, 4, 3.5, 40, 15); warm(18, 4, 6, 40, 15); warm(50, 5, 5, 40, 17);
  }

  sky() {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { n: this.skyN = { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform float n;
        void main(){ float h=clamp(p.y,-.1,1.);
          vec3 c=mix(vec3(.98,.62,.52),vec3(.47,.42,.74),smoothstep(-.04,.16,h));
          c=mix(c,vec3(.09,.12,.36),smoothstep(.12,.6,h));
          c=mix(c,c*vec3(.2,.26,.5)+vec3(.0,.01,.04),n); gl_FragColor=vec4(c,1.); }`
    }));
    this.scene.add(dome);

    const stars = []; const r = this.rand;
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, y = 0.18 + r() * 0.8, k = Math.sqrt(1 - Math.min(y * y, 1));
      stars.push(Math.cos(a) * k * 240, y * 240, Math.sin(a) * k * 240);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
    this.scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));

    const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff3d6, fog: false }));
    moon.position.set(85, 88, -190); this.scene.add(moon);

    // Polarlicht
    const u = { t: { value: 0 } };
    const aurora = new THREE.Mesh(new THREE.PlaneGeometry(300, 60, 60, 1), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'uniform float t; varying vec2 v; void main(){ v=uv; vec3 q=position; q.z+=sin(q.x*.05+t*.25)*16.; q.y+=sin(q.x*.03+t*.2)*7.; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',
      fragmentShader: `uniform float t; varying vec2 v;
        void main(){ float s=.55+.45*sin(v.x*70.+sin(v.x*17.+t*.4)*4.);
          float a=smoothstep(0.,.12,v.y)*pow(1.-v.y,1.7)*s*smoothstep(0.,.2,v.x)*smoothstep(1.,.8,v.x);
          gl_FragColor=vec4(mix(vec3(.2,1.,.65),vec3(.6,.35,1.),v.y),a*.55); }`
    }));
    aurora.position.set(-20, 78, -170); this.scene.add(aurora);
    this.updaters.push(() => { u.t.value = this.time; });
  }

  terrain() {
    const X0 = -45, X1 = 81, Z0 = -39, Z1 = 46, nx = HIGH ? 420 : 210, nz = HIGH ? 284 : 142, pos = [], col = [], idx = [];
    const H = new Float32Array((nx + 1) * (nz + 1)), sx = (X1 - X0) / nx, sz = (Z1 - Z0) / nz;
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) H[k] = heightAt(X0 + i * sx, Z0 + j * sz);
    const snow = new THREE.Color(0xf4f7ff), shade = new THREE.Color(0xcfdcfb), rock = new THREE.Color(0x6d7096), wet = new THREE.Color(0x86b4e0), c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz), k = j * (nx + 1) + i, h = H[k];
      const slope = Math.hypot((H[i < nx ? k + 1 : k] - h) / sx, (H[j < nz ? k + nx + 1 : k] - h) / sz);
      c.copy(shade).lerp(snow, clamp(0.45 + h * 0.18, 0, 1));
      if (h > 2.2) c.lerp(rock, smooth(1.25, 1.9, slope + Math.sin(x * 2.1 + z * 1.3) * 0.18) * 0.9);
      c.lerp(wet, smooth(0.2, -1, h));
      pos.push(x, h, z); col.push(c.r, c.g, c.b);
      if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), m = new THREE.Mesh(g, GFX.snow(mat, 0.3, 1.6));
    m.receiveShadow = m.castShadow = true; this.scene.add(m); this.ground = { col: g.attributes.color, X0, Z0, nx, nz, sx, sz, H };
  }
  // Höhe der gezeichneten Schneefläche (gröber als heightAt), damit der Weg genau darauf liegt
  groundAt(x, z) {
    const { X0, Z0, nx, sx, sz, H } = this.ground, u = (x - X0) / sx, v = (z - Z0) / sz, i = Math.floor(u), j = Math.floor(v), f = u - i, q = v - j, k = j * (nx + 1) + i;
    const a = H[k], b = H[k + nx + 1], c = H[k + 1], d = H[k + nx + 2];
    return f + q <= 1 ? a + (c - a) * f + (b - a) * q : d + (b - d) * (1 - f) + (c - d) * (1 - q);
  }
  // Weiche Abdunklung des Schnees rund um Häuser, Bäume und Felder
  contactShade() {
    const { col, X0, Z0, nx, nz, sx, sz } = this.ground, dark = new Float32Array(col.count).fill(1);
    const spots = [...this.occupied.filter(o => o[2] < 5 && !o[3]), ...BOARD.nodes.map(n => [n.x, n.z, 1.5])];
    for (const [x, z, r] of spots) {
      const R = r + 0.9;
      for (let j = Math.max(0, Math.floor((z - R - Z0) / sz)); j <= Math.min(nz, (z + R - Z0) / sz); j++) for (let i = Math.max(0, Math.floor((x - R - X0) / sx)); i <= Math.min(nx, (x + R - X0) / sx); i++) {
        const k = j * (nx + 1) + i, d = Math.hypot(X0 + i * sx - x, Z0 + j * sz - z); dark[k] = Math.min(dark[k], lerp(0.62, 1, smooth(r * 0.6, R, d)));
      }
    }
    dark.forEach((f, k) => { if (f < 1) col.setXYZ(k, col.getX(k) * f, col.getY(k) * f, col.getZ(k) * Math.sqrt(f)); });
  }

  water() {
    const sea = new THREE.Mesh(new THREE.CircleGeometry(240, 48), GFX.waves(GFX.shiny(new THREE.MeshStandardMaterial({ color: 0x24559c, roughness: HIGH ? 0.16 : 0.35, metalness: 0.1 }), 0.9)));
    sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; this.scene.add(sea);

    // Eisschollen
    const r = this.rand;
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, k = 0.85 + r() * 0.65, x = 16 + Math.cos(a) * 66 * k, z = 2 + Math.sin(a) * 48 * k;
      if (rawHeight(x, z) > -3.3 || Math.hypot(x - 24, z - 42) < 7) continue;
      this.solid.at(x, SEA_Y + 0.08, z, r() * 6);
      const s = 0.8 + r() * 2.4;
      this.solid.add(GEO.tree, 0xe6f1ff, [0, 0, 0], [0, 0, 0], [s, 0.35, s * (0.6 + r() * 0.4)]);
      this.solid.add(new THREE.CylinderGeometry(1, 1.06, 0.35, 7), 0xdcebff, [0, 0, 0], [0, 0, 0], [s, 1, s * 0.8]);
    }

    // Zugefrorener See mit Kufenspuren
    const tex = canvasTexture(512, (g, S) => {
      const f = g.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5);
      f.addColorStop(0, '#6fb4ea'); f.addColorStop(0.75, '#98d2f5'); f.addColorStop(1, '#dff3ff');
      g.fillStyle = f; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 26; i++) { g.lineWidth = 1 + r() * 1.6; g.beginPath(); const a = r() * 6; g.ellipse(S * (0.2 + r() * 0.6), S * (0.2 + r() * 0.6), 20 + r() * 90, 14 + r() * 60, a, a, a + 1 + r() * 3); g.stroke(); }
      g.strokeStyle = 'rgba(40,100,170,.28)'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
    });
    const ice = new THREE.Mesh(new THREE.CircleGeometry(1.12, 48), GFX.shiny(new THREE.MeshStandardMaterial({ map: tex, roughness: HIGH ? 0.07 : 0.18, metalness: 0.05 }), 0.7));
    ice.rotation.x = -Math.PI / 2; ice.scale.set(LAKE.rx, LAKE.rz, 1); ice.position.set(LAKE.x, LAKE.y, LAKE.z);
    ice.receiveShadow = true; this.scene.add(ice); this.iceStages();
  }
  // Risse und aufgebrochenes Eis, siehe extras.js
  iceStages() {
    const r = seeded(77), disc = (size, y, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(size, 48), mat); m.rotation.x = -Math.PI / 2; m.scale.set(LAKE.rx, LAKE.rz, 1); m.position.set(LAKE.x, LAKE.y + y, LAKE.z); m.visible = false; this.scene.add(m); return m; };
    const tex = canvasTexture(512, (g, S) => {
      const line = (x, y, a, len, w) => { for (let i = 0; i < len && w > 0.6; i++) { const x1 = x + Math.cos(a) * 26, y1 = y + Math.sin(a) * 26; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); x = x1; y = y1; a += (r() - 0.5) * 0.9; w *= 0.88; if (r() < 0.35) line(x, y, a + (r() < 0.5 ? 0.9 : -0.9), 5, w * 0.8); } };
      g.lineCap = 'round'; for (const [ox, color] of [[2, 'rgba(255,255,255,.9)'], [0, 'rgba(22,62,120,.85)']]) { g.strokeStyle = color; g.save(); g.translate(ox, ox); for (let i = 0; i < 9; i++) line(S / 2, S / 2, i * 0.7 + r() * 0.4, 9, 9); g.restore(); }
    });
    this.cracks = disc(1, 0.03, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    this.hole = disc(0.96, 0.13, GFX.waves(GFX.shiny(new THREE.MeshStandardMaterial({ color: 0x1f5fa8, roughness: 0.25 }), 0.8)));
    const g = this.floes = new THREE.Group(), list = []; g.visible = false; this.scene.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe6f3ff, roughness: 0.6 }), geo = new THREE.CylinderGeometry(1, 1.08, 0.3, 7);
    for (let i = 0; i < 60 && list.length < 22; i++) {
      const a = r() * 6.28, k = Math.sqrt(r()) * 0.84, x = LAKE.x + Math.cos(a) * k * LAKE.rx, z = LAKE.z + Math.sin(a) * k * LAKE.rz, s = 0.45 + r() * 0.75;
      if (BOARD.ice.some(id => Math.hypot(BOARD.nodes[id].x - x, BOARD.nodes[id].z - z) < 1.6 + s) || list.some(f => Math.hypot(f.position.x - x, f.position.z - z) < f.scale.x + s)) continue;
      const m = new THREE.Mesh(geo, mat); m.position.set(x, LAKE.y + 0.16, z); m.scale.set(s, 1, s * 0.8); m.rotation.y = r() * 6; m.receiveShadow = true; list.push(m); g.add(m);
    }
    this.updaters.push(() => { if (g.visible) list.forEach((m, i) => { m.position.y = LAKE.y + 0.16 + Math.sin(this.time * 1.3 + i) * 0.05; m.rotation.z = Math.sin(this.time + i * 2) * 0.05; }); });
    // Absperrung vor dem See
    const b = new Builder().at(8.75, heightAt(8.75, -8.2), -8.2, 0.1); for (let i = 0; i < 6; i++) b.add(GEO.box, i % 2 ? 0xffffff : 0xe0263c, [-1.25 + i * 0.5, 1, 0], [0, 0, 0], [0.5, 0.42, 0.14]);
    for (const k of [-1, 1]) b.add(GEO.box, 0x6b4634, [k * 1.15, 0.6, -0.12], [0, 0, 0], [0.14, 1.3, 0.12]).add(GEO.ball, 0xffb52e, [k * 1.15, 1.35, 0], [0, 0, 0], 0.15);
    this.fence = b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); this.fence.castShadow = true; this.fence.visible = false; this.scene.add(this.fence);
  }
  // 0 = heil, 1 = Risse, 2 = aufgebrochen
  setIce(stage) { this.cracks.visible = stage === 1; this.hole.visible = this.floes.visible = this.fence.visible = stage === 2; }

  paths() {
    // Festgetretener Weg zwischen den Feldern
    const pos = [], idx = [], wide = 0.62;
    for (const [a, b] of SEGMENTS) {
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), px = -dz / L * wide, pz = dx / L * wide, n = 28, start = pos.length / 3;
      const onIce = a.y === LAKE.y && b.y === LAKE.y;
      for (let i = 0; i <= n; i++) {
        const cut = 1.3 / L, t = cut + i / n * (1 - 2 * cut), x = a.x + dx * t, z = a.z + dz * t;   // endet am Feldrand
        for (const s of [-1, -0.5, 0, 0.5, 1]) { const X = x + px * s, Z = z + pz * s; pos.push(X, (onIce ? LAKE.y : Math.max(this.groundAt(X, Z), LAKE.y)) + 0.09, Z); }
        if (i < n) for (let c = 0; c < 4; c++) { const k = start + i * 5 + c; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xc79a72, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), m = new THREE.Mesh(g, GFX.snow(mat, 0.45, 0));
    m.receiveShadow = true; this.scene.add(m);
  }

  tiles() {
    const rim = new THREE.CylinderGeometry(1.42, 1.55, 0.7, HIGH ? 56 : 28), edge = new THREE.TorusGeometry(1.37, 0.055, 8, 56).rotateX(Math.PI / 2);
    for (const n of BOARD.nodes) this.solid.at(n.x, n.y, n.z).add(rim, 0xffffff, [0, -0.12, 0]);
    if (HIGH) for (const n of BOARD.nodes) this.solid.at(n.x, n.y, n.z).add(edge, 0xffffff, [0, 0.235, 0]);
    const top = new THREE.CircleGeometry(1.32, HIGH ? 64 : 32); top.rotateX(-Math.PI / 2);
    for (const type of Object.keys(TILE_COLORS)) {
      const list = BOARD.nodes.filter(n => n.type === type);
      const m = new THREE.InstancedMesh(top, new THREE.MeshStandardMaterial({ map: tileTexture(type), roughness: 0.6, emissive: 0xffffff, emissiveMap: tileTexture(type), emissiveIntensity: 0.22 }), list.length);
      list.forEach((n, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(n.x, n.y + 0.245, n.z)));
      m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m);
    }
    for (const n of BOARD.nodes) n.top = n.y + 0.25;
  }

  // --- Bausteine -------------------------------------------------------------
  bulbs(b, a, c, n, y0 = 0) {
    const cols = [0xff4757, 0xffd23f, 0x3ddc84, 0x4aa8ff, 0xff7ad9];
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - Math.sin(t * Math.PI) * y0, lerp(a[2], c[2], t)];
      this.bright.base.copy(b.base); this.bright.add(GEO.ballLow, cols[i % 5], p, [0, 0, 0], 0.075);
      this.glows.push([b.point(...p), cols[i % 5], 0.7]);
    }
  }
  house(x, z, rot, s, wall, roof) {
    const b = this.solid.at(x, heightAt(x, z) - 0.12, z, rot, s), L = this.bright;
    this.occupied.push([x, z, 2.6 * s]);
    b.add(GEO.box, wall, [0, 1, 0], [0, 0, 0], [2.8, 2, 2.4]);
    b.add(GEO.roof, wall, [0, 2, 0], [0, 0, 0], [2.8, 1.5, 2.38]);
    // Dachflächen mit Schneedecke
    const len = Math.hypot(1.4, 1.5) + 0.35, ang = Math.atan2(1.5, 1.4);
    for (const k of [-1, 1]) {
      const cx = k * 0.82, cy = 2.66;
      b.add(GEO.box, roof, [cx, cy, 0], [0, 0, -k * ang], [len, 0.14, 2.9]);
      b.add(GEO.box, 0xffffff, [cx + k * 0.03, cy + 0.16, 0], [0, 0, -k * ang], [len * 0.94, 0.2, 2.8]);
    }
    b.add(GEO.box, 0x9c4a3c, [0.75, 3.3, -0.55], [0, 0, 0], [0.42, 1.1, 0.42]);
    b.add(GEO.box, 0xffffff, [0.75, 3.88, -0.55], [0, 0, 0], [0.54, 0.14, 0.54]);
    b.add(GEO.box, 0x5b3324, [0, 0.62, 1.21], [0, 0, 0], [0.62, 1.2, 0.08]);
    b.add(GEO.ring, 0x1f8f4e, [0, 0.85, 1.28], [0, 0, 0], 0.17);
    L.base.copy(b.base);
    for (const wx of [-0.88, 0.88]) {
      b.add(GEO.box, 0xffffff, [wx, 1.12, 1.2], [0, 0, 0], [0.66, 0.7, 0.07]);
      L.add(GEO.box, 0xffc35a, [wx, 1.12, 1.23], [0, 0, 0], [0.52, 0.56, 0.06]);
      this.glows.push([b.point(wx, 1.12, 1.4), 0xffa63d, 1.9 * s]);
      if (HIGH) b.add(GEO.box, 0xffffff, [wx, 1.12, 1.265], [0, 0, 0], [0.045, 0.56, 0.03]).add(GEO.box, 0xffffff, [wx, 1.12, 1.265], [0, 0, 0], [0.52, 0.045, 0.03]).add(GEO.box, 0xffffff, [wx, 0.77, 1.28], [0, 0, 0], [0.74, 0.09, 0.2]);
    }
    if (HIGH) for (const k of [-1, 1]) for (let i = 0; i < 13; i++) {   // Eiszapfen an der Dachkante
      const l = 0.12 + 0.26 * Math.abs(Math.sin(i * 2.7 + x + k)); b.add(GEO.cone, 0xcfeaff, [k * 1.66, 1.8 - l / 2, -1.3 + i * 0.215], [Math.PI, 0, 0], [0.045, l, 0.045]);
    }
    for (const k of [-1, 1]) for (const wz of [-0.5, 0.5]) L.add(GEO.box, 0xffc35a, [k * 1.41, 1.12, wz], [0, 0, 0], [0.05, 0.52, 0.44]);
    L.add(GEO.cyl, 0xffd98a, [0, 2.55, 1.2], [Math.PI / 2, 0, 0], [0.22, 0.07, 0.22]);
    this.bulbs(b, [-1.62, 1.82, 1.5], [0, 3.62, 1.5], 7); this.bulbs(b, [0, 3.62, 1.5], [1.62, 1.82, 1.5], 7);
    this.smoke(b.point(0.75, 4, -0.55), s);
  }
  smoke(p, s) { (this.chimneys = this.chimneys || []).push([p, s]); }
  tree(x, z, s, tone = 0) {
    const y = heightAt(x, z), b = this.solid.at(x, y - 0.1, z, x * 7, s);
    const green = [0x1f6b52, 0x2a7a56, 0x185a55][tone % 3];
    b.add(GEO.cyl, 0x6b4634, [0, 0.3, 0], [0, 0, 0], [0.16, 0.7, 0.16]);
    if (HIGH) {
      for (let i = 0; i < 4; i++) {
        const w = 1.1 - i * 0.22, h = 1.1 + i * 0.56;
        b.add(GEO.fir, green, [0, h, 0], [0, i * 0.8, 0], [w, 1.1, w]).add(GEO.fir, 0xf6faff, [0, h + 0.2, 0], [0, i * 0.8, 0], [w * 0.76, 0.8, w * 0.76]);
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      const w = 1.05 - i * 0.27, h = 1.2 + i * 0.74;
      b.add(GEO.tree, green, [0, h, 0], [0, i, 0], [w, 1.25, w]);
      b.add(GEO.tree, 0xf6faff, [0, h + 0.23, 0], [0, i, 0], [w * 0.74, 0.9, w * 0.74]);
    }
  }
  gift(x, z, s, color, ribbon) {
    const b = this.solid.at(x, heightAt(x, z), z, x * 3 + z, s);
    b.add(GEO.box, color, [0, 0.45, 0], [0, 0, 0], [0.9, 0.9, 0.9]).add(GEO.box, ribbon, [0, 0.46, 0], [0, 0, 0], [0.94, 0.92, 0.18])
      .add(GEO.box, ribbon, [0, 0.46, 0], [0, 0, 0], [0.18, 0.92, 0.94])
      .add(GEO.ring, ribbon, [-0.17, 1.02, 0], [0, 0, 0.5], [0.17, 0.13, 0.2]).add(GEO.ring, ribbon, [0.17, 1.02, 0], [0, 0, -0.5], [0.17, 0.13, 0.2]);
  }
  candyCane(x, z, s, rot) {
    const b = this.solid.at(x, heightAt(x, z) - 0.1, z, rot, s);
    for (let i = 0; i < 9; i++) b.add(GEO.cyl, i % 2 ? 0xffffff : 0xe0263c, [0, 0.15 + i * 0.3, 0], [0, 0, 0], [0.2, 0.3, 0.2]);
    for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.55, 0.2, HIGH ? 20 : 8, HIGH ? 6 : 4, Math.PI / 6 + 0.02), i % 2 ? 0xffffff : 0xe0263c, [0.55, 2.69, 0], [0, 0, i * Math.PI / 6]);
    this.occupied.push([x, z, 0.8]);
  }
  lamp(x, z) {
    const b = this.solid.at(x, heightAt(x, z), z);
    b.add(GEO.cyl, 0x2c3358, [0, 1.1, 0], [0, 0, 0], [0.07, 2.2, 0.07]).add(GEO.cyl, 0x2c3358, [0, 0.12, 0], [0, 0, 0], [0.2, 0.24, 0.2])
      .add(GEO.cone, 0x2c3358, [0, 2.78, 0], [0, 0, 0], [0.34, 0.26, 0.34]).add(GEO.ball, 0xffffff, [0, 2.86, 0], [0, 0, 0], [0.28, 0.12, 0.28]);
    this.bright.base.copy(b.base); this.bright.add(GEO.cyl, 0xffd27a, [0, 2.42, 0], [0, 0, 0], [0.17, 0.44, 0.17]);
    this.glows.push([b.point(0, 2.42, 0), 0xffa63d, 3]);
    this.occupied.push([x, z, 0.7]);
  }
  snowman(x, z, s, rot, scarf) {
    const b = this.solid.at(x, heightAt(x, z) - 0.1, z, rot, s);
    b.add(GEO.ball, 0xffffff, [0, 0.55, 0], [0, 0, 0], 0.65).add(GEO.ball, 0xffffff, [0, 1.4, 0], [0, 0, 0], 0.47).add(GEO.ball, 0xffffff, [0, 2.02, 0], [0, 0, 0], 0.34)
      .add(GEO.cone, 0xff8a2b, [0, 2.02, 0.48], [Math.PI / 2, 0, 0], [0.07, 0.4, 0.07])
      .add(GEO.cyl, 0x272b4a, [0, 2.32, 0], [0, 0, 0], [0.42, 0.06, 0.42]).add(GEO.cyl, 0x272b4a, [0, 2.55, 0], [0, 0, 0], [0.26, 0.44, 0.26])
      .add(GEO.ring, scarf, [0, 1.75, 0], [Math.PI / 2, 0, 0], [0.33, 0.33, 0.6]);
    for (const k of [-1, 1]) b.add(GEO.ball, 0x1d2036, [k * 0.12, 2.12, 0.3], [0, 0, 0], 0.045).add(GEO.cyl, 0x6b4634, [k * 0.72, 1.55, 0], [0, 0, k * -1.1], [0.035, 0.75, 0.035]);
    for (const y of [1.25, 1.5]) b.add(GEO.ball, 0x1d2036, [0, y, 0.46], [0, 0, 0], 0.045);
    this.occupied.push([x, z, 1]);
  }
  stall(x, z, rot, color) {
    const b = this.solid.at(x, heightAt(x, z), z, rot);
    b.add(GEO.box, 0x8a5a3c, [0, 0.5, 0], [0, 0, 0], [2.2, 1, 1]).add(GEO.box, 0xffffff, [0, 1.02, 0.1], [0, 0, 0], [2.4, 0.08, 1.2]);
    for (const k of [-1, 1]) b.add(GEO.cyl, 0x6b4634, [k, 1.2, 0.4], [0, 0, 0], [0.06, 2.4, 0.06]).add(GEO.cyl, 0x6b4634, [k, 1.2, -0.4], [0, 0, 0], [0.06, 2.4, 0.06]);
    for (let i = 0; i < 6; i++) b.add(GEO.box, i % 2 ? 0xffffff : color, [-1.05 + i * 0.42, 2.4, 0.1], [0.32, 0, 0], [0.42, 0.1, 1.7]);
    [0xff9f43, 0xff4757, 0xffd23f, 0x3ddc84].forEach((c, i) => b.add(GEO.ball, c, [-0.75 + i * 0.5, 1.18, 0.25], [0, 0, 0], 0.15));
    this.bulbs(b, [-1.2, 2.12, 0.95], [1.2, 2.12, 0.95], 8, 0.12);
    this.occupied.push([x, z, 2]);
  }

  // Eingang zum Geheimgang hinter einem Feld
  caveMouth(n) {
    const z = n.z - 2.6, b = this.solid.at(n.x, n.top - 0.15, z), r = seeded(n.id); this.occupied.push([n.x, z, 2.6, 1]);
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI, x = Math.cos(a) * 1.65, y = Math.sin(a) * 2; b.add(GEO.crystal, i % 2 ? 0x6d7096 : 0x5a5d85, [x, y + 0.1, 0], [r() * 2, r() * 2, r() * 2], [0.85, 0.75, 0.95]); if (i > 1 && i < 7) b.add(GEO.ball, 0xf6faff, [x, y + 0.62, 0.05], [0, 0, 0], [0.62, 0.22, 0.6]); }
    this.bright.base.copy(b.base); this.bright.add(GEO.cyl, 0x0a0d26, [0, 0.55, 0.25], [Math.PI / 2, 0, 0], [1.35, 0.1, 1.6]);
    for (const k of [-1, 1]) { b.add(GEO.crystal, 0x7fd6ff, [k * 1.75, 0.6, 0.8], [0, 0.5, k * -0.2], [0.24, 0.75, 0.24]).add(GEO.crystal, 0xb98cff, [k * 2.1, 0.4, 0.55], [0, 0, k * -0.4], [0.17, 0.5, 0.17]); this.glows.push([b.point(k * 1.8, 0.8, 1), 0x59b8ff, 3]); }
    this.shopSign(n.x, z + 0.4, 'HÖHLE', 66, n.top + 3.4);
  }

  shopSign(x, z, text = 'SHOP', font = 78, top = heightAt(x, z) + 3.5) {
    const tex = canvasTexture(256, (g, S) => {
      g.clearRect(0, 0, S, S); g.fillStyle = '#ffc62e'; g.beginPath(); g.roundRect(6, 70, 244, 116, 26); g.fill(); g.fillStyle = '#1b2158'; g.beginPath(); g.roundRect(16, 80, 224, 96, 20); g.fill();
      g.fillStyle = '#fff'; g.font = `900 ${font}px "Lilita One", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 132);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })), y = top;
    m.position.set(x, y, z); m.rotation.x = -0.6; this.scene.add(m); this.updaters.push(() => { m.position.y = y + Math.sin(this.time * 2 + x) * 0.12; });
  }

  village() {
    // Großer Weihnachtsbaum auf dem Dorfplatz
    const tx = -16.5, tz = 0, y = heightAt(tx, tz), b = this.solid.at(tx, y, tz);
    this.occupied.push([tx, tz, 4]);
    b.add(GEO.cyl, 0x6b4634, [0, 0.6, 0], [0, 0, 0], [0.5, 1.4, 0.5]);
    const tier = HIGH ? GEO.fir : new THREE.ConeGeometry(1, 1, 14), cols = [0xff4757, 0xffd23f, 0x4aa8ff, 0xff7ad9, 0xffffff];
    const bulbs = [];
    for (let i = 0; i < 5; i++) {
      const w = 3 - i * 0.55, h = 2 + i * 1.35;
      b.add(tier, i % 2 ? 0x1d7a50 : 0x176a4a, [0, h, 0], [0, i, 0], [w, 2.4, w]).add(tier, 0xffffff, [0, h + 0.62, 0], [0, i, 0], [w * 0.5, 1.22, w * 0.5]);
      const n = 13 - i * 2;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + i, p = [Math.cos(a) * w * 0.93, h - 1.05, Math.sin(a) * w * 0.93];
        this.bright.base.copy(b.base); this.bright.add(GEO.ballLow, cols[(k + i) % 5], p, [0, 0, 0], 0.17);
        bulbs.push([b.point(...p), cols[(k + i) % 5], 1.7]);
      }
    }
    this.glows.push(...bulbs);
    const top = starMesh(0.75); top.position.set(tx, y + 9.1, tz); this.scene.add(top);
    this.glows.push([top.position.clone(), 0xffc04a, 6]);
    this.updaters.push(() => { top.rotation.y = this.time * 0.8; });
    [[-14, 2.2, 0.9, 0xe0263c, 0xffd23f], [-18.6, 2.4, 1.1, 0x2a7be0, 0xffffff], [-19.6, 1.1, 0.7, 0x8747d6, 0xffd23f], [-13.2, 0.7, 0.7, 0x159a5f, 0xffffff], [-15.4, 3, 0.6, 0xffd23f, 0xe0263c]].forEach(g => this.gift(...g));

    this.house(-21.6, -0.4, 0.5, 0.95, 0xe8875a, 0x9c2f3d);
    this.house(-14.4, -4.3, 0, 1.05, 0xf0c36b, 0x2f6f8f);
    this.house(-18.6, 10.2, 0.15, 1, 0x7fb8d8, 0x9c2f3d);
    this.house(-12.6, 8.8, -0.2, 1.1, 0xd9655b, 0x3f5fa8);
    this.house(-5.4, 4.6, -0.45, 1, 0xf3dcb0, 0x1f7a5a);
    this.house(-4.4, -5.6, 0.25, 0.95, 0xb79be0, 0x9c2f3d);
    this.stall(-12.4, -0.6, -0.9, 0xe0263c);
    this.occupied.push([-21.2, 2.4, 2]); this.snowman(-21.2, 2.4, 1.1, 0.3, 0x159a5f);
  }

  workshop() {
    // Werkstatt des Weihnachtsmanns
    const x = 18.4, z = 2;
    this.house(x, z, -0.05, 1.75, 0xc8433f, 0x2d6b4f);
    this.house(x + 4.2, z - 1.6, 0.1, 1.05, 0xe8b25a, 0x9c2f3d);
    this.candyCane(x - 2.2, z + 3.2, 0.85, 0); this.candyCane(x + 2.2, z + 3.2, 0.85, Math.PI);
    [[21.6, 4.2, 1, 0x2a7be0, 0xffd23f], [22.4, 5, 0.7, 0xe0263c, 0xffffff], [14.6, 5.4, 0.9, 0x159a5f, 0xffd23f], [21.2, 5.6, 0.6, 0xff7ad9, 0xffffff]].forEach(g => this.gift(...g));
  }

  castle() {
    // Eisschloss mit Schneekanone im Hof
    const x = 50, z = -2.5, b = this.solid.at(x, heightAt(x, z) - 0.2, z), L = this.bright, ice = 0xb5dcff, deep = 0x7fb6f0, roof = 0x5a6fd6;
    this.occupied.push([x, z, 6.6]);
    const tower = (tx, tz, r, h) => {
      b.add(GEO.cyl, ice, [tx, h / 2, tz], [0, 0, 0], [r, h, r]).add(GEO.cyl, 0xffffff, [tx, h, tz], [0, 0, 0], [r * 1.18, 0.35, r * 1.18])
        .add(GEO.cone, roof, [tx, h + r * 1.35, tz], [0, 0, 0], [r * 1.12, r * 2.5, r * 1.12]).add(GEO.cone, 0xffffff, [tx, h + r * 1.95, tz], [0, 0, 0], [r * 0.62, r * 1.4, r * 0.62]);
      L.base.copy(b.base);
      for (const f of [0.45, 0.75]) { L.add(GEO.box, 0xffd27a, [tx, h * f, tz + r * 0.98], [0, 0, 0], [r * 0.4, 0.62, 0.12]); this.glows.push([b.point(tx, h * f, tz + r + 0.2), 0xffb04d, 2]); }
    };
    for (const k of [-1, 1]) {
      b.add(GEO.box, deep, [k * 4, 1.4, 0], [0, 0, 0], [0.8, 2.8, 6.4]).add(GEO.box, deep, [k * 2.7, 1.4, 3.2], [0, 0, 0], [2.6, 2.8, 0.8]);
      for (let i = 0; i < 5; i++) b.add(GEO.box, 0xffffff, [k * 4, 2.95, -2.6 + i * 1.3], [0, 0, 0], [0.9, 0.4, 0.6]);
      tower(k * 4, 3.2, 0.95, 4); tower(k * 4, -3.2, 0.95, 4.6); tower(k * 1.9, -1.2, 0.85, 5.6);
    }
    b.add(GEO.box, deep, [0, 1.4, -3.2], [0, 0, 0], [8, 2.8, 0.8]).add(GEO.box, ice, [0, 2, -1.2], [0, 0, 0], [3.8, 4, 3]).add(GEO.box, 0xffffff, [0, 4.05, -1.2], [0, 0, 0], [4, 0.25, 3.2]);
    b.add(GEO.box, 0x35418f, [0, 0.95, 0.34], [0, 0, 0], [1.3, 1.9, 0.1]); tower(0, -1.6, 1.25, 6.6);
    b.add(GEO.box, 0xffffff, [0, 3, 3.2], [0, 0, 0], [3.4, 0.5, 0.9]);

    // Kanone
    const c = BOARD.cannon, q = this.solid.at(c.x, heightAt(c.x, c.z), c.z, -0.7);
    this.occupied.push([c.x, c.z, 1.8]);
    q.add(GEO.cyl, 0x35418f, [0, 1.25, 0.35], [0.85, 0, 0], [0.5, 2.3, 0.5]).add(GEO.cyl, 0xffc94d, [0, 1.98, 1.18], [0.85, 0, 0], [0.6, 0.3, 0.6]).add(GEO.ball, 0x35418f, [0, 0.55, -0.45], [0, 0, 0], 0.56);
    for (const k of [-1, 1]) q.add(GEO.cyl, 0xd8243a, [k * 0.62, 0.55, 0], [0, 0, Math.PI / 2], [0.55, 0.18, 0.55]).add(GEO.cyl, 0xffffff, [k * 0.73, 0.55, 0], [0, 0, Math.PI / 2], [0.2, 0.06, 0.2]);
    for (const [px, pz] of [[-1.5, 0.2], [-1.9, 0.8], [-1.35, 0.9], [-1.6, 0.55]]) q.add(GEO.ball, 0xffffff, [px, pz === 0.55 ? 0.75 : 0.3, pz], [0, 0, 0], 0.34);

    // Zuckerallee
    this.house(33.8, 8, 0.1, 1.05, 0xb9713a, 0xff8fb0); this.house(53.4, 5.6, -0.2, 1, 0xb9713a, 0x7fd0c0); this.house(31.2, -7.4, 0.2, 1.05, 0xe8b25a, 0x3f5fa8);
    [[29, 0.6, 1.1, 0xff5d8f], [32.6, -0.2, 1.3, 0x4aa8ff], [36, 6, 1, 0x3ddc84], [36.2, -1.6, 1.15, 0xffb52e], [44.4, 9, 1, 0xff5d8f], [47.6, 8, 1.2, 0x9a6bff], [56.6, 2.4, 1, 0xff5d8f]].forEach(l => this.lollipop(...l));
    this.snowman(34.6, -9.4, 1, 0.3, 0xe0263c); this.snowman(56, -6.6, 1, -0.3, 0x2a7be0);
    this.occupied.push([37.2, 9, 2]); [[36.7, 9.1, 1.1, 0xff5d8f, 0xffffff], [38.1, 8.7, 0.9, 0x4aa8ff, 0xffd23f], [37.6, 9.8, 0.7, 0x3ddc84, 0xffffff]].forEach(g => this.gift(...g));
    [[39.6, 10.2], [29.4, 9.4], [41.2, -12.6], [35.6, -11.8], [55.4, -10.4], [57.6, -0.4], [52.6, 13.6], [43.4, 1.6], [28.8, 5.8]].forEach(p => this.lamp(...p));
  }
  lollipop(x, z, s, color) {
    const b = this.solid.at(x, heightAt(x, z), z, 0, s); this.occupied.push([x, z, 1]);
    b.add(GEO.cyl, 0xffffff, [0, 1, 0], [0, 0, 0], [0.09, 2, 0.09]).add(GEO.cyl, color, [0, 2.6, 0], [Math.PI / 2, 0, 0], [0.8, 0.26, 0.8]);
    for (const r of [0.6, 0.32]) b.add(new THREE.TorusGeometry(r, 0.07, 6, 20), 0xffffff, [0, 2.6, 0.12]);
  }
  harbour() {
    // Leuchtturm
    let x = 25.4, z = 23.6, b = this.solid.at(x, heightAt(x, z) - 0.2, z); this.occupied.push([x, z, 2.2]);
    for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(1.25 - i * 0.1 - 0.1, 1.25 - i * 0.1, 1.1, 14), i % 2 ? 0xffffff : 0xd8243a, [0, 0.55 + i * 1.1, 0]);
    b.add(GEO.cyl, 0x2c3358, [0, 6.7, 0], [0, 0, 0], [0.95, 0.2, 0.95]).add(GEO.cone, 0xd8243a, [0, 8.2, 0], [0, 0, 0], [0.9, 0.9, 0.9]).add(GEO.ball, 0xffffff, [0, 8.55, 0], [0, 0, 0], [0.5, 0.2, 0.5]);
    this.bright.base.copy(b.base); this.bright.add(GEO.cyl, 0xffe08a, [0, 7.25, 0], [0, 0, 0], [0.55, 1, 0.55]); this.glows.push([b.point(0, 7.25, 0), 0xffc04a, 8]);
    // Steg und eingefrorenes Schiff
    this.occupied.push([22.8, 37, 2.4]);
    for (let i = 0; i < 8; i++) this.solid.at(22.5 + i * 0.1, 0.75 - i * 0.05, 34.6 + i * 0.74, -1.44).add(GEO.box, i % 2 ? 0x8a5a3c : 0x7a4e33, [0, 0, 0], [0, 0, 0], [0.7, 0.16, 1.7]).add(GEO.cyl, 0x5b3a28, [0, -0.8, 0.7], [0, 0, 0], [0.1, 1.8, 0.1]).add(GEO.cyl, 0x5b3a28, [0, -0.8, -0.7], [0, 0, 0], [0.1, 1.8, 0.1]);
    b = this.solid.at(25.6, SEA_Y + 0.1, 41.4, 0.9, 1.15);
    b.add(GEO.box, 0x8c2f3d, [0, 0.8, 0], [0, 0, 0], [2.4, 1.5, 5]).add(GEO.roof, 0x8c2f3d, [0, 0.8, 2.45], [-Math.PI / 2, 0, Math.PI], [2.4, -1.9, 1.5]).add(GEO.box, 0xffffff, [0, 1.6, 0], [0, 0, 0], [2.6, 0.18, 5.1]).add(GEO.box, 0xe8cfa6, [0, 2.2, -1.3], [0, 0, 0], [1.8, 1.2, 1.7]).add(GEO.box, 0xffffff, [0, 2.9, -1.3], [0, 0, 0], [2.1, 0.22, 2]);
    b.add(GEO.cyl, 0x6b4634, [0, 3.8, 0.6], [0, 0, 0], [0.1, 4.6, 0.1]);
    this.bulbs(b, [0, 6, 0.6], [0, 1.9, 3.6], 9, 0.4); this.bulbs(b, [0, 6, 0.6], [0, 3.1, -2.2], 9, 0.4);
    // Häuser und Deko
    this.house(12.6, 23.4, 0.1, 1.05, 0x7fb8d8, 0xd9655b); this.house(6.4, 24.6, -0.1, 0.95, 0xf3dcb0, 0x2f6f8f); this.house(-15.2, 28.4, 0.5, 0.9, 0xd9655b, 0x3f5fa8);
    this.stall(9.6, 25.6, 0.1, 0x2a7be0); this.shopSign(9.6, 25.6); this.snowman(17, 20.6, 1, -0.4, 0xffb52e);
    [[23, 19], [16.4, 24], [2.6, 27.2], [-10.6, 22.4], [-17, 18.6]].forEach(p => this.lamp(...p));
  }

  // Weihnachtsmarkt mit Riesenrad und Karussell
  market() {
    const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), cols = [0xff4757, 0xffd23f, 0x3ddc84, 0x4aa8ff, 0xff7ad9, 0xffffff];
    const put = (b, mat, at) => { const m = b.mesh(mat); m.castShadow = m.receiveShadow = mat === lit; at.add(m); return m; };

    // Riesenrad: das Rad dreht sich, die Gondeln bleiben aufrecht
    let x = 50.3, z = 22.6; const y = heightAt(x, z), R = 3.7, hub = 4.9, b = this.solid.at(x, y - 0.1, z); this.occupied.push([x, z, 4.2]);
    for (const k of [-1, 1]) for (const q of [-1, 1]) b.add(GEO.cyl, 0xf4f7ff, [q * 1.1, hub / 2, k * 0.95], [0, 0, q * 0.42], [0.13, hub * 1.09, 0.13]);
    b.add(GEO.box, 0xc8433f, [0, 0.3, 0], [0, 0, 0], [5.4, 0.45, 3]).add(GEO.box, 0xffffff, [0, 0.56, 0], [0, 0, 0], [5.2, 0.12, 2.8]).add(GEO.cyl, 0xffc94d, [0, hub, 0], [Math.PI / 2, 0, 0], [0.42, 2.3, 0.42]);
    const wheel = new THREE.Group(), w = new Builder().at(), l = new Builder().at(), rim = new THREE.TorusGeometry(R, 0.09, 6, 40), inner = new THREE.TorusGeometry(R * 0.55, 0.06, 6, 32);
    for (const k of [-0.62, 0.62]) { w.add(rim, 0xd8243a, [0, 0, k]).add(inner, 0xffffff, [0, 0, k]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; w.add(GEO.box, i % 2 ? 0xffffff : 0xd8243a, [Math.cos(a) * R / 2, Math.sin(a) * R / 2, k], [0, 0, a], [R, 0.1, 0.08]); } }
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2; l.add(GEO.ballLow, cols[i % 5], [Math.cos(a) * R, Math.sin(a) * R, 0.76], [0, 0, 0], 0.11); }
    put(w, lit, wheel); put(l, glow, wheel); wheel.position.set(x, y + hub - 0.1, z); this.scene.add(wheel);
    const cabins = cols.concat(0x9a6bff, 0xff9f43).map(c => { const g = new Builder().at(); g.add(GEO.box, c, [0, -0.72, 0], [0, 0, 0], [0.95, 0.5, 0.85]).add(GEO.box, 0xffffff, [0, -0.45, 0], [0, 0, 0], [1.03, 0.08, 0.93]).add(GEO.cone, c, [0, 0.08, 0], [0, 0, 0], [0.72, 0.36, 0.72]); for (const k of [-1, 1]) g.add(GEO.cyl, 0xf4f7ff, [k * 0.42, -0.25, 0], [0, 0, 0], [0.035, 0.55, 0.035]); return put(g, lit, this.scene); });
    this.updaters.push(() => { const a = wheel.rotation.z = this.time * 0.22; cabins.forEach((m, i) => { const q = a + i / 8 * Math.PI * 2; m.position.set(x + Math.cos(q) * R, y + hub - 0.1 + Math.sin(q) * R, z); m.rotation.z = Math.sin(this.time * 1.3 + i * 2) * 0.08; }); });

    // Karussell mit Rentieren
    const cx = 35.4, cz = 24.4, cy = heightAt(cx, cz), ride = new THREE.Group(), c = new Builder().at(), d = new Builder().at(); this.occupied.push([cx, cz, 3.7]);
    this.solid.at(cx, cy - 0.1, cz).add(GEO.cyl, 0xffffff, [0, 0.2, 0], [0, 0, 0], [3.1, 0.35, 3.1]);
    c.add(GEO.cyl, 0xc8433f, [0, 0.4, 0], [0, 0, 0], [2.9, 0.12, 2.9]).add(GEO.cyl, 0xffc94d, [0, 1.9, 0], [0, 0, 0], [0.4, 3, 0.4]).add(GEO.ball, 0xffc94d, [0, 5, 0], [0, 0, 0], 0.24);
    const wedge = new THREE.ConeGeometry(3.1, 1.5, 3, 1, false, 0, Math.PI / 6), band = new THREE.CylinderGeometry(3.12, 3.12, 0.42, 3, 1, true, 0, Math.PI / 6);
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; c.add(wedge, i % 2 ? 0xffffff : 0xd8243a, [0, 4.05, 0], [0, t, 0]).add(band, i % 2 ? 0xd8243a : 0xffffff, [0, 3.2, 0], [0, t, 0]); d.add(GEO.ballLow, cols[i % 5], [Math.sin(t) * 3.18, 3, Math.cos(t) * 3.18], [0, 0, 0], 0.12); }
    put(c, lit, ride); put(d, glow, ride); ride.position.set(cx, cy, cz); this.scene.add(ride);
    const mounts = Array.from({ length: 6 }, (_, i) => {
      const g = new THREE.Group(), q = new Builder().at(), fur = i % 2 ? 0xa96f45 : 0xf4ead8; g.rotation.y = i / 6 * Math.PI * 2; ride.add(g);   // Blick in Fahrtrichtung
      q.add(GEO.cyl, 0xffc94d, [0, 0.4, 0], [0, 0, 0], [0.05, 2.7, 0.05]).add(GEO.ball, fur, [0, 0, 0], [0, 0, 0], [0.56, 0.27, 0.24]).add(GEO.cyl, fur, [0.45, 0.32, 0], [0, 0, -0.5], [0.1, 0.55, 0.1]).add(GEO.ball, fur, [0.68, 0.6, 0], [0, 0, -0.3], [0.24, 0.14, 0.13]).add(GEO.ball, 0xff2f3f, [0.9, 0.55, 0], [0, 0, 0], 0.07).add(GEO.box, cols[i], [0, 0.23, 0], [0, 0, 0], [0.42, 0.12, 0.42]);
      for (const k of [-1, 1]) q.add(GEO.cyl, fur, [0.35, -0.38, k * 0.12], [0, 0, 0.5], [0.05, 0.5, 0.05]).add(GEO.cyl, fur, [-0.35, -0.38, k * 0.12], [0, 0, -0.5], [0.05, 0.5, 0.05]).add(GEO.cyl, 0x6b4634, [0.55, 0.9, k * 0.12], [k * 0.4, 0, 0.2], [0.03, 0.4, 0.03]);
      const m = put(q, lit, g); m.position.set(0, 1.35, 2.1); return m;
    });
    this.updaters.push(() => { ride.rotation.y = this.time * 0.5; mounts.forEach((m, i) => { m.position.y = 1.35 + Math.sin(this.time * 2 + i * 2.1) * 0.22; }); });

    // Buden, Häuser und Deko
    this.stall(38.6, 30.6, 0, 0x8747d6);
    this.stall(37.6, 18.6, 0.15, 0xe0263c); this.stall(32.6, 17.8, 0.3, 0x159a5f); this.stall(46.6, 28.4, 0.15, 0xffb52e); this.stall(51.4, 27.2, -0.25, 0x2a7be0);
    this.house(53.8, 16.8, -0.25, 1, 0xb79be0, 0x2f6f8f); this.house(47.2, 16.4, 0.12, 0.95, 0xe8b25a, 0x9c2f3d); this.house(30, 25.4, 0.35, 0.95, 0xd9655b, 0x1f7a5a);
    this.candyCane(39.6, 15.2, 1.05, 0); this.candyCane(44.8, 15.2, 1.05, Math.PI);
    this.snowman(46, 24.8, 0.95, 0.2, 0xe0263c); this.snowman(39.6, 22, 1, 0.5, 0x159a5f); this.snowman(60.6, 25.6, 0.95, -0.5, 0x2a7be0);
    [[54.6, 24.8, 0.8, 0xe0263c, 0xffd23f], [55.2, 23.8, 0.6, 0x2a7be0, 0xffffff], [40.2, 27.4, 0.8, 0x159a5f, 0xffffff], [39.6, 28.4, 0.6, 0xff7ad9, 0xffd23f]].forEach(g => this.gift(...g));
    for (const [lx, lz] of [[60.8, 15.6], [60.2, 21], [55.4, 20.6], [49.6, 30], [45.6, 19.2], [40, 19.6], [45.2, 27.2], [35.8, 29.6], [31.6, 28], [24, 26.4]]) this.lamp(lx, lz);
  }

  landmarks() {
    // Iglu am See
    let x = 15.6, z = -6.6, b = this.solid.at(x, heightAt(x, z) - 0.15, z, -0.5);
    b.add(GEO.dome, 0xeaf4ff, [0, 0, 0], [0, 0, 0], [2, 1.8, 2]).add(GEO.dome, 0xd8eaff, [0, 0, 1.7], [0, 0, 0], [0.95, 1.05, 1]).add(GEO.cyl, 0x26335e, [0, 0.35, 2.6], [Math.PI / 2, 0, 0], [0.55, 0.2, 0.62]);
    for (const h of [0.45, 0.95, 1.4]) b.add(GEO.ring, 0xbcd6f5, [0, h, 0], [Math.PI / 2, 0, 0], [2 * Math.sqrt(1 - (h / 1.8) ** 2) - 0.02, 2 * Math.sqrt(1 - (h / 1.8) ** 2) - 0.02, 0.2]);
    this.occupied.push([x, z, 3.4]);

    for (const id of Object.keys(BOARD.caves)) this.caveMouth(BOARD.nodes[id]);
    this.stall(13.5, -15, 0, 0xffb52e); this.shopSign(13.5, -15);

    // Eiskristalle am Bergpass
    const r = this.rand;
    for (const [cx, cz] of [[-25.5, -12.5], [-18.4, -12.6], [-13.5, -14.4], [-8.4, -14.6], [-19.8, -18.6], [-3.4, -19.6], [-24.4, -16.4]]) {
      for (let i = 0; i < 5; i++) {
        const px = cx + (r() - 0.5) * 1.7, pz = cz + (r() - 0.5) * 1.7, s = 0.5 + r() * 0.8;
        this.solid.at(px, heightAt(px, pz), pz, r() * 6).add(GEO.crystal, [0x7fd6ff, 0xa9e6ff, 0x8fb4ff][i % 3], [0, s * 0.8, 0], [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7], [s * 0.42, s * 1.5, s * 0.42]);
      }
      this.glows.push([new THREE.Vector3(cx, heightAt(cx, cz) + 0.9, cz), 0x59b8ff, 4]); this.occupied.push([cx, cz, 1.6]);
    }

    this.candyCane(-6.4, 14.4, 1.15, 0); this.candyCane(-1.6, 14.4, 1.15, Math.PI);
    this.bulbs(this.solid.at(-4, heightAt(-4, 14.4), 14.4), [-1.2, 3.1, 0], [1.2, 3.1, 0], 9, 0.45);
    this.snowman(0.6, 12.6, 1.05, 0.1, 0xe0263c); this.snowman(-24, 15.2, 0.9, 0.9, 0x159a5f); this.snowman(16, 10, 1, 0.2, 0x8747d6); this.snowman(-1.2, -7.6, 0.85, 0.4, 0x2a7be0);
    for (const [lx, lz] of [[-11.5, 14.2], [-20.6, 12.2], [-23.3, 4.8], [-20, -5.2], [-11.2, -7.4], [2.2, -8.7], [16, -9], [23.6, -3.6], [23, 8], [11.4, 12.7], [2.2, 14.4], [-14.2, 7], [-6.8, -2.6]]) this.lamp(lx, lz);
  }

  forest() {
    this.occupied.push([-4, 11.5, 3.4, 1], [-4, 31, 7, 1], [-4, 22, 5.5, 1], [-9, 23, 3, 1], [1, 23, 3, 1]);   // freie Sicht am Start
    const r = this.rand; let placed = 0;
    for (let i = 0; i < 9000 && placed < 340; i++) {
      const x = lerp(-35, 72, r()), z = lerp(-27, 41, r());
      const h = heightAt(x, z);
      if (h < 0.55 || h > 6.5 || inLake(x, z, 1.2) || pathDistance(x, z) < 2.7) continue;
      // Vor Feldern (Blickrichtung der Kamera) nur mit mehr Abstand
      if (pathDistance(x, z - 2.4) < 2.1 || pathDistance(x, z - 3.8) < 1.7) continue;
      if (this.occupied.some(([ox, oz, or]) => Math.hypot(x - ox, z - oz) < or + 0.9)) continue;
      const s = 0.8 + r() * 0.65;
      this.tree(x, z, s, placed); this.occupied.push([x, z, s * 0.75]); placed++;
    }
  }

  finishStatic() {
    if (HIGH) this.contactShade();
    for (const m of this.solid.meshes(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }))) { m.castShadow = m.receiveShadow = true; this.scene.add(m); }
    this.scene.add(this.bright.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
    this.solid = this.bright = null;

    // Lichtscheine als ein Punktsystem
    const pos = [], col = [], size = [], c = new THREE.Color();
    for (const [p, color, s] of this.glows) { c.set(color); pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); size.push(s); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
    this.glowU = { t: { value: 0 }, k: { value: 1 } };
    this.scene.add(new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.glowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 tint; attribute float size; uniform float t,k; varying vec3 c;
        void main(){ float f=.8+.2*sin(t*3.+position.x*9.+position.z*7.); c=tint*f; vec4 m=modelViewMatrix*vec4(position,1.);
          gl_PointSize=size*k/-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2); gl_FragColor=vec4(c*a*.75,a); }'
    })));
    this.updaters.push(() => { this.glowU.t.value = this.time; });

    // Schornsteinrauch
    const tex = canvasTexture(64, (q, S) => { const f = q.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(255,255,255,.7)'); f.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = f; q.fillRect(0, 0, S, S); });
    for (const [p, s] of this.chimneys) for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); this.scene.add(sp);
      this.updaters.push(() => { const t = (this.time * 0.22 + i / 3 + p.x) % 1, u = t < 0 ? t + 1 : t; sp.position.set(p.x + u * 1.1, p.y + u * 2.8, p.z); sp.scale.setScalar((0.5 + u * 1.5) * s); sp.material.opacity = 0.5 * Math.sin(u * Math.PI); });
    }
  }

  snow() {
    const n = HIGH ? 3200 : 1500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = this.rand();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowU = { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 1 }, gx: { value: 0 }, g: { value: 0 } }; this.wind = 0;
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.snowU, transparent: true, depthWrite: false,
      vertexShader: `uniform float t,k,gx,g; uniform vec3 c; varying float a;
        void main(){ vec3 b=vec3(56.,30.,56.); vec3 q=position*b;
          q.y-=t*(1.2+position.x*1.3); q.x+=sin(t*.6+position.z*30.)*1.2+t*.5+gx*(.6+position.y*.8); q.z+=cos(t*.5+position.x*30.);
          q=mod(q-c,b)+c-b*.5; vec4 m=modelViewMatrix*vec4(q,1.);
          a=smoothstep(3.,8.,-m.z)*.85; gl_PointSize=(.09+position.y*.1)*(1.+g*1.6)*k/-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(1.,1.,1.,a*smoothstep(.5,.2,d)); }'
    }));
    m.frustumCulled = false; this.scene.add(m);
  }

  sleigh() {
    // Rundflug auf fester Route: vor den Bergen entlang und außen über das Meer
    const m = makeSleigh(true); m.scale.setScalar(1.05); this.scene.add(m); this.santa = m;
    const route = new THREE.CatmullRomCurve3([[-36, 15, 8], [-29, 15, -7], [-8, 17, -10], [20, 16, -8], [44, 17, -9], [66, 16, 0], [57, 15, 20], [32, 14, 29], [6, 14, 37], [-23, 14, 24]].map(p => new THREE.Vector3(...p)), true);
    route.arcLengthDivisions = 400; const pos = new THREE.Vector3(), dir = new THREE.Vector3(), later = new THREE.Vector3();
    this.updaters.push(() => {
      const u = (this.time / 52) % 1; route.getPointAt(u, pos); route.getTangentAt(u, dir); route.getTangentAt((u + 0.02) % 1, later);
      pos.y += Math.sin(this.time * 1.4) * 0.5; m.position.copy(pos);
      m.lookAt(pos.x + dir.x, pos.y + dir.y + Math.cos(this.time * 1.4) * 0.1, pos.z + dir.z);   // Rentiere immer voran
      m.rotateZ(clamp((dir.x * later.z - dir.z * later.x) * 2.2, -0.45, 0.45));                    // in die Kurve legen
      m.visible = !this.santaAway && pos.distanceTo(this.camera.position) > 13;
    });
  }
  skaters() {
    // Pinguine auf dem See, abseits des Weges
    [[11.4, 1.6, 1.9, 0.7, 0], [11, -2.4, 1.2, -0.9, 2], [2.2, -0.6, 1, 0.8, 4]].forEach(([x, z, rad, sp, off]) => {
      const p = makeCharacter('pinguin', 0x4aa8ff); p.scale.setScalar(0.55); this.scene.add(p);
      this.updaters.push(() => {
        const a = this.time * sp + off; p.position.set(x + Math.cos(a) * rad, LAKE.y, z + Math.sin(a) * rad);
        p.rotation.set(0, Math.atan2(-Math.sin(a) * sp, Math.cos(a) * sp), -Math.sign(sp) * 0.2);
      });
    });
  }

  star() {
    this.stars = [0, 1, 2].map(i => {
      const g = new THREE.Group(), s = g.star = starMesh(0.95); s.position.y = 3.1; g.add(s);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.13, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffc62e })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 9, 24, 1, true), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(1.,.72,.2,pow(1.-y,1.6)*.2); }'
      })); beam.position.y = 4.6; g.add(beam);
      this.scene.add(g);
      this.updaters.push(() => { s.rotation.y = this.time * 1.8 + i; s.position.y = 3.1 + Math.sin(this.time * 2.2 + i) * 0.18; });
      return g;
    });
  }
  placeStar(i, id) { const n = BOARD.nodes[id]; this.stars[i].position.set(n.x, n.top - 0.2, n.z); this.stars[i].scale.setScalar(1); }

  // Pulsierende Warnringe auf Feldern
  mark(ids) {
    this.unmark(); const g = this.markers = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xff2d3f });
    for (const id of ids) { const n = BOARD.nodes[id], r = new THREE.Mesh(this.markGeo ||= new THREE.TorusGeometry(1.55, 0.17, 8, 36).rotateX(Math.PI / 2), mat); r.position.set(n.x, n.top + 0.12, n.z); g.add(r); }
    this.scene.add(g);
  }
  unmark() { if (this.markers) { this.scene.remove(this.markers); this.markers = null; } }

  // Schatten: nah und scharf am Geschehen oder grob für die ganze Insel
  shadowArea(x, z, r) {
    const s = this.sun, c = s.shadow.camera; x = Math.round(x / 3) * 3; z = Math.round(z / 3) * 3; const p = new THREE.Vector3(x, 0, z), off = new THREE.Vector3(-51, 63, 45);
    s.target.position.copy(p); s.position.copy(p).add(off);
    if (c.right !== r) { Object.assign(c, { left: -r, right: r, top: r * 0.9, bottom: -r * 0.9, near: 5, far: 220 }); c.updateProjectionMatrix(); }
  }
  // Eine neue Größe leert das Bild. Darum erst direkt vor dem nächsten Zeichnen ändern, sonst blitzt es einmal auf
  resize() { this.newSize = true; }
  fit() {
    this.newSize = false; const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const k = h * this.ratio / (2 * Math.tan(this.camera.fov * Math.PI / 360));
    this.glowU.k.value = this.glowK = k; this.snowU.k.value = k;
    if (this.post) this.post.size(this.renderer.domElement.width, this.renderer.domElement.height);
  }

  render(dt, focus) {
    this.time += dt;
    for (const f of this.updaters) f();
    if (this.markers) this.markers.children.forEach(r => r.scale.setScalar(1 + Math.sin(this.time * 9) * 0.1));
    if (Math.abs(this.night - this.nightK) > 0.001) {   // Nacht im Finale
      const k = this.nightK += (this.night - this.nightK) * Math.min(1, dt * 1.3), mix = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
      this.skyN.value = k; this.hemi.intensity = this.hemi0 * (1 - 0.42 * k); this.sun.intensity = this.sun0 * (1 - 0.6 * k); this.sun.color.copy(mix(0xffd3a1, 0x9db6ff)); this.scene.fog.color.copy(mix(0x7d86c4, 0x222a63)); this.glowU.k.value = this.glowK * (1 + 0.4 * k);
    }
    const u = this.snowU; u.g.value += (this.wind - u.g.value) * Math.min(1, dt * 2.5); u.gx.value += dt * u.g.value * 30;
    this.snowU.t.value = this.time; this.snowU.c.value.copy(focus);
    GFX.time.value = this.time;

    if (this.newSize) this.fit();
    if (this.shown !== this.alt) { this.shown = this.alt; this.acc = 0; this.frames = -60; }   // Ruckler beim Aufbau einer Bühne nicht werten
    const { scene, camera } = this.alt || this;   // alt = Bühne eines Minispiels
    if (this.post) this.post.render(scene, camera); else this.renderer.render(scene, camera);
    if (HIGH) { this.count = (this.count || 0) + 1; if (this.count === 30) GFX.started(); if (this.count < 90) return; }   // Anlaufruckeln nicht werten
    this.adapt(dt);
  }
  // Akku sparen: weniger Bildpunkte berechnen, Schrift und Knöpfe bleiben scharf
  setEco(on) { this.ratio = Math.min(window.devicePixelRatio || 1, on ? 1.3 : 2); this.acc = this.frames = 0; this.resize(); }
  // Schwächere Geräte: Auflösung senken, wenn es ruckelt
  adapt(dt) {
    if (this.fps < 60) { this.acc = 0; this.frames = Math.min(this.frames || 0, 0); return; }   // hier ist die niedrige Bildrate Absicht
    this.frames = (this.frames || 0) + 1; if (this.frames <= 0) return; this.acc = (this.acc || 0) + dt;
    if (this.frames < 90) return;
    const avg = this.acc / this.frames; this.acc = this.frames = 0;
    if (avg > 0.026 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio * 0.8); this.resize(); }
  }
}
