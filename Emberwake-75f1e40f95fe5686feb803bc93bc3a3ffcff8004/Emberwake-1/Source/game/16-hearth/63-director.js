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
//  The riders, the rivals and their borders (brief 4.10), at the end of this file: a rider comes ahead of a band (a
//  demand, with counter-offers when it cannot be met, or, from a rival whose last band you broke, an offer of peace) or
//  after a beating (a gift from the cowed, peace earned), never in the middle of a raid, and an offer is taken back once
//  things have changed. Each rival's line of context (where, how strong, why angry), the House that rides with each, an
//  envoy you can send them, and what the town remembers of its dealings (HS.ties). Numbers: BALANCE_CONFIG.envoy.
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
// whose scouts see your light first, and who then rides first: the same for a world every time it is asked
function hFirstRival() { const L = HS.rivals.filter(r => !r.out); return L.length ? L[(WORLD.seed >>> 0) % L.length] : null; }
// the one who may not come next: whoever sent the last two raids, while anyone else is left in the land (the last of them
// left, they come again and again: they came twice, and then never more)
function hRaidBarred() { const S = HS, last = S.rivals[S.lastRi]; return last && S.lastN >= 2 && S.rivals.some(r => r !== last && !r.out) ? last : null; }
// who sends the next raid, of those who could: the first of all, whoever's scouts saw your light; then never the same rival
// twice in a row while another can, never three times; else the one with the grudge, most often. Settled for each raid and
// not thrown when it starts, so that the war table's 'next raid' names the one who comes (85-moon.js hNextRaid)
function hRaidFrom(L) {
  const S = HS, last = S.rivals[S.lastRi], n = S.raids | 0, bar = hRaidBarred(); L = L.filter(r => r !== bar);
  if (!last && !n) { const f = hFirstRival(); if (L.includes(f)) return f; }
  if (last && L.length > 1) L = L.filter(r => r !== last); if (!L.length) return null;
  L.sort((a, b) => b.grudge - a.grudge); return L[0].grudge > 0 && hh(WORLD.seed | 0, n, 71) < .7 ? L[0] : L[floor(hh(WORLD.seed | 0, n, 72) * L.length)];
}
function hRaidPick(live) { return hRaidFrom(live.filter(r => hRaidCan(r))); }
// a raid has been planned and is on its way (hRaidStart): the count of who came last, and of the night
function hRaidBegan(R) { const S = HS; S.lastN = S.lastRi === R.ri ? (S.lastN | 0) + 1 : 1; S.lastRi = R.ri; if (R.night) S.nightN = (S.nightN | 0) + 1; }
// why no raid may start now, or null. rest: the winner of a sack is home with your stores; moon: the moon's own raid is
// the night's only one; moonEve: the day before a moon is quiet;
// night: one a night until the fire is tall; abed: fewer than half your trained
// soldiers are fit; nobody: no rival can (peace, rest, cowed)
function hRaidWhy() {
  const S = HS, P = HPACE(), d = hTownDay(); if (S.rest > 0) return 'rest';
  if (S.endg && S.endg.moon) return 'moon'; if (P.moonQuiet && typeof hMoonDue === 'function' && hMoonDue(d + 1)) return 'moonEve';
  if (G.dn < .3 && (S.nightN | 0) >= P.nightCap && S.fire < P.nightFire) return 'night';
  const own = S.army.filter(a => a.tr <= 0).length, fit = S.army.filter(hFit).length, tr = hKingdom() ? max(own, min(hArmyCap(), floor((S.folk.length + S.army.length) * HKK().rule.army))) : own;   // (how many should be on their feet. In a king's town, as many as he means to keep: the dead are gone for good, he takes on one a morning, and nobody may do it for him: 96-throne.js hKingDecide)
  if (!fit && !hWallLv()) return 'none';   // (4.3: nobody on their feet to fight and no wall: a rider for tribute, or a probe of two, at the most)
  if (tr && fit < tr * P.fitHalf) return 'abed';
  if (!S.rivals.some(r => hRaidCan(r))) return 'nobody'; return null;
}
const HQUIET_W = { rest: ['none till tomorrow: home with your stores', 'the ones who sacked you are home with the carts: no raid for a day'], moon: ['the moon rides tonight', 'on a blood-moon night the moon\'s own raid is the only one'], moonEve: ['quiet before the moon', 'the day before a blood moon no warden rides: make ready'],
  night: ['quiet for the night', 'one raid a night, until the fire is a high beacon'], abed: ['quiet while yours lie abed', 'no warden raids a town whose soldiers lie abed: a scout at the gate, or a probe of two, at the most'], nobody: ['quiet for now', 'no warden can come: at peace, licking their wounds, or cowed'],
  none: ['no army, no wall: riders, not raids', 'with no soldier on their feet and no wall, a warden sends a rider for tribute, or a probe of two, at the most. raids are sized to the soldiers you can field'] };
// your soldiers lie abed: something smaller comes instead of a raid. A sighting, most often; a probe of two sometimes
function hRaidInstead(why) {
  const S = HS, P = HPACE(), L = S.rivals.filter(r => hRaidCan(r)); if (!L.length) return; const rv = hRaidFrom(L) || L[0], r = Math.random(), d = hTownDay();
  if (r < (why === 'none' ? .4 : .25)) { const R = hRaidStart('probe', S.rivals.indexOf(rv), P.probeN); if (R) return; }
  if (why === 'none' && r < .75 && !rv.owe && !rv.truce && d >= (rv.asked || 0)) { rv.asked = d + 2; rv.owe = 'tribute'; return; }   // (4.3: a rider asks for tribute instead: it comes once nothing else is up, hEnvoyTick)
  hSay(rv.n + "'s scouts watch your " + (hWallLv() ? 'gate' : 'fire') + (rv.trait === 'cruel' ? ', and count your roofs.' : rv.trait === 'wary' ? ', and go back the way they came.' : '.'), '#ff9a8a'); rv.grudge = max(rv.grudge, .5);
}
// no raid is on: whether one starts (7-raids.js hRaidTick, each tick)
function hDirectorTick() {
  const S = HS, P = HPACE();
  if (hMoonCalls()) return;   // (a blood moon: they come tonight, 62-endgame.js)
  if (!hModeK('raids')) return;   // (the Realm Builder: no warden ever comes against you, 61-modes.js)
  if (S.fire < 2) return;
  // the first raid: switched on by the third day or the first soldier standing (never by the yard alone), and announced
  if (!S.lit) { if (!(S.raids || hTownDay() >= P.firstDay || S.army.some(a => a.tr <= 0))) return; S.lit = 1; const rv = hFirstRival(); if (rv) { hSay(rv.n + "'s scouts have seen your light.", '#ff9a8a'); hNews(cap1(rv.hold) + ' knows of your fire.', '#ff9a8a'); } S.nextRaid = round((P.first[0] + Math.random() * (P.first[1] - P.first[0])) / hModeK('raids')); G.dirty = true; return; }
  if (!S.nextRaid) S.nextRaid = hRaidGap();
  if (--S.nextRaid > 0) return;
  const why = hRaidWhy();
  if (why) { if (why === 'abed' || why === 'none') { hRaidInstead(why); S.nextRaid = round(hRaidGap() / 2); } else S.nextRaid = 1800; return; }   // (asked again in half a minute; after a sighting, in half a gap)
  if (!hRaidStart()) S.nextRaid = 3600;
}
// a raid is over (hRaidEnd, 7-raids.js): what it did to the rival, when the next may come, and the breather after it.
// R.called: it was called home by a peace made while it was on the road
function hRaidAfter(R, rv, won) {
  const S = HS, E = BALANCE_CONFIG.econ.rival, P = HPACE(), d = hTownDay(), T = hTies(), ri = S.rivals.indexOf(rv);
  hTwistAfter(R, rv);   // (4.9: what its twist came to, told on the raid's card: 78-twists.js)
  if (R.called) { S.nextRaid = hRaidGap(); return; }
  const crush = won && R.n0 > 0 && R.dead >= R.n0 * E.crushAt;
  if (won) {
    rv.beat++; rv.cd = round(P.rivalCd[rv.trait] * HDAY); if (R.cap && R.cap.dead && !R.cap.lordU && R.cap.name !== rv.n) rv.str = max(1, rv.str + E.cap);   // (a captain left for dead costs them more; a lord's cost is paid as they fall: hLordDown)
    rv.str = max(E.floor, rv.str + E.beaten - (crush ? E.crush : 0));   // (a beaten raid costs them; a crushing one costs more)
    if (crush) { rv.cowed = d + P.cowed; rv.owe = 'cowed'; hLog(rv.n + ' of ' + rv.hold + ' is cowed: nothing from them for a day.', '#7ddc6f'); }   // (4.10: their rider pays you: hRiderCowed. 8.14: the raid's card says it, under its first line, so it is not news beside it too: the chronicle has it)
    else { if (hPeaceDue(rv)) hPeaceOwed(rv); if (!T.meek.includes(ri)) T.meek.push(ri); }   // (peace earned: a rider owed, once no raid or card is up; 9.6: again after each truce, envoy.again beatings on: 89-peace.js. 4.10: and the rider they next send ahead of a band comes asking for peace)
  } else if (R.sacked) {
    const g = max(0, min(E.won, E.most - rv.str)); rv.str = min(E.most, rv.str + E.won); rv.fade = (rv.fade || 0) + g;   // (at most this much, and it fades: hNewDay)
    rv.cd = round(P.sackCd * HDAY); S.rest = P.sackRest; S.sacks = (S.sacks | 0) + 1; hHouseHelp();
    T.sack[ri] = d; T.meek = T.meek.filter(i => i !== ri); if (rv.owe === 'peace') rv.owe = null;   // (4.10: they have just sacked you: no rider of theirs comes asking for peace now)
  } else rv.cd = round(P.rivalCd[rv.trait] * HDAY * .5);   // (gone, with or without carts: half a rest)
  rv.grudge = max(0, rv.grudge - 1); S.nextRaid = hRaidGap();
  HBESTS.t = max(HBESTS.t | 0, HU.t + P.breather); HSITE.ambT = max(HSITE.ambT | 0, HU.t + P.breather);   // (a breather: no roaming pack inside the lamps for a while)
  { const Rp = hRaidCardOf(rv); if (Rp) { Rp.lines.splice(1, 0, [hRivalLine(rv), '#b9bdd0']); const th = hLordThinLine(R, rv); if (th) Rp.lines.splice(2, 0, th); } }   // (4.10: where they are, how strong, and why, under the card's first line. 9.6: and how many fewer came for a lord carried off: 89-peace.js)
  G.dirty = true;
}
// a lord carried off the field (7-raids.js hRaiderDie): they lead no raid for a while; a captain rides for them
function hLordDown(rv) { const P = HPACE(), d = hTownDay(); rv.down = d + P.lordDown; rv.scar = (rv.scar | 0) + 1; rv.lordBack = 1;   /* (they come again scarred, and it is said: 7-raids.js hRaidCapUp. 9.6: and what it costs them, said in the same line: 89-peace.js hLordCost) */ hSay(rv.n + ' is carried home to ' + rv.hold + ": they won't ride for " + P.lordDown + ' days.' + hLordCost(rv), '#ffd35a', { imp: 1 }); hNews(rv.n + ' of ' + rv.hold + ' was carried off the field at Hearthhold.', '#ffd35a'); }
const hLordUp = rv => !(rv.down > hTownDay());
// the end of a truce: on its day, but never during a raid (7-raids.js hRaidTick, each tick). 9.6: said the evening before,
// and the beatings that earn the next peace counted from it (89-peace.js)
function hTruceTick() {
  const S = HS; hPeaceTick(); if (S.raid) return; const d = hTownDay(); hTruceEve();
  S.rivals.forEach((r, i) => { if (r.truce && d >= r.truce) { r.truce = 0; delete HU.truce[3 + i]; hTruceOver(r, i); hSay('The peace with ' + r.n + ' of ' + r.hold + ' has run its course.', '#ff9a8a'); hNews('The peace with ' + r.n + ' of ' + r.hold + ' has run its course.', '#ff9a8a'); G.dirty = true; } });
}
// a truce's last day, so that no two end on the same day
function hTruceEnd(r, days) { let end = hTownDay() + days; while (HS.rivals.some(q => q !== r && q.truce === end)) end++; return end; }
// a rider owed comes once no raid, report, card or panel is up: checked every tick, not only at the day tick. 4.10: a
// rider ahead of a band comes while it is still on the road (a warning and a choice), never once it is at your gate; one
// owed after a raid comes only if it still holds (hOweOk)
function hEnvoyTick() {
  const S = HS; hTwistTick(); hRidersCheck();   // (4.9: the twists and the borders, 78-twists.js. 4.10: an offer that no longer holds is taken back; riders ahead of a band; debts come due; your envoys home)
  if (HTQ.A || (!hCoHost() && (TOWN.ask || G.dialog || TOWN.report || (TOWN.repq && TOWN.repq.length) || HWD.in || UI.open || hMsgBannerUp()))) return;   // (a rider's card waits out a banner standing, as a banner waits out a card: 68-messages.js. Never one over the other. With friends in the town the rider comes all the same, one at a time, and each game puts the card up once its own screen is free: 99-questions.js)
  const R = S.raid; if (R) { if (R.rider && R.st === 'march' && R.groups.every(g => g.st === 'march')) { const k = R.rider; R.rider = null; hEnvoy(S.rivals[R.ri], k, R); G.dirty = true; } return; }
  for (const r of S.rivals) { if (!r.owe || r.out) continue; const k = r.owe; r.owe = null; if (!hOweOk(r, k)) continue; hEnvoy(r, k); G.dirty = true; return; }
  for (const r of S.rivals) if (r.termsT > 0 && HU.t >= r.termsT && !r.out) { r.owe = 'terms'; return; }
}
// the words of each rival's rest on the war table: when they could come, in words you can act on
function hRivalRest(r) {
  const S = HS, d = hTownDay(), P = HPACE(); if (r.out) return ['its fire is yours', '#7ddc6f']; if (r.truce) return ['at peace until day ' + r.truce, '#7ddc6f'];
  if (r.cowed > d) return ['cowed: nothing from them today', '#7ddc6f'];
  if (S.rest > 0 && S.lastRi === S.rivals.indexOf(r)) return ['home with your stores: not before tomorrow', '#ff9a8a'];
  const [, hi, cap] = hRivalSize(r), who = r.down > d ? (r.capDown > d ? r.n + "'s men, with no captain," : hCapName(r) + ', a captain,') : r.n, when = hRivalWhen(r);   // (9.9: by the director's own rules, as the war table's 'next' line: 85-moon.js)
  const size = 'about ' + hi + (cap && !(r.down > d) ? ' with a captain' : '') + ': ' + when, brief = 'about ' + hi + ': ' + when.replace(/^not before your fire is .*/, 'once your fire grows').replace(/^(not before tomorrow) .*/, '$1'), full = who + (r.down > d && r.capDown > d ? ' muster ' : ' musters ') + size;   // (men muster; a warden or a captain musters)
  return [full, r.cd > 0 || when !== 'could come any time' ? '#b9bdd0' : r.grudge >= 2 ? '#ff6b6b' : '#ff9a8a', r.down > d ? full : size, brief];   // (the third is the war table's, where the row already starts with the name: 'about 9: could come any time'. The fourth is for a thin column there: who leads them is on the row's tip)
}
// the HUD's strip when no raid is on and something keeps them away: 'raids: quiet for now' (7-raids.js hRaidHud). 9.4: a
// blood moon coming, or up, has the strip first (85-moon.js hMoonHud)
function hQuietHud(c, y) {
  const S = HS; if (!S || S.raid) return 0; const mh = hMoonHud(c, y); if (mh) return mh;
  if (!S.lit || !hModeK('raids')) return 0; const why = hRaidWhy(); if (!why) return 0; const W = HQUIET_W[why], M = TOWN.midP || TOWN.midX, room = M ? M[1] - M[0] : VS.uw, full = 'RAIDS: ' + W[0].toUpperCase(), s = [full, full.split(':').slice(0, 2).join(':'), 'RAIDS: QUIET'].find(t => textW(t) + 24 <= room) || 'RAIDS: QUIET', w = textW(s) + 16, x = hTopMid(w + 8) + 4;   // (said shorter where the room between the task and the map is narrow: the rest is on its tip)   // (in the middle, or clear of the task at hand on a narrow screen: 8-panels.js)
  hPlate(c, x - 4, y, w + 8, 13, 'hud', '#8b8fa3'); textC(c, s, x + w / 2, y + 3, '#c9c5d8', 1, textS); if (inR(x, y, w, 13)) TOWN.tip = [['RAIDS: QUIET', '#c9c5d8'], [W[1], HUI.paper]]; return 16;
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
function hTermsPrice(r, half) { const T = HTERMS(), k = (r.trait === 'cruel' ? T.cruelK : 1) * (half ? .5 : 1) * hHouseK(r); return { food: ceil((T.base.food + T.perStr.food * r.str) * k), wood: ceil((T.base.wood + T.perStr.wood * r.str) * k), iron: r.str >= 5 ? ceil(T.iron5 * k) : 0 }; }
const hTermsWord = p => p.food + ' food, ' + p.wood + ' wood' + (p.iron ? ', ' + p.iron + ' iron' : '');
const hTermsCan = p => hStockN('food') >= p.food && hStockN('wood') >= p.wood && hStockN('iron') >= p.iron;   // (6.6: what the top bar shows pays)
function hTermsPay(p) { const T = HS.stock; T.food = max(0, T.food - p.food); T.wood = max(0, T.wood - p.wood); T.iron = max(0, T.iron - p.iron); G.dirty = true; }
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
  lines.push(onRoad ? 'Your rider is already on the road to ' + r.hold + ' with your terms. The answer comes within the day.' : 'Or send a rider to ask for terms at half that (' + hTermsWord(half) + '): ' + yes + ' in a hundred that ' + r.n + ' says yes. The answer comes within the day, and ' + (hCoOn() ? 'a yes is paid for from the store as it comes.' : 'nothing is paid until it is sealed.'));
  if (hHouseK(r) < 1) lines.push(HHOUSE[HS.realm.me.h].n + ', your house, rides with ' + r.n + ' and speaks for you: the price is the less for it.');   // (4.10: the Houses take sides)
  lines.push(hRivalLine(r));
  if (UI.open === 'wartable' || UI.open === 'realm') closeUI();   // (the card is drawn over the town, and the game waits while it stands. 4.10: R > HEARTHS asks it too)
  hAsk('TERMS WITH ' + r.hold.toUpperCase(), col, lines, [
    ['SUE FOR PEACE: ' + hTermsWord(full), () => hTermsSue(S.rivals.indexOf(r)), !hTermsCan(full), 'not enough in the store'],
    ['ASK FOR TERMS: ' + hTermsWord(half), () => hTermsSend(S.rivals.indexOf(r)), onRoad || !hTermsCan(half), onRoad ? 'a rider is already on the road' : 'not enough in the store, even for half'],
    ['NOT NOW', () => {}]], 1);
}
// the card with a rival's answer, while it stands: its price is looked at anew all the while, and it is taken back once there is
// a peace with them, or their hall is yours (with friends in the town the day does not wait for a card: one of them may have
// sued for the same peace meanwhile, and it was paid for twice)
function hTermsCard(r, p) { const A = TOWN.ask; A.ok = () => { A.opts[0][2] = !hTermsCan(p); return !r.out && !r.truce; }; A.gone = 'The rider from ' + r.hold + ' has gone home.'; }
// the answer to ASK FOR TERMS, by a rider (hEnvoy 'terms')
function hTermsAnswer(r) {
  const S = HS, T = HTERMS(), col = HRCOL[r.col][0], p = r.termsP || hTermsPrice(r, 1), yes = Math.random() < hTermsYes(r); r.termsT = 0;
  if (r.truce) return;
  if (hCoOn() && p.co) { const ok = yes && hTermsCan(p); if (ok) { for (const k of ['food', 'wood', 'iron']) hOvnNote(k, -p[k], 'peace with ' + r.n); hTermsPay(p); hTruce(r, T.days); } hCoAloud(ok ? r.n + ' of ' + r.hold + ' takes your terms: ' + hTermsWord(p) + ' from the store, for ' + T.days + ' days of peace.' : yes ? r.n + ' of ' + r.hold + ' would have taken your terms, but the store had not enough left for them.' : r.n + ' of ' + r.hold + ' sends your rider back: half is not enough.', ok ? '#7ddc6f' : '#ff9a8a'); return; }   // (with friends in the town: whoever asked may not be the one in whose game the answer comes, so no card is put before them. What was said when it was asked for stands: asked alone, it is sealed or let go by hand, whoever has come in since; asked together, but alone by the time it comes, it is put to you by hand too. 87-morning.js: a night's count has it by its own name)
  if (yes) { hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' takes your terms: ' + hTermsWord(p) + ', and there are ' + T.days + ' days of peace between you. Seal it now, and the rider carries it home.', 'While it holds, their people will not touch yours, and yours must not touch theirs.'],
    [['SEAL IT: ' + hTermsWord(p), () => { hTermsPay(p); hTruce(r, T.days); hSay('Sealed: ' + T.days + ' days of peace with ' + r.n + ' of ' + r.hold + ', for ' + hTermsWord(p) + '.', '#7ddc6f'); }, !hTermsCan(p), 'not enough in the store'], ['LET IT LAPSE', () => { r.grudge += .5; hRelWhy(r, 'you let their terms lapse'); hSay('The rider goes home with nothing sealed. ' + r.n + ' will remember the asking.', '#ff9a8a'); }]], 1); hTermsCard(r, p); }
  else { const full = hTermsRefuse(r) ? hTermsCounter(r) : hTermsPrice(r); hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' sends your rider back: half is not enough. ' + (r.trait === 'bold' ? r.n + ' does not haggle.' : r.trait === 'cruel' ? 'They will have the full price, or your roofs.' : 'The full price would be taken: ' + hTermsWord(full) + '.')],
    [['SUE FOR PEACE: ' + hTermsWord(full), () => { hTermsPay(full); hTruce(r, T.days); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + T.days + ' days, at the full price.', '#7ddc6f'); }, !hTermsCan(full), 'not enough in the store'], ['NOT NOW', () => {}]], 1); hTermsCard(r, full); }
}

// ---------------- the riders, the rivals and their borders (brief 4.10) ----------------
const HENV = () => BALANCE_CONFIG.envoy;
// what the town remembers of its dealings with the others (saved with the war table's, 18-wartable.js hMissionSave).
// why: the reasons for each grudge [rival, day, words]; env: your envoys on the road to a rival {ri, left: ticks};
// debt: what is owed on terms {ri, k: 'part' or 'time', p: price, d: the day it is due}; worn: a place a party was thrown
// back from {site: [left in it, day]}; owed: the day a rider with peace was owed, by rival; sack: the day of their last
// sack of you; meek: the rivals whose last band you broke (the next rider they send ahead of a band asks for peace);
// tw: the last raid's twist (78-twists.js); held: your people carried off to their halls [rival, name, look]. 9.6
// (89-peace.js), by rival: pb, the beating the next peace is counted from; cut, their next band comes the smaller; yd,
// the day abed a hall was last offered for; eve, the truce already said to end at dawn; heart, a lord who has lost heart
function hTiesBlank() { return { why: [], env: [], debt: [], worn: {}, owed: {}, sack: {}, meek: [], tw: '', held: [], pb: {}, cut: {}, yd: {}, eve: {}, heart: {} }; }
function hTies() { const S = HS; if (!S.ties) S.ties = hTiesBlank(); return S.ties; }
function hTiesLoad(S, q) {
  const T = S.ties = hTiesBlank(); if (!q || typeof q !== 'object') return; const ok = v => isFinite(v) && v >= 0 && v < 6;
  if (Array.isArray(q.why)) for (const w of q.why.slice(-HENV().why)) if (Array.isArray(w) && ok(w[0]) && typeof w[2] === 'string') T.why.push([w[0] | 0, max(0, w[1] | 0), w[2].slice(0, 80)]);
  if (Array.isArray(q.env)) for (const e of q.env.slice(0, 3)) if (e && ok(e.ri)) T.env.push({ ri: e.ri | 0, left: clamp(e.left | 0, 1, 40000) });
  if (Array.isArray(q.debt)) for (const D of q.debt.slice(0, 6)) if (D && ok(D.ri) && (D.k === 'part' || D.k === 'time') && D.p && typeof D.p === 'object') T.debt.push({ ri: D.ri | 0, k: D.k, d: max(0, D.d | 0), p: { food: max(0, D.p.food | 0), wood: max(0, D.p.wood | 0), iron: max(0, D.p.iron | 0) } });
  if (q.worn && typeof q.worn === 'object') for (const k in q.worn) { const w = q.worn[k]; if (Array.isArray(w) && isFinite(k)) T.worn[k | 0] = [max(0, w[0] | 0), max(0, w[1] | 0)]; }
  for (const k of ['owed', 'sack', 'pb', 'cut', 'yd', 'eve', 'heart']) if (q[k] && typeof q[k] === 'object') for (const i in q[k]) if (ok(+i)) T[k][i | 0] = max(0, q[k][i] | 0);   // (9.6: an older save has none of pb, cut, yd, eve and heart: nothing owed, counted from nothing)
  if (Array.isArray(q.meek)) T.meek = q.meek.filter(ok).map(i => i | 0).slice(0, 6);
  if (['ram', 'grab', 'site', 'duel'].includes(q.tw)) T.tw = q.tw;
  if (Array.isArray(q.held)) for (const h of q.held.slice(0, 60)) if (Array.isArray(h) && ok(h[0]) && typeof h[1] === 'string') T.held.push([h[0] | 0, h[1].slice(0, 20), h[2] | 0]);
}
function hTiesSave() { const T = hTies(); return { why: T.why, env: T.env, debt: T.debt, worn: T.worn, owed: T.owed, sack: T.sack, meek: T.meek, tw: T.tw, held: T.held, pb: T.pb, cut: T.cut, yd: T.yd, eve: T.eve, heart: T.heart }; }
// a reason for a grudge, kept so that it can be said
function hRelWhy(rv, text) { const T = hTies(); T.why.push([HS.rivals.indexOf(rv), hTownDay(), text]); while (T.why.length > HENV().why) T.why.shift(); }
function hRelWhyOf(rv) { const i = HS.rivals.indexOf(rv), T = hTies(); for (let k = T.why.length - 1; k >= 0; k--) if (T.why[k][0] === i) return T.why[k][2]; return ''; }
// the House that rides with each rival: one each and never the same two, fixed for the world (23-realm.js HHOUSE)
function hRivalHouse(ri) { if (!(ri >= 0)) return -1; return hShuffle([0, 1, 2, 3], mulberry32((SEED ^ 0x484f5345) | 0))[ri % 4]; }
const hHouseRivals = h => HS.rivals.filter((r, i) => !r.out && hRivalHouse(i) === h);
// sworn to the House that rides with a rival, its peace costs the less: the House speaks for you
const hHouseK = r => { const R = HS.realm; return R && R.me && R.me.h >= 0 && R.me.h === hRivalHouse(HS.rivals.indexOf(r)) ? HENV().house : 1; };
// how a rival feels about you, in a word (R > HEARTHS: 24-realm-ui.js)
function hRivalMood(rv) { const d = hTownDay(); return rv.out ? ['yours', '#7ddc6f'] : rv.truce ? ['at peace', '#7ddc6f'] : rv.cowed > d ? ['cowed', '#7ddc6f'] : rv.grudge >= 2 ? ['angry', '#ff6b6b'] : rv.grudge > 0 ? ['sore', '#ff9a8a'] : ['watchful', '#b9bdd0']; }
// a rival in one line: where their hall lies (and whether it is on your war table yet), how strong, and why they feel as they do
// (a stronghold's name where a sentence begins takes a capital, cap1: two of the ten begin 'the', 'the Narrows' and 'the
// Black Mile': 7-raids.js HRH. In the middle of one, 'Ilse of the Narrows', it stays as it is. tests/hearth/strings.py reads
// the town's code for a bare one)
function hRivalLine(rv) {
  const S = HS, s = HC.sites && HC.sites[rv.site], d = hTownDay(); if (rv.out) return cap1(rv.hold) + ' is yours: its fire burns for Hearthhold.';
  const where = s ? cap1(rv.hold) + ' lies ' + hWay(s.x, s.y) + (hPlaceKnown(s) ? ' (war table)' : ' (not on your war table yet)') : cap1(rv.hold), why = hRelWhyOf(rv);
  const mood = rv.truce ? 'at peace with you until day ' + rv.truce : hRivalMood(rv)[0];
  return where + ': strength ' + r1(rv.str) + ', ' + mood + (why && !rv.truce && (rv.grudge > 0 || rv.cowed > d) ? ' because ' + why : rv.grudge > 0 && !rv.truce ? ' because you stand in their way' : '') + '.';
}
// how many a rival would come with at a grudge of g (the raid's own sum: 7-raids.js hRaidWant)
function hBandAt(rv, g) { return max(BALANCE_CONFIG.econ.raid.min, round(min(hRaidWant(rv, g, HS.army.length), hRaidMost(HS.army.length)) * hRaidSizeK())); }
const hTributePrice = (r, k) => { const E = HENV().tribute; k = k || 1; return { food: ceil((E.food[0] + E.food[1] * r.str) * k), wood: ceil((E.wood[0] + E.wood[1] * r.str) * k), iron: r.str >= 5 ? ceil(E.iron5 * k) : 0 }; };
// a raid the director sent is on the road: once, a little way into its march, whether a rider goes ahead of it. From a
// rival whose last band you broke, an offer of peace; else, now and then, a demand (never the town's first raid, never
// from the cowed or those at peace, at most once in so many days)
function hTributeTick() {
  const S = HS, R = S.raid, E = HENV().tribute; if (!R || R.ask || !R.free || R.st !== 'march' || R.t < E.after) return; R.ask = 1;
  const rv = S.rivals[R.ri], T = hTies(), d = hTownDay(), mi = T.meek.indexOf(R.ri); if (!rv || rv.truce) return;
  if (mi >= 0) { T.meek.splice(mi, 1); R.rider = 'meek'; return; }
  if (S.raids >= 1 && rv.str >= E.str && !(rv.cowed > d) && d >= (rv.asked || 0) && Math.random() < (E.p[rv.trait] || .4)) { R.rider = 'tribute'; rv.asked = d + E.gap; }
}
// each tick: an offer that no longer holds is taken back, a rider ahead of a band is decided, debts come due, and your
// envoys come home
function hRidersCheck() {
  const S = HS; if (!S) return; const A = TOWN.ask; if (A && A.ok && !A.ok()) { TOWN.ask = null; if (A.gone) hSay(A.gone, '#b9bdd0'); }
  hTributeTick(); const T = hTies(), d = hTownDay();
  if (HU.t % 60 === 0) for (const D of T.debt) { const r = S.rivals[D.ri]; if (r && !r.out && D.d <= d && !r.owe) r.owe = 'debt'; }
  for (let i = T.env.length - 1; i >= 0; i--) if (--T.env[i].left <= 0) hRivalEnvoyBack(T.env.splice(i, 1)[0]);
}
// each morning (7-raids.js hNewDay): what has run its course
function hRidersDay(d) {
  const S = HS, T = hTies(); for (const k in T.worn) if (d - T.worn[k][1] > 3) delete T.worn[k];
  S.rivals.forEach((r, i) => { if (r.owe === 'peace' && T.owed[i] !== undefined && d - T.owed[i] > HENV().peaceFor) { r.owe = null; delete T.owed[i]; } });   // (a peace offer not made in time is let go: the moment has passed)
}
// a rider owed after a raid comes only if what it carries still holds
function hOweOk(r, k) {
  const T = hTies(), ri = HS.rivals.indexOf(r), d = hTownDay();
  if (k === 'terms') return r.termsT > 0;
  if (k === 'debt') return T.debt.some(D => D.ri === ri && D.d <= d);
  if (k === 'yield') return hYieldOk(r);   // (9.6: their lord still abed, and the hall still yours for the taking: 89-peace.js)
  if (r.truce) return false;
  if (k === 'cowed') return r.cowed > d;
  if (k === 'peace') { const od = T.owed[ri]; return !(od !== undefined && (d - od > HENV().peaceFor || (T.sack[ri] | 0) >= od && T.sack[ri] !== undefined)); }
  return false;   // (a demand is made ahead of a band now, never from the queue: an old save's is let go)
}
const hRiderCol = r => HRCOL[r.col][0];
const hGiftWord = g => HRES.filter(k => g[k] > 0).map(k => hResN(g[k], k)).join(', ');
// a demand, ahead of their band: pay it, or one of the counter-offers when the store cannot meet it, or refuse.
// again: the price, come back after you asked for time (it is paid or refused, no more counter-offers)
function hRiderTribute(r, R, again) {
  const S = HS, E = HENV(), ri = S.rivals.indexOf(r), p = again || hTributePrice(r), word = hTermsWord(p), can = hTermsCan(p), d = hTownDay(), days = E.tribute.days;
  const say = { bold: r.n + ' does not ask twice: ' + word + ', or ' + r.n + ' comes for it in person.', wary: r.n + ' would sooner trade than bleed. Send ' + word + ', and ' + r.hold + ' keeps to its own road a while.', sly: r.n + ' says a gift now is cheaper than a wall later: ' + word + ' would be remembered kindly.', cruel: r.n + ' says your roofs burn as well as any: ' + word + ', and they stay roofs.' }[r.trait];
  const band = R ? ' Their band is on the road, ' + R.n0 + ' strong' + (R.seen ? ', at your gate in about ' + max(1, round(hRaidEta(R))) + ' s.' : ', and nobody of yours has seen it yet.') : again ? ' You asked for time, and it has run out.' : '';
  const more = max(1, hBandAt(r, r.grudge + 2) - hBandAt(r, r.grudge));
  const lines = [say + band, 'Pay, and ' + (R ? 'the band turns back, and ' : '') + 'there are ' + days + ' days of peace. Refuse: grudge +2, ' + (R ? 'this band comes on, ' : '') + 'and their next band is bigger, by about ' + more + '.', hRivalLine(r)];
  const peace = (t) => { hTruce(r, days); hSay(t + ' ' + days + ' days of peace with ' + r.hold + '.', '#7ddc6f'); };
  const opts = [['PAY: ' + word, () => { hTermsPay(p); peace('The rider leaves with ' + word + '.'); }, !can, 'not enough in the store', 'btn:PAY', () => hTermsCan(p)]];   // (the last: whether it can be paid, asked again while the card stands. 99-questions.js)
  if (!can && !again) {
    const P = E.part, now = { food: ceil(p.food * P.now), wood: ceil(p.wood * P.now), iron: ceil(p.iron * P.now) }, rest = { food: p.food - now.food, wood: p.wood - now.wood, iron: p.iron - now.iron }, iron = ceil((p.food + p.wood) / E.iron) + p.iron;
    lines.push('The store cannot meet it. Part now (' + hTermsWord(now) + ', the rest in ' + P.due + ' days), ' + iron + ' iron instead, or ask for time: a day, and the rider comes again asking a quarter more.');
    opts.push(['PART NOW: ' + hTermsWord(now), () => { hTermsPay(now); hTies().debt.push({ ri, k: 'part', p: rest, d: d + P.due }); peace('The rider leaves with ' + hTermsWord(now) + ', and your word for the rest by day ' + (d + P.due) + '.'); }, !hTermsCan(now), 'not enough in the store, even for part', 'btn:PART NOW', () => hTermsCan(now)]);
    opts.push(['IN IRON: ' + iron, () => { S.stock.iron = max(0, S.stock.iron - iron); peace('The rider leaves with ' + iron + ' iron.'); }, hStockN('iron') < iron, 'not enough iron', 'btn:PAY IN IRON', () => hStockN('iron') >= iron]);
    opts.push(['ASK FOR TIME', () => { hTruce(r, E.time.days); hTies().debt.push({ ri, k: 'time', p: hTributePrice(r, 1 + E.time.more), d: d + E.time.days }); hSay(r.n + ' gives you ' + E.time.days + (E.time.days === 1 ? ' day' : ' days') + (R ? ', and the band turns back' : '') + '. The rider will come again, asking more.', '#ffd35a'); }, 0, '', 'btn:ASK FOR TIME']);
  }
  opts.push(['REFUSE: GRUDGE +2', () => { r.grudge += 2; hRelWhy(r, 'you sent their rider home with nothing'); hSay('The rider goes back to ' + r.hold + ' with nothing. ' + r.n + ' will not forget it' + (R ? ', and the band comes on.' : '.'), '#ff9a8a'); }, 0, '', 'btn:REFUSE']);
  if (UI.open === 'wartable' || UI.open === 'realm') closeUI();
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), lines, opts, 1);
  if (R) { TOWN.ask.ok = () => HS.raid === R && R.st === 'march'; TOWN.ask.gone = 'Too late for their rider: ' + r.n + "'s band is at your gate."; }
}
// what is owed on terms comes due: the rest of a part payment, or the price after you asked for time
function hRiderDebt(r) {
  const S = HS, T = hTies(), ri = S.rivals.indexOf(r), i = T.debt.findIndex(D => D.ri === ri && D.d <= hTownDay()); if (i < 0) return; const D = T.debt.splice(i, 1)[0];
  if (D.k === 'time') return hRiderTribute(r, null, D.p);
  const word = hTermsWord(D.p);
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [r.n + ' sends for the rest of what you owe: ' + word + '.', 'Pay, and the peace holds. Refuse, and it is broken: grudge +3.', hRivalLine(r)],
    [['PAY THE REST: ' + word, () => { hTermsPay(D.p); hSay('The rest is paid. The peace with ' + r.hold + ' holds.', '#7ddc6f'); }, !hTermsCan(D.p), 'not enough in the store', 'btn:PAY', () => hTermsCan(D.p)],
     ['REFUSE: THE PEACE IS BROKEN', () => { if (r.truce) hTruceBreak(r); else r.grudge += 3; hRelWhy(r, 'you did not pay what you owed'); }, 0, '', 'btn:REFUSE']], 1);
}
// after a crushing defeat they pay YOU, and ask for peace
function hRiderCowed(r) {
  const E = HENV().cowed, g = { iron: E.iron[0] + round(E.iron[1] * r.str), food: E.food[0] + round(E.food[1] * r.str), wood: E.wood[0] + round(E.wood[1] * r.str) }, gw = hGiftWord(g);
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [r.n + ' has lost too many on your road to want more of it, and pays you to keep off theirs: ' + gw + ', and ' + E.days + ' days with no raids. ' + (r.trait === 'cruel' ? 'The rider does not meet your eye.' : 'The rider asks only that yours keep off their road as well.'), hRivalLine(r)],
    [['TAKE IT: ' + gw, () => { hTruce(r, E.days); for (const k in g) hAdd(k, g[k]); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + E.days + ' days. Their ' + gw + ' are in the store.', '#7ddc6f'); }, 0, '', 'btn:TAKE IT'],
     ['SEND IT BACK', () => { r.grudge += 1; hRelWhy(r, 'you sent their gift back'); hSay('The rider goes back to ' + r.hold + ' with the cart. ' + r.n + ' will not forget it.', '#ff9a8a'); }, 0, '', 'btn:SEND BACK']], 1);
}
// peace earned by beating them twice: owed after their raid, and let go once it no longer holds (hOweOk)
function hRiderPeace(r) {
  const E = HENV().peace, T = hTies(), ri = HS.rivals.indexOf(r); r.peace = 1; delete T.owed[ri]; T.meek = T.meek.filter(i => i !== ri);
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [r.n + ' has left enough people lying on your road, and offers peace: ' + E.days + ' days with no raids, and a cart of ' + E.iron + ' iron to seal it.', 'While it holds, their people will not touch yours, and yours must not touch theirs.', hRivalLine(r)],
    [['TAKE THE PEACE', () => { hTruce(r, E.days); hAdd('iron', E.iron); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + E.days + ' days. Their cart of iron is in the store.', '#7ddc6f'); }, 0, '', 'btn:TAKE THE PEACE'],
     ['SEND THE RIDER BACK', () => { r.grudge += 1; hRelWhy(r, 'you sent their rider of peace back'); hSay('The rider goes back to ' + r.hold + ' with nothing.', '#b9bdd0'); }, 0, '', 'btn:SEND BACK']], 1);
}
// ahead of the band of a rival whose last band you broke: they would sooner have peace (1.7, 4.10)
function hRiderMeek(r, R) {
  const E = HENV().peace; if (r.owe === 'peace') r.owe = null;
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), hRiderCol(r), [(R ? 'Their band is on the road again, ' + R.n0 + ' strong, but ' + r.n + ' sends a rider ahead of it. ' : '') + 'After the last beating at your gate, ' + r.n + ' would sooner have peace: ' + E.days + ' days of it, and a cart of ' + E.iron + ' iron to seal it' + (R ? ', and the band turns back.' : '.'), 'Send the rider back, and ' + (R ? 'the band comes on: ' : '') + 'grudge +1.', hRivalLine(r)],
    [['TAKE THE PEACE', () => { hTruce(r, E.days); hAdd('iron', E.iron); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + E.days + ' days' + (R ? ': the band turns back.' : '.'), '#7ddc6f'); }, 0, '', 'btn:TAKE THE PEACE'],
     ['SEND THE RIDER BACK', () => { r.grudge += 1; hRelWhy(r, 'you sent their rider of peace back'); hSay('The rider goes back with nothing' + (R ? ', and the band comes on.' : '.'), '#ff9a8a'); }, 0, '', 'btn:SEND BACK']], 1);
  if (R) { TOWN.ask.ok = () => HS.raid === R && R.st === 'march'; TOWN.ask.gone = 'Too late for their rider: ' + r.n + "'s band is at your gate."; }
}
// your people carried off to a rival's hall (78-twists.js hGrabGone, 7-raids.js hSackTake) come home with any peace made with
// them, and are free once that hall is yours (how: the end of the line that says so). One still on the way there turns round
function hHeldHome(r, how = ' with the peace') {
  const S = HS, T = hTies(), ri = S.rivals.indexOf(r), back = T.held.filter(h => h[0] === ri); if (!back.length) return; T.held = T.held.filter(h => h[0] !== ri);
  const s = HC.sites[r.site], sg = s && s.x < hMid() ? -1 : 1;
  for (const h of back) { const f = hFolkNew(h[1], h[2], null), g = HHEART.gone.find(o => o.away && o.away.k === 'leave' && o.n === h[1]); f.x = f.px = g ? g.x : hGateX(sg) + sg * 142; if (g) { f.y = f.py = g.y; HHEART.gone.splice(HHEART.gone.indexOf(g), 1); } f.st = 'come'; hGo(f, hMid() + sg * 30, HPLAN.fire + 6); S.folk.push(f); }
  hAssign(); hChron(back.map(h => h[1]).join(' and ') + (back.length > 1 ? ' come' : ' comes') + ' home from ' + r.hold + how + '.', '#7ddc6f'); G.dirty = true;   // (told in every game of the town, as it was when they were taken)
}
// an envoy of yours to a rival (R > HEARTHS): silver, a road there and back, and a card when they are home
function hRivalEnvoyWhy(ri) {
  const S = HS, r = S.rivals[ri], N = HENV().rival; if (!r || r.out) return 'their hall is yours'; if (hTies().env.some(e => e.ri === ri)) return 'your envoy is on the road';
  if (!S.realm || (S.realm.ag | 0) < N.cost) return 'it takes ' + N.cost + ' silver'; return '';
}
function hRivalEnvoy(ri) {
  const S = HS, r = S.rivals[ri], N = HENV().rival, s = HC.sites[r.site]; if (hRivalEnvoyWhy(ri) || !s) { sfx('deny'); return; }
  S.realm.ag -= N.cost; const left = round(hRoadT(hMid(), 184, s.x, s.y) * N.road); hTies().env.push({ ri, left });
  sfx('horn', 0); hSay('Your envoy rides for ' + r.hold + ', to speak with ' + r.n + '. Back in about ' + max(1, round(left / 60)) + ' s.', HR_TEAL); G.dirty = true;
}
function hRivalEnvoyBack(E) {
  const S = HS, r = S.rivals[E.ri], N = HENV().rival; if (!r || r.out) return; const s = HC.sites[r.site], changed = [], g0 = r.grudge;
  const said = { bold: r.n + ' heard you out standing, and said Hearthhold will be met on the road like anyone else, and no worse.', wary: r.n + ' asked a great many questions about your walls, and said a quiet road suits ' + r.hold + ' well enough.', sly: r.n + ' was all smiles, and said there is room in the country for two fires, for now.', cruel: r.n + ' laughed, and said your envoy may keep their tongue this time.' }[r.trait];
  if (r.grudge > 0) { r.grudge = max(0, r.grudge - N.ease); changed.push('their grudge eased, ' + r1(g0) + ' to ' + r1(r.grudge)); }
  if (s && !(S.seen[s.reg] && hPlaceKnown(s))) { S.seen[s.reg] = 1; hFogRegion(HC.regs[s.reg]); hCoMapped({ rg: [s.reg] }); changed.push(r.hold + ' is on your war table now'); }
  const h = hRivalHouse(E.ri); if (h >= 0) changed.push(HHOUSE[h].n.toLowerCase() + ' rides with them');
  changed.push(hRivalRest(r)[0]);
  hReport('YOUR ENVOY IS BACK FROM ' + r.hold.toUpperCase(), hRiderCol(r), [['They said: "' + said + '"', '#e9dcc0'], ['What changed: ' + changed.join('; ') + '.', '#7ddc6f'], [hRivalLine(r), '#b9bdd0']], 20);
  hLog('Your envoy is back from ' + r.hold + '. ' + said + ' ' + cap1(changed.join('; ')) + '.', HR_TEAL); hNews('Your envoy spoke with ' + r.n + ' of ' + r.hold + '.', HR_TEAL); sfx('horn', 0); G.dirty = true;
}
