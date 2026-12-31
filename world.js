/* Yuvi Land in 3D: the walkable town. Plain script, no build step; needs THREE r149 (its UMD build) first.
   app.js calls YuviWorld.create(root, hooks) and feeds it the houses from the shared data.
   Houses stand in a ring around a plaza with a lantern tower; each viewer walks their own character
   and sees everyone else's walking, jumping and dancing live, with their name and chat over their head.
   This file only draws and handles controls: it saves nothing. */
(() => {
'use strict';
const T = window.THREE;
const KIT = window.AvatarKit, SCN = window.TownScenery; /* avatar.js: the characters; scenery.js: the sky, light and cosy corners */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const frac = v => v - Math.floor(v);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
const FT = '"Baloo 2", Nunito, sans-serif', FB = 'Nunito, "Segoe UI", sans-serif';
const GOLD = '#ffc14d', ROSE = '#ff5f8f', INK = '#fff3e3';

function supported() {
  if (!T || !window.AvatarKit || !window.TownScenery) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/* ---------- pictures painted on canvases ---------- */
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function texOf(c, rep) { const t = new T.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; }
function shade(hex, k) { const n = parseInt(String(hex).slice(1), 16) || 0, f = v => Math.round(clamp(v * k, 0, 255)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function glowTex() {
  const c = cnv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.7)'); r.addColorStop(0.45, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return texOf(c);
}
function grassTex() {
  const c = cnv(256, 256), g = c.getContext('2d');
  g.fillStyle = '#5a9a64'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = Math.random(), s = 1 + Math.random() * 2;
    g.fillStyle = v < 0.55 ? 'rgba(28,72,44,.32)' : v < 0.9 ? 'rgba(140,200,130,.25)' : 'rgba(255,230,140,.3)';
    g.fillRect(Math.random() * 256, Math.random() * 256, s, s * (1 + Math.random() * 2.4));
  }
  return texOf(c, 70);
}
function stoneTex(base, gap) {
  const c = cnv(256, 256), g = c.getContext('2d');
  g.fillStyle = gap; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) {
    g.fillStyle = shade(base, 0.82 + Math.random() * 0.3);
    rrect(g, x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 8); g.fill();
  }
  return texOf(c, 1);
}
function windowTex(lit) {
  const c = cnv(64, 64), g = c.getContext('2d');
  g.fillStyle = lit ? '#fbe9c8' : '#c9bca8'; g.fillRect(0, 0, 64, 64);
  const r = g.createLinearGradient(0, 6, 0, 58);
  if (lit) { r.addColorStop(0, '#fff6cf'); r.addColorStop(1, '#ffbf45'); } else { r.addColorStop(0, '#2a5263'); r.addColorStop(1, '#14303c'); }
  g.fillStyle = r; g.fillRect(7, 7, 50, 50);
  g.fillStyle = lit ? 'rgba(130,70,10,.55)' : 'rgba(0,0,0,.35)'; g.fillRect(30, 7, 4, 50); g.fillRect(7, 30, 50, 4);
  return texOf(c);
}
/* a name board: big name, a small line under it */
function boardCanvas(name, sub, tone, dot) {
  const c = cnv(512, 168), g = c.getContext('2d');
  let fs = 62;
  g.font = `800 ${fs}px ${FT}`;
  let nw = g.measureText(name).width;
  while (nw > 430 && fs > 30) { fs -= 4; g.font = `800 ${fs}px ${FT}`; nw = g.measureText(name).width; }
  g.font = `700 33px ${FB}`;
  const sw = sub ? g.measureText(sub).width + (dot ? 28 : 0) : 0;
  const w = Math.min(500, Math.max(nw, sw) + 60), x = (512 - w) / 2, h = sub ? 154 : 96;
  rrect(g, x, 6, w, h, 28); g.fillStyle = 'rgba(6,22,28,.86)'; g.fill();
  g.lineWidth = 5; g.strokeStyle = tone; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${fs}px ${FT}`; g.fillStyle = INK; g.fillText(name, 256, 56);
  if (sub) {
    g.font = `700 33px ${FB}`; g.fillStyle = tone === INK ? '#b3cbcb' : tone;
    const tx = 256 + (dot ? 14 : 0);
    g.fillText(sub, tx, 120);
    if (dot) { g.beginPath(); g.arc(tx - sw / 2 + 2, 120, 9, 0, TAU); g.fillStyle = GOLD; g.fill(); }
  }
  return c;
}

/* ---------- geometry helpers ---------- */
/* [[geometry, '#colour'], ...] -> one geometry with vertex colours (draw it with vertexColors: true) */
function mergeCol(parts) {
  const gs = parts.map(([g, c]) => [g.index ? g.toNonIndexed() : g, new T.Color(c)]);
  let n = 0;
  for (const [g] of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of gs) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    for (let i = o; i < o + k; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
    o += k;
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.BufferAttribute(P, 3));
  m.setAttribute('normal', new T.BufferAttribute(N, 3));
  m.setAttribute('color', new T.BufferAttribute(C, 3));
  m.computeBoundingSphere();
  return m;
}
function mergeGeo(parts) {
  const gs = parts.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  let o = 0;
  for (const g of gs) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
    o += c;
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.BufferAttribute(P, 3));
  m.setAttribute('normal', new T.BufferAttribute(N, 3));
  m.setAttribute('uv', new T.BufferAttribute(U, 2));
  m.computeBoundingSphere();
  return m;
}
const bx = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);

/* house measurements: the door faces local +z, which points at the plaza */
const H = { w: 6.4, h: 4.3, d: 5.6, b: 0.35 };
const TOP = H.b + H.h;
const ROOFTOP = { gable: TOP + 2.8, round: TOP + 3.55 * 0.78, flat: TOP + 0.45 };
const SPACING = 11.6;
const ringR = slots => Math.max(42, (slots * SPACING) / TAU);
const DOOR_OUT = 5.0;

function create(root, hooks) {
  hooks = hooks || {};
  const cv = root.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, COARSE ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x8f6f9a, 1);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, 1, 0.5, 900);
  camera.position.set(0, 34, 80);
  const lookCur = new T.Vector3(0, 6, 0);
  camera.lookAt(lookCur);

  /* sunset light: a low warm sun with soft shadows near you (not on phones), the pink sky, a cool fill */
  let SH = !COARSE;
  const LT = SCN.lights(T, scene, renderer, { shadows: SH, span: 44 });
  KIT.quality(COARSE ? 0.7 : 1);
  const avMat = COARSE ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02, side: T.DoubleSide });

  const glow = glowTex();
  const lamCache = new Map();
  const lam = c => { let m = lamCache.get(c); if (!m) { m = new T.MeshLambertMaterial({ color: c }); lamCache.set(c, m); } return m; };
  const basic = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });
  const pointsMat = (size, o = {}) => new T.PointsMaterial({ size, map: glow, transparent: true, depthWrite: false, vertexColors: true, blending: T.AdditiveBlending, ...o });
  const roadT = stoneTex('#9aa1ab', '#4a525b'), plazaT = stoneTex('#c9ab86', '#6d5c4d');
  const M = {
    shadow: basic(0x000000, { transparent: true, opacity: 0.26, depthWrite: false }),
    plinth: lam('#7b6a5c'), walk: lam('#b09c86'), chimney: lam('#6b5b53'), tank: lam('#3d4d56'), pot: lam('#b5653a'), bush: lam('#3f914f'),
    doorway: basic('#ffd88a'), lampOn: basic('#ffbb4a'), lampOff: lam('#40545a'),
    winLit: new T.MeshBasicMaterial({ map: windowTex(true) }), winDark: new T.MeshLambertMaterial({ map: windowTex(false) }),
    ribbon: new T.MeshLambertMaterial({ color: ROSE, emissive: '#4a0820' }),
    beam: basic(GOLD, { transparent: true, opacity: 0.13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }),
    ring: basic(GOLD, { transparent: true, opacity: 0.7, depthWrite: false }),
    pole: lam('#2f2c33'), dark: basic('#1a1410'),
    grass: new T.MeshLambertMaterial({ map: SCN.grassTex(T) }), trim: new T.MeshLambertMaterial({ vertexColors: true }),
    road: new T.MeshLambertMaterial({ map: roadT }),
    plaza: new T.MeshLambertMaterial({ map: plazaT }),
    bulbs: pointsMat(1.1), glows: pointsMat(4.6), lanterns: pointsMat(2.6),
    flowers: new T.PointsMaterial({ size: 0.42, map: glow, transparent: true, depthWrite: false, vertexColors: true }),
    flies: pointsMat(0.7)
  };

  /* ---------- the sky at sunset, with the moon and the first stars (scenery.js) ---------- */
  const SKY = SCN.sky(T, scene, { fog: 0x8f6f9a, near: 75, far: 270, rm: RM });

  /* ---------- the countdown above the tower ---------- */
  const clockC = cnv(1024, 400), clockT = texOf(clockC);
  const clock = new T.Sprite(new T.SpriteMaterial({ map: clockT, transparent: true, depthWrite: false, fog: false }));
  clock.position.set(0, 27, 0); clock.scale.set(22, (22 * 400) / 1024, 1);
  scene.add(clock);
  let clockMain = '', clockSub = '';
  function setClock(main, sub) {
    if (main === clockMain && sub === clockSub) return;
    clockMain = main; clockSub = sub;
    const g = clockC.getContext('2d');
    g.clearRect(0, 0, 1024, 400);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 66px ${FT}`; g.fillStyle = '#ff9fb8'; g.fillText('Yuvi Land', 512, 58);
    g.save(); g.shadowColor = 'rgba(255,193,77,.85)'; g.shadowBlur = 36;
    g.font = `800 200px ${FT}`; g.fillStyle = INK; g.fillText(main, 512, 214);
    g.restore();
    g.font = `800 64px ${FB}`; g.fillStyle = GOLD; g.fillText(sub, 512, 354);
    clockT.needsUpdate = true;
  }
  setClock('2027', '');

  /* ---------- the land: ground, roads, plaza, tower, lights, trees ---------- */
  let R = 0, slots = 24, env = null, obst = [], propFx = null, treeFx = null, bulbGeo = null, bulbBase = null, flyGeo = null, flyBase = null;
  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(), tmpP = new T.Vector3(), UP = new T.Vector3(0, 1, 0), tmpC = new T.Color();
  function buildEnv(radius) {
    if (env) { scene.remove(env); env.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    R = radius; env = new T.Group(); obst = [];
    const add = (geo, mat) => { const m = new T.Mesh(geo, mat); env.add(m); return m; };
    M.grass.map.repeat.set(34, 34);
    add(new T.CircleGeometry(170, 72).rotateX(-Math.PI / 2), M.grass);
    roadT.repeat.set((2 * (R - 6.2)) / 2.6, (2 * (R - 6.2)) / 2.6);
    add(new T.RingGeometry(R - 11, R - 6.2, 160, 1).rotateX(-Math.PI / 2).translate(0, 0.03, 0), M.road);
    plazaT.repeat.set(11, 11);
    add(new T.CircleGeometry(14, 56).rotateX(-Math.PI / 2).translate(0, 0.04, 0), M.plaza);
    add(new T.RingGeometry(14, 14.7, 56).rotateX(-Math.PI / 2).translate(0, 0.05, 0), lam('#6d5c4d'));
    const spokes = [];
    for (let k = 0; k < 4; k++) { const len = R - 11 - 14.3; spokes.push(bx(3.2, 0.06, len, 0, 0.035, 14.3 + len / 2).rotateY((k * Math.PI) / 2)); }
    add(mergeGeo(spokes), M.walk);

    /* the lantern tower */
    add(mergeGeo([new T.CylinderGeometry(3.0, 3.4, 0.8, 18).translate(0, 0.4, 0), new T.CylinderGeometry(2.2, 2.4, 0.6, 18).translate(0, 1.1, 0)]), lam('#8a7766'));
    add(new T.CylinderGeometry(0.32, 0.42, 13, 10).translate(0, 7.9, 0), M.pole);
    add(mergeGeo([new T.CylinderGeometry(2.0, 1.8, 0.4, 8).translate(0, 17.1, 0), new T.CylinderGeometry(1.5, 1.7, 0.35, 8).translate(0, 13.95, 0), new T.ConeGeometry(0.6, 1.3, 8).translate(0, 17.95, 0)]), lam('#3b2a20'));
    add(new T.CylinderGeometry(1.7, 1.35, 2.8, 8).translate(0, 15.5, 0), M.lampOn);
    const tg = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffb43b', transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    tg.position.set(0, 15.5, 0); tg.scale.set(16, 16, 1); env.add(tg);
    obst.push({ x: 0, z: 0, r: 3.4 });

    /* string lights: tower to the plaza rim, and between the lamps along the road */
    const posts = [], wires = [], bp = [], bc = [], glowP = [], glowC = [], pal = [GOLD, ROSE, '#7ed6c9', '#8fc3ff', '#c3b1ff'].map(c => new T.Color(c));
    const strand = (a, b, sag, n, k) => {
      let prev = null;
      for (let s = 0; s <= n; s++) {
        const t = s / n, p = new T.Vector3().lerpVectors(a, b, t);
        p.y -= Math.sin(t * Math.PI) * sag;
        if (prev) wires.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        prev = p;
        if (s > 0 && s < n) { bp.push(p.x, p.y - 0.15, p.z); const c = pal[(k + s) % pal.length]; bc.push(c.r, c.g, c.b); }
      }
    };
    const top = new T.Vector3(0, 13.4, 0);
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * TAU, px = Math.sin(a) * 14.3, pz = Math.cos(a) * 14.3;
      posts.push(new T.CylinderGeometry(0.09, 0.12, 3.6, 6).translate(px, 1.8, pz));
      obst.push({ x: px, z: pz, r: 0.3 });
      strand(top, new T.Vector3(px, 3.55, pz), 1.6, 14, k);
    }
    const RL = R - 11.8, heads = [], lampPos = [];
    for (let k = 0; k < 12; k++) {
      const a = ((k + 0.5) / 12) * TAU, px = Math.sin(a) * RL, pz = Math.cos(a) * RL;
      posts.push(new T.CylinderGeometry(0.12, 0.16, 4.6, 6).translate(px, 2.3, pz), new T.ConeGeometry(0.48, 0.42, 4).translate(px, 5.38, pz));
      heads.push(bx(0.55, 0.7, 0.55, px, 4.82, pz));
      glowP.push(px, 4.82, pz); glowC.push(1, 0.72, 0.32);
      obst.push({ x: px, z: pz, r: 0.35 });
      lampPos.push(new T.Vector3(px, 4.7, pz));
    }
    for (let k = 0; k < 12; k++) strand(lampPos[k], lampPos[(k + 1) % 12], 1.1, 12, k * 3);
    add(mergeGeo(posts), M.pole);
    add(mergeGeo(heads), M.lampOn);
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
    env.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x0b1a1f })));
    bulbGeo = new T.BufferGeometry();
    bulbGeo.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
    bulbGeo.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
    bulbBase = Float32Array.from(bc);
    env.add(new T.Points(bulbGeo, M.bulbs));
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.Float32BufferAttribute(glowP, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(glowC, 3));
    env.add(new T.Points(gg, M.glows));

    /* the shapes so far stand in the light: they cast shadows and catch them */
    if (SH) env.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !(o.geometry.type === 'CircleGeometry' || o.geometry.type === 'RingGeometry' || o.material === M.walk || o.material === M.lampOn); } });
    /* the cosy corners on the lawn: a chill zone with a campfire, the pond, good vibes, the welcome arch (scenery.js) */
    propFx = SCN.props(T, { town: 'Yuvi Land', rq: 23.5, lanes: [18, R - 14], shadows: SH, rm: RM });
    env.add(propFx.group);
    obst.push(...propFx.obst);
    const inZone = (x, z, pad = 0) => propFx.zones.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + pad) ** 2);
    /* trees: a ring behind the houses and a few on the inner lawn */
    const r = rng(11), trees = [];
    const clear = (x, z, m) => !trees.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < m * m) && !inZone(x, z, 2.2);
    for (let i = 0; trees.length < 90 && i < 600; i++) {
      const a = r() * TAU, rad = R + 6.5 + r() * 22, x = Math.sin(a) * rad, z = Math.cos(a) * rad;
      if (clear(x, z, 3.2)) trees.push({ x, z, s: 0.85 + r() * 0.6, rot: r() * TAU, k: r() < 0.45 ? 2 : r() < 0.25 ? 1 : 0 });
    }
    for (let i = 0; trees.length < 116 && i < 600; i++) {
      const a = r() * TAU, rad = 18.5 + r() * (R - 32), x = Math.sin(a) * rad, z = Math.cos(a) * rad;
      const nearSpoke = Math.abs(Math.sin(2 * a)) * rad < 3.4;
      if (!nearSpoke && clear(x, z, 4) && Math.abs(rad - RL) > 2.2) trees.push({ x, z, s: 0.7 + r() * 0.45, rot: r() * TAU, k: r() < 0.38 ? 1 : 0 });
    }
    /* fairy lights on the trees closest to the plaza */
    trees.filter(t => Math.hypot(t.x, t.z) < 30).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 7).forEach(t => { t.lit = true; });
    trees.forEach(t => obst.push({ x: t.x, z: t.z, r: 0.45 * t.s + 0.2 }));
    treeFx = SCN.trees(T, trees, { shadows: SH, rm: RM });
    env.add(treeFx.group);

    /* flowers in the grass, fireflies above it */
    const fp = [], fc = [], fpal = ['#ff9fb8', '#ffd36b', '#ffffff', '#c3b1ff', '#ff7b6b'].map(c => new T.Color(c));
    for (let i = 0; i < 700; i++) {
      const inner = i < 300, a = r() * TAU, rad = inner ? 15.5 + r() * (R - 28) : R + 4.5 + r() * 26;
      if (inner && Math.abs(Math.sin(2 * a)) * rad < 2.2) continue;
      if (inZone(Math.sin(a) * rad, Math.cos(a) * rad, 0.5)) continue;
      fp.push(Math.sin(a) * rad, 0.12, Math.cos(a) * rad);
      const c = fpal[Math.floor(r() * fpal.length)]; fc.push(c.r, c.g, c.b);
    }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(fc, 3));
    env.add(new T.Points(fg, M.flowers));
    const yp = [], yc = [];
    for (let i = 0; i < 80; i++) { const a = r() * TAU, rad = 16 + r() * (R + 10); yp.push(Math.sin(a) * rad, 0.6 + r() * 2.4, Math.cos(a) * rad); yc.push(0.85, 1, 0.45); }
    flyGeo = new T.BufferGeometry(); flyGeo.setAttribute('position', new T.Float32BufferAttribute(yp, 3)); flyGeo.setAttribute('color', new T.Float32BufferAttribute(yc, 3));
    flyBase = Float32Array.from(yp);
    env.add(new T.Points(flyGeo, M.flies));
    scene.add(env);
  }

  /* ---------- houses ---------- */
  const G = {
    shadow: new T.CircleGeometry(5.4, 28).rotateX(-Math.PI / 2).translate(0, 0.02, 0),
    plinth: bx(6.9, H.b, 6.1, 0, H.b / 2, 0),
    walk: mergeGeo([bx(2.1, 0.2, 1.0, 0, 0.1, H.d / 2 + 0.75), bx(1.9, 0.06, 3.2, 0, 0.03, H.d / 2 + 2.85)]),
    body: bx(H.w, H.h, H.d, 0, H.b + H.h / 2, 0),
    gable: (() => { const s = new T.Shape(); s.moveTo(-3.75, 0); s.lineTo(3.75, 0); s.lineTo(0, 2.8); s.lineTo(-3.75, 0); return new T.ExtrudeGeometry(s, { depth: 6.3, bevelEnabled: false }).translate(0, TOP, -3.15); })(),
    round: new T.CylinderGeometry(3.55, 3.55, 6.2, 20, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.78, 1).translate(0, TOP, 0),
    flat: mergeGeo([bx(6.95, 0.45, 6.15, 0, TOP + 0.225, 0), bx(6.95, 0.55, 0.22, 0, TOP + 0.72, 2.97), bx(6.95, 0.55, 0.22, 0, TOP + 0.72, -2.97), bx(0.22, 0.55, 6.15, 3.37, TOP + 0.72, 0), bx(0.22, 0.55, 6.15, -3.37, TOP + 0.72, 0)]),
    chimney: bx(0.75, 1.9, 0.75, 1.9, TOP + 1.3, -1.3),
    finial: new T.SphereGeometry(0.38, 12, 8).translate(0, ROOFTOP.round + 0.25, 2.2),
    tank: new T.CylinderGeometry(0.75, 0.75, 1.3, 12).translate(1.8, TOP + 1.1, -1.4),
    pot: new T.CylinderGeometry(0.38, 0.3, 0.55, 10).translate(-2.3, TOP + 0.72, 1.6),
    bush: new T.SphereGeometry(0.62, 10, 8).translate(-2.3, TOP + 1.4, 1.6),
    door: bx(1.4, 2.5, 0.16, 0.7, 0, 0),
    doorway: bx(1.36, 2.46, 0.05, 0, H.b + 1.25, H.d / 2 - 0.01),
    wins: mergeGeo([bx(1.35, 1.25, 0.1, -1.95, 2.95, H.d / 2 + 0.04), bx(1.35, 1.25, 0.1, 1.95, 2.95, H.d / 2 + 0.04), bx(0.1, 1.25, 1.35, -H.w / 2 - 0.04, 2.95, 0), bx(0.1, 1.25, 1.35, H.w / 2 + 0.04, 2.95, 0)]),
    lamp: bx(0.36, 0.5, 0.36, 1.25, 2.6, H.d / 2 + 0.22),
    bands: mergeGeo([bx(H.w + 0.08, H.h + 0.06, 0.8, 0, H.b + H.h / 2, 0), bx(H.w + 0.08, 0.7, H.d + 0.08, 0, TOP - 0.45, 0)]),
    bow: mergeGeo([new T.TorusGeometry(0.85, 0.27, 8, 18).rotateZ(0.6).translate(-0.75, 0.6, 0), new T.TorusGeometry(0.85, 0.27, 8, 18).rotateZ(-0.6).translate(0.75, 0.6, 0), new T.SphereGeometry(0.42, 12, 8).translate(0, 0.4, 0)]),
    beam: new T.CylinderGeometry(1.25, 1.25, 80, 18, 1, true).translate(0, 40 + TOP, 0),
    ring: new T.RingGeometry(1.0, 1.5, 40).rotateX(-Math.PI / 2).translate(0, 0.08, DOOR_OUT),
    /* white window frames and sills, flower boxes under the front windows, and a frame round the door */
    trim: (() => {
      const W = '#f1e8da', P = [], fz = H.d / 2, fl = ['#ff8fb8', '#ffd34d', '#ffffff', '#c3b1ff', '#ff7b6b'];
      for (const x of [-1.95, 1.95]) {
        P.push([bx(1.58, 0.13, 0.16, x, 3.64, fz + 0.06), W], [bx(1.74, 0.1, 0.32, x, 2.27, fz + 0.12), W], [bx(0.13, 1.4, 0.16, x - 0.74, 2.95, fz + 0.06), W], [bx(0.13, 1.4, 0.16, x + 0.74, 2.95, fz + 0.06), W], [bx(0.06, 1.25, 0.12, x, 2.95, fz + 0.08), W], [bx(1.35, 0.06, 0.12, x, 2.95, fz + 0.08), W]);
        P.push([bx(1.5, 0.32, 0.34, x, 2.02, fz + 0.2), '#7a4a2b']);
        for (let i = 0; i < 6; i++) P.push([new T.SphereGeometry(0.13, 8, 6).translate(x - 0.6 + i * 0.24, 2.27, fz + 0.22 + (i % 2) * 0.06), fl[i % 5]], [new T.SphereGeometry(0.11, 8, 6).translate(x - 0.5 + i * 0.22, 2.24, fz + 0.12), '#4f8a3c']);
      }
      for (const s of [-1, 1]) {
        const x = s * (H.w / 2 + 0.06);
        P.push([bx(0.16, 0.13, 1.58, x, 3.64, 0), W], [bx(0.3, 0.1, 1.74, x + s * 0.08, 2.27, 0), W], [bx(0.16, 1.4, 0.13, x, 2.95, -0.74), W], [bx(0.16, 1.4, 0.13, x, 2.95, 0.74), W]);
      }
      P.push([bx(1.78, 0.18, 0.18, 0, H.b + 2.56, fz + 0.06), W], [bx(0.18, 2.5, 0.18, -0.8, H.b + 1.25, fz + 0.06), W], [bx(0.18, 2.5, 0.18, 0.8, H.b + 1.25, fz + 0.06), W]);
      return mergeCol(P);
    })()
  };
  const houses = new Map();
  let bodies = [];
  const angleOf = spot => ((spot + 0.5) / slots) * TAU;
  const sigOf = h => [h.key, h.name, h.sub, h.dot ? 1 : 0, h.wall, h.roof, h.door, h.rs, h.wrapped ? 1 : 0, h.mine ? 1 : 0].join('|');
  function signFor(h) {
    const tone = h.mine ? GOLD : h.wrapped ? ROSE : INK;
    const c = boardCanvas(String(h.name || 'Friend'), String(h.sub || ''), tone, !!h.dot);
    const s = new T.Sprite(new T.SpriteMaterial({ map: texOf(c), transparent: true, depthWrite: false }));
    s.scale.set(6.8, (6.8 * c.height) / c.width, 1);
    return s;
  }
  function buildHouse(h) {
    const g = new T.Group(), parts = [];
    const add = (geo, mat, pick) => { const m = new T.Mesh(geo, mat); g.add(m); if (pick) { m.userData.spot = h.spot; parts.push(m); } return m; };
    const rs = ROOFTOP[h.rs] ? h.rs : 'gable', roofM = lam(h.roof || '#c2385a');
    if (!SH) add(G.shadow, M.shadow);
    add(G.plinth, M.plinth);
    add(G.trim, M.trim);
    add(G.walk, M.walk);
    add(G.body, lam(h.wall || '#ff8fab'), true);
    if (rs === 'gable') { add(G.gable, roofM, true); add(G.chimney, M.chimney); }
    else if (rs === 'round') { add(G.round, roofM, true); add(G.finial, h.wrapped ? roofM : M.lampOn); add(G.chimney, M.chimney); }
    else { add(G.flat, roofM, true); add(G.tank, M.tank); add(G.pot, M.pot); add(G.bush, M.bush); }
    const pivot = new T.Group();
    pivot.position.set(-0.7, H.b + 1.25, H.d / 2 + 0.09);
    pivot.add(new T.Mesh(G.door, lam(h.door || '#5b3a29')));
    g.add(pivot);
    add(G.doorway, M.doorway);
    add(G.wins, h.wrapped ? M.winDark : M.winLit);
    add(G.lamp, h.wrapped ? M.lampOff : M.lampOn);
    if (h.wrapped) { add(G.bands, M.ribbon); add(G.bow, M.ribbon).position.y = ROOFTOP[rs] - 0.05; }
    let beam = null, ring = null;
    if (h.mine) { beam = add(G.beam, M.beam); ring = add(G.ring, M.ring); }
    const sign = signFor(h);
    sign.position.y = (rs === 'flat' ? TOP + 2.0 : ROOFTOP[rs]) + 2.2;
    g.add(sign);
    if (SH) g.traverse(o => { if (o.isMesh && !o.material.transparent && o.material !== M.doorway && o.material !== M.lampOn && o.material !== M.winLit) { o.castShadow = true; o.receiveShadow = true; } });
    return { g, parts, pivot, sign, beam, ring, h, sig: sigOf(h), open: 0, x: 0, z: 0, rot: 0, dx: 0, dz: 0 };
  }
  function place(rec) {
    const a = angleOf(rec.h.spot);
    rec.x = Math.sin(a) * R; rec.z = Math.cos(a) * R; rec.rot = a + Math.PI;
    rec.g.position.set(rec.x, 0, rec.z); rec.g.rotation.y = rec.rot;
    rec.dx = Math.sin(a) * (R - DOOR_OUT); rec.dz = Math.cos(a) * (R - DOOR_OUT);
  }
  function dropHouse(rec) {
    scene.remove(rec.g);
    rec.sign.material.map.dispose(); rec.sign.material.dispose();
    if (near === rec) setNear(null);
  }
  /* the little glow around every lit door lantern, drawn as one set of points */
  const lanternGeo = new T.BufferGeometry();
  scene.add(new T.Points(lanternGeo, M.lanterns));
  function refreshLanterns() {
    const p = [], c = [];
    for (const rec of houses.values()) {
      if (rec.h.wrapped) continue;
      const cs = Math.cos(rec.rot), sn = Math.sin(rec.rot), lx = 1.25, lz = H.d / 2 + 0.22;
      p.push(rec.x + lx * cs + lz * sn, 2.6, rec.z - lx * sn + lz * cs); c.push(1, 0.7, 0.3);
    }
    lanternGeo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    lanternGeo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    lanternGeo.computeBoundingSphere();
  }
  function setHouses(list) {
    list = Array.isArray(list) ? list.filter(h => h && Number.isInteger(h.spot) && h.spot >= 0) : [];
    const need = Math.max(24, list.length + 3, ...list.map(h => h.spot + 1));
    if (need !== slots || !env) { slots = need; buildEnv(ringR(slots)); for (const rec of houses.values()) place(rec); }
    const seen = new Set();
    for (const h of list) {
      seen.add(h.spot);
      const old = houses.get(h.spot), sig = sigOf(h);
      if (old && old.sig === sig) { old.h = h; continue; }
      const wasWrapped = old ? old.h.wrapped : null;
      if (old) dropHouse(old);
      const rec = buildHouse(h);
      houses.set(h.spot, rec); place(rec); scene.add(rec.g);
      if (old) rec.open = old.open;
      if (wasWrapped && !h.wrapped) unwrapFx(rec);
    }
    for (const [spot, rec] of houses) if (!seen.has(spot)) { dropHouse(rec); houses.delete(spot); }
    bodies = [];
    for (const rec of houses.values()) bodies.push(...rec.parts);
    refreshLanterns();
  }

  /* ---------- characters: yours, and everyone else walking the town ----------
     Everyone dresses their own character in the studio (avatar.js builds it from their look code). Parts in the same
     colours are built once and shared, and every character uses one material, so a crowd stays light. */
  const shadowG = new T.CircleGeometry(0.75, 20).rotateX(-Math.PI / 2);
  function makeAv() {
    const g = new T.Group();
    const tagC = cnv(256, 72), tagT = texOf(tagC);
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tagT, transparent: true, depthWrite: false }));
    tag.position.y = 3.55; tag.scale.set(2.7, 0.76, 1); g.add(tag);
    const shadow = new T.Mesh(shadowG, M.shadow);
    scene.add(g, shadow);
    const a = { g, tag, tagC, tagT, shadow, rig: null, key: '', name: '', bub: null, bubUntil: 0, src: {} };
    setRig(a, KIT.resolve({}));
    return a;
  }
  function setRig(a, look) {
    if (a.rig && a.key === look.key) return;
    if (a.rig) a.g.remove(a.rig.root);
    const R = KIT.build(T, look, avMat);
    a.rig = R; a.key = look.key;
    Object.assign(a, { legN: R.legN, legP: R.legP, armN: R.armN, armP: R.armP, torso: R.torso, head: R.head, skirt: R.skirt });
    a.g.add(R.root);
    if (SH) for (const m of R.meshes) { m.castShadow = true; m.receiveShadow = true; }
    a.tag.position.y = R.top + 0.45;
    if (a.bub) a.bub.position.y = R.top + 0.85;
  }
  /* o: { lk, av, shirt, scarf } from the town: the saved look, or the old character in the colours of their house */
  function lookAv(a, o) {
    if (!o || !('lk' in o || 'av' in o || o.shirt || o.scarf)) return;
    for (const k of ['lk', 'av', 'shirt', 'scarf']) if (k in o) a.src[k] = o[k];
    setRig(a, KIT.resolve(a.src));
  }
  function tagAv(a, name) {
    if (name === a.name) return;
    a.name = name;
    const g = a.tagC.getContext('2d');
    g.clearRect(0, 0, 256, 72); g.font = `800 40px ${FT}`;
    const w = Math.min(244, g.measureText(name).width + 34);
    rrect(g, 128 - w / 2, 6, w, 58, 22); g.fillStyle = 'rgba(6,22,28,.78)'; g.fill();
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 37);
    a.tagT.needsUpdate = true;
  }
  /* a chat bubble over someone's head for a few seconds */
  function bubble(a, text) {
    if (!a.bub) {
      a.bubC = cnv(512, 256); a.bubT = texOf(a.bubC);
      a.bub = new T.Sprite(new T.SpriteMaterial({ map: a.bubT, transparent: true, depthWrite: false }));
      a.bub.center.set(0.5, 0); a.bub.position.y = a.rig ? a.rig.top + 0.85 : 3.95; a.bub.scale.set(5, 2.5, 1); a.g.add(a.bub);
    }
    const g = a.bubC.getContext('2d'), MAXW = 430, LH = 42;
    g.clearRect(0, 0, 512, 256); g.font = `700 34px ${FB}`;
    const lines = []; let cur = '', more = false;
    const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
    for (let i = 0; i < words.length; i++) {
      let w = words[i];
      while (g.measureText(w).width > MAXW) { let k = w.length - 1; while (k > 1 && g.measureText(w.slice(0, k)).width > MAXW) k--; words.splice(i + 1, 0, w.slice(k)); w = w.slice(0, k); }
      const nx = cur ? cur + ' ' + w : w;
      if (g.measureText(nx).width > MAXW && cur) { lines.push(cur); cur = w; if (lines.length === 3) { more = true; break; } } else cur = nx;
    }
    if (!more && cur) lines.push(cur);
    if (more) { let l = lines[2]; while (l.length > 1 && g.measureText(l + '…').width > MAXW) l = l.slice(0, -1); lines[2] = l + '…'; }
    if (!lines.length) return;
    const w = Math.min(500, Math.max(...lines.map(l => g.measureText(l).width)) + 48), h = lines.length * LH + 28, y0 = 256 - h - 20;
    g.fillStyle = 'rgba(255,251,238,.97)';
    rrect(g, 256 - w / 2, y0, w, h, 26); g.fill();
    g.beginPath(); g.moveTo(240, y0 + h - 2); g.lineTo(256, y0 + h + 17); g.lineTo(272, y0 + h - 2); g.closePath(); g.fill();
    g.fillStyle = '#17242b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, 256, y0 + 14 + LH * i + LH / 2 + 1));
    a.bubT.needsUpdate = true;
    a.bub.material.opacity = 1; a.bub.visible = true;
    a.bubUntil = performance.now() + 4500 + Math.min(4000, String(text).length * 60);
  }
  function bubbleTick(a, now) {
    if (!a.bub || !a.bub.visible) return;
    const left = a.bubUntil - now;
    if (left <= 0) a.bub.visible = false; else a.bub.material.opacity = Math.min(1, left / 400);
  }
  const av = makeAv();
  function setMe(o) {
    o = o || {};
    if ('spot' in o) homeSpot = Number.isInteger(o.spot) ? o.spot : null;
    lookAv(av, o);
    tagAv(av, String(o.name || 'You').slice(0, 24));
  }
  setMe({});

  /* ---------- fireworks ---------- */
  const FW = { max: 3200, n: 0, rockets: [], labels: [], flashes: [] };
  FW.pos = new Float32Array(FW.max * 3); FW.col = new Float32Array(FW.max * 3); FW.base = new Float32Array(FW.max * 3);
  FW.vel = new Float32Array(FW.max * 3); FW.life = new Float32Array(FW.max); FW.maxl = new Float32Array(FW.max);
  FW.geo = new T.BufferGeometry();
  FW.geo.setAttribute('position', new T.BufferAttribute(FW.pos, 3).setUsage(T.DynamicDrawUsage));
  FW.geo.setAttribute('color', new T.BufferAttribute(FW.col, 3).setUsage(T.DynamicDrawUsage));
  FW.geo.setDrawRange(0, 0);
  const fwPts = new T.Points(FW.geo, pointsMat(2.7, { fog: false }));
  fwPts.frustumCulled = false;
  scene.add(fwPts);
  function addP(x, y, z, vx, vy, vz, r, g, b, life) {
    if (FW.n >= FW.max) return;
    const i = FW.n++, j = i * 3;
    FW.pos[j] = x; FW.pos[j + 1] = y; FW.pos[j + 2] = z;
    FW.vel[j] = vx; FW.vel[j + 1] = vy; FW.vel[j + 2] = vz;
    FW.base[j] = r; FW.base[j + 1] = g; FW.base[j + 2] = b;
    FW.life[i] = FW.maxl[i] = life;
  }
  function killP(i) {
    const l = --FW.n;
    if (i === l) return;
    const j = i * 3, k = l * 3;
    for (let o = 0; o < 3; o++) { FW.pos[j + o] = FW.pos[k + o]; FW.vel[j + o] = FW.vel[k + o]; FW.base[j + o] = FW.base[k + o]; FW.col[j + o] = FW.col[k + o]; }
    FW.life[i] = FW.life[l]; FW.maxl[i] = FW.maxl[l];
  }
  const fwC = new T.Color();
  function launch(p, label, vol) {
    p = p || {};
    const x = frac(Number(p.x) || 0), a = x * TAU;
    const hgt = clamp(46 - clamp(Number(p.y) || 0.3, 0, 1) * 36, 16, 48);
    const rad = Number.isFinite(+p.r) && p.r !== null && p.r !== undefined ? clamp(+p.r, 0, 70) : 10 + 16 * frac(x * 7.31);
    const hue = clamp(Number(p.h) || 0, 0, 360);
    const x1 = Math.sin(a) * rad, z1 = Math.cos(a) * rad;
    FW.rockets.push({ x0: x1 * 0.9 + (Math.random() - 0.5) * 3, z0: z1 * 0.9 + (Math.random() - 0.5) * 3, x1, z1, y1: hgt, t: 0, dur: 1.0 + Math.random() * 0.3, hue, c: new T.Color().setHSL(hue / 360, 1, 0.75), label: label || null, vol: vol || 0 });
    if (vol) hooks.sound?.('whistle', vol);
  }
  function burst(x, y, z, hue, label, vol, n) {
    n = n || (RM ? 36 : 120);
    const ring = Math.random() < 0.3;
    for (let k = 0; k < n; k++) {
      let dx, dy, dz;
      if (ring) { const a = (k / n) * TAU; dx = Math.cos(a); dy = Math.sin(a) * 0.3 + (Math.random() - 0.5) * 0.1; dz = Math.sin(a); }
      else { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u); dx = s * Math.cos(a); dy = u; dz = s * Math.sin(a); }
      const sp = ring ? 18 : 8 + Math.random() * 12, white = Math.random() < 0.12;
      fwC.setHSL(frac((hue + Math.random() * 40 - 20) / 360), 1, 0.62);
      addP(x, y, z, dx * sp, dy * sp, dz * sp, white ? 1 : fwC.r, white ? 1 : fwC.g, white ? 0.9 : fwC.b, 1.3 + Math.random() * 1.0);
    }
    const f = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color().setHSL(hue / 360, 1, 0.7), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    f.position.set(x, y, z); f.scale.set(30, 30, 1); scene.add(f);
    FW.flashes.push({ s: f, life: 0.5 });
    if (label) addLabel(label, x, y + 4, z);
    if (vol) { const d = camera.position.distanceTo(tmpP.set(x, y, z)); hooks.sound?.('pop', vol * clamp(60 / (d + 20), 0.25, 1.2)); }
  }
  function addLabel(text, x, y, z) {
    const c = cnv(256, 64), g = c.getContext('2d');
    g.font = `800 36px ${FB}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.fillStyle = INK; g.fillText(String(text).slice(0, 24), 128, 32);
    const s = new T.Sprite(new T.SpriteMaterial({ map: texOf(c), transparent: true, depthWrite: false, fog: false }));
    s.position.set(x, y, z); s.scale.set(9, 2.25, 1); scene.add(s);
    FW.labels.push({ s, life: 2.6 });
  }
  function stepFW(dt) {
    for (let k = FW.rockets.length - 1; k >= 0; k--) {
      const r = FW.rockets[k];
      r.t += dt / r.dur;
      const t = Math.min(1, r.t), e = 1 - Math.pow(1 - t, 2.2);
      const x = r.x0 + (r.x1 - r.x0) * e, y = 1 + (r.y1 - 1) * e, z = r.z0 + (r.z1 - r.z0) * e;
      addP(x, y, z, (Math.random() - 0.5) * 0.8, -2, (Math.random() - 0.5) * 0.8, r.c.r * 0.8, r.c.g * 0.8, r.c.b * 0.8, 0.35);
      if (r.t >= 1) { FW.rockets.splice(k, 1); burst(x, y, z, r.hue, r.label, r.vol); }
    }
    const drag = Math.exp(-1.5 * dt);
    let i = 0;
    while (i < FW.n) {
      FW.life[i] -= dt;
      if (FW.life[i] <= 0) { killP(i); continue; }
      const j = i * 3;
      FW.vel[j] *= drag; FW.vel[j + 1] = FW.vel[j + 1] * drag - 5.5 * dt; FW.vel[j + 2] *= drag;
      FW.pos[j] += FW.vel[j] * dt; FW.pos[j + 1] += FW.vel[j + 1] * dt; FW.pos[j + 2] += FW.vel[j + 2] * dt;
      const a = FW.life[i] / FW.maxl[i], f = a * a * (a < 0.3 && Math.random() < 0.4 ? 0.3 : 1);
      FW.col[j] = FW.base[j] * f; FW.col[j + 1] = FW.base[j + 1] * f; FW.col[j + 2] = FW.base[j + 2] * f;
      i++;
    }
    FW.geo.setDrawRange(0, FW.n);
    FW.geo.attributes.position.needsUpdate = true;
    FW.geo.attributes.color.needsUpdate = true;
    for (const list of [FW.labels, FW.flashes]) {
      for (let k = list.length - 1; k >= 0; k--) {
        const l = list[k];
        l.life -= dt;
        if (list === FW.labels) { l.s.position.y += dt * 0.6; l.s.material.opacity = clamp(l.life / 0.8, 0, 1); }
        else { l.s.material.opacity = clamp(l.life / 0.5, 0, 1); }
        if (l.life <= 0) { scene.remove(l.s); if (list === FW.labels) l.s.material.map.dispose(); l.s.material.dispose(); list.splice(k, 1); }
      }
    }
  }
  function unwrapFx(rec) {
    const y = 7;
    for (let k = 0; k < 90; k++) {
      const a = Math.random() * TAU, sp = 3 + Math.random() * 6;
      fwC.set(k % 3 ? ROSE : GOLD);
      addP(rec.x, y, rec.z, Math.cos(a) * sp, 4 + Math.random() * 6, Math.sin(a) * sp, fwC.r, fwC.g, fwC.b, 1.6 + Math.random());
    }
    flare(rec.h.spot, null);
  }
  function flare(spot, label) {
    const a = angleOf(spot);
    launch({ x: a / TAU, y: 0.5, h: Math.floor(Math.random() * 360), r: R - 2 }, label, label ? 0.2 : 0);
  }
  function storm(n, ms) {
    for (let k = 0; k < n; k++) setTimeout(() => launch({ x: Math.random(), y: 0.1 + Math.random() * 0.5, h: Math.floor(Math.random() * 360) }, null, 0.1), Math.random() * ms);
  }

  /* ---------- sky lanterns drifting up ---------- */
  const sky = [];
  {
    const lm = basic('#ffb14a', { fog: false });
    for (let k = 0; k < 14; k++) {
      const g = new T.Group();
      g.add(new T.Mesh(bx(0.9, 1.2, 0.9), lm));
      const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ff9a3c', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      s.scale.set(5, 5, 1); g.add(s);
      const l = { g, a: Math.random() * TAU, r: 12 + Math.random() * 60, y: Math.random() * 90, sp: 1.2 + Math.random() * 1.4, sw: Math.random() * TAU };
      sky.push(l); scene.add(g);
    }
  }


  /* ---------- the magic sky: a winged unicorn with a rainbow trail, three wizards on broomsticks,
     an owl carrying a letter, and a golden winged ball one of the wizards keeps chasing.
     Their paths follow the clock, so everyone sees them in the same places at the same time. ---------- */
  const flyers = [];
  {
    const fmat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04, side: T.DoubleSide });
    const fly = (g, o) => { g.rotation.order = 'YXZ'; scene.add(g); flyers.push({ g, roll: 0, ...o }); };
    { const u = SCN.unicorn(T, fmat); fly(u.g, { kind: 'unicorn', legs: u.legs, wl: u.wl, wr: u.wr, hue: 0, emit: 0 }); }
    /* three wizards on broomsticks, dressed in the same studio as everyone in town */
    const wizard = ix => {
      const g = new T.Group(), R = KIT.build(T, KIT.resolve({ lk: KIT.encode(ix) }), fmat);
      g.add(SCN.broom(T, fmat));
      R.root.position.set(0, -0.9, -0.35);
      R.legN.rotation.set(-1.3, 0, -0.16); R.legP.rotation.set(-1.3, 0, 0.16);
      R.armN.rotation.set(-0.95, 0, -0.05); R.armP.rotation.set(-0.95, 0, 0.05);
      R.torso.rotation.x = 0.32; R.head.rotation.x = -0.25;
      g.add(R.root);
      return g;
    };
    const W = (o) => ({ body: 1, skin: 2, hair: 0, hairC: 0, top: 7, topC: 1, bot: 0, botC: 2, shoes: 1, specs: 0, gog: 0, beard: 0, hat: 0, acc: 2, ex: 0, ...o });
    /* a young wizard with round glasses and a scarf, a witch with a pointy hat, an old wizard with a long white beard */
    fly(wizard(W({ hair: 9, specs: 1, ex: 8 })), { kind: 'wiz', i: 0 });
    fly(wizard(W({ body: 0, skin: 1, hair: 3, hairC: 3, topC: 13, bot: 4, shoes: 6, hat: 8, acc: 10, ex: 16 })), { kind: 'wiz', i: 1 });
    fly(wizard(W({ hair: 3, hairC: 6, topC: 3, shoes: 5, beard: 4, hat: 8, acc: 7 })), { kind: 'wiz', i: 2 });
    { const w = SCN.owl(T, fmat); fly(w.g, { kind: 'owl', wl: w.wl, wr: w.wr }); }
    { /* the golden winged ball */
      const g = new T.Group();
      g.add(new T.Mesh(new T.SphereGeometry(0.32, 14, 10), new T.MeshLambertMaterial({ color: '#ffcf3a', emissive: '#7a5200' })));
      const wm = new T.MeshBasicMaterial({ color: '#f5f0e6', transparent: true, opacity: 0.85, side: T.DoubleSide });
      const wing = s => { const p = new T.Group(); p.position.set(s * 0.3, 0.05, 0); p.add(new T.Mesh(new T.PlaneGeometry(0.95, 0.36).translate(s * 0.47, 0, 0).rotateX(-Math.PI / 2), wm)); g.add(p); return p; };
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffd45a', transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.set(2.6, 2.6, 1); g.add(halo);
      fly(g, { kind: 'ball', wl: wing(-1), wr: wing(1) });
    }
  }
  const fA = new T.Vector3(), fB = new T.Vector3(), fC = new T.Vector3(), fTail = new T.Vector3(), fCol = new T.Color();
  function flyPath(f, ct, out) {
    const r0 = Math.max(32, R);
    if (f.kind === 'unicorn') { const u = ct * 0.075; out.set(Math.sin(u) * (r0 - 7) + Math.sin(u * 2.7) * 7, 13.5 + Math.sin(u * 1.9) * 4 + Math.sin(u * 4.3) * 1.2, Math.cos(u) * (r0 - 7) * 0.92 + Math.cos(u * 2.3) * 6); }
    else if (f.kind === 'owl') { const u = -ct * 0.06 + 2; out.set(Math.sin(u) * (r0 - 10), 10.5 + Math.sin(ct * 0.7) * 0.8, Math.cos(u) * (r0 - 10)); }
    else if (f.kind === 'ball') out.set(Math.sin(ct * 0.53) * 20 + Math.sin(ct * 1.7) * 6, 4.6 + Math.sin(ct * 0.9) * 2 + Math.sin(ct * 2.3) * 0.8, Math.cos(ct * 0.41) * 20 + Math.cos(ct * 1.33) * 7);
    else if (f.i === 0) { flyPath(BALL, ct - 1.4, out); out.y += 3.2; }
    else if (f.i === 1) { const u = ct * 0.11 + 1; out.set(Math.sin(u) * 26 + Math.sin(u * 3) * 4, 12 + Math.sin(u * 2) * 2.5, Math.cos(u) * 26); }
    else { const u = -ct * 0.085 + 4; out.set(Math.sin(u) * (r0 - 14), 15.5 + Math.sin(u * 2.4) * 2, Math.cos(u) * (r0 - 14) + Math.sin(u * 1.6) * 5); }
    const d = Math.hypot(out.x, out.z); /* keep clear of the lantern tower */
    if (d < 9) { const k = 9 / (d || 1); out.x *= k; out.z *= k; }
    return out;
  }
  const BALL = flyers.find(f => f.kind === 'ball');
  function stepSky(dt, t) {
    const ct = Date.now() / 1000;
    for (const f of flyers) {
      flyPath(f, ct, fA); flyPath(f, ct + 0.25, fB); flyPath(f, ct + 0.5, fC);
      const dx = fB.x - fA.x, dz = fB.z - fA.z, yaw = Math.atan2(dx, dz), turn = wrapA(Math.atan2(fC.x - fB.x, fC.z - fB.z) - yaw);
      f.roll = damp(f.roll, clamp(-turn * 2.2, -0.6, 0.6), 3, dt);
      const pitch = -Math.atan2(fB.y - fA.y, Math.hypot(dx, dz) || 1e-4) * 0.8;
      f.g.position.copy(fA);
      f.g.rotation.set(pitch, yaw, f.roll);
      if (f.kind === 'unicorn') {
        const fl = Math.sin(t * 4.5);
        f.g.position.y += fl * 0.3;
        f.wl.rotation.z = -(0.15 + fl * 0.6); f.wr.rotation.z = 0.15 + fl * 0.6;
        const gl = Math.sin(t * 5);
        f.legs[0].rotation.x = f.legs[1].rotation.x = -0.55 + gl * 0.35;
        f.legs[2].rotation.x = f.legs[3].rotation.x = 0.5 - gl * 0.35;
        f.emit += dt;
        if (!RM && f.emit > 0.035) {
          f.emit = 0;
          f.hue = (f.hue + 0.045) % 1;
          f.g.localToWorld(fTail.set(0, 0.2, -2.4));
          for (let k = 0; k < 2; k++) {
            fCol.setHSL((f.hue + k * 0.08) % 1, 0.95, 0.66);
            addP(fTail.x + (Math.random() - 0.5) * 0.8, fTail.y + (Math.random() - 0.5) * 0.8, fTail.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, 1.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6, fCol.r, fCol.g, fCol.b, 1.7);
          }
        }
      } else if (f.kind === 'owl') { const fl = Math.sin(t * 7); f.g.position.y += fl * 0.12; f.wl.rotation.z = -(0.1 + fl * 0.75); f.wr.rotation.z = 0.1 + fl * 0.75; }
      else if (f.kind === 'ball') { const fl = Math.sin(t * 38); f.wl.rotation.z = -fl * 0.8; f.wr.rotation.z = fl * 0.8; }
      else { f.g.position.y += Math.sin(t * 1.7 + f.i * 2) * 0.35; f.g.rotation.z += Math.sin(t * 1.3 + f.i) * 0.06; }
    }
  }

  /* ---------- controls ---------- */
  const keys = new Set();
  const P = new T.Vector3(0, 0, 18), V = new T.Vector3();
  let heading = 0, vy = 0, onGround = true, phase = 0, jumpReq = false, playing = false, moved = false, flyIn = 0, attract = 0.4, activeOn = true, near = null, homeSpot = null;
  let riding = false, upHeld = false, myMount = null;
  const cam = { yaw: Math.PI, pitch: 0.36, dist: 11.5 };
  const joy = { on: false, id: null, x: 0, y: 0, cx: 0, cy: 0 };
  const ptrs = new Map();
  const rc = new T.Raycaster(), ndc = new T.Vector2(), camPos = new T.Vector3(), dirV = new T.Vector3(), orig = new T.Vector3();

  const prompt = document.createElement('button');
  prompt.type = 'button'; prompt.className = 'wprompt'; prompt.hidden = true;
  prompt.addEventListener('click', () => interact());
  const joyEl = document.createElement('div');
  joyEl.className = 'joy'; joyEl.hidden = true; joyEl.innerHTML = '<i></i>';
  const hint = document.createElement('p');
  hint.className = 'whint'; hint.hidden = true;
  hint.textContent = COARSE ? 'Left thumb walks, right thumb looks around. Tap the sky for fireworks, and the unicorn button to fly.' : 'Walk with W A S D or the arrow keys. Drag to look around, Space to jump, R to ride a unicorn, E to go inside or pet a dog, G to dance, H to wave.';
  root.append(prompt, joyEl, hint);
  let hintTimer = 0;
  const showHint = () => { hint.hidden = false; hint.classList.remove('gone'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.add('gone'), 14000); };
  const hideHintSoon = () => { clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.add('gone'), 4000); };

  function setNear(rec) {
    near = rec;
    if (!rec || !playing) { prompt.hidden = true; return; }
    prompt.textContent = rec.dog ? `Pet ${rec.dog.name}` : hooks.label ? hooks.label(rec.h) : rec.h.name;
    if (!COARSE) { const k = document.createElement('kbd'); k.textContent = 'E'; prompt.append(k); }
    prompt.hidden = false;
  }
  function interact() { if (!near || !playing) return; if (near.dog) petDog(near.dog); else hooks.enter?.(near.h); }
  const blocked = () => !activeOn || (hooks.blocked ? hooks.blocked() : false);
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']);
  function typing() { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); }
  function onKeyDown(e) {
    if (blocked() || typing() || e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.activeElement;
    if ((e.code === 'Space' || e.code === 'Enter') && a && a !== cv && a !== document.body && a.matches?.('button,a[href],summary,[role=button],[tabindex]')) return;
    if (MOVE.has(e.code)) {
      e.preventDefault();
      if (!playing && e.code !== 'ShiftLeft' && e.code !== 'ShiftRight') { play(null); hooks.playing?.(); }
      keys.add(e.code);
      if (e.code === 'Space') jumpReq = true;
    } else if (e.code === 'KeyE' || (e.code === 'Enter' && document.activeElement === cv)) { e.preventDefault(); interact(); }
    else if (e.code === 'KeyF') fireFront();
    else if (e.code === 'KeyG') { e.preventDefault(); if (!e.repeat) nextDance(); }
    else if (e.code === 'KeyH') { e.preventDefault(); if (!e.repeat) wave(); }
    else if (e.code === 'KeyR') { e.preventDefault(); if (!e.repeat) toggleRide(); }
    else if (/^Digit[1-4]$/.test(e.code)) { e.preventDefault(); if (!e.repeat) startDance(+e.code.slice(5) - 1); }
  }
  function onKeyUp(e) { keys.delete(e.code); }
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', () => keys.clear());

  const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  function joyStart(x, y, id) {
    joy.on = true; joy.id = id; joy.cx = x; joy.cy = y; joy.x = joy.y = 0;
    joyEl.style.left = x + 'px'; joyEl.style.top = y + 'px'; joyEl.hidden = false;
    joyEl.firstChild.style.transform = '';
  }
  function joyMove(x, y) {
    let dx = x - joy.cx, dy = y - joy.cy;
    const d = Math.hypot(dx, dy), m = 50;
    if (d > m) { dx = (dx / d) * m; dy = (dy / d) * m; }
    joy.x = dx / m; joy.y = -dy / m;
    joyEl.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  }
  function joyEnd() { joy.on = false; joy.id = null; joy.x = joy.y = 0; joyEl.hidden = true; }
  function pinchDist() { const l = [...ptrs.values()].filter(p => p.role !== 'joy'); return l.length >= 2 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0; }
  let pinch0 = 0, dist0 = 0;
  cv.addEventListener('pointerdown', e => {
    if (!activeOn) return;
    if (e.pointerType === 'mouse' && e.button > 2) return;
    try { cv.setPointerCapture(e.pointerId); } catch { /* capture refused */ }
    const p = local(e);
    let role = 'look';
    if (e.pointerType === 'touch' && p.x < p.w * 0.42 && !joy.on) {
      role = 'joy';
      if (!playing) { play(null); hooks.playing?.(); }
      joyStart(p.x, p.y, e.pointerId);
    } else if ([...ptrs.values()].some(q => q.role === 'look')) {
      role = 'pinch';
      for (const q of ptrs.values()) if (q.role === 'look') q.role = 'pinch';
    }
    ptrs.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, t: performance.now(), role, moved: 0 });
    if (role === 'pinch') { pinch0 = pinchDist(); dist0 = cam.dist; }
  });
  cv.addEventListener('pointermove', e => {
    const q = ptrs.get(e.pointerId);
    if (!q) return;
    const p = local(e), dx = p.x - q.x, dy = p.y - q.y;
    q.x = p.x; q.y = p.y; q.moved = Math.max(q.moved, Math.hypot(p.x - q.sx, p.y - q.sy));
    if (q.role === 'joy') joyMove(p.x, p.y);
    else if (q.role === 'pinch') { const d = pinchDist(); if (pinch0 && d) cam.dist = clamp((dist0 * pinch0) / d, 5, 26); }
    else if (q.moved > 4 && playing) {
      const k = e.pointerType === 'touch' ? 0.008 : 0.0055;
      cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * 0.8, 0.08, 1.2);
    } else if (q.moved > 4 && !playing) attract -= dx * 0.004;
  });
  const endPtr = e => {
    const q = ptrs.get(e.pointerId);
    if (!q) return;
    ptrs.delete(e.pointerId);
    if (q.role === 'joy') joyEnd();
    else if (q.role === 'look' && q.moved < 8 && performance.now() - q.t < 450 && e.type === 'pointerup') tapAt(q.x, q.y);
    if (![...ptrs.values()].some(p => p.role === 'pinch')) pinch0 = 0;
  };
  cv.addEventListener('pointerup', endPtr);
  cv.addEventListener('pointercancel', endPtr);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { if (!playing) return; e.preventDefault(); cam.dist = clamp(cam.dist * (1 + clamp(e.deltaY, -100, 100) * 0.0012), 5, 26); }, { passive: false });

  function tapAt(x, y) {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ndc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
    rc.setFromCamera(ndc, camera); rc.far = 400;
    const hit = rc.intersectObjects(bodies, false)[0];
    if (hit) { const rec = houses.get(hit.object.userData.spot); if (rec) { hooks.tap?.(rec.h, playing ? Math.hypot(P.x - rec.dx, P.z - rec.dz) : Infinity); return; } }
    fireRay();
  }
  let lastFire = 0;
  function fireRay() {
    const now = performance.now();
    if (now - lastFire < 300) return;
    lastFire = now;
    const o = rc.ray.origin, d = rc.ray.direction;
    const t = d.y > 0.05 ? clamp((30 - o.y) / d.y, 20, 70) : 45;
    const px = o.x + d.x * t, pz = o.z + d.z * t, py = clamp(o.y + d.y * t, 16, 46);
    const a = Math.atan2(px, pz);
    const p = { x: +frac(a / TAU).toFixed(4), y: +((46 - py) / 36).toFixed(3), h: Math.floor(Math.random() * 360), r: +clamp(Math.hypot(px, pz), 0, 70).toFixed(2) };
    launch(p, null, 0.32);
    hooks.fire?.(p);
  }
  function fireFront() {
    ndc.set(0, 0.45);
    rc.setFromCamera(ndc, camera);
    fireRay();
  }

  /* ---------- placing the character ---------- */
  function snapCam() {
    const cp = Math.cos(cam.pitch);
    camera.position.set(P.x + Math.sin(cam.yaw) * cp * cam.dist, P.y + 2.3 + Math.sin(cam.pitch) * cam.dist, P.z + Math.cos(cam.yaw) * cp * cam.dist);
    lookCur.set(P.x, P.y + 2.3, P.z); camera.lookAt(lookCur);
  }
  function spawnAt(x, z, h, yaw) { P.set(x, 0, z); V.set(0, 0, 0); vy = 0; onGround = true; heading = h; cam.yaw = yaw; }
  function play(spot) {
    const first = !playing;
    playing = true;
    if ((spot === null || spot === undefined) && first) spot = homeSpot;
    if (spot !== null && spot !== undefined && houses.has(spot)) {
      const a = angleOf(spot);
      spawnAt(Math.sin(a) * (R - DOOR_OUT - 1.2), Math.cos(a) * (R - DOOR_OUT - 1.2), a + Math.PI, a + Math.PI + 0.45);
    } else if (first) spawnAt(0, 18, 0, Math.PI);
    cam.pitch = 0.36; cam.dist = 11.5;
    flyIn = first ? 1.6 : 0;
    if (!first) snapCam();
    setNear(null);
    showHint();
  }
  function goTo(spot) {
    if (!houses.has(spot)) return;
    if (!playing) { playing = true; hooks.playing?.(); }
    const a = angleOf(spot);
    spawnAt(Math.sin(a) * (R - DOOR_OUT - 1.0), Math.cos(a) * (R - DOOR_OUT - 1.0), a, a + Math.PI);
    cam.pitch = 0.34; cam.dist = 10;
    snapCam();
    root.classList.remove('blink'); void root.offsetWidth; root.classList.add('blink');
  }
  function placeOutside(spot) {
    if (!houses.has(spot)) return;
    playing = true;
    const a = angleOf(spot);
    spawnAt(Math.sin(a) * (R - DOOR_OUT - 0.6), Math.cos(a) * (R - DOOR_OUT - 0.6), a + Math.PI, a + Math.PI + 0.35);
    cam.pitch = 0.36; cam.dist = 10;
    snapCam();
  }

  /* ---------- each frame ---------- */
  function move(dt) {
    let ix = 0, iy = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    let mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; mag = 1; }
    let run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (joy.on) { ix = joy.x; iy = joy.y; mag = Math.min(1, Math.hypot(ix, iy)); run = mag > 0.9; }
    if (dancing && (mag > 0.08 || jumpReq)) stopDance();
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const wx = fx * iy + rx * ix, wz = fz * iy + rz * ix, wl = Math.hypot(wx, wz);
    const speed = mag > 0.08 ? (run ? (riding ? 19 : 12.5) : riding ? 11 : 7.2) * (joy.on ? Math.max(0.45, mag) : 1) : 0;
    const tvx = wl ? (wx / wl) * speed : 0, tvz = wl ? (wz / wl) * speed : 0;
    const acc = riding ? 5 : onGround ? 14 : 4;
    V.x = damp(V.x, tvx, acc, dt); V.z = damp(V.z, tvz, acc, dt);
    const fl = propFx ? propFx.floorAt(P.x, P.z) : 0;
    if (riding) {
      /* on the unicorn: hold Space (or Fly up) to climb, let go to glide back down */
      jumpReq = false;
      const up = keys.has('Space') || upHeld;
      vy = damp(vy, up ? 8 : P.y > fl + 0.02 ? -3.4 : 0, 3.5, dt);
      P.y = clamp(P.y + vy * dt, fl, FLY_MAX);
      if (P.y >= FLY_MAX && vy > 0) vy = 0;
      onGround = P.y <= fl + 0.02;
      if (onGround && vy < 0) vy = 0;
    } else {
      if (jumpReq && onGround) { vy = 11.5; onGround = false; }
      jumpReq = false;
      vy -= 30 * dt; P.y += vy * dt;
      if (P.y <= fl || (onGround && vy <= 0 && P.y - fl < 0.3)) { P.y = fl; vy = 0; onGround = true; } else onGround = false;
    }
    P.x += V.x * dt; P.z += V.z * dt;
    collide();
    const sp = Math.hypot(V.x, V.z);
    if (sp > 0.3) heading += wrapA(Math.atan2(V.x, V.z) - heading) * (1 - Math.exp(-12 * dt));
    if (sp > 1 && !moved) { moved = true; hideHintSoon(); hooks.moved?.(); }
  }
  function collide() {
    const pr = 0.5;
    const high = P.y > 9;
    for (const rec of houses.values()) {
      if (high) break;
      const dx = P.x - rec.x, dz = P.z - rec.z;
      if (dx * dx + dz * dz > 49) continue;
      const c = Math.cos(rec.rot), s = Math.sin(rec.rot);
      let lx = dx * c - dz * s, lz = dx * s + dz * c;
      const ex = 3.45 + pr, ez = 3.05 + pr;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        if (ex - Math.abs(lx) < ez - Math.abs(lz)) lx = Math.sign(lx || 1) * ex; else lz = Math.sign(lz || 1) * ez;
        P.x = rec.x + lx * c + lz * s; P.z = rec.z - lx * s + lz * c;
      }
    }
    for (const o of obst) {
      if (high) break;
      const dx = P.x - o.x, dz = P.z - o.z, m = o.r + pr;
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      const d = Math.hypot(dx, dz);
      if (d < m && d > 1e-4) { P.x = o.x + (dx / d) * m; P.z = o.z + (dz / d) * m; }
    }
    const d = Math.hypot(P.x, P.z), lim = R + 26;
    if (d > lim) { P.x *= lim / d; P.z *= lim / d; }
  }
  /* ---------- dancing: G or the Dance button picks the next move, walking or jumping stops it ----------
     A pose is a set of joint angles. Walking makes one pose, the dance makes another, and the two are blended,
     so the character eases into a dance, between moves and back to walking without a jump. */
  const DANCES = ['Bounce', 'Spin', 'Bhangra', 'Disco'], BEATS = 2; /* 120 beats a minute */
  const NEU = { lNx: 0, lPx: 0, lNz: 0, lPz: 0, aNx: 0, aPx: 0, aNz: -0.06, aPz: 0.06, aNy: 0.98, aPy: 0.98, tY: 1, tX: 0, tZ: 0, hX: 0, hY: 0, hZ: 0, gY: 0, sk: 1 };
  const WK = { ...NEU }, D1 = { ...NEU }, D2 = { ...NEU }, OUT = { ...NEU }, WV = { ...NEU };
  let dancing = false, dm = 0, pm = -1, mw = 1, dw = 0, beatT = 0, spinA = 0, waveT = 0, wvw = 0;
  function startDance(i) {
    if (!playing) { play(null); hooks.playing?.(); }
    waveT = 0;
    i = ((Math.round(+i || 0) % DANCES.length) + DANCES.length) % DANCES.length;
    if (dancing) { if (i !== dm) { pm = dm; dm = i; mw = 0; } }
    else { dancing = true; pm = -1; mw = 1; dm = i; if (dw < 0.05) beatT = 0; }
    hooks.dance?.(DANCES[dm]);
  }
  function nextDance() { startDance(dancing ? dm + 1 : dm); }
  /* the Hi emote: right hand up and waving for a few seconds, over whatever else you are doing, with a bubble everyone sees */
  function wave() {
    if (!playing) { play(null); hooks.playing?.(); }
    stopDance();
    waveT = 2.8;
    bubble(av, '\u{1F44B} Hi!');
  }
  function waveOver(F, w, t, o) {
    Object.assign(o, F);
    const q = Math.sin(t * 10);
    o.aPz += (2.55 + q * 0.38 - o.aPz) * w; o.aPx += (-0.22 - o.aPx) * w;
    o.hZ += (-0.1 - o.hZ) * w; o.hY += (0.18 - o.hY) * w; o.tZ += (0.05 - o.tZ) * w;
    return o;
  }
  function stopDance() { if (!dancing) return; dancing = false; hooks.dance?.(null); }
  const mix = (a, b, k, o) => { for (const n in NEU) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
  function dpose(m, bt, o) {
    Object.assign(o, NEU);
    const s = Math.sin(bt * Math.PI), hop = Math.abs(s), q = Math.sin(bt * TAU);
    const r = Math.max(0, s), l = Math.max(0, -s); /* right half, then left half, of every two beats */
    if (m === 0) { /* Bounce: hop on every beat and pump a fist in the air, right then left */
      o.gY = hop * 0.24;
      o.aPz = 0.25 + r * 2.5; o.aNz = -(0.25 + l * 2.5); o.aPx = -0.3 * r; o.aNx = -0.3 * l;
      o.tZ = (l - r) * 0.09; o.hX = hop * 0.16; o.hZ = (r - l) * 0.08;
      o.lNz = -0.07; o.lPz = 0.07; o.lNx = -l * 0.3; o.lPx = -r * 0.3;
    } else if (m === 1) { /* Spin: arms out wide, one turn every two beats, head back, the dress flares */
      o.gY = hop * 0.07;
      o.aPz = 1.5 + q * 0.12; o.aNz = -1.5 - q * 0.12; o.aPx = o.aNx = -0.15;
      o.hX = -0.14; o.tZ = s * 0.06; o.lNz = -0.06; o.lPz = 0.06; o.sk = 1.24;
    } else if (m === 2) { /* Bhangra: hands up high, shoulders shaking, hop on one leg while the other kicks up */
      const sh = Math.sin(bt * TAU * 2) * 0.09;
      o.gY = hop * 0.17;
      o.aPz = 2.62 + q * 0.08; o.aNz = -2.62 - q * 0.08; o.aPx = o.aNx = -0.18;
      o.aNy = 0.98 + sh; o.aPy = 0.98 - sh;
      o.tX = -0.1; o.tY = 1 + hop * 0.04; o.tZ = (l - r) * 0.05; o.hZ = q * 0.1;
      o.lNx = -r * 1.05; o.lPx = -l * 1.05;
    } else { /* Disco: point up and out on one beat, down and across on the next, a hand on the hip, hips swaying */
      const u = clamp(0.5 + s * 1.8, 0, 1), w = u * 2 - 1;
      o.gY = hop * 0.06;
      o.aPz = -0.45 + u * 3; o.aPx = -0.35 - u * 0.1; o.aNz = -0.55; o.aNx = 0.12;
      o.tZ = -w * 0.08; o.hY = w * 0.28; o.hX = -u * 0.16;
      o.lNz = -0.04; o.lPz = 0.17; o.lPx = -0.12 * u;
    }
    return o;
  }
  /* the walking pose for a speed: legs and arms swing, a little bob; in the air, legs tucked and arms out */
  function walkPose(W, sp, ground, ph, dt, t) {
    if (ground) {
      const k = clamp(sp / 7, 0, 1.15);
      const sw = Math.sin(ph) * 0.75 * k;
      W.lNx = sw; W.lPx = -sw; W.aNx = -sw * 0.9; W.aPx = sw * 0.9;
      W.aNz = damp(W.aNz, -0.06, 12, dt); W.aPz = damp(W.aPz, 0.06, 12, dt);
      W.tY = 1.0 + Math.abs(Math.cos(ph)) * 0.09 * k + (k < 0.05 ? Math.sin(t * 2.2) * 0.015 : 0);
    } else {
      W.lNx = damp(W.lNx, 0.5, 10, dt); W.lPx = damp(W.lPx, -0.3, 10, dt);
      W.aNz = damp(W.aNz, -0.95, 10, dt); W.aPz = damp(W.aPz, 0.95, 10, dt);
      W.aNx = W.aPx = damp(W.aNx, -0.2, 10, dt);
    }
  }
  function pose(a, F, x, y, z, ry) {
    a.legN.rotation.set(F.lNx, 0, F.lNz); a.legP.rotation.set(F.lPx, 0, F.lPz);
    a.armN.rotation.set(F.aNx, 0, F.aNz); a.armP.rotation.set(F.aPx, 0, F.aPz);
    a.armN.position.y = F.aNy; a.armP.position.y = F.aPy;
    a.torso.position.y = F.tY; a.torso.rotation.set(F.tX, 0, F.tZ);
    a.head.rotation.set(F.hX, F.hY, F.hZ);
    a.skirt.scale.set(F.sk, 1 - (F.sk - 1) * 0.45, F.sk);
    a.g.position.set(x, y + F.gY, z); a.g.rotation.y = ry;
    a.shadow.position.set(x, 0.035, z);
    a.shadow.scale.setScalar(1 / (1 + (y + F.gY) * 0.25));
  }
  function animate(dt, t) {
    const sp = Math.hypot(V.x, V.z);
    if (onGround) phase += dt * sp * 1.45;
    walkPose(WK, sp, onGround, phase, dt, t);
    dw = damp(dw, dancing ? 1 : 0, dancing ? 8 : 12, dt);
    let F = WK;
    if (dw > 0.002) {
      beatT += dt * BEATS;
      dpose(dm, beatT, D1);
      if (pm >= 0 && mw < 1) { mw = Math.min(1, mw + dt * 4); mix(dpose(pm, beatT, D2), D1, mw * mw * (3 - 2 * mw), D1); }
      F = mix(WK, D1, dw, OUT);
    } else dw = 0;
    if (dancing && dm === 1) spinA = (spinA + dt * TAU * BEATS / 2) % TAU;
    else if (spinA) { const to = spinA < Math.PI ? 0 : TAU, st = dt * 16; spinA = Math.abs(to - spinA) <= st ? 0 : spinA + Math.sign(to - spinA) * st; }
    if (waveT > 0) waveT -= dt;
    wvw = damp(wvw, waveT > 0 ? 1 : 0, waveT > 0 ? 12 : 8, dt);
    if (wvw > 0.002) F = waveOver(F, wvw, t, WV); else wvw = 0;
    pose(av, F, P.x, P.y, P.z, heading + spinA);
    if (riding && playing) { if (dancing) stopDance(); poseMount(myMount, av, P.x, P.y, P.z, heading, sp, !onGround, t, wvw > 0.002); }
    else if (myMount) myMount.g.visible = false;
    av.rig.tick(t);
    av.g.visible = playing; av.shadow.visible = playing && !SH;
  }

  /* ---------- your own unicorn: R or the Fly button to hop on; hold Space (or Fly up) to climb, let go to glide down ---------- */
  const MOUNT_S = 0.92, SEAT = 0.64, FLY_MAX = 24;
  function makeMount() {
    const u = SCN.unicorn(T, avMat);
    u.g.scale.setScalar(MOUNT_S);
    if (SH) u.g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(u.g);
    return u;
  }
  /* the unicorn under a rider, and the rider sitting on its back (after their walk or wave pose) */
  function poseMount(u, a, x, y, z, ry, sp, air, t, waving) {
    u.g.visible = true;
    const gait = Math.min(1, sp / 6), ph = t * (5 + sp * 0.8);
    u.g.position.set(x, y + 1.12 * MOUNT_S + (air ? Math.sin(t * 3) * 0.12 : Math.abs(Math.sin(ph)) * 0.08 * gait), z);
    u.g.rotation.set(air ? -0.06 : 0, ry, 0);
    const fl = Math.sin(t * (air ? 7 : 2.4)), fa = air ? 0.6 : 0.15;
    u.wl.rotation.z = -(0.15 + fl * fa); u.wr.rotation.z = 0.15 + fl * fa;
    if (air) { const gl = Math.sin(t * 4); u.legs[0].rotation.x = u.legs[1].rotation.x = -0.6 + gl * 0.15; u.legs[2].rotation.x = u.legs[3].rotation.x = 0.55 - gl * 0.15; }
    else { const s = Math.sin(ph) * 0.65 * gait; u.legs[0].rotation.x = u.legs[3].rotation.x = s; u.legs[1].rotation.x = u.legs[2].rotation.x = -s; }
    a.g.position.y = u.g.position.y - 1.12 * MOUNT_S + SEAT;
    a.legN.rotation.set(-0.5, 0, -0.55); a.legP.rotation.set(-0.5, 0, 0.55);
    a.torso.position.y = 1.0; a.torso.rotation.set(0.1, 0, 0);
    a.skirt.scale.set(1.3, 0.85, 1.3);
    if (!waving) { a.armN.rotation.set(-0.85, 0, -0.08); a.armP.rotation.set(-0.85, 0, 0.08); }
  }
  function toggleRide(on = !riding) {
    if (!playing) { play(null); hooks.playing?.(); }
    on = !!on;
    if (on === riding) return riding;
    riding = on; upHeld = false;
    if (riding) {
      if (dancing) stopDance();
      if (!myMount) myMount = makeMount();
      vy = 0;
      hint.textContent = COARSE ? 'Hold Fly up to climb, let go to glide down. Tap the unicorn button again to hop off.' : 'Hold Space to fly up, let go to glide down. Press R to hop off.';
      showHint();
    } else {
      if (myMount) myMount.g.visible = false;
      onGround = false;
    }
    hooks.ride?.(riding);
    return riding;
  }

  /* ---------- Pluto and Astro, the town's two beagles ----------
     They trot round the plaza on the same clock for everyone and stop for a rest now and then.
     Walk up to one and press E (or tap the button) to pet it. */
  const woofTex = (() => {
    const c = cnv(256, 100), g = c.getContext('2d');
    rrect(g, 8, 6, 240, 66, 30); g.fillStyle = 'rgba(255,250,244,.96)'; g.fill();
    g.beginPath(); g.moveTo(112, 70); g.lineTo(128, 92); g.lineTo(144, 70); g.closePath(); g.fill();
    g.font = `800 38px ${FT}`; g.fillStyle = '#c2385a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u2764\uFE0F Woof!', 128, 40);
    return texOf(c);
  })();
  const DOG_CYCLE = 26, DOG_WALK = 19;
  const DOGS = [['Pluto', '#e8384f', 0, 1, 10.8], ['Astro', '#2f7dff', Math.PI, -1, 12.4]].map(([name, collar, base, dir, rad], i) => {
    const d = SCN.dog(T, avMat, { collar });
    d.g.scale.setScalar(0.9);
    if (SH) d.g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const tg = { name: '', tagC: cnv(256, 72) }; tg.tagT = texOf(tg.tagC); tagAv(tg, name);
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tg.tagT, transparent: true, depthWrite: false })); tag.scale.set(2.2, 0.62, 1);
    const woof = new T.Sprite(new T.SpriteMaterial({ map: woofTex, transparent: true, depthWrite: false })); woof.scale.set(1.9, 0.74, 1); woof.visible = false;
    scene.add(d.g, tag, woof);
    const o = { ...d, name, base, dir, rad, i, tag, woof, x: Math.sin(base) * rad, z: Math.cos(base) * rad, h: 0, petUntil: 0, sparkT: 0, sit: 0, ph: 0 };
    o.rec = { dog: o, h: null };
    return o;
  });
  let nearDog = null;
  function dogPath(d, ct) {
    const c = ct / DOG_CYCLE + d.i * 0.37, n = Math.floor(c), f = (c - n) * DOG_CYCLE;
    const wt = n * DOG_WALK + Math.min(f, DOG_WALK), a = d.base + d.dir * wt * 0.085, r = d.rad + Math.sin(wt * 0.21 + d.i * 2) * 1.3;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, h: Math.atan2(d.dir * Math.cos(a), -d.dir * Math.sin(a)), walking: f < DOG_WALK };
  }
  function stepDogs(dt, t, now) {
    const ct = Date.now() / 1000;
    let best = null, bd = 2.8;
    for (const d of DOGS) {
      const p = dogPath(d, ct), pet = now < d.petUntil;
      if (!pet) { d.x = damp(d.x, p.x, 2.5, dt); d.z = damp(d.z, p.z, 2.5, dt); }
      const lag = Math.hypot(p.x - d.x, p.z - d.z), walk = !pet && (p.walking || lag > 0.6);
      const th = pet ? Math.atan2(P.x - d.x, P.z - d.z) : lag > 0.6 ? Math.atan2(p.x - d.x, p.z - d.z) : p.walking ? p.h : d.h;
      d.h += wrapA(th - d.h) * (1 - Math.exp(-6 * dt));
      d.sit = damp(d.sit, walk ? 0 : 1, 5, dt);
      if (walk) d.ph += dt * 10;
      SCN.poseDog(d, { sit: d.sit, ph: d.ph, walk: walk ? 1 : 0, wag: pet ? 18 : walk ? 8 : 4, t, happy: pet });
      d.g.position.set(d.x, 0, d.z); d.g.rotation.y = d.h;
      d.tag.position.set(d.x, 1.65, d.z);
      d.woof.visible = pet;
      if (pet) d.woof.position.set(d.x, 2.35 + Math.sin(t * 5) * 0.06, d.z);
      if (pet && !RM && now > d.sparkT) { d.sparkT = now + 120; addP(d.x + (Math.random() - 0.5) * 0.7, 1.1, d.z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, 1.5 + Math.random(), (Math.random() - 0.5) * 0.5, 1, 0.45, 0.65, 1.3); }
      const dd = Math.hypot(P.x - d.x, P.z - d.z);
      if (playing && dd < bd && P.y < 1.5) { bd = dd; best = d; }
    }
    return best;
  }
  function petDog(d) { d.petUntil = performance.now() + 3600; hooks.sound?.('pop', 0.6); }

  /* ---------- everyone else walking the town ----------
     Each friend's own screen sends where their character stands a few times a second (see app.js and fire.js).
     Here they glide smoothly between those points, walk, jump and dance with the same poses as yours,
     and fade out if their screen goes quiet for a minute (phone locked, tab closed). */
  const others = new Map(), STALE = 60000;
  function remote(id, s) {
    let o = others.get(id);
    if (!s) { if (o) dropOther(o); return; }
    const x = clamp(+s.x || 0, -400, 400), z = clamp(+s.z || 0, -400, 400), y = clamp(+s.y || 0, 0, 25), r = +s.r || 0;
    if (!o) {
      o = { id, a: makeAv(), x, z, y, h: r, tx: x, tz: z, ty: y, th: r, m: 0, dm: 0, pm: -1, mw: 1, dw: 0, beat: 0, spin: 0, wv: false, wvw: 0, sp: 0, ph: Math.random() * TAU, seed: Math.random() * 9, heard: 0, look: '', WK: { ...NEU }, D1: { ...NEU }, D2: { ...NEU }, OUT: { ...NEU }, WV: { ...NEU } };
      others.set(id, o);
    } else if (Math.hypot(x - o.x, z - o.z) > 14) { o.x = x; o.z = z; } /* a jump across town: no gliding through houses */
    o.tx = x; o.tz = z; o.ty = y; o.th = r;
    const raw = Math.round(+s.m || 0), wav = raw === 5, rides = raw === 6, m = wav || rides ? 0 : clamp(raw, 0, DANCES.length);
    o.ride = rides;
    if (wav && !o.wv) bubble(o.a, '\u{1F44B} Hi!');
    o.wv = wav;
    if (m !== o.m) {
      if (m) {
        if (o.m && o.dw > 0.05) { o.pm = o.dm; o.mw = 0; } else { o.pm = -1; o.mw = 1; if (o.dw < 0.05) o.beat = 0; }
        o.dm = m - 1;
      }
      o.m = m;
    }
    o.heard = performance.now() - clamp(+s.age || 0, 0, 1e9);
    if (s.look) {
      const k = JSON.stringify(s.look);
      if (k !== o.look) { o.look = k; lookAv(o.a, s.look); tagAv(o.a, String(s.look.name || 'Friend').slice(0, 24)); }
    }
  }
  function dropOther(o) {
    scene.remove(o.a.g, o.a.shadow);
    if (o.mount) scene.remove(o.mount.g);
    o.a.tag.material.dispose(); o.a.tagT.dispose();
    if (o.a.bub) { o.a.bub.material.dispose(); o.a.bubT.dispose(); }
    others.delete(o.id);
  }
  function stepOthers(dt, t, now) {
    for (const o of others.values()) {
      const a = o.a, live = now - o.heard < STALE;
      if (a.g.visible !== live) a.g.visible = live;
      a.shadow.visible = live && !SH;
      if (!live) { if (o.mount) o.mount.g.visible = false; continue; }
      const px = o.x, pz = o.z;
      o.x = damp(o.x, o.tx, 9, dt); o.z = damp(o.z, o.tz, 9, dt); o.y = damp(o.y, o.ty, 16, dt);
      o.h += wrapA(o.th - o.h) * (1 - Math.exp(-10 * dt));
      o.sp = damp(o.sp, dt > 0 ? Math.min(20, Math.hypot(o.x - px, o.z - pz) / dt) : 0, 8, dt);
      const fl = propFx ? propFx.floorAt(o.x, o.z) : 0, ground = o.ty < fl + 0.05 && o.y < fl + 0.3;
      if (ground) o.ph += dt * o.sp * 1.45;
      walkPose(o.WK, o.sp, ground, o.ph, dt, t + o.seed);
      o.dw = damp(o.dw, o.m ? 1 : 0, o.m ? 8 : 12, dt);
      let F = o.WK;
      if (o.dw > 0.002) {
        o.beat += dt * BEATS;
        dpose(o.dm, o.beat, o.D1);
        if (o.pm >= 0 && o.mw < 1) { o.mw = Math.min(1, o.mw + dt * 4); mix(dpose(o.pm, o.beat, o.D2), o.D1, o.mw * o.mw * (3 - 2 * o.mw), o.D1); }
        F = mix(o.WK, o.D1, o.dw, o.OUT);
      } else o.dw = 0;
      if (o.m && o.dm === 1) o.spin = (o.spin + dt * TAU * BEATS / 2) % TAU;
      else if (o.spin) { const to = o.spin < Math.PI ? 0 : TAU, st = dt * 16; o.spin = Math.abs(to - o.spin) <= st ? 0 : o.spin + Math.sign(to - o.spin) * st; }
      o.wvw = damp(o.wvw, o.wv ? 1 : 0, o.wv ? 12 : 8, dt);
      if (o.wvw > 0.002) F = waveOver(F, o.wvw, t + o.seed, o.WV); else o.wvw = 0;
      pose(a, F, o.x, o.y, o.z, o.h + o.spin);
      if (o.ride) { if (!o.mount) o.mount = makeMount(); poseMount(o.mount, a, o.x, o.y, o.z, o.h, o.sp, !ground, t + o.seed, o.wvw > 0.002); }
      else if (o.mount) o.mount.g.visible = false;
      a.rig.tick(t + o.seed);
      bubbleTick(a, now);
    }
  }
  /* your side of it: where you are, a few times a second while you move, and every 12 s while you stand still */
  let sentAt = 0;
  const sent = { x: 1e9, z: 0, r: 0, y: 0, m: -1 };
  function sendPos(now) {
    if (!hooks.pos || !playing) return;
    const m = riding ? 6 : dancing ? dm + 1 : waveT > 0 ? 5 : 0, dx = P.x - sent.x, dz = P.z - sent.z;
    const changed = dx * dx + dz * dz > 0.0025 || Math.abs(wrapA(heading - sent.r)) > 0.04 || Math.abs(P.y - sent.y) > 0.04 || m !== sent.m;
    if (now - sentAt < (changed ? 110 : 12000)) return;
    sentAt = now; sent.x = P.x; sent.z = P.z; sent.r = heading; sent.y = P.y; sent.m = m;
    const d = { x: +P.x.toFixed(2), z: +P.z.toFixed(2), r: +wrapA(heading).toFixed(2), m };
    if (P.y > 0.01) d.y = +P.y.toFixed(2);
    hooks.pos(d);
  }
  function unsend() { sentAt = 0; sent.x = 1e9; sent.m = -1; hooks.pos?.(null); }
  function updateCam(dt) {
    if (!playing) {
      attract += dt * (RM ? 0 : 0.045);
      const d = R + 24;
      camPos.set(Math.sin(attract) * d, 26, Math.cos(attract) * d);
      camera.position.x = damp(camera.position.x, camPos.x, 1.5, dt);
      camera.position.y = damp(camera.position.y, camPos.y, 1.5, dt);
      camera.position.z = damp(camera.position.z, camPos.z, 1.5, dt);
      lookCur.x = damp(lookCur.x, 0, 3, dt); lookCur.y = damp(lookCur.y, 8, 3, dt); lookCur.z = damp(lookCur.z, 0, 3, dt);
      camera.lookAt(lookCur);
      return;
    }
    const tx = P.x, ty = P.y + 2.3, tz = P.z, cp = Math.cos(cam.pitch);
    dirV.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp);
    let dist = cam.dist;
    rc.set(orig.set(tx, ty, tz), dirV); rc.near = 0; rc.far = dist;
    const hit = bodies.length ? rc.intersectObjects(bodies, false)[0] : null;
    if (hit) dist = Math.max(2.2, hit.distance - 0.4);
    camPos.set(tx + dirV.x * dist, Math.max(0.6, ty + dirV.y * dist), tz + dirV.z * dist);
    const k = flyIn > 0 ? 2.6 : 14;
    flyIn -= dt;
    camera.position.x = damp(camera.position.x, camPos.x, k, dt);
    camera.position.y = damp(camera.position.y, camPos.y, k, dt);
    camera.position.z = damp(camera.position.z, camPos.z, k, dt);
    lookCur.x = damp(lookCur.x, tx, k * 1.4, dt); lookCur.y = damp(lookCur.y, ty, k * 1.4, dt); lookCur.z = damp(lookCur.z, tz, k * 1.4, dt);
    camera.lookAt(lookCur);
  }
  function checkNear() {
    if (!playing) return;
    let best = null, bd = 3.1;
    for (const rec of houses.values()) {
      const d = Math.hypot(P.x - rec.dx, P.z - rec.dz);
      if (d < bd) { bd = d; best = rec; }
    }
    if (!best && nearDog && !riding) best = nearDog.rec;
    if (best !== near) setNear(best);
  }
  let ambT = 0, twT = 0;
  function update(dt, t) {
    const now = performance.now();
    nearDog = stepDogs(dt, t, now);
    if (playing) { move(dt); checkNear(); }
    animate(dt, t);
    stepOthers(dt, t, now);
    stepSky(dt, t);
    bubbleTick(av, now);
    sendPos(now);
    updateCam(dt);
    for (const rec of houses.values()) {
      const want = rec.h.open ? 1 : 0;
      if (Math.abs(rec.open - want) > 0.001) { rec.open = damp(rec.open, want, 4, dt); rec.pivot.rotation.y = rec.open * 1.25; }
      if (rec.beam) rec.beam.material.opacity = 0.1 + Math.sin(t * 1.6) * 0.04;
      if (rec.ring) { const s = 1 + Math.sin(t * 3) * 0.08; rec.ring.scale.set(s, 1, s); }
    }
    stepFW(dt);
    LT.follow(lookCur.x, lookCur.z);
    SKY.update(dt);
    if (propFx) propFx.update(dt, t);
    if (treeFx) treeFx.update(t);
    if (!RM) {
      twT += dt;
      if (twT > 0.12 && bulbGeo) {
        twT = 0;
        const c = bulbGeo.attributes.color;
        for (let i = 0; i < c.count; i++) { const f = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.7); c.array[i * 3] = bulbBase[i * 3] * f; c.array[i * 3 + 1] = bulbBase[i * 3 + 1] * f; c.array[i * 3 + 2] = bulbBase[i * 3 + 2] * f; }
        c.needsUpdate = true;
      }
      if (flyGeo) {
        const p = flyGeo.attributes.position;
        for (let i = 0; i < p.count; i++) { p.array[i * 3] = flyBase[i * 3] + Math.sin(t * 0.7 + i) * 1.2; p.array[i * 3 + 1] = flyBase[i * 3 + 1] + Math.sin(t * 1.3 + i * 2.1) * 0.5; p.array[i * 3 + 2] = flyBase[i * 3 + 2] + Math.cos(t * 0.6 + i * 1.3) * 1.2; }
        p.needsUpdate = true;
      }
      for (const l of sky) {
        l.y += dt * l.sp; if (l.y > 110) { l.y = 0; l.a = Math.random() * TAU; l.r = 12 + Math.random() * 60; }
        l.g.position.set(Math.sin(l.a) * l.r + Math.sin(t * 0.4 + l.sw) * 2, 18 + l.y, Math.cos(l.a) * l.r);
      }
      ambT += dt;
      if (ambT > 2.8) { ambT = 0; if (Math.random() < (Date.now() >= new Date(2027, 0, 1).getTime() ? 0.8 : 0.35)) launch({ x: Math.random(), y: 0.15 + Math.random() * 0.4, h: Math.floor(Math.random() * 360) }, null, 0); }
    } else for (const l of sky) l.g.position.set(Math.sin(l.a) * l.r, 30 + l.y * 0.5, Math.cos(l.a) * l.r);
  }

  /* ---------- size, speed, start and stop ---------- */
  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 68 : 55;
    camera.updateProjectionMatrix();
  }
  const sizeObs = new ResizeObserver(resize);
  sizeObs.observe(root);
  let last = performance.now(), slowT = 0;
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt, now / 1000);
    renderer.render(scene, camera);
    if (dt > 1 / 26) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
    if (slowT > 3 && SH) { SH = false; LT.off(); slowT = 0; }
    else if (slowT > 3 && dpr > 1) { dpr = Math.max(1, dpr - 0.35); renderer.setPixelRatio(dpr); resize(); slowT = 0; }
  }
  function active(on) {
    on = !!on;
    if (on === activeOn) return;
    activeOn = on;
    if (on) { last = performance.now(); resize(); renderer.setAnimationLoop(loop); }
    else { renderer.setAnimationLoop(null); keys.clear(); joyEnd(); ptrs.clear(); prompt.hidden = true; unsend(); }
  }
  buildEnv(ringR(slots));
  resize();
  renderer.setAnimationLoop(loop);
  const redraw = () => {
    for (const rec of houses.values()) { const s = signFor(rec.h); s.position.copy(rec.sign.position); rec.g.remove(rec.sign); rec.sign.material.map.dispose(); rec.sign.material.dispose(); rec.sign = s; rec.g.add(s); }
    const m = clockMain, s = clockSub; clockMain = null; setClock(m, s);
    const n = av.name; av.name = ''; setMe({ name: n });
  };
  if (document.fonts?.load) Promise.all([document.fonts.load(`800 60px ${FT}`), document.fonts.load(`700 30px ${FB}`)]).then(redraw, () => {});

  return {
    setHouses, setMe, setClock, flare, storm, play, goTo, placeOutside, active, fireFront,
    boom: (p, label, vol) => launch(p, label, vol),
    jump: () => { if (!playing) { play(null); hooks.playing?.(); } jumpReq = true; },
    ride: on => toggleRide(on), riding: () => riding, up: on => { upHeld = !!on; },
    dogs: () => DOGS.map(d => ({ name: d.name, x: +d.x.toFixed(2), z: +d.z.toFixed(2) })),
    dance: i => (i === undefined || i === null ? nextDance() : startDance(typeof i === 'string' ? Math.max(0, DANCES.indexOf(i)) : i)),
    wave: () => wave(),
    dances: () => DANCES.slice(),
    stopDance: () => stopDance(),
    dancing: () => (dancing ? DANCES[dm] : null),
    remote,
    say: (id, text) => { const a = id == null ? av : others.get(id)?.a; if (a && text) bubble(a, text); },
    crowd: () => [...others.values()].filter(o => performance.now() - o.heard < STALE).length,
    isPlaying: () => playing,
    snapshot: () => ({ x: +P.x.toFixed(2), z: +P.z.toFixed(2), h: +heading.toFixed(3), yaw: +cam.yaw.toFixed(3), pitch: +cam.pitch.toFixed(3), dist: +cam.dist.toFixed(2), on: playing }),
    restore(s) {
      if (!s || typeof s !== 'object') return;
      const n = (v, d) => (Number.isFinite(+v) ? +v : d);
      spawnAt(n(s.x, 0), n(s.z, 18), n(s.h, 0), n(s.yaw, Math.PI));
      cam.pitch = clamp(n(s.pitch, 0.36), 0.08, 1.2); cam.dist = clamp(n(s.dist, 11.5), 5, 26);
      if (s.on) { playing = true; snapCam(); }
    },
    destroy() {
      unsend();
      renderer.setAnimationLoop(null); sizeObs.disconnect();
      removeEventListener('keydown', onKeyDown); removeEventListener('keyup', onKeyUp);
      prompt.remove(); joyEl.remove(); hint.remove(); renderer.dispose();
    }
  };
}

window.YuviWorld = { create, supported };
})();
