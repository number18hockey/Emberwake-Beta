// ============================================================
//  THE HEARTH: what holds the day, and the Escape key (brief 6.12).
//  One rule: whatever asks the player something holds the day until it is answered (hAsk, 7-raids.js), and so does a
//  book opened over the world, the ledger (B T K F U J L) and the realm (R), as the war table and the road's board
//  always did; each says so, under it ("the day waits while you read"). The numbers across the top open no book while
//  foes are near. Escape shuts what is on top, and only that: never the pause menu in the same press, nor a moment
//  after, when a second press is a stray. SAVE in the pause menu says when the world was saved. And a new world is
//  told, once, what it is like (what the pause menu's THIS WORLD says).
//    hBookOpen   a book is open over the world            hWaitSay    "the day waits while you read", under a panel
//    hTopOpen    a number across the top, pressed         hEscShut    Escape (or a press) has shut something: when
//    hEscStray   a press of Escape a moment after that    hWaitWatch  a frame: has something gone, shut by a press?
//    hSavedLine  what SAVE says it did                    hWorldCard  THIS WORLD, at the start (hWorldBusy: not now)
//    hPausedMark the one small PAUSED mark (8.12), wherever the day is paused
//  The numbers: BALANCE_CONFIG.hold
// ============================================================
// esc: when something was last shut (performance.now). in: the last press of a key, a button or a finger. was: what
// stood open over the world the frame before
const HWAIT = { esc: -1e9, in: -1e9, was: '' };
addEventListener('keydown', e => { if (!e.repeat) HWAIT.in = performance.now(); }, true);
addEventListener('pointerdown', () => { HWAIT.in = performance.now(); }, true);
addEventListener('pointerup', () => { HWAIT.in = performance.now(); }, true);
const hBookOpen = () => UI.open === 'town' || UI.open === 'realm';

// ---------------- saying so ----------------
// (as the war table says it: 18-wartable.js) a tab hanging from the foot of a panel at x, y, w, h: what day it is, and
// that the day waits while you `word` (read, choose). Clear of the panel's own lines, which end 7 pixels above its foot
function hWaitSay(c, x, y, w, h, word) {
  // (8.12: on a phone with a panel open, CLOSE stands where the top bar shows PAUSED: the mark goes in this tab instead)
  const mk = mobileDevice && !!UI.open && hearthSpeed() === 0, mw = mk ? textW('PAUSED') + 14 : 0;
  const say = (hearthSpeed() > 0 ? 'the day goes slowly while you ' : 'the day waits while you ') + word, s = 'day ' + hTownDay() + ', ' + hHourWord().toLowerCase() + ': ' + say, t = textW(s) + 10 + mw <= w - 40 ? s : say;   // (slowly: BALANCE_CONFIG.hold.book above 0)
  const tw = textW(t) + 10 + mw, tx = round(x + (w - tw) / 2), ty = round(y + h - 4);
  hPlate(c, tx, ty, tw, 11, 'inset'); drawText(c, t, tx + 5 + mw, ty + 2, '#8b8fa3'); if (mk) hPausedMark(c, tx + 2, ty, 'the day waits while you ' + word, 11);
}
// (8.12) the one mark that says the day is paused, wherever it stands: a small plate reading PAUSED, its top left at x, y.
// The top bar wears it in place of the speed buttons (8-panels.js); THE ROAD and the war table, which stand over the top
// bar, wear it by their names (49-wayside.js, 18-wartable.js); a panel on a phone in the tab under it (hWaitSay). why:
// what holds the day, on its tip. Returns how wide it is
function hPausedMark(c, x, y, why, h) {
  const w = textW('PAUSED') + 10;
  hBtn(c, x, y, w, h || 12, 'PAUSED', () => sfx('ui'), { on: 1, tag: 'btn:PAUSED', tip: [['THE DAY IS PAUSED', HUI.gold, HUI_IC.speed], [why, HUI.dim], ['your ' + TOWN.speed + 'x comes back once that is over', HUI.mute]] });
  return w;
}

// ---------------- the numbers across the top ----------------
// (a stock, the people, silver, renown: each opens its page of a book, but not while foes are near: the book would
// stand over the fight. The press is still the number's, so it is not a press on the world either)
function hTopOpen(fn) {
  if (!HWD.danger) { fn(); return; }
  sfx('deny'); const u = HU.cmd; if (u && !TOWN.pops.some(p => p.text === 'not now: foes near' && p.t < BALANCE_CONFIG.hold.deny)) hPopAt(u.x, u.y - 34, 'not now: foes near', HUI.bad);
}

// ---------------- Escape ----------------
const hEscShut = () => { HWAIT.esc = performance.now(); };
// (a press of Escape soon after something was shut: the hand meant the same thing twice, not the menu)
const hEscStray = () => performance.now() - HWAIT.esc < BALANCE_CONFIG.hold.esc;
// each frame (8-panels.js drawTownHud): what stands open over the world, a panel, a question or a card. If it has gone
// just after a press (a click on its x, the key that opened it), that was a shutting, as much as Escape is. And THIS
// WORLD's card gives way the frame the warden turns to something (a building taken in hand: the next click is on the land)
function hWaitWatch() {
  const Rp = TOWN.report, now = UI.open || (TOWN.ask ? 'ask' : '') || (Rp && Rp.t >= 0 ? 'card' : ''), was = HWAIT.was; HWAIT.was = now;
  if (was && was !== now && performance.now() - HWAIT.in < BALANCE_CONFIG.hold.press) hEscShut();
  if (Rp && Rp.world && hWorldBusy()) hWorldYield(Rp);
}

// ---------------- SAVE ----------------
// (the pause menu's SAVE: 10-interface/6-panel-menus.js) what it did, in words: 'Saved, day 6 dawn'. Nothing, if
// nothing was saved (a friend's town you only visit)
function hSavedLine() {
  const N = G.savedNote; if (!N) return ''; if (!N.ok) return 'Could not save.';
  return WORLD.hearth && HS ? 'Saved, day ' + hTownDay() + ' ' + hHourWord().toLowerCase() : 'Saved.';
}

// ---------------- THIS WORLD, at the start ----------------
// (the pause menu's THIS WORLD and the hearth's card say what this world is like. A new world is told too, once, on a
// card: when the fire is lit and its first words said, 90-flow.js hFlowTick says the names in a line and asks for the
// card, HS.trCard.) The town's own words where it has them (HTRAIT_HERE: 90-flow.js), else the world's. It is the least
// of all that is said: it comes only into a quiet moment (no banner, card, question, word of something done or line of
// the fire's, no panel, and the warden about nothing else: hWorldBusy), stands hold.world ticks, and gives way at once to
// anything else that comes (a card: 7-raids.js hReport) or that the warden turns to; put away before it had stood
// hold.worldMin, it comes again at the next quiet moment, hold.worldAgain times at most. It is for the start: if no quiet
// moment comes within hold.worldBy ticks of the line (HS.trBy), it does not come at all, rather than in between later
// things. And it takes no click but on its x (8-panels.js hReportDraw): a press where it stands is the land's, as if it
// were not there
function hWorldCard() {
  if (!hTraitLines()) return;
  const lines = WT_KEYS.map(k => { const t = TRAITS[k]; return [t.n + ': ' + (HTRAIT_HERE[k] || t.d.charAt(0).toLowerCase() + t.d.slice(1).replace(/\.$/, '')), TRAIT_COL[t.g]]; });
  lines.push(['the pause menu keeps this, under THIS WORLD', '#8b8fa3']);
  hTell('THIS WORLD', '#8ff5e6', lines, 0, { world: 1, ic: HUI_IC.map, t: 1300 - BALANCE_CONFIG.hold.world });   // (a card's life is 1300 ticks: 1-hearth.js hearthTick)
}
// the warden about something else: a building in hand or its card open, E held on something, the view from above, the
// wheel, a fight, a fall, a raid
const hWorldBusy = () => !!(TOWN.place || TOWN.sel || HWD.act || TOWN.cmdv || HARMY.wheel || HWD.danger || HWD.fall || G.dialog || hRaidOn());
// the card put away for something else (Rp: it): asked for again if it was up too short a while to be read (S.trAgain:
// how often it has been, kept only while the page is open)
function hWorldYield(Rp) {
  const K = BALANCE_CONFIG.hold, S = HS; if (TOWN.report === Rp) TOWN.report = null;
  if (S && Rp.t < 1300 - K.world + K.worldMin && (S.trAgain = (S.trAgain | 0) + 1) <= K.worldAgain) S.trCard = 1;
}
// a tick (90-flow.js hFlowTick): the card, asked for, comes into a quiet moment, if one comes in time; and gives way to a
// banner or a toast
function hWorldTick() {
  const S = HS, Rp = TOWN.report; if (Rp && Rp.world && (HUI.toasts.length || (G.banner && G.banner.t >= 0) || hWorldBusy())) hWorldYield(Rp);
  if (S.trCard && TOWN.t > (S.trBy || 0)) S.trCard = 0;
  if (S.trCard && !hMsgBusy() && !HUI.toasts.length && !G.sayCur && !UI.open && !hWorldBusy()) { S.trCard = 0; hWorldCard(); }
}
