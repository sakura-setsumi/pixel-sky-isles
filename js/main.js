'use strict';
/* 渲染、镜头、输入、存档、主循环 */
const SAVE_KEY = 'pixel-sky-isles-v2', OLD_KEY = 'pixel-sky-isles-v1';
const Gfx = { reflect: true, scale: 1, ms: 16, n: 0 };
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor(0, 0);
const scene = G.scene = new THREE.Scene();
const Cam = { c: new THREE.PerspectiveCamera(34, 1, .5, 160), yaw: 0, goal: 0, pitch: .84, dist: 16, x: 0, y: 0, z: 0, snap: true, zoom: 0, tween: null, door: { x: 0, y: 0, z: 0 } };
scene.add(Cam.c);
const hemi = new THREE.HemisphereLight('#ffffff', '#b9a892', 1.7), sun = new THREE.DirectionalLight('#fff3df', 2.6), lamp = new THREE.PointLight('#ffcf8a', 0, 9, 1.4);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); scene.add(hemi, sun, sun.target, lamp); Bits.init(scene); Air.init(scene); Lights.init(scene);

/* ---- 图标 ---- */
function iconMaker() {
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 60), l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(2, 4, 3); s.add(l, new THREE.HemisphereLight('#fff', '#c9b8a4', 2));
  return (g, own) => {
    if (!UI.dirty) { UI.dirty = true; renderer.setPixelRatio(1); renderer.setSize(112, 112, false); } const glow = GLOW.value; GLOW.value = 1;
    if (g.isObject3D) { s.add(g); g.updateMatrixWorld(true); cam.position.set(1.3, 1.5, 3.8); cam.lookAt(0, .72, 0); renderer.render(s, cam); s.remove(g); GLOW.value = glow; return renderer.domElement.toDataURL(); }
    const m = new THREE.Mesh(g, TOY); s.add(m); g.computeBoundingSphere(); const b = g.boundingSphere, d = b.radius / Math.sin(.2269) * .93; cam.position.set(b.center.x + d * .5, b.center.y + d * .42, b.center.z + d * .757); cam.lookAt(b.center); renderer.render(s, cam); const u = renderer.domElement.toDataURL(); s.remove(m); if (own) g.dispose(); GLOW.value = glow; return u; };
}

/* ---- 云海下的镜面 ---- */
const FLOOR_Y = -7.5, mirror = { rt: new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 }), cam: new THREE.PerspectiveCamera(), mat4: new THREE.Matrix4() };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: { value: mirror.rt.texture }, m: { value: mirror.mat4 }, px: { value: new THREE.Vector2(.002, .002) } },
  vertexShader: 'uniform mat4 m;varying vec4 q;void main(){vec4 w=modelMatrix*vec4(position,1.);q=m*w;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform sampler2D t;uniform vec2 px;varying vec4 q;void main(){vec2 u=q.xy/q.w;vec4 c=vec4(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,u+vec2(float(i),float(j))*px);c/=9.;gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a*.34);\n#include <colorspace_fragment>\n}'
})); floor.position.y = FLOOR_Y; floor.renderOrder = -1; scene.add(floor);
function renderMirror() {
  floor.visible = Gfx.reflect && !G.inside && !G.space; if (!floor.visible) return; const c = Cam.c, m = mirror.cam, t = _v.set(0, 0, -1).applyQuaternion(c.quaternion).add(c.position);
  m.position.set(c.position.x, 2 * FLOOR_Y - c.position.y, c.position.z); m.up.set(0, 1, 0); m.lookAt(t.x, 2 * FLOOR_Y - t.y, t.z); m.updateMatrixWorld(); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse);
  mirror.mat4.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  floor.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(mirror.rt); renderer.clear(); renderer.render(scene, m); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; floor.visible = true;
}
const clouds = []; for (let i = 0; i < 13; i++) { const m = meshOf(geo('cloud', rnd()), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .9, transparent: true, opacity: .96 }), false); m.scale.setScalar(.7 + rnd() * .8); m.rotation.y = rnd() * 6; m.userData = { x: (rnd() - .5) * 44, z: (rnd() - .5) * 44, y: -4.6 + rnd() * 2, v: .15 + rnd() * .25 }; clouds.push(m); scene.add(m); }

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * Gfx.scale); renderer.setSize(w, h, false); Cam.c.aspect = w / h; Cam.c.updateProjectionMatrix(); const k = Math.min(1, 480 / w); mirror.rt.setSize(w * k | 0, h * k | 0); floor.material.uniforms.px.value.set(1.6 / (w * k), 1.6 / (h * k)); UI.syncMiniSize(); if (UI.cur === 'map') UI.bigT = 0; }

/* ---- 标题画面：一组展开好的空岛 ---- */
let demo = null;
function makeDemo() {
  const biomes = { '0,0': 'home', '1,0': 'desert', '1,-1': 'ruins', '0,-1': 'forest', '-1,0': 'snow', '-1,-1': 'mushroom', '0,1': 'grass' };
  const w = new World(scene, 5, { demo: true, spacing: 10, biomes }); demo = { w, extra: new THREE.Group() }; scene.add(demo.extra);
  for (const k in LIQ) { const g = LIQ_GEO.clone(); g.setAttribute('aFlow', new THREE.InstancedBufferAttribute(new Float32Array(3), 3)); const m = new THREE.InstancedMesh(g, liqMat(k), 1); m.setMatrixAt(0, _m.makeScale(.001, .001, .001)); m.frustumCulled = false; m.receiveShadow = true; demo.extra.add(m); } // 提前备好液体材质，进游戏后第一次见到时不卡
  const has = (i, j) => biomes[i + ',' + j]; for (const k in biomes) w.island(...k.split(',').map(Number));
  for (const k in biomes) { const [i, j] = k.split(',').map(Number); if (has(i + 1, j)) w.edge(i, j, 0); if (has(i, j + 1)) w.edge(i, j, 1); }
  for (const c of w.chunks()) for (const t of c.list) c.show(t, true);
  const put = (g, x, z, s = 1, r = 0) => { const t = w.tileAt(x, z), m = meshOf(g); m.position.set(x, t ? t.y : 0, z); m.scale.setScalar(s); m.rotation.y = r; demo.extra.add(m); return m; };
  const R = w.island(1, -1), H = w.island(0, 0); put(hutGeo('castle').geo, R.cx, R.cz, 1, .5); put(geo('cannon'), R.cx - .4, R.cz + 2.6, 1, .5); put(shelterGeo('g3', 2).geo, H.cx, H.cz - .6, 1);
  demo.heroes = {}; for (const [k, id, x, z, rx] of [['m', 'b6', 1.5, 2.6, 1.2], ['f', 'g3', 2.6, 1.9, .6]]) { const h = demo.heroes[k] = makeHero({ hat: id, coat: id, acc: id }, k), m = meshOf(wpnGeo(id + '@' + id), h.mat); m.position.set(0, -.13, .05); m.rotation.x = rx; h.handR.add(m); h.root.position.set(H.cx + x, w.tileAt(H.cx + x, H.cz + z)?.y || 0, H.cz + z); h.root.rotation.y = .6; h.y0 = h.root.position.y; h.root.scale.setScalar(1.3); demo.extra.add(h.root); }
  demo.foes = [['slime', 1, 0, 1, 1], ['scorpion', 1, 0, -1, 0], ['boomshroom', -1, -1, 0, 1], ['snowman', -1, 0, 0, 1], ['ent', 0, -1, 0, 1], ['pig', 0, 1, 0, 0], ['sheep', 0, 1, 1, -1]].map(([k, i, j, a, b]) => { const I = w.island(i, j); return put(geo(k), I.cx + a, I.cz + b, 1, .6); });
}
function killDemo() { if (!demo) return; demo.w.dispose(); scene.remove(demo.extra); demo = null; }

/* ---- 创建世界时选主角 ---- */
let PICK = 'm';
function showPick(k) { PICK = k; document.querySelectorAll('#pick button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
document.querySelectorAll('#pick button').forEach(b => { b.onclick = () => { Sound.init(); Sound.play('ui'); showPick(b.dataset.k); b.blur(); }; });

/* ---- 存档 ---- */
function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) return s; const o = JSON.parse(localStorage.getItem(OLD_KEY)); if (!o) return null;
    // 旧版存档：等级直接换算成同级的庇护所，图纸换算成相近等级的新图纸
    const d = o.shelter || {}, lv = clamp(d.lv || 1, 1, 20), any = l => rnd.pick(['b', 'm', 'g']) + clamp(l, 1, 20); o.shelter = { id: 'b' + lv, q: d.q || 0, best: lv, hp: null, broken: !!d.broken, animals: d.animals || [], prints: (d.prints || []).map(p => ({ id: any(lv + rnd.int(-1, 2)), q: p.q || 0 })) }; return o;
  } catch (e) { return null; }
}
function save() {
  if (!G.playing || G.player.dead) return; const P = G.player; let { x, z } = P; if (P.fly) { x = P.fly.to.x; z = P.fly.to.z; } if (G.inside) { const b = Room.back; x = b.x; z = b.z; } else if (G.space) { x = Cave.back.x; z = Cave.back.z; }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ seed: G.world.seed, shuffled: G.world.o.shuffled, day: G.day, time: G.time, inv: G.inv, notes: G.notes, kills: G.kills, raidDone: G.raidDone, bless: G.bless, wv: 4, sex: SEX, ...Gear.dump(), tools: G.tools, sSeen: G.shelter.seen, shelter: G.shelter.d, player: { x, z, hp: P.hp }, world: G.world.dump() })); } catch (e) { /* 浏览器禁用了存储 */ }
}
function start(s) {
  Sound.init(); killDemo(); s = s || {}; SEX = (s.world ? s.sex : PICK) || 'm'; // 主角在创建世界时定下，读档只认存档里的
  // 连接方式换了新的一套：旧存档里的岛都保留，桥重新铺
  if (s.world && !(s.wv >= 2)) for (const k in s.world) if (/[es]$/.test(k)) s.world[k] = s.world[k].fixed ? { fixed: 1 } : {};
  // 地形重做：去过的岛和修好的路都记得，岛上的方块、宝箱和怪物是新的
  if (s.world && !(s.wv >= 3)) { for (const k in s.world) { const o = s.world[k]; s.world[k] = /[es]$/.test(k) ? (o.fixed ? { fixed: 1 } : {}) : k === '0,0' ? { seen: 1, open: o.open || [] } : o.seen ? { seen: 1 } : {}; } if (s.player) { s.player.x = 0; s.player.z = 99; } G.later.push([2, () => toast('空岛的地形焕然一新，你的庇护所和物资都在')]); }
  // 主岛扩大：岛上的方块和通向它的桥重新铺，房子、动物和物资不变
  const wider = s.world && !(s.wv >= 4); if (wider) { const h = s.world['0,0']; if (h) s.world['0,0'] = { seen: 1, open: h.open || [] }; for (const k of ['0,0e', '0,0s', '-1,0e', '0,-1s']) if (s.world[k]) s.world[k] = s.world[k].fixed ? { fixed: 1 } : {}; G.later.push([2, () => toast('主岛变大了，按 C 可以随时做工具和食物')]); }
  G.tools = s.tools || {}; const W = G.world = new World(scene, s.seed ?? (1 + Math.floor(Math.random() * 2147483646)), { saved: s.world, shuffled: s.seed == null || !!s.shuffled });
  Object.assign(G, { day: s.day || 1, time: s.time ?? .06, inv: s.inv || {}, notes: s.notes || {}, kills: s.kills || {}, bless: s.bless || null, raidDone: s.raidDone || 0 });
  W.activate(0, 0); const keys = Object.keys(W.saved); for (const k of keys) { const m = /^(-?\d+),(-?\d+)([es]?)$/.exec(k); if (!m) continue; if (m[3]) W.edge(+m[1], +m[2], m[3] === 's' ? 1 : 0); else { const i = W.island(+m[1], +m[2]); i.seen = !!W.saved[k].seen; } }
  G.shelter = new Shelter(s.shelter); G.shelter.seen = !!s.sSeen; if (wider) G.shelter.lightHome(true); Gear.load(s); G.player = new Player(s.player); Gear.refresh();
  { const P = G.player; if (!W.tileAt(P.x, P.z) || G.shelter.covers(P.x, P.z, P.r)) { P.x = G.shelter.front.x; P.z = G.shelter.front.z; P.y = 0; } } $('#title').hidden = true; $('#hud').hidden = false; $('#touch').hidden = !Input.touch; Cam.snap = true; Cam.dist = 18; Cam.yaw = Cam.goal = 0; G.playing = true; G.paused = false;
  if (!s.seed) { toast('走一走，看看脚下会长出什么'); G.later.push([5, () => toast('按 C 打开随身工作台，先做一把斧头')]); G.later.push([10, () => toast('斧头砍树，镐子敲石头，都是鼠标左键')]); }
  G.cell = null; G.player.cx = null;
}
function newDay() { G.day++; G.time -= 1; if (G.time < 0) G.time = .06; G.world.respawn(G.day); G.shelter.morning(); if (G.shelter.d.hp > 0) G.shelter.d.hp = Math.min(G.shelter.maxHp, G.shelter.d.hp + G.shelter.maxHp * .25); if (isRaidDay(G.day)) { banner('今晚怪物会来'); Sound.play('raid'); } else if (isRaidDay(G.day + 1)) toast('远处的动静不对劲，明晚要小心', '#e5333f'); save(); }
function sleep() {
  if (G.raid) return; const f = $('#nightsky'); f.style.transition = 'opacity .5s'; f.classList.add('sleep'); G.paused = true;
  setTimeout(() => { const tonight = isRaidDay(G.day) && G.raidDone !== G.day; if (tonight) G.time = Math.max(G.time, CFG.duskAt - .02); else { G.shelter.ripen(1.06 - G.time); G.time = 0; newDay(); G.time = .06; } G.player.hp = G.player.maxHp; f.classList.remove('sleep'); G.paused = false; Sound.play('heal'); }, 700);
}
function warp(x, z) { Room.leave(true); Cave.leave(true); const P = G.player; burst(P.x, P.y + .5, P.z, 20, '#ffffff', 4); const t = G.world.tileAt(x, z); P.x = x; P.z = z; P.y = P.gy = t ? t.y : 0; P.vx = P.vz = 0; P.cx = null; P.pad = t; Cam.snap = true; P.inv = 1.5; Sound.play('jump'); }
function useScroll() {
  const P = G.player;
  if (P.dead || P.fly || G.hold > 0 || Reveal.cur) return;
  if (G.raid) return toast('围攻期间无法使用回城卷轴');
  if (!G.space && !G.inside && G.shelter.near(P, 5)) return toast('已经在家附近了');
  if (!G.inv.scroll) return toast('没有回城卷轴，按 H 可以免费回家');
  G.inv.scroll--;
  P.recall = P.vy = 0;
  warp(G.shelter.front.x, G.shelter.front.z);
  save();
}
function goHome() { const P = G.player; if (P.recall > 0 || G.raid || P.dead || P.fly || G.hold > 0 || Reveal.cur) return; if (G.shelter.near(P, 5)) return; P.recall = 3; P.rx = P.x; P.rz = P.z; toast('站住别动，3 秒后回家'); }

/* ---- 屋内的平视视角：鼠标直接转头；锁不住鼠标时改为按住拖动 ---- */
const Look = {
  yaw: 0, pitch: 0, want: false, moved: 0,
  get locked() { return document.pointerLockElement === cv; },
  lock() { this.want = true; if (Input.touch) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { /* 不支持锁定 */ } },
  unlock() { this.want = false; if (document.pointerLockElement) document.exitPointerLock(); },
  turn(dx, dy, k = .0024) { this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.25, 1.25); },
  hand: null,
  hold() { const w = G.player.h.wpn; if (!this.hand) { this.hand = new THREE.Mesh(w.geometry, TOY); Cam.c.add(this.hand); } this.hand.geometry = w.geometry; const s = /spear|staff/.test(armed().wk) ? .3 : .42; this.hand.scale.setScalar(s); this.hand.visible = G.inside && !Reveal.cur; }
};
document.addEventListener('pointerlockchange', () => { if (!Look.locked && Look.want && G.inside && !UI.cur && !G.paused && !(G.hold > 0)) UI.open('pause'); });

/* ---- 全屏 ---- */
function fullscreen() {
  const d = document, el = d.documentElement, no = () => { toast('这个窗口不允许全屏，用浏览器单独打开就可以'); const b = $('#btnFull'); if (b) b.title = '这里不能全屏'; };
  if (d.fullscreenElement) { d.exitFullscreen(); return; } try { const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : no(); if (p && p.then) { let done = false; p.then(() => done = true, () => { done = true; no(); }); setTimeout(() => { if (!done) no(); }, 1500); } } catch (e) { no(); }
}
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement, b = $('#btnFull');
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? '退出全屏' : '全屏'); b.title = on ? '退出全屏 (Ctrl+F)' : '全屏 (Ctrl+F)'; }
  document.querySelectorAll('[data-full] span').forEach(e => e.textContent = on ? '退出全屏' : '全屏');
  resize();
});
document.querySelectorAll('[data-full]').forEach(b => b.onclick = () => { fullscreen(); b.blur(); });

/* ---- 输入 ---- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _p = new THREE.Vector2();
const typing = e => /TEXTAREA|INPUT/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (e.code === 'KeyF' && e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) { e.preventDefault(); if (!e.repeat) fullscreen(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { if (!G.playing) return; if (UI.cur && UI.cur !== 'death') UI.close(); else UI.open('pause'); return; } if (typing(e) || !G.playing) return;
  const panel = { KeyB: 'shelter', KeyC: 'craft', KeyN: 'notes', KeyM: 'map' }[e.code]; if (panel && UI.cur !== 'death') { if (!e.repeat) UI.open(panel); e.preventDefault(); return; } if (G.paused) return;
  if (/^(Space|Arrow|Digit)/.test(e.code)) e.preventDefault(); if (e.repeat) return; Input.keys[e.code] = true; if (Reveal.cur) { if (/Space|KeyE|Enter/.test(e.code)) Reveal.skip(); return; } if (!G.inside && !(G.hold > 0)) { if (e.code === 'KeyZ') Cam.goal -= Math.PI / 2; if (e.code === 'KeyX') Cam.goal += Math.PI / 2; }
  if (e.code === 'Space') G.player.jump(); if (e.code === 'KeyE') UI.target && UI.target.run(); if (e.code === 'KeyQ') Gear.eat(0); if (e.code === 'KeyR') Gear.eat(1); if (e.code === 'KeyT') Gear.torch(); if (e.code === 'KeyG') Farm.till(); if (e.code === 'KeyH') goHome(); if (e.code === 'KeyV') useScroll();
});
addEventListener('keyup', e => { delete Input.keys[e.code]; }); addEventListener('blur', () => { Input.keys = {}; Input.down = false; });
const cv = $('#gl'); let drag = null, orbit = null;
addEventListener('blur', () => { orbit = drag = null; });
addEventListener('pointercancel', () => { orbit = drag = null; Input.down = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!G.playing || G.paused) return; if (Reveal.cur) { Reveal.skip(); return; }
  if (G.inside && e.button === 0 && Look.locked && UI.target?.lockedChest) { UI.target.run(); return; }
  if (G.inside) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; Look.moved = 0; const hit = e.button === 0 && e.pointerType !== 'touch' && Room.fight(); if (hit) Input.down = Input.tap = true; if (Look.locked) { if (!hit && e.button === 0 && UI.target) UI.target.run(); } else if (e.pointerType !== 'touch') Look.lock(); return; }
  if (e.pointerType === 'touch') return;
  Input.mx = e.clientX; Input.my = e.clientY; Input.mouse = true;
  if (e.button === 2) {
    cv.setPointerCapture(e.pointerId);
    orbit = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: Cam.goal, moved: false };
  }
  if (e.button === 0) {
    const target = interact();
    if (target?.chest) {
      _p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      ray.setFromCamera(_p, Cam.c);
      if (ray.intersectObject(target.chest.mesh).length) { target.run(); return; }
    }
    Input.down = Input.tap = true;
  }
});
addEventListener('pointermove', e => {
  if (orbit?.id === e.pointerId && !G.paused && !G.inside) {
    const dx = e.clientX - orbit.x;
    if (Math.hypot(dx, e.clientY - orbit.y) > 5) orbit.moved = true;
    if (orbit.moved) Cam.goal = orbit.yaw - dx * .007;
  }
  if (G.inside) { if (Look.locked) Look.turn(e.movementX, e.movementY); else if (drag && drag.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; Look.turn(-dx, -dy, .005); drag.x = e.clientX; drag.y = e.clientY; } return; }
  if (e.pointerType === 'touch') return; Input.mx = e.clientX; Input.my = e.clientY; Input.mouse = true;
});
addEventListener('pointerup', e => {
  drag = null;
  if (orbit?.id === e.pointerId) {
    if (e.button === 2 && !orbit.moved && Math.hypot(e.clientX - orbit.x, e.clientY - orbit.y) <= 5 && G.playing && !G.paused && !G.inside) G.player.dodge();
    orbit = null;
  }
  if (e.button === 0) Input.down = false;
});
cv.addEventListener('wheel', e => { if (G.playing && !G.inside) { Cam.dist = clamp(Cam.dist + Math.sign(e.deltaY) * 1.2, 10, 26); e.preventDefault(); } }, { passive: false });
Input.touch = matchMedia('(pointer:coarse)').matches;
{ const st = $('#stick'), nub = st.firstElementChild; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } Input.stick = { x, y }; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => Input.stick && mv(e); st.onpointerup = st.onpointercancel = () => { Input.stick = null; nub.style.transform = ''; };
  $('#tAtk').onpointerdown = () => Input.down = Input.tap = true; $('#tAtk').onpointerup = $('#tAtk').onpointercancel = () => Input.down = false; $('#tJump').onpointerdown = () => G.player.jump(); $('#tDodge').onpointerdown = () => G.player.dodge(); $('#tUse').onpointerdown = () => UI.target && UI.target.run(); }

/* ---- 天光 ---- */
const SKY = { c: new THREE.Color('#8c929c'), n: 0 }, _t = new THREE.Color(), DAY = new THREE.Color('#fff1d6'), DUSK = new THREE.Color('#ff8a4a'), DAWN = new THREE.Color('#ffb890'), NIGHT = new THREE.Color('#6f8cf0'), H_DAY = new THREE.Color('#ffffff'), H_NIGHT = new THREE.Color('#5f78d8'), H_DUSK = new THREE.Color('#ffc8b0');
/* 白天阳光强、影子深；黄昏发橙；夜里只剩一点蓝色月光，靠灯和火把照明 */
function light(dt) {
  const t = G.playing ? G.time : .3, n = clamp((t - .68) / .08, 0, 1) * (1 - clamp((t - .95) / .05, 0, 1)), dusk = clamp(1 - Math.abs(t - .69) / .08, 0, 1), dawn = clamp(1 - t / .1, 0, 1), T = G.playing && G.gear && G.gear.torch && G.torchOn ? G.gear.torch.id : null, far = G.playing && buff('sight') ? 4 : 0;
  SKY.n = damp(SKY.n, n, 3, dt); const N = SKY.n; sun.intensity = lerp(3.2, .3, N) * (1 - dusk * .25); hemi.intensity = lerp(1.45, .4, N); sun.color.copy(DAY).lerp(DAWN, dawn * .8).lerp(DUSK, dusk).lerp(NIGHT, N * (1 - dusk * .6)); hemi.color.copy(H_DAY).lerp(H_DUSK, dusk * .8).lerp(H_NIGHT, N); hemi.groundColor.set(N > .5 ? '#3a4470' : '#b9a892'); GLOW.value = lerp(.85, 1.8, N);
  // 主角身边：没有火把时只有微光，举着火把就是一大片暖光
  lamp.color.set(T ? torchCol(T) : '#b8c8ff'); if (T) lamp.color.lerp(H_DAY, .3); lamp.intensity = T ? 13 * Math.max(N, .12) : N * 4; lamp.distance = (T ? 12 : 6) + far;
  if (G.inside) { const M = MOOD[Room.cur.H.mood] || MOOD.plain, d = Room.sky ? 1 - N * .85 : Room.under ? .45 : 1 - N * .62; sun.intensity = M[0] * d; hemi.intensity = M[1] * (Room.sky ? d : Math.max(d, .5) * .88); hemi.color.copy(H_DAY).lerp(H_NIGHT, Room.sky ? N * .8 : N * .3); hemi.groundColor.set(M[2]); sun.color.set(M[3]); if (Room.sky) sun.color.lerp(NIGHT, N); lamp.distance = 9; lamp.intensity = M[4] * (Room.under ? 1.4 : 1) + N * 1.5; lamp.color.set(M[5]); GLOW.value = lerp(1, 1.5, N); if (Room.fight()) { sun.intensity = .6; hemi.intensity = 1.1; hemi.groundColor.set('#c98a8a'); lamp.intensity = 7; } }
  if (G.space) { sun.intensity = .16; hemi.intensity = .34; hemi.color.copy(H_NIGHT); hemi.groundColor.set('#3a3450'); sun.color.copy(NIGHT); lamp.intensity = T ? 26 : 6; lamp.distance = (T ? 15 : 7) + far; GLOW.value = 1.7; }
  if (T && !G.inside) lamp.intensity *= .95 + Math.sin(performance.now() * .011) * .04 + Math.sin(performance.now() * .027) * .03;
  const isl = G.playing && !G.inside && !G.space ? G.world.islandAt(G.player.x, G.player.z) : null; _t.set(G.space ? '#15111d' : G.inside ? HOME_SKY[Room.cur.H.land] || '#9fd4f5' : G.raid ? '#8a5a62' : isl ? isl.B.sky : '#8c929c'); SKY.c.lerp(_t, 1 - Math.exp(-1.5 * dt)); const hex = '#' + SKY.c.getHexString(); if (hex !== SKY.h) { SKY.h = hex; $('#sky').style.setProperty('--c', hex); } $('#nightsky').style.opacity = G.space ? 0 : SKY.n;
}
const setLens = (fov, near) => { const c = Cam.c; if (c.fov !== fov || c.near !== near) { c.fov = fov; c.near = near; c.updateProjectionMatrix(); } };
function camera(dt, time) {
  const c = Cam.c, T = Cam.tween; if (Look.hand) Look.hand.visible = false;
  if (T) { T.t = Math.min(1, T.t + dt / T.d); const e = T.t * T.t * (3 - 2 * T.t); Cam.zoom = lerp(T.a, T.b, e); if (T.t >= 1) { Cam.tween = null; T.done(); } }
  if (G.playing && G.inside) return indoor(c, dt, time);
  let tx, ty, tz, yaw = Cam.yaw, pitch = Cam.pitch, dist = Cam.dist;
  if (demo) { const nar = innerWidth < 760; yaw = .55 + Math.sin(time * .12) * .16; pitch = .62; dist = nar ? 58 : 46; tx = nar ? 1 : -4.6; ty = nar ? 7 : -1.8; tz = nar ? 0 : 1.5; Cam.x = tx; Cam.y = ty; Cam.z = tz; }
  else { const P = G.player, k = Cam.snap ? 1 : 1 - Math.exp(-7 * dt), l = G.touch ? 0 : .06; Cam.snap = false; const ax = clamp((Input.aim.x - P.x) * l, -.8, .8), az = clamp((Input.aim.z - P.z) * l, -.8, .8); tx = Cam.x = lerp(Cam.x, P.x + ax, k); ty = Cam.y = lerp(Cam.y, (P.fly ? P.y * .6 : P.gy ?? P.y) + .3, k * .7); tz = Cam.z = lerp(Cam.z, P.z + az, k); if (innerWidth < innerHeight) dist *= 1.35; }
  if (!demo) { Cam.yaw = damp(Cam.yaw, Cam.goal, 9, dt); yaw = Cam.yaw; if (Reveal.cur) Cam.focus = damp(Cam.focus || 0, 1, 5, dt); else Cam.focus = damp(Cam.focus || 0, 0, 5, dt); const f = Cam.focus; dist = lerp(dist, 7.5, f); pitch = lerp(pitch, .5, f); ty += f * .9; { const w = Cam.show = damp(Cam.show || 0, G.shelter.swap ? 1 : 0, G.shelter.swap ? 7 : 4, dt), S = G.shelter; if (w > .002) { tx = lerp(tx, 0, w); ty = lerp(ty, 1.2 + S.h * .28, w); tz = lerp(tz, 0, w); dist = lerp(dist, Math.max(12, 6.5 + S.h * 1.9 + Math.max(S.hw, S.hd) * 1.4), w); pitch = lerp(pitch, .55, w); } } const z = Cam.zoom, D = Cam.door; if (z > 0) { tx = lerp(tx, D.x, z); ty = lerp(ty, D.y, z); tz = lerp(tz, D.z, z); dist = lerp(dist, 1.35, z); pitch = lerp(pitch, .1, z); yaw += angDiff(yaw, D.yaw || 0) * z; } }
  setLens(demo ? 34 : lerp(34, 60, Cam.zoom ** 3), Cam.zoom > .5 ? .08 : .5);
  G.shake = Math.max(0, G.shake - dt * 1.6); const s = G.shake * G.shake * .7; tx += (rnd() - .5) * s; ty += (rnd() - .5) * s;
  c.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * dist, ty + Math.sin(pitch) * dist, tz + Math.cos(yaw) * Math.cos(pitch) * dist); c.lookAt(tx, ty, tz); c.updateMatrixWorld();
  const u = demo ? 27 : 19; if (sun.shadow.camera.right !== u) { Object.assign(sun.shadow.camera, { left: -u, right: u, top: u, bottom: -u }); sun.shadow.camera.updateProjectionMatrix(); }
  const sx = Math.round(tx * 2) / 2, sz = Math.round(tz * 2) / 2; sun.target.position.set(sx, 0, sz); sun.position.set(sx - 9, 24, sz + 13); if (G.player) lamp.position.set(G.player.x + Math.sin(yaw) * 1.5, G.player.y + (G.space ? 2.5 : 1.9), G.player.z + Math.cos(yaw) * 1.5);
}

/* 屋内镜头：平视；得到图纸时转到主角正面 */
function indoor(c, dt, time) {
  const P = G.player, R = Reveal.cur; setLens(R ? 55 : innerWidth < innerHeight ? 80 : 68, .05); Cam.x = P.x; Cam.y = P.y; Cam.z = P.z; G.shake = Math.max(0, G.shake - dt * 1.6);
  if (R) { const f = R.face, x = P.x + Math.sin(f) * R.far, z = P.z + Math.cos(f) * R.far; c.position.set(x, R.y0 + 1.5, z); c.lookAt(P.x, R.y0 + 1.25, P.z); }
  else { const moving = Math.hypot(P.vx, P.vz) > .35, s = G.shake * G.shake * .2; Look.eye = damp(Look.eye ?? P.y, P.y, 16, dt); if (Math.abs(Look.eye - P.y) < .002 || Math.abs(Look.eye - P.y) > 1.5) Look.eye = P.y; Look.bob = damp(Look.bob || 0, moving ? 1 : 0, 10, dt); const b = Math.sin(P.walk) * Look.bob; c.position.set(P.x + (rnd() - .5) * s, Look.eye + 1.3, P.z); c.rotation.set(Look.pitch, Look.yaw, 0, 'YXZ'); Look.hold(); Look.hand.position.set(.36 + b * .01, -.42 + Math.cos(P.walk * 2) * .006 * Look.bob + Math.sin(time * 2) * .003, -.62); Look.hand.rotation.set(-.35, .25, -.18); if (P.swing > 0) { const k = Math.sin(P.swing * Math.PI); if (P.act === 'swing') { Look.hand.position.x -= k * .4; Look.hand.position.z -= k * .15; Look.hand.rotation.x -= k * .8; Look.hand.rotation.z += k * 1.1; } else { Look.hand.position.z += k * .14; Look.hand.rotation.x += k * .2; } } }
  c.updateMatrixWorld(); const sy = Math.round(P.y / FH) * FH; sun.target.position.set(Math.round(P.x), sy, Math.round(P.z)); sun.position.set(Math.round(P.x) - 6, sy + 24, Math.round(P.z) + 9); lamp.position.set(P.x, P.y + 2.2, P.z);
}

let last = 0, saveT = 0;
function step(dt) {
  const P = G.player; G.clock += dt; const time = G.clock; if (G.hold > 0) G.hold -= dt;
  // 开图纸的演出期间，世界暂停
  if (!Reveal.cur && Reveal.queue.length && !P.dead && !P.fly && P.roll <= 0 && !(G.hold > 0) && G.clock > (Reveal.wait || 0)) Reveal.start(Reveal.queue.shift());
  if (Reveal.cur) { Reveal.update(dt); G.world.update(dt, time, P.x, P.z); updateFx(dt); Bits.update(dt); UI.hud(dt); return; }
  Gear.update(dt); if (!P.dead) { G.time += dt / CFG.daySeconds; if (G.raid) G.time = clamp(G.time, .74, .9); if (G.time >= 1) newDay(); if (isRaidDay(G.day) && G.raidDone !== G.day && !G.raid && G.time > CFG.duskAt + .03) Raid.start(); }
  _p.set(Input.mx / innerWidth * 2 - 1, 1 - Input.my / innerHeight * 2); ray.setFromCamera(_p, Cam.c); plane.constant = -(P.y + .3); if (!G.inside && ray.ray.intersectPlane(plane, _v)) { Input.aim.x = _v.x; Input.aim.z = _v.z; }
  if (P.recall > 0) { if (Math.hypot(P.x - P.rx, P.z - P.rz) > .3 || P.hurtT > 0 || G.raid) { P.recall = 0; toast('回家被打断了'); } else { P.recall -= dt; if (rnd() < .4) burst(P.x, P.y, P.z, 1, '#9fe8ff', 2); if (P.recall <= 0) warp(G.shelter.front.x, G.shelter.front.z); } }
  P.update(dt, time); if (G.inside) Room.update(dt); G.world.update(dt, time, P.x, P.z); G.shelter.update(dt, time); updateFoes(dt, time); updateShots(dt); updateZones(dt); updateAllies(dt); updatePicks(dt); updateWild(dt, time); Wilds.update(dt, time); updateGates(dt, time); updateFx(dt); Raid.update(dt); Bits.update(dt); UI.hud(dt); Track.update(dt);
  if ((saveT += dt) > 10) { saveT = 0; save(); }
}
/* 按实际帧率自动调分辨率；超过 120ms 视为后台限速，不计 */
function tune(ms) {
  if (ms > 120 || ms <= 0) return; Gfx.ms = lerp(Gfx.ms, ms, .04); if (Gfx.n < (Gfx.next || 240)) return;
  const s = Gfx.ms > 19 ? Math.max(.6, Gfx.scale - .1) : Gfx.ms < 17.5 && !Gfx.cap ? Math.min(1, Gfx.scale + .1) : Gfx.scale;
  if (s < Gfx.scale) Gfx.cap = true; if (s !== Gfx.scale) { Gfx.scale = s; resize(); } Gfx.next = Gfx.n + 90;
}
function frame(ms) {
  requestAnimationFrame(frame); const rawMs = ms - last, dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; const time = ms / 1000;
  if (G.playing && !G.paused) step(dt); if (demo) { demo.w.update(dt, time, 0, 0); for (const k in demo.heroes) { const h = demo.heroes[k], on = k === PICK, e = Math.sin(time * 6); if (h.girl) { const T = Girl.stand(time); if (on) { T.armL = [-.3, 0, -2.5]; T.handL = [0, 0, -.25 + e * .4]; T.head = [0, 0, .12]; } Girl.set(h, T, 10, dt); Girl.sway(h, dt, h.root.rotation.y, 0, 0, time); } else { h.armL.rotation.x = damp(h.armL.rotation.x, on ? -2.7 : 0, 9, dt); h.armL.rotation.z = on ? e * .3 : -.06; h.head.rotation.z = Math.sin(time * 2) * .06; } h.root.position.y = h.y0 + (on ? Math.max(0, Math.sin(time * 4)) * .1 : 0); } demo.foes.forEach((f, i) => { f.scale.y = 1 + Math.sin(time * 5 + i) * .05; }); }
  if (UI.dirty) { UI.dirty = false; resize(); } LIQ_T.value = time % 5000; Music.update(dt); light(dt); Lights.update(dt, time); camera(dt, time); { const I = G.playing && !G.space && G.world.islandAt(Cam.x, Cam.z); Air.update(dt, time, I ? I.biome : 'home'); } for (const m of clouds) { const u = m.userData; u.x += u.v * dt; const wrap = (v, c) => { while (v - c > 24) v -= 48; while (v - c < -24) v += 48; return v; }; u.x = wrap(u.x, Cam.x); u.z = wrap(u.z, Cam.z); m.position.set(u.x, u.y + Math.sin(time * .5 + u.v * 40) * .15, u.z); let o = .96; if (demo) { _v.copy(m.position).project(Cam.c); if (_v.x < -.12 && Math.abs(_v.y) < .6) o = 0; } m.material.opacity = damp(m.material.opacity, o, 4, dt); m.visible = m.material.opacity > .02 && !G.inside && !G.space; }
  UI.positionPrompt(); UI.floats(dt); if (G.playing) UI.updateMini(dt); if (Gfx.n++ & 1) renderMirror(); tune(rawMs); renderer.render(scene, Cam.c);
}
UI.init(iconMaker()); resize(); addEventListener('resize', resize); makeDemo();
document.querySelectorAll('#pick button').forEach(b => { const h = makeHero({}, b.dataset.k); h.root.rotation.y = .1; h.root.scale.setScalar(h.girl ? 1.22 : 1.1); h.root.position.y = -.09; if (!h.girl) { h.armL.rotation.z = -.25; h.armR.rotation.z = .25; } b.querySelector('img').src = UI.render1(h.root); h.root.traverse(m => m.geometry && m.geometry.dispose()); }); $('#loading').remove(); const old = readSave(); $('#btnContinue').hidden = !old; showPick(old && old.sex || 'm'); $('#title').classList.add('ready'); Gfx.boot = performance.now() | 0;
$('#btnStart').onclick = () => { $('#newWarn').hidden = !old; $('#confirmNew').hidden = false; $('.menu').hidden = true; }; $('#btnContinue').onclick = () => start(old); $('#btnNewYes').onclick = () => start(); $('#btnNewNo').onclick = () => { showPick(old && old.sex || 'm'); $('#confirmNew').hidden = true; $('.menu').hidden = false; };
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save()); requestAnimationFrame(frame);
