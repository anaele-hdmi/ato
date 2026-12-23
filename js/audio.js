// すべて WebAudio で合成する環境音（音源ファイルなし）
export class Sound {
  start() {
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), m = this.m = c.createGain(); m.gain.value = 0; const cp = c.createDynamicsCompressor(); m.connect(cp).connect(c.destination);
    const len = c.sampleRate * 6, w = this.white = c.createBuffer(1, len, c.sampleRate), b = c.createBuffer(1, len, c.sampleRate), W = w.getChannelData(0), B = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { W[i] = Math.random() * 2 - 1; l = (l + .02 * W[i]) / 1.02; B[i] = l * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; B[i] = B[i] * k + B[len - 4000 + i] * (1 - k); }
    const bed = (buf, type, f, q, rate = 1) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 6 - 4000 / c.sampleRate; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(m); s.start(); return { g:g.gain, f:F.frequency }; };
    this.roar = bed(b, 'lowpass', 260, .3); this.hiss = bed(w, 'bandpass', 1900, .5, .7); this.wind = bed(b, 'bandpass', 420, .6, .8); this.lap = bed(w, 'bandpass', 520, .9, .5); this.blow = bed(w, 'bandpass', 900, .5); this.n = this.k = this.o = 0;
  }
  burst(f, q, v, d, pan = 0) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime; s.buffer = this.white; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); p.pan.value = pan; s.connect(F).connect(g).connect(p).connect(this.m); s.start(t, Math.random() * 5, d + .02); }
  tone(f, v, d, at = 0, pan = 0, am = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); p.pan.value = pan; o.connect(g).connect(p).connect(this.m); o.start(t); o.stop(t + d + .02); }
  thud() { if (this.c) { this.burst(190, 2, .7, .12); this.burst(700, 1.4, .25, .07); } }
  crack() { if (this.c) { this.burst(1500, .8, .5, .05); this.burst(3200, 1.5, .25, .03, .2); this.burst(420, 2, .4, .1); } }
  steam() { if (this.c) { this.burst(4200, .4, .3, 3.2); this.burst(1800, .5, .2, 1.6); } }
  update(dt, { flame, night, wind, vol, pop, blow, t }) {
    const c = this.c; if (!c) return; const T = c.currentTime, set = (p, v, k = .25) => p.setTargetAtTime(v, T, k); set(this.m.gain, vol, .3); const g = .6 + .4 * Math.sin(t * .23) * Math.sin(t * .11 + 1);
    set(this.roar.g, Math.min(.5, flame * .55)); set(this.hiss.g, Math.min(.014, flame * .014)); set(this.wind.g, .16 * wind * g); set(this.wind.f, 300 + 260 * g); set(this.lap.g, .012 + .03 * Math.pow(Math.max(0, Math.sin(t * .8 + Math.sin(t * .3))), 3)); set(this.blow.g, blow * .1, .08);
    if (flame > .04) { this.n -= dt; if (this.n < 0) { this.n = .03 + Math.random() * Math.random() * .55 / (.5 + flame); this.burst(1200 + Math.random() * 4200, 1.5 + Math.random() * 4, .03 + Math.random() * Math.random() * .22, .008 + Math.random() * .03, (Math.random() - .5) * .5); } } if (pop) this.burst(900 + Math.random() * 900, 1.2, pop * .5, .06);
    this.k -= dt; if (night > .4 && this.k < 0) { this.k = .9 + Math.random() * 1.6; const p = Math.random() * 1.6 - .8, f = 3900 + Math.random() * 500, n = 4 + Math.random() * 9 | 0; for (let i = 0; i < n; i++) this.tone(f, .006 * night, .045, i * .062, p); }
    this.o -= dt; if (this.o < 0) { this.o = 25 + Math.random() * 60; if (night > .8) for (const [a, d] of [[0, .28], [.55, .18], [.78, .45]]) this.tone(370, .022, d, a, -.6); else if (night < .5) for (let i = 0; i < 5; i++) this.tone(2300 + Math.random() * 1500, .011, .09, i * .13, .5); }
  }
}
