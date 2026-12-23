'use strict';
/* 空岛之间的连接：哪些能直接走，哪些需要工具；以及探索工具 */
const LINKS = {
  natural: '天然石桥', broken: '破损木桥', stone: '浮空碎石', launch: '弹射台', rainbow: '彩虹路',
  vine: '巨型藤蔓', wind: '风之通道', portal: '古代传送门', hidden: '隐藏道路', ship: '飞艇航线'
};
/* 工具：庇护所建到 lv 级后可以在“工具”页制作，做一次永久有效 */
const TOOLS = {
  hook: { name: '藤钩', lv: 3, cost: { wood: 25, stone: 20 }, txt: '展开巨型藤蔓，沿着它走到对岸' },
  glider: { name: '滑翔翼', lv: 5, cost: { wood: 30, wool: 5 }, txt: '在风之通道乘风滑翔' },
  lamp: { name: '寻路灯', lv: 8, cost: { sand: 14, spore: 12 }, txt: '照出看不见的隐藏道路' },
  ship: { name: '飞艇', lv: 12, cost: { wood: 80, wool: 14, ice: 18 }, txt: '从飞艇码头起航，飞往更远的岛' }
};
const hasTool = k => !!(G.tools && G.tools[k]) || (k === 'lamp' && G.shelter && G.shelter.fx('vision') > 0);

Object.assign(MODELS, {
  goldopen: () => [box(.8, .44, .54, '#3f62b8', 0, .22, 0), box(.84, .18, .56, '#4f79d8', 0, .68, -.32, { rx: -1.1 }), box(.11, .46, .58, '#ffc93d', -.25, .22, 0), box(.11, .46, .58, '#ffc93d', .25, .22, 0), box(.66, .05, .4, '#1f2c58', 0, .44, 0)],
  i_shard: () => [gem(.3, '#c58bff', 0, .46, 0, { sy: 1.6, glow: .6 }), gem(.15, '#e6ccff', .26, .26, .1, { sy: 1.5, glow: .6 }), gem(.13, '#a86cf0', -.24, .22, .08, { sy: 1.5, glow: .6 })],
  /* 栏杆：立在路的外侧，长两格 */
  rail: () => [cyl(.05, .06, .6, '#7b4a30', .44, .3, -.8, { seg: 7 }), cyl(.05, .06, .6, '#7b4a30', .44, .3, .8, { seg: 7 }), box(.05, .05, 1.7, '#e0b884', .44, .5, 0), box(.05, .05, 1.7, '#e0b884', .44, .27, 0), ball(.075, '#ffd98a', .44, .64, -.8, { glow: 1.1 })],
  vineleaf: v => [soft(.4, .05, .24, .02, v > .5 ? '#7bd06a' : '#4aa85c', .3, .06, 0, { rz: .35, ry: v * 6 }), soft(.34, .05, .2, .02, '#5fbf62', -.3, .06, .12, { rz: -.35, ry: v * 4 }), ...(v > .6 ? [ball(.1, '#ff9ac0', .1, .1, .2), ball(.04, '#ffe28a', .1, .2, .2)] : [])],
  vineknot: () => [torus(.34, .13, '#3f8a4a', 0, .16, 0, { rx: 1.57 }), torus(.25, .12, '#57b565', .02, .38, 0, { rx: 1.45 }), torus(.15, .1, '#6ac874', 0, .57, .02, { rx: 1.7 }), cyl(.03, .07, .5, '#57b565', 0, .85, .06, { rx: .5, seg: 7 }), ball(.13, '#ff9ac0', 0, 1.08, .2), soft(.42, .05, .24, .02, '#7bd06a', .42, .3, .1, { rz: .5 }), soft(.42, .05, .24, .02, '#7bd06a', -.42, .3, -.1, { rz: -.5 })],
  windgate: () => [cyl(.06, .08, 1.7, '#e8e2d4', -.62, .85, 0, { seg: 8 }), cyl(.06, .08, 1.7, '#e8e2d4', .62, .85, 0, { seg: 8 }), torus(.56, .05, '#a9efd4', 0, 1.25, 0, { glow: .9 }), box(.5, .16, .03, '#7be0c8', -.88, 1.6, 0, { rz: .25 }), box(.5, .16, .03, '#7be0c8', .88, 1.6, 0, { rz: -.25 }), cyl(.44, .5, .08, '#bfeee0', 0, .04, 0, { glow: .3 })],
  airring: () => [torus(.7, .045, '#c8fff0', 0, 0, 0, { glow: .9 }), torus(.5, .02, '#ffffff', 0, 0, .1, { glow: .7 })],
  portaloff: () => [box(1.7, .16, .8, '#8b90a8', 0, .08, 0), box(.28, 1.6, .36, '#a4abba', -.62, .9, 0), box(.28, 1.6, .36, '#a4abba', .62, .9, 0), box(1.6, .3, .42, '#b9c0ce', 0, 1.8, 0), gem(.14, '#6b6490', 0, 1.8, .22), box(.1, .3, .04, '#7a6fb0', -.62, 1, .19), box(.1, .3, .04, '#7a6fb0', .62, 1, .19)],
  portalon: () => [...MODELS.portaloff(), box(.98, 1.46, .06, '#8d5bff', 0, .9, 0, { glow: .9 }), torus(.32, .04, '#e6ccff', 0, .92, .05, { glow: 1.6 }), gem(.17, '#d8b0ff', 0, 1.8, .23, { glow: 1.6 })],
  runestone: () => [soft(.6, .95, .3, .1, '#8b90a8', 0, .46, 0, { rz: .06 }), torus(.16, .025, '#8fe8ff', 0, .62, .16, { glow: .9 }), ball(.05, '#8fe8ff', 0, .62, .17, { glow: 1.4 }), box(.2, .03, .02, '#8fe8ff', 0, .36, .16, { glow: .7 }), soft(.3, .16, .26, .06, '#7d8296', .38, .08, .1)],
  dock: () => [box(1.5, .12, 1.3, '#c98d58', 0, .06, 0), cyl(.07, .09, 1.9, '#7b4a30', -.66, .95, -.55, { seg: 8 }), box(.5, .3, .04, '#3b7ddd', -.4, 1.66, -.55), torus(.2, .05, '#e0b884', .56, .16, .4, { rx: 1.57 }), cyl(.08, .08, .3, '#7b4a30', .56, .24, .4)],
  airboat: () => [ball(.62, '#fff4e2', 0, 1.95, 0, { sz: 1.6 }), torus(.6, .07, '#ef5f5f', 0, 1.95, 0), torus(.5, .05, '#3b7ddd', 0, 1.95, .5), torus(.5, .05, '#3b7ddd', 0, 1.95, -.5), soft(.8, .32, 1.5, .12, '#a5653b', 0, .02, 0), box(.86, .08, 1.54, '#f1b83f', 0, .18, 0), ...[-1, 1].flatMap(x => [-1, 1].map(z => cyl(.015, .015, 1.3, '#7b4a30', x * .36, .84, z * .5, { seg: 5 }))), cyl(.05, .05, .2, '#5d6474', 0, .06, -.84, { rx: 1.57 }), box(.7, .1, .04, '#e8e2d4', 0, .06, -.95)],
  gliderwing: () => [box(1.1, .04, .7, '#ef6a5a', -.52, 1.32, 0, { rz: .2, ry: .2 }), box(1.1, .04, .7, '#ef6a5a', .52, 1.32, 0, { rz: -.2, ry: -.2 }), box(.12, .06, 1, '#fff4e2', 0, 1.42, 0), box(.7, .05, .05, '#7b4a30', 0, 1.05, .1), cyl(.02, .02, .4, '#7b4a30', -.25, 1.22, .06, { seg: 5 }), cyl(.02, .02, .4, '#7b4a30', .25, 1.22, .06, { seg: 5 })],
  t_hook: () => [torus(.3, .09, '#c99460', 0, .24, 0, { rx: 1.4 }), torus(.24, .08, '#dba974', 0, .38, 0, { rx: 1.7 }), cyl(.05, .05, .5, '#8a93a5', .1, .72, 0), torus(.17, .05, '#cfd8e4', .1, 1, 0)],
  t_glider: () => MODELS.gliderwing(),
  t_lamp: () => [cyl(.26, .3, .1, '#f1b83f', 0, .05, 0), cyl(.2, .2, .44, '#aef0ff', 0, .34, 0, { glow: .9 }), cyl(.05, .27, .2, '#f1b83f', 0, .66, 0), torus(.14, .03, '#8a5335', 0, .86, 0), ball(.1, '#ffffff', 0, .34, 0, { glow: 2 })],
  t_ship: () => MODELS.airboat()
});

/* 站在连接口时能做什么 */
function gateAction(p) {
  const ch = p.link, P = G.player, no = k => ({ text: `${LINKS[ch.type]}（需要${TOOLS[k].name}）`, run: () => { Sound.play('no'); toast(G.shelter.best >= TOOLS[k].lv ? `${TOOLS[k].name}可以在庇护所的“工具”页制作` : `庇护所建到 ${TOOLS[k].lv} 级后能做${TOOLS[k].name}`, null, 'tool:' + k); } });
  switch (ch.type) {
    case 'vine': return ch.open ? null : hasTool('hook') ? { text: '抛出藤钩，展开藤蔓', run: () => { G.world.openLink(ch, P); Sound.play('level'); burst(p.x, p.t.y + .8, p.z, 26, '#7bd06a', 4); } } : no('hook');
    case 'hidden': return ch.open ? null : hasTool('lamp') ? { text: '照亮隐藏的道路', run: () => { G.world.openLink(ch, P); Sound.play('heal'); burst(p.x, p.t.y + .8, p.z, 26, '#8fe8ff', 4); } } : no('lamp');
    case 'portal': return ch.open ? { text: '穿过传送门', run: () => { Sound.play('heal'); Room.fade(() => { const e = ch.type && p.to; warp(e.x, e.z); burst(e.x, e.y + 1, e.z, 30, '#c58bff', 4); G.hold = 0; }); G.hold = .5; } } : { text: `唤醒传送门（魔法水晶 ${G.inv.shard || 0}/1）`, run: () => { if (!G.shelter.pay({ shard: 1 })) { Sound.play('no'); toast('魔法水晶藏在野外建筑和蓝宝箱里', null, 'shard'); return; } G.world.openLink(ch, P); Sound.play('level'); for (const g of ch.gates) if (g.mesh) g.mesh.geometry = geo('portalon'); burst(p.x, p.t.y + 1, p.z, 40, '#c58bff', 5); } };
    case 'wind': return hasTool('glider') ? { text: '乘风滑翔', run: () => ride(p, 'gliderwing', .13, 2.4) } : no('glider');
    case 'ship': return hasTool('ship') ? { text: '搭乘飞艇', run: () => ride(p, 'airboat', .17, 3.6) } : no('ship');
  }
  return null;
}
function ride(p, model, pace, h) {
  const P = G.player, to = p.to, d = Math.hypot(to.x - P.x, to.z - P.z), m = meshOf(geo(model)); P.h.root.add(m); P.vx = P.vz = 0; P.recall = 0; P.a = Math.atan2(to.x - P.x, to.z - P.z); P.inv = 2 + d * pace; Sound.play('jump');
  P.fly = { x0: P.x, z0: P.z, y0: P.y, x1: to.x, z1: to.z, y1: to.y, t: 0, dur: 1 + d * pace, h, to, ride: m, ship: model === 'airboat' };
}
/* 空格：前面有一格宽的空隙、对面有落脚处时跳过去 */
function leapGap(P, a) {
  const W = G.world, sx = Math.sin(a), sz = Math.cos(a), y = P.gy ?? P.y; let gap = 0; for (let s = .2; s < 2.5; s += .1) {
    const x = P.x + sx * s, z = P.z + sz * s, t = W.tileAt(x, z); if (!t) { if (s > 1.1 && !gap) return false; gap = gap || s; continue; }
    if (gap && s - gap > .25 && Math.abs(t.y - y) < 1.4) { const q = { x: P.x + sx * (s + .22), z: P.z + sz * (s + .22) }; let l = W.tileAt(q.x, q.z); if (!l || !W.free(q.x, q.z, l.y, P.r)) { q.x = t.x; q.z = t.z; l = t; if (!W.free(q.x, q.z, l.y, P.r)) return false; } P.a = a; P.cds.roll = .5; P.inv = Math.max(P.inv, .5); Sound.play('jump'); P.fly = { x0: P.x, z0: P.z, y0: P.y, x1: q.x, z1: q.z, y1: l.y, t: 0, dur: .46, h: 1.15, to: l, land: () => { P.cx = null; Sound.play('chop'); burst(P.x, P.y + .1, P.z, 6, '#ffffff', 2); } }; return true; }
  } return false;
}
let gateT = 0;
function updateGates(dt, time) {
  const P = G.player, W = G.world; if (G.inside || G.space) return; for (const ch of W.edges.values()) if (ch.rings) { const on = ch.ends.some(t => t.shown); for (const m of ch.rings) { m.visible = on; if (on) { m.rotation.z = time * .8 + m.position.x; m.position.y = m.userData.y + Math.sin(time * 1.4 + m.position.x + m.position.z) * .12; } } }
  if ((gateT -= dt) > 0) return; gateT = .12;
  for (const ch of W.edges.values()) {
    if (Math.abs(ch.cx - P.x) > 22 || Math.abs(ch.cz - P.z) > 22 || !ch.gates) continue;
    for (const g of ch.gates) if (Math.hypot(g.x - P.x, g.z - P.z) < 3.2 && !ch.peek && !(ch.open && ch.type !== 'portal')) { ch.peek = true; W.reveal(g.to.x, g.to.z, 2); if (!hasTool({ vine: 'hook', wind: 'glider', hidden: 'lamp', ship: 'ship' }[ch.type]) || ch.type === 'portal') toast('对面有一座岛，得想办法过去'); }
    if (!ch.path.length || !ch.ends.some(t => t.shown)) continue;
    const [x, z] = rnd.pick(ch.path), y = (ch.ends[0].h + ch.ends[1].h) / 2; if (Bits.list.length > Bits.max - 40) continue;
    if (ch.type === 'hidden' && !ch.open) Bits.list.push({ x: x + rnd() - .5, y: y + .2, z: z + rnd() - .5, vx: 0, vz: 0, vy: 2.6, life: .5, s: .5, c: '#bff4ff' });
    if (ch.type === 'wind') { const [a, b] = ch.ends, d = Math.hypot(b.x - a.x, b.z - a.z); Bits.list.push({ x: x + rnd() * 2 - 1, y: y + .6 + rnd() * 1.4, z: z + rnd() * 2 - 1, vx: (b.x - a.x) / d * 5, vz: (b.z - a.z) / d * 5, vy: 3, life: .6, s: .6, c: '#e8fff8' }); }
  }
}
