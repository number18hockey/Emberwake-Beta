// ============================================================
//  THE SETTINGS: every switch on one card, opened from the home page's top right.
//  The pause panel's SETTINGS tab shows the same switches (settingRows), less the ones a match cannot change.
// ============================================================
// the sound switch is kept between visits, like the rest
muted = !!SETTINGS.mute;
function setMuted(on) { muted = !!on; SETTINGS.mute = muted; saveSettings(); }
const moveNamesOn = () => SETTINGS.moveNames !== false;
const calmOn = () => !!SETTINGS.calm;
// (7.4) VOLUME: a share of the game's own loudness, kept between visits (the master gain: 01-core/1-core.js)
const volNow = () => clamp(SETTINGS.vol === undefined ? BALANCE_CONFIG.settings.vol : +SETTINGS.vol || 0, 0, 1);   // (9.2: never told, it is not at its loudest)
function setVolume(v) { const st = BALANCE_CONFIG.settings.volStep; SETTINGS.vol = clamp(round(v / st) * st, 0, 1); SETTINGS.vol = round(SETTINGS.vol * 100) / 100; saveSettings(); if (master) master.gain.value = BALANCE_CONFIG.settings.master * volNow(); }
// (7.4) TEXT AND UI SIZE: small, normal or large (resize, in 14-main/1-main.js, draws the picture for a bigger or a smaller window)
const uiSizeOf = () => BALANCE_CONFIG.settings.ui[SETTINGS.uiSize] ? SETTINGS.uiSize : 'normal';
const uiSizeK = () => BALANCE_CONFIG.settings.ui[uiSizeOf()];
// (7.4) EFFECTS: PLAIN and FPS MODE in the Hearth: no mist or ash on the air, no glow about lit windows; FPS MODE no sparks either
const fxPlain = () => SETTINGS.fx === 'plain' || !!SETTINGS.fpsMode;
// (7.4) is this the old side-view game: in one of its worlds, or, from the home page, with one of them kept. Its own
// switches (ATTACK NAMES, CONTROLS, CRAFTING) are shown only then: the Hearth reads none of them
// (7.6: whether PLAY TOGETHER is offered. The old game always; the hearth game by BALANCE_CONFIG.together, or the address)
function togetherOn() { const q = location.search || ''; if (/[?&]together=0(&|$)/.test(q)) return false; return !!BALANCE_CONFIG.together.hearth || !!window.EW_TOGETHER || /[?&]together=1(&|$)/.test(q); }
// (7.5: how long ago, in the fewest words: for the title's line about the town that is kept)
function agoWords(at) { const m = floor(max(0, Date.now() - at) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 2880 ? floor(m / 60) + ' h ago' : floor(m / 1440) + ' days ago'; }
const oldGameOn = () => G.state === 'play' ? !WORLD.hearth : typeof SAVE !== 'undefined' && Array.isArray(SAVE.list) && SAVE.list.some(m => m && !m.hearth);
// every switch as { l: its label with its state, fn, hint: said only for the switches whose names do not say it all }
function settingRows(A) {
  const flip = (k, a, b, after) => () => { SETTINGS[k] = SETTINGS[k] === a ? b : a; saveSettings(); if (after) after(); sfx('ui'); };
  const old = oldGameOn(), hearth = !old || (G.state === 'play' && !!WORLD.hearth), size = uiSizeOf();
  const L = [
    { l: 'SOUND: ' + (muted ? 'OFF' : 'ON'), fn: () => { setMuted(!muted); sfx('ui'); }, hint: 'Every sound of the game, on or off.' },
    // (a slider: a press along it sets it there; held and drawn along, it follows. ENTER steps it up, and round to nothing)
    { l: 'VOLUME: ' + round(volNow() * 100) + '%', slide: volNow(), set: v => { const was = volNow(); setVolume(v); if (volNow() !== was) sfx('ui'); }, fn: () => { setVolume(volNow() >= 1 ? 0 : volNow() + BALANCE_CONFIG.settings.volStep); sfx('ui'); }, hint: 'How loud the game is. Press along the bar, or hold and draw along it.' }
  ];
  // (7.4: the old side-view game's own, kept for it and shown only there)
  if (old) L.push({ l: 'ATTACK NAMES: ' + (moveNamesOn() ? 'ON' : 'OFF'), fn: () => { SETTINGS.moveNames = !moveNamesOn(); saveSettings(); if (!moveNamesOn() && G.feed) G.feed.length = 0; sfx('ui'); }, hint: 'The name of each attack as you make it, at the left of the screen.' });
  if (old) L.push({ l: 'CONTROLS: ' + (SETTINGS.combat === 'simple' ? 'SIMPLE' : 'FULL'), fn: flip('combat', 'simple', 'full'), hint: 'SIMPLE: where you aim chooses the attack. FULL: the keys you hold and the distance do too.' });
  // (the hearth's own, for this town or the next new one: 16-hearth/73-difficulty.js; not in a friend's town, which is as
  // hard as its host has it. The old side-view game's, in one of its worlds)
  if (!A && !(WORLD.hearth && netGuest())) L.push(G.state === 'play' && !WORLD.hearth || typeof hDiffRow !== 'function' ? { l: 'DIFFICULTY: ' + DIFF().n, fn: () => { SETTINGS.diff = SETTINGS.diff === 'easy' ? 'normal' : SETTINGS.diff === 'normal' ? 'hard' : 'easy'; saveSettings(); sfx('ui'); } } : hDiffRow());
  if (!A && old) L.push({ l: 'CRAFTING: ' + (SETTINGS.craft === 'hands' ? 'HANDS-ON' : 'SIMPLE'), fn: flip('craft', 'hands', 'simple', () => { UI.job = null; }), hint: 'HANDS-ON: a little task at each bench. SIMPLE: one click makes it.' });
  if (!A) L.push({ l: 'TOWN MARKS: ' + hMarkMode().toUpperCase(), short: 'MARKS: ' + hMarkMode().toUpperCase(), fn: () => { const m = hMarkMode(); SETTINGS.marks = m === 'near' ? 'all' : m === 'all' ? 'off' : 'near'; saveSettings(); sfx('ui'); }, hint: 'Signs over your townsfolk: working, hauling, resting, taking cover. OFF: none. NEAR: those by you. ALL: everyone.' });   // (16-hearth/44-marks.js. Said short: it was half as long again as any other setting's line, and the one drawn small under the settings on a small phone; the guide says the rest)
  L.push({ l: 'TEXT AND UI SIZE: ' + size.toUpperCase(), short: 'SIZE: ' + size.toUpperCase(), fn: () => { SETTINGS.uiSize = size === 'normal' ? 'large' : size === 'large' ? 'small' : 'normal'; saveSettings(); resize(); sfx('ui'); }, hint: 'How big every word and button is drawn. LARGE: bigger, and less fits on the screen. SMALL: smaller, and more fits.' });
  L.push({ l: 'EFFECTS: ' + (SETTINGS.fx === 'plain' ? 'PLAIN' : 'FULL'), fn: flip('fx', 'plain', 'full'), hint: hearth ? 'FULL: mist and ash on the air, and a glow about lit windows. PLAIN: none of them, for a slow machine.' : 'Glow, coloured air, mist and drops on the screen. PLAIN for a slow machine.' });
  L.push({ l: 'SCREEN MOTION: ' + (calmOn() ? 'CALM' : 'FULL'), short: 'MOTION: ' + (calmOn() ? 'CALM' : 'FULL'), fn: () => { SETTINGS.calm = !calmOn(); saveSettings(); sfx('ui'); }, hint: hearth ? 'CALM: the screen shakes less, a heavy blow does not stop the moment, and the red edge of a bad wound keeps still.' : 'CALM: less shaking, and no wobble when you feel sick.' });
  L.push({ l: 'FPS MODE: ' + (SETTINGS.fpsMode ? 'ON' : 'OFF'), fn: () => { SETTINGS.fpsMode = !SETTINGS.fpsMode; if (SETTINGS.fpsMode && G.parts) G.parts.length = 0; saveSettings(); sfx('ui'); }, hint: hearth ? 'No sparks, mist or glow, for speed.' : 'No particles and a barer HUD, for speed.' });
  // (a town keeps the rest on a board of its own, behind the cog by the map: from the menu there is a way to it too. 16-hearth/63-calm.js)
  if (G.state === 'play' && WORLD.hearth) L.push({ l: 'VIEW AND POPUPS', fn: () => hCalmShow('hset'), hint: 'What the cog by the map opens: point of view, field of view, quest popups, the map, a cap on frames, the weather\'s blur.' });
  return L;
}
// the switches as buttons, cols across, from y; returns the height (draw false only measures)
function settingGrid(c, x, y, w, L, cols, draw) {
  const S = KIT.sizes, cw = floor((w - S.gap * (cols - 1)) / cols), rows = ceil(L.length / cols);
  if (draw) L.forEach((q, i) => {
    const bx = x + (i % cols) * (cw + S.gap), by = y + floor(i / cols) * (S.bh + S.gap);
    if (q.set) settingSlide(c, bx, by, cw, q); else kbutton(c, bx, by, cw, q.l, q.fn, { short: q.short });
    if (q.hint && kin(bx, by, cw, S.bh)) KIT.why = q.hint;
  });
  return rows * (S.bh + S.gap) - S.gap;
}
// (7.4) a switch that is a slider: a button's box, filled from the left as far as it is set. A press along it sets it
// there; held and drawn along, it follows the pointer. (By the keyboard its own fn steps it.)
function settingSlide(c, x, y, w, q) {
  const S = KIT.sizes, h = S.bh, tag = 'btn:' + q.l.split(':')[0], foc = kfoc(tag), hv = kin(x, y, w, h), lit = hv || foc, acc = KIT.col;
  const at = () => clamp((mouse.ux - x - 2) / max(1, w - 4), 0, 1);
  if (hv && (mouse.l || mouse.held) && !KIT.T) q.set(at());   // (drawn along with the button held)
  c.fillStyle = lit ? acc : '#4a4460'; c.fillRect(x, y, w, h); c.fillStyle = '#1d1a29'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  const fw = round((w - 4) * clamp(q.slide, 0, 1)); c.fillStyle = lit ? mix('#3a3350', acc, .45) : mix('#262234', acc, .3); c.fillRect(x + 2, y + 2, fw, h - 4);
  c.fillStyle = lit ? '#fff1a8' : acc; c.fillRect(x + 2 + max(0, fw - 2), y + 1, 2, h - 2);   // (the knob)
  textC(c, q.l, x + w / 2, y + round((h - 8) / 2), lit ? '#fff1a8' : '#fff', 1, drawText);
  hit(x, y, w, h, () => { if (inR(x, y, w, h)) q.set(at()); else q.fn(); }, false, tag);
}
function drawSettings(c) {
  menuBackdrop(c, 'settings'); kview('settings');
  const S = KIT.sizes, L = settingRows(false), cols = menuMode() === 'narrow' ? 1 : 2, bodyH = settingGrid(c, 0, 0, 100, L, cols, false);
  const F = menuFrame('settings', 340, 29 + bodyH + 8 + S.bh + 10); menuHero(c, 'settings', F);
  const K = kcard(c, F.x, F.y, F.w, F.h, 'settings', 'SETTINGS', { foot: true, i: 0 }), x = K.x + 8, w = K.w - 16;
  const B = { x: K.x + 1, y: K.by - 2, w: K.w - 2, h: K.footY - 2 - K.by }, sc = bodyH + 4 > B.h, dy = sc ? kscroll(c, B, bodyH + 4, 'settings') : 0;
  settingGrid(c, x, K.by + 1 + dy, w, L, cols, true);
  if (sc) kscrollEnd(c);
  const bw = KIT.T ? 72 : 62;
  kbutton(c, K.x + K.w - 8 - bw, K.footY + 5, bw, 'BACK', menuBack, { main: true });
}
Object.assign(MENU_ART, {
  // a cog that turns an eighth every half second
  cog(c, x, y) {
    const f = ((performance.now() / 500) | 0) & 1;
    c.fillStyle = '#8b8fa3'; c.fillRect(x + 4, y + 3, 8, 10); c.fillRect(x + 3, y + 4, 10, 8);
    c.fillStyle = '#d8d4e6';
    if (f) { c.fillRect(x + 7, y, 2, 3); c.fillRect(x + 7, y + 13, 2, 3); c.fillRect(x, y + 7, 3, 2); c.fillRect(x + 13, y + 7, 3, 2); }
    else { c.fillRect(x + 2, y + 2, 2, 2); c.fillRect(x + 12, y + 2, 2, 2); c.fillRect(x + 2, y + 12, 2, 2); c.fillRect(x + 12, y + 12, 2, 2); }
    c.fillStyle = '#1d1a29'; c.fillRect(x + 6, y + 6, 4, 4);
  }
});
Object.assign(MENUS, {
  settings: { col: '#b9bdd0', art: 'cog', motes: 'dust', place: 'SETTINGS', sound: 'ui' }
});
MENU_PARENT.settings = 'title';
