// ============================================================================
//  WOUNDS AND THE FALLEN (brief 4.4 and 4.13).
//  A soldier carried home from a fight lies abed with a wound (a.w, in ticks): a minute or two after a fight that
//  was won, longer after one that was lost, much less with a healer's hut, and longer in a harder country
//  (73-difficulty.js). While a raid is on nobody gets out of bed by themselves: the clock stands still, so a
//  wound taken in a raid runs from its end, and its length is settled by how the raid ended. Only the warden calls
//  them up before that (CALL THE WOUNDED, a question that waits for its answer): they stand up hurt, and one who
//  falls again while still hurt is likelier to die of it. The strip says WOUNDED 1:40; the save keeps every timer.
//  A soldier who drops lies DOWN for twenty seconds (a.dn) before it is settled: a big red cross beats over them,
//  red rings go out from where they lie, a small cross on the corner map says where they are (or, at its edge, which
//  way), a call sounds, and their pip on the strip beats red. Their time stands still while the warden is by them,
//  and runs slower while several are down at once. The warden binds them from a little way off (E), guard up or
//  not; with no foe at the fallen one's side one of their own drags them back out of the fight, and RALLY sends
//  someone in for them whatever stands near.
//  Numbers: BALANCE_CONFIG.army (00-balance/1-balance.js).
// ============================================================================
const HARMYK = () => BALANCE_CONFIG.army;
SFX.downed = () => SFX.fall();   // (one of yours goes down: a body's fall, heard wherever you are, and no little tune. 63-calm.js)
// a span of ticks as the strip says it: m:ss (seconds of the game's own clock)
const hClock = t => { const s = max(0, ceil(t / 60)); return floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// names as a line says them: 'Jory', 'Jory and Lorne', 'Jory, Lorne and Hale'
const hNameList = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || '';

// ---------------- wounds ----------------
// how long a wound keeps a soldier abed: after a fight lost, or won; the healer's hut, the country's hardness, and a little either way
function hWoundT(lost) { const W = HARMYK().wound; return max(60, hDiffWound((lost ? W.lost : W.won) * (hKindOn('healer') ? W.healer : 1) * (1 + (Math.random() * 2 - 1) * W.spread))); }
// what the strip and the report say of one who is out of it: 'WOUNDED 1:40', 'DOWN 0:14', or '' while they can stand
function hWoundLabel(a) { if (!a) return ''; if (a.dn) return 'DOWN ' + hClock(a.dn.t / hDownRate()); return a.w > 0 ? 'WOUNDED ' + hClock(a.w) : ''; }
// was the fight lost: in a raid, one that has sacked the town or been paid to go; out of one, the warden down
function hWoundLost() { const R = HS.raid; if (R && R.st !== 'end' && (R.sacked || R.paid)) return true; return HWD.fall > 0 || !!(HU.cmd && HU.cmd.st === 'down'); }
// carried home: to bed (lost: whether the fight went against them; not given, the field as it stands now decides). A wound
// taken while a raid can still be won is marked with the raid, and lengthened if it ends any other way (hWoundsSettle)
function hWoundGive(a, lost) {
  if (lost === undefined) lost = hWoundLost(); const R = HS.raid && HS.raid.st !== 'end' ? HS.raid : null;
  a.w = hWoundT(lost); a.wR = R && !lost ? R : null; a.hp = .1; a.cl = 0; G.dirty = true;
}
// a raid is over: whoever was carried home in it while it could still be won, and it was not won, lies abed the longer
// (7-raids.js hRaidEnd may call this itself with its own word on it; else it is seen to the tick after, by S.won)
function hWoundsSettle(R, won) {
  if (!R || R.wDone) return; R.wDone = 1; const W = HARMYK().wound;
  for (const a of HS.army) if (a.wR === R) { a.wR = null; if (!won && a.w > 0) a.w = round(a.w * W.lost / W.won); }
}
function hWoundsWatch() {
  const A = HARMY, R = HS.raid; if (R && R.st !== 'end') { if (A.wRaid !== R) { A.wRaid = R; A.wWon = HS.won | 0; } return; }
  if (A.wRaid) { const P = A.wRaid; A.wRaid = null; hWoundsSettle(P, (HS.won | 0) > A.wWon || !!P.called); }
}
// the clock of the wounded stands still while a raid is on (they are not got out of bed for it unless called)
const hWoundHold = () => !!HARMYK().wound.raid && hRaidOn();
// one tick of a wound: true while they are still abed
function hWoundTick(a) {
  if (!(a.w > 0)) return false; if (hWoundHold()) return true;
  if (--a.w <= 0) { a.w = 0; a.wR = null; a.hp = HARMYK().wound.hp; hSay(a.n + ' is on their feet again.', '#7ddc6f'); G.dirty = true; return false; }
  return true;
}

// ---------------- the wounded called to arms ----------------
const hAbedList = () => HS.army.filter(a => a.w > 0 && !a.dn && !a.aw);
function hCallWounded() {
  const K = HARMYK().wound.call, L = hAbedList(); if (!L.length) { sfx('deny'); return false; }
  for (const a of L) { a.cl = a.w; a.w = 0; a.wR = null; a.hp = K.hp; }   // (cl: the wound they carry on their feet, counted down like one)
  hSay(hNameList(L.map(a => a.n)) + (L.length > 1 ? ' get up from their beds and take up arms, hurt.' : ' gets up from bed and takes up arms, hurt.'), '#ff9a8a');
  sfx('horn', 0); G.dirty = true; return true;
}
// the question first: it waits for its answer, and the day with it
function hCallAsk() {
  const L = hAbedList(); if (!L.length || TOWN.ask) { sfx('deny'); return; }
  hAsk('CALL THE WOUNDED TO ARMS?', '#ff9a8a', [L.map(a => a.n + ': ' + hWoundLabel(a).toLowerCase()).join(', ') + (hWoundHold() ? '. Nobody gets out of bed for a raid unless you call them.' : '.'),
    'Called now, they fight at less than half their strength, and one who falls again while still hurt is likelier to die of it.'], [['CALL THEM', hCallWounded], ['LET THEM MEND', () => { }]], true);
}
// the button, by the squads (8-panels.js asks, bottom left: up from y; on a phone, down from it), its tip hidden while a
// question stands over it. Returns the height it took
function hCallDraw(c, x, y, up, box) {
  const L = hAbedList(); if (!L.length) return 0; const lab = 'CALL THE WOUNDED (' + L.length + ')', w = textW(lab) + 12, by = up ? y - 15 : y;
  box(x, by, w, 13); hBtn(c, x, by, w, 13, lab, hCallAsk, { danger: 1, tag: 'btn:call the wounded', tip: TOWN.ask ? null : [['CALL THE WOUNDED TO ARMS: RISKY', HUI.bad, HUI_IC.sword], ...L.slice(0, 6).map(a => [a.n + ', ' + HCLS[a.c].n.toLowerCase() + ' of Squad ' + HSQ[a.sq].n + ': ' + hWoundLabel(a).toLowerCase(), HUI.paper]),
    [hWoundHold() ? 'abed through the raid unless called' : 'they get up by themselves when the time is out', HUI.dim], ['called, they fight hurt, and a second fall is likelier to kill', HUI.mute]] });
  return 15;
}

// ---------------- the fallen ----------------
const hDownT = () => HARMYK().down.t;
// how fast a fallen soldier's time runs out: slower with more of yours down at once
function hDownRate() { let n = 0; for (const a of HS.army) if (a.dn) n++; return 1 / (1 + HARMYK().down.stretch * max(0, n - 1)); }
// the first and most pressing of a squad's fallen: [record, how many lie]
function hSquadDown(L) { let f = null, n = 0; for (const a of L) if (a.dn) { n++; if (!f || a.dn.t < f.dn.t) f = a; } return [f, n]; }
// what was last drawn of them, for whoever asks (the tests)
const HDOWNV = { cross: -1, edge: -1, ring: -1 };

// one of their own, with no foe at the fallen one's side (or sent in by RALLY), takes them under the arms and drags them
// back out of the fight: away from the nearest foe, else toward the warden, else toward home. Never while a medic is on
// the way to them (they get them up), and once each unless a RALLY sends someone again
function hDragTick() {
  const K = HARMYK().down.drag; if (HU.t % 10) return;
  for (const a of HS.army) {
    const b = a.u; if (!a.dn || !b || b.gone || b.st !== 'down' || (b.dragBy && b.dragBy.dragOf === b && hAlive(b.dragBy))) continue;
    if (HS.army.some(m => m.u && m.u.care === b && hAlive(m.u))) continue;
    const calm = !hCount(b.x, b.y, K.foe, 0, true); let best = null, bd = K.near;
    for (const o of HS.army) { const u = o.u; if (!u || !hAlive(u) || o.dn || u.medic || u.rest || u.flee > 0 || u.dragOf || u.st !== 'idle' && u.st !== 'rec') continue; const rally = u.sq && u.sq.rally > HU.t; if (!rally && (b.dragDone || !calm)) continue; const d = hDist(u, b); if (d < bd) { bd = d; best = u; } }
    if (best) { best.dragOf = b; best.brain0 = best.brain; best.brain = hDragBrain; best.dragAt = null; b.dragBy = best; if (Math.random() < .6) hBark(best, fpick(['I have you, ' + a.n + '.', 'Got you. Back we go.', 'Hold on to me!']), '#7ddc6f'); }
  }
}
// the dragger's head while they are at it: to the fallen, then backward with them in hand
function hDragBrain(u) {
  const b = u.dragOf, K = HARMYK().down.drag, rally = u.sq && u.sq.rally > HU.t;
  const done = fin => { u.brain = u.brain0 || hSqBrain; u.brain0 = null; u.dragOf = null; u.dragAt = null; if (b && b.dragBy === u) b.dragBy = null; if (fin && b) b.dragDone = 1; u.brain(u); };
  if (!b || b.gone || b.st !== 'down' || !b.a || !b.a.dn || u.rest || u.flee > 0) { done(false); return; }
  if (!rally && hFoeNear(u, K.foe)) { done(false); return; }   // (a foe on them: they fight first)
  u.tgt = null; u.atSlot = false; u.charging = 0;
  if (!u.dragAt) {
    if (hDist(u, b) > 9) { hWalkTo(u, b.x, b.y, 1.3); return; }
    const c = HU.cmd, f = hFoeNear(b, 300), a = f ? atan2(b.y - f.y, b.x - f.x) : c && hAlive(c) && hDist(c, b) < 400 && hDist(c, b) > 20 ? atan2(c.y - b.y, c.x - b.x) : atan2(HPLAN.walk - b.y, hMid() - b.x);
    u.dragAt = { x: b.x, y: b.y, a, t: 0 };
  }
  const D = u.dragAt, go = K.dist + 8, tx = D.x + cos(D.a) * go, ty = D.y + sin(D.a) * go; D.t++;   // (a step past it: the one dragged trails the dragger by 7 px)
  if (hypot(b.x - D.x, b.y - D.y) >= K.dist - 4 || D.t > K.dist / K.pace * 3) { done(true); return; }
  hWalkTo(u, tx, ty, K.pace); u.ang = D.a + PI; u.face = cos(D.a) > 0 ? -1 : 1;   // (backward, facing the one they drag)
  const bx = u.x - cos(D.a) * 7, by = u.y - sin(D.a) * 7; if (!hFree(bx, by, 3, 0)) { b.x = bx; b.y = by; }
}
// on the corner map: a small cross for each of yours who is down, beating, so the warden knows which way to run
function hDownMini(c, P, x, y, w, h) {
  if (!HU.cmd) return; const b = (G.time >> 3) & 1;
  for (const u of HU.list) {
    if (u.st !== 'down' || !u.a || u.dead || u.gone) continue; const [px, py] = hMiniAt(P, u.x, u.y, x, y, w, h);
    c.fillStyle = b ? '#ffb0a6' : INK; c.fillRect(px - 3, py - 3, 7, 7); c.fillStyle = '#e2483b'; c.fillRect(px - 2, py - 2, 5, 5); c.fillStyle = '#fff'; c.fillRect(px, py - 1, 1, 3); c.fillRect(px - 1, py, 3, 1);
    TOWN.miniM.push([px, py, u.a.n.toUpperCase() + ' IS DOWN', HUI.bad]);
  }
}
// over the interface: a fallen soldier out of view is marked at the edge of the screen, toward them, with name and time
function hDownHud(c, uw, uh) {
  const S = HS; if (!S || !TOWN.vw || HWD.in) return; const Z = TOWN.z || 2, k = Z / VS.ui, beat = .5 + .5 * sin(G.time * .25);
  for (const a of S.army) {
    const u = a.u; if (!a.dn || !u || u.gone) continue; const sx = (u.x - TOWN.vl) * k, sy = (u.y - 14 - TOWN.vt) * k;
    if (sx > 4 && sx < uw - 4 && sy > 4 && sy < uh - 4) continue;   // (in view: the cross over them says it)
    const cx = uw / 2, cy = uh / 2, ang = atan2(sy - cy, sx - cx), m = 18, M = TOWN.midX, ex0 = round(clamp(sx, m, uw - m)), top = TOWN.midBot && (!M || (ex0 > M[0] - 40 && ex0 < M[1] + 40)) ? max(m + 22, TOWN.midBot + 12) : m + 22, ey = round(clamp(sy, top, uh - m - 50)); let ex = ex0, e0 = 0, e1 = uw;   // (at the top: under the raid's banner and the captain's bar, never over them)
    // (not over the panels down the sides of the screen: just past them, toward the middle)
    for (let j = 0; j < 4; j++) { const b = HITS_NEXT.find(h => h.w < uw / 2 && h.h < uh / 2 && (h.x < 40 || h.x + h.w > uw - 40) && ex + 13 > h.x && ex - 13 < h.x + h.w && ey + 13 > h.y && ey - 13 < h.y + h.h); if (!b) break; if (ex < cx) { e0 = b.x + b.w + 2; ex = e0 + 13; } else { e1 = b.x - 2; ex = e1 - 13; } }
    c.save(); c.translate(ex, ey); c.rotate(ang); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(13 + 2 * beat, 0); c.lineTo(3, -8); c.lineTo(3, 8); c.closePath(); c.fill();
    c.fillStyle = '#ff4a3d'; c.beginPath(); c.moveTo(11 + 2 * beat, 0); c.lineTo(4, -6); c.lineTo(4, 6); c.closePath(); c.fill(); c.restore();
    const r = 4 + round(beat * 1.5); c.fillStyle = HUI.ink; c.fillRect(ex - r - 1, ey - r - 1, r * 2 + 3, r * 2 + 3); c.fillStyle = '#e2483b'; c.fillRect(ex - r, ey - r, r * 2 + 1, r * 2 + 1); c.fillStyle = '#fff'; c.fillRect(ex - 1, ey - r + 1, 3, r * 2 - 1); c.fillRect(ex - r + 1, ey - 1, r * 2 - 1, 3);
    const lab = a.n.toUpperCase() + ' ' + hClock(a.dn.t / hDownRate()), w = textW(lab) + 6, lx = clamp(round(ex - w / 2), max(2, e0), min(uw - w - 2, e1 - w)), ly = ey + (sy > cy ? -r - 14 : r + 4);
    c.fillStyle = 'rgba(13,10,20,.8)'; c.fillRect(lx, ly, w, 11); drawText(c, lab, lx + 3, ly + 2, (G.time >> 3) & 1 ? '#ff6b6b' : '#ffb0a6');
    HDOWNV.edge = G.time;
  }
}
