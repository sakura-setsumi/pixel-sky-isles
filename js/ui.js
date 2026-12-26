'use strict';
/* 界面：HUD、面板、手记、地图 */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function toast(t, col, icon) {
  const e = document.createElement('div'); e.innerHTML = (icon ? `<img alt="" src="${UI.icon(icon)}">` : '') + `<span>${esc(t)}</span>`; if (col) e.style.borderColor = col;
  const box = $('#toasts'); for (const c of [...box.children]) if (c.textContent === t) c.remove(); box.append(e); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => e.remove(), 3600);
}
let bannerT; function banner(t) { const e = $('#banner'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on'; clearTimeout(bannerT); bannerT = setTimeout(() => e.className = '', 2600); }
const Floats = [];
function floatText(x, y, z, t, col, s = 1) { if (Floats.length > 40) return; const e = document.createElement('b'); e.textContent = t; e.style.color = col; e.style.fontSize = 20 * s + 'px'; $('#floats').append(e); Floats.push({ e, x: x + (rnd() - .5) * .4, y, z, t: 0 }); }

const UI = {
  icons: {}, tab: 'now', cur: null, gains: {}, mapMode: 0, miniT: 0, bigT: 0, bigScale: 3.2,
  /* 图标用到时才画，画过的留着：gear:axe:b6　wear:hat:b6~　wpn:b6@b6　food:bread */
  icon(k) {
    if (this.icons[k]) return this.icons[k]; const [a, b, c] = k.split(':'), g = a === 'gear' ? build(toolParts(b, c)).rotateY(b === 'hoe' ? 2 : b === 'axe' ? .5 : .55).rotateZ(b === 'pick' ? -.35 : -.6) : a === 'wear' ? build(wearParts(b, c)) : a === 'wpn' ? wpnGeo(b) : a === 'food' ? build(MODELS['f_' + b]()) : null; if (!g) return '';
    return this.icons[k] = this.render1(g, true);
  },
  /* 主角现在的样子 */
  portrait() { const h = makeHero(G.wear), w = meshOf(wpnGeo(G.wear.wpn), h.mat); w.position.set(0, -.13, .05); w.rotation.x = .9; h.handR.add(w); h.armR.rotation.x = -.5; if (h.girl) { h.armR.rotation.set(-.1, 0, .62); h.handR.rotation.set(-.5, 0, .2); w.scale.setScalar(.8); w.rotation.x = .6; } h.root.rotation.y = this.spin || 0; const u = this.render1(h.root); h.root.traverse(m => m.geometry && m.geometry.dispose()); return u; },
  init(render) {
    this.render1 = render;
    for (const k in RES) this.icons[k] = render(geo('i_' + k)); for (const k in FOES) this.icons['foe:' + k] = render(geo(k)); for (const k in ANIMALS) this.icons['ani:' + k] = render(geo(k));
    for (const k in TOOLS) this.icons['tool:' + k] = render(geo('t_' + k)); document.querySelectorAll('#foods button').forEach(b => b.onclick = () => { Gear.eat(+b.dataset.i); b.blur(); }); document.querySelectorAll('#belt button').forEach(b => b.onclick = () => { b.blur(); const k = b.dataset.k; if (!G.gear[k]) return this.open('craft', { ctab: 'kit' }); if (k === 'torch') Gear.torch(); else if (k === 'hoe') Farm.till(); }); for (const id in CAT) { this.icons['print:' + id] = render(shelterGeo(id).geo, true); }
    $('#res').innerHTML = Object.keys(RES).map(k => `<span data-r="${k}" title="${RES[k]}" hidden><img alt="${RES[k]}" src="${this.icons[k]}"><b>0</b></span>`).join('');
    $('#track').addEventListener('pointerdown', e => { if (e.target.closest('[data-untrack]')) { G.shelter.d.track = null; Track.t = 0; Sound.play('ui'); } });
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => this.open(b.dataset.open));
    $('#modal').onclick = e => { if (e.target.id === 'modal' && this.cur !== 'death') this.close(); }; $('#panel').addEventListener('click', e => this.act(e));
    $('#panel').addEventListener('input', e => { if (e.target.dataset.note) G.notes[e.target.dataset.note] = e.target.value; });
    $('#miniWrap').onclick = () => this.cycleMap();
    this.applyMapUI();
  },
  gain(k) { const e = $(`#res [data-r="${k}"]`); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },
  flash() { const e = $('#hurt'); e.className = ''; void e.offsetWidth; e.className = 'on'; },
  hud(dt) {
    const P = G.player, S = G.shelter, set = (s, v) => { const e = $(s); if (e.textContent !== v) e.textContent = v; };
    $('.hp i').style.width = P.hp / P.maxHp * 100 + '%'; set('.hp b', Math.ceil(P.hp) + ' / ' + P.maxHp); set('#weapon', wpnTitle(G.wear.wpn) + '　' + atkName(armed().atk));
    for (const e of $('#res').children) { const n = G.inv[e.dataset.r] || 0; e.hidden = !n; if (e.lastChild.textContent != n) e.lastChild.textContent = n; }
    set('#dayText', `第 ${G.day} 天`); $('#dayBar i').style.width = G.time * 100 + '%';
    const left = nextRaidDay(G.raidDone === G.day ? G.day + 1 : G.day) - G.day, r = $('#raidText'); set('#raidText', G.raid ? `围攻中，剩 ${G.raid.left} 只` : left ? `${left} 天后有围攻` : '今晚有围攻'); r.className = left <= 1 || G.raid ? 'hot' : '';
    [...$('#foods').children].forEach((H, i) => { const f = G.food[i], F = f && FOODS[f.k], q = f ? f.k + f.n + S.lv : ''; if (H.dataset.q !== q) { H.dataset.q = q; const im = H.querySelector('img'); im.hidden = !f; if (f) im.src = this.icon('food:' + f.k); H.querySelector('b').textContent = f ? '×' + f.n : ''; H.querySelector('small').textContent = f ? '+' + (F.heal + S.lv * 2) : '空'; H.title = f ? `${F.name}：${BUFFS[F.fx][0]}` : '可以带一种食物'; } H.classList.toggle('none', !f); H.classList.toggle('need', !!f && P.hp < P.maxHp * .5); H.classList.toggle('touch', Input.touch); });
    for (const b of $('#belt').children) { const k = b.dataset.k, g = G.gear[k], q = g ? g.id : ''; if (b.dataset.q !== q || !b.title) { b.dataset.q = q; b.firstChild.src = this.icon(`gear:${k}:${g ? g.id : S.d.id}`); b.classList.toggle('none', !g); b.title = g ? kitName(k, g.id) : '还没有' + KIT[k].name; } const w = g ? g.dur / kitDur(k, g.id) : 0, i = b.children[1]; i.style.width = w * 86 + '%'; i.className = w < .2 ? 'low' : ''; b.classList.toggle('on', k === 'torch' ? !!g && G.torchOn : P.using === k); }
    { const h = Object.entries(G.buffs).map(([k, v]) => `<span style="--b:${BUFFS[k][1]}">${BUFFS[k][0]} <b>${Math.ceil(v)}</b></span>`).join(''); if (this.bh !== h) { this.bh = h; $('#buffs').innerHTML = h; } }
    const it = this.target = interact(), p = $('#prompt'); p.hidden = !it; if (it) { const h = Input.touch ? it.text : `<kbd>E</kbd>${it.text}`; if (p.dataset.t !== h) { p.dataset.t = h; p.innerHTML = h; } }
    const boss = G.enemies.find(e => e.def.boss && e.awake), B = $('#boss'), sh = G.raid && S.seen; B.hidden = !boss && !sh;
    if (boss) { B.firstChild.textContent = boss.def.name; $('#boss i').style.width = boss.hp / boss.max * 100 + '%'; } else if (sh) { B.firstChild.textContent = '庇护所耐久'; $('#boss i').style.width = S.d.hp / S.maxHp * 100 + '%'; }
  },
  syncMiniSize() {
    const wrap = $('#miniWrap'), cv = $('#mini');
    if (!wrap || !cv) return 1;
    const r = wrap.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round((r.width || (this.mapMode === 1 ? 400 : 156)) * dpr));
    const h = Math.max(1, Math.round((r.height || (this.mapMode === 1 ? 400 : 156)) * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return dpr;
  },
  sizeBigMap() {
    const cv = $('#bigmap');
    if (!cv) return null;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(innerWidth * dpr));
    const h = Math.max(1, Math.round(innerHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const s = clamp(Math.min(innerWidth, innerHeight) / 210, 2.6, 4.0);
    this.bigScale = s;
    return { cv, dpr, s };
  },
  applyMapUI() {
    const c = $('#corner'), tag = $('#miniTag'), wrap = $('#miniWrap');
    if (c) c.classList.toggle('map-big', this.mapMode === 1);
    if (tag) tag.textContent = this.mapMode === 1 ? '全屏' : '放大';
    if (wrap) wrap.title = this.mapMode === 1 ? '点击切换全屏地图' : '点击放大地图';
    this.miniT = 0;
    this.syncMiniSize();
  },
  setMapMode(m) {
    m = ((m % 3) + 3) % 3;
    if (m === 2) {
      if (this.cur !== 'map') { this.open('map'); return; }
      this.mapMode = 2;
    } else {
      this.mapMode = m;
      if (this.cur === 'map') this.close();
    }
    this.applyMapUI();
  },
  cycleMap() {
    if (!G.playing || G.player.dead || Reveal.cur || G.hold > 0) return;
    if (this.mapMode === 0) { this.setMapMode(1); Sound.play('ui'); }
    else if (this.mapMode === 1) this.setMapMode(2);
    else { this.setMapMode(0); Sound.play('ui'); }
  },
  updateMini(dt) {
    if (!G.playing) return;
    if (this.cur === 'map') {
      const m = this.sizeBigMap();
      if (m && ((this.bigT -= dt) <= 0 || this.lastBigYaw !== Cam.yaw || this.lastBigW !== m.cv.width || this.lastBigH !== m.cv.height)) {
        this.bigT = .1;
        this.lastBigYaw = Cam.yaw;
        this.lastBigW = m.cv.width;
        this.lastBigH = m.cv.height;
        const me = Track.here();
        this.drawMap(m.cv, me.x, me.z, m.s, { circle: false, dpr: m.dpr, yaw: Cam.yaw, big: true, full: true, facing: G.inside ? Look.yaw + Math.PI : G.player.a });
      }
      return;
    }
    if (G.inside) return;
    const P = G.player, isCircle = this.mapMode === 0;
    const dpr = this.syncMiniSize();
    const cv = $('#mini');
    if (!cv) return;
    // 圆形小地图每帧更新，确保跟随视角实时旋转；放大方形地图高频刷新
    if (!isCircle && (this.miniT -= dt) > 0 && this.lastMiniYaw === Cam.yaw && this.lastMiniW === cv.width && this.lastMiniH === cv.height) return;
    this.miniT = .06;
    this.lastMiniYaw = Cam.yaw;
    this.lastMiniW = cv.width;
    this.lastMiniH = cv.height;
    const cssW = cv.width / dpr;
    const scale = isCircle ? (cssW / 156) * 3.4 : Math.max(2.1, cssW / 155);
    this.drawMap(cv, P.x, P.z, scale, { circle: isCircle, dpr, yaw: Cam.yaw, big: !isCircle, full: false, facing: P.a });
  },
  drawMap(cv, cx, cz, s, opt = {}) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height;
    const dpr = opt.dpr || 1, S = s * dpr;
    const yaw = opt.yaw ?? Cam.yaw, c = Math.cos(yaw), n = Math.sin(yaw);
    const circle = !!opt.circle, big = !!opt.big, full = !!opt.full;
    const caveMap = cx < -2000;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.save();
    if (circle) {
      g.beginPath();
      g.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, TAU);
      g.clip();
    }
    g.translate(w / 2, h / 2);
    g.transform(c * S, n * S, -n * S, c * S, 0, 0);
    g.translate(-cx, -cz);
    const R = Math.hypot(w, h) / S / 2 + 1;
    const chests = [];
    for (const ch of G.world.chunks()) {
      if (Math.abs(ch.cx - cx) > R + (ch.under ? 60 : 20) || Math.abs(ch.cz - cz) > R + (ch.under ? 60 : 20)) continue;
      for (const t of ch.list) {
        if (t.shown) {
          g.fillStyle = t.kind === 'rock' ? '#2b2531' : t.liq ? LIQ[t.liq].a : t.col;
          g.fillRect(t.x - .54, t.z - .54, 1.08, 1.08);
          for (const p of t.props) {
            if (p.hut || p.gate || p.cave || p.exit) {
              g.fillStyle = p.hut ? '#fff' : p.cave || p.exit ? '#1d1626' : '#a45cff';
              g.fillRect(t.x - .8, t.z - .8, 1.6, 1.6);
            }
          }
        }
        for (const p of t.props) {
          if (p.chest && !p.opened && !p.gone && (t.shown || ch.seen)) chests.push(p);
        }
      }
    }
    const dot = (x, z, rCss, col, ring = 1.5) => {
      const r = rCss * dpr / S, b = ring * dpr / S;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x, z, r + b, 0, TAU); g.fill();
      g.fillStyle = col;
      g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill();
    };
    // 绿点：未打开的宝箱
    const chestR = full ? 4.4 : big ? 4.0 : 3.2;
    for (const p of chests) dot(p.x, p.z, chestR, '#22c55e', full ? 1.8 : 1.4);
    // 庇护所
    if (!caveMap && G.shelter.seen) dot(0, 0, full ? 5.6 : 4.8, '#e8663c', 1.8);
    // 红点：当前空间内的所有存活敌人
    const foeR = full ? 4.2 : big ? 3.8 : 3.0;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (caveMap ? e.sp !== 'cave' : (e.sp && !e.raid)) continue;
      if (Math.abs(e.x - cx) > R + 2 || Math.abs(e.z - cz) > R + 2) continue;
      const boss = e.def && e.def.boss;
      dot(e.x, e.z, boss ? foeR * 1.45 : foeR, '#e5333f', boss ? 2.2 : 1.4);
    }
    // 主角蓝点 + 朝向指示
    const me = Track.here();
    const meX = caveMap ? G.player.x : me.x, meZ = caveMap ? G.player.z : me.z;
    const meR = full ? 5.2 : 4.2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const mdx = (meX - cx) * S, mdz = (meZ - cz) * S;
    const px = w / 2 + mdx * c - mdz * n, py = h / 2 + mdx * n + mdz * c;
    const fa = opt.facing ?? G.player.a ?? 0;
    const pa = Math.atan2(Math.sin(fa) * n + Math.cos(fa) * c, Math.sin(fa) * c - Math.cos(fa) * n);
    const pr = meR * dpr;
    g.save();
    g.translate(px, py);
    g.rotate(pa);
    g.beginPath();
    g.moveTo(pr * 1.95, 0);
    g.lineTo(-pr * .5, -pr * 1.15);
    g.lineTo(-pr * .5, pr * 1.15);
    g.closePath();
    g.fillStyle = '#2f6fd6';
    g.strokeStyle = '#fff';
    g.lineWidth = 3 * dpr;
    g.lineJoin = 'round';
    g.stroke();
    g.fill();
    g.restore();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(px, py, pr + 1.8 * dpr, 0, TAU); g.fill();
    g.fillStyle = '#2f6fd6';
    g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill();
    // 圆形小地图：随视角旋转的“北”标记
    if (circle) {
      const nr = Math.min(w, h) / 2 - 11 * dpr;
      const nx = w / 2 + Math.sin(yaw) * nr, ny = h / 2 - Math.cos(yaw) * nr;
      g.font = `700 ${11 * dpr}px "Microsoft YaHei",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 3.5 * dpr;
      g.strokeStyle = '#1f2738dd';
      g.strokeText('北', nx, ny);
      g.fillStyle = '#ffe082';
      g.fillText('北', nx, ny);
    }
    // 出生点：小旗；超出范围时贴在地图边缘
    if (!caveMap) {
      const m = (full ? 34 : big ? 24 : 18) * dpr, dx = (0 - cx) * S, dz = (4 - cz) * S;
      let X = dx * c - dz * n, Y = dx * n + dz * c;
      const f = circle
        ? Math.max(1, Math.hypot(X, Y) / Math.max(1, Math.min(w, h) / 2 - m))
        : Math.max(1, Math.abs(X) / Math.max(1, w / 2 - m), Math.abs(Y) / Math.max(1, h / 2 - m));
      const k = (full ? 1.45 : big ? 1.2 : .95) * dpr;
      X = w / 2 + X / f; Y = h / 2 + Y / f; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - 15 * k); g.lineTo(X + 11 * k, Y - 10.5 * k); g.lineTo(X, Y - 6 * k);
      g.lineWidth = 5 * k; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#e5333f'; g.fill();
      g.lineWidth = 2 * k; g.strokeStyle = '#8a1f28'; g.stroke();
      if (full || big) {
        g.font = `700 ${(full ? 16 : 13) * dpr}px "Microsoft YaHei",sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.lineWidth = 4.5 * dpr; g.strokeStyle = '#fff'; g.strokeText('出生点', X, Y + (full ? 19 : 15) * dpr);
        g.fillStyle = '#27324a'; g.fillText('出生点', X, Y + (full ? 19 : 15) * dpr);
      }
    }
    g.restore();
  },
  positionPrompt() {
    const a = this.target?.anchor, p = $('#prompt');
    if (!a || !G.playing) { p.hidden = true; return; }
    const y = a.t?.y ?? a.y ?? G.world.tileAt(a.x, a.z)?.y ?? G.player.gy;
    _v.set(a.x, y + (G.inside ? 1.05 : 1.35), a.z).project(Cam.c);
    p.hidden = _v.z > 1 || _v.z < -1;
    if (p.hidden) return;
    const edge = p.offsetWidth / 2 + 8;
    p.style.left = clamp((_v.x + 1) * innerWidth / 2, edge, innerWidth - edge) + 'px';
    p.style.top = clamp((1 - _v.y) * innerHeight / 2, p.offsetHeight + 14, innerHeight - 12) + 'px';
  },
  floats(dt) { for (let i = Floats.length - 1; i >= 0; i--) { const f = Floats[i]; f.t += dt; if (f.t > .8) { f.e.remove(); Floats.splice(i, 1); continue; } _v.set(f.x, f.y + f.t * 1.2, f.z).project(Cam.c); f.e.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-50%) scale(${f.t < .1 ? .6 + f.t * 6 : 1.2 - f.t * .4})`; f.e.style.opacity = Math.min(1, (0.8 - f.t) * 4); } },

  open(n, o) { if (!G.playing || G.player.dead || Reveal.cur || G.hold > 0) return; if (this.cur === n) { this.close(); return; } this.cur = n; this.bonus = false; if (n === 'map') this.mapMode = 2; else if (this.mapMode === 2) { this.mapMode = 0; this.applyMapUI(); } Object.assign(this, o); G.paused = true; Input.down = false; Input.keys = {}; const w = Look.want; if (document.pointerLockElement) document.exitPointerLock(); Look.want = w; $('#modal').classList.toggle('map-full', n === 'map'); $('#modal').hidden = false; Sound.play('ui'); this.render(); },
  close() { if (this.cur === 'map' && this.mapMode === 2) this.mapMode = 0; this.cur = null; this.toss = false; $('#modal').classList.remove('map-full'); $('#modal').hidden = true; G.paused = false; Input.keys = {}; Track.t = 0; this.applyMapUI(); if (G.inside) Look.lock(); save(); },
  cost(c) { return '<span class="cost">' + Object.entries(c).filter(x => x[1]).map(([k, n]) => `<span class="${(G.inv[k] || 0) >= n ? '' : 'lack'}" title="${RES[k]}"><img alt="${RES[k]}" src="${this.icons[k]}">${G.inv[k] || 0}/${n}</span>`).join('') + '</span>'; },
  render() {
    const p = $('#panel'), top = p.scrollTop; p.className = this.cur; p.innerHTML = this['v_' + this.cur](); p.scrollTop = top;
    if (this.cur === 'map') { const m = this.sizeBigMap(); if (m) { const me = Track.here(); this.bigT = .1; this.lastBigYaw = Cam.yaw; this.lastBigW = m.cv.width; this.lastBigH = m.cv.height; this.drawMap(m.cv, me.x, me.z, m.s, { circle: false, dpr: m.dpr, yaw: Cam.yaw, big: true, full: true, facing: G.inside ? Look.yaw + Math.PI : G.player.a }); m.cv.onclick = e => { if (!this.travel(e, m.cv, this.bigScale)) { Sound.play('ui'); this.close(); } }; } }
  },
  /* 一座庇护所给什么：武器 + 被动 */
  gives(id, q) { const e = CAT[id], D = SHELTERS[e.fam], R = ROUTES[e.route]; return `<p><b class="route" style="background:${R.col}">${R.name}</b>${e.wname}：${atkName(e.atk)}，${ATK[e.atk.k].txt}</p><p>${D.text(D.val(e.lv, QUALITY[q].mult))}</p>`; },
  v_shelter() {
    const S = G.shelter, d = S.d, Q = QUALITY[d.q], home = S.here, tabs = [['now', '当前'], ['prints', '图纸'], ['tools', '探索工具'], ['ranch', '牧场']];
    let b = ''; const dis = ok => ok && home ? '' : 'disabled';
    if (this.tab === 'now') {
      b = `<div class="hero"><img alt="" src="${this.icons['print:' + d.id]}"><div><h3><span class="lvl">${S.lv} 级</span><span style="color:${Q.col}">${Q.name}</span></h3>${this.gives(d.id, d.q)}<p>采集：力道 ${gather().pow.toFixed(1)} 倍，一次最多 ${gather().n} 个，多得 ${Math.round((gather().more - 1) * 100)}%</p><p>耐久 ${Math.round(d.hp)} / ${S.maxHp}</p></div><img class="wp" alt="${S.e.wname}" src="${this.icon('wpn:' + d.id + '@' + d.id)}"></div>`;
      if (d.broken) b += `<div class="row"><div><strong>庇护所受损，被动效果已失效</strong>${this.cost(S.repairCost())}</div><button data-a="repair" ${dis(S.can(S.repairCost()))}>修理</button></div>`;
      b += `<div class="row"><div><strong>${S.best < 20 ? `可以建造 ${S.best + 1} 级及以下的庇护所` : '所有等级都可以建造'}</strong><p>蓝箱和红箱各有 25% 概率掉落图纸，彩色宝箱必出传说图纸。同款图纸品质不会低于已获得的最高品质。换了庇护所，衣架、武器台和随身工作台做的东西都跟着换。</p></div><button class="alt" data-a="tab" data-t="prints">看图纸</button></div>`;
      b += `<div class="row"><div><strong>休息</strong><p>${isRaidDay(G.day) && G.raidDone !== G.day ? '今晚睡不着，只能歇到天黑。' : '睡到明天早上，恢复全部生命。'}</p></div><button data-a="sleep" ${dis(!G.raid)}>休息</button></div>`;
    } else if (this.tab === 'prints') {
      const m = new Map(); d.prints.forEach((x, i) => { const k = x.id + x.q + !!x.built; m.has(k) ? m.get(k).n++ : m.set(k, { ...x, i, n: 1 }); });
      const L = [...m.values()].sort((a, c) => S.allowed(c) - S.allowed(a) || CAT[c.id].lv - CAT[a.id].lv || c.q - a.q);
      for (let lv = 1; lv < 20; lv++) { const n = S.spare(lv).length; if (n >= 3) b += `<div class="row"><div><strong>${lv} 级图纸有 ${n} 张</strong><p>用三张换一张 ${lv + 1} 级图纸</p></div><button class="alt" data-a="fuse" data-l="${lv}" ${dis(!G.raid)}>兑换</button></div>`; }
      b += '<div class="cards">' + (L.map(x => { const e = CAT[x.id], ok = S.allowed(x), c = S.costOf(x), T = d.track && samePrint(d.track, x); return `<article class="${ok ? '' : 'far'}" style="--q:${QUALITY[x.q].col}"><img alt="" src="${this.icons['print:' + x.id]}"><h4><span class="lvl">${e.lv} 级</span>${e.name}</h4><small>${QUALITY[x.q].name}${x.n > 1 ? '，持有 ' + x.n : ''}</small><div class="gives">${this.gives(x.id, x.q)}</div>${x.built ? '<p class="tip">建过，换回来不用材料</p>' : this.cost(c)}<div>${ok ? `<button data-a="construct" data-i="${x.i}" ${dis(!G.raid && S.can(c))}>${x.built ? '换回' : '建造'}</button>${x.built ? '' : `<button class="alt" data-a="track" data-i="${x.i}">${T ? '停止追踪' : '追踪材料'}</button>`}` : `<p class="tip">先建过 ${e.lv - 1} 级才能建</p>`}<button class="alt" data-a="discardPrint" data-i="${x.i}">丢弃一张</button></div></article>`; }).join('') || '<p>还没有备用图纸。去找宝箱吧。</p>') + '</div>';
    } else if (this.tab === 'tools') {
      b = '<p class="tip">有些路要靠工具才能通过。做一次，永久有效。</p>' + Object.entries(TOOLS).map(([k, T]) => { const have = G.tools[k], ok = S.best >= T.lv, tr = d.track && d.track.tool === k; return `<div class="row"><img alt="" src="${this.icons['tool:' + k]}"><div><strong>${T.name}</strong><p>${T.txt}</p>${have ? '' : ok ? this.cost(T.cost) : `<p class="tip">庇护所建到 ${T.lv} 级后能做</p>`}</div>${have ? '<b class="done">已拥有</b>' : ok ? `<button class="alt" data-a="trackTool" data-k="${k}">${tr ? '停止追踪' : '追踪材料'}</button><button data-a="craft" data-k="${k}" ${dis(S.can(T.cost))}>制作</button>` : ''}</div>`; }).join('') + `<div class="row"><img alt="" src="${this.icons.shard}"><div><strong>魔法水晶　${G.inv.shard || 0} 颗</strong><p>唤醒古代传送门，每座用一颗。藏在野外建筑和蓝宝箱里。</p></div></div>`;
    } else {
      const cnt = {}; d.animals.forEach(a => cnt[a.k] = (cnt[a.k] || 0) + 1);
      b = `<p class="tip">住了 ${d.animals.length} / ${S.capacity} 只。动物会随时间产出副产品，掉在牧场里，走过去就能收。早上吃饱麦穗，当天产得快；饿着就慢。同类满两只可能生幼崽。</p>` + Object.entries(ANIMALS).map(([k, A]) => `<div class="row"><img alt="" src="${this.icons['ani:' + k]}"><div><strong>${A.name}　${cnt[k] || 0} 只</strong><p>每只每天吃 ${A.feed} 麦穗，吃饱时每 ${Math.round(A.every * CFG.daySeconds)} 秒产出 ${A.n} 份${RES[A.give]}${d.yield[A.give] ? `，牧场里有 ${d.yield[A.give]} 份等着收` : ''}</p></div>${cnt[k] ? `<button class="alt" data-a="free" data-k="${k}">放归一只</button>` : ''}</div>`).join('');
    }
    return `<header><h2>${S.e.name}</h2><button class="x" data-a="close" aria-label="关闭">×</button></header><nav>${tabs.map(t => `<button data-a="tab" data-t="${t[0]}" class="${this.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</nav>${home ? '' : '<p class="tip warn">踏上主岛就能建造、更换和休息。</p>'}${b}`;
  },
  head: t => `<header><h2>${t}</h2><button class="x" data-a="close" aria-label="关闭">×</button></header>`,
  /* 随身工作台：随时随地做工具和食物 */
  v_craft() {
    const S = G.shelter, id = S.d.id, tab = this.ctab || 'kit'; let b = '';
    if (tab === 'kit') b = `<p class="tip">现在的庇护所是${S.e.name}，做出来的是${LK(id).pre}工具。新做的会替换同种的旧工具。</p>` + Object.entries(KIT).map(([k, T]) => { const g = G.gear[k], c = T.cost(S.lv), w = g ? g.dur / kitDur(k, g.id) : 0, un = k === 'torch' ? '秒' : '次'; return `<div class="row kit"><img alt="" src="${this.icon(`gear:${k}:${id}`)}"><div><strong>${kitName(k, id)}</strong><p>${T.use}，可用 ${kitDur(k, id)} ${un}</p>${this.cost(c)}</div><div class="have">${g ? `<img alt="" src="${this.icon(`gear:${k}:${g.id}`)}"><small>带着 ${kitName(k, g.id)}</small><span class="dur"><i class="${w < .2 ? 'low' : ''}" style="width:${w * 100}%"></i></span><small>还能用 ${Math.ceil(g.dur)} ${un}</small>` : '<small>还没有</small>'}</div><button data-a="kit" data-k="${k}" ${S.can(c) ? '' : 'disabled'}>${g ? '做新的' : '制作'}</button></div>`; }).join('');
    else b = `<div class="bag">${[0, 1].map(i => { const f = G.food[i]; return f ? `<div><img alt="" src="${this.icon('food:' + f.k)}"><b>${FOODS[f.k].name} ×${f.n}</b><button class="alt" data-a="eat" data-i="${i}">吃</button></div>` : '<div class="none"><b>空着，可以再带一种</b></div>'; }).join('')}</div>${this.bonus ? '<p class="done">正在用灶台，每次多得一份。</p>' : ''}<div class="cards foods">` + Object.entries(FOODS).map(([k, F]) => `<article style="--q:${BUFFS[F.fx][1]}"><img alt="" src="${this.icon('food:' + k)}"><h4>${F.name}</h4><small>${BUFFS[F.fx][0]}，${F.t} 秒</small><p>回复 ${F.heal + S.lv * 2} 生命</p>${this.cost(F.cost)}<div><button data-a="cook" data-k="${k}" ${S.can(F.cost) && Gear.canBag(k) ? '' : 'disabled'}>${S.can(F.cost) && !Gear.canBag(k) ? '带不下了' : '制作'}</button></div></article>`).join('') + '</div>';
    return this.head('随身工作台') + `<nav><button data-a="ctab" data-t="kit" class="${tab === 'kit' ? 'on' : ''}">工具</button><button data-a="ctab" data-t="food" class="${tab === 'food' ? 'on' : ''}">食物</button></nav>${b}`;
  },
  /* 箱子里一格或身上一件东西的样子 */
  cell(it, attr) {
    if (!it) return '<span class="slot"></span>'; const src = it.t === 'res' ? this.icons[it.k] : it.t === 'food' ? this.icon('food:' + it.k) : it.t === 'tool' ? this.icon(`gear:${it.k}:${it.id}`) : it.t === 'wpn' ? this.icon('wpn:' + it.id) : this.icon(`wear:${it.k}:${it.id}`);
    const name = it.t === 'res' ? RES[it.k] : it.t === 'food' ? FOODS[it.k].name : it.t === 'tool' ? kitName(it.k, it.id) : it.t === 'wpn' ? wpnTitle(it.id) : wearName(it.k, it.id), w = it.t === 'tool' ? it.dur / kitDur(it.k, it.id) : 0;
    return `<button class="slot s-${it.t}" ${attr} title="${name}"><img alt="${name}" src="${src}">${it.n > 1 || LIMIT[it.t] > 1 ? `<b>${it.n}</b>` : ''}${it.t === 'tool' ? `<i class="${w < .2 ? 'low' : ''}" style="width:${w * 86}%"></i>` : ''}</button>`;
  },
  carried() {
    const L = []; for (const k in KIT) if (G.gear[k]) L.push({ t: 'tool', k, ...G.gear[k] }); G.food.forEach((f, i) => f && L.push({ t: 'food', k: f.k, n: f.n, i })); for (const k in WEAR) if (G.wear[k]) L.push({ t: 'wear', k, id: G.wear[k] }); for (const k in RES) if (G.inv[k] > 0) L.push({ t: 'res', k, n: G.inv[k] }); return L;
  },
  v_box() {
    const used = G.box.filter(Boolean).length; return this.head('储物箱') + `<p class="tip">点身上的东西放进箱子，点箱子里的东西拿出来。材料每格最多 ${LIMIT.res}，食物每格最多 ${LIMIT.food}，工具、衣物和武器一件占一格。放在箱子里的东西，倒下时不会丢。</p><div class="chest"><section><h4>身上</h4><div class="grid six">${this.carried().map((it, i) => this.cell(it, `data-a="stow" data-i="${i}"`)).join('') || '<p class="tip">什么也没带。</p>'}</div></section><section><h4>箱子 ${used}/64${this.toss ? '，点一下就扔掉' : ''}</h4><div class="grid eight ${this.toss ? 'toss' : ''}">${G.box.map((it, i) => this.cell(it, `data-a="take" data-i="${i}"`)).join('')}</div></section></div><div class="end"><button class="alt" data-a="sort">整理</button><button class="alt" data-a="stowAll">材料全部放入</button><button class="alt" data-a="toss">${this.toss ? '不扔了' : '扔东西'}</button></div>`;
  },
  v_wear() {
    const id = G.shelter.d.id, opt = (k, v, at) => `<button class="slot big ${G.wear[k] === v ? 'on' : ''}" data-a="dress" data-k="${k}" data-v="${v || ''}" ${at == null ? '' : `data-i="${at}"`} title="${v ? wearName(k, v) : '不戴'}">${v ? `<img alt="" src="${this.icon(`wear:${k}:${v}`)}"><small>${wearName(k, v)}</small>` : '<small>不穿戴</small>'}</button>`;
    return this.head('衣架') + `<p class="tip">${G.shelter.e.name}的衣架。换下别处带来的衣物，会自动收进储物箱。</p><div class="dressing"><div><img class="me" alt="主角" src="${this.portrait()}"><button class="alt" data-a="spin">转身</button></div><div>${Object.entries(WEAR).map(([k, n]) => { const L = [id, id + '~'], old = G.box.map((b, i) => [b, i]).filter(([b]) => b && b.t === 'wear' && b.k === k); return `<h4>${n}</h4><div class="opts">${opt(k, null)}${L.map(v => opt(k, v)).join('')}${G.wear[k] && !L.includes(G.wear[k]) ? opt(k, G.wear[k]) : ''}${old.map(([b, i]) => opt(k, b.id, i)).join('')}</div>`; }).join('')}</div></div>`;
  },
  v_arms() {
    const S = G.shelter, n = S.lv, id = S.d.id, own = [id, ...['b', 'm', 'g'].map(k => k + n).filter(k => k !== id)].map(k => [k + '@' + id]), box = G.box.map((b, i) => b && b.t === 'wpn' ? [b.id, i] : null).filter(Boolean); if (![...own, ...box].some(x => x[0] === G.wear.wpn)) own.push([G.wear.wpn]);
    const card = ([key, at]) => { const e = wpnCat(key), r = ROUTES[e.route], on = key === G.wear.wpn; return `<article style="--q:${r.col}"><img alt="" src="${this.icon('wpn:' + key)}"><h4><span class="lvl">${e.lv} 级</span>${wpnTitle(key)}</h4><small>${r.name}</small><p>${atkName(e.atk)}，${ATK[e.atk.k].txt}</p><div><button data-a="wield" data-k="${key}" ${at == null ? '' : `data-i="${at}"`} ${on ? 'disabled' : ''}>${on ? '正拿着' : '换上'}</button></div></article>`; };
    return this.head('武器台') + `<p class="tip">三件武器都按${S.e.name}的样子打造，攻击方式各不相同。</p><div class="cards">${own.map(card).join('')}</div>${box.length ? `<h3 class="sub">箱子里收着的</h3><div class="cards">${box.map(card).join('')}</div>` : ''}`;
  },
  v_notes() {
    const k = Object.keys(G.kills || {});
    return `<header><h2>手记</h2><button class="x" data-a="close" aria-label="关闭">×</button></header><p class="tip">打倒过的怪物会出现在这里。它怎么攻击、怕什么，由你自己写下来。</p>` + (k.map(f => `<div class="row note"><img alt="" src="${this.icons['foe:' + f]}"><div><strong>${FOES[f].name}</strong><p>打倒 ${G.kills[f]} 次</p></div><textarea data-note="${f}" rows="2" maxlength="200" placeholder="写点什么">${esc(G.notes[f] || '')}</textarea></div>`).join('') || '<p>还是空白的。</p>');
  },
  v_map() { return `<header><h2>走过的地方</h2><div class="map-actions"><button class="alt" data-a="mapMode0">小圆</button><button class="alt" data-a="mapMode1">大方</button><button class="x" data-a="close" aria-label="关闭">×</button></div></header><canvas id="bigmap"></canvas><div class="map-bar"><span class="map-legend"><span><i class="foe"></i>敌人</span><span><i class="chest"></i>宝箱</span><span><i class="me"></i>自己</span><span><i class="home"></i>庇护所</span></span><p class="tip">${G.shelter.here ? '点去过的岛可乘气球前往，点空白处切回小圆地图。' : '按 H 可回家，点空白处切回小圆地图。'}</p></div>`; },
  v_pause() {
    const K = [['WASD / 方向键', '移动'], ['鼠标', '角色朝向跟随鼠标'], ['鼠标左键 / J', '攻击；身边没有怪物时用工具采集'], ['空格', '跳跃、跨越一格空隙或使用跳台'], ['鼠标右键', '点击翻滚，拖动旋转视角'], ['E', '互动，进出建筑'], ['C', '随身工作台：做工具和食物'], ['Q / R', '吃随身带的两种食物'], ['T', '点燃或收起火把'], ['G', '用锄头在主岛翻地，再按 E 播种、收割'], ['H', '回家（原地等待 3 秒）'], ['V', '消耗回城卷轴立即回家'], ['Ctrl + F', '全屏'], ['Z / X', '把视角转 90 度'], ['滚轮', '缩放视角'], ['屋内移动鼠标', '转头，左键使用家具；屋里有怪物时左键攻击']];
    return `<header><h2>暂停</h2><button class="x" data-a="close" aria-label="关闭">×</button></header><dl>${K.map(k => `<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('')}</dl><div class="end"><button data-a="close">继续</button><button class="alt" data-a="full">${document.fullscreenElement ? '退出全屏' : '全屏'}</button><button class="alt" data-a="music">音乐：${Music.on ? '开' : '关'}</button><button class="alt" data-a="sound">声音：${Sound.on ? '开' : '关'}</button><button class="alt" data-a="gfx">倒影：${Gfx.reflect ? '开' : '关'}</button><button class="alt" data-a="title">保存并回标题</button></div>`;
  },
  death(raid, lost) { setTimeout(() => { this.cur = 'death'; this.dm = { raid, lost }; $('#modal').hidden = false; this.render(); }, 1100); },
  v_death() { return `<header><h2>${this.dm.raid ? '没能守住' : '你倒下了'}</h2></header><p>${this.dm.raid ? '怪物散去了，庇护所受损，需要修理。' : '云把你送回了家。'}</p><p>${this.dm.lost.length ? '丢失：' + this.dm.lost.join('，') : '没有丢失东西。'}</p><div class="end"><button data-a="respawn">在家醒来</button></div>`; },
  act(e) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const S = G.shelter, D = b.dataset; Sound.play('ui');
    switch (D.a) {
      case 'close': return this.close(); case 'mapMode0': this.setMapMode(0); return; case 'mapMode1': this.setMapMode(1); return; case 'tab': this.tab = D.t; break;
      case 'ctab': this.ctab = D.t; break; case 'kit': Gear.make(D.k); save(); break; case 'cook': Gear.cook(D.k, this.bonus); break; case 'eat': Gear.eat(+D.i); break;
      case 'spin': this.spin = (this.spin || 0) + Math.PI * .75; break;
      case 'dress': { const v = D.v || null; if (v === G.wear[D.k]) break; const it = D.i != null ? G.box[+D.i] : null; if (it) G.box[+D.i] = null; Gear.put(D.k, v); if (it && G.wear[D.k] !== v) G.box[+D.i] = it; break; }
      case 'wield': { const it = D.i != null ? G.box[+D.i] : null; if (it) G.box[+D.i] = null; if (!Gear.wield(D.k) && it) G.box[+D.i] = it; break; }
      case 'stow': this.stow(this.carried()[+D.i]); break; case 'take': this.take(+D.i); break; case 'toss': this.toss = !this.toss; break;
      case 'stowAll': for (const it of this.carried()) if (it.t === 'res') { const left = Gear.stash({ t: 'res', k: it.k, n: it.n }); G.inv[it.k] = left; if (left) { toast('箱子满了'); break; } } save(); break;
      case 'sort': { const o = ['tool', 'wpn', 'wear', 'food', 'res'], L = G.box.filter(Boolean); G.box.fill(null); L.sort((a, b) => o.indexOf(a.t) - o.indexOf(b.t) || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0) || (b.n || 0) - (a.n || 0)).forEach(it => Gear.stash(it)); break; }
      case 'repair': S.repair(); break; case 'construct': if (S.construct(S.d.prints[+D.i])) { this.close(); return; } break; case 'fuse': S.fuse(+D.l); this.close(); return;
      case 'craft': { const T = TOOLS[D.k]; if (S.pay(T.cost)) { G.tools[D.k] = 1; if (S.d.track && S.d.track.tool === D.k) S.d.track = null; Sound.play('level'); toast('做好了' + T.name, null, 'tool:' + D.k); save(); } break; }
      case 'trackTool': if (S.d.track && S.d.track.tool === D.k) S.d.track = null; else { S.d.track = { tool: D.k }; this.close(); return; } break; case 'full': fullscreen(); break; case 'music': Music.on = !Music.on; break;
      case 'discardPrint': {
        const d = S.d, p = d.prints[+D.i];
        if (!p || !confirm('确定丢弃一张「' + CAT[p.id].name + '」图纸吗？' + (p.built ? '将失去免费换回的机会。' : ''))) return;
        d.prints.splice(+D.i, 1);
        if (samePrint(d.track, p) && !d.prints.some(x => !x.built && samePrint(x, p))) d.track = null;
        save();
        break;
      }
      case 'track': { const p = S.d.prints[+D.i]; if (samePrint(S.d.track, p)) S.d.track = null; else { S.d.track = { id: p.id, q: p.q }; this.close(); return; } break; }
      case 'free': { const i = S.d.animals.findIndex(a => a.k === D.k); S.d.animals.splice(i, 1); S.beasts.forEach(x => S.group.remove(x.m)); S.beasts = []; S.syncBeasts(); break; }
      case 'sleep': this.close(); sleep(); return;
      case 'sound': Sound.on = !Sound.on; break; case 'gfx': Gfx.reflect = !Gfx.reflect; break;
      case 'title': save(); location.reload(); return; case 'respawn': this.cur = null; $('#modal').hidden = true; respawn(); return;
    }
    this.render();
  },
  /* 身上 → 箱子 */
  stow(it) {
    if (!it) return; const left = Gear.stash(it.t === 'tool' ? { t: 'tool', k: it.k, id: it.id, dur: it.dur } : it.t === 'wear' ? { t: 'wear', k: it.k, id: it.id } : { t: it.t, k: it.k, n: Math.min(it.n, LIMIT[it.t]) }), put = Math.min(it.n || 1, LIMIT[it.t]) - left;
    if (put <= 0) { toast('箱子满了'); Sound.play('no'); return; } if (it.t === 'tool') delete G.gear[it.k]; else if (it.t === 'wear') G.wear[it.k] = null; else if (it.t === 'food') { const f = G.food[it.i]; f.n -= put; if (f.n <= 0) G.food[it.i] = null; } else G.inv[it.k] -= put; Gear.refresh(); save();
  },
  /* 箱子 → 身上；同类的工具、衣物和武器直接对调 */
  take(i) {
    const it = G.box[i]; if (!it) return; if (this.toss) { G.box[i] = null; save(); return; }
    if (it.t === 'res') { G.inv[it.k] = (G.inv[it.k] || 0) + it.n; G.box[i] = null; }
    else if (it.t === 'food') { const left = Gear.bag(it.k, it.n); if (left === it.n) { toast('身上最多带两种食物，每种 ' + CARRY + ' 份'); Sound.play('no'); return; } if (left) it.n = left; else G.box[i] = null; }
    else if (it.t === 'tool') { const o = G.gear[it.k]; G.gear[it.k] = { id: it.id, dur: it.dur }; G.box[i] = o ? { t: 'tool', k: it.k, ...o } : null; }
    else if (it.t === 'wear') { const o = G.wear[it.k]; G.wear[it.k] = it.id; G.box[i] = o ? { t: 'wear', k: it.k, id: o } : null; }
    else { const o = G.wear.wpn; G.wear.wpn = it.id; G.box[i] = { t: 'wpn', k: 'wpn', id: o }; G.player.equip(); }
    Gear.refresh(); save();
  },
  travel(e, cv, s) {
    if (!G.shelter.here || G.raid) return false;
    const r = cv.getBoundingClientRect(), X = (e.clientX - r.left - r.width / 2) / s, Y = (e.clientY - r.top - r.height / 2) / s, c = Math.cos(Cam.yaw), n = Math.sin(Cam.yaw), me = Track.here(), x = me.x + X * c + Y * n, z = me.z - X * n + Y * c;
    let b = null, bd = 18; for (const i of G.world.islands.values()) { const d = Math.hypot(i.cx - x, i.cz - z); if (i.seen && !i.home && d < bd) { bd = d; b = i; } }
    if (!b) return false;
    const t = b.list.filter(t => t.shown && !t.props.some(p => p.solid)).sort((p, q) => Math.hypot(p.x - b.cx, p.z - b.cz) - Math.hypot(q.x - b.cx, q.z - b.cz))[0];
    if (!t) return false;
    this.close(); warp(t.x, t.z); return true;
  }
};
const _v = new THREE.Vector3();
