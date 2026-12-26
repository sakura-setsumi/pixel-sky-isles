'use strict';
/* 地形：先在格子上算出轮廓、高低、河湖和机关，再变成方块。岛和地洞共用这一套 */
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [-1, 1], [1, -1], [-1, -1]];
const LIQ_DROP = .22;                     // 液面比地面低多少

class Land {
  constructor(seed) { this.seed = seed; this.m = new Map(); this.feat = 0; }
  key(x, z) { return (x + 64) * 256 + z + 64; }
  get(x, z) { return this.m.get(this.key(x, z)); }
  add(x, z, h = 0) { const c = { x, z, h }; this.m.set(this.key(x, z), c); return c; }
  del(c) { this.m.delete(this.key(c.x, c.z)); }
  near(c, D = N4) { const o = []; for (const [a, b] of D) { const n = this.get(c.x + a, c.z + b); if (n) o.push(n); } return o; }
  /* 相邻格最多差一级，保证处处能走上去；高台除外 */
  relax() { for (let go = true, n = 0; go && n < 16; n++) { go = false; for (const c of this.m.values()) if (!c.mesa) for (const [a, b] of N4) { const q = this.m.get(this.key(c.x + a, c.z + b)); if (q && !q.mesa && c.h > q.h + 1) { c.h = q.h + 1; go = true; } } } }
  /* 液面旁的岸不低于液面 */
  levee(L) { for (const w of L) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const d = Math.abs(a) + Math.abs(b), c = d && d <= 4 && this.get(w.x + a, w.z + b); if (c && !c.liq && !c.mesa) c.h = Math.max(c.h, w.h - d + 1); } }
  /* 河：从 p0 经 p1 流到 p2，水位只降不升。keep(c) 为真的格子成为渡口 */
  river(k, p0, p1, p2, w, r, keep) {
    const id = ++this.feat, L = [], ph = r() * 6, amp = .6 + r() * 1.2, dl = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]) || 1, fx = (p2[0] - p0[0]) / dl, fz = (p2[1] - p0[1]) / dl, n = Math.ceil(dl * 3.4); let run = 99, gone = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, s = Math.sin(t * 9 + ph) * amp * Math.min(1, t * 4), x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0] - fz * s, z = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1] + fx * s, mid = this.get(Math.round(x), Math.round(z));
      if (!mid) { if (i > n * .3 && ++gone > 6) break; continue; } gone = 0; if (!mid.liq) run = Math.min(run, mid.h);
      const R = w + Math.sin(t * 13 + ph) * .3, q = Math.ceil(R), ford = (i * dl / n + ph) % 9 < 1.3 && i > n * .12;
      for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const c = this.get(Math.round(x) + a, Math.round(z) + b); if (!c || c.liq || c.riv || c.mesa || Math.hypot(c.x - x, c.z - z) > R) continue; c.h = run; c.riv = true; c.feat = id; c.fx = fx; c.fz = fz; L.push(c); if (keep(c)) c.cause = true; else if (ford) c.ford = true; else c.liq = k; }
    }
    this.levee(L); this.relax(); return L;
  }
  lake(k, x0, z0, R, r, keep, isle = 0) {
    const id = ++this.feat, L = [], ph = r() * 6; for (let a = -Math.ceil(R) - 1; a <= R + 1; a++) for (let b = -Math.ceil(R) - 1; b <= R + 1; b++) { const c = this.get(x0 + a, z0 + b), d = Math.hypot(a, b), g = Math.atan2(b, a); if (!c || c.riv || c.liq || c.mesa || d > R * (.88 + .16 * Math.sin(g * 3 + ph)) || d < isle) continue; L.push(c); }
    if (!L.length) return L; const h = Math.min(...L.map(c => c.h)); for (const c of L) { c.h = h; c.riv = true; c.feat = id; c.fx = .5; c.fz = .86; if (keep(c)) c.cause = true; else c.liq = k; }
    this.levee(L); this.relax();
    if (k === 'water' && R > 2.6) for (const c of L) if (c.liq && this.near(c, N8).length === 8 && this.near(c, N8).every(n => n.liq)) c.deep = true; return L;
  }
  /* 从起点能走到的所有格子；弹跳物算作通路 */
  flood(from, seen = new Set()) {
    const q = [from]; seen.add(from); while (q.length) { const c = q.pop(); for (const n of this.near(c)) if (!seen.has(n) && !n.deep && !n.wall && n.h - c.h <= 1 && c.h - n.h <= 3) { seen.add(n); q.push(n); } if (c.hop && !seen.has(c.hop)) { seen.add(c.hop); q.push(c.hop); } } return seen;
  }
  /* 走不到的小块删掉，大块用弹跳物连起来 */
  connect(from, r) {
    const seen = this.flood(from), done = new Set(), free = c => !c.liq && !c.deep && !c.axis && !c.hop && !c.use && !c.riv;
    for (const c of [...this.m.values()]) {
      if (seen.has(c) || done.has(c) || c.deep) continue; const comp = [], q = [c]; done.add(c); while (q.length) { const a = q.pop(); comp.push(a); for (const n of this.near(a)) if (!done.has(n) && !seen.has(n) && !n.deep && Math.abs(n.h - a.h) <= 1) { done.add(n); q.push(n); } }
      let to = null, at = null, bd = 1e9; const open = comp.filter(free); if (comp.length >= 5 && open.length) { const cx = comp.reduce((s, a) => s + a.x, 0) / comp.length, cz = comp.reduce((s, a) => s + a.z, 0) / comp.length; to = open.reduce((a, b) => Math.hypot(b.x - cx, b.z - cz) < Math.hypot(a.x - cx, a.z - cz) ? b : a); if (open.length > 3) { const e = open.filter(a => a !== to && Math.hypot(a.x - to.x, a.z - to.z) < 2.3); if (e.length) to = r.pick(e); } for (const s of seen) if (free(s) && !comp.includes(s)) { const d = Math.hypot(s.x - to.x, s.z - to.z); if (d < bd && d > 1.5) { bd = d; at = s; } } }
      if (!at) { comp.forEach(a => this.del(a)); continue; } at.hop = to; to.hop = at; at.use = to.use = true; this.flood(to, seen);
    }
  }
}

/* 地面颜色：越高越亮，局部换成第二种地表 */
const PAL = {};
function ground(biome, lv, alt, odd) { const k = biome + lv + alt + odd; if (PAL[k]) return PAL[k]; const B = BIOMES[biome], c = (alt && B.alt || B.top)[odd], hi = biome === 'forest' ? '#a8d878' : biome === 'lava' ? '#a0523c' : '#ffffff', q = Math.max(0, lv); return PAL[k] = lv < 0 ? mixc(c, '#2a2a4a', Math.min(.25, -lv * .07)) : mixc(c, hi, Math.min(.42, q * .06)); }

World.prototype.shape = function (ch, r) {
  const L = new Land(hash(ch.i, ch.j, this.seed, 71)), B = ch.B, E = B.eco, R = ch.R, home = ch.home, s1 = L.seed * 1e6 | 0, p = [r() * 6, r() * 6, r() * 6], S = ch.form = home ? 'home' : r.pick(E.shapes || ['blob']), ox = ch.cx - ch.i * this.S, oz = ch.cz - ch.j * this.S, wide = (x, z) => Math.max(Math.abs(x + ox), Math.abs(z + oz)) > 19, sx = r() < .5 ? -1 : 1, sz = r() < .5 ? -1 : 1, pinch = r() < .5;
  const cuts = [], slits = [], rays = [];
  if (S === 'crescent') cuts.push([sx * R * .74, sz * R * .74, R * .5]); if (S === 'twin') for (const s of [-1, 1]) cuts.push(pinch ? [s * R * .16, s * R, R * .5] : [s * R, s * R * .16, R * .5]);
  if (S === 'fjord') for (let i = 0; i < 4; i++) rays.push([i * 1.571 + .5 + r() * .55, R * (.3 + r() * .2)]); if (S === 'shards') for (let i = 0; i < 3; i++) slits.push([i * 1.05 + r() * .6, (r() - .5) * R * .9, r() * 6]);
  const wells = home ? 0 : (E.wells || 0) + (r() < .3 ? 1 : 0); for (let i = 0; i < wells; i++) { const a = r() * TAU, d = R * (.4 + r() * .25); cuts.push([Math.cos(a) * d, Math.sin(a) * d, 1.5 + r()]); }
  const lim = a => Math.min(R * 1.1, R * (S === 'star' ? .74 + .3 * Math.abs(Math.cos(a * 2 + p[0])) : .9 + .08 * Math.sin(a * 2 + p[0]) + .08 * Math.sin(a * 3 + p[1]) + .05 * Math.sin(a * 5 + p[2])));
  const M = Math.ceil(R * 1.1);
  for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) {
    const ax = Math.min(Math.abs(x), Math.abs(z)) <= 1, far = Math.max(Math.abs(x), Math.abs(z)), d = Math.cbrt(Math.abs(x) ** 3 + Math.abs(z) ** 3), a = Math.atan2(z, x), core = ax && far <= R * .86 || ch.biome === 'ruins' && Math.hypot(x + 5, z + 5) < 5.6;
    if (wide(x, z)) continue; if (home) { if (d > R) continue; } else if (!core) {
      if (d > lim(a) + (vnoise(x * .5 + 9, z * .5, s1) - .5) * 2) continue; if (cuts.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
      if (rays.some(([g, r0]) => { const f = x * Math.cos(g) + z * Math.sin(g), s = Math.abs(x * Math.sin(g) - z * Math.cos(g)); return f > r0 && s < .35 + (f - r0) * .16; })) continue; if (slits.some(([g, o, q]) => Math.abs(x * Math.cos(g) + z * Math.sin(g) - o + Math.sin((x * Math.sin(g) - z * Math.cos(g)) * .45 + q) * 1.3) < .56)) continue;
    }
    const c = L.add(x, z); c.axis = ax; c.d = d / R;
  }
  // 高低
  const pk = [sx * Math.round(R * .46), sz * Math.round(R * .46)], pk2 = [-sx * Math.round(R * .42), sz * Math.round(R * .5)], amp = E.amp || 1, dir = r() * TAU;
  for (const c of L.m.values()) {
    const { x, z } = c, n = vnoise(x * .15 + 50, z * .15 + 50, s1 + 3), f = vnoise(x * .33, z * .33, s1 + 4); let h = 0;
    if (home) h = Math.max(Math.abs(x), Math.abs(z)) > 8 && !(x < 0 && z > 0) ? (n > .56 ? 1 : 0) + (n > .72 ? 1 : 0) : 0;
    else if (E.relief === 'hills') h = Math.floor(clamp((n * .75 + f * .25 - .34) * 1.9, 0, 1) * (amp + .99));
    else if (E.relief === 'dunes') h = Math.round(1.1 + Math.sin(x * .5 + z * .22 + n * 5) * 1.3);
    else if (E.relief === 'terrace') h = Math.floor(clamp((x * Math.cos(dir) + z * Math.sin(dir)) / R * .5 + .5 + (n - .5) * .3, 0, .99) * 5);
    else if (E.relief === 'volcano') { const q = Math.hypot(x - pk[0], z - pk[1]); h = Math.max(Math.round(clamp(7.2 - q * .95 + (f - .5), 0, 6)), n > .6 ? 1 : 0); if (q < 1.5) h = 5; }
    else if (E.relief === 'peaks') h = Math.max(...[pk, pk2].map((q, i) => Math.round(clamp(amp + 1 - i - Math.hypot(x - q[0], z - q[1]) * .82 + (f - .5) * 1.6, 0, amp - i))), n > .55 ? 1 : 0);
    else h = n > .66 ? 1 : 0;
    const m = Math.min(Math.abs(x), Math.abs(z)); c.h = home ? h : Math.min(h, 2 + Math.max(0, m - 1), c.d > .7 && m < 2 ? 1 : 9);
  }
  L.relax(); const keep = c => c.axis, pt = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  // 河与湖
  if (home) L.lake('water', 10, 10, 3.4, r, () => false);
  else {
    if (E.river) { const v = E.relief === 'volcano', a0 = v ? Math.atan2(pk[1], pk[0]) : r() * TAU, s = v ? pk : pt(a0, R * .42), a1 = a0 + (r() < .5 ? -1 : 1) * (1.7 + r() * .9), a2 = a0 + (a1 - a0) * .45; if (v) L.lake('lava', pk[0], pk[1], 1.7, r, () => false); L.river(E.river, s, pt(a2, R * .42), pt(a1, R * 1.25), E.river === 'mud' ? 1.7 : 1.25, r, keep); if (v && r() < .6) L.river('lava', pk, pt(a0 - (a1 - a0) * .3, R * .6), pt(a0 - (a1 - a0) * .5, R * 1.25), 1.05, r, keep); }
    if (S === 'atoll') { L.lake('water', 0, 0, R * .6, r, keep, R * .2); }
    else for (let i = 0; i < (E.lakes || 1); i++) if (E.lake && (E.lakes || r() < E.lake[1])) { const a = i * 2.1 + r() * 6, d = R * (.42 + r() * .2); L.lake(E.lake[0], Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 2.4 + r() * 1.6, r, keep); }
    if (E.spa && r() < .75) { const a = r() * TAU, d = R * (.4 + r() * .3); L.lake('spa', Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 1.7 + r() * .5, r, keep); }
    if (E.pits) for (let i = 0; i < 2; i++) { const a = r() * TAU, d = R * (.45 + r() * .25), id = ++L.feat, x0 = Math.round(Math.cos(a) * d), z0 = Math.round(Math.sin(a) * d); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const c = L.get(x0 + x, z0 + z); if (c && !c.axis && !c.riv && Math.hypot(x, z) < 2.3) { c.sand = [x0, z0]; c.feat = id; c.use = true; } } }
    if (ch.biome === 'ruins') { const id = ++L.feat; for (const c of L.m.values()) { const d = Math.hypot(c.x + 5, c.z + 5); if (d < 7) { c.h = 0; c.keep = true; } if (d < 3.1) c.use = c.yard = true; if (d > 3.7 && d < 5.3 && !(Math.abs(c.x + 5) < 1.3 && c.z > -5) && !c.axis) { c.liq = 'water'; c.riv = true; c.feat = id; c.fx = .6; c.fz = .8; } } L.relax(); }
    // 高台：四周是崖壁，一侧有石阶
    for (let i = 0, n = 1 + (r() < .5 ? 1 : 0), tries = 0; i < n && tries < 24; tries++) {
      const qx = r() < .5 ? -1 : 1, qz = r() < .5 ? -1 : 1, x0 = qx * r.int(5, Math.round(R * .62)), z0 = qz * r.int(5, Math.round(R * .62)), rad = 1.9 + r() * 1.3, disc = []; let ok = true; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < rad) { const c = L.get(x0 + x, z0 + z); if (!c || c.riv || c.axis || c.keep || c.mesa || c.use) ok = false; else disc.push(c); } if (!ok) continue;
      const top = Math.max(...disc.map(c => c.h)) + 3, st = []; for (let k = Math.floor(rad) + 1, h = top - 1; ; k++, h--) { const a = L.get(x0 - qx * k, z0), b = L.get(x0 - qx * k, z0 + 1); if (!a || !b || a.riv || b.riv || a.keep || k > 9) { ok = false; break; } if (h <= Math.max(a.h, b.h)) break; st.push([a, h], [b, h]); } if (!ok) continue;
      disc.forEach(c => { c.h = top; c.mesa = c.plat = true; }); st.forEach(([c, h]) => { c.h = h; c.mesa = c.stair = c.use = true; }); i++; (ch.mesas = ch.mesas || []).push([x0, z0]);
    }
    // 天上与云下的小岛
    let sky = 0; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (r() > (E.sky ? .9 : .5)) continue; const x0 = a * r.int(16, 17), z0 = b * r.int(16, 17), rad = 2 + r() * 1.3, lv = r() < .25 ? -r.int(2, 3) : r.int(3, 8); if ([...L.m.values()].some(c => Math.hypot(c.x - x0, c.z - z0) < rad + 1.6)) continue; sky++; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < rad + (hash(x0 + x, z0 + z, s1) - .5) * .7 && !wide(x0 + x, z0 + z)) { const c = L.add(x0 + x, z0 + z, lv); c.isle = sky; c.mesa = true; c.d = 1; } }
  }
  L.connect(L.get(0, 0), r); return L;
};

/* 真正的岛（标题画面的小岛仍用旧的简化做法） */
World.prototype.raise = function (ch, r) {
  const L = this.shape(ch, r), B = ch.B, E = B.eco, s1 = L.seed * 1e6 | 0, at = new Map(); ch.tops.dispose(); ch.bodies.dispose(); ch.group.remove(ch.tops, ch.bodies); ch.alloc(L.m.size + (ch.home ? 900 : 8)); ch.land = L.m.size;
  for (const c of L.m.values()) {
    const x = ch.cx + c.x, z = ch.cz + c.z, y = ch.base + c.h * STEP, odd = (x + z) & 1, alt = vnoise(x * .24 + 3, z * .24, s1 + 8) > .62, T = { x, z, h: y, kind: 'ground', col: ground(ch.biome, c.h, alt, odd), body: B.body };
    if (c.liq === 'ice') Object.assign(T, { h: y - .1, kind: 'ice', col: odd ? '#bfeaff' : '#aee0fa' }); else if (c.liq) Object.assign(T, { h: y - LIQ_DROP, kind: 'liq', liq: c.liq, col: LIQ[c.liq].bed, deep: c.deep, fx: c.fx, fz: c.fz });
    else if (c.cause || c.ford) Object.assign(T, { kind: 'ground', col: ch.biome === 'lava' ? (odd ? '#7a6a70' : '#6c5d64') : odd ? '#c3c6cf' : '#b2b6c2' }); else if (c.sand) Object.assign(T, { kind: 'sand', h: y - .1, col: odd ? '#d9a860' : '#cf9c54', pit: [ch.cx + c.sand[0], ch.cz + c.sand[1]] }); else if (c.stair) T.col = odd ? '#c9ccd6' : '#b7bbc8';
    T.feat = c.feat; const t = ch.add(T); t.cell = c; at.set(c, t);
  }
  ch.flows(); for (const [c, t] of at) if (c.hop && !t.props.length) ch.addProp(t, ch.B.eco.pad || (ch.biome === 'snow' || ch.biome === 'lava' ? 'pad' : ch.biome === 'forest' || ch.biome === 'swamp' ? 'bouncecap' : 'pad'), { pad: at.get(c.hop), local: true });
  if (ch.home) { this.decorate(ch, r, [...L.m.values()].map(c => [c.x, c.z, c.d])); return; } this.populate(ch, r, L);
};
World.prototype.populate = function (ch, r, L) {
  const E = ch.B.eco, s1 = L.seed * 1e6 | 0, T = ch.list, C = t => t.cell, lv = (x, z) => { const c = L.get(x, z); return c ? c.h : 99; };
  const flat = (t, R) => { const c = C(t); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const n = L.get(c.x + a, c.z + b); if (!n || n.liq || n.use || n.hop || n.axis || n.sand || n.h !== c.h || n.cause) return false; } return true; };
  const bare = (t, R) => { for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const n = this.tileAt(t.x + a, t.z + b); if (n && n.props.length) return false; } return true; };
  const spot = (R, f = () => true) => { const o = T.filter(t => !t.cell.isle && !t.cell.stair && !L.near(t.cell, N8).some(n => n.hop || n.use) && f(t) && flat(t, R) && bare(t, R)); return o.length ? r.pick(o) : null; };
  // 先放大件：要塞、野外建筑、地洞口、地标，再放宝箱与景物，最后长植被
  if (ch.biome === 'ruins') { const t = this.tileAt(ch.cx - 5, ch.cz - 5); const g = hutGeo('castle'); ch.addProp(t, 'castle', { solid: true, r: Math.max(g.hw, g.hd), hw: g.hw, hd: g.hd, hut: 'castle', doors: g.doors, geo: g.geo }); }
  this.addHut(ch, r); if (r() < .4) this.addHut(ch, r);
  const cave = (ch.i === 1 && !ch.j) || (!ch.i && ch.j === 1) || (ch.biome !== 'ruins' && r() < .62), ct = cave && spot(1, t => lv(C(t).x, C(t).z + 2) === C(t).h); if (ct) { ch.addProp(ct, 'cavemouth', { solid: true, r: .72, cave: true }); ch.cave = ct; }
  for (const k of E.mark || []) { const t = spot(1); if (t) ch.addProp(t, k, { solid: true, r: PROPS[k] ? PROPS[k].r : k === 'torii' || k === 'icearch' ? .2 : .9, v: r(), rot: k === 'giantree' ? 0 : (r() - .5) * 1.2, s: 1 + r() * .2 }); }
  for (const [x, z] of ch.mesas || []) { const t = this.tileAt(ch.cx + x, ch.cz + z); if (t && !t.props.length) ch.addProp(t, 'lookout', { solid: true, r: .45, poi: 'lookout' }); }
  ch.vents = []; for (let i = 0; i < (E.vents || 0); i++) { const t = spot(0); if (t) ch.vents.push(ch.addProp(t, 'vent', { rot: r() * 6 })); }
  const one = (k, o, R = 0) => { const t = spot(R); return t && ch.addProp(t, k, { solid: true, ...o }); };
  if (r() < .5) one('spring', { r: .6, poi: 'spring' }); if (r() < .4) one('shrine', { r: .42, poi: 'shrine' });
  one('chest', { r: .4, chest: 'wood', cid: 'wood' }); one('chest', { r: .4, chest: 'wood', cid: 'wood2' }); const boss = ch.biome === 'ruins', blue = hash(ch.i, ch.j, this.seed, 315) < .6;
  const kind = boss ? 'rainbow' : blue ? 'gold' : 'wood';
  const place = R => one(boss ? 'rainbowchest' : blue ? 'goldchest' : 'chest', { r:.45, chest:kind, cid:boss ? 'rainbow' : 'gold' }, R);
  let prize = place(1) || place(0);
  if (boss && !prize) {
    const t = T.find(t => !t.liq && !t.props.length && !t.cell.isle && !t.cell.use);
    if (t) prize = ch.addProp(t, 'rainbowchest', {solid:true,r:.45,chest:'rainbow',cid:'rainbow'});
  }
  if (boss || blue) ch.gold = prize;
  const isles = {}; T.forEach(t => { const c = C(t); if (c.isle && !c.hop && !c.use) (isles[c.isle] = isles[c.isle] || []).push(t); }); for (const k in isles) { const t = r.pick(isles[k]), q = r(); if (q < .45) ch.addProp(t, 'chest', { solid: true, r: .4, chest: 'wood', cid: 'isle' + k }); else if (q < .7) ch.addProp(t, 'shrine', { solid: true, r: .42, poi: 'shrine' }); else ch.addProp(t, 'spring', { solid: true, r: .6, poi: 'spring' }); }
  const wet = T.filter(t => (t.liq === 'water' || t.liq === 'spa') && !t.deep && L.near(C(t)).some(n => !n.liq)); if (wet.length) ch.addProp(r.pick(wet), 'fishspot', { poi: 'fish' });
  for (const t of T) {
    const c = C(t); if (t.props.length || c.hop || c.yard || c.stair || c.sand || c.cause) continue; const q = r();
    if (t.kind === 'ice') continue; if (t.liq) { if (E.float && q < .1 && !c.ford && (t.liq === 'water' || t.liq === 'mud' || t.liq === 'lava')) ch.addProp(t, r.pick(E.float), { v: r(), rot: r() * TAU }); continue; }
    if (c.axis || c.ford) { if (q < .12) ch.addProp(t, r.pick(ch.B.decor), { v: r(), rot: r() * TAU }); continue; } if (Math.hypot(c.x, c.z) < 2.5) continue;
    const bank = E.shore && L.near(c, N8).some(n => n.liq), g = vnoise(t.x * .21 + 70, t.z * .21, s1 + 9), o = k => ch.addProp(t, k, PROPS[k] ? { v: r(), rot: r() * TAU, s: .86 + r() * .32 } : { v: r(), rot: r() * TAU });
    if (E.walls && !c.keep && !c.isle && !L.near(c, N8).some(n => n.hop || n.use) && ((c.x + 60) % 6 === 0 || (c.z + 60) % 6 === 0) && q < .42) { c.wall = ch.addProp(t, 'ruinwall', { solid: true, r: .42, v: r(), rot: (c.x + 60) % 6 === 0 ? Math.PI / 2 : 0 }); continue; }
    if (E.walls && L.near(c).filter(n => n.wall).length > 2) continue; if (bank && q < .3) o(r.pick(E.shore)); else if (g > .58 && q < (E.dense || .36)) o(r.pick(E.grove)); else if (g > .38 && q < .1) o(r.pick(E.open)); else if (g <= .38 && q < .06) o(r.pick(E.open)); else if (q > (g < .4 ? .74 : .86)) ch.addProp(t, r.pick(ch.B.decor), { v: r(), rot: r() * TAU });
  }
  if (E.walls) for (let go = true; go;) { go = false; const seen = L.flood(L.get(0, 0)); if (![...L.m.values()].some(c => !c.wall && !c.deep && !seen.has(c))) break; for (const c of L.m.values()) if (c.wall) { const n = L.near(c); if (n.some(a => seen.has(a)) && n.some(a => !seen.has(a) && !a.deep)) { const p = c.wall; p.t.props = p.t.props.filter(q => q !== p); c.wall = null; go = true; break; } } } // 断墙不许把路堵死
};
/* 找出每格液体要挂下瀑布的侧面：[dx, dz, 长度, 是否坠向云海] */
Chunk.prototype.flows = function () { for (const t of this.list) if (t.liq) { t.falls = []; for (const [a, b] of N4) { const n = this.w.tiles.get(tkey(t.x + a, t.z + b)); if (!n) t.falls.push([a, b, 4.2 + hash(t.x, t.z, 6) * 1.4, true]); else if (n.liq && n.h < t.h - .2) t.falls.push([a, b, t.h - n.h, false]); else if (!n.liq && n.h < t.h - .3) t.falls.push([a, b, t.h - n.h + .1, false]); } } };
