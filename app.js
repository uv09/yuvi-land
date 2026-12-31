/* Yuvi Land 2027: a shared New Year town for friends. Plain script, no build step.
   Data: homes/<userId> (each friend writes their own), invites/<slug> and lane/meta (host only),
   chat/<userId> and songs/<userId> (each writes their own, the host can tidy),
   cards/<random> (anonymous postcards, encrypted to the recipient's postbox key; nothing on them says who sent them or to whom),
   data/users/<id>/capsule and data/users/<id>/postbox (private: time capsule, postbox key),
   data/users/<hostId>/lists/letters/<slug> (the host's drafts and door keys).
   Live moments (fireworks, knocks) go through the room. The walkable 3D town is world.js, loaded after three.js. */
{
'use strict';
const BASE = document.currentScript?.src || location.href;
/* on GitHub Pages the runtime is fire.js (Firebase) instead of Claude's, and friends sign in with their door key */
const WEB = !!(window.claude && window.claude.web);

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const clipML = (s, n) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, n);
const norm = s => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const keys = a => a.map(x => x[0]);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rot = s => ((hash(s) % 70) / 10 - 3.5).toFixed(1);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const short = (s, n = 32) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const initial = n => ([...String(n).trim()][0] || '?').toUpperCase();
const lc = v => v.charAt(0).toLowerCase() + v.slice(1);
const HEX = /^#[0-9a-f]{6}$/i;
const col = (c, d) => (HEX.test(String(c)) ? c : d);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage off */ } }
};

/* ---------- fixed content ---------- */
const NY = new Date(2027, 0, 1).getTime();
const OPEN = new Date(2027, 11, 31).getTime();
const WALLS = [['#ff8fab', 'Rose'], ['#ffcf5c', 'Marigold'], ['#7ed6c9', 'Aqua'], ['#8fc3ff', 'Sky'], ['#c3b1ff', 'Lilac'], ['#ffad7a', 'Apricot'], ['#f4e4c8', 'Cream'], ['#ff7b6b', 'Coral']];
const ROOFS = [['#c2385a', 'Berry'], ['#2f6f8f', 'Slate blue'], ['#8a4a2f', 'Terracotta'], ['#4a3a6b', 'Plum'], ['#d9822b', 'Saffron'], ['#1f5a52', 'Deep teal']];
const DOORS = [['#5b3a29', 'Walnut'], ['#b23a48', 'Red'], ['#2d5d7b', 'Blue'], ['#e0a526', 'Mustard'], ['#33323f', 'Charcoal']];
const RS = [['gable', 'Pointed'], ['round', 'Rounded'], ['flat', 'Terrace']];
const CATS = [['travel', 'Travel', '#8fc3ff'], ['career', 'Career', '#ffcf5c'], ['health', 'Health', '#a8e6b8'], ['love', 'Love & friends', '#ff9fb8'], ['learn', 'Learning', '#c9b8ff'], ['money', 'Money', '#f2df8a'], ['calm', 'Calm', '#bfe7ef'], ['fun', 'Fun', '#ffb38a']];
const CATK = keys(CATS);
const catOf = k => CATS.find(c => c[0] === k) || CATS[7];
const FAVS = [['food', 'Comfort food', 'Maggi at 2 a.m.'], ['drink', 'Chai or coffee?', 'Cutting chai'], ['song', 'Song on repeat', 'Golden Hour'], ['show', 'Show you always rewatch', 'Friends'], ['place', 'Place you dream of', 'Ladakh'], ['joy', 'Small thing that makes you happy', 'Sunsets from the terrace']];
const STAMPS = ['moon', 'lantern', 'star', 'heart'];
const STARTERS = [['Take a solo trip', 'travel'], ['Read 12 books', 'learn'], ['Run my first 10K', 'health'], ['Cook 5 dishes from home', 'fun'], ['Save for something big', 'money'], ['Call home every Sunday', 'love'], ['Sleep before 1 a.m.', 'calm'], ['Land work I’m proud of', 'career']];
const FORTUNES = [
  'A plan you have been circling gets its first real page in February.',
  'Your 2 a.m. idea is better than your 2 p.m. doubt.',
  'Say yes to the trip. Pack lighter than you think.',
  'One brave message changes your whole summer.',
  'You will finish something you were sure you would abandon.',
  'A friend in Yuvi Land will need your advice soon. Give it kindly.',
  'Drink the water. Call home. Book the ticket.',
  'You will laugh until it hurts at least once a month. Non-negotiable.',
  'The December version of you is proud of the one reading this.',
  'Your comfort zone is being renovated. Expect noise, then a better view.',
  'Something small you start in March is something big by October.',
  'Save the screenshot. You will want proof of how far you came.',
  'A door you knocked on in 2026 opens in 2027.',
  'Lucky number: however many homes are lit in Yuvi Land.'
];
const DOOR_TOKEN = 'yuvi-land-door';
const KW1 = ['golden', 'silver', 'sunny', 'lucky', 'cosy', 'brave', 'misty', 'starry', 'velvet', 'happy', 'gentle', 'sparkly', 'mellow', 'bright', 'dreamy', 'fuzzy', 'jolly', 'merry', 'rosy', 'witty', 'amber', 'azure', 'bold', 'breezy', 'bubbly', 'calm', 'candid', 'cheery', 'chilly', 'clever', 'cloudy', 'comfy', 'coral', 'crisp', 'cuddly', 'curly', 'dandy', 'dapper', 'dazzling', 'dewy', 'dizzy', 'dusky', 'eager', 'early', 'easy', 'electric', 'elegant', 'epic', 'fancy', 'fearless', 'festive', 'fiery', 'fluffy', 'frosty', 'gleaming', 'glossy', 'glowing', 'grand', 'grassy', 'groovy', 'hazy', 'hearty', 'honest', 'humble', 'icy', 'indigo', 'jazzy', 'jumpy', 'keen', 'kind', 'leafy', 'lemony', 'lively', 'loyal', 'lunar', 'magic', 'mighty', 'minty', 'modest', 'mossy', 'nimble', 'noble', 'nutty', 'ocean', 'olive', 'peachy', 'pearly', 'peppy', 'perky', 'plucky', 'plush', 'polar', 'polite', 'proud', 'quick', 'quiet', 'quirky', 'radiant', 'rainy', 'rapid', 'rare', 'regal', 'rocky', 'royal', 'rusty', 'sandy', 'sassy', 'savvy', 'scarlet', 'shiny', 'silky', 'sleepy', 'smart', 'smiley', 'smooth', 'snowy', 'snug', 'solar', 'spicy', 'spotty', 'steady', 'stellar', 'stormy', 'sugary', 'super', 'sweet', 'swift', 'tangy', 'tender', 'thrifty', 'tidy', 'tiny', 'toasty', 'tropical', 'trusty', 'twinkly', 'vivid', 'warm', 'wavy', 'wild', 'windy', 'wise', 'wooden', 'woolly', 'zany', 'zesty', 'zippy', 'agile', 'airy', 'artsy', 'balmy', 'beaming', 'blissful', 'blushing', 'bouncy', 'brisk', 'buttery', 'charming', 'chirpy', 'citrus', 'classic', 'cobalt', 'cocoa', 'cosmic', 'creamy', 'crimson', 'crystal', 'curious', 'daring', 'dashing', 'dusty', 'earthy', 'emerald', 'fabled', 'faithful', 'fizzy', 'flashy', 'floral', 'fond', 'fresh', 'friendly', 'funky', 'gallant', 'giddy', 'gilded', 'glad', 'glitzy', 'gracious', 'graceful', 'heroic', 'honeyed', 'hopeful', 'jade', 'jovial', 'joyful', 'juicy', 'lavender', 'lilac', 'lovely', 'lucid', 'lush', 'magenta', 'marble', 'mild', 'nifty', 'painted', 'pastel', 'patient', 'peaceful', 'playful', 'poetic', 'posh', 'precious', 'pretty', 'puffy', 'purple', 'quaint', 'ruby', 'rustic', 'saffron', 'salty', 'sapphire', 'scenic', 'serene', 'sharp', 'shimmery', 'sincere', 'sleek', 'snappy', 'soft', 'sparky', 'speedy', 'spirited', 'sturdy', 'sublime', 'sunlit', 'teal', 'tranquil', 'upbeat', 'valiant', 'vintage', 'violet', 'wholesome', 'winter', 'wiggly', 'wondrous', 'zealous', 'chatty', 'cheeky', 'dainty', 'feisty', 'frisky', 'gutsy', 'handy', 'jaunty', 'lanky'];
const KW2 = ['otter', 'comet', 'lantern', 'panda', 'mango', 'tiger', 'maple', 'pebble', 'rocket', 'koala', 'falcon', 'cookie', 'meteor', 'orchid', 'parrot', 'pickle', 'quokka', 'sparrow', 'tulip', 'walrus', 'acorn', 'almond', 'anchor', 'apple', 'apricot', 'aurora', 'avocado', 'badger', 'bagel', 'balloon', 'bamboo', 'banana', 'banjo', 'beacon', 'beagle', 'bear', 'beetle', 'berry', 'biscuit', 'blossom', 'bluebird', 'bonfire', 'bonsai', 'breeze', 'brownie', 'bubble', 'buffalo', 'bunny', 'butter', 'button', 'cactus', 'camel', 'candle', 'canoe', 'canyon', 'carrot', 'castle', 'cello', 'cherry', 'chestnut', 'chili', 'cinnamon', 'clover', 'cobra', 'coconut', 'compass', 'cosmos', 'cotton', 'crane', 'crayon', 'cricket', 'cupcake', 'daisy', 'dolphin', 'donut', 'dragon', 'drum', 'dumpling', 'eagle', 'echo', 'eclipse', 'feather', 'fern', 'ferret', 'fig', 'firefly', 'flamingo', 'flute', 'fox', 'frog', 'galaxy', 'gazelle', 'gecko', 'ginger', 'giraffe', 'glacier', 'guava', 'guitar', 'hamster', 'harbor', 'harp', 'hazel', 'hedgehog', 'heron', 'hippo', 'honey', 'iceberg', 'igloo', 'iguana', 'island', 'ivy', 'jaguar', 'jasmine', 'jelly', 'jigsaw', 'kettle', 'kite', 'kiwi', 'ladybug', 'lagoon', 'lemon', 'lemur', 'leopard', 'lily', 'lime', 'llama', 'lobster', 'lotus', 'lynx', 'magnet', 'magpie', 'mammoth', 'meadow', 'melon', 'mermaid', 'mint', 'mitten', 'mochi', 'monsoon', 'moose', 'muffin', 'mushroom', 'narwhal', 'nebula', 'nectar', 'noodle', 'nugget', 'oak', 'oasis', 'octopus', 'orbit', 'ostrich', 'owl', 'oyster', 'paddle', 'pancake', 'papaya', 'peacock', 'peanut', 'pear', 'pelican', 'penguin', 'pepper', 'piano', 'pigeon', 'pine', 'pinecone', 'pineapple', 'pixel', 'planet', 'plum', 'pony', 'popcorn', 'poppy', 'pretzel', 'pudding', 'puffin', 'pumpkin', 'puppy', 'quail', 'quartz', 'rabbit', 'raccoon', 'radish', 'rainbow', 'raven', 'reindeer', 'ribbon', 'river', 'robin', 'rose', 'sailboat', 'salmon', 'samosa', 'scooter', 'seahorse', 'seal', 'shell', 'sherbet', 'sloth', 'snail', 'snowflake', 'sparkler', 'squirrel', 'starfish', 'strawberry', 'sunflower', 'swan', 'taco', 'tangerine', 'teacup', 'teapot', 'thistle', 'thunder', 'toffee', 'tomato', 'toucan', 'trumpet', 'turtle', 'ukulele', 'umbrella', 'unicorn', 'valley', 'violin', 'volcano', 'waffle', 'walnut', 'whale', 'willow', 'wombat', 'yak', 'yeti', 'yoyo', 'zebra', 'jalebi', 'ladoo', 'kulfi', 'chutney', 'pakora', 'rangoli', 'diya', 'tabla', 'sitar', 'lassi', 'momo', 'vada', 'idli', 'dosa', 'chikki', 'barfi', 'halwa', 'meerkat', 'panther', 'tortoise', 'goldfish', 'pinwheel'];
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
/* door keys are two words and four digits from 256-word lists: about 590 million keys, each costing 600,000 PBKDF2 rounds to try */
function genKey(taken) { for (;;) { const k = `${KW1[rnd(KW1.length)]}-${KW2[rnd(KW2.length)]}-${1000 + rnd(9000)}`; if (!taken || !taken.has(norm(k))) return k; } }
const ITER = 600000;
const AVS = [['girl', 'Girl'], ['boy', 'Boy']];
const AVK = keys(AVS);
/* songs play inside the town: YouTube (the whole song, for everyone), Spotify (the whole song only for people logged in
   to Spotify in this browser, otherwise a 30-second preview) and Apple Music (previews) */
const YT_RE = /^https:\/\/(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/;
const YTL_RE = /^https:\/\/(?:www\.|m\.|music\.)?youtube\.com\/(?:playlist|watch)\?(?:[^#\s]*&)?list=([A-Za-z0-9_-]{10,80})/;
const SP_RE = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-zA-Z]{2})?\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/;
const AM_RE = /^https:\/\/music\.apple\.com\/[a-z]{2}\/(?:album|playlist|song)\/[A-Za-z0-9%._~-]+\/[A-Za-z0-9.]+(?:\?i=\d+)?$/;
function parseMusic(u) {
  u = String(u || '').trim();
  let m;
  if ((m = u.match(YT_RE))) return { k: 'yt', id: m[1] };
  if ((m = u.match(YTL_RE))) return { k: 'ytl', id: m[1] };
  if ((m = u.match(SP_RE))) return { k: 'sp', type: m[1], uri: `spotify:${m[1]}:${m[2]}` };
  if (AM_RE.test(u)) return { k: 'am', src: 'https://embed.music.apple.com/' + u.slice(24) };
  return null;
}
const CHAT_MAX = 300, CHAT_KEEP = 40, SONGS_MAX = 10;
const randomLook = () => ({ wall: WALLS[rnd(WALLS.length)][0], roof: ROOFS[rnd(ROOFS.length)][0], door: DOORS[rnd(DOORS.length)][0], rs: RS[rnd(RS.length)][0] });
const FAVFORT = {
  food: v => `${v} will taste best after a win. Expect several.`,
  drink: v => `Someone will hand you ${lc(v)} exactly when you need it.`,
  song: v => `“${v}” becomes the soundtrack of a very good day.`,
  show: v => `A rewatch of ${v} rescues a rough Sunday. Allow it.`,
  place: v => `This is the year ${v} stops being a someday.`,
  joy: v => `More ${lc(v)}. Fewer meetings that should have been texts.`
};

/* ---------- state ---------- */
const S = {
  view: 'lane', visit: null,
  me: { id: null, name: '', color: '', owner: false },
  canWrite: null, ro: false, noDb: false, dbErr: false, slow: false,
  homes: {}, invites: {}, meta: {}, capsule: undefined,
  got: { homes: false, invites: false }, ready: false,
  peers: [], seen: new Set(),
  sound: ls.get('ll27-sound') !== 'off', gest: false, t0: Date.now(),
  ci: null, pend: null, celebrated: ls.get('ll27-cel') === '1',
  lastBoom: 0, lastKnock: 0, lastFortune: '', fortFor: null,
  keys: {}, keysOK: false, copied: new Set(), /* invites the host copied this visit */
  chat: { docs: {}, raw: {}, got: false, err: false, open: false, ready: false, seen: new Set(), read: +ls.get('yl-chat-read') || 0, sends: [], lastToast: 0 },
  songs: {}, songsGot: false,
  cards: { docs: {}, mine: {}, tried: new Map(), got: false, ready: false, lastSend: 0 }
};
let db = null, room = null, user = null, capSub = null;
/* the viewer's postbox: an ECDH key pair; the private half lives only in their own data/users folder */
const PB = { priv: null, pub: null, busy: false, failAt: 0, pkSaving: false };

const myHome = () => (S.me.id ? S.homes[S.me.id] : null);
const host = () => S.meta.host || 'your host';
const nameOf = id => S.homes[id]?.name || 'a neighbour';
const canMove = () => !!(db && S.me.id && !S.ro && !S.noDb);
function claimed() { const m = {}; for (const [id, h] of Object.entries(S.homes)) if (h.invite) m[h.invite] = id; return m; }

/* ---------- cleaning what comes from the store (it is other people's input) ---------- */
function cleanSeal(l) {
  if (!l || typeof l !== 'object' || typeof l.ct !== 'string') return null;
  return { salt: String(l.salt || ''), iv: String(l.iv || ''), ct: l.ct, it: Math.round(num(l.it, 1000, 2000000, 120000)) };
}
const B64U = /^[A-Za-z0-9_-]{43}$/;
function cleanPk(k) { return k && typeof k === 'object' && B64U.test(k.x) && B64U.test(k.y) ? { x: k.x, y: k.y } : null; }
function cleanLock(l) {
  const s = cleanSeal(l);
  return s && { kind: l.kind === 'key' ? 'key' : 'q', q: clip(l.q, 140), hint: clip(l.hint, 100), ...s };
}
function cleanLook(l) {
  if (!l || typeof l !== 'object') return null;
  return { wall: pick(l.wall, keys(WALLS), WALLS[0][0]), roof: pick(l.roof, keys(ROOFS), ROOFS[0][0]), door: pick(l.door, keys(DOORS), DOORS[0][0]), rs: pick(l.rs, keys(RS), 'gable') };
}
function cleanFavs(f) { const o = {}; for (const [k] of FAVS) o[k] = clip(f && f[k], 60); return o; }
/* a character's look, saved as one short code (avatar.js decodes it) */
const AKV = v => (typeof v === 'string' && /^a[0-9a-z]{15}$/.test(v) ? v : '');
function cleanHome(d) {
  d = d && typeof d === 'object' ? d : {};
  const pins = {}, cheers = {};
  for (const [k, p] of Object.entries(d.pins || {})) if (p && typeof p === 'object' && p.t) pins[k] = { t: clip(p.t, 140), c: pick(p.c, CATK, 'fun'), at: +p.at || 0, done: +p.done || 0 };
  for (const [k, v] of Object.entries(d.cheers || {})) if (v) cheers[k] = +v || 1;
  return {
    name: clip(d.name, 30) || 'Neighbour', word: clip(d.word, 18),
    wall: pick(d.wall, keys(WALLS), WALLS[0][0]), roof: pick(d.roof, keys(ROOFS), ROOFS[0][0]), door: pick(d.door, keys(DOORS), DOORS[0][0]), rs: pick(d.rs, keys(RS), 'gable'),
    av: pick(d.av, AVK, ''), lk: AKV(d.lk), pk: cleanPk(d.pk),
    favs: cleanFavs(d.favs), invite: typeof d.invite === 'string' ? d.invite : null,
    pins, cheers, at: +d.at || 0, opened: +d.opened || 0
  };
}
function cleanInvite(d) {
  d = d && typeof d === 'object' ? d : {};
  const spot = Number.isInteger(d.spot) && d.spot >= 0 && d.spot < 400 ? d.spot : -1;
  return { name: clip(d.name, 30) || 'Friend', tag: clip(d.tag, 80), favs: cleanFavs(d.favs), from: clip(d.from, 30), lock: cleanLock(d.lock), door: cleanSeal(d.door), look: cleanLook(d.look), av: pick(d.av, AVK, ''), spot, plain: clipML(d.plain, 6000), sealed: !!(d.sealed || d.lock), at: +d.at || 0 };
}
function cleanMeta(d) {
  d = d && typeof d === 'object' ? d : {};
  const link = String(d.link || ''), pl = String(d.pl || '');
  return { host: clip(d.host, 30), note: clip(d.note, 160), link: /^https:\/\/\S+$/.test(link) ? link.slice(0, 300) : '', pl: parseMusic(pl) ? pl.trim().slice(0, 300) : '' };
}
function cleanChat(d) {
  d = d && typeof d === 'object' ? d : {};
  const m = {};
  let raw = 0;
  for (const [k, v] of Object.entries(d.m || {})) { raw++; if (v && typeof v === 'object' && typeof v.t === 'string' && v.t.trim()) m[k] = { t: clip(v.t, CHAT_MAX), at: +v.at || 0 }; }
  return { n: clip(d.n, 30), m, raw };
}
function cleanSongs(d) {
  d = d && typeof d === 'object' ? d : {};
  const s = {};
  for (const [k, v] of Object.entries(d.s || {})) if (v && typeof v === 'object' && typeof v.t === 'string' && v.t.trim()) s[k] = { t: clip(v.t, 80), a: clip(v.a, 60), u: parseMusic(v.u) ? String(v.u).trim().slice(0, 300) : '', at: +v.at || 0 };
  return { n: clip(d.n, 30), s };
}
function cleanCardDoc(d) {
  if (!d || typeof d !== 'object') return null;
  const e = cleanPk(d.e);
  return e && typeof d.salt === 'string' && typeof d.iv === 'string' && typeof d.ct === 'string' && d.ct.length < 8000 ? { e, salt: d.salt, iv: d.iv, ct: d.ct } : null;
}

/* ---------- sealing letters with a riddle (AES-GCM, key from the answer) ---------- */
const te = new TextEncoder(), td = new TextDecoder();
const canSeal = !!(window.crypto && crypto.subtle);
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function unb64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function keyFor(answer, salt, it) {
  const base = await crypto.subtle.importKey('raw', te.encode(norm(answer)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(text, answer) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(answer, salt, ITER), te.encode(text));
  return { salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)), it: ITER };
}
async function unseal(lock, answer) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(lock.iv) }, await keyFor(answer, unb64(lock.salt), lock.it || 120000), unb64(lock.ct));
  return td.decode(pt);
}
async function fits(door, key) { if (!canSeal || !door) return false; try { return (await unseal(door, key)) === DOOR_TOKEN; } catch { return false; } }

/* ---------- anonymous postcards: ECDH P-256 to the recipient's postbox key, HKDF-SHA256, AES-GCM ---------- */
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const randId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const pubKey = k => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.x, y: k.y, ext: true }, EC, false, []);
async function cardKey(bits, salt) {
  const base = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('yuvi-postcard') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function sealCard(pk, body) {
  const eph = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await pubKey(pk) }, eph.privateKey, 256);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cardKey(bits, salt), te.encode(JSON.stringify(body)));
  const e = await crypto.subtle.exportKey('jwk', eph.publicKey);
  return { e: { x: e.x, y: e.y }, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
async function openCardDoc(d) {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await pubKey(d.e) }, PB.priv, 256);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, await cardKey(bits, unb64(d.salt)), unb64(d.ct));
  const o = JSON.parse(td.decode(pt));
  return { t: clipML(o && o.t, 400), s: pick(o && o.s, STAMPS, 'star'), at: +(o && o.at) || 0 };
}

/* ---------- sound (made on the fly, only after the viewer has touched the page) ---------- */
let AC = null;
function audio() {
  if (!S.sound || !S.gest) return null;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume().catch(() => {});
  } catch { return null; }
  return AC;
}
function blip(f, dur, vol, type = 'sine', to = 0, delay = 0) {
  const a = audio(); if (!a || !vol) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq) {
  const a = audio(); if (!a || !vol) return;
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
function whistle(v) { blip(420, 0.55, v * 0.22, 'sine', 1300); }
function pop(v) { noise(0.9, v, 1400); noise(0.25, v * 0.5, 5000); }
function chime() { blip(880, 0.9, 0.12); blip(1320, 1, 0.08, 'sine', 0, 0.09); }
function sparkleSnd() { blip(1568, 0.3, 0.06); blip(2093, 0.4, 0.05, 'sine', 0, 0.07); }
function knockSnd() { blip(150, 0.13, 0.4, 'triangle', 80); blip(150, 0.13, 0.4, 'triangle', 80, 0.17); }
function setSoundBtn() {
  const b = $('#snd');
  b.setAttribute('aria-pressed', String(S.sound));
  b.title = S.sound ? 'Sound is on' : 'Sound is off';
  $('#sndI').innerHTML = `<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${S.sound ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}`;
}
function toggleSound() { S.sound = !S.sound; ls.set('ll27-sound', S.sound ? 'on' : 'off'); setSoundBtn(); if (S.sound) chime(); }

/* ---------- drawings ---------- */
function houseSVG(o) {
  const W = col(o.wall, '#ff8fab'), R = col(o.roof, '#c2385a'), D = col(o.door, '#5b3a29'), lit = !!o.lit, inside = o.inside || 0;
  const wf = lit ? '#ffd36b' : '#163842', wh = lit ? '#fff1bd' : '#1f4a55';
  const win = (x, y, who) => `<rect x="${x}" y="${y}" width="40" height="40" rx="5" fill="${wf}"/><rect x="${x + 4}" y="${y + 4}" width="14" height="14" rx="2" fill="${wh}" opacity=".75"/>${who ? `<circle cx="${x + 23}" cy="${y + 22}" r="6.5" fill="#3a2414" opacity=".6"/><path d="M${x + 12} ${y + 40}q11-17 22 0z" fill="#3a2414" opacity=".6"/>` : ''}<path d="M${x + 20} ${y}v40M${x} ${y + 20}h40" stroke="rgba(0,0,0,.28)" stroke-width="3"/><rect x="${x - 4}" y="${y + 38}" width="48" height="5" rx="2" fill="#000" opacity=".28"/>`;
  const roofs = {
    gable: `<rect x="136" y="48" width="20" height="46" fill="${R}"/><rect x="132" y="44" width="28" height="8" rx="2" fill="#000" opacity=".3"/><path d="M8 112 100 34 192 112Z" fill="${R}"/><path d="M100 34 192 112H100Z" fill="#000" opacity=".16"/><path d="M8 112 100 34" stroke="#fff" stroke-opacity=".3" stroke-width="3"/><rect x="4" y="108" width="192" height="9" rx="3" fill="${R}"/><rect x="4" y="113" width="192" height="4" fill="#000" opacity=".25"/>`,
    round: `<path d="M14 114C14 50 56 32 100 32s86 18 86 82Z" fill="${R}"/><path d="M100 32c44 0 86 18 86 82H100Z" fill="#000" opacity=".16"/><path d="M14 114C14 50 56 32 100 32" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/><circle cx="100" cy="27" r="7" fill="${lit ? '#ffcf5c' : R}"/><rect x="10" y="110" width="180" height="8" rx="3" fill="#000" opacity=".22"/>`,
    flat: `<rect x="30" y="66" width="16" height="16" rx="2" fill="#a0522d"/><circle cx="34" cy="62" r="8" fill="#4f9d5a"/><circle cx="43" cy="59" r="7" fill="#5fb36a"/><rect x="138" y="58" width="30" height="24" rx="5" fill="#2b3a40"/><rect x="134" y="80" width="38" height="4" fill="#1d282c"/><rect x="12" y="84" width="176" height="30" rx="4" fill="${R}"/><rect x="100" y="84" width="88" height="30" fill="#000" opacity=".16"/><rect x="12" y="84" width="176" height="5" fill="#fff" opacity=".22"/>`
  };
  const door = o.open
    ? `<path d="M80 246V204q0-22 20-22t20 22v42z" fill="#ffe08a"/><path d="M80 246V204q0-22 12-21v63z" fill="${D}"/>`
    : `<path d="M80 246V204q0-22 20-22t20 22v42z" fill="${D}"/><path d="M100 182q20 0 20 22v42h-20z" fill="#000" opacity=".18"/><circle cx="111" cy="218" r="2.6" fill="#ffd36b"/>`;
  const lantern = `<path d="M138 190h14M146 190v8" stroke="#2a2a2a" stroke-width="2"/>${lit ? '<circle cx="146" cy="208" r="17" fill="#ffb43b" opacity=".28"/>' : ''}<rect x="140" y="198" width="12" height="18" rx="3" fill="${lit ? '#ffb43b' : '#40545a'}"/><rect x="138" y="196" width="16" height="4" rx="1" fill="#2a2a2a"/><rect x="138" y="214" width="16" height="3" rx="1" fill="#2a2a2a"/>`;
  const gift = o.gift ? '<rect x="92" y="38" width="16" height="208" fill="#ff5f8f"/><rect x="104" y="38" width="4" height="208" fill="#000" opacity=".15"/><rect x="22" y="160" width="156" height="14" fill="#ff5f8f"/><rect x="22" y="170" width="156" height="4" fill="#000" opacity=".15"/><path d="M100 36c-10-16-34-18-30-4 3 10 20 8 30 4zm0 0c10-16 34-18 30-4-3 10-20 8-30 4z" fill="#ff5f8f"/><path d="M100 36c-6 8-12 18-16 26m16-26c6 8 12 18 16 26" stroke="#ff5f8f" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="100" cy="36" r="7" fill="#e0457a"/>' : '';
  return `<svg viewBox="0 0 200 252" aria-hidden="true" focusable="false"><ellipse cx="100" cy="247" rx="94" ry="6" fill="#000" opacity=".35"/><rect x="22" y="104" width="156" height="142" fill="${W}"/><rect x="132" y="104" width="46" height="142" fill="#000" opacity=".13"/><rect x="22" y="104" width="4" height="142" fill="#fff" opacity=".25"/>${lit ? '<circle cx="58" cy="146" r="36" fill="#ffd36b" opacity=".16"/><circle cx="142" cy="146" r="36" fill="#ffd36b" opacity=".16"/>' : ''}${roofs[o.rs] || roofs.gable}${win(38, 124, inside > 0)}${win(122, 124, inside > 1)}${door}<rect x="74" y="243" width="52" height="5" rx="2" fill="#000" opacity=".3"/>${lantern}${gift}</svg>`;
}
function plotSVG() {
  return '<svg viewBox="0 0 200 252" aria-hidden="true" focusable="false"><ellipse cx="100" cy="247" rx="80" ry="6" fill="#000" opacity=".3"/><path d="M30 246V116l70-64 70 64v130" fill="rgba(255,243,227,.05)" stroke="#fff3e3" stroke-opacity=".5" stroke-width="3" stroke-dasharray="9 8"/><circle cx="100" cy="168" r="26" fill="#ffc14d"/><path d="M100 154v28M86 168h28" stroke="#2a1a05" stroke-width="6" stroke-linecap="round"/></svg>';
}
const ICONS = {
  food: '<path d="M22 14q-4 6 0 12M32 10q-4 6 0 12M42 14q-4 6 0 12" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="34" rx="25" ry="6" fill="#ffd08a"/><path d="M7 34h50a25 22 0 0 1-50 0z" fill="#ff7b6b"/><path d="M32 34h25a25 22 0 0 1-25 22z" fill="#000" opacity=".15"/><rect x="22" y="54" width="20" height="5" rx="2" fill="#d65a4a"/>',
  drink: '<path d="M24 6q-3 5 0 10M34 6q-3 5 0 10" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M44 28h6a8 8 0 0 1 0 16h-6" stroke="#8fc3ff" stroke-width="5" fill="none"/><rect x="14" y="20" width="32" height="36" rx="6" fill="#8fc3ff"/><rect x="31" y="20" width="15" height="36" rx="6" fill="#000" opacity=".14"/><ellipse cx="30" cy="22" rx="14" ry="3" fill="#9a6a45"/>',
  song: '<circle cx="32" cy="32" r="27" fill="#1d1d24"/><circle cx="32" cy="32" r="21" fill="none" stroke="#3a3a46" stroke-width="1.5"/><circle cx="32" cy="32" r="15" fill="none" stroke="#3a3a46" stroke-width="1.5"/><circle cx="32" cy="32" r="9" fill="#ff5f8f"/><circle cx="32" cy="32" r="2" fill="#fff"/><path d="M14 20a22 22 0 0 1 12-10" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>',
  show: '<path d="M24 8l8 10 8-10" stroke="#c3b1ff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="6" y="18" width="52" height="36" rx="7" fill="#c3b1ff"/><rect x="12" y="23" width="40" height="26" rx="4" fill="#20263a"/><path d="M17 28h12" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/><rect x="20" y="54" width="6" height="5" fill="#8e7fcc"/><rect x="38" y="54" width="6" height="5" fill="#8e7fcc"/>',
  place: '<g transform="rotate(-6 32 32)"><rect x="5" y="12" width="54" height="40" rx="4" fill="#f4e4c8"/><rect x="9" y="16" width="34" height="32" rx="2" fill="#8fc3ff"/><circle cx="34" cy="24" r="4" fill="#ffcf5c"/><path d="M9 48l11-16 8 10 6-7 9 13z" fill="#2f6f8f"/><path d="M20 32l3 4h-6z" fill="#fff"/><rect x="47" y="18" width="9" height="11" fill="#ff8fab"/><path d="M47 35h9M47 40h7" stroke="#c9b394" stroke-width="2"/></g>',
  joy: '<rect x="20" y="6" width="24" height="7" rx="2" fill="#c48f57"/><path d="M18 14h28q6 6 6 16v20q0 8-8 8H20q-8 0-8-8V30q0-10 6-16z" fill="#bfe7ef" fill-opacity=".25" stroke="#bfe7ef" stroke-width="2"/><circle cx="27" cy="38" r="3" fill="#ffd36b"/><circle cx="37" cy="29" r="2.5" fill="#ffd36b"/><circle cx="36" cy="46" r="3.5" fill="#ffd36b"/><circle cx="26" cy="26" r="2" fill="#fff3b0"/><path d="M19 22v20" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>'
};
const STAMP = {
  moon: '<rect width="32" height="40" fill="#2f6f8f"/><circle cx="16" cy="18" r="9" fill="#fff1c9"/><circle cx="20" cy="15" r="8" fill="#2f6f8f"/><circle cx="7" cy="33" r="1.2" fill="#fff"/><circle cx="26" cy="30" r="1" fill="#fff"/>',
  lantern: '<rect width="32" height="40" fill="#c2385a"/><path d="M16 5v4" stroke="#fff3e3" stroke-width="1.5"/><rect x="10" y="9" width="12" height="3" rx="1" fill="#4a1022"/><path d="M11 12h10l-1 15h-8z" fill="#ffc14d"/><rect x="10" y="27" width="12" height="3" rx="1" fill="#4a1022"/><path d="M16 30v5" stroke="#ffc14d" stroke-width="1.5"/>',
  star: '<rect width="32" height="40" fill="#4a3a6b"/><path d="M16 8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L6 15.2l7.1-.6z" fill="#ffc14d"/>',
  heart: '<rect width="32" height="40" fill="#ff8fab"/><path d="M16 31S6 24.5 6 17.5A5 5 0 0 1 16 15a5 5 0 0 1 10 2.5C26 24.5 16 31 16 31z" fill="#c2385a"/>'
};
const stampSVG = s => `<svg viewBox="0 0 32 40" aria-hidden="true">${STAMP[s] || STAMP.star}</svg>`;
function envelopeSVG(open) {
  return open
    ? '<svg viewBox="0 -44 220 184" aria-hidden="true"><rect x="6" y="0" width="208" height="134" rx="8" fill="#e6cda6"/><path d="M6 2 110-40 214 2z" fill="#ead2ae"/><rect x="26" y="-22" width="168" height="110" rx="3" fill="#fff7ea"/><path d="M42-4h120M42 12h136M42 28h100" stroke="#e8d3b5" stroke-width="3" stroke-linecap="round"/><path d="M6 30l104 66 104-66v96q0 8-8 8H14q-8 0-8-8z" fill="#f3dfc1"/><path d="M6 30l104 66 104-66" fill="none" stroke="#e0c69f" stroke-width="2"/></svg>'
    : '<svg viewBox="0 -6 220 146" aria-hidden="true"><rect x="6" y="0" width="208" height="134" rx="8" fill="#f3dfc1"/><path d="M6 128l86-66M214 128l-86-66" stroke="#e0c69f" stroke-width="2"/><path d="M6 8q0-8 8-8h192q8 0 8 8L110 76z" fill="#ead2ae"/><path d="M6 8l104 68L214 8" fill="none" stroke="#d9bf98" stroke-width="2"/><circle cx="110" cy="76" r="19" fill="#c2385a"/><circle cx="110" cy="76" r="13" fill="none" stroke="#8f1f3e" stroke-width="2"/><path d="M110 67l2.6 5.6 6 .6-4.6 4 1.4 6-5.4-3.2-5.4 3.2 1.4-6-4.6-4 6-.6z" fill="#8f1f3e"/></svg>';
}
const cookieSVG = () => '<svg viewBox="0 0 120 84" aria-hidden="true"><ellipse cx="60" cy="77" rx="44" ry="5" fill="#000" opacity=".25"/><path d="M8 56C6 26 36 8 60 20 84 8 114 26 112 56 98 46 78 46 60 62 42 46 22 46 8 56z" fill="#e8b45f"/><path d="M60 20c5 14 4 30 0 42" stroke="#c98d3a" stroke-width="3" fill="none"/><path d="M20 42c8-12 22-18 32-15" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 62c18-16 38-16 52-6" stroke="#c98d3a" stroke-width="2.5" fill="none"/></svg>';
const jarSVG = full => `<svg class="jar" viewBox="0 0 64 76" aria-hidden="true"><rect x="18" y="4" width="28" height="9" rx="2" fill="#c48f57"/>${full ? '<path d="M18 9h28" stroke="#ff5f8f" stroke-width="4"/>' : ''}<path d="M16 14h32q7 7 7 18v28q0 10-10 10H19q-10 0-10-10V32q0-11 7-18z" fill="#bfe7ef" fill-opacity=".22" stroke="#bfe7ef" stroke-width="2"/>${full ? '<g transform="rotate(-8 32 47)"><rect x="22" y="34" width="20" height="26" rx="3" fill="#fff7ea"/><path d="M25 40h12M25 46h14M25 52h9" stroke="#d9c3a3" stroke-width="2"/></g>' : ''}<circle cx="24" cy="30" r="2" fill="#ffd36b"/><circle cx="42" cy="26" r="1.6" fill="#ffd36b"/><circle cx="44" cy="60" r="2.2" fill="#ffd36b"/><path d="M17 26v22" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></svg>`;
const keySVG = () => '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="none" stroke="#ffc14d" stroke-width="12"/><path d="M57 57l44 44M86 86l10-10M96 96l8-8" stroke="#ffc14d" stroke-width="12" stroke-linecap="round"/><circle cx="40" cy="40" r="24" fill="none" stroke="#fff3c4" stroke-width="3" stroke-dasharray="20 131"/></svg>';
function lightsHTML(count) {
  const c = ['#ffc14d', '#ff5f8f', '#7ed6c9', '#8fc3ff'];
  let b = '';
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) / count, y = 4 + 26 * Math.sin(Math.PI * ((x * 4) % 1));
    b += `<i class="bulb" style="left:${(x * 100).toFixed(2)}%;top:${y.toFixed(1)}px;--c:${c[i % 4]};animation-delay:${((i % 5) * 0.37).toFixed(2)}s"></i>`;
  }
  return `<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q125 56 250 4T500 4T750 4T1000 4" fill="none" stroke="#0c262d" stroke-width="2.5"/></svg>${b}`;
}

/* ---------- connecting to the shared lane ---------- */
function connect() {
  const C = window.claude;
  if (!C || typeof C.use !== 'function') { S.noDb = true; renderAll(); return; }
  if (C.web) { C.ready.then(rt => { if (rt) linkUp(C); else { S.noDb = true; renderAll(); } }); return; }
  linkUp(C);
}
function linkUp(C) {
  C.use('user').then(u => { user = u; return u ? whoami() : null; }).catch(() => {});
  C.use('db').then(d => { db = d; if (d) subscribe(); else { S.noDb = true; renderAll(); } }).catch(() => { S.noDb = true; renderAll(); });
  C.use('room').then(r => { room = r; if (r) joinRoom(); }).catch(() => {});
  setTimeout(() => { if (!S.got.homes) { S.slow = true; renderAll(); } }, 10000);
}
async function whoami() {
  const m = await user.me();
  S.me = { id: m.id || null, name: clip(m.name, 40), color: m.color || '', owner: !!m.isOwner };
  S.mySlug = (WEB && window.claude.slug) || null;
  const cw = await user.can('data.write');
  S.canWrite = cw;
  if (cw === false && !S.me.owner) S.ro = true;
  subCapsule();
  afterData();
  pushPresence();
}
function subscribe() {
  const fail = () => { S.dbErr = true; renderAll(); };
  db.collection('homes').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanHome(d.data());
    S.homes = next;
    if (!snap.metadata.fromCache) S.got.homes = true;
    afterData();
  }, fail);
  db.collection('invites').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanInvite(d.data());
    S.invites = next;
    if (!snap.metadata.fromCache) S.got.invites = true;
    afterData();
  }, () => {});
  db.doc('lane/meta').onSnapshot(s => { S.meta = s.exists ? cleanMeta(s.data()) : {}; afterData(); }, () => {});
  db.collection('chat').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanChat(d.data());
    S.chat.docs = next;
    if (!snap.metadata.fromCache) S.chat.got = true;
    chatTick();
  }, () => { S.chat.err = true; renderChat(); });
  db.collection('songs').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) next[d.id] = cleanSongs(d.data());
    S.songs = next;
    if (!snap.metadata.fromCache) S.songsGot = true;
    renderSongs();
  }, () => {});
  db.collection('cards').onSnapshot(snap => {
    const next = {};
    for (const d of snap.docs) if (d.exists) { const c = cleanCardDoc(d.data()); if (c) next[d.id] = c; }
    S.cards.docs = next;
    if (!snap.metadata.fromCache) S.cards.got = true;
    readCards();
  }, () => {});
  subCapsule();
}
function subCapsule() {
  if (capSub || !db || !S.me.id) return;
  capSub = db.doc('data/users/' + S.me.id + '/capsule').onSnapshot(s => {
    const d = s.exists ? s.data() : null;
    S.capsule = d ? { t: clipML(d.t, 4000), at: +d.at || 0 } : null;
    if (S.view === 'home' && S.visit === S.me.id) renderCapsule(true);
  }, () => { S.capsule = null; });
}
let rafData = 0;
function afterData() { if (!rafData) rafData = requestAnimationFrame(() => { rafData = 0; dataTick(); }); }
function dataTick() {
  const fresh = [];
  for (const e of events()) if (!S.seen.has(e.k)) { S.seen.add(e.k); fresh.push(e); }
  if (S.ready) announce(fresh);
  else if (S.got.homes) S.ready = true;
  if (S.pend && S.got.homes) { const p = S.pend; S.pend = null; if (S.homes[p]) goHome(p); }
  renderAll();
  if (S.ci && S.ready && $('#ov').hidden && canMove() && !S.ciShown) { S.ciShown = true; openCheckin(S.ci.edit); }
  else if (WEB && S.mySlug && S.ready && S.got.invites && S.invites[S.mySlug] && !myHome() && !S.autoCI && $('#ov').hidden && canMove()) { S.autoCI = true; openCheckin(false); }
  if (myHome()) { if (PB.priv) syncPk(); else ensurePostbox(); }
}

/* ---------- the postbox: made once per person, the private half never leaves their own folder ---------- */
async function ensurePostbox() {
  if (PB.priv || PB.busy || !db || !S.me.id || !canSeal || S.ro || Date.now() - PB.failAt < 20000) return !!PB.priv;
  PB.busy = true;
  try {
    const ref = db.doc('data/users/' + S.me.id + '/postbox');
    let snap = await ref.get(), jwk = snap.exists ? snap.data()?.jwk : null;
    if (!jwk) {
      if (snap.metadata.fromCache) throw new Error('not sure yet');
      const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']), j = await crypto.subtle.exportKey('jwk', kp.privateKey);
      await save(() => ref.set({ jwk: { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, d: j.d }, at: Date.now() }), true);
      snap = await ref.get();
      jwk = (snap.exists && snap.data()?.jwk) || j;
    }
    if (!cleanPk(jwk) || typeof jwk.d !== 'string') throw new Error('bad postbox');
    PB.priv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d, ext: true }, EC, false, ['deriveBits']);
    PB.pub = { x: jwk.x, y: jwk.y };
    syncPk();
    readCards();
    return true;
  } catch {
    PB.failAt = Date.now();
    setTimeout(() => { if (myHome() && !PB.priv) ensurePostbox(); }, 21000);
    return false;
  } finally { PB.busy = false; }
}
function syncPk() {
  const h = myHome();
  if (!h || !PB.pub || S.ro || PB.pkSaving || (h.pk && h.pk.x === PB.pub.x && h.pk.y === PB.pub.y)) return;
  PB.pkSaving = true;
  save(() => db.doc('homes/' + S.me.id).update({ pk: PB.pub }), true).catch(() => {}).finally(() => { PB.pkSaving = false; });
}
let cardRun = null;
function readCards() {
  if (cardRun) { cardRun.again = true; return; }
  cardRun = { again: false };
  (async () => {
    do {
      cardRun.again = false;
      const C = S.cards, fresh = [];
      for (const id of Object.keys(C.mine)) if (!C.docs[id]) delete C.mine[id];
      if (PB.priv) for (const [id, d] of Object.entries(C.docs)) {
        const sig = d.ct.slice(0, 40);
        if (C.tried.get(id) === sig) continue;
        C.tried.set(id, sig);
        try { C.mine[id] = await openCardDoc(d); fresh.push(id); } catch { delete C.mine[id]; }
      }
      if (PB.priv && C.got) {
        if (!C.ready) {
          C.ready = true;
          const seen = +ls.get('yl-cards-' + S.me.id) || 0, n = Object.values(C.mine).filter(c => c.at > seen).length;
          if (n && !(S.view === 'home' && S.visit === S.me.id)) toast(n === 1 ? 'There’s a new postcard waiting at your home.' : `${n} new postcards are waiting at your home.`, { act: 'Read', fn: () => goHome(S.me.id) });
        } else if (fresh.length) {
          toast(fresh.length === 1 ? 'Someone left you a postcard.' : `${fresh.length} new postcards for you.`, S.view === 'home' && S.visit === S.me.id ? {} : { act: 'Read', fn: () => goHome(S.me.id) });
          chime();
        }
      }
    } while (cardRun.again);
    cardRun = null;
    if (S.view === 'home' && S.visit) renderCards(S.visit, S.homes[S.visit], S.visit === S.me.id);
  })();
}

/* ---------- what happened on the lane ---------- */
function events() {
  const ev = [];
  for (const [id, h] of Object.entries(S.homes)) {
    ev.push({ k: 'm' + id, at: h.at, t: `${h.name} moved in`, who: id, kind: 'move' });
    for (const [pid, p] of Object.entries(h.pins)) {
      ev.push({ k: 'p' + id + pid, at: p.at, t: `${h.name} pinned “${short(p.t)}”`, who: id, kind: 'pin' });
      if (p.done) ev.push({ k: 'd' + id + pid + p.done, at: p.done, t: `${h.name} did it: “${short(p.t)}”`, who: id, kind: 'done' });
    }
    for (const [key, at] of Object.entries(h.cheers)) {
      const cut = key.lastIndexOf('~'), ou = key.slice(0, cut), p = S.homes[ou]?.pins[key.slice(cut + 1)];
      if (p) ev.push({ k: 'h' + id + key, at, t: `${h.name} cheered ${S.homes[ou].name}’s “${short(p.t, 26)}”`, who: id, to: ou, kind: 'cheer' });
    }
    if (h.opened && h.invite) ev.push({ k: 'o' + id, at: h.opened, t: `${h.name} broke the seal on ${S.invites[h.invite]?.from || host()}’s letter`, who: id, kind: 'open' });
  }
  return ev.sort((a, b) => b.at - a.at);
}
function announce(list) {
  const me = S.me.id;
  let n = 0;
  for (const e of list.sort((a, b) => a.at - b.at)) {
    if (e.who === me) continue;
    if (n++ >= 3) break;
    if (e.kind === 'cheer' && e.to === me) { toast(`${nameOf(e.who)} cheered your dream`); sparkleSnd(); }
    else if (e.kind === 'open' && S.me.owner) { toast(`${nameOf(e.who)} just opened your letter`); chime(); }
    else if (e.kind === 'move') {
      toast(e.t + '. Another home just lit up.', { act: 'Visit', fn: () => goHome(e.who) });
      const sp = spotOf(e.who);
      if (w3() && S.view === 'lane' && sp !== undefined) W.api.flare(sp, nameOf(e.who)); else launch(0.5, 0.22, 42, nameOf(e.who), 0.2);
    }
    else toast(e.t);
  }
}

/* ---------- who is here right now ---------- */
function joinRoom() {
  const no = () => {};
  room.onPeers(ch => { S.peers = ch.peers.filter(p => p.kind !== 'agent'); schedPeers(); }, no);
  room.on('boom', m => {
    if (m.sameTab) return;
    const d = m.data || {};
    if (S.view !== 'lane') return;
    if (w3()) W.api.boom({ x: num(d.x, 0, 1, 0.5), y: num(d.y, 0, 1, 0.3), h: num(d.h, 0, 360, 40), r: d.r === undefined || d.r === null ? null : num(d.r, 0, 70, 20) }, whoName(m), 0.18);
    else launch(num(d.x, 0.05, 0.95, 0.5), num(d.y, 0.06, 0.7, 0.3), num(d.h, 0, 360, 40), whoName(m), 0.18);
  }, no);
  room.on('knock', m => {
    if (m.sameTab) return;
    const d = m.data || {};
    if (S.me.id && d.to === S.me.id) { knockSnd(); toast(`${whoName(m)} is knocking at your door`, S.view === 'home' && S.visit === S.me.id ? {} : { act: 'Go home', fn: () => goHome(S.me.id) }); }
    if (S.view === 'home' && S.visit === d.to && d.to !== S.me.id) knockAnim(whoName(m));
  }, no);
  room.on('cheer', m => { if (m.sameTab) return; const d = m.data || {}; if (S.view === 'home' && S.visit === d.home) popPin(String(d.pin || '')); }, no);
  if (room.watchPos) room.watchPos(onPos);
  pushPresence();
}

/* ---------- everyone walking the 3D town, live ----------
   Your screen sends where your character stands while you walk (world.js decides when, fire.js keeps it at pos/<you>/<this tab>);
   everyone else's arrives here and goes to the world with their name, colours and character. */
const CROWD = { peers: {}, on: false, self: /[?&]mpself\b/.test(location.search) };
function mpLook(uid) {
  const h = S.homes[uid], p = S.peers.find(x => x.by === uid);
  return { name: h?.name || clip(p?.presence?.n, 24) || 'Friend', shirt: h?.wall || '#8fc3ff', scarf: h?.roof || '#ff5f8f', av: h?.av || '', lk: h?.lk || '' };
}
function mpApply(uid) {
  if (!w3()) return;
  let best = null;
  for (const [peer, d] of Object.entries(CROWD.peers[uid] || {})) {
    if (!d || typeof d !== 'object' || peer === room?.peerId) continue;
    if (!best || (+d.t || 0) > (+best.t || 0)) best = d;
  }
  if (!best) { W.api.remote(uid, null); return; }
  W.api.remote(uid, { x: num(best.x, -400, 400, 0), z: num(best.z, -400, 400, 0), y: num(best.y, 0, 25, 0), r: num(best.r, -7, 7, 0), m: num(best.m, 0, 9, 0), age: room?.serverNow ? Math.max(0, room.serverNow() - (+best.t || 0)) : 0, look: mpLook(uid) });
}
function onPos(uid, val) {
  if (uid === S.me.id && !CROWD.self) return;
  if (val && typeof val === 'object') CROWD.peers[uid] = val; else delete CROWD.peers[uid];
  mpApply(uid);
}
function mpSend(d) {
  if (!room || !room.track) return;
  if (!d || !canMove()) { if (CROWD.on) { CROWD.on = false; room.track(null); } return; }
  CROWD.on = true;
  room.track(d);
}
function whoName(m) {
  if (m.by && S.homes[m.by]) return S.homes[m.by].name;
  const p = S.peers.find(x => x.peer === m.peer);
  return clip(p?.presence?.n, 30) || 'Someone';
}
function where() { return S.view === 'home' && S.visit ? 'h:' + S.visit : 'lane'; }
function myName() { return myHome()?.name || S.me.name.split(' ')[0] || ''; }
function pushPresence() {
  if (!room) return;
  const p = { at: where(), n: myName() || null };
  if (S.me.color) p.who = { c: S.me.color, t: S.t0 };
  room.presence(p).catch(() => {});
}
function people() {
  const seen = new Map();
  for (const p of S.peers) { const k = p.by || p.peer; if (!seen.has(k) || p.isMe) seen.set(k, p); }
  return [...seen.values()];
}
function personName(p) { return (p.by && S.homes[p.by]?.name) || clip(p.presence?.n, 30) || (p.isMe ? 'You' : 'Someone'); }
function faceCol(p) { const c = String(p.presence?.who?.c || ''); return /^#[0-9a-f]{3,8}$/i.test(c) ? c : WALLS[hash(personName(p)) % WALLS.length][0]; }
function presenceIndex() {
  const online = new Set(), inside = {};
  for (const p of people()) {
    if (p.by) online.add(p.by);
    const at = String(p.presence?.at || '');
    if (at.startsWith('h:')) { const id = at.slice(2); if (id !== p.by) inside[id] = (inside[id] || 0) + 1; }
  }
  return { online, inside };
}
let rafPeers = 0;
function schedPeers() {
  if (rafPeers) return;
  rafPeers = requestAnimationFrame(() => { rafPeers = 0; renderPresence(); if (S.view !== 'lane') renderHere(); else if (w3()) syncWorld(); else renderHouses(); });
}

/* ---------- fireworks ---------- */
const FX = { cv: null, g: null, w: 0, h: 0, rk: [], pt: [], lb: [], on: false };
function initFx() {
  FX.cv = $('#fx'); FX.g = FX.cv.getContext('2d');
  const laneRO = new ResizeObserver(sizeFx);
  laneRO.observe($('#lane'));
  sizeFx();
  $('#sky').addEventListener('pointerdown', skyTap);
}
function sizeFx() {
  const el = $('#lane'), w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  FX.w = w; FX.h = h; FX.cv.width = Math.round(w * d); FX.cv.height = Math.round(h * d);
  FX.g.setTransform(d, 0, 0, d, 0, 0);
}
function launch(x, y, hue, label, vol) {
  if (S.view !== 'lane' || document.hidden) return;
  if (w3()) { W.api.boom({ x, y, h: hue }, label, vol); return; }
  if (!FX.w) return;
  const tx = x * FX.w, ty = y * FX.h;
  FX.rk.push({ x0: tx + (Math.random() - 0.5) * 80, y0: FX.h, tx, ty, t: 0, sp: 0.018 + Math.random() * 0.008, hue, label, vol, px: null, py: null });
  if (vol) whistle(vol);
  if (!FX.on) { FX.on = true; requestAnimationFrame(frame); }
}
function burst(x, y, hue, label, vol) {
  const n = RM ? 26 : 64 + Math.floor(Math.random() * 30), ring = Math.random() < 0.3, k = FX.h < 520 ? 0.8 : 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, s = (ring ? 2.7 : 1.1 + Math.random() * 2.7) * k, life = 55 + Math.random() * 35;
    FX.pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, hue: (hue + Math.random() * 40 - 20 + 360) % 360, w: Math.random() < 0.15 });
  }
  if (label) FX.lb.push({ x, y: y - 26, t: label, life: 120 });
  if (vol) pop(vol);
}
function frame() {
  const g = FX.g;
  g.clearRect(0, 0, FX.w, FX.h);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (let i = FX.rk.length - 1; i >= 0; i--) {
    const r = FX.rk[i];
    r.t = Math.min(1, r.t + r.sp);
    const e = 1 - Math.pow(1 - r.t, 3), x = r.x0 + (r.tx - r.x0) * e, y = r.y0 + (r.ty - r.y0) * e;
    g.strokeStyle = `hsla(${r.hue},100%,78%,.9)`; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(r.px ?? x, (r.py ?? y) + 8); g.lineTo(x, y); g.stroke();
    r.px = x; r.py = y;
    if (r.t >= 1) { FX.rk.splice(i, 1); burst(x, y, r.hue, r.label, r.vol); }
  }
  g.lineWidth = 2;
  for (let i = FX.pt.length - 1; i >= 0; i--) {
    const p = FX.pt[i];
    p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045; p.x += p.vx; p.y += p.vy; p.life--;
    if (p.life <= 0) { FX.pt.splice(i, 1); continue; }
    const a = p.life / p.max;
    g.strokeStyle = p.w ? `rgba(255,255,240,${a})` : `hsla(${p.hue},100%,${60 + 20 * a}%,${a})`;
    g.beginPath(); g.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); g.lineTo(p.x, p.y); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.font = '800 15px Nunito, sans-serif'; g.textAlign = 'center';
  for (let i = FX.lb.length - 1; i >= 0; i--) {
    const l = FX.lb[i];
    l.life--; l.y -= 0.15;
    if (l.life <= 0) { FX.lb.splice(i, 1); continue; }
    g.fillStyle = `rgba(255,243,227,${Math.min(1, l.life / 40)})`; g.fillText(l.t, l.x, l.y);
  }
  if (FX.rk.length || FX.pt.length || FX.lb.length) requestAnimationFrame(frame);
  else { FX.on = false; g.clearRect(0, 0, FX.w, FX.h); }
}
function skyTap(e) {
  if (mode3d() || e.target.closest('button,a,input,textarea')) return;
  const now = Date.now();
  if (now - S.lastBoom < 300) return;
  S.lastBoom = now;
  const r = $('#lane').getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = Math.min(0.7, (e.clientY - r.top) / r.height), hue = Math.floor(Math.random() * 360);
  launch(x, y, hue, null, 0.32);
  if (room) room.emit('boom', { x: +x.toFixed(3), y: +y.toFixed(3), h: hue }).catch(() => {});
}
function ambient() {
  if (document.hidden || S.view !== 'lane' || RM || mode3d()) return;
  if (Math.random() < (Date.now() >= NY ? 0.8 : 0.3)) launch(0.12 + Math.random() * 0.76, 0.1 + Math.random() * 0.32, Math.floor(Math.random() * 360), null, 0);
}
function storm(n, ms) { if (w3()) { W.api.storm(n, ms); return; } for (let i = 0; i < n; i++) setTimeout(() => launch(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.35, Math.floor(Math.random() * 360), null, 0.12), Math.random() * ms); }

/* ---------- the clock ---------- */
let lastSec = null;
function tick() {
  const now = Date.now(), d = NY - now, cd = $('#cd'), lab = $('#cdLabel');
  if (d > 0) {
    const s = Math.ceil(d / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, p = v => String(v).padStart(2, '0');
    cd.textContent = h >= 24 ? `${Math.floor(h / 24)}d ${p(h % 24)}:${p(m)}` : `${p(h)}:${p(m)}:${p(x)}`;
    lab.textContent = 'until 2027';
    if (s <= 10 && s !== lastSec && S.view === 'lane') bigCount(s);
    lastSec = s;
  } else {
    const day = Math.floor((now - NY) / 86400000) + 1;
    cd.textContent = '2027';
    lab.textContent = day <= 1 ? 'Happy New Year' : day <= 365 ? `Day ${day} of 2027` : 'See you in Yuvi Land';
    if (!S.celebrated && day <= 1) celebrate();
  }
  $('#hudCd').innerHTML = `<b>${esc(cd.textContent)}</b><span>${esc(lab.textContent)}</span>`;
  if (W.api) W.api.setClock(cd.textContent, lab.textContent);
}
function bigCount(s) {
  const b = $('#big');
  b.textContent = s; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  blip(660, 0.15, 0.1);
}
function celebrate() {
  S.celebrated = true; ls.set('ll27-cel', '1');
  if (S.view !== 'lane') goLane();
  storm(RM ? 6 : 40, 22000);
  const nm = myName();
  panel(`<div class="cel"><p class="cdl">Yuvi Land</p><h2 class="y27">2027</h2><p class="celm">Happy New Year${nm ? ', ' + esc(nm) : ''}! Every light in Yuvi Land is on for you.</p><div class="pf c"><button class="b ghost" type="button" data-x>Watch the fireworks</button><button class="b" type="button" id="celWish">Make a wish</button></div></div>`, 'celp');
  $('#celWish').onclick = () => { closePanel(); if (myHome()) { goHome(S.me.id); openPin(); } else openCheckin(false); };
  chime();
}

/* ---------- views ---------- */
function goHome(id) {
  S.view = 'home'; S.visit = id; S.fortFor = null;
  $('#lane').hidden = true; $('#home').hidden = false; $('#home').scrollTop = 0;
  W.api?.active(false);
  renderAll(); pushPresence();
}
function goLane() {
  const from = S.visit;
  S.view = 'lane'; S.visit = null;
  $('#home').hidden = true; $('#lane').hidden = false;
  if (w3()) {
    W.api.active(true);
    syncWorld();
    const sp = from ? spotOf(from) : undefined;
    if (sp !== undefined) { W.api.placeOutside(sp); onPlaying(); }
  }
  sizeFx(); renderAll(); pushPresence();
  if (!w3()) $('#houses .mine')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function renderAll() {
  $('#studioBtn').hidden = !S.me.owner || !db;
  const b = $('#banner');
  b.hidden = !S.ro;
  if (S.ro) b.textContent = `You’re visiting. To move in, ask ${host()} to invite you by email.`;
  renderPresence();
  if (S.view === 'lane') { renderGate(); if (w3()) syncWorld(); else renderHouses(); renderNews(); } else renderHome();
  renderChat();
}
function renderPresence() {
  const el = $('#online'), ps = people();
  if (!room || !ps.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = ps.slice(0, 4).map(p => { const n = personName(p); return `<span class="face" style="--c:${faceCol(p)}" title="${esc(p.isMe ? n + ' (you)' : n)}">${esc(initial(n))}</span>`; }).join('') + `<span class="cnt">${ps.length} here</span>`;
}
function renderGate() {
  const mh = myHome(), can = canMove() || (!S.got.homes && !S.noDb && !S.ro), d3 = mode3d(), c2 = $('#cta2');
  $('#cta').textContent = mh ? (d3 ? 'Start exploring' : 'Go to my home') : can ? 'Check in' : 'Look around';
  if (d3) { c2.hidden = !(mh || can); c2.textContent = mh ? 'Go inside my home' : 'Look around first'; }
  else { c2.hidden = !GL; c2.textContent = 'Walk around in 3D'; }
  $('#gate').textContent = S.noDb ? (WEB ? 'Yuvi Land can’t reach its server right now. Check your internet and reload the page.' : 'Yuvi Land comes alive when you open it from your invite, signed in to claude.ai.') : S.meta.note || 'Our little town for 2027. Check in with your name to unwrap your home, read your letter and pin your dreams.';
  $('#tip').textContent = d3 ? 'Walk around, visit friends, and tap the sky for fireworks. Everyone here sees them.' : 'Tap the sky to launch a firework. Everyone in Yuvi Land sees it.';
  const cl = claimed(), lit = Object.keys(S.homes).length, wait = Object.keys(S.invites).filter(k => !cl[k]).length;
  $('#meter').textContent = S.got.homes ? `${lit} home${lit === 1 ? '' : 's'} lit${wait ? ` · ${wait} still wrapped` : ''}` : '';
}
function renderHouses() {
  const row = $('#houses');
  if (S.noDb) { row.innerHTML = cardPlot('Your home', 'Opens from your invite'); return; }
  if (S.dbErr) { row.innerHTML = '<p class="wait">Yuvi Land can’t be reached right now. Try again in a little while.</p>'; return; }
  if (!S.got.homes && !Object.keys(S.homes).length) { row.innerHTML = `<p class="wait">${S.slow ? 'Yuvi Land is taking a while to answer…' : 'Lighting the lanterns…'}</p>`; return; }
  const pres = presenceIndex(), me = S.me.id;
  const items = layout().filter(it => !(it.kind === 'home' && it.id === me)).sort((a, b) => a.spot - b.spot);
  let html = myHome() ? cardHome(me, myHome(), pres) : !S.ro ? cardPlot('Your home?', 'Check in to build it') : '';
  html += items.map(it => (it.kind === 'home' ? cardHome(it.id, S.homes[it.id], pres) : cardRes(it.slug, S.invites[it.slug]))).join('');
  row.innerHTML = html;
  navState();
}
function navState() {
  const r = $('#houses'), over = r.scrollWidth > r.clientWidth + 4;
  $('#prevH').classList.toggle('off', !over); $('#nextH').classList.toggle('off', !over);
}
function cardHome(id, h, pres) {
  const mine = id === S.me.id, online = !mine && pres.online.has(id), inside = pres.inside[id] || 0;
  const st = inside ? `${inside} visiting now` : mine ? 'Your home' : online ? 'Online now' : h.word ? `“${h.word}”` : 'Lantern lit';
  const label = mine ? 'Your home' : `${h.name}’s home`;
  return `<button class="house${mine ? ' mine' : ''}" type="button" data-home="${esc(id)}" aria-label="${esc(label)}">${mine ? '<span class="you">You</span>' : ''}${houseSVG({ ...h, lit: true, open: online, inside })}<span class="nm">${online ? '<i class="live"></i>' : ''}${esc(h.name)}</span><span class="st">${esc(st)}</span></button>`;
}
function cardRes(slug, inv) {
  const lk = inv.look || { wall: '#2b4a53', roof: '#1b3138', door: '#22363c', rs: keys(RS)[hash(slug) % 3] };
  return `<button class="house res" type="button" data-res="${esc(slug)}" aria-label="${esc(inv.name)}’s home, still wrapped">${houseSVG({ ...lk, lit: false, gift: true })}<span class="nm">${esc(inv.name)}</span><span class="st">${esc(inv.tag || 'Still wrapped')}</span></button>`;
}
function cardPlot(nm, st) { return `<button class="house plot" type="button" data-plot="1" aria-label="Build your home">${plotSVG()}<span class="nm">${esc(nm)}</span><span class="st">${esc(st)}</span></button>`; }
function housesClick(e) {
  const b = e.target.closest('.house');
  if (!b) return;
  if (b.dataset.home) { goHome(b.dataset.home); return; }
  if (b.dataset.res) { resClick(b.dataset.res); return; }
  if (S.noDb) toast(WEB ? 'Yuvi Land can’t reach its server right now. Reload the page and try again.' : 'Open Yuvi Land from your invite, signed in to claude.ai, to build a home.');
  else if (S.ro) toast(`To move in, ask ${host()} to invite you by email.`);
  else openCheckin(false);
}
function resClick(slug) {
  const inv = S.invites[slug];
  if (!inv) return;
  if (myHome() || !canMove()) toast(`This home is wrapped for ${inv.name}. It opens when they check in.`);
  else openCheckin(false, inv.name, slug);
}
function scrollHouses(dir) { const r = $('#houses'); r.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: RM ? 'auto' : 'smooth' }); }
function renderNews() {
  const ev = events().slice(0, 12), el = $('#news');
  const items = ev.length ? ev.map(e => `<span>${esc(e.t)}</span>`).join('') : `<span>${S.got.homes ? 'A quiet night in Yuvi Land. Be the first to move in.' : 'Tuning in to Yuvi Land…'}</span>`;
  const still = RM || ev.length < 2;
  const html = still ? items : items + items.replaceAll('<span>', '<span aria-hidden="true">');
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; el.classList.toggle('still', still); }
}
function ctaClick() {
  const mh = myHome(), d3 = mode3d();
  if (mh) { if (d3) playWorld(true); else goHome(S.me.id); return; }
  if (canMove()) { openCheckin(false); return; }
  if (!S.got.homes && !S.noDb && !S.ro) { toast('Still lighting the lanterns. One moment…'); return; }
  if (d3) { playWorld(false); return; }
  $('#houses').focus();
  scrollHouses(1);
}
function cta2Click() {
  if (!mode3d()) { setMode(true); return; }
  if (myHome()) goHome(S.me.id); else playWorld(false);
}

/* ---------- the 3D town (world.js draws it; this side feeds it and reacts) ---------- */
const GL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const W = { api: null, state: 'off', want: GL && ls.get('yl-view') !== '2d', snap: null };
const mode3d = () => W.want && W.state !== 'failed';
if (/[?&]debug\b/.test(location.search)) window.__yl = { W }; /* for testing only: ?debug lets the console reach the 3D town */
const w3 = () => mode3d() && !!W.api;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = () => rej(new Error('could not load ' + src)); document.head.append(s); });
}
const LOADS = {}, THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', KV = '?v=27';
function loadOnce(src) { return LOADS[src] || (LOADS[src] = loadScript(src).catch(e => { delete LOADS[src]; throw e; })); }
/* the character kit (avatar.js) for the studio, with three.js for its turntable when this screen draws 3D */
function ensureKit() {
  return (window.THREE || !GL ? Promise.resolve() : loadOnce(THREE_URL).catch(() => {})).then(() => window.AvatarKit || loadOnce(new URL('avatar.js' + KV, BASE).href));
}
function startWorld() {
  if (W.api || W.state === 'loading') return;
  W.state = 'loading';
  $('#lane').classList.add('w3d', 'loading');
  (window.THREE ? Promise.resolve() : loadOnce(THREE_URL))
    .then(() => Promise.all([window.AvatarKit || loadOnce(new URL('avatar.js' + KV, BASE).href), window.TownScenery || loadOnce(new URL('scenery.js' + KV, BASE).href), window.YuviWorld || loadOnce(new URL('world.js' + KV, BASE).href)]))
    .then(() => {
      if (!window.YuviWorld || !YuviWorld.supported()) throw new Error('no 3D here');
      W.api = YuviWorld.create($('#world'), worldHooks());
      W.state = 'on';
      if (W.snap) { W.api.restore(W.snap); W.snap = null; }
      $('#lane').classList.remove('loading');
      tick();
      setMode(W.want);
      if (W.api.isPlaying()) onPlaying();
    })
    .catch(e => {
      console.warn('3D town:', e);
      W.state = 'failed';
      $('#lane').classList.remove('w3d', 'loading', 'playing');
      toast('The 3D town couldn’t load here, so this is the simple view.');
      sizeFx(); renderAll();
    });
}
function setMode(on) {
  on = !!on && GL;
  W.want = on;
  ls.set('yl-view', on ? '3d' : '2d');
  if (on && W.state === 'failed') W.state = 'off';
  if (on && !W.api) { startWorld(); renderAll(); return; }
  const lane = $('#lane');
  lane.classList.toggle('w3d', on);
  lane.classList.toggle('playing', on && !!W.api?.isPlaying());
  W.api?.active(on && S.view === 'lane');
  if (!on) sizeFx();
  renderAll();
}
function onPlaying() { $('#lane').classList.add('playing'); }
/* Emotes: Hi (a wave with a bubble) and the four dances; everyone in the town sees them on your character */
function toggleEmotes(open) {
  const t = $('#emo');
  open = open ?? t.hidden;
  t.hidden = !open;
  $('#hDance').setAttribute('aria-expanded', String(open));
  if (open) { document.querySelector('.whint')?.classList.add('gone'); t.querySelector(`[data-emo="${W.api?.dancing() || 'wave'}"]`)?.focus({ preventScroll: true }); }
}
function emote(k, click) {
  if (!w3()) return;
  if (k === 'wave') W.api.wave(); else W.api.dance(k);
  onPlaying();
  toggleEmotes(false);
  if (click) $('#wcv').focus({ preventScroll: true });
}
let danceTold = false;
function onDance(name) {
  const b = $('#hDance');
  b.classList.toggle('on', !!name);
  b.querySelector('span').textContent = name || 'Emotes';
  b.setAttribute('aria-label', name ? `Emotes. Dancing: ${name}` : 'Emotes');
  for (const x of document.querySelectorAll('#emo [data-emo]')) x.classList.toggle('on', x.dataset.emo === name);
  if (!name) return;
  onPlaying();
  if (!danceTold) { danceTold = true; toast(`${name}! Everyone in the town sees you dance. Pick another move in Emotes${matchMedia('(pointer: coarse)').matches ? '' : ' or press G'}, or walk to stop.`, { ms: 5200 }); }
  else if (matchMedia('(max-width: 700px)').matches) toast(name, { ms: 1300 });
}
function playWorld(atHome) {
  if (!w3()) { toast('The town is still loading. One moment…'); return; }
  W.api.play(atHome ? spotOf(S.me.id) ?? null : null);
  onPlaying();
  $('#wcv').focus({ preventScroll: true });
}
function worldHooks() {
  return {
    enter: h => enterHouse(h),
    ride: on => { const b = $('#hFly'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } const j = $('#hJump'); if (j) j.textContent = on ? 'Fly up' : 'Jump'; },
    tap: (h, d) => { if (d < 9) enterHouse(h); else { W.api.goTo(h.spot); onPlaying(); } },
    label: h => (h.mine ? 'Go inside your home' : h.home ? `Visit ${h.name}’s home` : !myHome() && canMove() ? `Unwrap ${h.name}’s home` : `${h.name}’s home is still wrapped`),
    fire: p => { if (room) room.emit('boom', p).catch(() => {}); },
    sound: (k, v) => { if (k === 'whistle') whistle(v); else if (k === 'pop') pop(v); },
    playing: onPlaying,
    dance: onDance,
    pos: mpSend,
    blocked: () => S.view !== 'lane' || !$('#ov').hidden
  };
}
function enterHouse(h) { if (h.home) goHome(h.home); else if (h.slug) resClick(h.slug); }
/* Every house has a fixed place on the ring: wrapped homes and the homes that unwrapped them sit where the host put them,
   everyone else fills the free plots in the order they moved in. */
function layout() {
  const cl = claimed(), taken = new Set(), items = [], later = [];
  const invs = Object.entries(S.invites).sort((a, b) => a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1));
  for (const [slug, inv] of invs) {
    const it = cl[slug] ? { kind: 'home', id: cl[slug], slug } : { kind: 'res', slug };
    if (inv.spot >= 0 && !taken.has(inv.spot)) { it.spot = inv.spot; taken.add(inv.spot); items.push(it); } else later.push(it);
  }
  const own = Object.keys(S.homes).filter(id => { const s = S.homes[id].invite; return !(s && S.invites[s] && cl[s] === id); }).sort((a, b) => S.homes[a].at - S.homes[b].at || (a < b ? -1 : 1));
  for (const id of own) later.push({ kind: 'home', id });
  let n = 0;
  for (const it of later) { while (taken.has(n)) n++; it.spot = n; taken.add(n); items.push(it); }
  return items;
}
function spotOf(id) { const it = layout().find(x => x.kind === 'home' && x.id === id); return it ? it.spot : undefined; }
function syncWorld() {
  if (!w3()) return;
  const pres = presenceIndex(), me = S.me.id, mh = myHome();
  W.api.setHouses(layout().map(it => {
    if (it.kind === 'home') {
      const h = S.homes[it.id], mine = it.id === me, online = !mine && pres.online.has(it.id), inside = pres.inside[it.id] || 0;
      const sub = inside ? `${inside} visiting now` : mine ? 'Your home' : online ? 'Online now' : h.word ? `“${h.word}”` : 'Lantern lit';
      return { key: 'h:' + it.id, spot: it.spot, home: it.id, slug: h.invite, name: h.name, sub, dot: !mine && (online || inside > 0), wall: h.wall, roof: h.roof, door: h.door, rs: h.rs, wrapped: false, mine, open: online || inside > 0 };
    }
    const inv = S.invites[it.slug], lk = inv.look || { wall: '#2b4a53', roof: '#1b3138', door: '#22363c', rs: keys(RS)[hash(it.slug) % 3] };
    return { key: 'r:' + it.slug, spot: it.spot, home: null, slug: it.slug, name: inv.name, sub: 'Still wrapped', dot: false, ...lk, wrapped: true, mine: false, open: false };
  }));
  W.api.setMe({ name: myName() || 'You', shirt: mh?.wall || '#8fc3ff', scarf: mh?.roof || '#ff5f8f', av: mh?.av || '', lk: mh?.lk || '', spot: me ? spotOf(me) ?? null : null });
  for (const uid of Object.keys(CROWD.peers)) mpApply(uid);
}
function openFriends() {
  const pres = presenceIndex(), me = S.me.id, d3 = w3();
  const rows = layout().map(it => {
    if (it.kind === 'home') {
      const h = S.homes[it.id], mine = it.id === me, inside = pres.inside[it.id] || 0, online = !mine && pres.online.has(it.id);
      return { it, name: h.name, c: h.wall, rank: mine ? 0 : online ? 1 : 2, st: mine ? 'You live here' : inside ? `${inside} visiting now` : online ? 'Online now' : h.word ? `Moved in · “${h.word}”` : 'Moved in' };
    }
    const inv = S.invites[it.slug];
    return { it, name: inv.name, c: inv.look?.wall || '#2b4a53', rank: 3, st: 'Still wrapped' };
  }).sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  const lit = rows.filter(r => r.rank < 3).length;
  panel(`<h2>Friends in Yuvi Land</h2><p>${lit} moved in${rows.length - lit ? `, ${rows.length - lit} still wrapped` : ''}.</p><ul class="invs fr">${rows.map(r => `<li><div class="frw"><span class="face" style="--c:${esc(r.c)}">${esc(initial(r.name))}</span><div class="ivn"><b>${esc(r.name)}</b><span>${esc(r.st)}</span></div></div><div class="iva">${d3 ? `<button class="b ghost sm" type="button" data-go="${r.it.spot}">Go there</button>` : ''}${r.it.kind === 'home' ? `<button class="b ghost sm" type="button" data-visit="${esc(r.it.id)}">Visit</button>` : ''}</div></li>`).join('')}</ul>`, 'studio');
  $('#panel').onclick = e => {
    const g = e.target.closest('[data-go]');
    if (g && w3()) { closePanel(); W.api.goTo(+g.dataset.go); onPlaying(); $('#wcv').focus({ preventScroll: true }); return; }
    const v = e.target.closest('[data-visit]');
    if (v) { closePanel(); goHome(v.dataset.visit); }
  };
}
function hudHome() {
  if (!myHome()) { if (canMove()) openCheckin(false); else toast(S.ro ? `To move in, ask ${host()} to invite you by email.` : 'Check in first to get a home.'); return; }
  const sp = spotOf(S.me.id);
  if (w3() && sp !== undefined) { W.api.goTo(sp); onPlaying(); $('#wcv').focus({ preventScroll: true }); } else goHome(S.me.id);
}

/* ---------- inside a home ---------- */
function renderHome() {
  const id = S.visit, h = S.homes[id], mine = !!id && id === S.me.id;
  if (!h) {
    $('#hName').textContent = S.got.homes ? 'Nobody lives here yet' : 'Opening the door…';
    for (const s of ['#hTag', '#hHere', '#hActs', '#pins', '#favs', '#cards']) $(s).innerHTML = '';
    for (const s of ['#hWord', '#letterS', '#capS', '#addPin', '#addCard']) $(s).hidden = true;
    return;
  }
  $('#home').style.setProperty('--wall', h.wall);
  $('#hName').textContent = mine ? `Welcome home, ${h.name}` : `${h.name}’s home`;
  const inv = h.invite ? S.invites[h.invite] : null;
  $('#hTag').textContent = inv?.tag || (mine ? 'Everything here is yours to fill. Your friends can drop by any time.' : `Wander in. Cheer a dream, or leave ${h.name} a postcard.`);
  const w = $('#hWord');
  w.hidden = !h.word; w.textContent = h.word;
  renderHere();
  const can = canMove();
  $('#hActs').innerHTML = mine
    ? '<button class="b ghost" type="button" data-act="edit">Redecorate</button>'
    : can ? '<button class="b rose" type="button" data-act="card">Write a postcard</button><button class="b ghost" type="button" data-act="knock">Knock on the door</button>' : '';
  $('#addPin').hidden = !mine;
  $('#addCard').hidden = mine || !can;
  $('#favH').textContent = mine ? 'Things you love' : `Things ${h.name} loves`;
  renderPins(h, id, mine);
  renderLetter(h, mine);
  renderCapsule(mine);
  if (S.fortFor !== id) { S.fortFor = id; renderFortune(h, mine); }
  renderFavs(h, mine);
  renderCards(id, h, mine);
}
function renderHere() {
  const el = $('#hHere');
  if (S.view !== 'home') return;
  const inside = people().filter(p => !p.isMe && p.presence?.at === 'h:' + S.visit);
  if (!inside.length) { el.innerHTML = ''; return; }
  const n = inside.map(personName);
  const txt = n.length === 1 ? `${n[0]} is here` : n.length === 2 ? `${n[0]} and ${n[1]} are here` : `${n.length} neighbours are here`;
  el.innerHTML = inside.slice(0, 5).map(p => `<span class="face" style="--c:${faceCol(p)}">${esc(initial(personName(p)))}</span>`).join('') + `<span>${esc(txt)}</span>`;
}
function cheersFor(home, pid) { const k = home + '~' + pid; return Object.keys(S.homes).filter(u => S.homes[u].cheers[k]); }
function renderPins(h, id, mine) {
  const list = Object.entries(h.pins).sort((a, b) => a[1].at - b[1].at), el = $('#pins');
  if (!list.length) {
    el.innerHTML = mine
      ? '<div class="empty"><span>Your board is waiting for its first dream.</span><button class="b" type="button" data-act="pin">Pin a dream</button></div>'
      : `<div class="empty"><span>${esc(h.name)} hasn’t pinned a dream yet. A postcard might nudge them.</span></div>`;
    return;
  }
  const me = S.me.id;
  el.innerHTML = list.map(([pid, p]) => {
    const c = catOf(p.c), fans = cheersFor(id, pid), on = !!me && fans.includes(me);
    const who = fans.map(nameOf).join(', ');
    const btns = mine
      ? `<button class="mini" type="button" data-act="done" data-pin="${esc(pid)}">${p.done ? 'Not yet' : 'Did it!'}</button><button class="mini" type="button" data-act="rm" data-pin="${esc(pid)}">Remove</button>`
      : canMove() ? `<button class="mini${on ? ' on' : ''}" type="button" data-act="cheer" data-pin="${esc(pid)}" aria-pressed="${on}">${on ? 'Cheered' : 'Cheer'}</button>` : '';
    return `<article class="pin${p.done ? ' done' : ''}" style="--pc:${c[2]};--r:${rot(pid)}deg" data-pin="${esc(pid)}"><span class="cat">${esc(c[1])}</span><p>${esc(p.t)}</p><div class="pa">${btns}<span class="cc" title="${esc(who)}">${fans.length ? `${fans.length} cheer${fans.length > 1 ? 's' : ''}` : ''}</span></div></article>`;
  }).join('');
}
function renderLetter(h, mine) {
  const el = $('#letterS'), inv = h.invite ? S.invites[h.invite] : null;
  if (!inv) {
    if (mine && S.me.owner) {
      const all = Object.keys(S.invites), cl = claimed();
      const moved = all.filter(s => cl[s]).length, read = all.filter(s => cl[s] && S.homes[cl[s]]?.opened).length;
      el.hidden = false;
      el.innerHTML = `<h2>Host’s desk</h2>${envelopeSVG(false)}<p>${all.length ? `You wrapped ${all.length} home${all.length === 1 ? '' : 's'}. ${moved} moved in, ${read} letter${read === 1 ? '' : 's'} opened.` : 'Wrap a home and a sealed letter for each friend before you send the link.'}</p><button class="b ghost" type="button" data-act="studio">Open host studio</button>`;
      return;
    }
    if (mine) {
      const cl = claimed(), open = Object.entries(S.invites).filter(([s]) => !cl[s]);
      if (open.length) {
        el.hidden = false;
        el.innerHTML = `<h2>Expecting a letter?</h2><p>${esc(host())} wrapped homes for a few friends. If one of these is you, claim it to find your letter.</p><div class="seg">${open.map(([s, v]) => `<button class="chip" type="button" data-act="claim" data-s="${esc(s)}">${esc(v.name)}</button>`).join('')}</div>`;
        return;
      }
    }
    el.hidden = true; el.innerHTML = ''; return;
  }
  const from = inv.from || host();
  if (!inv.lock && !inv.plain && !inv.sealed) {
    if (mine && inv.door) { el.hidden = false; el.innerHTML = `<h2>A letter from ${esc(from)}</h2>${envelopeSVG(false)}<p>${esc(from)} is still writing it. It will appear right here.</p>`; return; }
    el.hidden = true; el.innerHTML = ''; return;
  }
  el.hidden = false;
  const line = mine
    ? h.opened ? 'You broke the seal. Read it again any time.' : inv.lock ? (inv.lock.kind === 'key' ? 'Sealed. Your door key opens it.' : 'Sealed with a question only you can answer.') : 'It’s addressed to you.'
    : h.opened ? `${h.name} has opened it.` : `Sealed. Only ${h.name} can open it.`;
  el.innerHTML = `<h2>A letter from ${esc(from)}</h2><button class="envb" type="button" data-act="${mine ? 'letter' : 'peek'}" ${mine ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(h.name)}’s letter"`}>${envelopeSVG(!!h.opened)}</button><p>${esc(line)}</p>${mine ? `<button class="b" type="button" data-act="letter">${h.opened ? 'Read it again' : 'Open the letter'}</button>` : ''}`;
}
function renderCapsule(mine) {
  const el = $('#capS');
  el.hidden = !mine || !S.me.id;
  if (el.hidden) return;
  const c = S.capsule;
  if (c === undefined) { el.innerHTML = '<h2>Time capsule</h2><p>Checking the jar…</p>'; return; }
  if (!c) { el.innerHTML = `<h2>Time capsule</h2>${jarSVG(false)}<p>Write to the you of 31 December 2027. It stays sealed until then, and only you can read it.</p><button class="b ghost" type="button" data-act="cap">Write to future you</button>`; return; }
  const days = Math.ceil((OPEN - Date.now()) / 86400000);
  el.innerHTML = days > 0
    ? `<h2>Time capsule</h2>${jarSVG(true)}<p>Sealed on ${esc(new Date(c.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))}. It opens in ${days} day${days === 1 ? '' : 's'}.</p>`
    : `<h2>Time capsule</h2>${jarSVG(true)}<p>It’s time. Your note from a year ago is ready.</p><button class="b" type="button" data-act="capread">Open your capsule</button>`;
}
function renderFortune(h, mine) {
  $('#fortS').innerHTML = `<h2>Fortune cookie</h2><button class="cookieb" type="button" data-act="fortune" aria-label="Crack the fortune cookie"><span id="cookie">${cookieSVG()}</span></button><p id="fortT">Tap to crack one open for ${mine ? 'yourself' : esc(h.name)}.</p>`;
}
/* a favourite song on someone's shelf plays if anyone put it on the board with a link */
function favSong(t) {
  const n = norm(t);
  if (n.length < 2) return null;
  return playable().find(s => { const m = norm(s.t); return m === n || (m.length >= 4 && n.includes(m)); }) || null;
}
function favPlay(t) {
  const s = favSong(t);
  return s ? `<button class="spl" type="button" data-act="favplay" data-sp="${esc(s.uid + '~' + s.sid)}">${PLAY_SVG}Play it</button>` : '';
}
function renderFavs(h, mine) {
  const items = FAVS.filter(([k]) => h.favs[k]).map(([k, label]) => `<figure class="fav"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[k]}</svg><figcaption><b>${esc(label)}</b><span>${esc(h.favs[k])}</span>${k === 'song' ? favPlay(h.favs[k]) : ''}</figcaption></figure>`);
  $('#favs').innerHTML = items.length ? items.join('') : `<p class="shelfNote">${mine ? 'Your shelf is bare. Redecorate to add the things you love.' : 'Nothing on the shelf yet.'}</p>`;
}
function renderCards(id, h, mine) {
  const el = $('#cards');
  if (!h) { el.innerHTML = ''; return; }
  if (!mine) {
    el.innerHTML = `<div class="mailbox"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="20" width="44" height="30" rx="5" fill="#f4e4c8"/><path d="M10 24l22 15 22-15" fill="none" stroke="#c9ab86" stroke-width="3"/><rect x="40" y="8" width="5" height="20" rx="1" fill="#c2385a"/><rect x="40" y="8" width="13" height="8" rx="1" fill="#ff5f8f"/><rect x="29" y="50" width="6" height="10" fill="#7a4a2b"/></svg><p>Postcards here are private. Only ${esc(h.name)} can read them, and they don’t say who sent them.</p></div>`;
    return;
  }
  const C = S.cards, list = Object.entries(C.mine).sort((a, b) => b[1].at - a[1].at);
  if (!PB.priv || !C.got) { el.innerHTML = `<p class="wallNote">${!canSeal ? 'This browser can’t open sealed postcards. Try another one.' : PB.failAt && !PB.busy ? 'Your postbox didn’t open. It will try again in a moment.' : 'Opening your postbox…'}</p>`; return; }
  const top = list.reduce((m, [, c]) => Math.max(m, c.at), 0);
  if (top > (+ls.get('yl-cards-' + S.me.id) || 0)) ls.set('yl-cards-' + S.me.id, String(top));
  el.innerHTML = list.length
    ? list.map(([cid, c]) => `<article class="pc" style="--r:${rot(cid)}deg"><div class="stamp">${stampSVG(c.s)}</div><p class="pct">${esc(c.t)}</p><div class="pcf"><p class="from">From someone in Yuvi Land</p><button class="mini" type="button" data-act="pcrm" data-c="${esc(cid)}">Remove</button></div></article>`).join('')
    : '<p class="wallNote">No postcards yet. When a friend leaves you one, it lands here, and only you can read it.</p>';
}
function homeAct(act, b) {
  const id = S.visit, h = S.homes[id];
  if (!h && act !== 'back') return;
  switch (act) {
    case 'pin': openPin(); break;
    case 'edit': openCheckin(true); break;
    case 'cap': openCapsule(); break;
    case 'capread': showLetter(S.capsule?.t || '', 'You, a year ago', null); break;
    case 'card': openCard(id); break;
    case 'knock': knock(id); break;
    case 'letter': openLetter(h.invite); break;
    case 'studio': openStudio('friends'); break;
    case 'peek': toast(`Only ${h.name} can open this one.`); break;
    case 'claim': claimInvite(b.dataset.s); break;
    case 'friends': openFriends(); break;
    case 'fortune': crackFortune(h); break;
    case 'favplay': playKey(b.dataset.sp); break;
    case 'done': togglePinDone(b.dataset.pin); break;
    case 'rm': removePin(b); break;
    case 'cheer': cheer(id, b.dataset.pin); break;
    case 'pcrm': removeCard(b); break;
    case 'back': goLane(); break;
  }
}

/* ---------- saving ---------- */
let wq = Promise.resolve();
function save(fn, quiet) {
  const run = async () => {
    try { return await fn(); } catch (e) {
      if (e && e.code === 'unavailable') { await sleep(500 + Math.random() * 900); return fn(); }
      throw e;
    }
  };
  const p = wq.then(run);
  wq = p.catch(() => {});
  return p.catch(e => { if (!quiet) writeErr(e); throw e; });
}
function writeErr(e) {
  const c = e && e.code;
  if (c === 'invalid_argument' && S.canWrite !== true && !S.me.owner) { S.ro = true; renderAll(); toast(`Saving is off for you here. Ask ${host()} to invite you by email so you can move in.`); }
  else if (c === 'quota_exceeded') toast('Yuvi Land is out of space. Ask the host to tidy up.');
  else if (c === 'resource_exhausted') toast('Too many changes at once. Try again in a moment.');
  else toast('That didn’t save. Check your connection and try again.');
}
function patchMine(data) {
  if (!db || !S.me.id || !myHome()) return Promise.reject(new Error('no home'));
  return save(() => db.doc('homes/' + S.me.id).update(data));
}
function togglePinDone(pid) {
  const p = myHome()?.pins[pid];
  if (!p) return;
  patchMine({ pins: { [pid]: { done: p.done ? 0 : Date.now() } } }).then(() => { if (!p.done) { sparkleSnd(); toast('Look at you go. Marked as done.'); } }).catch(() => {});
}
function removePin(b) {
  if (b.dataset.sure !== '1') {
    b.dataset.sure = '1'; b.textContent = 'Sure?';
    setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Remove'; } }, 3000);
    return;
  }
  patchMine({ pins: { [b.dataset.pin]: null } }).catch(() => {});
}
function cheer(home, pid) {
  if (!myHome()) { toast('Check in first so your cheer has a name on it.', canMove() ? { act: 'Check in', fn: () => openCheckin(false) } : {}); return; }
  const key = home + '~' + pid, on = !!myHome().cheers[key];
  patchMine({ cheers: { [key]: on ? null : Date.now() } }).catch(() => {});
  if (!on) { sparkleSnd(); popPin(pid); if (room) room.emit('cheer', { home, pin: pid }).catch(() => {}); }
}
function knock(id) {
  const now = Date.now();
  if (now - S.lastKnock < 3000) return;
  S.lastKnock = now;
  knockSnd(); knockAnim('');
  if (room) room.emit('knock', { to: id }).catch(() => {});
  const online = presenceIndex().online.has(id);
  toast(online ? `${nameOf(id)} is online and heard you knock.` : `${nameOf(id)} isn’t around right now. A postcard will wait for them.`, online ? {} : { act: 'Write one', fn: () => openCard(id) });
}
function knockAnim(who) {
  const b = document.createElement('div');
  b.className = 'knockb'; b.textContent = who ? `${who}: knock knock!` : 'Knock knock!';
  document.body.append(b);
  setTimeout(() => b.remove(), 1900);
  if (who) knockSnd();
}
function popPin(pid) {
  if (!pid) return;
  const el = $('#pins').querySelector(`.pin[data-pin="${CSS.escape(pid)}"]`);
  if (!el) return;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
function claimInvite(slug) {
  const inv = S.invites[slug];
  if (!inv) return;
  if (claimed()[slug]) { toast(`${inv.name}’s home has already been claimed.`); return; }
  if (!inv.door) { patchMine({ invite: slug }).then(() => { toast('It’s yours. Your letter is waiting.'); chime(); }).catch(() => {}); return; }
  const from = inv.from || host();
  panel(`<div class="keyw">${keySVG()}</div><h2>Is it yours, ${esc(inv.name)}?</h2><p>Type the door key from ${esc(from)}’s message to unwrap it.</p><label for="kK">Door key</label><input id="kK" type="text" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="note">Capitals and spaces don’t matter.</p><p class="msg" id="kMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="kGo">Unwrap it</button></div>`);
  const go = async () => {
    const k = $('#kK').value, b = $('#kGo'), msg = $('#kMsg');
    if (!norm(k)) { msg.textContent = 'Type your key first.'; shake($('#kK')); return; }
    b.disabled = true; b.textContent = 'Trying the key…';
    if (!(await fits(inv.door, k))) { b.disabled = false; b.textContent = 'Unwrap it'; msg.textContent = `That key doesn’t fit ${inv.name}’s door.`; shake($('#kK')); return; }
    ls.set('ll27-a-' + slug, k);
    patchMine({ invite: slug }).then(() => { closePanel(); toast('It’s yours. Your letter is waiting.'); chime(); }).catch(() => { b.disabled = false; b.textContent = 'Unwrap it'; });
  };
  $('#kGo').onclick = go;
  $('#kK').onkeydown = e => { if (e.key === 'Enter') go(); };
}
function crackFortune(h) {
  const opts = Object.entries(FAVFORT).filter(([k]) => h.favs[k]).map(([k, fn]) => fn(h.favs[k]));
  const pool = opts.length && Math.random() < 0.5 ? opts : FORTUNES;
  let f = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && f === S.lastFortune) f = pool[(pool.indexOf(f) + 1) % pool.length];
  S.lastFortune = f;
  const el = $('#fortT');
  el.textContent = f; el.classList.remove('slip'); void el.offsetWidth; el.classList.add('slip');
  const ck = $('#cookie');
  ck.classList.remove('crack'); void ck.offsetWidth; ck.classList.add('crack');
  sparkleSnd();
}

/* ---------- panels ---------- */
let lastFocus = null;
function panel(html, cls = '') {
  const ov = $('#ov'), P = $('#panel');
  if (ov.hidden) lastFocus = document.activeElement;
  P.onclick = null;
  P.className = 'panel ' + cls;
  P.innerHTML = `<button class="x" type="button" data-x aria-label="Close">×</button>${html}`;
  ov.className = 'ov' + (cls === 'celp' ? ' clear' : '');
  ov.hidden = false; P.scrollTop = 0; $('#app').inert = true;
  requestAnimationFrame(() => { const f = P.querySelector('input[type=text],textarea') || P.querySelector('button:not(.x)'); if (f) f.focus({ preventScroll: true }); });
}
function closePanel() {
  $('#ov').hidden = true; $('#app').inert = false;
  const P = $('#panel'); P.innerHTML = ''; P.onclick = null;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  lastFocus = null;
}
function toast(msg, opt = {}) {
  const box = $('#toasts'), t = document.createElement('div'), s = document.createElement('span');
  t.className = 'toast'; s.textContent = msg; t.append(s);
  if (opt.act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = opt.act; b.onclick = () => { t.remove(); opt.fn(); }; t.append(b); }
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  const ms = opt.ms || 5200;
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ---------- check-in (the login) ---------- */
function openCheckin(edit, presetName, presetInv) {
  if (S.noDb || !db) { toast(WEB ? 'Yuvi Land can’t reach its server right now. Reload the page and try again.' : 'Moving in works when Yuvi Land is opened from your invite, signed in to claude.ai.'); return; }
  if (!S.me.id) { toast('Yuvi Land can’t tell who you are yet. Give it a second and try again.'); return; }
  if (S.ro) { toast(`To move in, ask ${host()} to invite you by email.`); return; }
  const h = myHome();
  if (!edit && h) { goHome(S.me.id); return; }
  if (!S.ci || S.ci.edit !== !!edit) {
    S.ci = {
      step: 0, edit: !!edit, name: h?.name || presetName || S.me.name.split(' ')[0] || '', inv: h?.invite || null, av: h?.av || '', lk: h?.lk || '',
      wall: h?.wall || WALLS[Math.floor(Math.random() * WALLS.length)][0], roof: h?.roof || ROOFS[Math.floor(Math.random() * ROOFS.length)][0],
      door: h?.door || DOORS[0][0], rs: h?.rs || 'gable', word: h?.word || '', favs: { ...(h?.favs || {}) }, dream: '', dc: 'travel'
    };
  } else if (presetName && !S.ci.name) S.ci.name = presetName;
  if (!edit && presetInv && S.invites[presetInv] && !claimed()[presetInv]) { S.ci.name = presetName || S.ci.name; useInvite(presetInv); }
  if (!edit && S.mySlug && S.invites[S.mySlug] && (!claimed()[S.mySlug] || claimed()[S.mySlug] === S.me.id)) { useInvite(S.mySlug); if (!S.ci.key) S.ci.key = ls.get('ll27-a-' + S.mySlug) || ''; }
  S.ciShown = true;
  renderCI();
}
function swatches(k, label, list) {
  return `<p class="lbl">${label}</p><div class="sw" role="group" aria-label="${label}">${list.map(([c, n]) => `<button type="button" class="swc${S.ci[k] === c ? ' on' : ''}" style="--c:${c}" data-k="${k}" data-v="${c}" aria-label="${n}" aria-pressed="${S.ci[k] === c}"></button>`).join('')}</div>`;
}
/* little portraits of the two characters, in the colours of your house */
function avSVG(v, shirt, scarf) {
  const S1 = col(shirt, '#8fc3ff'), S2 = col(scarf, '#ff5f8f'), skin = '#d9a066', hair = '#24170f', ink = '#1a1410';
  const face = `<rect x="18" y="12" width="28" height="27" rx="5" fill="${skin}"/><rect x="24" y="22" width="4" height="6" rx="1" fill="${ink}"/><rect x="36" y="22" width="4" height="6" rx="1" fill="${ink}"/><rect x="29" y="32" width="6" height="2" rx="1" fill="${ink}"/>`;
  const shoes = '<rect x="19" y="76" width="11" height="5" rx="2" fill="#1b1b22"/><rect x="34" y="76" width="11" height="5" rx="2" fill="#1b1b22"/>';
  const body = v === 'girl'
    ? `<rect x="13" y="6" width="38" height="44" rx="7" fill="${hair}"/><rect x="21" y="64" width="8" height="13" fill="#2d3b5e"/><rect x="35" y="64" width="8" height="13" fill="#2d3b5e"/>${shoes}<rect x="10" y="43" width="7" height="17" rx="3" fill="${S1}"/><rect x="47" y="43" width="7" height="17" rx="3" fill="${S1}"/><rect x="10" y="58" width="7" height="5" rx="2" fill="${skin}"/><rect x="47" y="58" width="7" height="5" rx="2" fill="${skin}"/><path d="M20 41h24l9 26H11z" fill="${S1}"/><rect x="19" y="40" width="26" height="5" rx="2" fill="${S2}"/>${face}<rect x="17" y="8" width="30" height="9" rx="4" fill="${hair}"/><rect x="21" y="29" width="5" height="2.6" rx="1.2" fill="#ff8fa3"/><rect x="38" y="29" width="5" height="2.6" rx="1.2" fill="#ff8fa3"/><path d="M45 8 38 4v8zM45 8l7-4v8z" fill="${S2}"/><circle cx="45" cy="8" r="2.2" fill="${S2}"/>`
    : `<rect x="21" y="58" width="9" height="19" fill="#2d3b5e"/><rect x="34" y="58" width="9" height="19" fill="#2d3b5e"/>${shoes}<rect x="10" y="42" width="7" height="17" rx="3" fill="${S1}"/><rect x="47" y="42" width="7" height="17" rx="3" fill="${S1}"/><rect x="10" y="57" width="7" height="5" rx="2" fill="${skin}"/><rect x="47" y="57" width="7" height="5" rx="2" fill="${skin}"/><rect x="17" y="40" width="30" height="21" rx="3" fill="${S1}"/><rect x="16" y="39" width="32" height="5" rx="2" fill="${S2}"/>${face}<path d="M17 19v-7q0-6 6-6h18q6 0 6 6v7h-4l-1-6H23l-2 6z" fill="${hair}"/><path d="M28 6q6-4 13 1l-2 4h-9z" fill="${hair}"/>`;
  return `<svg viewBox="0 0 64 84" aria-hidden="true"><ellipse cx="32" cy="81" rx="19" ry="3" fill="#000" opacity=".3"/>${body}</svg>`;
}
function avPicker(sel, shirt, scarf, k = 'av') {
  return `<div class="avs" role="group" aria-label="Character">${AVS.map(([v, n]) => `<button type="button" class="avc${sel === v ? ' on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${sel === v}">${avSVG(v, shirt, scarf)}<span>${n}</span></button>`).join('')}</div>`;
}
function chips(k, sel, list) { return `<div class="seg">${list.map(([v, n, c]) => `<button type="button" class="chip${sel === v ? ' on' : ''}"${c ? ` style="--cc:${c}"` : ''} data-k="${k}" data-v="${v}" aria-pressed="${sel === v}">${esc(n)}</button>`).join('')}</div>`; }
/* the character studio (avatar.js): body, skin, hair, outfit, glasses, goggles, hats and extras, saved as one short code */
function mountStudio(el, st) {
  if (!el) return;
  ensureKit().then(() => {
    if (!el.isConnected || !window.AvatarKit) return;
    AvatarKit.studio(el, { code: st.lk, av: st.av, shirt: st.wall, scarf: st.roof, fresh: !st.lk && !st.av, onChange: (code, av) => { st.lk = code; st.av = av; } });
  }).catch(() => { if (el.isConnected) el.innerHTML = '<p class="note">The wardrobe couldn’t open here. You get a starter look for now; change it later with the Look button.</p>'; });
}
/* the Look button: dress up your character any time, and everyone in town sees the change */
function openLook() {
  const h = myHome();
  if (!h) { openCheckin(false); return; }
  const st = { lk: h.lk, av: h.av, wall: h.wall, roof: h.roof };
  panel(`<h2>Your look</h2><p>Dress up your character: hair, outfit, glasses, goggles and more. Everyone in town sees the change.</p><div id="lkStudio"><p class="note">Opening the wardrobe…</p></div><p class="msg" id="lkMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="lkSave">Save my look</button></div>`, 'ci');
  mountStudio($('#lkStudio'), st);
  $('#lkSave').onclick = async () => {
    const btn = $('#lkSave'), id = S.me.id;
    if (!AKV(st.lk)) { $('#lkMsg').textContent = 'The wardrobe is still opening. Give it a second.'; return; }
    btn.disabled = true; btn.textContent = 'Saving…';
    try { await save(() => db.doc('homes/' + id).update({ lk: st.lk, av: st.av, upd: Date.now() }), true); }
    catch { if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Try again'; $('#lkMsg').textContent = 'Couldn’t reach Yuvi Land. Try again.'; } return; }
    if (!btn.isConnected) return;
    closePanel(); toast('Looking good! Everyone in town sees your new look.');
  };
}
function renderCI() {
  const ci = S.ci, last = ci.edit ? 3 : 4;
  ci.step = Math.max(0, Math.min(last, ci.step | 0));
  const dots = `<div class="dots" role="img" aria-label="Step ${ci.step + 1} of ${last + 1}">${Array.from({ length: last + 1 }, (_, i) => `<i class="${i <= ci.step ? 'on' : ''}"></i>`).join('')}</div>`;
  let body;
  if (ci.step === 0) {
    const known = WEB && !ci.edit && S.mySlug && ci.inv === S.mySlug;
    body = `<h2>${ci.edit ? 'Your name' : known ? `Welcome, ${esc(clip(ci.name, 30).split(' ')[0] || 'friend')}!` : 'Who’s at the door?'}</h2><p>${ci.edit ? 'Change how you show up in Yuvi Land.' : known ? 'Your home is waiting. Check your name, then dress up your character.' : 'Check in with the name your friends call you. If a home is waiting for you, it will show up here.'}</p><label for="ciName">Your name</label><input id="ciName" type="text" maxlength="30" autocomplete="nickname" value="${esc(ci.name)}"><div id="ciMatch"></div>${ci.edit ? '' : `<div id="ciKeyF" hidden><label for="ciKey">Door key</label><input id="ciKey" type="text" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(ci.key || '')}"><p class="note" id="ciKeyN"></p><button type="button" class="linkb" id="ciNoKey">No key with you? Move in next door for now</button></div>`}`;
  } else if (ci.step === 1) {
    body = `<h2>${ci.edit ? 'Your character' : 'Make your character'}</h2><p>Pick your hair, outfit, glasses, goggles and more. This is who walks around the town as you, and you can change it any time with the Look button.</p><div id="ciStudio"><p class="note">Opening the wardrobe…</p></div>`;
  } else if (ci.step === 2) {
    const inv = !ci.edit && ci.inv && S.invites[ci.inv];
    body = `<h2>Pick your house</h2>${inv?.look ? `<p>${esc(inv.from || host())} got this one ready for you. Keep it, or make it yours.</p>` : ''}<div class="ciGrid"><div class="prev" id="ciPrev">${houseSVG({ ...ci, lit: true })}</div><div>${swatches('wall', 'Walls', WALLS)}<p class="lbl">Roof shape</p>${chips('rs', ci.rs, RS)}${swatches('roof', 'Roof', ROOFS)}${swatches('door', 'Door', DOORS)}</div></div><label for="ciWord">Your word for 2027</label><input id="ciWord" type="text" maxlength="18" placeholder="Bloom" value="${esc(ci.word)}"><p class="note">One word you want the year to feel like. It glows on your wall.</p>`;
  } else if (ci.step === 3) {
    const inv = ci.inv && S.invites[ci.inv];
    body = `<h2>Fill your shelves</h2><p>${inv && FAVS.some(([k]) => inv.favs[k]) ? `${esc(inv.from || host())} guessed a few of these. Keep them or fix them.` : 'Each answer becomes a little thing on your shelf. Skip any you like.'}</p>${FAVS.map(([k, label, ph]) => `<label for="ci_${k}">${esc(label)}</label><input id="ci_${k}" type="text" maxlength="60" placeholder="${esc(ph)}" value="${esc(ci.favs[k] || '')}">`).join('')}`;
  } else {
    body = `<h2>Pin your first dream</h2><p>One thing you want 2027 to hold. You can pin more once you’re inside.</p><label for="ciDream">Your dream</label><textarea id="ciDream" rows="3" maxlength="140" placeholder="Learn to swim before the monsoon">${esc(ci.dream)}</textarea><p class="lbl">What kind of dream?</p>${chips('dc', ci.dc, CATS)}`;
  }
  const next = ci.step === last ? (ci.edit ? 'Save changes' : ci.inv && S.invites[ci.inv] ? 'Unwrap my home' : 'Move in') : 'Next';
  const out = WEB && ci.edit && ci.step === 0 ? '<button class="linkb" type="button" id="ciOut">Sign out of Yuvi Land</button>' : '';
  panel(`${dots}${body}<p class="msg" id="ciMsg" role="status"></p><div class="pf">${ci.step > 0 ? '<button class="b ghost" type="button" id="ciBack">Back</button>' : '<span></span>'}<button class="b" type="button" id="ciNext">${next}</button></div>${out}`, 'ci');
  wireCI();
}
function wireCI() {
  mountStudio($('#ciStudio'), S.ci);
  const ci = S.ci, P = $('#panel'), nm = $('#ciName');
  if (nm) { nm.oninput = () => { ci.name = nm.value; showMatches(); }; nm.onkeydown = e => { if (e.key === 'Enter') nextCI(); }; showMatches(); }
  const ky = $('#ciKey');
  if (ky) { ky.oninput = () => { ci.key = ky.value; }; ky.onkeydown = e => { if (e.key === 'Enter') nextCI(); }; }
  const nk = $('#ciNoKey');
  if (nk) nk.onclick = () => { ci.inv = null; ci.auto = null; ci.noKey = true; ci.key = ''; showMatches(); $('#ciMsg').textContent = 'No problem. You’ll move in next door, and you can unwrap your home later with the key.'; };
  const wd = $('#ciWord'); if (wd) wd.oninput = () => { ci.word = wd.value; };
  for (const [k] of FAVS) { const f = $('#ci_' + k); if (f) f.oninput = () => { ci.favs[k] = f.value; }; }
  const dr = $('#ciDream'); if (dr) dr.oninput = () => { ci.dream = dr.value; };
  P.onclick = e => {
    const b = e.target.closest('[data-k]');
    if (b) {
      ci[b.dataset.k] = b.dataset.v;
      if (['wall', 'roof', 'door', 'rs'].includes(b.dataset.k)) ci.lookSet = true;
      if (b.dataset.k === 'av') { ci.avSet = true; $('#ciMsg').textContent = ''; }
      for (const x of P.querySelectorAll(`[data-k="${b.dataset.k}"]`)) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
      const pv = $('#ciPrev'); if (pv) pv.innerHTML = houseSVG({ ...ci, lit: true });
      return;
    }
    const m = e.target.closest('[data-inv]');
    if (m) pickInvite(m.dataset.inv);
  };
  $('#ciNext').onclick = nextCI;
  const bk = $('#ciBack'); if (bk) bk.onclick = () => { ci.step--; renderCI(); };
  const so = $('#ciOut'); if (so) so.onclick = () => window.claude.signOut();
}
function inviteMatches(name) {
  if (S.mySlug) return S.invites[S.mySlug] ? [[S.mySlug, S.invites[S.mySlug]]] : [];
  const n = norm(name);
  if (n.length < 2) return [];
  return Object.entries(S.invites).filter(([, v]) => { const a = norm(v.name), f = norm(v.name.split(' ')[0]); return a === n || f === n || (n.length >= 3 && a.startsWith(n)); });
}
function exactFor(name) {
  if (S.mySlug) { const c = claimed()[S.mySlug]; return S.invites[S.mySlug] && (!c || c === S.me.id) ? [[S.mySlug, S.invites[S.mySlug]]] : []; }
  const n = norm(name), cl = claimed();
  if (n.length < 2) return [];
  const open = Object.entries(S.invites).filter(([s]) => !cl[s] || cl[s] === S.me.id);
  const full = open.filter(([, v]) => norm(v.name) === n);
  return full.length ? full : open.filter(([, v]) => norm(v.name.split(' ')[0]) === n);
}
function autoPick() {
  const ci = S.ci;
  if (!ci || ci.edit || ci.noKey) return;
  const ex = exactFor(ci.name);
  if (ci.inv && ci.auto === ci.inv && !ex.some(([s]) => s === ci.inv)) { ci.inv = null; ci.auto = null; }
  if (!ci.inv && ex.length === 1) { useInvite(ex[0][0]); ci.auto = ex[0][0]; }
}
function showMatches() {
  const el = $('#ciMatch');
  if (!el) return;
  const ci = S.ci, cl = claimed();
  autoPick();
  const auto = WEB && S.mySlug && ci.inv === S.mySlug && !!norm(ci.key) && !ci.keyBad;
  el.innerHTML = inviteMatches(ci.name).map(([s, v]) => {
    const by = cl[s];
    if (by && by !== S.me.id) return `<p class="note">${esc(v.name)}’s home has already been claimed.</p>`;
    const on = ci.inv === s;
    return `<button type="button" class="match${on ? ' on' : ''}" data-inv="${esc(s)}" aria-pressed="${on}"><b>${on ? `${esc(v.name)}, your home is waiting.` : 'A home is wrapped for ' + esc(v.name)}</b><span>${on ? (v.door ? (auto ? 'Your door key is already in. Pick your character, then tap Next.' : 'Unwrap it with your door key below.') : 'Your letter will be inside.') : `Wrapped by ${esc(v.from || host())}. Tap if this is you.`}</span></button>`;
  }).join('');
  const kf = $('#ciKeyF');
  if (kf) {
    const inv = ci.inv && S.invites[ci.inv];
    kf.hidden = !inv?.door || auto;
    if (inv?.door) $('#ciKeyN').textContent = `It’s in the message ${inv.from || host()} sent you. Capitals and spaces don’t matter.`;
  }
  const ap = $('#ciAv'), sig = `${ci.av}|${ci.wall}|${ci.roof}`;
  if (ap && ap.dataset.sig !== sig) { ap.dataset.sig = sig; ap.innerHTML = avPicker(ci.av, ci.wall, ci.roof); }
}
function useInvite(slug) {
  const ci = S.ci, inv = S.invites[slug];
  if (!ci || !inv) return;
  ci.inv = slug;
  if (inv.look && !ci.lookSet) Object.assign(ci, inv.look);
  if (inv.av && !ci.avSet) ci.av = inv.av;
  for (const [k] of FAVS) if (!ci.favs[k] && inv.favs[k]) ci.favs[k] = inv.favs[k];
}
function pickInvite(slug) {
  const ci = S.ci;
  if (!ci || !S.invites[slug]) return;
  ci.auto = null;
  if (ci.inv === slug) { ci.inv = null; ci.noKey = true; } else { ci.noKey = false; useInvite(slug); }
  showMatches();
}
async function nextCI() {
  const ci = S.ci, last = ci.edit ? 3 : 4, msg = $('#ciMsg'), btn = $('#ciNext');
  if (btn.disabled) return;
  if (ci.step === 0) {
    ci.name = clip(ci.name, 30);
    if (!ci.name) { msg.textContent = 'Your name goes on the door. Add it to continue.'; shake($('#ciName')); return; }
    autoPick();
    const inv = !ci.edit && ci.inv && S.invites[ci.inv];
    if (inv && inv.door) {
      if (!norm(ci.key)) { msg.textContent = `Type the door key from ${inv.from || host()}’s message to unwrap this home.`; shake($('#ciKey')); $('#ciKey').focus(); return; }
      btn.disabled = true; btn.textContent = 'Trying the key…'; msg.textContent = '';
      const slug = await findDoor(ci.key, ci.inv);
      if (S.ci !== ci || !btn.isConnected) return;
      btn.disabled = false; btn.textContent = 'Next';
      if (!slug) { ci.keyBad = true; showMatches(); msg.textContent = 'That key doesn’t fit. Check the message and try again.'; shake($('#ciKey')); return; }
      if (slug !== ci.inv) useInvite(slug);
      const mine = S.invites[slug], n = norm(ci.name);
      if (n && (norm(mine.name).startsWith(n) || norm(mine.name.split(' ')[0]) === n)) ci.name = mine.name;
      ls.set('ll27-a-' + slug, ci.key);
    }
  }
  if (ci.step < last) { ci.step++; renderCI(); return; }
  finishCI();
}
async function findDoor(key, first) {
  const cl = claimed(), seen = new Set(), order = [];
  const add = s => { const v = S.invites[s]; if (v && v.door && !seen.has(s) && (!cl[s] || cl[s] === S.me.id)) { seen.add(s); order.push(s); } };
  /* only the homes wrapped for this name: each try costs a slow key stretch, so no scanning the whole town */
  add(first);
  for (const [s] of inviteMatches(S.ci?.name || '')) add(s);
  for (const s of order.slice(0, 4)) if (await fits(S.invites[s].door, key)) return s;
  return null;
}
async function finishCI() {
  const ci = S.ci, id = S.me.id, btn = $('#ciNext'), msg = $('#ciMsg');
  btn.disabled = true; btn.textContent = 'Saving…';
  const cur = myHome();
  const base = {
    name: clip(ci.name, 30) || 'Neighbour', word: clip(ci.word, 18),
    wall: pick(ci.wall, keys(WALLS), WALLS[0][0]), roof: pick(ci.roof, keys(ROOFS), ROOFS[0][0]), door: pick(ci.door, keys(DOORS), DOORS[0][0]), rs: pick(ci.rs, keys(RS), 'gable'),
    av: pick(ci.av, AVK, ''), ...(AKV(ci.lk) ? { lk: ci.lk } : {}), favs: cleanFavs(ci.favs), invite: ci.inv && S.invites[ci.inv] ? ci.inv : cur?.invite || null, upd: Date.now()
  };
  try {
    const ref = db.doc('homes/' + id);
    let exists = !!cur;
    if (!exists) { const snap = await ref.get(); exists = snap.exists; }
    if (exists) await save(() => ref.update(base));
    else {
      const pins = {}, t = clip(ci.dream, 140);
      if (t) pins[rid()] = { t, c: pick(ci.dc, CATK, 'fun'), at: Date.now() };
      if (await ensurePostbox()) base.pk = PB.pub;
      await save(() => ref.set({ ...base, pins, cheers: {}, at: Date.now(), opened: 0 }));
    }
  } catch {
    btn.disabled = false; btn.textContent = 'Try again';
    msg.textContent = 'Couldn’t reach Yuvi Land. Try again.';
    return;
  }
  const wasEdit = ci.edit;
  S.ci = null;
  if (wasEdit) { closePanel(); toast('Home updated.'); return; }
  keyMoment(base.name, base.invite);
}
function keyMoment(name, slug) {
  const inv = slug && S.invites[slug], letter = inv && (inv.lock || inv.plain || inv.sealed);
  panel(`<div class="keyw">${keySVG()}</div><h2>Welcome home, ${esc(name)}</h2><p>Your lights are on. Everyone in Yuvi Land can see your house now.${letter ? ` There’s a letter from ${esc(inv.from || host())} waiting inside.` : inv?.door ? ` ${esc(inv.from || host())} is still writing your letter. It will appear inside.` : ''}</p><div class="pf c"><button class="b" type="button" id="kGo">Open the door</button></div>`, 'keyp');
  $('#kGo').onclick = () => { closePanel(); goHome(S.me.id); };
  chime();
  const sp = spotOf(S.me.id) ?? (inv && inv.spot >= 0 ? inv.spot : undefined);
  const p = w3() && sp !== undefined ? null : { x: 0.5, y: 0.22, h: 42 };
  if (p) launch(p.x, p.y, p.h, null, 0.3); else W.api.flare(sp, null);
  if (room) room.emit('boom', p || { x: +((sp + 0.5) / 24).toFixed(4), y: 0.4, h: 42 }).catch(() => {});
}

/* ---------- dreams, postcards, letters, capsule ---------- */
function openPin() {
  if (!myHome()) { openCheckin(false); return; }
  let cat = 'travel';
  panel(`<h2>Pin a dream</h2><p>Write it like a promise, or like it already happened. Both work.</p><label for="pinT">Your dream for 2027</label><textarea id="pinT" rows="3" maxlength="140" placeholder="Run my first 10K"></textarea><p class="lbl">Need a nudge?</p><div class="seg">${STARTERS.map(([t], i) => `<button type="button" class="chip" data-st="${i}">${esc(t)}</button>`).join('')}</div><p class="lbl">What kind of dream?</p>${chips('pc', cat, CATS)}<p class="msg" id="pinMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b" type="button" id="pinGo">Pin it</button></div>`);
  const P = $('#panel'), ta = $('#pinT');
  const setCat = c => { cat = c; for (const x of P.querySelectorAll('[data-k="pc"]')) { const on = x.dataset.v === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); } };
  P.onclick = e => {
    const s = e.target.closest('[data-st]');
    if (s) { const st = STARTERS[+s.dataset.st]; ta.value = st[0]; setCat(st[1]); ta.focus(); return; }
    const k = e.target.closest('[data-k="pc"]');
    if (k) setCat(k.dataset.v);
  };
  $('#pinGo').onclick = () => {
    const t = clip(ta.value, 140), b = $('#pinGo');
    if (!t) { $('#pinMsg').textContent = 'Write your dream first.'; shake(ta); return; }
    b.disabled = true;
    patchMine({ pins: { [rid()]: { t, c: cat, at: Date.now() } } }).then(() => { closePanel(); sparkleSnd(); toast('Pinned. Your neighbours can cheer it now.'); }).catch(() => { b.disabled = false; });
  };
}
function openCard(to) {
  const h = S.homes[to];
  if (!h) return;
  if (!canMove()) { toast(`To leave postcards, ask ${host()} to invite you by email.`); return; }
  if (!myHome()) { toast('Check in first to send postcards.', { act: 'Check in', fn: () => openCheckin(false) }); return; }
  if (!canSeal) { toast('This browser can’t seal postcards. Try another one.'); return; }
  if (!h.pk) { toast(`${h.name}’s postbox isn’t set up yet. It opens the next time they visit Yuvi Land.`); return; }
  let st = STAMPS[hash(to) % STAMPS.length];
  panel(`<h2>A postcard for ${esc(h.name)}</h2><p>It’s anonymous: your name isn’t on it, and only ${esc(h.name)} can read it. Sign it if you want them to know it’s you.</p><p class="lbl">Pick a stamp</p><div class="seg stamps">${STAMPS.map(s => `<button type="button" class="stp${s === st ? ' on' : ''}" data-s="${s}" aria-label="${s} stamp" aria-pressed="${s === st}">${stampSVG(s)}</button>`).join('')}</div><label for="pcT">Your message</label><textarea id="pcT" rows="5" maxlength="400" placeholder="Proud of you. 2027 is going to be loud."></textarea><p class="note">If only the two of you are online when it arrives, ${esc(h.name)} may guess who sent it.</p><p class="msg" id="pcMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Cancel</button><button class="b rose" type="button" id="pcGo">Send postcard</button></div>`);
  const P = $('#panel');
  P.onclick = e => { const s = e.target.closest('[data-s]'); if (!s) return; st = s.dataset.s; for (const x of P.querySelectorAll('[data-s]')) { const on = x === s; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); } };
  $('#pcGo').onclick = async () => {
    const t = clipML($('#pcT').value, 400), msg = $('#pcMsg'), b = $('#pcGo');
    if (!t) { msg.textContent = 'Write a few words first.'; shake($('#pcT')); return; }
    if (Date.now() - S.cards.lastSend < 8000) { msg.textContent = 'One moment. Your last postcard is still on its way.'; return; }
    const pk = S.homes[to]?.pk;
    if (!pk) { msg.textContent = `${h.name}’s postbox isn’t set up yet.`; return; }
    b.disabled = true; b.textContent = 'Sealing…';
    try {
      const card = await sealCard(pk, { t, s: st, at: Date.now() });
      await save(() => db.doc('cards/' + randId()).set(card));
      S.cards.lastSend = Date.now();
      closePanel(); chime(); toast(`Postcard on its way. Only ${h.name} can read it.`);
    } catch { b.disabled = false; b.textContent = 'Send postcard'; }
  };
}
function removeCard(b) {
  const cid = b.dataset.c;
  if (!cid || !S.cards.mine[cid]) return;
  if (b.dataset.sure !== '1') {
    b.dataset.sure = '1'; b.textContent = 'Sure?';
    setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Remove'; } }, 3000);
    return;
  }
  b.disabled = true;
  save(() => db.doc('cards/' + cid).delete()).then(() => toast('Postcard removed.')).catch(() => { b.disabled = false; });
}
async function openLetter(slug) {
  const inv = S.invites[slug];
  if (!inv) return;
  const from = inv.from || host();
  if (!inv.lock) { if (inv.plain) showLetter(inv.plain, from, slug); return; }
  const saved = ls.get('ll27-a-' + slug);
  if (saved) { try { showLetter(await unseal(inv.lock, saved), from, slug); return; } catch { /* answer changed */ } }
  riddle(inv.lock, `${esc(from)} sealed this letter`, t => showLetter(t, from, slug), a => ls.set('ll27-a-' + slug, a), from);
}
function riddle(lock, titleHTML, onOpen, remember, from) {
  if (!canSeal) { toast('This browser can’t break seals. Try another one.'); return; }
  let tries = 0;
  const ask = lock.kind === 'key'
    ? `<p>It opens with your door key, the one in ${esc(from || host())}’s message.</p><label for="rA">Door key</label>`
    : `<p>To break the seal, answer this:</p><p class="q">${esc(lock.q || 'What’s the secret word?')}</p><label for="rA">Your answer</label>`;
  panel(`<div class="envBig">${envelopeSVG(false)}</div><h2>${titleHTML}</h2>${ask}<input id="rA" type="text" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="note">Capitals, spaces and punctuation don’t matter.</p><p class="msg" id="rMsg" role="status"></p><div class="pf">${lock.hint ? '<button class="b ghost" type="button" id="rHint">Show a hint</button>' : '<span></span>'}<button class="b" type="button" id="rGo">Break the seal</button></div>`);
  const go = async () => {
    const a = $('#rA').value, msg = $('#rMsg'), b = $('#rGo');
    if (!norm(a)) { msg.textContent = 'Type an answer first.'; return; }
    b.disabled = true; b.textContent = 'Checking…';
    try { const t = await unseal(lock, a); if (remember) remember(a); onOpen(t); }
    catch {
      tries++;
      b.disabled = false; b.textContent = 'Break the seal';
      msg.textContent = tries >= 2 && lock.hint ? `Not quite. Hint: ${lock.hint}` : 'Not quite. Try again.';
      if (tries >= 2 && $('#rHint')) $('#rHint').hidden = true;
      shake($('#rA'));
    }
  };
  $('#rGo').onclick = go;
  $('#rA').onkeydown = e => { if (e.key === 'Enter') go(); };
  const hb = $('#rHint');
  if (hb) hb.onclick = () => { $('#rMsg').textContent = `Hint: ${lock.hint}`; hb.hidden = true; $('#rA').focus(); };
}
function showLetter(text, from, slug) {
  panel(`<article class="letterPaper"><div class="lt" id="ltT"></div><p class="sig">${esc(from)}</p></article><div class="pf c"><button class="b" type="button" data-x>Close</button></div>`, 'letp');
  $('#ltT').textContent = text;
  chime();
  const h = myHome();
  if (h && slug && h.invite === slug && !h.opened) patchMine({ opened: Date.now() }).catch(() => {});
}
function openCapsule() {
  if (!S.me.id || !db) return;
  panel(`<h2>Dear future me</h2><p>This stays sealed until 31 December 2027, and only you can read it.</p><label for="capT">Your note</label><textarea id="capT" rows="8" maxlength="4000" placeholder="By the time you read this…"></textarea><p class="msg" id="capMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" data-x>Not yet</button><button class="b" type="button" id="capGo">Seal it</button></div>`);
  $('#capGo').onclick = () => {
    const t = clipML($('#capT').value, 4000), b = $('#capGo');
    if (!t) { $('#capMsg').textContent = 'Write something for future you first.'; return; }
    b.disabled = true;
    save(() => db.doc('data/users/' + S.me.id + '/capsule').set({ t, at: Date.now() })).then(() => { closePanel(); chime(); toast('Sealed. See you on 31 December 2027.'); }).catch(() => { b.disabled = false; });
  };
}

/* ---------- host studio ---------- */
const draftPath = slug => `data/users/${S.me.id}/lists/letters/${slug}`;
function slugFor(name) {
  const base = name.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase().replace(/^-+|-+$/g, '').slice(0, 20) || 'friend';
  return base + '-' + Math.random().toString(36).slice(2, 6);
}
function openStudio(tab) {
  if (!S.me.owner || !db) return;
  tab = tab === 'lane' ? 'lane' : 'friends';
  if (tab === 'friends' && !S.keysOK) loadKeys().then(() => { if (!$('#ov').hidden && $('#stNew')) openStudio('friends'); });
  const tabs = `<div class="tabs">${[['friends', 'Friends'], ['lane', 'Settings']].map(([v, n]) => `<button type="button" class="chip${tab === v ? ' on' : ''}" data-tab="${v}" aria-pressed="${tab === v}">${n}</button>`).join('')}</div>`;
  let body;
  if (tab === 'lane') {
    const m = S.meta;
    body = `<label for="lsHost">Your name (it signs your letters)</label><input id="lsHost" type="text" maxlength="30" value="${esc(m.host || S.me.name.split(' ')[0] || '')}"><label for="lsNote">Welcome note under the countdown</label><textarea id="lsNote" rows="2" maxlength="160" placeholder="Our little town for 2027…">${esc(m.note || '')}</textarea><label for="lsLink">Link to this page</label><input id="lsLink" type="url" inputmode="url" maxlength="300" placeholder="${WEB ? esc(location.origin + location.pathname) : 'https://claude.ai/…'}" value="${esc(m.link || (WEB ? location.origin + location.pathname : ''))}"><p class="note">${WEB ? 'It goes into each friend’s invite text.' : 'Copy it from Share. It goes into each friend’s invite text.'}</p><label for="lsPl">Shared playlist (optional)</label><input id="lsPl" type="url" inputmode="url" maxlength="300" placeholder="https://www.youtube.com/playlist?list=…" value="${esc(m.pl || '')}"><p class="note">A YouTube or Spotify playlist link. It plays inside Yuvi Land for everyone, from the Music button.</p><p class="msg" id="lsMsg" role="status"></p><button class="b" type="button" id="lsSave">Save settings</button>${WEB ? '<h3>Getting friends in</h3><ol class="how"><li>Wrap a home for each friend in the Friends tab. Wrapping it also makes their login.</li><li>Copy their invite (it has the link and their door key) and send it to them privately, not in a group chat.</li><li>They open the link and type their name and door key. No accounts or apps needed.</li></ol><button class="linkb" type="button" id="lsOut">Sign out of Yuvi Land</button>' : '<h3>Getting friends in</h3><ol class="how"><li>Everyone needs to be signed in to claude.ai.</li><li>From Share, invite each friend by email. Friends from outside your organization need the Editor role to move in; people inside it need Contributor or above. View-only friends can look around but can’t save.</li><li>Wrap a home for each friend in the Friends tab, then copy their invite text (it has their door key) and send it to them privately.</li></ol>'}`;
  } else {
    /* friends who haven't checked in yet come first, so the host can send them a fresh invite */
    const cl = claimed(), wrapped = s => !(cl[s] && S.homes[cl[s]]), list = Object.entries(S.invites).sort((a, b) => wrapped(b[0]) - wrapped(a[0]) || a[1].name.localeCompare(b[1].name)), waiting = list.filter(([s]) => wrapped(s)).length;
    body = `<p>Wrap a home for each friend: a few of their favourite things, a line for their sign, and a sealed letter. They unwrap it by checking in with their name and their door key.</p>${S.meta.host ? '' : '<p class="note">Add your name in Settings so your letters are signed.</p>'}<button class="b" type="button" id="stNew">Wrap a home for a friend</button>${list.length ? `<p class="note" id="stWait">${waiting === 1 ? `1 of ${list.length} friends hasn’t checked in yet, so they’re at the top. Copy them a fresh invite and send it to them privately.` : waiting ? `${waiting} of ${list.length} friends haven’t checked in yet, so they’re at the top. Copy each of them a fresh invite and send it to them privately.` : 'Every friend has checked in.'}</p>` : ''}${list.length ? `<ul class="invs">${list.map(([s, v]) => { const h = cl[s] && S.homes[cl[s]]; const st = (!h ? 'Hasn’t checked in yet' : h.opened ? 'Moved in and opened your letter' : 'Moved in, letter still sealed') + (v.lock || v.plain ? '' : ' · no letter yet'); return `<li><div class="ivn"><b>${esc(v.name)}</b><span>${esc(st)}</span>${S.keys[s] ? `<span class="kk">Door key: <b>${esc(S.keys[s])}</b></span>` : ''}</div><div class="iva"><button class="b ghost sm" type="button" data-ed="${esc(s)}">Edit</button><button class="b ghost sm" type="button" data-cp="${esc(s)}">${S.copied.has(s) ? 'Copied ✓' : 'Copy invite'}</button><button class="b ghost sm" type="button" data-del="${esc(s)}">Delete</button></div></li>`; }).join('')}</ul>` : '<p class="note">No homes wrapped yet.</p>'}`;
  }
  panel(`<h2>Host studio</h2>${tabs}${body}`, 'studio');
  const P = $('#panel');
  P.onclick = e => {
    const t = e.target.closest('[data-tab]'); if (t) { openStudio(t.dataset.tab); return; }
    const ed = e.target.closest('[data-ed]'); if (ed) { openInviteEditor(ed.dataset.ed); return; }
    const cp = e.target.closest('[data-cp]'); if (cp) { copyInvite(cp.dataset.cp); return; }
    const del = e.target.closest('[data-del]'); if (del) deleteInvite(del);
  };
  const nw = $('#stNew'); if (nw) nw.onclick = () => openInviteEditor(null);
  const so = $('#lsOut'); if (so) so.onclick = () => window.claude.signOut();
  const sv = $('#lsSave');
  if (sv) sv.onclick = () => {
    const link = $('#lsLink').value.trim(), pl = $('#lsPl').value.trim(), msg = $('#lsMsg');
    if (link && !/^https:\/\/\S+$/.test(link)) { msg.textContent = 'The link should start with https://'; return; }
    if (pl && !parseMusic(pl)) { msg.textContent = 'Paste a YouTube or Spotify playlist link, or leave it empty.'; return; }
    sv.disabled = true;
    save(() => db.doc('lane/meta').set({ host: clip($('#lsHost').value, 30), note: clip($('#lsNote').value, 160), link: link.slice(0, 300), pl: pl.slice(0, 300) }))
      .then(() => { toast('Settings saved.'); sv.disabled = false; }).catch(() => { sv.disabled = false; });
  };
}
async function openInviteEditor(slug) {
  const inv = slug ? S.invites[slug] : null;
  let draft = null;
  if (slug && S.me.id) { try { const s = await db.doc(draftPath(slug)).get(); if (s.exists) draft = s.data(); } catch { /* no draft */ } }
  const d = { letter: clipML(draft?.letter, 6000), q: clip(draft?.q ?? inv?.lock?.q, 140), a: clip(draft?.a, 60), hint: clip(draft?.hint ?? inv?.lock?.hint, 100) };
  if (inv && !d.letter && inv.plain) d.letter = inv.plain;
  const oldKey = clip(draft?.key, 40), key = oldKey || genKey(new Set(Object.values(S.keys).map(norm)));
  const mode = draft?.kind === 'q' || (!draft && inv?.lock && inv.lock.kind !== 'key') ? 'q' : 'key';
  let av = inv?.av || '';
  panel(`<h2>${inv ? esc(inv.name) + '’s home' : 'Wrap a home for a friend'}</h2><label for="ivN">Friend’s name</label><input id="ivN" type="text" maxlength="30" placeholder="First name" value="${esc(inv?.name || '')}"><p class="note">They claim the home by checking in with this name.</p><p class="lbl">Their character</p>${chips('ivAv', av, [['', 'Let them pick'], ...AVS])}<p class="note">They can change it when they check in.</p><label for="ivTag">A line for their sign (everyone sees it)</label><input id="ivTag" type="text" maxlength="80" placeholder="Future CEO, current snack thief" value="${esc(inv?.tag || '')}"><fieldset class="fs"><legend>Your guesses of their favourite things</legend><p class="note">They can fix these when they move in.</p>${FAVS.map(([k, l, ph]) => `<label for="iv_${k}">${esc(l)}</label><input id="iv_${k}" type="text" maxlength="60" placeholder="${esc(ph)}" value="${esc(inv?.favs[k] || '')}">`).join('')}</fieldset><label for="ivL">Your letter</label><textarea id="ivL" rows="9" maxlength="6000" placeholder="Write your letter here…">${esc(d.letter)}</textarea>${inv?.lock && !d.letter ? '<p class="note">Your letter is sealed. Leave this empty to keep it as it is, or write it again to replace it.</p>' : ''}${canSeal ? '' : '<p class="msg">This browser can’t seal letters. Open Host studio in another browser to write one.</p>'}<fieldset class="fs"><legend>How it’s sealed</legend><p class="note">Every letter is sealed. Only the person with the key or the answer can open it, and that includes you.</p><label class="chk"><input type="radio" name="ivS" value="key"${mode === 'key' ? ' checked' : ''}${canSeal ? '' : ' disabled'}> With their door key (safest)</label><label class="chk"><input type="radio" name="ivS" value="q"${mode === 'q' ? ' checked' : ''}${canSeal ? '' : ' disabled'}> With a question only they can answer</label></fieldset><p class="note">${esc(inv?.name || 'Their')}${inv ? '’s' : ''} door key is <b>${esc(key)}</b>. It unwraps the home and goes into the invite text you copy. Send it to them privately, not in a group chat.${oldKey || !inv?.door ? '' : ' It’s new, so send them the invite again.'}</p><div id="ivLF"><label for="ivQ">Question</label><input id="ivQ" type="text" maxlength="140" placeholder="What did we eat at 3 a.m. after the fest?" value="${esc(d.q)}"><label for="ivA">Answer</label><input id="ivA" type="text" maxlength="60" autocomplete="off" placeholder="Maggi" value="${esc(d.a)}"><p class="note">Capitals, spaces and punctuation don’t matter. A short answer is easy to guess, so pick something only they would know.</p><label for="ivH">Hint (optional)</label><input id="ivH" type="text" maxlength="100" placeholder="Two minutes, allegedly" value="${esc(d.hint)}"></div><p class="msg" id="ivMsg" role="status"></p><div class="pf"><button class="b ghost" type="button" id="ivBack">Back</button><button class="b" type="button" id="ivSave">Save and wrap</button></div>`, 'studio');
  const P = $('#panel'), lf = $('#ivLF'), modeNow = () => P.querySelector('input[name=ivS]:checked')?.value || 'key';
  const sync = () => { lf.hidden = modeNow() !== 'q'; };
  for (const r of P.querySelectorAll('input[name=ivS]')) r.onchange = sync;
  sync();
  P.onclick = e => {
    const c = e.target.closest('[data-k="ivAv"]');
    if (!c) return;
    av = c.dataset.v;
    for (const x of P.querySelectorAll('[data-k="ivAv"]')) { const on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }
  };
  $('#ivBack').onclick = () => openStudio('friends');
  $('#ivSave').onclick = async () => {
    const msg = $('#ivMsg'), b = $('#ivSave'), name = clip($('#ivN').value, 30);
    if (!name) { msg.textContent = 'Add your friend’s name.'; shake($('#ivN')); return; }
    const letter = clipML($('#ivL').value, 6000), m = modeNow(), q = clip($('#ivQ').value, 140), a = clip($('#ivA').value, 60), hint = clip($('#ivH').value, 100);
    if (letter && !canSeal) { msg.textContent = 'This browser can’t seal letters, so the letter wasn’t saved.'; return; }
    if (letter && m === 'q' && (!q || !norm(a))) { msg.textContent = 'A sealed letter needs a question and an answer.'; return; }
    b.disabled = true; b.textContent = 'Wrapping…';
    const id = slug || slugFor(name);
    const doc = { name, tag: clip($('#ivTag').value, 80), favs: cleanFavs(Object.fromEntries(FAVS.map(([k]) => [k, $('#iv_' + k).value]))), from: S.meta.host || inv?.from || clip(S.me.name.split(' ')[0], 30), look: inv?.look || randomLook(), av: pick(av, AVK, ''), spot: inv && inv.spot >= 0 ? inv.spot : freeSpot(), at: inv?.at || Date.now(), upd: Date.now() };
    try {
      doc.door = canSeal ? (oldKey && inv?.door ? inv.door : await seal(DOOR_TOKEN, key)) : null;
      if (letter) doc.lock = m === 'q' ? { kind: 'q', q, hint, ...(await seal(letter, a)) } : { kind: 'key', q: '', hint: '', ...(await seal(letter, key)) };
      else if (inv?.lock) doc.lock = inv.lock;
      if (!doc.door) delete doc.door;
      await save(() => db.doc('invites/' + id).set(doc));
      if (S.me.id) await save(() => db.doc(draftPath(id)).set({ letter, q, a, hint, lock: true, kind: m, key, at: Date.now() })).then(() => { S.keys[id] = key; }).catch(() => {});
      if (WEB && window.claude.makeLogin) {
        b.textContent = 'Making their login…';
        try { await window.claude.makeLogin(id, name, key); }
        catch { toast(`${name}’s home is wrapped, but their login didn’t save. Open it and save again.`); openStudio('friends'); return; }
      }
      toast(`${name}’s home is wrapped.`);
      openStudio('friends');
    } catch { b.disabled = false; b.textContent = 'Save and wrap'; }
  };
}
async function loadKeys() {
  if (!db || !S.me.id) return;
  try {
    const snap = await db.collection(`data/users/${S.me.id}/lists/letters`).get();
    const k = {};
    for (const d of snap.docs) if (d.exists) { const v = d.data(); if (v && typeof v.key === 'string') k[d.id] = clip(v.key, 40); }
    S.keys = k;
  } catch { /* keys stay unknown */ }
  S.keysOK = true;
}
function freeSpot() {
  const used = new Set(layout().map(it => it.spot)), n = Math.max(24, used.size + 3), free = [];
  for (let i = 0; i < n; i++) if (!used.has(i)) free.push(i);
  return free.length ? free[rnd(free.length)] : n;
}
function inviteText(inv, key, link) {
  const letter = inv.lock || inv.plain;
  if (WEB) return [`Hey ${inv.name}!`, `I built Yuvi Land, a little 3D town for our 2027. Your home is ready${letter ? ', and there’s a letter from me inside' : ''}.`, 'You’ll see everyone who’s there live, so we can walk around together, wave hi, dance and chat. Look up for the unicorn and the wizards flying over the town.', '', '1. Open the link below.', `2. Type your name: ${inv.name}`, ...(key ? [`3. Type your door key: ${key}`] : []), '', 'Keep the key to yourself. It opens your home and your letter.', ...(link ? ['', link] : [])].join('\n');
  return [`Hey ${inv.name}!`, `I built Yuvi Land, a little 3D town for our 2027. Your home is ready${letter ? ', and there’s a letter from me inside' : ''}.`, '', '1. Open the link and sign in to claude.ai.', `2. Check in as “${inv.name}”.`, ...(key ? [`3. Your door key: ${key}`] : []), ...(link ? ['', link] : [])].join('\n');
}
async function copyInvite(slug) {
  const inv = S.invites[slug];
  if (!inv) return;
  let key = S.keys[slug];
  if (!key && S.me.id) { try { const s = await db.doc(draftPath(slug)).get(); if (s.exists) key = clip(s.data().key, 40); } catch { /* no draft */ } }
  const link = S.meta.link || (WEB ? location.origin + location.pathname : '');
  const text = inviteText(inv, key, link);
  const mark = () => { S.copied.add(slug); const b = document.querySelector(`[data-cp="${CSS.escape(slug)}"]`); if (b) b.textContent = 'Copied ✓'; };
  const done = () => { mark(); toast(link ? `Invite copied. Send it to ${inv.name}.` : 'Invite copied. Add the page link in Settings to include it next time.'); };
  const manual = () => { mark(); showCopy(text); };
  try { navigator.clipboard.writeText(text).then(done, manual); } catch { manual(); }
}
function showCopy(text) {
  panel('<h2>Copy this invite</h2><textarea id="cpT" rows="11" readonly></textarea><div class="pf"><button class="b ghost" type="button" id="cpBack">Back</button><span></span></div>', 'studio');
  const t = $('#cpT'); t.value = text; t.focus(); t.select();
  $('#cpBack').onclick = () => openStudio('friends');
}
function deleteInvite(b) {
  const slug = b.dataset.del;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = claimed()[slug] ? 'Sure? Their letter goes too' : 'Sure?'; return; }
  b.disabled = true;
  save(() => db.doc('invites/' + slug).delete()).then(() => {
    if (S.me.id) save(() => db.doc(draftPath(slug)).delete()).catch(() => {});
    if (WEB && window.claude.dropLogin) window.claude.dropLogin(slug).catch(() => {});
    delete S.keys[slug];
    toast('Deleted.'); openStudio('friends');
  }).catch(() => { b.disabled = false; });
}

/* ---------- town chat: one document per person, everyone reads, each writes their own, the host can tidy ---------- */
function chatList() {
  const out = [];
  for (const [uid, d] of Object.entries(S.chat.docs)) for (const [mid, m] of Object.entries(d.m)) out.push({ uid, mid, k: uid + '~' + mid, t: m.t, at: m.at, n: S.homes[uid]?.name || d.n || 'Someone' });
  return out.sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : 1)).slice(-150);
}
function chatUnread() { const me = S.me.id; return chatList().filter(m => m.uid !== me && m.at > S.chat.read).length; }
function chatTick() {
  const C = S.chat, me = S.me.id, list = chatList(), fresh = [];
  for (const m of list) if (!C.seen.has(m.k)) {
    C.seen.add(m.k);
    if (C.ready && w3()) W.api.say(m.uid === me ? null : m.uid, m.t);
    if (m.uid !== me) fresh.push(m);
  }
  if (!C.ready) { if (C.got) C.ready = true; }
  else if (fresh.length && !C.open && Date.now() - C.lastToast > 15000) {
    C.lastToast = Date.now();
    const m = fresh[fresh.length - 1];
    toast(`${m.n}: ${short(m.t, 60)}`, { act: 'Reply', fn: () => openChat(true) });
    blip(990, 0.12, 0.05);
  }
  if (C.open) { C.read = Math.max(C.read, ...list.map(m => m.at), 0); ls.set('yl-chat-read', String(C.read)); }
  renderChat();
}
function chatWhen(at) {
  const s = (Date.now() - at) / 1000;
  return s < 50 ? 'now' : s < 3600 ? `${Math.round(s / 60)}m` : s < 86400 ? `${Math.round(s / 3600)}h` : new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
function renderChat() {
  const n = S.chat.open ? 0 : chatUnread(), badge = $('#chatN');
  badge.hidden = !n; badge.textContent = n > 9 ? '9+' : String(n);
  $('#chatBtn').setAttribute('aria-label', n ? `Chat, ${n} new` : 'Chat');
  if (!S.chat.open) return;
  const f = $('#chatF'), can = canMove(), ro = $('#chatRo');
  f.hidden = !can; ro.hidden = can;
  ro.textContent = S.noDb ? 'Open Yuvi Land from your invite to chat.' : S.ro ? `To chat, ask ${host()} to invite you by email.` : 'Getting the chat ready…';
  const el = $('#chatL'), me = S.me.id, list = chatList();
  let html;
  if (S.chat.err) html = '<p class="chq">The chat can’t be reached right now.</p>';
  else if (!S.chat.got && !list.length) html = `<p class="chq">${S.noDb ? (WEB ? 'The chat can’t reach its server right now.' : 'The chat works when Yuvi Land is opened from your invite, signed in to claude.ai.') : 'Tuning in…'}</p>`;
  else if (!list.length) html = '<p class="chq">No messages yet. Say hi to the town.</p>';
  else html = list.map((m, i) => {
    const prev = list[i - 1], cont = prev && prev.uid === m.uid && m.at - prev.at < 180000, mine = m.uid === me;
    const rm = mine || S.me.owner ? `<button class="cmx" type="button" data-rm="${esc(m.k)}" aria-label="Remove this message">×</button>` : '';
    return `<div class="cm${mine ? ' me' : ''}${cont ? ' cont' : ''}">${cont ? '' : `<p class="cmh"><b style="--c:${esc(S.homes[m.uid]?.wall || '#b3cbcb')}">${esc(mine ? 'You' : m.n)}</b><time>${esc(chatWhen(m.at))}</time></p>`}<p class="cmt">${esc(m.t)}${rm}</p></div>`;
  }).join('');
  if (el.dataset.h === html) return;
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  el.innerHTML = html; el.dataset.h = html;
  if (atEnd || !el.dataset.once) { el.scrollTop = el.scrollHeight; el.dataset.once = '1'; }
}
function openChat(focus) {
  S.chat.open = true;
  $('#chat').hidden = false;
  document.body.classList.add('chatting');
  $('#chatBtn').setAttribute('aria-expanded', 'true');
  delete $('#chatL').dataset.h; delete $('#chatL').dataset.once;
  chatTick();
  if (focus !== false && canMove()) requestAnimationFrame(() => $('#chatIn').focus({ preventScroll: true }));
}
function closeChat() {
  S.chat.open = false;
  $('#chat').hidden = true;
  document.body.classList.remove('chatting');
  $('#chatBtn').setAttribute('aria-expanded', 'false');
  renderChat();
  if (document.activeElement === document.body || $('#chat').contains(document.activeElement)) $('#chatBtn').focus({ preventScroll: true });
}
async function sendChat(e) {
  e.preventDefault();
  const inp = $('#chatIn'), msg = $('#chatMsg'), t = clip(inp.value, CHAT_MAX), C = S.chat, now = Date.now();
  if (!t) return;
  if (!canMove()) { msg.textContent = `To chat, ask ${host()} to invite you by email.`; return; }
  C.sends = C.sends.filter(x => now - x < 20000);
  if (C.sends.length >= 8 || now - (C.sends[C.sends.length - 1] || 0) < 1200) { msg.textContent = 'Easy there. Give it a second.'; return; }
  C.sends.push(now);
  msg.textContent = '';
  inp.value = '';
  const ref = db.doc('chat/' + S.me.id), mid = now.toString(36) + rnd(1296).toString(36), mine = C.docs[S.me.id], name = myName() || 'Someone';
  try {
    if (mine && mine.raw > CHAT_KEEP * 2) {
      const keep = Object.entries(mine.m).sort((a, b) => b[1].at - a[1].at).slice(0, CHAT_KEEP - 1);
      await save(() => ref.set({ n: name, m: { ...Object.fromEntries(keep), [mid]: { t, at: now } } }), true);
    } else if (mine) {
      const old = Object.entries(mine.m).sort((a, b) => a[1].at - b[1].at), cut = old.length >= CHAT_KEEP ? old.slice(0, old.length - CHAT_KEEP + 1) : [];
      await save(() => ref.update({ n: name, m: { [mid]: { t, at: now }, ...Object.fromEntries(cut.map(([k]) => [k, null])) } }), true);
    } else if (C.got) await save(() => ref.set({ n: name, m: { [mid]: { t, at: now } } }), true);
    else throw new Error('not ready');
  } catch (err) {
    if (!inp.value) inp.value = t;
    msg.textContent = err && err.code === 'invalid_argument' && S.canWrite !== true && !S.me.owner ? `To chat, ask ${host()} to invite you by email.` : 'That didn’t send. Try again.';
  }
}
function removeChat(b) {
  const k = b.dataset.rm, cut = k.indexOf('~'), uid = k.slice(0, cut), mid = k.slice(cut + 1);
  if (!(uid === S.me.id || S.me.owner) || !S.chat.docs[uid]?.m[mid]) return;
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Remove?'; b.classList.add('sure'); setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '×'; b.classList.remove('sure'); } }, 3000); return; }
  b.disabled = true;
  save(() => db.doc('chat/' + uid).update({ m: { [mid]: null } })).catch(() => { b.disabled = false; });
}

/* ---------- music: everyone's songs on one board, playing right here in the town ----------
   YouTube plays the whole song for everyone. Spotify plays the whole song only for people logged in to Spotify in this
   browser (Spotify's rule); everyone else hears a 30-second preview. Apple Music plays previews. Nothing opens another app. */
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
const MP = { q: [], i: -1, n: 0, yt: null, sp: null, ytP: null, spP: null, spApi: null, endT: 0 };
function songList() {
  const out = [];
  for (const [uid, d] of Object.entries(S.songs)) for (const [sid, s] of Object.entries(d.s)) out.push({ uid, sid, ...s, n: S.homes[uid]?.name || d.n || 'Someone' });
  return out.sort((a, b) => b.at - a.at);
}
const playable = () => songList().filter(s => parseMusic(s.u));
function srcName(u) { const m = parseMusic(u); return !m ? '' : m.k === 'sp' ? 'Spotify' : m.k === 'am' ? 'Apple Music' : 'YouTube'; }
function songsHTML() {
  const list = songList(), me = S.me.id, cur = !$('#player').hidden && MP.q[MP.i];
  if (!list.length) return `<p class="note">${S.songsGot || S.noDb ? 'No songs yet. Add the one you want playing at midnight.' : 'Loading the songs…'}</p>`;
  return `<ul class="songs">${list.map(s => {
    const k = s.uid + '~' + s.sid, can = !!parseMusic(s.u), on = cur && cur.uid === s.uid && cur.sid === s.sid;
    const play = can ? `<button class="sgp${on ? ' on' : ''}" type="button" data-sp="${esc(k)}" aria-label="${on ? 'Playing' : 'Play'} ${esc(s.t)}">${PLAY_SVG}</button>` : `<span class="sgp off" title="No link to play yet">${PLAY_SVG}</span>`;
    const sub = [s.a, `added by ${s.uid === me ? 'you' : s.n}`, can ? srcName(s.u) : 'no link yet'].filter(Boolean).join(' · ');
    return `<li${on ? ' class="on"' : ''}>${play}<div class="sgn"><b>${esc(s.t)}</b><span>${esc(sub)}</span></div>${s.uid === me || S.me.owner ? `<div class="iva"><button class="b ghost sm" type="button" data-srm="${esc(k)}">Remove</button></div>` : ''}</li>`;
  }).join('')}</ul>`;
}
function renderSongs() {
  const el = $('#muList');
  if (el) { const h = songsHTML(); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }
  const all = $('#muAll'), n = playable().length;
  if (all) { all.hidden = !n; all.lastChild.textContent = `Play all ${n}`; }
}
function openMusic() {
  const pl = S.meta.pl, can = canMove();
  panel(`<h2>Our 2027 playlist</h2><p>Everyone’s songs, playing right here in Yuvi Land. Keep walking around while they play.</p><div class="mubar"><button class="b" type="button" id="muAll" hidden>${PLAY_SVG}<span>Play all</span></button>${pl ? `<button class="b spb" type="button" id="muPl">${PLAY_SVG}<span>Our shared playlist</span></button>` : ''}</div><div id="muList"></div>${can ? `<h3>Add a song</h3><label for="muT">Song</label><input id="muT" type="text" maxlength="80" placeholder="Golden Hour"><label for="muA">Artist (optional)</label><input id="muA" type="text" maxlength="60" placeholder="JVKE"><label for="muU">YouTube or Spotify link</label><input id="muU" type="url" inputmode="url" maxlength="300" placeholder="https://youtu.be/…"><p class="note">YouTube links play the whole song for everyone. Spotify plays the whole song only for people logged in to Spotify in their browser; everyone else hears 30 seconds. <a id="muFind" href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer">Find the song on YouTube</a>, tap Share, then Copy link.</p><p class="msg" id="muMsg" role="status"></p><button class="b" type="button" id="muGo">Add to the board</button>` : `<p class="note">${S.ro ? `To add songs, ask ${host()} for an invite.` : 'Check in to add your songs.'}</p>`}`);
  renderSongs();
  const P = $('#panel');
  P.onclick = e => {
    const p = e.target.closest('[data-sp]');
    if (p) { playKey(p.dataset.sp); return; }
    const r = e.target.closest('[data-srm]');
    if (!r) return;
    const k = r.dataset.srm, cut = k.indexOf('~'), uid = k.slice(0, cut), sid = k.slice(cut + 1);
    if (r.dataset.sure !== '1') { r.dataset.sure = '1'; r.textContent = 'Sure?'; return; }
    r.disabled = true;
    save(() => db.doc('songs/' + uid).update({ s: { [sid]: null } })).catch(() => { r.disabled = false; });
  };
  $('#muAll').onclick = () => { const l = playable(); if (l.length) playQueue(l, 0); };
  const pb = $('#muPl');
  if (pb) pb.onclick = () => playQueue([{ uid: '', sid: 'pl', t: 'Our shared playlist', a: '', n: host(), u: S.meta.pl }], 0);
  const find = $('#muFind'), tIn = $('#muT'), aIn = $('#muA');
  const sf = () => { if (find) find.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${tIn.value} ${aIn.value}`.trim() || 'new year songs'); };
  if (tIn) { tIn.oninput = sf; aIn.oninput = sf; }
  const go = $('#muGo');
  if (go) go.onclick = async () => {
    const t = clip(tIn.value, 80), a = clip(aIn.value, 60), u = $('#muU').value.trim(), msg = $('#muMsg');
    if (!t) { msg.textContent = 'Add the song’s name.'; shake(tIn); return; }
    if (!u) { msg.textContent = 'Paste a YouTube or Spotify link so it can play here.'; shake($('#muU')); return; }
    if (!parseMusic(u)) { msg.textContent = 'That link won’t play here. Paste a YouTube or Spotify link to the song.'; shake($('#muU')); return; }
    const mine = S.songs[S.me.id];
    if (!mine && !S.songsGot) { msg.textContent = 'Still loading the board. Try again in a second.'; return; }
    /* the same song again just gets the new link (handy for songs added before they could play) */
    const same = mine && Object.entries(mine.s).find(([, v]) => norm(v.t) === norm(t));
    if (!same && mine && Object.keys(mine.s).length >= SONGS_MAX) { msg.textContent = `You’ve added ${SONGS_MAX} songs. Remove one to add another.`; return; }
    go.disabled = true;
    const sid = same ? same[0] : rid(), song = { t, a: a || (same ? same[1].a : ''), u: u.slice(0, 300), at: same ? same[1].at : Date.now() }, ref = db.doc('songs/' + S.me.id), name = myName() || 'Someone';
    try {
      if (mine) await save(() => ref.update({ n: name, s: { [sid]: song } }));
      else await save(() => ref.set({ n: name, s: { [sid]: song } }));
      for (const el of [tIn, aIn, $('#muU')]) el.value = '';
      msg.textContent = '';
      toast(same ? 'Link added. It plays now.' : 'Added to the board.'); sparkleSnd();
    } catch { /* writeErr said why */ }
    go.disabled = false;
  };
}
function playKey(k) {
  const list = playable(), j = list.findIndex(s => s.uid + '~' + s.sid === k);
  if (j >= 0) playQueue(list, j);
}
function playQueue(q, i) { if (q.length) { MP.q = q; playAt(i); } }
function ytApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!MP.ytP) {
    MP.ytP = new Promise((res, rej) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { try { if (prev) prev(); } catch { /* not ours */ } res(window.YT); };
      loadScript('https://www.youtube.com/iframe_api').catch(e => { MP.ytP = null; rej(e); });
    });
  }
  return MP.ytP;
}
function spApi() {
  if (MP.spApi) return Promise.resolve(MP.spApi);
  if (!MP.spP) {
    MP.spP = new Promise((res, rej) => {
      window.onSpotifyIframeApiReady = api => { MP.spApi = api; res(api); };
      loadScript('https://open.spotify.com/embed/iframe-api/v1').catch(e => { MP.spP = null; rej(e); });
    });
  }
  return MP.spP;
}
function stopEmbeds() {
  clearTimeout(MP.endT); MP.endT = 0;
  try { if (MP.yt) MP.yt.destroy(); } catch { /* already gone */ }
  try { if (MP.sp) MP.sp.destroy(); } catch { /* already gone */ }
  MP.yt = MP.sp = null;
  $('#plV').replaceChildren();
}
async function playAt(i) {
  const q = MP.q, n = ++MP.n;
  MP.i = ((i % q.length) + q.length) % q.length;
  const s = q[MP.i], m = parseMusic(s.u);
  stopEmbeds();
  if (!m) return;
  const V = $('#plV');
  $('#player').hidden = false;
  document.body.classList.add('music');
  $('#plT').textContent = s.t;
  $('#plA').textContent = [s.a, s.n ? `added by ${s.uid === S.me.id ? 'you' : s.n}` : ''].filter(Boolean).join(' · ');
  $('#plPrev').hidden = $('#plNext').hidden = q.length < 2;
  $('#plN').textContent = m.k === 'sp' ? 'Logged in to Spotify in this browser? You get the whole song. If not, it’s a 30-second preview.' : '';
  $('#plN').className = 'plN' + (m.k === 'sp' ? ' info' : '');
  V.className = 'plV ' + m.k;
  const slot = document.createElement('div');
  V.append(slot);
  renderSongs();
  try {
    if (m.k === 'yt' || m.k === 'ytl') {
      const YT = await ytApi();
      if (n !== MP.n) return;
      MP.yt = new YT.Player(slot, {
        width: '100%', height: '100%', videoId: m.k === 'yt' ? m.id : undefined,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, ...(m.k === 'ytl' ? { listType: 'playlist', list: m.id } : {}) },
        events: {
          onReady: e => { try { e.target.playVideo(); } catch { /* the viewer taps play */ } },
          onStateChange: e => { if (e.data === 0 && m.k === 'yt' && n === MP.n) songEnded(); },
          onError: e => songFailed(n, e && e.data)
        }
      });
    } else if (m.k === 'sp') {
      const api = await spApi();
      if (n !== MP.n) return;
      api.createController(slot, { uri: m.uri, width: '100%', height: 152 }, ctl => {
        if (n !== MP.n) { try { ctl.destroy(); } catch { /* gone */ } return; }
        MP.sp = ctl;
        ctl.addListener('ready', () => { try { ctl.play(); } catch { /* the viewer taps play */ } });
        ctl.addListener('playback_update', e => {
          const d = e && e.data;
          if (n !== MP.n || !d || m.type !== 'track' || MP.endT) return;
          if (d.duration > 0 && !d.isPaused && d.position >= d.duration - 700) MP.endT = setTimeout(() => { MP.endT = 0; if (n === MP.n) songEnded(); }, 1200);
        });
      });
    } else {
      const f = document.createElement('iframe');
      f.title = 'Apple Music player';
      f.allow = 'autoplay *; encrypted-media *; clipboard-write';
      f.setAttribute('sandbox', 'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation');
      f.src = m.src;
      slot.replaceWith(f);
    }
  } catch { if (n === MP.n) { $('#plN').className = 'plN'; $('#plN').textContent = 'The player didn’t load. Check your connection and try again.'; } }
}
function songEnded() { if (MP.q.length > 1) playAt(MP.i + 1); }
function songFailed(n, code) {
  if (n !== MP.n) return;
  $('#plN').className = 'plN';
  $('#plN').textContent = code === 101 || code === 150 ? 'This video’s owner doesn’t let it play outside YouTube. Try another link for it.' : 'This one won’t play. Try another link for it.';
  if (MP.q.length > 1) MP.endT = setTimeout(() => { MP.endT = 0; if (n === MP.n) playAt(MP.i + 1); }, 3500);
}
function closePlayer() {
  MP.n++;
  stopEmbeds();
  $('#player').hidden = true;
  document.body.classList.remove('music');
  MP.q = []; MP.i = -1;
  renderSongs();
}

/* ---------- start ---------- */
function buildSky() {
  let s = '';
  for (let i = 0; i < 80; i++) {
    const z = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.4;
    s += `<i style="left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 92).toFixed(2)}%;width:${z}px;height:${z}px;animation-delay:${(Math.random() * 3).toFixed(2)}s"></i>`;
  }
  $('#stars').innerHTML = s;
}
function bindUI() {
  $('#cta').onclick = ctaClick;
  $('#cta2').onclick = cta2Click;
  $('#hFriends').onclick = openFriends;
  $('#hHome').onclick = hudHome;
  const hl = $('#hLook'); if (hl) hl.onclick = openLook;
  $('#hFire').onclick = () => { if (w3()) W.api.fireFront(); };
  $('#h2d').onclick = () => setMode(false);
  $('#hJump').onclick = () => { if (w3()) W.api.jump(); };
  $('#hDance').onclick = () => { if (w3()) toggleEmotes(); };
  const hf = $('#hFly'); if (hf) hf.onclick = () => { if (w3()) W.api.ride?.(); };
  /* on the unicorn, holding the Jump button (now Fly up) climbs */
  const hj = $('#hJump'); if (hj) { const up = on => () => { if (w3()) W.api.up?.(on); }; hj.addEventListener('pointerdown', up(true)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) hj.addEventListener(ev, up(false)); }
  $('#emo').onclick = e => { const b = e.target.closest('[data-emo]'); if (b) emote(b.dataset.emo, e.detail); };
  document.addEventListener('pointerdown', e => { if (!$('#emo').hidden && !e.target.closest('#emo, #hDance')) toggleEmotes(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#emo').hidden) { toggleEmotes(false); $('#hDance').focus(); } });
  $('#back').onclick = goLane;
  $('#houses').addEventListener('click', housesClick);
  $('#houses').addEventListener('keydown', e => { if (e.target === e.currentTarget && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); scrollHouses(e.key === 'ArrowRight' ? 1 : -1); } });
  $('#prevH').onclick = () => scrollHouses(-1);
  $('#nextH').onclick = () => scrollHouses(1);
  addEventListener('resize', () => { if (S.view === 'lane' && !w3()) navState(); });
  $('#home').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) homeAct(b.dataset.act, b); });
  $('#snd').onclick = toggleSound;
  $('#studioBtn').onclick = () => openStudio('friends');
  $('#chatBtn').onclick = () => { if (S.chat.open) closeChat(); else openChat(); };
  $('#chatX').onclick = closeChat;
  $('#chatF').addEventListener('submit', sendChat);
  $('#chatL').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) removeChat(b); });
  $('#musicBtn').onclick = openMusic;
  $('#plX').onclick = closePlayer;
  $('#plNext').onclick = () => { if (MP.q.length) playAt(MP.i + 1); };
  $('#plPrev').onclick = () => { if (MP.q.length) playAt(MP.i - 1); };
  $('#ov').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-x]')) closePanel(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#ov').hidden) closePanel();
    else if (S.chat.open && $('#chat').contains(document.activeElement)) closeChat();
  });
  const g = () => { S.gest = true; };
  addEventListener('pointerdown', g, { capture: true, once: true });
  addEventListener('keydown', g, { capture: true, once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
function start(saved) {
  saved = saved && typeof saved === 'object' ? saved : {};
  if (saved.ci && typeof saved.ci === 'object' && saved.ci.favs) S.ci = { ...saved.ci, favs: { ...saved.ci.favs } };
  if (saved.v === 'home' && typeof saved.h === 'string') S.pend = saved.h;
  if (saved.w && typeof saved.w === 'object') W.snap = saved.w;
  buildSky();
  $('#lights').innerHTML = lightsHTML(28);
  $('#rlights').innerHTML = lightsHTML(22);
  setSoundBtn();
  bindUI();
  initFx();
  tick();
  setInterval(tick, 1000);
  setInterval(ambient, 2600);
  setInterval(() => { if (S.chat.open && !document.hidden) renderChat(); }, 30000);
  renderAll();
  connect();
  if (W.want) startWorld();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ v: S.view, h: S.visit, ci: S.ci, w: W.api ? W.api.snapshot() : W.snap }));
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
