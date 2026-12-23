'use strict';
/* 庇护所图鉴：20 级 × 3 条路线 = 60 种。每种自带等级、被动和战斗方式；名字、外形和内饰在 homes.js。
   三条路线同级时强度相当，没有高低之分。 */
const ROUTES = { b: { name: '武艺', col: '#d9502e', fx: 'sword' }, m: { name: '机械', col: '#3a6fb8', fx: 'bow' }, g: { name: '魔法', col: '#7b46c9', fx: 'magic' } };
const TYPES = { sword: ['', '#ffffff'], bow: ['', '#ffe2a8'], fire: ['烈焰', '#ff7a2e'], ice: ['寒霜', '#9fe2ff'], bolt: ['雷霆', '#ffe04a'], holy: ['圣辉', '#fff1b8'], wind: ['疾风', '#a9efd4'] };

/* 每种庇护所只有一种攻击方式。写法：招式名 + 数量 + :属性，例如 shot3:fire = 一次射出三发火属性弹 */
const ROWS = [
  // 等级 路线 | 被动（SHELTERS 的键）| 武器类型 武器名 武器色 | 攻击方式
  [1, 'b', 'tent', 'sword', '练习木剑', '#d9a066', 'slash'],
  [1, 'm', 'tent', 'bow', '短木弓', '#c98a55', 'shot'],
  [1, 'g', 'tent', 'wand', '柳木魔杖', '#7be0ff', 'orb'],
  [2, 'b', 'cabin', 'spear', '竹节长枪', '#a9c46a', 'thrust'],
  [2, 'm', 'cabin', 'wrench', '木匠弹弓', '#e0a050', 'lobber'],
  [2, 'g', 'mushroom', 'staff', '藤蔓法杖', '#8be05a', 'pool'],
  [3, 'b', 'fort', 'hammer', '花岗石锤', '#a4abba', 'smash'],
  [3, 'm', 'archer', 'crossbow', '三连木弩', '#b98452', 'shot2'],
  [3, 'g', 'cabin', 'book', '烛火手札', '#ff9a4a', 'blast:fire'],
  [4, 'b', 'forge', 'sword', '精铁长剑', '#dfe6f0', 'whirl'],
  [4, 'm', 'forge', 'gun', '燧发短铳', '#8a93a5', 'shot3:fire'],
  [4, 'g', 'mushroom', 'staff', '月菇法杖', '#a0b4ff', 'spirits3'],
  [5, 'b', 'treehouse', 'axe', '回旋飞斧', '#c0ccd8', 'boomer'],
  [5, 'm', 'treehouse', 'bow', '复合猎弓', '#6fae5a', 'shot3'],
  [5, 'g', 'treehouse', 'staff', '年轮法杖', '#7be0a0', 'orb2:wind'],
  [6, 'b', 'archer', 'spear', '精钢长戟', '#cdd6e2', 'quake'],
  [6, 'm', 'windmill', 'wrench', '炮台扳手', '#cfd8e4', 'turret'],
  [6, 'g', 'igloo', 'wand', '冰棱魔杖', '#9fe2ff', 'shot3:ice'],
  [7, 'b', 'igloo', 'dagger', '霜牙双匕', '#bdeeff', 'slash:ice'],
  [7, 'm', 'forge', 'gun', '蒸汽连发枪', '#d98a4a', 'rapid'],
  [7, 'g', 'palace', 'orb', '占星水晶球', '#7ab0ff', 'meteor'],
  [8, 'b', 'palace', 'sword', '弯月刀', '#ffe28a', 'wave:wind'],
  [8, 'm', 'palace', 'cannon', '黄铜手炮', '#e0a84a', 'rocket:fire'],
  [8, 'g', 'lighthouse', 'staff', '引航灯杖', '#ffe9a0', 'beam:holy'],
  [9, 'b', 'mushroom', 'hammer', '酒桶巨锤', '#c98450', 'smash:fire'],
  [9, 'm', 'tesla', 'wrench', '导电扳手', '#ffe04a', 'chain:bolt'],
  [9, 'g', 'magetower', 'book', '炼金典籍', '#9be05a', 'lobber:ice'],
  [10, 'b', 'fort', 'sword', '守塔长剑', '#eaf2ff', 'wave'],
  [10, 'm', 'fort', 'crossbow', '破城重弩', '#b0863f', 'pierce'],
  [10, 'g', 'magetower', 'staff', '雷云法杖', '#ffe04a', 'chain3:bolt'],
  [11, 'b', 'windmill', 'spear', '风轮长枪', '#a9efd4', 'thrust:wind'],
  [11, 'm', 'windmill', 'saw', '双联旋锯', '#e6eef6', 'boomer2'],
  [11, 'g', 'treehouse', 'orb', '风语之珠', '#a9efd4', 'tornado'],
  [12, 'b', 'forge', 'sword', '熔岩大剑', '#ff8d3a', 'wave:fire'],
  [12, 'm', 'forge', 'gun', '六管机枪', '#a0acbc', 'rapid:fire'],
  [12, 'g', 'magetower', 'book', '炎狱魔典', '#ff6a2b', 'nova:fire'],
  [13, 'b', 'igloo', 'axe', '霜狼战斧', '#9fe2ff', 'boomer:ice'],
  [13, 'm', 'igloo', 'cannon', '冷凝炮', '#bdeeff', 'turret2:ice'],
  [13, 'g', 'igloo', 'staff', '永冬权杖', '#cdf2ff', 'nova:ice'],
  [14, 'b', 'airship', 'sword', '御风飞剑', '#d8fff0', 'spirits4:wind'],
  [14, 'm', 'airship', 'gun', '空艇霰弹炮', '#c0a070', 'shot5'],
  [14, 'g', 'airship', 'orb', '星云球', '#b08cff', 'orb4'],
  [15, 'b', 'palace', 'spear', '日轮圣枪', '#ffe28a', 'thrust:holy'],
  [15, 'm', 'palace', 'crossbow', '鎏金连弩', '#ffd257', 'pierce3'],
  [15, 'g', 'palace', 'staff', '黄金权杖', '#fff1b8', 'nova:holy'],
  [16, 'b', 'treehouse', 'sword', '樱落太刀', '#ffc0d4', 'dash'],
  [16, 'm', 'treehouse', 'bow', '机巧长弓', '#b8d86a', 'volley:fire'],
  [16, 'g', 'treehouse', 'staff', '世界树枝', '#8dffb0', 'spirits5:holy'],
  [17, 'b', 'tesla', 'hammer', '雷神之锤', '#ffe04a', 'leap:bolt'],
  [17, 'm', 'tesla', 'cannon', '磁轨炮', '#7be0ff', 'beam:bolt'],
  [17, 'g', 'lighthouse', 'orb', '风暴之眼', '#8fc8ff', 'tornado:bolt'],
  [18, 'b', 'fort', 'axe', '龙骨巨斧', '#ff9a5a', 'boomer2:fire'],
  [18, 'm', 'fort', 'cannon', '歼灭者火箭筒', '#8a93a5', 'rocket3:fire'],
  [18, 'g', 'magetower', 'book', '虚空之书', '#c58bff', 'hole'],
  [19, 'b', 'magetower', 'dagger', '星辉双剑', '#cfe0ff', 'dash:holy'],
  [19, 'm', 'airship', 'gun', '蜂群信标枪', '#7bffe0', 'drone3:bolt'],
  [19, 'g', 'lighthouse', 'orb', '时之沙漏', '#ffe28a', 'orb5:holy'],
  [20, 'b', 'palace', 'sword', '天穹圣剑', '#fff6d0', 'swordrain6:holy'],
  [20, 'm', 'tesla', 'cannon', '天基炮信标', '#7be0ff', 'meteor4'],
  [20, 'g', 'magetower', 'staff', '万象之杖', '#ff9ae0', 'orb6']
];
const CAT = {};
for (const r of ROWS) CAT[r[1] + r[0]] = { id: r[1] + r[0], lv: r[0], route: r[1], name: HOMES[r[1] + r[0]].name, fam: r[2], wk: r[3], wname: r[4], wcol: r[5], atk: parseAtk(r[6], r[1]) };
function parseAtk(s, route) {
  const m = /^([a-z]+?)(\d*)(?::(\w+))?$/.exec(s), type = m[3] || { b: 'sword', m: 'bow', g: 'none' }[route];
  return { k: m[1], n: +m[2] || 1, type: type === 'none' ? 'magic' : type };
}
TYPES.magic = ['秘法', '#c58bff'];
const atkName = a => (TYPES[a.type][0] || '') + ATK[a.k].name;
const quint = (lv) => 11 * 1.1 ** (lv - 1);
function buildCost(id) {
  const e = CAT[id], c = upgradeCost(e.lv);
  if (e.route === 'b') c.stone = Math.round(c.stone * 1.3); if (e.route === 'm') c.wood = Math.round(c.wood * 1.25); if (e.route === 'g') { c.food = 2 + e.lv; c.wood = Math.round(c.wood * .8); }
  return c;
}

/* 手持武器模型。剑身：菱形截面，中间起脊，前端收成剑尖 */
const facet = p => { const g = p.g.index ? p.g.toNonIndexed() : p.g; g.computeVertexNormals(); return { ...p, g }; };
const blade = (w, len, c, y, glow = 0, x = 0) => { const tip = w * 1.9; return [facet(cyl(w, w * .92, len, c, x, y + len / 2, 0, { seg: 4, sz: .3, glow })), facet(cyl(0, w, tip, c, x, y + len + tip / 2, 0, { seg: 4, sz: .3, glow }))]; };
const WPN = {
  sword: (c, t) => {
    const L = .52 + t * .1, w = .095 + t * .012, g = ['#7b4a30', '#aab2c0', '#f1b83f', '#ffd76a'][t], wrap = ['#c9483f', '#3b4a6a', '#7b2f3a', '#5b3fb0'][t];
    return [...blade(w, L, c, .2, t > 1 ? .4 : 0), ...(t ? [box(.03, L * .8, .066, shade(c, 1.25), 0, .24 + L * .4, 0, { r: .01 })] : [-1, 0, 1].map(i => box(.018, L * (.62 - Math.abs(i) * .16), .064 - Math.abs(i) * .018, shade(c, .8), i * .032, .24 + L * .36, 0, { r: .006 }))),
      soft(.34 + t * .05, .075, .12, .035, g, 0, .18, 0), ...(t ? [ball(.05, g, -.18 - t * .025, .18, 0), ball(.05, g, .18 + t * .025, .18, 0)] : []), cyl(.038, .042, .22, '#5a3a2a', 0, .05, 0, { seg: 8 }), ...[-.02, .045, .11].map(y => torus(.041, .014, wrap, 0, y, 0, { rx: 1.45 })), ball(.055, g, 0, -.08, 0), ...(t > 1 ? [gem(.06, c, 0, .19, .07, { glow: 1.2 })] : [])];
  },
  dagger: (c, t) => [0, -.6].flatMap(x => [...blade(.07, .3, c, .13, .3, x), soft(.2, .06, .1, .025, '#5a4a52', x, .1, 0), cyl(.033, .035, .16, '#3a3140', x, .01, 0, { seg: 8 }), ball(.04, '#aab2c0', x, -.08, 0)]),
  spear: (c, t) => [cyl(.03, .035, 1.35, '#8a5335', 0, .32, 0, { seg: 7 }), cyl(0, .1, .3, c, 0, 1.14, 0, { seg: 4, glow: t > 1 ? .5 : .1 }), torus(.07, .03, '#ef4858', 0, .96, 0, { rx: 1.57 }), ...(t > 0 ? [box(.3, .07, .05, c, 0, .98, 0)] : [])],
  hammer: (c, t) => [cyl(.04, .045, .9, '#7b4a30', 0, .3, 0, { seg: 7 }), soft(.5, .3 + t * .03, .3, .07, c, 0, .82, 0), box(.1, .36 + t * .03, .34, ['#5d6474', '#e0a84a', '#f1b83f', '#ffd76a'][t], 0, .82, 0, { glow: t > 2 ? .6 : 0 })],
  axe: (c, t) => [cyl(.035, .04, .95, '#7b4a30', 0, .32, 0, { seg: 7 }), box(.3, .34, .06, c, .16, .7, 0, { glow: t > 1 ? .4 : 0 }), box(.12, .46, .05, c, .32, .7, 0), ...(t > 0 ? [box(.26, .3, .06, c, -.14, .7, 0)] : [])],
  bow: (c, t) => [part(new THREE.TorusGeometry(.4 + t * .03, .04, 6, 16, Math.PI), c, 0, .1, 0, { rz: -1.57 }), cyl(.01, .01, .8 + t * .06, '#fff', 0, .1, 0, { seg: 4 }), box(.08, .2, .08, '#7b4a30', .4, .1, 0)],
  crossbow: (c, t) => [box(.1, .12, .7, '#7b4a30', 0, .02, .2), box(.76, .07, .08, c, 0, .08, .5), box(.05, .05, .34, '#dfe6f0', 0, .12, .4), ...(t > 1 ? [box(.24, .18, .2, '#f1b83f', 0, .18, .12)] : [])],
  gun: (c, t) => [box(.1, .16, .2, '#7b4a30', 0, -.04, 0), box(.13, .14, .5, c, 0, .08, .24), ...(t > 1 ? [0, 1, 2, 3, 4, 5].map(i => cyl(.03, .03, .4, '#5d6474', Math.cos(i) * .07, .08 + Math.sin(i) * .07, .6, { rx: 1.57, seg: 6 })) : [cyl(.05, .06, .3, '#5d6474', 0, .1, .6, { rx: 1.57 })]), ball(.05, '#ffd257', 0, .19, .1, { glow: .8 })],
  cannon: (c, t) => [cyl(.14, .17, .7, c, 0, .12, .3, { rx: 1.57 }), torus(.16, .04, '#5d6474', 0, .12, .62), torus(.17, .03, '#f1b83f', 0, .12, .1), box(.1, .2, .12, '#7b4a30', 0, -.06, .05), ball(.09, '#7be0ff', 0, .3, .1, { glow: t > 1 ? 1.5 : .2 })],
  wrench: (c, t) => [box(.09, .6, .06, c, 0, .3, 0), torus(.13, .045, c, 0, .66, 0), box(.1, .14, .1, '#5a4a52', 0, .78, 0), cyl(.05, .05, .22, '#d9443f', 0, 0, 0)],
  saw: (c, t) => [box(.12, .16, .4, '#e08a3a', 0, .02, .06), cyl(.24, .24, .04, c, 0, .08, .46, { rz: 1.57 }), ...[0, 1, 2, 3, 4, 5].map(i => box(.05, .1, .08, c, 0, .08 + Math.cos(i * 1.05) * .26, .46 + Math.sin(i * 1.05) * .26, { rx: i * 1.05 })), ball(.06, '#5d6474', .04, .08, .46)],
  wand: (c, t) => [cyl(.02, .035, .5, '#8a5335', 0, .2, 0, { seg: 6 }), gem(.1, c, 0, .52, 0, { glow: 1.2 })],
  staff: (c, t) => [cyl(.032, .042, 1.05, ['#8a5335', '#6f4a30', '#e8e2d4', '#f1b83f'][t], 0, .3, 0, { seg: 7 }), gem(.13 + t * .025, c, 0, .96, 0, { glow: 1.2, sy: 1.3 }), torus(.16, .028, ['#b98452', '#aab2c0', '#f1b83f', '#ffd76a'][t], 0, .94, 0), ...(t > 1 ? [gem(.06, c, .2, .84, 0, { glow: 1.2 }), gem(.06, c, -.2, .84, 0, { glow: 1.2 })] : [])],
  book: (c, t) => [box(.4, .06, .5, shade(c, .5), 0, .1, .16), box(.18, .05, .44, '#fff6e2', -.095, .15, .16, { rz: .12 }), box(.18, .05, .44, '#fff6e2', .095, .15, .16, { rz: -.12 }), gem(.08, c, 0, .4, .16, { glow: 1.4 })],
  orb: (c, t) => [ball(.17 + t * .015, c, 0, .3, .1, { glow: .9 }), torus(.25, .022, '#f1b83f', 0, .3, .1, { rx: 1.2 }), ...(t > 1 ? [torus(.31, .02, '#fff', 0, .3, .1, { rx: .5, rz: .6, glow: .6 })] : [])]
};
const tierOf = lv => Math.min(3, (lv - 1) / 5 | 0);
