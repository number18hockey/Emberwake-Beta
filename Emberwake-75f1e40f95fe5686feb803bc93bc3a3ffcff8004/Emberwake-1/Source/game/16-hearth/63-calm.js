// ============================================================
//  THE HEARTH, KEPT PLAIN: what was taken off the screen, and the few things put in its place.
//  The HUD says nothing it does not have to (8-panels.js drawTownHud): no advice, no news, no banners, no keys, no
//  words rising off things, no marks round foes. The quiet, explaining lines of every panel go unsaid (TEXT_HUSH,
//  01-core/1-core.js). What has to be said is in the MANUAL, behind the scroll by the map; the keys are on the home
//  page, under CONTROLS.
//    UI SETTINGS   the cog by the map: point of view, field of view (a bar: any number of degrees), quest popups, the
//                  map, sound (a bar), the bar over your own head, the frame cap and the weather's blur. Kept in SETTINGS
//                  (06-combat/1-combat.js), so they hold from one visit to the next
//    hCalmCorner   the map's own button (put it away, bring it back), the cog and the scroll, at the top right. The
//                  scroll has a soft light about it until it has been read once (hManNew)
//    HARDCORE      a new world is hardcore unless UNLIMITED lives are chosen as it is made, and that is never changed after
//                  (HS.hard, 61-modes.js): one life, and when it ends the world is gone. A normal world wakes you by
//                  the fire. Either way the end of a life is a screen of its own (hCalmDeath)
//    hSfxSwap      the game's beeps and chimes traded for quieter, more natural sounds (01-core/1-core.js sfx asks)
//    the home page NEW TOWN's forge asks HARDCORE or UNLIMITED (10-interface/7-places.js forgeDark), and so does HOST A
//                  WORLD with no town yet; CONTROLS, the manual and the cog of the settings stand in a small row at its
//                  foot (10-interface/1-menus-and-hud.js drawTitle asks hCalmTitle)
// ============================================================
const HCALM = { ask: '', ctl: 0, man: 0, dead: null, ic: null, drag: 0 };
const HCALM_HUSH = new Set([HUI.dim, HUI.mute]);

// ---------------- the settings ----------------
function hQuestOn() { return !!SETTINGS.hQuest; }
function hMapOn() { return SETTINGS.hMap !== false; }
const HPOV = ['centre', 'ahead', 'free'], HPOV_N = { centre: 'CENTRED', ahead: 'AHEAD', free: 'FREE' };
function hPovOf() { return HPOV.includes(SETTINGS.hPov) ? SETTINGS.hPov : 'centre'; }
// (9.2) the field of view, in degrees: any whole number of them from HFOV[0] to HFOV[1], 90 the plain view. What is seen
// across goes as the tangent of half of it, as it does for an eye, so every degree shows a little more of the world or a
// little less, on any screen and wherever the wheel stands (3-overhead.js hPlanZoom). (It went in four steps of the
// wheel: with the wheel already out, 110 showed what 90 did)
const HFOV = [70, 130];
function hFovOf() { const v = +SETTINGS.hFov; return v >= HFOV[0] && v <= HFOV[1] ? round(v) : 90; }
function hFovK() { const f = hFovOf(); return f === 90 ? 1 : 1 / Math.tan(f * PI / 360); }   // (how many times nearer than the plain view it stands: 1 at 90)
function hFovSet(k) { SETTINGS.hFov = round(lerp(HFOV[0], HFOV[1], clamp(k, 0, 1))); }   // (k: how far along its bar. The view follows as its ground is painted: 82-camera.js hCamZoom)
// (9.2) the sound, as a bar: how loud, from nothing to full (10-interface/8-settings.js keeps it). Drawn up from nothing, it is on again
function hVolSet(k) { const was = volNow(); setVolume(k); if (muted && volNow() > 0) setMuted(false); if (volNow() !== was) sfx('ui'); }
// (9.2) the bar over your own head, once you are hurt: yours to put away (14-view.js hOverDraw). Your wounds are on the card at the foot of the screen either way
function hOwnBarOn() { return SETTINGS.hOwnBar !== false; }
// frames drawn a second, at most (0: as many as the screen shows). 14-main/1-main.js frameStep asks
const HFPS = [60, 30, 0];
function hFpsCap() { return HFPS.includes(SETTINGS.hFps) ? SETTINGS.hFps : 60; }
function hBlurOn() { return SETTINGS.hBlur !== false; }
// each row: [its name, what it stands at, what a press does, and for a bar { k: how far along it stands, set(k) }]
function hCalmRows() {
  const next = (L, v) => L[(L.indexOf(v) + 1) % L.length], vol = muted ? 0 : volNow(), fov = hFovOf();
  return [
    ['POINT OF VIEW', HPOV_N[hPovOf()], () => { SETTINGS.hPov = next(HPOV, hPovOf()); TOWN.snap = 1; }],
    ['FIELD OF VIEW', String(fov), () => { SETTINGS.hFov = fov + 10 > HFOV[1] ? HFOV[0] : fov + 10; }, { k: (fov - HFOV[0]) / (HFOV[1] - HFOV[0]), set: hFovSet }],
    ['QUEST POPUPS', hQuestOn() ? 'ON' : 'OFF', () => { SETTINGS.hQuest = !hQuestOn(); }],
    ['MAP', hMapOn() ? 'ON' : 'OFF', () => { SETTINGS.hMap = !hMapOn(); }],
    ['SOUND', vol ? round(vol * 100) + '%' : 'OFF', () => hVolSet(vol >= 1 ? 0 : vol + .25), { k: vol, set: hVolSet }],
    ["OTHERS' SOUNDS", hHearOn() ? 'ON' : 'OFF', () => { SETTINGS.hHear = !hHearOn(); }],   // (what the others in a shared town are heard to do: 99-members.js)
    ['MY HEALTH BAR', hOwnBarOn() ? 'ON' : 'OFF', () => { SETTINGS.hOwnBar = !hOwnBarOn(); }],
    ['FRAME CAP', hFpsCap() ? String(hFpsCap()) : 'NONE', () => { SETTINGS.hFps = next(HFPS, hFpsCap()); }],
    ['WEATHER BLUR', hBlurOn() ? 'ON' : 'OFF', () => { SETTINGS.hBlur = !hBlurOn(); }]
  ];
}

// ---------------- the manual and the keys ----------------
// what has to be said for the game to be played, and no more: the rest is for finding out
function hManual() {
  const E = mobileDevice ? 'USE' : 'E';
  return [
    'Stand by wood, stone or berries and hold ' + E + ' to gather.',
    'Carry what you gather back to the fire.',
    (mobileDevice ? 'Touch' : 'Click') + ' the fire to raise it. A bigger fire grows the town.',
    (mobileDevice ? 'The book button' : 'B') + ' builds. Homes bring new people.',
    mobileDevice ? 'Fight with the buttons. Block and roll to stay alive.' : 'Click to fight. Hold right click to block. SPACE rolls.',
    (mobileDevice ? 'HEAL' : 'H') + ' uses a salve when you are hurt.',
    'Some things need better tools. The forge makes them.',
    'A sword goes blunt with use. Hold ' + E + ' at a forge to sharpen it.',
    'What you carry slows you down.',
    'A hardcore world has one life. Fall, and it is gone.'
  ].slice(0, G.state === 'play' && HS && HS.hard && !hHardOn() ? -1 : 99);   // (nobody's fall ends a town that friends share: hHardOn)
}
const HCTL = [['W A S D', 'move'], ['SHIFT', 'run'], ['CLICK', 'attack'], ['RIGHT CLICK', 'block'], ['SPACE', 'roll'], [hKeyLetter('use'), 'use'], [hKeyLetter('salve'), 'heal'], [hKeyLetter('pot'), 'throw fire'], ['5', 'throw a stone'],
  [hKeyLetter('build'), 'build'], [hKeyLetter('town'), 'town'], [hKeyLetter('people'), 'people'], [hKeyLetter('army'), 'army'], [hKeyLetter('forge'), 'forge'], [hKeyLetter('upgrades'), 'upgrades'], [hKeyLetter('quests'), 'quests'], [hKeyLetter('map'), 'map'],
  [hKeyLetter('orders') + ' (HOLD)', 'orders'], [hKeyLetter('view'), 'command'], ['ESC', 'menu']];   // (the letters from the key table: 35-ledger.js HKEY, HLED_KEY)
// (a phone has no keys: there the card names the thumb's buttons, by the names they carry on the screen and in the book's
// own page of them, with the same one word for each)
const HCTL_PHONE = [['STICK', 'move'], ['RUN', 'run'], ['STRIKE', 'attack'], ['GUARD', 'block'], ['ROLL', 'roll'], ['USE', 'use'], ['HEAL', 'heal'], ['POT', 'throw fire'], ['STONE', 'throw a stone'],
  ['BOOK', 'town'], ['MAP', 'map'], ['ORDERS', 'orders'], ['EYE', 'command'], ['MENU', 'menu'], ['2 FINGERS', 'zoom']];
function hCalmCtlRows() { return mobileDevice ? HCTL_PHONE : HCTL; }

// ---------------- the small pictures ----------------
function hCalmIcons() {
  if (HCALM.ic) return HCALM.ic;
  const big = im => { const [cv, g] = mk(im.width * 2, im.height * 2); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, im.width * 2, im.height * 2); return cv; }, I = {   // (big: twice its size, for a phone's home page)
    cog: spr(['..g.g...', '.gGGGg..', 'gGGkGGg.', '.GkkkG..', 'gGGkGGg.', '.gGGGg..', '..g.g...'], { g: '#8b8fa3', G: '#d8d4e6', k: '#1d1a29' }),
    scroll: spr(['.pPPPPp.', 'pPllllPp', '.PPPPPP.', '.PllllP.', '.PPPPPP.', 'pPllllPp', '.pPPPPp.'], { p: '#a08158', P: '#e6d4ab', l: '#76593a' }),
    hide: spr(['........', '........', '........', 'wwwwww..', 'wwwwww..', '........'], { w: '#d8d4e6' })
  };
  I.cog2 = big(I.cog); I.scroll2 = big(I.scroll); return HCALM.ic = I;
}

// ---------------- the corner by the map ----------------
// the map's own button (a bar to put it away; the map's picture to bring it back), the settings and the manual.
// Returns the line under them
function hCalmCorner(c, mx, my, mw, mh, mapOn, box) {
  const I = hCalmIcons(), s = 15, gap = 3, y = mapOn ? my + mh + 6 : my;
  const B = [[mapOn ? I.hide : HUI_IC.map, () => { SETTINGS.hMap = !hMapOn(); saveSettings(); sfx('ui'); }, 'btn:map toggle'], [I.cog, () => hCalmShow('hset'), 'btn:ui settings'], [I.scroll, () => hCalmShow('hman'), 'btn:manual']];
  let x = mx + mw - B.length * (s + gap) + gap;
  for (const q of B) { box(x, y, s, s); if (q[2] === 'btn:manual') hManGlow(c, x, y, s, s); hBtn(c, x, y, s, s, '', q[1], { icon: q[0], tag: q[2] }); x += s + gap; }
  return y + s + 5;
}
function hCalmShow(k) { closeUI(); UI.open = k; UI.scroll = 0; if (k === 'hman') hManSeen(); sfx('ui'); }
// (the one thing on the screen that says how the game is played: until it has been read once, here or on the home page,
// a soft light comes and goes about it. Nothing is written, and it never comes back)
const hManNew = () => !SETTINGS.hMan;
function hManSeen() { if (SETTINGS.hMan) return; SETTINGS.hMan = true; saveSettings(); }
function hManGlow(c, x, y, w, h) { if (!hManNew()) return; const k = .5 + .5 * sin(performance.now() / 620); for (let i = 3; i > 0; i--) { c.fillStyle = 'rgba(255,196,96,' + ((.07 + .13 * k) * (4 - i) / 3).toFixed(3) + ')'; c.fillRect(x - 1 - i, y - 1 - i, w + 2 + i * 2, h + 2 + i * 2); } }
function hCalmOpen() { return UI.open === 'hset' || UI.open === 'hman' || UI.open === 'hdead'; }

// ---------------- the panels: settings, the manual, the end of a life ----------------
function hCalmPanel(c) {
  const uw = VS.uw, uh = VS.uh; hit(0, 0, uw, uh, () => { if (UI.open !== 'hdead') { closeUI(); sfx('ui'); } });   // (a press outside the panel shuts it; nothing shuts the last one but its own buttons)
  if (UI.open === 'hset') hCalmSettings(c, uw, uh); else if (UI.open === 'hman') hCalmManual(c, uw, uh); else hCalmDead(c, uw, uh);
}
function hCalmFrame(c, w, h, title, close) {
  const uw = VS.uw, uh = VS.uh, x = round((uw - w) / 2), y = round((uh - h) / 2);
  hPlate(c, x, y, w, h, 'panel'); hit(x, y, w, h, () => { }); hPlaque(c, x + w / 2, y - 5, title);
  if (close) hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { closeUI(); sfx('ui'); }, { tag: 'btn:close ' + title.toLowerCase() });
  return [x, y];
}
function hCalmSettings(c, uw, uh) {
  const L = hCalmRows(), w = min(uw - 16, 260), rh = clamp(floor((uh - 42) / L.length), 16, 19), h = 24 + L.length * rh + 6, [x, y] = hCalmFrame(c, w, h, 'SETTINGS', true), bw = 74, lw = min(110, w - 24 - 84);
  if (HCALM.drag && !mouse.l && !mouse.held) { HCALM.drag = 0; saveSettings(); }   // (a bar let go: kept)
  L.forEach((q, i) => { const ry = y + 22 + i * rh, tag = 'btn:set ' + q[0].toLowerCase(); drawText(c, q[0], x + 12, ry + 4, HUI.paper);
    if (q[3]) hCalmBar(c, x + w - 12 - lw, ry, lw, 15, q, tag); else hBtn(c, x + w - 12 - bw, ry, bw, 15, q[1], () => { q[2](); saveSettings(); sfx('ui'); }, { tag }); });
}
// (9.2) a setting that is a bar: filled from the left as far as it stands, what it stands at written on it. A press along it
// sets it there; held and drawn along, it follows the pointer (or the finger)
function hCalmBar(c, x, y, w, h, q, tag) {
  const B = q[3], hv = inR(x, y, w, h), at = () => clamp((mouse.ux - x - 2) / max(1, w - 4), 0, 1);
  if (hv && (mouse.l || mouse.held)) { B.set(at()); HCALM.drag = 1; }
  c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = hv ? HUI.gold : HUI.br[3]; c.fillRect(x, y, w, h); c.fillStyle = '#15111b'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  const fw = round((w - 4) * clamp(B.k, 0, 1)); c.fillStyle = hv ? '#8a5a1e' : '#6b4a22'; c.fillRect(x + 2, y + 2, fw, h - 4); c.fillStyle = 'rgba(255,240,214,.16)'; c.fillRect(x + 2, y + 2, fw, 1);
  c.fillStyle = hv ? '#fff1a8' : HUI.gold; c.fillRect(x + 1 + fw, y + 1, 2, h - 2);   // (the knob)
  textC(c, q[1], x + w / 2, y + round((h - 8) / 2), hv ? HUI.gold : HUI.text, 1, drawText);
  hit(x, y, w, h, () => { if (inR(x, y, w, h)) B.set(at()); else q[2](); saveSettings(); }, false, tag);
}
function hCalmManual(c, uw, uh) {
  const w = min(uw - 16, 300), lines = []; for (const t of hManual()) { const ls = wrapText(t, w - 34); ls.forEach((l, j) => lines.push([l, j === 0])); }
  const h = 26 + lines.length * 11 + 8, [x, y] = hCalmFrame(c, w, h, 'MANUAL', true);
  lines.forEach((l, i) => { const ly = y + 22 + i * 11; if (l[1]) { c.fillStyle = HUI.br[4]; c.fillRect(x + 12, ly + 3, 3, 3); } drawText(c, l[0], x + 20, ly, HUI.paper); });
}
// the keys, on the home page: one word for each
function hCalmControls(c, uw, uh) {
  // (the room a key and its word take comes from the longest of each: 'throw a stone' is longer than the 64 a word once
  // had, and ran into the key of the second column. Two columns where both go in whole, else one)
  const R = hCalmCtlRows(), kw = max(64, ...R.map(q => textW(q[0]) + 8)), cw = kw + max(64, ...R.map(q => textW(q[1]) + 10)), col2 = uw - 12 >= cw * 2 + 24, per = col2 ? ceil(R.length / 2) : R.length, w = min(uw - 12, col2 ? cw * 2 + 24 : cw + 24), h = 26 + per * 11 + 8, [x, y] = hCalmFrame(c, w, h, 'CONTROLS', false);
  hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { HCALM.ctl = 0; sfx('ui'); }, { tag: 'btn:close controls' });
  R.forEach((q, i) => { const cx = x + 12 + (col2 && i >= per ? cw : 0), ly = y + 22 + (i % per) * 11; textS(c, q[0], cx, ly, HUI.gold); drawText(c, q[1], cx + kw, ly, HUI.paper); });
}

// ---------------- hardcore, and the end of a life ----------------
// (a world you are only visiting, or a friend's you have joined, is never yours to lose. Nor is a town its members keep,
// 99-members.js: each of them has it, and it would go on in their games when it had ended in this one)
function hHardOn() { return !!(HS && HS.hard) && !netGuest() && ONLINE.role !== 'visitor' && !WORLD.guest && !WORLD.sh; }
// the warden has fallen, and the dark has closed over them (15-warden.js hWardenTick asks, once the fade is done)
function hCalmDeath() {
  const hard = hHardOn(); HCALM.dead = { day: hTownDay(), hard };
  closeUI(); TOWN.cmdv = false; TOWN.place = null; HARMY.wheel = null; UI.open = 'hdead';
  if (hard) { const id = WORLD.id; WORLD.id = ''; G.dirty = false; if (id) deleteWorld(id); }   // (one life: the world goes with it, and nothing is saved again)
}
function hCalmDead(c, uw, uh) {
  const D = HCALM.dead || { day: 1, hard: false }; c.fillStyle = 'rgba(8,6,14,.86)'; c.fillRect(0, 0, uw, uh);
  const cy = round(uh * .36); textC(c, 'YOU DIED', uw / 2, cy, '#e2483b', 3, textO); textC(c, 'DAY ' + D.day, uw / 2, cy + 34, HUI.paper, 1, textS);
  if (D.hard) textC(c, 'THE WORLD IS GONE', uw / 2, cy + 48, HUI.bad, 1, textS);
  const bw = 88, by = cy + 72, two = !D.hard, x0 = round(uw / 2 - (two ? bw + 4 : bw / 2));
  if (two) hBtn(c, x0, by, bw, 17, 'WAKE UP', () => { closeUI(); HCALM.dead = null; hFallDone(); sfx('ui'); }, { main: true, tag: 'btn:wake up' });   // (the waking itself, where and how: 64-waking.js)
  hBtn(c, two ? x0 + bw + 8 : x0, by, bw, 17, 'EXIT', () => { closeUI(); const hard = D.hard; HCALM.dead = null; if (!hard) { hFallDone(); if (TOWN.ask && TOWN.ask.fall) { TOWN.ask = null; HWD.wait = 0; hCmdWake(); } G.dirty = true; } quitToTitle(); }, { main: !two, tag: 'btn:exit' });
}

// ---------------- the home page ----------------
// the small row at its foot: how tall it is, where it stands, and how low the page's words may come over it (on a phone so
// far from it that a finger on a word is in reach of nothing in the row: 14-main/3-touch.js touchPickAsk)
function hCalmFoot(uh) { const h = mobileDevice ? 24 : 16, y = floor(uh) - h - 10; return { h, y, top: y - (mobileDevice ? max(8, ceil(touchReach() - h / 2) + 1) : 8) }; }
// a card open over the page: CONTROLS, the manual, or the question a new world asks. It has the page to itself (drawTitle
// writes none of its words meanwhile), and is shut by its x, by Escape or by a press outside it
const hCalmCard = () => !!(HCALM.ask || HCALM.ctl || HCALM.man);
function hCalmShut() { HCALM.ask = ''; HCALM.ctl = 0; HCALM.man = 0; sfx('ui'); }
// CONTROLS, the manual's scroll and the cog of the settings (left: where they start; -1: in the middle), or the card that is
// open in their place
function hCalmTitle(c, uw, uh, left = -1) {
  if (!hCalmCard()) {
    const I = hCalmIcons(), { h: s, y: by } = hCalmFoot(uh), cw = textW('CONTROLS') + 16, gap = mobileDevice ? max(6, ceil(touchReach() - s / 2) + 1) : 6, bx = left >= 0 ? left : round((uw - cw - (s + gap) * 2) / 2), sx = bx + cw + gap, gx = sx + s + gap;
    hBtn(c, bx, by, cw, s, 'CONTROLS', () => { HCALM.ctl = 1; HCALM.man = 0; sfx('ui'); });
    hManGlow(c, sx, by, s, s); hBtn(c, sx, by, s, s, '', () => { HCALM.man = 1; HCALM.ctl = 0; hManSeen(); sfx('ui'); }, { icon: mobileDevice ? I.scroll2 : I.scroll, tag: 'btn:manual' });
    hBtn(c, gx, by, s, s, '', () => { G.state = 'settings'; sfx('ui'); }, { icon: mobileDevice ? I.cog2 : I.cog, tag: 'btn:SETTINGS' });
    return;
  }
  c.fillStyle = 'rgba(9,14,11,.36)'; c.fillRect(0, 0, uw, uh); hit(0, 0, uw, uh, hCalmShut);
  if (HCALM.ctl) { hCalmControls(c, uw, uh); return; }
  if (HCALM.man) { const w = min(uw - 16, 300); let n = 0; for (const t of hManual()) n += wrapText(t, w - 34).length; const [x, y] = hCalmFrame(c, w, 26 + n * 11 + 8, 'MANUAL', false); hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { HCALM.man = 0; sfx('ui'); }, { tag: 'btn:close manual' }); let i = 0; for (const t of hManual()) wrapText(t, w - 34).forEach((l, j) => { const ly = y + 22 + (i++) * 11; if (!j) { c.fillStyle = HUI.br[4]; c.fillRect(x + 12, ly + 3, 3, 3); } drawText(c, l, x + 20, ly, HUI.paper); }); return; }
  // a new world hosted straight from the title: hardcore (one life) unless it is asked to be otherwise; it cannot be
  // changed once it has begun. (NEW TOWN asks the same in its forge: 10-interface/7-places.js forgeDark)
  const w = min(uw - 16, 220), h = 76, [x, y] = hCalmFrame(c, w, h, 'LIVES', false), host = HCALM.ask === 'host', bw = w - 24;
  const go = hard => { HCALM.ask = ''; HPEND.hard = hard ? 1 : 0; hearthFresh(); if (host) titleHostWhenUp(); else sfx('quest', 0); };   // (titleHostWhenUp: 10-interface/1-menus-and-hud.js)
  hBtn(c, x + 12, y + 20, bw, 18, 'HARDCORE', () => go(true), { main: true, tag: 'btn:hardcore' });
  hBtn(c, x + 12, y + 44, bw, 18, 'UNLIMITED', () => go(false), { tag: 'btn:unlimited' });
}

// ---------------- sound ----------------
// the game's own beeps, pops and chimes (square waves, little tunes) are traded for something quieter that could be
// heard out of doors, or for nothing at all; its dying sweep for a body's fall; and a fight's notes for knocks, the rush
// of a blow and the ring of steel. ('' : silence. The beasts, the dead, a dog and the horns have voices of their own:
// 71-danger.js hCry)
Object.assign(SFX, {
  tap() { noise(.025, .05, 2600, 1800, 1.4); },
  rustle() { noise(.16, .07, 4200, 2400, .8); noise(.12, .05, 3000, 2000, .8, 'bandpass', .07); },
  knock() { noise(.05, .35, 900, 400, 1.1); noise(.07, .4, 300, 160, 3); noise(.05, .25, 220, 90, .9, 'lowpass'); },   // (a knock on wood: something made, something set down)
  soft() { noise(.3, .06, 700, 300, .7, 'lowpass'); },
  thud0() { noise(.08, .09, 320, 120, .8, 'lowpass'); },
  dig() { noise(.07, .2, 1800, 700, 1.2); noise(.05, .12, 900, 400, 1, 'bandpass', .04); },
  clink2() { const f = 2050 + Math.random() * 200; noise(.04, .065, 5200, 3800, 3); strikeRing(f, [[1, .02, .14], [1.006, .013, .12], [2.32, .013, .09], [3.7, .008, .05]]); },   // (a bit of iron: it rings as iron does. 01-core/1-core.js strikeRing)
  fall() { noise(.16, .3, 520, 90, .9, 'lowpass'); noise(.1, .16, 380, 80, .9, 'lowpass', .09); noise(.12, .05, 1400, 600, 1, 'bandpass', .02); },   // (a body that falls: a thud, and nothing like a note)
  // a fight: knocks and rushes of air with no note under them (the game's each had one sliding down), and steel that
  // rings as steel does, at pitches no one note has (the game's buzzed). A blow and a ring are a little different each
  // time, as real ones are
  strike() { const k = .9 + Math.random() * .2; noise(.05, .55, 3000 * k, 1100 * k, .9); noise(.12, .5, 700 * k, 160, .8, 'lowpass'); noise(.07, .27, 1500 * k, 700 * k, 1.4, 'bandpass', .008); },   // (a blow that lands: a crack, a thump and a slap)
  thump() { noise(.1, .5, 520, 140, .9); noise(.14, .4, 380, 90, .9, 'lowpass'); },   // (a dull blow: an arrow in a shield, a ram at a gate, a body)
  heave() { noise(.24, .42, 1000, 180, 1); noise(.22, .2, 320, 90, .8, 'lowpass', .03); },   // (a heavy blow swung: the air it moves)
  hack() { noise(.07, .46, 1400, 500, 1); noise(.09, .26, 700, 420, 3.5, 'bandpass', .004); },   // (an axe in wood)
  clank() { const k = .96 + Math.random() * .08; noise(.035, .2, 5200, 2600, 1.2, 'highpass'); noise(.05, .12, 2400, 1500, 2, 'bandpass', .004); for (const [f, v, d] of [[1180, .08, .6], [1187, .055, .5], [2730, .05, .38], [4120, .035, .26], [6340, .02, .16]]) tone('sine', f * k, f * k, d, v); },   // (steel on steel: a blade on a blade or a shield)
  anvil2() { const k = .97 + Math.random() * .06; noise(.025, .22, 4000, 2500, 1, 'highpass'); noise(.05, .12, 900, 500, 1.4, 'bandpass', .003); for (const [f, v, d] of [[1520, .07, .7], [1531, .045, .6], [3420, .045, .42], [5150, .028, .28], [7000, .016, .16]]) tone('sine', f * k, f * k, d, v); },   // (a hammer on an anvil)
  blast() { noise(.06, .6, 2800, 1200, .9); noise(.5, .9, 700, 90, .7, 'lowpass'); noise(.9, .6, 200, 40, 1.2, 'lowpass', .03); },   // (a fire pot bursting, a fire catching: a crack, a whoomp and a rumble)
  shards() { noise(.3, .29, 6500, 2500, 2, 'highpass'); noise(.05, .21, 3600, 2400, 3, 'bandpass', .02); noise(.04, .17, 5200, 3600, 3, 'bandpass', .07); noise(.05, .13, 4400, 3000, 3, 'bandpass', .13); }   // (ice, or glass, breaking)
});
const HSFX_SWAP = { die: 'fall', ui: 'tap', deny: 'thud0', pickup: 'rustle', craft: 'knock', place: 'knock', quest: '', newmove: '', chime: '', tele: '', bolt: '', jump: '', heal: 'soft', shrine: 'fire',
  mine: 'dig', clink: 'clink2', crit: 'strike', perfect: 'clank', charged: '', charge: '', reflect: 'clank', hit2: 'strike', wave: '', cast: '', hexed: '', rite: '', anvil: 'anvil2', chisel: 'dig',
  hit: 'strike', thud: 'thump', heavy: 'heave', chop: 'hack', clang: 'clank', boom: 'blast', shatter: 'shards' };
function hSfxSwap(n) { const s = HSFX_SWAP[n]; return s === undefined ? n : s; }
