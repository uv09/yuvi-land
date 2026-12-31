/* The characters of Yuvi Land and Batch Town: everyone builds their own look, part by part.
   Plain script, no build step. The same file runs in both towns. build() and preview() need THREE r149 first;
   the lists, the codes and the studio's buttons work without it.
   A look is saved as a short code (homes/<id>/lk): the letter 'a', then one base-36 digit per field in FIELDS.
   Every list only ever grows at its end, so a saved code keeps meaning the same thing. */
(() => {
'use strict';
const TAU = Math.PI * 2, PI = Math.PI;

/* ---------- what you can pick ---------- */
const BODY = [['g', 'Girl'], ['b', 'Boy']];
const SKIN = [['#ffe1cc', 'Porcelain'], ['#f5c9a4', 'Fair'], ['#e8b48a', 'Light'], ['#d9a066', 'Warm'], ['#c08455', 'Tan'], ['#a1683f', 'Brown'], ['#7c4a2b', 'Deep'], ['#55311d', 'Rich']];
const HAIR = [['short', 'Short'], ['buzz', 'Buzz cut'], ['curly', 'Curly'], ['long', 'Long'], ['bob', 'Bob'], ['bun', 'Top bun'], ['buns', 'Space buns'], ['pony', 'Ponytail'], ['braids', 'Braids'], ['spiky', 'Spiky'], ['mohawk', 'Mohawk'], ['none', 'Bald']];
const HAIRC = [['#1c1512', 'Black'], ['#3a2418', 'Dark brown'], ['#6b4226', 'Brown'], ['#9c4a22', 'Auburn'], ['#d4a24c', 'Blonde'], ['#f1dfa8', 'Light blonde'], ['#f2eee8', 'White'], ['#9aa1aa', 'Silver'], ['#ff9fcf', 'Pink'], ['#b79cff', 'Lavender'], ['#5fd3c4', 'Mint'], ['#5b8cff', 'Blue'], ['#d93b3b', 'Red']];
const TOP = [['hoodie', 'Hoodie'], ['tee', 'T-shirt'], ['shirt', 'Shirt'], ['jacket', 'Jacket'], ['sweater', 'Sweater'], ['kurta', 'Kurta'], ['dress', 'Dress'], ['robe', 'Wizard robe']];
const CLOTH = [['#f4f1ea', 'White'], ['#232428', 'Black'], ['#8d929a', 'Grey'], ['#2b3d6b', 'Navy'], ['#8fc3ff', 'Sky'], ['#2fa39a', 'Teal'], ['#9fe3c4', 'Mint'], ['#4f8a3c', 'Green'], ['#ffd34d', 'Yellow'], ['#ff8c42', 'Orange'], ['#d63a3a', 'Red'], ['#ff8fb8', 'Pink'], ['#b79cff', 'Lilac'], ['#6b3fa0', 'Purple'], ['#7a2333', 'Maroon'], ['#d8c3a0', 'Beige']];
const BOT = [['jeans', 'Jeans'], ['joggers', 'Joggers'], ['shorts', 'Shorts'], ['skirt', 'Skirt'], ['long', 'Long skirt']];
const BOTC = [['#3b5a8c', 'Denim'], ['#26334f', 'Dark denim'], ['#1f2024', 'Black'], ['#7d828a', 'Grey'], ['#c2a878', 'Khaki'], ['#eeeae2', 'White'], ['#ff9fbf', 'Pink'], ['#b9a3ff', 'Lilac'], ['#6b7a3a', 'Olive'], ['#6e4a2e', 'Brown'], ['#a3262e', 'Red']];
const SHOES = [['sn', 'White sneakers', '#f5f5f2', '#cfcfcf'], ['sn', 'Black sneakers', '#26262b', '#efefef'], ['sn', 'Red sneakers', '#d83a3a', '#f4f4f4'], ['sn', 'Pink sneakers', '#ff9fc4', '#ffffff'], ['sn', 'Blue sneakers', '#4f7cff', '#f4f4f4'], ['bt', 'Brown boots', '#6e4426', '#2a1c12'], ['bt', 'Black boots', '#1e1e22', '#0e0e10'], ['sn', 'Yellow sneakers', '#ffd34d', '#ffffff']];
const SPECS = [['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['shades', 'Sunglasses'], ['heart', 'Heart shades'], ['aviator', 'Aviators']];
const GOG = [['none', 'None'], ['skiUp', 'Ski, on head'], ['ski', 'Ski, on eyes'], ['brass', 'Brass, on head'], ['swim', 'Swim']];
const BEARD = [['none', 'None'], ['stubble', 'Stubble'], ['mous', 'Moustache'], ['beard', 'Beard'], ['long', 'Wizard beard']];
const HAT = [['none', 'None'], ['cap', 'Cap'], ['capB', 'Cap, backwards'], ['beanie', 'Beanie'], ['bucket', 'Bucket hat'], ['band', 'Headband'], ['flowers', 'Flower crown'], ['party', 'Party hat'], ['wizard', 'Wizard hat'], ['crown', 'Crown'], ['bow', 'Bow']];
const ACC = [['#ff5f8f', 'Rose'], ['#ffc14d', 'Gold'], ['#e23d3d', 'Red'], ['#ff8c42', 'Orange'], ['#6fe0c0', 'Mint'], ['#62b8ff', 'Sky'], ['#2b3d6b', 'Navy'], ['#8a5cff', 'Purple'], ['#ffa6d1', 'Pink'], ['#f5f2ea', 'White'], ['#26262b', 'Black'], ['#3fa55b', 'Green']];
const EXTRA = [['bag', 'Backpack'], ['wings', 'Wings'], ['phones', 'Headphones'], ['scarf', 'Scarf'], ['blush', 'Rosy cheeks']];
const FIELDS = [['body', BODY], ['skin', SKIN], ['hair', HAIR], ['hairC', HAIRC], ['top', TOP], ['topC', CLOTH], ['bot', BOT], ['botC', BOTC], ['shoes', SHOES], ['specs', SPECS], ['gog', GOG], ['beard', BEARD], ['hat', HAT], ['acc', ACC], ['ex', null]];
const CODE_RE = /^a[0-9a-z]{15}$/;

/* ---------- codes ---------- */
function decode(code) {
  if (typeof code !== 'string' || !CODE_RE.test(code)) return null;
  const ix = {};
  FIELDS.forEach(([k, list], i) => {
    const n = parseInt(code[i + 1], 36);
    ix[k] = list ? (n < list.length ? n : 0) : n & 31;
  });
  return ix;
}
function encode(ix) {
  return 'a' + FIELDS.map(([k, list]) => {
    let n = Math.round(+ix[k] || 0);
    n = list ? Math.max(0, Math.min(list.length - 1, n)) : Math.max(0, Math.min(31, n));
    return n.toString(36);
  }).join('');
}
const idOf = (list, id) => Math.max(0, list.findIndex(x => x[0] === id));
/* the nearest colour of a list to any colour, so an old house-coloured outfit starts out close in the studio */
function nearest(list, hex) {
  const p = h => { const n = parseInt(String(h || '#888888').slice(1), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const a = p(hex);
  let best = 0, bd = 1e9;
  list.forEach(([c], i) => { const b = p(c), d = (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11; if (d < bd) { bd = d; best = i; } });
  return best;
}
/* the two characters from before the studio: the girl had long hair, a bow and a dress, the boy short hair and a tee */
function starter(av, shirt, scarf) {
  const girl = av === 'girl';
  return {
    body: girl ? 0 : 1, skin: 3, hair: girl ? 3 : 0, hairC: 1, top: girl ? 6 : 1, topC: nearest(CLOTH, shirt || '#8fc3ff'),
    bot: girl ? 3 : 0, botC: 1, shoes: 1, specs: 0, gog: 0, beard: 0, hat: girl ? 10 : 0, acc: nearest(ACC, scarf || '#ff5f8f'), ex: girl ? 8 | 16 : 8
  };
}
/* a random look that still goes together */
function random(seed) {
  let s = (seed >>> 0) || (Math.random() * 4294967296) >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = n => Math.floor(r() * n), body = pick(2), girl = body === 0;
  const hairs = girl ? [3, 4, 5, 6, 7, 8, 2, 0] : [0, 1, 2, 9, 0, 2, 3, 10];
  const tops = girl ? [0, 1, 3, 4, 5, 6, 0, 1] : [0, 1, 2, 3, 4, 5, 0, 1];
  const bots = girl ? [0, 1, 3, 4, 0, 2] : [0, 1, 2, 0, 1, 0];
  const top = tops[pick(tops.length)];
  return {
    body, skin: pick(SKIN.length), hair: hairs[pick(hairs.length)], hairC: r() < 0.7 ? pick(5) : 5 + pick(HAIRC.length - 5),
    top, topC: pick(CLOTH.length), bot: bots[pick(bots.length)], botC: pick(BOTC.length), shoes: pick(SHOES.length),
    specs: r() < 0.35 ? 1 + pick(SPECS.length - 1) : 0, gog: r() < 0.15 ? 1 : 0, beard: !girl && r() < 0.25 ? 1 + pick(3) : 0,
    hat: r() < 0.4 ? 1 + pick(HAT.length - 1) : 0, acc: pick(ACC.length), ex: (r() < 0.25 ? 1 : 0) | (r() < 0.12 ? 2 : 0) | (r() < 0.2 ? 4 : 0) | (r() < 0.3 ? 8 : 0) | (girl && r() < 0.5 ? 16 : 0)
  };
}
/* indices -> the look a body is built from: ids and colours */
function lookOf(ix) {
  const L = {};
  for (const [k, list] of FIELDS) if (list) L[k] = list[ix[k]][0];
  const sh = SHOES[ix.shoes];
  L.shoe = sh[0]; L.shoeC = sh[2]; L.soleC = sh[3];
  EXTRA.forEach(([k], i) => { L[k] = !!(ix.ex & (1 << i)); });
  return L;
}
/* what a town hands over for a person ({ lk, av, shirt, scarf }) -> a look, with a key that names it */
function resolve(o) {
  o = o || {};
  const ix = decode(o.lk);
  if (ix) { const L = lookOf(ix); L.key = o.lk; return L; }
  const L = lookOf(starter(o.av, o.shirt, o.scarf));
  /* before the studio, shirts and scarves wore the colours of your house: keep them until you dress up */
  const hex = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null);
  if (hex(o.shirt)) L.topC = hex(o.shirt);
  if (hex(o.scarf)) L.acc = hex(o.scarf);
  L.key = ['o', o.av === 'girl' ? 'g' : 'b', L.topC, L.acc].join('|');
  return L;
}
const codeFor = o => (o && decode(o.lk) ? o.lk : encode(starter(o && o.av, o && o.shirt, o && o.scarf)));
const avOf = code => { const ix = decode(code); return ix ? (ix.body === 0 ? 'girl' : 'boy') : ''; };

/* ---------- building a character in 3D ---------- */
let T = null, Q = 1;
const GC = new Map(); /* geometry cache: the same part in the same colours is built once and shared */
const C = (c, k = 1) => { const x = new T.Color(c); return k === 1 ? x : k < 1 ? x.multiplyScalar(k) : x.lerp(new T.Color('#ffffff'), Math.min(1, k - 1)); };
const mixc = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);
const seg = n => Math.max(3, Math.round(n * Q));
const Sph = (r, w = 14, h = 10, ps = 0, pl = TAU, ts = 0, tl = PI) => new T.SphereGeometry(r, seg(w), seg(h), ps, pl, ts, tl);
const Cyl = (rt, rb, h, n = 14, open = false, ts = 0, tl = TAU) => new T.CylinderGeometry(rt, rb, h, seg(n), 1, open, ts, tl);
const Cap = (r, len, n = 12) => new T.CapsuleGeometry(r, len, 4, seg(n));
const Con = (r, h, n = 12) => new T.ConeGeometry(r, h, seg(n));
const Tor = (R, t, rs = 8, ts = 20, arc = TAU) => new T.TorusGeometry(R, t, Math.max(3, rs), seg(ts), arc);
const Box = (w, h, d) => new T.BoxGeometry(w, h, d);
const Lat = (pts, n = 18) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg(n));
/* scale, then turn (x, y, z), then move */
function X(g, o) {
  if (!o) return g;
  if (o.s !== undefined) { const s = o.s; if (Array.isArray(s)) g.scale(s[0], s[1], s[2]); else g.scale(s, s, s); }
  if (o.rx) g.rotateX(o.rx);
  if (o.ry) g.rotateY(o.ry);
  if (o.rz) g.rotateZ(o.rz);
  if (o.q) g.applyQuaternion(o.q);
  if (o.p) g.translate(o.p[0], o.p[1], o.p[2]);
  return g;
}
/* [[geometry, colour], ...] -> one geometry with vertex colours */
function mergeCol(parts) {
  const gs = parts.map(([g, c]) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); return [n, c instanceof T.Color ? c : new T.Color(c)]; });
  let n = 0;
  for (const [g] of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cl = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of gs) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    for (let i = o; i < o + k; i++) { Cl[i * 3] = c.r; Cl[i * 3 + 1] = c.g; Cl[i * 3 + 2] = c.b; }
    o += k;
    g.dispose();
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.BufferAttribute(P, 3));
  m.setAttribute('normal', new T.BufferAttribute(N, 3));
  m.setAttribute('color', new T.BufferAttribute(Cl, 3));
  m.computeBoundingSphere();
  return m;
}
function cached(key, fn) { let g = GC.get(key); if (!g) { const parts = []; fn((geo, col, o) => parts.push([X(geo, o), col])); g = parts.length ? mergeCol(parts) : null; GC.set(key, g); } return g; }

/* body measurements: shoulders, waist, hips, where the arms hang, how thick arms and legs are */
const DIM = { g: { sh: 0.4, wa: 0.33, hip: 0.36, sx: 0.47, arm: 0.1, leg: 0.15, lx: 0.17 }, b: { sh: 0.47, wa: 0.37, hip: 0.37, sx: 0.55, arm: 0.118, leg: 0.165, lx: 0.19 } };
const ZS = 0.62, HEADY = 1.18, HC = 0.44, HR = 0.44;
const prof = D => [[0.001, 0.19], [D.wa, 0.2], [D.wa, 0.42], [D.wa + 0.02, 0.62], [D.sh, 0.9], [D.sh * 0.95, 0.99], [D.sh * 0.72, 1.08], [0.16, 1.13], [0.001, 1.15]];
function rAt(D, y) {
  const p = prof(D);
  if (y <= p[1][1]) return D.wa;
  for (let i = 1; i < p.length - 1; i++) { const [r0, y0] = p[i], [r1, y1] = p[i + 1]; if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
  return 0.16;
}
const zf = (D, y) => rAt(D, y) * ZS;
/* where the face is: the skull is a sphere of HR at (0, HC, 0) in the head, a little tall and a little flat */
const zs = (x, y) => 0.95 * Math.sqrt(Math.max(0, HR * HR - x * x - ((y - HC) / 1.04) ** 2));
const longTop = L => L.top === 'dress' || L.top === 'robe';
const skirtBot = L => L.bot === 'skirt' || L.bot === 'long';

function legGeo(L, D) {
  return cached(['L', L.body, L.skin, L.bot, L.botC, L.top, L.shoe, L.shoeC, L.soleC, Q].join('|'), add => {
    const bare = (longTop(L) && (L.bot === 'shorts' || skirtBot(L))) || (!longTop(L) && skirtBot(L));
    const leggings = longTop(L) && !bare;
    if (bare || leggings) add(Cap(D.leg - 0.035, 0.6), leggings ? L.botC : L.skin, { p: [0, -0.42, 0] });
    else if (L.bot === 'shorts') {
      add(Cyl(D.leg + 0.025, D.leg + 0.02, 0.42), L.botC, { p: [0, -0.16, 0] });
      add(Sph(D.leg + 0.025, 12, 8, 0, TAU, 0, PI / 2), L.botC, { p: [0, 0.05, 0] });
      add(Cyl(D.leg + 0.028, D.leg + 0.028, 0.05, 14, true), C(L.botC, 0.85), { p: [0, -0.36, 0] });
      add(Cap(D.leg - 0.045, 0.5), L.skin, { p: [0, -0.55, 0] });
    } else if (L.bot === 'joggers') {
      add(Cyl(D.leg + 0.01, D.leg - 0.022, 0.72), L.botC, { p: [0, -0.36, 0] });
      add(Sph(D.leg + 0.01, 12, 8, 0, TAU, 0, PI / 2), L.botC, { p: [0, 0, 0] });
      add(Cyl(D.leg - 0.018, D.leg - 0.02, 0.09), C(L.botC, 0.78), { p: [0, -0.76, 0] });
    } else {
      add(Cap(D.leg, 0.52), L.botC, { p: [0, -0.4, 0] });
      add(Cyl(D.leg + 0.006, D.leg + 0.01, 0.06, 14, true), C(L.botC, 0.84), { p: [0, -0.79, 0] });
    }
    if (L.shoe === 'bt') {
      add(Cyl(D.leg + 0.012, D.leg + 0.018, 0.3), L.shoeC, { p: [0, -0.8, 0] });
      add(Sph(1, 14, 10), L.shoeC, { s: [0.13, 0.1, 0.23], p: [0, -0.9, 0.06] });
      add(Box(0.27, 0.07, 0.48), L.soleC, { p: [0, -0.965, 0.06] });
    } else {
      add(Sph(1, 14, 10), L.shoeC, { s: [0.135, 0.105, 0.245], p: [0, -0.9, 0.06] });
      add(Box(0.27, 0.06, 0.5), L.soleC, { p: [0, -0.97, 0.06] });
      add(Box(0.11, 0.025, 0.12), C(L.soleC, 1.3), { p: [0, -0.81, 0.14], rx: -0.35 });
    }
  });
}

function torsoGeo(L, D) {
  return cached(['T', L.body, L.skin, L.top, L.topC, L.bot, L.botC, L.acc, L.bag, L.scarf, Q].join('|'), add => {
    const t = L.topC, dark = C(t, 0.84);
    /* hips in the colour of what you wear below, the chest in your top */
    add(Cyl(D.hip - 0.01, D.hip, 0.38), L.botC, { s: [1, 1, ZS * 1.08], p: [0, 0.11, 0] });
    add(Sph(D.hip, 16, 8, 0, TAU, PI / 2, PI / 2), L.botC, { s: [1, 0.45, ZS * 1.08], p: [0, -0.08, 0] });
    add(Lat(prof(D), 20), t, { s: [1, 1, ZS] });
    add(Cyl(0.105, 0.118, 0.2), L.skin, { p: [0, 1.17, 0] });
    if (!longTop(L) && L.top !== 'kurta') {
      if (L.bot === 'jeans') {
        add(Cyl(D.hip + 0.012, D.hip + 0.012, 0.06, 18, true), '#3a2a1e', { s: [1, 1, ZS * 1.08], p: [0, 0.27, 0] });
        add(Box(0.075, 0.055, 0.02), '#d8b25a', { p: [0, 0.27, D.hip * ZS * 1.08 + 0.012] });
      } else if (L.bot === 'joggers') add(Cyl(D.hip + 0.01, D.hip + 0.01, 0.08, 18, true), C(L.botC, 0.8), { s: [1, 1, ZS * 1.08], p: [0, 0.27, 0] });
    }
    const hem = (y, col, h = 0.08) => add(Cyl(rAt(D, y) + 0.012, rAt(D, y) + 0.016, h, 20, true), col, { s: [1, 1, ZS], p: [0, y, 0] });
    const hood = col => {
      add(Tor(0.2, 0.085, 8, 18), col, { rx: PI / 2, s: [1.15, 1, 1], p: [0, 1.11, -0.04] });
      add(Sph(0.24, 14, 10), C(col, 0.94), { s: [1.1, 0.75, 0.55], p: [0, 1.02, -zf(D, 1.0) - 0.05] });
    };
    if (L.top === 'hoodie') {
      hood(t);
      add(Box(0.44, 0.2, 0.04), dark, { p: [0, 0.48, zf(D, 0.48) + 0.004] });
      for (const s of [-1, 1]) add(Cyl(0.011, 0.011, 0.24, 6), '#f4f1ea', { p: [s * 0.075, 0.93, zf(D, 0.93) + 0.02] });
      hem(0.27, dark);
    } else if (L.top === 'tee') {
      add(Tor(0.14, 0.022, 6, 18), dark, { rx: PI / 2, p: [0, 1.11, 0.01] });
    } else if (L.top === 'shirt') {
      for (const s of [-1, 1]) add(Box(0.15, 0.03, 0.12), C(t, 1.15), { rx: -0.35, rz: s * 0.55, p: [s * 0.08, 1.1, zf(D, 1.06) - 0.02] });
      add(Box(0.05, 0.72, 0.02), C(t, 0.92), { p: [0, 0.66, zf(D, 0.66) + 0.004] });
      for (let i = 0; i < 4; i++) add(Sph(0.018, 6, 5), '#f4f1ea', { p: [0, 0.42 + i * 0.16, zf(D, 0.42 + i * 0.16) + 0.016] });
    } else if (L.top === 'jacket') {
      add(Box(0.2, 0.8, 0.02), L.acc, { p: [0, 0.68, zf(D, 0.68) + 0.006] });
      for (const s of [-1, 1]) {
        add(Box(0.09, 0.42, 0.025), dark, { rz: s * 0.32, p: [s * 0.13, 0.92, zf(D, 0.92) + 0.016] });
        add(Box(0.022, 0.68, 0.02), C(t, 0.78), { p: [s * 0.11, 0.6, zf(D, 0.6) + 0.012] });
        add(Box(0.14, 0.03, 0.02), C(t, 0.78), { p: [s * 0.21, 0.46, zf(D, 0.46) + 0.008] });
      }
      hem(0.27, dark, 0.07);
    } else if (L.top === 'sweater') {
      add(Tor(0.15, 0.03, 6, 18), dark, { rx: PI / 2, p: [0, 1.11, 0.01] });
      hem(0.27, dark);
      hem(0.76, L.acc, 0.1);
      hem(0.62, '#f4f1ea', 0.04);
    } else if (L.top === 'kurta') {
      add(Cyl(0.13, 0.135, 0.07, 16, true), dark, { p: [0, 1.14, 0] });
      add(Box(0.06, 0.48, 0.02), L.acc, { p: [0, 0.86, zf(D, 0.86) + 0.006] });
      for (let i = 0; i < 3; i++) add(Sph(0.017, 6, 5), '#e6c15a', { p: [0, 0.72 + i * 0.12, zf(D, 0.72 + i * 0.12) + 0.02] });
    } else if (L.top === 'robe') {
      hood(t);
      for (const s of [-1, 1]) add(Box(0.05, 0.86, 0.02), L.acc, { p: [s * 0.06, 0.64, zf(D, 0.64) + 0.006] });
      add(Sph(0.035, 8, 6), '#e6c15a', { p: [0, 1.04, zf(D, 1.04) + 0.03] });
    }
    if (L.scarf) {
      add(Tor(0.19, 0.075, 8, 20), L.acc, { rx: PI / 2, p: [0, 1.1, 0.02] });
      add(Box(0.13, 0.42, 0.05), C(L.acc, 0.88), { rz: 0.08, p: [0.12, 0.86, zf(D, 0.86) + 0.05] });
    }
    if (L.bag) {
      const zb = zf(D, 0.66);
      add(Cap(0.2, 0.26, 12), L.acc, { s: [1.25, 1, 0.55], p: [0, 0.66, -zb - 0.1] });
      add(Cap(0.13, 0.08, 10), C(L.acc, 0.82), { s: [1.4, 1, 0.42], p: [0, 0.5, -zb - 0.19] });
      for (const s of [-1, 1]) {
        add(Box(0.065, 0.62, 0.035), C(L.acc, 0.72), { p: [s * 0.2, 0.74, zf(D, 0.74) + 0.012] });
        add(Box(0.065, 0.035, 0.52), C(L.acc, 0.72), { p: [s * 0.2, 1.06, -0.03] });
      }
    }
  });
}

function skirtGeo(L, D) {
  return cached(['K', L.body, L.top, L.topC, L.bot, L.botC, L.acc, Q].join('|'), add => {
    if (L.top === 'dress') {
      add(Lat([[0.3, 0.36], [0.35, 0.22], [0.48, -0.12], [0.6, -0.42], [0.59, -0.46]], 22), L.topC, { s: [1, 1, 0.82] });
      add(Cyl(0.335, 0.34, 0.06, 20, true), L.acc, { s: [1, 1, 0.82], p: [0, 0.3, 0] });
    } else if (L.top === 'robe') {
      add(Lat([[0.38, 0.34], [0.42, 0.0], [0.52, -0.5], [0.6, -0.9], [0.6, -0.93]], 22), L.topC, { s: [1, 1, 0.82] });
      add(Cyl(0.602, 0.602, 0.07, 22, true), L.acc, { s: [1, 1, 0.82], p: [0, -0.88, 0] });
    } else if (L.top === 'kurta') {
      add(Lat([[0.37, 0.34], [0.39, 0.1], [0.43, -0.25], [0.45, -0.42]], 20), L.topC, { s: [1, 1, 0.8] });
      add(Cyl(0.452, 0.452, 0.05, 20, true), L.acc, { s: [1, 1, 0.8], p: [0, -0.4, 0] });
    } else if (L.bot === 'skirt') add(Lat([[0.36, 0.3], [0.38, 0.16], [0.5, -0.18], [0.52, -0.24]], 20), L.botC, { s: [1, 1, 0.82] });
    else if (L.bot === 'long') add(Lat([[0.36, 0.3], [0.39, 0.1], [0.5, -0.4], [0.6, -0.85], [0.6, -0.88]], 22), L.botC, { s: [1, 1, 0.82] });
  });
}

function armGeo(L, D) {
  return cached(['A', L.body, L.skin, L.top, L.topC, L.acc, Q].join('|'), add => {
    const a = D.arm, t = L.topC, hand = () => add(Sph(0.1, 12, 10), L.skin, { s: [0.85, 1.12, 0.8], p: [0, -0.86, 0.01] });
    if (L.top === 'tee') {
      add(Cap(a + 0.028, 0.14), t, { p: [0, -0.12, 0] });
      add(Cyl(a + 0.032, a + 0.034, 0.05, 14, true), C(t, 0.85), { p: [0, -0.3, 0] });
      add(Cap(a - 0.018, 0.5), L.skin, { p: [0, -0.52, 0] });
    } else if (L.top === 'dress') {
      add(Sph(a + 0.06, 12, 10), t, { s: [1, 0.9, 1], p: [0, -0.06, 0] });
      add(Cap(a - 0.018, 0.62), L.skin, { p: [0, -0.43, 0] });
    } else if (L.top === 'robe') {
      add(Cap(a, 0.3), t, { p: [0, -0.2, 0] });
      add(Cyl(a + 0.01, a + 0.13, 0.5, 14, true), t, { p: [0, -0.5, 0] });
      add(Cyl(a + 0.132, a + 0.132, 0.05, 14, true), L.acc, { p: [0, -0.73, 0] });
      add(Cap(a - 0.03, 0.4), L.skin, { p: [0, -0.55, 0] });
    } else {
      add(Cap(a, 0.56), t, { p: [0, -0.36, 0] });
      add(Cyl(a + 0.012, a + 0.012, 0.07), L.top === 'shirt' ? C(t, 1.12) : C(t, 0.84), { p: [0, -0.72, 0] });
    }
    hand();
  });
}

function wingGeo() {
  return cached('W|' + Q, add => {
    const f = [[0.36, 0.12, 0, 0.42, 0.13, 0.35, '#ffffff'], [0.42, -0.04, -0.01, 0.38, 0.11, 0.1, '#f7f3ff'], [0.37, -0.19, -0.02, 0.31, 0.1, -0.15, '#efe9ff'], [0.29, -0.31, -0.03, 0.23, 0.09, -0.38, '#e4dcff']];
    for (const [x, y, z, sx, sy, rz, c] of f) add(Sph(1, 12, 8), c, { s: [sx, sy, 0.035], rz, p: [x, y, z] });
  });
}

function headGeo(L, D) {
  return cached(['H', L.body, L.skin, L.hair, L.hairC, L.specs, L.gog, L.beard, L.hat, L.acc, L.phones, L.blush, Q].join('|'), add => {
    const sk = L.skin, hc = L.hairC, girl = L.body === 'g';
    const at = (x, y, dz = 0) => [x, y, zs(x, y) + dz];
    /* a piece of a shell around the skull: phi goes left (0), front (PI/2), right (PI), back (3PI/2); theta from the top down */
    const shell = (r, ps, pl, ts, tl, col, o = {}) => add(Sph(r, 28, 16, ps, pl, ts, tl), col, { s: [1, 1.04, 0.97], rx: o.rx || 0, ry: o.ry || 0, p: [0, HC + (o.dy || 0), o.dz || 0] });
    /* the face */
    add(Sph(HR, 26, 20), sk, { s: [1, 1.04, 0.95], p: [0, HC, 0] });
    for (const s of [-1, 1]) {
      add(Sph(0.08, 10, 8), C(sk, 0.96), { s: [0.55, 1, 0.75], p: [s * 0.43, 0.42, 0.02] });
      add(Sph(0.083, 14, 10), '#fbfbf8', { s: [1, 1.18, 0.55], p: [s * 0.155, 0.46, 0.355] });
      add(Sph(0.056, 12, 10), '#4a2c1a', { s: [1, 1.12, 0.45], p: [s * 0.155, 0.455, 0.385] });
      add(Sph(0.03, 10, 8), '#120c09', { s: [1, 1.1, 0.4], p: [s * 0.155, 0.455, 0.403] });
      add(Sph(0.017, 8, 6), '#ffffff', { p: [s * 0.155 + 0.022, 0.482, 0.41] });
      const bc = L.hair === 'none' ? '#4a3426' : C(hc, 0.72);
      add(Box(0.13, 0.026, 0.03), bc, { rz: -s * 0.08, p: at(s * 0.155, 0.6, 0.008) });
      if (girl) {
        add(Box(0.14, 0.022, 0.03), '#1a1210', { rz: -s * 0.12, p: at(s * 0.16, 0.548, 0.01) });
        add(Box(0.045, 0.02, 0.02), '#1a1210', { rz: s * 0.5, p: at(s * 0.238, 0.556, 0.005) });
      }
      if (L.blush) add(Sph(0.062, 10, 8), '#ff8a9a', { s: [1.25, 0.6, 0.35], p: at(s * 0.25, 0.36, 0) });
    }
    add(Sph(0.042, 10, 8), C(sk, 0.92), { s: [1, 0.85, 0.85], p: at(0, 0.37, 0.012) });
    add(Tor(0.058, 0.014, 6, 14, PI), '#8a3434', { rz: PI, p: at(0, 0.312, 0.004) });

    /* facial hair */
    const stub = mixc(sk, hc, 0.45);
    if (L.beard === 'stubble') shell(HR + 0.006, PI / 2 - 1.05, 2.1, 0.62 * PI, 0.3 * PI, stub);
    if (L.beard === 'mous' || L.beard === 'beard' || L.beard === 'long') {
      add(Cap(0.028, 0.13, 8), hc, { rz: PI / 2, p: at(0, 0.343, 0.014) });
      for (const s of [-1, 1]) add(Sph(0.03, 8, 6), hc, { p: at(s * 0.085, L.beard === 'long' ? 0.3 : 0.325, 0.01) });
    }
    if (L.beard === 'beard' || L.beard === 'long') {
      shell(HR + 0.022, PI / 2 - 1.3, 2.6, 0.63 * PI, 0.33 * PI, hc);
      add(Sph(0.13, 12, 10), hc, { s: [1.2, 0.9, 0.9], p: [0, 0.06, 0.29] });
      for (const s of [-1, 1]) add(Box(0.06, 0.2, 0.14), hc, { p: [s * 0.41, 0.38, 0.1] });
    }
    if (L.beard === 'long') add(Con(0.22, 0.8, 14), hc, { rx: PI, p: [0, -0.22, 0.31] });

    /* hair */
    const cap = (r = HR + 0.025, col = hc) => shell(r, 0, TAU, 0, 0.36 * PI, col, { rx: -0.2 });
    const back = (to = 0.75, r = HR + 0.02, col = hc) => shell(r, PI, PI, 0.15 * PI, (to - 0.15) * PI, col);
    const tie = (x, y, z, rx = 0) => add(Tor(0.11, 0.028, 6, 14), L.acc, { rx: PI / 2 + rx, p: [x, y, z] });
    const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    const dirTo = (th, ph, r) => [-r * Math.cos(ph) * Math.sin(th), HC + r * Math.cos(th) * 1.04, r * Math.sin(ph) * Math.sin(th) * 0.97];
    const UP = new T.Vector3(0, 1, 0);
    const spike = (th, ph, r, len, rad, col, flat) => {
      const d = new T.Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)).normalize();
      const p = dirTo(th, ph, r + len * 0.35);
      add(Con(rad, len, 8), col, { s: flat ? [0.45, 1, 1] : undefined, q: new T.Quaternion().setFromUnitVectors(UP, d), p });
    };
    const h = L.hair;
    if (h === 'short') { cap(); back(); add(Sph(0.2, 14, 10), hc, { s: [1.5, 0.5, 0.9], rz: 0.25, p: [0.06, 0.86, 0.2] }); }
    else if (h === 'buzz') { const bz = mixc(hc, sk, 0.25); cap(HR + 0.01, bz); back(0.7, HR + 0.008, bz); }
    else if (h === 'curly') {
      cap(); back(0.7);
      for (let i = 0; i < 34; i++) {
        const th = 0.04 * PI + rnd() * 0.6 * PI, ph = rnd() * TAU;
        if (th > 0.28 * PI && Math.abs(Math.sin(ph) - 1) < 0.35) continue;
        add(Sph(0.1 + rnd() * 0.035, 10, 8), C(hc, 0.9 + rnd() * 0.2), { p: dirTo(th, ph, HR + 0.04) });
      }
    } else if (h === 'long') {
      cap(); back(0.8);
      add(Cap(0.35, 0.56, 14), hc, { s: [1.18, 1, 0.46], p: [0, 0.18, -0.3] });
      for (const s of [-1, 1]) add(Cap(0.1, 0.5, 10), hc, { s: [0.9, 1, 0.8], p: [s * 0.41, 0.22, 0.03] });
      add(Sph(0.25, 16, 10), hc, { s: [1.35, 0.42, 0.85], rz: -0.3, p: [-0.08, 0.76, 0.22] });
    } else if (h === 'bob') {
      shell(HR + 0.045, PI / 2 + 0.95, TAU - 1.9, 0, 0.73 * PI, hc);
      shell(HR + 0.04, PI / 2 - 0.98, 1.96, 0.02 * PI, 0.35 * PI, hc);
    } else if (h === 'bun') {
      cap(); back(0.72);
      add(Sph(0.19, 14, 12), hc, { p: [0, 0.98, -0.14] });
      tie(0, 0.86, -0.1, -0.5);
    } else if (h === 'buns') {
      cap(); back(0.72);
      for (const s of [-1, 1]) { add(Sph(0.16, 14, 12), hc, { p: [s * 0.31, 0.86, -0.06] }); tie(s * 0.25, 0.76, -0.04, -0.3); }
    } else if (h === 'pony') {
      cap(); back(0.72);
      tie(0, 0.62, -0.44, 0.9);
      add(Cap(0.12, 0.45, 12), hc, { rx: 0.45, p: [0, 0.36, -0.56] });
    } else if (h === 'braids') {
      cap(); back(0.74);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 7; i++) { const k = i / 6; add(Sph(0.075 - k * 0.012, 10, 8), C(hc, i % 2 ? 0.88 : 1), { p: [s * (0.37 - k * 0.06), 0.3 - k * 0.62, 0.08 + k * 0.27] }); }
        add(Tor(0.05, 0.02, 6, 12), L.acc, { rx: PI / 2, p: [s * 0.31, -0.36, 0.36] });
      }
    } else if (h === 'spiky') {
      cap(); back();
      const sp = [[0.05, 1.6], [0.16, 0.9], [0.16, 2.4], [0.2, 1.6], [0.28, 3.9], [0.22, 4.7], [0.3, 0.3], [0.3, 2.9], [0.38, 4.71]];
      for (const [th, ph] of sp) spike(th * PI, ph, HR + 0.02, 0.3, 0.09, hc);
    } else if (h === 'mohawk') {
      const bz = mixc(hc, sk, 0.55); cap(HR + 0.008, bz); back(0.7, HR + 0.006, bz);
      for (const [th, ph] of [[0.3, PI / 2], [0.18, PI / 2], [0.06, PI / 2], [0.08, 3 * PI / 2], [0.2, 3 * PI / 2], [0.32, 3 * PI / 2], [0.44, 3 * PI / 2]]) spike(th * PI, ph, HR + 0.01, 0.28, 0.09, hc, true);
    }

    /* glasses and goggles */
    const frame = (c, temp = true) => {
      add(Cyl(0.011, 0.011, 0.1, 6), c, { rz: PI / 2, p: [0, 0.48, 0.445] });
      if (temp) for (const s of [-1, 1]) add(Box(0.014, 0.014, 0.44), c, { ry: -s * 0.42, p: [s * 0.34, 0.47, 0.22] });
    };
    const onEyes = L.gog === 'ski' || L.gog === 'swim';
    if (!onEyes) {
      if (L.specs === 'round') { for (const s of [-1, 1]) add(Tor(0.1, 0.013, 6, 22), '#2a2420', { p: [s * 0.155, 0.46, 0.44] }); frame('#2a2420'); }
      else if (L.specs === 'square') {
        for (const s of [-1, 1]) {
          const x = s * 0.155;
          add(Box(0.22, 0.034, 0.03), '#1d1a19', { p: [x, 0.54, 0.44] }); add(Box(0.22, 0.022, 0.03), '#1d1a19', { p: [x, 0.385, 0.44] });
          add(Box(0.03, 0.17, 0.03), '#1d1a19', { p: [x - 0.096, 0.462, 0.44] }); add(Box(0.03, 0.17, 0.03), '#1d1a19', { p: [x + 0.096, 0.462, 0.44] });
        }
        frame('#1d1a19');
      } else if (L.specs === 'shades') {
        for (const s of [-1, 1]) add(Sph(0.105, 14, 10), '#16161d', { s: [1.08, 0.82, 0.28], p: [s * 0.155, 0.455, 0.435] });
        add(Box(0.5, 0.03, 0.03), '#16161d', { p: [0, 0.535, 0.44] }); frame('#16161d');
      } else if (L.specs === 'heart') {
        for (const s of [-1, 1]) {
          const x = s * 0.155;
          add(Sph(0.056, 10, 8), '#ff4f9a', { s: [1, 1, 0.35], p: [x - 0.038, 0.485, 0.44] }); add(Sph(0.056, 10, 8), '#ff4f9a', { s: [1, 1, 0.35], p: [x + 0.038, 0.485, 0.44] });
          add(Box(0.1, 0.1, 0.035), '#ff4f9a', { rz: PI / 4, p: [x, 0.432, 0.44] });
        }
        frame('#ff4f9a');
      } else if (L.specs === 'aviator') {
        for (const s of [-1, 1]) {
          add(Sph(0.11, 14, 10), '#6b4026', { s: [1, 0.88, 0.28], p: [s * 0.16, 0.45, 0.432] });
          add(Tor(0.11, 0.01, 6, 22), '#d9b54a', { s: [1, 0.88, 1], p: [s * 0.16, 0.45, 0.44] });
        }
        frame('#d9b54a');
        add(Cyl(0.009, 0.009, 0.12, 6), '#d9b54a', { rz: PI / 2, p: [0, 0.53, 0.445] });
      }
    }
    if (L.gog === 'skiUp' || L.gog === 'ski') {
      const up = L.gog === 'skiUp', o = up ? { rx: -0.55, dy: 0.06 } : { dy: 0.02 };
      shell(HR + 0.03, 0, TAU, 0.5 * PI - 0.035, 0.07, '#26262b', o);
      shell(HR + 0.06, PI / 2 - 0.78, 1.56, 0.5 * PI - 0.15, 0.3, L.acc, o);
      shell(HR + 0.072, PI / 2 - 0.62, 1.24, 0.5 * PI - 0.11, 0.11, '#ff9a5a', o);
      shell(HR + 0.072, PI / 2 - 0.62, 1.24, 0.5 * PI, 0.11, '#9b5cff', o);
    } else if (L.gog === 'brass') {
      shell(HR + 0.03, 0, TAU, 0.5 * PI - 0.04, 0.08, '#5a3a22', { rx: -0.5, dy: 0.06 });
      for (const s of [-1, 1]) {
        add(Cyl(0.095, 0.095, 0.09, 14), '#c9a24a', { rx: PI / 2 - 0.5, p: [s * 0.15, 0.7, 0.37] });
        add(Cyl(0.075, 0.075, 0.02, 14), '#1f3440', { rx: PI / 2 - 0.5, p: [s * 0.15, 0.72, 0.415] });
      }
    } else if (L.gog === 'swim') {
      for (const s of [-1, 1]) add(Sph(0.085, 12, 10), '#3fd0ff', { s: [1.1, 0.8, 0.5], p: [s * 0.155, 0.46, 0.425] });
      shell(HR + 0.02, 0, TAU, 0.5 * PI - 0.03, 0.06, L.acc, { dy: 0.02 });
      add(Cyl(0.01, 0.01, 0.1, 6), L.acc, { rz: PI / 2, p: [0, 0.47, 0.44] });
    }

    /* hats */
    const hat = L.hat, a = L.acc;
    if (hat === 'cap' || hat === 'capB') {
      const ry = hat === 'capB' ? PI : 0;
      add(Sph(HR + 0.05, 24, 12, 0, TAU, 0, 0.44 * PI), a, { s: [1, 1.04, 0.97], rx: -0.12, ry, p: [0, HC + 0.02, 0] });
      add(Cyl(0.3, 0.3, 0.035, 18, false, -PI / 2, PI), C(a, 0.84), { s: [1.25, 1, 1.5], rx: 0.15, ry, p: [0, HC + 0.17, (ry ? -1 : 1) * 0.3] });
      add(Sph(0.04, 8, 6), C(a, 0.84), { p: [0, HC + 0.5, -0.03] });
    } else if (hat === 'beanie') {
      add(Cyl(0.455, 0.465, 0.15, 24, true), C(a, 0.82), { s: [1, 1, 0.97], rx: -0.12, p: [0, HC + 0.25, -0.02] });
      add(Sph(0.46, 22, 12, 0, TAU, 0, 0.5 * PI), a, { s: [1, 1.18, 0.97], rx: -0.12, p: [0, HC + 0.31, -0.03] });
      add(Sph(0.1, 10, 8), C(a, 1.6), { p: [0, HC + 0.86, -0.12] });
    } else if (hat === 'bucket') {
      add(Cyl(0.4, 0.47, 0.34, 20), a, { p: [0, HC + 0.44, 0] });
      add(Cyl(0.48, 0.72, 0.12, 24, true), C(a, 0.88), { p: [0, HC + 0.25, 0] });
    } else if (hat === 'band') add(Tor(0.455, 0.035, 8, 32), a, { rx: PI / 2 - 0.35, p: [0, HC + 0.17, -0.02] });
    else if (hat === 'flowers') {
      add(Tor(0.455, 0.018, 6, 32), '#4f8a3c', { rx: PI / 2 - 0.35, p: [0, HC + 0.17, -0.02] });
      const fc = ['#ff8fb8', '#ffffff', '#ffd34d', '#b79cff', '#ff9f7a'], tilt = new T.Euler(-0.35, 0, 0);
      for (let i = 0; i < 11; i++) {
        const an = (i / 11) * TAU, v = new T.Vector3(Math.sin(an) * 0.455, 0, Math.cos(an) * 0.455).applyEuler(tilt);
        add(Sph(0.058, 10, 8), fc[i % fc.length], { s: [1, 0.75, 1], p: [v.x, HC + 0.17 + v.y + 0.02, v.z - 0.02] });
        add(Sph(0.022, 6, 5), '#ffcf3a', { p: [v.x * 1.06, HC + 0.17 + v.y + 0.06, v.z * 1.06 - 0.02] });
      }
    } else if (hat === 'party') {
      const hgt = 0.62, r0 = 0.22;
      for (let i = 0; i < 3; i++) {
        const y0 = (i * hgt) / 3, y1 = ((i + 1) * hgt) / 3;
        add(Cyl(r0 * (1 - y1 / hgt) + 0.001, r0 * (1 - y0 / hgt), hgt / 3, 16), i % 2 ? '#fff6e0' : a, { rz: -0.18, p: [0.06 + Math.sin(0.18) * ((y0 + y1) / 2), HC + 0.42 + ((y0 + y1) / 2) * Math.cos(0.18), -0.02] });
      }
      add(Sph(0.06, 10, 8), '#ffcf3a', { p: [0.06 + Math.sin(0.18) * hgt, HC + 0.42 + hgt * Math.cos(0.18), -0.02] });
    } else if (hat === 'wizard') {
      add(Cyl(0.72, 0.72, 0.03, 28), a, { rx: -0.1, p: [0, HC + 0.3, -0.02] });
      add(Cyl(0.432, 0.432, 0.08, 20, true), '#ffc14d', { p: [0, HC + 0.36, -0.03] });
      add(Con(0.42, 1.0, 20), a, { rx: -0.22, p: [0, HC + 0.84, -0.13] });
      add(new T.OctahedronGeometry(0.07), '#ffd34d', { p: [0.16, HC + 0.7, 0.2] });
    } else if (hat === 'crown') {
      add(Cyl(0.3, 0.28, 0.16, 16, true), '#ffcf3a', { p: [0, HC + 0.5, -0.02] });
      for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU; add(Con(0.055, 0.15, 6), '#ffcf3a', { p: [Math.sin(an) * 0.29, HC + 0.65, Math.cos(an) * 0.29 - 0.02] }); }
      add(Sph(0.035, 8, 6), '#e23d3d', { p: [0, HC + 0.5, 0.29] });
      add(Sph(0.035, 8, 6), '#4f7cff', { p: [0, HC + 0.5, -0.33] });
    } else if (hat === 'bow') {
      for (const s of [-1, 1]) add(Sph(0.12, 12, 10), a, { s: [1.2, 0.85, 0.5], rz: s * 0.4, p: [0.2 + s * 0.13, HC + 0.42, 0.08] });
      add(Sph(0.05, 8, 6), C(a, 0.85), { p: [0.2, HC + 0.42, 0.1] });
    }
    if (L.phones) {
      add(Tor(0.49, 0.03, 6, 24, PI), '#2a2a30', { rx: -0.1, p: [0, HC, 0] });
      for (const s of [-1, 1]) {
        add(Cyl(0.13, 0.13, 0.1, 16), a, { rz: PI / 2, p: [s * 0.47, HC, 0] });
        add(Cyl(0.11, 0.11, 0.04, 14), '#1d1d22', { rz: PI / 2, p: [s * 0.425, HC, 0] });
      }
    }
  });
}
/* how tall a character stands, with its hat on: name tags and chat bubbles go above it */
const TOPS = { cap: 3.22, capB: 3.22, beanie: 3.42, bucket: 3.3, party: 3.78, wizard: 3.98, crown: 3.32, bow: 3.2, flowers: 3.16 };

/* a whole character: the same joints as the walking and dancing poses in world.js expect */
function build(three, look, mat) {
  T = three;
  const L = look || resolve({}), D = DIM[L.body] || DIM.b, root = new T.Group();
  const meshes = [];
  const mk = (geo, parent) => { if (!geo) return null; const m = new T.Mesh(geo, mat); parent.add(m); meshes.push(m); return m; };
  const leg = s => { const p = new T.Group(); p.position.set(s * D.lx, 1.0, 0); mk(legGeo(L, D), p); root.add(p); return p; };
  const legN = leg(-1), legP = leg(1);
  const torso = new T.Group(); torso.position.y = 1.0; root.add(torso); mk(torsoGeo(L, D), torso);
  const skirt = new T.Group(); torso.add(skirt); mk(skirtGeo(L, D), skirt);
  const head = new T.Group(); head.position.y = HEADY; torso.add(head); mk(headGeo(L, D), head);
  const arm = s => { const p = new T.Group(); p.position.set(s * D.sx, 1.0, 0); mk(armGeo(L, D), p); torso.add(p); return p; };
  const armN = arm(-1), armP = arm(1);
  let wl = null, wr = null;
  if (L.wings) {
    const wing = s => { const p = new T.Group(); p.position.set(s * 0.1, 0.86, -zf(D, 0.86) - 0.03); p.rotation.y = s * 0.55; const m = mk(wingGeo(), p); if (s < 0) m.scale.x = -1; torso.add(p); return p; };
    wl = wing(-1); wr = wing(1);
  }
  const top = (TOPS[L.hat] || (L.hair === 'buns' || L.hair === 'bun' || L.hair === 'spiky' || L.hair === 'mohawk' ? 3.24 : 3.12)) + (L.phones ? 0.04 : 0);
  return {
    root, legN, legP, armN, armP, torso, head, skirt, wl, wr, top, meshes, key: L.key || '',
    tick(t) { if (wl) { const f = Math.sin(t * 2.2) * 0.16; wl.rotation.y = -0.55 - f; wr.rotation.y = 0.55 + f; } }
  };
}

/* ---------- a little portrait, for places without 3D ---------- */
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function svg(look) {
  const L = look || resolve({}), sk = L.skin, hc = L.hairC, t = L.topC, b = L.botC, a = L.acc, girl = L.body === 'g';
  const o = [];
  const sh = (hex, k) => { const n = parseInt(String(hex).slice(1), 16) || 0, f = v => Math.round(Math.max(0, Math.min(255, v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  o.push('<ellipse cx="50" cy="115" rx="24" ry="4" fill="#000" opacity=".25"/>');
  if (L.wings) o.push('<ellipse cx="28" cy="66" rx="16" ry="9" fill="#f4f0ff" transform="rotate(-25 28 66)"/><ellipse cx="72" cy="66" rx="16" ry="9" fill="#f4f0ff" transform="rotate(25 72 66)"/>');
  if (L.hair === 'long' || L.hair === 'braids') o.push(`<rect x="31" y="26" width="38" height="${L.hair === 'long' ? 44 : 30}" rx="12" fill="${hc}"/>`);
  if (L.hair === 'pony') o.push(`<ellipse cx="66" cy="44" rx="7" ry="15" fill="${hc}"/>`);
  const bare = (longTop(L) || skirtBot(L)) && !(longTop(L) && (L.bot === 'jeans' || L.bot === 'joggers'));
  const legC = bare ? sk : b;
  o.push(`<rect x="39" y="84" width="9" height="${L.bot === 'shorts' ? 10 : 24}" rx="3" fill="${b}"/><rect x="52" y="84" width="9" height="${L.bot === 'shorts' ? 10 : 24}" rx="3" fill="${b}"/>`);
  if (bare || L.bot === 'shorts') o.push(`<rect x="40" y="${L.bot === 'shorts' ? 93 : 84}" width="7" height="${L.bot === 'shorts' ? 15 : 24}" rx="3" fill="${legC}"/><rect x="53" y="${L.bot === 'shorts' ? 93 : 84}" width="7" height="${L.bot === 'shorts' ? 15 : 24}" rx="3" fill="${legC}"/>`);
  o.push(`<rect x="36" y="106" width="13" height="6" rx="3" fill="${L.shoeC}"/><rect x="51" y="106" width="13" height="6" rx="3" fill="${L.shoeC}"/>`);
  const skirtC = longTop(L) || L.top === 'kurta' ? t : b;
  if (longTop(L) || L.top === 'kurta' || skirtBot(L)) { const y2 = L.top === 'robe' || L.bot === 'long' ? 108 : L.top === 'kurta' ? 96 : 92; o.push(`<path d="M37 76h26l${L.top === 'kurta' ? 3 : 8} ${y2 - 76}H${L.top === 'kurta' ? 34 : 29}z" fill="${skirtC}"/>`); }
  o.push(`<rect x="${girl ? 22 : 20}" y="58" width="9" height="26" rx="4.5" fill="${L.top === 'tee' || L.top === 'dress' ? sk : t}"/><rect x="${girl ? 69 : 71}" y="58" width="9" height="26" rx="4.5" fill="${L.top === 'tee' || L.top === 'dress' ? sk : t}"/>`);
  if (L.top === 'tee' || L.top === 'dress') o.push(`<rect x="${girl ? 21 : 19}" y="57" width="11" height="10" rx="5" fill="${t}"/><rect x="${girl ? 68 : 70}" y="57" width="11" height="10" rx="5" fill="${t}"/>`);
  o.push(`<circle cx="${girl ? 26.5 : 24.5}" cy="86" r="4" fill="${sk}"/><circle cx="${girl ? 73.5 : 75.5}" cy="86" r="4" fill="${sk}"/>`);
  o.push(`<rect x="${girl ? 31 : 29}" y="55" width="${girl ? 38 : 42}" height="30" rx="10" fill="${t}"/>`);
  if (L.top === 'hoodie' || L.top === 'robe') o.push(`<path d="M38 56q12 8 24 0" stroke="${sh(t, 0.8)}" stroke-width="4" fill="none"/>`);
  if (L.top === 'jacket') o.push(`<rect x="45" y="57" width="10" height="27" fill="${a}"/>`);
  if (L.top === 'sweater') o.push(`<rect x="${girl ? 31 : 29}" y="66" width="${girl ? 38 : 42}" height="5" fill="${a}"/>`);
  if (L.top === 'shirt' || L.top === 'kurta') o.push(`<rect x="48.5" y="57" width="3" height="${L.top === 'kurta' ? 14 : 27}" fill="${L.top === 'kurta' ? a : sh(t, 0.85)}"/>`);
  if (L.scarf) o.push(`<rect x="38" y="52" width="24" height="7" rx="3.5" fill="${a}"/><rect x="53" y="56" width="6" height="15" rx="2" fill="${sh(a, 0.85)}"/>`);
  if (L.bag) o.push(`<rect x="36" y="56" width="4" height="22" rx="2" fill="${sh(a, 0.75)}"/><rect x="60" y="56" width="4" height="22" rx="2" fill="${sh(a, 0.75)}"/>`);
  o.push(`<rect x="45.5" y="47" width="9" height="9" fill="${sk}"/>`);
  if (L.hair === 'bob') o.push(`<path d="M27 40a23 23 0 0 1 46 0v12h-8V36H35v16h-8z" fill="${hc}"/>`);
  o.push(`<circle cx="30" cy="34" r="4" fill="${sh(sk, 0.95)}"/><circle cx="70" cy="34" r="4" fill="${sh(sk, 0.95)}"/>`);
  o.push(`<ellipse cx="50" cy="32" rx="20" ry="21" fill="${sk}"/>`);
  o.push(`<ellipse cx="42.5" cy="33" rx="4.2" ry="5" fill="#fff"/><ellipse cx="57.5" cy="33" rx="4.2" ry="5" fill="#fff"/><circle cx="42.5" cy="33.5" r="2.8" fill="#4a2c1a"/><circle cx="57.5" cy="33.5" r="2.8" fill="#4a2c1a"/><circle cx="43.5" cy="32.2" r="0.9" fill="#fff"/><circle cx="58.5" cy="32.2" r="0.9" fill="#fff"/>`);
  o.push(`<path d="M38 25.5h8M54 25.5h8" stroke="${L.hair === 'none' ? '#4a3426' : sh(hc, 0.72)}" stroke-width="1.8" stroke-linecap="round"/>`);
  o.push('<path d="M46 42q4 3.4 8 0" stroke="#8a3434" stroke-width="1.6" fill="none" stroke-linecap="round"/>');
  if (L.blush) o.push('<ellipse cx="37" cy="40" rx="3.6" ry="2" fill="#ff8a9a" opacity=".8"/><ellipse cx="63" cy="40" rx="3.6" ry="2" fill="#ff8a9a" opacity=".8"/>');
  if (L.beard === 'beard' || L.beard === 'long') o.push(`<path d="M31 38q2 ${L.beard === 'long' ? 30 : 16} 19 ${L.beard === 'long' ? 30 : 16}t19-${L.beard === 'long' ? 30 : 16}q-6 8-19 8t-19-8z" fill="${hc}"/>`);
  else if (L.beard === 'stubble') o.push(`<path d="M33 40q3 12 17 12t17-12q-5 6-17 6t-17-6z" fill="${hc}" opacity=".35"/>`);
  if (L.beard === 'mous' || L.beard === 'beard' || L.beard === 'long') o.push(`<path d="M43 40.5q7-4 14 0" stroke="${hc}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
  const hair = {
    short: `<path d="M29.5 30a20.5 20.5 0 0 1 41 0q-4-9-15-10l-4 3-3-3q-13 1-19 10z" fill="${hc}"/>`,
    buzz: `<path d="M30 28a20 20 0 0 1 40 0q-20-8-40 0z" fill="${hc}" opacity=".85"/>`,
    curly: Array.from({ length: 11 }, (_, i) => { const an = PI + (i / 10) * PI; return `<circle cx="${(50 + Math.cos(an) * 20).toFixed(1)}" cy="${(30 + Math.sin(an) * 19).toFixed(1)}" r="6.5" fill="${hc}"/>`; }).join(''),
    long: `<path d="M29.5 32a20.5 20.5 0 0 1 41 0q-10-12-25-6-8 3-16 6z" fill="${hc}"/>`,
    bob: `<path d="M30 28a20 20 0 0 1 40 0q-20-2-40 0z" fill="${hc}"/>`,
    bun: `<circle cx="50" cy="8" r="7" fill="${hc}"/><path d="M29.5 30a20.5 20.5 0 0 1 41 0q-20-10-41 0z" fill="${hc}"/>`,
    buns: `<circle cx="34" cy="13" r="6.5" fill="${hc}"/><circle cx="66" cy="13" r="6.5" fill="${hc}"/><path d="M29.5 30a20.5 20.5 0 0 1 41 0q-20-10-41 0z" fill="${hc}"/>`,
    pony: `<path d="M29.5 30a20.5 20.5 0 0 1 41 0q-20-10-41 0z" fill="${hc}"/>`,
    braids: `<path d="M29.5 30a20.5 20.5 0 0 1 41 0q-20-10-41 0z" fill="${hc}"/><path d="M31 44v20M69 44v20" stroke="${hc}" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 2"/>`,
    spiky: `<path d="M30 28l2-12 6 6 4-11 5 9 5-10 4 10 6-8 3 11 5-4-2 9q-19-9-38 0z" fill="${hc}"/>`,
    mohawk: `<path d="M45 26l2-16 3 4 3-4 2 16z" fill="${hc}"/>`,
    none: ''
  };
  o.push(hair[L.hair] || '');
  const onEyes = L.gog === 'ski' || L.gog === 'swim';
  if (!onEyes) {
    if (L.specs === 'round') o.push('<circle cx="42.5" cy="33" r="5.6" fill="none" stroke="#2a2420" stroke-width="1.5"/><circle cx="57.5" cy="33" r="5.6" fill="none" stroke="#2a2420" stroke-width="1.5"/><path d="M48 32.5h4" stroke="#2a2420" stroke-width="1.5"/>');
    else if (L.specs === 'square') o.push('<rect x="36" y="28" width="13" height="10" rx="1.5" fill="none" stroke="#1d1a19" stroke-width="2"/><rect x="51" y="28" width="13" height="10" rx="1.5" fill="none" stroke="#1d1a19" stroke-width="2"/><path d="M49 32h2" stroke="#1d1a19" stroke-width="2"/>');
    else if (L.specs === 'shades') o.push('<rect x="35.5" y="28.5" width="14" height="9" rx="4" fill="#16161d"/><rect x="50.5" y="28.5" width="14" height="9" rx="4" fill="#16161d"/><path d="M35 29h30" stroke="#16161d" stroke-width="2"/>');
    else if (L.specs === 'heart') o.push('<path d="M42.5 38l-6-6a3.4 3.4 0 0 1 6-3.6 3.4 3.4 0 0 1 6 3.6zM57.5 38l-6-6a3.4 3.4 0 0 1 6-3.6 3.4 3.4 0 0 1 6 3.6z" fill="#ff4f9a"/>');
    else if (L.specs === 'aviator') o.push('<path d="M36 30h13q0 9-6.5 9T36 30zM51 30h13q0 9-6.5 9T51 30z" fill="#6b4026" stroke="#d9b54a" stroke-width="1.2"/>');
  }
  if (L.gog === 'skiUp' || L.gog === 'ski') { const y = L.gog === 'ski' ? 28 : 15; o.push(`<rect x="31" y="${y}" width="38" height="11" rx="5.5" fill="${a}"/><rect x="34" y="${y + 2}" width="32" height="7" rx="3.5" fill="#ff9a5a"/><rect x="34" y="${y + 5.5}" width="32" height="3.5" rx="1.7" fill="#9b5cff"/>`); }
  else if (L.gog === 'brass') o.push('<circle cx="43" cy="20" r="5" fill="#1f3440" stroke="#c9a24a" stroke-width="2.4"/><circle cx="57" cy="20" r="5" fill="#1f3440" stroke="#c9a24a" stroke-width="2.4"/>');
  else if (L.gog === 'swim') o.push(`<ellipse cx="42.5" cy="33" rx="6" ry="4.6" fill="#3fd0ff"/><ellipse cx="57.5" cy="33" rx="6" ry="4.6" fill="#3fd0ff"/><path d="M30 32h40" stroke="${a}" stroke-width="1.6"/>`);
  const hats = {
    cap: `<path d="M29 24a21 21 0 0 1 42 0z" fill="${a}"/><path d="M50 24h26q-2 4-26 4z" fill="${sh(a, 0.84)}"/>`,
    capB: `<path d="M29 24a21 21 0 0 1 42 0z" fill="${a}"/><path d="M50 24H24q2 4 26 4z" fill="${sh(a, 0.84)}"/>`,
    beanie: `<path d="M29 22a21 21 0 0 1 42 0z" fill="${a}"/><rect x="28" y="19" width="44" height="7" rx="3" fill="${sh(a, 0.82)}"/><circle cx="50" cy="1.5" r="4" fill="#f5f2ea"/>`,
    bucket: `<path d="M33 22l3-13h28l3 13z" fill="${a}"/><path d="M24 25q26-6 52 0l-4-4H28z" fill="${sh(a, 0.88)}"/>`,
    band: `<path d="M30 25q20-7 40 0" stroke="${a}" stroke-width="3.4" fill="none"/>`,
    flowers: ['#ff8fb8', '#ffffff', '#ffd34d', '#b79cff', '#ff9f7a', '#ff8fb8', '#ffffff'].map((c, i) => `<circle cx="${32 + i * 6}" cy="${18 + Math.abs(i - 3) * 1.4}" r="3" fill="${c}"/>`).join(''),
    party: `<path d="M50-8l10 24H40z" fill="${a}"/><circle cx="50" cy="-8" r="3" fill="#ffcf3a"/>`,
    wizard: `<path d="M50-20l14 36H36z" fill="${a}"/><path d="M22 17q28-6 56 0-28 4-56 0z" fill="${a}"/><rect x="36" y="12" width="28" height="3" fill="#ffc14d"/>`,
    crown: '<path d="M37 15l2-10 5 6 6-8 6 8 5-6 2 10z" fill="#ffcf3a"/>',
    bow: `<path d="M60 12l-9-5v10zM60 12l9-5v10z" fill="${a}"/><circle cx="60" cy="12" r="2.4" fill="${sh(a, 0.85)}"/>`
  };
  o.push(hats[L.hat] || '');
  if (L.phones) o.push(`<path d="M28 32a22 22 0 0 1 44 0" stroke="#2a2a30" stroke-width="3" fill="none"/><rect x="24" y="28" width="7" height="12" rx="3" fill="${a}"/><rect x="69" y="28" width="7" height="12" rx="3" fill="${a}"/>`);
  return `<svg viewBox="0 -22 100 142" aria-hidden="true">${o.join('')}</svg>`;
}

/* ---------- the turntable in the studio ---------- */
const PV = { r: null };
function preview(host, look) {
  if (!window.THREE) return null;
  T = window.THREE;
  if (!PV.r) {
    try {
      const cv = document.createElement('canvas');
      cv.className = 'avcv';
      const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      r.setClearColor(0x000000, 0);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.1, 60);
      cam.position.set(0, 2.05, 8.4); cam.lookAt(0, 1.62, 0);
      scene.add(new T.HemisphereLight(0xffe2f0, 0x2d2440, 0.95));
      const key = new T.DirectionalLight(0xffd6b0, 0.85); key.position.set(3, 5, 6); scene.add(key);
      const rim = new T.DirectionalLight(0x9fb8ff, 0.7); rim.position.set(-5, 3, -4); scene.add(rim);
      const base = new T.Mesh(new T.CylinderGeometry(1.15, 1.25, 0.14, 40), new T.MeshStandardMaterial({ color: 0x2a2140, roughness: 0.6 }));
      base.position.y = -0.07; scene.add(base);
      const ring = new T.Mesh(new T.TorusGeometry(1.2, 0.025, 6, 60), new T.MeshBasicMaterial({ color: 0xffc14d }));
      ring.rotation.x = PI / 2; ring.position.y = 0.0; scene.add(ring);
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.02, side: T.DoubleSide });
      const turn = new T.Group(); scene.add(turn);
      Object.assign(PV, { r, cv, scene, cam, mat, turn, rig: null, key: '', yaw: 0.5, drag: null, spin: 0.35, hop: 0, t0: performance.now(), on: false, last: 0 });
      const down = e => { PV.drag = { x: e.clientX, yaw: PV.yaw }; PV.spin = 0; cv.setPointerCapture?.(e.pointerId); };
      const move = e => { if (PV.drag) PV.yaw = PV.drag.yaw + (e.clientX - PV.drag.x) * 0.012; };
      const up = () => { PV.drag = null; PV.spin = 0.35; };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    } catch { PV.r = null; return null; }
  }
  host.append(PV.cv);
  const size = () => { const w = host.clientWidth || 260, h = host.clientHeight || 280; PV.r.setSize(w, h, false); PV.cam.aspect = w / h; PV.cam.updateProjectionMatrix(); };
  size();
  const set = lk => {
    const L = typeof lk === 'string' ? resolve({ lk }) : lk;
    if (L.key === PV.key && PV.rig) return;
    if (PV.rig) PV.turn.remove(PV.rig.root);
    PV.rig = build(T, L, PV.mat); PV.key = L.key; PV.turn.add(PV.rig.root); PV.hop = 1;
  };
  set(look);
  const frame = now => {
    if (!PV.cv.isConnected) { PV.on = false; return; }
    const dt = Math.min(0.05, (now - (PV.last || now)) / 1000); PV.last = now;
    const t = (now - PV.t0) / 1000, R = PV.rig;
    PV.yaw += PV.spin * dt;
    PV.turn.rotation.y = PV.yaw;
    if (R) {
      PV.hop = Math.max(0, PV.hop - dt * 2.2);
      const hop = Math.sin(PV.hop * PI) * 0.22;
      R.root.position.y = hop;
      R.torso.position.y = 1 + Math.sin(t * 2) * 0.012;
      R.armN.rotation.set(Math.sin(t * 1.3) * 0.05, 0, -0.08 - hop * 1.5);
      R.armP.rotation.set(-Math.sin(t * 1.3) * 0.05, 0, 0.08 + hop * 1.5);
      R.legN.rotation.set(0, 0, -0.03); R.legP.rotation.set(0, 0, 0.03);
      R.head.rotation.set(Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.5) * 0.18, 0);
      R.tick(t);
    }
    if (host.clientWidth && Math.abs(PV.cv.width / (PV.r.getPixelRatio() || 1) - host.clientWidth) > 2) size();
    PV.r.render(PV.scene, PV.cam);
    requestAnimationFrame(frame);
  };
  if (!PV.on) { PV.on = true; PV.last = 0; requestAnimationFrame(frame); }
  return { set };
}

/* ---------- the studio: tabs of choices, a turntable, and "Surprise me" ---------- */
const TABS = [['body', 'Body'], ['hair', 'Hair'], ['outfit', 'Outfit'], ['face', 'Face'], ['extras', 'Extras']];
function studio(el, o) {
  o = o || {};
  let ix = decode(o.code) || (o.fresh ? random() : starter(o.av, o.shirt, o.scarf));
  let tab = 'body', pv = null;
  const code = () => encode(ix);
  const chips = (k, list, label) => `<p class="lbl">${label}</p><div class="seg" role="group" aria-label="${esc(label)}">${list.map(([, n, c], i) => `<button type="button" class="chip${ix[k] === i ? ' on' : ''}" data-ak="${k}" data-av="${i}" aria-pressed="${ix[k] === i}">${c ? `<i class="dot" style="--c:${c}"></i>` : ''}${esc(n)}</button>`).join('')}</div>`;
  const sw = (k, list, label) => `<p class="lbl">${label}</p><div class="sw" role="group" aria-label="${esc(label)}">${list.map(([c, n], i) => `<button type="button" class="swc${ix[k] === i ? ' on' : ''}" style="--c:${c}" data-ak="${k}" data-av="${i}" aria-label="${esc(n)}" aria-pressed="${ix[k] === i}"></button>`).join('')}</div>`;
  const tog = (i, n) => `<button type="button" class="chip${ix.ex & (1 << i) ? ' on' : ''}" data-ex="${i}" aria-pressed="${!!(ix.ex & (1 << i))}">${esc(n)}</button>`;
  const body = () => {
    if (tab === 'body') return chips('body', BODY, 'Body') + sw('skin', SKIN, 'Skin');
    if (tab === 'hair') return chips('hair', HAIR, 'Hairstyle') + sw('hairC', HAIRC, 'Hair colour');
    if (tab === 'outfit') return chips('top', TOP, 'Top') + sw('topC', CLOTH, 'Top colour') + chips('bot', BOT, 'Bottoms') + sw('botC', BOTC, 'Bottoms colour') + chips('shoes', SHOES.map(([, n, c]) => [0, n, c]), 'Shoes');
    if (tab === 'face') return chips('specs', SPECS, 'Glasses') + chips('gog', GOG, 'Goggles') + chips('beard', BEARD, 'Facial hair') + `<p class="lbl">Cheeks</p><div class="seg">${tog(4, 'Rosy cheeks')}</div>`;
    return chips('hat', HAT, 'Hat') + `<p class="lbl">Extras</p><div class="seg">${[0, 1, 2, 3].map(i => tog(i, EXTRA[i][1])).join('')}</div>` + sw('acc', ACC, 'Accent colour') + '<p class="note">Hats, scarves, backpacks, headphones, goggle frames and hair ties wear the accent colour.</p>';
  };
  const render = () => {
    el.innerHTML = `<div class="avst"><div class="avpv" aria-label="Your character, drag to turn it" role="img"></div><div class="avtools"><button type="button" class="b ghost sm" data-arnd>Surprise me</button><span class="note">Drag to turn</span></div><div class="avtabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-at="${k}">${n}</button>`).join('')}</div><div class="avopts" role="tabpanel">${body()}</div></div>`;
    const box = el.querySelector('.avpv');
    pv = preview(box, resolve({ lk: code() }));
    if (!pv) box.innerHTML = svg(resolve({ lk: code() }));
  };
  const opts = () => { const p = el.querySelector('.avopts'); if (p) p.innerHTML = body(); };
  const changed = () => {
    const c = code();
    if (pv) pv.set(resolve({ lk: c })); else { const b = el.querySelector('.avpv'); if (b) b.innerHTML = svg(resolve({ lk: c })); }
    o.onChange?.(c, ix.body === 0 ? 'girl' : 'boy');
  };
  el.onclick = e => {
    const tb = e.target.closest('[data-at]');
    if (tb) { tab = tb.dataset.at; for (const b of el.querySelectorAll('[data-at]')) { const on = b === tb; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); } opts(); return; }
    if (e.target.closest('[data-arnd]')) { ix = random(); opts(); changed(); return; }
    const x = e.target.closest('[data-ex]');
    if (x) { ix.ex ^= 1 << +x.dataset.ex; const on = !!(ix.ex & (1 << +x.dataset.ex)); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); changed(); return; }
    const b = e.target.closest('[data-ak]');
    if (!b) return;
    const k = b.dataset.ak, v = +b.dataset.av;
    ix[k] = v;
    for (const y of el.querySelectorAll(`[data-ak="${k}"]`)) { const on = y === b; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); }
    changed();
  };
  render();
  o.onChange?.(code(), ix.body === 0 ? 'girl' : 'boy');
  return { get code() { return code(); } };
}

window.AvatarKit = {
  FIELDS, BODY, SKIN, HAIR, HAIRC, TOP, CLOTH, BOT, BOTC, SHOES, SPECS, GOG, BEARD, HAT, ACC, EXTRA,
  decode, encode, valid: c => !!decode(c), resolve, codeFor, avOf, starter, random, lookOf,
  build, svg, preview, studio,
  quality(q) { Q = Math.max(0.5, Math.min(1.5, +q || 1)); }
};
})();
