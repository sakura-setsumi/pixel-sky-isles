'use strict';
/* 随身的东西：工具与耐久、火把、穿戴、食物、64 格箱子、种地。外形在 looks.js */

/* ---- 工具：随身工作台随时能做，样式和性能跟着当前的房子走。每种只带一件，新的替换旧的 ---- */
const FIRE_NAME = { fire: '火把', bulb: '提灯', orbf: '晶灯', starf: '星灯', heartf: '心灯', jar: '萤火灯', paper: '纸灯' };
const KIT = {
  axe: { name: '斧', use: '砍树和大蘑菇', dur: l => 50 + l * 10, cost: l => ({ wood: 4 + l, stone: l > 1 ? 2 + l : 0 }) },
  pick: { name: '镐', use: '挖石头和各种矿晶', dur: l => 50 + l * 10, cost: l => ({ wood: 4 + (l >> 1), stone: l > 1 ? 3 + l : 0 }) },
  hoe: { name: '锄', use: '在主岛上翻地种麦子', dur: l => 30 + l * 6, cost: l => ({ wood: 4 + (l >> 1), stone: l > 1 ? 2 + (l >> 1) : 0 }) },
  torch: { name: '火把', use: '照亮地洞和夜路', dur: l => 150 + l * 15, cost: l => ({ wood: 3 + (l >> 2) }) }
};
const kitName = (k, id) => LK(id).pre + (k === 'torch' ? FIRE_NAME[STY[LK(id).sty].fire] : KIT[k].name), kitDur = (k, id) => KIT[k].dur(+id.slice(1));
/* 采什么要用什么工具；麦子、灌木这些空手就行 */
const NEED = { wood: 'axe', spore: 'axe', stone: 'pick', sand: 'pick', ice: 'pick', ember: 'pick', crystal: 'pick' };
const needOf = p => NEED[PROPS[p.type].drop[0]] || null;

/* ---- 食物：heal 回血，fx 效果，t 持续秒数 ---- */
const BUFFS = {
  power: ['攻击 +25%', '#e5333f'], speed: ['移速 +25%', '#2f9fd6'], armor: ['受伤 -30%', '#6b7689'], gather: ['采集 +60%', '#3fa85a'], crit: ['三成机会双倍伤害', '#e58a00'], tough: ['生命上限 +40', '#c94f8a'],
  sight: ['看得更远，火光更亮', '#d9a400'], fire: ['不怕岩浆', '#d9582a'], burn: ['攻击点燃敌人', '#e8663c'], roll: ['翻滚几乎不用等', '#6b8cf0'], regen: ['持续回血', '#3fa85a'], luck: ['杀怪掉落翻倍', '#9a4fe0']
};
const FOODS = {
  bread: { name: '烤麦饼', cost: { food: 3 }, heal: 25, fx: 'regen', t: 20 }, egg: { name: '太阳煎蛋', cost: { egg: 1, food: 1 }, heal: 35, fx: 'power', t: 45 },
  milk: { name: '蜂蜜热牛奶', cost: { milk: 1 }, heal: 30, fx: 'speed', t: 45 }, skewer: { name: '炭烤肉串', cost: { meal: 1, wood: 1 }, heal: 40, fx: 'tough', t: 60 },
  cheese: { name: '圆饼奶酪', cost: { milk: 2 }, heal: 45, fx: 'armor', t: 50 }, omelet: { name: '松露蛋卷', cost: { egg: 1, truffle: 1 }, heal: 55, fx: 'crit', t: 45 },
  soup: { name: '松露浓汤', cost: { truffle: 1, milk: 1 }, heal: 65, fx: 'gather', t: 70 }, cake: { name: '草莓松饼塔', cost: { egg: 1, milk: 1, food: 2 }, heal: 80, fx: 'luck', t: 60 },
  pie: { name: '荧光蘑菇派', cost: { spore: 2, egg: 1 }, heal: 45, fx: 'sight', t: 90 }, ice: { name: '冰晶圣代', cost: { ice: 1, milk: 1 }, heal: 45, fx: 'fire', t: 60 },
  hotpot: { name: '熔岩辣锅', cost: { ember: 1, meal: 1, truffle: 1 }, heal: 70, fx: 'burn', t: 50 }, jelly: { name: '星辉果冻', cost: { crystal: 1, milk: 1 }, heal: 55, fx: 'roll', t: 50 }
};
const buff = k => (G.buffs && G.buffs[k]) > 0;

const plateP = (c = '#ffffff') => [cyl(.42, .3, .06, c, 0, .03, 0, { seg: 28 }), hoop(.41, .016, shade(c, .88), 0, .06)];
Object.assign(MODELS, {
  puff: () => [orb(.6, '#ffffff', 0, 0, 0), orb(.42, '#fbf6ea', .5, .1, .1), orb(.45, '#ffffff', -.48, .05, -.1), orb(.38, '#fbf6ea', .05, .4, .2)],
  /* 副产品与鲜肉 */
  i_egg: () => [...ring(9, (i, q) => tube([[Math.cos(q) * .3, .06, Math.sin(q) * .3], [Math.cos(q + .5) * .36, .12, Math.sin(q + .5) * .36], [Math.cos(q + 1) * .3, .08, Math.sin(q + 1) * .3]], .035, i & 1 ? '#d9b45e' : '#c99a45')), orb(.2, '#fff6e8', -.1, .28, .04, { sy: 1.25, rz: .2 }), orb(.19, '#ffe6cc', .14, .26, -.06, { sy: 1.25, rz: -.25 }), ...[[-.16, .4, .17], [-.03, .3, .22], [.2, .38, .08]].map(([x, y, z]) => orb(.016, '#d9a878', x, y, z))],
  i_milk: () => [cyl(.2, .22, .5, '#f4fbff', 0, .27, 0, { seg: 20 }), cyl(.11, .2, .12, '#f4fbff', 0, .57, 0, { seg: 20 }), cyl(.12, .12, .07, '#4f8fe0', 0, .66, 0, { seg: 18 }), sm(.3, .2, .04, .02, '#4f8fe0', 0, .28, .205), slab([[0, .06], [.07, -.02, 0, -.06], [-.07, -.02, 0, .06]], .02, '#ffffff', 0, .28, .235), hoop(.215, .012, '#cfe2f4', 0, .1)],
  i_truffle: () => [orb(.24, '#4a352c', -.06, .22, 0, { sy: .85 }), orb(.17, '#5a4236', .2, .17, .1, { sy: .85 }), ...Array.from({ length: 16 }, (_, i) => orb(.035, i & 1 ? '#6b5044' : '#38261f', -.06 + Math.cos(i * 2.4) * .2, .22 + Math.sin(i * 1.7) * .15, Math.sin(i * 2.4) * .2)), slab([[-.1, 0], [0, .11, .1, 0], [0, -.05, -.1, 0]], .03, '#c9a888', .22, .2, .25, { rz: .4 }), slab([[0, 0], [.05, .04, .02, .16], [-.03, .08, 0, 0]], .012, '#6cc05e', -.1, .4, 0, { rz: .4 })],
  i_meal: () => [sm(.56, .2, .4, .09, '#e2606a', 0, .2, 0), sm(.6, .1, .44, .05, '#fbe3dc', 0, .13, 0), tube([[-.2, .305, -.1], [-.05, .315, .05], [.12, .31, -.04], [.22, .3, .1]], .02, '#fbe3dc'), tube([[-.16, .3, .1], [0, .312, .14], [.1, .306, .1]], .016, '#fbe3dc'), cyl(.05, .05, .2, '#fffaf0', .33, .2, 0, { rz: 1.57 }), orb(.06, '#fffaf0', .43, .24, 0), orb(.06, '#fffaf0', .43, .16, 0)],
  /* 十二种食物 */
  f_bread: () => [...plateP('#d9a066'), ...[-.13, .13].map((x, i) => part(new THREE.SphereGeometry(.22, 20, 10, 0, TAU, 0, Math.PI / 2), i ? '#d98f45' : '#e0a050', x, .07 + i * .04, i * .05, { sy: .75 })), ...[-.2, -.12, -.04].map(x => sm(.03, .02, .2, .008, '#f7dca4', x, .225, 0, { ry: .4 })), ...[.06, .14, .22].map(x => sm(.03, .02, .18, .008, '#f7dca4', x, .265, .05, { ry: .4 })), ...ring(8, (i, q) => orb(.012, '#fff4d0', Math.cos(q) * .12 - .05, .2, Math.sin(q) * .14))],
  f_egg: () => [...plateP('#e6f0fa'), slab([[-.3, .02], [-.26, .26, 0, .24], [.28, .28, .29, 0], [.3, -.26, .02, -.25], [-.28, -.28, -.3, .02]], .05, '#ffffff', 0, .09, 0, { rx: -Math.PI / 2 }), orb(.12, '#ffb52e', .02, .13, 0, { sy: .65, glow: .25 }), orb(.02, '#fff3c0', -.02, .2, .03), ...[0, 1, 2, 3, 4].map(i => orb(.012, '#3a3140', -.18 + i * .08, .125, .14 - (i & 1) * .05)), slab([[0, 0], [.05, .06, .02, .16], [-.04, .08, 0, 0]], .012, '#6cc05e', .24, .12, .12, { rx: -1.2 })],
  f_milk: () => [cyl(.2, .16, .36, '#f0887a', 0, .2, 0, { seg: 22 }), cyl(.18, .18, .03, '#fffdf6', 0, .38, 0, { seg: 22 }), part(new THREE.TorusGeometry(.1, .032, 8, 18), '#f0887a', .23, .21, 0), hoop(.2, .012, '#ffffff', 0, .3), ...mv(MOTIF.heart('#ffffff'), 0, .2, .185, .6), tube([[-.06, .39, .04], [.02, .4, .08], [.07, .39, 0], [0, .4, -.05]], .016, '#ffb52e'), ...[-.06, .07].map((x, i) => tube([[x, .46, 0], [x + .04, .54, 0], [x - .02, .62, 0]], .014, '#ffffff', { glow: .4 }))],
  f_skewer: () => [...plateP('#8a5335'), ...[-.12, .1].flatMap((z, j) => [cyl(.014, .014, .86, '#e8c890', 0, .13, z, { rz: 1.57, ry: .1, seg: 7 }), ...[-.24, -.08, .08, .24].map((x, i) => i === j + 1 ? sm(.09, .13, .13, .03, '#6cc05e', x, .13, z) : sm(.13, .14, .14, .04, i & 1 ? '#a85a34' : '#b8683a', x, .13, z)), ...[-.24, .08, .24].map(x => bit(.02, .012, .13, '#5a2c1c', x, .203, z))])],
  f_cheese: () => [cyl(.34, .34, .2, '#ffcf4a', 0, .14, 0, { seg: 26 }), cyl(.35, .35, .03, '#e0762e', 0, .04, 0, { seg: 26 }), ...[[.1, .16], [-.14, .05], [.02, -.16], [-.05, .2]].map(([x, z], i) => orb(.045 + (i & 1) * .015, '#e8a92e', x, .235, z, { sy: .35 })), ...[.2, 1, 2.2].map((q, i) => orb(.04, '#e8a92e', Math.cos(q) * .335, .13, Math.sin(q) * .335, { s: .8 + i * .15 })), slab([[0, 0], [.34, .1], [.34, -.1]], .2, '#ffe07a', .14, .33, .02, { rx: Math.PI / 2, ry: 0 })],
  f_omelet: () => [...plateP('#f2ead8'), sm(.52, .18, .3, .09, '#ffd04f', 0, .15, 0, { rz: .04 }), sm(.5, .05, .1, .02, '#fff0b8', 0, .09, .16), ...[-.16, 0, .16].map(x => slab([[-.05, 0], [0, .06, .05, 0], [0, -.03, -.05, 0]], .02, '#4a352c', x, .25, .02, { rx: -1.3 })), tube([[-.2, .245, .08], [-.08, .26, -.06], [.06, .26, .09], [.2, .24, -.04]], .016, '#c8402e'), slab([[0, 0], [.05, .04, .03, .13], [-.03, .07, 0, 0]], .01, '#6cc05e', .27, .1, .2, { rx: -1 })],
  f_soup: () => [cyl(.36, .2, .24, '#8a5a3c', 0, .14, 0, { seg: 26 }), hoop(.36, .024, '#a8703f', 0, .26), cyl(.335, .335, .02, '#e8c89a', 0, .245, 0, { seg: 26 }), tube([[-.18, .262, 0], [-.05, .265, .14], [.12, .265, .04], [0, .265, -.12]], .014, '#fffaf0'), ...[[.12, -.1], [-.1, -.08], [.04, .15]].map(([x, z]) => slab([[-.06, 0], [0, .07, .06, 0], [0, -.04, -.06, 0]], .018, '#4a352c', x, .27, z, { rx: -1.4 })), cyl(.02, .02, .4, '#c98a55', .26, .38, -.14, { rz: -.7, seg: 8 }), ...[-.08, .06].map(x => tube([[x, .34, 0], [x + .04, .42, 0], [x - .02, .5, 0]], .013, '#ffffff', { glow: .4 }))],
  f_cake: () => [...plateP('#ffe0ec'), ...[0, 1, 2, 3].flatMap(i => [cyl(.27 - i * .02, .27 - i * .02, .06, '#e8a858', 0, .1 + i * .085, 0, { seg: 24 }), cyl(.275 - i * .02, .275 - i * .02, .025, '#fff4d8', 0, .142 + i * .085, 0, { seg: 24 })]), orb(.1, '#ffffff', 0, .46, 0, { sy: .7 }), orb(.075, '#ef4858', 0, .54, 0, { sy: 1.2 }), slab(star(5, .06, .025), .012, '#6cc05e', 0, .615, 0, { rx: -1.57 }), ...ring(5, (i, q) => orb(.035, '#ef4858', Math.cos(q) * .3, .09, Math.sin(q) * .3)), ...ring(5, (i, q) => sm(.04, .12, .03, .012, '#c96a2e', Math.cos(q + .5) * .2, .36, Math.sin(q + .5) * .2, { ry: -q }))],
  f_pie: () => [cyl(.38, .3, .14, '#d99a55', 0, .09, 0, { seg: 26 }), ...ring(18, (i, q) => orb(.045, i & 1 ? '#e8b06a' : '#d99a55', Math.cos(q) * .36, .165, Math.sin(q) * .36)), cyl(.33, .33, .03, '#7be0c8', 0, .155, 0, { seg: 26, glow: .6 }), ...[-.18, -.06, .06, .18].flatMap(k => [sm(.045, .025, .62, .01, '#e8b06a', k, .185, 0), sm(.62, .025, .045, .01, '#dba35c', 0, .2, k)]), cyl(.03, .035, .1, '#f6ead8', 0, .25, 0), part(new THREE.SphereGeometry(.1, 16, 8, 0, TAU, 0, 1.57), '#5fd0c0', 0, .29, 0, { glow: .8 })],
  f_ice: () => [cyl(.24, .08, .26, '#d8f4ff', 0, .28, 0, { seg: 22, glow: .15 }), cyl(.03, .03, .12, '#d8f4ff', 0, .12, 0), cyl(.17, .19, .03, '#d8f4ff', 0, .05, 0, { seg: 22 }), orb(.14, '#ffffff', -.09, .46, .04), orb(.14, '#aee6ff', .1, .46, .03), orb(.13, '#ffd0e4', 0, .6, -.01), gem(.06, '#7fd6ff', .03, .76, 0, { sy: 1.8, glow: .8 }), cyl(.025, .025, .34, '#e0a860', -.17, .66, -.06, { rz: .35 }), orb(.022, '#ef4858', -.07, .58, .15)],
  f_hotpot: () => [cyl(.38, .3, .22, '#3a3038', 0, .15, 0, { seg: 26 }), hoop(.38, .028, '#f1b83f', 0, .26), cyl(.35, .35, .02, '#e8401e', 0, .245, 0, { seg: 26, glow: .7 }), ...[-1, 1].map(s => part(new THREE.TorusGeometry(.07, .02, 7, 14), '#f1b83f', s * .42, .2, 0, { ry: 1.57 })), ...[[.12, .1], [-.14, .04], [.02, -.15]].map(([x, z]) => sm(.12, .06, .1, .025, '#a85a34', x, .27, z, { ry: x * 6 })), ...[[-.04, .16], [.18, -.08], [-.17, -.14]].map(([x, z], i) => tube([[x, .27, z], [x + .05, .29, z + .02], [x + .1, .27, z]], .018, i & 1 ? '#6cc05e' : '#ff3a2a')), ...flame(0, .02, .3, .5)],
  f_jelly: () => [...plateP('#e6dcff'), cyl(.18, .28, .3, '#9f8bff', 0, .22, 0, { seg: 8, glow: .5 }), cyl(.12, .18, .06, '#c8b8ff', 0, .4, 0, { seg: 8, glow: .6 }), slab(star(5, .1, .043), .03, '#fff1a8', 0, .5, 0, { glow: 1.2 }), ...[[.08, .2, .2], [-.1, .28, .16], [.0, .14, .25]].map(([x, y, z]) => gem(.03, '#ffffff', x, y, z, { glow: 1.2 })), ...ring(6, (i, q) => orb(.03, '#ffffff', Math.cos(q) * .33, .08, Math.sin(q) * .33))],
  /* 田 */
  plot: () => [sm(.94, .1, .94, .035, '#7a5238', 0, .03, 0), ...[-.33, -.11, .11, .33].flatMap((x, i) => [sm(.15, .1, .86, .045, i & 1 ? '#8d6044' : '#94684a', x, .085, 0), ...[-.3, 0, .28].map(z => orb(.024, '#5f3f2c', x + .05, .13, z + i * .03))])],
  sprout: () => [-.3, 0, .3].flatMap(x => [-.28, .02, .3].flatMap(z => [-1, 1].map(s => slab([[0, 0], [.05, .04, .045, .13], [0, .1, 0, 0]], .012, s > 0 ? '#8ddf7c' : '#6ab850', x, .12, z, { ry: s > 0 ? 0 : Math.PI, rz: -.2 })))),
  ripe: () => [-.3, 0, .3].flatMap(x => [-.28, .02, .3].flatMap((z, i) => { const h = .42 + ((x * 10 + i * 3) & 3) * .03; return [cyl(.012, .016, h, '#b9b04a', x, .1 + h / 2, z, { seg: 5 }), ...[0, 1, 2, 3].map(k => orb(.034, k & 1 ? '#f5c94c' : '#e8b53a', x + (k & 1 ? .02 : -.02), .1 + h + k * .035, z, { sy: 1.4 })), slab([[0, 0], [.05, .05, .1, .16], [0, .1, 0, 0]], .008, '#a8c050', x, .16, z, { ry: i * 2 })]; }))
});

/* ---- 穿戴、耐久、箱子 ---- */
const LIMIT = { res: 99, food: 10, tool: 1, wear: 1, wpn: 1 }, CARRY = 5, WEAR = { hat: '帽子', coat: '外衣', acc: '背饰' };
const wearName = (k, id) => (SEX === 'f' && FNAMES[LK(id).id][k] || LK(id)[k][1]) + (id.endsWith('~') ? '（异色）' : '');
const wpnCat = key => CAT[key.split('@')[0]], armed = () => wpnCat(G.wear.wpn);
const wpnTitle = key => { const [id, st] = key.split('@'); return !st || st === id ? CAT[id].wname : LK(st).pre + CAT[id].wname; };
const Gear = {
  load(s) {
    const id = G.shelter.d.id; G.wear = Object.assign({ hat: null, coat: null, acc: null }, s.wear); if (!G.wear.wpn) G.wear.wpn = id + '@' + id; G.food = s.foodBag || [null, null]; G.buffs = s.buffs || {}; G.farm = s.farm || []; G.torchOn = !!s.torchOn;
    G.box = Array.from({ length: 64 }, (_, i) => (s.box || [])[i] || null); G.gear = s.gear || {}; if (!s.gear && s.seed) for (const k of ['axe', 'pick', 'torch']) G.gear[k] = { id, dur: kitDur(k, id) }; // 旧存档直接配齐
    if (!s.seed) G.inv.wood = (G.inv.wood || 0) + 6; Farm.load();
  },
  dump() { return { gear: G.gear, wear: G.wear, foodBag: G.food, buffs: G.buffs, box: G.box, farm: Farm.dump(), torchOn: G.torchOn }; },
  /* 做工具：同种的旧工具直接被替换 */
  make(k) {
    const S = G.shelter, id = S.d.id, old = G.gear[k]; if (!S.pay(KIT[k].cost(S.lv))) { Sound.play('no'); return false; }
    G.gear[k] = { id, dur: kitDur(k, id) }; if (k === 'torch') { G.torchOn = !!G.space || SKY.n > .4; } this.refresh(); Sound.play('level'); toast(`做好了${kitName(k, id)}${old ? '，旧的' + kitName(k, old.id) + '换下来了' : ''}`, null, `gear:${k}:${id}`); if (k === 'hoe' && !old) toast('在主岛的空地上按 G 翻地'); return true;
  },
  wearOut(k, n = 1) { const t = G.gear[k]; if (!t) return; t.dur -= n; if (t.dur > 0) return; toast(`${kitName(k, t.id)}用坏了，再做一把吧`, '#e5333f', `gear:${k}:${t.id}`); Sound.play('no'); burst(G.player.x, G.player.y + .7, G.player.z, 14, '#c9a070', 3); delete G.gear[k]; this.refresh(); },
  /* 把身上的外观更新到模型上 */
  refresh() {
    const P = G.player; if (!P) return; const h = P.h; h.dress(G.wear); const set = (slot, par, key, f) => { if (h[slot + 'K'] === key) return; h[slot + 'K'] = key; if (h[slot]) { par.remove(h[slot]); h[slot].geometry.dispose(); h[slot] = null; } if (key) { h[slot] = meshOf(f(), h.mat); par.add(h[slot]); } };
    const T = G.gear.torch, lit = T && G.torchOn; set('torch', h.handL, lit ? T.id : '', () => build(toolParts('torch', T.id))); if (h.torch) { h.torch.position.set(0, -.14, .05); h.torch.rotation.x = 1.15; h.torch.scale.setScalar(.95); }
    for (const k of ['axe', 'pick', 'hoe']) { const g = G.gear[k]; set('t_' + k, h.handR, g ? g.id : '', () => build(toolParts(k, g.id))); const m = h['t_' + k]; if (m) { m.position.set(0, -.14, .05); m.rotation.set(1.45, k === 'hoe' ? 0 : -Math.PI / 2, 0); m.visible = P.using === k; } }
  },
  show(k) { const P = G.player, h = P.h; P.using = k; for (const q of ['axe', 'pick', 'hoe']) if (h['t_' + q]) h['t_' + q].visible = q === k; h.wpn.visible = !k; },
  torch() { const T = G.gear.torch; if (!T) { toast('还没有照明的火把，按 C 做一支'); Sound.play('no'); return; } G.torchOn = !G.torchOn; Sound.play(G.torchOn ? 'fire' : 'ui'); this.refresh(); },
  /* 放进箱子，返回放不下的数量 */
  stash(it) { const max = LIMIT[it.t]; let n = it.n || 1; if (max > 1) for (const b of G.box) if (b && b.t === it.t && b.k === it.k && b.n < max) { const m = Math.min(n, max - b.n); b.n += m; n -= m; if (!n) return 0; } for (let i = 0; i < 64 && n > 0; i++) if (!G.box[i]) { const m = Math.min(n, max); G.box[i] = max > 1 ? { ...it, n: m } : { ...it }; n -= m; } return n; },
  has(t, k, id) { return G.box.some(b => b && b.t === t && b.k === k && b.id === id); },
  /* 换下来的衣物和武器：现在的衣架上没有的，自动收进箱子 */
  keep(t, k, id) { if (!id || (t === 'wpn' ? id.split('@')[1] : id.replace('~', '')) === G.shelter.d.id || this.has(t, k, id)) return true; if (this.stash({ t, k, id })) { toast('箱子满了，换下来的没地方放'); Sound.play('no'); return false; } return true; },
  put(k, id) { if (!this.keep('wear', k, G.wear[k])) return; G.wear[k] = id; this.refresh(); Sound.play('pick'); save(); },
  wield(key) { if (!this.keep('wpn', 'wpn', G.wear.wpn)) return false; G.wear.wpn = key; G.player.equip(); Sound.play('pick'); save(); return true; },

  /* ---- 食物 ---- */
  room(k) { return G.food.reduce((s, f) => s + (!f ? CARRY : f.k === k ? CARRY - f.n : 0), 0); },
  bag(k, n) { for (const f of G.food) if (f && f.k === k) { const m = Math.min(n, CARRY - f.n); f.n += m; n -= m; } for (let i = 0; i < 2 && n > 0; i++) if (!G.food[i] && !G.food.some(f => f && f.k === k)) { G.food[i] = { k, n: Math.min(n, CARRY) }; n -= G.food[i].n; } return n; },
  canBag(k) { const same = G.food.find(f => f && f.k === k); return same ? same.n < CARRY : G.food.some(f => !f); },
  cook(k, bonus) {
    if (!this.canBag(k)) { toast(G.food.some(f => f && f.k === k) ? '这种食物带满了' : '只能随身带两种食物，先吃掉或放进箱子'); Sound.play('no'); return; }
    if (!G.shelter.pay(FOODS[k].cost)) { Sound.play('no'); return; } this.bag(k, bonus ? 2 : 1); Sound.play('heal'); toast(`做好了${FOODS[k].name}${bonus ? '，灶台多出一份' : ''}`, null, 'food:' + k); save();
  },
  eat(i) {
    const P = G.player, f = G.food[i]; if (P.dead) return; if (!f) { toast('这一格没有食物，按 C 用副产品做一份'); Sound.play('no'); return; } const F = FOODS[f.k]; if (P.hp >= P.maxHp - 1 && G.buffs[F.fx] > F.t * .5) { toast('这份效果还在，留着待会吃'); return; }
    if (--f.n <= 0) G.food[i] = null; G.buffs[F.fx] = F.t; P.hp = Math.min(P.maxHp, P.hp + F.heal + G.shelter.lv * 2); Sound.play('heal'); burst(P.x, P.y + 1, P.z, 12, BUFFS[F.fx][1], 2.4); toast(`${F.name}：${BUFFS[F.fx][0]}，${F.t} 秒`, BUFFS[F.fx][1], 'food:' + f.k);
  },
  update(dt) {
    const P = G.player; for (const k in G.buffs) if ((G.buffs[k] -= dt) <= 0) { delete G.buffs[k]; if (k === 'tough') P.hp = Math.min(P.hp, P.maxHp); } if (buff('regen') && !P.dead) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * .02 * dt);
    const T = G.gear.torch; if (T && G.torchOn && !G.inside && !P.dead) { this.wearOut('torch', dt); if (rnd() < dt * 5) Bits.list.length < Bits.max && Bits.list.push({ x: P.x - Math.cos(P.a) * .3 + Math.sin(P.a) * .3, y: P.y + 1, z: P.z + Math.sin(P.a) * .3 + Math.cos(P.a) * .3, vx: 0, vz: 0, vy: 2.6, life: .4, s: .35, c: torchCol(T.id) }); }
    if (P.useT > 0 && (P.useT -= dt) <= 0) this.show(null); Farm.update(dt);
  }
};

/* ---- 种地：只在主岛。t 是种下的时刻（以天计），没有 t 就是空着的田 ---- */
const Farm = {
  now: () => G.day + G.time, GROW: .8, MAX: 40, g: null,
  load() { if (this.g) G.scene.remove(this.g); this.g = new THREE.Group(); G.scene.add(this.g); this.clear(); },
  clear() { const S = G.shelter; G.farm = G.farm.filter(f => { const ok = !S.covers(f.x, f.z, .5) && G.world.tileAt(f.x, f.z); return ok; }); for (const f of G.farm) { f.m = null; f.c = null; } this.g.clear(); G.farm.forEach(f => this.draw(f)); },
  dump: () => G.farm.map(({ x, z, t, lv }) => ({ x, z, t, lv })),
  age(f) { return f.t == null ? -1 : (this.now() - f.t) / this.GROW; },
  draw(f) { const y = G.world.tileAt(f.x, f.z).y; f.m = meshOf(geo('plot')); f.m.position.set(f.x, y, f.z); this.g.add(f.m); },
  /* 面前能不能翻地；返回格子或原因 */
  spot() {
    const P = G.player, S = G.shelter; if (G.inside || G.space) return '这里没法种地'; const L = [[P.x + Math.sin(P.a) * .8, P.z + Math.cos(P.a) * .8], [P.x, P.z]]; let why = '这里没法种地';
    for (const [x, z] of L) { const t = G.world.tileAt(x, z); if (!t) continue; if (!t.ch.home) { why = '只有主岛的土能种麦子'; continue; } if (t.liq || t.kind !== 'ground' || G.farm.some(f => f.x === t.x && f.z === t.z)) continue; if (S.covers(t.x, t.z, .6) || Math.abs(t.x - S.pen.x) < S.pen.k + .6 && Math.abs(t.z - S.pen.z) < S.pen.k + .6 || S.posts.some(p => Math.hypot(p[0] - t.x, p[1] - t.z) < .7)) { why = '这里要留给庇护所和牧场'; continue; } if (t.props.some(p => !p.gone && (p.solid || p.harvest || p.pad || p.gate || p.fix || p.chest))) { why = '先把这格清理干净'; continue; } return t; } return why;
  },
  till() {
    const P = G.player; if (P.dead || P.fly || G.hold > 0 || P.useT > 0) return; const H = G.gear.hoe; if (!H) { toast('还没有锄头，按 C 做一把'); Sound.play('no'); return; } if (G.farm.length >= this.MAX) { toast('田已经够多了'); return; }
    const t = this.spot(); if (typeof t === 'string') { toast(t); Sound.play('no'); return; } P.a = Math.hypot(t.x - P.x, t.z - P.z) > .3 ? Math.atan2(t.x - P.x, t.z - P.z) : P.a; Gear.show('hoe'); P.useT = .55; P.swing = 1; P.act = 'chop'; G.hold = .3;
    G.later.push([.22, () => { for (const p of [...t.props]) if (!p.gone) G.world.removeProp(p); const f = { x: t.x, z: t.z, t: null, lv: +H.id.slice(1) }; G.farm.push(f); this.draw(f); Sound.play('chop'); burst(t.x, t.y + .2, t.z, 12, '#8d6044', 2.6); Gear.wearOut('hoe'); }]);
  },
  target(P, bd) {
    let best = null; for (const f of G.farm) { const d = Math.hypot(f.x - P.x, f.z - P.z); if (d >= bd) continue; const a = this.age(f); if (a >= 0 && a < 1) { continue; } bd = d; best = f; } if (!best) return null; const f = best;
    if (f.t == null) return { anchor: f, d: bd, text: `播种（麦穗 ${G.inv.food || 0}/1）`, run: () => { if (!G.shelter.pay({ food: 1 })) { toast('没有麦穗当种子，去割一点野麦'); Sound.play('no'); return; } f.t = this.now(); Sound.play('reveal'); burst(f.x, P.y + .3, f.z, 6, '#f5c94c', 1.6); } };
    return { anchor: f, d: bd, text: '收割麦子', run: () => { f.t = null; const n = 3 + rnd.int(0, 2) + (f.lv / 5 | 0); for (let i = 0; i < n; i++) dropPick('food', f.x, f.z); Sound.play('chop'); burst(f.x, P.y + .5, f.z, 14, '#f5c94c', 3); } };
  },
  update(dt) {
    this.g.visible = !G.inside && !G.space; if ((this.k = (this.k || 0) - dt) > 0) return; this.k = .25;
    for (const f of G.farm) { const a = this.age(f), st = a < 0 ? '' : a < .5 ? 'sprout' : 'ripe'; if (f.st !== st || st && !f.c) { f.st = st; if (f.c) this.g.remove(f.c); f.c = null; if (st) { f.c = meshOf(geo(st)); f.c.position.copy(f.m.position); this.g.add(f.c); } } if (f.c) { const s = st === 'sprout' ? .5 + a : clamp(.35 + (a - .5) * 1.3, .3, 1); f.c.scale.set(1, s, 1); } }
  }
};
