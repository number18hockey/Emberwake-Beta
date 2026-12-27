// Online accounts, private towns, friend codes, and the shared market.
const ONLINE = {
  token: '', user: null, profileId: '', open: false, page: 'auth', busy: false,
  guest: false,
  role: '', code: '', revision: 0, ownRevision: 0, lastPoll: 0, saving: false, savePromise: null, pendingSnapshot: null, conflict: false,
  players: [], visitors: [], units: new Map(), permission: '', defaultPermission: 'visitor', entering: false,
  note: '', error: '', resetToken: '', market: []
};
const ONLINE_PERMISSION_LEVELS = ['spectator', 'visitor', 'adventure', 'partner'];
const onlineCanExplore = () => ONLINE.role !== 'visitor' || ONLINE_PERMISSION_LEVELS.includes(ONLINE.permission);
// (and one who came into a town by a game code as a spectator, 12-playing-together: they walk about and look on, and that is
// all. A visitor by game code keeps the map, the books and their blows: what they may not change, the town refuses them by
// name, 16-hearth/98-together.js)
const coopWatches = () => netGuest() && COOP.joined && !!WORLD.hearth && COOP.permission === 'spectator';
const onlineCanBuild = () => !coopWatches() && (ONLINE.role !== 'visitor' || ONLINE.permission === 'partner');
const onlineCanFight = () => !coopWatches() && (ONLINE.role !== 'visitor' || ['visitor', 'adventure', 'partner'].includes(ONLINE.permission));
const onlineCanSave = () => ONLINE.role !== 'visitor' || ['visitor', 'adventure', 'partner'].includes(ONLINE.permission);
function onlineSetPermission(permission) {
  const next = ONLINE_PERMISSION_LEVELS.includes(permission) ? permission : '';
  if (ONLINE.permission === next) return;
  ONLINE.permission = next;
  mouse.l = mouse.r = mouse.lp = mouse.rp = false;
  for (const k in pressed) pressed[k] = false;
  if (typeof HWD !== 'undefined') { HWD.act = null; HWD.hold = 0; HWD.abuf = HWD.rbuf = -99; }
  if (typeof TOWN !== 'undefined') TOWN.place = null;
  if (!onlineCanBuild() && typeof TOWN !== 'undefined') { closeUI(); TOWN.cmdv = false; if (typeof HARMY !== 'undefined') HARMY.wheel = null; }
  if (!onlineCanExplore() && typeof HU !== 'undefined' && HU.cmd) {
    HU.cmd.mx = HU.cmd.x; HU.cmd.my = HU.cmd.y;
  }
}

function accountApi(path, body, method) {
  const headers = { 'Content-Type': 'application/json' };
  if (ONLINE.token) headers.Authorization = 'Bearer ' + ONLINE.token;
  const apiBase = String(window.EMBERWAKE_API_BASE || '').replace(/\/+$/, '');
  return fetch((apiBase || '') + '/api/' + path, {
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store'
  }).then(async response => {
    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new Error('The online world service is not configured at this address.');
    }
    let data;
    try { data = await response.json(); }
    catch (e) { throw new Error('The account service returned an unreadable response.'); }
    if (!response.ok) {
      const error = new Error(data && typeof data.error === 'string' ? data.error : 'The account request failed.');
      error.status = response.status;
      throw error;
    }
    return data;
  }).catch(error => {
    if (error instanceof TypeError) throw new Error('Account service unavailable. Open the game from its online service.');
    throw error;
  });
}

function accountPanel() {
  if (document.getElementById('accountOverlay')) return;
  const style = document.createElement('style');
  style.textContent = `
    #accountOverlay{display:none;position:fixed;inset:0;z-index:5;align-items:center;justify-content:center;padding:16px;background:rgba(8,6,13,.86);font:14px/1.45 system-ui,sans-serif;color:#e8edf2}
    #accountOverlay.open{display:flex}
    #accountCard{box-sizing:border-box;width:min(460px,100%);max-height:100%;overflow:auto;padding:22px;background:#16121f;border:1px solid #4a4460;border-top:3px solid #ffb347;border-radius:8px;box-shadow:0 12px 50px #000b}
    #accountCard h1{margin:0 0 5px;color:#ffd35a;font:700 20px Menlo,Consolas,monospace;letter-spacing:2px}
    #accountCard h2{margin:16px 0 8px;color:#ffd35a;font:700 13px Menlo,Consolas,monospace;letter-spacing:1px}
    #accountCard p{color:#b9bdd0}
    .accountField{box-sizing:border-box;width:100%;margin:5px 0 12px;padding:10px;border:1px solid #4a4460;border-radius:4px;background:#0e0b14;color:#e8edf2;font:14px system-ui,sans-serif}
    .accountField:focus{outline:2px solid #ffb347;outline-offset:1px}
    .accountButtons{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .accountButton{border:1px solid #4a4460;border-radius:5px;padding:9px 12px;background:#262234;color:#e8edf2;font:700 12px system-ui,sans-serif;letter-spacing:.5px;cursor:pointer}
    .accountButton:hover{border-color:#ffb347;color:#fff1a8}
    .accountButton.primary{border-color:#ffb347;color:#fff1a8}
    .accountButton:disabled{opacity:.55;cursor:default}
    .accountNote{min-height:20px;margin-top:12px;color:#b9bdd0}
    .accountNote.error{color:#ff9a8a}
    .accountCheck{display:flex;align-items:center;gap:7px;color:#b9bdd0}
    .accountCode{padding:14px;border:1px dashed #ffb347;border-radius:5px;background:#100d17;color:#fff1a8;font:700 22px Menlo,Consolas,monospace;letter-spacing:4px;text-align:center;user-select:all}
    .accountVisitor{padding:10px 0;border-top:1px solid #4a4460}
    .accountVisitorName{font-weight:700;color:#fff1a8;margin-bottom:5px}
    .accountVisitorActions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .accountVisitorActions .accountField{flex:1;min-width:130px;width:auto;margin:0}
    @media(max-width:520px){#accountOverlay{padding:8px}#accountCard{padding:17px}}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'accountOverlay';
  overlay.innerHTML = `<section id="accountCard" role="dialog" aria-modal="true" aria-labelledby="accountTitle">
    <h1 id="accountTitle">EMBERWAKE</h1><p id="accountLead"></p><div id="accountBody"></div>
    <div id="accountNote" class="accountNote" role="status" aria-live="polite"></div></section>`;
  document.body.appendChild(overlay);
  window.addEventListener('keydown', e => {
    if (ONLINE.open && e.key === 'Escape' && !e.target.matches('input')) {
      if (ONLINE.page === 'host') onlineHide();
      else if (ONLINE.page === 'market') onlineMenu();
    }
  });
}

function accountNote(text, error = false) {
  const el = document.getElementById('accountNote');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('error', !!error);
}
function accountShow(page, note = '') {
  if (page === 'auth') {
    accountPanel();
    ONLINE.page = 'auth';
    ONLINE.open = true;
    document.getElementById('accountTitle').textContent = 'EMBERWAKE';
    document.getElementById('accountOverlay').classList.add('open');
    G.state = 'accounts';
    const body = document.getElementById('accountBody');
    const lead = document.getElementById('accountLead');
    lead.textContent = 'Sign in or create an account to host or join a shared top-down world.';
    body.innerHTML = `<form id="accountLogin">
      <label for="accountIdentity">Username or email</label><input class="accountField" id="accountIdentity" name="identity" autocomplete="username" required>
      <label for="accountPassword">Password</label><input class="accountField" id="accountPassword" name="password" type="password" autocomplete="current-password" required>
      <label class="accountCheck"><input id="accountRemember" type="checkbox" checked> Remember me on this device</label>
      <div class="accountButtons"><button class="accountButton primary" type="submit">SIGN IN</button><button class="accountButton" id="accountRegisterButton" type="button">CREATE ACCOUNT</button><button class="accountButton" id="accountRecoverButton" type="button">FORGOT PASSWORD?</button></div>
    </form>`;
    body.querySelector('#accountLogin').addEventListener('submit', e => { e.preventDefault(); onlineAuthenticate(false); });
    body.querySelector('#accountRegisterButton').addEventListener('click', () => accountShow('register'));
    body.querySelector('#accountRecoverButton').addEventListener('click', () => accountShow('recover'));
    accountNote(note);
    document.getElementById('accountIdentity').focus();
    return;
  }
  accountPanel();
  ONLINE.page = page;
  ONLINE.open = true;
  document.getElementById('accountTitle').textContent = ['register', 'recover', 'reset'].includes(page) ? 'EMBERWAKE' : 'SHARED WORLDS';
  document.getElementById('accountOverlay').classList.add('open');
  const body = document.getElementById('accountBody');
  const lead = document.getElementById('accountLead');
  accountNote(note);
  if (page === 'register') {
    lead.textContent = 'Choose a unique username, a recovery email, and a password of at least 8 characters.';
    body.innerHTML = `<form id="accountRegister">
      <label for="accountUsername">Username</label><input class="accountField" id="accountUsername" name="username" minlength="3" maxlength="18" pattern="[A-Za-z0-9_-]{3,18}" autocomplete="username" required>
      <label for="accountEmail">Email for password recovery</label><input class="accountField" id="accountEmail" name="email" type="email" maxlength="254" autocomplete="email" required>
      <label for="accountPassword">Password</label><input class="accountField" id="accountPassword" name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
      <label for="accountConfirm">Confirm password</label><input class="accountField" id="accountConfirm" name="confirm" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
      <label class="accountCheck"><input id="accountRemember" type="checkbox" checked> Remember me on this device</label>
      <div class="accountButtons"><button class="accountButton primary" type="submit">CREATE ACCOUNT</button><button class="accountButton" id="accountBack" type="button">BACK TO LOG IN</button></div>
    </form>`;
    body.querySelector('#accountRegister').addEventListener('submit', e => { e.preventDefault(); onlineAuthenticate(true); });
    body.querySelector('#accountBack').addEventListener('click', () => accountShow('auth'));
    body.querySelector('#accountUsername').focus();
  } else if (page === 'recover') {
    lead.textContent = 'We will email a one-time password reset link if the account is registered.';
    body.innerHTML = `<form id="accountRecover">
      <label for="accountEmail">Account email</label><input class="accountField" id="accountEmail" name="email" type="email" autocomplete="email" required>
      <div class="accountButtons"><button class="accountButton primary" type="submit">SEND RESET LINK</button><button class="accountButton" id="accountBack" type="button">BACK TO LOG IN</button></div>
    </form>`;
    body.querySelector('#accountRecover').addEventListener('submit', e => { e.preventDefault(); onlineRecover(); });
    body.querySelector('#accountBack').addEventListener('click', () => accountShow('auth'));
    body.querySelector('#accountEmail').focus();
  } else if (page === 'reset') {
    lead.textContent = 'Choose a new password for your Emberwake account.';
    body.innerHTML = `<form id="accountReset">
      <label for="accountPassword">New password</label><input class="accountField" id="accountPassword" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
      <label for="accountConfirm">Confirm new password</label><input class="accountField" id="accountConfirm" type="password" minlength="8" maxlength="128" autocomplete="new-password" required>
      <div class="accountButtons"><button class="accountButton primary" type="submit">RESET PASSWORD</button></div>
    </form>`;
    body.querySelector('#accountReset').addEventListener('submit', e => { e.preventDefault(); onlineResetPassword(); });
    body.querySelector('#accountPassword').focus();
  } else if (page === 'connecting') {
    lead.textContent = 'Connecting to shared worlds and preparing your guest profile...';
    body.replaceChildren();
  } else if (page === 'unavailable') {
    lead.textContent = 'Shared worlds are unavailable right now. Your local Hearth is still playable offline.';
    body.innerHTML = `<div class="accountButtons"><button class="accountButton primary" id="accountRetry">RETRY</button><button class="accountButton" id="accountClose">CLOSE</button></div>`;
    body.querySelector('#accountRetry').addEventListener('click', () => onlineConnect(note));
    body.querySelector('#accountClose').addEventListener('click', onlineHide);
  } else if (page === 'menu') {
    lead.textContent = ONLINE.guest
      ? `Playing as ${ONLINE.user.username}. This guest profile is saved in this browser. Choose PRIVATE WORLD to host or JOIN WORLD to enter a code.`
      : `Signed in as ${ONLINE.user.username}. Choose PRIVATE WORLD to host or JOIN WORLD to enter a code. Press P in your Hearth to share it and assign roles.`;
    body.innerHTML = `<div class="accountButtons"><button class="accountButton primary" id="accountPrivate">PRIVATE WORLD</button><button class="accountButton primary" id="accountJoin">JOIN WORLD</button></div>
      <div id="accountJoinForm" hidden><h2>JOIN WORLD</h2><label for="accountCode">World code</label><input class="accountField" id="accountCode" maxlength="12" autocomplete="off" placeholder="12-character code"><div class="accountButtons"><button class="accountButton primary" id="accountJoinSubmit">JOIN</button><button class="accountButton" id="accountJoinBack">BACK</button></div></div>
      <div class="accountButtons"><button class="accountButton" id="accountMenuClose">CLOSE</button></div>`;
    body.querySelector('#accountPrivate').addEventListener('click', onlinePrivateTown);
    body.querySelector('#accountJoin').addEventListener('click', () => { body.querySelector('#accountJoinForm').hidden = false; body.querySelector('#accountJoin').hidden = true; body.querySelector('#accountCode').focus(); });
    body.querySelector('#accountJoinBack').addEventListener('click', () => { body.querySelector('#accountJoinForm').hidden = true; body.querySelector('#accountJoin').hidden = false; });
    body.querySelector('#accountJoinSubmit').addEventListener('click', onlineJoinTown);
    body.querySelector('#accountMenuClose').addEventListener('click', onlineHide);
  } else if (page === 'host') {
    lead.textContent = 'Share this code. Anyone who joins waits until you assign them a role.';
    body.innerHTML = `<div class="accountCode" id="accountHostCode"></div><div class="accountButtons"><button class="accountButton" id="accountCopyCode">COPY CODE</button><button class="accountButton primary" id="accountCloseHost">CLOSE SESSION</button></div><h2>PEOPLE IN YOUR TOWN</h2><div id="accountVisitors"></div>`;
    body.querySelector('#accountHostCode').textContent = ONLINE.code;
    body.querySelector('#accountCopyCode').addEventListener('click', () => copyText(ONLINE.code, 'code'));
    body.querySelector('#accountCloseHost').addEventListener('click', onlineCloseHost);
    onlineRenderVisitors();
  } else if (page === 'waiting') {
    lead.textContent = 'Your request has reached the host. You can enter the world after they assign you a role.';
    body.innerHTML = `<div class="accountButtons"><button class="accountButton" id="accountCancelJoin">CANCEL REQUEST</button></div>`;
    body.querySelector('#accountCancelJoin').addEventListener('click', onlineLeaveTown);
  } else if (page === 'market') {
    onlineMarketDraw(body, lead);
  }
}
function onlineRenderVisitors() {
  const list = document.getElementById('accountVisitors');
  if (!list) return;
  list.replaceChildren();
  if (!ONLINE.visitors.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No one has joined or is waiting yet.';
    list.appendChild(empty);
    return;
  }
  for (const visitor of ONLINE.visitors) {
    const row = document.createElement('div');
    row.className = 'accountVisitor';
    const name = document.createElement('div');
    name.className = 'accountVisitorName';
    name.textContent = visitor.username + (visitor.permission ? '' : ' — waiting for permission');
    const actions = document.createElement('div');
    actions.className = 'accountVisitorActions';
    const select = document.createElement('select');
    select.className = 'accountField';
    for (const [value, label] of [['spectator', 'SPECTATOR — WANDER ONLY'], ['visitor', 'VISITOR — HUNT & GATHER'], ['partner', 'PARTNER — FULL ACCESS']]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.appendChild(option);
    }
    select.value = visitor.permission || 'spectator';
    const grant = document.createElement('button');
    grant.className = 'accountButton primary';
    grant.textContent = visitor.permission ? 'UPDATE' : 'GRANT';
    grant.addEventListener('click', () => onlineSetTownPermission(visitor.id, select.value));
    const deny = document.createElement('button');
    deny.className = 'accountButton';
    deny.textContent = visitor.permission ? 'REVOKE' : 'DENY';
    deny.addEventListener('click', () => onlineSetTownPermission(visitor.id, 'deny'));
    actions.append(select, grant, deny);
    row.append(name, actions);
    list.appendChild(row);
  }
}
function onlineHide() {
  ONLINE.open = false;
  document.getElementById('accountOverlay')?.classList.remove('open');
}
function onlineMenu(note = '') { accountShow('menu', note); }
async function onlineConnect(note = '') {
  if (ONLINE.busy) return;
  ONLINE.busy = true;
  accountShow('connecting', note);
  try {
    if (!ONLINE.token) {
      const session = await accountApi('guest', {});
      ONLINE.token = session.token;
      ONLINE.user = session.user;
      ONLINE.guest = true;
      onlineTokenStore(true);
    } else if (!ONLINE.user) {
      await onlineEnsureProfileFromSession();
    }
    await onlineEnsureProfile();
    onlineMenu(note);
  } catch (e) {
    accountShow('unavailable', e.message);
  } finally {
    ONLINE.busy = false;
  }
}
function onlineTokenStore(remember) {
  try {
    if (remember) { localStorage.setItem('ew.account.token', ONLINE.token); sessionStorage.removeItem('ew.account.token'); }
    else { sessionStorage.setItem('ew.account.token', ONLINE.token); localStorage.removeItem('ew.account.token'); }
  } catch (e) { accountNote('This browser cannot remember the session. You can still play until the page closes.', true); }
}
function onlineReadToken() {
  try { return localStorage.getItem('ew.account.token') || sessionStorage.getItem('ew.account.token') || ''; }
  catch (e) { return ''; }
}
async function onlineRefreshWorldIndex() {
  const result = await accountApi('worlds');
  SAVE.list = readLocalIndex();
  for (const meta of result.worlds || []) {
    if (!meta || typeof meta.id !== 'string') continue;
    SAVE.revisions[meta.id] = meta.revision | 0;
    const index = SAVE.list.findIndex(local => local.id === meta.id);
    if (index < 0) SAVE.list.push(Object.assign({}, meta, { cloud: true }));
    else if ((meta.savedAt || 0) > (SAVE.list[index].savedAt || 0)) SAVE.list[index] = Object.assign({}, meta, { cloud: true });
    else SAVE.list[index].cloud = true;
  }
  SAVE.api = true; SAVE.status = 'cloud'; sortWorlds(); writeLocalIndex();
}
async function onlineOpenRequestedWorld() {
  const params = new URLSearchParams(location.search);
  const worldId = params.get('worldId'), galleryId = params.get('galleryWorld');
  if (!worldId && !galleryId) return false;
  if (!ONLINE.token) {
    accountShow('auth', 'Sign in to open or copy this account world.');
    return true;
  }
  try {
    await onlineRefreshWorldIndex();
    if (worldId) {
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(worldId)) throw new Error('That world link is invalid.');
      const meta = SAVE.list.find(world => world.id === worldId);
      if (!meta) throw new Error('That cloud world was not found on this account.');
      history.replaceState(null, '', location.pathname);
      await openWorld(meta);
      return true;
    }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(galleryId)) throw new Error('That gallery link is invalid.');
    const published = await accountApi('worlds/gallery/' + encodeURIComponent(galleryId));
    const copy = Object.assign({}, published.snapshot);
    const id = Date.now().toString(36) + ((Math.random() * 46656) | 0).toString(36);
    copy.id = id;
    copy.name = ((copy.name || 'Untitled world') + ' (copy)').slice(0, 60);
    copy.savedAt = Date.now();
    copy.gcode = sigWorldCode();
    const meta = {
      id, name: copy.name, seed: copy.seed, size: copy.size, shape: copy.shape,
      mode: copy.mode, skin: copy.skin, e: copy.e, v: copy.v,
      endless: copy.endless, savedAt: copy.savedAt, played: copy.played,
      gcode: copy.gcode, land: copy.land, dimv: copy.dimv,
      hearth: copy.hearth ? 1 : 0
    };
    SAVE.list.unshift(meta); sortWorlds();
    if (!LS.set(profileKey('w.' + id), JSON.stringify(copy)) ||
        !LS.set(profileKey('index'), JSON.stringify(SAVE.list))) {
      throw new Error('This browser could not store the copied world. Free some storage and try again.');
    }
    try {
      const saved = await accountApi('worlds/save', { snapshot: copy, revision: 0 });
      SAVE.revisions[id] = saved.revision | 0;
      meta.cloud = true;
    } catch (error) {
      SAVE.status = 'local';
      SAVE.note = 'The copy is saved in this browser, but cloud sync failed.';
      console.warn(SAVE.note, error.message);
    }
    history.replaceState(null, '', location.pathname);
    await openWorld(meta);
    return true;
  } catch (error) {
    accountShow('menu', error.message);
    return true;
  }
}
async function onlineAuthenticate(create) {
  if (ONLINE.busy) return;
  const get = id => document.getElementById(id)?.value || '';
  const password = get('accountPassword');
  if (create && password !== get('accountConfirm')) { accountNote('The passwords do not match.', true); return; }
  ONLINE.busy = true;
  accountNote(create ? 'Creating account...' : 'Signing in...');
  try {
    const body = create
      ? { username: get('accountUsername').trim(), email: get('accountEmail').trim(), password }
      : { username: get('accountIdentity').trim(), password };
    const result = await accountApi(create ? 'register' : 'login', body);
    ONLINE.token = result.token; ONLINE.user = result.user;
    ONLINE.guest = false;
    onlineTokenStore(document.getElementById('accountRemember')?.checked !== false);
    document.getElementById('accountPassword').value = '';
    document.getElementById('accountConfirm')?.value && (document.getElementById('accountConfirm').value = '');
    await onlineEnsureProfile();
    if (!(await onlineOpenRequestedWorld())) onlineMenu(create ? 'Account created.' : 'Welcome back.');
  } catch (e) { accountNote(e.message, true); }
  finally { ONLINE.busy = false; }
}
async function onlineRecover() {
  try {
    accountNote('Requesting a reset link...');
    const result = await accountApi('password/forgot', { email: document.getElementById('accountEmail').value.trim() });
    accountNote(result.message || 'If an account matches, a reset link will be sent.');
  } catch (e) { accountNote(e.message, true); }
}
async function onlineResetPassword() {
  const password = document.getElementById('accountPassword').value;
  if (password !== document.getElementById('accountConfirm').value) { accountNote('The passwords do not match.', true); return; }
  try {
    await accountApi('password/reset', { token: ONLINE.resetToken, password });
    ONLINE.resetToken = '';
    history.replaceState(null, '', location.pathname);
    accountShow('auth', 'Password reset. Sign in with your new password.');
  } catch (e) { accountNote(e.message, true); }
}
async function onlineEnsureProfile() {
  const key = ONLINE.user.username.toLowerCase();
  ONLINE.profileId = 'online-' + key;
  const result = await accountApi('profile');
  let profile = ACCOUNT.profiles.find(p => p.id === ONLINE.profileId);
  if (!profile) {
    profile = { id: ONLINE.profileId, name: ONLINE.user.username, skin: 0, hat: 0, trail: 0 };
    ACCOUNT.profiles.push(profile);
    if (!writeAccountProfiles()) throw new Error('Could not save this account profile in the browser.');
  }
  profile.skin = clamp(result.profile.equipped.skin | 0, 0, SKINS.length - 1);
  profile.hat = clamp(result.profile.equipped.hat | 0, 0, 3);
  if (!accountSwitch(profile.id)) throw new Error('Could not activate this account profile.');
}
function onlineClearPlayers() {
  for (const u of ONLINE.units.values()) u.gone = true;
  ONLINE.units.clear();
  ONLINE.players = [];
}
async function onlineStart() {
  const reset = new URLSearchParams(location.search).get('reset');
  if (reset) { ONLINE.resetToken = reset; accountShow('reset'); return; }
  const token = onlineReadToken();
  if (!token) {
    if (new URLSearchParams(location.search).has('worldId') || new URLSearchParams(location.search).has('galleryWorld')) accountShow('auth', 'Sign in to open or copy this account world.');
    else onlineHide();
    return;
  }
  ONLINE.token = token;
  try {
    await onlineEnsureProfileFromSession();
    const ownTown = await accountApi('town');
    ONLINE.revision = ONLINE.ownRevision = ownTown.revision | 0;
    let active = null;
    try { active = await accountApi('town/session'); } catch (e) { }
    if (active && active.role === 'host') { ONLINE.role = 'host'; ONLINE.code = active.code; }
    if (active && active.role === 'visitor') {
      ONLINE.role = 'visitor'; ONLINE.code = active.code; ONLINE.revision = active.revision | 0;
      ONLINE.players = active.players || []; ONLINE.units.clear();
      onlineSetPermission(active.permission);
      if (active.status === 'approved' && active.snapshot?.town) await onlineEnterTown(active);
      else accountShow('waiting');
      return;
    }
    if (!(await onlineOpenRequestedWorld())) onlineHide();
  } catch (e) {
    ONLINE.token = ''; ONLINE.user = null;
    try { localStorage.removeItem('ew.account.token'); sessionStorage.removeItem('ew.account.token'); } catch (err) { }
    ONLINE.guest = false;
    onlineHide();
  }
}
async function onlineEnsureProfileFromSession() {
  const user = await accountApi('me');
  ONLINE.user = user.user;
  ONLINE.guest = user.user.username.startsWith('Guest_');
  await onlineEnsureProfile();
}
async function onlinePrivateTown() {
  if (ONLINE.busy) return;
  ONLINE.busy = true;
  accountNote('Loading your private town...');
  try {
    const remote = await accountApi('town');
    ONLINE.role = ONLINE.role === 'host' ? 'host' : 'owner'; ONLINE.code = ONLINE.role === 'host' ? ONLINE.code : ''; ONLINE.revision = ONLINE.ownRevision = remote.revision | 0;
    onlineSetPermission('');
    onlineClearPlayers();
    await onlineEnsureProfile();
    onlineHide();
    const data = remote.snapshot;
    if (data && data.id && data.hearth && data.town) hearthOpen({ id: data.id, name: data.name }, data);
    else hearthFresh();
  } catch (e) { accountNote(e.message, true); }
  finally { ONLINE.busy = false; }
}
async function onlineEnterTown(session) {
  if (ONLINE.entering || !session.snapshot?.town) return;
  ONLINE.entering = true;
  ONLINE.code = session.code;
  ONLINE.revision = session.revision | 0;
  ONLINE.players = session.players || [];
  onlineSetPermission(session.permission);
  try {
    await onlineEnsureProfile();
    onlineHide();
    await hearthOpen({ id: session.snapshot.id, name: session.snapshot.name }, session.snapshot);
  } finally { ONLINE.entering = false; }
}
async function onlineJoinTown() {
  if (ONLINE.busy) return;
  const code = document.getElementById('accountCode').value.trim().toUpperCase();
  ONLINE.busy = true;
  accountNote('Checking invitation...');
  try {
    await accountApi('town/join', { code });
    const session = await accountApi('town/session');
    if (session.role !== 'visitor') throw new Error('The invitation did not open a town session.');
    ONLINE.role = 'visitor'; ONLINE.entering = false; ONLINE.units.clear();
    ONLINE.players = session.players || [];
    onlineSetPermission(session.permission);
    if (session.status === 'approved' && session.snapshot?.town) await onlineEnterTown(session);
    else accountShow('waiting');
  } catch (e) { accountNote(e.message, true); }
  finally { ONLINE.busy = false; }
}
async function onlineHost() {
  if (!['owner', 'host'].includes(ONLINE.role) || !WORLD.hearth || ONLINE.role === 'visitor') return;
  if (ONLINE.role === 'host') { accountShow('host'); return; }
  try {
    const result = await accountApi('town/host', { permission: ONLINE.defaultPermission });
    ONLINE.code = result.code; ONLINE.role = 'host';
    const session = await accountApi('town/session');
    ONLINE.visitors = session.visitors || [];
    accountShow('host');
  } catch (e) { accountShow('menu', e.message); }
}
async function onlineSetTownPermission(userId, permission) {
  try {
    await accountApi('town/permission', { userId, permission });
    if (permission === 'deny') ONLINE.visitors = ONLINE.visitors.filter(visitor => visitor.id !== userId);
    else {
      const visitor = ONLINE.visitors.find(row => row.id === userId);
      if (visitor) visitor.permission = permission;
    }
    accountNote(permission === 'deny' ? 'Access removed.' : 'Permission updated.');
    onlineRenderVisitors();
  } catch (e) { accountNote(e.message, true); }
}
async function onlineCloseHost() {
  try {
    if (G.state === 'play' && WORLD.hearth) saveWorld(true);
    if (ONLINE.savePromise && !(await ONLINE.savePromise)) throw new Error('The town did not save. Try again before closing the session.');
    await accountApi('town/host/close', {});
    ONLINE.role = 'owner'; ONLINE.code = '';
    ONLINE.visitors = [];
    onlineClearPlayers();
    onlineHide();
  } catch (e) { accountNote(e.message, true); }
}
async function onlineLeaveTown() {
  if (G.state === 'play' && WORLD.hearth) saveWorld(true);
  if (ONLINE.savePromise && !(await ONLINE.savePromise)) {
    accountShow('menu', 'The town did not save. Try again before leaving the session.');
    return;
  }
  try { await accountApi('town/leave', {}); }
  catch (e) { console.warn('Town leave request failed:', e); }
  ONLINE.role = '';
  ONLINE.code = '';
  ONLINE.entering = false;
  onlineSetPermission('');
  onlineClearPlayers();
  ONLINE.conflict = false;
  WORLD.guest = true;
  WORLD.hearth = 0;
  quitToTitle();
  onlineMenu();
}
async function onlineLogout() {
  if (ONLINE.busy) return;
  ONLINE.busy = true;
  try {
    if (ONLINE.role === 'host') await accountApi('town/host/close', {});
    else if (ONLINE.role === 'visitor') await accountApi('town/leave', {});
    await accountApi('logout', {});
  } catch (e) { accountNote(e.message, true); ONLINE.busy = false; return; }
  try { localStorage.removeItem('ew.account.token'); sessionStorage.removeItem('ew.account.token'); } catch (e) { }
  ONLINE.token = ''; ONLINE.user = null; ONLINE.role = ''; ONLINE.code = '';
  ONLINE.guest = false;
  ONLINE.visitors = []; ONLINE.entering = false; onlineSetPermission('');
  onlineClearPlayers();
  ONLINE.busy = false;
  await onlineConnect('Started a new guest profile.');
}
function onlineSaveTown(snapshot) {
  if (!ONLINE.token || !WORLD.hearth || ONLINE.conflict || !onlineCanSave()) return Promise.resolve(false);
  ONLINE.pendingSnapshot = snapshot;
  ONLINE.saveFailed = false;
  if (ONLINE.saving) return ONLINE.savePromise || Promise.resolve(false);
  ONLINE.saving = true;
  ONLINE.savePromise = (async () => {
    try {
      while (ONLINE.pendingSnapshot && !ONLINE.conflict) {
        const next = ONLINE.pendingSnapshot;
        ONLINE.pendingSnapshot = null;
        try {
          const route = ONLINE.role === 'visitor' ? 'town/session/save' : 'town/save';
          const result = await accountApi(route, { snapshot: next, revision: ONLINE.revision, code: ONLINE.code });
          ONLINE.revision = result.revision | 0;
          if (ONLINE.role !== 'visitor') ONLINE.ownRevision = ONLINE.revision;
          ONLINE.saveFailed = false;
        } catch (e) {
          ONLINE.saveFailed = true;
          if (e.message.includes('changed since it was loaded')) {
            ONLINE.conflict = true;
            ONLINE.pendingSnapshot = null;
            accountShow('menu', 'Town changed on another device. Reopen it to avoid overwriting newer progress.');
          } else {
            G.dirty = true;
            console.warn('Town save failed:', e.message);
          }
        }
      }
      return !ONLINE.saveFailed && !ONLINE.conflict;
    } finally {
      ONLINE.saving = false;
      ONLINE.savePromise = null;
    }
  })();
  return ONLINE.savePromise;
}
async function onlinePoll() {
  if (!ONLINE.token || !['host', 'visitor'].includes(ONLINE.role) || ONLINE.saving) return;
  try {
    const session = await accountApi('town/session');
    ONLINE.players = session.players || [];
    if (ONLINE.role === 'host') {
      const visitors = session.visitors || [];
      if (JSON.stringify(visitors) !== JSON.stringify(ONLINE.visitors)) {
        ONLINE.visitors = visitors;
        if (ONLINE.open && ONLINE.page === 'host') onlineRenderVisitors();
      }
    } else if (ONLINE.role === 'visitor') {
      onlineSetPermission(session.permission);
      if (session.status !== 'approved' || !session.snapshot?.town) {
        if (!(G.state === 'play' && WORLD.hearth) && (!ONLINE.open || ONLINE.page !== 'waiting')) accountShow('waiting');
        return;
      }
      if (!(G.state === 'play' && WORLD.hearth)) { await onlineEnterTown(session); return; }
    }
    onlineUpdatePlayers();
    if (session.revision > ONLINE.revision && session.snapshot?.town && G.state === 'play' && WORLD.hearth) {
      if (!G.dirty) { onlineApplyTown(session.snapshot); ONLINE.revision = session.revision | 0; onlineUpdatePlayers(); }
    }
  } catch (e) {
    if (ONLINE.role === 'visitor' && /not connected|no longer connected|expired/i.test(e.message)) {
      ONLINE.role = ''; ONLINE.code = ''; onlineClearPlayers(); WORLD.guest = true; quitToTitle(); onlineMenu('The host session ended. You have returned to the main menu.');
    } else if (ONLINE.role === 'host' && /expired/i.test(e.message)) {
      ONLINE.role = 'owner'; ONLINE.code = '';
      onlineClearPlayers();
    }
  }
}
async function onlinePlayerPulse() {
  if (!ONLINE.token || !['host', 'visitor'].includes(ONLINE.role) || !WORLD.hearth || !HU.cmd) return;
  const u = HU.cmd;
  try {
    await accountApi('town/player', {
      code: ONLINE.code, x: u.x, y: u.y, skin: G.skin | 0,
      hat: ACCOUNT.profiles.find(p => p.id === ONLINE.profileId)?.hat | 0
    });
  } catch (e) {
    if (ONLINE.role === 'visitor' && /session|connected|unavailable/i.test(e.message)) onlinePoll();
  }
}
async function onlinePeerPoll() {
  if (!ONLINE.token || !['host', 'visitor'].includes(ONLINE.role) || !WORLD.hearth) return;
  try {
    const result = await accountApi('town/players');
    ONLINE.players = result.players || [];
    onlineUpdatePlayers();
  } catch (e) {
    if (ONLINE.role === 'visitor' && /not connected|no longer connected|expired/i.test(e.message)) onlinePoll();
  }
}
function onlineUpdatePlayers() {
  if (!WORLD.hearth || !Array.isArray(ONLINE.players)) return;
  const seen = new Set();
  for (const p of ONLINE.players) {
    if (!p || typeof p.username !== 'string' || p.username.toLowerCase() === ONLINE.user?.username.toLowerCase()) continue;
    const id = String(p.id);
    seen.add(id);
    let u = ONLINE.units.get(id);
    if (!u) {
      u = hUnit({
        team: 0, x: Number(p.x), y: Number(p.y), r: 4, hp: 100, maxhp: 100,
        spd: 0, ghost: p.permission === 'spectator', onlineRemote: true, netX: Number(p.x), netY: Number(p.y),
        name: p.username, onlineName: p.username,
        look: hLookMan(SK[clamp(p.skin | 0, 0, SKINS.length - 1)] || SK[0], null, null, { kit: 'sword', hat: clamp(p.hat | 0, 0, 3) })
      });
      ONLINE.units.set(id, u);
    }
    if (!HU.list.includes(u)) HU.list.push(u);
    u.netX = Number(p.x); u.netY = Number(p.y);
    u.ghost = p.permission === 'spectator';
    if (u.netX < u.x - .1) u.face = -1;
    else if (u.netX > u.x + .1) u.face = 1;
    u.name = u.onlineName = p.username;
    u.look = hLookMan(SK[clamp(p.skin | 0, 0, SKINS.length - 1)] || SK[0], null, null, { kit: 'sword', hat: clamp(p.hat | 0, 0, 3) });
  }
  for (const [id, u] of ONLINE.units) if (!seen.has(id)) { u.gone = true; ONLINE.units.delete(id); }
}
function onlineApplyTown(snapshot) {
  if (!snapshot?.town || !WORLD.hearth) return;
  const player = HU.cmd && { x: HU.cmd.x, y: HU.cmd.y, hp: HU.cmd.hp };
  try {
    hearthLoad(snapshot.town);
    if (Number.isFinite(snapshot.clock)) G.clock = ((snapshot.clock % 1) + 1) % 1;
    if (Number.isFinite(snapshot.days)) G.days = Math.max(0, snapshot.days);
    if (Number.isFinite(snapshot.played)) G.played = Math.max(0, snapshot.played);
    hearthBegin(false);
    if (player && HU.cmd) { HU.cmd.x = HU.cmd.px = player.x; HU.cmd.y = HU.cmd.py = player.y; HU.cmd.hp = player.hp; }
    G.dirty = false;
  } catch (e) { console.warn('Could not apply a shared town update:', e); }
}
async function onlineMarket() {
  try {
    const result = await accountApi('market');
    ONLINE.market = result.listings;
    accountShow('market');
  } catch (e) { accountShow('menu', e.message); }
}
function onlineMarketDraw(body, lead) {
  lead.textContent = 'One marketplace shared by every private town.';
  const rows = Array.isArray(ONLINE.market) ? ONLINE.market : [];
  body.innerHTML = `<div id="marketRows"></div><h2>LIST TOWN RESOURCES</h2>
    <label for="marketItem">Resource</label><select class="accountField" id="marketItem">${HRES.map(r => `<option value="${r}">${r}</option>`).join('')}</select>
    <label for="marketQty">Quantity</label><input class="accountField" id="marketQty" type="number" min="1" max="100000" value="1">
    <label for="marketPrice">Price per item</label><input class="accountField" id="marketPrice" type="number" min="1" max="1000000" value="1">
    <div class="accountButtons"><button class="accountButton primary" id="marketList">LIST</button><button class="accountButton" id="marketBack">BACK</button></div>`;
  const container = body.querySelector('#marketRows');
  if (!rows.length) container.textContent = 'No active listings.';
  for (const item of rows) {
    const row = document.createElement('div'); row.className = 'accountButtons';
    const label = document.createElement('span'); label.textContent = `${item.item_name} ×${item.stock} · ${item.unit_price} coins each · ${item.seller}`; row.appendChild(label);
    const buy = document.createElement('button'); buy.className = 'accountButton'; buy.textContent = 'BUY 1';
    buy.addEventListener('click', () => onlineBuy(item.id)); row.appendChild(buy); container.appendChild(row);
  }
  body.querySelector('#marketList').addEventListener('click', onlineMarketList);
  body.querySelector('#marketBack').addEventListener('click', onlineMenu);
}
async function onlineMarketList() {
  try {
    const result = await accountApi('market/list', {
      itemId: document.getElementById('marketItem').value,
      itemName: document.getElementById('marketItem').selectedOptions[0].textContent,
      stock: Number(document.getElementById('marketQty').value),
      unitPrice: Number(document.getElementById('marketPrice').value),
      revision: ONLINE.ownRevision
    });
    ONLINE.ownRevision = result.townRevision | 0;
    if (HS && HS.stock && ONLINE.role !== 'visitor') HS.stock[document.getElementById('marketItem').value] -= Number(document.getElementById('marketQty').value);
    await onlineMarket();
  } catch (e) { accountNote(e.message, true); }
}
async function onlineBuy(listingId) {
  try {
    const requestKey = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const item = ONLINE.market.find(row => row.id === listingId);
    const result = await accountApi('market/buy', { listingId, quantity: 1, requestKey });
    ONLINE.ownRevision = result.townRevision | 0;
    if (HS && item && HS.stock && ONLINE.role !== 'visitor') HS.stock[item.item_id] = (HS.stock[item.item_id] || 0) + 1;
    await onlineMarket();
  } catch (e) { accountNote(e.message, true); }
}
window.setInterval(() => { if (ONLINE.token && ONLINE.role) onlinePoll(); }, 2500);
window.setInterval(onlinePlayerPulse, 400);
window.setInterval(onlinePeerPoll, 600);
window.addEventListener('load', () => { onlineStart(); }, { once: true });
