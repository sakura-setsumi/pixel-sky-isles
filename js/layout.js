'use strict';
/* 平面图 → 可以行走的多层房屋。只算数据，不建模型。
   每一格 cell：type 为 floor 地面 / ramp 楼梯 / void 挑空；e 记录四边是什么：
   open 相通，door 门洞，wide 宽门洞，gate 通往室外，wall 隔墙，ext 外墙，rail 栏杆 */
const FH = 3.2, DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, OPP = { n: 's', s: 'n', e: 'w', w: 'e' }, DK = ['n', 'e', 's', 'w'];
const ck = (f, x, z) => f + ',' + x + ',' + z;
function parsePlan(src) {
  const rooms = [], stairs = [], gates = [];
  for (const line of src.split('\n')) {
    const m = /^\s*(-?\d+)\s+(.*)$/.exec(line); if (!m) throw new Error('平面图写错：' + line); const f = +m[1];
    for (const tok of m[2].split('|').map(s => s.trim())) {
      let q; if (q = /^>(-?\d+),(-?\d+),([nesw])$/.exec(tok)) stairs.push({ f, x: +q[1], z: +q[2], dir: q[3] });
      else if (q = /^@(-?\d+),(-?\d+)$/.exec(tok)) stairs.push({ f, x: +q[1], z: +q[2], spiral: true });
      else if (q = /^\+(-?\d+),(-?\d+),([nesw])$/.exec(tok)) gates.push({ x: +q[1], z: +q[2], dir: q[3] });
      else if (q = /^(\S+) (-?\d+),(-?\d+),(\d+),(\d+)([^:]*):\s*(.*)$/.exec(tok)) {
        const fl = q[6].trim().split(/\s+/).filter(Boolean), pick = c => (fl.find(s => s[0] === c) || '').slice(1);
        rooms.push({ name: q[1], f, x: +q[2], z: +q[3], w: +q[4], d: +q[5], round: fl.includes('o'), tall: fl.includes('t'), sky: fl.includes('y'), floor: pick('%'), roof: pick('^'), as: pick('~'), items: q[7].split(/\s+/).filter(Boolean).flatMap(s => { const [n, k] = s.split('*'); return Array(+k || 1).fill(n); }) });
      } else throw new Error('平面图写错：' + tok);
    }
  }
  return { rooms, stairs, gates };
}
/* 按房间用途补的陈设 */
const isKitchen = n => /厨|灶|伙房|膳|食堂|后厨|面包/.test(n), isBed = n => /卧|寝|眠|睡|客房|套房|舱$|通铺/.test(n);
const FILL_BY = { kitchen: ['counter', 'pantry', 'sink', 'hangpots', 'table', 'stool'], bed: ['nightstand', 'wardrobe', 'painting', 'lamp', 'plant'], sky: ['bench', 'flowerbed', 'hedge', 'stump'] };
const SKY_FILL = { snow: ['snowman', 'icepillar', 'logs'], sand: ['jars', 'brazier', 'statue'], road: ['crate', 'barrel'], void: ['crystalcluster', 'hugegem'], lava: ['brazier', 'statue'], cloud: ['bench', 'flowerbed', 'toro'], bamboo: ['toro', 'bonsai', 'bench'], sakura: ['toro', 'bonsai', 'bench'], crystal: ['crystalcluster', 'bench'], hill: ['flag', 'barrel', 'bench'] };

/* seed 只影响摆放位置；lv 决定东西多少 */
function planHouse(H, lv, seed = 0) {
  const { rooms, stairs, gates } = parsePlan(H.plan), cells = new Map(), get = (f, x, z) => cells.get(ck(f, x, z)), r = RNG(hash(lv, H.id.charCodeAt(0), seed + 77)), err = [];
  rooms.forEach((R, i) => {
    R.i = i; R.s = R.as ? HOMES[R.as] : H; R.cells = []; R.cx = R.x + (R.w - 1) / 2; R.cz = R.z + (R.d - 1) / 2; const lim = Math.max(R.w, R.d) <= 5 ? 1.3 : 1.12;
    for (let z = R.z; z < R.z + R.d; z++) for (let x = R.x; x < R.x + R.w; x++) {
      if (R.round && ((x - R.cx) / (R.w / 2)) ** 2 + ((z - R.cz) / (R.d / 2)) ** 2 > lim) continue; const k = ck(R.f, x, z); if (cells.has(k)) { err.push(`${R.name} 和 ${cells.get(k).room.name} 重叠`); continue; }
      const c = { f: R.f, x, z, y: R.f * FH, room: R, type: 'floor', e: {}, hung: {} }; cells.set(k, c); R.cells.push(c);
    }
  });
  for (const R of rooms) if (R.tall) for (const c of [...R.cells]) if (!get(R.f + 1, c.x, c.z)) cells.set(ck(R.f + 1, c.x, c.z), { f: R.f + 1, x: c.x, z: c.z, y: (R.f + 1) * FH, room: R, type: 'void', upper: true, e: {}, hung: {} });
  // 楼梯：直梯占五格，螺旋梯占 3×3
  const links = new Map(), lk = (c, d, v) => links.set(c.f + ',' + c.x + ',' + c.z + d, v), keep = c => { if (c) c.keep = true; else err.push('楼梯口没有落脚处'); };
  for (const S of stairs) {
    const hole = (x, z) => { const u = get(S.f + 1, x, z); if (!u) err.push(`${S.f + 1} 层在楼梯上方缺房间 ${x},${z}`); else if (u.type === 'floor') { u.type = 'void'; } };
    if (S.spiral) {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && b === 1) continue; const c = get(S.f, S.x + a, S.z + b); if (!c) { err.push('螺旋梯超出房间'); continue; } c.type = 'ramp'; c.ramp = { sp: true, x: S.x, z: S.z, pole: !a && !b }; if (!stairs.some(q => q.spiral && q.f === S.f + 1 && q.x === S.x && q.z === S.z)) hole(S.x + a, S.z + b); }
      const lo = get(S.f, S.x, S.z + 1), hi = get(S.f + 1, S.x, S.z + 1); keep(lo); keep(hi); keep(get(S.f, S.x, S.z + 2)); keep(get(S.f + 1, S.x, S.z + 2));
    } else {
      const [dx, dz] = DIR[S.dir]; for (let i = 0; i < 5; i++) { const c = get(S.f, S.x + dx * i, S.z + dz * i); if (!c) { err.push('楼梯超出房间'); continue; } c.type = 'ramp'; c.ramp = { dir: S.dir, i, last: i === 4 }; hole(c.x, c.z); }
      const lo = get(S.f, S.x - dx, S.z - dz), hi = get(S.f + 1, S.x + dx * 5, S.z + dz * 5); keep(lo); keep(hi); if (hi && hi.type !== 'floor' || lo && lo.type !== 'floor') err.push('楼梯口被占 ' + S.f + ':' + S.x + ',' + S.z); if (hi) lk(hi, OPP[S.dir], 1);
    }
  }
  const spiralAt = (f, x, z) => stairs.some(q => q.spiral && q.f === f && q.x === x && q.z === z);
  for (const S of stairs) if (S.spiral) { const lo = get(S.f, S.x, S.z + 1), hi = get(S.f + 1, S.x, S.z + 1); for (const [c, f] of [[lo, S.f], [hi, S.f + 1]]) if (c) { c.land = true; c.e.n = 'rail'; c.e.e = spiralAt(f, S.x, S.z) ? 'open' : 'rail'; c.e.w = spiralAt(f - 1, S.x, S.z) ? 'open' : 'rail'; c.e.quiet = true; } }
  // 四边
  for (const c of cells.values()) for (const d of DK) {
    if (c.e[d]) continue; const n = get(c.f, c.x + DIR[d][0], c.z + DIR[d][1]); let t;
    if (links.has(c.f + ',' + c.x + ',' + c.z + d)) t = 'open';
    else if (!n) t = c.type === 'ramp' && c.ramp.last && c.ramp.dir === d ? 'open' : 'ext';
    else if (c.type === 'ramp' && c.ramp.sp) t = n.type === 'ramp' && n.ramp.sp && n.room === c.room ? 'open' : n.land ? (n.x === c.x ? 'rail' : 'open') : 'rail';
    else if (n.type === 'ramp' && n.ramp.sp) t = 'rail';
    else if (c.type === 'ramp') { const q = c.ramp; t = d === q.dir ? 'open' : d === OPP[q.dir] ? (q.i ? 'open' : 'open') : 'rail'; }
    else if (n.type === 'ramp') { const q = n.ramp; t = q.i === 0 && d === q.dir ? 'open' : 'rail'; }
    else if (n.room === c.room) t = n.type === c.type ? 'open' : 'rail';
    else if (c.type === 'void' && n.type === 'void') t = 'wall'; else if (c.type === 'void' || n.type === 'void') { const v = c.type === 'void' ? c : n; t = v.upper ? 'rail' : 'wall'; } else t = 'wall';
    c.e[d] = t;
  }
  // 楼梯与别的房间交界处改为墙
  for (const c of cells.values()) for (const d of DK) { const n = get(c.f, c.x + DIR[d][0], c.z + DIR[d][1]); if (n && n.room !== c.room && c.e[d] === 'rail' && c.type !== 'void' && n.type !== 'void') c.e[d] = n.e[OPP[d]] = 'wall'; if (n && n.room !== c.room && c.type === 'void' && !c.upper && n.type !== 'void') c.e[d] = n.e[OPP[d]] = 'wall'; }
  // 相邻的房间自动开门，取共用墙的中间；大厅和庭院之间开宽门
  const doors = []; for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
    const A = rooms[i], B = rooms[j]; if (A.f !== B.f) continue; const E = [];
    for (const c of A.cells) if (c.type === 'floor') for (const d of DK) { const n = get(c.f, c.x + DIR[d][0], c.z + DIR[d][1]); if (n && n.room === B && n.type === 'floor' && c.e[d] === 'wall') E.push({ c, n, d }); }
    if (!E.length) continue; const m = E.reduce((s, e) => [s[0] + e.c.x / E.length, s[1] + e.c.z / E.length], [0, 0]), open = e => DK.filter(d => e.c.e[d] === 'open').length + DK.filter(d => e.n.e[d] === 'open').length;
    const v = e => Math.hypot(e.c.x - m[0], e.c.z - m[1]) + (open(e) < 4 ? 1.5 : 0); E.sort((a, b) => v(a) - v(b)); const e = E[0], big = Math.min(A.w * A.d, B.w * B.d) > 34 && (A.tall || B.tall || A.sky || B.sky), mate = big && E.find(q => q.d === e.d && Math.abs(q.c.x - e.c.x) + Math.abs(q.c.z - e.c.z) === 1);
    for (const q of mate ? [e, mate] : [e]) { q.c.e[q.d] = q.n.e[OPP[q.d]] = mate ? 'wide' : 'door'; q.c.keep = q.n.keep = true; } doors.push({ A, B, c: e.c, d: e.d, wide: !!mate, mate: mate ? mate.c : null });
  }
  // 通往室外的门
  const first = rooms.find(R => !R.f), exits = [], front = first.cells.filter(c => c.type === 'floor' && c.e.s === 'ext').sort((a, b) => Math.abs(a.x - first.cx) - Math.abs(b.x - first.cx) || b.z - a.z)[0]; if (!front) throw new Error(H.name + ' 没有正门');
  for (const g of [{ x: front.x, z: front.z, dir: 's' }, ...gates]) { const c = get(0, g.x, g.z); if (!c || c.type !== 'floor' || c.e[g.dir] !== 'ext') { err.push(`门的位置不对 ${g.x},${g.z},${g.dir}`); continue; } c.e[g.dir] = 'gate'; c.keep = true; const [dx, dz] = DIR[g.dir], out = { f: 0, x: c.x + dx, z: c.z + dz, y: 0, type: 'floor', room: c.room, out: true, gate: exits.length, e: { n: 'wall', e: 'wall', s: 'wall', w: 'wall' }, hung: {} }; out.e[OPP[g.dir]] = out.e[g.dir] = 'open'; if (cells.has(ck(0, out.x, out.z))) err.push('门外被挡住'); cells.set(ck(0, out.x, out.z), out); exits.push({ x: c.x, z: c.z, dir: g.dir, cell: c }); }

  /* 摆家具：靠墙的背对墙，摆在中间的朝南；任何时候都不堵门和楼梯 */
  const items = [], missing = [], solid = t => t === 'wall' || t === 'ext', inRoom = (c, d) => { const n = get(c.f, c.x + DIR[d][0], c.z + DIR[d][1]); return n && n.room === c.room && c.e[d] === 'open' ? n : null; };
  const okRoom = R => { const fl = R.cells.filter(c => c.type === 'floor' && !c.item); if (!fl.length) return false; const start = fl.filter(c => c.keep), seen = new Set(start), q = [...start]; while (q.length) { const c = q.pop(); for (const d of DK) { const n = inRoom(c, d); if (n && n.type === 'floor' && !n.item && !seen.has(n)) { seen.add(n); q.push(n); } } } const one = start.length && (() => { const s = new Set([start[0]]), p = [start[0]]; while (p.length) { const c = p.pop(); for (const d of DK) { const n = inRoom(c, d); if (n && n.type === 'floor' && !n.item && !s.has(n)) { s.add(n); p.push(n); } } } return start.every(c => s.has(c) || c.solo); })(); return one && fl.every(c => seen.has(c)) && items.every(i => !i.use || i.room !== R || i.cells.some(c => DK.some(d => seen.has(inRoom(c, d))))); };
  // 楼梯把房间天然隔开时，允许各自独立
  for (const R of rooms) { const st = R.cells.filter(c => c.type === 'floor' && c.keep); if (st.length > 1 && !okRoom(R)) for (const c of st.slice(1)) c.solo = true; }
  const LOCAL = { n: (i, j) => [i, j], e: (i, j) => [-j, i], s: (i, j) => [-i, -j], w: (i, j) => [j, -i] }, RY = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };
  const place = (R, raw, sig) => {
    const F = FURN[raw]; if (!F) throw new Error('缺少家具 ' + raw); const w = F.w || 1, d = F.d || 1, name = raw.replace(/_$/, '');
    if (F.s === 'hang') {
      const O = []; for (const c of R.cells) for (const dir of DK) { const L = []; let ok = true; for (let i = 0; i < w; i++) { const [a, b] = LOCAL[dir](i, 0), n = get(R.f, c.x + a, c.z + b); if (!n || n.room !== R || n.type !== 'floor' || !solid(n.e[dir]) || R.sky && n.e[dir] === 'ext' || n.hung[dir] || n.item && n.item.tall && n.item.dir === dir) { ok = false; break; } L.push(n); } if (ok) O.push({ L, dir, v: r() + (sig && dir === 'n' ? -.6 : dir === 's' ? .5 : 0) }); }
      if (!O.length) return false; O.sort((a, b) => a.v - b.v); const o = O[0], [dx, dz] = DIR[o.dir], it = { name, room: R, f: R.f, x: o.L.reduce((s, c) => s + c.x, 0) / w + dx * .37, z: o.L.reduce((s, c) => s + c.z, 0) / w + dz * .37, y: R.f * FH, ry: RY[o.dir], cells: [], hang: true }; o.L.forEach(c => c.hung[o.dir] = it); items.push(it); return true;
    }
    if (F.s === 'rug') { if (R.rug) return false; const s = Math.min(1, (R.w - 1) / w, (R.d - 1) / d); if (s < .45 || R.cells.some(c => c.type !== 'floor' && Math.abs(c.x - R.cx) < w * s / 2 + .5 && Math.abs(c.z - R.cz) < d * s / 2 + .5)) return false; R.rug = true; items.push({ name, room: R, f: R.f, x: R.cx, z: R.cz, y: R.f * FH, ry: 0, s, cells: [] }); return true; }
    const O = [], mid = F.s === 'mid'; for (const c of R.cells) for (const dir of mid ? ['n'] : DK) {
      const L = []; let ok = true, near = 0; for (let j = 0; j < d && ok; j++) for (let i = 0; i < w; i++) { const [a, b] = LOCAL[dir](i, j), n = get(R.f, c.x + a, c.z + b); if (!n || n.room !== R || n.type !== 'floor' || n.item || n.keep) { ok = false; break; } if (!mid && !j && (!solid(n.e[dir]) || F.s === 'back' && n.hung[dir])) { ok = false; break; } if (mid) near += DK.filter(q => n.e[q] !== 'open').length; L.push(n); }
      if (!ok) continue; const x = L.reduce((s, q) => s + q.x, 0) / L.length, z = L.reduce((s, q) => s + q.z, 0) / L.length, off = dir === 'n' || dir === 's' ? Math.abs(x - R.cx) : Math.abs(z - R.cz);
      O.push({ L, dir, x, z, v: mid ? (w * d > 1 && sig ? Math.hypot(x - R.cx, z - R.cz) + r() * .5 : r() * 3 + near * (R.sky ? .2 : .5)) : F.s === 'back' && sig && w > 1 ? (dir === 'n' ? 0 : dir === 's' ? 1.4 : .7) + off * .15 + r() * .3 : r() + (dir === 's' ? .4 : 0) });
    }
    O.sort((a, b) => a.v - b.v); for (const o of O.slice(0, sig ? 40 : 10)) { const it = { name, use: F.use, room: R, f: R.f, x: o.x, z: o.z, y: R.f * FH, ry: RY[o.dir], dir: o.dir, cells: o.L, tall: F.s === 'back' }; o.L.forEach(c => c.item = it); items.push(it); if (okRoom(R)) return true; o.L.forEach(c => c.item = null); items.pop(); } return false;
  };
  const order = n => { const F = FURN[n]; if (!F) throw new Error('缺少家具 ' + n); return F.s === 'rug' ? 9 : F.s === 'hang' ? 1 : (F.use ? 100 : 0) + (F.w || 1) * (F.d || 1) * 10; };
  for (const R of rooms) for (const n of [...R.items].sort((a, b) => order(b) - order(a))) if (!place(R, n, true)) missing.push(R.name + ':' + n);
  // 家家都有衣架和 64 格储物箱：先找卧室，再找离正门近的房间
  if (/^[bmg]\d+$/.test(H.id)) { const L = rooms.filter(R => !R.sky), bed = R => isBed(R.name) || R.items.some(n => /bed|hammock|futon/.test(n)) ? 0 : 1; for (const [n, S] of [['clothes', [...L].sort((a, b) => Math.abs(a.f) - Math.abs(b.f) || bed(a) - bed(b))], ['storage', [...L].sort((a, b) => Math.abs(a.f) - Math.abs(b.f) || a.i - b.i)]]) if (!S.some(R => place(R, n, true))) missing.push('整栋:' + n); }
  for (const R of rooms) {
    const area = R.cells.filter(c => c.type === 'floor').length, used = R.cells.filter(c => c.item).length, goal = area * (lv < 3 ? .5 : R.sky ? .24 : area > 60 ? .3 : .38), pool = R.sky ? (R.f ? [] : SKY_FILL[H.land] || FILL_BY.sky) : isKitchen(R.name) ? FILL_BY.kitchen : isBed(R.name) ? [...FILL_BY.bed, ...R.s.fill] : R.s.fill; let have = used; const cnt = {};
    const cap = area > 60 ? 4 : 2; for (let k = 0; k < 7 * cap && pool.length && have < goal; k++) { const n = pool[(k + R.i) % pool.length]; if ((cnt[n] || 0) >= cap) continue; if (place(R, n)) { cnt[n] = (cnt[n] || 0) + 1; const F = FURN[n]; have += F.s === 'hang' ? 0 : (F.w || 1) * (F.d || 1); } }
    if (!R.sky && R.f >= 0 && lv > 4) place(R, r() < .5 ? 'painting' : 'sconce');
  }
  // 根据房子内部构造（房间面积、房间数、楼层数、陈设密度）动态计算室内空间尺度
  const inRooms = rooms.filter(R => !R.sky);
  const floorCells = inRooms.reduce((a, R) => a + R.cells.filter(c => c.type === 'floor').length, 0);
  const usedCells = inRooms.reduce((a, R) => a + R.cells.filter(c => c.item).length, 0);
  const density = floorCells ? usedCells / floorCells : 0;
  const maxArea = inRooms.reduce((a, R) => Math.max(a, R.w * R.d), 0);
  const floors = [...new Set(rooms.map(R => R.f))].sort((a, b) => a - b);
  const bySize = clamp((Math.sqrt(maxArea) - 4.5) * .055, 0, .28);
  const byStruct = clamp((rooms.length - 1) * .018 + (floors.length - 1) * .045, 0, .16);
  const byCrowding = clamp((density - .28) * .35, 0, .12);
  const scale = +(1 + clamp(bySize + byStruct + byCrowding, 0, .48)).toFixed(3);
  const sy = +(1 + (scale - 1) * .55).toFixed(3);
  return { H, lv, t: tierOf(lv), rooms, stairs, cells, items, missing, err, exits, doors, get, floors, scale, sy };
}

/* 某一格地面的高度（楼梯随位置变化） */
function groundOf(c, x, z) {
  if (c.type !== 'ramp') return c.y; const q = c.ramp;
  if (q.sp) { let a = Math.atan2(x - q.x, z - q.z); if (a < 0) a += TAU; return c.y + FH * clamp((a - .3927) / 5.4978, 0, 1); }
  const [dx, dz] = DIR[q.dir], u = (x - c.x) * dx + (z - c.z) * dz; return c.y + FH * clamp((q.i + .5 + u) / 5, 0, 1);
}
/* 站在高度 y 时，(x,z) 处脚下是哪一格：取够得着的最高一层 */
function cellUnder(R, x, z, y, a = Math.round(x), b = Math.round(z)) {
  let best = null, h = -1e9;
  for (const f of R.floors) { const c = R.cells.get(ck(f, a, b)); if (!c || c.type === 'void') continue; const g = groundOf(c, x, z); if (g <= y + .62 && g > h) { h = g; best = c; } }
  return best;
}
const BLOCK = { wall: 1, ext: 1, rail: 1 };
/* 能否站在这里：不穿墙、不穿家具、不翻栏杆 */
function houseFree(R, x, z, y, r, wallsOnly) {
  const c0 = cellUnder(R, x, z, y); if (!c0) return false; const cx = Math.round(x), cz = Math.round(z);
  const hit = (x0, x1, z0, z1) => { const dx = x - clamp(x, x0, x1), dz = z - clamp(z, z0, z1); return dx * dx + dz * dz < r * r; };
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const c = a || b ? cellUnder(R, clamp(x, cx + a - .5, cx + a + .5), clamp(z, cz + b - .5, cz + b + .5), y, cx + a, cz + b) : c0; if (!c) continue; const X = c.x, Z = c.z;
    if (c.item && !wallsOnly && hit(X - .4, X + .4, Z - .4, Z + .4)) return false; if (c.ramp && c.ramp.pole && hit(X - .1, X + .1, Z - .1, Z + .1)) return false;
    for (const d of DK) {
      const t = c.e[d]; if (t === 'open' || t === 'wide' || wallsOnly && t === 'rail') continue; const [dx, dz] = DIR[d], w = .06, L = BLOCK[t] ? [[-.5, .5]] : [[-.5, -.38], [.38, .5]];
      for (const [p, q] of L) if (dx ? hit(X + dx * .5 - w, X + dx * .5 + w, Z + p, Z + q) : hit(X + p, X + q, Z + dz * .5 - w, Z + dz * .5 + w)) return false;
    }
  }
  return true;
}
