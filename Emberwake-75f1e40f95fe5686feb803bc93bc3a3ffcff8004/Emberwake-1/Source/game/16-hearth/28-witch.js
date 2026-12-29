// ============================================================
//  THE HEARTH: witchcraft.
//  The warden is a hedge-witch as well as a fighter. Essence fills by itself (faster after dark, and twice as fast by
//  the old stones) and pays for spells: twelve of them in three paths, found out in the country and kept in the
//  grimoire (34-grimoire.js). Four are to hand at a time, on Z X C V (on a phone, the slots over your wounds).
//    HSPELL / HCAST   what each spell is, and what it does when it is cast        hCast    one, at what you look at
//    hZone            a mark on the ground. A telegraph: what lands there after a breath, so that whoever it would hurt
//                     can see it coming and get out of it (hWitchDodge). Or ground that lingers: rot, fire, a ward
//    hStatus          what a spell leaves on a body (u.ws): hex, burn, chill, chant, ward, leech
//    hWound           a wound that is not a blow (burning, rot, a leech's draw): no shove, no shield, no parry
//    hWitchDmg        every blow passes through here (12-units.js hHit): hexes, chants, wards, runes, weaknesses
//    hWitchDodge      a body standing where something is about to land steps out of it, if it is quick enough to see
//    hWitchPick       whom a squad strikes first (16-squads.js): the cursed, the stunned, whoever casts, and whoever
//                     is on your archers, your medics or you
//  HS.witch is kept with the town. HWITCH is the moment (cooldowns, what is on the ground) and is never saved.
// ============================================================
const HWITCH = { cd: {}, zones: [], zid: 0, boss: null, t: 0, lowT: -99, castT: -99, castK: '', thorns: [], oil: 0, near: 0 };
const HPATH = { hex: { n: 'HEXES & CURSES', col: '#c58cf2' }, arc: { n: 'ARCANE & ELEMENTS', col: '#ff9a52' }, rite: { n: 'WITCHCRAFT & RITUALS', col: '#8fe07c' } };
// cost: essence. cd: ticks before it can be cast again. rng: how far off it can be cast. r: the size of what it covers
const HSPELL = {
  hex: { n: 'WITHERING HEX', p: 'hex', cost: 12, cd: 180, rng: 170, col: '#c58cf2', d: 'curse one foe: every blow on it bites deeper, its own blows land softer, and your squads strike it first', how: 'a bargain struck at a crossroads shrine' },
  dread: { n: 'DREAD', p: 'hex', cost: 22, cd: 960, rng: 160, r: 44, col: '#a77ae0', d: 'a circle of terror: after a breath, whoever stands in it breaks and runs. the dead only stagger', how: 'the Hollow Baron keeps it' },
  leech: { n: 'BLOOD LEECH', p: 'hex', cost: 16, cd: 480, rng: 140, col: '#e2483b', d: 'draw the life out of one foe, a little at a time, into your own wounds', how: 'a grimoire in a crypt' },
  bane: { n: 'BANE OF ROT', p: 'hex', cost: 28, cd: 1320, rng: 170, r: 52, col: '#9bcc68', d: 'rot the ground: whoever stands on it sickens, slows, and is cursed while it lasts', how: 'the Barrow King keeps it' },
  bolt: { n: 'EMBER BOLT', p: 'arc', cost: 8, cd: 54, rng: 210, col: '#ff8a3d', d: 'a spark of the hearth, thrown: it burns where it lands. it grows with the fire', how: 'the hearth, when it is first lit' },
  frost: { n: 'RIME NOVA', p: 'arc', cost: 18, cd: 720, r: 64, col: '#8fd8ff', d: 'a ring of frost out from where you stand: all in it are slowed, and a blow being wound up is broken', how: 'a rite at the standing stones, after dark' },
  storm: { n: 'THUNDERCALL', p: 'arc', cost: 24, cd: 600, rng: 190, r: 36, col: '#fff1a8', d: 'call the lightning down: after a breath it strikes through shields, and stuns', how: 'the stones of a ruined watchtower remember it' },
  flame: { n: 'WALL OF FLAME', p: 'arc', cost: 22, cd: 1080, rng: 170, r: 40, col: '#ff6a2a', d: 'set the ground alight a while: what crosses it burns, and most will not cross it', how: 'salamander ink, brewed at a cauldron' },
  familiar: { n: 'CALL THE FAMILIAR', p: 'rite', cost: 20, cd: 2400, col: '#8fe07c', d: 'your bound familiar comes to fight at your side a while (with none bound, a raven)', how: "a grimoire in a witch's hut" },
  chant: { n: 'WAR CHANT', p: 'rite', cost: 24, cd: 1800, r: 140, col: '#c8f07c', d: 'everyone of yours near you hits harder and holds their nerve, a while', how: 'war-drum ink, brewed at a cauldron' },
  raise: { n: 'RAISE THE FALLEN', p: 'rite', cost: 30, cd: 2700, rng: 160, r: 110, col: '#8ff5c8', d: 'the dead near where you look get up and fight for you until the spell runs out', how: 'Mother Gristle keeps it' },
  ward: { n: 'HEDGE WARD', p: 'rite', cost: 22, cd: 1440, rng: 150, r: 56, col: '#ffe08a', d: 'a circle of protection on the ground: yours inside it take less, and mend', how: "the Ash Choir's grimoire, taken at a ritual clearing" }
};
const HSPELL_K = Object.keys(HSPELL), HSPELL_KEYS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV'], HSPELL_CAP = ['Z', 'X', 'C', 'V'];
const hEssMax = () => 60 + ((HS && HS.witch && HS.witch.max) | 0) + (HS ? hEssMore() + hEssExtra() : 0);   // (hEssExtra: the grimoire's studies, a rare work. 60-explore.js)
// what a spell costs and how long until it comes round again: the witch's tower takes some off both (36-buildings.js)
// (and the upgrade trees take a third off a path's: 46-trees.js)
const hSpellCost = D => round(D.cost * (1 - (HS ? hSpellK() : 0)) * (HS ? hTreeSpellK(D) : 1)), hSpellCd = D => round(D.cd * (1 - (HS ? hSpellK() : 0)) * (HS ? hTreeSpellK(D) : 1));
const hWitchOn = () => !!(HS && HS.witch && HS.witch.known.length);
const hSpellPow = () => 1 + .12 * min(8, HS ? HS.fire : 0);
Object.assign(SFX, {
  cast() { tone('sine', 440, 880, .16, .07); noise(.18, .07, 3000, 6500, 2, 'highpass'); },
  hexed() { tone('sawtooth', 220, 104, .32, .06); tone('sine', 330, 160, .36, .05, .05); },
  frost() { noise(.42, .16, 6500, 1800, 2, 'highpass'); for (let i = 0; i < 5; i++) { const f = 3000 + Math.random() * 3000; noise(.025, .09 + Math.random() * .05, f, f * .8, 5, 'bandpass', .03 + i * .06 + Math.random() * .03); } },   // (cold coming down: a hiss, and ice cracking as it forms)
  rite() { tone('sine', 98, 196, 1.8, .18); tone('sine', 147, 294, 1.8, .12, .3); tone('sine', 196, 392, 1.8, .09, .6); },
  wardrum() { for (const [d, v] of [[0, 1], [.3, .85]]) { noise(.32, .9 * v, 150, 50, 2.5, 'lowpass', d); noise(.07, .3 * v, 650, 300, 1.2, 'bandpass', d); } }   // (a war drum, struck twice: the skin, and the boom under it; no note)
});
// an ember thrown up, drawn over the dark with the hearth's own (27-feel.js hFeelLit)
const hEmber = (x, y, life) => hFx('ember', x, y, { life: life || 34, ph: Math.random() * 6.3, dr: frand(-.12, .12) });
// lightning out of the sky to the ground: a jagged line, bright, then gone
HFXK.bolt = (c, f, k) => {
  if (k > .6) return; c.globalAlpha = 1 - k / .6; c.fillStyle = k < .15 ? '#ffffff' : '#fff1a8'; let x = f.x, y = f.y - 150;
  for (let i = 0; i < 15; i++) { const nx = f.x + (hh(f.x | 0, i, f.y | 0) - .5) * 16 * (1 - i / 15), ny = f.y - 150 + (i + 1) * 10; const n = ceil(hypot(nx - x, ny - y)); for (let j = 0; j < n; j++) c.fillRect(round(lerp(x, nx, j / n)), round(lerp(y, ny, j / n)), 2, 1); x = nx; y = ny; }
  c.globalAlpha = 1;
};

// ---------------- kept with the town ----------------
// ess: essence now. max: essence beyond the first sixty (the stones give it). known: spells. slot: the four to hand.
// runes, rune {w, a} your own, arun {w, a} the army's; bag: reagents; brews; mw: masterworks (29-runes.js).
// lore, seen: the bestiary; fam: a bound familiar (30-bestiary.js). wild, wday: the wild places; fog (31, 32)
function hWitchBlank() { return { ess: 60, max: 0, known: [], slot: ['', '', '', ''], runes: [], rune: { w: '', a: '' }, arun: { w: '', a: '' }, bag: {}, brews: {}, mw: { w: 0, a: 0 }, lore: [], seen: {}, fam: null, wild: {}, wday: {}, fog: '', told: {} }; }
function hWitchLoad(S, d) {
  const W = S.witch = hWitchBlank(); if (!d || typeof d !== 'object') return;
  const list = (a, ok) => Array.isArray(a) ? a.filter((k, i) => typeof k === 'string' && ok(k) && a.indexOf(k) === i) : [];
  W.max = clamp(d.max | 0, 0, 60); W.ess = clamp(num(d.ess, 60), 0, HS === S ? hEssMax() : 60 + W.max);   // (with a witch's tower: its lots are read before this)
  W.known = HSPELL_ON ? list(d.known, k => !!HSPELL[k]) : []; if (Array.isArray(d.slot)) W.slot = [0, 1, 2, 3].map(i => W.known.includes(d.slot[i]) && d.slot.indexOf(d.slot[i]) === i ? d.slot[i] : '');
  W.runes = list(d.runes, k => typeof HRUNE !== 'undefined' && !!HRUNE[k]);
  for (const s of ['rune', 'arun']) if (d[s] && typeof d[s] === 'object') for (const p of ['w', 'a']) { const k = d[s][p]; if (W.runes.includes(k) && HRUNE[k].on === p) W[s][p] = k; }
  if (d.bag && typeof d.bag === 'object' && typeof HREAG !== 'undefined') for (const k in HREAG) if (d.bag[k]) W.bag[k] = clamp(d.bag[k] | 0, 0, 999);
  if (d.brews && typeof d.brews === 'object' && typeof HBREW !== 'undefined') for (const k in HBREW) if (d.brews[k]) W.brews[k] = clamp(d.brews[k] | 0, 0, 99);
  if (d.mw && typeof d.mw === 'object') W.mw = { w: d.mw.w ? 1 : 0, a: d.mw.a ? 1 : 0 };
  W.lore = list(d.lore, k => typeof HLORE !== 'undefined' && !!HLORE[k]);
  if (d.seen && typeof d.seen === 'object') for (const k in d.seen) if (Array.isArray(d.seen[k]) && /^[a-z]{2,12}$/.test(k)) W.seen[k] = [max(0, d.seen[k][0] | 0), max(0, d.seen[k][1] | 0)];
  if (d.fam && typeof d.fam === 'object' && typeof HFAM !== 'undefined' && HFAM[d.fam.k]) W.fam = { k: d.fam.k, n: String(d.fam.n || '').slice(0, 16) };
  for (const s of ['wild', 'wday']) if (d[s] && typeof d[s] === 'object') for (const k in d[s]) if (/^\d{1,3}$/.test(k)) W[s][k] = max(0, num(d[s][k], 0));
  if (typeof d.fog === 'string') W.fog = d.fog.slice(0, 4096);
  if (d.told && typeof d.told === 'object') for (const k in d.told) if (/^[a-z0-9]{1,16}$/i.test(k)) W.told[k] = num(d.told[k], 1);
  if (W.told.bolt && W.told.boltBeat === undefined && W.known.includes('bolt') && S.lots && Object.keys(S.lots).length) W.told.boltBeat = 1;   // (a town from before the lesson was a beat of its own: it had the banner at the lighting)
}
function hWitchSave() {
  const W = HS.witch; if (!W) return null; const bag = {}, brews = {}; for (const k in W.bag) if (W.bag[k]) bag[k] = W.bag[k]; for (const k in W.brews) if (W.brews[k]) brews[k] = W.brews[k];
  return { ess: r1(W.ess), max: W.max, known: W.known, slot: W.slot, runes: W.runes, rune: W.rune, arun: W.arun, bag, brews, mw: W.mw, lore: W.lore, seen: W.seen, fam: W.fam, wild: W.wild, wday: W.wday, fog: typeof hFogSave === 'function' ? hFogSave() : W.fog, told: W.told };
}
// a world has opened: nothing is on the ground yet, and nothing is cooling
function hWitchBegin() {
  if (!HS.witch) HS.witch = hWitchBlank();
  Object.assign(HWITCH, { cd: {}, zones: [], boss: null, t: 0, lowT: -99, castT: -99, castK: '', thorns: [], oil: 0, near: 0, night: 0 });
  hComboBegin();
  if (typeof hFogBegin === 'function') hFogBegin(); if (typeof hWildBegin === 'function') hWildBegin(); if (typeof hBestBegin === 'function') hBestBegin();
  if (typeof hWildOwed === 'function') hWildOwed();   // (what a place done had still to give: 31-wild-places.js)
}
// a spell is learned: it goes into the first empty slot, and the country hears it
// (quiet: no banner of its own; what taught it tells of it. 53-conquest.js. 'later': nothing said at all yet: the
// lesson comes as a beat of its own, hSpellLesson)
const hGrimKey = () => hKey('forge');   // (the grimoire lives in FORGE & MAGIC; B is BUILD)
// Spells are no longer part of the game (it is kept simple: a blade, a shield, a salve and a fire pot), so nothing is
// learned now, and HSPELL_ON stays off. The rest is kept for the day they might come back
const HSPELL_ON = false;
function hLearn(k, why, quiet) {
  const W = HS && HS.witch; if (!HSPELL_ON || !W || !HSPELL[k] || W.known.includes(k)) return false; W.known.push(k); const i = W.slot.indexOf(''); if (i >= 0) W.slot[i] = k;
  const D = HSPELL[k], first = W.known.length === 1, gk = hGrimKey(); sfx('newmove', 0); sfx('rite', 0);
  if (quiet === 'later') { G.dirty = true; return true; }
  if (!quiet) G.banner = { text: D.n, sub: hSpellSub(k, why, i), t: 0 };
  hSay('A spell learned: ' + D.n.toLowerCase() + '. ' + D.d + '.', HPATH[D.p].col);
  if (first) hSay(gk + ': the grimoire. Essence fills by itself, faster after dark.', '#c58cf2');
  if (HU.cmd) hFx('ring', HU.cmd.x, HU.cmd.y - 4, { life: 40, r: 50, col: D.col });
  G.dirty = true; return true;
}
// the banner's line under a spell's name: what taught it, and how it is cast
function hSpellSub(k, why, i) { return (why ? why + '. ' : '') + (i < 0 ? 'it waits in the grimoire (' + hGrimKey() + ')' : mobileDevice ? 'touch its slot over your wounds to cast it' : HSPELL_CAP[i] + ' casts it, at what you look at: aim, ' + HSPELL_CAP[i] + ', step back'); }
// the first spell's lesson, as a beat of its own: after the first building is laid out (or a while, at most), with no
// banner up and nothing in hand (2.2: the best moment of the opening is not drowned)
function hSpellLesson() {
  const S = HS, W = S.witch; if (!W.told.bolt || W.told.boltBeat || !W.known.includes('bolt')) return;
  const due = Object.keys(S.lots).length > 0 || G.time - (W.boltAt || 0) > BALANCE_CONFIG.msg.spellWait; if (!due || G.banner || TOWN.place || UI.open) return;
  W.told.boltBeat = 1; const i = W.slot.indexOf('bolt');
  G.banner = { text: HSPELL.bolt.n, sub: hSpellSub('bolt', 'the fire knows the hand that lit it', i), t: 0 };
  hSay('A spell learned: ember bolt. ' + HSPELL.bolt.d + '. ' + hGrimKey() + ': the grimoire. Essence fills by itself, faster after dark.', HPATH[HSPELL.bolt.p].col);
  if (HU.cmd) hFx('ring', HU.cmd.x, HU.cmd.y - 4, { life: 40, r: 50, col: HSPELL.bolt.col }); G.dirty = true;
}

// ---------------- a tick of it ----------------
function hWitchTick() {
  const S = HS, W = S && S.witch; if (!W) return; HWITCH.t++;
  // the first spell: the hearth's own spark answers the hand that lit it
  if (S.fire > 0 && !W.known.includes('bolt') && !W.told.bolt) { W.told.bolt = 1; W.boltAt = G.time; hLearn('bolt', 'the fire knows the hand that lit it', 'later'); }
  hSpellLesson();
  const top = hEssMax(), night = G.dn <= .3; if (W.ess < top) W.ess = min(top, W.ess + (night ? 1.25 : .65) * (HWITCH.near ? 2 : 1) * hTreeEssK() / 60); else if (W.ess > top) W.ess = top;
  for (const k in HWITCH.cd) if (HWITCH.cd[k] > 0) HWITCH.cd[k]--;
  hZonesTick(); hStatusTick(); hSumTick();
  if (HWITCH.thorns.length) { const T = HWITCH.thorns.splice(0); for (const [a, n, v] of T) if (hAlive(a)) hWound(a, n, v, 'edge'); }
  if (typeof hBestTick === 'function') hBestTick();
  if (typeof hWildTick === 'function') hWildTick();
  if (typeof hSanctTick === 'function') hSanctTick();
  if (typeof hWayTick === 'function') hWayTick();   // (what is met along the roads, and the waystones: 49-wayside.js)
  if (typeof hFogTick === 'function') hFogTick();
  if (typeof hRuneTick === 'function') hRuneTick();
  if (HU.t % 30 === 0 && typeof hAirLanterns === 'function') hAirLanterns();   // (a lantern in each squad after dark: 33-witch-air.js)
  if (HU.t % 15 === 0) hBossLook();
}
// the biggest thing in view that is not yours and means harm: its name and its wounds go across the top (34-grimoire.js)
function hBossLook() { const c = HU.cmd; let b = null, bd = 360; if (c) for (const u of HU.list) if (u.boss && hAlive(u) && !u.calm && u.team !== 0 && !HU.truce[u.team]) { const d = hDist(u, c); if (d < bd) { bd = d; b = u; } } HWITCH.boss = b; }

// ---------------- casting ----------------
// Z X C V (the tick reads them, in 15-warden.js; a press on a slot comes here too)
function hWitchKeys(u) { const W = HS.witch; if (!W || !W.known.length) return; for (let i = 0; i < 4; i++) if (pressed[HSPELL_KEYS[i]]) { pressed[HSPELL_KEYS[i]] = false; hCastSlot(i); } }
function hCastSlot(i, near) { const k = HS.witch && HS.witch.slot[i]; if (!k) { sfx('deny'); hCastNo('', 'empty', i); return false; } return hCast(k, near); }   // (and why not, said: 75-spells.js)
// (7.2) the phone's SPELL button: the spell last cast if it can be cast now, else the first to hand that can, at the nearest
// foe; if none can, the first to hand is tried, and says why not. hTouchSpellOn: is there essence for one of them
function hTouchSpell() {
  const W = HS.witch; if (!W) return false; const can = i => !!W.slot[i] && !hCastWhy(W.slot[i]), last = W.slot.indexOf(HWITCH.castK);
  const i = last >= 0 && can(last) ? last : [0, 1, 2, 3].find(can);
  return hCastSlot(i === undefined ? max(0, W.slot.findIndex(k => !!k)) : i, true);
}
function hTouchSpellOn() { const W = HS && HS.witch; return !!W && hWitchOn() && W.slot.some(k => k && HSPELL[k] && (W.ess >= hSpellCost(HSPELL[k]) || !!hSatStuff(HSPELL[k]))); }   // (or a find in the satchel to burn for it: 88-satchel.js)
function hCastWhy(k) {
  const W = HS.witch, u = HU.cmd, D = HSPELL[k]; if (!W || !D || !W.known.includes(k)) return 'not known';
  if (!u || u.st === 'down' || HWD.fall) return 'you are down';
  if (HWITCH.cd[k] > 0) return 'not ready yet';
  if (W.ess < hSpellCost(D) && !hSatStuff(D)) return 'not enough essence';   // (9.11: short of it, a cult sigil, grave ash or a bone charm in the satchel pays: 88-satchel.js)
  if (u.st === 'stun' || u.st === 'roll' || u.st === 'wind') return 'busy';
  if (TOWN.cmdv || UI.open) return 'not now';
  return '';
}
// where a spell goes: at what you look at (no further than it reaches), or, on a phone or from a press on its slot, at the
// nearest foe. foe: whoever stands there, for the spells that take one
function hAimAt(D, near) {
  const u = HU.cmd, R = D.rng || 0, P = BALANCE_CONFIG.spell; let x, y, foe = null, far = false;   // (far: what was aimed at is past its reach. 3.7)
  if (near || mobileDevice) { foe = hFoeNear(u, max(80, R)); if (foe) { x = foe.x; y = foe.y; } else { if (R && hFoeNear(u, R + P.out)) far = true; const a = u.aim !== undefined ? u.aim : u.ang; x = u.x + cos(a) * min(80, R || 80); y = u.y + sin(a) * min(80, R || 80); } }
  else { x = TOWN.mx; y = TOWN.my + 4; foe = hFoeAt(TOWN.mx, TOWN.my, 22) || hFoeAt(x, y, 36); if (R && hypot(x - u.x, y - u.y) > R + P.slack) far = true; }
  const d = hypot(x - u.x, y - u.y); if (R && d > R) { x = u.x + (x - u.x) / d * R; y = u.y + (y - u.y) / d * R; }
  if (foe && R && hDist(u, foe) > R + 24) { foe = null; far = true; }
  return { x, y, foe, far };
}
function hCast(k, near) {
  const why = hCastWhy(k); if (why) { sfx('deny'); if (why === 'not enough essence') HWITCH.lowT = HU.t; else if (why === 'not ready yet') HWITCH.waitT = HU.t; hCastNo(k, why); return false; }
  const W = HS.witch, u = HU.cmd, D = HSPELL[k], A = hAimAt(D, near);
  if (A.far && HSPELL_AIMED[k]) { sfx('deny'); hCastNo(k, 'too far'); return false; }   // (past its reach: nothing spent, and said. 75-spells.js)
  if (!HCAST[k](u, A, D)) { sfx('deny'); hCastNo(k, 'no target'); return false; }
  hCastDone(k);
  hSatSpend(D); HWITCH.cd[k] = hSpellCd(D); HWITCH.castT = HU.t; HWITCH.castK = k;
  if (u.st === 'idle' || u.st === 'rec') { u.st = 'rec'; u.stT = 14; u.struck = HU.t; }
  hFx('ring', u.x, u.y - 4, { life: 16, r: 11, col: D.col }); sfx('cast', 0); G.dirty = true; return true;
}
// the one a spell that takes one goes to: whoever was aimed at, or whoever is nearest that point
function hSpellFoe(u, A, D) { const f = A.foe || hFoeAt(A.x, A.y, 44); return f && hDist(u, f) <= (D.rng || 160) + 30 ? f : null; }
const HCAST = {
  bolt(u, A, D) { hBoltAt(u, A.foe, A.x, A.y, { shot: 5.2, dmg: round(12 * hSpellPow()), spell: 'ember', dt: 'fire', burn: 150, bd: 3, kb: 1.2, reach: D.rng }); return true; },   // (reach: thrown at a foe, it flies on past it. 3.7)
  hex(u, A, D) { const t = hSpellFoe(u, A, D); if (!t) return false; hStatus(t, 'hex', 720, u); t.calm = 0; hPopAt(t.x, t.y - 30, 'HEXED', D.col); hFx('ring', t.x, t.y - 4, { life: 22, r: 14, col: D.col }); sfx('hexed', 0); return true; },
  leech(u, A, D) { const t = hSpellFoe(u, A, D); if (!t) return false; hStatus(t, 'leech', 96, u); t.calm = 0; sfx('hexed', 0); return true; },
  dread(u, A, D) { hZone({ k: 'dread', x: A.x, y: A.y, r: D.r, t: 36, team: 0, from: u, col: D.col }); return true; },
  bane(u, A, D) { hZone({ k: 'bane', x: A.x, y: A.y, r: D.r, t: 20, dur: 420, team: 0, from: u, col: D.col, dmg: 3 * hSpellPow() }); return true; },
  frost(u, A, D) {
    let n = 0; sfx('frost', 0); hFx('ring', u.x, u.y - 2, { life: 26, r: D.r * 1.6, col: D.col }); hFx('ring', u.x, u.y - 2, { life: 18, r: D.r, col: '#e8f8ff' }); hSiegeQuench(u.x, u.y, D.r + 12);   // (a stronghold's brazier in it goes out: 51-siege.js)
    hNear(u.x, u.y, D.r + 8, o => { if (!hAlive(o) || o.team === 0 || HU.truce[o.team] || hDist(u, o) > D.r + o.r) return; n++; hHit(u, o, 8 * hSpellPow(), { arrow: 1, pierce: 1, ang: atan2(o.y - u.y, o.x - u.x), kit: { kb: 2.2 }, dt: 'frost' }); hStatus(o, 'chill', 300, u); if (o.st === 'wind') { o.st = 'stun'; o.stT = 30; } });
    return true;
  },
  storm(u, A, D) { hZone({ k: 'storm', x: A.x, y: A.y, r: D.r, t: 54, team: 0, from: u, col: D.col, dmg: 30 * hSpellPow() }); return true; },
  flame(u, A, D) { hZone({ k: 'flame', x: A.x, y: A.y, r: D.r, t: 14, dur: 360, team: 0, from: u, col: D.col, dmg: 4 * hSpellPow() }); hSiegeFire(A.x, A.y); return true; },
  familiar(u) { return typeof hCallFamiliar === 'function' && hCallFamiliar(u); },
  chant(u, A, D) {
    let n = 0; hNear(u.x, u.y, D.r, o => { if (!hAlive(o) || o.team !== 0 || hDist(u, o) > D.r) return; hStatus(o, 'chant', 900, u); n++; if (o !== u && Math.random() < .35) hBark(o, fpick(['HOLD!', 'FOR THE FIRE!', 'WITH YOU!', 'AYE!']), D.col); });
    sfx('rite', 0); sfx('wardrum', 0); hFx('ring', u.x, u.y - 2, { life: 34, r: D.r, col: D.col }); hPopAt(u.x, u.y - 32, 'WAR CHANT', D.col); return n > 0;
  },
  raise(u, A, D) {
    const dead = []; for (const o of HU.list) if (o.dead && !o.gone && o.team !== 0 && o.deadT < 1500 && o.look && (o.look.man || o.look.beast) && hypot(o.x - A.x, o.y - A.y) < D.r) dead.push(o);
    dead.sort((a, b) => hypot(a.x - A.x, a.y - A.y) - hypot(b.x - A.x, b.y - A.y)); let n = 0;
    for (const o of dead.slice(0, 3)) { o.gone = true; hRaised(o.x, o.y); n++; }
    if (!n && !hFree(A.x, A.y, 4, 0)) { hRaised(A.x, A.y); n = 1; }
    if (n) { sfx('rite', 0); sfx('roar', 0); hFx('ring', A.x, A.y - 2, { life: 30, r: 40, col: D.col }); } return n > 0;
  },
  ward(u, A, D) { hZone({ k: 'ward', x: A.x, y: A.y, r: D.r, t: 0, dur: 720, team: 0, from: u, col: D.col, good: 1 }); sfx('chime', 0); return true; }
};
// a bolt thrown: at the one aimed at, led a little, or at the ground. It flies straight and strikes the first it meets
function hBoltAt(u, t, x, y, K) {
  const aimed = !!(t && hAlive(t)); if (aimed) { const d = hDist(u, t), tt = d / K.shot; x = t.x + (t.x - t.px) * tt * .8; y = t.y + (t.y - t.py) * tt * .8; if (K.reach) [x, y] = hBoltEnd(u, x, y, K.reach); }   // (on past it, to its reach and a little more: 75-spells.js)
  const d = hypot(x - u.x, y - u.y) || 1, n = max(3, round(d / K.shot)); if (u.onScreen) sfx(K.snd || 'fire', 40);
  HU.projs.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tx: x, ty: y, t: 0, n, team: u.team, dmg: K.dmg, from: u, tgt: t || null, k: K.spell, ang: atan2(y - u.y, x - u.x), K, aimed: aimed && K.reach ? 1 : 0 });
}
// (12-units.js asks, each tick of a spell in flight: does it strike anyone here; and where it ends, it bursts or fizzles)
function hWitchFly(p, end) {
  let hit = null, bd = 6.5;
  hNear(p.x, p.y, 14, o => { if (!hAlive(o) || o.team === p.team || o.fly && p.K.spell !== 'hexbolt' && o !== p.tgt || (o.calm && o !== p.tgt) || HU.truce[o.team] && p.team === 0 || p.team && HU.truce[p.team] && o.team === 0) return; const d = hypot(o.x - p.x, o.y - p.y) - (o.r - 4) - (o === p.tgt ? 2 : 0); if (d < bd) { bd = d; hit = o; } });
  const from = p.from && !p.from.gone ? p.from : null, col = HSPELL_FX[p.k] || '#ff8a3d';
  if (hit) { hHit(from, hit, p.dmg, { arrow: 1, ang: p.ang, kit: p.K }); hFx('burst', hit.x, hit.y - 8, { life: 14 }); hFx('ring', hit.x, hit.y - 6, { life: 14, r: 10, col }); return true; }
  if (end) { hFx('ring', p.x, p.y - 2, { life: 12, r: 8, col }); hFx('dust', p.x, p.y - 2, { life: 10 }); hBoltMissed(p); return true; }   // (thrown at a foe and met nobody: MISS. 75-spells.js)
  return false;
}
const HSPELL_FX = { ember: '#ff8a3d', hexbolt: '#c58cf2', frostbolt: '#8fd8ff' };
// (12-units.js asks: a spell in flight is a ball of its colour with a tail, at chest height, flying straight)
function hWitchProjDraw(c, p, x, y, k) {
  const col = HSPELL_FX[p.k] || '#ff8a3d', X = round(x), Y = round(y - 8), a = p.ang;
  for (let i = 4; i >= 1; i--) { c.globalAlpha = .18 * (5 - i); c.fillStyle = col; c.fillRect(round(X - cos(a) * i * 2.2), round(Y - sin(a) * i * 2.2), 2, 2); }
  c.globalAlpha = 1; c.fillStyle = col; c.fillRect(X - 1, Y - 1, 3, 3); c.fillStyle = '#fff6d8'; c.fillRect(X, Y, 1, 1);
}

// ---------------- what lies on the ground ----------------
// t: ticks until it lands (a telegraph); dur: how long it lingers after. team: whose it is: it hurts the others (good: it
// helps its own instead). dmg: how hard. fn: what else happens when it lands
function hZone(o) { const z = Object.assign({ id: ++HWITCH.zid, k: 'ward', x: 0, y: 0, r: 30, t: 0, dur: 0, team: 0, from: null, col: '#fff1a8', good: 0, age: 0, dmg: 0 }, o); z.T = z.t; z.D = z.dur; HWITCH.zones.push(z); return z; }
// everyone a zone takes in, on the side it is meant for
function hZoneEach(z, fn) {
  const own = !!z.good, T = z.team;
  hNear(z.x, z.y, z.r + 10, o => { if (!hAlive(o) || hypot(o.x - z.x, o.y - z.y) > z.r + o.r) return; if (own ? o.team !== T : o.team === T || (T === 0 && HU.truce[o.team]) || (o.team === 0 && HU.truce[T])) return; fn(o, atan2(o.y - z.y, o.x - z.x)); });
}
// what each kind of mark does: land, when the breath is out; on, every sixth tick while it lingers. hazard: a body
// that knows better keeps out of it while it lingers, not only before it lands
const HZONE = {
  dread: { land(z) { sfx('hexed', 0); hFx('ring', z.x, z.y - 2, { life: 26, r: z.r * 1.3, col: z.col }); let n = 0; hZoneEach(z, o => { if (o.boss) { o.st = 'stun'; o.stT = 24; return; } if (o.nerve >= 900) { o.st = 'stun'; o.stT = 48; } else { o.flee = max(o.flee, 240); o.mor = max(0, o.mor - 30); o.tgt = null; if (o.st === 'wind') o.st = 'idle'; } n++; o.calm = 0; }); if (n && z.from === HU.cmd) hPopAt(z.x, z.y - 24, 'DREAD', z.col); } },
  bane: { hazard: 1, land(z) { sfx('hexed', 0); hFx('ring', z.x, z.y - 2, { life: 22, r: z.r, col: z.col }); }, on(z) { hZoneEach(z, o => { hWound(o, z.dmg / 10, z.from, 'rot'); hStatus(o, 'hex', 40, z.from); hStatus(o, 'chill', 40, z.from); o.calm = 0; }); } },
  storm: { land(z) { sfx('thunder', 0); G.shake = max(G.shake, 4); G.flash = max(G.flash, .18); G.flashCol = '255,248,210'; hFx('bolt', z.x, z.y, { life: 16 }); hFx('ring', z.x, z.y - 2, { life: 20, r: z.r * 1.2, col: z.col }); hZoneEach(z, (o, a) => { hHit(z.from && !z.from.gone ? z.from : null, o, z.dmg, { arrow: 1, pierce: 1, ang: a, kit: { kb: 3, heavy: 1 }, dt: 'storm' }); if (!o.boss && hAlive(o)) { o.st = 'stun'; o.stT = max(o.stT | 0, 70); } o.calm = 0; }); } },
  flame: { hazard: 1, land(z) { sfx('boom', 0); hFx('burst', z.x, z.y, { life: 24 }); }, on(z) { hZoneEach(z, o => { hStatus(o, 'burn', 120, z.from, { bd: z.dmg }); o.calm = 0; }); } },
  ward: { on(z) { hZoneEach(z, o => { hStatus(o, 'ward', 12, z.from); if (o.hp < o.maxhp) o.hp = min(o.maxhp, o.hp + .16); }); } },
  // the dark's own: a coven witch's blight, a golem's slam, the curse a cult calls down
  blight: { land(z) { sfx('hexed', 0); hFx('ring', z.x, z.y - 2, { life: 22, r: z.r, col: z.col }); hFx('burst', z.x, z.y - 2, { life: 16 }); hZoneEach(z, (o, a) => { hHit(z.from && !z.from.gone ? z.from : null, o, z.dmg || 16, { arrow: 1, pierce: 1, ang: a, kit: { kb: 1.5 }, dt: 'hex' }); hStatus(o, 'hex', 360, z.from); hStatus(o, 'chill', 120, z.from); }); } },
  slam: { land(z) { if (hDist(z, HU.cmd || z) < 220) { sfx('boom', 0); G.shake = max(G.shake, 5); } hFx('ring', z.x, z.y - 2, { life: 24, r: z.r * 1.2, col: '#c9b998' }); for (let i = 0; i < 5; i++) hFx('dust', z.x + cos(i * 1.26) * z.r * .6, z.y + sin(i * 1.26) * z.r * .4, { life: 18 }); hZoneEach(z, (o, a) => { hHit(z.from && !z.from.gone ? z.from : null, o, z.dmg || 26, { arrow: 1, pierce: 1, ang: a, kit: { kb: 4, heavy: 1 }, dt: 'blunt' }); if (hAlive(o) && o.mass < 1.6 && !o.boss) { o.st = 'stun'; o.stT = max(o.stT | 0, 40); } }); } },
  rite: { land(z) { if (z.fn) z.fn(z); } }
};
function hZonesTick() {
  const Z = HWITCH.zones;
  for (let i = Z.length - 1; i >= 0; i--) {
    const z = Z[i], H = HZONE[z.k] || {}; z.age++;
    if (z.from && z.from.dead && z.team !== 0 && z.t > 0 && z.k !== 'rite') { Z.splice(i, 1); continue; }   // (the dark's caster cut down: what it called down never lands)
    if (z.t > 0) { z.t--; if (z.t > 0) continue; if (H.land) H.land(z); }
    if (z.dur > 0) { z.dur--; if (H.on && z.age % 6 === 0) H.on(z); if (z.dur > 0) continue; }
    Z.splice(i, 1);
  }
}

// ---------------- what a spell leaves on a body ----------------
// hex: takes more, gives less, is struck first. burn (bd: a second): fire eats it. chill: slowed (u.lame). chant: hits
// harder, holds. ward: takes less. leech: drained into whoever cast it
function hStatus(u, k, t, by, o) {
  if (!u || u.dead || u.gone) return; const s = u.ws || (u.ws = {}), was = s[k] > HU.t; s[k] = max(s[k] | 0, HU.t + t); if (by) s[k + 'By'] = by; if (o) Object.assign(s, o);
  if (k === 'chill') u.lame = max(u.lame | 0, HU.t + t);
  if (k === 'burn' && !was && u.onScreen) sfx('fire', 120);
  if (k === 'burn') hComboFire(u, by);   // (cursed or in pitch, and set alight: it goes up. 50-combat.js)
}
function hStatusTick() {
  const t = HU.t;
  for (const u of HU.list) {
    const s = u.ws; if (!s || u.dead || u.gone) continue;
    if (s.burn > t && t % 15 === 0) { hWound(u, (s.bd || 3) / 4, s.burnBy, 'fire'); if (u.onScreen && t % 30 === 0) hEmber(u.x + frand(-3, 3), u.y - 6 - frand(0, 8), 30); }
    if (s.leech > t && t % 8 === 0) { const by = s.leechBy, n = hWound(u, 2.2 * hSpellPow(), by, 'hex'); if (by && hAlive(by) && n > 0) by.hp = min(by.maxhp, by.hp + n); }
    if (s.chant > t && u.mor < 72) u.mor = 72;
  }
  hComboTick();   // (what has gone up, and the set pieces' marks: 50-combat.js)
}
// a wound that is not a blow: it can kill, and what it is weak to counts; but nothing is shoved, and nothing blocks it (and a
// warden who only looks on takes none, nor from what they caught before they did: a burn, a hex. 15-warden.js: ghost)
function hWound(v, n, by, dt) {
  if (!hAlive(v) || v.inv > 0 || n <= 0 || (v === HU.cmd && v.ghost)) return 0; n *= hWoundK(v, dt); if (v.ws && v.ws.hex > HU.t && dt !== 'hex') n *= 1.2; if (v.ws && v.ws.ward > HU.t) n *= .6;
  v.hp -= n; v.flash = max(v.flash, 2); v.hurtT = HU.t; if (by && !by.gone) { v.hurtBy = by; if (by.team !== v.team) v.calm = 0; }
  const s = v.ws || (v.ws = {}); s.acc = (s.acc || 0) + n;
  if (s.acc >= 3 && (by === HU.cmd || v === HU.cmd) && v.onScreen) { hDmgPop(v, round(s.acc), v === HU.cmd ? '#ff9a8a' : dt === 'fire' ? '#ffb04a' : dt === 'hex' || dt === 'rot' ? '#c58cf2' : '#fff1a8'); s.acc = 0; }
  if (v.hp <= 0) hFell(v, by && !by.gone && by.team !== v.team ? by : null);
  return n;
}
// what a body is weak to (more than 1) and what glances off it (less): v.wk, by kind of wound (30-bestiary.js gives it)
function hWoundK(v, dt) { const W = v.wk; let k = W && W[dt] ? W[dt] : 1; if (dt === 'sun' && !(v.team === 2 || v.dark)) k = 1; return k; }
// what kind of wound a blow is: fire, frost, storm, hex, rot; an arrow; something heavy (blunt); or an edge
function hDmgType(o) { const K = o.kit || HKIT.fist; if (o.dt) return o.dt; if (K.dt) return K.dt; if (o.arrow) return K.heavy ? 'fire' : 'arrow'; if (K.burn) return 'fire'; return K.heavy || K === HKIT.club || K === HKIT.maul || K === HKIT.fist || K === HKIT.gore ? 'blunt' : 'edge'; }
// the runes a body carries: the warden's are their own (HS.witch.rune), a soldier's are the army's (HS.witch.arun)
function hRuneOf(u, slot) { const W = HS && HS.witch; if (!W || !u) return ''; if (u === HU.cmd) return W.rune[slot]; if (u.a && u.team === 0) return W.arun[slot]; return ''; }
const hDarkOf = v => v.team === 2 || !!v.dark;
// every blow, after shields and armour have had their say (12-units.js hHit asks)
function hWitchDmg(a, v, dmg, o, blocked) {
  if (!HS || !HS.witch || dmg <= 0) return dmg; const K = o.kit || HKIT.fist, dt = hDmgType(o), t = HU.t;
  dmg *= hWoundK(v, dt);
  if (v.ws) { if (v.ws.hex > t) dmg *= 1.35; if (v.ws.ward > t) dmg *= .6; if (v.ws.bark > t) dmg *= .8; }
  if (a && a.ws) { if (a.ws.chant > t) dmg *= 1.25; if (a.ws.hex > t) dmg *= .85; }
  // (a rune does more when the town has a runic shrine: rk, 36-buildings.js. Only your own side carries them)
  const rw = a ? hRuneOf(a, 'w') : '', ra = hRuneOf(v, 'a'), rk = rw || ra ? hRuneK() : 1;
  if (rw === 'sowilo' && hDarkOf(v)) dmg *= 1 + .5 * rk;
  if (ra === 'algiz') dmg *= 1 - .18 * rk;
  if (a === HU.cmd && HS.witch.mw.w && !K.spell && !o.arrow) dmg *= 1.15;
  if (v === HU.cmd && HS.witch.mw.a) dmg *= .9;
  if (!blocked && a && a !== v && a.team !== v.team) {
    if (rw === 'kaun' && !K.spell) hStatus(v, 'burn', round(180 * rk), a, { bd: 2 });
    else if (HWITCH.oil > t && a.team === 0 && !K.spell) { if (K.heavy || a.hitMul > 1.5) hStatus(v, 'burn', 150, a, { bd: 2 }); hStatus(v, 'pitch', BALANCE_CONFIG.combat.pitch, a); }   // (the oil: pitch on all it touches, and a heavy blow strikes it alight. 50-combat.js)
    if (rw === 'isa' && !K.spell) hStatus(v, 'chill', round(180 * rk), a);
    if (rw === 'thurs' && !K.spell) hStatus(v, 'hex', round(240 * rk), a);
    if (rw === 'uruz' && hAlive(a)) a.hp = min(a.maxhp, a.hp + dmg * .2 * rk);
    if (ra === 'ehwaz' && !o.arrow && hAlive(a)) HWITCH.thorns.push([a, dmg * .25 * rk, v]);
    if (K.burn && K.spell) hStatus(v, 'burn', K.burn, a, { bd: K.bd || 3 });
    if (K.hex) hStatus(v, 'hex', K.hex, a);
    if (K.chill) hStatus(v, 'chill', K.chill, a);
  }
  return dmg;
}

// ---------------- the eye for it ----------------
// standing where something is about to land (or on burning ground): out of it, the quick way. Whether a body sees it in
// time is decided once for each mark (it does not dither): the skilled and the drilled see it more surely
function hWitchDodge(u) {
  if (u === HU.cmd || u.st === 'stun' || u.st === 'down' || u.calm || u.prey || u.rest && u.st !== 'idle') return;
  for (const z of HWITCH.zones) {
    if (z.good || z.team === u.team || (z.t <= 0 && !(HZONE[z.k] && HZONE[z.k].hazard)) || (z.team === 0 && HU.truce[u.team])) continue;
    const dx = u.x - z.x, dy = u.y - z.y, d = hypot(dx, dy); if (d > z.r + u.r + 3) continue;
    if (hh(u.id, z.id, 41) > .22 + (u.skill || .5) * .7 + (u.sq && u.sq.dl >= 3 ? .15 : 0)) continue;
    const a = d > .5 ? atan2(dy, dx) : hh(u.id, z.id, 9) * TAU, out = z.r + u.r + 9;
    u.mx = z.x + cos(a) * out; u.my = z.y + sin(a) * out; u.pace = 1.25;
    if (u.st === 'wind' && z.t > 0 && z.t < 24 && !u.boss) u.st = 'idle';   // (a slow blow is let go of, to be out of the way)
    return;
  }
}
// whom a drilled squad strikes first (16-squads.js hPick: a lower score is chosen; this is taken off it)
function hWitchPick(u, o) {
  let b = 0; const t = HU.t, K = HKIT[u.kit];
  if (o.ws && o.ws.hex > t && u.team === 0) b += 46;   // (the hexed: everyone of yours goes for it)
  if (o.st === 'stun') b += 16;
  if (o.cast || HKIT[o.kit].dt === 'hex') b += 30;   // (whoever casts)
  // peel: a blade goes for whoever is on our archers, our medics, or the warden
  const v = o.tgt; if (!K.range && v && v.team === u.team && v !== u && (v === HU.cmd || HKIT[v.kit].range || v.medic)) b += 26;
  return b;
}

// ---------------- what is called up ----------------
// the dead, got up again: ash and bone with a green light in it. They fight beside you until the spell runs out
function hRaised(x, y) {
  const h = hHusk(x, y, 2, false); h.team = 0; h.brain = hSumBrain; h.onDie = null; h.drop = null; h.sum = HU.t + 2400; h.name = 'one of the raised'; h.nerve = 999; h.mor = 999; h.calm = 0; h.ang = PI / 2;
  if (HWSK.raised) h.look = hLookMan(SK[HWSK.raised] || SK[0], null, null, { kit: 'claw' }); hFx('puff', x, y - 2, { life: 22, r: 8 }); hFx('ring', x, y - 2, { life: 20, r: 12, col: '#8ff5c8' }); return h;
}
// a summoned thing: at your side, and at whatever is near you
function hSumBrain(u) {
  const c = HU.cmd; if (!c) return;
  if ((HU.t + u.id) % 9 === 0 || (u.tgt && !hAlive(u.tgt))) { const f = hFoeNear(c, 150) || hFoeNear(u, 110); u.tgt = f && hypot(f.x - c.x, f.y - c.y) < 230 ? f : null; }
  if (u.tgt && hAlive(u.tgt)) { hFight(u, u.tgt, false); return; }
  const a = u.id * 1.7, fx = c.x + cos(a) * 20, fy = c.y + sin(a) * 13, d = hypot(fx - u.x, fy - u.y); if (d > 10) hWalkTo(u, fx, fy, d > 70 ? 1.35 : 1);
}
function hSumTick() { if (HU.t % 10) return; for (const u of HU.list) if (u.sum && !u.dead && !u.gone && HU.t >= u.sum) { hFx('puff', u.x, u.y - 4, { life: 24, r: 10 }); hFx('ring', u.x, u.y - 2, { life: 18, r: 12, col: '#8ff5c8' }); u.gone = true; } }

// ---------------- how it looks ----------------
// a rune, three pixels by five, of eight kinds: on the rims of marks on the ground, on the panels, over the hexed
const HGLYPH = [['x.x', 'xx.', 'x..', 'x..', 'x..'], ['x.x', '.x.', '.x.', '.x.', '.x.'], ['x..', 'xx.', 'x.x', 'xx.', 'x..'], ['x.x', 'x.x', '.x.', 'x.x', 'x.x'], ['.x.', '.x.', '.x.', '.x.', '.x.'], ['..x', '.x.', 'x..', '.x.', '..x'], ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'], ['.x.', 'x.x', 'x.x', '.x.', 'x.x']];
function hGlyph(c, x, y, k, col) { const G = HGLYPH[((k % 8) + 8) % 8]; c.fillStyle = col; x = round(x) - 1; y = round(y) - 2; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'x') c.fillRect(x + i, y + j, 1, 1); }
// the marks on the ground, under everyone: a ring of turning runes, filling as the breath runs out
function hWitchMarks(c, al) {
  const t = HU.t;
  for (const z of HWITCH.zones) {
    const r = z.r, pend = z.t > 0, k = pend ? 1 - z.t / max(1, z.T) : 1, col = z.col, fade = z.dur > 0 && z.dur < 40 ? z.dur / 40 : 1;
    c.globalAlpha = (pend ? .22 + .22 * k : .14 + .05 * sin(t * .2 + z.id)) * fade; c.fillStyle = col; c.beginPath(); c.arc(z.x, z.y, pend ? max(2, r * k) : r, 0, TAU); c.fill();
    c.globalAlpha = (pend ? .55 + .4 * ((t >> 2) & 1) * (k > .7 ? 1 : 0) : .5) * fade; c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.arc(z.x, z.y, r, 0, TAU); c.stroke();
    const n = max(6, round(r / 7)), sp = (z.team ? -1 : 1) * (z.good ? .01 : .025);
    c.globalAlpha = .8 * fade; for (let i = 0; i < n; i++) { const a = i / n * TAU + z.age * sp; hGlyph(c, z.x + cos(a) * (r - 5), z.y + sin(a) * (r - 5), i + z.id, col); }
    c.globalAlpha = 1;
  }
  // a chant is a ring of green under the feet
  for (const u of HU.list) if (u.ws && u.ws.chant > t && u.onScreen && !u.dead) { c.globalAlpha = .45 + .2 * sin(t * .15 + u.id); c.strokeStyle = HSPELL.chant.col; c.beginPath(); c.ellipse(lerp(u.px, u.x, al), lerp(u.py, u.y, al), 7, 3, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
}
// over bodies, after the night (they shine): the hexed, the burning, the frozen, the drained, what was called up
function hWitchOver(c, al) {
  const t = HU.t;
  for (const u of HU.list) {
    const s = u.ws; if (!u.onScreen || u.dead || u.gone || (!s && !u.sum)) continue; const x = round(lerp(u.px, u.x, al)), y = round(lerp(u.py, u.y, al)), hgt = u.look && u.look.man ? 24 * (u.look.k || 1) : (u.look && u.look.ht || 14) * (u.look ? u.look.k || 1 : 1), top = y - hgt - (u.fly ? 18 : 0);
    if (s && s.hex > t) for (let i = 0; i < 3; i++) { const a = t * .07 + i * 2.09; c.globalAlpha = .75; hGlyph(c, x + cos(a) * 7, top - 4 + sin(a) * 2, i + u.id, HSPELL.hex.col); c.globalAlpha = 1; }
    if (s && s.burn > t) for (let i = 0; i < 3; i++) { const h = 2 + hh(i, u.id, t >> 2) * 4, fx = x - 3 + i * 3; c.fillStyle = i & 1 ? '#ffd35a' : '#ff7a2a'; c.fillRect(fx, y - 4 - round(hh(u.id, i, t >> 3) * (hgt - 6)) - round(h), 1, round(h)); }
    if (s && s.chill > t && (t >> 3) % 2 === 0) { c.fillStyle = '#d8f4ff'; for (let i = 0; i < 4; i++) c.fillRect(x - 5 + round(hh(u.id, i, t >> 4) * 10), y - 2 - round(hh(i, u.id, t >> 4) * hgt), 1, 1); }
    if (s && s.leech > t && hAlive(s.leechBy)) { const b = s.leechBy, bx = lerp(b.px, b.x, al), by = lerp(b.py, b.y, al) - 10, n = 9; c.fillStyle = '#e2483b'; for (let i = 0; i < n; i++) { const q = ((i + (t >> 1) % 3 / 3) / n), px = lerp(x, bx, q), py = lerp(y - 10, by, q) - sin(q * PI) * 8; c.fillRect(round(px), round(py), 1 + (i & 1), 1 + (i & 1)); } }
    if (u.sum) { const left = u.sum - t; c.globalAlpha = left < 300 ? (t >> 2) & 1 ? .2 : .5 : .35; c.fillStyle = '#8ff5c8'; c.fillRect(x - 4, y, 9, 1); c.fillRect(x - 2, y + 1, 5, 1); c.globalAlpha = 1; }
  }
}
// what gives light, of all this (14-view.js asks, for the night): fire on the ground, a spell in the air, a ward, the
// stones' own glow; and the lanterns carried, the wisps and the places (33-witch-air.js, 31-wild-places.js)
function hWitchLights(lights, x0, x1, y0, y1) {
  for (const z of HWITCH.zones) if (z.x > x0 - 60 && z.x < x1 + 60 && z.y > y0 - 60 && z.y < y1 + 60) { if (z.k === 'flame' && z.t <= 0) lights.push([z.x, z.y - 4, z.r * 1.6, BALANCE_CONFIG.firelight.lamp]); else if (z.k === 'ward' || z.k === 'bane') lights.push([z.x, z.y, z.r * .9]); else if (z.t > 0 && z.t < 20) lights.push([z.x, z.y, z.r]); }
  for (const p of HU.projs) if (p.K && p.K.spell) lights.push([p.x, p.y - 8, 30]);
  for (const u of HU.list) if (u.onScreen && !u.dead && u.ws && u.ws.burn > HU.t) lights.push([u.x, u.y - 8, 26, BALANCE_CONFIG.firelight.lamp]);
  if (typeof hAirLights === 'function') hAirLights(lights, x0, x1, y0, y1);
  if (typeof hWildLights === 'function') hWildLights(lights, x0, x1, y0, y1);
  if (typeof hSanctLights === 'function') hSanctLights(lights, x0, x1, y0, y1);
  if (typeof hWayLights === 'function') hWayLights(lights, x0, x1, y0, y1);
}
// the dark's own looks for what is raised (99-boot.js asks, with the others)
const HWSK = { raised: 0 };
function hWitchLooks() {
  HWSK.raised = SK.length;
  SK[HWSK.raised] = folk(['..aaa..', '.aAAAa.', 'aaAAAaa', '.aeaea.', '.aaaaa.', '..aka..'], { a: '#4e5a52', A: '#6f7f74', e: '#8ff5c8', k: '#1b1820' }, -3, -6, { C: '#3d4440', c: '#4e5a52', d: '#2a302c', e: '#8ff5c8', b: '#1b1820' }, LIMBS('#2a302c', '#1b1f1c', '#141814', '#4e5a52', '#3d4440', '#6f7f74', '#4e5a52'), null);
  if (typeof hBestLooks === 'function') hBestLooks();
  if (typeof hGrimIcons === 'function') hGrimIcons();
}
