'use strict';
/* 图纸：获得时的演出、宝箱抽取、材料追踪 */
const printName = p => `${CAT[p.id].lv} 级 ${CAT[p.id].name}`;
const samePrint = (a, b) => a && b && a.id === b.id && a.q === b.q;
/* 抽图纸：偏向“正好能建的下一级”，手上没有时几率更高 */
function rollPrint(ring, gold) {
  const S = G.shelter, cap = S.best + 1, luck = 1 + S.fx('luck'), hold = S.d.prints.some(p => CAT[p.id].lv === cap);
  const lv = clamp(cap + rnd.weight([[0, hold ? 4 : 8], [-1, 2.5], [1, gold ? 2.5 : 1.2], [2, gold ? 1.2 : .3]]), 1, 20), b = ring + (gold ? 1.6 : 0);
  const q = rnd.weight([[0, Math.max(1, 9 - b * 1.6)], [1, 3 + b], [2, Math.max(0, b * 1.3 - .8) * luck], [3, Math.max(0, b * .7 - 1.6) * luck], [4, Math.max(0, b * .35 - 1.2) * luck]]);
  let r = Object.keys(ROUTES).filter(k => !S.owns(k + lv)); if (!r.length) r = Object.keys(ROUTES); return { id: rnd.pick(r) + lv, q: Math.min(3, q) };
}
function givePrint(p) {
  const d = G.shelter.d;
  p.q = d.printPeak[p.id] = Math.max(p.q, d.printPeak[p.id] || 0);
  d.prints.push(p); if (!G.shelter.d.track && CAT[p.id].lv === G.shelter.best + 1) G.shelter.d.track = { id: p.id, q: p.q }; Reveal.queue.push(p); save(); }

/* 演出：起跳 → 双手上举 → 微缩模型在头顶展开 */
const Reveal = {
  queue: [], cur: null,
  sound(q) {
    if (!Sound.ctx || !Sound.on) return; const r = 60 + q * 2, up = [0, 4, 7, 12]; for (let i = 0; i < 6; i++) Music.fx('hand', [50 + i * 3], 0, .4 + i * .08, i * .075); Music.fx('harp', up.map(n => r + n), .08, 1, .5); Music.fx('taiko', [40], 0, 1, .85); const t = Sound.ctx.currentTime + .88; for (const n of [0, 4, 7, 12, 16]) { Music.note('piano', r + n, 1, t, 1); Music.note('strings', r + n, .9, t, 1.6); }
    Music.fx('kalimba', [12, 16, 19, 24, 28, 31, 36].slice(0, 3 + q).map(n => r + n), .1, .8, 1.15);
  },
  start(p) {
    const P = G.player, e = CAT[p.id], col = QUALITY[p.q].col; Input.down = Input.tap = false; const s = shelterGeo(p.id, p.q), g = new THREE.Group(), m = meshOf(s.geo); s.geo.computeBoundingBox(); const bb = s.geo.boundingBox, k = 1.35 / Math.max(bb.max.x - bb.min.x, bb.max.y * .9, bb.max.z - bb.min.z);
    const base = meshOf(build([cyl(.86, .7, .16, '#8ed65a', 0, -.08, 0, { seg: 24 }), cyl(.72, .3, .4, '#e89a5f', 0, -.34, 0, { seg: 24 }), torus(.88, .035, col, 0, -.02, 0, { rx: 1.57, glow: 1.4 })])); m.scale.setScalar(k); g.add(m, base);
    const rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L = i % 2 ? 2.7 : 2, w = .2, b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, Math.cos(a - w) * L, Math.sin(a - w) * L, 0, Math.cos(a + w) * L, Math.sin(a + w) * L, 0], 3)); rays.add(new THREE.Mesh(b, flat(i % 2 ? col : '#fff6d8', .5))); }
    G.scene.add(g, rays); g.scale.setScalar(.001); rays.scale.setScalar(.001); this.cur = { p, g, rays, m, t: 0, y0: P.gy ?? P.y, dist: Cam.dist, col, s }; this.sound(p.q); P.roll = 0; P.spinT = 0;
    const R = G.inside && Room.cur, op = R ? Room.open(P.x, P.z, P.gy) : null; this.cur.face = R ? op[0] : null; this.cur.far = R ? op[1] : 0; this.cur.k = R ? .5 : 1; const c = $('#got'); c.innerHTML = `<small style="background:${col}">${QUALITY[p.q].name}</small><h2>${e.lv} 级　${e.name}</h2><p>${ROUTES[e.route].name}　${e.wname}：${atkName(e.atk)}</p>`; c.className = '';
  },
  update(dt) {
    const c = this.cur; if (!c) return; const end = this.queue.length ? 2 : 3, P = G.player, h = P.h, t = c.t += dt, up = clamp((t - .28) / .3, 0, 1), face = c.face ?? Cam.yaw;
    let y = 0, sq = 1; if (t < .28) sq = 1 - Math.sin(t / .28 * Math.PI) * .28; else if (t < .95) y = Math.sin((t - .28) / .67 * Math.PI) * 1.15 * (c.k < 1 ? .4 : 1);
    P.a += angDiff(P.a, face) * Math.min(1, dt * 14); P.y = c.y0 + y; h.root.visible = true; h.root.position.set(P.x, P.y, P.z); h.root.rotation.set(0, P.a, 0); h.root.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    h.armL.rotation.set(-3.0 * up, 0, -.28 * up); h.armR.rotation.set(-3.0 * up, 0, .28 * up); h.legL.rotation.x = y > .05 ? -.5 : 0; h.legR.rotation.x = y > .05 ? .5 : 0; h.head.rotation.set(-.22 * up, 0, 0); Gear.show('none');
    const k = clamp((t - .5) / .45, 0, 1), out = t > end ? Math.max(0, 1 - (t - end) / .3) : 1, e = k ? easeBack(k) * out : 0;
    c.g.position.set(P.x, P.y + (c.k < 1 ? 1.45 : 1.62) + Math.sin(t * 3) * .04 * k, P.z); c.g.scale.setScalar(Math.max(.001, e * c.k)); c.g.rotation.y = face + .5 + (1 - k) * 7 + Math.max(0, t - 1) * .7;
    c.rays.position.set(P.x - Math.sin(face) * .9, P.y + 2.1, P.z - Math.cos(face) * .9); c.rays.quaternion.copy(Cam.c.quaternion); c.rays.rotateZ(t * .5); c.rays.scale.setScalar(Math.max(.001, e * c.k * (1 + Math.sin(t * 5) * .05)));
    if (!c.pop && t > .5) { c.pop = true; $('#got').className = 'on'; burst(P.x, P.y + 2, P.z, 46, c.col, 5.5); burst(P.x, P.y + 2, P.z, 26, '#ffe28a', 4.5); ringFx(P.x, c.y0, P.z, 2.8, c.col, .6); G.shake = .25; }
    if (!c.land && t > .95) { c.land = true; burst(P.x, c.y0 + .1, P.z, 10, '#ffffff', 2.6); }
    if (c.pop && t < end - .2 && rnd() < .35 + c.p.q * .12) { const a = rnd() * TAU; Bits.list.length < Bits.max && Bits.list.push({ x: P.x + Math.cos(a) * 1.2, y: P.y + 3.3, z: P.z + Math.sin(a) * 1.2, vx: 0, vz: 0, vy: 0, life: .9, s: .7, c: rnd() < .5 ? c.col : '#fff1b8' }); }
    if (t > end + .3) { G.scene.remove(c.g, c.rays); c.s.geo.dispose(); c.rays.children.forEach(r => r.geometry.dispose()); this.cur = null; $('#got').className = ''; P.y = c.y0; P.inv = Math.max(P.inv, .8); h.root.scale.set(1, 1, 1); h.head.rotation.x = 0; h.armL.rotation.set(0, 0, 0); h.armR.rotation.set(0, 0, 0); Gear.show(null); toast('图纸：' + printName(c.p), c.col, 'print:' + c.p.id); }
  },
  skip() { if (this.cur && this.cur.t > 1.2 && this.cur.t < 3) this.cur.t = 3; }
};

/* 材料追踪：算出离主角最近的一处来源 */
const Track = {
  t: 0, cache: {}, key: '',
  src: {},
  init() { for (const b in BIOMES) for (const [p] of BIOMES[b].props) { const k = PROPS[p].drop[0]; (this.src[k] = this.src[k] || new Set()).add(b); } },
  here() { return G.inside ? Room.back : G.space ? Cave.back : G.player; },
  islands(k, x, z) { // 附近长着这种资源的岛，由近到远
    const [ci, cj] = G.world.cellOf(x, z), key = k + ci + ',' + cj; if (this.cache[key]) return this.cache[key];
    const L = []; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (this.src[k].has(G.world.biomeOf(ci + i, cj + j))) L.push([ci + i, cj + j, Math.hypot(i, j)]); L.sort((a, b) => a[2] - b[2]); return this.cache[key] = L.slice(0, 9);
  },
  find(k) {
    const P = this.here(); let best = null, bd = 1e9; const see = (x, z) => { const d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; best = { x, z, d }; } };
    for (const p of G.picks) if (p.k === k) see(p.x, p.z);
    if (k === 'wool') {
      for (const w of G.wild) if (w.k === 'sheep' && !w.gone) see(w.x, w.z); if (G.shelter.d.animals.some(a => a.k === 'sheep')) see(G.shelter.pen.x, G.shelter.pen.z); if (best) return best;
      const [ci, cj] = G.world.cellOf(P.x, P.z); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const b = G.world.biomeOf(ci + i, cj + j); if (BIOMES[b].animals.includes('sheep')) { const I = G.world.islands.get((ci + i) + ',' + (cj + j)); if (!I || !I.seen) see(I ? I.cx : (ci + i) * G.world.S, I ? I.cz : (cj + j) * G.world.S); } } return best;
    }
    let n = 0, made = 0; for (const [i, j, c] of this.islands(k, P.x, P.z)) { if (best && (c - 1) * G.world.S > bd) break; if (++n > 6 && best) break; if (G.world.secret(i, j) && !(G.world.islands.get(i + ',' + j) || {}).seen) continue; if (!G.world.islands.has(i + ',' + j) && made++) { see(i * G.world.S, j * G.world.S); continue; } for (const p of G.world.island(i, j).props) if (p.harvest && !p.gone && PROPS[p.type].drop[0] === k) see(p.x, p.z); }
    return best;
  },
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .2; const el = $('#track'), T = G.shelter.d.track; if (Object.keys(this.cache).length > 60) this.cache = {};
    if (!T) { el.hidden = true; return; } el.hidden = false;
    const tl = T.tool && TOOLS[T.tool], cost = tl ? tl.cost : buildCost(T.id), P = this.here(), rows = Object.entries(cost).filter(c => c[1] > 0), done = G.shelter.can(cost);
    const arrow = q => (G.inside ? '' : `<i class="arrow" style="transform:rotate(${(Math.atan2(q.x - P.x, -(q.z - P.z)) + Cam.yaw).toFixed(2)}rad)"></i>`) + `${Math.max(1, Math.round(q.d))} 米`;
    const home = { x: 0, z: 0, d: Math.hypot(P.x, P.z) };
    const html = `<h4><img alt="" src="${UI.icons[tl ? 'tool:' + T.tool : 'print:' + T.id]}"><span>${tl ? tl.name : CAT[T.id].name}<small>${tl ? '探索工具' : CAT[T.id].lv + ' 级'}</small></span><button data-untrack aria-label="停止追踪">×</button></h4>` + rows.map(([k, n]) => { const have = G.inv[k] || 0, ok = have >= n, q = ok ? null : this.find(k); return `<div class="${ok ? 'ok' : ''}"><img alt="" src="${UI.icons[k]}"><b>${RES[k]}</b><span>${have}/${n}</span><em>${ok ? '够了' : q ? arrow(q) : '附近没有'}</em></div>`; }).join('') + (done ? `<div class="go"><b>材料齐了，${G.shelter.here ? '按 B ' : '回主岛'}${tl ? '制作' : '建造'}</b><em>${G.shelter.here ? '' : arrow(home)}</em></div>` : '');
    if (this.html !== html) { this.html = html; el.innerHTML = html; }
  }
};
Track.init();
