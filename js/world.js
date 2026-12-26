'use strict';
/* 世界：由种子确定的无边界空岛群。方块一直存在，但只有被“展开”后才会显示 */
const STEP = .62;                       // 一级台阶的高度
const tkey = (x, z) => (x + 32768) * 65536 + (z + 32768);
const TOP_GEO = rbox(1, .3, 1, .07, 1).translate(0, -.15, 0);
const BODY_GEO = new THREE.BoxGeometry(.95, 2.3, .95).translate(0, -1.4, 0);
const TOP_MAT = new THREE.MeshStandardMaterial({ roughness: .6 });
const BODY_MAT = new THREE.MeshStandardMaterial({ roughness: .5, map: plankTexture() });

function plankTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 192;
  const g = c.getContext('2d'), n = 4, h = 192 / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#fff6ea' : '#ffffff'; g.fillRect(0, i * h, 64, h);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, i * h + 3, 64, 3);
    g.fillStyle = 'rgba(110,50,20,.5)'; g.fillRect(0, i * h, 64, 3);
    g.fillStyle = 'rgba(140,70,30,.13)'; for (let k = 0; k < 3; k++) g.fillRect(6 + k * 17, i * h + 11 + (k * 7 + i * 5) % 15, 15, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

class Chunk {
  constructor(world, cap) {
    this.w = world; this.list = []; this.props = []; this.n = 0; this.anim = []; this.bob = []; this.cx = this.cz = 0;
    this.group = new THREE.Group(); world.root.add(this.group);
    this.liqs = {}; this.alloc(cap);
  }
  alloc(cap) {
    this.tops = new THREE.InstancedMesh(TOP_GEO, TOP_MAT, cap); this.bodies = new THREE.InstancedMesh(BODY_GEO, BODY_MAT, cap);
    for (const m of [this.tops, this.bodies]) { m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.group.add(m); }
  }
  free() { this.tops.dispose(); this.bodies.dispose(); for (const k in this.liqs) this.liqs[k].dispose(); }
  liqOf(t) { return this.liqs[t.liq] || (this.liqs[t.liq] = new LiqLayer(this, t.liq)); }
  add(t) {
    t.idx = this.list.length; t.ch = this; t.props = []; t.y = t.h; t.shown = false; this.list.push(t);
    const k = tkey(t.x, t.z); if (!this.w.tiles.has(k)) this.w.tiles.set(k, t);
    return t;
  }
  addProp(t, type, o = {}) {
    const p = { type, t, x: t.x, z: t.z, idx: this.props.length, ch: this, hp: 1, ...o };
    const d = PROPS[type]; if (d) { p.hp = d.hp; p.r = d.r; p.solid = d.r > 0; p.harvest = true; }
    const s = this.w.saved[this.key]; if (s && s.gone && s.gone[p.idx]) { p.gone = true; p.back = s.gone[p.idx]; }
    this.props.push(p); t.props.push(p); if (t.shown) this.w.showProp(p, true); return p;
  }
  show(t, instant) {
    if (t.shown || t.absent) return false;
    t.shown = true; t.slot = this.n++; t.a = instant ? 1 : 0;
    this.tops.setColorAt(t.slot, _c.set(t.col)); this.bodies.setColorAt(t.slot, _c.set(t.body || '#ffffff'));
    this.tops.instanceColor.needsUpdate = this.bodies.instanceColor.needsUpdate = true;
    this.tops.count = this.bodies.count = this.n;
    if (t.liq) this.liqOf(t).show(t); this.write(t); if (!instant) this.anim.push(t); if (t.kind === 'stone') this.bob.push(t);
    for (const p of t.props) this.w.showProp(p, instant);
    return true;
  }
  write(t) {
    const e = t.a >= 1 ? 1 : easeBack(t.a), y = t.y - (1 - e) * 2.4, s = Math.max(.01, Math.min(1.06, .3 + e * .7));
    const w = t.kind === 'plank' || t.kind === 'rainbow' || t.kind === 'hidden' ? .94 : t.kind === 'vine' ? .9 : t.kind === 'stone' ? .86 : 1;
    _m.makeScale(s * w, s * (w < 1 && t.kind !== 'stone' ? .7 : 1), s * w).setPosition(t.x, y, t.z); this.tops.setMatrixAt(t.slot, _m);
    const b = t.bs ?? (t.kind === 'stone' ? .32 : /plank|rainbow|hidden/.test(t.kind) ? 0 : 1);
    _m.makeScale(b ? s * (t.kind === 'stone' ? .62 : t.kind === 'vine' ? .5 : 1) : 0, b * s, b ? s * (t.kind === 'stone' ? .62 : t.kind === 'vine' ? .5 : 1) : 0).setPosition(t.x, y, t.z); this.bodies.setMatrixAt(t.slot, _m);
    this.tops.instanceMatrix.needsUpdate = this.bodies.instanceMatrix.needsUpdate = true; if (t.liq) this.liqOf(t).write(t, s, y);
  }
  update(dt, time) {
    for (const t of this.bob) { t.y = t.h + Math.sin(time * 1.6 + t.idx * 1.3) * .09; if (t.a >= 1) this.write(t); }
    if (!this.anim.length) return;
    for (const t of this.anim) { t.a = Math.min(1, t.a + dt * 2.6); this.write(t); }
    this.anim = this.anim.filter(t => t.a < 1);
  }
}
const _m = new THREE.Matrix4(), _c = new THREE.Color();

class World {
  constructor(scene, seed, o = {}) {
    this.seed = seed; this.o = o; this.S = o.spacing || CFG.spacing; this.tiles = new Map(); this.islands = new Map(); this.edges = new Map();
    this.root = new THREE.Group(); scene.add(this.root); this.saved = o.saved || {}; this.growing = []; this.orbs = [];
  }
  dispose() { this.root.parent.remove(this.root); for (const c of this.chunks()) c.free(); }
  *chunks() { yield* this.islands.values(); yield* this.edges.values(); if (this.extra) yield this.extra; }
  tileAt(x, z) { if (x > 2000 && Room.cur) return Room.tileAt(x, z); const t = this.tiles.get(tkey(Math.round(x), Math.round(z))); return t && !t.absent ? t : null; }
  cellOf(x, z) { return [Math.round(x / this.S), Math.round(z / this.S)]; }
  islandAt(x, z) { const [i, j] = this.cellOf(x, z); return this.islands.get(i + ',' + j); }
  sv(ch) { return this.saved[ch.key] || (this.saved[ch.key] = {}); }

  extraChests(ch) {
    // 最后添加，保留旧地图上采集物和建筑的存档序号。
    const r = RNG(hash(ch.i, ch.j, this.seed, 313));
    const spots = ch.list.filter(t => !t.liq && !t.props.length && !t.cell?.use && !t.cell?.axis && !t.cell?.hop && !t.cell?.isle && !t.cell?.cause && (!ch.home || Math.hypot(t.x, t.z) > 10));
    const put = (kind, cid) => {
      if (!spots.length) return;
      const [t] = spots.splice(r.int(0, spots.length - 1), 1);
      return ch.addProp(t, {wood:'chest',red:'redchest',gold:'goldchest'}[kind], {solid:true, r:.45, chest:kind, cid});
    };
    if (r() < .4) put('red', 'red');
    if ((ch.home || ch.biome === 'ruins') && r() < .6) put('gold', 'blue');
    for (let i = 0; i < (ch.home ? 4 : 2); i++) put('wood', 'common' + i);
  }
  biomeOf(i, j) {
    if (this.o.biomes) return this.o.biomes[i + ',' + j] || 'grass';
    if (!i && !j) return 'home';
    const ring = Math.max(Math.abs(i), Math.abs(j));
    // 在同一难度圈内随机调整保底岛的方位，旧存档沿用原布局。
    if (this.o.shuffled) {
      const r = RNG(hash(ring, this.seed, 93));
      if (r() < .5) [i, j] = [j, i];
      if (r() < .5) i = -i;
      if (r() < .5) j = -j;
    }
    if (i === 1 && !j) return 'grass'; if (!i && j === 1) return 'forest';
    if (i === 3 && !j) return 'ruins';
    return RNG(hash(i, j, this.seed, 7)).weight(biomeTable(ring));
  }
  island(i, j) {
    const key = i + ',' + j; if (this.islands.has(key)) return this.islands.get(key);
    const home = !i && !j, r = RNG(hash(i, j, this.seed, 1)), demo = this.o.demo, ch = new Chunk(this, demo ? 260 : 4);
    this.islands.set(key, ch);
    const R = demo ? 3.6 + r() * .9 : home ? CFG.homeRadius : 12 + r() * 3.4;
    const offset = this.o.shuffled ? 4 : 2;
    Object.assign(ch, { key, i, j, isl: true, home, ring: Math.max(Math.abs(i), Math.abs(j)), R, cx: i * this.S + (home ? 0 : r.int(-offset, offset)), cz: j * this.S + (home ? 0 : r.int(-offset, offset)), biome: this.biomeOf(i, j), base: home ? 0 : r.pick([-1.2, 0, 0, 1.2]) });
    ch.B = BIOMES[ch.biome]; if (!demo) { this.raise(ch, r); this.extraChests(ch); this.restore(ch); return ch; }
    const p1 = r() * 6, p2 = r() * 6, hs = new Map(), cells = [];
    for (let z = -9; z <= 9; z++) for (let x = -9; x <= 9; x++) {
      const d = Math.cbrt(Math.abs(x) ** 3 + Math.abs(z) ** 3), a = Math.atan2(z, x);
      const lim = home ? R : R * (.86 + .15 * Math.sin(a * 2 + p1) + .11 * Math.sin(a * 3 + p2));
      if (d > Math.max(lim, 2)) continue;
      const m = Math.min(Math.abs(x), Math.abs(z)), q = vnoise(x * .3 + 50, z * .3 + 50, this.seed + i * 31 + j * 17);
      let h = home && !demo ? 0 : q < .5 ? 0 : q < .68 ? 1 : 2;
      h = Math.min(h, m <= 1 ? 0 : m === 2 ? 1 : 2);
      hs.set(x + ',' + z, h); cells.push([x, z, d / Math.max(lim, 2)]);
    }
    for (let k = 0; k < 2; k++) for (const [x, z] of cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = hs.get((x + a) + ',' + (z + b)); if (n !== undefined && hs.get(x + ',' + z) > n + 1) hs.set(x + ',' + z, n + 1);
    }
    for (const [x, z] of cells) ch.add(this.groundTile(ch, ch.cx + x, ch.cz + z, ch.base + hs.get(x + ',' + z) * STEP));
    this.decorate(ch, r, cells);
    this.restore(ch);
    return ch;
  }
  groundTile(ch, x, z, h) { return { x, z, h, kind: 'ground', col: ch.B.top[(x + z) & 1], body: ch.B.body }; }
  decorate(ch, r, cells) {
    const demo = this.o.demo; let open = [];
    cells.forEach(([x, z, d], k) => {
      const t = ch.list[k], axis = x === 0 || z === 0;
      if (ch.home && !demo) {
        if (Math.max(Math.abs(x), Math.abs(z)) < 4 || axis || (x < -2 && z > 2 && x > -13 && z < 13)) { if (!axis && r() < .14) ch.addProp(t, r.pick(ch.B.decor), { v: r() }); return; }
      }
      if (axis || (demo && ch.home && Math.abs(x) < 3 && Math.abs(z) < 3)) { if (r() < .1) ch.addProp(t, r.pick(ch.B.decor), { v: r(), rot: r() * TAU }); return; }
      if (ch.biome === 'ruins' && x < 0 && z < 0 && x > -5 && z > -5) return;
      if (t.liq) { if (r() < .1) ch.addProp(t, 'lily', { v: r(), rot: r() * TAU }); return; }
      const q = r(), grove = vnoise(x * .22 + 7, z * .22, this.seed + 77);
      if (q < (demo ? ch.home ? .34 : .2 : grove > .56 ? .3 : .07)) ch.addProp(t, r.weight(ch.B.props), { v: r(), rot: r() * TAU, s: .88 + r() * .28 });
      else if (q < .36) ch.addProp(t, r.pick(ch.B.decor), { v: r(), rot: r() * TAU });
      else if (d < .92) open.push(t);
    });
    if (demo) return;
    const take = () => open.length ? open.splice(r.int(0, open.length - 1), 1)[0] : null;
    if (ch.home) { const t = this.tileAt(3, 4); t.props.length = 0; ch.addProp(t, 'chest', { solid: true, r: .45, chest: 'wood', cid: 'first' }); return; }
    const a = take(); if (a) ch.addProp(a, 'chest', { solid: true, r: .4, chest: 'wood' });
    const b = take(); if (b) ch.addProp(b, 'goldchest', { solid: true, r: .45, chest: 'gold' });
    if (ch.biome === 'ruins') { const t = this.tileAt(ch.cx - 2, ch.cz - 2); if (t) { t.props.length = 0; const g = hutGeo('castle'); ch.addProp(t, 'castle', { solid: true, r: Math.max(g.hw, g.hd), hw: g.hw, hd: g.hd, hut: 'castle', doors: g.doors, geo: g.geo }); } }
    this.addHut(ch, r);
  }
  /* 约六成的岛上有一座能进去的野外建筑，门朝南且门口留空 */
  addHut(ch, r) {
    const pool = HUT_BIOME[ch.biome]; if (!pool || r() > .62 && !(ch.i === 1 && !ch.j)) return; const L = ch.list.filter(t => {
      const x = t.x - ch.cx, z = t.z - ch.cz; if (Math.abs(x) < 2 || Math.abs(z) < 2 && Math.abs(x) < 9 && Math.abs(z) < 2) return false;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 2; b++) { const n = this.tileAt(t.x + a, t.z + b); if (!n || n.ch !== ch || n.liq || n.cell && (n.cell.use || n.cell.hop || n.cell.sand || n.cell.cause) || Math.abs(n.h - t.h) > .01 && b < 2 || Math.abs(n.h - t.h) > .7 || n.props.some(p => p.chest || p.hut || p.pad || p.solid && !p.harvest)) return false; }
      return ch.biome !== 'ruins' || x > 0 || z > 0;
    }); if (!L.length) return; const t = r.pick(L), kind = r.pick(pool), g = hutGeo(kind);
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 2; b++) { const n = this.tileAt(t.x + a, t.z + b); if (n) n.props = n.props.filter(p => { if (p.pad || p.fix) return true; p.gone = true; p.back = 1e9; p.removed = true; return false; }); }
    const p = ch.addProp(t, 'hut', { solid: true, r: Math.max(g.hw, g.hd), hw: g.hw, hd: g.hd, hut: kind, doors: g.doors, geo: g.geo }); p.hostile = !(ch.i === 1 && !ch.j) && hash(t.x, t.z, 7) < .55; if (p.hostile) { const n = this.tileAt(t.x + 2, t.z + 2); if (n) ch.addProp(n, 'skullsign', { rot: -.3 }); }
  }
  parentDir(i, j) { // 指向家的那条边，保证所有岛连通
    if (!i && !j) return null;
    if (i && (!j || hash(i, j, this.seed, 11) < .5)) return [-Math.sign(i), 0];
    return [0, -Math.sign(j)];
  }
  up(i, j) { const p = this.parentDir(i, j); return p && [i + p[0], j + p[1]]; }
  /* 秘岛：没有别的岛要经过它，只能靠工具抵达，所以不会挡住主路。奖励更好 */
  secret(i, j) {
    if (this.o.demo || Math.max(Math.abs(i), Math.abs(j)) < 2 || (i === 3 && !j) || hash(i, j, this.seed, 19) > .6) return false;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = this.up(i + a, j + b); if (u && u[0] === i && u[1] === j) return false; } return true;
  }
  hasEdge(i, j, d) {
    if (this.o.demo) return true;
    const a = i + (d ? 0 : 1), b = j + (d ? 1 : 0); return !!this.treeChild(i, j, d) || (!this.secret(i, j) && !this.secret(a, b) && hash(i, j, d, this.seed, 13) < .36);
  }
  treeChild(i, j, d) { const a = i + (d ? 0 : 1), b = j + (d ? 1 : 0), p = this.up(i, j), q = this.up(a, b); return p && p[0] === a && p[1] === b ? [i, j] : q && q[0] === i && q[1] === j ? [a, b] : null; }
  /* 主路一定走得通；通往秘岛的路和额外的近路才需要工具 */
  edgeType(i, j, d) {
    if (this.o.demo) return ['natural', 'broken', 'rainbow'][(i + j + d + 9) % 3];
    const fixed = { '0,0,0': 'natural', '-1,0,0': 'stone', '0,0,1': 'broken', '0,-1,1': 'launch' }[[i, j, d].join()]; if (fixed) return fixed;
    const ring = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + (d ? 0 : 1)), Math.abs(j + (d ? 1 : 0))), c = this.treeChild(i, j, d), r = RNG(hash(i, j, d, this.seed, 17));
    if (c && !this.secret(...c)) return r.weight([['natural', 4], ['stone', 3], ['broken', 2.4], ['launch', 1.4], ['rainbow', ring >= 2 ? 2 : 0]]);
    return r.weight([['vine', 4], ['wind', 3], ['portal', 3], ['hidden', ring >= 2 ? 2.4 : 0], ['ship', ring >= 3 ? 2.4 : 0], ['natural', c ? 0 : 2], ['stone', c ? 0 : 2]]);
  }
  edge(i, j, d) {
    const key = i + ',' + j + (d ? 's' : 'e'); if (this.edges.has(key) || !this.hasEdge(i, j, d)) return;
    const A = this.island(i, j), B = this.island(i + (d ? 0 : 1), j + (d ? 1 : 0)), path = [];
    const P = (x, z) => { const l = path[path.length - 1]; if (!l || l[0] !== x || l[1] !== z) path.push([x, z]); };
    const run = (x0, z0, x1, z1) => { const sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0); let x = x0, z = z0; P(x, z); while (x !== x1 || z !== z1) { x += sx; z += sz; P(x, z); } };
    if (!d) { const m = Math.round((A.cx + B.cx) / 2); run(A.cx, A.cz, m, A.cz); run(m, A.cz, m, B.cz); run(m, B.cz, B.cx, B.cz); }
    else { const m = Math.round((A.cz + B.cz) / 2); run(A.cx, A.cz, A.cx, m); run(A.cx, m, B.cx, m); run(B.cx, m, B.cx, B.cz); }
    const type = this.edgeType(i, j, d), ch = new Chunk(this, path.length * 3 + 24);
    Object.assign(ch, { key, edge: true, type, A, B, cx: (A.cx + B.cx) / 2, cz: (A.cz + B.cz) / 2 }); this.edges.set(key, ch);
    const own = ([x, z], I) => { const t = this.tileAt(x, z); return t && t.ch === I ? t : null; };
    let ia = 0; while (ia + 1 < path.length && own(path[ia + 1], A)) ia++;
    let ib = path.length - 1; while (ib > 0 && own(path[ib - 1], B)) ib--;
    const ta = own(path[ia], A), tb = own(path[ib], B), mid = path.slice(ia + 1, ib), n = mid.length;
    ch.ends = [ta, tb]; ch.path = mid; const face = (t, to) => Math.abs(to.x - t.x) > Math.abs(to.z - t.z) ? (to.x > t.x ? Math.PI / 2 : -Math.PI / 2) : to.z > t.z ? 0 : Math.PI;
    const near = [mid[0] || path[ib], mid[n - 1] || path[ia]].map(p => ({ x: p[0], z: p[1] }));
    const gate = (model, o) => { ch.gates = [[ta, tb, near[0]], [tb, ta, near[1]]].map(([t, to, nx]) => { t.props.filter(p => p.solid).forEach(p => { p.solid = false; p.skip = true; }); t.props = t.props.filter(p => { if (p.skip && p.mesh) { p.ch.group.remove(p.mesh); p.mesh = null; } return !p.skip; }); return t.ch.addProp(t, model, { idx: key + (t === ta ? 'a' : 'b'), to, link: ch, rot: face(t, nx), ...(o && o(to)) }); }); };
    if (type === 'launch') gate('pad', to => ({ pad: to }));
    else if (type === 'portal') gate('portaloff', () => ({ gate: true, r: .1 }));
    else if (type === 'ship') gate('dock', () => ({ gate: true }));
    else if (type === 'wind') {
      gate('windgate', () => ({ gate: true })); ch.rings = [];
      for (let k = 2; k < n - 1; k += 3) { const m = meshOf(geo('airring'), TOY, false), f = k / n; m.position.set(lerp(ta.x, tb.x, f), 0, lerp(ta.z, tb.z, f)); m.userData.y = lerp(ta.h, tb.h, f) + .9 + Math.sin(f * Math.PI) * 2.2; m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(tb.x - ta.x, tb.z - ta.z); m.visible = false; ch.group.add(m); ch.rings.push(m); }
    } else {
      // 三格宽：先铺中线，再补两侧，最后补转角
      const cells = new Map(), put = (x, z, k, s) => { const q = x + ',' + z; if (!cells.has(q) && !this.tiles.has(tkey(x, z))) cells.set(q, { x, z, k, s }); };
      mid.forEach(([x, z], k) => put(x, z, k)); mid.forEach(([x, z], k) => { for (const s of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + s[0], z + s[1], k, s); }); mid.forEach(([x, z], k) => { for (const s of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(x + s[0], z + s[1], k, s); });
      const dir = k => { const a = path[ia + k], b = path[ia + k + 2]; return a && b && (a[0] === b[0] || a[1] === b[1]); }, g = n >> 1, wide = n > 6 ? 1 : 0;
      const gap = k => type === 'stone' ? k % 3 === 2 && dir(k) && dir(k - 1) && dir(k + 1) : false, hole = k => type === 'broken' && n > 3 && (k >= g - 1 && k <= g + wide), rb = ['#ff7f7f', '#ffb35c', '#ffe26b', '#8ddf7c', '#74c4f5', '#b494f0'];
      for (const { x, z, k, s } of cells.values()) {
        if (gap(k)) continue; const f = (k + 1) / (n + 1), arch = Math.abs(f * 2 - 1), v = hash(x, z, 5); let h = lerp(ta.h, tb.h, f), T;
        if (type === 'natural') T = { kind: 'natural', col: s ? (v < .6 ? '#8fcf66' : '#a9b59a') : v < .5 ? '#cdd1c0' : '#bcc2b0', body: '#b3b0a6', bs: .16 + arch * arch * .7 + v * .06 };
        else if (type === 'stone') T = { kind: 'stone', col: v < .5 ? '#c3c8d4' : v < .8 ? '#b2b8c6' : '#93c878', body: '#a7adbd' };
        else if (type === 'broken') T = { kind: 'plank', col: k % 2 ? '#dd9f66' : '#cf8f56' };
        else if (type === 'rainbow') { T = { kind: 'rainbow', col: rb[k % 6] }; h += Math.sin(f * Math.PI) * .7; }
        else if (type === 'vine') { T = { kind: 'vine', col: s ? (v < .5 ? '#63bf62' : '#7bd06a') : v < .5 ? '#3f8a4a' : '#4a9c52', body: '#4a7a3a', bs: .16 }; h += Math.sin(k * .9) * .16; }
        else T = { kind: 'hidden', col: v < .5 ? '#c8f4ff' : '#a6e6fa' };
        const t = ch.add({ x, z, h, ...T }); if (type === 'vine' || type === 'hidden' || hole(k)) t.absent = true; const side = s && !(s[0] && s[1]) && dir(k);
        if (type === 'broken' && side && k % 2 === 0 && !hole(k) && !hole(k - 1) && !hole(k + 1)) ch.addProp(t, 'rail', { rot: s[0] > 0 ? 0 : s[0] < 0 ? Math.PI : s[1] > 0 ? -Math.PI / 2 : Math.PI / 2 });
        if (type === 'natural' && s && v > .62) ch.addProp(t, v > .85 ? 'pebble' : 'tuft', { v, rot: v * 9 });
        if (type === 'vine' && s && v > .35) ch.addProp(t, 'vineleaf', { v: hash(x, z, 6), rot: v * 9 });
        if (type === 'broken' && !s && (k === g - 2 || k === g + wide + 1)) ch.addProp(t, 'brokensign', { fix: ch, rot: k < g ? 0 : Math.PI });
      }
      if (type === 'broken' && n > 3 && g - 2 < 0) ta.ch.addProp(ta, 'brokensign', { idx: key + 'a', fix: ch }); if (type === 'broken' && n > 3 && g + wide + 1 >= n) tb.ch.addProp(tb, 'brokensign', { idx: key + 'b', fix: ch });
      if (type === 'vine') gate('vineknot', () => ({ gate: true })); if (type === 'hidden') gate('runestone', () => ({ gate: true }));
    }
    this.restore(ch);
    if (this.o.demo) return;
    for (const t of [ta, tb]) { const m = meshOf(geo('orb'), TOY, false); m.position.set(t.x, t.h + 1, t.z); m.visible = false; this.root.add(m); this.orbs.push({ m, t }); }
  }
  /* 接通一条路，从靠近主角的一端依次铺开 */
  openLink(ch, P) {
    this.sv(ch).fixed = 1; ch.open = true; for (const t of ch.list) if (t.absent) { t.absent = false; this.growing.push([Math.hypot(t.x - P.x, t.z - P.z) * .07, ch, t]); }
    for (const I of [ch, ch.A, ch.B]) for (const p of I.props) if (p.fix === ch) this.removeProp(p);
  }
  restore(ch) {
    const s = this.saved[ch.key]; if (!s) return;
    if (s.gone) for (const k in s.gone) { const p = ch.props[k]; if (p && !p.removed) { p.gone = true; p.back = s.gone[k]; } }
    if (s.fixed) { ch.open = true; for (const t of ch.list) t.absent = false; if (ch.edge) for (const I of [ch, ch.A, ch.B]) for (const p of I.props) if (p.fix === ch) { p.gone = true; if (p.mesh) { p.ch.group.remove(p.mesh); p.mesh = null; } } if (ch.type === 'portal') for (const p of ch.gates) if (p.mesh) p.mesh.geometry = geo('portalon'); }
    if (s.open) for (const p of ch.props) if (s.open.includes(p.cid || p.chest)) p.opened = true;
    if (s.r) for (let k = 0; k < s.r.length; k++) if (s.r[k] === '1' && ch.list[k]) ch.show(ch.list[k], true);
  }
  activate(i, j) {
    this.island(i, j);
    for (const [a, b, d] of [[i, j, 0], [i - 1, j, 0], [i, j, 1], [i, j - 1, 1]]) this.edge(a, b, d);
  }
  dump() {
    const out = {}; for (const ch of this.chunks()) { const s = this.saved[ch.key] || {}; if (ch.n) s.r = ch.list.map(t => t.shown ? 1 : 0).join(''); if (Object.keys(s).length) this.saved[ch.key] = s; }
    return Object.assign(out, this.saved);
  }

  showProp(p, instant) {
    if (p.gone || p.mesh) return;
    const m = meshOf(p.geo || geo(p.opened ? (p.chest === 'wood' ? 'chestopen' : 'goldopen') : p.link && p.link.open && p.type === 'portaloff' ? 'portalon' : p.type, p.v || 0)); m.position.set(p.x, p.t.y, p.z); m.rotation.y = p.rot || 0;
    p.scale = p.s || 1; p.grow = instant ? 1 : 0; m.scale.setScalar(instant ? p.scale : .01); p.mesh = m; p.ch.group.add(m);
    if (!instant) this.growing.push([-.22, null, p]);
  }
  removeProp(p, back) {
    p.gone = true; if (p.mesh) { p.ch.group.remove(p.mesh); p.mesh = null; }
    const s = this.sv(p.ch); (s.gone = s.gone || {})[p.idx] = p.back = back || 1e9;
  }
  respawn(day) {
    for (const ch of this.chunks()) for (const p of ch.props) if (p.gone && !p.removed && p.back <= day && !(ch.home && G.shelter && G.shelter.covers(p.x, p.z, .6))) {
      p.gone = false; p.hp = PROPS[p.type] ? PROPS[p.type].hp : 1; delete this.sv(ch).gone[p.idx]; if (p.t.shown) this.showProp(p);
    }
  }
  /* 展开以 (x,z) 为中心、半径 r 的方块 */
  reveal(x, z, r, instant) {
    let n = 0; x = Math.round(x); z = Math.round(z);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const t = this.tiles.get(tkey(x + a, z + b)); if (t && !t.shown && t.ch.show(t, instant)) { n++; if (t.feat && !instant) this.ripple(t, x, z); } }
    const q = r + 1; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const t = this.tiles.get(tkey(x + a, z + b)); if (t && !t.shown && !t.absent && t.props.some(p => p.solid && !p.gone && p.r > .6)) t.ch.show(t, instant); } // 建筑和大型地标提前一格露面
    return n;
  }
  /* 碰到河、湖、流沙的一角，整片会像涟漪一样展开 */
  ripple(t, x, z) { const F = t.ch.felt || (t.ch.felt = {}); if (F[t.feat]) return; F[t.feat] = 1; for (const u of t.ch.list) if (u.feat === t.feat && !u.shown) this.growing.push([Math.hypot(u.x - x, u.z - z) * .07, t.ch, u]); }
  unfold(ch, x, z) { for (const t of ch.list) if (!t.shown && !t.absent) this.growing.push([Math.hypot(t.x - x, t.z - z) * .07, ch, t]); }
  /* 能否站立；y 为当前高度 */
  free(x, z, y, r, o = {}) {
    if (x > 2000 && Room.cur) return Room.free(x, z, y, r, o);
    for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const t = this.tileAt(x + a, z + b);
      if (!t || t.deep || (o.shown && !t.shown) || (o.dry && t.liq === 'lava') || t.y - y > .9 || y - t.y > 2.6) return false;
    }
    const cx = Math.round(x), cz = Math.round(z);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const t = this.tiles.get(tkey(cx + a, cz + b)); if (!t) continue;
      for (const p of t.props) if (p.solid && !p.gone && (p.hw != null ? Math.abs(p.x - x) < p.hw + r && Math.abs(p.z - z) < p.hd + r : Math.hypot(p.x - x, p.z - z) < p.r + r)) return false;
    }
    return !(G.shelter && !o.demo && G.shelter.covers(x, z, r));
  }
  update(dt, time, px, pz) {
    for (const ch of this.chunks()) {
      const far = !this.o.demo && Math.max(Math.abs(ch.cx - px), Math.abs(ch.cz - pz)) > 44 && !ch.under;
      ch.group.visible = !far; if (!far) ch.update(dt, time);
    }
    if (this.growing.length) this.growing = this.growing.filter(g => {
      if (g[1]) { if ((g[0] -= dt) > 0) return true; g[1].show(g[2]); return false; }
      const p = g[2]; if (!p.mesh) return false; if ((g[0] += dt) < 0) return true;
      p.grow = Math.min(1, p.grow + dt * 3); p.mesh.scale.setScalar(p.scale * Math.max(.01, easeBack(p.grow))); return p.grow < 1;
    });
    for (const o of this.orbs) { // 已踏上的岛，出口处有灯光指路
      o.m.visible = !o.t.shown && o.t.ch.seen && Math.hypot(o.t.x - px, o.t.z - pz) < 16;
      if (o.m.visible) { o.m.position.y = o.t.h + .9 + Math.sin(time * 2 + o.t.x) * .15; }
    }
  }
}
