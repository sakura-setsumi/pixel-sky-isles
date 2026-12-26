'use strict';
/* 女主角：骨架、脸、头发、服装和动作都是单独的一套，不与男主角共用。
   比例：腿长腰细，头比男主角小一圈；上身挂在 torso 上，可以扭腰转身；双马尾和裙摆会随动作飘。
   服装坐标：躯干中心为原点，腰 y=-.03，肩 y=.115，胯 y=-.12，地面 y=-.6 */
const HAIR = '#ee7350', HAIR2 = '#cb523c', HAIR3 = '#ffab85', SKN = '#ffe3cf', CREAM = '#fffaf2';

/* ---- 旋转体零件：裙子可以打褶、镶边、前开 ---- */
const lat = (pts, c, y = 0, o = {}) => part(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(.0006, p[0]), p[1])), o.seg || 30, o.from || 0, o.arc || TAU).rotateY(Math.PI), c, 0, y, 0, { sz: .82, ...o });
function gown(c, o = {}) {
  const { y0 = -.03, y1 = -.2, r0 = .08, r1 = .2, n = 12, a = .07, pow = .8, trim, open = 0, band = .1 } = o, H = y0 - y1, R = t => lerp(r0, r1, Math.pow(t, pow)), arc = open ? { from: Math.PI + open / 2, arc: TAU - open } : {};
  const mk = (t0, t1, add, col, under, flip) => { let P = []; for (let i = 0; i <= 9; i++) { const t = lerp(t1, t0, i / 9); P.push([R(t) + add, y0 - H * t]); } if (under) P.unshift([.01, y1 + H * .3]); if (flip) P.reverse(); const p = lat(P, col, 0, { seg: 60, sz: o.sz || .86, glow: o.glow, ...arc }), q = p.g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), t = clamp((y0 - q.getY(i)) / H, 0, 1), k = 1 + a * t * Math.cos(n * Math.atan2(x, z)); q.setX(i, x * k); q.setZ(i, z * k); } p.g.computeVertexNormals(); return p; };
  return [mk(0, 1, 0, c, !open), ...(open ? [mk(0, 1, -.006, shade(c, .8), false, true)] : []), ...(trim ? [mk(1 - band, 1.01, .005, trim)] : [])];
}
const bod = c => lat([[0, -.15], [.09, -.145], [.108, -.115], [.098, -.075], [.075, -.028], [.08, .02], [.098, .07], [.102, .1], [.092, .132], [.066, .15]], c);
const cinch = (c, lace) => [lat([[.1, -.085], [.082, -.03], [.086, .015], [.1, .045]], c), ...(lace ? [-.055, -.025, .005].flatMap(y => [-1, 1].map(s => bit(.05, .007, .01, lace, 0, y, .083 + Math.abs(y + .025) * .25, { rz: s * .5 }))) : [])];
const sash = (c, y = -.03, h = .045, r = .084) => lat([[r + .006, y - h / 2], [r, y], [r + .006, y + h / 2]], c);
const bow = (c, x, y, z, k = 1, back) => mv([...[-1, 1].flatMap(s => [slab([[0, 0], [s * .06, .075, s * .11, .05], [s * .125, 0, s * .1, -.045], [s * .05, -.05, 0, 0]], .03, c), slab([[s * .004, 0], [s * .045, -.15], [s * .085, -.125], [s * .026, 0]], .014, shade(c, .86))]), orb(.025, shade(c, 1.12), 0, 0, .012)], x, y, z, k, back);
const frill = (r, y, c, n = 18, s = .016, sz = .86) => ring(n, (i, q) => orb(s, i & 1 ? c : shade(c, .94), Math.cos(q) * r, y, Math.sin(q) * r * sz));
const brooch = (P, y = .1, z = .088, k = .34) => motif(P, 0, y, z, k);
const cloak = (c, y1, w, trim, z = -.105) => [0, 1, 2, 3, 4, 5, 6].flatMap(i => { const u = i / 6 - .5; return [slab([[-.026, 0], [.026, 0], [w * .1, y1], [-w * .1, y1]], .016, i & 1 ? c : shade(c, .88), u * .2, .125, z - (i & 1) * .01, { rx: .14, rz: u * w * .9 })]; }).concat(trim ? [sm(.23, .03, .05, .012, trim, 0, .125, z + .012)] : []);

/* ---- 十八类女款服装。sl 袖型 none/short/puff/long/wide，p 大腿 q 小腿 b 鞋靴 bh 靴筒高 ---- */
const FCOATS = {
  /* 束腰连衣裙：衬裙露出一圈花边 */
  tunic: P => ({ t: CREAM, s: CREAM, f: P.m, g: SKN, p: '#fff3e6', q: '#fff3e6', b: P.d, bh: .15, sl: 'puff', body: [...cinch(P.d, P.t), slab([[-.05, .13], [.05, .13], [.02, .05], [-.02, .05]], .012, P.m, 0, 0, .082), ...bow(P.m, 0, .125, .085, .42)], skirt: [...gown(CREAM, { y1: -.235, r1: .2, n: 16, a: .09 }), ...gown(P.m, { y1: -.205, r1: .205, trim: P.t }), ...motif(P, .1, -.12, .145, .32), sm(.05, .055, .04, .012, P.l, -.105, -.08, .09)], up: [], fore: [] }),
  /* 短马甲配百褶裙 */
  vest: P => ({ t: '#fff6ea', s: '#fff6ea', f: P.d, g: P.d, p: '#4a3a40', q: '#4a3a40', b: P.d, bh: .19, sl: 'long', body: [...[-1, 1].flatMap(s => [slab([[s * .012, -.05], [s * .075, -.06], [s * .098, .06], [s * .075, .13], [s * .045, .13], [s * .02, .05]], .02, P.m, 0, 0, .078), slab([[s * .02, .05], [s * .045, .13], [s * .062, .13], [s * .036, .045]], .028, P.l, 0, 0, .08)]), lat([[.09, -.06], [.084, -.01], [.105, .06], [.106, .1], [.09, .128]], P.m, 0, { from: Math.PI * 1.28, arc: Math.PI * 1.44 }), sash(P.d, -.055, .03, .09), ...[-.03, .0].map(y => orb(.007, P.t, .02, y, .094)), ...bow(P.n, 0, .115, .09, .36)], skirt: [...gown(P.n, { y1: -.19, r1: .2, n: 20, a: .1, pow: 1, trim: P.t, band: .08 }), ...gown(shade(P.n, .8), { y0: -.13, y1: -.15, r0: .165, r1: .176, n: 20, a: .1 })], up: [], fore: [hoop(.038, .009, P.t, 0, -.03)] }),
  /* 开襟法袍：前面敞开，里面是短裙，喇叭袖 */
  robe: P => ({ t: mixc(P.r, '#ffffff', .82), s: P.r, f: P.t, g: SKN, p: mixc(P.r, '#1c1c34', .45), q: mixc(P.r, '#1c1c34', .45), b: P.d, bh: .1, sl: 'wide', body: [...[-1, 1].flatMap(s => [slab([[s * .03, -.06], [s * .085, -.06], [s * .102, .07], [s * .06, .14], [s * .035, .13], [s * .05, .03]], .022, P.r, 0, 0, .072), slab([[s * .026, -.05], [s * .04, -.05], [s * .06, .04], [s * .045, .135], [s * .028, .125], [s * .044, .03]], .03, P.t, 0, 0, .075)]), lat([[.092, -.06], [.084, -.01], [.105, .07], [.106, .105], [.085, .135]], P.r, 0, { from: Math.PI * 1.3, arc: Math.PI * 1.4 }), sash(P.m, -.03, .04), ...motif(P, 0, -.03, .085, .38), ...cloak(P.m, -.2, .7, P.t)], skirt: [...gown(mixc(P.r, '#ffffff', .82), { y1: -.18, r1: .17, n: 14 }), ...gown(P.r, { y1: -.47, r0: .09, r1: .27, n: 9, a: .08, open: 1.5, trim: P.t, band: .05 }), ...ring(7, (i, q) => { const a = Math.PI * .75 + i / 6 * Math.PI * 1.5; return slab(star(4, .02, .007), .008, P.t, Math.cos(a) * .22, -.33 - (i & 1) * .05, Math.sin(a) * .2, { ry: -a + Math.PI / 2, glow: .7 }); })], up: [], fore: [] }),
  /* 花瓣裙：叶片抹胸，藤蔓绕臂 */
  leafy: P => ({ t: mixc(P.m, '#5aa84a', .5), s: SKN, f: '#6ab850', g: SKN, p: SKN, q: SKN, b: '#8a5f3c', bh: .06, sl: 'none', body: [...ring(11, (i, q) => slab([[0, -.03], [.04, .02, 0, .07], [-.04, .02, 0, -.03]], .01, i & 1 ? '#8ddf7c' : '#5aa84a', Math.cos(q) * .096, .075, Math.sin(q) * .079, { ry: -q + Math.PI / 2, rx: .12 })), sash('#7a5a3a', -.03, .022), ...mv(MOTIF.flower(P.m, '#ffe28a'), .045, -.03, .08, .42), ...mv(MOTIF.flower(P.n, '#ffe28a'), -.055, .1, .085, .4)], skirt: [...gown('#cfeeb0', { y1: -.19, r1: .17, n: 10, a: .1 }), ...[0, 1].flatMap(j => ring(9, (i, q) => { const a = q + j * .35; return slab([[0, .02], [.075, -.08, 0, -.17 - j * .03], [-.075, -.08, 0, .02]], .01, j ? ['#6ab850', '#5aa84a'][i & 1] : mixc(P.m, '#ffffff', i & 1 ? .25 : .05), Math.cos(a) * (.1 + j * -.012), -.04, Math.sin(a) * .085, { ry: -a + Math.PI / 2, rx: -.62 + j * .12 }); }))], up: [tube([[.04, -.02, 0], [0, -.045, .042], [-.04, -.07, 0], [0, -.095, -.04]], .007, '#6ab850'), ...mv(MOTIF.flower(P.m, '#fff1a8'), 0, -.05, .045, .24)], fore: [tube([[.036, 0, 0], [0, -.03, .036], [-.034, -.06, 0], [0, -.085, -.032]], .006, '#8ddf7c')] }),
  /* 围裙连衣裙：身后一只大蝴蝶结 */
  apron: P => ({ t: '#fff6ea', s: '#fff6ea', f: P.m, g: SKN, p: '#ffffff', q: '#ffffff', b: P.d, bh: .09, sl: 'puff', body: [...cinch(P.m, P.t), ...[-1, 1].map(s => slab([[s * .045, .03], [s * .07, .03], [s * .085, .135], [s * .055, .135]], .016, P.m, 0, 0, .08)), frill(.09, .135, '#ffffff', 14, .012, .8), ...bow('#ffffff', 0, -.045, -.095, .95, true)].flat(), skirt: [...gown('#ffffff', { y1: -.25, r1: .205, n: 18, a: .08 }), ...gown(P.m, { y1: -.225, r1: .21, n: 12, trim: shade(P.m, .75) }), slab([[-.055, 0], [.055, 0], [.1, -.13], [.07, -.18, 0, -.18], [-.07, -.18, -.1, -.13]], .012, '#fffdf8', 0, -.045, .1, { rx: -.42 }), sm(.07, .05, .014, .008, P.t, 0, -.125, .15, { rx: -.42 }), ...motif(P, 0, -.125, .165, .26)], up: [], fore: [] }),
  /* 背带裙：条纹衫、卷边袜 */
  overall: P => ({ t: '#fff6ea', s: '#fff6ea', f: P.n, g: SKN, p: SKN, q: '#ffffff', b: P.n, bh: .06, sl: 'short', body: [...[.02, .06, .1].map(y => lat([[.09 + y * .12, y - .006], [.092 + y * .12, y + .006]], P.n)), slab([[-.06, -.05], [.06, -.05], [.055, .06], [-.055, .06]], .018, P.m, 0, 0, .083), ...[-1, 1].flatMap(s => [slab([[s * .038, .05], [s * .056, .05], [s * .078, .14], [s * .058, .14]], .016, P.m, 0, 0, .08), cyl(.011, .011, .012, P.t, s * .046, .052, .098, { rx: 1.57 }), slab([[s * .03, -.05], [s * .05, -.05], [s * .078, .14], [s * .058, .14]], .016, P.m, 0, 0, -.08)]), sm(.06, .04, .012, .006, shade(P.m, 1.15), 0, .01, .095), ...motif(P, 0, .012, .104, .2), sash(shade(P.m, .85), -.045, .026, .088)], skirt: [...gown(P.m, { y1: -.185, r1: .19, n: 8, a: .06, trim: '#fff4d8', band: .05 }), ...[-1, 1].map(s => sm(.06, .06, .02, .01, shade(P.m, 1.12), s * .1, -.115, .1, { rx: -.5, ry: s * .5 }))], up: [], fore: [hoop(.03, .007, P.m, 0, -.09)], shin: [hoop(.045, .014, '#ffffff', 0, -.15)] }),
  /* 公主裙：三层蓬裙，长手套 */
  dress: P => ({ t: P.m, s: mixc(P.m, '#ffffff', .4), f: P.t, g: '#ffffff', fs: '#ffffff', p: '#fff0f6', q: '#fff0f6', b: P.n, bh: .02, sl: 'puff', body: [slab([[-.045, .125], [.045, .125], [.02, -.05], [-.02, -.05]], .012, '#fff4fa', 0, 0, .08), ...[-.01, .035, .08].map(y => mv(MOTIF.heart(P.t), 0, y, .094, .14)).flat(), ...frill(.092, .135, '#ffffff', 14, .013, .8), sash(P.r, -.03, .03), ...bow(P.r, 0, -.03, -.1, 1.15, true)], skirt: [...gown('#fff4fa', { y1: -.45, r1: .34, n: 14, a: .06, pow: .62, trim: P.t, band: .04 }), ...gown(mixc(P.m, '#ffffff', .4), { y1: -.35, r1: .315, n: 12, a: .08, pow: .6, trim: '#ffffff', band: .06 }), ...gown(P.m, { y1: -.24, r1: .27, n: 10, a: .1, pow: .58, trim: P.t, band: .08 }), ...ring(8, (i, q) => mv(MOTIF.heart(P.n), Math.cos(q + .4) * .315, -.33, Math.sin(q + .4) * .275, .2)).flat()], up: [], fore: [hoop(.037, .01, P.t, 0, .0)] }),
  /* 裙甲：收腰胸甲、羽形肩甲、战裙 */
  plate: P => { const m0 = P.L.sty === 'lava' ? '#4a3a42' : P.L.sty === 'gold' ? P.t : P.L.sty === 'crystal' ? '#dfe8ff' : '#c6d2e2', m = P.alt ? mixc(m0, P.m, .5) : m0, e = P.L.sty === 'gold' ? P.m : P.t, hot = P.L.sty === 'lava' ? 1.6 : 0; return { t: shade(m, .72), s: P.m, f: e, g: m, fs: m, p: '#fff4ea', q: m, b: m, bh: .24, sl: 'long', body: [lat([[.088, -.055], [.084, -.02], [.09, .03], [.108, .075], [.11, .1], [.09, .136]], m), slab([[-.012, .12], [.012, .12], [.006, -.06], [-.006, -.06]], .012, e, 0, 0, .092, { glow: hot }), ...[-1, 1].map(s => tube([[s * .092, .1, .03], [s * .06, .06, .08], [0, .035, .094]], .007, e, { glow: hot })), hoop(.068, .012, e, 0, .145, 0, { sy: .85 }), sash(P.d, -.06, .024, .092), ...motif(P, 0, .085, .102, .36), ...cloak(P.m, -.36, .75, e)], skirt: [...gown(P.m, { y1: -.235, r1: .2, n: 18, a: .09, trim: e, band: .07 }), ...[-.62, .62, Math.PI - .5, Math.PI + .5, 1.57, -1.57].map((a, i) => slab([[-.045, 0], [.045, 0], [.055, -.08], [0, -.135], [-.055, -.08]], .016, i & 1 ? m : shade(m, 1.06), Math.sin(a) * .1, -.055, Math.cos(a) * .085, { ry: a, rx: -.5 })), ...[-.62, .62].map(a => orb(.012, e, Math.sin(a) * .128, -.1, Math.cos(a) * .118))], up: [...[0, 1, 2].map(i => slab([[0, 0], [.05, .01, .055 - i * .008, -.075 + i * .012], [0, -.05, -.045, -.06], [-.045, 0, 0, 0]], .018, i & 1 ? shade(m, 1.1) : m, .008, .042 - i * .026, 0, { ry: Math.PI / 2, sz: 3.6 - i * .4 })), orb(.05, m, 0, .012, 0), hoop(.046, .006, e, 0, -.02)], fore: [cyl(.044, .033, .09, m, 0, -.045, 0, { seg: 16 }), hoop(.045, .007, e, 0, -.005)], shin: [slab([[0, .07], [.035, .03], [.02, -.02], [-.02, -.02], [-.035, .03]], .016, e, 0, -.01, .046)] }; },
  /* 毛绒短斗篷大衣 */
  furcoat: P => ({ t: P.m, s: P.m, f: '#ffffff', g: P.n, p: '#f4ece6', q: '#f4ece6', b: P.d, bh: .14, sl: 'long', body: [lat([[.17, -.005], [.158, .04], [.125, .1], [.075, .145]], P.m), ...frill(.165, .0, '#ffffff', 16, .03, .84), ...frill(.085, .14, '#ffffff', 12, .032, .85), ...bow(P.n, 0, .11, .115, .5), ...[-1, 1].map(s => orb(.022, '#ffffff', s * .03, .04, .15))], skirt: [...gown(P.m, { y1: -.24, r1: .2, n: 8, a: .05, pow: .7 }), ...frill(.198, -.235, '#ffffff', 20, .03), ...[-.09, -.15].map(y => orb(.016, '#ffffff', 0, y, .125 - (y + .09) * .5)), ...motif(P, .1, -.14, .14, .3)], up: [], fore: [...frill(.034, -.075, '#ffffff', 8, .02, 1)], shin: [...frill(.044, -.095, '#ffffff', 9, .02, 1), orb(.018, P.n, 0, -.12, .055)] }),
  /* 振袖：长垂袖，背后太鼓结，长袴裙 */
  kimono: P => { const c = P.id === 'b11' ? '#fdf4e4' : P.L.mot === 'sword' ? '#eef4fa' : P.m, k = P.alt ? P.o : P.n; return { t: c, s: c, f: k, g: SKN, p: '#ffffff', q: '#ffffff', b: '#b8483c', bh: .02, sl: 'drape', body: [...[-1, 1].flatMap(s => [slab([[s * -.018, .0], [s * .05, .14], [s * .078, .14], [s * .022, -.01]], .016, s > 0 ? k : shade(k, 1.15), 0, 0, s > 0 ? .084 : .078), slab([[s * -.01, .04], [s * .036, .145], [s * .05, .145], [s * .01, .03]], .012, '#ffffff', 0, 0, .08)]), lat([[.092, -.075], [.083, -.03], [.092, .02]], k, 0, { sz: .9 }), sash(P.t, -.028, .012, .087), orb(.013, P.m, 0, -.028, .083, { glow: .4 }), sm(.15, .09, .05, .02, k, 0, -.01, -.1), ...[-1, 1].map(s => slab([[0, 0], [s * .1, .07, s * .13, .0], [s * .1, -.07, 0, 0]], .03, shade(k, 1.12), 0, .03, -.125)), ...[-1, 1].map(s => slab([[s * .01, 0], [s * .07, 0], [s * .08, -.2], [s * .025, -.22]], .014, k, 0, -.05, -.115, { rx: .15 }))], skirt: [...gown(P.L.mot === 'sakura' || P.L.mot === 'moon' ? mixc(P.r, c, .25) : k, { y1: -.47, r0: .09, r1: .2, n: 14, a: .08, pow: .7, trim: P.t, band: .04 }), ...ring(6, (i, q) => mv(MOTIF[P.L.mot](P.t, P.m), Math.cos(q + .5) * .185, -.33 - (i & 1) * .06, Math.sin(q + .5) * .165, .3)).flat()], up: [], fore: [...mv(MOTIF[P.L.mot](P.t, P.m), .0, -.13, .055, .28)] }; },
  /* 流苏披肩配摆裙 */
  poncho: P => ({ t: '#fff0d8', s: '#fff0d8', f: P.n, g: SKN, p: SKN, q: SKN, b: P.r, bh: .15, sl: 'short', body: [lat([[.19, -.01], [.165, .04], [.125, .1], [.07, .146]], P.m, 0, { sz: .85 }), ...[[.175, .022, P.t], [.152, .062, '#fff4e0'], [.125, .1, P.n]].map(([r, y, c]) => hoop(r, .007, c, 0, y, 0, { sy: .85 })), ...ring(22, (i, q) => bit(.009, .045, .009, i & 1 ? P.t : P.n, Math.cos(q) * .186, -.03, Math.sin(q) * .158)), ...motif(P, 0, .07, .13, .42)], skirt: [...gown('#fff0d8', { y1: -.33, r1: .24, n: 10, a: .1, trim: P.m, band: .1 }), ...gown(P.n, { y1: -.2, r1: .19, n: 10, a: .1, trim: P.t })], up: [], fore: [...[-.02, -.045].map((y, i) => hoop(.035, .007, i ? P.t : P.m, 0, y))] }),
  /* 海军收腰大衣：双排扣，燕尾后摆，白百褶裙 */
  captain: P => ({ t: P.r, s: P.r, f: P.t, g: '#ffffff', p: '#ffffff', q: '#ffffff', b: '#2c3040', bh: .18, sl: 'long', body: [slab([[-.035, .135], [.035, .135], [.012, .04], [-.012, .04]], .012, '#ffffff', 0, 0, .082), ...[-1, 1].flatMap(s => [slab([[s * .012, .04], [s * .035, .14], [s * .075, .13], [s * .07, .07]], .02, shade(P.r, 1.25), 0, 0, .084), ...[.015, -.015, -.045].map(y => orb(.008, P.t, s * .032, y, .086))]), ...bow(P.m, 0, .1, .096, .4), sash(P.t, -.06, .014, .092)], skirt: [...gown('#ffffff', { y1: -.19, r1: .19, n: 20, a: .1, pow: 1, trim: P.m, band: .1 }), ...gown(P.r, { y1: -.4, r0: .092, r1: .24, n: 7, a: .05, open: 2.5, trim: P.t, band: .05 })], up: [sm(.085, .018, .09, .008, P.t, 0, .042, 0), ...ring(9, (i, q) => bit(.009, .03, .009, P.t, Math.cos(q) * .044, .02, Math.sin(q) * .044))], fore: [cyl(.043, .043, .03, shade(P.r, 1.25), 0, -.07, 0, { seg: 16 }), hoop(.044, .006, P.t, 0, -.055)] }),
  /* 短夹克配修身长裤 */
  jacket: P => ({ t: '#f7f4f0', s: P.m, f: '#2c3040', g: '#2c3040', p: '#333d57', q: '#333d57', b: P.m, bh: .12, sl: 'long', body: [lat([[.1, -.005], [.106, .06], [.108, .1], [.088, .136]], P.m, 0, { from: Math.PI * 1.22, arc: Math.PI * 1.56 }), ...[-1, 1].flatMap(s => [slab([[s * .03, .0], [s * .09, .0], [s * .1, .07], [s * .07, .14], [s * .04, .13]], .022, P.m, 0, 0, .074), bit(.012, .1, .02, P.t, s * .066, .05, .085), slab([[s * .025, .08], [s * .04, .15], [s * .085, .15], [s * .06, .09]], .016, shade(P.m, .75), 0, 0, .088)]), lat([[.104, -.125], [.098, -.08], [.08, -.035]], '#333d57'), sash(P.t, -.045, .016, .085), sm(.05, .05, .035, .01, P.m, .09, -.09, .03), ...motif(P, 0, .07, -.105, .7, true)], skirt: [], up: [bit(.012, .13, .09, P.t, 0, -.07, 0)], fore: [], leg: [bit(.01, .19, .095, P.t, 0, -.1, 0)] }),
  /* 鳞甲开衩长裙 */
  scale: P => { const c = P.L.sty === 'bone' ? P.r : P.alt ? '#5b6a88' : '#93a4bd'; return { t: shade(c, .7), s: SKN, f: P.t, g: SKN, p: '#3b3444', q: '#3b3444', b: P.d, bh: .2, sl: 'none', body: [...[0, 1, 2, 3, 4].flatMap(j => ring(11, (i, q) => { const a = q + (j & 1) * .28, y = .1 - j * .04, r = [.101, .096, .086, .08, .092][j]; return slab([[-.028, .018], [.028, .018], [.03, -.012, 0, -.035], [-.03, -.012, -.028, .018]], .008, (i + j) % 3 ? c : shade(c, 1.3), Math.cos(a) * r, y, Math.sin(a) * r * .82, { ry: -a + Math.PI / 2, rx: -.1 }); })), hoop(.075, .013, P.t, 0, .138, 0, { sy: .85 }), sash(P.t, -.075, .02, .098), ...motif(P, 0, .07, .1, .4)], skirt: [...gown(P.m, { y1: -.46, r0: .1, r1: .23, n: 8, a: .07, open: 1.3, trim: P.t, band: .05 }), ...[-1, 0, 1].flatMap(i => [0, 1].map(j => slab([[-.032, .02], [.032, .02], [0, -.075]], .01, j ? shade(c, 1.2) : c, i * .06, -.1 - j * .045, .1 + j * .02, { rx: -.35, ry: i * .4 })))], up: [hoop(.041, .01, P.t, 0, -.05), ...[0, 1].map(i => slab([[-.04, .02], [.04, .02], [0, -.05]], .01, i ? shade(c, 1.2) : c, .012, .035 - i * .02, 0, { ry: 1.57, sz: 5 }))], fore: [cyl(.041, .033, .07, P.d, 0, -.05, 0, { seg: 14 }), hoop(.042, .007, P.t, 0, -.015)] }; },
  /* 希腊长裙：金腰带、斜披纱 */
  toga: P => ({ t: '#fffdf6', s: SKN, f: P.t, g: SKN, p: '#fffdf6', q: SKN, b: P.t, bh: .04, sl: 'none', body: [slab([[-.09, .12], [-.05, .15], [.09, -.02], [.075, -.06]], .018, P.m, 0, 0, .078), slab([[-.09, .12], [-.08, .13], [.086, -.045], [.075, -.06]], .024, P.t, 0, 0, .079), sash(P.t, -.03, .028), ...[-1, 1].map(s => tube([[s * .02, -.03, .076], [s * .035, -.13, .13], [s * .03, -.22, .165]], .006, P.t)), cyl(.022, .022, .016, P.t, -.075, .125, .08, { rx: 1.4, seg: 16 }), gem(.012, P.n, -.075, .125, .092, { glow: .8 }), ...cloak(mixc(P.m, '#ffffff', .35), -.5, .5)], skirt: [...gown('#fffdf6', { y1: -.5, r1: .23, n: 16, a: .08, pow: .7, trim: P.t, band: .04 }), ...gown('#fff6e4', { y1: -.21, r1: .165, n: 14, a: .1, trim: P.m, band: .07 })], up: [hoop(.038, .009, P.t, 0, -.07)], fore: [hoop(.034, .008, P.t, 0, -.07), hoop(.035, .005, P.m, 0, -.055)] }),
  /* 女王礼服：貂绒披肩拖尾 */
  mantle: P => ({ t: P.a, s: P.a, f: P.t, g: '#ffffff', p: '#ffffff', q: '#ffffff', b: P.t, bh: .03, sl: 'long', body: [slab([[-.04, .12], [.04, .12], [.016, -.06], [-.016, -.06]], .012, CREAM, 0, 0, .08), ...[.07, .03, -.01].map(y => gem(.012, P.n, 0, y, .096, { glow: .7 })), ...ring(13, (i, q) => orb(.038, '#ffffff', Math.cos(q) * .125, .128, Math.sin(q) * .105)), ...ring(7, (i, q) => bit(.008, .022, .008, '#2a2430', Math.cos(q + .3) * .152, .125, Math.sin(q + .3) * .13)), gem(.028, P.m, 0, .1, .13, { glow: 1 }), sash(P.t, -.035, .026), ...cloak(P.m, -.66, 1, null, -.12), ...Array.from({ length: 8 }, (_, i) => orb(.026, '#ffffff', -.245 + i * .07, -.52, -.225)), ...motif(P, 0, -.12, -.2, 1, true)], skirt: [...gown(P.a, { y1: -.5, r1: .28, n: 12, a: .06, pow: .62, trim: '#ffffff', band: .05 }), ...gown(P.m, { y1: -.42, r0: .09, r1: .27, n: 9, a: .06, pow: .6, open: 1.2, trim: P.t, band: .05 })], up: [], fore: [] }),
  /* 修身飞行服：发光线条，短裙摆 */
  suit: P => { const cy = P.L.sty === 'cyber', c = cy ? (P.alt ? '#e4ebf6' : '#333f5c') : P.alt ? '#333f5c' : '#f4f7fc'; return { t: c, s: c, f: P.t, g: cy ? '#1f2840' : '#d6deea', p: shade(c, .86), q: shade(c, .86), b: P.m, bh: .2, sl: 'long', body: [...[-1, 1].flatMap(s => [tube([[s * .06, .135, .07], [s * .085, .06, .06], [s * .055, -.03, .058], [s * .08, -.12, .07]], .006, P.t, { glow: 1.6 }), slab([[s * .02, .13], [s * .06, .13], [s * .085, .06], [s * .03, .03]], .012, P.m, 0, 0, .078)]), slab([[-.022, .05], [.022, .05], [.014, 0], [0, -.02], [-.014, 0]], .014, '#1c2740', 0, 0, .085), orb(.013, P.n, 0, .03, .098, { glow: 1.8 }), cyl(.055, .066, .04, shade(c, .75), 0, .155, 0, { seg: 20 }), hoop(.06, .006, P.t, 0, .165, 0, { glow: 1.4 }), sash('#2c3a50', -.045, .026, .086), ...motif(P, 0, -.045, .088, .24)], skirt: gown(P.m, { y0: -.055, y1: -.15, r0: .095, r1: .165, n: 6, a: .05, open: 1.1, trim: P.t, band: .1 }), up: [orb(.05, P.m, 0, .012, 0, { sy: .85 }), hoop(.04, .006, P.t, 0, -.05, 0, { glow: 1.4 })], fore: [hoop(.037, .006, P.t, 0, -.03, 0, { glow: 1.4 })], leg: [bit(.012, .18, .08, P.t, 0, -.1, .012, { glow: .9 })] }; },
  /* 金饰直身长裙 */
  pharaoh: P => ({ t: '#fffdf6', s: SKN, f: P.t, g: SKN, p: '#fffdf6', q: SKN, b: P.t, bh: .03, sl: 'none', body: [...[0, 1, 2, 3].map(i => lat([[.105 + i * .02, .108 - i * .02], [.07 + i * .024, .142 - i * .017]], [P.t, P.m, P.t, P.n][i])), ...ring(14, (i, q) => orb(.01, i & 1 ? P.m : P.t, Math.cos(q) * .165, .045, Math.sin(q) * .137)), sash(P.t, -.045, .03, .087), gem(.02, P.m, 0, -.045, .085, { glow: .9 }), ...cloak('#fff6de', -.42, .8, P.t)], skirt: [...gown('#fffdf6', { y1: -.48, r0: .088, r1: .17, n: 18, a: .06, pow: .5, trim: P.t, band: .05 }), slab([[-.03, 0], [.03, 0], [.045, -.3], [0, -.34], [-.045, -.3]], .014, P.t, 0, -.055, .092, { rx: -.17 }), ...[0, 1, 2, 3, 4].map(i => bit(.055 + i * .006, .016, .02, i & 1 ? P.n : P.m, 0, -.1 - i * .05, .108 + i * .0085))], up: [hoop(.038, .012, P.t, 0, -.07), hoop(.038, .006, P.m, 0, -.05)], fore: [cyl(.037, .034, .05, P.t, 0, -.055, 0, { seg: 14 }), hoop(.038, .006, P.m, 0, -.055)] })
};
/* 不穿外衣时自己的衣服：泡泡袖衬衫、墨绿束腰、奶油色裙 */
const FBASE = () => ({ t: '#fffaf2', s: '#fffaf2', f: '#1f8f7a', g: SKN, p: '#3c4460', q: '#3c4460', b: '#8a5038', bh: .16, sl: 'puff', body: [...cinch('#1f8f7a', '#ffd257'), ...frill(.088, .138, '#ffffff', 12, .013, .82), ...bow('#1f8f7a', 0, .115, .09, .42), gem(.012, '#ffd257', 0, .115, .108, { glow: .5 }), ...bow('#1f8f7a', 0, -.045, -.095, .7, true), sm(.05, .055, .035, .012, '#a5653b', -.1, -.085, .045), orb(.008, '#ffc93d', -.1, -.08, .066)], skirt: [...gown('#ffffff', { y1: -.225, r1: .2, n: 18, a: .09 }), ...gown('#2aa78f', { y1: -.2, r1: .205, n: 12, a: .08, trim: '#ffd257' })], up: [], fore: [hoop(.031, .006, '#ffd257', 0, -.09)] });
const fcoat = id => id ? FCOATS[LK(id).coat[0]](pal(id)) : FBASE();

/* ---- 女款帽饰：这些款式重新设计，露出脸和头发；其余帽子按她的头型缩小 ---- */
const circ = (c, y = .37, t = .011, o) => hoop(.234, t, c, 0, y, -.045, { sy: .95, rx: 1.45, ...o });
const FHATS = {
  helm: P => [circ(P.t, .37, .014), slab([[-.1, .02], [0, .085], [.1, .02], [.04, -.005], [0, -.05], [-.04, -.005]], .018, '#c9d5e6', 0, .375, .2, { rx: -.3 }), gem(.024, P.m, 0, .385, .215, { glow: .9 }), ...[-1, 1].flatMap(s => [cyl(.04, .04, .02, P.t, s * .245, .36, -.01, { rz: 1.57, seg: 16 }), ...[0, 1, 2, 3].map(i => slab([[0, 0], [s * .025, .07, s * .01, .17 - i * .025], [s * -.03, .08, 0, 0]], .012, i & 1 ? '#ffffff' : '#e4ecf8', s * .25, .36, -.02 - i * .022, { rz: -s * (.15 + i * .26), ry: s * .35 }))]), ...motif(P, 0, .44, .185, .3)],
  horns: P => { const c = P.L.sty === 'lava' ? '#5a2a34' : '#f2e6cf'; return [arcT(.262, .013, Math.PI, P.d, 0, .24, -.03), ...[-1, 1].flatMap(s => [tube([[s * .13, .455, -.03], [s * .2, .55, -.03], [s * .17, .66, -.02]], .026, c), cyl(0, .024, .07, shade(c, 1.12), s * .155, .69, -.018, { rz: s * .35 }), hoop(.03, .007, P.t, s * .15, .485, -.03, { rx: 1.57, ry: -s * .6 }), ...mv(MOTIF.flower(s > 0 ? P.m : P.n, '#ffe28a'), s * .15, .43, .05, .42)]), ...motif(P, 0, .47, .06, .32)]; },
  furcap: P => [arcT(.268, .02, Math.PI, P.m, 0, .24, -.03), ...[-1, 1].flatMap(s => [orb(.062, '#fff4e4', s * .262, .19, .03, { sx: .75 }), orb(.036, P.n, s * .3, .19, .03, { sx: .6 }), slab([[-.055, 0], [0, .13, .012, .15], [.06, .07, .055, 0]], .035, P.l, s * .14, .44, -.03, { rz: -s * .35 }), slab([[-.03, 0], [0, .08, .008, .1], [.034, .05, .03, 0]], .045, '#ffd8d0', s * .143, .45, -.022, { rz: -s * .35 })]), ...motif(P, .1, .42, .13, .34)],
  bandana: P => [lat([[.268, .3], [.262, .36], [.235, .42], [.2, .45]], P.m, 0, { sz: .94, from: Math.PI * .1, arc: Math.PI * 1.8 }), ...ring(10, (i, q) => orb(.011, '#fff8ea', Math.cos(q) * .252, .375, Math.sin(q) * .235 - .01)), ...bow(P.m, .07, .47, .06, .95), ...motif(P, .07, .475, .09, .26)],
  band: P => [circ(P.m, .375, .017), circ(P.t, .395, .005), ...bow(P.m, 0, .36, -.29, .8, true), slab([[0, 0], [.05, .1, .012, .23], [-.045, .1, 0, 0]], .01, P.n, .225, .38, .0, { rz: -.35, ry: .6 }), slab([[0, 0], [.04, .07, .01, .16], [-.035, .07, 0, 0]], .012, '#ffffff', .232, .37, .02, { rz: -.7, ry: .6 }), ...motif(P, 0, .385, .2, .32)],
  tophat: P => [...mv(HATS.tophat(P), .1, .2, .02, .5), ...bow(P.m, .1, .455, .14, .7), ...[-.06, -.02, .02, .06].map((x, i) => tube([[.1 + x, .43, .15], [.09 + x * 1.3, .37, .2], [.08 + x * 1.5, .32 - (i & 1) * .015, .215]], .003, '#3a3140'))],
  captain: P => [...mv(HATS.captain(P), .04, .14, -.03, .72), ...bow(P.m, .23, .4, -.02, .5)],
  hardhat: P => [...mv(HATS.beret(P), -.05, .13, -.035, .74), ...mv(HATS.goggles({ ...P }), 0, .1, -.01, .7), ...mv(MOTIF.star(P.t), .15, .45, .13, .4)],
  skull: P => { const c = P.L.sty === 'fur' ? '#fff4e4' : '#efe3cb'; return [circ(P.d, .37, .012), ...ring(7, (i, q) => cyl(.013, 0, .045, c, Math.cos(q * .5 + .02) * .235, .345, Math.sin(q * .5 + .02) * .222 - .04, { seg: 6 })), ...motif({ ...P, L: { mot: 'skull' } }, 0, .4, .2, .5), ...[-1, 1].flatMap(s => P.L.sty === 'fur' ? [slab([[-.06, 0], [0, .15], [.06, 0]], .04, '#b9c4d2', s * .14, .44, -.03, { rz: -s * .3 }), slab([[-.032, 0], [0, .1], [.032, 0]], .05, '#ffd8d0', s * .14, .45, -.022, { rz: -s * .3 })] : [tube([[s * .14, .44, -.04], [s * .25, .52, -.1], [s * .27, .66, -.06]], .024, c), cyl(0, .022, .07, shade(c, .85), s * .272, .69, -.05)])]; },
  visor: P => [arcT(.27, .015, Math.PI, '#262c3c', 0, .24, -.04), ...[-1, 1].flatMap(s => [cyl(.052, .052, .04, P.m, s * .262, .22, -.01, { rz: 1.57, seg: 20 }), hoop(.038, .007, P.t, s * .285, .22, -.01, { rx: 0, ry: 1.57, glow: 1.6 }), slab([[0, 0], [s * .012, .07], [s * .05, .17], [s * .0, .13], [-s * .014, .03]], .014, P.m, s * .27, .25, -.03)]), lat([[.275, .335], [.272, .39]], mixc(P.t, '#ffffff', .3), 0, { from: Math.PI * .55, arc: Math.PI * .9, sz: .84, glow: 1 })],
  dome: P => [arcT(.27, .016, Math.PI, '#eef2f8', 0, .24, -.04), hoop(.33, .009, P.t, 0, .42, -.04, { rx: 1.35, glow: 1.5 }), orb(.024, P.m, .32, .455, .02, { glow: 1.2 }), ...[-1, 1].flatMap(s => [cyl(.06, .06, .045, '#eef2f8', s * .262, .21, -.01, { rz: 1.57, seg: 20 }), cyl(.036, .036, .06, P.m, s * .266, .21, -.01, { rz: 1.57, seg: 20 })]), cyl(.006, .006, .15, '#8a96aa', .27, .33, -.04, { seg: 6 }), orb(.018, P.m, .27, .41, -.04, { glow: 2 }), ...motif(P, 0, .47, .05, .32)],
  nemes: P => [circ(P.t, .375, .014), ...ring(9, (i, q) => { const a = q * .5 + .17; return [bit(.006, .035, .006, P.t, Math.cos(a) * .24, .345, Math.sin(a) * .225 - .04), orb(.011, i & 1 ? P.m : P.n, Math.cos(a) * .24, .325, Math.sin(a) * .225 - .04, { glow: .4 })]; }), tube([[0, .38, .185], [0, .43, .225], [0, .47, .2], [0, .5, .22]], .013, P.t), orb(.018, P.m, 0, .505, .225), ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => cyl(.02, .02, .02, i & 1 ? P.m : P.t, s * .235, .16 - i * .05, .1, { seg: 12 }))), ...motif(P, 0, .385, .205, .34)],
  turban: P => [circ(P.t, .375, .011), ...[-1, 0, 1].flatMap(i => [orb(.014, P.n, i * .07, .345 - Math.abs(i) * -.01, .21 - Math.abs(i) * .02, { glow: .5 })]), gem(.026, P.m, 0, .385, .2, { glow: .9 }), lat([[.29, .1], [.278, .24], [.255, .36], [.19, .44], [.06, .5]], mixc(P.m, '#ffffff', .35), 0, { from: Math.PI * 1.42, arc: Math.PI * 1.16, sz: 1.05 }), ...ring(9, (i, q) => { const a = Math.PI * 1.05 + i / 8 * Math.PI * .9; return orb(.012, P.t, Math.cos(a) * .292, .1, Math.sin(a) * .305); }), ...motif(P, .16, .42, .1, .34)]
};
const hatOf = (sex, id) => sex === 'f' && FHATS[LK(id).hat[0]];

/* 女款名字：房子 外衣[|帽子]，没写帽子的沿用原名 */
const FNAMES = {}; for (const l of `b1 粗布束腰裙
m1 猎弓百褶裙装|羽饰发带
g1 学徒开襟法袍
b2 鹿皮猎装裙|绒耳暖罩
m2 木匠背带裙
g2 蕨叶花瓣裙
b3 石匠围裙装|碎花头巾
m3 哨兵束腰裙
g3 荷叶边魔女裙
b4 铁匠皮围裙装
m4 谷仓背带裙
g4 菌丝长袍
b5 樵女短马甲|松鼠绒耳罩
m5 林冠束腰裙
g5 百叶德鲁伊裙
b6 骑士裙甲|白羽骑士冠
m6 磨坊背带裙|蓝白蝴蝶结头巾
g6 雪绒斗篷大衣
b7 霜狼绒斗篷|狼耳骨冠
m7 蒸汽马甲裙|齿轮小礼帽
g7 星砂开襟袍|占星面纱
b8 镖局劲装裙|镖师发带
m8 彩釉流苏披肩|沙漠面纱
g8 海风收腰大衣|灯塔小船帽
b9 酒馆围裙装|酒馆蝴蝶结头巾
m9 绝缘短夹克|雷线贝雷帽
g9 炼金术士开襟袍
b10 塔卫裙甲|守塔羽冠
m10 锁子甲长裙
g10 云朵公主裙
b11 练功长裙|武者发带
m11 钟表匠马甲裙|怀表小礼帽
g11 风纹长裙
b12 熔岩裙甲|熔角花饰
m12 赛车短夹克|赛车护目环
g12 书院长礼服|小恶魔角饰
b13 狼王绒斗篷|维京角饰
m13 极地修身服|极地耳罩
g13 冰纹开襟袍
b14 云纹振袖
m14 船长收腰大衣|飞艇小船帽
g14 夜空开襟袍
b15 烈日裙甲
m15 圣甲虫长裙|鎏金额饰
g15 金线长裙
b16 樱纹振袖
m16 园丁背带裙
g16 精灵花瓣裙
b17 角斗士裙甲|冠军羽冠
m17 电弧战衣|磁暴护目环
g17 风暴礼服斗篷
b18 赤龙鳞长裙|龙角骨冠
m18 军械短夹克|军械贝雷帽
g18 裂隙开襟袍
b19 星钢裙甲
m19 修身宇航服|星环耳机
g19 时砂开襟袍
b20 女王礼服
m20 引擎护甲裙
g20 万象公主裙`.split('\n')) { const [id, r] = l.split(' '), [coat, hat] = r.split('|'); FNAMES[id] = { coat, hat }; }

/* ---- 袖子、手臂、腿 ---- */
const upF = c => { const bare = c.sl === 'none' || c.sl === 'puff' || c.sl === 'short', a = bare ? SKN : c.s; return [orb(.043, c.sl === 'none' ? SKN : c.s, 0, .004, 0), cyl(.036, .032, .15, a, 0, -.075, 0, { seg: 16 }), orb(.032, c.fs || a, 0, -.15, 0), ...(c.sl === 'puff' ? [orb(.064, c.s, 0, -.006, 0, { sy: .88 }), ...ring(8, (i, q) => orb(.02, shade(c.s, .95), Math.cos(q) * .046, -.03, Math.sin(q) * .046)), hoop(.04, .008, c.f, 0, -.056)] : c.sl === 'short' ? [cyl(.044, .05, .06, c.s, 0, -.025, 0, { seg: 16 }), hoop(.049, .006, c.f, 0, -.053)] : []), ...(c.up || [])]; };
const foreF = c => { const bare = c.sl === 'none' || c.sl === 'puff' || c.sl === 'short', a = c.fs || (bare ? SKN : c.s), g = c.g; return [cyl(.032, .025, .12, a, 0, -.055, 0, { seg: 16 }), ...(c.sl === 'wide' ? [cyl(.036, .078, .12, c.s, 0, -.045, 0, { seg: 22 }), cyl(.07, .02, .01, shade(c.s, .55), 0, -.108, 0, { seg: 22 }), hoop(.078, .008, c.f, 0, -.103)] : c.sl === 'drape' ? [cyl(.037, .055, .09, c.s, 0, -.04, 0, { seg: 18 }), slab([[-.035, .01], [.03, .01], [.04, -.2], [.0, -.235, -.055, -.21]], .035, c.s, 0, -.02, -.03, { ry: 1.57 }), slab([[-.055, -.195], [.04, -.185], [.04, -.2], [.0, -.235, -.055, -.21]], .041, c.f, 0, -.02, -.03, { ry: 1.57 })] : c.sl === 'long' ? [hoop(.029, .009, c.f, 0, -.098)] : []),
  sm(.05, .055, .044, .019, g, 0, -.135, .004), ...[-.0165, -.0055, .0055, .0165].map((x, i) => sm(.0105, .038, .015, .005, g, x, -.168 + (i % 3 ? 0 : .004), .012, { rx: -.35 })), sm(.013, .034, .015, .006, g, .028, -.138, .016, { rz: .45 }), ...(c.fore || [])]; };
const thighF = c => [orb(.057, c.p, 0, .0, 0), cyl(.056, .043, .2, c.p, 0, -.1, 0, { seg: 18 }), orb(.043, c.p, 0, -.2, 0), ...(c.leg || [])];
const shinF = c => { const h = c.bh, r = t => lerp(.045, .03, clamp((t + .02) / .2, 0, 1)); return [cyl(.043, .029, .2, c.q, 0, -.1, 0, { seg: 18 }), orb(.043, c.q, 0, -.055, -.006, { sy: 1.4, sx: .95 }), ...(h > .05 ? [cyl(r(.21 - h) + .009, .037, h - .02, c.b, 0, -.21 + h / 2, 0, { seg: 18 }), hoop(r(.21 - h) + .008, .008, shade(c.b, 1.3), 0, -.22 + h, 0)] : [hoop(.034, .007, c.b, 0, -.185, 0)]),
  sm(.066, .045, .13, .021, c.b, 0, -.205, .026), orb(.032, c.b, 0, -.208, .076, { sy: .68 }), sm(.068, .012, .1, .005, '#3a2c2c', 0, -.233, .05), sm(.036, .034, .034, .008, '#3a2c2c', 0, -.223, -.022), orb(.009, c.f, 0, -.186, .062), ...(c.shin || [])]; };

/* ---- 脸和头发 ---- */
const strand = (r, c, x, y, z, o) => { const p = part(new THREE.SphereGeometry(r, 72, 18), c, x, y, z, o), q = p.g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Z = q.getZ(i), k = 1 + .022 * Math.cos(15 * Math.atan2(X, Z)) * Math.min(1, Math.hypot(X, Z) / r * 1.4); q.setX(i, X * k); q.setZ(i, Z * k); } p.g.computeVertexNormals(); return p; };
function headF(hatId, tint) {
  const e = []; for (const s of [-1, 1]) {
    e.push(orb(.05, '#ffffff', s * .088, .188, .2085, { sx: .95, sy: 1.22, sz: .36, ry: s * .3 }), orb(.041, '#178a76', s * .087, .186, .2165, { sx: .88, sy: 1.24, sz: .36, ry: s * .25 }), orb(.028, '#7fe8c8', s * .087, .168, .2215, { sz: .36, sy: .85 }), orb(.02, '#0f2c34', s * .087, .192, .2255, { sy: 1.4, sz: .4 }), orb(.0135, '#ffffff', s * .087 - .013, .213, .2295, { sz: .5, glow: .8 }), orb(.0068, '#ffffff', s * .087 + .015, .17, .2305, { sz: .5, glow: .8 }));
    e.push(tube([[s * .044, .245, .217], [s * .078, .254, .22], [s * .115, .243, .212], [s * .142, .216, .196], [s * .158, .21, .184]], .0085, '#45202c'), ...[[.132, .232, .203, .95], [.15, .214, .19, 1.3]].map(([x, y, z, a]) => cyl(0, .0055, .026, '#45202c', s * x + s * .012, y + .004, z, { rz: -s * a, seg: 6 })), tube([[s * .05, .3, .196], [s * .088, .305, .19], [s * .13, .285, .178]], .005, HAIR2), orb(.034, '#ff9d98', s * .146, .118, .1715, { sz: .28, sy: .55, ry: s * .7 }));
    e.push(orb(.03, SKN, s * .226, .185, .0, { sx: .5 }), orb(.009, '#ffd257', s * .24, .152, .01), gem(.014, tint, s * .242, .125, .012, { sy: 1.6, glow: .5 }));
    e.push(tube([[s * .205, .34, .11], [s * .243, .2, .125], [s * .232, .06, .13], [s * .205, -.05, .125]], .023, HAIR), tube([[s * .222, .33, .085], [s * .262, .18, .08], [s * .245, .02, .1]], .02, HAIR2), cyl(.022, 0, .09, HAIR3, s * .198, -.09, .122, { rz: -s * .25, seg: 10 }));
  }
  const fringe = [[-1.12, .19, .1, .06], [-.8, .155, .1, .05], [-.48, .125, .1, .04], [-.17, .1, .1, .03], [.14, .115, .1, -.05], [.45, .135, .1, -.05], [.78, .16, .1, -.05], [1.12, .195, .1, -.05]].map(([a, L, w, tip], i) => slab([[-w / 2, 0], [0, .075, w / 2, 0], [w * .55, -L * .55, tip, -L], [-w * .55, -L * .5, -w / 2, 0]], .026, i & 1 ? HAIR : shade(HAIR, 1.05), Math.sin(a) * .212, .362, -.012 + Math.cos(a) * .197, { ry: a, rx: -.4, bev: .012 }));
  const hat = hatId && FHATS[LK(hatId).hat[0]], deco = !hatId ? [...bow('#1f8f7a', 0, .49, -.07, 1.25), ...mv(MOTIF.flower('#fff4e4', '#ffc93d'), .165, .405, .125, .46), orb(.014, '#ffd257', .205, .36, .13)] : hat ? hat(pal(hatId)) : [];
  const g = build([orb(.235, SKN, 0, .205, .02, { sy: .96, sz: .9 }), strand(.262, HAIR, 0, .235, -.045, { sy: .98, sz: .93 }), strand(.2, HAIR2, 0, .09, -.1, { sy: .9, sz: .78 }), ...[-.13, -.045, .045, .13].map((x, i) => slab([[-.045, .05], [.045, .05], [.05, -.06, x * .25, -.16], [-.05, -.06, -.045, .05]], .03, i & 1 ? HAIR : shade(HAIR, .92), x, .06, -.245 + Math.abs(x) * .4, { ry: -x * 3, rx: .12 })), ...fringe, ...e, orb(.0105, '#f3aa90', 0, .146, .2325, { sz: .7 }), arcT(.021, .0052, Math.PI, '#c23f55', 0, .112, .2145, { rz: Math.PI }), orb(.011, '#ff8d96', 0, .09, .211, { sy: .55, sz: .5 }), ...deco]);
  if (!hatId || hat) return g; const k = BRIM.test(LK(hatId).hat[0]);
  return joinGeo(g, build(HATS[LK(hatId).hat[0]](pal(hatId))).translate(0, -.45, 0).scale(k ? .8 : .86, .86, k ? .8 : .86).rotateX(k ? -.24 : -.05).translate(0, k ? .4 : .372, -.025));
}
const hairG = (c, n, y0, a = .13) => { const p = lat(c, HAIR, 0, { seg: 40, sz: 1 }), q = p.g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = 1 + a * Math.cos(n * Math.atan2(x, z) + q.getY(i) * 16); q.setX(i, x * k); q.setZ(i, z * k); } p.g.computeVertexNormals(); return p; };
const tailUp = tint => build([hairG([[0, -.24], [.045, -.225], [.066, -.17], [.07, -.11], [.052, -.04], [.02, 0]], 6), hoop(.03, .013, tint, 0, -.012, 0, { rx: 1.57 }), ...bow(tint, 0, -.005, .03, .62)]);
const tailLow = () => build([hairG([[.002, -.27], [.02, -.21], [.043, -.14], [.06, -.06], [.055, .0], [.0, .035]], 6), { ...hairG([[.0, -.285], [.022, -.215], [.044, -.15], [.046, -.135]], 6), c: HAIR3 }]);

/* ---- 装配 ---- */
function makeGirl(look) {
  const g = new THREE.Group(), mat = toyMat(), h = { root: g, mat, girl: true, tails: [] }, G2 = (p, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; }, M = p => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const T = h.torso = G2(g, 0, .46, 0); h.body = M(T); h.body.position.y = .14; h.skirt = M(T); h.skirt.position.y = .11; h.head = M(T); h.head.position.y = .315; const m = { body: [h.body], skirt: [h.skirt], head: [h.head], up: [], fore: [], thigh: [], shin: [], t1: [], t2: [] };
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const A = h['arm' + n] = G2(T, s * .122, .255, 0), F = h['hand' + n] = G2(A, 0, -.15, 0), L = h['leg' + n] = G2(g, s * .058, .445, 0), K = h['knee' + n] = G2(L, 0, -.2, 0), f = M(F); if (s < 0) f.scale.x = -1; m.up.push(M(A)); m.fore.push(f); m.thigh.push(M(L)); m.shin.push(M(K));
    const a = G2(h.head, s * .228, .27, -.075), b = G2(a, 0, -.2, 0), ta = M(a); if (s < 0) ta.scale.x = -1; m.t1.push(ta); m.t2.push(M(b)); h.tails.push({ s, a, b, x: 0, z: 0, vx: 0, vz: 0, bx: 0, bz: 0 });
  }
  h.dress = look => {
    look = look || {}; const k = [look.hat, look.coat, look.acc].join(); if (k === h.look) return; h.look = k; const c = fcoat(look.coat), tint = look.hat || look.coat ? pal(look.hat || look.coat).m : '#1f8f7a';
    let body = build([bod(c.t), lat([[.088, .128], [.05, .158], [.034, .176]], SKN), cyl(.032, .036, .08, SKN, 0, .185, 0, { seg: 16 }), ...c.body]); if (look.acc) body = joinGeo(body, build(ACCS[LK(look.acc).acc[0]](pal(look.acc))).scale(.68, .8, .66).translate(0, .005, .008));
    const s = { body, skirt: c.skirt.length ? build(c.skirt).translate(0, .03, 0) : new THREE.BufferGeometry(), head: headF(look.hat, tint), up: build(upF(c)), fore: build(foreF(c)), thigh: build(thighF(c)), shin: build(shinF(c)), t1: tailUp(tint), t2: tailLow() }; h.skirt.visible = c.skirt.length > 0;
    for (const n in s) { m[n][0].geometry.dispose(); for (const q of m[n]) q.geometry = s[n]; }
  };
  h.dress(look); Girl.set(h, Girl.stand(0, true)); for (const t of h.tails) { t.a.rotation.z = t.s * .34; t.b.rotation.z = -t.s * .22; } return h;
}
const coatPartsF = id => { const c = fcoat(id); return mv([bod(c.t), ...c.body, ...c.skirt, ...[-1, 1].flatMap(s => [...mv(upF({ ...c, fs: c.s }).filter(p => p.c !== SKN), s * .135, .11, 0), ...(/long|wide|drape/.test(c.sl) ? mv(foreF({ ...c, g: SKN }).filter(p => p.c !== SKN), s * .135, -.04, 0) : [])])], 0, .1, 0, 1.45); };

/* ---- 动作：先算目标姿势，再平滑过渡过去 ---- */
const Girl = {
  J: ['torso', 'head', 'armL', 'armR', 'handL', 'handR', 'legL', 'legR', 'kneeL', 'kneeR'],
  set(h, T, r, dt) { for (const j of this.J) { const v = T[j] || [0, 0, 0], q = h[j].rotation; if (r) { q.x = damp(q.x, v[0], r, dt); q.y = damp(q.y, v[1], r, dt); q.z = damp(q.z, v[2], r, dt); } else q.set(...v); } const y = .46 + (T.y || 0); h.torso.position.y = r ? damp(h.torso.position.y, y, r, dt) : y; h.torso.position.x = r ? damp(h.torso.position.x, T.x || 0, r, dt) : T.x || 0; },
  /* 站立：重心落在一条腿上，左手叉腰；隔一会儿理理头发、踮脚张望 */
  stand(t, still) {
    const b = Math.sin(t * 1.9), u = still ? 0 : t % 17, T = { torso: [0, .06, -.035 + b * .012], head: [.02 + b * .015, -.05, .06 + b * .015], x: .012, y: b * .003, armL: [.22, 0, -.78 - b * .02], handL: [-.1, 0, 1.58], armR: [.08, 0, .2 + b * .015], handR: [-.42, 0, -.08], legL: [-.13, -.4, -.02], kneeL: [.26, 0, 0], legR: [0, .12, -.035], kneeR: [.03, 0, 0] };
    if (u > 5 && u < 8) { T.armL = [-.55, 0, -1.75]; T.handL = [-.25 + Math.sin(t * 7) * .16, 0, -1.25]; T.head = [.05, .2, .2]; T.torso = [0, .1, .05]; }
    else if (u > 11 && u < 13.6) { const k = Math.sin(t * 3.4); T.armL = [.42, 0, -.3]; T.handL = [-.15, 0, .55]; T.legL = [0, -.1, .02]; T.kneeL = [.02, 0, 0]; T.torso = [.1, k * .22, 0]; T.head = [-.06, k * .35, k * .1]; T.y = .012 + Math.abs(k) * .012; }
    return T;
  },
  /* 跑：步幅小、落脚靠中线，腰胯扭动，前臂收在身侧 */
  run(p) {
    const w = Math.sin(p), c = Math.cos(p); return { torso: [.12, -w * .24, w * .07], head: [-.04, w * .2, -w * .05], x: -w * .012, y: Math.abs(c) * .026, armL: [-w * .55 + .12, 0, -.34], handL: [-1.05, 0, .25], armR: [w * .42 + .05, 0, .3], handR: [-.75, 0, -.2], legL: [w * .7 - .08, 0, .075], legR: [-w * .7 - .08, 0, -.075], kneeL: [Math.max(0, -c) * 1.45 + .1, 0, 0], kneeR: [Math.max(0, c) * 1.45 + .1, 0, 0] };
  },
  /* 游泳：趴在水面上，左右臂交替划水，双腿轻轻打水，抬头换气 */
  swim(time, go) {
    const t = time * (go ? 8 : 3.4), a1 = Math.sin(t), a2 = -a1, f = Math.sin(t * 2), b = Math.sin(time * 2.2) * .012;
    return { torso: [.08, a1 * .06, 0], head: [-.85, a1 * .08, 0], x: 0, y: .015 + b, armL: [-1.55 - 1.25 * a2, 0, -.34 - .12 * a2], handL: [-.12, 0, 0], armR: [-1.55 - 1.25 * a1, 0, .34 + .12 * a1], handR: [-.12, 0, 0], legL: [.24 * f, 0, .04], legR: [-.24 * f, 0, -.04], kneeL: [.14 + .18 * Math.max(0, f), 0, 0], kneeR: [.14 + .18 * Math.max(0, -f), 0, 0] };
  },
  update(P, dt, time, moving, wt) {
    const h = P.h, lit = !!h.torch, sw = P.swing, k = 1 - sw, go = moving || wt; let T, r = 16, spin = 0, up = 0; this.it = go || sw > 0 || P.combat > 0 ? 0 : (this.it || 0) + dt;
    if (P.roll > 0 && !P.slide) { // 闪避：展臂跳起，转一圈落地
      const q = clamp(1 - P.roll / .3, 0, 1); T = { torso: [.12, 0, 0], head: [-.12, 0, .1], armL: [-.2, 0, -1.5], armR: [-.2, 0, 1.5], handL: [-.3, 0, -.3], handR: [-.3, 0, .3], legL: [-.95, 0, 0], kneeL: [.25, 0, 0], legR: [.85, 0, 0], kneeR: [.5, 0, 0] }; r = 30; spin = q * TAU; up = Math.sin(q * Math.PI) * .32;
      if (rnd() < dt * 60) burst(P.x, P.y + .3 + rnd() * .6, P.z, 1, ['#ffb3c4', '#fff1b8', '#ffffff'][rnd() * 3 | 0], 1.6);
    } else if (P.slide && P.roll > 0) { T = { torso: [.55, 0, 0], head: [-.4, 0, 0], armL: [1.1, 0, -.5], armR: [-1.6, 0, .1], legL: [-.8, 0, 0], kneeL: [.7, 0, 0], legR: [.9, 0, 0], kneeR: [.3, 0, 0] }; r = 30; }
    else if (P.spinT > 0) { T = { torso: [0, 0, 0], armL: [-.2, 0, -1.45], armR: [-.3, 0, 1.45], legL: [0, 0, 0], legR: [-.5, .3, 0], kneeR: [1.3, 0, 0], y: .02 }; r = 24; }
    else {
      const swm = P.swim || 0; T = swm > .01 ? this.swim(time, go) : go ? this.run(P.walk) : this.stand(this.it); if (go && swm <= .01) r = 34;
      if (lit && swm <= .01) { T.armL = [-1.35, .1, -.18]; T.handL = [-.35, 0, 0]; }
      if (sw > 0 && swm <= .01) {
        r = 42; if (P.act === 'chop') { const a = k < .32 ? lerp(-.8, -2.75, k / .32) : lerp(-2.75, -.55, Math.min(1, (k - .32) / .33)); T.armR = [a, -.3, -.1]; T.handR = [-.2, 0, 0]; if (!lit) { T.armL = [a + .1, .35, .45]; T.handL = [-.35, 0, .3]; } T.torso = [k < .32 ? -.2 : .3 * sw + .06, 0, 0]; T.head = [k < .32 ? .1 : -.05, 0, 0]; T.y = k < .32 ? .025 : -.01; if (!go) { T.legL = [-.32, 0, 0]; T.kneeL = [.3, 0, 0]; T.legR = [.35, 0, 0]; T.kneeR = [.25, 0, 0]; } } // 双手握柄，踮脚抡起
        else if (P.act === 'swing') { // 一下斜斩，一下旋身斩
          T.head = [0, 0, 0]; T.armL = [.35, 0, -1.25]; T.handL = [-.3, 0, -.2]; if (!go) { T.legL = [-.25, 0, 0]; T.kneeL = [.3, 0, 0]; T.legR = [.6, 0, 0]; T.kneeR = [.55, 0, 0]; }
          if (P.combo) { spin = (1 - sw * sw) * TAU; T.torso = [.05, 0, 0]; T.armR = [-1.35, 0, 1]; T.handR = [-.1, 0, 0]; } else { T.torso = [.1, lerp(1, -.9, Math.min(1, k * 1.5)), 0]; T.armR = [-1.5, lerp(.5, -.5, k), .15]; T.handR = [-.1, 0, 0]; }
        } else { T.torso = [.08, .45, 0]; T.head = [-.05, -.4, .05]; T.armR = [-1.5 - Math.sin(k * Math.PI) * .2, -.45, 0]; T.handR = [-.08, 0, 0]; if (!lit) { T.armL = [.75, 0, -.75]; T.handL = [-.3, 0, -.3]; } if (!go) { T.legL = [-.08, 0, 0]; T.kneeL = [.14, 0, 0]; T.legR = [.62, 0, 0]; T.kneeR = [.7, 0, 0]; } } // 单手指向前方，后腿轻抬
      }
    }
    this.set(h, T, r, dt); P.spinT = Math.max(0, (P.spinT || 0) - dt); const yaw = P.a + spin + (P.spinT > 0 ? P.spinT * 26 : 0); h.root.position.set(P.x, P.y + up, P.z); h.root.rotation.set((P.swim || 0) * 1.2, yaw, 0, 'YXZ'); this.sway(h, dt, yaw, P.vx * Math.sin(P.a) + P.vz * Math.cos(P.a) + (P.roll > 0 ? 6 : 0), P.vy || 0, time);
  },
  /* 马尾和裙摆：弹簧跟随，跑起来向后飘，转身时甩开 */
  sway(h, dt, yaw, vf, vy, time) {
    const w = clamp(angDiff(h.py ?? yaw, yaw) / Math.max(dt, .004), -26, 26); h.py = yaw; h.w = damp(h.w || 0, w, 14, dt); const W = Math.abs(h.w), n = Math.max(1, Math.ceil(dt / .017)), d = dt / n;
    for (const t of h.tails) {
      const gx = clamp(vf * .15, -.5, 1) + Math.sin(time * 1.7 + t.s) * .04, gz = t.s * (.34 + Math.min(1, W * .055) + clamp(-vy * .1, -.25, .7)) - h.w * .012; for (let i = 0; i < n; i++) { t.vx += ((gx - t.x) * 95 - t.vx * 9) * d; t.x += t.vx * d; t.vz += ((gz - t.z) * 95 - t.vz * 9) * d; t.z += t.vz * d; }
      t.bx = damp(t.bx, t.x, 7, dt); t.bz = damp(t.bz, t.z, 7, dt); t.a.rotation.set(t.x - h.torso.rotation.x, 0, t.z); t.b.rotation.set((t.bx - t.x) * 1.6 + t.x * .25, 0, -t.s * .22 + (t.bz - t.z) * 1.6);
    }
    const s = h.skirt, f = 1 + Math.min(.4, W * .018) + (vy < -2 ? .08 : 0); s.scale.x = damp(s.scale.x, f, 12, dt); s.scale.z = damp(s.scale.z, f, 12, dt); s.scale.y = damp(s.scale.y, 1 - (f - 1) * .5, 12, dt); s.rotation.x = damp(s.rotation.x, clamp(vf * .028, -.12, .2), 9, dt); s.rotation.z = damp(s.rotation.z, -h.torso.rotation.z * 1.4, 12, dt);
  },
  /* 倒下：跪坐低头 */
  fall(P, dt) { const h = P.h; h.fallY = damp(h.fallY || 0, .2, 7, dt); this.set(h, { torso: [.45, 0, .05], head: [.5, 0, .1], armL: [-.35, 0, -.15], armR: [-.35, 0, .15], handL: [-.3, 0, 0], handR: [-.3, 0, 0], legL: [.05, 0, 0], legR: [.05, 0, 0], kneeL: [1.5, 0, 0], kneeR: [1.5, 0, 0] }, 7, dt); h.root.position.y = P.y - h.fallY; this.sway(h, dt, P.a, 0, 0, 0); },
  /* 弹射：展开双臂旋转滑翔 */
  soar(P, dt, t, time) { const h = P.h, e = t * t * (3 - 2 * t); this.set(h, { torso: [.2, 0, 0], head: [-.25, 0, 0], armL: [-.3, 0, -1.6], armR: [-.3, 0, 1.6], handL: [-.2, 0, -.2], handR: [-.2, 0, .2], legL: [.25, 0, 0], kneeL: [.2, 0, 0], legR: [.1, 0, 0], kneeR: [1.2, 0, 0] }, 14, dt); const yaw = P.a + e * TAU * 2; h.root.rotation.set(Math.sin(t * Math.PI) * .35, yaw, 0, 'YXZ'); this.sway(h, dt, yaw, 3, 0, time); }
};
