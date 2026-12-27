// ============================================================
//  Touch: a stick to move, a few buttons, and fingers on the world
//  and the panels themselves. On a computer with a mouse none of
//  this does anything. (The buttons and their look are in build.py's
//  page; the first version of this is Hakerfire1234's.)
// ============================================================
const mobileControls = document.getElementById('mobileControls'), mobileTextInput = document.getElementById('mobileTextInput');
const movePad = document.getElementById('movePad'), moveKnob = document.getElementById('moveKnob');
let stickPointer = null, canvasTouchPointer = null, touchAim = false, touchTap = null, touchDash = false;
const TSTICK = [0, 0];   // where the thumb holds the stick, each way from -1 to 1 (the Hearth walks by it: every way, not only left and right)
if (mobileDevice) document.documentElement.classList.add('touch');
// ---------------- small screens ----------------
// a label wider than its box is drawn smaller, and a field shows the end of what is typed. A computer draws both as it always did.
function touchFit(label, w) { return mobileDevice ? min(1, max(1, w) / max(1, textW(label))) : 1; }
function touchTail(v, w) {
  if (!mobileDevice || !v || textW(v) <= w) return v;
  let i = v.length - 1; while (i > 0 && textW(v.slice(i - 1)) <= w) i--;
  return v.slice(i);
}
// ---------------- typing: an unseen text box brings up the phone's keyboard ----------------
// It follows whichever field the game has in hand (UI.focus). What is typed there is held to the same letters and
// the same lengths as the keys of a keyboard are (the keydown handler in 1-main.js).
const secretKey = key => key === 'accountPassword' || key === 'accountConfirm';
function focusMobileText(key) {
  if (!mobileDevice) return;
  if (!key || G.state === 'play') { mobileTextInput.blur(); return; }
  if (document.activeElement === mobileTextInput && mobileTextInput.dataset.formKey === key) return;
  // a password brings up the phone's password keyboard (and its password manager); the keyboard's own key reads
  // 'next' while there is another field to go to, else 'go' (both handled below)
  const secret = secretKey(key), L = KIT.fieldsPrev, i = L.indexOf(key);
  mobileTextInput.type = secret ? 'password' : 'text';
  mobileTextInput.setAttribute('autocomplete', secret ? (key === 'accountPassword' && ACCOUNT.form === 'list' && accountDoorState(accountChosen()) === 'sign' ? 'current-password' : 'new-password') : 'off');
  mobileTextInput.enterKeyHint = i >= 0 && i + 1 < L.length ? 'next' : 'go';
  mobileTextInput.dataset.formKey = key; mobileTextInput.value = FORM[key] || ''; mobileTextInput.focus({ preventScroll: true });
}
mobileTextInput.addEventListener('input', () => {
  const key = mobileTextInput.dataset.formKey; if (!key || UI.focus !== key) return;
  // (the account's name and password follow the same rules as on a keyboard: a password may hold any printable character)
  const secret = secretKey(key), lim = secret ? 64 : key === 'name' ? 24 : key === 'seed' || key === 'accountName' ? 18 : key === 'gcode' ? 10 : 12;
  const kept = [...mobileTextInput.value].filter(ch => secret ? !/[\u0000-\u001f]/.test(ch) : /[A-Za-z0-9 _\-'.]/.test(ch)).join('').slice(0, lim);
  const v = key === 'nick' ? kept.toUpperCase() : key === 'code' ? kept.toLowerCase() : kept;
  FORM[key] = v; if (mobileTextInput.value !== v) mobileTextInput.value = v; kitTyped(key);
});
// the phone keyboard's Go (Enter) runs the form's main button, its next (Tab) goes to the next field
mobileTextInput.addEventListener('keydown', e => {
  KIT.caps = !!(e.getModifierState && e.getModifierState('CapsLock'));
  if (e.key === 'Enter') { e.preventDefault(); const go = G.state !== 'play' && KIT.mainPrev; UI.focus = null; mobileTextInput.blur(); if (go) { go(); if (UI.focus) focusMobileText(UI.focus); } }
  else if (e.key === 'Tab') { e.preventDefault(); const nx = kitNextField(e.shiftKey); UI.focus = nx; if (nx) { KIT.focus = 'field:' + nx; focusMobileText(nx); } else mobileTextInput.blur(); }
  else if (e.key === 'Escape') { e.preventDefault(); UI.focus = null; mobileTextInput.blur(); }
});
// ---------------- the stick ----------------
function virtualKey(code, down) { if (down && !keys[code]) pressed[code] = true; keys[code] = down; }
function clearMobileInput() {
  stickPointer = null; moveKnob.style.transform = 'translate(-50%,-50%)'; touchAim = false; TSTICK[0] = TSTICK[1] = 0;
  for (const k of ['KeyA', 'KeyD', 'ArrowDown', 'Space', 'KeyF']) keys[k] = false;
  mouse.l = mouse.r = false;
  document.querySelectorAll('#mobileControls .pressed').forEach(el => el.classList.remove('pressed'));
}
function updateStick(e) {
  const r = movePad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, radius = r.width * .34;
  let dx = clamp((e.clientX - cx) / radius, -1, 1), dy = clamp((e.clientY - cy) / radius, -1, 1), d = hypot(dx, dy);
  if (d < .2) dx = dy = 0;
  else if (d > 1) { dx /= d; dy /= d; }
  TSTICK[0] = dx; TSTICK[1] = dy;
  moveKnob.style.transform = `translate(calc(-50% + ${round(dx * radius)}px), calc(-50% + ${round(dy * radius)}px))`;
  if (WORLD.hearth && G.state === 'play') return;   // (the Hearth reads the stick itself)
  virtualKey('KeyA', dx < -.22); virtualKey('KeyD', dx > .22); virtualKey('ArrowDown', dy > .48);
}
movePad.addEventListener('pointerdown', e => { e.preventDefault(); stickPointer = e.pointerId; movePad.setPointerCapture(e.pointerId); audioInit(); updateStick(e); });
movePad.addEventListener('pointermove', e => { if (e.pointerId === stickPointer) { e.preventDefault(); updateStick(e); } });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) movePad.addEventListener(type, e => {
  if (e.pointerId !== stickPointer) return;
  stickPointer = null; moveKnob.style.transform = 'translate(-50%,-50%)'; TSTICK[0] = TSTICK[1] = 0;
  virtualKey('KeyA', false); virtualKey('KeyD', false); virtualKey('ArrowDown', false);
});
// ---------------- the buttons ----------------
function bindTouchButton(id, down, up) {
  const el = document.getElementById(id); let pointer = null;
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); pointer = e.pointerId; el.setPointerCapture(e.pointerId); el.classList.add('pressed'); audioInit();
    if (AC && AC.state === 'suspended') AC.resume(); down();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, e => {
    if (e.pointerId !== pointer) return;
    pointer = null; el.classList.remove('pressed'); if (up) up();
  });
}
// the attack buttons strike at whoever is in front of you, or straight ahead; a finger on the world aims where it points
function mobileAim() {
  if (WORLD.hearth) { hTouchAim(); return; }   // (the Hearth's warden looks to whoever of theirs is nearest)
  if (!G.p || (!mouse.l && !mouse.r)) return; const p = G.p, fc = p.face || 1; let best = null, bd = 64;
  for (const e of p.foes || []) { if (e.dead || e.noHit) continue; const dx = e.x + e.w / 2 - p.x - 3, dy = e.y + e.h / 2 - p.y - 10, d = hypot(dx, dy); if (d < bd && abs(dy) < 40 && (dx * fc > 0 || abs(dx) < 14)) { bd = d; best = e; } }
  mouse.x = clamp(((best ? best.x + best.w / 2 : p.x + 3 + fc * 40) - G.rcx) * VS.s, 0, VS.W);
  mouse.y = clamp(((best ? best.y + best.h / 2 : p.y + 8) - G.rcy) * VS.s, 0, VS.H);
  mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui; mouse.wx = mouse.x / VS.s + G.rcx; mouse.wy = mouse.y / VS.s + G.rcy;
}
// a key of the keyboard, pressed and let go
function tapKey(code) { for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code, key: code.startsWith('Key') ? code[3].toLowerCase() : code })); }
const touchPlay = () => G.state === 'play' && !UI.open;
// LIGHT and HEAVY are the two mouse buttons: one press is one blow on the beat, and holding one down strikes no more than a held mouse button does
bindTouchButton('attackLight', () => { if (touchPlay()) { touchAim = true; mouse.l = true; mouse.lp = true; mobileAim(); } }, () => { mouse.l = false; touchAim = false; });
bindTouchButton('attackHeavy', () => { if (touchPlay()) { touchAim = true; mouse.r = true; mouse.rp = true; mobileAim(); } }, () => { mouse.r = false; touchAim = false; });
bindTouchButton('mobileJump', () => { if (touchPlay()) virtualKey('Space', true); }, () => virtualKey('Space', false));
// DASH is the Shift key; touchDash says this button is what holds it down (a real keyboard's Shift is never let go from here)
bindTouchButton('mobileDash', () => { if (touchPlay()) { virtualKey('ShiftLeft', true); touchDash = true; } }, () => { if (touchDash) { touchDash = false; virtualKey('ShiftLeft', false); } });
// USE is the F key, and it can be held: rekindling a fallen teammate in the Trials takes a held F
bindTouchButton('mobileUse', () => { if (touchPlay()) virtualKey('KeyF', true); }, () => virtualKey('KeyF', false));
for (const [id, code] of [['mobilePack', 'KeyE'], ['mobileMap', 'KeyM'], ['mobileHeal', 'KeyH'], ['mobilePact', 'KeyP'], ['mobileMenu', 'Escape']]) bindTouchButton(id, () => { if (touchPlay()) tapKey(id === 'mobilePack' && WORLD.hearth ? 'KeyG' : id === 'mobilePact' && WORLD.hearth ? 'Digit5' : code); });   // (in the Hearth the first pill is POT: the G key, and PACT is STONE: the 5 key)
// (7.2) SPELL: the spell to hand, at whoever of theirs is nearest (16-hearth/28-witch.js hTouchSpell). Seen while there is
// essence for one of the spells to hand
bindTouchButton('mobileSpell', () => { if (touchPlay() && WORLD.hearth) hTouchSpell(); });
// (7.2) ORDERS: held, the wheel of orders opens by the thumb: slide toward an order and let go. Tapped, the orders open in
// the middle of the screen, to be touched one at a time (16-hearth/6-army.js hWheelOpen)
{
  const el = document.getElementById('mobileOrders'); let pointer = null;
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); if (!touchPlay() || !WORLD.hearth) return;
    if (HARMY.wheel && HARMY.wheel.tap) { hWheelClose(true); sfx('ui'); return; }   // (the orders stood open to be touched: a second tap puts them away)
    pointer = e.pointerId; el.setPointerCapture(e.pointerId); el.classList.add('pressed'); audioInit(); setMouse(e); if (!hWheelOpen('thumb')) pointer = null;
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === pointer) { e.preventDefault(); setMouse(e); } });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, e => {
    if (e.pointerId !== pointer) return;
    pointer = null; el.classList.remove('pressed'); if (type === 'pointerup') setMouse(e);
    if (HARMY.wheel && HARMY.wheel.thumb) hWheelClose(type !== 'pointerup');
    mouse.x = mouse.y = -999; mouse.ux = mouse.uy = -999 / VS.ui;
  });
}
// what the buttons say: in the Hearth they are the warden's own (roll, run, guard, strike, a fire pot)
const TOUCH_WORDS = { mobileJump: ['JUMP', 'ROLL'], mobileDash: ['DASH', 'RUN'], attackHeavy: ['HEAVY', 'GUARD'], attackLight: ['LIGHT', 'STRIKE'], mobilePack: ['PACK', 'POT'], mobilePact: ['PACT', 'STONE'] };
let touchWordsFor = -1;
function touchWords(hearth) { if (touchWordsFor === +hearth) return; touchWordsFor = +hearth; for (const id in TOUCH_WORDS) document.getElementById(id).textContent = TOUCH_WORDS[id][+hearth]; }
bindTouchButton('mobileClose', () => { if (UI.open && UI.open !== 'hdead') { closeUI(); sfx('ui'); } });   // (not the end of a life: syncMobileControls)
// CHAT is the ENTER key of a world shared with friends: it opens the line to type on, under the finger's own press so that the phone's keyboard comes up with it
bindTouchButton('mobileChat', () => { if (touchPlay() && !COOP.chatOpen && chatKey()) drawChatBox(ctx); });
// (PACT is the P key of a match in the Wilds, and is seen only there)
const touchPactBtn = document.getElementById('mobilePact'), touchMapBtn = document.getElementById('mobileMap'), touchPackBtn = document.getElementById('mobilePack'), touchChatBtn = document.getElementById('mobileChat');
const touchSpellBtn = document.getElementById('mobileSpell'), touchOrdersBtn = document.getElementById('mobileOrders');
// Is this patch of the picture (in ui px) clear of every touch control on screen? Something a finger must tap (the Trials'
// perk cards, the map's zoom) is moved until it is, or a tap there would move, strike or close instead.
// (Hidden controls measure nothing, so a computer never moves anything.)
function touchClear(x, y, w, h) { return !touchRects().some(b => b[0] < x + w && b[0] + b[2] > x && b[1] < y + h && b[1] + b[3] > y); }
// (where each of them stands, [x, y, width, height] in ui px: measured once a frame, however often it is asked)
const TRECT = { L: null, of: '' };
function touchRects() {
  if (!mobileDevice) return []; const of = VS.ui + ' ' + cv.width + ' ' + cv.height; if (TRECT.L && TRECT.of === of) return TRECT.L;
  const L = [], r = cv.getBoundingClientRect(), k = cv.width / (r.width || 1) / VS.ui;
  for (const el of mobileControls.querySelectorAll('#movePad, .touchButton, .touchPill')) { const b = el.getBoundingClientRect(); if (b.width && b.height) L.push([(b.left - r.left) * k, (b.top - r.top) * k, b.width * k, b.height * k]); }
  TRECT.L = L; TRECT.of = of; return L;
}
// Where the CLOSE pill (a phone's, with a panel open) stands, [x, y, width, height] in ui px; null where there is none
function touchCloseBox() {
  if (!mobileDevice) return null; const el = document.getElementById('mobileClose'), b = el && el.getBoundingClientRect(); if (!b || !b.width) return null;
  const r = cv.getBoundingClientRect(), k = cv.width / (r.width || 1) / VS.ui; return [(b.left - r.left) * k, (b.top - r.top) * k, b.width * k, b.height * k];
}
// Where it begins across, in ui px, if it comes down as far as y0..y1 (Infinity if it does not, or is not there): the
// town's top bar wraps its row of stores short of it.
function touchCloseLeft(y0, y1) { const b = touchCloseBox(); return b && b[1] + b[3] > y0 && b[1] < y1 ? b[0] : Infinity; }
// Where the pills down the left edge end, in ui px (0 on a computer): what the Hearth draws at the left of the street starts after them.
function touchBarRight() {
  if (!mobileDevice) return 0; const r = cv.getBoundingClientRect(), b = document.getElementById('mobileBar').getBoundingClientRect();
  return b.width && b.left < r.left + r.width / 2 ? ceil((b.right - r.left) * cv.width / (r.width || 1) / VS.ui) : 0;
}
function syncMobileControls() {
  if (!mobileDevice) return; // (a mouse's clicks and keys are its own business)
  // a finished match shows its own end panel (PLAY AGAIN, LEAVE): the sticks would only lie over it
  // (and nothing to steer or strike with while you lie dead: the death screen is left clear)
  const play = G.state === 'play' && !G.dialog && !G.cine, over = WORLD.royale && BR.on && BR.phase === 'over', visible = play && !UI.open && !over && !(G.p && G.p.dead);
  // the Hearth: looking down to command, or with a card open, there is nothing to steer or strike with, so only MENU stays; and while the orders stand open under a finger, the stick and the round buttons step aside
  const hearth = visible && !!WORLD.hearth, plan = hearth && (TOWN.cmdv || hCardUp() || !!TOWN.ask), orders = hearth && !plan && hWheelOn();
  // (with a page open only CLOSE stays. Not by the end of a life: that page is shut by its own buttons alone, WAKE UP or
  // EXIT, as at a desk, where no key and no press beside it shuts it. CLOSE stood by it on a phone, and put the page away
  // for a moment before the game put it back. 16-hearth/63-calm.js)
  mobileControls.classList.toggle('visible', visible); mobileControls.classList.toggle('plan', plan); mobileControls.classList.toggle('orders', orders); mobileControls.classList.toggle('panel', play && !!UI.open && UI.open !== 'hdead'); mobileControls.setAttribute('aria-hidden', String(!play));
  // no button for what would do nothing: there is no pack in the FFA Arcade, no map there or before you have drawn one, and nobody to talk to alone
  touchWords(!!WORLD.hearth);
  if (visible) { const ring = WORLD.arena && !WORLD.royale; touchPackBtn.classList.toggle('off', ring || (hearth && !(HS && HS.gear && HS.gear.pots > 0))); touchMapBtn.classList.toggle('off', ring || (!WORLD.royale && !hasUtil('fieldmap'))); touchChatBtn.classList.toggle('off', !COOP.role); touchPactBtn.classList.toggle('off', hearth ? !(HU.cmd && hAlive(HU.cmd)) : !wildOn());
    touchSpellBtn.classList.toggle('off', !(hearth && hTouchSpellOn())); touchOrdersBtn.classList.toggle('off', !(hearth && HARMY.q.some(q => q.n))); }   // (7.2: only what would do something)
  if ((!visible || plan || orders) && (stickPointer !== null || mouse.l || mouse.r)) clearMobileInput();   // (a thumb still down on what has just gone holds nothing)
  // a finger still on DASH when the buttons go or you fall (a panel opens, you leave for the title) no longer holds Shift:
  // or a tap in the pack would be a Shift-click until it lifts
  if (touchDash && (!visible || !G.p || G.p.dead)) { touchDash = false; keys.ShiftLeft = false; }
  if (visible && touchAim) mobileAim();
  TRECT.L = null;   // (they may stand elsewhere now: touchRects measures them afresh)
}
// ---------------- which one? (7.2) ----------------
// A finger is broad: every named thing on the picture answers a touch anywhere within BALANCE_CONFIG.touch.min CSS
// pixels across and down about its middle (its own size, where it is bigger). The thing the finger is on has the touch,
// else the nearest in reach. What it only shows or chooses, or what another press takes back, is done at once (TOUCH_FREE):
// a slip there costs a press, no more than being asked would. What spends, or cannot be undone, is another matter: with
// another button within touch.doubt CSS pixels of the finger the game does not guess. It asks WHICH?, each of them a row a
// finger cannot miss, and the day waits meanwhile (1-hearth.js hearthSpeed). A touch anywhere else puts the question
// away. A mouse is never asked.
const TPICK = { list: null, x: 0, y: 0, open: '', st: '', t: 0 }, TPICK_VEIL = 'btn:which none';
const TOUCH_SAY = { tiers: 'TOWN LEVEL', x: 'CLOSE', quest: 'THE GOAL', minimap: 'THE SMALL MAP', board: 'THE BOARD', '1x': 'DAY SPEED 1X', '2x': 'DAY SPEED 2X', '3x': 'DAY SPEED 3X' };
// (what it goes by: the words it was given, or its tag's own)
function touchName(h) {
  if (h.say) return h.say; let s = String(h.tag).replace(/^[a-z]+:/, ''); if (TOUCH_SAY[s]) return TOUCH_SAY[s];
  if (/^close\b/.test(s)) return 'CLOSE';
  s = s.replace(/^(tab|group|sec|page|stock|dock|realm|order|orders|choose|seg|tabs) /, '').replace(/^cast /, 'SPELL ').replace(/^squad /, 'SQUAD ');
  return s.toUpperCase();
}
// what may be pressed with no question however close its neighbours are: it opens, shows or chooses something, asks for
// itself before it does anything, or can be put back as it was by another press. All the rest is taken to cost something
const TOUCH_FREE = new RegExp('^(?:tab:|row:|btn:(?:' + [
  // the pages, the lists and what is on them
  'tab', 'sec', 'group', 'more', 'fewer', 'page', 'need', 'tier need', 'advice', 'unworked', 'trophy', 'tree tier', 'tree link', 'stock', 'card', 'warden', 'rumour', 'road', 'saw', 'forge', 'close', 'zoom', 'dock', 'seg', 'plan study', 'train from', 'set',
  'realm (?:row|hearth|rival|who|sort|mk|good|lead|ch|g|sq)',
  // squads, folk, beasts, the order of the work: set one way, and as easily the other
  'squad', 'orders', 'order', 'join', 'job', 'sooner', 'later', 'queue', 'build'
].join('|') + ') |btn:(?:' + [
  'tiers', 'quest', 'minimap', 'map', 'map toggle', 'map goal', 'map you', 'manual', 'ui settings', 'LEDGER', 'REALM', 'WAR TABLE', 'COMMAND', 'ON FOOT', 'army', 'council', 'open forge', 'go to the forge', 'to hearth', 'stop following', 'board', 'queue', 'reorder',
  'move', 'turn', 'raze', 'put it away', 'x', 'X', 'CLOSE', 'friend', 'EMBERKIN', 'kin open', 'SHOW', 'RESUME', 'PAUSED', 'hardcore', 'unlimited', 'realm (?:hearths|houses|market|roll|talk|newest)', 'I', 'II', 'III', 'PEN', 'PACK', 'HEEL', '\\+', '-', '<', '>'
].join('|') + ')$)');
const touchIn = (h, x, y, m) => abs(x - h.x - h.w / 2) <= max(h.w / 2, m) && abs(y - h.y - h.h / 2) <= max(h.h / 2, m);
const touchOn = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;   // (a lies wholly on b)
// the named things a finger at x, y is in reach of: their places in HITS (those that only lie under another of them left
// out). Only what was drawn after the ground the finger is on: a page open over the town hides what lies under it, and
// so does WHICH? itself, with its veil over the whole picture
function touchReachOf(x, y) {
  const m = touchReach(); let b = -1;
  for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if ((!h.tag || h.tag === TPICK_VEIL) && x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { b = i; break; } }
  const HB = b >= 0 ? HITS[b] : null, C = [];
  for (let i = HITS.length - 1; i >= 0; i--) {
    const h = HITS[i]; if (!h.tag || h.tag === TPICK_VEIL || h.slot || h.w <= 0 || h.h <= 0 || !touchIn(h, x, y, m)) continue;
    if (i < b && h.x < HB.x + HB.w && h.x + h.w > HB.x && h.y < HB.y + HB.h && h.y + h.h > HB.y) continue;   // (it lies under the ground the finger is on)
    C.push(i);
  }
  return C.filter(i => !C.some(j => j > i && touchOn(HITS[j], HITS[i]) && HITS[j].w * HITS[j].h < HITS[i].w * HITS[i].h));
}
// a press by a finger at x, y: if it must be asked which thing was meant, the question is put and true returned
function touchPickAsk(x, y) {
  if (!mobileDevice || TPICK.list) return false;
  for (let i = HITS.length - 1; i >= 0; i--) { const h = HITS[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { if (touchPlain(i)) return false; break; } }
  const C = touchReachOf(x, y); if (C.length < 2) return false;
  const a = hitFind(x, y), A = HITS[a]; if (!C.includes(a) || TOUCH_FREE.test(A.tag)) return false;   // (the one it would press, if it is not asked)
  const d = h => hypot(max(h.x - x, 0, x - h.x - h.w), max(h.y - y, 0, y - h.y - h.h)), far = d(A) + BALANCE_CONFIG.touch.doubt / (VS.css * VS.ui), N = C.filter(i => i === a || d(HITS[i]) < far); if (N.length < 2) return false;
  const L = N.map(i => HITS[i]).sort((p, q) => d(p) - d(q)).slice(0, BALANCE_CONFIG.touch.most).sort((p, q) => (p.y + p.h / 2) - (q.y + q.h / 2) || p.x - q.x);
  TPICK.list = L.map(h => ({ tag: h.tag, say: touchName(h), x: h.x, y: h.y, w: h.w, h: h.h })); TPICK.x = x; TPICK.y = y; TPICK.open = UI.open || ''; TPICK.st = G.state; TPICK.t = 0; sfx('ui');
  return true;
}
// the thing chosen: the same thing as it stands now (by its name, the nearest to where it was), pressed as if the finger had been on it
function touchPickDo(q) {
  const px = TPICK.x, py = TPICK.y; TPICK.list = null;
  let best = null, bd = 1e9; for (const h of HITS) { if (h.tag !== q.tag) continue; const d = hypot(h.x + h.w / 2 - q.x - q.w / 2, h.y + h.h / 2 - q.y - q.h / 2); if (d < bd) { bd = d; best = h; } }
  if (!best) { sfx('deny'); return; }
  const on = px >= best.x && px < best.x + best.w && py >= best.y && py < best.y + best.h, M = [mouse.x, mouse.y, mouse.ux, mouse.uy];
  mouse.ux = on ? px : best.x + best.w / 2; mouse.uy = on ? py : best.y + best.h / 2; mouse.x = mouse.ux * VS.ui; mouse.y = mouse.uy * VS.ui;
  try { best.fn(0); } finally { [mouse.x, mouse.y, mouse.ux, mouse.uy] = M; }
}
function touchPickDraw(c) {
  const L = TPICK.list; if (!L) return;
  if ((UI.open || '') !== TPICK.open || G.state !== TPICK.st) { TPICK.list = null; return; }   // (what it was asked about has gone)
  TPICK.t++;
  const uw = VS.uw, uh = VS.uh, rh = ceil(touchReach() * 2), w = min(uw - 12, max(ceil(touchReach() * 2), 128, ...L.map(q => textW(q.say) + 20))), h = 15 + L.length * rh + 4;
  const x = round(clamp(TPICK.x - w / 2, 6, uw - w - 6)), y = round(clamp(TPICK.y - h / 2, 6, max(6, uh - h - 6)));
  c.fillStyle = 'rgba(8,6,14,.5)'; c.fillRect(0, 0, uw, uh);
  hit(0, 0, uw, uh, () => { TPICK.list = null; sfx('ui'); }, false, TPICK_VEIL);
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#1d1a29'; c.fillRect(x, y, w, h); c.fillStyle = '#ffd35a'; c.fillRect(x, y, w, 2);
  textC(c, 'WHICH?', x + w / 2, y + 5, '#ffd35a', 1, textS);
  L.forEach((q, i) => {
    const ry = y + 15 + i * rh;
    c.fillStyle = '#4a4460'; c.fillRect(x + 3, ry + 1, w - 6, rh - 2); c.fillStyle = '#262234'; c.fillRect(x + 4, ry + 2, w - 8, rh - 4); c.fillStyle = 'rgba(255,240,214,.1)'; c.fillRect(x + 4, ry + 2, w - 8, 1);
    textC(c, fitText(q.say, w - 14), x + w / 2, ry + round((rh - 7) / 2), '#fff', 1, textS);
    hit(x, ry, w, rh, () => touchPickDo(q), false, 'btn:which ' + q.say);
  });
}
// ---------------- fingers on the picture itself ----------------
// A tap is a click. On a panel, the list of worlds or any list or scrolling box of the menu kit, a finger that slides
// scrolls (the box under it), and one that lifts where it came down taps.
// (7.1) two fingers on the Hearth's country pinch its view nearer or further: TFING is where each finger on the picture
// is, touchPinch how far apart the two were when the second came down and the zoom's step then (16-hearth/82-camera.js)
const TFING = new Map(); let touchPinch = null;
const touchSpan = () => { const [p, q] = [...TFING.values()]; return max(8, hypot(p[0] - q[0], p[1] - q[1])); };
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  TFING.set(e.pointerId, [e.clientX, e.clientY]);
  if (touchPinch) { e.preventDefault(); return; }
  if (TFING.size === 2 && G.state === 'play' && hearthOver() && !UI.open && !G.dialog) {
    e.preventDefault(); touchPinch = { d: touchSpan(), z: TOWN.zoomW ? TOWN.zoomW.d : TOWN.zoomD }; touchTap = null; mouse.l = mouse.r = mouse.held = false; return;   // (the first finger no longer strikes or taps)
  }
  e.preventDefault(); canvasTouchPointer = e.pointerId; cv.setPointerCapture(e.pointerId); setMouse(e); audioInit();
  if (AC && AC.state === 'suspended') AC.resume();
  if (G.state === 'intro') { advance(); return; }
  mouse.held = true; mouse.hp = true;
  const sc = !(G.state === 'play' && UI.open === 'map') && kitScrollerAt(mouse.ux, mouse.uy);
  if (sc || G.state === 'worlds' || (G.state === 'play' && UI.open && UI.open !== 'map')) { touchTap = { y: e.clientY, slid: false, sc }; return; }
  const taken = uiMouseDown(0); focusMobileText(UI.focus);
  if (taken || G.state !== 'play') return;
  mouse.l = true; mouse.lp = true;
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'touch') return;
  if (TFING.has(e.pointerId)) TFING.set(e.pointerId, [e.clientX, e.clientY]);
  if (touchPinch) { if (TFING.size >= 2) hPlanPinch(touchSpan() / touchPinch.d, touchPinch.z); return; }
  if (e.pointerId !== canvasTouchPointer) return; setMouse(e);
  if (touchTap && abs(e.clientY - touchTap.y) > 20) { const d = -sign(e.clientY - touchTap.y); if (touchTap.sc) touchTap.sc.by(d); else UI.scroll = max(0, UI.scroll + d); touchTap.y = e.clientY; touchTap.slid = true; }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(type, e => {
  if (e.pointerType !== 'touch') return;
  TFING.delete(e.pointerId);
  // (a pinch ends when either finger lifts; the one still down then does nothing more: it neither strikes nor taps as it lifts)
  if (touchPinch) { if (TFING.size < 2) { touchPinch = null; canvasTouchPointer = null; touchTap = null; mouse.l = mouse.r = mouse.held = false; mouse.x = mouse.y = -999; mouse.ux = mouse.uy = -999 / VS.ui; } return; }
  if (e.pointerId !== canvasTouchPointer) return;
  canvasTouchPointer = null; setMouse(e); const tap = touchTap, menu = G.state !== 'play' || !!UI.open; touchTap = null;
  if (tap && !tap.slid && type === 'pointerup') uiMouseDown(0);
  mouse.l = mouse.r = mouse.held = false; uiMouseUp();
  // only a tap brings the phone's keyboard up: a finger sliding a list past the chosen password does not
  if (!tap || !tap.slid) focusMobileText(UI.focus);
  // a lifted finger points at nothing: or the control (or tooltip) where it lifted stays lit on the next screen
  // (a finger on the world is left where it was: a strike may still be on its way to it)
  if (menu || G.state !== 'play' || UI.open) { mouse.x = mouse.y = -999; mouse.ux = mouse.uy = -999 / VS.ui; }
});
