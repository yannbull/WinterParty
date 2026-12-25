// Klänge und Musik, komplett im Code erzeugt (keine Audiodateien nötig).
'use strict';

const Sound = {
  ctx: null, on: true, timer: 0, next: 0, step: 0,
  // "Jingle Bells" (gemeinfrei): [Halbtöne über C5, Länge in Achteln]
  melody: [[4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
    [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [4, 2], [2, 2], [2, 2], [4, 2], [2, 4], [7, 4],
    [4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8],
    [5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1], [7, 2], [7, 2], [5, 2], [2, 2], [0, 8]],

  start() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      this.ctx = new A();
      this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.6 : 0; this.master.connect(this.ctx.destination);
      this.music = this.ctx.createGain(); this.music.gain.value = this.still ? 0 : 1; this.music.connect(this.master);
      this.next = this.ctx.currentTime + 0.3;
      this.timer = setInterval(() => this.schedule(), 120);
    }
    this.ctx.resume().catch(() => {});
  },
  // --- Liedausschnitte für „Guess the Song“ ---
  clipOut: null, clipAt: 0, clipLen: 0, still: false,
  // Hintergrundmusik aus und wieder an
  hush(on) { this.clipStop(); this.still = on; if (this.music) { this.music.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.04); if (!on) this.next = this.ctx.currentTime + 0.3; } },
  clipStop() { const g = this.clipOut; if (!g) return; this.clipOut = null; const t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.02); setTimeout(() => { try { g.src.stop(); } catch { /* war schon aus */ } g.disconnect(); }, 150); },
  // Wo der Ausschnitt gerade ist, -1 = es läuft keiner
  clipPos() { if (!this.clipOut) return -1; const t = this.ctx.currentTime - this.clipAt; return t < 0 ? 0 : t > this.clipLen ? -1 : t; },
  // Wie laut es gerade ist, 0 bis 1. Damit wippen die Lautsprecher
  pulse() { if (this.clipPos() < 0) return 0; const d = this.wave ||= new Float32Array(1024); this.clipOut.ear.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.min(1, Math.sqrt(s / d.length) * 3); },
  // Spielt len Sekunden aus einer geladenen Aufnahme, ab der Stelle from
  clip(buffer, len, from = 0) {
    this.clipStop(); if (!this.ctx || !buffer) return; const c = this.ctx, at = c.currentTime + 0.05, out = this.clipOut = c.createGain(), src = out.src = c.createBufferSource(); len = Math.min(len, buffer.duration - from); this.clipAt = at; this.clipLen = len;
    out.ear = c.createAnalyser(); out.ear.fftSize = 1024; src.buffer = buffer; src.connect(out.ear); out.ear.connect(out); out.connect(this.master);
    out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(buffer.vol || 1, at + 0.03); out.gain.setValueAtTime(buffer.vol || 1, at + len - 0.08); out.gain.linearRampToValueAtTime(0, at + len); src.start(at, from, len + 0.05);
  },
  setOn(on) { this.on = on; if (this.master) this.master.gain.value = on ? 0.6 : 0; },
  pause() { if (this.ctx) this.ctx.suspend().catch(() => {}); },

  tone(freq, at, len, vol, type = 'sine', out = this.master) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.05); return o;
  },
  schedule() {
    if (this.ctx.state !== 'running' || this.still) return;
    const beat = 0.17;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.4) {
      const [n, len] = this.melody[this.step % this.melody.length], f = 523.25 * 2 ** (n / 12);
      this.tone(f, this.next, 0.9, 0.055, 'sine', this.music); this.tone(f * 3, this.next, 0.35, 0.012, 'sine', this.music); this.tone(f / 2, this.next, 0.6, 0.02, 'triangle', this.music);
      this.next += len * beat; this.step++;
      if (this.step % this.melody.length === 0) this.next += 2;
    }
  },
  // Grollen und Einschläge aus gefiltertem Rauschen
  noise(at, len, vol, freq) {
    const c = this.ctx, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(this.master); s.start(at);
  },
  play(name, step = 0) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime, up = (list, gap, len, vol, type) => list.forEach((f, i) => this.tone(f, t + i * gap, len, vol, type));
    if (name === 'hop') this.tone(330, t, 0.12, 0.12, 'triangle').frequency.exponentialRampToValueAtTime(560, t + 0.1);
    if (name === 'tap') this.tone(700, t, 0.07, 0.1, 'triangle');
    if (name === 'roll') up([300, 380, 340, 420, 360], 0.07, 0.08, 0.08, 'square');
    if (name === 'dice') up([660, 880], 0.08, 0.2, 0.16, 'triangle');
    if (name === 'coin') { const k = 2 ** (Math.min(step, 9) / 12); this.tone(988 * k, t, 0.09, 0.1, 'square'); this.tone(1319 * k, t + 0.06, 0.26, 0.1, 'square'); }
    if (name === 'rumble') this.noise(t, 2.8, 0.9, 170);
    if (name === 'wind') { this.noise(t, 3.4, 0.55, 900); this.noise(t + 0.9, 2.6, 0.35, 1800); }
    if (name === 'whoosh') this.noise(t, 0.5, 0.35, 2200);
    if (name === 'bell') { const f = [523, 659, 784, 1047][step] || 523; this.tone(f, t, 0.7, 0.2, 'triangle'); this.tone(f * 2.76, t, 0.35, 0.05); }
    if (name === 'horn') for (const [at, len] of [[0, 0.35], [0.5, 0.9]]) for (const f of [233, 277, 349]) this.tone(f, t + at, len, 0.09, 'sawtooth');   // Zughorn
    if (name === 'bells') up([1568, 2093, 1568, 2093, 1568, 2093], 0.16, 0.22, 0.05, 'triangle');
    if (name === 'boom') { this.noise(t, 0.35, 0.8, 500); this.tone(120, t, 0.3, 0.3).frequency.exponentialRampToValueAtTime(45, t + 0.28); }
    if (name === 'splat') this.noise(t, 0.25, 0.5, 1400);
    if (name === 'bad') up([311, 262, 208], 0.13, 0.25, 0.16, 'sawtooth');
    if (name === 'event') up([523, 622, 740, 880], 0.08, 0.25, 0.13, 'triangle');
    if (name === 'star') up([523, 659, 784, 1047, 1319, 1568], 0.1, 0.55, 0.17, 'triangle');
    if (name === 'slide') this.tone(900, t, 0.8, 0.12, 'triangle').frequency.exponentialRampToValueAtTime(220, t + 0.8);
  }
};
