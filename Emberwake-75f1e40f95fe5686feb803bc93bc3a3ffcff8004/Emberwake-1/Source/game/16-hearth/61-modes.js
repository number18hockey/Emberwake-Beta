// =====================================================================
//  HOW THE HEARTH IS PLAYED: four ways, chosen on four cards when a town is forged (9.7: the title's NEW TOWN opens FORGE
//  A NEW WORLD, 10-interface/7-places.js; THIS WORLD in the pause menu says which), and what a great fire brings
//
//    HEARTHKEEPER   the hearth as it always was: build, raid and be raided, push the dark back. Blood moons now and then
//    REALM BUILDER  no warden ever comes against the town, no blood moon rises; wood and stone to begin with, the fire
//                   eats half the wood, and everything goes up half again as fast. For building what you like
//    NOMAD COVEN    a covered wagon follows you (it carries more than a mule) and a portable brazier: pitch camp where
//                   you will out in the country (you wake there, the wild keeps off it, and you mend by it); you live
//                   off the land (a load more of everything you gather), and the wardens raid half as often
//    LAST HEARTH    survival: raids come sooner and harder, the fire eats more and the town is hungrier, and a blood moon
//                   rises every fourth night. If the hearth stays cold for a whole day it is over, and the ember must be
//                   rekindled in a new realm (62-endgame.js)
//
//  And once the town is a great fire, its soldiers hit harder and a raid beaten is stripped the cleaner. Nothing is asked:
//  the choice of keeper there was (the feudal commander or the high witch) is gone with the spells. All of it from
//  BALANCE_CONFIG.modes and BALANCE_CONFIG.vocation; the town keeps HS.mode.
// =====================================================================
const HPEND = { mode: '', carry: null, hard: 1 };   // (what the forge, or a rekindled ember, asks of the next new town. hard: one life, unless UNLIMITED was chosen: 63-calm.js)
const HMODE_K = ['classic', 'realm', 'nomad', 'last'];
const HMODE_N = ['HEARTHKEEPER', 'REALM BUILDER', 'NOMAD COVEN', 'LAST HEARTH'];
const HMODE_D = {
  classic: 'the hearth as it always was: build, be raided, push back the dark',
  realm: 'nobody raids you and no blood moon rises: wood and stone to begin, and the town goes up faster. build what you like',
  nomad: 'a wagon and a portable brazier: pitch camp where you will, live off the land; raids come half as often',
  last: 'survival. harder raids, a hungrier fire, a blood moon every fourth night. let the hearth stay cold a day and it is over'
};
// (9.7) the forge's four cards (10-interface/7-places.js): each way's colour, its one line, and what it changes, said from
// its numbers here, so a card never says other than the town will do
const HMODE_COL = { classic: '#ffd35a', realm: '#7ddc6f', nomad: '#8ff5e6', last: '#ff9a8a' };
const HMODE_LINE = {
  classic: 'the hearth as it always was: build, be raided, push back the dark',
  realm: 'build what you like, in peace, with wood and stone to begin',
  nomad: 'a wagon and a portable brazier: live off the land and pitch camp where you will',
  last: 'survival: the dark comes harder, and a hearth left cold is the end'
};
function hModeChanges(k) {
  const M = BALANCE_CONFIG.modes[k], o = [], x = v => +v.toFixed(2) + 'x', nth = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
  if (!M.raids) o.push(M.moon ? 'no raids' : 'no raids and no blood moon');
  else { const r = [M.raids === 1 ? '' : M.raids === .5 ? 'half as often' : x(M.raids) + ' as often', M.size === 1 ? '' : x(M.size) + ' bigger'].filter(Boolean); if (r.length) o.push('raids ' + r.join(' and ')); }
  if (M.fuel !== 1) o.push('the fire eats ' + (M.fuel === .5 ? 'half' : x(M.fuel)));
  if (M.eat !== 1) o.push('the town eats ' + x(M.eat));
  if (M.build !== 1) o.push('building ' + x(M.build) + ' as fast');
  if (M.gather) o.push('a load more of all you gather');
  if (M.wagon) o.push('a wagon from the start');
  if (!o.length) o.push('the country as it was made');
  if (M.moon && M.raids) o.push('a blood moon every ' + (M.moon === 1 ? 'night' : (nth[M.moon] || M.moon + 'th') + ' night'));
  if (M.out) o.push('a cold day ends it');
  return o.join(', ');
}
const hModeOf = () => HS && HMODE_K.includes(HS.mode) ? HS.mode : 'classic';
function hModeIs(k) { return hModeOf() === k; }
function hModeK(f) { const v = BALANCE_CONFIG.modes[hModeOf()][f]; return typeof v === 'number' ? v : f === 'gather' ? 0 : 1; }
function hGatherMore() { return hModeK('gather'); }
function hFuelK() { return hModeK('fuel') * hRareK('fuel') * hHeirK('fuel'); }
// a new town (1-hearth.js hearthLoad asks): how it is to be played, its first stores, and what an ember carried over brings
function hModeFresh(S) {
  const k = HMODE_K.includes(HPEND.mode) ? HPEND.mode : 'classic', M = BALANCE_CONFIG.modes[k]; S.mode = k; S.diff = hDiffNext();   // (how hard: the title's choice. 73-difficulty.js)
  for (const r in M.start) if (S.stock[r] !== undefined) S.stock[r] += M.start[r];
  hEndFresh(S, HPEND.carry);   // (62-endgame.js)
  S.hard = HPEND.hard === 0 ? 0 : 1; S.v27 = 1;   // (hardcore unless asked otherwise, and never changed after; v27: made with the land of mountains, snow and lakes, 66-lands.js)
  HPEND.mode = ''; HPEND.carry = null; HPEND.hard = 1;
}

// ---------------- what a great fire brings ----------------
// (from a great fire on, the town's soldiers strike harder and a raid beaten is stripped the cleaner, as the feudal
// commander's path gave, and nothing is asked. The high witch's gifts were all spells, and there are none now (28-witch.js
// HSPELL_ON), so the choice of keeper is gone: a town that chose either has the commander's. 6-army.js, 7-raids.js)
const hVocOf = () => HS && (HS.fire >= BALANCE_CONFIG.vocation.fire || HS.voc) ? 'lord' : '';
function hVocK(f) { const V = BALANCE_CONFIG.vocation[hVocOf()], v = V && V[f]; return typeof v === 'number' ? v : f === 'ess' ? 0 : 1; }

// ---------------- the coven's camp ----------------
function hCampAt() { return HS && hModeIs('nomad') ? HS.camp : null; }
function hCampWakeAt(x, y) { const p = hCampAt(); return p ? hWayFreeAt(p.x + 12, p.y + 16) || [p.x + 12, p.y + 16] : null; }
function hCampSafe(x, y) { const p = hCampAt(); if (!p) return false; const r = BALANCE_CONFIG.modes.nomad.safe; return abs(p.x - x) < r && abs(p.y - y) < r && hypot(p.x - x, p.y - y) < r; }
function hCampWhy(x, y) {
  if (HWD.danger) return 'not with enemies about'; if (hAtHome(x) && abs(y - 184) < 200) return 'the town is home enough';
  if (hInCastle(x, y, 60)) return 'not under a stronghold\'s walls'; if (hFree(x, y, 10, 0)) return 'not on this ground'; return '';
}
function hCampPitch(x, y) {
  const S = HS, why = hCampWhy(x, y); if (why) { sfx('deny'); hSay('Camp cannot be pitched here: ' + why + '.', '#ff9a8a'); return false; }
  S.camp = { x: round(x), y: round(y), d: hTownDay() }; G.dirty = true; sfx('quest', 0); for (let k = 0; k < 5; k++) hFx('dust', x + frand(-14, 14), y, { life: 16 });
  hFx('ring', x, y - 6, { life: 26, r: 30, col: '#ffb347' }); G.banner = { text: 'CAMP IS PITCHED', sub: 'you wake here if you fall, the wild keeps off its fire, and you mend by it', t: 0 }; return false;
}
function hCampNear(put) {
  const S = HS, u = HU.cmd, m = S.mule; if (!hModeIs('nomad') || !u) return; const p = S.camp;
  if (p && abs(p.x - u.x) < 60 && abs(p.y - u.y) < 60) put(p.x, p.y + 4, 24, { label: 'strike the camp', ref: 'camp', hold: 40, h: 22, act: () => { S.camp = null; G.dirty = true; sfx('pickup', 0); hSay('The camp is struck and loaded on the wagon.', '#d9a066'); return false; } }, 6);
  if (m && m.wagon && m.st === 'heel' && !(hAtHome(u.x) && abs(u.y - 184) < 200) && (!p || hypot(p.x - m.x, p.y - m.y) > 120)) { const bx = m.x - 18 * m.face; put(bx, m.y, 18, { label: p ? 'move the camp here' : 'pitch camp here', ref: 'campnew', hold: 50, h: 18, act: () => hCampPitch(bx, m.y + 2) }, 2); }
}
function hCampTick(S) {
  const p = hCampAt(); if (!p || TOWN.t % 30) return; const M = BALANCE_CONFIG.modes.nomad;
  hNear(p.x, p.y, 90, o => { if (o.team !== 0 || !hAlive(o) || o.hp >= o.maxhp || hypot(o.x - p.x, o.y - p.y) > 90 || HU.t - (o.hurtT | 0) < 120) return; o.hp = min(o.maxhp, o.hp + M.heal * 2); if (o.onScreen && HU.t % 120 === 0) hFx('spark', o.x, o.y - 12, { life: 10 }); });
}
function hCampList(list, lights, x0, x1, y0, y1) {
  const p = hCampAt(); if (!p || p.x < x0 - 30 || p.x > x1 + 30 || p.y < y0 || p.y > y1 + 30) return;
  list.push([p.y, 2, () => hCampDraw(p)]); list.push([p.y + 6, 2, () => hBrazierDraw(p.x + 14, p.y + 6, 1)]); lights.push([p.x + 14, p.y - 4, 64, 1, BALANCE_CONFIG.gloom.fire.lamp]);
}
function hCampDraw(p) {
  const c = ctx, x = round(p.x), y = round(p.y), Wd = HPAL.wood;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 13, y - 1, 24, 2);
  for (let k = 0; k < 13; k++) { const w = 1 + k * 1.6 | 0; c.fillStyle = k < 2 ? '#efe6cf' : '#c9b998'; c.fillRect(x - w, y - 14 + k, w, 1); c.fillStyle = k < 2 ? '#d8ccb0' : '#a8987a'; c.fillRect(x, y - 14 + k, w, 1); }
  c.fillStyle = '#3a2618'; c.fillRect(x - 2, y - 7, 4, 7); c.fillStyle = Wd[1]; c.fillRect(x, y - 16, 1, 3);   // (its door flap, and the ridge pole)
  c.fillStyle = '#7a3a2a'; c.fillRect(x - 16, y - 2, 6, 2); c.fillStyle = '#a85a3a'; c.fillRect(x - 16, y - 2, 6, 1);   // (a bedroll)
}

// ---------------- the Last Hearth ----------------
function hLastTick(S) {
  if (!hModeIs('last') || S.ended || !S.fire) return; const lim = round(BALANCE_CONFIG.modes.last.out * 36000);
  if (S.low && S.fuel <= 0) {
    S.cold++;
    if (S.cold === round(lim / 2)) { G.banner = { keep: 1, text: 'THE LAST HEARTH IS GOING COLD', sub: 'half a day without fire. feed it, or it is the end', t: 0 }; hChron('The Last Hearth has been cold half a day. If it is not fed, it is the end of Hearthhold.', '#ff6b6b'); sfx('deny'); }
    if (S.cold >= lim) { S.ended = 1; G.dirty = true; hNews('The Last Hearth went cold.', '#ff6b6b'); hLog('The Last Hearth went cold, and Hearthhold with it.', '#ff6b6b'); hLastAsk(); }
  } else if (S.cold) S.cold = max(0, S.cold - 4);
}
function hLastAsk() {
  const S = HS, e = hLegacyNow();
  hAsk('THE LAST HEARTH IS COLD', '#ff6b6b', ['A whole day without fire. Hearthhold is ash, and its people have gone into the dark.', 'It held ' + floor(hTownDay()) + (floor(hTownDay()) === 1 ? ' day' : ' days') + ' and weathered ' + (S.endg.moons | 0) + ' blood moon' + ((S.endg.moons | 0) === 1 ? '' : 's') + '.', 'What is left is an ember worth ' + e + ' to whoever carries it on: rekindle it in a new realm, with what it has earned.'],
    [['REKINDLE THE EMBER', () => hRekindleGo()]]);
}
function hModesTick() {
  const S = HS; if (!S) return; hCampTick(S); hLastTick(S);
  if (S.ended && !TOWN.ask && TOWN.t % 90 === 0) hLastAsk();
}

// ---------------- kept with the town ----------------
// (hard: one life, 63-calm.js. A town from before there was such a thing is not hardcore. v27: the town's country is
// made with mountains, the snowy north and its lakes, 66-lands.js; an older town's country stays as it was)
function hModesBlank() { return { mode: 'classic', diff: 'normal', voc: '', camp: null, cold: 0, ended: 0, hard: 0, v27: 0 }; }
function hModesLoad(S, d) {
  S.mode = HMODE_K.includes(d.mode) ? d.mode : 'classic'; S.diff = HDIFF_K.includes(d.diff) ? d.diff : 'normal'; S.voc = d.voc === 'lord' || d.voc === 'witch' ? 'lord' : '';   // (a keeper chosen in an older town: the commander's, either way)
  if (d.camp && isFinite(d.camp.x) && isFinite(d.camp.y)) S.camp = { x: round(+d.camp.x), y: round(+d.camp.y), d: d.camp.d | 0 };
  S.cold = max(0, d.cold | 0); S.ended = d.ended ? 1 : 0; S.hard = d.hard ? 1 : 0; S.v27 = d.v27 ? 1 : 0;
}
function hModesSave() { const S = HS; return { mode: S.mode, diff: S.diff, voc: S.voc, camp: S.camp || 0, cold: S.cold | 0, ended: S.ended | 0, hard: S.hard | 0, v27: S.v27 | 0 }; }
