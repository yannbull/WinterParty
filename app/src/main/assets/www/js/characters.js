// Spielfiguren und Würfel. Figuren schauen nach +z, Füße bei y = 0.
'use strict';

const CHARACTERS = [
  { id: 'schneemann', name: 'Flocke', color: '#e0263c', kind: 'Schneemann' },
  { id: 'pinguin', name: 'Pingo', color: '#2a7be0', kind: 'Pinguin' },
  { id: 'rentier', name: 'Rudi', color: '#159a5f', kind: 'Rentier' },
  { id: 'lebkuchen', name: 'Zimt', color: '#e08a00', kind: 'Lebkuchen' },
  { id: 'eisbaer', name: 'Nanuk', color: '#0b8d9c', kind: 'Eisbär' },
  { id: 'fuchs', name: 'Fips', color: '#d9468f', kind: 'Fuchs' },
  { id: 'wichtel', name: 'Wim', color: '#8747d6', kind: 'Wichtel' },
  { id: 'eule', name: 'Uhuli', color: '#8a5a2b', kind: 'Eule' }
];

// Mützen: draw(b, y, r, color) baut sie auf Kopfhöhe y mit Kopfradius r
const HATS = {
  zipfel: { name: 'Zipfelmütze', draw: (b, y, r, c) => b.add(GEO.cone, c, [0, y + 0.3, -0.03], [-0.22, 0, 0.12], [r, 0.7, r]).add(GEO.ring, 0xffffff, [0, y, 0], [Math.PI / 2, 0, 0], [r, r, 0.62]).add(GEO.ball, 0xfdfeff, [-0.05, y + 0.66, -0.12], [0, 0, 0], 0.12) },
  bommel: { name: 'Bommelmütze', draw: (b, y, r, c) => b.add(GEO.dome, c, [0, y - 0.02, 0], [0, 0, 0], [r * 1.1, 0.42, r * 1.1]).add(GEO.ring, 0xffffff, [0, y, 0], [Math.PI / 2, 0, 0], [r * 1.06, r * 1.06, 0.7]).add(GEO.ball, 0xfdfeff, [0, y + 0.5, 0], [0, 0, 0], 0.16) },
  zylinder: { name: 'Zylinder', draw: (b, y, r, c) => b.add(GEO.cyl, 0x272b4a, [0, y, 0], [0, 0, 0], [r * 1.5, 0.06, r * 1.5]).add(GEO.cyl, 0x272b4a, [0, y + 0.32, 0], [0, 0, 0], [r * 0.95, 0.62, r * 0.95]).add(GEO.cyl, c, [0, y + 0.1, 0], [0, 0, 0], [r, 0.15, r]) },
  krone: { name: 'Krone', draw: (b, y, r, c) => { b.add(GEO.cyl, 0xffc62e, [0, y + 0.07, 0], [0, 0, 0], [r, 0.24, r]); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.sin(a) * r * 0.86, z = Math.cos(a) * r * 0.86; b.add(GEO.cone, 0xffc62e, [x, y + 0.32, z], [0, 0, 0], [0.09, 0.3, 0.09]).add(GEO.ball, i % 2 ? 0xffffff : c, [x, y + 0.49, z], [0, 0, 0], 0.055); } } },
  party: { name: 'Partyhut', draw: (b, y, r, c) => { b.add(GEO.cone, c, [0, y + 0.42, 0], [0, 0, 0], [r * 0.85, 0.95, r * 0.85]).add(GEO.ball, 0xffd23f, [0, y + 0.92, 0], [0, 0, 0], 0.13); for (let i = 0; i < 9; i++) { const h = 0.1 + i % 3 * 0.24, a = i * 2.4, q = r * 0.85 * (1 - (h + 0.055) / 0.95) + 0.005; b.add(GEO.ball, [0xffffff, 0xffd23f, 0x4aa8ff][i % 3], [Math.sin(a) * q, y + h, Math.cos(a) * q], [0, 0, 0], 0.055); } } },
  wikinger: { name: 'Wikinger', draw: (b, y, r) => { b.add(GEO.dome, 0x9aa7c4, [0, y - 0.03, 0], [0, 0, 0], [r * 1.12, 0.4, r * 1.12]).add(GEO.ring, 0xffc62e, [0, y, 0], [Math.PI / 2, 0, 0], [r * 1.08, r * 1.08, 0.5]); for (const k of [-1, 1]) b.add(GEO.cone, 0xfff1d6, [k * (r * 1.15 + 0.14), y + 0.16, 0], [0, 0, k * -1], [0.1, 0.34, 0.1]).add(GEO.cone, 0xfff1d6, [k * (r * 1.15 + 0.3), y + 0.36, 0], [0, 0, k * -0.2], [0.075, 0.32, 0.075]); } },
  ohren: { name: 'Ohrenwärmer', draw: (b, y, r, c) => { b.add(GEO.hook, 0xffffff, [0, y - 0.3, 0], [0, 0, 0], [0.47, 0.45, 0.22]); for (const k of [-1, 1]) b.add(GEO.ball, c, [k * 0.47, y - 0.3, 0], [0, 0, 0], [0.13, 0.2, 0.2]); } },
  keine: { name: 'Ohne', draw: () => {} }
};
const defaultHat = char => (CHARACTERS[char].id === 'rentier' ? 'keine' : 'zipfel');

function makeCharacter(id, color, hat = defaultHat(CHARACTERS.findIndex(c => c.id === id))) {
  const b = new Builder();
  const B = GEO.ball, dark = 0x20233c, white = 0xffffff;
  const eyes = (y, z, gap, s = 0.075) => { for (const k of [-1, 1]) b.add(B, dark, [k * gap, y, z], [0, 0, 0], [s, s * 1.35, s * 0.6]).add(B, white, [k * gap + 0.025, y + 0.035, z + s * 0.5], [0, 0, 0], s * 0.34); };
  const scarf = (y, r) => b.add(GEO.ring, color, [0, y, 0], [Math.PI / 2, 0, 0], [r, r, 0.75]).add(GEO.box, color, [r * 0.55, y - 0.25, r * 0.95], [0.15, 0, -0.15], [0.2, 0.5, 0.09]);
  const cap = (y, r) => HATS[hat].draw(b, y, r, color);

  if (id === 'schneemann') {
    b.add(B, white, [0, 0.5, 0], [0, 0, 0], [0.6, 0.55, 0.6]).add(B, white, [0, 1.35, 0], [0, 0, 0], 0.47);
    b.add(GEO.cone, 0xff8a2b, [0, 1.33, 0.62], [Math.PI / 2, 0, 0], [0.09, 0.42, 0.09]);
    eyes(1.47, 0.42, 0.17); scarf(0.97, 0.42); cap(1.68, 0.37);
    for (const y of [0.42, 0.68]) b.add(B, dark, [0, y, 0.58], [0, 0, 0], 0.055);
    for (const k of [-1, 1]) b.add(GEO.cyl, 0x6b4634, [k * 0.7, 0.85, 0], [0, 0, k * -1], [0.04, 0.6, 0.04]).add(B, color, [k * 0.95, 1.02, 0], [0, 0, 0], 0.13);
  }
  if (id === 'pinguin') {
    b.add(B, 0x2b3566, [0, 0.8, 0], [0, 0, 0], [0.55, 0.78, 0.5]).add(B, 0xfdfeff, [0, 0.72, 0.13], [0, 0, 0], [0.42, 0.62, 0.42]);
    b.add(B, 0x2b3566, [0, 1.42, 0], [0, 0, 0], 0.43);
    for (const k of [-1, 1]) b.add(B, white, [k * 0.15, 1.43, 0.17], [0, 0, 0], [0.2, 0.24, 0.27])
      .add(B, 0x2b3566, [k * 0.58, 0.85, 0], [0, 0, k * 0.45], [0.11, 0.42, 0.22]).add(B, 0xff9a2b, [k * 0.23, 0.07, 0.17], [0, 0, 0], [0.2, 0.09, 0.3]);
    b.add(GEO.cone, 0xff9a2b, [0, 1.34, 0.52], [Math.PI / 2, 0, 0], [0.13, 0.3, 0.09]);
    eyes(1.49, 0.42, 0.15); scarf(1.08, 0.42); cap(1.72, 0.34);
  }
  if (id === 'rentier') {
    const fur = 0xa96f45, light = 0xe9cba4;
    b.add(B, fur, [0, 0.72, 0], [0, 0, 0], [0.48, 0.55, 0.45]).add(B, light, [0, 0.66, 0.16], [0, 0, 0], [0.33, 0.4, 0.34]);
    b.add(B, fur, [0, 1.42, 0.02], [0, 0, 0], [0.42, 0.44, 0.4]).add(B, light, [0, 1.27, 0.3], [0, 0, 0], [0.27, 0.21, 0.25]).add(B, 0xff2f3f, [0, 1.36, 0.55], [0, 0, 0], 0.125);
    eyes(1.52, 0.37, 0.17); scarf(1.02, 0.38); cap(1.76, 0.29);
    for (const k of [-1, 1]) {
      b.add(B, fur, [k * 0.46, 1.58, -0.03], [0, 0, k * -1], [0.1, 0.22, 0.07]).add(B, fur, [k * 0.48, 0.8, 0.1], [0, 0, k * 0.4], [0.12, 0.32, 0.13]);
      b.add(GEO.cyl, 0x5b3a28, [k * 0.22, 0.13, 0.05], [0, 0, 0], [0.15, 0.26, 0.17]);
      b.add(GEO.cyl, 0x6b4634, [k * 0.28, 1.98, 0], [0, 0, k * -0.35], [0.045, 0.55, 0.045]).add(GEO.cyl, 0x6b4634, [k * 0.47, 2.08, 0], [0, 0, k * -1.05], [0.038, 0.34, 0.038]).add(GEO.cyl, 0x6b4634, [k * 0.28, 2.24, 0], [0, 0, k * 0.4], [0.038, 0.3, 0.038]);
    }
  }
  if (id === 'lebkuchen') {
    const dough = 0xb9713a, ice = 0xfff6e6;
    b.add(B, dough, [0, 0.8, 0], [0, 0, 0], [0.45, 0.5, 0.26]).add(B, dough, [0, 1.5, 0], [0, 0, 0], [0.47, 0.45, 0.28]);
    for (const k of [-1, 1]) b.add(B, dough, [k * 0.52, 0.98, 0], [0, 0, k * -1], [0.17, 0.4, 0.2]).add(B, dough, [k * 0.24, 0.32, 0], [0, 0, k * 0.2], [0.21, 0.36, 0.23])
      .add(GEO.cyl, ice, [k * 0.7, 1.09, 0], [0, 0, k * -1], [0.17, 0.05, 0.21]).add(GEO.cyl, ice, [k * 0.27, 0.2, 0], [0, 0, 0], [0.21, 0.05, 0.24])
      .add(B, 0xff8fa3, [k * 0.27, 1.4, 0.23], [0, 0, 0], [0.08, 0.06, 0.05]);
    eyes(1.57, 0.27, 0.15); b.add(new THREE.TorusGeometry(0.16, 0.03, 6, 12, Math.PI), ice, [0, 1.42, 0.27], [0.15, 0, Math.PI]);
    [0xe0263c, 0x3ddc84].forEach((c, i) => b.add(B, c, [0, 0.95 - i * 0.25, 0.26], [0, 0, 0], 0.075));
    b.add(GEO.ring, color, [0, 1.13, 0], [Math.PI / 2, 0, 0], [0.33, 0.24, 0.6]); cap(1.86, 0.3);
  }
  if (id === 'eisbaer') {
    const fur = 0xf1f5ff, soft = 0xdfe8fb;
    b.add(B, fur, [0, 0.74, 0], [0, 0, 0], [0.56, 0.6, 0.5]).add(B, 0xfdfeff, [0, 0.7, 0.17], [0, 0, 0], [0.38, 0.44, 0.37]).add(B, fur, [0, 1.43, 0], [0, 0, 0], [0.47, 0.42, 0.42]);
    b.add(B, soft, [0, 1.31, 0.34], [0, 0, 0], [0.24, 0.17, 0.2]).add(B, dark, [0, 1.38, 0.53], [0, 0, 0], [0.09, 0.06, 0.06]);
    for (const k of [-1, 1]) b.add(B, fur, [k * 0.37, 1.76, -0.02], [0, 0, 0], [0.14, 0.14, 0.09]).add(B, 0xf3b7c0, [k * 0.37, 1.76, 0.05], [0, 0, 0], [0.08, 0.08, 0.05])
      .add(B, fur, [k * 0.55, 0.84, 0.08], [0, 0, k * 0.5], [0.15, 0.36, 0.17]).add(B, soft, [k * 0.26, 0.13, 0.12], [0, 0, 0], [0.2, 0.15, 0.27]);
    eyes(1.53, 0.38, 0.18); scarf(1.06, 0.42); cap(1.77, 0.3);
  }
  if (id === 'fuchs') {
    const fur = 0xe8762c, cream = 0xfff1df;
    b.add(B, fur, [0, 0.7, 0], [0, 0, 0], [0.45, 0.54, 0.42]).add(B, cream, [0, 0.68, 0.15], [0, 0, 0], [0.29, 0.4, 0.32]).add(B, fur, [0, 1.38, 0], [0, 0, 0], [0.46, 0.4, 0.4]);
    b.add(B, cream, [0, 1.24, 0.24], [0, 0, 0], [0.34, 0.2, 0.22]).add(GEO.cone, cream, [0, 1.26, 0.5], [Math.PI / 2, 0, 0], [0.14, 0.34, 0.12]).add(B, dark, [0, 1.28, 0.67], [0, 0, 0], 0.065);
    b.add(B, fur, [0.42, 0.5, -0.5], [0.5, 0, -0.7], [0.2, 0.55, 0.2]).add(B, cream, [0.75, 0.84, -0.72], [0.5, 0, -0.7], [0.15, 0.24, 0.15]);
    for (const k of [-1, 1]) b.add(GEO.cone, fur, [k * 0.36, 1.84, -0.02], [0, 0, k * -0.28], [0.15, 0.44, 0.09]).add(GEO.cone, dark, [k * 0.4, 1.98, -0.02], [0, 0, k * -0.28], [0.08, 0.22, 0.06])
      .add(B, fur, [k * 0.45, 0.82, 0.08], [0, 0, k * 0.45], [0.11, 0.32, 0.12]).add(B, 0x4a2c1c, [k * 0.2, 0.1, 0.08], [0, 0, 0], [0.15, 0.11, 0.21]);
    eyes(1.47, 0.36, 0.18); scarf(1, 0.38); cap(1.72, 0.27);
  }
  if (id === 'wichtel') {
    const skin = 0xffd3b0;
    b.add(GEO.cone, color, [0, 0.78, 0], [0, 0, 0], [0.56, 1.25, 0.5]).add(GEO.ring, 0x3b2a22, [0, 0.55, 0], [Math.PI / 2, 0, 0], [0.42, 0.39, 0.5]).add(GEO.box, 0xffc62e, [0, 0.55, 0.43], [0, 0, 0], [0.2, 0.17, 0.07]);
    b.add(B, skin, [0, 1.38, 0], [0, 0, 0], [0.42, 0.4, 0.38]).add(B, 0xfdfeff, [0, 1.14, 0.2], [0, 0, 0], [0.35, 0.3, 0.24]).add(B, 0xfdfeff, [0, 0.93, 0.27], [0, 0, 0], [0.2, 0.24, 0.16]).add(B, 0xff9f8a, [0, 1.36, 0.4], [0, 0, 0], 0.1);
    for (const k of [-1, 1]) b.add(B, 0xfdfeff, [k * 0.13, 1.24, 0.38], [0, 0, k * -0.3], [0.14, 0.06, 0.07]).add(GEO.cone, skin, [k * 0.5, 1.45, 0], [0, 0, k * -1.2], [0.1, 0.3, 0.06])
      .add(B, color, [k * 0.45, 0.85, 0.06], [0, 0, k * 0.55], [0.12, 0.32, 0.13]).add(B, white, [k * 0.6, 0.6, 0.1], [0, 0, 0], 0.11).add(B, 0x3b2a22, [k * 0.21, 0.11, 0.12], [0, 0, 0], [0.16, 0.13, 0.27]);
    eyes(1.5, 0.34, 0.15); cap(1.65, 0.36);
  }
  if (id === 'eule') {
    const fur = 0x9a7350, light = 0xf0dcbc;
    b.add(B, fur, [0, 0.92, 0], [0, 0, 0], [0.56, 0.84, 0.48]).add(B, light, [0, 0.66, 0.17], [0, 0, 0], [0.38, 0.48, 0.35]);
    for (const y of [0.52, 0.72]) for (const k of [-1, 0, 1]) b.add(GEO.cone, 0xc79a6a, [k * 0.17 + (y > 0.6 ? 0.08 : 0), y, 0.5 - Math.abs(k) * 0.05], [Math.PI, 0, 0], [0.07, 0.1, 0.04]);
    for (const k of [-1, 1]) b.add(B, white, [k * 0.21, 1.4, 0.28], [0, k * 0.25, 0], [0.24, 0.25, 0.14]).add(B, 0xffb52e, [k * 0.2, 1.4, 0.38], [0, k * 0.2, 0], [0.15, 0.16, 0.08])
      .add(GEO.cone, fur, [k * 0.34, 1.84, 0], [0, 0, k * -0.45], [0.11, 0.36, 0.09]).add(B, 0x7a5638, [k * 0.56, 0.88, -0.02], [0, 0, k * 0.2], [0.12, 0.48, 0.28]).add(B, 0xff9a2b, [k * 0.2, 0.07, 0.24], [0, 0, 0], [0.15, 0.07, 0.2]);
    b.add(GEO.cone, 0xff9a2b, [0, 1.27, 0.47], [Math.PI - 0.5, 0, 0], [0.09, 0.22, 0.08]); eyes(1.41, 0.45, 0.19, 0.085); scarf(1.06, 0.47); cap(1.74, 0.28);
  }
  const m = b.mesh(GFX.rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })));
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.body = m; return g;
}

// Würfel: Drehung, die die jeweilige Augenzahl nach +z bringt
const DICE_ROT = [null, [0, 0, 0], [0, -Math.PI / 2, 0], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0], [0, Math.PI / 2, 0], [0, Math.PI, 0]];
function makeDice() {
  const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const face = n => new THREE.MeshStandardMaterial({
    roughness: 0.4, emissive: 0x443333, map: canvasTexture(128, (g, S) => {
      g.fillStyle = '#d8203a'; g.fillRect(0, 0, S, S); const e = HIGH ? 13 : 7; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(e, e, S - 2 * e, S - 2 * e, 22); g.fill();
      g.fillStyle = '#d8203a'; for (const [x, y] of pips[n]) { g.beginPath(); g.arc(S / 2 + x * 31, S / 2 + y * 31, n === 1 ? 19 : 13, 0, 7); g.fill(); }
    })
  });
  // Reihenfolge der Seiten: +x -x +y -y +z -z
  const d = new THREE.Mesh(HIGH ? GFX.roundBox(1.15, 0.17) : new THREE.BoxGeometry(1.15, 1.15, 1.15), [2, 5, 3, 4, 1, 6].map(face));
  d.visible = false; return d;
}
