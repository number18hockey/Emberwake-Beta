// ============================================================
//  Worlds: create, list, load, save, delete.
//  Saves go to this browser right away, and to the player's own
//  private space in the page's store when the page can reach it
//  (so worlds follow you between devices). Nobody else can read it.
//  Worlds belong to an account: a name and a password kept in this
//  browser. Each account has its own list of worlds.
// ============================================================
const SAVE = { db: null, uid: null, list: [], busy: false, pending: null, status: 'local', note: '', api: false, revisions: {} };
// form: 'list' | 'create' | 'look'; loginId: the row chosen in the ledger; msg: {text, kind} for the board; err: a field's
// complaint by its key; show: the password shown as typed; worlds: how many worlds each account keeps (read on entry);
// dimT: when a wrong password dimmed the lantern
const ACCOUNT = { profiles: [], active: null, form: 'list', msg: null, err: {}, loginId: null, busy: false, show: false, worlds: {}, dimT: 0 };
const accountSay = (text, kind = 'err') => { ACCOUNT.msg = text ? { text, kind } : null; };
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
const accountId = () => ACCOUNT.active ? ACCOUNT.active.id : 'none';
const dpath = (k, owner = accountId()) => 'data/users/' + SAVE.uid + '/accounts/' + owner + '/' + k;
const profileKey = k => 'ew2.p.' + accountId() + '.' + k;
const profilePath = (id, k) => 'ew2.p.' + id + '.' + k;
function onlineSaveAvailable() { return typeof ONLINE !== 'undefined' && !!ONLINE.token && !!ONLINE.profileId && ACCOUNT.active && ACCOUNT.active.id === ONLINE.profileId && typeof accountApi === 'function'; }
function readAccountProfiles() { try { const a = JSON.parse(LS.get('ew2.accounts') || '[]'); return Array.isArray(a) ? a.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string') : []; } catch (e) { return []; } }
function writeAccountProfiles() { return LS.set('ew2.accounts', JSON.stringify(ACCOUNT.profiles)); }
function accountBoot() {
  ACCOUNT.profiles = readAccountProfiles();
  ACCOUNT.active = null; ACCOUNT.loginId = null; ACCOUNT.form = 'list'; ACCOUNT.msg = null; ACCOUNT.err = {}; ACCOUNT.busy = false; ACCOUNT.show = false;
  LS.del('ew2.active'); SAVE.list = []; G.trail = 0;
  // the last account signed in on this device is chosen in the ledger, its password box ready (ew2.last holds only its id:
  // it is no credential, and nobody is signed in until the password is given)
  const last = LS.get('ew2.last'), p = last && ACCOUNT.profiles.find(v => v.id === last);
  if (p) { ACCOUNT.loginId = p.id; UI.focus = !p.salt || !p.hash ? null : 'accountPassword'; }
}
function cleanAccountName(s) { s = String(s || '').trim().replace(/[^A-Za-z0-9 _-]/g, '').slice(0, 18); return s; }
function accountSalt() {
  if (!crypto || !crypto.getRandomValues) throw new Error('Secure password storage is not available in this browser.');
  return [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function accountPasswordHash(password, saltHex) {
  if (!crypto || !crypto.subtle || !window.TextEncoder) throw new Error('Secure password storage is not available in this browser.');
  const salt = Uint8Array.from(saltHex.match(/../g), b => parseInt(b, 16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function accountPasswordValid(password, confirm) {
  if (String(password || '').length < 8) { ACCOUNT.err.accountPassword = 'Use at least 8 characters.'; kerr('accountPassword'); return false; }
  if (password !== confirm) { ACCOUNT.err.accountConfirm = 'The two passwords are not the same.'; kerr('accountConfirm'); return false; }
  return true;
}
function migrateGuestWorlds() {
  const oldIndex = LS.get(profilePath('guest', 'index')) || LS.get('ew2.index');
  if (!oldIndex || LS.get(profilePath(accountId(), 'index')) !== null) return;
  let worlds;
  try { worlds = JSON.parse(oldIndex); } catch (e) { return; }
  if (!Array.isArray(worlds)) return;
  // only worlds that are still there: the old list is never rewritten, so it can name a world deleted since (in a session
  // where nothing of the account could be written), and that name must not come back
  SAVE.list = worlds.filter(m => m && typeof m.id === 'string' && (LS.get(profilePath('guest', 'w.' + m.id)) !== null || LS.get('ew2.w.' + m.id) !== null || LS.get(profileKey('w.' + m.id)) !== null));
  // the account's list is written first: a world leaves its old place only once the list that names it is safely kept.
  // (Where the list could not be written nothing has been done for good, and the next sign-in tries again.)
  const listed = LS.set(profileKey('index'), JSON.stringify(SAVE.list));
  for (const m of SAVE.list) {
    const mine = profilePath(accountId(), 'w.' + m.id), from = LS.get(profilePath('guest', 'w.' + m.id)) ? profilePath('guest', 'w.' + m.id) : 'ew2.w.' + m.id, raw = LS.get(from);
    // a copy that does not fit in the browser's store beside the old one is moved across instead (and put back if even that fails:
    // loadWorldData still finds a world under its old key)
    if (raw !== null && LS.get(mine) === null && !LS.set(mine, raw) && listed) { LS.del(from); if (!LS.set(mine, raw)) LS.set(from, raw); }
  }
  sortWorlds();
}
async function accountCreate(name, password, confirm, skin, hat) {
  name = cleanAccountName(name); ACCOUNT.err = {};
  if (!name) { ACCOUNT.err.accountName = 'Give your account a name.'; kerr('accountName'); return false; }
  if (accountNameTaken(name)) { ACCOUNT.err.accountName = 'That name is taken in this browser. Try another.'; kerr('accountName'); return false; }
  if (!accountPasswordValid(password, confirm)) return false;
  if (ACCOUNT.busy) return false;
  ACCOUNT.busy = true; ACCOUNT.msg = null;
  try {
    const salt = accountSalt(), hash = await accountPasswordHash(password, salt);
    const firstAccount = !ACCOUNT.profiles.some(p => p.id !== 'guest');
    const p = { id: Date.now().toString(36) + ((Math.random() * 46656) | 0).toString(36), name, skin: clamp(skin | 0, 0, SKINS.length - 1), hat: clamp(hat | 0, 0, 3), trail: 0, salt, hash };
    ACCOUNT.profiles.push(p);
    if (!writeAccountProfiles()) { ACCOUNT.profiles.pop(); accountSay('This browser would not save the account. Is private browsing on?'); return false; }
    accountSwitch(p.id);
    if (firstAccount) migrateGuestWorlds();
    G.state = 'title'; ACCOUNT.form = 'list'; ACCOUNT.loginId = null; kitToast('Account made. Welcome, ' + p.name + '.');
    return true;
  } catch (e) {
    accountSay(e && e.message ? e.message : 'Could not make the account.');
    return false;
  } finally { ACCOUNT.busy = false; }
}
function accountSwitch(id) {
  const p = ACCOUNT.profiles.find(v => v.id === id); if (!p) return false;
  ACCOUNT.active = p; LS.del('ew2.active'); G.nick = p.name; G.skin = clamp(p.skin | 0, 0, SKINS.length - 1); G.hat = clamp(p.hat | 0, 0, 3); G.trail = clamp(p.trail | 0, 0, BR_TRAILS.length - 1);
  // (the name shown to other Wakers follows the game's own rule for names: capitals, twelve letters)
  FORM.nick = cleanName(p.name); FORM.skin = G.skin; FORM.hat = G.hat;
  SAVE.list = readLocalIndex(); sortWorlds(); ACCOUNT.msg = null; ACCOUNT.err = {}; accountWipe();
  LS.set('ew2.last', p.id);   // (only which account it was: to choose its row next time)
  saveBoot();
  // worlds from before accounts belong to the first account: if bringing them over did not finish last time (the browser's
  // store was full), it is tried again now. It does nothing once this account has a list of its own
  if (ACCOUNT.profiles.find(v => v.id !== 'guest') === p) migrateGuestWorlds();
  return true;
}
async function accountSetPassword(p, password, confirm) {
  if (!p || !accountPasswordValid(password, confirm) || ACCOUNT.busy) return false;
  ACCOUNT.busy = true; ACCOUNT.msg = null;
  try {
    p.salt = accountSalt(); p.hash = await accountPasswordHash(password, p.salt); delete p.pin;
    if (!writeAccountProfiles()) { delete p.salt; delete p.hash; accountSay('This browser would not save the account. Is private browsing on?'); return false; }
    accountSwitch(p.id); G.state = 'title'; ACCOUNT.form = 'list'; kitToast('Welcome back, ' + p.name + '.'); return true;
  } catch (e) {
    accountSay(e && e.message ? e.message : 'Could not set the password.');
    return false;
  } finally { ACCOUNT.busy = false; }
}
async function accountLogin(p, password) {
  if (!p || ACCOUNT.busy) return false;
  if (!p.salt || !p.hash) { accountSay('This account is from before passwords. Choose one to keep it yours.', 'warn'); return false; }
  ACCOUNT.busy = true; ACCOUNT.msg = null;
  try {
    const hash = await accountPasswordHash(String(password || ''), p.salt);
    if (hash !== p.hash) {
      // the field shakes, the lantern dims, and the password goes (the box keeps the focus, ready for another try)
      accountSay('That password is wrong. Check Caps Lock and try again.'); FORM.accountPassword = ''; if (ACCOUNT.loginId === p.id && G.state === 'accounts') UI.focus = 'accountPassword';
      if (mobileTextInput.dataset.formKey === 'accountPassword') mobileTextInput.value = '';
      kerr('accountPassword'); ACCOUNT.dimT = performance.now(); sfx('deny'); return false;
    }
    accountSwitch(p.id); G.state = 'title'; ACCOUNT.form = 'list'; kitToast('Welcome back, ' + p.name + '.'); return true;
  } catch (e) {
    accountSay(e && e.message ? e.message : 'Could not sign in.');
    return false;
  } finally { ACCOUNT.busy = false; }
}
function accountLogout() {
  if (G.state === 'play' && WORLD.id && !WORLD.arena) saveWorld(true);
  if (COOP.role) coopLeave();
  const was = ACCOUNT.active;
  ACCOUNT.active = null; ACCOUNT.loginId = was ? was.id : null; ACCOUNT.form = 'list'; accountSay('Signed out. Your worlds are saved.', 'info'); ACCOUNT.err = {}; accountWipe();
  SAVE.list = []; LS.del('ew2.active'); G.hat = 0; G.trail = 0;
  G.state = 'accounts'; UI.open = null; UI.focus = null; UI.held = null;
}
// a name already used by an account in this browser (names are told apart without minding capitals)
const accountNameTaken = name => ACCOUNT.profiles.some(p => p.name.toLowerCase() === String(name).toLowerCase());
// passwords typed into the board are forgotten: on success, on choosing another row, on leaving the board, on signing out
function accountWipe() {
  FORM.accountPassword = ''; FORM.accountConfirm = ''; ACCOUNT.show = false;
  if (mobileTextInput.dataset.formKey === 'accountPassword' || mobileTextInput.dataset.formKey === 'accountConfirm') mobileTextInput.value = '';
}
// CREATE ACCOUNT on the board: the first field that is wrong is marked and given the focus; otherwise the account is made
function accountCreateSubmit() {
  if (ACCOUNT.busy) return;
  const name = cleanAccountName(FORM.accountName), pw = FORM.accountPassword, again = FORM.accountConfirm; ACCOUNT.err = {};
  let bad = null;
  if (!name) { ACCOUNT.err.accountName = 'Give your account a name.'; bad = 'accountName'; }
  else if (accountNameTaken(name)) { ACCOUNT.err.accountName = 'That name is taken in this browser. Try another.'; bad = 'accountName'; }
  else if (pw.length < 8) { ACCOUNT.err.accountPassword = 'Use at least 8 characters.'; bad = 'accountPassword'; }
  else if (pw !== again) { ACCOUNT.err.accountConfirm = 'The two passwords are not the same.'; bad = 'accountConfirm'; }
  if (bad) { kerr(bad); UI.focus = bad; KIT.focus = 'field:' + bad; sfx('deny'); return; }
  UI.focus = null; sfx('quest', 0);
  accountCreate(name, pw, again, FORM.skin, FORM.hat);
}
// the account remembers the look last worn (its name stays the one it was made with: it is what you sign in as)
function accountSaveProfile() {
  if (ACCOUNT.active) {
    ACCOUNT.active.skin = G.skin; ACCOUNT.active.hat = G.hat; ACCOUNT.active.trail = G.trail | 0;
    writeAccountProfiles();
  }
  if (onlineSaveAvailable()) accountApi('profile', { skin: G.skin | 0, hat: G.hat | 0 }).catch(async e => {
    console.warn('Could not sync the player look:', e.message);
    if (e.status !== 400 && e.status !== 403) return;
    try {
      const remote = await accountApi('profile');
      if (!onlineSaveAvailable()) return;
      G.skin = clamp(remote.profile.equipped.skin | 0, 0, SKINS.length - 1);
      G.hat = clamp(remote.profile.equipped.hat | 0, 0, 3);
      ACCOUNT.active.skin = G.skin; ACCOUNT.active.hat = G.hat;
      writeAccountProfiles();
      accountSay('That look is not unlocked on your Emberwake account yet.', 'warn');
    } catch (restoreError) {
      console.warn('Could not restore the account look:', restoreError.message);
    }
  });
  if (typeof brProfile === 'function' && typeof brSaveProfile === 'function') {
    const p = brProfile(); p.equipped = { skin: G.skin | 0, hat: G.hat | 0, trail: G.trail | 0 }; brSaveProfile(p);
  }
}
function readLocalIndex() {
  try {
    const own = LS.get(profileKey('index'));
    const raw = own !== null ? own : (accountId() === 'guest' ? LS.get('ew2.index') : null);
    const a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a.filter(m => m && typeof m.id === 'string') : [];
  } catch (e) { return []; }
}
function writeLocalIndex() { LS.set(profileKey('index'), JSON.stringify(SAVE.list)); }
function saveBoot() {
  if (!ACCOUNT.active) return;
  const owner = accountId();
  SAVE.list = readLocalIndex(); sortWorlds();
  SAVE.db = null; SAVE.uid = null; SAVE.api = onlineSaveAvailable(); SAVE.revisions = {}; SAVE.note = '';
  if (SAVE.api) {
    SAVE.status = 'syncing';
    accountApi('worlds').then(result => {
      if (accountId() !== owner || !Array.isArray(result.worlds)) return;
      for (const meta of result.worlds) {
        if (!meta || typeof meta.id !== 'string') continue;
        SAVE.revisions[meta.id] = meta.revision | 0;
        const i = SAVE.list.findIndex(local => local.id === meta.id);
        if (i < 0) SAVE.list.push(Object.assign({}, meta, { cloud: true }));
        else if ((meta.savedAt || 0) > (SAVE.list[i].savedAt || 0)) SAVE.list[i] = Object.assign({}, meta, { cloud: true });
        else SAVE.list[i].cloud = true;
      }
      sortWorlds(); writeLocalIndex(); SAVE.status = 'cloud'; SAVE.note = '';
      brSyncProfile(owner); ffaSyncProfile(owner);
    }).catch(error => {
      if (accountId() === owner) {
        SAVE.status = 'local';
        SAVE.note = 'Cloud sync unavailable; this browser still has your local worlds.';
        console.warn('Could not load cloud worlds:', error.message);
      }
    });
    return;
  }
  try {
    if (!(window.claude && window.claude.use)) return;
    Promise.all([window.claude.use('user'), window.claude.use('db')]).then(async ([user, db]) => {
      if (!user || !db) return; const uid = await user.id(); if (!uid) return;
      SAVE.db = db; SAVE.uid = uid; SAVE.status = 'syncing';
      brSyncProfile(owner); ffaSyncProfile(owner);
      try {
        const snap = await withTimeout(db.doc(dpath('index', owner)).get(), 9000);
        if (accountId() !== owner) return;
        const remote = snap && snap.exists && Array.isArray((snap.data() || {}).worlds) ? snap.data().worlds : [];
        for (const m of remote) { if (!m || typeof m.id !== 'string') continue; const i = SAVE.list.findIndex(l => l.id === m.id); if (i < 0) SAVE.list.push(Object.assign({}, m, { cloud: true })); else if ((m.savedAt || 0) > (SAVE.list[i].savedAt || 0)) SAVE.list[i] = Object.assign({}, m, { cloud: true }); else SAVE.list[i].cloud = true; }
        sortWorlds(); writeLocalIndex(); SAVE.status = 'cloud';
      } catch (e) { if (accountId() === owner) SAVE.status = 'cloud'; }
    }, () => { });
  } catch (e) { }
}
function sortWorlds() { SAVE.list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)); }
// (a world of the game's other branch says so, and still names your hat: that branch puts on the hat a world names when it opens one)
function worldMeta() { return Object.assign({ id: WORLD.id, name: WORLD.name, seed: WORLD.seed, size: WORLD.size, shape: WORLD.shape, mode: WORLD.mode, skin: G.skin, e: embers(), v: 6, endless: 1, savedAt: Date.now(), played: round(G.played), gcode: WORLD.gcode || '', land: WORLD.land || 1, dimv: WORLD.dimv || '' }, WORLD.fork ? { fork: 1, hat: G.hat | 0 } : null, WORLD.hearth ? { hearth: 1, day: typeof HS !== 'undefined' && HS ? HS.day | 0 : 0, tier: typeof hTierLv === 'function' && typeof HS !== 'undefined' && HS ? hTierLv() : 0, fire: typeof HS !== 'undefined' && HS ? HS.fire | 0 : 0, way: typeof HS !== 'undefined' && HS && HS.mode || 'classic', sh: WORLD.sh ? 1 : 0, rk: typeof HS !== 'undefined' && HS ? round(((HS.day | 0) + clamp(+HS.dayP || 0, 0, .999)) * 1000) / 1000 : 0 } : null); }   // (day, tier: the title's CONTINUE says where you left it. 10-interface. 9.7: fire and way too, for the title's line and YOUR TOWNS. sh: a town each of its members keeps, and rk: how far on it is, by its days: 16-hearth/99-members.js)
function snapshotWorld() {
  const p = G.p;
  return Object.assign(worldMeta(), {
    v: 6, endless: 1, gen: 2, legacy: WORLD.legacy || {}, gates: WORLD.gates || null, lairs: [...(G.lairs || [])], bless: G.bless && G.bless.t > 0 ? [G.bless.k, round(G.bless.t)] : 0, blessUsed: blessKeep(), dim: DIM, dims: Object.assign({}, DSTASH), echoes: [...(G.echoes || [])], beasts: G.beasts || {}, mods: [encodeMods(), encodeChips(), encodeIdx(PLACED), encodePairs(WMODS), encodeSeen()].join('|'), inv: inv.slice(0, INV_N).map(s => s ? [s.id, s.n] : 0),
    food: r1(G.food), worn: [...(G.worn || [])], gear: GEAR_SLOTS.map(s => G.gear && G.gear[s] ? G.gear[s].id : ''), off: G.gear && G.gear.off ? G.gear.off.id : '', mast: G.mast || {}, fight: fightSave(), boons: trinkSave(), pairs: [...(G.pairsKnown || [])], quality: G.quality || {}, reqs: G.reqs || [], stn: encodeStn(), wake: G.respawn ? 1 : 0, p: { x: r1(p.x), y: r1(p.y), hp: max(1, round(p.hp)), arm: p.arm || '' }, flags: G.flags, journal: G.journal,
    known: [...G.known], used: [...G.movesUsed], clock: r2(G.clock), days: r2(worldDays()), curios: G.curios || {}, deaths: G.deaths || 0, kills: G.kills || 0,
    leads: [...G.leads], pin: G.pin || '', found: [...G.found], links: [...G.linksKnown], respawn: G.respawn ? [G.respawn.x, G.respawn.y] : 0,
    cairn: cairnSave()
  }, WORLD.hearth ? { town: hearthSave(), chron: hLogSave() } : null);   // (chron: the chronicle's newest lines, 16-hearth/35-ledger.js. Beside the town, not in it: a friend's game is told the town over and over)
}
function saveWorld(quiet) {
  if (WORLD.hearth && ONLINE && ONLINE.role === 'visitor' && !onlineCanBuild()) {
    G.dirty = false; G.saveT = 0;
    return;
  }
  if (WORLD.hearth && ONLINE && ONLINE.role === 'visitor' && G.dirty && G.p) {
    const data = snapshotWorld();
    onlineSaveTown(data);
    G.dirty = false; G.saveT = 0;
    if (!quiet) G.savedNote = { t: 0, ok: true };
    return;
  }
  if (WORLD.arena || WORLD.guest || !WORLD.id || (G.state !== 'play' && G.state !== 'intro') || !G.p) return;
  const data = snapshotWorld(), meta = worldMeta();
  const okLocal = LS.set(profileKey('w.' + WORLD.id), JSON.stringify(data));
  const i = SAVE.list.findIndex(m => m.id === WORLD.id); if (i < 0) SAVE.list.unshift(meta); else SAVE.list[i] = Object.assign(SAVE.list[i], meta);
  sortWorlds(); writeLocalIndex(); G.dirty = false; G.saveT = 0;
  if (SAVE.db || SAVE.api) { SAVE.pending = { data, owner: accountId(), worlds: SAVE.list.map(m => Object.assign({}, m)) }; if (!SAVE.busy) pumpSaves(); }
  if (WORLD.hearth && ONLINE && ONLINE.token && ONLINE.role) onlineSaveTown(data);
  if (!quiet) G.savedNote = { t: 0, ok: okLocal || !!SAVE.db, syncing: !!SAVE.api };
}
async function pumpSaves() {
  SAVE.busy = true;
  while (SAVE.pending && (SAVE.db || SAVE.api)) {
    const pending = SAVE.pending, data = pending.data, owner = pending.owner; SAVE.pending = null;
    try {
      if (SAVE.api) {
        if (accountId() !== owner || !onlineSaveAvailable()) continue;
        const result = await accountApi('worlds/save', { snapshot: data, revision: SAVE.revisions[data.id] || 0 });
        SAVE.revisions[data.id] = result.revision | 0;
        const meta = pending.worlds.find(world => world.id === data.id); if (meta) meta.cloud = true;
        if (accountId() === owner) {
          SAVE.status = 'cloud'; SAVE.note = '';
          if (G.state === 'play' && WORLD.id === data.id) G.savedNote = { t: 0, ok: true, cloud: true };
        }
        continue;
      }
      const mods = data.mods || '', parts = []; for (let i = 0; i < mods.length; i += 180000) parts.push(mods.slice(i, i + 180000));
      for (let k = 0; parts.length > 1 && k < parts.length; k++) await withTimeout(SAVE.db.doc(dpath('w-' + data.id + '-m' + k, owner)).set({ s: parts[k] }), 15000);
      await withTimeout(SAVE.db.doc(dpath('w-' + data.id, owner)).set(Object.assign({}, data, { mods: parts.length > 1 ? '' : mods, mparts: parts.length > 1 ? parts.length : 0 })), 15000);
      const m = pending.worlds.find(l => l.id === data.id); if (m) m.cloud = true;
      await withTimeout(SAVE.db.doc(dpath('index', owner)).set({ worlds: pending.worlds.map(l => { const c = Object.assign({}, l); delete c.cloud; return c; }) }), 15000);
      if (accountId() === owner) SAVE.status = 'cloud';
    } catch (e) {
      if (SAVE.api) {
        if (accountId() === owner) {
          SAVE.status = e && e.status === 409 ? 'conflict' : 'local';
          SAVE.note = e && e.status === 409
            ? 'This world changed on another device. Reopen it before syncing.'
            : 'Cloud save failed; your local copy is still available.';
          if (G.state === 'play' && WORLD.id === data.id) G.savedNote = { t: 0, ok: true, cloud: false };
          console.warn('Could not sync world to the account:', e && e.message ? e.message : e);
        }
        continue;
      }
      const c = e && e.code; if (accountId() === owner) SAVE.status = c === 'quota_exceeded' ? 'cloud full' : 'local';
      if (c === 'invalid_argument' || c === 'revoked' || c === 'not_granted' || c === 'quota_exceeded') SAVE.db = null;
    }
  }
  SAVE.busy = false;
}
async function loadWorldData(id) {
  const owner = accountId();
  let local = null;
  try {
    const own = LS.get(profileKey('w.' + id));
    // (a world from before accounts whose copy never reached this account is still under its old key)
    const raw = own !== null ? own : LS.get('ew2.w.' + id);
    local = JSON.parse(raw || 'null');
  } catch (e) { }
  let remote = null;
  if (SAVE.api) {
    try {
      const saved = await accountApi('worlds/' + encodeURIComponent(id));
      remote = saved && saved.snapshot ? saved.snapshot : null;
      if (saved && Number.isInteger(saved.revision)) SAVE.revisions[id] = saved.revision;
    } catch (e) {
      if (!e || e.status !== 404) console.warn('Could not load the cloud world:', e && e.message ? e.message : e);
    }
  } else if (SAVE.db) {
    try {
      const s = await withTimeout(SAVE.db.doc(dpath('w-' + id, owner)).get(), 9000);
      if (s && s.exists) {
        remote = Object.assign({}, s.data());
        if (remote.mparts > 0) { let m = ''; for (let k = 0; k < remote.mparts; k++) { const ps = await withTimeout(SAVE.db.doc(dpath('w-' + id + '-m' + k, owner)).get(), 9000); m += ps && ps.exists ? (ps.data().s || '') : ''; } remote.mods = m; }
      }
    } catch (e) { }
  }
  return remote && (!local || (remote.savedAt || 0) > (local.savedAt || 0)) ? remote : local;
}
function deleteWorld(id) {
  const owner = accountId();
  const m = SAVE.list.find(l => l.id === id); SAVE.list = SAVE.list.filter(l => l.id !== id);
  // (a world from before accounts that never got a copy of its own in this account still lives under its old key: that is the one
  // to remove. The world goes first and the list is written after it, so that in a full store the list has the room just freed)
  if (accountId() === 'guest' || LS.get(profileKey('w.' + id)) === null) LS.del('ew2.w.' + id); LS.del(profileKey('w.' + id)); writeLocalIndex();
  const worlds = SAVE.list.map(l => Object.assign({}, l));
  if (SAVE.api && m) (async () => {
    try { await accountApi('worlds/delete', { worldId: id }); delete SAVE.revisions[id]; SAVE.note = ''; }
    catch (e) { SAVE.note = 'Could not remove the cloud copy; it may appear again after sync.'; console.warn(SAVE.note, e && e.message ? e.message : e); }
  })();
  else if (SAVE.db && m) (async () => {
    try {
      const s = await withTimeout(SAVE.db.doc(dpath('w-' + id, owner)).get(), 9000); const n = s && s.exists ? (s.data().mparts || 0) : 0;
      for (let k = 0; k < n; k++) await SAVE.db.doc(dpath('w-' + id + '-m' + k, owner)).delete();
      await SAVE.db.doc(dpath('w-' + id, owner)).delete();
      await SAVE.db.doc(dpath('index', owner)).set({ worlds: worlds.map(l => { const c = Object.assign({}, l); delete c.cloud; return c; }) });
    } catch (e) { }
  })();
}
function seedFrom(text) {
  const t = String(text || '').trim(); if (!t) return (Math.random() * 1e9) | 0;
  if (/^\d{1,9}$/.test(t)) return +t; let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 1e9;
}
const FORGE_KIT_OLD = ['sword', 'spear', 'fangs', 'maul', 'bow', 'nunchaku', 'pick2', 'torch', 'plank', 'brick', 'platform', 'dirt', 'stone', 'sandstone', 'snow', 'sand', 'ash', 'deepstone', 'bench', 'furnace', 'salve', 'kblade', 'kmaul', 'vpike', 'vfangs', 'shuriken', 'hook', 'flask', 'smoke'];
function createWorld(o) {
  Object.assign(WORLD, { id: Date.now().toString(36) + ((Math.random() * 46656) | 0).toString(36), name: o.name || 'Aldermere', seed: seedFrom(o.seed), size: o.size, shape: o.shape, mode: o.mode, arena: false, hearth: o.hearth ? 1 : 0, gcode: sigWorldCode() });
  G.skin = o.skin; accountSaveProfile(); startWorld(null);
}
// a world on the list that would not open. If something of it is there and cannot be read, it is left as it is, stays on the
// list, and that is said; if nothing is there, it is taken off
function worldUnopened(meta) {
  const there = LS.get(profileKey('w.' + meta.id)) !== null || LS.get('ew2.w.' + meta.id) !== null || !!SAVE.api || !!SAVE.db;
  if (!there) { SAVE.list = SAVE.list.filter(l => l.id !== meta.id); writeLocalIndex(); }
  G.state = 'worlds'; G.menuNote = there ? (meta.name || 'That world') + ' could not be opened. Nothing was written over it.' : 'That world could not be found.';
}
async function openWorld(meta) {
  G.state = 'loading'; G.loadMsg = 'Opening ' + meta.name + '...'; if (meta.hearth) hBlazeLight();   // (a town: the fire that burns until you stand in it. 16-hearth/99-blaze.js)
  const data = await loadWorldData(meta.id);
  if (!data) { worldUnopened(meta); return; }
  Object.assign(WORLD, { id: data.id, name: data.name, seed: data.seed | 0, size: clamp(data.size | 0, 0, 2), shape: clamp(data.shape | 0, 0, 2), mode: data.mode ? 1 : 0, arena: false, hearth: data.hearth ? 1 : 0 });
  G.skin = clamp(data.skin | 0, 0, SKINS.length - 1); accountSaveProfile(); startWorld(data);
}
// a world saved by the game's other branch (the one that first had accounts and hats): its saves name the hat you wore, which
// no save of this branch ever did, and say nothing of 'land'. Once it has been saved here it says so itself.
const forkSave = data => !!data && (data.fork ? true : !('land' in data) && 'hat' in data);
function startWorld(data) {
  G.state = 'loading'; G.loadMsg = data ? 'Rebuilding ' + WORLD.name + '...' : 'Forging ' + WORLD.name + '...'; if (WORLD.hearth) hBlazeLight();
  hBlazeWait(() => {   // (a town: as soon as its fire is seen to burn. Any other world, or where there is no fire: after the ms at the end of it. 16-hearth/99-blaze.js)
    if (data && data.friend && !(netGuest() && COOP.joined && COOP.me === data.friend)) return;   // (a friend's town, and the line to it gone before it was laid out: where you are now has been said already. 12-playing-together/1-co-op.js)
    // a saved world keeps the land it was made with; a new one gets the widest lands. (Saves have long had a
    // 'gen' field that means something else, so the shape of the land is 'land'. Saves from the update that
    // first widened the lands carry 'boons' but no 'land': those were made with land 2.)
    // (a world of the game's other branch: see forkSave. That branch kept the shape of its land in 'gen', and so it is read here)
    WORLD.fork = forkSave(data) ? 1 : 0;
    WORLD.land = !data ? LAND_NEW : WORLD.fork ? (((data.land || data.gen) | 0) === 2 ? 2 : 1) : (data.land | 0) || (data.boons ? 2 : 1);
    // (what an old world had already seen is known before the land is laid out, so new places keep off it)
    WORLD.legacy = !data ? {} : (data.gen | 0) >= 2 ? cleanLegacy(data.legacy) : legacyOf(data);
    // the gates past the floors are worked out once and kept; a world from before them puts them past the land it has seen
    WORLD.gates = data ? cleanGates(data.gates) : null; WORLD.known = data && !WORLD.gates ? legacyOf(data)[0] || null : null;
    // which other worlds are made as version 1 (a save from before it: those it never entered)
    WORLD.dimv = dimvOf(data);
    netLeave(); if (COOP.role && !(WORLD.hearth && netGuest())) coopLeave(); WORLD.guest = !!(WORLD.hearth && (ONLINE.role === 'visitor' || netGuest())); SEED = WORLD.seed; initEndless(); fixLeadTexts(); freshSession(); for (const k in DSTASH) delete DSTASH[k];
    // the world's game code stays the same from one session to the next, so friends can come back with it. (Ten letters:
    // a world from before, whose code was six, is given a new one the first time it is opened, and saved with it)
    WORLD.gcode = data && typeof data.gcode === 'string' && SIG_WORLD_RE.test(data.gcode) ? data.gcode :
      !data && typeof WORLD.gcode === 'string' && SIG_WORLD_RE.test(WORLD.gcode) ? WORLD.gcode : sigWorldCode();
    WORLD.sh = data && data.sh ? 1 : 0;   // (a town each of its members keeps, open under its code whenever it is played: 16-hearth/99-members.js)
    // new places only grow where a world made before them had not yet been
    WORLD.legacy = !data ? {} : (data.gen | 0) >= 2 ? cleanLegacy(data.legacy) : legacyOf(data); PLC.clear();
    // you saved standing in another world: that world is the one made now; the rest wait as their edits
    const dimL = data && (data.v | 0) >= 6 && data.endless && DIMP[data.dim | 0] ? data.dim | 0 : 0; if (dimL) initDim(dimL);
    if (data) {
      // worlds saved before the new landforms regrow from their seed; their old edits would land in the wrong places
      // worlds saved before the random lands regrow from their seed; their old edits would land in the wrong places
      const old = (data.v | 0) < 5 && !data.mode, parts = String(data.mods || '').split('|');
      // the land is remade as you travel: your changes wait with their chunk and go back in when it forms
      const regrow = (data.v | 0) < 6 || !data.endless;
      if (!regrow) {
        if (data.dims && typeof data.dims === 'object') for (const k in data.dims) if (DIMP[k | 0] && (k | 0) !== dimL && data.dims[k]) DSTASH[k | 0] = data.dims[k];
        deferMods(parts[0] || ''); applyIdx(parts[2] || '', i => PLACED.add(i));
        applyPairs(parts[3] || '', (i, w) => { if (w >= 0 && w < 64 && (WTEX[w] !== undefined || w === 0)) { WMODS.set(i, w); if (w >= 8) WMODS_PLACED.add(i); const k = chunkOf(i); if (!PEND.walls.has(k)) PEND.walls.set(k, []); PEND.walls.get(k).push([i, w]); } });
        applyChips(parts[1] || ''); decodeSeen(parts[4] || ''); if (Array.isArray(data.stn)) for (const o of data.stn) if (o && o.i >= 0 && o.i < WW * WH) { const k = chunkOf(o.i); if (!PEND.stn.has(k)) PEND.stn.set(k, []); PEND.stn.get(k).push(o); }
      } else if (!old) G.regrewNote = true;
      G.worn = new Set(!old && Array.isArray(data.worn) ? data.worn.filter(id => IT[id] && IT[id].pack) : []); INV_N = packCap();
      G.gear = { head: null, body: null, legs: null, feet: null }; if (!old && Array.isArray(data.gear)) GEAR_SLOTS.forEach((s, k) => { const id = data.gear[k]; if (IT[id] && IT[id].type === 'armor' && IT[id].slot === s) G.gear[s] = { id, n: 1 }; }); GEAR_C = null; trinkLoad(!old ? data.boons : null);
      { const off = liveId(data.off); if (!old && canOffhand(off)) G.gear.off = { id: off, n: 1 }; }
      G.mast = {}; if (data.mast && typeof data.mast === 'object') for (const k in data.mast) if (STYLES[k] && isFinite(data.mast[k])) G.mast[k] = max(0, +data.mast[k]); fightLoad(data.fight, data.known); G.pairsKnown = new Set(Array.isArray(data.pairs) ? data.pairs.filter(isStyleId) : []);
      G.food = clamp(num(data.food, 100), 0, 100); G.quality = data.quality && typeof data.quality === 'object' ? data.quality : {}; G.reqs = Array.isArray(data.reqs) ? data.reqs.filter(r => r && Array.isArray(r.need) && IT[r.need[0]] && Array.isArray(r.give) && IT[r.give[0]]) : null;
      // a world from before the lands were dealt at random regrows, and you wake in it with nothing
      inv = new Array(PACK_MAX).fill(null); if (!old) (Array.isArray(data.inv) ? data.inv : []).forEach((s, i) => { if (!Array.isArray(s)) return; const id = LEGACY[s[0]] || liveId(s[0]); if (i < INV_N && IT[id]) inv[i] = { id, n: clamp(s[1] | 0, 1, IT[id].stack) }; });
      G.flags = data.flags && typeof data.flags === 'object' ? data.flags : {}; G.journal = Array.isArray(data.journal) ? data.journal.filter(j => JOURNAL[j]) : ['waking', 'forge'];
      G.echoes = new Set((Array.isArray(data.echoes) ? data.echoes : []).filter(n => isFinite(n) && echoInfo(n))); G.beasts = data.beasts && typeof data.beasts === 'object' ? data.beasts : {};
      G.lairs = new Set((Array.isArray(data.lairs) ? data.lairs : []).filter(s => typeof s === 'string')); G.bless = Array.isArray(data.bless) && BLESS[data.bless[0]] ? { k: data.bless[0], t: clamp(num(data.bless[1]), 0, BLESS_T) } : null;
      G.blessUsed = {}; if (data.blessUsed && typeof data.blessUsed === 'object') for (const k in data.blessUsed) if (isFinite(data.blessUsed[k])) G.blessUsed[k] = +data.blessUsed[k];
      G.known = new Set(Array.isArray(data.known) ? data.known : []); G.movesUsed = new Set(Array.isArray(data.used) ? data.used : []);
      G.clock = num(data.clock, .1) % 1; G.played = num(data.played); G.days = data.days !== undefined ? max(0, num(data.days)) : G.played / 600; G.curios = data.curios && typeof data.curios === 'object' && !Array.isArray(data.curios) ? data.curios : {}; G.deaths = data.deaths | 0; G.kills = data.kills | 0;
      const ids = (a, ok) => new Set((Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && ok(x)));
      G.leads = ids(data.leads, x => !!LEADS[x]); G.found = ids(data.found, () => true); G.linksKnown = ids(data.links, x => !!LINKS[x]); G.pin = LEADS[data.pin] ? data.pin : null;
      if (Array.isArray(data.respawn) && !regrow) G.respawn = { x: clamp(data.respawn[0] | 0, 1, WW - 2), y: clamp(data.respawn[1] | 0, 1, WH - 2) };
      G.cairn = regrow || old ? null : cairnLoad(data.cairn); if (G.cairn && G.cairn.dim === (DIM | 0)) G.deathAt = { x: G.cairn.x, y: G.cairn.y - 8 };   // (the ash you left, and the red X on the map)
      if (G.flags.metWick && !G.leads.size) for (const id of ['warden', 'vesper', 'keeper', 'juno', 'bram']) G.leads.add(id);
      if (old) { G.found = new Set(); G.oldNote = true; for (const k of ['gotHook', 'gotBlade', 'gotFlask', 'bramGift', 'pellTrades']) delete G.flags[k]; G.food = 100; }
    } else {
      G.cairn = null; G.worn = new Set(); G.gear = { head: null, body: null, legs: null, feet: null }; GEAR_C = null; G.mast = {}; fightLoad(null, []); trinkLoad(null); G.pairsKnown = new Set(); INV_N = packCap(); inv = new Array(PACK_MAX).fill(null);
      if (WORLD.mode === 1) { FORGE_KIT.forEach((id, i) => { if (i < INV_N && IT[id]) inv[i] = { id, n: IT[id].stack }; }); G.flags.dbl = G.flags.e2 = true; }
    }
    // make the land around the fire, and around wherever you were standing
    streamTo(SPAWN_X * T, true); if (data && data.p && num(data.p.x, -1) > 0) streamTo(num(data.p.x, 0), true); hBlazeAt(.12);   // (hBlazeAt: how far the work has come, for the fire that burns meanwhile. 16-hearth/99-blaze.js)
    for (const i of PLACED) if (chunkReadyAt(i % WW)) SUP.set(i, 99); { const xs = new Set([...PLACED].filter(i => chunkReadyAt(i % WW)).map(i => i % WW)); for (const x of xs) supRecalc(x, (([...PLACED].find(i => i % WW === x)) / WW) | 0); }
    hearthLoad(WORLD.hearth ? (data && data.town) || null : undefined);   // (the Hearth: the town as it was left, or a cold hearth)
    if (WORLD.hearth) { hLogLoad(data && data.chron); hBlazeAt(.2); }
    G.p = newPlayer(); G.fighters = [G.p]; spawnNPCs();
    if (data && data.p) { const x = num(data.p.x, -1), y = num(data.p.y, -1); if ((data.v | 0) >= 6 && data.endless && x > 0 && x < WW * T && y > 0 && y < WH * T - 40 && !boxHits(x, y, 6, 20)) { G.p.x = G.p.px = x; G.p.y = G.p.py = y; } G.p.maxhp = 100 + bonusHP(); G.p.hp = clamp(num(data.p.hp, 100), 1, G.p.maxhp); if (ARMS.includes(data.p.arm)) G.p.arm = data.p.arm; }
    for (const s of G.p.scarf) { s.x = s.ox = G.p.x + 3; s.y = s.oy = G.p.y + 5; }
    snapCam(); G.dirty = !data; updateSun();
    if (!data && WORLD.mode === 0 && !WORLD.hearth) { G.state = 'intro'; G.introI = 0; G.introT = 0; } else beginPlay(!data);
    if (G.oldNote) { G.oldNote = false; G.banner = { text: 'THE LAND HAS CHANGED', sub: 'this world regrew. you wake with nothing; your embers remain', t: 0 }; G.dirty = true; }
    else if (G.regrewNote) { G.regrewNote = false; G.banner = { text: 'THE LAND HAS CHANGED', sub: 'the world now goes on forever. your pack and embers remain', t: 0 }; G.dirty = true; }
    if (!data) saveWorld(true);
  }, 40);
}

const FORGE_KIT = ['sword', 'spear', 'fangs', 'maul', 'bow', 'nunchaku', 'steel_pick', 'steel_axe', 'steel_hammer', 'plank', 'steel_shovel', 'steel_sword', 'glass_sabre', 'ember_greataxe', 'ember_longbow', 'cutstone', 'cobble', 'beam', 'beamh', 'door',
  'ladder', 'window', 'thatch', 'torch', 'wplank', 'wcut', 'bench', 'furnace', 'anvil2', 'bloomery', 'loom', 'cauldron', 'chest', 'campfire', 'mudbrick', 'brick', 'logwall', 'platform', 'dirt', 'sand', 'gravel', 'clay', 'charge', 'waystone', 'salve', 'shuriken', 'hook', 'flask', 'frostflask', 'smoke'];
// compact codecs for the new layers: chipped tiles, built parts, back walls, the map, stations
// a dug tile keeps its crater: 64 cells at two bits each (gone, badly cracked, cracked, whole)
const B64C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function encodeChips() {
  const a = [...CHIP].filter(([i, c]) => (MAT[tiles[i]] || !chunkReadyAt(i % WW)) && c.some(v => v < 255)).sort((p, q) => p[0] - q[0]); let prev = 0;
  return a.map(([i, c]) => { let s = '', acc = 0, bits = 0; for (let k = 0; k < 64; k++) { acc = ((acc << 2) | (c[k] ? (c[k] < 120 ? 1 : c[k] < 205 ? 2 : 3) : 0)) & 0xffff; bits += 2; if (bits >= 6) { bits -= 6; s += B64C[(acc >> bits) & 63]; } } if (bits) s += B64C[(acc << (6 - bits)) & 63]; const r = (i - prev).toString(36) + ':' + s; prev = i; return r; }).join(',');
}
function applyChips(str) {
  if (!str) return; let i = 0;
  for (const s of str.split(',')) {
    const nu = s.includes(':'), [a, h] = s.split(nu ? ':' : '.'); i += parseInt(a, 36);
    if (!(i >= 0 && i < WW * WH) || !h || (!WORLD.endless && !MAT[tiles[i]])) continue;
    const c = new Uint8Array(64);
    if (nu) { if (h.length !== 22) continue; let acc = 0, bits = 0, k = 0; for (const ch of h) { const v = B64C.indexOf(ch); if (v < 0) break; acc = ((acc << 6) | v) & 0xffff; bits += 6; while (bits >= 2 && k < 64) { bits -= 2; c[k++] = [0, 80, 165, 255][(acc >> bits) & 3]; } } if (k < 64) continue; }
    else { if (h.length !== 16) continue; for (let k = 0; k < 16; k++) { const v = parseInt(h[k], 16) || 0, hp = v ? min(255, v * 16 + 15) : 0, ox = (k & 3) * 2, oy = (k >> 2) * 2; c[oy * 8 + ox] = c[oy * 8 + ox + 1] = c[(oy + 1) * 8 + ox] = c[(oy + 1) * 8 + ox + 1] = hp; } }
    CHIP.set(i, c); dirtyAt(i % WW, (i / WW) | 0);
  }
}
function encodeIdx(set) { const a = [...set].sort((p, q) => p - q); let prev = 0; return a.map(i => { const s = (i - prev).toString(36); prev = i; return s; }).join(','); }
function applyIdx(str, fn) { if (!str) return; let i = 0; for (const s of str.split(',')) { i += parseInt(s, 36); if (i >= 0 && i < WW * WH) fn(i); } }
function encodePairs(map) { const a = [...map].sort((p, q) => p[0] - q[0]); let prev = 0; return a.map(([i, v]) => { const s = (i - prev).toString(36) + '.' + v.toString(36); prev = i; return s; }).join(','); }
function applyPairs(str, fn) { if (!str) return; let i = 0; for (const s of str.split(',')) { const [a, b] = s.split('.'); i += parseInt(a, 36); if (i >= 0 && i < WW * WH) fn(i, parseInt(b, 36)); } }
function encodeStn() {
  const out = []; for (const [i, s] of STN) {
    if (tiles[i] !== s.t) continue; const o = { i, t: s.t };
    if (s.items) o.items = s.items.map(q => q ? [q.id, q.n] : 0); if (s.slots) o.slots = s.slots.map(q => q && RECIPES[q.r] ? [q.r, round(q.t), RECIPES[q.r].out || ''] : 0);
    for (const k of STN_KEYS) if (s[k] !== undefined) o[k] = typeof s[k] === 'number' ? round(s[k] * 100) / 100 : s[k];
    out.push(o);
  }
  for (const arr of PEND.stn.values()) for (const o of arr) out.push(o);
  return out;
}
function applyStn(arr) { if (Array.isArray(arr)) for (const o of arr) restoreStn(o); }
function restoreStn(o) {
  {
    if (!o || !(o.i >= 0 && o.i < WW * WH) || tiles[o.i] !== o.t) return; const s = stnState(o.i, o.t);
    if (Array.isArray(o.items) && s.items) o.items.forEach((q, k) => { const id = Array.isArray(q) ? liveId(q[0]) : null; if (k < s.items.length) s.items[k] = id && IT[id] ? { id, n: clamp(q[1] | 0, 1, IT[id].stack) } : null; });
    // a job is kept as [recipe number, time, what it makes]. A world made in the game's other branch counts its recipes differently,
    // so where the number does not make that thing, the job is found again by what it makes (among the stations that work by themselves)
    if (Array.isArray(o.slots) && s.slots) o.slots.forEach((q, k) => {
      if (k >= s.slots.length) return; let r = Array.isArray(q) ? q[0] : -1;
      if (r >= 0 && !(RECIPES[r] && (RECIPES[r].out || '') === q[2])) r = RECIPES.findIndex(R => PASSIVE[R.st] && (R.out || '') === q[2]);
      s.slots[k] = r >= 0 ? { r, t: q[1] | 0 } : null;
    });
    for (const k of STN_KEYS) if (o[k] !== undefined) s[k] = o[k];
  }
}
