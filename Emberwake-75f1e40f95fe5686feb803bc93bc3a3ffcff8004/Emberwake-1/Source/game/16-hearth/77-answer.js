// ============================================================================
//  RAIDERS WHO ANSWER A CASTER (brief 3.10). A warden with essence was a turret nobody shot back at, and the soldiers
//  paid for it (seven of nine raiders dead to bolts before they reached anyone, the warden at full health while they
//  killed Garrick at the gate); then raiders came for a caster, and too far: one followed a bolt-kiter 600 px from the
//  town while the rest broke the gate and killed the folk. Now:
//  - a raider struck by answer.bolts of the warden's spells within answer.within ticks turns on the caster, or (a
//    captain, or a bow, who shoots the caster anyway) sends the nearest of his men with a blade; at most answer.most of
//    a raid at once, each for answer.hold ticks. A shout over him says so;
//  - a raid's bows prefer a warden who has just cast, while the warden is in their reach, and keep shooting them;
//  - a fire-raiser struck turns on whoever struck it, for answer.torch ticks, and sets nothing alight while it fights;
//    nobody striking it, it goes back to its fire;
//  - once a raid is in the town, a raider after the warden more than answer.out beyond the walls turns back to the
//    town (and does not take them up again for answer.back ticks), and while the warden stands more than answer.gate
//    beyond the walls at most answer.chase of the raid go after them; the bands, as bodies, stay on the town, which is
//    what they came for. Within answer.near (and answer.out) the warden is fought wherever they stand. A spell cast
//    counts as a blow struck for the raid's old leash (64-waking.js: they followed only a warden who had just struck);
//  - one answering the caster who falls while they still cast: the nearest of the raid who can takes it up.
//  Numbers: BALANCE_CONFIG.answer (00-balance/1-balance.js). Hooks: 12-units.js hHit (hAnswerHit), 16-squads.js
//  (hSqBrain: the answer; hPick: hAnswerOk and hCasterPull; hSquadLook: hAnswerSees), 7-raids.js (hTorchThere; hRaiderDie: hAnswerPass),
//  75-spells.js hCastDone (the blow struck).
// ============================================================================
const hCasting = () => !!HU.cmd && HU.t - HWITCH.castT < BALANCE_CONFIG.answer.cast;
// (12-units.js hHit, every blow that is not stopped before it lands or is blocked) a fire-raiser turns on whoever
// strikes it; a raider counts the warden's spells on him
function hAnswerHit(a, v, K) {
  if (!a || !v || a === v || !v.raid || v.team === 0 || !hAlive(v) || a.team === v.team) return; const A = BALANCE_CONFIG.answer, t = HU.t;
  if (v.rcls === 'torch' && hAlive(a) && !a.gone) { v.answerTo = a; v.answer = t + A.torch; if (a !== HU.cmd || hAnswerOk(v, a)) v.tgt = a; }
  if (a === HU.cmd && K && K.spell) {
    const L = v.bolts || (v.bolts = []); L.push(t); while (L.length && t - L[0] > A.within) L.shift();
    if (L.length >= A.bolts) { L.length = 0; v.ansDue = 1; }   // (answered at his next look, hAnswerTgt: not by one the same bolt kills)
  }
}
// two bolts on him: he goes for the caster, or sends a man
function hAnswerCaster(v) {
  const c = HU.cmd, R = v.raid, A = BALANCE_CONFIG.answer, t = HU.t; if (!c || !R || !hAlive(c)) return;
  if (R.units.filter(u => u !== v && hAlive(u) && u.answer > t && u.answerTo === c).length >= A.most) return;
  let who = v;
  if (v.cap || HKIT[v.kit].range) {
    let best = null, bd = 1e9; for (const u of (v.sq ? v.sq.units : R.units)) { if (u === v || !hAlive(u) || u.cap || HKIT[u.kit].range || u.rcls === 'torch' || u.answer > t) continue; const d = hDist(u, v); if (d < bd) { bd = d; best = u; } }
    if (best) who = best; else if (HKIT[v.kit].range) return;   // (a bow with nobody to send: it shoots the caster itself, hCasterPull)
  }
  if (!hAnswerOk(who, c) || hDist(who, c) > A.reach) return;
  who.answer = t + A.hold; who.answerTo = c; who.tgt = c; who.backT = 0;
  hBark(v, who === v ? "You'll pay for that!" : 'Get the caster!', '#ff9a8a');
}
// (7-raids.js hRaiderDie) one who was answering the caster falls while they are still casting: the nearest of the raid
// who can takes it up (Get the caster!), so that a caster who cuts down the first is not left alone for it
function hAnswerPass(u) {
  const c = HU.cmd, R = u.raid, A = BALANCE_CONFIG.answer, t = HU.t; if (!R || !c || !hAlive(c) || !(u.answer > t) || u.answerTo !== c || !hCasting()) return; u.answer = 0;
  if (R.units.filter(o => o !== u && hAlive(o) && o.answer > t && o.answerTo === c).length >= A.most) return;
  let best = null, bd = A.reach; for (const o of R.units) { if (o === u || !hAlive(o) || o.cap || HKIT[o.kit].range || o.rcls === 'torch' || o.answer > t || o.flee > 0 || !hAnswerOk(o, c)) continue; const d = hDist(o, c); if (d < bd) { bd = d; best = o; } }
  if (!best) return; best.answer = t + A.hold; best.answerTo = c; best.tgt = c; best.backT = 0; hBark(best, 'Get the caster!', '#ff9a8a');
}
// may this one of a raid go after the warden (o)? Anyone else: yes
function hAnswerOk(u, o) {
  const c = HU.cmd, R = u.raid; if (!R || !c || o !== c) return true; const A = BALANCE_CONFIG.answer;
  if (!R.town) return true;                 // (on the road, before they have been at the town: as ever)
  if (u.backT > HU.t) return false;
  if (hClaimGap(u.x, u.y) > A.out) { u.backT = HU.t + A.back; u.answer = 0; if (u.tgt === c) u.tgt = null; return false; }   // too far from what they came for: back to the town, even from a warden at arm's length
  if (hDist(u, c) < A.near) return true;   // (at arm's length the warden is fought, wherever they stand within that)
  if (hClaimGap(c.x, c.y) > A.gate) { let n = 0; for (const q of R.units) if (q !== u && hAlive(q) && (q.tgt === c || (q.answer > HU.t && q.answerTo === c))) n++; if (n >= A.chase) return false; }
  return true;
}
// (16-squads.js hSquadLook) a raid's band, once in the town, does not see a warden who stands out beyond the walls:
// it stays on the town (whoever answers them goes, hAnswerOk)
function hAnswerSees(q, o) {
  const c = HU.cmd, R = q.raid; if (!R || o !== c || !R.town) return true; const A = BALANCE_CONFIG.answer;
  return hClaimGap(c.x, c.y) <= A.gate || hypot(o.x - q.cx, o.y - q.cy) < A.near;
}
// (16-squads.js hPick) a raid's bow: the warden who has just cast, in its reach, first; and once it shoots them, on
function hCasterPull(u, o) {
  if (!u.raid || o !== HU.cmd || !hCasting()) return 0; const K = HKIT[u.kit]; if (!K.range || hDist(u, o) > K.range * (u.rng || 1)) return 0;
  return BALANCE_CONFIG.answer.pref + (u.tgt === o ? 30 : 0);
}
// (16-squads.js hSqBrain) the one this unit is answering, while it is: [target] or null
function hAnswerTgt(u) {
  if (u.ansDue) { u.ansDue = 0; hAnswerCaster(u); }
  if (!(u.answer > HU.t)) return null; const o = u.answerTo; if (!hAlive(o) || o.gone || hDist(u, o) > BALANCE_CONFIG.answer.reach || !hAnswerOk(u, o)) { u.answer = 0; return null; }
  return o;
}
