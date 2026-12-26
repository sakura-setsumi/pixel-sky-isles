'use strict';
/* 全局状态、玩家、投射物、范围效果、掉落物、粒子 */
const G = { scene: null, world: null, player: null, shelter: null, enemies: [], shots: [], zones: [], picks: [], wild: [], fx: [], later: [], allies: [], inside: false, space: null, bless: null, hold: 0, inv: {}, notes: {}, day: 1, time: .06, raid: null, raidDone: 0, shake: 0, playing: false, paused: true, clock: 0 };
const Input = { keys: {}, mx: 0, my: 0, mouse: false, down: false, tap: false, stick: null, aim: { x: 0, z: 1 }, touch: false };

/* ---- 粒子 ---- */
const Bits = {
  max: 360, list: [],
  init(scene) { this.mesh = new THREE.InstancedMesh(rbox(.12, .12, .12, .03, 1), new THREE.MeshStandardMaterial({ roughness: .5 }), this.max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.setColorAt(0, new THREE.Color('#fff')); scene.add(this.mesh); },
  update(dt) {
    let n = 0;
    this.list = this.list.filter(b => (b.life -= dt) > 0);
    for (const b of this.list) {
      b.vy -= 10 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const s = Math.min(1, b.life * 3) * b.s; _m.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.mesh.setMatrixAt(n, _m); this.mesh.setColorAt(n, _c.set(b.c)); n++;
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
};
function burst(x, y, z, n, c, v = 3) { for (let i = 0; i < n && Bits.list.length < Bits.max; i++) { const a = rnd() * TAU, u = rnd() * v; Bits.list.push({ x, y, z, vx: Math.cos(a) * u, vz: Math.sin(a) * u, vy: 1.5 + rnd() * v, life: .4 + rnd() * .5, s: .6 + rnd() * .9, c }); } }

const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
const DISC = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), RING = new THREE.RingGeometry(.9, 1, 44).rotateX(-Math.PI / 2);
const ARC = new THREE.RingGeometry(.45, 1, 24, 1, Math.PI / 2 - 1.15, 2.3).rotateX(Math.PI / 2);
function lightning(x0, y0, z0, x1, y1, z1) {
  const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8, j = i && i < 8 ? .3 : 0; p.push(new THREE.Vector3(lerp(x0, x1, t) + (rnd() - .5) * j, lerp(y0, y1, t) + (rnd() - .5) * j, lerp(z0, z1, t) + (rnd() - .5) * j)); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0), 16, .05, 5), flat('#fff27a', 1)); G.scene.add(m); G.fx.push({ m, life: .2, max: .2, own: true });
}
function ringFx(x, y, z, r, c, life = .4) { const m = new THREE.Mesh(RING, flat(c, .9)); m.position.set(x, y + .12, z); G.scene.add(m); G.fx.push({ m, life, max: life, up(f) { m.scale.setScalar(Math.max(.01, r * (1 - f.life / f.max))); } }); }

/* ---- 掉落物 ---- */
function dropPick(k, x, z, n = 1) {
  const t = G.world.tileAt(x, z), y = t ? t.y : G.player.y, m = meshOf(geo('i_' + k)); m.scale.setScalar(.42); G.scene.add(m);
  G.picks.push({ k, n, m, x, z, y: y + .5, vx: (rnd() - .5) * 2.4, vz: (rnd() - .5) * 2.4, vy: 3, age: 0 });
}
function updatePicks(dt) {
  const P = G.player, pull = gather().pull;
  G.picks = G.picks.filter(p => {
    p.age += dt; const d = Math.hypot(P.x - p.x, P.z - p.z), t = G.world.tileAt(p.x, p.z), gy = t ? t.y + .1 : P.y + .1;
    if (p.age > .45 && d < pull && !P.dead) { const v = (7 + pull) * dt / Math.max(d, .1); p.x += (P.x - p.x) * Math.min(1, v); p.z += (P.z - p.z) * Math.min(1, v); p.y = damp(p.y, P.y + .5, 10, dt); }
    else { p.vy -= 12 * dt; p.y += p.vy * dt; if (p.y < gy) { p.y = gy; p.vy = Math.abs(p.vy) > 1 ? -p.vy * .35 : 0; p.vx *= .5; p.vz *= .5; } const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; if (G.world.tileAt(nx, nz)) { p.x = nx; p.z = nz; } }
    p.m.position.set(p.x, p.y, p.z); p.m.rotation.y += dt * 2; const tl = G.world.tileAt(p.x, p.z); p.m.visible = !tl || tl.shown;
    if (d < .5 && p.age > .45 && !P.dead) { G.inv[p.k] = (G.inv[p.k] || 0) + p.n; Sound.play('pick'); UI.gain(p.k, p.n); G.scene.remove(p.m); return false; }
    if (p.age > 150) { G.scene.remove(p.m); return false; }
    return true;
  });
}

/* ---- 投射物与范围效果 ---- */
function shoot(o) {
  const s = Object.assign({ spd: 10, life: 1.5, r: .3, dmg: 5, foe: false, pierce: false, hit: new Set() }, o);
  s.m = meshOf(typeof s.geo === 'string' ? geo(s.geo) : s.geo); s.m.scale.setScalar(s.scale || 1); s.m.position.set(s.x, s.y, s.z); s.m.rotation.y = s.a; G.scene.add(s.m); G.shots.push(s); return s;
}
function updateShots(dt) {
  G.shots = G.shots.filter(s => {
    s.life -= dt; const px = s.x, pz = s.z; s.x += Math.sin(s.a) * s.spd * dt; s.z += Math.cos(s.a) * s.spd * dt; s.m.position.set(s.x, s.y, s.z); if (s.spin) s.m.rotation.y += dt * s.spin;
    let end = s.life <= 0; const t = G.world.tileAt(s.x, s.z);
    if (t ? t.y > s.y + .1 : s.x > 2000) end = true; else if (G.inside && s.x > 2000) for (let i = 1; i < 4; i++) if (!Room.clear(lerp(px, s.x, i / 3), lerp(pz, s.z, i / 3), t.y)) { end = true; break; } // 墙挡得住子弹
    if (s.each) s.each(s, dt);
    if (s.foe) {
      const P = G.player;
      if (Math.hypot(P.x - s.x, P.z - s.z) < s.r + P.r && Math.abs(P.y + .4 - s.y) < 1.1 && hurtPlayer(s.dmg, s.x, s.z)) end = true;
      else if (G.raid && G.shelter.covers(s.x, s.z, 0) && !G.shelter.d.broken) { G.shelter.hurt(s.dmg); end = true; }
    } else for (const e of G.enemies) if (!s.hit.has(e) && !e.dead && !e.under && Math.hypot(e.x - s.x, e.z - s.z) < s.r + e.r && Math.abs(e.y + .5 - s.y) < 1.3) { s.hit.add(e); if (s.type !== 'none') { hurtFoe(e, s.dmg, s.type, s.x - Math.sin(s.a), s.z - Math.cos(s.a)); if (s.eff && !e.dead && rnd() < .5) s.eff(e); } if (!s.pierce) { end = true; break; } }
    if (end) { if (s.end) s.end(s); else burst(s.x, s.y, s.z, 4, '#ffffff', 1.5); G.scene.remove(s.m); return false; }
    return true;
  });
}
/* 圆形范围：delay 秒的预警之后生效；life>0 时持续存在，每 tick 秒结算 */
function zone(o) {
  const z = Object.assign({ r: 1, delay: .7, life: 0, tick: .5, dmg: 5, foe: true, col: o.foe === false ? '#ffd257' : '#ff4040', t: 0, k: 0 }, o);
  const t = G.world.tileAt(z.x, z.z); z.y = (t ? t.y : G.player.y) + .09;
  z.m = new THREE.Group(); z.d = new THREE.Mesh(DISC, flat(z.col, .25)); z.ring = new THREE.Mesh(RING, flat(z.col, .8)); z.ring.scale.setScalar(z.r); z.m.add(z.d, z.ring); z.m.position.set(z.x, z.y, z.z); G.scene.add(z.m); G.zones.push(z); return z;
}
function updateZones(dt) {
  G.zones = G.zones.filter(z => {
    z.t += dt; z.d.scale.setScalar(Math.max(.01, z.r * Math.min(1, z.delay ? z.t / z.delay : 1)));
    if (z.t < z.delay) return true;
    if (!z.on) { z.on = true; if (z.boom) z.boom(z); z.k = 0; }
    if ((z.k -= dt) <= 0) {
      z.k = z.tick;
      if (z.foe) { const P = G.player; if (Math.hypot(P.x - z.x, P.z - z.z) < z.r + P.r * .5 && Math.abs(P.y - z.y) < 1.2) hurtPlayer(z.dmg, z.x, z.z); if (G.raid && G.shelter.dist(z.x, z.z) < z.r * .6) G.shelter.hurt(z.dmg); }
      else for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.r) if (z.type !== 'none') { hurtFoe(e, z.dmg, z.type, z.x, z.z); if (z.eff && !e.dead) z.eff(e); }
    }
    if (z.t >= z.delay + z.life) { G.scene.remove(z.m); return false; }
    z.ring.material.opacity = .4; return true;
  });
}

/* ---- 玩家 ---- */
class Player {
  constructor(d = {}) {
    this.h = makeHero(G.wear); G.scene.add(this.h.root); this.x = d.x ?? 0; this.z = d.z ?? 4; this.r = .24; this.a = 0; this.vx = this.vz = 0;
    const t = G.world.tileAt(this.x, this.z); this.y = t ? t.y : 0; this.hp = d.hp ?? 1e9; this.equip(); this.hp = Math.min(this.hp, this.maxHp);
    this.cds = {}; this.inv = 0; this.roll = 0; this.swing = 0; this.combo = 0; this.walk = 0; this.vy = 0; this.onFloor = true; this.combat = 0; this.swim = 0; this.immersion = 0;
  }
  get maxHp() { return 100 + (G.shelter.lv - 1) * 7 + (buff('tough') ? 40 : 0); }
  /* 攻击力看手里这件武器出自几级的房子，再加上庇护所的品质和同路线的被动 */
  get power() { const S = G.shelter, w = armed(); return quint(w.lv) * (1 + S.d.q * .12) * (1 + S.fx(ROUTES[w.route].fx)) * (bless('power') ? 1.3 : 1) * (buff('power') ? 1.25 : 1); }
  equip() { const e = armed(), h = this.h; if (h.wpn) { h.handR.remove(h.wpn); h.wpn.geometry.dispose(); } h.wpn = meshOf(wpnGeo(G.wear.wpn), h.mat); h.wpn.position.set(0, -.13, .05); h.wpn.rotation.x = /gun|cannon|crossbow|saw|book|orb/.test(e.wk) ? .45 : e.wk === 'bow' ? .3 : /staff|wand/.test(e.wk) ? .65 : 1.4; if (e.wk === 'bow') h.wpn.rotation.y = -Math.PI / 2; if (h.girl) h.wpn.scale.setScalar(.86); h.handR.add(h.wpn); this.cd = 0; this.rush = 0; }
  move(dx, dz) {
    const W = G.world, stuck = !W.free(this.x, this.z, this.y, this.r); let hit = false;
    const go = (nx, nz, axis) => { if (stuck ? !!W.tileAt(nx, nz) : W.free(nx, nz, this.gy ?? this.y, this.r)) { this.x = nx; this.z = nz; } else { hit = true; if (G.inside) this[axis] = 0; } };
    if (dx) go(this.x + dx, this.z, 'vx'); if (dz) go(this.x, this.z + dz, 'vz'); return hit;
  }
  update(dt, time) {
    const W = G.world, S = G.shelter, I = Input, h = this.h;
    for (const k in this.cds) this.cds[k] -= dt; this.cd -= dt; this.inv -= dt; this.combat -= dt; this.swing = Math.max(0, this.swing - dt * 4.2);
    if (this.dead && h.girl) { Girl.fall(this, dt); return; } h.fallY = 0; if (this.dead) { h.root.rotation.z = damp(h.root.rotation.z, 1.5, 8, dt); return; } h.root.rotation.z = 0;
    // 脱离战斗 4 秒后缓慢回血
    const rest = this.combat <= 0, hurtNow = this.hp < this.maxHp; let regen = (rest ? this.maxHp * .012 : 0) + S.fx('regen'); if (S.near(this, 6)) regen += 1.5 + S.fx('rest'); if (bless('regen')) regen += 2;
    this.hp = Math.min(this.maxHp, this.hp + regen * dt); if (rest && hurtNow && (this.rt = (this.rt || 0) - dt) < 0) { this.rt = .7; const a = rnd() * TAU; Bits.list.push({ x: this.x + Math.cos(a) * .4, y: this.y + .3, z: this.z + Math.sin(a) * .4, vx: 0, vz: 0, vy: 3.4, life: .6, s: .8, c: '#8ddf7c' }); }
    if (this.fly) { // 弹射中
      const f = this.fly; f.t += dt / f.dur; const t = Math.min(1, f.t); this.x = lerp(f.x0, f.x1, t); this.z = lerp(f.z0, f.z1, t); this.y = lerp(f.y0, f.y1, t) + Math.sin(t * Math.PI) * (f.h || 5);
      h.root.position.set(this.x, this.y, this.z); h.root.rotation.set(f.ride ? (f.ship ? 0 : .15) : t * TAU, this.a, f.ride ? Math.sin(time * 2) * .08 : 0, 'YXZ'); if (h.girl && !f.ride) Girl.soar(this, dt, t, time); if (f.ride) { h.armL.rotation.x = h.armR.rotation.x = f.ship ? 0 : -2.9; h.legL.rotation.x = h.legR.rotation.x = f.ship ? 0 : .7; h.wpn.visible = false; if (t >= 1) { h.root.remove(f.ride); h.wpn.visible = true; } } if (rnd() < .5) burst(this.x, this.y, this.z, 1, '#fff', 1);
      if (t >= 1 && f.land) { this.fly = null; this.gy = f.y1; this.vx = this.vz = 0; h.root.rotation.set(0, this.a, 0); f.land(); }
      else if (t >= 1) { this.fly = null; h.root.rotation.set(0, this.a, 0); W.reveal(this.x, this.z, this.vision); Sound.play('boom'); burst(this.x, this.y, this.z, 14, '#ffffff', 3); }
      return;
    }
    // 移动：屋外以屏幕方向为准，屋内以视线方向为准；进出门时由剧情接管
    let ix = 0, iz = 0; const K = G.hold > 0 ? {} : I.keys, wt = G.hold > 0 && this.walkTo;
    if (wt) { const dx = wt.x - this.x, dz = wt.z - this.z, d = Math.hypot(dx, dz), m = Math.min(d, 2.6 * dt); if (d > .02) { this.x += dx / d * m; this.z += dz / d * m; this.a += angDiff(this.a, d > .25 ? Math.atan2(dx, dz) : wt.a ?? Math.PI) * Math.min(1, dt * 12); this.walk += dt * 12; } this.inv = .5; this.hurtT = 0; }
    if (K.KeyW || K.ArrowUp) iz--; if (K.KeyS || K.ArrowDown) iz++; if (K.KeyA || K.ArrowLeft) ix--; if (K.KeyD || K.ArrowRight) ix++;
    if (I.stick && !(G.hold > 0)) { ix = I.stick.x; iz = I.stick.y; }
    const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    // 室外按最接近镜头朝向的方块轴移动。
    const axis = G.inside ? Look.yaw : Math.round(Cam.yaw / (Math.PI / 2)) * (Math.PI / 2);
    const c = Math.cos(axis), s = Math.sin(axis), wx = ix * c + iz * s, wz = -ix * s + iz * c, on = G.inside ? null : W.tileAt(this.x, this.z), wet = on && on.liq && this.y < on.y + .3 ? on.liq : null, ice = on && on.kind === 'ice', spd = (G.inside ? 3.4 : 4.5 * (1 + S.fx('speed')) * (bless('speed') ? 1.2 : 1) * (buff('speed') ? 1.25 : 1)) * (this.slow > 0 ? .55 : 1) * (wet ? LIQ[wet].slow : on && on.kind === 'sand' ? .62 : 1); this.slow -= dt; if (on) this.terrain(on, wet, dt);
    if (this.roll > 0) { this.roll -= dt; { const v = h.girl && !this.slide ? 8.6 : 11; this.move(Math.sin(this.ra) * v * dt, Math.cos(this.ra) * v * dt); }; if (this.roll <= 0) this.slide = false; }
    else { const grip = ice ? 1.7 : 14; this.vx = damp(this.vx, wx * spd, grip, dt); this.vz = damp(this.vz, wz * spd, grip, dt); this.move(this.vx * dt, this.vz * dt); }
    const moving = Math.hypot(this.vx, this.vz) > .5;
    // 朝向：屋内朝视线方向；屋外跟随鼠标所指的地面位置（触屏或鼠标还没动过时朝移动方向）
    if (G.inside) this.a = Look.yaw + Math.PI;
    else if (this.swing <= 0 && this.roll <= 0 && !wt) {
      const ax = I.aim.x - this.x, az = I.aim.z - this.z;
      if (!I.touch && I.mouse && Math.hypot(ax, az) > .05) this.a += angDiff(this.a, Math.atan2(ax, az)) * Math.min(1, dt * 18);
      else if (moving) this.a += angDiff(this.a, Math.atan2(this.vx, this.vz)) * Math.min(1, dt * 13);
    }
    const t = W.tileAt(this.x, this.z); if (t) this.gy = t.y;
    if (G.inside && this.vy <= 0 && (this.y <= this.gy + .04 || this.onFloor && this.y - this.gy < .4)) {
      this.onFloor = true;
      this.y = Math.abs(this.y - this.gy) < .004 ? this.gy : damp(this.y, this.gy, 22, dt);
      this.vy = 0;
    } else {
      this.onFloor = false;
      this.vy -= 16 * dt; this.y += this.vy * dt;
      if (this.y <= this.gy) {
        if (G.inside) { this.y = this.gy; this.vy = 0; this.onFloor = true; }
        else { this.y = damp(this.y, this.gy, 26, dt); if (this.y > this.gy - .02) this.y = Math.max(this.y, this.gy); this.vy = Math.max(0, this.vy); }
      }
    }
    // 展开脚下
    const cx = Math.round(this.x), cz = Math.round(this.z);
    if (cx !== this.cx || cz !== this.cz) { this.cx = cx; this.cz = cz; if (G.inside) { if (t && t.cell && t.cell.out) Room.leave(false, t.cell.gate); } else if (W.reveal(cx, cz, this.vision + (t && t.ch.edge ? 1 : 0))) Sound.play('reveal'); if (!G.inside && !G.space) arrive(); }

    if (I.down || I.tap || K.KeyJ) this.attack(); I.tap = false;
    // 动画
    this.walk += dt * (moving ? 12 : 0); const w = moving || wt ? Math.sin(this.walk) : 0, sw = this.swing;
    if (h.girl) Girl.update(this, dt, time, moving, wt); else {
    const go = moving || wt ? 1 : 0, cw = Math.cos(this.walk) * go, lit = !!h.torch, br = Math.sin(time * 2.4);
    h.legL.rotation.x = w * .85; h.legR.rotation.x = -w * .85; h.kneeL.rotation.x = Math.max(0, -cw) * 1.15; h.kneeR.rotation.x = Math.max(0, cw) * 1.15; h.armL.rotation.x = lit ? -1.15 + w * .08 : -w * .7; h.armR.rotation.x = w * .4; h.armL.rotation.z = -.06 - br * .015; h.armR.rotation.z = .06 + br * .015; h.handL.rotation.x = lit ? -.35 : -.3 - go * .45; h.handR.rotation.x = -.3 - go * .15; h.body.rotation.set(go * .1, w * .12, 0);
    h.body.position.y = .42 + Math.abs(w) * .04; h.head.position.y = .62 + Math.abs(w) * .05 + (moving ? 0 : Math.sin(time * 2.4) * .012); h.head.rotation.z = w * .04;
    if (sw > 0) { if (this.act === 'chop') { const k = 1 - sw; h.armR.rotation.x = k < .3 ? lerp(-.6, -2.7, k / .3) : lerp(-2.7, -.35, Math.min(1, (k - .3) / .35)); h.armR.rotation.y = -.25; h.body.rotation.x = k < .3 ? -.08 : .22 * sw + .05; } else if (this.act === 'swing') { h.armR.rotation.x = -1.5; h.armR.rotation.y = (this.combo ? 1 : -1) * lerp(-1.3, 1.5, 1 - sw); } else h.armR.rotation.x = -1.5; } else h.armR.rotation.y = 0;
    // 游泳：趴在水面上交替划臂、打腿，头抬出水面
    if (this.swim > .01) {
      const k = this.swim, t = time * (moving ? 8 : 3.4), a1 = Math.sin(t), a2 = -a1, f = Math.sin(t * 2), mx = (o, p, v) => o[p] = lerp(o[p], v, k);
      mx(h.armL.rotation, 'x', -1.55 - 1.3 * a2); mx(h.armR.rotation, 'x', -1.55 - 1.3 * a1); mx(h.armL.rotation, 'z', -.34 - .14 * a2); mx(h.armR.rotation, 'z', .34 + .14 * a1); mx(h.armR.rotation, 'y', 0);
      mx(h.handL.rotation, 'x', -.12); mx(h.handR.rotation, 'x', -.12);
      mx(h.legL.rotation, 'x', .24 * f); mx(h.legR.rotation, 'x', -.24 * f); mx(h.kneeL.rotation, 'x', .14 + .18 * Math.max(0, f)); mx(h.kneeR.rotation, 'x', .14 + .18 * Math.max(0, -f));
      mx(h.body.rotation, 'x', .06); mx(h.body.rotation, 'y', 0); mx(h.body.rotation, 'z', 0);
      mx(h.head.rotation, 'x', -.8); mx(h.head.rotation, 'z', 0); mx(h.body.position, 'y', .42); mx(h.head.position, 'y', .64);
    }
    h.root.position.set(this.x, this.y, this.z); this.spinT = Math.max(0, (this.spinT || 0) - dt); h.root.rotation.set(this.roll > 0 && !this.slide ? (1 - this.roll / .3) * TAU : this.slide ? .35 : this.swim * 1.2, this.a + (this.spinT > 0 ? this.spinT * 26 : 0), 0, 'YXZ'); }
    wade(this, t, dt);
    h.root.position.y -= this.immersion;
    h.root.visible = !G.inside && !(Cam.zoom > .8) && !(this.inv > 0 && this.hurtT > 0 && Math.sin(time * 40) > .3); this.hurtT -= dt;
  }
  /* 脚下的地形各有脾气：岩浆灼人，温泉养人，流沙往中心拽 */
  terrain(t, wet, dt) {
    if (wet && wet !== 'water' && wet !== 'spa' && Math.hypot(this.vx, this.vz) > 1 && rnd() < .25) burst(this.x, t.y + .15, this.z, 1, LIQ[wet].b, 1.8);
    if (wet === 'lava' && this.roll <= 0 && !buff('fire') && hurtPlayer(7 + (t.ch.ring || 1) * 3, this.x + Math.sin(this.a), this.z + Math.cos(this.a))) { burst(this.x, t.y + .3, this.z, 14, '#ff8d3a', 3); Sound.play('fire'); }
    if (wet === 'spa' && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .05 * dt); if (rnd() < .12) burst(this.x, t.y + .5, this.z, 1, '#8ddf7c', 2); }
    if (t.pit && this.roll <= 0) { const dx = t.pit[0] - this.x, dz = t.pit[1] - this.z, d = Math.hypot(dx, dz); if (d > .25) this.move(dx / d * 1.5 * dt, dz / d * 1.5 * dt); if (rnd() < .2) burst(this.x, t.y + .1, this.z, 1, '#e8c070', 1.4); }
  }
  get vision() { return CFG.revealRadius + G.shelter.fx('vision') + (buff('sight') ? 1 : 0); }
  jump() {
    if (G.hold > 0 || Reveal.cur || this.dead || this.fly || this.roll > 0 || this.vy > 0 || this.y > this.gy + .05) return;
    const t = G.world.tileAt(this.x, this.z);
    if (!G.inside && t) for (const p of t.props) if (p.pad && Math.hypot(this.x - t.x, this.z - t.z) < .72) { const to = p.pad, d = Math.hypot(to.x - t.x, to.z - t.z); this.fly = { x0: this.x, z0: this.z, y0: this.y, x1: to.x, z1: to.z, y1: to.y, t: 0, dur: .7 + d * .05, to }; this.a = Math.atan2(to.x - t.x, to.z - t.z); this.inv = 2; Sound.play('jump'); return; }
    const a = Math.hypot(this.vx, this.vz) > .5 ? Math.atan2(this.vx, this.vz) : this.a;
    if (!G.inside && leapGap(this, a)) return;
    this.vy = 5; this.onFloor = false;
    Sound.play('jump');
  }
  dodge() {
    if (G.inside) return this.jump();
    if (G.hold > 0 || Reveal.cur || this.dead || this.fly || this.roll > 0) return; const two = this.h.girl && this.hop === 1 && G.clock - this.hopT < .75; if (this.cds.roll > 0 && !two) return; // 女主角可以接连跃两次，每次短一些
    this.hop = two ? 2 : 1; this.hopT = G.clock; this.cds.roll = buff('roll') ? .32 : two ? 1 : .75; this.roll = .3; this.slide = false; this.inv = Math.max(this.inv, .36); this.hurtT = 0;
    this.ra = Math.hypot(this.vx, this.vz) > .5 ? Math.atan2(this.vx, this.vz) : this.a; this.a = this.ra; Sound.play('swing');
  }
  aimAt() {
    if (G.inside) { // 平视：准星方向上有敌人就锁定它的距离，否则取视线落地处
      const a = Look.yaw + Math.PI; let d = Look.pitch < -.15 ? clamp(1.3 / Math.tan(-Look.pitch), 1, 6) : 5, bd = 99; for (const e of G.enemies) { const q = Math.hypot(e.x - this.x, e.z - this.z); if (e.sp === 'room' && q < bd && Math.abs(angDiff(a, Math.atan2(e.x - this.x, e.z - this.z))) < .16 + .5 / Math.max(q, .5)) bd = q; } if (bd < 99) d = bd; return { a, x: this.x + Math.sin(a) * d, z: this.z + Math.cos(a) * d };
    }
    if (!Input.touch && !Input.keys.KeyJ) return { a: Math.atan2(Input.aim.x - this.x, Input.aim.z - this.z), x: Input.aim.x, z: Input.aim.z };
    let b = null, bd = 9; for (const e of G.enemies) { const d = Math.hypot(e.x - this.x, e.z - this.z); if (e.awake && !e.under && d < bd) { bd = d; b = e; } }
    if (!b) for (const p of nearProps(1.8)) { const d = Math.hypot(p.x - this.x, p.z - this.z); if (d < bd) { bd = d; b = p; } }
    return b ? { a: Math.atan2(b.x - this.x, b.z - this.z), x: b.x, z: b.z } : { a: this.a, x: this.x + Math.sin(this.a) * 4, z: this.z + Math.cos(this.a) * 4 };
  }
  attack() {
    if ((G.inside && !Room.fight()) || this.dead || this.fly || this.cd > 0 || this.roll > 0 || G.hold > 0) return; const a = armed().atk, D = ATK[a.k], A = this.aimAt(), W2 = gather(), foe = G.inside || G.enemies.some(e => { const d = Math.hypot(e.x - this.x, e.z - this.z); return !e.dead && (d < 2.6 || e.awake && d < 8); });
    // 身边没有怪物时专心干活：抡起对应的工具，不放武器招式
    const near = nearProps(W2.r + .4).filter(p => { const d = Math.hypot(p.x - this.x, p.z - this.z); return d < W2.r + (p.r || .3) && (d < .8 || Math.abs(angDiff(A.a, Math.atan2(p.x - this.x, p.z - this.z))) < 1.25); }).slice(0, W2.n);
    if (!foe && near.length) {
      const k = near.map(needOf).find(k => k && G.gear[k]) || null; this.cd = .42 / (1 + toolBonus(k) * .5); this.a = Math.atan2(near[0].x - this.x, near[0].z - this.z); this.swing = 1; this.act = 'chop'; Gear.show(k); this.useT = .5; Sound.play('swing'); G.later.push([.13, () => near.forEach(p => p.gone || hitProp(p))]); return;
    }
    Gear.show(null); this.useT = 0; const melee = /slash|wave|thrust|smash|quake|dash|leap|whirl/.test(a.k);
    this.cd = D.cd; this.a = A.a; this.swing = 1; this.act = melee ? 'swing' : 'point'; this.combo ^= 1;
    D.f(this, { A, fx: Math.sin(A.a), fz: Math.cos(A.a), y: this.y + .5, d: this.power * D.c, t: a.type, col: TYPES[a.type][1], n: a.n });
    if (D.cd >= .3 || !(this.hc > G.clock)) { this.hc = G.clock + .34; near.forEach(hitProp); } // 打怪时也能顺手采集，照样消耗工具
  }
}
function boom(x, y, z, r, dmg, type, col, eff) {
  ringFx(x, y - .3, z, r, col); burst(x, y, z, 18, col, r * 1.5); if (type !== 'ice' && type !== 'holy') Sound.play('boom');
  for (const e of [...G.enemies]) if (!e.dead && Math.hypot(e.x - x, e.z - z) < r + e.r) { hurtFoe(e, dmg, type, x, z); if (eff && !e.dead) eff(e); }
}
function hurtPlayer(n, x, z) {
  const P = G.player; if (P.dead || P.inv > 0 || P.fly) return false;
  n = Math.max(1, Math.round(n * (1 - G.shelter.fx('armor')) * (buff('armor') ? .7 : 1))); P.hp -= n; P.inv = .7; P.hurtT = .7; P.combat = 5; G.shake = Math.max(G.shake, .25); Sound.play('hurt'); UI.flash(); floatText(P.x, P.y + 1.3, P.z, n, '#ff5a5a');
  const a = Math.atan2(P.x - x, P.z - z); P.vx += Math.sin(a) * 7; P.vz += Math.cos(a) * 7;
  if (P.hp <= 0) die(); return true;
}
function die() {
  const P = G.player; P.hp = 0; P.dead = true; const lost = []; const raid = !!G.raid;
  for (const k in G.inv) { const n = Math.floor(G.inv[k] * (raid ? .3 : .2)); if (n) { G.inv[k] -= n; lost.push(RES[k] + ' ' + n); } }
  Raid.lose(); UI.death(raid, lost);
}
function respawn() {
  Room.leave(true); Cave.leave(true); const P = G.player; P.dead = false; P.hp = P.maxHp * .7; P.x = G.shelter.front.x; P.z = G.shelter.front.z; P.y = P.gy = 0; P.vx = P.vz = 0; P.inv = 2; P.h.root.rotation.set(0, 0, 0); P.cx = null; G.zones.forEach(z => G.scene.remove(z.m)); G.zones = []; Cam.snap = true; save();
}

/* ---- 采集与互动 ---- */
/* 采集能力随庇护所等级提高：每下的力道、一次能采几个、够得着多远、多掉多少 */
const toolBonus = k => k && G.gear[k] ? (CAT[G.gear[k].id].lv - 1) * .08 : 0;
const gather = () => { const l = G.shelter.lv; return { pow: 1 + (l - 1) / 5, n: 2 + (l / 4 | 0), r: 1.6 + l * .05, more: (1 + (l - 1) * .06) * (bless('gather') ? 1.5 : 1) * (buff('gather') ? 1.6 : 1), pull: 2.6 + l * .16 }; };
function nearProps(r) {
  const P = G.player, o = [], cx = Math.round(P.x), cz = Math.round(P.z);
  const R = Math.ceil(r + .5); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const t = G.world.tiles.get(tkey(cx + a, cz + b)); if (t && t.shown) for (const p of t.props) if (!p.gone && p.harvest && Math.hypot(p.x - P.x, p.z - P.z) < r + (p.r || 0)) o.push(p); }
  return o.sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z));
}
/* 没有对应的工具：只能掰下一点点，刚好够做第一把 */
function bareHand(p, need) {
  const k = PROPS[p.type].drop[0]; Sound.play('clink'); if (p.mesh) { const m = p.mesh; G.fx.push({ m: null, life: .2, max: .2, up(f) { m.rotation.z = Math.sin(f.life * 50) * f.life * .4; } }); }
  if ((k === 'wood' || k === 'stone') && (p.bits || 0) < 2 && rnd() < .35) { p.bits = (p.bits || 0) + 1; dropPick(k, p.x, p.z); }
  if (!(G.hintT > G.clock)) { G.hintT = G.clock + 6; toast(`${need === 'axe' ? '砍它要用斧子' : '敲它要用镐子'}，按 C 在随身工作台做一把`); }
}
function hitProp(p) {
  const W = gather(), need = needOf(p); if (need && !G.gear[need]) return bareHand(p, need); p.hp -= W.pow * (1 + toolBonus(need)); if (need) Gear.wearOut(need); Sound.play('chop'); const D = PROPS[p.type], col = { wood: '#c98a55', stone: '#aab2c0', food: '#f5c94c' }[D.drop[0]] || '#ffffff'; burst(p.x, p.t.y + .5, p.z, 6, col, 2.4);
  if (p.mesh) { const m = p.mesh; G.fx.push({ m: null, life: .22, max: .22, up(f) { m.rotation.z = Math.sin(f.life * 50) * f.life * .8; } }); }
  if (p.hp > .01) return;
  let n = rnd.int(D.drop[1], D.drop[2]) + (p.ch.ring >> 1); n = Math.floor(n * W.more * (1 + G.shelter.fx('gather')) + rnd()); const big = Math.ceil(n / 5);
  while (n > 0) { const k = Math.min(big, n); dropPick(D.drop[0], p.x, p.z, k); n -= k; }
  if (p.type === 'tree' && rnd() < .3) dropPick('food', p.x, p.z);
  G.world.removeProp(p, G.day + 3);
}
/* 返回当前可互动目标：{text, run} */
function interact() {
  const P = G.player; if (P.dead || P.fly || G.hold > 0 || Reveal.cur) return null; if (G.inside) return Room.target(); let best = null, bd = 1.5;
  const cx = Math.round(P.x), cz = Math.round(P.z);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
    const t = G.world.tiles.get(tkey(cx + a, cz + b)); if (!t || !t.shown) continue;
    for (const p of t.props) { if (p.gone) continue; if (p.hut) { p.doors.forEach((d, i) => { const q = Math.hypot(p.x + d.x + DIR[d.dir][0] * .3 - P.x, p.z + d.z + DIR[d.dir][1] * .3 - P.z); if (q < Math.min(bd, 1.35)) { bd = q; best = { anchor: { x: p.x + d.x, z: p.z + d.z, y: t.y }, text: '进入' + HUTS[p.hut].name, run: () => Room.enter(p, i) }; } }); continue; } const d = Math.hypot(p.x - P.x, p.z - P.z); if (d > bd) continue;
      if (p.chest && !p.opened) { best = { anchor: p, chest: p, text: '打开' + ({wood:'普通', gold:'蓝色', red:'红色', rainbow:'彩色'}[p.chest] || '') + '宝箱', run: () => openChest(p) }; bd = d; }
      else if (p.cave) { best = { anchor: p, text: '进入地洞', run: () => Cave.enter(p) }; bd = d; }
      else if (p.exit) { best = { anchor: p, text: '爬出地洞', run: () => Cave.leave() }; bd = d; }
      else if (p.poi) { const q = poiAction(p); if (q) { best = { ...q, anchor: p }; bd = d; } }
      else if (p.gate) { const q = gateAction(p); if (q) { best = { ...q, anchor: p }; bd = d; } }
      else if (p.fix) { best = { anchor: p, text: `修好木桥（木材 ${G.inv.wood || 0}/8）`, run: () => { if (!G.shelter.pay({ wood: 8 })) { Sound.play('no'); toast('木材不够'); return; } G.world.openLink(p.fix, P); Sound.play('level'); } }; bd = d; } }
  }
  for (const w of G.wild) { const d = Math.hypot(w.x - P.x, w.z - P.z); if (d < bd && w.m.visible && !w.gone) { bd = d; best = { anchor: w, text: `带${ANIMALS[w.k].name}回家（麦穗 ${G.inv.food || 0}/3）`, run: () => tame(w) }; } }
  if (!best && !G.space) best = Farm.target(P, 1.1);
  if (!best && G.shelter.seen && !G.shelter.swap) { bd = 1.4; G.shelter.doors.forEach((d, i) => { const q = Math.hypot(P.x - d.x - DIR[d.dir][0] * .4, P.z - d.z - DIR[d.dir][1] * .4); if (q < bd) { bd = q; best = { anchor: d, text: '进入' + G.shelter.e.name, run: () => Room.enter(null, i) }; } }); }
  return best;
}

/* ---- 野生动物 ---- */
function spawnWild(isl) {
  for (const k of [...isl.B.animals, ...(isl.home ? [] : isl.B.animals)]) if (G.wild.length < 24 && rnd() < (isl.home || k === 'sheep' ? 1 : .6)) { const t = rnd.pick(isl.list); if (t.liq || !G.world.free(t.x, t.z, t.y, .3)) continue; const m = meshOf(geo(k)); G.scene.add(m); G.wild.push({ k, x: t.x, z: t.z, y: t.y, m, a: 0, t: 0, go: 0, isl }); }
}
function tame(w) {
  if (G.shelter.d.animals.length >= G.shelter.capacity) { toast('牧场住满了，换更高级的庇护所可以扩容'); Sound.play('no'); return; }
  if (!G.shelter.pay({ food: 3 })) { toast('麦穗不够'); Sound.play('no'); return; }
  w.gone = true; Sound.play('heal'); toast(`${ANIMALS[w.k].name}乘着气球飘回家了`); G.shelter.d.animals.push({ k: w.k });
  const b = meshOf(geo('balloon')); w.m.add(b); b.position.y = .5; G.fx.push({ m: w.m, life: 3, max: 3, keep: true, up(f) { w.m.position.y += .05; w.m.rotation.y += .02; }, done: () => G.shelter.syncBeasts() });
}
function updateWild(dt, time) {
  if (G.inside || G.space) return;
  G.wild = G.wild.filter(w => {
    if (w.gone) return false; if (Math.hypot(w.x - G.player.x, w.z - G.player.z) > 60) { G.scene.remove(w.m); w.isl.wild = false; return false; }
    if ((w.t -= dt) < 0) { w.t = 1 + rnd() * 3; w.go = rnd() < .5; w.a = rnd() * TAU; }
    if (w.go) { const nx = w.x + Math.sin(w.a) * dt * .8, nz = w.z + Math.cos(w.a) * dt * .8; if (G.world.free(nx, nz, w.y, .25) && !(G.world.tileAt(nx, nz) || {}).liq) { w.x = nx; w.z = nz; } else w.t = 0; }
    const t = G.world.tileAt(w.x, w.z); if (t) { w.y = damp(w.y, t.y, 12, dt); w.m.visible = t.shown; }
    w.m.position.set(w.x, w.y + (w.go ? Math.abs(Math.sin(time * 9 + w.x)) * .08 : 0), w.z); w.m.rotation.y += angDiff(w.m.rotation.y, w.a) * Math.min(1, dt * 6); return true;
  });
}
function updateFx(dt) {
  G.fx = G.fx.filter(f => { f.life -= dt; if (f.up) f.up(f); if (f.m && f.m.material && f.m.material.transparent) f.m.material.opacity = Math.max(0, f.life / f.max); if (f.life > 0) return true; if (f.m) { G.scene.remove(f.m); if (f.own) f.m.geometry.dispose(); } if (f.done) f.done(); return false; });
  const run = G.later.filter(l => (l[0] -= dt) <= 0); G.later = G.later.filter(l => l[0] > 0); run.forEach(l => l[1]());
}
