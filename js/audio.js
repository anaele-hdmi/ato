// すべて WebAudio で合成する環境音（音源ファイルなし）
export class Sound {
  start(ctx) {
    const c = this.c = ctx || new (window.AudioContext || window.webkitAudioContext)(), m = this.m = c.createGain(); m.gain.value = 0; const cp = c.createDynamicsCompressor(); m.connect(cp).connect(c.destination);
    const len = c.sampleRate * 6, w = this.white = c.createBuffer(1, len, c.sampleRate), b = c.createBuffer(1, len, c.sampleRate), W = w.getChannelData(0), B = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { W[i] = Math.random() * 2 - 1; l = (l + .02 * W[i]) / 1.02; B[i] = l * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; B[i] = B[i] * k + B[len - 4000 + i] * (1 - k); }
    const bed = (buf, type, f, q, rate = 1) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 6 - 4000 / c.sampleRate; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(m); s.start(); return { g:g.gain, f:F.frequency }; };
    this.flut = bed(b, 'bandpass', 330, .5, 1.3); this.hiss = bed(w, 'bandpass', 4300, .6, .8); this.wind = bed(b, 'bandpass', 420, .6, .8); this.lap = bed(w, 'bandpass', 520, .9, .5); this.blow = bed(w, 'bandpass', 900, .5); this.n = this.k = this.o = this.fl = this.ft = 0; this.big = 2;
  }
  burst(f, q, v, d, pan = 0, at = 0) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + at; s.buffer = this.white; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); p.pan.value = pan; s.connect(F).connect(g).connect(p).connect(this.m); s.start(t, Math.random() * 5, d + .02); }
  tone(f, v, d, at = 0, pan = 0, am = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); p.pan.value = pan; o.connect(g).connect(p).connect(this.m); o.start(t); o.stop(t + d + .02); }
  // はぜる音。小さな「チッ」が大半で、ときどき連なり、まれに「パチン」と大きく鳴る
  tick(v, at, pan) { this.burst(2200 + Math.random() * Math.random() * 6500, .7 + Math.random() * 1.6, v, .003 + Math.random() * .011, pan, at); }
  snap(v, at, pan) { this.burst(1500 + Math.random() * 1700, .8, v, .016 + Math.random() * .02, pan, at); this.burst(5200, .6, v * .7, .005, pan, at); this.burst(420 + Math.random() * 260, 1.6, v * .45, .035, pan, at); }
  crackle(dt, k) {
    this.n -= dt; while (this.n < 0) { this.n += -Math.log(1 - Math.random()) / (2.5 + 7.5 * k); const at = Math.random() * .03, pan = (Math.random() - .5) * .7, v = (.05 + .75 * Math.pow(Math.random(), 4)) * (.55 + .45 * k); this.tick(v, at, pan);
      if (Math.random() < .16) { let t = at; for (let i = 0, n = 3 + Math.random() * 8 | 0; i < n; i++) { t += .008 + Math.random() * .05; this.tick(v * (.4 + Math.random() * .9), t, pan); } } }
    this.big -= dt; if (this.big < 0) { this.big = (1.4 + Math.random() * 5) / (.4 + .6 * k); this.snap(.35 + Math.random() * .6 * k, 0, (Math.random() - .5) * .6); }
  }
  thud() { if (this.c) { this.burst(190, 2, .7, .12); this.burst(700, 1.4, .25, .07); } }
  crack() { if (this.c) { this.burst(1500, .8, .5, .05); this.burst(3200, 1.5, .25, .03, .2); this.burst(420, 2, .4, .1); } }
  steam() { if (this.c) { this.burst(4200, .4, .3, 3.2); this.burst(1800, .5, .2, 1.6); } }
  update(dt, { flame, night, wind, vol, pop, blow, t }) {
    const c = this.c; if (!c) return; const T = c.currentTime, set = (p, v, k = .25) => p.setTargetAtTime(v, T, k); set(this.m.gain, vol, .3); const g = .6 + .4 * Math.sin(t * .23) * Math.sin(t * .11 + 1);
    const k = Math.min(1, flame * 1.6);
    // 炎のはためき：低い音は鳴らし続けず、不規則に揺らす
    this.ft -= dt; if (this.ft < 0) { this.ft = .05 + Math.random() * .16; this.fl = Math.pow(Math.random(), 2.2); } set(this.flut.g, k * (.01 + .06 * this.fl), .045); set(this.hiss.g, k * (.004 + .009 * this.fl), .06); set(this.wind.g, .035 * wind * g * g, .8); set(this.wind.f, 300 + 260 * g); set(this.lap.g, .012 + .03 * Math.pow(Math.max(0, Math.sin(t * .8 + Math.sin(t * .3))), 3)); set(this.blow.g, blow * .1, .08);
    if (flame > .02) this.crackle(dt, k); if (pop) this.snap(pop * .7, 0, 0);
    this.k -= dt; if (night > .4 && this.k < 0) { this.k = .9 + Math.random() * 1.6; const p = Math.random() * 1.6 - .8, f = 3900 + Math.random() * 500, n = 4 + Math.random() * 9 | 0; for (let i = 0; i < n; i++) this.tone(f, .006 * night, .045, i * .062, p); }
    this.o -= dt; if (this.o < 0) { this.o = 25 + Math.random() * 60; if (night > .8) for (const [a, d] of [[0, .28], [.55, .18], [.78, .45]]) this.tone(370, .022, d, a, -.6); else if (night < .5) for (let i = 0; i < 5; i++) this.tone(2300 + Math.random() * 1500, .011, .09, i * .13, .5); }
  }
}
