'use strict';
/* 数值与内容表：想调平衡、加内容，改这一个文件就行 */
const CFG = {
  daySeconds: 120,       // 一个游戏日的现实秒数
  safeDays: 20,         // 前 20 天安全
  raidEvery: 7,         // 之后每 7 天一次围攻（第 21、28、35…天夜里）
  duskAt: .72,          // 一天中何时入夜
  revealRadius: 3,      // 以玩家为中心 7×7
  spacing: 42,          // 岛与岛的中心距
  homeRadius: 18        // 主岛半径：面积约为其他空岛平均值的两倍
};
const isRaidDay = d => d > CFG.safeDays && (d - CFG.safeDays - 1) % CFG.raidEvery === 0;
const nextRaidDay = d => { while (!isRaidDay(d)) d++; return d; };

const RES = {
  scroll: '回城卷轴',
  wood: '木材', stone: '石料', food: '麦穗', wool: '羊毛', meal: '鲜肉', egg: '鸡蛋', milk: '牛奶', truffle: '松露',
  sand: '沙金', spore: '荧光孢子', ice: '寒冰晶', ember: '熔火核', crystal: '星辉水晶', shard: '魔法水晶'
};

/* 地物：hp 为砍几下，drop 为 [资源,最少,最多]，respawn 为几天后重生 */
const PROPS = {
  tree: { hp: 3, r: .3, drop: ['wood', 2, 4] }, bigtree: { hp: 4, r: .36, drop: ['wood', 4, 6] },
  pine: { hp: 3, r: .32, drop: ['wood', 2, 4] }, deadtree: { hp: 2, r: .22, drop: ['wood', 2, 3] },
  rock: { hp: 3, r: .38, drop: ['stone', 2, 4] }, pillar: { hp: 4, r: .36, drop: ['stone', 4, 7] },
  bush: { hp: 1, r: .3, drop: ['food', 1, 2] }, wheat: { hp: 1, r: 0, drop: ['food', 2, 3] },
  cactusplant: { hp: 2, r: .3, drop: ['food', 1, 3] }, sandrock: { hp: 3, r: .38, drop: ['sand', 2, 3] },
  mushbig: { hp: 2, r: .26, drop: ['spore', 2, 3] }, icespike: { hp: 3, r: .32, drop: ['ice', 2, 3] },
  emberrock: { hp: 4, r: .36, drop: ['ember', 2, 3] }, crystal: { hp: 4, r: .34, drop: ['crystal', 2, 3] }
};

const BIOMES = {
  home: { name: '起始之岛', top: ['#8ed65a', '#7dcb4e'], body: '#f2a868', sky: '#8c929c', props: [['tree', 5], ['rock', 3], ['wheat', 3], ['bush', 2]], decor: ['flower', 'tuft'], foes: [], animals: ['chicken'] },
  grass: { name: '青草原', top: ['#8ed65a', '#7dcb4e'], body: '#f2a868', sky: '#8c98a0', props: [['tree', 4], ['rock', 4], ['wheat', 4], ['bush', 3]], decor: ['flower', 'tuft', 'flower'], foes: ['slime', 'slime', 'bee'], animals: ['pig', 'sheep', 'chicken', 'cow'] },
  forest: { name: '深林', top: ['#58b05a', '#4a9f50'], body: '#c98452', sky: '#7f9489', props: [['bigtree', 8], ['tree', 4], ['rock', 2], ['bush', 2]], decor: ['tuft', 'minimush', 'tuft'], foes: ['boar', 'ent', 'bee'], animals: ['pig', 'cow'] },
  desert: { name: '金沙岛', top: ['#f8d88a', '#f2cc76'], body: '#e09a5c', sky: '#a5958a', props: [['sandrock', 6], ['cactusplant', 4], ['rock', 2]], decor: ['bone', 'pebble'], foes: ['cactus', 'scorpion', 'scorpion'], animals: [] },
  mushroom: { name: '荧菇谷', top: ['#a98ad8', '#9a7acb'], body: '#c08a9e', sky: '#8a80a0', props: [['mushbig', 8], ['rock', 2], ['bush', 1]], decor: ['minimush', 'minimush', 'tuft'], foes: ['boomshroom', 'boomshroom', 'sporecap'], animals: ['pig'] },
  snow: { name: '霜雪原', top: ['#f6fbff', '#e6f3fc'], body: '#9fb7d2', sky: '#94a5b8', props: [['pine', 5], ['icespike', 6], ['rock', 2]], decor: ['snowpile', 'pebble'], foes: ['snowman', 'wolf', 'wolf'], animals: ['sheep'] },
  lava: { name: '熔火脊', top: ['#5c4b55', '#51424c'], body: '#6d4a48', sky: '#7a5c5a', props: [['emberrock', 7], ['deadtree', 3], ['rock', 3]], decor: ['pebble', 'bone'], foes: ['magma', 'magma', 'firebat'], animals: [] },
  crystal: { name: '星辉群晶', top: ['#6f78c4', '#636bb6'], body: '#565a92', sky: '#6f70a0', props: [['crystal', 7], ['rock', 3]], decor: ['pebble', 'minimush'], foes: ['wraith', 'golem', 'wraith'], animals: [] },
  ruins: { name: '无主要塞', top: ['#a9adba', '#9ba0ae'], body: '#e39a66', sky: '#777a86', props: [['pillar', 6], ['rock', 3], ['deadtree', 1]], decor: ['pebble', 'bone', 'tuft'], foes: ['king'], animals: [] }
};
/* 离家越远，越危险的地貌越常见 */
function biomeTable(ring) {
  if (ring <= 1) return [['grass', 5], ['forest', 4]];
  if (ring === 2) return [['grass', 2], ['forest', 3], ['desert', 4], ['mushroom', 4]];
  if (ring === 3) return [['desert', 2], ['mushroom', 2], ['snow', 5], ['forest', 1], ['ruins', 1.4]];
  if (ring === 4) return [['snow', 3], ['lava', 5], ['desert', 1], ['mushroom', 1], ['ruins', 1.4]];
  return [['lava', 3], ['crystal', 5], ['snow', 1.5], ['mushroom', 1], ['desert', 1], ['ruins', 1.6]];
}

/* 敌人的弱点（weak）与抗性写在这里，游戏内绝不提示 */
const FOES = {
  slime: { name: '草团史莱姆', hp: 26, dmg: 7, spd: 2.4, r: .36, weak: { fire: 2.4 }, res: { bow: .6 }, ai: 'hop' },
  bee: { name: '圆滚蜂', hp: 16, dmg: 8, spd: 3, r: .3, fly: .8, weak: { bow: 2.5, wind: 2.5 }, res: {}, ai: 'dash' },
  boar: { name: '獠牙猪', hp: 46, dmg: 14, spd: 1.6, r: .42, weak: { bolt: 2 }, res: { sword: .5, bow: .5 }, ai: 'charge' },
  ent: { name: '伪装树', hp: 52, dmg: 10, spd: .8, r: .34, weak: { fire: 3 }, res: { bow: .2, bolt: .5 }, ai: 'root', disguise: true },
  cactus: { name: '刺刺球', hp: 48, dmg: 9, spd: 0, r: .36, weak: { ice: 2.5, bow: 1.4 }, res: { fire: .5 }, ai: 'spike' },
  scorpion: { name: '潜沙蝎', hp: 40, dmg: 12, spd: 3, r: .36, weak: { sword: 1.8 }, res: { fire: .5, bow: .6 }, ai: 'burrow' },
  boomshroom: { name: '急性菇', hp: 22, dmg: 24, spd: 3, r: .32, weak: { ice: 3, bow: 2 }, res: {}, ai: 'bomb' },
  sporecap: { name: '孢子婆婆', hp: 50, dmg: 7, spd: 1.2, r: .36, weak: { fire: 2.5 }, res: { ice: .5 }, ai: 'lob' },
  snowman: { name: '冷脸雪人', hp: 58, dmg: 11, spd: 1.2, r: .4, weak: { fire: 2.8 }, res: { ice: 0, sword: .8 }, ai: 'throw' },
  wolf: { name: '霜牙狼', hp: 38, dmg: 13, spd: 3.6, r: .34, weak: { bolt: 2.4 }, res: { ice: .3 }, ai: 'pounce' },
  magma: { name: '熔心块', hp: 74, dmg: 14, spd: 1.7, r: .42, weak: { ice: 3 }, res: { fire: 0, meteor: 0, bow: .5 }, ai: 'trail' },
  firebat: { name: '焰翼蝠', hp: 34, dmg: 12, spd: 3.2, r: .3, fly: 1, weak: { bow: 1.8, wind: 3 }, res: { fire: 0 }, ai: 'strafe' },
  wraith: { name: '低语者', hp: 60, dmg: 16, spd: 2, r: .34, fly: .2, weak: { holy: 4, fire: 1.4 }, res: { sword: 0, bow: 0 }, ai: 'blink' },
  golem: { name: '晶甲傀儡', hp: 130, dmg: 22, spd: 1.2, r: .55, weak: { bolt: 1.6, meteor: 1.8 }, res: { sword: .35, bow: .15, ice: .5 }, ai: 'slam' },
  king: { name: '要塞之王', hp: 620, dmg: 22, spd: 1.3, r: .95, boss: true, weak: {}, res: {}, ai: 'king' }
};

/* 品质：影响攻击力、耐久和被动效果 */
const QUALITY = [
  { name: '普通', col: '#7d8799', mult: 1 }, { name: '精良', col: '#3fa85a', mult: 1.3 }, { name: '稀有', col: '#2f7de0', mult: 1.7 },
  { name: '史诗', col: '#9a4fe0', mult: 2.2 }, { name: '传说', col: '#e58a00', mult: 3 }
];
/* 庇护所外形与被动效果（具体的 60 种庇护所在 catalog.js）：fx 为效果键，val(等级,品质倍率) 为数值，text 为说明 */
const pct = v => Math.round(v * 100) + '%';
const SHELTERS = {
  tent: { name: '旅人帐篷', roof: 'pyr', c: ['#f3e3c3', '#e2c99c', '#ef6a5a', '#a9683f'], fx: 'rest', val: (l, q) => (1 + l * .15) * q, text: v => `在家附近每秒多恢复 ${v.toFixed(1)} 点生命` },
  cabin: { name: '林间木屋', roof: 'gable', c: ['#d99a63', '#c98450', '#8b4a3a', '#7a4930'], fx: 'gather', val: (l, q) => (.12 + l * .02) * q, text: v => `采集有 ${pct(Math.min(v, 1.5))} 的收益加成` },
  treehouse: { name: '巨树之家', roof: 'gable', c: ['#b98452', '#a87446', '#4aa85c', '#6f4a30'], fx: 'bow', val: (l, q) => (.1 + l * .025) * q, text: v => `机械武器伤害提高 ${pct(v)}` },
  windmill: { name: '风车农庄', roof: 'cone', c: ['#fbf4e4', '#f0e2c4', '#d9534f', '#a9683f'], fx: 'ranch', val: (l, q) => (.3 + l * .05) * q, text: v => `牧场容量 +${Math.floor(1 + v * 2)}，产出提高 ${pct(v)}` },
  fort: { name: '石砌堡垒', roof: 'battle', c: ['#a4abba', '#8f97a8', '#6a7182', '#7a4930'], fx: 'armor', val: (l, q) => Math.min(.6, (.08 + l * .01) * q), text: v => `受到的伤害减少 ${pct(v)}，庇护所耐久翻倍` },
  mushroom: { name: '蘑菇小屋', roof: 'mush', c: ['#fbeeda', '#f0dcc0', '#e0527e', '#b98a6a'], fx: 'regen', val: (l, q) => (.25 + l * .05) * q, text: v => `无论身在何处，每秒恢复 ${v.toFixed(1)} 点生命` },
  archer: { name: '哨兵箭楼', roof: 'battle', c: ['#c99a68', '#b58655', '#8a5a3c', '#5a4030'], fx: 'turret', val: (l, q) => (8 + l * 2.4) * q, text: v => `自动射击附近的怪物，每箭 ${Math.round(v)} 伤害` },
  igloo: { name: '寒晶穹屋', roof: 'dome', c: ['#dff3ff', '#c8e8fb', '#9fd8f5', '#6fa8cc'], fx: 'frost', val: (l, q) => Math.min(.75, (.18 + l * .015) * q), text: v => `庇护所周围的怪物减速 ${pct(v)}` },
  forge: { name: '熔炉工坊', roof: 'gable', c: ['#8d7a7a', '#776565', '#4a3a42', '#ff8d3a'], fx: 'sword', val: (l, q) => (.1 + l * .025) * q, text: v => `武艺武器伤害提高 ${pct(v)}` },
  palace: { name: '黄沙宫殿', roof: 'dome', c: ['#fbe3b0', '#f2d392', '#ffc12e', '#c98a3f'], fx: 'luck', val: (l, q) => (.1 + l * .02) * q, text: v => `宝箱开出高品质图纸的机会提高 ${pct(v)}` },
  lighthouse: { name: '云海灯塔', roof: 'cone', c: ['#ffffff', '#ef5f5f', '#d9443f', '#5a6478'], fx: 'vision', val: (l, q) => q >= 2.2 ? 2 : 1, text: v => `脚下展开的范围扩大到 ${3 + v * 2}×${3 + v * 2}` },
  airship: { name: '浮空艇坞', roof: 'gable', c: ['#e8b27a', '#d79c62', '#3b7ddd', '#7a4930'], fx: 'speed', val: (l, q) => Math.min(.6, (.08 + l * .008) * q), text: v => `移动速度提高 ${pct(v)}` },
  magetower: { name: '秘法高塔', roof: 'cone', c: ['#a99ad8', '#9484c8', '#5b3fb0', '#ffc93d'], fx: 'magic', val: (l, q) => (.12 + l * .025) * q, text: v => `魔法武器伤害提高 ${pct(v)}` },
  tesla: { name: '雷鸣线塔', roof: 'battle', c: ['#8fa3b8', '#7b8fa6', '#ffd23f', '#4a5568'], fx: 'coil', val: (l, q) => (14 + l * 3) * q, text: v => `定时放出闪电，打击最多 3 个怪物，每次 ${Math.round(v)} 伤害` }
};
const SHELTER_KEYS = Object.keys(SHELTERS);

function upgradeCost(lv) {
  const c = { wood: 5 + lv * 5, stone: 3 + lv * 4 };
  if (lv >= 3) c.wool = Math.floor(lv / 3);
  if (lv >= 4 && lv < 10) { c.sand = (lv - 3) * 2; }
  if (lv >= 6 && lv < 12) { c.spore = (lv - 5) * 2; }
  if (lv >= 9 && lv < 16) { c.ice = (lv - 8) * 3; }
  if (lv >= 13) c.ember = (lv - 12) * 3;
  if (lv >= 16) c.crystal = (lv - 15) * 5;
  return c;
}
/* every：吃饱时每隔几天产出一份 give；n 为一份的数量，feed 为每天早上吃的麦穗 */
const ANIMALS = {
  chicken: { name: '小鸡', give: 'egg', n: 1, feed: 1, every: .5 }, pig: { name: '小猪', give: 'truffle', n: 1, feed: 2, every: .8 },
  sheep: { name: '绵羊', give: 'wool', n: 2, feed: 2, every: 1 }, cow: { name: '奶牛', give: 'milk', n: 2, feed: 3, every: .9 }
};
