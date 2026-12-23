'use strict';
/* 地洞：每座有洞口的岛下面都有一处独立的地下空间，由几个洞室和通道连成，风格随岛的地貌变化 */
const CAVE_X = -3000;
const CAVES = {
  grass: { name: '树根洞', top: ['#8c7a66', '#80705d'], wall: '#6b5a4c', liq: 'water', ore: ['rock', 'rock', 'mushbig'], foes: ['spider', 'cavebat', 'slime'], glow: '#9adf8a' },
  forest: { name: '盘根地穴', top: ['#7c7258', '#71684f'], wall: '#574a3a', liq: 'water', ore: ['mushbig', 'rock', 'stalagmite'], foes: ['spider', 'spider', 'cavebat'], glow: '#8ddf7c' },
  sakura: { name: '桃源洞天', top: ['#a08a92', '#947e86'], wall: '#75606a', liq: 'spa', ore: ['bamboo', 'rock', 'stalagmite'], foes: ['lantern', 'cavebat', 'spider'], glow: '#ffb0c8' },
  coral: { name: '潮声洞', top: ['#8fa6b0', '#8299a4'], wall: '#5e7884', liq: 'water', ore: ['coralrock', 'coralrock', 'rock'], foes: ['crab', 'cavebat', 'crab'], glow: '#7be0ff' },
  desert: { name: '流沙墓道', top: ['#d3ae74', '#c8a268'], wall: '#a07a48', ore: ['sandrock', 'sandrock', 'pillar'], foes: ['skeleton', 'scorpion', 'skeleton'], glow: '#ffd76a' },
  mushroom: { name: '荧菌深窟', top: ['#7d6a98', '#71608b'], wall: '#54466e', liq: 'spore', ore: ['mushbig', 'mushbig', 'stalagmite'], foes: ['boomshroom', 'sporecap', 'spider'], glow: '#8ff5e0' },
  swamp: { name: '泥沼暗渠', top: ['#6e7050', '#636546'], wall: '#4a4c36', liq: 'mud', ore: ['mushbig', 'rock', 'reed'], foes: ['frog', 'spider', 'frog'], glow: '#c8f07a' },
  snow: { name: '蓝冰洞', top: ['#b5d3e8', '#a6c6de'], wall: '#7ba4c6', liq: 'ice', ore: ['icespike', 'icespike', 'stalagmite'], foes: ['wolf', 'snowman', 'cavebat'], glow: '#aef0ff' },
  lava: { name: '熔心火窟', top: ['#5f4a50', '#544147'], wall: '#3d2d33', liq: 'lava', ore: ['emberrock', 'emberrock', 'stalagmite'], foes: ['magma', 'firebat', 'magma'], glow: '#ff8d3a' },
  crystal: { name: '星辉晶洞', top: ['#5a5f9c', '#50558f'], wall: '#3e4274', liq: 'light', ore: ['crystal', 'crystal', 'stalagmite'], foes: ['golem', 'wraith', 'cavebat'], glow: '#c8b8ff' }
};

/* 只算布局：洞室、通道、暗河、墙 */
function planCave(isl) { let b = null; for (let k = 0; k < 12; k++) { const p = digCave(isl, k); if (!b || p.rooms.length > b.rooms.length) b = p; if (b.rooms.length >= 5) break; } return b; }
function digCave(isl, turn) {
  const D = CAVES[isl.biome], r = RNG(hash(isl.i, isl.j, G.world.seed, 53 + turn * 101)), L = new Land(r()), rooms = [], n = 5 + Math.min(3, isl.ring);
  const dig = (x0, z0, R) => { const q = Math.ceil(R); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (Math.hypot(a, b * 1.1) < R + (hash(x0 + a, z0 + b, 9) - .5) * .9 && !L.get(x0 + a, z0 + b)) L.add(x0 + a, z0 + b); };
  let x = 0, z = 0, dir = -1.57; for (let i = 0; i < n; i++) {
    const R = i === 0 ? 2.8 : i === n - 1 ? 4.6 : 3 + r() * 1.7; if (i) { let best = null; for (let k = 0; k < 30; k++) { const a = dir + (r() - .5) * 2.6, d = rooms[i - 1].R + R + 2.5 + r() * 2.5, nx = Math.round(x + Math.cos(a) * d), nz = Math.round(z + Math.sin(a) * d); if (Math.max(Math.abs(nx), Math.abs(nz)) > 52 || rooms.some(q => Math.hypot(q.x - nx, q.z - nz) < q.R + R + 1.5)) continue; best = [nx, nz, a]; break; } if (!best) { if (i < 3) continue; break; } const w = [x, z]; x = best[0]; z = best[1]; dir = best[2] * .6 - .6; let cx = w[0], cz = w[1]; while (Math.hypot(cx - x, cz - z) > 1) { const g = Math.atan2(z - cz, x - cx) + (r() - .5) * 1.5; cx += Math.cos(g); cz += Math.sin(g); dig(Math.round(cx), Math.round(cz), 1.35); } }
    dig(x, z, R); rooms.push({ x, z, R, h: 0 });
  }
  rooms.forEach((q, i) => { q.h = -Math.floor(i * .9); }); for (const c of L.m.values()) { let s = 0, w = 0; for (const q of rooms) { const k = 1 / (1 + Math.max(0, Math.hypot(c.x - q.x, c.z - q.z) - q.R * .7) ** 3); s += q.h * k; w += k; } c.h = Math.round(s / w); } L.relax();
  if (D.liq) { const m = rooms.slice(1, -1); for (const q of m) if (r() < .55) { const a = r() * TAU, k = q.R * 1.6; if (D.liq === 'ice' || r() < .4) L.lake(D.liq, q.x, q.z, q.R * .55, r, () => false); else L.river(D.liq, [q.x + Math.cos(a) * k, q.z + Math.sin(a) * k], [q.x, q.z], [q.x - Math.cos(a) * k, q.z - Math.sin(a) * k], 1, r, () => false); } for (const c of L.m.values()) c.deep = false; }
  const seen = L.flood(L.get(0, 0)); for (const c of [...L.m.values()]) if (!seen.has(c)) L.del(c);
  const wall = []; for (const c of L.m.values()) for (const [a, b] of N8) if (!L.get(c.x + a, c.z + b)) wall.push([c.x + a, c.z + b]);
  for (const [a, b] of wall) { if (L.get(a, b)) continue; let top = -99, low = false; for (const [p, q] of N8) { const f = L.get(a + p, b + q); if (f && !f.wall) { top = Math.max(top, f.h); if (q === -1) low = true; } } const c = L.add(a, b, top); c.wall = true; c.low = low; }
  return { D, L, rooms: rooms.filter(q => L.get(q.x, q.z) && !L.get(q.x, q.z).wall), r };
}

const Cave = {
  cur: null, back: null,
  make(isl) {
    this.drop(); const W = G.world, { D, L, rooms, r } = planCave(isl), ch = new Chunk(W, L.m.size + 4), at = c => W.tiles.get(tkey(CAVE_X + c.x, c.z)); Object.assign(ch, { key: 'cave:' + isl.key, isl: true, under: true, i: isl.i, j: isl.j, ring: isl.ring, biome: isl.biome, B: { ...isl.B, name: D.name, top: D.top, foes: D.foes }, cx: CAVE_X, cz: 0, seen: true, D, rooms });
    const old = W.saved[ch.key]; if (old && old.gone) for (const k in old.gone) if (old.gone[k] <= G.day) delete old.gone[k];
    for (const c of L.m.values()) { const x = CAVE_X + c.x, y = c.h * STEP, odd = (c.x + c.z) & 1, T = { x, z: c.z, h: y, kind: 'ground', col: odd ? D.top[0] : D.top[1], body: D.wall, bs: .6 }; if (c.wall) Object.assign(T, { kind: 'rock', h: y + (c.low ? .98 : 1.7 + hash(c.x, c.z, 4) * .7), col: mixc(D.wall, odd ? '#ffffff' : '#000000', .1), bs: 1 }); else if (c.liq === 'ice') Object.assign(T, { kind: 'ice', h: y - .1, col: odd ? '#bfeaff' : '#aee0fa' }); else if (c.liq) Object.assign(T, { kind: 'liq', liq: c.liq, h: y - LIQ_DROP, col: LIQ[c.liq].bed, fx: c.fx, fz: c.fz }); else if (c.ford) T.col = '#a09aa8'; T.feat = c.feat; ch.add(T).cell = c; }
    ch.flows(); const put = (c, k, o) => ch.addProp(at(c), k, o), E = rooms[rooms.length - 1], start = L.get(0, 0), open = q => [...L.m.values()].filter(c => !c.wall && !c.liq && !c.ford && Math.hypot(c.x - q.x, c.z - q.z) < q.R && !at(c).props.length), big = c => L.near(c, N8).filter(n => !n.wall && !n.liq).length === 8;
    put(start, 'ropeup', { exit: true }); const end = L.get(E.x, E.z), gz = [L.get(E.x, E.z), ...open(E)].find(c => c && !c.liq && big(c)) || end; ch.gold = put(gz, 'goldchest', { solid: true, r: .45, chest: 'gold', cid: 'gold' }); const ex = open(E).filter(c => c !== gz && Math.hypot(c.x - gz.x, c.z - gz.z) > 1.8); if (ex.length) put(r.pick(ex), 'ropeup', { exit: true });
    const side = rooms.slice(1, -1); if (side.length > 1) { const a = open(side[0]).filter(big), b = open(side[side.length - 1]).filter(big); if (a.length) put(r.pick(a), 'chest', { solid: true, r: .4, chest: 'wood', cid: 'wood' }); if (b.length) { const s = r() < .5 ? 'spring' : 'shrine'; put(r.pick(b), s, { solid: true, r: .5, poi: s }); } }
    for (const c of L.m.values()) { if (c.wall || c.liq || c.ford) continue; const t = at(c), edge = L.near(c, N8).some(n => n.wall), q = r(); if (t.props.length || Math.hypot(c.x, c.z) < 2) continue; if (edge && L.near(c).filter(n => !n.wall).length >= 3) { if (q < .2) put(c, r.pick(D.ore), { v: r(), rot: r() * TAU, s: .85 + r() * .3 }); else if (q < .3) put(c, 'glowcap', { v: r(), rot: r() * 6 }); } else if (q < .04 && big(c)) put(c, r.pick(D.ore), { v: r(), rot: r() * TAU }); else if (q > .93) put(c, r.pick(['pebble', 'bone', 'minimush']), { v: r(), rot: r() * 6 }); if (edge && q > .3 && q < .34) put(c, 'web', { rot: r() * 3 }); }
    for (const p of ch.props) if (p.type === 'glowcap') p.geo = GLOWCAP(D.glow); W.restore(ch); W.extra = ch; this.cur = ch; ch.home = false; return ch;
  },
  drop() { const ch = this.cur, W = G.world; if (!ch) return; W.sv(ch).r = ch.list.map(t => t.shown ? 1 : 0).join(''); for (const e of G.enemies.filter(e => e.sp === 'cave')) removeFoe(e); for (const t of ch.list) W.tiles.delete(tkey(t.x, t.z)); W.growing = W.growing.filter(g => g[1] !== ch && !(g[2] && g[2].ch === ch)); W.root.remove(ch.group); ch.free(); W.extra = null; this.cur = null; },
  wipe() { G.zones.forEach(z => G.scene.remove(z.m)); G.zones = []; G.shots.forEach(s => G.scene.remove(s.m)); G.shots = []; G.picks.forEach(p => { G.inv[p.k] = (G.inv[p.k] || 0) + p.n; G.scene.remove(p.m); }); G.picks = []; clearAllies(); },
  enter(p) {
    const P = G.player; if (G.space || P.dead || P.fly || G.hold > 0 || Reveal.cur) return; if (G.raid) { toast('围攻时顾不上下洞'); return; } this.back = { x: P.x, z: P.z, y: P.gy ?? P.y }; Sound.play('door'); G.hold = 9; P.vx = P.vz = 0; P.recall = 0; Input.keys = {}; Input.down = false; Cam.door = { x: p.x, y: p.t.y + .6, z: p.z };
    Cam.tween = { a: Cam.zoom, b: .78, t: 0, d: .8, done: () => Room.fade(() => { this.wipe(); const ch = this.make(p.ch); G.space = 'cave'; P.x = CAVE_X; P.z = 1; const t = G.world.tileAt(P.x, P.z); P.y = P.gy = t ? t.y : 0; P.cx = null; P.inv = 1.5; Cam.snap = true; Cam.door = { x: P.x, y: P.y + .6, z: P.z }; Cam.tween = { a: .7, b: 0, t: 0, d: 1.1, done: () => { } }; G.hold = .6; banner(ch.B.name); this.spawn(ch); if (G.gear.torch) { if (!G.torchOn) Gear.torch(); } else toast('里面黑得很，按 C 做一支火把再走'); }) };
  },
  spawn(ch) {
    const s = G.world.sv(ch); ch.alive = 0; if (s.clear && G.day - s.clear < 6) return; const W = G.world, pw = 1 + (ch.ring - 1) * .28; ch.rooms.forEach((q, i) => { if (!i) return; const last = i === ch.rooms.length - 1, n = last ? 3 : 1 + (hash(q.x, q.z, 8) * 2.4 | 0) + (ch.ring > 2 ? 1 : 0); for (let k = 0, tr = 0; k < n && tr < 40; tr++) { const a = rnd() * TAU, d = rnd() * q.R * .8, t = W.tileAt(CAVE_X + q.x + Math.cos(a) * d, q.z + Math.sin(a) * d); if (!t || t.liq || t.kind === 'rock' || !W.free(t.x, t.z, t.y, .34)) continue; const e = spawnFoe(ch.B.foes[(k + i) % ch.B.foes.length], t.x, t.z, pw); if (last) { e.home = ch; ch.alive++; if (!k) elite(e); } k++; } });
  },
  leave(now) {
    if (G.space !== 'cave') return; const P = G.player, go = () => { if (G.torchOn && SKY.n < .4) { G.torchOn = false; Gear.refresh(); } this.wipe(); const b = this.back; this.drop(); G.space = null; P.x = b.x; P.z = b.z; P.y = P.gy = b.y; P.vx = P.vz = 0; P.cx = null; P.inv = 2.2; Cam.snap = true; }; if (now) { go(); Cam.zoom = 0; Cam.tween = null; return; }
    if (G.hold > 0) return; Sound.play('door'); G.hold = 9; Room.fade(() => { go(); Cam.door = { x: P.x, y: P.y + .6, z: P.z }; Cam.zoom = .75; Cam.tween = { a: .75, b: 0, t: 0, d: 1.1, done: () => { } }; G.hold = .5; save(); });
  }
};
/* 头目：同种怪物的加大版，打倒后掉魔法水晶 */
function elite(e) { e.elite = true; e.hp = e.max = e.max * 3; e.dmg *= 1.3; e.r *= 1.35; }
const GLOWCAP = memo(c => build([cyl(.04, .05, .22, '#e8dcf0', .1, .11, 0, { seg: 7 }), ball(.15, c, .1, .25, 0, { sy: .6, glow: 1.3 }), cyl(.03, .04, .14, '#e8dcf0', -.16, .07, .1, { seg: 7 }), ball(.1, c, -.16, .16, .1, { sy: .6, glow: 1.3 }), ball(.06, c, .02, .06, -.18, { sy: .7, glow: 1.3 })]));
