'use strict';
/* 基础工具：随机数、圆角方块、模型合并、音效 */
const TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const easeBack = t => { const c = 1.7, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

function hash(...n) {
  let h = 2166136261;
  for (const v of n) { h ^= Math.imul(v | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; }
  h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function RNG(seed) {
  let a = Math.floor(seed * 4294967296) | 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.weight = arr => { let s = 0; for (const x of arr) s += x[1]; let r = f() * s; for (const x of arr) if ((r -= x[1]) < 0) return x[0]; return arr[0][0]; };
  return f;
}
const rnd = RNG(Math.random());

function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, k = t => t * t * (3 - 2 * t);
  return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), k(u)), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), k(u)), k(v));
}

/* ---- 几何体 ---- */
function rbox(w, h, d, r = .06, n = 2) {
  const s = 2 * n + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, nr = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...half);
  for (let i = 0; i < p.count; i++) {
    const c = [], inner = [];
    for (let a = 0; a < 3; a++) {
      const k = Math.round((p.getComponent(i, a) + .5) * s);
      if (k <= n) { c[a] = -(n - k) / n; inner[a] = -half[a] + r; }
      else { c[a] = (k - n - 1) / n; inner[a] = half[a] - r; }
    }
    const l = Math.hypot(...c) || 1;
    for (let a = 0; a < 3; a++) { p.setComponent(i, a, inner[a] + c[a] / l * r); nr.setComponent(i, a, c[a] / l); }
  }
  return g;
}
/* 零件描述：g 几何体，c 颜色，位置，o:{rx,ry,rz,sx,sy,sz,glow} */
const part = (g, c, x, y, z, o) => ({ g, c, x, y, z, o: o || {} });
const box = (w, h, d, c, x = 0, y = 0, z = 0, o) => part(rbox(w, h, d, o && o.r || Math.min(.07, w / 3, h / 3, d / 3), 1), c, x, y, z, o);
const soft = (w, h, d, r, c, x = 0, y = 0, z = 0, o) => part(rbox(w, h, d, r, 2), c, x, y, z, o);
const ball = (r, c, x = 0, y = 0, z = 0, o) => part(new THREE.SphereGeometry(r, 14, 10), c, x, y, z, o);
const cyl = (rt, rb, h, c, x = 0, y = 0, z = 0, o) => part(new THREE.CylinderGeometry(rt, rb, h, o && o.seg || 14), c, x, y, z, o);
const gem = (r, c, x = 0, y = 0, z = 0, o) => part(new THREE.OctahedronGeometry(r), c, x, y, z, o);
const torus = (r, t, c, x = 0, y = 0, z = 0, o) => part(new THREE.TorusGeometry(r, t, 7, 20), c, x, y, z, o);

function build(parts) {
  const pos = [], nor = [], col = [], glow = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const p of parts) {
    const o = p.o, g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e);
    const s = o.s || 1;
    m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
    g.applyMatrix4(m); c.set(p.c);
    const a = g.attributes.position.array, b = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) {
      pos.push(a[i], a[i + 1], a[i + 2]); nor.push(b[i], b[i + 1], b[i + 2]);
      col.push(c.r, c.g, c.b); glow.push(o.glow || 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
  return g;
}
const GLOW = { value: 1 }; // 自发光的强弱，夜里更亮
function toyMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = GLOW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;uniform float uGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGlow*uGlow;');
  };
  return m;
}
const TOY = toyMat();
function meshOf(geo, mat = TOY, shadow = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; }

/* ---- 音效：全部即时合成 ---- */
const Sound = {
  ctx: null, on: true, next: 0, step: 0,
  init() {
    if (this.ctx) { this.ctx.resume && this.ctx.resume().catch(() => { }); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = this.ctx.createGain(); this.out.gain.value = .5; this.out.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  noise(d, v = .15, freq = 1200) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v;
    s.connect(f); f.connect(g); g.connect(this.out); s.start();
  },
  play(n) {
    const N = (...a) => this.noise(...a);
    switch (n) {
      case 'reveal': Music.fx('kalimba', [[72, 74, 76, 79, 81][Math.random() * 5 | 0]], 0, .28); break;
      case 'swing': N(.12, .12, 2600); break;
      case 'bow': Music.fx('koto', [55], 0, .5); N(.1, .1, 3000); break;
      case 'hit': Music.fx('hand', [50], 0, .7); N(.07, .14, 1800); break;
      case 'weak': Music.fx('marimba', [76, 83], .06, 1); break;
      case 'clink': Music.fx('kalimba', [98], 0, .35); break;
      case 'chop': Music.fx('marimba', [48], 0, .8); N(.06, .12, 900); break;
      case 'pick': Music.fx('kalimba', [79, 84], .05, .6); break;
      case 'hurt': Music.fx('hand', [45, 40], .06, 1); N(.12, .12, 900); break;
      case 'boom': N(.4, .4, 500); Music.fx('taiko', [36], 0, 1); break;
      case 'fire': N(.25, .16, 1400); N(.4, .1, 500); break;
      case 'ice': Music.fx('kalimba', [91, 86, 83], .04, .5); break;
      case 'bolt': N(.18, .25, 5000); Music.fx('taiko', [48], 0, .5); break;
      case 'heal': Music.fx('harp', [72, 76, 79], .07, .9); break;
      case 'jump': Music.fx('marimba', [64, 71, 76], .05, .7); break;
      case 'chest': Music.fx('harp', [67, 72, 76, 79, 84], .07, 1); break;
      case 'level': Music.fx('piano', [72, 76, 79, 84, 88], .09, 1.2); Music.fx('harp', [60, 67, 72], .09, .9); break;
      case 'raid': Music.fx('taiko', [38, 38, 38, 43], .28, 1.2); break;
      case 'door': Music.fx('marimba', [45, 52], .1, .7); N(.12, .12, 700); break;
      case 'puff': N(.3, .32, 620); N(.12, .2, 2400); Music.fx('hand', [38], 0, 1); break;
      case 'bang': N(.5, .55, 900); N(.1, .3, 4000); Music.fx('taiko', [33, 40], .03, 1.3); Music.fx('harp', [60, 64, 67, 72, 76, 79], .035, .9); break;
      case 'ui': Music.fx('marimba', [79], 0, .5); break;
      case 'no': Music.fx('hand', [52, 48], .1, .7); break;
    }
  }
};
