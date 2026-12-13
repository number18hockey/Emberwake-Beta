// ============================================================================
//  THE RAID DIRECTOR (brief 1.7 and 1.10). How often raids come, who sends them, and what a raid leaves behind it.
//  7-raids.js runs the raid itself; this decides when the next one may start and which warden it is, and never punishes
//  winning: a gap you can recover in (three quarters of a day at the least, a whole day after a sack), no raid on a beaten
//  army (a sighting or a probe of two instead), rivals who take turns (never twice in a row while another can, never
//  three times), no snowball (a beaten raid costs the rival; a sack gains them at most half a point, and it fades), a
//  rival cowed by a crushing defeat, a cooldown per rival in days (longer for the wary, shorter for the cruel), a
//  stretched gap when only one rival can raid, staggered truces that never end during a raid, a breather from the wild
//  after a raid, a downed lord who sits out two days, one raid a night until the fire is tall, a quiet eve before a
//  blood moon, and the first raid announced instead of switched on by a goal. The riders: a queue checked every tick,
//  a card that pauses the game, and terms you can ask for on the war table (SUE FOR PEACE, ASK FOR TERMS). Read back:
//  the HUD's quiet strip and each rival's rest in words on the war table. Numbers: BALANCE_CONFIG.raid.pace and .terms.
// ============================================================================
const HPACE = () => BALANCE_CONFIG.raid.pace, HTERMS = () => BALANCE_CONFIG.raid.terms, HDAY = 36000;   // (a town day in ticks: 1-hearth.js)
// a rival who could raid at all (not beaten out of their hall, not at peace, not cowed); and one who could raid now
const hRaidFree = (r, d) => !r.out && !r.truce && !(r.cowed > (d === undefined ? hTownDay() : d));
const hRaidCan = (r, d) => hRaidFree(r, d) && r.cd <= 0;
// between one raid and the next, in ticks: three quarters of a day to a day; longer when only one rival can raid at all
// (peace with two means fewer raids, not the same number from the third), and at the tallest tier
function hRaidGap() {
  const P = HPACE(), g = P.gap, free = HS.rivals.filter(r => hRaidFree(r)).length; let t = g[0] + Math.random() * (g[1] - g[0]);
  if (hTierHas(4)) t *= 1.2; if (free <= 1) t *= P.soloStretch; return round(t);
}
// who sends the next raid: never the same rival twice in a row while another can, never three times; else the one with
// the grudge, most often
function hRaidPick(live) {
  const S = HS; let L = live.filter(r => hRaidCan(r)); if (!L.length) return null;
  const last = S.rivals[S.lastRi]; if (last && L.includes(last) && (L.length > 1 || S.lastN >= 2)) L = L.filter(r => r !== last); if (!L.length) return null;
  L.sort((a, b) => b.grudge - a.grudge); return L[0].grudge > 0 && Math.random() < .7 ? L[0] : L[(Math.random() * L.length) | 0];
}
// a raid has been planned and is on its way (hRaidStart): the count of who came last, and of the night
function hRaidBegan(R) { const S = HS; S.lastN = S.lastRi === R.ri ? (S.lastN | 0) + 1 : 1; S.lastRi = R.ri; if (R.night) S.nightN = (S.nightN | 0) + 1; }
// why no raid may start now, or null. rest: the winner of a sack is home with your stores; moon: the moon's own raid is
// the night's only one; moonEve: the day before a moon is quiet; night: one a night until the fire is tall; abed: fewer
// than half your trained soldiers are fit; nobody: no rival can (peace, rest, cowed)
function hRaidWhy() {
  const S = HS, P = HPACE(), d = hTownDay(); if (S.rest > 0) return 'rest';
  if (S.endg && S.endg.moon) return 'moon'; if (P.moonQuiet && typeof hMoonDue === 'function' && hMoonDue(d + 1)) return 'moonEve';
  if (G.dn < .3 && (S.nightN | 0) >= P.nightCap && S.fire < P.nightFire) return 'night';
  const tr = S.army.filter(a => a.tr <= 0).length, fit = S.army.filter(hFit).length; if (tr && fit < tr * P.fitHalf) return 'abed';
  if (!S.rivals.some(r => hRaidCan(r))) return 'nobody'; return null;
}
const HQUIET_W = { rest: ['home with your stores: not before tomorrow', 'the ones who sacked you are home with the carts: no raid for a day'], moon: ['the moon rides tonight', 'on a blood-moon night the moon\'s own raid is the only one'], moonEve: ['quiet before the moon', 'the day before a blood moon no warden rides: make ready'],
  night: ['quiet for the night', 'one raid a night, until the fire is a beacon'], abed: ['quiet while yours lie abed', 'no warden raids a town whose soldiers lie abed: a scout at the gate, or a probe of two, at the most'], nobody: ['quiet for now', 'no warden can come: at peace, licking their wounds, or cowed'] };
// your soldiers lie abed: something smaller comes instead of a raid. A sighting, most often; a probe of two sometimes
function hRaidInstead() {
  const S = HS, P = HPACE(), L = S.rivals.filter(r => hRaidCan(r)); if (!L.length) return; const rv = fpick(L), r = Math.random();
  if (r < .25) { const R = hRaidStart('probe', S.rivals.indexOf(rv), P.probeN); if (R) return; }
  hSay(rv.n + "'s scouts watch your gate" + (rv.trait === 'cruel' ? ', and count your roofs.' : rv.trait === 'wary' ? ', and go back the way they came.' : '.'), '#ff9a8a'); rv.grudge = max(rv.grudge, .5);
}
// no raid is on: whether one starts (7-raids.js hRaidTick, each tick)
function hDirectorTick() {
  const S = HS, P = HPACE();
  if (hMoonCalls()) return;   // (a blood moon: they come tonight, 62-endgame.js)
  if (!hModeK('raids')) return;   // (the Realm Builder: no warden ever comes against you, 61-modes.js)
  if (S.fire < 2) return;
  // the first raid: switched on by the third day or the first soldier standing (never by the yard alone), and announced
  if (!S.lit) { if (!(S.raids || hTownDay() >= P.firstDay || S.army.some(a => a.tr <= 0))) return; S.lit = 1; const L = S.rivals.filter(r => !r.out); const rv = L.length ? fpick(L) : null; if (rv) { hSay(rv.n + "'s scouts have seen your light.", '#ff9a8a'); hNews(rv.hold + ' knows of your fire.', '#ff9a8a'); } S.nextRaid = round((P.first[0] + Math.random() * (P.first[1] - P.first[0])) / hModeK('raids')); G.dirty = true; return; }
  if (!S.nextRaid) S.nextRaid = hRaidGap();
  if (--S.nextRaid > 0) return;
  const why = hRaidWhy();
  if (why) { if (why === 'abed') { hRaidInstead(); S.nextRaid = round(hRaidGap() / 2); } else S.nextRaid = 1800; return; }   // (asked again in half a minute; after a sighting, in half a gap)
  if (!hRaidStart()) S.nextRaid = 3600;
}
// a raid is over (hRaidEnd, 7-raids.js): what it did to the rival, when the next may come, and the breather after it.
// R.called: it was called home by a peace made while it was on the road
function hRaidAfter(R, rv, won) {
  const S = HS, E = BALANCE_CONFIG.econ.rival, P = HPACE(), d = hTownDay();
  if (R.called) { S.nextRaid = hRaidGap(); return; }
  const crush = won && R.n0 > 0 && R.dead >= R.n0 * E.crushAt;
  if (won) {
    rv.beat++; rv.cd = round(P.rivalCd[rv.trait] * HDAY); if (R.cap && R.cap.dead) rv.str = max(1, rv.str - 1);
    rv.str = max(E.floor, rv.str + E.beaten - (crush ? E.crush : 0));   // (a beaten raid costs them; a crushing one costs more)
    if (crush) { rv.cowed = d + P.cowed; rv.owe = 'cowed'; hSay(rv.n + ' of ' + rv.hold + ' is cowed: nothing from them for a day.', '#7ddc6f'); }
    else if (rv.beat >= 2 && rv.beat % 2 === 0 && !rv.truce) rv.owe = 'peace';   // (peace earned: a rider owed, once no raid or card is up)
  } else if (R.sacked) {
    const g = max(0, min(E.won, E.most - rv.str)); rv.str = min(E.most, rv.str + E.won); rv.fade = (rv.fade || 0) + g;   // (at most this much, and it fades: hNewDay)
    rv.cd = round(P.sackCd * HDAY); S.rest = P.sackRest; S.sacks = (S.sacks | 0) + 1; hHouseHelp();
  } else rv.cd = round(P.rivalCd[rv.trait] * HDAY * .5);   // (gone, with or without carts: half a rest)
  rv.grudge = max(0, rv.grudge - 1); S.nextRaid = hRaidGap();
  HBESTS.t = max(HBESTS.t | 0, HU.t + P.breather); HSITE.ambT = max(HSITE.ambT | 0, HU.t + P.breather);   // (a breather: no roaming pack inside the lamps for a while)
  G.dirty = true;
}
// a lord carried off the field (7-raids.js hRaiderDie): they lead no raid for a while; a captain rides for them
function hLordDown(rv) { const P = HPACE(), d = hTownDay(); rv.down = d + P.lordDown; rv.scar = (rv.scar | 0) + 1; rv.lordBack = 1;   /* (they come again scarred, and it is said: 7-raids.js hRaidCapUp) */ hSay(rv.n + ' is carried home to ' + rv.hold + ": they won't ride for " + P.lordDown + ' days.', '#ffd35a'); hNews(rv.n + ' of ' + rv.hold + ' was carried off the field at Hearthhold.', '#ffd35a'); }
const hLordUp = rv => !(rv.down > hTownDay());
// the end of a truce: on its day, but never during a raid (7-raids.js hRaidTick, each tick)
function hTruceTick() {
  const S = HS; if (S.raid) return; const d = hTownDay();
  S.rivals.forEach((r, i) => { if (r.truce && d >= r.truce) { r.truce = 0; delete HU.truce[3 + i]; hSay('The peace with ' + r.n + ' of ' + r.hold + ' has run its course.', '#ff9a8a'); hNews('The peace with ' + r.n + ' of ' + r.hold + ' has run its course.', '#ff9a8a'); G.dirty = true; } });
}
// a truce's last day, so that no two end on the same day
function hTruceEnd(r, days) { let end = hTownDay() + days; while (HS.rivals.some(q => q !== r && q.truce === end)) end++; return end; }
// a rider owed comes once no raid, report or card is up: checked every tick, not only at the day tick
function hEnvoyTick() {
  const S = HS; if (TOWN.ask || S.raid || G.dialog || TOWN.report || (TOWN.repq && TOWN.repq.length) || HWD.in) return;
  for (const r of S.rivals) { if (!r.owe || r.out) continue; const k = r.owe; r.owe = null; if (r.truce && k !== 'terms') continue; if (k === 'terms' && !(r.termsT > 0)) continue; hEnvoy(r, k); G.dirty = true; return; }
  for (const r of S.rivals) if (r.termsT > 0 && HU.t >= r.termsT && !r.out) { r.owe = 'terms'; return; }
}
// the words of each rival's rest on the war table: when they could come, in words you can act on
function hRivalRest(r) {
  const S = HS, d = hTownDay(), P = HPACE(); if (r.out) return ['its fire is yours', '#7ddc6f']; if (r.truce) return ['at peace until day ' + r.truce, '#7ddc6f'];
  if (r.cowed > d) return ['cowed: nothing from them today', '#7ddc6f'];
  if (S.rest > 0 && S.lastRi === S.rivals.indexOf(r)) return ['home with your stores: not before tomorrow', '#ff9a8a'];
  const [, hi, cap] = hRivalSize(r), who = r.down > d ? (r.capDown > d ? r.n + "'s men, with no captain," : hCapName(r) + ', a captain,') : r.n, when = r.cd > 0 ? (r.cd > HDAY * .5 ? 'not before tomorrow' : r.cd > HDAY * .15 ? 'not before tonight' : 'later today') : 'could come any time';
  return [who + ' musters about ' + hi + (cap && !(r.down > d) ? ' with a captain' : '') + ': ' + when, r.cd > 0 ? '#b9bdd0' : r.grudge >= 2 ? '#ff6b6b' : '#ff9a8a'];
}
// the HUD's strip when no raid is on and something keeps them away: 'raids: quiet for now' (7-raids.js hRaidHud)
function hQuietHud(c, y) {
  const S = HS; if (!S || !S.lit || S.raid || !hModeK('raids')) return 0; const why = hRaidWhy(); if (!why) return 0; const W = HQUIET_W[why], s = 'RAIDS: ' + W[0].toUpperCase(), uw = VS.uw, w = textW(s) + 16, x = round((uw - w) / 2);
  hPlate(c, x - 4, y, w + 8, 13, 'card', '#8b8fa3'); textC(c, s, uw / 2, y + 3, '#c9c5d8', 1, textS); if (inR(x, y, w, 13)) TOWN.tip = [['RAIDS: QUIET', '#c9c5d8'], [W[1], HUI.paper]]; return 16;
}
// the realm takes note: after a second sack, a House you are sworn to sends soldiers, or a cart, with a word why
function hHouseHelp() {
  const S = HS, T = HTERMS().help; if ((S.sacks | 0) < 2 || !hRealmOn() || !(S.realm.me.h >= 0) || S.helpD === hTownDay()) return; S.helpD = hTownDay(); const H = HHOUSE[S.realm.me.h];
  if (hTierHomes() >= 2 && Math.random() < .5) { for (let i = 0; i < T.n; i++) hRealmSellsword(); hSay(H.s + ' has heard that Hearthhold was sacked twice. It sends ' + T.n + ' sworn soldiers to stand with you.', H.col); }
  else { hAdd('food', T.food); hAdd('wood', T.wood); hAdd('iron', T.iron); hSay(H.s + ' has heard that Hearthhold was sacked twice. A cart comes up the road: ' + T.food + ' food, ' + T.wood + ' wood, ' + T.iron + ' iron.', H.col); }
  hNews(H.n + ' sent help to Hearthhold after its second sack.', H.col);
}

// ---------------- terms (brief 1.10): peace you can buy, or ask for, from the war table ----------------
// the price of peace: by the rival's strength, more from the cruel; half when you only ask
function hTermsPrice(r, half) { const T = HTERMS(), k = (r.trait === 'cruel' ? T.cruelK : 1) * (half ? .5 : 1); return { food: ceil((T.base.food + T.perStr.food * r.str) * k), wood: ceil((T.base.wood + T.perStr.wood * r.str) * k), iron: r.str >= 5 ? ceil(T.iron5 * k) : 0 }; }
const hTermsWord = p => p.food + ' food, ' + p.wood + ' wood' + (p.iron ? ', ' + p.iron + ' iron' : '');
const hTermsCan = p => HS.stock.food >= p.food && HS.stock.wood >= p.wood && HS.stock.iron >= p.iron;
function hTermsPay(p) { HS.stock.food -= p.food; HS.stock.wood -= p.wood; HS.stock.iron -= p.iron; G.dirty = true; }
// the chance a rival takes half-price terms: by trait, halved while they mean to pay you back
const hTermsYes = r => clamp(HTERMS().yes[r.trait] * (r.grudge >= 2 ? .5 : 1), .05, .95);
// a cruel rival with a grudge sells no peace: their counter-offer
const hTermsRefuse = r => r.trait === 'cruel' && r.grudge >= HTERMS().refuseGrudge;
function hTermsCounter(r) { const p = hTermsPrice(r); return { food: p.food, wood: p.wood, iron: max(4, p.iron * 2) }; }
// the war table's TERMS: the card, with the price shown and the odds of a yes
function hTermsAsk(r) {
  const S = HS, T = HTERMS(), col = HRCOL[r.col][0]; if (r.out || r.truce) { sfx('deny'); return; }
  const full = hTermsRefuse(r) ? hTermsCounter(r) : hTermsPrice(r), half = hTermsPrice(r, 1), yes = round(hTermsYes(r) * 100), onRoad = r.termsT > 0;
  const lines = [r.n + ' of ' + r.hold + ': ' + HRT[r.trait].d + '. ' + (hStrWord(r)[0].toUpperCase() + hStrWord(r).slice(1)) + ', ' + hRivalComes(r) + '.'];
  if (hTermsRefuse(r)) lines.push(r.n + ' will not sell you peace while they mean to pay you back. Their rider names a counter: ' + hTermsWord(full) + ', and your word to keep off their road while it holds.');
  else lines.push('Peace can be bought: ' + hTermsWord(full) + ', for ' + T.days + ' days with no raids.');
  lines.push(onRoad ? 'Your rider is already on the road to ' + r.hold + ' with your terms. The answer comes within the day.' : 'Or send a rider to ask for terms at half that (' + hTermsWord(half) + '): ' + yes + ' in a hundred that ' + r.n + ' says yes. The answer comes within the day, and nothing is paid until it is sealed.');
  if (UI.open === 'wartable') closeUI();   // (the card is drawn over the town, and the game waits while it stands)
  hAsk('TERMS WITH ' + r.hold.toUpperCase(), col, lines, [
    ['SUE FOR PEACE: ' + hTermsWord(full), () => { hTermsPay(full); hTruce(r, T.days); r.termsT = 0; hSay('Your rider rides for ' + r.hold + ' with ' + hTermsWord(full) + '. Peace with ' + r.n + ', for ' + T.days + ' days.', '#7ddc6f'); hNews('Hearthhold bought peace with ' + r.n + ' of ' + r.hold + '.', '#7ddc6f'); }, !hTermsCan(full), 'not enough in the store'],
    ['ASK FOR TERMS: ' + hTermsWord(half), () => { const left = max(600, round((1 - (S.dayP || 0)) * HDAY) - 300); r.termsT = HU.t + min(round(T.answer * HDAY), left); r.termsP = half; hSay('Your rider goes to ' + r.hold + ' to ask for terms: ' + hTermsWord(half) + ' for ' + T.days + ' days of peace. An answer comes within the day.', '#ffd35a'); }, onRoad || !hTermsCan(half), onRoad ? 'a rider is already on the road' : 'not enough in the store, even for half'],
    ['NOT NOW', () => {}]], 1);
}
// the answer to ASK FOR TERMS, by a rider (hEnvoy 'terms')
function hTermsAnswer(r) {
  const S = HS, T = HTERMS(), col = HRCOL[r.col][0], p = r.termsP || hTermsPrice(r, 1), yes = Math.random() < hTermsYes(r); r.termsT = 0;
  if (r.truce) return;
  if (yes) hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' takes your terms: ' + hTermsWord(p) + ', and there are ' + T.days + ' days of peace between you. Seal it now, and the rider carries it home.', 'While it holds, their people will not touch yours, and yours must not touch theirs.'],
    [['SEAL IT: ' + hTermsWord(p), () => { hTermsPay(p); hTruce(r, T.days); hSay('Sealed: ' + T.days + ' days of peace with ' + r.n + ' of ' + r.hold + ', for ' + hTermsWord(p) + '.', '#7ddc6f'); }, !hTermsCan(p), 'not enough in the store'], ['LET IT LAPSE', () => { r.grudge += .5; hSay('The rider goes home with nothing sealed. ' + r.n + ' will remember the asking.', '#ff9a8a'); }]], 1);
  else { const full = hTermsRefuse(r) ? hTermsCounter(r) : hTermsPrice(r); hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' sends your rider back: half is not enough. ' + (r.trait === 'bold' ? r.n + ' does not haggle.' : r.trait === 'cruel' ? 'They will have the full price, or your roofs.' : 'The full price would be taken: ' + hTermsWord(full) + '.')],
    [['SUE FOR PEACE: ' + hTermsWord(full), () => { hTermsPay(full); hTruce(r, T.days); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + T.days + ' days, at the full price.', '#7ddc6f'); }, !hTermsCan(full), 'not enough in the store'], ['NOT NOW', () => {}]], 1); }
}
