/* Yuvi Land on the open web.
   Inside Claude the town used Claude's sign-in, shared database and live room. Here Firebase (Auth and the
   Realtime Database) stands in for all three, behind the same small runtime app.js already speaks:
   window.claude.use('db' | 'room' | 'user'). So the town's own code hardly changes.
   Friends sign in with their name and the door key from their invite. The key, normalised, becomes a private
   email-and-password login that the host made when they wrapped the home, so nobody needs a Google or Claude account.
   Sealed letters live apart from the public invite (locks/<slug>), so only that friend and the host can even fetch them. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, initializeAuth, inMemoryPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getDatabase, ref, get, set, update, remove, push, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, serverTimestamp, query, orderByChild, startAt } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const CFG = window.YL_FIREBASE || null;
export const app = CFG && CFG.apiKey ? initializeApp(CFG) : null;
export const auth = app ? getAuth(app) : null;
export const rtdb = app ? getDatabase(app) : null;

/* ---------- door keys become logins ---------- */
export const norm = s => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function loginFor(key) {
  const n = norm(key);
  return { email: `k${(await hex('yuvi-land|login|' + n)).slice(0, 24)}@yuvi-land.example`, password: await hex('yuvi-land|pass|' + n) };
}
let maker = null;
function makerAuth() {
  if (!maker) maker = initializeAuth(initializeApp(CFG, 'yl-maker'), { persistence: inMemoryPersistence });
  return maker;
}
/* the host makes (or finds) the login that a door key opens, and lists it as that friend's: a second, in-memory
   sign-in does it, so the host stays signed in as themself */
export async function makeLogin(slug, name, key) {
  const { email, password } = await loginFor(key), m = makerAuth();
  let cred;
  try { cred = await createUserWithEmailAndPassword(m, email, password); }
  catch (e) { if (e && e.code === 'auth/email-already-in-use') cred = await signInWithEmailAndPassword(m, email, password); else throw e; }
  const uid = cred.user.uid;
  await signOut(m).catch(() => {});
  await set(ref(rtdb, 'members/' + uid), { slug, name: String(name || '').slice(0, 30) });
  return uid;
}

/* ---------- the database, shaped like the one Claude gave the page ---------- */
const META = Object.freeze({ fromCache: false, hasPendingWrites: false });
const segs = p => String(p).split('/').filter(Boolean);
const clean = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const snapDoc = (id, val) => { const has = val !== null && val !== undefined; return { id, exists: has, data: () => (has ? val : undefined), metadata: META }; };
const qsnap = o => { const docs = Object.keys(o || {}).sort().map(k => snapDoc(k, o[k])); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: META }; };
/* Claude's update() merged nested objects; the Realtime Database merges only the paths it is given, so spell them out */
function flat(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { if (Object.keys(v).length) flat(v, pre + k + '/', out); }
    else out[pre + k] = v === undefined ? null : v;
  }
  return out;
}
function wrapErr(e) {
  const m = String((e && (e.code || e.message)) || 'error');
  return Object.assign(new Error(m), { code: /permission/i.test(m) ? 'permission_denied' : /network|disconnect|offline|unavailable/i.test(m) ? 'unavailable' : 'unknown' });
}
const isInvite = p => { const s = segs(p); return s.length === 2 && s[0] === 'invites'; };
export function splitInvite(d) {
  const { door = null, lock = null, ...pub } = d || {};
  pub.sealed = !!lock;
  return { pub, priv: door || lock ? { door, lock } : null };
}
function docRef(path) {
  const id = segs(path).pop();
  const r = ref(rtdb, path);
  return {
    id, path,
    async get() {
      try {
        if (isInvite(path)) {
          const [a, b] = await Promise.all([get(r), get(ref(rtdb, 'locks/' + id)).catch(() => null)]);
          return snapDoc(id, a.exists() ? { ...a.val(), ...(b && b.exists() ? b.val() : {}) } : null);
        }
        const s = await get(r);
        return snapDoc(id, s.exists() ? s.val() : null);
      } catch (e) { throw wrapErr(e); }
    },
    async set(data) {
      data = clean(data);
      try {
        if (isInvite(path)) { const { pub, priv } = splitInvite(data); await update(ref(rtdb), { [path]: pub, ['locks/' + id]: priv }); }
        else await set(r, data);
      } catch (e) { throw wrapErr(e); }
    },
    async update(data) {
      data = clean(data) || {};
      try {
        if (isInvite(path)) {
          const { door, lock, ...pub } = data, u = {};
          for (const [k, v] of Object.entries(flat(pub))) u[path + '/' + k] = v;
          if (door !== undefined) u['locks/' + id + '/door'] = door;
          if (lock !== undefined) { u['locks/' + id + '/lock'] = lock; u[path + '/sealed'] = !!lock; }
          if (Object.keys(u).length) await update(ref(rtdb), u);
        } else {
          const u = flat(data);
          if (Object.keys(u).length) await update(r, u);
        }
      } catch (e) { throw wrapErr(e); }
    },
    async delete() {
      try { if (isInvite(path)) await update(ref(rtdb), { [path]: null, ['locks/' + id]: null }); else await remove(r); }
      catch (e) { throw wrapErr(e); }
    },
    onSnapshot(next, onErr) {
      if (isInvite(path)) {
        let a = null, b = null;
        const emit = () => { if (a !== null) next(snapDoc(id, a ? { ...a, ...(b || {}) } : null)); };
        const u1 = onValue(r, s => { a = s.exists() ? s.val() : false; emit(); }, e => onErr && onErr(wrapErr(e)));
        const u2 = onValue(ref(rtdb, 'locks/' + id), s => { b = s.exists() ? s.val() : null; emit(); }, () => {});
        return () => { u1(); u2(); };
      }
      return onValue(r, s => next(snapDoc(id, s.exists() ? s.val() : null)), e => onErr && onErr(wrapErr(e)));
    },
    collection: sub => colRef(path + '/' + sub)
  };
}
/* the invites list carries the sealed parts this person may read: all of them for the host, only their own for a friend */
function invitesLive(next, onErr) {
  let pub = null, locks = {};
  const emit = () => {
    if (pub === null) return;
    const o = {};
    for (const [k, v] of Object.entries(pub)) o[k] = { ...v, ...(locks[k] || {}) };
    next(qsnap(o));
  };
  const u1 = onValue(ref(rtdb, 'invites'), s => { pub = s.val() || {}; emit(); }, e => onErr && onErr(wrapErr(e)));
  let u2 = () => {};
  if (ME.host) u2 = onValue(ref(rtdb, 'locks'), s => { locks = s.val() || {}; emit(); }, () => {});
  else if (ME.slug) u2 = onValue(ref(rtdb, 'locks/' + ME.slug), s => { locks = s.exists() ? { [ME.slug]: s.val() } : {}; emit(); }, () => {});
  return () => { u1(); u2(); };
}
function colRef(path) {
  const api = {
    path,
    doc: id => docRef(path + '/' + (id || push(ref(rtdb, path)).key)),
    async add(data) { const d = api.doc(); await d.set(data); return d; },
    async get() {
      try {
        if (path === 'invites') {
          const [a, b] = await Promise.all([get(ref(rtdb, 'invites')), ME.host ? get(ref(rtdb, 'locks')).catch(() => null) : null]);
          const o = {}, locks = (b && b.val()) || {};
          for (const [k, v] of Object.entries(a.val() || {})) o[k] = { ...v, ...(locks[k] || {}) };
          return qsnap(o);
        }
        return qsnap((await get(ref(rtdb, path))).val());
      } catch (e) { throw wrapErr(e); }
    },
    onSnapshot(next, onErr) {
      if (path === 'invites') return invitesLive(next, onErr);
      return onValue(ref(rtdb, path), s => next(qsnap(s.val())), e => onErr && onErr(wrapErr(e)));
    },
    where() { return api; }, orderBy() { return api; }, limit() { return api; }
  };
  return api;
}
const db = { doc: docRef, collection: colRef };

/* ---------- the live room: who is here, and moments everyone sees (fireworks, knocks, cheers) ---------- */
function makeRoom() {
  const peer = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
  const meRef = ref(rtdb, `presence/${ME.uid}/${peer}`);
  /* where your character stands in the 3D town, a few times a second while you walk (pos/<uid>/<peer>); gone when you leave */
  const posRef = ref(rtdb, `pos/${ME.uid}/${peer}`);
  let pres = {}, conn = false, peers = [], offset = 0, evOn = false, posLast = null, posOn = false, posSub = false;
  const pfns = new Set(), cfns = new Set(), tfns = {}, posFns = new Set();
  const writeMe = () => set(meRef, { p: pres, at: serverTimestamp() }).catch(() => {});
  const writePos = () => { if (posLast && conn) set(posRef, { ...posLast, t: serverTimestamp() }).catch(() => {}); };
  onValue(ref(rtdb, '.info/serverTimeOffset'), s => { offset = +s.val() || 0; });
  onValue(ref(rtdb, '.info/connected'), s => {
    conn = !!s.val();
    for (const f of cfns) f(conn);
    if (conn) onDisconnect(meRef).remove().then(writeMe).catch(() => {});
    if (conn && posOn) onDisconnect(posRef).remove().then(writePos).catch(() => {});
  });
  onValue(ref(rtdb, 'presence'), s => {
    const out = [];
    for (const [by, list] of Object.entries(s.val() || {})) for (const [p, x] of Object.entries(list || {})) {
      out.push(Object.freeze({ peer: p, by, isMe: p === peer, sameTab: p === peer, kind: 'viewer', guest: false, presence: (x && x.p) || {}, updatedAt: +(x && x.at) || 0 }));
    }
    peers = out;
    for (const f of pfns) f({ peers, joined: [], left: [], updated: [] });
  }, () => {});
  const listen = () => {
    if (evOn) return;
    evOn = true;
    onChildAdded(query(ref(rtdb, 'events'), orderByChild('at'), startAt(Date.now() + offset - 3000)), s => {
      const e = s.val();
      if (!e || e.p === peer) return;
      for (const f of tfns[e.t] || []) { try { f({ topic: e.t, data: e.d ?? null, peer: e.p, by: e.by, isMe: e.by === ME.uid, sameTab: false, kind: 'viewer', guest: false }); } catch { /* one bad listener */ } }
    }, () => {});
  };
  window.addEventListener('pagehide', () => { remove(meRef).catch(() => {}); if (posOn) remove(posRef).catch(() => {}); });
  return {
    async presence(patch) {
      for (const [k, v] of Object.entries(patch || {})) { if (v === null || v === undefined) delete pres[k]; else pres[k] = v; }
      pres = clean(pres) || {};
      await writeMe();
    },
    async emit(topic, data) {
      const local = { topic, data: data ?? null, peer, by: ME.uid, isMe: true, sameTab: true, kind: 'viewer', guest: false };
      for (const f of tfns[topic] || []) { try { f(local); } catch { /* one bad listener */ } }
      const r = push(ref(rtdb, 'events'));
      try { await set(r, { t: String(topic), d: clean(data ?? null), by: ME.uid, p: peer, at: serverTimestamp() }); } catch (e) { throw wrapErr(e); }
      onDisconnect(r).remove().catch(() => {});
      setTimeout(() => remove(r).catch(() => {}), 12000);
    },
    on(topic, fn) { (tfns[topic] ||= []).push(fn); listen(); return () => { tfns[topic] = (tfns[topic] || []).filter(x => x !== fn); }; },
    onPeers(fn) { pfns.add(fn); setTimeout(() => fn({ peers, joined: [], left: [], updated: [] }), 0); return () => pfns.delete(fn); },
    peers: () => peers,
    peerId: peer,
    serverNow: () => Date.now() + offset,
    /* d = { x, z, r, y, m } while you walk the town, null when you leave it */
    track(d) {
      if (!d) { posLast = null; if (posOn) { posOn = false; onDisconnect(posRef).cancel().catch(() => {}); remove(posRef).catch(() => {}); } return; }
      posLast = d;
      if (!posOn) { posOn = true; if (conn) onDisconnect(posRef).remove().then(writePos).catch(() => {}); return; }
      writePos();
    },
    /* fn(uid, { peer: { x, z, r, y, m, t } } or null) for everyone walking the town */
    watchPos(fn) {
      posFns.add(fn);
      if (!posSub) {
        posSub = true;
        const r = ref(rtdb, 'pos'), each = (k, v) => { for (const f of posFns) { try { f(k, v); } catch { /* one bad listener */ } } };
        onChildAdded(r, s => each(s.key, s.val()), () => {});
        onChildChanged(r, s => each(s.key, s.val()), () => {});
        onChildRemoved(r, s => each(s.key, null), () => {});
      }
      return () => posFns.delete(fn);
    },
    connected: () => conn,
    onConnection(fn) { cfns.add(fn); setTimeout(() => fn(conn), 0); return () => cfns.delete(fn); }
  };
}

/* ---------- who you are ---------- */
let ME = null;
const user = {
  me: async () => ({ id: ME.uid, name: ME.name, avatarUrl: '', color: '', email: null, isOwner: ME.host, canEdit: ME.host }),
  id: async () => ME.uid, name: async () => ME.name, isOwner: async () => ME.host, canEdit: async () => ME.host,
  can: async n => n === 'data.write',
  profiles: async ids => Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: '', avatarUrl: '', color: '', email: null, isMe: i === ME.uid, guest: false, roles: null }])),
  search: async () => []
};

/* ---------- the front door ---------- */
const C = window.claude;
const $ = s => document.querySelector(s);
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } } };
let typedKey = '', busy = false;
const LANTERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5v2.5" stroke="#fff3e3" stroke-width="1.6" stroke-linecap="round"/><rect x="6.5" y="4" width="11" height="3" rx="1" fill="#c2385a"/><path d="M7.4 7h9.2l-.9 11H8.3z" fill="#ffc14d"/><path d="M12 7v11" stroke="#d9822b" stroke-width="1.2"/><rect x="6.5" y="18" width="11" height="2.8" rx="1" fill="#c2385a"/></svg>';
function doorHTML(hostMode) {
  return hostMode
    ? `<form class="doorCard" id="doorF" autocomplete="on">${LANTERN}<h2 id="doorT">Host sign-in</h2><p>For the person who runs Yuvi Land.</p><label for="dEm">Email</label><input id="dEm" type="email" autocomplete="username" required><label for="dPw">Password</label><input id="dPw" type="password" autocomplete="current-password" required><p class="msg" id="dMsg" role="status"></p><button class="b" type="submit" id="dGo">Sign in</button><button class="linkb" type="button" id="dSw">I’m a guest with a door key</button></form>`
    : `<form class="doorCard" id="doorF" autocomplete="off">${LANTERN}<h2 id="doorT">Who’s at the door?</h2><p>Type your name and the door key from your invite.</p><label for="dName">Your name</label><input id="dName" type="text" maxlength="30" autocomplete="nickname" required><label for="dKey">Door key</label><input id="dKey" type="text" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" required><p class="note">Capitals and spaces don’t matter.</p><p class="msg" id="dMsg" role="status"></p><button class="b" type="submit" id="dGo">Open the door</button><button class="linkb" type="button" id="dSw">I’m the host</button></form>`;
}
function showDoor(msg, hostMode = false) {
  let d = $('#door');
  if (!d) { d = document.createElement('div'); d.id = 'door'; d.className = 'door'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'doorT'); document.body.append(d); }
  d.hidden = false;
  d.innerHTML = doorHTML(hostMode);
  if (msg) $('#dMsg').textContent = msg;
  const nm = $('#dName');
  if (nm) nm.value = LS.get('yl-door-name') || '';
  $('#dSw').onclick = () => showDoor('', !hostMode);
  $('#doorF').onsubmit = e => { e.preventDefault(); hostMode ? hostIn() : guestIn(); };
  setTimeout(() => { const f = hostMode ? $('#dEm') : nm && nm.value ? $('#dKey') : nm; if (f) f.focus(); }, 60);
}
function hideDoor() { const d = $('#door'); if (d) { d.hidden = true; d.innerHTML = ''; } }
function failText(e, guest) {
  const c = (e && e.code) || '';
  if (c === 'auth/too-many-requests') return 'Too many tries. Wait a minute, then try again.';
  if (c === 'auth/network-request-failed') return 'No connection. Check your internet and try again.';
  if (/invalid|wrong-password|user-not-found|user-disabled/.test(c)) return guest ? 'That key doesn’t fit. Check your invite and try again.' : 'That email and password don’t match.';
  return 'Couldn’t open the door. Try again.';
}
async function guestIn() {
  if (busy) return;
  const name = String($('#dName').value || '').replace(/\s+/g, ' ').trim().slice(0, 30), key = $('#dKey').value, msg = $('#dMsg'), b = $('#dGo');
  if (!name) { msg.textContent = 'Your name goes on the door. Add it first.'; $('#dName').focus(); return; }
  if (norm(key).length < 6) { msg.textContent = 'Type the door key from your invite.'; $('#dKey').focus(); return; }
  busy = true; b.disabled = true; b.textContent = 'Trying the key…'; msg.textContent = '';
  try {
    LS.set('yl-door-name', name);
    typedKey = key.trim();
    const { email, password } = await loginFor(key);
    await signInWithEmailAndPassword(auth, email, password);
  } catch (e) {
    typedKey = '';
    msg.textContent = failText(e, true);
    b.disabled = false; b.textContent = 'Open the door';
  } finally { busy = false; }
}
async function hostIn() {
  if (busy) return;
  const em = $('#dEm').value.trim(), pw = $('#dPw').value, msg = $('#dMsg'), b = $('#dGo');
  if (!em || !pw) { msg.textContent = 'Add your email and password.'; return; }
  busy = true; b.disabled = true; b.textContent = 'Signing in…'; msg.textContent = '';
  try { await signInWithEmailAndPassword(auth, em, pw); }
  catch (e) { msg.textContent = failText(e, false); b.disabled = false; b.textContent = 'Sign in'; }
  finally { busy = false; }
}
async function enter(u) {
  const [hs, ms] = await Promise.all([get(ref(rtdb, 'meta/host')), get(ref(rtdb, 'members/' + u.uid)).catch(() => null)]);
  const host = hs.val() === u.uid, mem = ms && ms.exists() ? ms.val() : null;
  if (!host && !mem) {
    doorMsg = 'That key opens a door that isn’t in Yuvi Land any more. Ask your host for a new invite.';
    await signOut(auth);
    return;
  }
  let hostName = '';
  try { hostName = String(((await get(ref(rtdb, 'lane/meta'))).val() || {}).host || ''); } catch { /* no welcome note yet */ }
  if (mem && mem.slug && typedKey) LS.set('ll27-a-' + mem.slug, typedKey);
  typedKey = '';
  const typed = host ? '' : LS.get('yl-door-name') || '';
  ME = { uid: u.uid, host, slug: (mem && mem.slug) || null, name: typed || (mem && mem.name) || hostName || 'Friend' };
  C.slug = ME.slug;
  C.signOut = leave;
  if (host) { C.makeLogin = makeLogin; C.dropLogin = dropLogin; }
  hideDoor();
  C._done({ db, room: makeRoom(), user });
}
async function dropLogin(slug) {
  const s = await get(ref(rtdb, 'members')), u = {};
  for (const [uid, m] of Object.entries(s.val() || {})) if (m && m.slug === slug) u['members/' + uid] = null;
  if (Object.keys(u).length) await update(ref(rtdb), u);
}
/* signing out forgets this device's door keys too, so a borrowed phone doesn't keep your letter open */
async function leave() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('ll27-a-') || k === 'yl-door-name') localStorage.removeItem(k); } catch { /* storage off */ }
  try { await signOut(auth); } catch { /* already out */ }
  location.reload();
}
/* signed in, but the town didn't answer: offer a fresh try rather than a login form that wouldn't change anything */
function showRetry(text) {
  showDoor('');
  $('#doorF').innerHTML = `${LANTERN}<h2 id="doorT">Yuvi Land didn’t answer</h2><p></p><button class="b" type="button" id="dRe">Try again</button><button class="linkb" type="button" id="dOut">Sign out</button>`;
  $('#doorF p').textContent = text;
  $('#dRe').onclick = () => location.reload();
  $('#dOut').onclick = leave;
}
let doorMsg = '';
function boot() {
  if (!app) { C._done(null); return; }
  onAuthStateChanged(auth, async u => {
    if (!u) { if (ME) { location.reload(); return; } showDoor(doorMsg); doorMsg = ''; return; }
    if (ME) { if (ME.uid !== u.uid) location.reload(); return; }
    try { await enter(u); }
    catch { showRetry('Check your internet connection, then try again.'); }
  });
}
if (C && C.web) boot();
