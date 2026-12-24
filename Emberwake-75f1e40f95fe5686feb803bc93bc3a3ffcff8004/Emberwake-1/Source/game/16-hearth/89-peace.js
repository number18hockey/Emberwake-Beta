// ============================================================================
//  PEACE THAT LASTS, LORDS THAT FALL (brief 9.6), AND THE EMBER WITHIN REACH (brief 9.8)
//  9.6. Peace comes again: a rival beaten `envoy.again` more times since their last truce ended (or since their last
//  offer of peace) owes a rider of peace again (hPeaceDue; 63-director.js hRaidAfter), and TERMS stays on the war table
//  for every rival not at peace. The evening before a truce ends it is said, once (hTruceEve). A lord carried off the
//  field costs their hall at once, and their next band comes the smaller; both are said, in that line and in that
//  band's own (hLordCost, hLordThin). Carried off three times, a lord loses heart: whatever their next rider came for, it
//  offers a long peace or tribute (hRiderHeart). And while a lord lies abed, a rival whose strength is spent yields
//  their hall, if you will have it: a question, which holds the day (hYieldTick, hRiderYield).
//  9.8. The roads to REKINDLE (hEmberRoad): the fire at V, for rekindle.hold days; a second blood moon weathered with the fire at IV; a rift of
//  depth 3 sealed; and, as before, every warden's hall taken or a Last Hearth gone cold. What the ember is worth now,
//  and at VI (hEmberWorth); the next step on LEGACY while no road is open (hEmberStep); the road in words, once, on
//  REKINDLE's tooltip (hEmberNeed); and the next New Realm+ in a few words (hNrWord). Drawn by 62-endgame.js hLedLegacy.
//  Numbers: BALANCE_CONFIG.envoy (again, eve, lord, heart, yield) and BALANCE_CONFIG.rekindle (fire, hold, or, wait).
//  Kept with the town: what the rivals remember is in HS.ties (63-director.js hTiesLoad: pb, the beating a peace was last
//  counted from; cut, a band yet to come the smaller; yd, the lord's day abed a hall was last offered for; eve, the truce
//  already said to end; heart, a lord who has lost heart), and the moons before IV in HS.heir.m4 (62-endgame.js hEndLoad).
// ============================================================================
const HPEACE = { thin: null };   // (a band just planned the smaller for a lord carried off: [rival, how many fewer], until the raid takes it up: hPeaceTick)

// ---------------- peace, again ----------------
// a rider of peace is owed after `again` beatings counted from the last truce's end, or from the last one owed (a rival
// never at peace counts from nothing: the second beating, as it always was)
function hPeaceDue(rv) { const ri = HS.rivals.indexOf(rv); return !rv.truce && !rv.out && rv.beat - (hTies().pb[ri] | 0) >= HENV().again; }
function hPeaceOwed(rv) { const T = hTies(), ri = HS.rivals.indexOf(rv); rv.owe = 'peace'; T.owed[ri] = hTownDay(); T.pb[ri] = rv.beat; }
// a truce has run its course (63-director.js hTruceTick): the beatings that earn the next peace are counted from here
function hTruceOver(r, i) { hTies().pb[i] = r.beat; }
// the evening before a truce ends, once: it ends at the next dawn (never said during a raid: hTruceTick)
function hTruceEve() {
  const S = HS, d = hTownDay(), T = hTies(); if (hDayPhase() < HENV().eve) return;
  S.rivals.forEach((r, i) => { if (r.truce && !r.out && r.truce === d + 1 && T.eve[i] !== r.truce) { T.eve[i] = r.truce; hSay(r.n + "'s peace ends at dawn.", '#ffd35a'); } });
}
// every tick (63-director.js hTruceTick, from 7-raids.js hRaidTick): a band planned the smaller is told in its raid, a
// hall that could be yielded is offered, and the moons are counted for the ember
function hPeaceTick() {
  const S = HS, P = HPEACE.thin; if (P && S.raid && S.raid.ri === P[0] && S.raid.thin === undefined) { S.raid.thin = P[1]; HPEACE.thin = null; }
  hYieldTick(); hEmberMoons();
}

// ---------------- a lord carried off the field ----------------
// what it costs their hall, at once, in words for 63-director.js hLordDown's line: strength, and their next band the
// smaller (hLordThin). The third time (and each third after), they lose heart: their next rider offers more (hRiderHeart)
function hLordCost(rv) {
  const E = HENV(), F = BALANCE_CONFIG.econ.rival, T = hTies(), ri = HS.rivals.indexOf(rv), s0 = rv.str; rv.str = max(F.floor, rv.str - E.lord.str); T.cut[ri] = 1;
  const lost = s0 - rv.str >= .05, heart = (rv.scar | 0) > 0 && (rv.scar | 0) % E.heart.downs === 0;
  if (heart) { T.heart[ri] = 1; if (!rv.truce && !rv.out && !rv.owe) hPeaceOwed(rv); }   // (a rider is owed: it comes once the raid is over, or the next that comes is this one)
  return ' It costs ' + rv.hold + (lost ? ': strength ' + r1(s0) + ' to ' + r1(rv.str) + ', and ' : ': ') + 'their next band comes smaller.' + (heart ? ' ' + rv.n + ' has been carried off ' + rv.scar + ' times, and has lost the heart for it.' : '');
}
// the next band of a rival whose lord was carried off: how many come (7-raids.js hRaidPlan). Not a probe or thieves,
// whose numbers are their own: the next real band takes it
function hLordThin(rv, n, k) {
  const T = hTies(), ri = HS.rivals.indexOf(rv); HPEACE.thin = null; if (!T.cut[ri] || k === 'probe' || k === 'thieves') return n;
  const E = BALANCE_CONFIG.econ.raid, m = max(E.min, round(n * HENV().lord.band)); delete T.cut[ri]; if (m < n) HPEACE.thin = [ri, n - m]; return m;
}
// the same, as the war table reads a rival's muster (66-odds.js hRivalSize): the size it would be
const hLordBandK = rv => hTies().cut[HS.rivals.indexOf(rv)] ? HENV().lord.band : 1;
// in the horn's line (7-raids.js hRaidHorn), when the watch counts them; and on the raid's card (hRaidAfter)
const hLordThinSay = R => R.thin > 0 ? ' (' + R.thin + ' fewer since ' + HS.rivals[R.ri].n + ' was carried off your field)' : '';
const hLordThinLine = (R, rv) => R.thin > 0 ? [R.thin + ' fewer came than would have, since ' + rv.n + ' was carried off your field.', '#7ddc6f'] : null;

// ---------------- a lord who has lost heart ----------------
const hHeartGone = r => !!hTies().heart[HS.rivals.indexOf(r)];
// whatever their next rider came for (7-raids.js hEnvoy): a long peace, or tribute; the band on the road turns back with
// either. Sent back, it is as a rider of peace sent back
function hRiderHeart(r, R) {
  const E = HENV(), H = E.heart, C = E.cowed, T = hTies(), ri = HS.rivals.indexOf(r), g = { iron: round((C.iron[0] + C.iron[1] * r.str) * H.gift), food: round((C.food[0] + C.food[1] * r.str) * H.gift), wood: round((C.wood[0] + C.wood[1] * r.str) * H.gift) }, gw = hGiftWord(g);
  const done = () => { delete T.heart[ri]; delete T.owed[ri]; T.meek = T.meek.filter(i => i !== ri); if (r.owe === 'peace') r.owe = null; };
  if (UI.open === 'wartable' || UI.open === 'realm') closeUI();
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [(R ? 'Their band is on the road, ' + R.n0 + ' strong, but ' : '') + r.n + ' has been carried off your field ' + (r.scar | 0) + ' times, and has lost the heart for it. ' + cap1(r.hold) + ' offers you a long peace, or tribute' + (R ? ', and the band turns back.' : '.'), hRivalLine(r)],
    [['SEND THE RIDER BACK', () => { done(); r.grudge += 1; hRelWhy(r, 'you sent their rider of peace back'); hSay('The rider goes back to ' + r.hold + ' with nothing' + (R ? ', and the band comes on.' : '.'), '#ff9a8a'); }, 0, '', 'btn:SEND BACK']]);
  TOWN.ask.cols = [
    { title: 'A LONG PEACE', col: '#7ddc6f', text: H.days + ' days with no raids, and a cart of ' + E.peace.iron + ' iron to seal it.', btn: 'TAKE THE PEACE', tag: 'btn:heart peace', go: () => { done(); hTruce(r, H.days); hAdd('iron', E.peace.iron); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + H.days + ' days. Their cart of iron is in the store.', '#7ddc6f'); } },
    { title: 'TRIBUTE', col: '#ffd35a', text: gw + ' for your store, and ' + E.peace.days + ' days of peace.', btn: 'TAKE THE TRIBUTE', tag: 'btn:heart tribute', go: () => { done(); hTruce(r, E.peace.days); for (const k in g) hAdd(k, g[k]); hSay(cap1(r.hold) + ' pays tribute: ' + gw + ' are in the store, and there are ' + E.peace.days + ' days of peace.', '#7ddc6f'); } }];
  if (R) { TOWN.ask.ok = () => HS.raid === R && R.st === 'march'; TOWN.ask.gone = 'Too late for their rider: ' + r.n + "'s band is at your gate."; }
}

// ---------------- a hall yielded ----------------
// while their lord lies abed, a rival whose strength is spent (envoy.yield.str: the strength their hall is manned by,
// 17-sites.js hSiteComp) yields it, if you will have it. Asked once each time their lord is carried home
function hYieldOk(r) { return r.down > hTownDay() && !r.out && !r.truce && r.str <= HENV().yield.str && (r.beat | 0) >= HENV().yield.beat && !HS.raid && !!(HC.sites && HC.sites[r.site]); }
// each tick with no raid: a rider owed (hEnvoyTick brings it once nothing else is up, and hOweOk asks again then). Their
// steward comes in place of a rider of peace, or a cowed one, owed by the same beating: the hall is the more
function hYieldTick() {
  const S = HS, T = hTies(); if (S.raid || !S.rivals) return;
  S.rivals.forEach((r, i) => { if ((r.owe && r.owe !== 'peace' && r.owe !== 'cowed') || T.yd[i] === r.down || !hYieldOk(r)) return; T.yd[i] = r.down; r.owe = 'yield'; });
}
function hRiderYield(r) {
  const s = HC.sites[r.site]; if (!s || r.out) return;
  if (UI.open === 'wartable' || UI.open === 'realm') closeUI();
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [r.n + ' lies abed, and ' + r.hold + ' has no strength left to hold its walls (strength ' + r1(r.str) + '). Rather than see the hall stormed, its steward offers it to you.', hTakeWords(s).replace(/^taking it/, 'Taking it'), hRivalLine(r)],
    [['TAKE THE HALL', () => hYieldTake(r), 0, '', 'btn:TAKE THE HALL'], ['LET THEM KEEP IT', () => hSay('The steward rides home. ' + cap1(r.hold) + ' keeps its own fire.', '#b9bdd0'), 0, '', 'btn:LET THEM KEEP IT']]);
  TOWN.ask.ok = () => !r.out && !r.truce; TOWN.ask.gone = 'The steward of ' + r.hold + ' has ridden home.';
}
function hYieldTake(r) {
  const s = HC.sites && HC.sites[r.site]; if (!s || r.out) return; const L = hLandOf(s); L.c = max(.01, r2(worldDays())); L.n = 0; L.left = null; L.own = 1;   // (as a hall stormed from the war table: 18-wartable.js)
  if (HSITE.live[s.id]) hSiteDespawn(s); hSay(cap1(r.hold) + ' is yielded: its fire is put out, and yours lit.', '#ffd35a'); hHoldTake(r);
}

// ---------------- the ember within reach (9.8) ----------------
// the moons weathered before the fire stood at IV are counted once, the first tick it does; those after are weathered at IV
function hEmberMoons() {
  const S = HS, H = S.heir, K = BALANCE_CONFIG.rekindle; if (!H || !S.endg) return; if (H.m4 === undefined && S.fire >= K.or.moonFire) H.m4 = S.endg.moons | 0;
  if (H.v5 === undefined && S.fire >= K.fire) H.v5 = hTownDay();   // (the day the fire first stood at V: the fire's road opens rekindle.hold days on)
}
// which road to REKINDLE is open, or '': the fire, a second moon at IV, a deep rift sealed, every hall taken, the Last Hearth cold
function hEmberRoad() {
  const S = HS, K = BALANCE_CONFIG.rekindle, O = K.or, E = S.endg || {}, H = S.heir || {}, m = E.moons | 0;
  if (S.ended) return 'cold'; if (S.fire >= K.wait.fire || (S.fire >= K.fire && H.v5 !== undefined && hTownDay() - H.v5 >= K.hold)) return 'fire';   // (V, once it has burned rekindle.hold days; VI, the old road, at once)
  if (m >= O.moons && H.m4 !== undefined && m - H.m4 >= 1) return 'moon';
  if ((E.best | 0) >= O.rift) return 'rift';
  if (S.rivals && S.rivals.length && S.rivals.every(r => r.out)) return 'halls'; return '';
}
// what REKINDLE waits for, in words: the roads this way of play has (said once, on the button's tooltip: 20-ui.js hBtn)
function hEmberNeed() {
  const K = BALANCE_CONFIG.rekindle, O = K.or, out = ['the fire has been ' + hFireStep(K.fire) + ' for ' + K.hold + ' days'];
  if (hMoonEvery() > 0) out.push('a second blood moon is weathered at fire ' + O.moonFire);
  out.push('a rift of depth ' + O.rift + ' is sealed'); if (HS.rivals && HS.rivals.length) out.push("every warden's hall is taken");
  return 'when ' + out.slice(0, -1).join(', ') + ', or ' + out[out.length - 1];
}
// what the ember is worth: once a road is open, now and at VI ('rekindle now: worth 18; at VI: worth 30')
function hEmberWorth() {
  const S = HS, W = BALANCE_CONFIG.rekindle.wait, now = hLegacyNow(); if (!hEmberRoad()) return 'this town is worth ' + now;
  return 'rekindle now: worth ' + now + (S.fire < W.fire ? '; at ' + HROMAN[W.fire] + ': worth ' + hLegacyNow(W.fire) : '');
}
// LEGACY's next step, while no road is open: 'REKINDLE: fire V (you are at IV): wood 40/80, ..., a moot hall'
function hEmberStep() {
  const S = HS, K = BALANCE_CONFIG.rekindle, F = K.fire, N = HFIRE[F]; if (!N || S.heir.done || hEmberRoad()) return '';
  if (S.fire >= F) return 'REKINDLE: on day ' + ((S.heir.v5 === undefined ? hTownDay() : S.heir.v5) + K.hold) + ', when the ' + N.n + ' has burned ' + K.hold + ' days';
  const head = 'REKINDLE: fire ' + HROMAN[F] + ' (you are at ' + HROMAN[S.fire] + '): '; if (S.fire < F - 1) return head + 'first ' + hFireStep(F - 1);
  const out = []; for (const [r, have, need] of hGoalCost(N.c)) if (have < need) out.push(r + ' ' + have + '/' + need);
  if (N.hall && hHallLv() < N.hall) out.push(hNmStep('council', N.hall)); if (N.tech && !hTech(N.tech)) out.push(hTechOf(N.tech).n.toLowerCase() + ' learned');
  return head + (out.length ? out.join(', ') : 'raise it at the hearth');
}
// the next realm, in a few words: 'New Realm+1: the dark is 10% stronger; you keep your heirlooms'
function hNrWord() { const n = ((HS.heir && HS.heir.nr) | 0) + 1; return 'New Realm+' + n + ': the dark is ' + round(n * BALANCE_CONFIG.rekindle.nr * 100) + '% stronger; you keep your heirlooms'; }
