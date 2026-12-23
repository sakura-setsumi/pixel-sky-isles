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
/* 旋律写法：拍:音高:时值 */
const mel = s => s.split('|').map(b => b.trim() ? b.trim().split(' ').map(n => n.split(':').map(Number)) : []);
const TUNES = {
  /* 晴空：草原、森林、家园的白天。吉他、长笛、拇指琴 */
  day: { bpm: 94, beats: 4, vol: 1, wet: .22, ch: [[43, 55, 59, 62], [42, 57, 62, 66], [40, 55, 59, 64], [48, 55, 60, 64], [43, 55, 59, 62], [40, 55, 59, 64], [45, 57, 60, 64], [38, 57, 62, 66], [48, 55, 60, 64], [50, 57, 62, 66], [47, 54, 59, 62], [40, 55, 59, 64], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [38, 57, 62, 66]],
    mel: mel('0:74:1 1:71:.5 1.5:74:.5 2:79:1.8|0:78:1 1:76:.5 1.5:74:.5 2:69:1.8|0:71:1 1:74:.5 1.5:76:.5 2:79:1 3:76:1|0:76:1.5 1.5:74:.5 2:72:1 3:76:1|0:74:1 1:71:.5 1.5:74:.5 2:79:1 3:81:1|0:83:1.5 1.5:81:.5 2:79:1 3:76:1|0:76:1 1:79:.5 1.5:81:.5 2:84:1 3:83:1|0:81:3|0:79:.5 .5:76:.5 1:72:1 2:76:.5 2.5:79:1.5|0:78:.5 .5:81:.5 1:78:1 2:74:2|0:74:.5 .5:78:.5 1:83:1 2:81:.5 2.5:78:1.5|0:79:1 1:76:1 2:71:2|0:76:.5 .5:79:.5 1:84:1 2:83:.5 2.5:79:1.5|0:83:1 1:79:1 2:74:2|0:72:1 1:76:.5 1.5:79:.5 2:81:1 3:79:1|0:78:1 1:76:1 2:74:1.8'),
    bar(p, n, c, m, round) { [0, 1, 2, 3, 2, 1, 3, 2].forEach((k, i) => p('guitar', c[k], i * .5, i ? .5 : .85)); if (round % 3 !== 2) m.forEach(([b, k, d]) => p(n < 8 ? 'flute' : 'kalimba', k, b, n < 8 ? .7 : .85, d)); else if (n % 2 === 0) p('kalimba', c[3] + 12, 1, .5), p('kalimba', c[2] + 12, 2.5, .4); if (n > 7 || round % 2) for (let i = 0; i < 8; i++) p('shaker', 60, i * .5, i % 2 ? .4 : .8); if (n > 7) p('strings', c[2], 0, .4, 4); } },
  /* 夜灯：夜晚与屋内。钢琴、弦乐 */
  night: { bpm: 68, beats: 3, vol: 1.4, wet: .36, ch: [[41, 53, 57, 60, 64], [40, 52, 55, 60, 64], [38, 53, 57, 60, 65], [45, 52, 57, 60, 64], [46, 53, 58, 62, 65], [45, 53, 57, 60, 65], [43, 53, 58, 62, 67], [48, 52, 55, 58, 64]],
    mel: mel('0:72:1.5 1.5:69:.5 2:72:1|0:76:2 2:72:1|0:77:1.5 1.5:76:.5 2:72:1|0:69:2.8|0:70:1 1:74:1 2:77:1|0:81:1.5 1.5:79:.5 2:77:1|0:79:1 1:77:1 2:74:1|0:76:2.8'),
    bar(p, n, c, m, round) { [0, 2, 3, 4, 3, 2].forEach((k, i) => p('piano', c[k], i * .5, i ? .42 : .7)); if (round % 3 !== 1) m.forEach(([b, k, d]) => p('piano', k, b, .85, d)); else m.forEach(([b, k, d]) => p('flute', k, b, .5, d)); if (round) { p('strings', c[1], 0, .5, 3); p('strings', c[2], 0, .45, 3); } } },
  /* 远行：沙漠、熔岩、要塞。古筝、手鼓、低音长笛 */
  far: { bpm: 100, beats: 4, vol: 1.1, wet: .24, ch: [[38, 50, 57, 62], [38, 50, 57, 62], [36, 48, 55, 60], [38, 50, 57, 62], [43, 50, 58, 62], [41, 48, 57, 60], [45, 52, 57, 61], [38, 50, 57, 62]],
    mel: mel('0:69:1 1:70:.5 1.5:69:.5 2:65:1 3:62:1|0:64:.5 .5:65:.5 1:69:2.5|0:67:1 1:69:.5 1.5:67:.5 2:64:1 3:60:1|0:62:3|0:74:1 1:72:.5 1.5:70:.5 2:69:1 3:67:1|0:65:.5 .5:67:.5 1:69:1 2:72:1.8|0:73:1 1:70:.5 1.5:69:.5 2:67:.5 2.5:64:1|0:62:3'),
    bar(p, n, c, m, round) { [[0, 0], [1, 1], [1.5, 2], [2, 3], [2.75, 2], [3.5, 1]].forEach(([b, k]) => p('koto', c[k], b, b ? .5 : .8)); if (round % 3 !== 2) m.forEach(([b, k, d]) => { p(round % 2 ? 'koto' : 'flute', k + (round % 2 ? 0 : 12), b, .75, d); }); [[0, 52, .9], [.75, 70, .4], [1.5, 70, .6], [2, 52, .7], [2.75, 70, .35], [3, 70, .6], [3.5, 76, .4]].forEach(([b, k, v]) => p('hand', k, b, v)); if (n % 4 === 3) p('strings', c[1], 0, .5, 4); } },
  /* 秘境：荧菇、雪原、群晶。竖琴、木琴、弦乐 */
  secret: { bpm: 78, beats: 4, vol: 1.1, wet: .42, ch: [[40, 52, 59, 64, 68, 71], [42, 54, 58, 61, 66, 73], [44, 51, 59, 63, 68, 71], [45, 52, 57, 61, 64, 73], [40, 52, 59, 64, 68, 71], [37, 52, 56, 61, 64, 68], [45, 52, 57, 61, 64, 73], [47, 54, 59, 63, 66, 71]],
    mel: mel('0:83:.5 1.5:80:.5 3:78:.5|1:82:.5 2.5:78:.5|0:80:.5 1:83:.5 2.5:87:.5|1:85:.5 2:83:.5 3.5:80:.5|0:88:.5 1.5:87:.5 3:83:.5|.5:80:.5 2:76:.5|0:81:.5 1:80:.5 2.5:76:.5|0:78:.5 1.5:75:.5 3:71:.5'),
    bar(p, n, c, m, round) { [0, 1, 2, 3, 4, 5, 4, 3].forEach((k, i) => p('harp', c[k], i * .5, i ? .45 : .75)); if (round % 3 !== 2) m.forEach(([b, k]) => p(round % 2 ? 'kalimba' : 'marimba', k, b, .7)); p('strings', c[2], 0, .42, 4); p('strings', c[4], 0, .36, 4); } },
  /* 守家：围攻。太鼓、大提琴、古筝 */
  raid: { bpm: 132, beats: 4, vol: .9, wet: .2, ch: [[38, 50, 57, 62], [38, 50, 57, 62], [34, 46, 58, 62], [36, 48, 55, 60], [38, 50, 57, 62], [43, 50, 58, 62], [34, 46, 58, 65], [33, 45, 57, 61]],
    mel: mel('0:74:1 1:77:.5 1.5:76:.5 2:74:1 3:69:1|0:74:.5 .5:76:.5 1:77:1 2:81:1.8|0:82:1 1:81:.5 1.5:77:.5 2:74:1 3:77:1|0:79:1 1:76:.5 1.5:72:.5 2:76:1.8|0:77:1 1:81:.5 1.5:79:.5 2:77:1 3:74:1|0:82:1 1:79:1 2:74:1 3:79:1|0:81:1 1:77:1 2:74:1 3:77:1|0:76:1 1:73:1 2:69:1.8'),
    bar(p, n, c, m, round) { for (let i = 0; i < 8; i++) p('cello', c[i % 4 === 3 ? 2 : i % 2 ? 1 : 0] + (c[0] < 37 ? 12 : 0), i * .5, i % 4 ? .5 : .85, .42); [[0, 40, 1], [1.5, 40, .7], [2, 45, .8], [3, 40, .8], [3.5, 45, .55]].forEach(([b, k, v]) => p('taiko', k, b, v)); if (n % 4 === 3) [2.25, 2.5, 2.75, 3.25, 3.75].forEach(b => p('taiko', 50, b, .5)); if (round % 2 === 0 || n > 3) m.forEach(([b, k, d]) => p('koto', k, b, .8, d)); p('strings', c[2], 0, .5, 4); } }
};
const Music = {
  on: true, cur: null, buf: {}, tracks: {}, todo: [], want: null, since: 0,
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
  init() {
    const c = Sound.ctx; if (!c || this.rev) return; const n = c.sampleRate * 2.4 | 0, B = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const o = B.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (.6 - t * .45) * (Math.random() * 2 - 1 - lp); o[i] = lp * (1 - t) ** 3.2 * Math.min(1, i / 300); } }
    this.rev = c.createConvolver(); this.rev.buffer = B; this.rev.connect(Sound.out);
  },
  /* 标题画面时就把会用到的音一个个算好，进游戏后不卡顿 */
  prepare() {
    const seen = new Set(); for (const k of ['day', 'night', 'secret', 'far', 'raid']) { const T = TUNES[k]; T.ch.forEach((ch, i) => { for (const r of [0, 1, 2]) T.bar((a, m) => { const b = a + (a === 'shaker' ? 60 : Math.round(m / 3) * 3); if (!seen.has(b)) { seen.add(b); this.todo.push([a, m]); } }, i, ch, T.mel[i], r); }); }
    const go = () => { const n = this.todo.shift(); if (n) { this.sample(n[0], n[1]); setTimeout(go, 30); } }; setTimeout(go, 600);
  },
  track(k) { if (this.tracks[k]) return this.tracks[k]; const c = Sound.ctx, g = c.createGain(), w = c.createGain(); g.gain.value = 0; g.connect(Sound.out); w.gain.value = TUNES[k].wet; g.connect(w); w.connect(this.rev); return this.tracks[k] = { g, n: 0, round: 0, next: 0, off: 0 }; },
  fade(T, to, sec) { const c = Sound.ctx, p = T.g.gain, now = c.currentTime, v = p.value; p.cancelScheduledValues(now); p.setValueAtTime(v, now); p.linearRampToValueAtTime(to, now + sec); },
  pick() {
    if (G.raid) return 'raid'; if (G.space) return 'secret'; if (G.inside || SKY.n > .55) return 'night'; const [i, j] = G.world.cellOf(G.player.x, G.player.z), b = G.world.biomeOf(i, j);
    return /desert|lava|ruins/.test(b) ? 'far' : /mushroom|snow|crystal/.test(b) ? 'secret' : 'day';
  },
  update(dt) {
    const c = Sound.ctx; if (!c || !G.playing) return; this.init(); if (this.todo.length) return;
    const w = Sound.on && this.on ? this.pick() : null; if (w !== this.want) { this.want = w; this.since = 0; } this.since += dt; const now = c.currentTime;
    if (this.want !== this.cur && (this.since > 2 || this.want === 'raid' || !this.want || !this.cur)) { // 旧曲渐弱的同时，新曲稍后渐强
      const quick = this.want === 'raid', o = this.cur && this.tracks[this.cur], len = !this.want ? 1.2 : quick ? 2.5 : 5; if (o) { this.fade(o, 0, len); o.off = now + len; } this.cur = this.want;
      if (this.cur) { const T = this.track(this.cur); if (!(T.off > now)) { T.n = 0; T.round = 0; T.next = now + (o ? len * .45 : .4); } T.off = 0; this.fade(T, TUNES[this.cur].vol, len + 1); }
    }
    for (const k in this.tracks) { const T = this.tracks[k], U = TUNES[k]; if (k !== this.cur && !(T.off > now)) continue; if (T.next < now - .5) T.next = now + .1; while (T.next < now + 1.1) { const spb = 60 / U.bpm, t0 = T.next; U.bar((a, m, b, v, d = .5) => this.note(a, m, v * (.92 + Math.random() * .16), t0 + b * spb + Math.random() * .012, d * spb, T.g), T.n, U.ch[T.n], U.mel[T.n], T.round); T.next += U.beats * spb; if (++T.n === U.ch.length) { T.n = 0; T.round++; } } }
  }
};
Music.prepare();
