'use strict';
/* 庇护所：外观来自 house.js；牧场；围攻 */
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const build2 = (n, x, z) => MODELS[n](0).map(p => (p.x += x, p.z += z, p.y += .1, p));

class Shelter {
  constructor(data) {
    this.d = Object.assign({ id: 'b1', q: 0, best: 1, hp: null, broken: false, prints: [], animals: [], track: null, yield: {} }, data);
    const peak = this.d.printPeak ||= {};
    for (const p of [this.d, ...this.d.prints]) peak[p.id] = Math.max(peak[p.id] || 0, p.q || 0);
    this.x = 0; this.z = 0; this.group = new THREE.Group(); G.scene.add(this.group); this.pop = 1; this.t = 0; this.mat = toyMat();
    this.penG = new THREE.Group(); this.yieldG = new THREE.Group(); this.postG = new THREE.Group(); this.group.add(this.penG, this.yieldG, this.postG); this.posts = []; this.beasts = []; this.rebuild(true);
    if (this.d.hp == null) this.d.hp = this.maxHp;
  }
  get e() { return CAT[this.d.id]; }
  get lv() { return this.e.lv; }
  get best() { return this.d.best; }
  get def() { return SHELTERS[this.e.fam]; }
  /* 正门外的落脚点 */
  get front() { return { x: this.doors[0].x, z: this.hd + 1.2 }; }
  get value() { return this.def.val(this.lv, QUALITY[this.d.q].mult); }
  get maxHp() { return Math.round((160 + this.lv * 60) * (1 + this.d.q * .2) * (this.e.fam === 'fort' ? 2 : 1)); }
  fx(k) { return !this.d.broken && this.def.fx === k ? this.value : 0; }
  covers(x, z, r) { return Math.abs(x - this.x) < this.hw + r && Math.abs(z - this.z) < this.hd + r; }
  dist(x, z) { return Math.hypot(Math.max(0, Math.abs(x - this.x) - this.hw), Math.max(0, Math.abs(z - this.z) - this.hd)); }
  near(o, r = 1.7) { if (G.inside && o === G.player) return Room.cur.home; return this.dist(o.x, o.z) < r; }
  /* 站在主岛上（或者就在家里）：换房子、修理、做探索工具都行 */
  get here() { const P = G.player; if (G.inside) return !!Room.cur.home; if (G.space || P.fly) return false; const t = G.world.tileAt(P.x, P.z); return !!(t && t.ch.home); }
  get capacity() { return 2 + (this.lv >> 1) + (this.fx('ranch') ? Math.floor(1 + this.value * 2) : 0); }

  rebuild(instant) {
    if (this.mesh) { this.group.remove(this.mesh); this.mesh.geometry.dispose(); }
    const s = shelterGeo(this.d.id, this.d.q);
    this.mesh = meshOf(s.geo, this.mat); this.mesh.visible = false; this.group.add(this.mesh); this.hw = s.hw; this.hd = s.hd; this.h = s.h; this.doors = s.doors; this.pop = instant ? 1 : 0;
    this.mat.color.set(this.d.broken ? '#8a8080' : '#ffffff');
    for (const p of G.world.island(0, 0).props) if (!p.gone && !p.pad && (this.covers(p.x, p.z, .5) || this.doors.some(d => Math.hypot(p.x - d.x - DIR[d.dir][0] * .8, p.z - d.z - DIR[d.dir][1] * .8) < 1.1))) {
      if (p.chest) { continue; } G.world.removeProp(p, PROPS[p.type] ? G.day + 3 : 0);
    }
    if (this.best >= 5) this.lightHome(instant);
    const k = 1.6 + this.lv * .04, c = 9.2; this.pen = { x: -c, z: c, k };
    this.penG.clear();
    const n = Math.max(3, Math.round(k * 2));
    for (let i = 0; i < n; i++) for (const s2 of [0, 1, 2, 3]) {
      if (s2 === 0 && i === (n >> 1)) continue;
      const m = meshOf(geo('fence')); const u = -k + i * (2 * k / n); m.scale.x = 2 * k / n;
      if (s2 === 0) m.position.set(this.pen.x + u, 0, this.pen.z - k); if (s2 === 1) m.position.set(this.pen.x + u, 0, this.pen.z + k);
      if (s2 === 2) { m.position.set(this.pen.x - k, 0, this.pen.z - u); m.rotation.y = Math.PI / 2; } if (s2 === 3) { m.position.set(this.pen.x + k, 0, this.pen.z - u); m.rotation.y = Math.PI / 2; }
      this.penG.add(m);
    }
    const tr = meshOf(geo('trough')); tr.position.set(this.pen.x - k + .6, 0, this.pen.z + k - .5); this.penG.add(tr);
    this.syncBeasts(); this.syncYield(); this.setPosts(); if (G.farm && Farm.g) Farm.clear();
    const p = G.player; if (p && this.covers(p.x, p.z, p.r)) { p.x = this.front.x; p.z = this.front.z; }
  }
  /* 门前、牧场边和四条路口的灯，样式跟着房子走 */
  setPosts() {
    for (const m of this.postG.children) m.geometry.dispose(); this.postG.clear(); this.posts = []; const g = build(postParts(this.d.id)), f = this.hd + 2.6, P = this.pen;
    for (const [x, z] of [[-1.7, f], [1.7, f], [1.6, 12], [-12, -1.6], [12, 1.6], [-1.6, -12], [P.x + P.k + .7, P.z - P.k - .6], [6.6, 6.4]]) { const t = G.world.tileAt(x, z); if (!t || t.liq || t.props.some(p => !p.gone && (p.solid || p.pad || p.gate))) continue; const m = meshOf(g, this.mat); m.position.set(x, t.h, z); m.userData.t = t; this.postG.add(m); this.posts.push([x, z, t.h]); } this.pp = 0;
  }
  /* 牧场地上等着捡的副产品 */
  syncYield() {
    this.yieldG.clear(); const L = Object.entries(this.d.yield).flatMap(([k, n]) => Array(Math.min(n, 6)).fill(k)); L.slice(0, 16).forEach((k, i) => { const m = meshOf(geo('i_' + k)), a = i * 2.4, d = Math.sqrt((i + .5) / 16) * (this.pen.k - .45); m.scale.setScalar(.42); m.position.set(this.pen.x + Math.cos(a) * d, .02, this.pen.z + Math.sin(a) * d); m.rotation.y = a; this.yieldG.add(m); });
  }
  /* 过了 days 天：吃饱的动物按各自的节奏产出，饿着的慢一半多 */
  ripen(days) {
    let got = false; for (const a of this.d.animals) { if (a.baby) continue; const D = ANIMALS[a.k]; a.p = (a.p || 0) + days / D.every * (a.full ? 1 : .4) * (1 + this.fx('ranch')); while (a.p >= 1) { a.p--; const cap = this.d.animals.filter(b => b.k === a.k).length * D.n * 6; if ((this.d.yield[D.give] || 0) < cap) { this.d.yield[D.give] = (this.d.yield[D.give] || 0) + D.n; got = true; } } }
    if (got) this.syncYield(); return got;
  }
  collect() { const P = G.player, p = this.pen; if (G.inside || G.space || P.dead || Math.abs(P.x - p.x) > p.k + .8 || Math.abs(P.z - p.z) > p.k + .8) return; let any = false; for (const k in this.d.yield) { let n = this.d.yield[k]; const b = Math.ceil(n / 6); while (n > 0) { const m = Math.min(b, n); dropPick(k, p.x + (rnd() - .5) * p.k * 1.4, p.z + (rnd() - .5) * p.k * 1.4, m); n -= m; any = true; } } if (any) { this.d.yield = {}; this.syncYield(); for (const q of G.picks) q.pen = true; } }
  /* 照亮整座家园岛 */
  lightHome(instant) { for (const t of G.world.island(0, 0).list) if (!t.shown) { if (instant) t.ch.show(t, true); else G.world.growing.push([Math.hypot(t.x, t.z) * .06, t.ch, t]); } }
  syncBeasts() {
    while (this.beasts.length > this.d.animals.length) { const b = this.beasts.pop(); this.group.remove(b.m); }
    this.d.animals.forEach((a, i) => {
      let b = this.beasts[i];
      if (!b) { b = this.beasts[i] = { m: meshOf(geo(a.k)), x: this.pen.x + (rnd() - .5) * 1.6, z: this.pen.z + (rnd() - .5) * 1.6, t: 0, a: 0, go: 0 }; this.group.add(b.m); }
      b.m.scale.setScalar(a.baby ? .55 : .9);
    });
  }
  can(cost) { return Object.entries(cost).every(([k, n]) => (G.inv[k] || 0) >= n); }
  pay(cost) { if (!this.can(cost)) return false; for (const k in cost) G.inv[k] -= cost[k]; return true; }
  owns(id) { return this.d.id === id || this.d.prints.some(p => p.id === id); }
  /* 能建：同级、更低级，或比建过的最高级再高一级；建过的换回来不再收材料 */
  allowed(p) { return CAT[p.id].lv <= this.best + 1; }
  costOf(p) { return p.built ? {} : buildCost(p.id); }
  construct(p) {
    const i = this.d.prints.indexOf(p); if (i < 0 || G.raid || !this.allowed(p)) return false; if (!this.pay(this.costOf(p))) { Sound.play('no'); return false; }
    const up = CAT[p.id].lv > this.best, ratio = this.d.broken ? 0 : this.d.hp / this.maxHp; this.d.prints[i] = { id: this.d.id, q: this.d.q, built: true }; this.d.id = p.id; this.d.q = p.q; this.d.best = Math.max(this.best, this.lv);
    if (samePrint(this.d.track, p)) this.d.track = null; Room.leave(true); if (this.swap && this.swap.old) this.group.remove(this.swap.old); const old = this.mesh; old.visible = true; this.mesh = null; this.d.hp = this.d.broken ? 0 : Math.round(this.maxHp * Math.max(ratio, up ? 1 : 0)); this.rebuild(); clearAllies(); const P = G.player; P.x = this.front.x; P.z = this.front.z; P.y = P.gy = 0; P.vx = P.vz = 0; P.a = Math.PI; P.cx = null; if (up) P.hp = P.maxHp; P.hp = Math.min(P.hp, P.maxHp); Cam.snap = true;
    this.swap = { t: 0, old }; this.postG.visible = false; G.hold = 2.9; Gear.wield(this.d.id + '@' + this.d.id); save(); return true;
  }
  /* 换房演出：旧房子“噗”地消失；半空出现小模型，“砰”地放大，再落到地上 */
  runSwap(dt) {
    const w = this.swap, t = w.t += dt, m = this.mesh, top = 2.4 + this.h * .25, col = QUALITY[this.d.q].col, S = (x, y, z, h, r = 0) => { m.visible = true; m.scale.set(x, y, z); m.position.y = h; m.rotation.y = r; }, R = Math.max(this.hw, this.hd);
    m.visible = false; m.position.y = 0; m.rotation.y = 0;
    if (w.old) {
      const k = Math.min(1, t / .45), q = Math.sin(t * 60) * .035 * k; w.old.scale.set(1 + k * .14 + q, 1 - k * .2 - q, 1 + k * .14 + q);
      if (t > .45) { this.group.remove(w.old); w.old.geometry.dispose(); w.old = null; Sound.play('puff'); floatText(0, 1.8, 0, '噗', '#ffffff', 3); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, p = meshOf(geo('puff'), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true }), false); G.scene.add(p); G.fx.push({ m: p, life: .75, max: .75, up(f) { const e = 1 - f.life / f.max; p.position.set(Math.cos(a) * R * (.35 + e * .9), .5 + e * 1.3 + (i % 3) * .35, Math.sin(a) * R * (.35 + e * .9)); p.scale.setScalar((.8 + (i % 3) * .3) * (.5 + e)); } }); } burst(0, .8, 0, 40, '#f4efe4', 4.5); }
      return;
    }
    if (t < 1) return;
    if (t < 1.75) { const k = (t - 1) / .75; S(...Array(3).fill(.24 * easeBack(Math.min(1, k * 2.6)) * (1 + (k > .7 ? Math.sin(t * 70) * .1 : 0))), top + Math.sin(k * 6) * .1, (1 - k) ** 2 * 9); if (!w.pop) { w.pop = true; Sound.play('reveal'); } if (rnd() < .5) burst(0, top + .3, 0, 1, col, 2.2); return; }
    if (!w.bang) { w.bang = true; Sound.play('bang'); floatText(0, top + 1.4, 0, '砰！', '#ffd23f', 3.6); burst(0, top + .6, 0, 54, col, 8); burst(0, top + .4, 0, 30, '#fff1b8', 6); ringFx(0, top, 0, R * 2.4, col, .5); G.shake = .55; }
    if (t < 1.95) { const k = (t - 1.75) / .2, e = 1 - (1 - k) ** 3; S(lerp(.24, 1.16, e), lerp(.24, 1.1, e), lerp(.24, 1.16, e), top); return; }
    if (t < 2.2) { const k = (t - 1.95) / .25; S(lerp(1.16, .95, k), lerp(1.1, 1.1, k), lerp(1.16, .95, k), top * (1 - k * k)); return; }
    if (!w.land) { w.land = true; Sound.play('boom'); ringFx(0, 0, 0, R * 2.2, '#f4e6c8', .6); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; burst(Math.cos(a) * this.hw, .15, Math.sin(a) * this.hd, 2, '#e8d8b8', 4.5); } G.shake = .75; banner(this.e.name); toast(`换上了${wpnTitle(G.wear.wpn)}：${atkName(armed().atk)}`, ROUTES[armed().route].col, 'wpn:' + G.wear.wpn); toast(`随身工作台现在做的是${LK(this.d.id).pre}工具`, null, 'gear:axe:' + this.d.id); this.postG.visible = true; this.pp = 0; }
    const k = Math.min(1, (t - 2.2) / .5), q = Math.cos(k * 9) * (1 - k) ** 2 * .17; S(1 + q, 1 - q * 1.2, 1 + q, 0); if (k >= 1) { this.swap = null; this.pop = 1; }
  }
  /* 三张同等级的闲置图纸，换一张高一级的 */
  spare(lv) { return this.d.prints.filter(p => CAT[p.id].lv === lv && !p.built); }
  fuse(lv) {
    const L = this.spare(lv).slice(0, 3); if (L.length < 3 || lv >= 20) return; this.d.prints = this.d.prints.filter(p => !L.includes(p)); if (this.d.track && L.some(p => samePrint(p, this.d.track))) this.d.track = null;
    let r = Object.keys(ROUTES).filter(k => !this.owns(k + (lv + 1))); if (!r.length) r = Object.keys(ROUTES); givePrint({ id: rnd.pick(r) + (lv + 1), q: Math.max(...L.map(p => p.q)) });
  }
  repairCost() { return { wood: 6 + this.lv * 2, stone: 4 + this.lv * 2 }; }
  repair() { if (!this.pay(this.repairCost())) { Sound.play('no'); return; } this.d.broken = false; this.d.hp = this.maxHp; this.mat.color.set('#ffffff'); Sound.play('level'); }
  hurt(n) {
    if (this.d.broken) return; this.d.hp -= n; this.mat.emissive.set('#ff3030'); this.mat.emissiveIntensity = .5; Sound.play('chop'); floatText(this.x, 2, this.z + this.hd, Math.round(n), '#ff6b6b');
    if (this.d.hp <= 0) { this.d.hp = 0; this.d.broken = true; this.mat.color.set('#8a8080'); Sound.play('boom'); burst(this.x, 1, this.z, 40, '#6b5a55', 5); G.shake = .6; banner('庇护所被攻破'); Room.leave(true); }
  }
  morning() {
    let fed = 0, hungry = 0; const kinds = {};
    for (const a of this.d.animals) {
      const D = ANIMALS[a.k]; if (a.baby) { a.baby = false; continue; }
      if ((G.inv.food || 0) >= D.feed) { G.inv.food -= D.feed; fed++; a.full = true; kinds[a.k] = (kinds[a.k] || 0) + 1; } else { a.full = false; hungry++; }
    }
    for (const k in kinds) if (kinds[k] >= 2 && this.d.animals.length < this.capacity && rnd() < .3) { this.d.animals.push({ k, baby: true }); toast(`牧场里多了一只${ANIMALS[k].name}`); }
    if (hungry) toast(`${hungry} 只动物没吃饱，产出会变慢，需要麦穗`); else if (fed) toast('动物们吃饱了，今天会按时产出');
    this.syncBeasts();
  }
  update(dt, time) {
    const vis = !!(G.world.tiles.get(tkey(0, 2)) || {}).shown || this.seen;
    if (vis && !this.seen) { this.seen = true; this.pop = 0; const a = Math.ceil(this.hw), b = Math.ceil(this.hd); for (let x = -a; x <= a; x++) for (let z = -b; z <= b; z++) G.world.reveal(x, z, 0); }
    if (this.swap) this.runSwap(dt); else { this.mesh.visible = !!this.seen; this.pop = Math.min(1, this.pop + dt * 1.6); const e = Math.max(.01, easeBack(this.pop)); this.mesh.scale.set(e, e, e); }
    if (!this.swap) this.pp = Math.min(1, (this.pp || 0) + dt * 1.8); for (const m of this.postG.children) { m.visible = m.userData.t.shown && !!this.seen; m.scale.setScalar(Math.max(.01, easeBack(this.pp || 0))); }
    this.ripen(dt / CFG.daySeconds); this.collect();
    this.mat.emissiveIntensity = damp(this.mat.emissiveIntensity, 0, 8, dt);
    const pen = this.pen, pt = G.world.tileAt(pen.x, pen.z); this.penG.visible = this.yieldG.visible = !!(pt && pt.shown);
    this.beasts.forEach((b, i) => {
      b.m.visible = this.penG.visible; if ((b.t -= dt) < 0) { b.t = 1 + rnd() * 3; b.go = rnd() < .6 ? 1 : 0; b.a = Math.atan2(pen.x - b.x, pen.z - b.z) + (rnd() - .5) * 3; }
      if (b.go) { b.x = clamp(b.x + Math.sin(b.a) * dt * .6, pen.x - pen.k + .4, pen.x + pen.k - .4); b.z = clamp(b.z + Math.cos(b.a) * dt * .6, pen.z - pen.k + .4, pen.z + pen.k - .4); }
      b.m.position.set(b.x, b.go ? Math.abs(Math.sin(time * 9 + i)) * .07 : 0, b.z); b.m.rotation.y += angDiff(b.m.rotation.y, b.a) * Math.min(1, dt * 6);
    });
    if (this.d.broken) return;
    const foes = G.enemies.filter(f => f.awake && this.dist(f.x, f.z) < 9); this.t -= dt;
    if (foes.length && this.t <= 0) {
      if (this.fx('turret')) { this.t = .9; const f = foes[rnd() * foes.length | 0]; const a = Math.atan2(f.x - this.x, f.z - this.z); shoot({ geo: 'arrow', x: this.x + Math.sin(a) * this.hw, y: 1.2, z: this.z + Math.cos(a) * this.hd, a, spd: 15, dmg: this.value, type: 'turret', life: 1 }); Sound.play('bow'); }
      if (this.fx('coil')) { this.t = 2.4; foes.slice(0, 3).forEach(f => { lightning(this.x, this.h + .6, this.z, f.x, f.y + .5, f.z); hurtFoe(f, this.value, 'turret'); }); Sound.play('bolt'); }
    }
  }
}

/* ---- 图纸与宝箱 ---- */
/* 普通箱只出基础材料。其余宝箱分别判定卷轴和图纸。 */
function rollScroll() {
  if (rnd() >= .1) return;
  G.inv.scroll = (G.inv.scroll || 0) + 1;
  toast('获得回城卷轴，按 V 立即回家', null, 'scroll');
}
function chestPrint(kind, ring) {
  const legendary = kind === 'rainbow', red = kind === 'red';
  if (!legendary && rnd() >= .25) return;
  const lo = legendary ? 4 : red ? 2 : 0, hi = legendary ? 4 : lo + 1;
  const p = rollPrint(ring, true), peak = G.shelter.d.printPeak;
  if (peak[p.id] > hi) {
    const pool = Object.keys(CAT).filter(id => !(peak[id] > hi));
    if (!pool.length) return;
    const diff = id => Math.abs(CAT[id].lv - CAT[p.id].lv);
    const min = Math.min(...pool.map(diff));
    p.id = rnd.pick(pool.filter(id => diff(id) === min));
  }
  p.q = rnd.int(lo, hi);
  givePrint(p);
}
function openChest(p) {
  if (p.opened) return;
  const isl = p.ch, s = G.world.sv(isl), kind = p.chest, boss = kind === 'rainbow';
  if (boss && !s.bossDefeated && !s.clear) {
    toast('还剩 1 名要塞之王，击败后可开箱'); Sound.play('no'); return;
  }
  if (kind === 'gold' && !s.clear && isl.alive > 0) {
    toast(`还剩 ${isl.alive} 名守卫，击败后可开箱`); Sound.play('no'); return;
  }
  p.opened = true;
  (s.open ||= []).push(p.cid || kind);
  p.mesh.geometry = geo(kind === 'wood' ? 'chestopen' : 'goldopen');
  Sound.play('chest'); burst(p.x, p.t.y + .6, p.z, 24, '#ffd84a', 3.4);
  if (kind === 'wood') {
    for (const k of ['wood','stone','food']) dropPick(k, p.x, p.z, rnd.int(1,3));
    return;
  }
  rollScroll();
  chestPrint(kind, isl.ring);
  const secret = G.world.secret(isl.i, isl.j);
  if (boss || secret || rnd() < .4) dropPick('shard', p.x, p.z, boss ? 2 : 1);
  const pool = isl.B.props.map(x => PROPS[x[0]].drop[0]);
  for (let i = 0; i < (9 + isl.ring) * (secret ? 2 : 1); i++) dropPick(rnd.pick(pool), p.x, p.z);
  dropPick('meal', p.x, p.z);
}

/* ---- 围攻 ---- */
const Raid = {
  start() {
    const k = Math.floor((G.day - CFG.safeDays - 1) / CFG.raidEvery), sh = G.shelter;
    const kinds = new Set(); for (const c of G.world.islands.values()) if (c.seen && Math.max(Math.abs(c.i), Math.abs(c.j)) <= 2 + (k >> 1)) c.B.foes.forEach(f => f !== 'king' && f !== 'cactus' && kinds.add(f));
    if (!kinds.size) ['slime', 'bee', 'boar'].forEach(f => kinds.add(f));
    if (G.inside && !Room.cur.home) Room.leave(true); Cave.leave(true); G.raid = { k, waves: 2 + Math.min(3, k), wave: 0, kinds: [...kinds], t: 2, total: 0, left: 0, at: sh.near(G.player, 14) };
    if (G.raid.at) sh.lightHome(); Sound.play('raid'); banner(`第 ${k + 1} 次围攻`); G.shake = .5; G.sinceRaidSpawn = 0;
  },
  spawn() {
    const R = G.raid, P = G.player, n = Math.min(14, 4 + R.k * 2 + R.wave * 2), home = G.shelter.near(P, 14), cx = home ? 0 : P.x, cz = home ? 0 : P.z; R.wave++;
    const spots = []; for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const d = Math.hypot(x, z), t = G.world.tileAt(cx + x, cz + z); if (t && !t.liq && d > 4.5 && G.world.free(t.x, t.z, t.y, .3) && Math.hypot(t.x - P.x, t.z - P.z) > 3) spots.push(t); }
    if (!spots.length) { const t = G.world.tileAt(P.x, P.z); if (t) spots.push(t); }
    for (let i = 0; i < n; i++) {
      const t = rnd.pick(spots); G.world.reveal(t.x, t.z, 1);
      const m = meshOf(geo('portal'), TOY, false); m.position.set(t.x, t.y, t.z); G.scene.add(m); G.fx.push({ m, life: 1.6, max: 1.6, up(f) { f.m.rotation.y += .1; f.m.scale.setScalar(Math.min(1, f.life * 2)); } });
      G.later.push([.8 + i * .12, () => { if (!G.raid) return; const e = spawnFoe(rnd.pick(R.kinds), t.x, t.z, 1 + R.k * .3); e.raid = true; e.awake = true; e.reveal && e.reveal(); }]);
    }
    R.pending = 1 + n * .12; R.total = n; toast(`第 ${R.wave} / ${R.waves} 波`);
  },
  update(dt) {
    const R = G.raid; if (!R) return;
    R.t -= dt; R.pending = Math.max(0, (R.pending || 0) - dt); R.left = G.enemies.filter(e => e.raid).length;
    if (R.wave < R.waves && (R.t <= 0 && !R.left && !R.pending)) { this.spawn(); R.t = 3; }
    else if (R.wave >= R.waves && !R.left && !R.pending) this.win();
  },
  win() {
    const k = G.raid.k; G.raid = null; G.raidDone = G.day; banner('守住了！'); Sound.play('level');
    givePrint(rollPrint(2 + k, true)); for (let i = 0; i < 8 + k * 2; i++) dropPick(rnd.pick(['wood', 'stone', 'food', 'meal', 'sand', 'spore']), G.player.x + rnd() * 2 - 1, G.player.z + rnd() * 2 - 1); save();
  },
  lose() { if (!G.raid) return; G.raid = null; G.raidDone = G.day; for (const e of G.enemies.filter(e => e.raid)) removeFoe(e); const s = G.shelter; if (!s.d.broken) { s.d.hp = 0; s.d.broken = true; s.mat.color.set('#8a8080'); } }
};
