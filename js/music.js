'use strict';
/* 背景音乐：五首曲子。乐器用物理方式算出来（拨弦、敲击、吹奏、弓弦、鼓），不用电子合成音色。
   换场景时旧曲渐弱、新曲渐强，不会突然切断。 */
const ISR = 22050;
const Synth = {
  /* 拨弦：一小段噪声在“琴弦”里来回反射并逐渐变暗 */
  pluck(out, f, T, bright, pos) {
    const P = ISR / f, N = Math.max(4, Math.floor(P - .5)), fr = P - .5 - N, C = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * T)), e = new Float32Array(N), d = new Float32Array(N), o = Math.max(1, Math.round(pos * N)); let lp = 0, mean = 0;
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { lp += bright * (Math.random() * 2 - 1 - lp); e[i] = lp; }
    for (let i = 0; i < N; i++) { d[i] = e[i] - e[(i - o + N) % N]; mean += d[i] / N; } let mx = .001; for (let i = 0; i < N; i++) { d[i] -= mean; mx = Math.max(mx, Math.abs(d[i])); } for (let i = 0; i < N; i++) d[i] /= mx;
    let p = 0, pr = 0, ax = 0, ay = 0; for (let i = 0; i < out.length; i++) { const x = d[p], a = .5 * (x + pr) * g; pr = x; const y = C * (a - ay) + ax; ax = a; ay = y; d[p] = y; if (++p === N) p = 0; out[i] = x * .6; }
  },
  /* 敲击体：每个泛音各自衰减 [倍频, 音量, 衰减秒数] */
  modal(out, f, L, knock) {
    for (const [r, a, T] of L) { const w = TAU * f * r / ISR; if (w > 2.8) continue; const c = 2 * Math.cos(w), g = 10 ** (-3 / (T * ISR)); let y1 = 0, y2 = -Math.sin(w), e = a; for (let i = 0; i < out.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; out[i] += y1 * e; e *= g; } }
    let lp = 0; const n = ISR * .03; for (let i = 0; i < n; i++) { lp += .25 * (Math.random() * 2 - 1 - lp); out[i] += lp * knock * (1 - i / n) ** 2; } const at = ISR * .002; for (let i = 0; i < at; i++) out[i] *= i / at;
  },
  /* 持续音：泛音表 + 每位演奏者各自的揉弦与音准 */
  held(out, f, amps, players, vib, breath) {
    const T = new Float32Array(2049); amps.forEach((a, k) => { for (let i = 0; i <= 2048; i++) T[i] += a * Math.sin(TAU * (k + 1) * i / 2048 + k * k); });
    for (let p = 0; p < players; p++) { let ph = Math.random(); const det = 1 + (p - (players - 1) / 2) * .0022, vr = 4.8 + Math.random() * .8, vp = Math.random() * 6; for (let i = 0; i < out.length; i++) { const t = i / ISR; ph += f * det * (1 + vib * Math.min(1, t * 1.6) * Math.sin(TAU * vr * t + vp)) / ISR; ph -= ph | 0; const q = ph * 2048, j = q | 0; out[i] += (T[j] + (T[j + 1] - T[j]) * (q - j)) / players; } }
    if (breath) { let a = 0, b = 0; const w = 2 * Math.sin(Math.PI * Math.min(f * 2, 5000) / ISR); for (let i = 0; i < out.length; i++) { const h = Math.random() * 2 - 1 - a - b * .9; b += w * h; a += w * b; out[i] += b * breath * (1 + 2.5 * Math.exp(-i / ISR * 14)); } }
  },
  drum(out, f, T, skin) { let ph = 0, lp = 0; for (let i = 0; i < out.length; i++) { const t = i / ISR; ph += f * (1 + .7 * Math.exp(-t * 28)) / ISR; const e = 10 ** (-3 * t / T); lp += .3 * (Math.random() * 2 - 1 - lp); out[i] = (Math.sin(TAU * ph) + .4 * Math.sin(TAU * ph * 1.59) * Math.exp(-t * 9) + .22 * Math.sin(TAU * ph * 2.14) * Math.exp(-t * 14)) * e * .8 + lp * skin * Math.exp(-t * 38); } },
  shake(out) { let p = 0; for (let i = 0; i < out.length; i++) { const x = Math.random() * 2 - 1, t = i / out.length; out[i] = (x - p) * .3 * Math.min(1, t * 6) * (1 - t) ** 3; p = x; } }
};
const INST = {
  guitar: { len: 2.8, v: .55, f: (o, f) => Synth.pluck(o, f, 3.2, .42, .2) },
  harp: { len: 3.4, v: .5, f: (o, f) => Synth.pluck(o, f, 4.6, .24, .46) },
  koto: { len: 2.4, v: .5, f: (o, f) => Synth.pluck(o, f, 2.6, .8, .09) },
  piano: { len: 3.6, v: .2, f: (o, f) => { const L = []; for (let k = 1; k < 10; k++) { const r = k * Math.sqrt(1 + .0005 * k * k); for (const d of [.9994, 1.0006]) L.push([r * d, .5 / k ** 1.25 * (k % 7 ? 1 : .2), 4.2 / (1 + k * .5) * Math.min(1.5, 260 / f + .35)]); } Synth.modal(o, f, L, .3); } },
  kalimba: { len: 1.8, v: .34, f: (o, f) => Synth.modal(o, f, [[1, 1, 1.5], [2.01, .09, .8], [5.42, .16, .22], [8.9, .05, .1]], .7) },
  marimba: { len: 1.3, v: .4, f: (o, f) => Synth.modal(o, f, [[1, 1, .9], [3.93, .28, .3], [9.6, .1, .12]], .5) },
  flute: { len: 3, v: .2, held: [.07, .16], f: (o, f) => Synth.held(o, f, [1, .3, .13, .04, .015], 1, .0045, .2) },
  strings: { len: 5, v: .13, held: [.5, .9], f: (o, f) => { const a = []; for (let k = 1; k < 12; k++) { const h = f * k; a.push(1 / k ** 1.15 * (1 + 1.1 * Math.exp(-(((h - 480) / 260) ** 2)) + .5 * Math.exp(-(((h - 1500) / 500) ** 2)))); } Synth.held(o, f, a, 4, .0038, .02); } },
  cello: { len: 1.2, v: .24, held: [.03, .12], f: (o, f) => { const a = []; for (let k = 1; k < 14; k++) a.push(1 / k * (1 + Math.exp(-(((f * k - 420) / 200) ** 2)))); Synth.held(o, f, a, 2, .002, .08); } },
  taiko: { len: 1.4, v: .7, f: (o, f) => Synth.drum(o, f, 1, .8) }, hand: { len: .5, v: .5, f: (o, f) => Synth.drum(o, f, .32, .9) }, shaker: { len: .11, v: .12, f: o => Synth.shake(o) }
};
/* 背景音乐按岛屿播放录音，短音效继续使用原有乐器。 */
const Music = {
  on: true, cur: null, buf: {}, tracks: {}, want: null, since: 0,
  sample(inst, m) {
    const b = inst === 'shaker' ? 60 : Math.round(m / 3) * 3, k = inst + b; if (this.buf[k]) return this.buf[k]; const I = INST[inst], B = new AudioBuffer({ length: I.len * ISR | 0, numberOfChannels: 1, sampleRate: ISR }), o = B.getChannelData(0); I.f(o, 440 * 2 ** ((b - 69) / 12));
    let mx = .001; for (let i = 0; i < o.length; i++) mx = Math.max(mx, Math.abs(o[i])); const n = o.length, fd = Math.min(n * .25, ISR * .4) | 0; for (let i = 0; i < n; i++) o[i] = o[i] / mx * (i > n - fd ? (n - i) / fd : 1); return this.buf[k] = { B, b };
  },
  note(inst, m, v, at, dur, dest) {
    if (!Sound.ctx) return; const c = Sound.ctx, I = INST[inst], S = this.sample(inst, m), s = c.createBufferSource(), g = c.createGain(), rate = 2 ** ((m - S.b) / 12), pk = I.v * v; s.buffer = S.B; s.playbackRate.value = rate; s.connect(g); g.connect(dest || Sound.out); at = Math.max(at, c.currentTime);
    if (I.held) { const [a, r] = I.held, d = Math.min(dur, I.len / rate - r - .05); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(pk, at + Math.min(a, d * .5)); g.gain.setValueAtTime(pk, at + d); g.gain.linearRampToValueAtTime(.0001, at + d + r); s.start(at); s.stop(at + d + r + .02); } else { g.gain.value = pk; s.start(at); }
  },
  /* 音效也用同一套乐器 */
  fx(inst, L, gap, v, when = 0) { if (!Sound.ctx || !Sound.on) return; const t = Sound.ctx.currentTime + when; L.forEach((m, i) => this.note(inst, m, v, t + i * gap, .3)); },
  pick() {
    if (G.inside || G.space) return this.cur || 'home';
    return G.world.islandAt(G.player.x, G.player.z)?.biome || this.cur || 'home';
  },
  update(dt) {
    if (!G.playing) return;
    const key = Sound.on && this.on ? this.pick() : null;
    if (key !== this.want) { this.want = key; this.since = 0; }
    this.since += dt;
    const old = this.audio;
    if (old && this.cur !== key && (!key || this.since > .5)) {
      old.volume = Math.max(0, old.volume - dt * .18);
      if (old.volume > 0) return;
      old.pause();
      this.cur = this.audio = null;
    }
    if (!this.audio && key) {
      const track = this.tracks[key] ||= new Audio('audio/' + key + '.wav');
      this.cur = key;
      this.audio = track;
      track.loop = true;
      track.volume = 0;
      track.play().catch(() => {
        if (this.audio === track) addEventListener('pointerdown', () => {
          if (this.audio === track) track.play().catch(() => {});
        }, { once: true });
      });
    }
    if (this.audio && this.cur === key) this.audio.volume = Math.min(.36, this.audio.volume + dt * .12);
  }
};
