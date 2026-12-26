'use strict';
/* 点光源：场上会发光的东西很多，真正点亮的只有离主角最近的几盏，换灯时先暗下去再亮起来 */
const GLOWERS = { // 地物：[颜色, 亮度, 高度]
  glowcap: ['', 7, .5], crystal: ['#b8a8ff', 7, .7], crystalspire: ['#b8a8ff', 9, 1], emberrock: ['#ff8d3a', 8, .6], mushbig: ['#8ff5e0', 6, .6], giantmush: ['#8ff5e0', 10, 1.2], icespike: ['#aef0ff', 4, .6], spring: ['#8fe8ff', 7, .6], shrine: ['#ffd76a', 8, .8], runestone: ['#8fe8ff', 6, .7],
  hut: ['#ffc27a', 12, 1], castle: ['#ffb060', 14, 1.2], cavemouth: ['#ffb060', 7, .6], ropeup: ['#ffe2b0', 9, 1.4], goldchest: ['#72cdff', 5, .6], redchest: ['#ff5544', 6, .6], rainbowchest: ['#ff9aff', 9, .9], vent: ['#ff8d3a', 6, .4], lookout: ['#ffd98a', 8, 1], rail: ['#ffd98a', 5, .8], windgate: ['#a9efd4', 7, 1.2], bouncecap: ['#ff9ac0', 5, .4], pad: ['#8fe8ff', 5, .4], stonering: ['#8fe8ff', 8, .8], obelisk: ['#ffd76a', 8, 1], torii: ['#ff9a7a', 7, 1.4]
};
const FIRELIT = /campfire|hearth|fireplace|brazier|candelabra|candles|sconce|stove|forge|range|boiler|lavapool|toro/, GLOWLIT = /lamp|cauldron|reactor|crystalball|crystalcluster|hugegem|neon|hologram|obelisk|aquarium|voidgate|worldtree|console|starglobe|sunemblem|orrery|pond|jukebox/;
const Lights = {
  N: 5, pool: [], t: 0,
  init(sc) { for (let i = 0; i < this.N; i++) { const l = new THREE.PointLight('#ffffff', 0, 7, 1.5); l.position.set(0, -50, 0); sc.add(l); this.pool.push({ l, s: null, k: 0 }); } },
  /* 屋内：吊灯和会亮的家具，每座房子只算一次 */
  room(R) {
    if (R.lit) return R.lit; const s = R.scale || 1, sy = R.sy || 1, id = LOOKS[R.H.id] ? R.H.id : null, warm = (MOOD[R.H.mood] || MOOD.plain)[5], cool = id ? mixc(pal(id).m, '#ffffff', .5) : warm, L = [];
    for (const r of R.rooms) { if (r.sky) continue; const n = Math.max(1, Math.round(r.w * r.d / 34)), al = r.w >= r.d; for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; L.push({ x: ROOM_X + (r.cx + (al ? u * r.w : 0)) * s, z: (r.cz + (al ? 0 : u * r.d)) * s, y: (r.f * FH + 2.45 + (r.tall ? 1.4 : 0)) * sy, f: r.f, c: warm, v: r.tall ? 11 : 6, d: (r.tall ? 9 : 6) * s }); } }
    for (const it of R.items) { const fire = FIRELIT.test(it.name); if (fire || GLOWLIT.test(it.name)) L.push({ x: ROOM_X + it.x * s, z: it.z * s, y: (it.y + (it.hang ? 1.7 : 1)) * sy, f: it.f, c: fire ? '#ff9a4a' : cool, v: fire ? 6 : 4.5, d: 5 * s, fire }); }
    return R.lit = L;
  },
  find(P) {
    if (G.inside) { const R = Room.cur, f = Math.round(P.y / (FH * (R.sy || 1))); return this.room(R).filter(s => s.f === f || s.y < P.y && s.f === f - 1); }
    const L = [], S = G.shelter, W = G.world, cx = Math.round(P.x), cz = Math.round(P.z), q = 11;
    if (!G.space && S.seen && !S.swap && Math.hypot(P.x, P.z) < 26) { const c = mixc(torchCol(S.d.id), '#ffffff', .3); for (const d of S.doors) L.push({ x: d.x + DIR[d.dir][0] * .55, y: 1, z: d.z + DIR[d.dir][1] * .55, c, v: 6.5, d: 7, own: 1, fire: 1 }); for (const p of S.posts) L.push({ x: p[0], y: p[2] + 1.35, z: p[1], c, v: 7, d: 7, own: 1, fire: 1 }); }
    for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) {
      const t = W.tiles.get(tkey(cx + a, cz + b)); if (!t || !t.shown) continue; if (t.liq === 'lava' && hash(t.x, t.z, 21) < .1) L.push({ x: t.x, y: t.y + .7, z: t.z, c: '#ff6a2a', v: 9, d: 6, fire: 1 });
      for (const p of t.props) { const g = GLOWERS[p.type]; if (g && !p.gone && !(p.chest && p.opened)) L.push({ x: p.x, y: t.y + g[2], z: p.z + (p.hut ? 1.4 : 0), c: g[0] || (W.extra && W.extra.D ? W.extra.D.glow : '#8ff5e0'), v: g[1], d: 6 }); else if (p.type === 'portaloff' && p.link && p.link.open) L.push({ x: p.x, y: t.y + 1, z: p.z, c: '#a45cff', v: 11, d: 7 }); }
    }
    return L;
  },
  pick(P) {
    const key = s => s.x.toFixed(1) + ',' + s.z.toFixed(1) + ',' + s.y.toFixed(0), out = [], L = this.find(P); for (const s of L) s.q = Math.hypot(s.x - P.x, s.z - P.z) - (s.own ? 2.5 : 0) - s.v * .12; L.sort((a, b) => a.q - b.q);
    for (const s of L) { if (out.length >= this.N) break; if (s.q > 14 || out.some(o => Math.hypot(o.x - s.x, o.z - s.z) < 2.3)) continue; s.key = key(s); out.push(s); }
    const want = new Map(out.map(s => [s.key, s])); for (const p of this.pool) { p.off = !(p.s && want.has(p.s.key)); if (!p.off) want.delete(p.s.key); } this.wait = [...want.values()];
  },
  update(dt, time) {
    if (!G.playing || !G.player) return; if ((this.t -= dt) <= 0) { this.t = .25; this.pick(G.player); }
    const base = G.inside ? lerp(.45, 1, Room.under ? 1 : SKY.n) : G.space ? 1 : SKY.n;
    for (const p of this.pool) {
      if (p.off) { p.k = Math.max(0, p.k - dt * 5); if (!p.k) { p.s = this.wait.shift() || null; p.off = !p.s; if (p.s) { p.l.position.set(p.s.x, p.s.y, p.s.z); p.l.color.set(p.s.c); p.l.distance = p.s.d; } } } else p.k = Math.min(1, p.k + dt * 3.5);
      p.l.intensity = p.s ? p.s.v * p.k * base * (p.s.fire ? .9 + Math.sin(time * 11 + p.s.x * 3) * .06 + Math.sin(time * 23 + p.s.z) * .04 : 1) : 0;
    }
  }
};
