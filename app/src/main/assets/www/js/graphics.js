// Grafikstufe. "normal" lässt alles, wie es ist. "hoch" ist für starke Tablets: feinere Formen,
// Schnee mit Struktur und Glitzern, bewegtes Wasser, Spiegelungen, schärfere Schatten und Leuchten.
// Die Stufe gilt ab dem Laden der Seite und hat keinen Einfluss auf den Spielstand (WLAN darf mischen).
'use strict';

const GFX_PREFS = 'winterparty.prefs.v1', GFX_TEST = 'winterparty.gfxtest';
const GFX = {
  time: { value: 0 }, env: null,
  // Blieb der letzte Start hängen, geht es sicher mit "normal" weiter. Die frühere Stufe "ultra" gilt als "hoch"
  level: (() => {
    try {
      const p = JSON.parse(localStorage.getItem(GFX_PREFS)) || {}; if (p.gfx !== 'hoch' && p.gfx !== 'ultra') return 'normal';
      if (localStorage.getItem(GFX_TEST)) { localStorage.removeItem(GFX_TEST); localStorage.setItem(GFX_PREFS, JSON.stringify({ ...p, gfx: 'normal' })); return 'normal'; }
      localStorage.setItem(GFX_TEST, '1'); return 'hoch';
    } catch { return 'normal'; }
  })(),
  started() { try { localStorage.removeItem(GFX_TEST); } catch { /* egal */ } },

  // Himmel als Spiegelbild für Eis, Wasser, Münzen und Sterne
  makeEnv(renderer) {
    const s = new THREE.Scene(), gen = new THREE.PMREMGenerator(renderer);
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; void main(){ float h=p.y; vec3 c=mix(vec3(.9,.5,.4),vec3(.3,.3,.62),smoothstep(-.02,.25,h));
        c=mix(c,vec3(.1,.16,.45),smoothstep(.2,.8,h)); c=mix(vec3(.55,.6,.8),c,smoothstep(-.12,0.,h));
        c+=vec3(5.,3.4,1.8)*smoothstep(.95,.99,dot(p,normalize(vec3(-34.,42.,30.)))); gl_FragColor=vec4(c,1.); }`
    })));
    this.env = gen.fromScene(s, 0.02).texture; gen.dispose();
  },
  shiny(mat, intensity = 1) { if (HIGH) { mat.envMap = this.env; mat.envMapIntensity = intensity; } return mat; },

  // Ergänzt ein Standardmaterial um eigene Zeilen
  extend(mat, key, frag, more = { head: '', body: '', frag: '' }) {
    mat.onBeforeCompile = s => {
      s.uniforms.gt = this.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float gt; ${more.head}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; ${more.body}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform float gt;
        float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y); }
        float bumps(vec2 p){ return vn(p*1.3)*.55+vn(p*3.7+7.)*.28+vn(p*9.+3.)*.1; } ${more.frag}`);
      for (const [at, code] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(`#include <${at}>`, `#include <${at}>\n${code}`);
    };
    mat.customProgramCacheKey = () => key; return mat;
  },
  snow(mat, bump, glitter) {
    if (!HIGH) return mat;
    return this.extend(mat, `snow${bump}${glitter}`, {
      normal_fragment_maps: `{ float fd=smoothstep(75.,12.,length(vViewPosition)); vec2 q=vW.xz; float e=.06,b0=bumps(q);
        vec3 g=vec3(bumps(q+vec2(e,0.))-b0,0.,bumps(q+vec2(0.,e))-b0)/e; normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*${bump.toFixed(2)}*fd); }`,
      emissivemap_fragment: `{ float fd=smoothstep(45.,10.,length(vViewPosition)); vec2 q=vW.xz*9.,c=floor(q); float r=h21(c);
        vec2 o=fract(q)-.5-(vec2(h21(c+5.),h21(c+9.))-.5)*.6; float tw=pow(.5+.5*sin(r*400.+gt*1.1+(cameraPosition.x-cameraPosition.z)*1.7),14.);
        totalEmissiveRadiance+=vec3(1.,1.05,1.2)*step(.86,r)*smoothstep(.17,.02,length(o))*tw*fd*${glitter.toFixed(2)}; }`
    });
  },
  waves(mat) {
    if (!HIGH) return mat;
    return this.extend(mat, 'waves', {
      normal_fragment_maps: `{ float fd=smoothstep(190.,20.,length(vViewPosition)); vec2 q=vW.xz; float e=.12;
        #define WV(p) (vn((p)*.55+vec2(gt*.35,gt*.2))*.7+vn((p)*1.5-vec2(gt*.5,-gt*.3))*.3)
        float b0=WV(q); vec3 g=vec3(WV(q+vec2(e,0.))-b0,0.,WV(q+vec2(0.,e))-b0)/e; normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.42*fd); }`
    });
  },
  // Heller Rand, damit sich die Figuren vom Hintergrund abheben
  rim(mat) {
    if (!HIGH) return mat;
    return this.extend(mat, 'rim', { emissivemap_fragment: 'totalEmissiveRadiance+=vec3(.5,.62,1.)*pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.)*.55;' });
  },

  // Tanne mit gewelltem, dunkler werdendem Saum
  treeCone() {
    const g = new THREE.ConeGeometry(1, 1, 18, 2), p = g.attributes.position, shade = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = 0.5 - y, a = Math.atan2(z, x), w = 1 + Math.sin(a * 9) * 0.1 * low, r = Math.hypot(x, z);
      p.setXYZ(i, x * w, y - (r > 0.9 ? 0.05 + Math.sin(a * 9) * 0.04 : 0), z * w); shade.push(1.12 - low * 0.32);
    }
    g.computeVertexNormals(); g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1)); return g;
  },
  roundBox(size, r) {
    const g = new THREE.BoxGeometry(size, size, size, 10, 10, 10), p = g.attributes.position, n = g.attributes.normal, h = size / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.copy(v).clampScalar(-h, h); v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x, c.y, c.z);
    }
    return g;
  }
};
const HIGH = GFX.level !== 'normal';

// Leuchten um helle, farbige Stellen, etwas kräftigere Farben und abgedunkelte Ecken
class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.main = new THREE.WebGLRenderTarget(4, 4, { samples: 4, internalFormat: 'RGBA8', colorSpace: THREE.SRGBColorSpace });
    this.main.isXRRenderTarget = true;   // three.js schreibt dann fertige Bildschirmfarben hinein, genau wie ohne Nachbearbeitung
    this.steps = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }));
    const pass = this.pass = (frag, extra = {}) => new THREE.ShaderMaterial({
      uniforms: { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, ...extra,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D a,b; uniform vec2 px; ${frag}`
    });
    // Nur farbige Lichter leuchten, der weiße Schnee nicht
    this.bright = pass(`vec3 f(vec2 p){ vec3 c=texture2D(a,p).rgb; float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b)); return c*smoothstep(.93,1.,m)*smoothstep(.25,.6,(m-n)/max(m,.01)); }
      void main(){ gl_FragColor=vec4((f(v+px*vec2(-1.,-1.))+f(v+px*vec2(1.,-1.))+f(v+px*vec2(-1.,1.))+f(v+px))*.25,1.); }`);
    this.down = pass('void main(){ gl_FragColor=(texture2D(a,v)*4.+texture2D(a,v+px)+texture2D(a,v-px)+texture2D(a,v+vec2(px.x,-px.y))+texture2D(a,v+vec2(-px.x,px.y)))/8.; }');
    this.up = pass(`void main(){ vec4 s=texture2D(a,v+vec2(-2.*px.x,0.))+texture2D(a,v+vec2(2.*px.x,0.))+texture2D(a,v+vec2(0.,2.*px.y))+texture2D(a,v-vec2(0.,2.*px.y));
      s+=2.*(texture2D(a,v+px)+texture2D(a,v-px)+texture2D(a,v+vec2(px.x,-px.y))+texture2D(a,v+vec2(-px.x,px.y))); gl_FragColor=vec4(s.rgb/12.,1.); }`, { blending: THREE.AdditiveBlending });
    this.mix = pass(`void main(){ vec3 c=texture2D(a,v).rgb, g=texture2D(b,v).rgb*.27; c=1.-(1.-c)*(1.-min(g,1.));
      float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=mix(c,c*c*(3.-2.*c),.22);
      vec2 q=v-.5; c*=1.-dot(q,q)*.34; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; gl_FragColor=vec4(c,1.); }`);
  }
  size(w, h) { this.main.setSize(w, h); this.steps.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); }
  draw(mat, from, to, glow) {
    const u = mat.uniforms; u.a.value = from.texture; u.b.value = glow ? glow.texture : null; u.px.value.set(1 / from.width, 1 / from.height);
    this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam);
  }
  render(scene, camera) {
    const r = this.r, s = this.steps; r.setRenderTarget(this.main); r.render(scene, camera);
    this.draw(this.bright, this.main, s[0]); for (let i = 1; i < s.length; i++) this.draw(this.down, s[i - 1], s[i]);
    r.autoClear = false; for (let i = s.length - 1; i > 0; i--) this.draw(this.up, s[i], s[i - 1]); r.autoClear = true;
    this.draw(this.mix, this.main, null, s[0]);
  }
}
