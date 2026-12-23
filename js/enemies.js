'use strict';
/* 敌人：每一种都有自己的攻击方式。弱点只在 data.js 里，游戏内不提示 */
function spawnFoe(k, x, z, power = 1) {
  const D = FOES[k], t = G.world.tileAt(x, z), mat = toyMat(D.fly && k === 'wraith' ? { transparent: true, opacity: .85 } : {});
  const e = { k, def: D, x, z, y: t ? t.y : 0, r: D.r, a: rnd() * TAU, s: 'idle', t: .5 + rnd(), hp: D.hp * power, dmg: D.dmg * (1 + (power - 1) * .55), awake: false, mat, freeze: 0, burn: 0, stun: 0, hop: 0, sq: 1, kx: 0, kz: 0, bob: rnd() * 6, sp: x > 2000 ? 'room' : x < -2000 ? 'cave' : null };
  e.max = e.hp; e.m = meshOf(geo(!D.disguise ? k : D.disguise === true ? 'tree' : D.disguise, D.disguise ? .2 : 0), mat); e.m.position.set(x, e.y, z); G.scene.add(e.m);
  if (D.disguise) e.reveal = () => { if (!e.shownTrue) { e.shownTrue = true; e.m.geometry = geo(k); burst(e.x, e.y + .5, e.z, 12, geoTint(k), 3); } };
  if (k === 'king') { e.core = new THREE.Mesh(geo('kingcore'), toyMat()); e.core.position.set(0, 1.35, .55); e.m.add(e.core); e.phase = 0; kingCore(e); }
  G.enemies.push(e); return e;
}
const CORES = [['fire', '#ff6a2b', 'ice'], ['ice', '#8fdcff', 'fire'], ['bolt', '#ffe04a', 'bow'], ['holy', '#c58bff', 'sword']];
function kingCore(e) { e.phase = (e.phase + 1) % CORES.length; e.core.material.color.set(CORES[e.phase][1]); }
function removeFoe(e) { e.dead = true; G.scene.remove(e.m); G.enemies = G.enemies.filter(x => x !== e); }

function hurtFoe(e, dmg, type, sx = G.player.x, sz = G.player.z) {
  if (e.dead) return; if (e.under) { floatText(e.x, e.y + .6, e.z, 0, '#9aa3b2', .8); return; }
  if (!e.awake) { e.awake = true; } if (e.reveal) e.reveal();
  let k = e.def.weak[type] ?? e.def.res[type] ?? 1; k = Math.max(k, .2); const phys = type === 'sword' || type === 'bow';
  if (e.k === 'boar' && e.stun > 0) k = Math.max(k, 2.6);
  if (e.k === 'golem' && (phys || type === 'turret') && (e.stun > 0 || Math.abs(angDiff(e.a, Math.atan2(sx - e.x, sz - e.z))) > 1.9)) k = 2.4;
  if (e.k === 'wraith' && phys && e.solid > 0) k = 1.8;
  if (e.k === 'king') { const c = CORES[e.phase]; k = type === c[2] ? 2.4 : type === c[0] ? 0 : .6; if (e.stun > 0) k = Math.max(k, 1.6); }
  if (type === 'meteor' && e.def.weak.fire && !e.def.weak.meteor) k = Math.max(k, 1.5);
  if (type === 'turret') k = Math.max(k, .6);
  const mine = type !== 'turret' && type !== 'dot'; if (mine && buff('crit') && rnd() < .3) { dmg *= 2; burst(e.x, e.y + .8, e.z, 8, '#ff9a2e', 4); }
  const n = Math.round(dmg * k * (.92 + rnd() * .16));
  if (n <= 0) { Sound.play('clink'); floatText(e.x, e.y + 1, e.z, 0, '#9aa3b2', .8); return; }
  if (mine && buff('burn')) e.burn = 3; e.hp -= n; e.flash = 1; G.player.combat = 4; e.sq = .75;
  Sound.play(k >= 1.4 ? 'weak' : k <= .6 ? 'clink' : 'hit'); floatText(e.x, e.y + 1.1, e.z, n, k >= 1.4 ? '#ffc21a' : k <= .6 ? '#aeb6c4' : '#ffffff', k >= 1.4 ? 1.6 : k <= .6 ? .8 : 1.1);
  if (k >= 1.4) burst(e.x, e.y + .6, e.z, 8, '#ffd84a', 3);
  if (!e.def.boss && e.def.spd && type !== 'dot') { const a = Math.atan2(e.x - sx, e.z - sz), f = k <= .6 ? 1.5 : 4; e.kx = Math.sin(a) * f; e.kz = Math.cos(a) * f; }
  if (e.k === 'slime' && type === 'sword' && !e.small && e.hp > 0 && e.hp < e.max * .5) { e.small = true; e.r = .26; const b = spawnFoe('slime', e.x + .3, e.z, 1); b.small = true; b.hp = b.max = e.hp; b.r = .26; b.awake = true; b.raid = e.raid; b.home = e.home; if (b.home) b.home.alive++; }
  if (e.k === 'cactus' && type === 'sword' && !e.cool) { e.cool = 1.2; spikes(e, 8); }
  if (e.hp <= 0) killFoe(e);
}
function killFoe(e) {
  if (e.dead) return; const y = e.y;
  if (e.k === 'boomshroom' && e.freeze <= 0 && !e.quiet) { const x = e.x, z = e.z, d = e.dmg; zone({ x, z, r: 1.7, delay: .45, dmg: d, boom: () => { Sound.play('boom'); burst(x, y + .3, z, 24, '#ff6a3a', 5); } }); }
  removeFoe(e); burst(e.x, y + .5, e.z, e.def.boss ? 70 : 16, geoTint(e.k), e.def.boss ? 7 : 3.6); Sound.play(e.def.boss ? 'boom' : 'pick');
  G.kills = G.kills || {}; G.kills[e.k] = (G.kills[e.k] || 0) + 1; if (e.elite) { dropPick('shard', e.x, e.z); dropPick('meal', e.x, e.z, 2); } if (e.k === 'mimic') for (let i = 0; i < 5; i++) dropPick(rnd.pick(['wood', 'stone', 'sand', 'spore', 'meal']), e.x, e.z, 2); if (e.sp === 'room') Room.felled(); if (e.home) { if (e.k === 'king') G.world.sv(e.home).bossDefeated = true; e.home.alive--; if (e.home.alive <= 0) cleared(e.home); }
  for (let i = buff('luck') ? 2 : 1; i--;) if (rnd() < (buff('luck') ? .6 : .3)) dropPick(rnd() < .4 ? 'meal' : 'food', e.x, e.z);
  const I = e.home || e.isl; if (I && rnd() < .5) dropPick(PROPS[I.B.props[0][0]].drop[0], e.x, e.z);
}
const geoTint = k => ({ slime: '#7ad15a', bee: '#ffcb3d', boar: '#8d5b45', ent: '#57b565', cactus: '#55b06a', scorpion: '#c65a3a', boomshroom: '#ff4545', sporecap: '#7a4fc9', snowman: '#ffffff', wolf: '#c5e0f3', magma: '#ff7a2e', firebat: '#ff7a2e', wraith: '#b7a8ff', golem: '#8b90c8', king: '#ffc93d', frog: '#7fae4a', crab: '#ff7a5c', lantern: '#ff8a7a', cavebat: '#7a66a0', spider: '#5f5074', skeleton: '#f5ecd8', mimic: '#c27a46' }[k]);
function cleared(isl) { G.world.sv(isl).clear = G.day; if (isl.biome === 'ruins') toast('要塞之王已被击败，彩色宝箱已解锁'); else if (isl.props.some(p => p.chest === 'gold' && !p.opened)) toast(isl.under ? '洞里安静下来，蓝宝箱的锁开了' : '岛上安静下来，蓝宝箱的锁开了'); if (!isl.home) G.world.unfold(isl, G.player.x, G.player.z); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 15); }

/* 踏上新岛 */
function arrive() {
  const P = G.player, W = G.world, [i, j] = W.cellOf(P.x, P.z), t = W.tileAt(P.x, P.z);
  if (G.cell !== i + ',' + j) { G.cell = i + ',' + j; W.activate(i, j); }
  const isl = t && t.ch.isl ? t.ch : null; if (!isl) return;
  if (!isl.seen) { isl.seen = true; const s = W.sv(isl); if (!s.seen) { s.seen = 1; if (!isl.home) { banner(isl.B.name); G.visited = (G.visited || 0) + 1; } } }
  if (!isl.wild) { isl.wild = true; spawnWild(isl); }
  if (!isl.spawned && isl.B.foes.length) {
    const s = W.sv(isl); if (s.clear && G.day - s.clear < 6) return; isl.spawned = true; isl.alive = 0;
    // 守卫围着蓝宝箱，只有它们锁着箱子；其余的散在岛上各处
    const ruin = isl.biome === 'ruins', power = 1 + (isl.ring - 1) * .28, n = ruin ? 1 : Math.min(8, 3 + isl.ring), gd = isl.gold;
    if (!ruin) { const roam = Math.min(9, 3 + isl.ring); for (let k = 0, tries = 0; k < roam && tries < 90; tries++) { const q = rnd.pick(isl.list); if (q.liq || Math.hypot(q.x - P.x, q.z - P.z) < 5 || !W.free(q.x, q.z, q.y, .34) || q.props.length) continue; const mm = isl.ring > 1 && k === 0 && rnd() < .3; spawnFoe(mm ? 'mimic' : isl.B.foes[k % isl.B.foes.length], q.x, q.z, power).isl = isl; k++; } }
    let bossTile;
    if (ruin && gd) {
      const distance = t => Math.hypot(t.x - gd.x, t.z - gd.z);
      const spots = isl.list.filter(t => !t.liq && !t.cell?.isle && !t.props.some(p => p.pad) && W.free(t.x,t.z,t.y,.34));
      spots.sort((a,b) => distance(a) - distance(b));
      bossTile = spots.find(t => W.free(t.x,t.z,t.y,FOES.king.r)) || spots[0];
    }
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) { const q = bossTile || rnd.pick(isl.list); if (!q || q.liq || gd && !ruin && tries < 300 && Math.hypot(q.x - gd.x, q.z - gd.z) > 5.5 || !ruin && Math.hypot(q.x - P.x, q.z - P.z) < 4 || !W.free(q.x, q.z, q.y, .34) || q.props.some(p => p.pad)) continue; const e = spawnFoe(isl.biome === 'ruins' ? 'king' : isl.B.foes[k % isl.B.foes.length], q.x, q.z, isl.biome === 'ruins' ? 1 + (isl.ring - 3) * .3 : power); e.home = isl; isl.alive++; if (!ruin && !k && isl.ring > 1 && rnd() < .6) elite(e); k++; }
  }
}
function foeMove(e, dx, dz) {
  if (e.def.fly) { if (e.sp) { const t = G.world.tileAt(e.x + dx, e.z + dz); if (!t || t.kind === 'rock' || e.sp === 'room' && !Room.clear(e.x + dx, e.z + dz, t.y, .2)) return false; } e.x += dx; e.z += dz; return true; } let ok = true; const W = G.world, o = { shown: true, dry: e.def.res.fire !== 0 }, detour = e.s !== 'run' && !e.def.boss;
  if (detour && e.det > 0) { const c = Math.cos(1.25), s = Math.sin(1.25) * e.side; [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; } // 被挡住时侧身绕开
  if (!W.free(e.x, e.z, e.y, e.r * .7, o)) { const t = W.tileAt(e.x + dx, e.z + dz); if (t && t.shown) { e.x += dx; e.z += dz; } return true; }
  if (dx) { if (W.free(e.x + dx, e.z, e.y, e.r * .7, o)) e.x += dx; else ok = false; }
  if (dz) { if (W.free(e.x, e.z + dz, e.y, e.r * .7, o)) e.z += dz; else ok = false; }
  if (!ok && detour) { if (e.det > 0) e.side = -e.side; else e.side = e.side || (rnd() < .5 ? 1 : -1); e.det = .45; }
  return ok;
}
function spikes(e, n) { for (let i = 0; i < n; i++) shoot({ geo: 'arrow', scale: .7, x: e.x, y: e.y + .5, z: e.z, a: i / n * TAU + e.bob, spd: 7, life: .75, dmg: e.dmg, foe: true, r: .15 }); Sound.play('bow'); }
const ORBS = {}; const orbGeo = c => ORBS[c] || (ORBS[c] = build([ball(.17, c, 0, 0, 0, { glow: .8 })]));
function lob(e, x, z, c, opt) { // 抛物线投掷，落点先预警
  const y0 = e.y + .8, x0 = e.x, z0 = e.z, D = opt.delay, m = meshOf(orbGeo(c)); G.scene.add(m);
  G.fx.push({ m, life: D, max: D, up(f) { const t = 1 - f.life / D; m.position.set(lerp(x0, x, t), y0 + Math.sin(t * Math.PI) * 2.4 - t * .7, lerp(z0, z, t)); } }); zone({ x, z, col: c, ...opt });
}

/* q：到目标的距离 d、方向 dx,dz、角度 a；bite(范围,倍率) 近身命中 */
const AI = {
  hop(e, dt, q) {
    if (e.s !== 'jump') { e.sq = lerp(e.sq, .82 + Math.sin(e.t * 9) * .08, .2); if (e.t <= 0) { e.s = 'jump'; e.t = .55; const v = Math.min(q.d / .55, 4); e.vx = q.dx * v; e.vz = q.dz * v; e.a = q.a; e.bit = false; } }
    else { foeMove(e, e.vx * dt, e.vz * dt); e.hop = Math.sin(clamp(1 - e.t / .55, 0, 1) * Math.PI) * .9; if (e.t < .15 && !e.bit) e.bit = q.bite(.45); if (e.t <= 0) { e.s = 'idle'; e.t = .55 + rnd() * .5; e.hop = 0; e.sq = .6; } }
  },
  dash(e, dt, q) {
    if (e.s === 'dash') { foeMove(e, Math.sin(e.a) * 9 * dt, Math.cos(e.a) * 9 * dt); if (!e.bit) e.bit = q.bite(.35); if (e.t <= 0) { e.s = 'idle'; e.t = 1.3 + rnd(); } }
    else if (e.s === 'aim') { e.m.rotation.x = -.35; if (e.t <= 0) { e.s = 'dash'; e.t = .45; e.a = q.a; e.bit = false; e.m.rotation.x = .3; } }
    else { const w = e.bob + G.clock * 1.6; foeMove(e, (q.dx * (q.d - 2.8) + Math.cos(w)) * dt * 2, (q.dz * (q.d - 2.8) + Math.sin(w)) * dt * 2); e.a = q.a; e.m.rotation.x = 0; if (e.t <= 0 && q.d < 4.5) { e.s = 'aim'; e.t = .45; } }
  },
  charge(e, dt, q) {
    if (e.s === 'aim') { e.a += angDiff(e.a, q.a) * dt * 5; e.sq = .85 + Math.sin(e.t * 50) * .06; if (e.t <= 0) { e.s = 'run'; e.t = 1.5; e.bit = false; } }
    else if (e.s === 'run') { const ok = foeMove(e, Math.sin(e.a) * 8.5 * dt, Math.cos(e.a) * 8.5 * dt); if (rnd() < .4) burst(e.x, e.y + .1, e.z, 1, '#d8c6a8', 1.4); if (!e.bit) e.bit = q.bite(.5); if (!ok) { e.stun = 1.8; e.s = 'idle'; e.t = .6; G.shake = Math.max(G.shake, .2); Sound.play('chop'); } else if (e.t <= 0) { e.s = 'idle'; e.t = 1.3; } }
    else { e.a = q.a; if (q.d > 2.5) foeMove(e, q.dx * e.spd * dt, q.dz * e.spd * dt); if (e.t <= 0 && q.d < 7) { e.s = 'aim'; e.t = .75; } }
  },
  root(e, dt, q) {
    e.a += angDiff(e.a, q.a) * dt * 2; if (q.d > 3) foeMove(e, q.dx * e.spd * dt, q.dz * e.spd * dt);
    if (e.t <= 0 && q.d < 7) { e.t = 2.2; e.sq = .7; for (let i = 0; i < 4; i++) { const k = 1.1 + i * 1.15; const x = e.x + q.dx * k, z = e.z + q.dz * k; zone({ x, z, r: .58, delay: .55 + i * .12, dmg: e.dmg, col: '#c98a55', boom: z2 => { burst(x, z2.y, z, 8, '#8d5636', 3); Sound.play('chop'); } }); } }
  },
  spike(e, dt, q) { e.a = q.a; e.cool = Math.max(0, (e.cool || 0) - dt); if (e.t < .4) e.sq = .75 + rnd() * .1; if (e.t <= 0 && q.d < 6) { e.t = 2.4; e.bob += .3; spikes(e, 6); e.sq = 1.25; } },
  burrow(e, dt, q) {
    if (e.s === 'under') { e.under = true; e.hop = -.62; foeMove(e, q.dx * 4.2 * dt, q.dz * 4.2 * dt); if (rnd() < .35) burst(e.x, e.y + .1, e.z, 1, '#f2cc76', 1.6); if (e.t <= 0 || q.d < .7) { e.s = 'rise'; e.t = .5; zone({ x: e.x, z: e.z, r: .95, delay: .5, dmg: e.dmg, col: '#e09a5c', boom: () => { burst(e.x, e.y + .2, e.z, 14, '#f2cc76', 4); Sound.play('chop'); } }); } }
    else if (e.s === 'rise') { if (e.t <= 0) { e.under = false; e.hop = 0; e.s = 'idle'; e.t = 1.9; e.sq = 1.3; } }
    else { e.a = q.a; if (q.d > 1) foeMove(e, -q.dx * 1.2 * dt, -q.dz * 1.2 * dt); else if (e.t < 1.2 && !e.bit) e.bit = q.bite(.5); if (e.t <= 0) { e.s = 'under'; e.t = 2.4; e.bit = false; } }
  },
  bomb(e, dt, q) {
    if (e.s === 'fuse') { e.sq = 1 + Math.sin(e.t * 45) * .13; e.mat.emissive.set('#ff3000'); e.mat.emissiveIntensity = .5 + Math.sin(e.t * 40) * .5; if (e.t <= 0) { killFoe(e); } return; }
    e.a = q.a; foeMove(e, q.dx * e.spd * dt, q.dz * e.spd * dt); e.hop = Math.abs(Math.sin(G.clock * 11 + e.bob)) * .14; if (q.d < 1.2) { e.s = 'fuse'; e.t = .55; }
  },
  lob(e, dt, q) {
    e.a = q.a; const v = q.d < 3 ? -1.4 : q.d > 6 ? 1 : 0; if (v) foeMove(e, q.dx * v * dt, q.dz * v * dt);
    if (e.t <= 0 && q.d < 8) { e.t = 2.7; e.sq = 1.25; for (let i = 0; i < 2; i++) lob(e, q.x + (rnd() - .5) * 2.4 * i, q.z + (rnd() - .5) * 2.4 * i, '#8be05a', { r: 1.15, delay: .85, life: 3, tick: .75, dmg: e.dmg }); Sound.play('jump'); }
  },
  throw(e, dt, q) {
    e.a = q.a; const v = q.d < 2.6 ? -1 : q.d > 5.5 ? 1 : 0; if (v) foeMove(e, q.dx * v * e.spd * dt, q.dz * v * e.spd * dt);
    if (e.t <= 0 && q.d < 8) { e.vol = ((e.vol || 0) + 1) % 4; e.t = e.vol ? .32 : 1.9; e.sq = .8; shoot({ geo: orbGeo('#e8f7ff'), scale: 1.2, x: e.x + q.dx * .5, y: e.y + .6, z: e.z + q.dz * .5, a: q.a + (rnd() - .5) * .25, spd: 7.5, dmg: e.dmg, foe: true, r: .2, life: 1.3 }); Sound.play('swing'); }
  },
  pounce(e, dt, q) {
    if (e.s === 'aim') { e.sq = .75; e.a = q.a; if (e.t <= 0) { e.s = 'leap'; e.t = .42; const v = Math.min((q.d + .6) / .42, 10); e.vx = q.dx * v; e.vz = q.dz * v; e.bit = false; } }
    else if (e.s === 'leap') { foeMove(e, e.vx * dt, e.vz * dt); e.hop = Math.sin(clamp(1 - e.t / .42, 0, 1) * Math.PI) * .7; if (!e.bit) e.bit = q.bite(.45); if (e.t <= 0) { e.s = 'idle'; e.t = 1.1 + rnd() * .9; e.hop = 0; } }
    else { const side = e.bob > 3 ? 1 : -1, k = clamp(q.d - 2.8, -1, 1); foeMove(e, (q.dx * k + q.dz * side * .8) * e.spd * dt, (q.dz * k - q.dx * side * .8) * e.spd * dt); e.a = q.a; if (e.t <= 0 && q.d < 4) { e.s = 'aim'; e.t = .4; } }
  },
  trail(e, dt, q) {
    e.a = q.a; foeMove(e, q.dx * e.spd * dt, q.dz * e.spd * dt); if (!(e.bt > 0) && q.bite(.35)) e.bt = 1; e.bt -= dt; e.hop = Math.abs(Math.sin(G.clock * 6 + e.bob)) * .1;
    if (e.t <= 0) { e.t = .8; zone({ x: e.x, z: e.z, r: .6, delay: .35, life: 2.6, tick: .6, dmg: e.dmg * .6, col: '#ff6a2b' }); }
  },
  strafe(e, dt, q) {
    const w = G.clock * 2.2 + e.bob; foeMove(e, (q.dx * (q.d - 4) + Math.cos(w) * 2.4) * dt, (q.dz * (q.d - 4) + Math.sin(w * 1.3) * 2.4) * dt); e.a = q.a;
    if (e.t <= 0 && q.d < 8) { e.t = 1.7; for (const s of [-.28, 0, .28]) shoot({ geo: orbGeo('#ff7a2e'), x: e.x, y: G.player.y + .5, z: e.z, a: q.a + s, spd: 6.5, dmg: e.dmg * .8, foe: true, r: .18, life: 1.5 }); Sound.play('fire'); }
  },
  blink(e, dt, q) {
    e.solid = Math.max(0, (e.solid || 0) - dt); e.mat.opacity = e.solid > 0 ? 1 : .55;
    if (e.s === 'gone') { e.m.visible = false; if (e.t <= 0) { const P = q, b = P.back; const x = q.x - Math.sin(b) * 1.3, z = q.z - Math.cos(b) * 1.3; if (G.world.tileAt(x, z)) { e.x = x; e.z = z; } burst(e.x, e.y + .5, e.z, 10, '#b7a8ff', 2); e.s = 'strike'; e.t = .6; e.solid = 1.5; } }
    else if (e.s === 'strike') { e.a = q.a; e.sq = 1.15; if (e.t <= 0) { q.bite(1.05); ringFx(e.x, e.y, e.z, 1.4, '#b7a8ff', .25); e.s = 'idle'; e.t = 2.1; } }
    else { e.a = q.a; if (e.solid <= 0) foeMove(e, q.dx * dt, q.dz * dt); if (e.t <= 0 && q.d < 8) { e.s = 'gone'; e.t = .7; burst(e.x, e.y + .5, e.z, 10, '#b7a8ff', 2); } }
  },
  slam(e, dt, q) {
    if (e.s === 'up') { e.hop = Math.min(.5, e.hop + dt); if (e.t <= 0) { e.hop = 0; e.s = 'idle'; e.t = 1.7; e.stun = 1.3; e.sq = .7; G.shake = Math.max(G.shake, .35); } }
    else { e.a += clamp(angDiff(e.a, q.a), -1.5 * dt, 1.5 * dt); if (q.d > 1.4) foeMove(e, Math.sin(e.a) * e.spd * dt, Math.cos(e.a) * e.spd * dt); if (e.t <= 0 && q.d < 2.6) { e.s = 'up'; e.t = .85; zone({ x: e.x + Math.sin(e.a) * .9, z: e.z + Math.cos(e.a) * .9, r: 1.9, delay: .85, dmg: e.dmg, boom: z => { Sound.play('boom'); burst(z.x, z.y, z.z, 20, '#9fb2ff', 4); } }); } }
  },
  king(e, dt, q) {
    e.core.rotation.y += dt * 2; e.coreT = (e.coreT ?? 9) - dt; if (e.coreT <= 0) { e.coreT = 9; kingCore(e); burst(e.x, e.y + 1.4, e.z, 16, CORES[e.phase][1], 4); Sound.play('ice'); }
    const rage = e.hp < e.max * .45; if (e.s === 'up') { if (e.t <= 0) { e.hop = 0; e.s = 'idle'; e.t = rage ? 1 : 1.6; e.stun = 1; G.shake = .5; } else e.hop = Math.min(1, e.hop + dt * 1.4); return; }
    e.a += clamp(angDiff(e.a, q.a), -1.6 * dt, 1.6 * dt); if (q.d > 2) foeMove(e, Math.sin(e.a) * e.spd * dt, Math.cos(e.a) * e.spd * dt);
    if (e.t > 0) return; const r = rnd();
    if (q.d < 3.4 && r < .6) { e.s = 'up'; e.t = .9; zone({ x: e.x, z: e.z, r: 3.1, delay: .9, dmg: e.dmg, boom: z => { Sound.play('boom'); burst(z.x, z.y, z.z, 40, '#ffb347', 6); } }); }
    else if (r < .45) { e.t = 2.2; for (let i = 0; i < (rage ? 7 : 5); i++) lob(e, q.x + (rnd() - .5) * (i ? 5 : 0), q.z + (rnd() - .5) * (i ? 5 : 0), CORES[e.phase][1], { r: 1.1, delay: .9 + i * .14, dmg: e.dmg * .8, boom: z => { Sound.play('boom'); burst(z.x, z.y, z.z, 12, z.col, 4); } }); }
    else if (r < .8) { e.t = 2; const n = rage ? 16 : 11; for (let i = 0; i < n; i++) shoot({ geo: orbGeo(CORES[e.phase][1]), scale: 1.3, x: e.x, y: G.player.y + .5, z: e.z, a: e.a + i / n * TAU, spd: 5, dmg: e.dmg * .6, foe: true, r: .2, life: 2 }); Sound.play('fire'); }
    else { e.t = 3; if (G.enemies.length < 8) for (let i = 0; i < 2; i++) { const b = spawnFoe(rnd.pick(['slime', 'bee', 'boomshroom']), e.x + (i ? 1.4 : -1.4), e.z, 1.2); b.awake = true; } }
  }
};

function updateFoes(dt, time) {
  const P = G.player, S = G.shelter, here = G.inside ? 'room' : G.space;
  for (const e of [...G.enemies]) {
    if (e.dead || (e.sp !== here && !e.raid)) continue; const t = G.world.tileAt(e.x, e.z), pd = Math.hypot(P.x - e.x, P.z - e.z);
    if (pd > 52 && !e.raid && !e.sp) { const I = e.home || e.isl; if (I) I.spawned = false; removeFoe(e); if (I) for (const o of G.enemies.filter(o => (o.home || o.isl) === I)) removeFoe(o); continue; }
    const vis = e.raid || !t || t.shown; e.m.visible = vis && !(e.k === 'wraith' && e.s === 'gone');
    if (!e.awake && vis && t && t.shown && pd < (e.def.disguise ? 2.6 : e.def.boss ? 8 : 6)) { e.awake = true; e.t = .5 + rnd() * .5; if (e.reveal) e.reveal(); }
    if (e.awake && pd > 14 && !e.raid) e.awake = false; e.det = (e.det || 0) - dt;
    // 目标：围攻时谁近打谁
    let q; const sd = S.dist(e.x, e.z), house = e.raid && !S.d.broken && S.seen && (sd < pd || P.dead);
    if (house) { const x = clamp(e.x, S.x - S.hw, S.x + S.hw), z = clamp(e.z, S.z - S.hd, S.z + S.hd), d = Math.max(.001, sd); q = { x, z, d: sd, dx: (x - e.x) / d, dz: (z - e.z) / d, back: 0, bite: (r, m = 1) => { if (S.dist(e.x, e.z) < r + e.r) { S.hurt(e.dmg * m); if (S.def.fx === 'frost') e.freeze = Math.max(e.freeze, .3); return true; } return false; } }; }
    else { const d = Math.max(.001, pd); q = { x: P.x, z: P.z, d: pd, dx: (P.x - e.x) / d, dz: (P.z - e.z) / d, back: P.a, bite: (r, m = 1) => Math.hypot(P.x - e.x, P.z - e.z) < r + e.r + P.r * .4 && Math.abs(P.y - e.y) < 1.3 && hurtPlayer(e.dmg * m, e.x, e.z) }; }
    q.a = Math.atan2(q.dx, q.dz);
    if (e.burn > 0) { e.burn -= dt; e.bk = (e.bk || 0) - dt; if (e.bk <= 0) { e.bk = .6; burst(e.x, e.y + .6, e.z, 3, '#ff8d3a', 1.6); if (e.def.res.fire !== 0) { e.hp -= 3 + S.lv * .4; e.flash = .5; if (e.hp <= 0) { killFoe(e); continue; } } } }
    if (Math.hypot(e.kx, e.kz) > .2) { foeMove(e, e.kx * dt, e.kz * dt); e.kx = damp(e.kx, 0, 8, dt); e.kz = damp(e.kz, 0, 8, dt); }
    const frost = S.fx('frost') && S.dist(e.x, e.z) < 7 ? 1 - S.fx('frost') : 1; e.spd = e.def.spd * frost;
    if (e.freeze > 0) { e.freeze -= dt; e.mat.color.set('#8fdcff'); }
    else if (e.stun > 0) { e.stun -= dt; e.m.rotation.z = Math.sin(time * 16) * .1; }
    else { e.mat.color.set('#ffffff'); e.m.rotation.z = 0; if (e.awake && !(P.dead && !house)) { e.t -= dt * frost; AI[e.def.ai](e, dt * (frost < 1 ? .6 + .4 * frost : 1), q); if (e.dead) continue; } }
    for (const o of G.enemies) if (o !== e && !e.def.boss && e.awake) { const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), m = e.r + o.r; if (d < m && d > .01) foeMove(e, dx / d * dt * 1.6, dz / d * dt * 1.6); }
    const g = G.world.tileAt(e.x, e.z), gy = (g ? g.y : e.y) + (e.def.fly || 0) + (e.def.fly ? Math.sin(time * 3 + e.bob) * .1 : 0); e.y = damp(e.y, g || !e.def.fly ? gy : e.y, 10, dt);
    e.sq = damp(e.sq, 1, 9, dt); const s = e.small ? .68 : e.elite ? 1.45 : 1; e.m.position.set(e.x, e.y + e.hop, e.z); e.m.scale.set(s * (2 - e.sq) ** .5, s * e.sq, s * (2 - e.sq) ** .5);
    if (!(e.def.disguise && !e.shownTrue)) e.m.rotation.y += angDiff(e.m.rotation.y, e.a) * Math.min(1, dt * 12);
    e.flash = Math.max(0, (e.flash || 0) - dt * 6); if (e.s !== 'fuse') { e.mat.emissive.set('#ffffff'); e.mat.emissiveIntensity = e.flash * .7; }
  }
}
