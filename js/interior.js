'use strict';
/* 室内：进出门、上下楼、屋内碰撞、互动 */
const ROOM_X = 3000;
const mixc = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

/* 野外建筑：风格与平面图见 homes.js 的 HUT_PLAN，每座有一只宝箱 */
const HUTS = {
  hunter: { name: '猎人空屋', wk: 'spear' }, inn: { name: '半路酒馆', wk: 'hammer' }, workshop: { name: '废弃工坊', wk: 'wrench' }, library: { name: '无人书阁', wk: 'book' },
  temple: { name: '沙中小殿', wk: 'staff' }, icehut: { name: '冰窟小屋', wk: 'wand' }, watch: { name: '观云塔', wk: 'gun' }, castle: { name: '无主要塞', wk: 'sword' },
  tea: { name: '落樱茶舍', wk: 'wand' }, tide: { name: '听潮小屋', wk: 'gun' }, witch: { name: '沼泽巫屋', wk: 'staff' }
};
/* 门口插着骷髅牌的屋子里有东西守着 */
const HUT_FOES = { hunter: ['spider', 'cavebat'], inn: ['skeleton', 'cavebat', 'mimic'], workshop: ['spider', 'skeleton', 'firebat'], library: ['lantern', 'skeleton'], temple: ['skeleton', 'scorpion'], icehut: ['snowman', 'wolf', 'cavebat'], watch: ['cavebat', 'skeleton', 'bee'], castle: ['skeleton', 'golem', 'skeleton'], tea: ['lantern', 'cavebat'], tide: ['crab', 'cavebat'], witch: ['frog', 'sporecap', 'spider'] };
const HUT_BIOME = { grass: ['hunter', 'inn'], forest: ['hunter', 'inn', 'watch'], desert: ['temple', 'workshop'], mushroom: ['inn', 'library'], snow: ['icehut', 'watch'], lava: ['workshop', 'temple'], crystal: ['library', 'watch'], ruins: ['library'], sakura: ['tea', 'tea', 'inn'], coral: ['tide', 'tide', 'hunter'], swamp: ['witch', 'witch', 'inn'] };
const HUT_GEO = {}, hutHome = k => { const [s, roof, plan] = HUT_PLAN[k]; return { ...HOMES[s], id: k, name: HUTS[k].name, rc: roof, plan }; };
const hutGeo = k => HUT_GEO[k] || (HUT_GEO[k] = houseGeo(null, 0, { plan: planHouse(hutHome(k), k === 'castle' ? 14 : 6), width: k === 'castle' ? 3 : 2.3 }));

/* 每种房子的光线：[阳光, 环境光, 地面反光, 阳光色, 随身灯, 灯色] */
const MOOD = {
  drafty: [1.6, 2.1, '#e8d8c0', '#fff3df', 2, '#ffcf8a'], warm: [1.3, 2.2, '#f3dcc0', '#ffe8c8', 4, '#ffc27a'], dusk: [.9, 1.9, '#d8b8e8', '#ffd0a8', 5, '#ffb070'], green: [1.4, 2.2, '#cfe8b8', '#f4ffdc', 2.5, '#ffe28a'], plain: [1.4, 2.3, '#e6e2dc', '#fff3df', 2.5, '#ffcf8a'],
  ember: [.8, 1.7, '#e0a080', '#ffd0a0', 6.5, '#ff9a4a'], pink: [1.3, 2.4, '#ffd6e8', '#fff0f4', 3, '#ffb0d0'], night: [.7, 1.8, '#a8b0f0', '#b8c4ff', 4, '#b8c0ff'], steel: [1.5, 2.1, '#cfd8e8', '#eef4ff', 2.5, '#ffd9a0'], sunny: [1.8, 2.5, '#fbeccc', '#fff3d8', 1.5, '#ffe0a0'],
  cold: [1.3, 2.3, '#cfe8fb', '#e8f6ff', 2.5, '#bfe8ff'], lab: [1.3, 2.4, '#dce8f4', '#f4faff', 2, '#dff4ff'], toxic: [.9, 1.9, '#b8dc9a', '#eaffc8', 4, '#b8ff7a'], sky: [1.8, 2.5, '#e4f0ff', '#ffffff', 1.5, '#fff0c0'], lava: [.6, 1.55, '#e07a50', '#ffb080', 7, '#ff7a3a'],
  neon: [.9, 2, '#b8d0f0', '#ffe0f0', 4, '#ff8ac0'], crimson: [.7, 1.7, '#c87a80', '#ffc8a8', 6, '#ff9a5a'], violet: [1, 2.1, '#d8c8ff', '#f0e8ff', 4, '#d0a8ff'], holy: [1.8, 2.4, '#fff0d0', '#fff6e0', 3, '#ffe6a0'], pinkday: [1.6, 2.4, '#ffe0e8', '#fff4f0', 2, '#ffd0c0'],
  elf: [1.2, 2.1, '#c0f0d0', '#e8ffe0', 4, '#a8ffc8'], storm: [.8, 1.9, '#a8b8d8', '#c8d8ff', 4, '#a8d0ff'], cyber: [.7, 1.75, '#8ab0e8', '#b0d8ff', 5, '#6ae0ff'], void: [.6, 1.7, '#8a70d0', '#c0a8ff', 6, '#c58bff'], starry: [1, 2.1, '#c0ccff', '#dfe8ff', 4, '#c8d8ff'], tomb: [.9, 1.8, '#e0b888', '#ffe0a8', 6, '#ffb060']
};
const HOME_SKY = { lava: '#c8705a', void: '#3a2f6a', crystal: '#a89ce8', snow: '#bfe0f6', cloud: '#a8d4fa', sky: '#a0e0e8', sakura: '#ffc8d8', mushroom: '#b8a0e8', sand: '#f4d8a0', road: '#9ab0c8' };
const outYaw = d => Math.atan2(DIR[d][0], DIR[d][1]); // 从门里往外看的朝向

const Room = {
  cur: null, back: null, entry: 0,
  /* src 为空是自己的庇护所，否则是野外建筑的地物 */
  make(src) {
    this.drop(); const S = G.shelter, e = src ? { ...HUTS[src.hut], wcol: '#dfe6f0' } : S.e, R = src ? planHouse(hutHome(src.hut), src.hut === 'castle' ? 14 : 6, hash(src.x, src.z, 3) * 999 | 0) : planOf(S.d.id);
    R.e = e; R.src = src; R.home = !src; R.group = new THREE.Group(); R.group.position.x = ROOM_X; G.world.root.add(R.group); this.opened = !!src && this.looted(src);
    for (const c of R.cells.values()) c.tile = { x: ROOM_X + c.x, z: c.z, y: c.y, h: c.y, kind: 'ground', props: [], shown: true, ch: R, cell: c };
    R.blocks = []; this.put(R, houseShell(R)); this.put(R, houseFurn(R, e), true); R.vista = new THREE.Group(); for (const g of houseVista(R)) R.vista.add(meshOf(g, TOY, false)); R.group.add(R.vista);
    this.cur = R; this.level = null; this.name = null; return R;
  },
  put(R, L, furn) { for (const [f, g] of L) { const m = meshOf(g); m.castShadow = false; m.userData = { f, furn }; R.blocks.push(m); R.group.add(m); } },
  /* 屋内的守卫：清空之后才能开箱，之后不再出现 */
  hostile(src) { return !!src && (src.hostile || src.hut === 'castle') && !(G.world.sv(src.ch).rooms || []).includes(src.idx); },
  guard(R, src) {
    if (!this.hostile(src)) return; const L = HUT_FOES[src.hut], ring = src.ch.ring, big = src.hut === 'castle', n = big ? 7 : Math.min(5, 2 + ring), g = R.exits[this.entry], spots = [...R.cells.values()].filter(c => c.type === 'floor' && !c.out && !c.item && !c.keep && Math.hypot(c.x - g.x, c.z - g.z) > 3.4);
    for (let k = 0; k < n && spots.length; k++) { const c = spots.splice(rnd() * spots.length | 0, 1)[0], e = spawnFoe(L[k % L.length], ROOM_X + c.x, c.z, 1 + (ring - 1) * .28); e.t = 1.2 + rnd(); if (big && !k) elite(e); }
  },
  fight() { return G.enemies.some(e => e.sp === 'room'); },
  felled() { const R = this.cur; if (!R || !R.src || this.fight()) return; const s = G.world.sv(R.src.ch); (s.rooms = s.rooms || []).push(R.src.idx); toast('屋里安静下来，宝箱可以打开了'); Sound.play('level'); save(); },
  drop() { const R = this.cur; if (!R) return; for (const e of G.enemies.filter(e => e.sp === 'room')) removeFoe(e); G.world.root.remove(R.group); R.group.traverse(m => m.geometry && m.geometry.dispose()); R.blocks = R.vista = R.group = null; for (const c of R.cells.values()) c.tile = null; this.cur = null; },
  looted(src) { return (G.world.sv(src.ch).loot || []).includes(src.idx); },
  openLoot() { this.opened = true; const R = this.cur; R.blocks = R.blocks.filter(m => { if (!m.userData.furn) return true; R.group.remove(m); m.geometry.dispose(); return false; }); this.put(R, houseFurn(R, R.e), true); this.level = null; this.update(); },

  /* ---- 屋里的地面与碰撞 ---- */
  footY() { const P = G.player; return P ? P.gy ?? P.y : 0; },
  tileAt(x, z, y = this.footY()) { const c = cellUnder(this.cur, x - ROOM_X, z, y); if (!c || !c.tile) return null; c.tile.y = groundOf(c, x - ROOM_X, z); return c.tile; },
  free(x, z, y, r, o = {}) { if (!houseFree(this.cur, x - ROOM_X, z, y, r)) return false; return !(o.shown && (cellUnder(this.cur, x - ROOM_X, z, y) || {}).out); },
  clear(x, z, y, r = .1) { return houseFree(this.cur, x - ROOM_X, z, y, r, true); },
  /* 朝哪个方向最空旷，给演出镜头用 */
  open(x, z, y, max = 3) { let b = [0, 0]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; let d = 0; while (d < max && this.clear(x + Math.sin(a) * (d + .25), z + Math.cos(a) * (d + .25), y, .2)) d += .25; if (d > b[1]) b = [a, d]; } return b; },

  /* ---- 门：每座房子可以有好几道，外面和里面一一对应 ---- */
  doors(src) { return src ? src.doors : G.shelter.doors; },
  /* 门外能站的地方 */
  outside(src, i) {
    const D = this.doors(src)[i], [dx, dz] = DIR[D.dir], ox = src ? src.x : 0, oz = src ? src.z : 0, W = G.world, r = G.player.r, y0 = src ? src.t.y : 0, bx = ox + D.x + dx * .75, bz = oz + D.z + dz * .75;
    for (let k = 0; k < 40; k++) { const a = k * 2.4, d = Math.sqrt(k) * .42, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d, t = W.tileAt(x, z); if (t && !t.liq && t.shown && Math.abs(t.y - y0) < 1.3 && W.free(x, z, t.y, r)) return { x, z, y: t.y }; } return null;
  },
  /* 进门：镜头由远推近到门口，再切成平视 */
  enter(src, i = 0) {
    const S = G.shelter, P = G.player; if (G.inside || G.space || P.dead || P.fly || G.hold > 0 || Reveal.cur) return; if (!src && S.d.broken && G.raid) { toast('庇护所已经被攻破'); return; }
    if (src && G.raid) { toast('围攻时顾不上进屋'); return; }
    const D = this.doors(src)[i], [dx, dz] = DIR[D.dir], ox = src ? src.x : 0, oz = src ? src.z : 0, y = P.gy ?? P.y, yaw = outYaw(D.dir), vx = ox + D.vx, vz = oz + D.vz; this.back = this.outside(src, i) || { x: P.x, z: P.z, y }; this.entry = i;
    Sound.play('door'); Input.keys = {}; Input.down = false; Look.lock(); G.hold = 9; P.vx = P.vz = 0; P.recall = 0; P.walkTo = { x: vx + dx * .45, z: vz + dz * .45, a: yaw + Math.PI };
    Cam.door = { x: vx, y: this.back.y + .75, z: vz, yaw }; Cam.tween = { a: Cam.zoom, b: 1, t: 0, d: .95, done: () => {
      this.fade(() => { Cave.wipe(); const R = this.make(src), g = R.exits[i]; P.walkTo = null; G.inside = true; clearAllies(); P.x = ROOM_X + g.x + DIR[g.dir][0] * .1; P.z = g.z + DIR[g.dir][1] * .1; P.y = P.gy = 0; P.vy = 0; Look.yaw = yaw; Look.pitch = -.04; P.a = yaw + Math.PI; P.cx = null; if (src) this.guard(R, src); G.hold = 0; P.inv = 1.5; document.body.classList.add('inside'); banner(R.H.name); this.update(); if (this.fight()) { Sound.play('raid'); toast('屋里有东西！'); } });
    } };
  },
  /* 出门：从门口开始，平滑拉远回到原来的高空视角；从哪道门出去，就站在哪道门外 */
  leave(now, i) {
    const P = G.player; if (!G.inside) return; const R = this.cur, src = R.src, k = i ?? this.entry, D = this.doors(src)[k];
    const go = () => { if (!G.inside) return; Cave.wipe(); G.inside = false; const b = i == null ? this.back : this.outside(src, i) || this.back; P.x = b.x; P.z = b.z; P.y = P.gy = b.y; P.vx = P.vz = 0; P.a = outYaw(D.dir); P.cx = null; P.inv = 2.2; Cam.snap = true; Look.unlock(); document.body.classList.remove('inside'); $('#where').textContent = ''; this.drop(); };
    if (now) { go(); Cam.zoom = 0; Cam.tween = null; G.hold = 0; return; }
    if (G.hold > 0) return; Sound.play('door'); G.hold = 9; this.fade(() => { go(); Cam.door = { x: (src ? src.x : 0) + D.vx, y: P.y + .75, z: (src ? src.z : 0) + D.vz, yaw: outYaw(D.dir) }; Cam.zoom = 1; Cam.tween = { a: 1, b: 0, t: 0, d: 1.25, done: () => { } }; G.hold = .7; });
  },
  fade(f) { const e = $('#fade'); e.classList.add('on'); setTimeout(() => { f(); e.classList.remove('on'); }, 200); },
  /* 每帧：显示附近的楼层，换房间时报出房间名 */
  update() {
    const R = this.cur, P = G.player; if (!R || !R.group) return; const c = cellUnder(R, P.x - ROOM_X, P.z, this.footY()); if (!c) return; const f = clamp(Math.round(P.y / FH), R.floors[0], R.floors[R.floors.length - 1]), sky = !!c.room.sky, key = f + (sky ? 'y' : '');
    if (key !== this.level) { this.level = key; for (const m of R.blocks) { const q = m.userData.f; m.visible = sky ? q >= 0 : Math.abs(q - f) <= 1; m.castShadow = !!m.userData.furn && q === f; } R.vista.visible = f >= 0; }
    this.under = f < 0; this.sky = sky; if (c.room.name !== this.name && !c.out) { this.name = c.room.name; const w = $('#where'); w.textContent = R.rooms.length > 1 ? c.room.name : ''; }
  },
  target() {
    const P = G.player, R = this.cur, y = this.footY(); let b = null, bd = 9; for (const it of R.items) if (it.use && Math.abs(it.y - y) < 1) for (const c of it.cells) { const d = Math.hypot(ROOM_X + c.x - P.x, c.z - P.z), face = Math.cos(angDiff(Look.yaw + Math.PI, Math.atan2(ROOM_X + c.x - P.x, c.z - P.z))), s = d - face * .8; if (d < 1.7 && face > .2 && s < bd && this.clear((P.x + ROOM_X + c.x) / 2, (P.z + c.z) / 2, y, .02)) { bd = s; b = it; } }
    if (!b) { for (let i = 0; i < R.exits.length; i++) { const g = R.exits[i], [dx, dz] = DIR[g.dir]; if (Math.abs(y) < .5 && Math.abs(P.x - ROOM_X - g.x) < .8 && Math.abs(P.z - g.z) < .8 && -Math.sin(Look.yaw) * dx - Math.cos(Look.yaw) * dz > .3) return { anchor: { x: ROOM_X + g.x, z: g.z, y }, text: '出门', run: () => this.leave(false, i) }; } return null; }
    const anchor = { x: ROOM_X + b.x, y: b.y, z: b.z };
    const S = G.shelter; if (b.use === 'loot' && (!R.src || this.looted(R.src))) return null; if (b.use === 'loot' && this.fight()) return { anchor, lockedChest: true, text: '宝箱被守着', run: () => { Sound.play('no'); toast(`屋里还剩 ${G.enemies.filter(e => e.sp === 'room').length} 个敌人`); } }; if (!R.home && /desk|rack|wear|box/.test(b.use)) return null;
    const action = { loot: { text: '打开宝箱', run: () => { const s = G.world.sv(R.src.ch), big = R.src.hut === 'castle'; (s.loot = s.loot || []).push(R.src.idx); this.openLoot(); Sound.play('chest'); burst(ROOM_X + b.x, .8, b.z, 26, '#ffd84a', 3); if (rnd() < .25) givePrint(rollPrint(R.src.ch.ring + (big ? 3 : 0), big)); const pool = R.src.ch.B.props.map(x => PROPS[x[0]].drop[0]); for (let i = 0; i < (big ? 12 : 6); i++) { const k = i % 5 ? rnd.pick(pool) : 'meal'; G.inv[k] = (G.inv[k] || 0) + 1; } G.inv.shard = (G.inv.shard || 0) + (big ? 2 : 1); Sound.play('pick'); toast('收获了一批材料和魔法水晶', null, 'shard'); save(); } }, bed: { text: '休息', run: () => sleep() }, desk: { text: '翻看图纸', run: () => { UI.tab = 'prints'; UI.open('shelter'); } }, rack: { text: '挑选武器', run: () => UI.open('arms') }, wear: { text: '换衣服', run: () => UI.open('wear') }, box: { text: '打开储物箱', run: () => UI.open('box') },
      stove: { text: '用灶台做菜（每次多得一份）', run: () => UI.open('craft', { ctab: 'food', bonus: true }) } }[b.use];
    return action && { ...action, anchor };
  }
};
