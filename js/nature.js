'use strict';
/* 生态：各地貌的植被、地标、流动液体、天气，以及可以互动的自然景物 */

/* ---- 新的植物、地标与生物模型 ---- */
Object.assign(MODELS, {
  palm: v => [cyl(.09, .13, .6, '#b98452', 0, .3, 0, { rz: .12 }), cyl(.08, .1, .6, '#a87446', -.1, .84, 0, { rz: .22 }), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047 + v; return soft(.72, .06, .24, .03, i % 2 ? '#4fb368' : '#6cc97a', -.17 + Math.cos(a) * .34, 1.14, Math.sin(a) * .34, { ry: -a, rz: -.32 }); }), ball(.09, '#7a4930', -.08, 1.04, .08), ball(.08, '#7a4930', -.26, 1.04, .02)],
  sakuratree: v => [cyl(.1, .16, .8, '#7a5148', 0, .4, 0, { rz: .08 }), box(.1, .5, .1, '#7a5148', .2, .86, 0, { rz: -.8 }), blob(.46, '#ffb0c8', -.02, 1.2, 0), blob(.34, '#ffc8d8', -.36, 1.08, .14), blob(.34, '#ff9dbb', .36, 1.2, .1), blob(.3, '#ffdbe6', 0, 1.6 + v * .1, 0)],
  bamboo: v => [[-.2, .1, 1.5], [.08, -.16, 1.9], [.22, .18, 1.3]].flatMap(([x, z, h], i) => [cyl(.055, .06, h, i % 2 ? '#7cc05a' : '#93d06c', x, h / 2, z, { seg: 8 }), torus(.06, .014, '#5c9a44', x, h * .35, z, { rx: 1.57 }), torus(.06, .014, '#5c9a44', x, h * .7, z, { rx: 1.57 }), soft(.42, .05, .13, .02, '#6cc05e', x + .14, h - .08, z, { rz: -.4, ry: v * 6 + i }), soft(.36, .05, .12, .02, '#86d070', x - .1, h - .25, z, { rz: .45, ry: v * 6 + i })]),
  mangrove: v => [...[0, 1, 2, 3].map(i => cyl(.04, .05, .7, '#6b5344', Math.cos(i * 1.57 + v) * .22, .28, Math.sin(i * 1.57 + v) * .22, { rz: Math.cos(i * 1.57 + v) * .6, rx: -Math.sin(i * 1.57 + v) * .6, seg: 6 })), cyl(.11, .14, .7, '#7a6050', 0, .8, 0), blob(.42, '#5f8a4a', 0, 1.35, 0), blob(.32, '#7aa558', -.32, 1.25, .1), blob(.3, '#4f7a44', .32, 1.4, -.06), box(.03, .4, .03, '#8fb06a', .3, 1, .2), box(.03, .5, .03, '#8fb06a', -.34, .95, .16)],
  coralrock: v => { const c = ['#ff7f9e', '#ff9d5c', '#c98bff', '#5fd8d0'][v * 4 | 0]; return [soft(.6, .22, .5, .1, '#f0dcae', 0, .1, 0), cyl(.06, .09, .6, c, 0, .4, 0), box(.09, .36, .09, c, .18, .52, 0, { rz: -.6 }), box(.09, .34, .09, c, -.17, .46, .04, { rz: .7 }), ball(.09, c, .3, .7, 0), ball(.09, c, -.3, .62, .04), ball(.1, c, 0, .74, 0), gem(.08, '#ffe07a', .22, .24, .22, { glow: .5 })]; },
  reed: v => [0, 1, 2, 3].flatMap(i => { const x = Math.cos(i * 1.7 + v) * .18, z = Math.sin(i * 1.7 + v) * .18, h = .6 + (i % 3) * .14; return [cyl(.018, .022, h, '#7fae55', x, h / 2, z, { seg: 5, rz: x * .5 }), cyl(.045, .045, .18, '#8d5636', x - x * h * .25, h + .04, z, { seg: 7 })]; }),
  lily: v => [cyl(.26, .26, .03, '#5fbf62', .08, .12, .05, { seg: 9 }), cyl(.18, .18, .03, '#7bd06a', -.24, .12, -.16, { seg: 9 }), ...(v > .5 ? [gem(.09, '#ffb0d0', .1, .2, .06), ball(.035, '#ffe28a', .1, .25, .06, { glow: .5 })] : [])],
  crust: v => [soft(.5, .1, .42, .05, '#4a3a40', .05, .1, 0, { ry: v * 6 }), soft(.24, .08, .2, .04, '#5a464c', -.3, .1, .2, { ry: v })],
  fern: () => [0, 1, 2, 3, 4].map(i => soft(.36, .04, .1, .02, i % 2 ? '#4aa85c' : '#66bb62', Math.cos(i * 1.256) * .17, .12, Math.sin(i * 1.256) * .17, { ry: -i * 1.256, rz: .5 })),
  petals: v => [0, 1, 2, 3, 4].map(i => box(.09, .015, .07, i % 2 ? '#ffc0d4' : '#ffdbe6', Math.cos(i * 1.3 + v) * .3, .02, Math.sin(i * 1.9) * .3, { ry: i })),
  shell: () => [part(new THREE.SphereGeometry(.12, 10, 6, 0, TAU, 0, 1.57), '#ffd9c8', 0, .01, 0), box(.02, .1, .16, '#ffb59c', 0, .06, 0), ball(.05, '#fff6ea', .22, .03, .12)],
  // 地标
  giantree: v => [cyl(.5, .95, 2.6, '#8d5636', 0, 1.3, 0, { seg: 9 }), ...[0, 1, 2, 3, 4].map(i => box(.3, .34, 1, '#7a4a30', Math.cos(i * 1.257) * .95, .14, Math.sin(i * 1.257) * .95, { ry: -i * 1.257 + 1.57, rx: .22 })), blob(1.3, '#2f7f4b', 0, 3.3, 0), blob(.95, '#3f9a55', -1.05, 3, .4), blob(.95, '#378c4f', 1.05, 3.2, .1), blob(.85, '#4aa85c', .1, 3, 1.05), blob(.9, '#55ad60', 0, 4.3 + v * .2, 0), box(.5, .62, .2, '#3c2519', 0, .5, .82, { r: .1 }), ball(.12, '#ffe28a', 0, .56, .9, { glow: 1.4 })],
  giantmush: v => [cyl(.34, .52, 2, '#f6e6d2', 0, 1, 0), part(new THREE.SphereGeometry(1.5, 22, 10, 0, TAU, 0, Math.PI / 2), v > .5 ? '#8a5fe0' : '#e0527e', 0, 1.8, 0, { sy: .75 }), cyl(1.5, 1.1, .16, '#ffe9d8', 0, 1.78, 0, { seg: 22 }), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(.17, '#fff4c9', Math.cos(i * .9) * 1.02, 2.5, Math.sin(i * .9) * 1.02, { glow: .8 })), ball(.2, '#fff4c9', 0, 2.92, 0, { glow: .8 }), cyl(.1, .13, .5, '#f6e6d2', .7, .25, .4), ball(.26, '#5fd0c0', .7, .52, .4, { sy: .6, glow: .7 })],
  crystalspire: () => [soft(1.7, .24, 1.5, .1, '#5a5a86', 0, .1, 0), gem(.7, '#8d7bff', 0, 1.6, 0, { sy: 2.5, glow: .55 }), gem(.42, '#5ee0e6', .62, .9, .2, { sy: 2.3, rz: -.3, glow: .6 }), gem(.4, '#e08bff', -.6, .85, .15, { sy: 2.2, rz: .34, glow: .6 }), gem(.3, '#9fb2ff', .1, .6, .62, { sy: 2, rx: .4, glow: .6 }), torus(1.05, .03, '#e6ccff', 0, 1.7, 0, { rx: 1.35, glow: 1.2 })],
  blackspire: () => [cyl(.1, .5, 2.4, '#3a3038', 0, 1.2, 0, { seg: 6 }), cyl(.06, .32, 1.5, '#4b3c44', .5, .75, .2, { seg: 6, rz: -.15 }), cyl(.05, .3, 1.1, '#332a31', -.45, .55, .1, { seg: 5, rz: .2 }), box(.08, 1.5, .1, '#ff6a2b', .02, .9, .33, { rz: .1, glow: 1.6 }), box(.06, .7, .1, '#ffb03e', .5, .6, .42, { rz: -.2, glow: 1.6 }), soft(1.5, .2, 1.3, .08, '#46373e', 0, .08, 0)],
  stonering: () => [...[0, 1, 2, 3, 4, 5].map(i => soft(.34, .9 + (i % 3) * .22, .24, .07, i % 2 ? '#a4abba' : '#b4bdcb', Math.cos(i * 1.047) * 1.05, .5, Math.sin(i * 1.047) * 1.05, { ry: -i * 1.047 })), box(1.2, .2, .28, '#b4bdcb', 0, 1.24, -.95), cyl(.42, .5, .16, '#99a3b5', 0, .08, 0), gem(.16, '#8ddf7c', 0, .5, 0, { glow: 1.1, sy: 1.5 })],
  ribs: () => [...[-.8, -.3, .2, .7].flatMap(z => [-1, 1].map(s => part(new THREE.TorusGeometry(.75, .07, 6, 12, 1.7), '#f5ecd8', 0, .05, z, { ry: s > 0 ? 0 : Math.PI }))), box(.14, .12, 2.1, '#eadfc6', 0, .82, 0), soft(.6, .5, .6, .15, '#f5ecd8', 0, .3, 1.35), ball(.1, '#4c3b34', -.15, .38, 1.62), ball(.1, '#4c3b34', .15, .38, 1.62)],
  obelisk: () => [box(1.1, .2, 1.1, '#d9a866', 0, .1, 0), box(.84, .2, .84, '#e8bd7c', 0, .28, 0), cyl(.24, .4, 2.2, '#f0cf92', 0, 1.45, 0, { seg: 4, ry: .785 }), cyl(0, .26, .34, '#ffc93d', 0, 2.72, 0, { seg: 4, ry: .785, glow: .5 }), ...[.9, 1.3, 1.7].map(y => box(.16, .08, .04, '#4fb3c8', 0, y, .28 - y * .035, { glow: .8 }))],
  torii: () => [cyl(.1, .12, 2, '#d9443f', -.7, 1, 0), cyl(.1, .12, 2, '#d9443f', .7, 1, 0), box(2.1, .18, .26, '#d9443f', 0, 2.04, 0), box(2.3, .1, .34, '#3a3140', 0, 2.18, 0), box(1.7, .12, .16, '#c03a36', 0, 1.62, 0), box(.24, .3, .08, '#ffc93d', 0, 1.83, .06), cyl(.16, .2, .16, '#8f93a3', -.7, .08, 0), cyl(.16, .2, .16, '#8f93a3', .7, .08, 0)],
  icearch: () => [soft(.6, 1.7, .6, .2, '#bfe8ff', -.85, .85, 0, { rz: -.12, glow: .12 }), soft(.6, 1.7, .6, .2, '#a6dcf8', .85, .85, 0, { rz: .12, glow: .12 }), soft(1.7, .5, .56, .2, '#dff5ff', 0, 1.85, 0, { glow: .12 }), ...[-.4, 0, .35].map((x, i) => cyl(.07, 0, .36 + i * .06, '#eafaff', x, 1.45, .06, { seg: 6 })), blob(.3, '#ffffff', -.9, .1, .4), blob(.26, '#ffffff', .95, .08, .36)],
  ruinwall: v => [box(1, .5 + v * .6, .34, '#a4a8b8', 0, .25 + v * .3, 0), box(.4, .26, .36, '#b4b8c6', -.28, .6 + v * .6, 0), box(.3, .2, .3, '#8f93a3', .34, .1, .3, { ry: v * 4 }), box(.24, .06, .36, '#7fae6a', .2, .52 + v * .6, 0)],
  // 地洞与可互动的景物
  cavemouth: () => [soft(1.9, 1.2, 1.1, .34, '#8d8496', 0, .5, -.35), soft(1.1, .8, .8, .26, '#a096a8', -.5, 1.05, -.4), soft(.8, .6, .7, .2, '#7d7486', .62, .9, -.35), part(new THREE.SphereGeometry(.52, 16, 10), '#120d18', 0, .42, .12, { sy: 1.1, sz: .5 }), torus(.54, .1, '#6d6476', 0, .42, .2, { sy: 1.1 }), box(.7, .06, .5, '#5a4a52', 0, .03, .5), cyl(.03, .04, .6, '#7b4a30', .72, .3, .46, { seg: 6 }), ball(.09, '#ffb03e', .72, .66, .46, { glow: 2 })],
  ropeup: () => [cyl(.5, .56, .1, '#8b8296', 0, .05, 0), cyl(.44, .44, .06, '#fff1c8', 0, .1, 0, { glow: 1 }), ...[-.17, .17].map(x => cyl(.025, .025, 3.2, '#d9b27a', x, 1.7, 0, { seg: 5 })), ...[.4, .8, 1.2, 1.6, 2, 2.4, 2.8].map(y => cyl(.03, .03, .36, '#a8683d', 0, y, 0, { rz: 1.57, seg: 6 }))],
  lookout: () => [soft(1, .3, 1, .1, '#a4abba', 0, .14, 0), soft(.7, .3, .7, .1, '#b9c0ce', 0, .4, 0), cyl(.035, .035, .6, '#7b4a30', 0, .84, 0), cyl(.08, .13, .56, '#f1b83f', 0, 1.18, .05, { rx: 1.3 }), cyl(.1, .1, .05, '#aef0ff', 0, 1.25, .33, { rx: 1.3, glow: .7 })],
  spring: () => [cyl(.62, .7, .22, '#b9c0ce', 0, .11, 0), cyl(.52, .52, .06, '#7be0ff', 0, .22, 0, { glow: .7 }), ...[0, 1, 2, 3, 4, 5].map(i => soft(.24, .2, .2, .07, i % 2 ? '#99a3b5' : '#aab2c0', Math.cos(i * 1.047) * .64, .22, Math.sin(i * 1.047) * .64)), ball(.09, '#dffbff', .1, .3, .05, { glow: 1 }), ball(.06, '#dffbff', -.16, .28, -.1, { glow: 1 })],
  shrine: () => [box(.8, .2, .8, '#8f93a3', 0, .1, 0), box(.56, .16, .56, '#a8adbb', 0, .28, 0), soft(.34, .7, .3, .1, '#b9c0ce', 0, .7, 0), gem(.17, '#ffd76a', 0, 1.26, 0, { glow: 1.3, sy: 1.4 }), torus(.27, .025, '#ffd76a', 0, 1.26, 0, { rx: 1.2, glow: 1 }), ball(.04, '#5b3fb0', 0, .8, .16, { glow: 1 })],
  fishspot: () => [torus(.26, .018, '#eafaff', 0, .13, 0, { rx: 1.57, glow: .6 }), torus(.14, .015, '#eafaff', 0, .14, 0, { rx: 1.57, glow: .6 }), cyl(0, .07, .16, '#ff8d5c', 0, .16, 0, { seg: 4, rx: .5 })],
  fish: () => [soft(.14, .16, .34, .07, '#ff9d5c', 0, 0, 0), box(.03, .2, .14, '#ffc08a', 0, 0, -.22), ball(.025, '#1b2233', .07, .03, .1), ball(.025, '#1b2233', -.07, .03, .1)],
  vent: () => [soft(.9, .2, .8, .09, '#8d8790', 0, .08, 0), soft(.6, .26, .56, .1, '#a39da6', 0, .18, 0), cyl(.17, .2, .1, '#3a3038', 0, .3, 0), cyl(.13, .13, .04, '#ffdf9a', 0, .35, 0, { glow: .8 })],
  skullsign: () => [cyl(.035, .045, .8, '#6b4a3a', 0, .4, 0, { seg: 6 }), ball(.16, '#f5ecd8', 0, .9, 0), box(.16, .1, .14, '#f5ecd8', 0, .78, .03), ball(.045, '#3a2030', -.06, .91, .13), ball(.045, '#3a2030', .06, .91, .13), box(.4, .05, .05, '#d9443f', 0, .62, .03, { rz: .3 })],
  bouncecap: () => [cyl(.13, .2, .24, '#f6e6d2', 0, .1, 0), part(new THREE.SphereGeometry(.5, 18, 8, 0, TAU, 0, 1.57), '#ff7fb0', 0, .16, 0, { sy: .5 }), cyl(.5, .42, .06, '#ffe9d8', 0, .16, 0), ball(.08, '#fff4c9', .2, .36, .16, { glow: .9 }), ball(.07, '#fff4c9', -.2, .36, .1, { glow: .9 }), ball(.07, '#fff4c9', .02, .38, -.22, { glow: .9 })],
  stalagmite: v => [cyl(0, .26, .9 + v * .4, '#8d8496', 0, .45 + v * .2, 0, { seg: 7 }), cyl(0, .17, .5, '#a096a8', .26, .25, .1, { seg: 6 }), cyl(0, .15, .4, '#7d7486', -.22, .2, .14, { seg: 6 })],
  web: () => [0, 1, 2].flatMap(i => [cyl(.008, .008, .9, '#eef2fa', 0, .4, 0, { rz: i * 1.047, seg: 4 })]).concat([torus(.16, .008, '#eef2fa', 0, .4, 0), torus(.3, .008, '#eef2fa', 0, .4, 0)]),
  // 新敌人
  frog: () => [soft(.7, .46, .66, .2, '#7fae4a', 0, .26, 0), soft(.6, .16, .5, .07, '#dfe8a8', 0, .14, .08), ball(.13, '#93c45a', -.2, .54, .14), ball(.13, '#93c45a', .2, .54, .14), ball(.07, '#1b2233', -.2, .57, .24), ball(.07, '#1b2233', .2, .57, .24), box(.4, .04, .04, '#4f7a34', 0, .3, .33), soft(.2, .14, .32, .06, '#6c9a3e', -.36, .08, .06), soft(.2, .14, .32, .06, '#6c9a3e', .36, .08, .06), ball(.05, '#a96ad8', .16, .5, -.18, { glow: .6 }), ball(.06, '#a96ad8', -.1, .5, -.2, { glow: .6 })],
  crab: () => [soft(.8, .36, .56, .16, '#ff7a5c', 0, .32, 0), soft(.6, .1, .4, .05, '#ff9d80', 0, .5, 0), cyl(.025, .025, .2, '#ff7a5c', -.14, .56, .18, { seg: 5 }), cyl(.025, .025, .2, '#ff7a5c', .14, .56, .18, { seg: 5 }), ball(.07, '#1b2233', -.14, .68, .19), ball(.07, '#1b2233', .14, .68, .19), soft(.3, .26, .3, .1, '#ff5f45', -.5, .36, .36), soft(.3, .26, .3, .1, '#ff5f45', .5, .36, .36), ...[-1, 1].flatMap(s => [-.16, .06, .26].map(z => box(.26, .06, .06, '#e0593f', s * .46, .14, z - .1, { rz: s * -.5 })))],
  lantern: () => [cyl(.26, .26, .5, '#ff6a5a', 0, .4, 0, { glow: .5 }), torus(.265, .025, '#ffd257', 0, .22, 0, { rx: 1.57 }), torus(.265, .025, '#ffd257', 0, .58, 0, { rx: 1.57 }), cyl(.12, .16, .08, '#3a3140', 0, .69, 0), cyl(.12, .1, .06, '#3a3140', 0, .12, 0), ball(.06, '#fff6d0', -.1, .44, .24, { glow: 2 }), ball(.06, '#fff6d0', .1, .44, .24, { glow: 2 }), box(.16, .05, .04, '#5a1a24', 0, .32, .26), box(.03, .24, .03, '#ffd257', 0, -.04, 0), blob(.09, '#ffb0c8', .24, .66, .06)],
  cavebat: () => [soft(.34, .32, .32, .13, '#5a4a72', 0, .3, 0), cyl(0, .08, .2, '#5a4a72', -.11, .52, 0, { seg: 4 }), cyl(0, .08, .2, '#5a4a72', .11, .52, 0, { seg: 4 }), soft(.56, .05, .34, .02, '#7a66a0', -.42, .36, -.03, { rz: -.3 }), soft(.56, .05, .34, .02, '#7a66a0', .42, .36, -.03, { rz: .3 }), ball(.05, '#ff5a7a', -.08, .34, .16, { glow: 2 }), ball(.05, '#ff5a7a', .08, .34, .16, { glow: 2 }), box(.04, .07, .03, '#fff', -.05, .2, .16), box(.04, .07, .03, '#fff', .05, .2, .16)],
  spider: () => [soft(.6, .46, .64, .22, '#4b3f5c', 0, .42, -.2), soft(.36, .3, .32, .13, '#5f5074', 0, .36, .26), box(.2, .03, .3, '#ff6a8a', 0, .66, -.2, { glow: .8 }), ...[-.1, .1].map(x => ball(.05, '#ff5a7a', x, .42, .42, { glow: 1.8 })), ...[-1, 1].flatMap(s => [-.3, -.1, .1, .28].flatMap((z, i) => [box(.36, .05, .05, '#3a3048', s * .4, .5, z, { rz: s * .5, ry: s * (i - 1.5) * -.3 }), box(.05, .44, .05, '#3a3048', s * .6, .26, z * 1.5, { rz: s * .25 })]))],
  skeleton: () => [soft(.42, .38, .36, .13, '#f5ecd8', 0, .94, 0), ball(.075, '#2a1c2c', -.1, .96, .17), ball(.075, '#2a1c2c', .1, .96, .17), box(.2, .06, .04, '#2a1c2c', 0, .81, .18), box(.08, .44, .08, '#eadfc6', 0, .56, 0), ...[.46, .58, .7].map(y => box(.34, .05, .2, '#f5ecd8', 0, y, 0)), box(.07, .4, .07, '#eadfc6', -.26, .54, .06, { rx: -.3 }), box(.07, .4, .07, '#eadfc6', .26, .54, .06, { rx: -.9 }), box(.07, .34, .07, '#eadfc6', -.1, .17, 0), box(.07, .34, .07, '#eadfc6', .1, .17, 0), box(.05, .5, .05, '#f5ecd8', .28, .72, .3, { rx: .5 }), soft(.46, .12, .4, .05, '#6a5a80', 0, 1.13, 0)],
  mimic: () => [box(.72, .4, .5, '#a9643a', 0, .2, 0), box(.76, .24, .54, '#c27a46', 0, .62, -.12, { rx: -.6 }), box(.1, .42, .54, '#f1b83f', -.22, .21, 0), box(.1, .42, .54, '#f1b83f', .22, .21, 0), box(.62, .06, .4, '#5a1a30', 0, .41, 0), ...[-.24, -.12, 0, .12, .24].map(x => cyl(0, .045, .13, '#fff', x, .46, .22, { seg: 4 })), soft(.2, .05, .4, .02, '#ff5a7a', .05, .42, .3, { rx: .4 }), ball(.09, '#fff', -.14, .72, .14), ball(.09, '#fff', .16, .74, .14), ball(.045, '#1b2233', -.13, .72, .22), ball(.045, '#1b2233', .17, .74, .22)]
});

Object.assign(PROPS, {
  palm: { hp: 3, r: .24, drop: ['wood', 2, 4] }, sakuratree: { hp: 3, r: .3, drop: ['wood', 2, 4] }, bamboo: { hp: 2, r: .3, drop: ['wood', 2, 3] }, mangrove: { hp: 3, r: .3, drop: ['wood', 2, 4] },
  coralrock: { hp: 3, r: .32, drop: ['sand', 2, 3] }, reed: { hp: 1, r: 0, drop: ['food', 1, 2] }, stalagmite: { hp: 3, r: .3, drop: ['stone', 2, 4] },
  giantree: { hp: 12, r: .95, drop: ['wood', 16, 24] }, giantmush: { hp: 9, r: .6, drop: ['spore', 9, 14] }, crystalspire: { hp: 14, r: .8, drop: ['crystal', 10, 15] }, blackspire: { hp: 13, r: .7, drop: ['ember', 8, 12] }
});
Object.assign(FOES, {
  frog: { name: '毒沼蛙', hp: 44, dmg: 11, spd: 2.6, r: .4, weak: { ice: 2, bolt: 2.2 }, res: { fire: .6 }, ai: 'hop' },
  crab: { name: '横行蟹', hp: 58, dmg: 13, spd: 1.8, r: .42, weak: { bolt: 2.4 }, res: { sword: .6, bow: .6 }, ai: 'charge' },
  lantern: { name: '落樱灯笼', hp: 36, dmg: 9, spd: 2.4, r: .3, fly: .7, weak: { wind: 2.6, ice: 2 }, res: { fire: 0 }, ai: 'strafe' },
  cavebat: { name: '倒挂蝠', hp: 22, dmg: 9, spd: 3.2, r: .3, fly: .8, weak: { bow: 2.2, holy: 2 }, res: {}, ai: 'dash' },
  spider: { name: '织影蛛', hp: 46, dmg: 13, spd: 3, r: .42, weak: { fire: 2.6 }, res: { sword: .8 }, ai: 'pounce' },
  skeleton: { name: '守夜骨兵', hp: 50, dmg: 12, spd: 1.6, r: .34, weak: { holy: 3, sword: 1.4 }, res: { bow: .3, ice: .5 }, ai: 'throw' },
  mimic: { name: '假宝箱', hp: 80, dmg: 18, spd: 2.8, r: .4, weak: { fire: 1.8, bolt: 1.6 }, res: { bow: .6 }, ai: 'hop', disguise: 'chest' }
});

/* ---- 地貌的生态表 ----
   shapes 轮廓；relief 高低；river/lake 液体种类；grove 成片的植被，open 零散的，shore 水边的，float 水面上的；mark 地标；pad 弹跳物；air 天气 */
Object.assign(BIOMES, {
  swamp: { name: '雾沼', top: ['#86a35a', '#789650'], alt: ['#6b7a48', '#62713f'], body: '#8a7050', sky: '#7d8a7c', props: [['mangrove', 7], ['reed', 5], ['mushbig', 2], ['rock', 1]], decor: ['fern', 'minimush', 'tuft'], foes: ['frog', 'frog', 'sporecap'], animals: ['pig'] },
  sakura: { name: '樱岚丘', top: ['#b5d97a', '#a7cd6c'], alt: ['#f3c6d2', '#edbac8'], body: '#c98a7a', sky: '#b39aa6', props: [['sakuratree', 8], ['bamboo', 5], ['rock', 2], ['bush', 1]], decor: ['petals', 'petals', 'flower', 'tuft'], foes: ['lantern', 'boar', 'lantern'], animals: ['sheep', 'chicken'] },
  coral: { name: '珊瑚环礁', top: ['#fbe6b4', '#f5dca4'], alt: ['#a8dba0', '#9cd094'], body: '#e6b98a', sky: '#8fb0bc', props: [['coralrock', 6], ['palm', 6], ['rock', 2]], decor: ['shell', 'shell', 'pebble', 'tuft'], foes: ['crab', 'crab', 'bee'], animals: ['chicken'] }
});
{
  const set = (k, alt, eco) => { const B = BIOMES[k]; if (alt) B.alt = alt; B.eco = eco; };
  set('home', ['#a6dc72', '#98d264'], { air: { c: ['#ffffff', '#fff2b0'], n: 16, vy: .12, s: .5 } });
  set('grass', ['#a9dd78', '#c6d977'], { shapes: ['blob', 'twin', 'star', 'crescent'], relief: 'hills', amp: 3, river: 'water', lake: ['water', .6], grove: ['tree', 'tree', 'bush'], open: ['wheat', 'wheat', 'rock', 'bush'], shore: ['reed'], float: ['lily'], mark: ['stonering'], air: { c: ['#ffffff', '#fff2b0', '#c8f0a0'], n: 26, vy: .15, s: .5 } });
  set('forest', ['#6fb95c', '#7a9a52'], { shapes: ['blob', 'fjord', 'crescent'], relief: 'hills', amp: 4, river: 'water', lake: ['water', .4], grove: ['bigtree', 'bigtree', 'tree'], dense: .5, open: ['bigtree', 'rock', 'bush'], shore: ['reed', 'fern'], float: ['lily'], mark: ['giantree', 'giantree'], air: { c: ['#8fca5a', '#d9b04a', '#b6e07a'], n: 34, vy: -.7, s: .8, sway: 1 } });
  set('desert', ['#eebd6c', '#e6b260'], { shapes: ['star', 'blob', 'crescent'], relief: 'dunes', lake: ['water', 1], pits: 'sand', grove: ['sandrock', 'cactusplant'], open: ['sandrock', 'cactusplant', 'rock'], shore: ['palm', 'palm', 'reed'], float: ['lily'], mark: ['obelisk', 'ribs'], air: { c: ['#f8d88a', '#e8c070'], n: 44, vy: -.05, s: .5, wind: 3 } });
  set('mushroom', ['#c49be0', '#7fc0b4'], { shapes: ['blob', 'twin', 'shards'], relief: 'hills', amp: 3, river: 'spore', lake: ['spore', .7], grove: ['mushbig'], open: ['mushbig', 'rock', 'bush'], shore: ['mushbig'], mark: ['giantmush', 'giantmush'], pad: 'bouncecap', air: { c: ['#9affd8', '#ffc0f0', '#fff4c9'], n: 50, vy: .35, s: .7, glow: 1 } });
  set('snow', ['#dcebf7', '#cfe0f0'], { shapes: ['blob', 'fjord', 'star'], relief: 'peaks', amp: 5, lake: ['ice', 1], spa: true, vents: 2, grove: ['pine', 'pine', 'icespike'], open: ['icespike', 'pine', 'rock'], mark: ['icearch'], air: { c: ['#ffffff', '#e8f6ff'], n: 80, vy: -1.4, s: .8, sway: .8 } });
  set('lava', ['#6d4a48', '#46393f'], { shapes: ['blob', 'shards', 'star'], relief: 'volcano', river: 'lava', lake: ['lava', .8], erupt: true, vents: 3, grove: ['emberrock', 'deadtree'], open: ['emberrock', 'rock', 'deadtree'], float: ['crust'], mark: ['blackspire', 'blackspire'], air: { c: ['#ff8d3a', '#ffcf6a', '#6a5a60'], n: 56, vy: 1.1, s: .6, glow: 1.4 } });
  set('crystal', ['#8a7fd0', '#5f8ab8'], { shapes: ['shards', 'star', 'shards'], relief: 'peaks', amp: 4, river: 'light', wells: 3, sky: 3, grove: ['crystal'], open: ['crystal', 'rock'], mark: ['crystalspire', 'crystalspire'], air: { c: ['#c8b8ff', '#9ff0f4', '#ffffff'], n: 44, vy: .2, s: .7, glow: 1.4 } });
  set('ruins', ['#b7ab98', '#8fa184'], { shapes: ['blob'], relief: 'flat', walls: true, grove: ['pillar', 'deadtree'], open: ['pillar', 'rock'], mark: [], air: { c: ['#d8d4cc', '#a8a49c'], n: 24, vy: -.15, s: .5 } });
  set('swamp', null, { shapes: ['blob', 'twin', 'fjord'], relief: 'flat', river: 'mud', lake: ['mud', 1], lakes: 3, grove: ['mangrove', 'mangrove', 'mushbig'], open: ['reed', 'mangrove', 'rock'], shore: ['reed', 'mangrove'], float: ['lily', 'lily'], mark: ['giantree'], air: { c: ['#d8ff9a', '#b8e07a'], n: 40, vy: .08, s: .6, glow: 1.6 } });
  set('sakura', null, { shapes: ['blob', 'crescent', 'twin'], relief: 'terrace', river: 'water', lake: ['water', .5], spa: true, grove: ['sakuratree', 'sakuratree', 'bamboo'], open: ['sakuratree', 'rock', 'bush'], shore: ['bamboo'], float: ['lily'], mark: ['torii', 'torii'], air: { c: ['#ffb0c8', '#ffdbe6', '#ff9dbb'], n: 70, vy: -.6, s: .8, sway: 1.4 } });
  set('coral', null, { shapes: ['atoll'], relief: 'flat', lake: ['water', 0], grove: ['palm', 'coralrock'], open: ['coralrock', 'palm', 'rock'], shore: ['palm', 'coralrock'], float: ['lily'], mark: [], air: { c: ['#ffffff', '#c8f4ff'], n: 26, vy: .5, s: .6 } });
}
/* 离家越远，越危险的地貌越常见 */
biomeTable = function (ring) {
  if (ring <= 1) return [['grass', 4], ['forest', 4], ['sakura', 3], ['coral', 2]];
  if (ring === 2) return [['grass', 1], ['forest', 2], ['desert', 4], ['mushroom', 4], ['swamp', 3], ['sakura', 2], ['coral', 3], ['lava', 2]];
  if (ring === 3) return [['desert', 2], ['mushroom', 2], ['snow', 5], ['swamp', 2], ['coral', 1], ['sakura', 1], ['lava', 3], ['ruins', 1.4]];
  if (ring === 4) return [['snow', 3], ['lava', 5], ['desert', 1], ['mushroom', 1], ['swamp', 1], ['crystal', 1.5], ['ruins', 1.4]];
  return [['lava', 3], ['crystal', 5], ['snow', 1.5], ['mushroom', 1], ['desert', 1], ['swamp', 1], ['ruins', 1.6]];
};

/* ---- 流动液体：花纹按世界坐标计算，所以相邻方块连成一整片；侧面自动成为瀑布 ---- */
const LIQ_T = { value: 0 };
const wakes = { value: Array.from({length:6}, () => new THREE.Vector4(0,0,-10,0)) };
let wakeIndex = 0;
function wade(P, t, dt) {
  const contact = !G.inside && t && (t.liq === 'water' || t.liq === 'spa') && P.y <= t.y + .1;
  // 游泳：身体伏在水面上，下沉量减小到让水线没过腰腹
  P.swim = damp(P.swim || 0, contact ? 1 : 0, 9, dt);
  P.immersion = damp(P.immersion || 0, contact ? .15 : 0, 16, dt);
  if (!contact) { P.inWater = false; return; }
  const speed = Math.hypot(P.vx,P.vz), entry = !P.inWater;
  P.inWater = true;
  P.splashTimer = (P.splashTimer || 0) - dt;
  if (!entry && P.splashTimer > 0) return;
  const moving = speed > .45, power = entry ? 1 : moving ? Math.min(.9,.4+speed*.1) : .24;
  P.splashTimer = moving ? Math.max(.12,.3-speed*.035) : .72;
  const x = P.x - P.vx*.045, z = P.z - P.vz*.045;
  wakes.value[wakeIndex++ % 6].set(x,z,LIQ_T.value,power);
  if (moving || entry) Sound.noise(entry ? .24 : .12, power*.14, 1600 + rnd()*1100);
  const n = entry ? 16 : moving ? Math.ceil(8*power) : 2;
  for (let i=0; i<n && Bits.list.length<Bits.max; i++) {
    const a = rnd()*TAU, u = Math.sin(a), v = Math.cos(a), push = power*(.6+rnd());
    Bits.list.push({x:x+u*.22,y:t.y+.14,z:z+v*.22,
      vx:u*push+(t.fx||0)*.6-P.vx*.12, vz:v*push+(t.fz||0)*.6-P.vz*.12,
      vy:power*(1.4+rnd()*2),life:.12+power*.22,s:.35+rnd()*.5,c:rnd()<.5?'#eaffff':'#93dcff'});
  }
}
const LIQ = {
  water: { a: '#3fa9e8', b: '#a6ecff', g: .1, sp: .9, slow: .78, bed: '#4c9ccf' }, lava: { a: '#ff5a14', b: '#ffd34a', d: '#4a2424', g: 1.25, sp: .55, slow: .6, bed: '#ff6a2b' },
  mud: { a: '#5b4c34', b: '#8f9a4e', g: .04, sp: .25, slow: .55, bed: '#54472f' }, spore: { a: '#7a5fd0', b: '#8ff5e0', g: .45, sp: .5, slow: .8, bed: '#7a66c4' },
  light: { a: '#37b8dc', b: '#f0ffff', g: .8, sp: 2.4, slow: 1.65, bed: '#5fd0e8' }, spa: { a: '#7fdcd8', b: '#f4fffe', g: .25, sp: .3, slow: .8, bed: '#8fdcd4' }
};
const LIQ_GEO = new THREE.BoxGeometry(1, 1, 1);
function liqMat(k) {
  const L = LIQ[k]; if (L.mat) return L.mat; const m = L.mat = new THREE.MeshStandardMaterial({ roughness: k === 'lava' ? .7 : .22 }), C = c => { const q = new THREE.Color(c); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; };
  m.onBeforeCompile = s => {
    s.uniforms.uT = LIQ_T;
    s.uniforms.uWake = wakes;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFlow;varying vec3 vW;varying vec3 vF;varying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vF=aFlow;vUp=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uWake[6];uniform float uT;varying vec3 vW;varying vec3 vF;varying float vUp;
float lh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}
float lf=0.;`).replace('#include <color_fragment>', `
bool top=abs(vUp)>.5;vec2 q=mod(vW.xz,1000.);vec2 fl=vF.xy;
vec2 p=top?vec2(dot(q,vec2(-fl.y,fl.x))*1.5,dot(q,fl)*.75-uT*${L.sp.toFixed(2)}):vec2((q.x+q.y)*2.2,vW.y*.9+uT*${(L.sp * 1.3 + .8).toFixed(2)});
p+=vec2(ln(p*.7+uT*.12),ln(p*.7+7.))*.9;
float n=ln(p)*.62+ln(p*2.3+3.)*.38;
${k==='water'||k==='spa'?'':'n=floor(n*7.)/7.;'}
if(vF.z>-90.&&!top&&n+.25>(vW.y-vF.z)*.8)discard;
${k === 'lava' ? `float cr=smoothstep(.5,.6,n);diffuseColor.rgb=mix(mix(${C(L.a)},${C(L.b)},smoothstep(.45,.2,n)),${C(L.d)},cr*(top?.9:.45));lf=1.-cr*.92;` : `float fo=smoothstep(${top_()},n);diffuseColor.rgb=mix(${C(L.a)},${C(L.b)},fo*(top?.75:1.));lf=.35+fo*.65;`}
${k==='water'||k==='spa' ? `
if(top){
  float wave=sin(p.y*11.+n*9.)*.5+.5;
  float glint=pow(wave,9.)*smoothstep(.34,.76,n);
  float foam=0.;
  for(int i=0;i<6;i++){
    vec4 w=uWake[i];float age=uT-w.z;
    if(age>=0.&&age<1.2){
      vec2 delta=vW.xz-w.xy-fl*age*.52;
      float d=length(delta)-.22-age*1.4;
      foam+=w.w*(1.-age/1.2)*(1.-smoothstep(.015,.105,abs(d+.045*sin(n*19.))));
    }
  }
  diffuseColor.rgb=mix(diffuseColor.rgb*(.78+.28*n),vec3(.84,.98,1.),clamp(glint*.48+foam,0.,1.));
}else diffuseColor.rgb+=vec3(.23,.29,.32)*smoothstep(.53,.79,n);
` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lf*${L.g.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'liq' + k; return m;
}
function top_() { return '.58,.64'; }
/* 每座岛按液体种类各有一个实例网格，方块展开时逐格出现 */
class LiqLayer {
  constructor(ch, k) {
    let n = 0; for (const t of ch.list) if (t.liq === k) n += 1 + (t.falls ? t.falls.length : 0); const g = LIQ_GEO.clone(); this.flow = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aFlow', this.flow);
    this.m = new THREE.InstancedMesh(g, liqMat(k), n); this.m.count = 0; this.m.frustumCulled = false; this.m.receiveShadow = true; ch.group.add(this.m); this.n = 0;
  }
  show(t) { t.ls = this.n; this.n += 1 + (t.falls ? t.falls.length : 0); this.m.count = this.n; for (let i = t.ls; i < this.n; i++) { const f = i > t.ls ? t.falls[i - t.ls - 1] : null; this.flow.setXYZ(i, t.fx ?? .5, t.fz ?? .86, f && f[3] ? t.y - f[2] : -99); } this.flow.needsUpdate = true; }
  write(t, s, y) {
    _m.makeScale(s, .2 * s, s).setPosition(t.x, y + .02, t.z); this.m.setMatrixAt(t.ls, _m);
    if (t.falls) t.falls.forEach(([dx, dz, len], i) => { const L = len * s; _m.makeScale(dx ? .14 : s, L, dz ? .14 : s).setPosition(t.x + dx * .46, y + .11 - L / 2, t.z + dz * .46); this.m.setMatrixAt(t.ls + 1 + i, _m); });
    this.m.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.m.geometry.dispose(); this.m.dispose(); }
}

/* ---- 天气：花瓣、落叶、雪、火星、孢子、萤火…… 始终环绕在镜头附近 ---- */
const Air = {
  n: 90, L: [], k: '', a: 0,
  init(scene) {
    this.mat = new THREE.MeshStandardMaterial({ roughness: .7 }); this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .025, .07), this.mat, this.n); this.m.frustumCulled = false; for (let i = 0; i < this.n; i++) { this.L.push({ x: rnd() * 26, y: rnd() * 8, z: rnd() * 26, r: rnd() * 6, c: rnd() }); this.m.setColorAt(i, new THREE.Color('#fff')); } this.m.count = 0; scene.add(this.m);
  },
  update(dt, time, biome) {
    const E = !G.playing || G.inside ? null : (BIOMES[biome] || BIOMES.home).eco.air; this.m.visible = !!E; if (!E) return; const key = biome + G.space;
    if (key !== this.k) { this.k = key; this.L.forEach((p, i) => this.m.setColorAt(i, _c.set(E.c[p.c * E.c.length | 0]))); this.m.instanceColor.needsUpdate = true; this.a = 0; }
    this.a = Math.min(1, this.a + dt * .7); this.mat.emissive.set(E.glow ? E.c[0] : '#000'); this.mat.emissiveIntensity = (E.glow || 0) * .7; const W = 26, H = 8, wrap = (v, c, w) => v - Math.floor((v - c) / w + .5) * w, n = Math.min(this.n, E.n); this.m.count = n;
    for (let i = 0; i < n; i++) {
      const p = this.L[i], w = time * (1 + p.c) + p.r; p.y += E.vy * (.6 + p.c * .8) * dt; p.x += ((E.wind || .25) + Math.sin(w) * (E.sway || .3)) * dt; p.z += Math.cos(w * .8) * (E.sway || .3) * dt;
      p.x = wrap(p.x, Cam.x, W); p.z = wrap(p.z, Cam.z, W); p.y = wrap(p.y, Cam.y + 2.5, H); const s = E.s * (.7 + p.c * .8) * this.a * Math.min(1, (H / 2 - Math.abs(p.y - Cam.y - 2.5)) * 1.5);
      _e.set(w * 1.3, w, w * .7); _q.setFromEuler(_e); _m.compose(_pv.set(p.x, p.y, p.z), _q, _sv.set(s, s * (E.glow ? 3 : 1), s)); this.m.setMatrixAt(i, _m);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
};
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _pv = new THREE.Vector3(), _sv = new THREE.Vector3();

/* ---- 会主动影响玩家的环境：火山喷发、喷气口、跃出水面的鱼 ---- */
const Wilds = {
  t: 1, ft: 3,
  update(dt, time) {
    if (G.inside) return; const P = G.player, W = G.world, near = R => { for (let k = 0; k < 14; k++) { const t = W.tileAt(P.x + (rnd() * 2 - 1) * R, P.z + (rnd() * 2 - 1) * R); if (t && t.shown && t.liq) return t; } return null; };
    const here = W.tileAt(P.x, P.z), ch = here && here.ch, eco = ch && ch.B && ch.B.eco;
    if ((this.ft -= dt) < 0) { this.ft = .5 + rnd() * 1.2; const t = near(8); if (t) {
      const y = t.y + .1; if (t.liq === 'lava') burst(t.x, y, t.z, 5, rnd() < .5 ? '#ffb03e' : '#ff6a2b', 2.4); else if (t.liq === 'spa') for (let i = 0; i < 4; i++) Bits.list.push({ x: t.x + rnd() - .5, y, z: t.z + rnd() - .5, vx: 0, vz: 0, vy: 4.4, life: .8, s: 1.2, c: '#ffffff' }); else if (t.liq === 'light') burst(t.x, y, t.z, 4, '#dffbff', 2);
      else if (t.liq === 'water' && rnd() < .5) { const m = meshOf(geo('fish')), a = rnd() * TAU; G.scene.add(m); burst(t.x, y, t.z, 5, '#dff6ff', 2); G.fx.push({ m, life: .7, max: .7, up(f) { const k = 1 - f.life / f.max; m.position.set(t.x + Math.sin(a) * (k - .5) * .8, y + Math.sin(k * Math.PI) * .8, t.z + Math.cos(a) * (k - .5) * .8); m.rotation.set((k - .5) * 2.6, a, 0, 'YXZ'); }, done: () => burst(t.x + Math.sin(a) * .4, y, t.z + Math.cos(a) * .4, 5, '#dff6ff', 2) }); }
      else if (t.liq === 'mud' || t.liq === 'spore') burst(t.x, y, t.z, 3, t.liq === 'mud' ? '#a4a862' : '#9affd8', 1.4);
    } }
    if (!eco || P.dead || P.fly) return; const ring = ch.ring || 1;
    if (eco.erupt && (this.t -= dt) < 0) { this.t = 2.6 + rnd() * 3; const t = near(10); if (t && t.liq === 'lava') { const aim = rnd() < .45, x = P.x + (rnd() - .5) * (aim ? 2 : 9), z = P.z + (rnd() - .5) * (aim ? 2 : 9), g = W.tileAt(x, z); if (g && g.shown) { burst(t.x, t.y + .3, t.z, 14, '#ffb03e', 5); Sound.play('fire'); lob(t, x, z, '#ff7a2e', { r: 1.05, delay: 1.2, dmg: 8 + ring * 3, boom: q => { Sound.play('boom'); burst(x, q.y, z, 14, '#ff8d3a', 4); } }); } } }
    if (ch.vents) for (const v of ch.vents) { // 喷气口：先冒小泡，再喷发把人掀上天
      if (!v.t.shown || Math.hypot(v.x - P.x, v.z - P.z) > 12) continue; const k = (time + v.x * .7) % 6; if (k > 4.6 && rnd() < .3) burst(v.x, v.t.y + .4, v.z, 1, '#ffffff', 1.5); const on = k < .7; if (on) burst(v.x, v.t.y + .4, v.z, 3, ch.biome === 'lava' ? '#ffb03e' : '#ffffff', 5);
      if (on && !v.on) Sound.play('swing'); v.on = on; if (on && Math.hypot(v.x - P.x, v.z - P.z) < 1.1 && !P.fly && here && !here.liq) { P.inv = Math.max(P.inv, .9); Sound.play('jump'); let q = here; for (let d = 6; d > 1; d -= .5) { const u = W.tileAt(P.x + Math.sin(P.a) * d, P.z + Math.cos(P.a) * d); if (u && !u.liq && W.free(u.x, u.z, u.y, P.r)) { q = u; break; } } P.fly = { x0: P.x, z0: P.z, y0: P.y, x1: q.x, z1: q.z, y1: q.y, t: 0, dur: 1.1, h: 4.5, to: q, land: () => { P.cx = null; W.reveal(P.x, P.z, 3); Sound.play('chop'); burst(P.x, P.y, P.z, 10, '#ffffff', 3); } }; }
    }
  }
};

/* 祈愿石的祝福，持续到第二天 */
const BLESS = { power: '今天攻击力提高三成', speed: '今天脚步轻快两成', regen: '今天随时缓慢回血', gather: '今天采集多得五成' };
const bless = k => G.bless && G.bless.k === k && G.day <= G.bless.day;
/* 自然景物的互动。使用记录存在所在岛的存档里 */
function poiAction(p) {
  const s = G.world.sv(p.ch), U = s.poi || {}, used = U[p.idx], P = G.player, mark = () => { (s.poi = s.poi || {})[p.idx] = G.day; };
  switch (p.poi) {
    case 'spring': return used === G.day ? null : { text: '喝一口泉水', run: () => { mark(); P.hp = P.maxHp; Sound.play('heal'); burst(P.x, P.y + 1, P.z, 24, '#7be0ff', 3); toast('生命全部恢复'); } };
    case 'shrine': return used === G.day ? null : { text: '在祈愿石前许愿', run: () => { mark(); const k = rnd.pick(Object.keys(BLESS)); G.bless = { k, day: G.day }; Sound.play('level'); burst(P.x, P.y + 1, P.z, 30, '#ffd76a', 4); banner('祈愿有了回应'); toast(BLESS[k]); } };
    case 'lookout': return used ? null : { text: '登高望远', run: () => { mark(); Sound.play('chest'); const W = G.world; for (const t of p.ch.list) if (!t.shown && !t.absent) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < 11) W.growing.push([d * .09, p.ch, t]); } toast('周围的地形看清楚了'); } };
    case 'fish': return used === G.day ? null : { text: '抛竿钓鱼', run: () => { mark(); Sound.play('bow'); G.hold = 1.6; P.a = Math.atan2(p.x - P.x, p.z - P.z); if (p.mesh) { const m = p.mesh; G.fx.push({ m: null, life: 1.6, max: 1.6, up(f) { m.position.y = p.t.y + Math.sin(f.life * 22) * .06; } }); } G.later.push([1.6, () => { Sound.play('pick'); burst(p.x, p.t.y + .2, p.z, 14, '#dff6ff', 3.4); const r = rnd(); if (r < .12) dropPick('shard', P.x, P.z); else dropPick('meal', P.x, P.z, r < .4 ? 2 : 1); }]); } };
  }
  return null;
}
