/* The look of Yuvi Land and Batch Town: a sunset sky, warm light with soft shadows, trees, and the cosy corners
   on the lawn (a chill zone with a campfire, a pond with a bridge, neon signs, a chalkboard and a signpost).
   Plain script, no build step; needs THREE r149 first. The same file runs in both towns; world.js calls it. */
(() => {
'use strict';
const TAU = Math.PI * 2, PI = Math.PI;
let T = null;
const FT = '"Baloo 2", Nunito, sans-serif', FB = 'Nunito, "Segoe UI", sans-serif';

const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const tex = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function X(g, o) {
  if (!o) return g;
  if (o.s !== undefined) { const s = o.s; if (Array.isArray(s)) g.scale(s[0], s[1], s[2]); else g.scale(s, s, s); }
  if (o.rx) g.rotateX(o.rx);
  if (o.rz) g.rotateZ(o.rz);
  if (o.ry) g.rotateY(o.ry);
  if (o.p) g.translate(o.p[0], o.p[1], o.p[2]);
  return g;
}
function mergeCol(parts) {
  const gs = parts.map(([g, c]) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); return [n, c instanceof T.Color ? c : new T.Color(c)]; });
  let n = 0;
  for (const [g] of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of gs) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    for (let i = o; i < o + k; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
    o += k; g.dispose();
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); m.setAttribute('color', new T.BufferAttribute(C, 3));
  m.computeBoundingSphere();
  return m;
}
/* collect [geometry, colour] parts, then make one mesh of them */
function kit() {
  const parts = [];
  const add = (g, c, o) => { parts.push([X(g, o), c]); return add; };
  add.mesh = mat => (parts.length ? new T.Mesh(mergeCol(parts.splice(0)), mat) : null);
  return add;
}
const glowTex = (() => { let t = null; return () => { if (t) return t; const c = cnv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.65)'); r.addColorStop(0.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return (t = new T.CanvasTexture(c)); }; })();
const glowPts = size => new T.PointsMaterial({ size, map: glowTex(), transparent: true, depthWrite: false, vertexColors: true, blending: T.AdditiveBlending });
function points(list, mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(list.c, 3)); return new T.Points(g, mat); }

/* ---------- the sky at sunset ---------- */
const SUN = { az: 2.78, el: 0.1 }; /* the sun sets behind the lantern tower as you arrive */
function sunDir() { return new T.Vector3(Math.sin(SUN.az) * Math.cos(SUN.el), Math.sin(SUN.el), Math.cos(SUN.az) * Math.cos(SUN.el)); }
function sky(three, scene, o) {
  T = three; o = o || {};
  const R = 420, g = new T.SphereGeometry(R, 48, 24), p = g.attributes.position, cols = [], sd = sunDir();
  const zen = new T.Color('#141a44'), up = new T.Color('#33306e'), mid = new T.Color('#7a4c8e'), low = new T.Color('#d9768e'), hor = new T.Color('#f7a27a'), far = new T.Color('#a985b9'), under = new T.Color('#4a3a5e');
  const warm = new T.Color('#ffc27a'), c = new T.Color(), v = new T.Vector3(), tmp = new T.Color();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    const e = v.y;
    if (e < 0) c.copy(hor).lerp(under, Math.min(1, -e * 5));
    else if (e < 0.08) c.copy(hor).lerp(low, e / 0.08);
    else if (e < 0.3) c.copy(low).lerp(mid, (e - 0.08) / 0.22);
    else if (e < 0.62) c.copy(mid).lerp(up, (e - 0.3) / 0.32);
    else c.copy(up).lerp(zen, (e - 0.62) / 0.38);
    const az = Math.max(0, (v.x * sd.x + v.z * sd.z) / (Math.hypot(v.x, v.z) * Math.hypot(sd.x, sd.z) || 1));
    const away = 1 - az, lowK = Math.max(0, 1 - Math.abs(e) * 3.2);
    c.lerp(tmp.copy(far), away * lowK * 0.55);
    const glow = Math.pow(Math.max(0, v.dot(sd)), 8) * 0.85 + az * az * Math.pow(Math.max(0, 1 - Math.abs(e) * 2.4), 3) * 0.45;
    c.lerp(warm, Math.min(0.9, glow));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  const dome = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -3; scene.add(dome);
  /* the sun, low and soft, and its glow */
  const sunC = cnv(256, 256), sg = sunC.getContext('2d');
  let rg = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(255,244,214,1)'); rg.addColorStop(0.16, 'rgba(255,226,170,.95)'); rg.addColorStop(0.24, 'rgba(255,190,120,.5)'); rg.addColorStop(0.55, 'rgba(255,150,110,.14)'); rg.addColorStop(1, 'rgba(255,140,110,0)');
  sg.fillStyle = rg; sg.fillRect(0, 0, 256, 256);
  const sun = new T.Sprite(new T.SpriteMaterial({ map: tex(sunC), fog: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending }));
  sun.position.copy(sd).multiplyScalar(380); sun.scale.set(170, 170, 1); sun.renderOrder = -2; scene.add(sun);
  /* stars come out in the deep blue above */
  const r = rng(7), st = [];
  for (let i = 0; i < 900; i++) {
    const u = 0.32 + r() * 0.68, a = r() * TAU, s = Math.sqrt(1 - u * u);
    st.push(Math.cos(a) * s * 400, u * 400, Math.sin(a) * s * 400);
  }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.Float32BufferAttribute(st, 3));
  const stars = new T.Points(sgeo, new T.PointsMaterial({ color: 0xfff4e0, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75, depthWrite: false }));
  stars.renderOrder = -2; scene.add(stars);
  /* a crescent moon on the other side */
  const mc = cnv(256, 256), mg = mc.getContext('2d');
  rg = mg.createRadialGradient(128, 128, 20, 128, 128, 128); rg.addColorStop(0, 'rgba(255,240,220,.3)'); rg.addColorStop(1, 'rgba(255,240,220,0)');
  mg.fillStyle = rg; mg.fillRect(0, 0, 256, 256);
  mg.fillStyle = '#fff4dc'; mg.beginPath(); mg.arc(128, 128, 44, 0, TAU); mg.fill();
  mg.globalCompositeOperation = 'destination-out'; mg.beginPath(); mg.arc(146, 116, 40, 0, TAU); mg.fill();
  const moon = new T.Sprite(new T.SpriteMaterial({ map: tex(mc), fog: false, depthWrite: false, transparent: true }));
  moon.position.set(-sd.x * 260, 230, -sd.z * 260); moon.scale.set(80, 80, 1); moon.renderOrder = -2; scene.add(moon);
  /* soft clouds catching the last light */
  const cc = cnv(256, 128), cg = cc.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = 40 + r() * 176, y = 50 + r() * 40, rr = 22 + r() * 30, q = cg.createRadialGradient(x, y, 0, x, y, rr);
    q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = q; cg.fillRect(0, 0, 256, 128);
  }
  const ctex = tex(cc), clouds = [];
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, el = 0.06 + r() * 0.22, d = 330;
    const pos = new T.Vector3(Math.sin(a) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(a) * Math.cos(el) * d);
    const toSun = Math.max(0, pos.clone().normalize().dot(sd));
    const col = new T.Color('#c9a3d6').lerp(new T.Color('#ffc0a0'), toSun);
    const s = new T.Sprite(new T.SpriteMaterial({ map: ctex, color: col, fog: false, depthWrite: false, transparent: true, opacity: 0.5 + r() * 0.35 }));
    s.position.copy(pos); s.scale.set(110 + r() * 90, 38 + r() * 26, 1); s.renderOrder = -2;
    scene.add(s); clouds.push({ s, a, el, d, sp: (r() - 0.5) * 0.004 });
  }
  scene.fog = new T.Fog(o.fog || 0x8f6f9a, o.near || 80, o.far || 300);
  return {
    sunDir: sd,
    update(dt) { if (o.rm) return; for (const k of clouds) { k.a += k.sp * dt; k.s.position.set(Math.sin(k.a) * Math.cos(k.el) * k.d, Math.sin(k.el) * k.d, Math.cos(k.a) * Math.cos(k.el) * k.d); } }
  };
}

/* ---------- warm light: the low sun, the sky, and soft shadows near you ---------- */
function lights(three, scene, renderer, o) {
  T = three; o = o || {};
  const sd = sunDir(), L = new T.Vector3(sd.x, 0.72, sd.z).normalize();
  const hemi = new T.HemisphereLight(0xffd3e2, 0x3a2f48, 0.78); scene.add(hemi);
  scene.add(new T.AmbientLight(0x5a4a78, 0.22));
  const sun = new T.DirectionalLight(0xffb784, 1.05); scene.add(sun, sun.target);
  const fill = new T.DirectionalLight(0x8ea6ff, 0.32); fill.position.set(-L.x * 50, 40, -L.z * 50); scene.add(fill);
  const shadows = !!o.shadows;
  if (shadows) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera, w = o.span || 40;
    c.left = -w; c.right = w; c.top = w; c.bottom = -w; c.near = 1; c.far = 300; c.updateProjectionMatrix();
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  }
  const at = new T.Vector3(1e9, 0, 0);
  function follow(x, z) {
    const g = 2, sx = Math.round(x / g) * g, sz = Math.round(z / g) * g;
    if (sx === at.x && sz === at.z) return;
    at.set(sx, 0, sz);
    sun.position.set(sx + L.x * 140, L.y * 140, sz + L.z * 140);
    sun.target.position.set(sx, 0, sz); sun.target.updateMatrixWorld();
  }
  follow(0, 0);
  return { sun, hemi, fill, shadows, follow, off() { if (!shadows) return; sun.castShadow = false; renderer.shadowMap.enabled = false; } };
}

/* ---------- trees: round ones, blossoms and pines, a few with fairy lights ---------- */
function trees(three, list, o) {
  T = three; o = o || {};
  const grp = new T.Group(), r = rng(o.seed || 11);
  const kinds = [[], [], []];
  list.forEach(t => kinds[t.k || 0].push(t));
  const trunkG = new T.CylinderGeometry(0.2, 0.32, 1.9, 7).translate(0, 0.95, 0);
  const crown = () => { const a = new T.IcosahedronGeometry(1.55, 1).translate(0, 3.2, 0), b = new T.IcosahedronGeometry(1.15, 1).translate(0.85, 2.75, 0.3), c = new T.IcosahedronGeometry(1.1, 1).translate(-0.8, 2.8, -0.25), d = new T.IcosahedronGeometry(0.95, 1).translate(0.1, 4.15, -0.1); return mergeAll([a, b, c, d]); };
  const pineG = mergeAll([new T.ConeGeometry(1.7, 2.6, 8).translate(0, 2.4, 0), new T.ConeGeometry(1.35, 2.2, 8).translate(0, 3.6, 0), new T.ConeGeometry(0.95, 1.8, 8).translate(0, 4.7, 0)]);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), pp = new T.Vector3(), up = new T.Vector3(0, 1, 0), col = new T.Color();
  const mk = (geo, color, items, tint) => {
    if (!items.length) return null;
    const im = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color }), items.length);
    items.forEach((t, i) => {
      q.setFromAxisAngle(up, t.rot); m4.compose(pp.set(t.x, 0, t.z), q, s.set(t.s, t.s * (0.92 + (i % 5) * 0.04), t.s)); im.setMatrixAt(i, m4);
      if (tint) im.setColorAt(i, tint(col, i));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!o.shadows; im.receiveShadow = !!o.shadows;
    grp.add(im); return im;
  };
  const crownG = crown();
  mk(trunkG, 0x6a4630, kinds[0].concat(kinds[1]).concat(kinds[2]));
  mk(crownG, 0xffffff, kinds[0], (c, i) => c.setHSL(0.27 + ((i * 37) % 11) / 110, 0.42, 0.3 + ((i * 13) % 7) / 70));
  mk(crownG.clone(), 0xffffff, kinds[1], (c, i) => c.set(['#ffb3d1', '#f59ac0', '#e7a6ff', '#ffc6dd', '#d58cd6'][i % 5]));
  mk(pineG, 0xffffff, kinds[2], (c, i) => c.setHSL(0.36 + ((i * 7) % 5) / 100, 0.38, 0.2 + ((i * 11) % 5) / 60));
  /* fairy lights wound round the trees nearest the plaza */
  const lit = list.filter(t => t.lit), fp = [], fc = [], pal = ['#ffd27a', '#ffb0d8', '#fff1c4', '#b8e8ff', '#ffc14d'].map(c => new T.Color(c));
  for (const t of lit) {
    for (let k = 0; k < 26; k++) {
      const u = k / 26, an = u * TAU * 2.6 + t.rot, rad = (1.65 - u * 0.9) * t.s, y = (2.1 + u * 2.6) * t.s;
      fp.push(t.x + Math.sin(an) * rad, y, t.z + Math.cos(an) * rad);
      const c = pal[(((k + Math.round(t.x)) % 5) + 5) % 5]; fc.push(c.r, c.g, c.b);
    }
  }
  let fl = null, base = null;
  if (fp.length) { fl = points({ p: fp, c: fc }, glowPts(0.9)); base = Float32Array.from(fc); grp.add(fl); }
  return {
    group: grp,
    update(t) {
      if (!fl || o.rm) return;
      const c = fl.geometry.attributes.color;
      for (let i = 0; i < c.count; i++) { const f = 0.6 + 0.4 * Math.sin(t * 3 + i * 2.3); c.array[i * 3] = base[i * 3] * f; c.array[i * 3 + 1] = base[i * 3 + 1] * f; c.array[i * 3 + 2] = base[i * 3 + 2] * f; }
      c.needsUpdate = true;
    }
  };
}
function mergeAll(gs) {
  const list = gs.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); m.computeBoundingSphere();
  return m;
}

/* ---------- signs painted on canvases ---------- */
function neonTex(lines, w, h, color, glow) {
  const c = cnv(w, h), g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = h / lines.length;
  lines.forEach(([t, size, col], i) => {
    g.font = `800 ${size}px ${FT}`;
    for (const [blur, a] of [[38, 0.9], [18, 1], [6, 1]]) { g.shadowColor = col || glow; g.shadowBlur = blur; g.globalAlpha = a; g.strokeStyle = col || color; g.lineWidth = 6; g.strokeText(t, w / 2, lh * (i + 0.5)); }
    g.shadowBlur = 0; g.globalAlpha = 1; g.fillStyle = '#fffaf2'; g.fillText(t, w / 2, lh * (i + 0.5));
  });
  return tex(c);
}
function boardTex(title, lines, w, h, o = {}) {
  const c = cnv(w, h), g = c.getContext('2d');
  g.fillStyle = o.bg || '#20302b'; g.fillRect(0, 0, w, h);
  if (o.chalk) { for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }
  if (o.wood) { for (let y = 0; y < h; y += 26) { g.fillStyle = y % 52 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.05)'; g.fillRect(0, y, w, 24); } }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${o.ts || 64}px ${FT}`; g.fillStyle = o.tc || '#ffe9b8'; g.fillText(title, w / 2, o.ty || 70);
  g.font = `700 ${o.ls || 38}px ${FB}`; g.fillStyle = o.lc || '#f4efe6';
  lines.forEach((l, i) => g.fillText(l, w / 2, (o.ly || 150) + i * (o.lh || 56)));
  return tex(c);
}
function plane(w, h, map, o = {}) {
  const mat = mp => new T.MeshBasicMaterial({ map: mp, transparent: true, side: T.FrontSide, depthWrite: !o.glow, toneMapped: false, fog: o.fog !== false, ...(o.glow ? { blending: T.AdditiveBlending } : {}) });
  const fm = mat(map), m = new T.Mesh(new T.PlaneGeometry(w, h), fm);
  /* the back reads the right way round too: the same picture flipped, or a picture of its own */
  const bg = new T.PlaneGeometry(w, h);
  if (!o.back) { const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  const b = new T.Mesh(bg, o.back ? mat(o.back) : fm);
  b.rotation.y = PI; m.add(b);
  return m;
}

/* ---------- the cosy corners on the lawn ----------
   o: { town, rq (how far out the corners sit), lanes: [r0, r1] (lamps along the four paths), shadows, rm }.
   Returns the group, the obstacles to walk around, the round areas trees should keep out of, the floor height
   of the gazebo and the bridge, and what to animate. */
function props(three, o) {
  T = three; o = o || {};
  const grp = new T.Group(), obst = [], zones = [], floors = [], anim = [];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 });
  const lmat = new T.MeshLambertMaterial({ vertexColors: true });
  const rq = o.rq || 23.5, add = kit();
  const at = (deg, r) => { const a = (deg * PI) / 180; return { x: Math.sin(a) * r, z: Math.cos(a) * r, face: a + PI }; };
  /* a corner: a group at its place, turned to face the plaza (its local +z points at the tower) */
  const corner = (deg, r, rad) => { const c = at(deg, r), g = new T.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = c.face; grp.add(g); zones.push({ x: c.x, z: c.z, r: rad }); return { g, c }; };
  const world = (cn, lx, lz) => { const cs = Math.cos(cn.c.face), sn = Math.sin(cn.c.face); return { x: cn.c.x + lx * cs + lz * sn, z: cn.c.z - lx * sn + lz * cs }; };
  const block = (cn, lx, lz, r) => { const w = world(cn, lx, lz); obst.push({ x: w.x, z: w.z, r }); };
  const put = (cn, m, shadow = true) => { if (!m) return; if (o.shadows && shadow) { m.castShadow = true; m.receiveShadow = true; } cn.g.add(m); return m; };
  const glowP = { p: [], c: [] }, bulbP = { p: [], c: [] };
  const glowAt = (cn, lx, y, lz, col) => { const w = world(cn, lx, lz), c = new T.Color(col); glowP.p.push(w.x, y, w.z); glowP.c.push(c.r, c.g, c.b); };
  const bulbs = (cn, a, b, sag, n, k) => {
    const pal = ['#ffd27a', '#ff9fc8', '#9fe3ff', '#ffe9b0', '#c9a8ff'].map(c => new T.Color(c));
    for (let s = 1; s < n; s++) {
      const t = s / n, lx = a[0] + (b[0] - a[0]) * t, lz = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, w = world(cn, lx, lz), c = pal[(s + k) % pal.length];
      bulbP.p.push(w.x, y, w.z); bulbP.c.push(c.r, c.g, c.b);
    }
  };
  const WOOD = '#8a5a3b', WOOD2 = '#6e4529', DARK = '#2a2630';

  /* 1. the chill zone: a gazebo with fairy lights, a campfire, floor cushions and a cat */
  {
    const cn = corner(45, rq, 6.6), R = 4.2;
    add(new T.CylinderGeometry(R, R + 0.15, 0.18, 8), WOOD, { p: [0, 0.09, 0], ry: PI / 8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + PI / 8, x = Math.sin(a) * (R - 0.3), z = Math.cos(a) * (R - 0.3);
      add(new T.CylinderGeometry(0.13, 0.16, 3.3, 8), WOOD2, { p: [x, 1.8, z] });
      block(cn, x, z, 0.3);
      const a2 = ((i + 1) / 8) * TAU + PI / 8, x2 = Math.sin(a2) * (R - 0.3), z2 = Math.cos(a2) * (R - 0.3);
      const front = i === 7 || i === 3;
      if (!front) { const len = Math.hypot(x2 - x, z2 - z); add(new T.BoxGeometry(len, 0.09, 0.09), WOOD, { ry: Math.atan2(-(z2 - z), x2 - x), p: [(x + x2) / 2, 0.95, (z + z2) / 2] }); add(new T.BoxGeometry(len, 0.07, 0.07), WOOD, { ry: Math.atan2(-(z2 - z), x2 - x), p: [(x + x2) / 2, 0.5, (z + z2) / 2] }); }
      bulbs(cn, [x, 3.45, z], [x2, 3.45, z2], 0.35, 7, i);
    }
    add(new T.CylinderGeometry(0.6, R + 0.9, 1.9, 8, 1), '#8c3f33', { ry: PI / 8, p: [0, 4.4, 0] });
    add(new T.CylinderGeometry(R + 0.92, R + 0.92, 0.12, 8, 1), '#5e2a22', { ry: PI / 8, p: [0, 3.48, 0] });
    add(new T.SphereGeometry(0.26, 12, 8), '#ffc14d', { p: [0, 5.5, 0] });
    /* the fire: a ring of stones, logs */
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; add(new T.DodecahedronGeometry(0.22 + (i % 3) * 0.04), i % 2 ? '#8b8790' : '#a39b92', { s: [1, 0.7, 1], p: [Math.sin(a) * 0.85, 0.3, Math.cos(a) * 0.85] }); }
    for (let i = 0; i < 3; i++) add(new T.CylinderGeometry(0.09, 0.11, 1.2, 7), '#5a3a22', { rz: PI / 2 - 0.25, ry: (i / 3) * PI, p: [0, 0.38, 0] });
    block(cn, 0, 0, 1.05);
    /* floor cushions round the fire */
    const cc = ['#8a5cff', '#ffc14d', '#ff7eb6', '#4fd1c5', '#ff8c42', '#b79cff'];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; add(new T.SphereGeometry(0.62, 16, 10), cc[i], { s: [1, 0.36, 1], p: [Math.sin(a) * 2.35, 0.36, Math.cos(a) * 2.35] }); add(new T.SphereGeometry(0.09, 8, 6), '#fff3e0', { p: [Math.sin(a) * 2.35, 0.58, Math.cos(a) * 2.35] }); }
    /* a cat, curled up by the fire, and its tail */
    const cat = new T.Group(), ca = 1.2;
    cat.position.set(Math.sin(ca) * 1.65, 0.18, Math.cos(ca) * 1.65); cat.rotation.y = ca + PI / 2;
    const ck = kit();
    ck(new T.SphereGeometry(0.32, 14, 10), '#e8954a', { s: [1, 0.75, 1.35], p: [0, 0.26, 0] });
    ck(new T.SphereGeometry(0.22, 14, 10), '#e8954a', { p: [0, 0.48, 0.38] });
    for (const s of [-1, 1]) { ck(new T.ConeGeometry(0.07, 0.15, 6), '#d9833d', { p: [s * 0.11, 0.69, 0.38] }); ck(new T.SphereGeometry(0.03, 6, 5), '#1a1410', { p: [s * 0.08, 0.5, 0.58] }); }
    ck(new T.SphereGeometry(0.05, 6, 5), '#ffb3c1', { p: [0, 0.45, 0.6] });
    cat.add(ck.mesh(mat));
    const tail = new T.Group(); tail.position.set(0, 0.2, -0.4);
    ck(new T.CapsuleGeometry(0.06, 0.45, 4, 8), '#d9833d', { rx: -1.2, p: [0, 0.1, -0.2] });
    tail.add(ck.mesh(mat)); cat.add(tail);
    if (o.shadows) cat.traverse(m => { if (m.isMesh) m.castShadow = true; });
    cn.g.add(cat);
    anim.push(t => { tail.rotation.y = Math.sin(t * 1.6) * 0.5; });
    put(cn, add.mesh(mat));
    /* the sign over the way in */
    const sign = plane(2.6, 0.75, boardTex('Chill Zone', [], 520, 150, { wood: true, bg: '#7a4a2b', ts: 84, ty: 78, tc: '#fff3d6' }));
    sign.position.set(0, 3.0, R - 0.2); cn.g.add(sign);
    /* flames: a few soft sprites that flicker, and a warm light */
    const fc = cnv(64, 128), fg = fc.getContext('2d'), gr = fg.createRadialGradient(32, 92, 2, 32, 80, 52);
    gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,190,80,.95)'); gr.addColorStop(0.6, 'rgba(255,90,40,.55)'); gr.addColorStop(1, 'rgba(255,60,30,0)');
    fg.fillStyle = gr; fg.beginPath(); fg.moveTo(32, 4); fg.bezierCurveTo(60, 50, 62, 110, 32, 124); fg.bezierCurveTo(2, 110, 4, 50, 32, 4); fg.fill();
    const ftex = tex(fc), flames = [];
    for (let i = 0; i < 4; i++) {
      const f = new T.Sprite(new T.SpriteMaterial({ map: ftex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      f.center.set(0.5, 0.05); f.position.set((i - 1.5) * 0.16, 0.38, (i % 2 - 0.5) * 0.2); cn.g.add(f); flames.push(f);
    }
    const light = new T.PointLight(0xff9a4a, 2.2, 16, 2); light.position.set(0, 1.3, 0); cn.g.add(light);
    const fw = world(cn, 0, 0); glowP.p.push(fw.x, 0.9, fw.z); glowP.c.push(1, 0.55, 0.2);
    anim.push(t => {
      flames.forEach((f, i) => { const k = 0.85 + Math.sin(t * (9 + i * 2.3) + i) * 0.12 + Math.sin(t * 23 + i * 5) * 0.06; f.scale.set(0.7 * k, 1.45 * k + i * 0.06, 1); });
      light.intensity = 2.0 + Math.sin(t * 11) * 0.25 + Math.sin(t * 27) * 0.15;
    });
    floors.push({ x: cn.c.x, z: cn.c.z, r: R + 0.1, y: 0.18 });
  }

  /* 2. the pond, with lily pads and a little wooden bridge you can walk over */
  {
    const cn = corner(135, rq + 0.5, 7.6), A = 6.4, B = 4.2;
    const wg = new T.CircleGeometry(1, 48); wg.rotateX(-PI / 2); wg.scale(A, 1, B); wg.translate(0, 0.06, 0);
    const pc = wg.attributes.position, wc = [];
    for (let i = 0; i < pc.count; i++) { const d = Math.min(1, Math.hypot(pc.getX(i) / A, pc.getZ(i) / B)), c = new T.Color('#e39ac0').lerp(new T.Color('#3d5f8a'), Math.pow(d, 0.8)); wc.push(c.r, c.g, c.b); }
    wg.setAttribute('color', new T.Float32BufferAttribute(wc, 3));
    const water = new T.Mesh(wg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.35 }));
    if (o.shadows) water.receiveShadow = true;
    cn.g.add(water);
    const r = rng(23);
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + r() * 0.1, rr = 1.04 + r() * 0.06; add(new T.DodecahedronGeometry(0.3 + r() * 0.22), ['#9d968f', '#b4aba0', '#8a8580'][i % 3], { s: [1, 0.55, 1], p: [Math.sin(a) * A * rr, 0.12, Math.cos(a) * B * rr] }); }
    for (let i = 0; i < 8; i++) {
      const x = (r() - 0.5) * A * 1.3, z = (r() - 0.5) * B * 1.2;
      if (Math.abs(x) < 1.4) continue;
      add(new T.CylinderGeometry(0.42, 0.42, 0.03, 14, 1, false, 0.4, TAU - 0.5), '#4f8f4a', { p: [x, 0.09, z] });
      if (i % 2) add(new T.SphereGeometry(0.12, 8, 6), '#ff9fc8', { s: [1, 0.7, 1], p: [x + 0.1, 0.16, z] });
    }
    /* the bridge crosses the pond toward the plaza; its deck rises in a gentle arch */
    const half = B + 1.3, W = 1.9, steps = 18, deck = v => 0.12 + 0.55 * (1 - (v / half) ** 2);
    for (let i = 0; i < steps; i++) {
      const v0 = -half + (i / steps) * 2 * half, v1 = v0 + (2 * half) / steps, y0 = deck(v0), y1 = deck(v1), len = Math.hypot(v1 - v0, y1 - y0);
      add(new T.BoxGeometry(W, 0.08, len * 0.94), i % 2 ? '#a36d44' : '#b07a4d', { rx: -Math.atan2(y1 - y0, v1 - v0), p: [0, (y0 + y1) / 2, (v0 + v1) / 2] });
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 6; i++) { const v = -half + (i / 6) * 2 * half; add(new T.CylinderGeometry(0.05, 0.06, 0.7, 6), WOOD2, { p: [s * (W / 2 - 0.05), deck(v) + 0.35, v] }); }
      for (let i = 0; i < 6; i++) {
        const v0 = -half + (i / 6) * 2 * half, v1 = v0 + (2 * half) / 6, y0 = deck(v0) + 0.68, y1 = deck(v1) + 0.68;
        add(new T.BoxGeometry(0.07, 0.06, Math.hypot(v1 - v0, y1 - y0)), WOOD, { rx: -Math.atan2(y1 - y0, v1 - v0), p: [s * (W / 2 - 0.05), (y0 + y1) / 2, (v0 + v1) / 2] });
      }
    }
    put(cn, add.mesh(mat));
    /* you walk round the water, or over the bridge */
    for (let k = 0; k < 5; k++) for (const sg of [-1, 1]) for (let v = -B + 0.6; v <= B - 0.6; v += 1.1) {
      const u = sg * (1.9 + k * 1.1);
      if ((u / A) ** 2 + (v / B) ** 2 > 0.92) continue;
      block(cn, u, v, 0.75);
    }
    for (const s of [-1, 1]) for (const v of [-half + 0.3, -half / 2, 0, half / 2, half - 0.3]) block(cn, s * (W / 2 + 0.25), v, 0.18);
    const cs = Math.cos(cn.c.face), sn = Math.sin(cn.c.face);
    floors.push({ bridge: true, x: cn.c.x, z: cn.c.z, cs, sn, half, w: W / 2, deck });
  }

  /* 3. good vibes: a neon sign, bean bags on a picnic blanket, and a "be kind" board */
  {
    const cn = corner(225, rq, 6.4);
    for (const s of [-1, 1]) { add(new T.CylinderGeometry(0.09, 0.11, 4.2, 8), DARK, { p: [s * 2.7, 2.1, -1.6] }); block(cn, s * 2.7, -1.6, 0.25); }
    add(new T.BoxGeometry(5.6, 1.9, 0.12), '#17142a', { p: [0, 3.25, -1.68] });
    const blanket = cnv(128, 128), bg = blanket.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { bg.fillStyle = (x + y) % 2 ? '#f4efe6' : '#e0607a'; bg.fillRect(x * 16, y * 16, 16, 16); }
    const bl = new T.Mesh(new T.PlaneGeometry(3.6, 2.6).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: tex(blanket) }));
    bl.position.set(0, 0.05, 1.1); if (o.shadows) bl.receiveShadow = true; cn.g.add(bl);
    for (const [x, z, c] of [[-1.1, 1.4, '#4fd1c5'], [1.1, 1.3, '#ff8c42'], [0, 2.1, '#8a5cff']]) add(new T.SphereGeometry(0.62, 16, 12), c, { s: [1, 0.72, 1], p: [x, 0.42, z] });
    add(new T.CylinderGeometry(0.06, 0.08, 1.6, 6), WOOD2, { p: [3.6, 0.8, 1.6] });
    add(new T.BoxGeometry(1.9, 1.0, 0.1), WOOD, { p: [3.6, 1.85, 1.6] });
    block(cn, 3.6, 1.6, 0.3);
    put(cn, add.mesh(mat));
    const neon = plane(5.2, 1.7, neonTex([['GOOD VIBES', 150, '#4ff0d8'], ['only, in 2027', 70, '#ffd34d']], 1024, 340, '#4ff0d8', '#4ff0d8'), { glow: false });
    neon.position.set(0, 3.25, -1.6); cn.g.add(neon);
    const kind = plane(1.8, 0.92, boardTex('Be kind', ['Dream big · Belong'], 360, 184, { wood: true, bg: '#8a5a3b', ts: 66, ty: 64, ls: 30, ly: 136, tc: '#fff3d6' }));
    kind.position.set(3.6, 1.85, 1.66); cn.g.add(kind);
    glowAt(cn, 0, 3.25, -1.2, '#3fd9c4'); glowAt(cn, -1.6, 3.3, -1.2, '#3fd9c4'); glowAt(cn, 1.6, 3.3, -1.2, '#3fd9c4');
    anim.push(t => { neon.material.opacity = 0.92 + Math.sin(t * 2.1) * 0.05 + (Math.sin(t * 37) > 0.985 ? -0.3 : 0); });
  }

  /* 4. the welcome arch and the chalkboard of what is on tonight */
  {
    const cn = corner(315, rq, 6.4);
    for (const s of [-1, 1]) { add(new T.CylinderGeometry(0.14, 0.17, 3.6, 8), WOOD2, { p: [s * 2.4, 1.8, -0.6] }); block(cn, s * 2.4, -0.6, 0.3); }
    add(new T.TorusGeometry(2.4, 0.13, 8, 28, PI), WOOD, { p: [0, 3.6, -0.6] });
    for (let i = 1; i < 14; i++) { const a = (i / 14) * PI, c = new T.Color(['#ffd27a', '#ff9fc8', '#fff1c4', '#9fe3ff'][i % 4]), w = world(cn, Math.cos(a) * 2.4, -0.6); bulbP.p.push(w.x, 3.6 + Math.sin(a) * 2.4, w.z); bulbP.c.push(c.r, c.g, c.b); }
    /* the chalkboard on an easel */
    add(new T.BoxGeometry(0.08, 2.4, 0.08), WOOD2, { rx: -0.18, p: [-0.95, 1.15, 2.2] });
    add(new T.BoxGeometry(0.08, 2.4, 0.08), WOOD2, { rx: -0.18, p: [0.95, 1.15, 2.2] });
    add(new T.BoxGeometry(0.08, 2.3, 0.08), WOOD2, { rx: 0.35, p: [0, 1.1, 1.65] });
    add(new T.BoxGeometry(2.3, 1.75, 0.08), WOOD, { rx: -0.18, p: [0, 1.55, 2.26] });
    block(cn, 0, 2.1, 0.9);
    put(cn, add.mesh(mat));
    const welcome = plane(4.4, 1.15, neonTex([[`Welcome to ${o.town || 'town'}!`, 104, '#ff6fb5']], 1024, 268, '#ff6fb5', '#ff6fb5'));
    welcome.position.set(0, 3.05, -0.6); cn.g.add(welcome);
    glowAt(cn, 0, 3.1, -0.3, '#ff5fa8');
    const chalk = plane(2.1, 1.55, boardTex('Tonight ✨', ['Fireworks at midnight', 'Dance party by the tower', 'Pin a dream for 2027', 'Leave someone a postcard'], 560, 414, { chalk: true, bg: '#22332d', ts: 70, ty: 62, ls: 36, ly: 150, lh: 66 }));
    chalk.position.set(0, 1.55, 2.32); chalk.rotation.x = -0.18; cn.g.add(chalk);
  }

  /* 5. a signpost by the plaza pointing at every corner */
  {
    const p = at(22, 16.6), g = new T.Group(); g.position.set(p.x, 0, p.z); grp.add(g);
    add(new T.CylinderGeometry(0.1, 0.13, 3.2, 8), WOOD2, { p: [0, 1.6, 0] });
    add(new T.SphereGeometry(0.14, 8, 6), '#ffc14d', { p: [0, 3.25, 0] });
    const m = add.mesh(mat); if (o.shadows) m.castShadow = true; g.add(m);
    obst.push({ x: p.x, z: p.z, r: 0.3 });
    const tgt = [['Chill Zone', 45, '#ffc14d'], ['The Pond', 135, '#7fd6ff'], ['Good Vibes', 225, '#4ff0d8'], ['Welcome', 315, '#ff9fc8']];
    tgt.forEach(([n, deg, col], i) => {
      const t = at(deg, rq), dir = Math.atan2(t.x - p.x, t.z - p.z);
      /* an arrow board: from behind, the arrow still points the same way and the words still read */
      const face = flip => {
        const c = cnv(320, 80), cg = c.getContext('2d');
        if (flip) cg.setTransform(-1, 0, 0, 1, 320, 0);
        cg.fillStyle = '#8a5a3b'; cg.beginPath(); cg.moveTo(0, 6); cg.lineTo(270, 6); cg.lineTo(316, 40); cg.lineTo(270, 74); cg.lineTo(0, 74); cg.closePath(); cg.fill();
        cg.fillStyle = 'rgba(0,0,0,.12)'; cg.fillRect(0, 40, 270, 4);
        cg.setTransform(1, 0, 0, 1, 0, 0);
        cg.font = `800 40px ${FT}`; cg.fillStyle = col; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText(n, flip ? 180 : 140, 42);
        return tex(c);
      };
      const b = plane(1.6, 0.4, face(false), { back: face(true) });
      const arm = new T.Group(); arm.rotation.y = dir - PI / 2; arm.position.y = 2.75 - i * 0.48;
      b.position.set(0.82, 0, 0); arm.add(b); g.add(arm);
    });
  }

  /* 6. lamp posts and benches along the four paths */
  {
    const [r0, r1] = o.lanes || [18, 30];
    const lp = kit();
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2;
      for (let r = r0, j = 0; r <= r1; r += 6, j++) for (const s of [-1, 1]) {
        const x = Math.sin(a) * r + Math.cos(a) * s * 2.4, z = Math.cos(a) * r - Math.sin(a) * s * 2.4;
        lp(new T.CylinderGeometry(0.08, 0.11, 3.3, 8), '#2b2733', { p: [x, 1.65, z] });
        lp(new T.CylinderGeometry(0.22, 0.26, 0.12, 8), '#2b2733', { p: [x, 0.06, z] });
        lp(new T.CylinderGeometry(0.06, 0.26, 0.32, 6), '#2b2733', { p: [x, 3.92, z] });
        lp(new T.SphereGeometry(0.2, 10, 8), '#ffe2a8', { s: [1, 1.25, 1], p: [x, 3.55, z] });
        glowP.p.push(x, 3.55, z); glowP.c.push(1, 0.75, 0.38);
        obst.push({ x, z, r: 0.28 });
        if (j % 2 === 0 && s === 1 && r + 3 <= r1) {
          const bx = Math.sin(a) * (r + 3) + Math.cos(a) * 2.6, bz = Math.cos(a) * (r + 3) - Math.sin(a) * 2.6, ry = a + PI / 2;
          lp(new T.BoxGeometry(1.9, 0.09, 0.55), WOOD, { ry, p: [bx, 0.52, bz] });
          lp(new T.BoxGeometry(1.9, 0.5, 0.08), WOOD, { ry, p: [bx + Math.cos(a) * 0.25, 0.85, bz - Math.sin(a) * 0.25] });
          for (const e of [-0.8, 0.8]) lp(new T.BoxGeometry(0.08, 0.5, 0.5), '#2b2733', { ry, p: [bx + Math.sin(a) * e, 0.25, bz + Math.cos(a) * e] });
          obst.push({ x: bx, z: bz, r: 0.55 });
        }
      }
    }
    const m = lp.mesh(mat); if (o.shadows) m.castShadow = true; grp.add(m);
  }

  /* 7. bushes in flower round the plaza */
  {
    const bk = kit(), r = rng(5), fp = { p: [], c: [] }, fpal = ['#ff9fc8', '#ffd36b', '#ffffff', '#c3b1ff', '#ff7b6b'].map(c => new T.Color(c));
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU + 0.04;
      if (Math.abs(Math.sin(2 * a)) < 0.2) continue;
      const rr = 15.7 + r() * 0.5, x = Math.sin(a) * rr, z = Math.cos(a) * rr, s = 0.55 + r() * 0.3;
      bk(new T.IcosahedronGeometry(s, 1), new T.Color().setHSL(0.3 + r() * 0.06, 0.45, 0.26 + r() * 0.06), { p: [x, s * 0.75, z] });
      for (let k = 0; k < 5; k++) { const u = r() * TAU, v = r() * 0.8; const c = fpal[(i + k) % 5]; fp.p.push(x + Math.sin(u) * s * 0.9 * Math.cos(v), s * 0.75 + Math.sin(v) * s * 0.9, z + Math.cos(u) * s * 0.9 * Math.cos(v)); fp.c.push(c.r, c.g, c.b); }
    }
    const m = bk.mesh(lmat); if (o.shadows) { m.castShadow = true; m.receiveShadow = true; } grp.add(m);
    grp.add(points(fp, new T.PointsMaterial({ size: 0.34, map: glowTex(), transparent: true, depthWrite: false, vertexColors: true })));
  }

  const glows = points(glowP, glowPts(4.2)); grp.add(glows);
  const bulb = points(bulbP, glowPts(0.95)); grp.add(bulb);
  const bulbBase = Float32Array.from(bulbP.c);
  /* how high the floor is here: the gazebo's boards, or the bridge's arch */
  function floorAt(x, z) {
    for (const f of floors) {
      if (f.bridge) {
        const dx = x - f.x, dz = z - f.z, lu = dx * f.cs - dz * f.sn, lv = dx * f.sn + dz * f.cs;
        if (Math.abs(lu) < f.w && Math.abs(lv) < f.half) return f.deck(lv);
      } else if ((x - f.x) ** 2 + (z - f.z) ** 2 < f.r * f.r) return f.y;
    }
    return 0;
  }
  return {
    group: grp, obst, zones, floorAt,
    update(dt, t) {
      for (const f of anim) f(t);
      if (o.rm) return;
      const c = bulb.geometry.attributes.color;
      for (let i = 0; i < c.count; i++) { const k = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.9); c.array[i * 3] = bulbBase[i * 3] * k; c.array[i * 3 + 1] = bulbBase[i * 3 + 1] * k; c.array[i * 3 + 2] = bulbBase[i * 3 + 2] * k; }
      c.needsUpdate = true;
    }
  };
}

/* ---------- the ground: warm grass with patches ---------- */
function grassTex(three) {
  T = three;
  const c = cnv(512, 512), g = c.getContext('2d');
  g.fillStyle = '#5c9150'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 70, q = g.createRadialGradient(x, y, 0, x, y, r); const v = Math.random(); q.addColorStop(0, v < 0.5 ? 'rgba(46,96,52,.35)' : v < 0.85 ? 'rgba(130,170,90,.28)' : 'rgba(170,150,90,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) {
    const v = Math.random(), s = 1 + Math.random() * 2;
    g.fillStyle = v < 0.5 ? 'rgba(30,70,40,.3)' : v < 0.88 ? 'rgba(150,205,120,.22)' : 'rgba(255,214,150,.25)';
    g.fillRect(Math.random() * 512, Math.random() * 512, s * 0.7, s * (1.5 + Math.random() * 2.6));
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/* ---------- the magic sky, rebuilt rounder: the unicorn and the owl ---------- */
function unicorn(three, mat) {
  T = three;
  const g = new T.Group(), W = '#fdf8ff', HOOF = '#ffcf5a', add = kit();
  add(new T.CapsuleGeometry(0.62, 1.5, 6, 14), W, { rx: PI / 2 });
  add(new T.CapsuleGeometry(0.34, 0.8, 6, 12), W, { rx: -0.6, p: [0, 0.75, 1.3] });
  add(new T.SphereGeometry(0.46, 16, 12), W, { s: [0.9, 0.9, 1.25], p: [0, 1.45, 1.75] });
  add(new T.SphereGeometry(0.3, 14, 10), '#ffe6f2', { s: [1, 0.85, 1], p: [0, 1.28, 2.2] });
  for (const s of [-1, 1]) {
    add(new T.SphereGeometry(0.08, 10, 8), '#2a1b3d', { p: [s * 0.32, 1.55, 2.0] });
    add(new T.SphereGeometry(0.025, 6, 5), '#ffffff', { p: [s * 0.36, 1.58, 2.06] });
    add(new T.ConeGeometry(0.1, 0.32, 8), W, { rx: -0.3, p: [s * 0.2, 1.95, 1.62] });
    add(new T.SphereGeometry(0.06, 8, 6), '#ffb3cf', { p: [s * 0.13, 1.25, 2.47] });
  }
  /* a spiral golden horn */
  const hornM = new T.Group();
  add(new T.ConeGeometry(0.11, 0.95, 12), '#ffd34d', { rx: 0.5, p: [0, 2.15, 2.0] });
  for (let i = 0; i < 4; i++) add(new T.TorusGeometry(0.09 - i * 0.018, 0.018, 6, 14), '#fff0b0', { rx: 0.5 + PI / 2, p: [0, 1.88 + i * 0.17 * Math.cos(0.5), 1.86 + i * 0.17 * Math.sin(0.5)] });
  /* a rainbow mane and tail */
  const RB = ['#ff8fd0', '#ffb37a', '#ffe27a', '#8fe8b0', '#7fd6ff', '#b58cff'];
  for (let i = 0; i < 9; i++) add(new T.SphereGeometry(0.2 - i * 0.008, 10, 8), RB[i % 6], { p: [0, 1.82 - i * 0.2, 1.45 - i * 0.16] });
  for (let i = 0; i < 8; i++) add(new T.SphereGeometry(0.22 - i * 0.012, 10, 8), RB[i % 6], { p: [0, 0.3 - i * 0.14, -1.25 - i * 0.2] });
  const body = add.mesh(mat); g.add(body);
  const legs = [[-0.36, 0.85], [0.36, 0.85], [-0.36, -0.85], [0.36, -0.85]].map(([x, z]) => {
    const p = new T.Group(); p.position.set(x, -0.35, z);
    const lk = kit(); lk(new T.CapsuleGeometry(0.15, 0.8, 4, 10), W, { p: [0, -0.5, 0] }); lk(new T.CylinderGeometry(0.17, 0.19, 0.2, 10), HOOF, { p: [0, -1.02, 0] });
    p.add(lk.mesh(mat)); g.add(p); return p;
  });
  const wing = s => {
    const p = new T.Group(); p.position.set(s * 0.5, 0.45, 0.35);
    const wk = kit();
    [[0.9, 0.05, 0, 1.0, 0.16, 0.55, '#ffffff'], [1.7, -0.05, -0.2, 0.8, 0.13, 0.42, '#f6efff'], [2.35, -0.12, -0.36, 0.55, 0.1, 0.32, '#eadfff']].forEach(([x, y, z, sx, sy, sz, c]) => wk(new T.SphereGeometry(1, 14, 10), c, { s: [sx, sy * 0.6, sz], p: [s * x, y, z] }));
    p.add(wk.mesh(mat)); g.add(p); return p;
  };
  const wl = wing(-1), wr = wing(1);
  g.scale.setScalar(1.7);
  void hornM;
  return { g, legs, wl, wr };
}
/* a beagle: tan and white with a black saddle, long brown ears, white paws and a white-tipped tail */
function dog(three, mat, o = {}) {
  T = three;
  const g = new T.Group(), TAN = '#c98a4b', WH = '#f8f2e8', BK = '#2b2421', EAR = '#8a5228';
  const body = new T.Group(); body.position.y = 0.58; g.add(body);
  const bk = kit();
  bk(new T.CapsuleGeometry(0.3, 0.62, 6, 12), TAN, { rx: PI / 2 });
  bk(new T.SphereGeometry(0.31, 12, 10), BK, { s: [0.97, 0.55, 1.3], p: [0, 0.13, -0.06] });
  bk(new T.CapsuleGeometry(0.22, 0.5, 6, 10), WH, { rx: PI / 2, p: [0, -0.1, 0.02] });
  bk(new T.SphereGeometry(0.25, 12, 10), WH, { s: [1, 1.1, 0.9], p: [0, 0.02, 0.38] });
  bk(new T.TorusGeometry(0.2, 0.045, 8, 18), o.collar || '#e8384f', { rx: PI / 2 - 0.5, p: [0, 0.2, 0.45] });
  bk(new T.SphereGeometry(0.06, 8, 6), '#ffd34d', { p: [0, 0.06, 0.6] });
  body.add(bk.mesh(mat));
  const head = new T.Group(); head.position.set(0, 0.32, 0.52); body.add(head);
  const hk = kit();
  hk(new T.SphereGeometry(0.26, 14, 12), TAN, { s: [1, 0.95, 1.05], p: [0, 0.1, 0.05] });
  hk(new T.SphereGeometry(0.17, 12, 10), WH, { s: [0.85, 0.7, 1.2], p: [0, -0.02, 0.26] });
  hk(new T.SphereGeometry(0.065, 8, 6), BK, { p: [0, 0.03, 0.45] });
  hk(new T.BoxGeometry(0.07, 0.22, 0.05), WH, { rx: -0.4, p: [0, 0.2, 0.27] });
  for (const k of [-1, 1]) {
    hk(new T.SphereGeometry(0.045, 8, 6), BK, { p: [k * 0.11, 0.17, 0.25] });
    hk(new T.SphereGeometry(0.015, 6, 5), '#ffffff', { p: [k * 0.12, 0.19, 0.29] });
    hk(new T.SphereGeometry(1, 10, 8), EAR, { s: [0.06, 0.24, 0.13], rz: k * 0.18, p: [k * 0.25, -0.02, 0] });
  }
  head.add(hk.mesh(mat));
  const legs = [[-0.15, 0.3], [0.15, 0.3], [-0.15, -0.3], [0.15, -0.3]].map(([x, z]) => {
    const q = new T.Group(); q.position.set(x, -0.12, z); body.add(q);
    const lk = kit();
    lk(new T.CapsuleGeometry(0.075, 0.26, 4, 8), TAN, { p: [0, -0.17, 0] });
    lk(new T.SphereGeometry(0.09, 8, 6), WH, { s: [1, 0.7, 1.25], p: [0, -0.36, 0.03] });
    q.add(lk.mesh(mat)); return q;
  });
  const tail = new T.Group(); tail.position.set(0, 0.2, -0.42); body.add(tail);
  const tk = kit();
  tk(new T.CapsuleGeometry(0.05, 0.3, 4, 8), TAN, { p: [0, 0.18, 0] });
  tk(new T.SphereGeometry(0.07, 8, 6), WH, { p: [0, 0.38, 0] });
  tail.add(tk.mesh(mat)); tail.rotation.x = -0.6;
  return { g, body, head, legs, tail };
}
/* o: sit 0..1, ph trot phase, walk 0/1, wag speed, t time, happy while someone pets it */
function poseDog(d, o) {
  const s = o.sit, sw = Math.sin(o.ph) * 0.65 * o.walk * (1 - s);
  d.legs[0].rotation.x = sw + 0.42 * s; d.legs[3].rotation.x = sw - 1.1 * s;
  d.legs[1].rotation.x = -sw + 0.42 * s; d.legs[2].rotation.x = -sw - 1.1 * s;
  d.body.rotation.x = -0.42 * s;
  d.body.position.y = 0.58 - 0.1 * s + Math.abs(Math.sin(o.ph)) * 0.03 * o.walk;
  d.tail.rotation.z = Math.sin(o.t * o.wag) * 0.55;
  d.tail.rotation.x = -0.6 - 0.25 * s;
  d.head.rotation.x = 0.34 * s + (o.happy ? -0.18 : 0) + Math.sin(o.t * 1.3) * 0.05;
  d.head.rotation.z = o.happy ? Math.sin(o.t * 3) * 0.18 : 0;
}
function owl(three, mat) {
  T = three;
  const g = new T.Group(), add = kit();
  add(new T.SphereGeometry(0.5, 16, 12), '#f7f6f0', { s: [1, 1.15, 0.95] });
  add(new T.SphereGeometry(0.42, 16, 12), '#fbfbf6', { p: [0, 0.72, 0.05] });
  for (const s of [-1, 1]) {
    add(new T.SphereGeometry(0.13, 12, 10), '#ffcc33', { s: [1, 1, 0.4], p: [s * 0.16, 0.78, 0.38] });
    add(new T.SphereGeometry(0.07, 10, 8), '#1b1b1b', { s: [1, 1, 0.4], p: [s * 0.16, 0.78, 0.43] });
    add(new T.ConeGeometry(0.06, 0.16, 6), '#e8e6dd', { p: [s * 0.26, 1.12, 0.02] });
  }
  add(new T.ConeGeometry(0.06, 0.14, 6), '#e0a030', { rx: PI, p: [0, 0.64, 0.45] });
  for (let i = 0; i < 6; i++) add(new T.SphereGeometry(0.035, 6, 5), '#9a9a94', { p: [(i % 3 - 1) * 0.15, 0.1 - Math.floor(i / 3) * 0.16, 0.45] });
  add(new T.BoxGeometry(0.7, 0.05, 0.5), '#fff3d6', { p: [0, -0.62, 0.15] });
  add(new T.BoxGeometry(0.14, 0.07, 0.14), '#c0392b', { p: [0, -0.58, 0.2] });
  g.add(add.mesh(mat));
  const wing = s => { const p = new T.Group(); p.position.set(s * 0.42, 0.3, 0); const wk = kit(); wk(new T.SphereGeometry(1, 12, 8), '#f1f0e8', { s: [0.62, 0.07, 0.34], p: [s * 0.55, 0, 0] }); wk(new T.SphereGeometry(1, 12, 8), '#e4e3da', { s: [0.35, 0.06, 0.24], p: [s * 1.1, 0, -0.06] }); p.add(wk.mesh(mat)); g.add(p); return p; };
  const wl = wing(-1), wr = wing(1);
  g.scale.setScalar(1.6);
  return { g, wl, wr };
}
/* a broomstick with bristles */
function broom(three, mat) {
  T = three;
  const add = kit();
  add(new T.CylinderGeometry(0.06, 0.07, 3.4, 8), '#8a5a2b', { rx: PI / 2, p: [0, 0, 0.2] });
  add(new T.CylinderGeometry(0.13, 0.13, 0.16, 10), '#5a3a1a', { rx: PI / 2, p: [0, 0, -1.4] });
  add(new T.ConeGeometry(0.42, 1.1, 14, 1, true), '#e2bd62', { rx: PI / 2, p: [0, 0, -1.98] });
  add(new T.CylinderGeometry(0.42, 0.36, 0.06, 14), '#c99a3a', { rx: PI / 2, p: [0, 0, -2.52] });
  return add.mesh(mat);
}

window.TownScenery = { sky, lights, trees, props, grassTex, unicorn, owl, broom, sunDir, dog, poseDog };
})();
