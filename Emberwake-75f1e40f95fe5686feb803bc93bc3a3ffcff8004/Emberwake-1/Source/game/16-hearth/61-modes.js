// =====================================================================
//  HOW THE HEARTH IS PLAYED: four ways, chosen when a world is forged (FORGE A NEW WORLD, PLAY), and two paths within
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
//  And once the town is a great fire, it chooses who keeps it, for good: the FEUDAL COMMANDER (soldiers hit harder, raids
//  are stripped cleaner, spells cost more) or the HIGH WITCH (spells cheaper, a deeper and quicker well of essence,
//  softer soldiers). All of it from BALANCE_CONFIG.modes and BALANCE_CONFIG.vocation; the town keeps HS.mode and HS.voc.
// =====================================================================
const HPEND = { mode: '', carry: null, hard: 1 };   // (what the forge, or a rekindled ember, asks of the next new town. hard: one life, unless NORMAL was chosen: 63-calm.js)
const HMODE_K = ['classic', 'realm', 'nomad', 'last'];
const HMODE_N = ['HEARTHKEEPER', 'REALM BUILDER', 'NOMAD COVEN', 'LAST HEARTH'];
const HMODE_D = {
  classic: 'the hearth as it always was: build, be raided, push back the dark',
  realm: 'nobody raids you and no blood moon rises: wood and stone to begin, and the town goes up faster. build what you like',
  nomad: 'a wagon and a portable brazier: pitch camp where you will, live off the land; raids come half as often',
  last: 'survival. harder raids, a hungrier fire, a blood moon every fourth night. let the hearth stay cold a day and it is over'
};
const hModeOf = () => HS && HMODE_K.includes(HS.mode) ? HS.mode : 'classic';
function hModeIs(k) { return hModeOf() === k; }
function hModeK(f) { const v = BALANCE_CONFIG.modes[hModeOf()][f]; return typeof v === 'number' ? v : f === 'gather' ? 0 : 1; }
function hGatherMore() { return hModeK('gather'); }
function hFuelK() { return hModeK('fuel') * hRareK('fuel') * hHeirK('fuel'); }
// a new town (1-hearth.js hearthLoad asks): how it is to be played, its first stores, and what an ember carried over brings
function hModeFresh(S) {
  const k = HMODE_K.includes(HPEND.mode) ? HPEND.mode : 'classic', M = BALANCE_CONFIG.modes[k]; S.mode = k;
  for (const r in M.start) if (S.stock[r] !== undefined) S.stock[r] += M.start[r];
  hEndFresh(S, HPEND.carry);   // (62-endgame.js)
  S.hard = HPEND.hard === 0 ? 0 : 1; S.v27 = 1;   // (hardcore unless asked otherwise, and never changed after; v27: made with the land of mountains, snow and lakes, 66-lands.js)
  HPEND.mode = ''; HPEND.carry = null; HPEND.hard = 1;
}

// ---------------- the two paths ----------------
const hVocOf = () => HS && (HS.voc === 'lord' || HS.voc === 'witch') ? HS.voc : '';
function hVocK(f) { const V = BALANCE_CONFIG.vocation[hVocOf()], v = V && V[f]; return typeof v === 'number' ? v : f === 'ess' ? 0 : 1; }
const HVOC_N = { lord: 'FEUDAL COMMANDER', witch: 'HIGH WITCH' }, HVOC_COL = { lord: '#ff9a8a', witch: '#c58cf2' };
const hVocPct = v => round(abs(v) * 100) + '%';
function hVocWords(k) {
  const V = BALANCE_CONFIG.vocation[k];
  return k === 'lord' ? 'soldiers strike ' + hVocPct(V.army - 1) + ' harder and raids are stripped for ' + hVocPct(V.spoils - 1) + ' more; spells cost ' + hVocPct(V.spell - 1) + ' more'
    : 'spells cost ' + hVocPct(1 - V.spell) + ' less, ' + V.ess + ' more essence fills ' + hVocPct(V.regen - 1) + ' faster; soldiers strike ' + hVocPct(1 - V.army) + ' softer';
}
// the choice waits to be made at THE TOWN, LEGACY: nothing pops up in the middle of play, where a stray click could make a
// choice that is for good. Once a day the town says so (and the TOWN tab wears a gold mark, and QUESTS, NOW has a line for it)
const hVocDue = () => !!HS && !hVocOf() && HS.fire >= BALANCE_CONFIG.vocation.fire && !HS.ended;
function hVocTell() {
  const S = HS; S.vocAsk = hTownDay() + 1; G.dirty = true;
  hToast('WHO KEEPS THE TOWN?', 'the feudal commander or the high witch: THE TOWN, LEGACY (' + (mobileDevice ? 'TOWN' : 'T') + ')', '#ffd35a', HICON.ember);
  hSay('Hearthhold is a ' + HFIRE[S.fire].n.toLowerCase() + ' now, and must choose who keeps it: a feudal commander or a high witch. THE TOWN, LEGACY.', '#ffd35a');
}
// a path pressed at THE TOWN, LEGACY: asked once more, since it is for good
function hVocAsk(k) {
  if (!hVocDue() || !HVOC_N[k]) { sfx('deny'); return; }
  hAsk(HVOC_N[k] + '?', HVOC_COL[k], ['Hearthhold is to be kept by a ' + HVOC_N[k].toLowerCase() + ': ' + hVocWords(k) + '.', 'The choice is for good.'], [['CHOOSE', () => hVocSet(k)], ['NOT YET', () => { }]]);
}
function hVocSet(k) {
  const S = HS; if (!S || hVocOf() || !HVOC_N[k]) return false; S.voc = k; for (const a of S.army) if (a.u) hSoldierStats(a, a.u);
  const W = S.witch; if (W) W.ess = min(hEssMax(), W.ess);
  G.banner = { text: k === 'lord' ? 'A FEUDAL COMMANDER' : 'A HIGH WITCH', sub: hVocWords(k), t: 0 }; sfx('quest', 0);
  hNews('Hearthhold is kept by a ' + HVOC_N[k].toLowerCase() + ' now.', HVOC_COL[k]); hLog('The town chose its path: the ' + HVOC_N[k].toLowerCase() + '.', HVOC_COL[k]); G.dirty = true; return true;
}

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
  list.push([p.y, 2, () => hCampDraw(p)]); list.push([p.y + 6, 2, () => hBrazierDraw(p.x + 14, p.y + 6, 1)]); lights.push([p.x + 14, p.y - 4, 64]);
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
    if (S.cold === round(lim / 2)) { G.banner = { text: 'THE LAST HEARTH IS GOING COLD', sub: 'half a day without fire. feed it, or it is the end', t: 0 }; hSay('The Last Hearth has been cold half a day. If it is not fed, it is the end of Hearthhold.', '#ff6b6b'); sfx('deny'); }
    if (S.cold >= lim) { S.ended = 1; G.dirty = true; hNews('The Last Hearth went cold.', '#ff6b6b'); hLog('The Last Hearth went cold, and Hearthhold with it.', '#ff6b6b'); hLastAsk(); }
  } else if (S.cold) S.cold = max(0, S.cold - 4);
}
function hLastAsk() {
  const S = HS, e = hLegacyNow();
  hAsk('THE LAST HEARTH IS COLD', '#ff6b6b', ['A whole day without fire. Hearthhold is ash, and its people have gone into the dark.', 'It held ' + floor(hTownDay()) + ' days and weathered ' + (S.endg.moons | 0) + ' blood moon' + ((S.endg.moons | 0) === 1 ? '' : 's') + '.', 'What is left is an ember worth ' + e + ' to whoever carries it on: rekindle it in a new realm, with what it has earned.'],
    [['REKINDLE THE EMBER', () => hRekindleGo()]]);
}
function hModesTick() {
  const S = HS; if (!S) return; hCampTick(S); hLastTick(S);
  if (S.ended) { if (!TOWN.ask && TOWN.t % 90 === 0) hLastAsk(); return; }
  if (hVocDue() && (S.vocAsk | 0) <= hTownDay() && !TOWN.report && !HWD.danger && !hRaidOn() && TOWN.t % 120 === 60) hVocTell();
}

// ---------------- kept with the town ----------------
// (hard: one life, 63-calm.js. A town from before there was such a thing is not hardcore. v27: the town's country is
// made with mountains, the snowy north and its lakes, 66-lands.js; an older town's country stays as it was)
function hModesBlank() { return { mode: 'classic', voc: '', vocAsk: 0, camp: null, cold: 0, ended: 0, hard: 0, v27: 0 }; }
function hModesLoad(S, d) {
  S.mode = HMODE_K.includes(d.mode) ? d.mode : 'classic'; S.voc = d.voc === 'lord' || d.voc === 'witch' ? d.voc : ''; S.vocAsk = max(0, num(d.vocAsk, 0));
  if (d.camp && isFinite(d.camp.x) && isFinite(d.camp.y)) S.camp = { x: round(+d.camp.x), y: round(+d.camp.y), d: d.camp.d | 0 };
  S.cold = max(0, d.cold | 0); S.ended = d.ended ? 1 : 0; S.hard = d.hard ? 1 : 0; S.v27 = d.v27 ? 1 : 0;
}
function hModesSave() { const S = HS; return { mode: S.mode, voc: S.voc, vocAsk: r2(S.vocAsk || 0), camp: S.camp || 0, cold: S.cold | 0, ended: S.ended | 0, hard: S.hard | 0, v27: S.v27 | 0 }; }
