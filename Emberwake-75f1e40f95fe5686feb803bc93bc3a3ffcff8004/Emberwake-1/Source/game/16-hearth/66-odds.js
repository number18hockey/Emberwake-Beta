// ============================================================================
//  THE ODDS (brief 1.5). A strength check wherever a fight can be started, from the numbers the fight itself uses: on
//  the war table (the word, and the chance in a hundred beside it, for the squads chosen and for the whole army), on
//  the board's tooltip, in the field as a tag over a hostile band near you and in the approach line of a stronghold, and
//  under the raid banner. With it: what taking a place gives and does not; a rival's strength in numbers you can use
//  (how many they come with, from the raid's own size formula); a scouting count that counts everything that will
//  fight; and the hall invitation only when the odds there are at least FAIR and the war table knows where it lies.
//  Thresholds and weights: BALANCE_CONFIG.siege.odds (00-balance/1-balance.js).
// ============================================================================
const HODDS = () => BALANCE_CONFIG.siege.odds;
const HODDS_COL = { GOOD: '#7ddc6f', FAIR: '#ffd35a', HARD: '#ff9a8a', HOPELESS: '#ff6b6b' };
const hOddsPct = p => round(clamp(p, 0, 1) * 100);
// the war table's six words, by the chance of winning (18-wartable.js reads them)
function hOddsWord(p) { const T = HODDS(); return p >= T.sure ? 'it should be yours' : p >= T.good ? 'the odds are good' : p >= T.even ? 'better than even' : p >= T.fair ? 'it could go either way' : p >= T.hard ? 'the odds are against you' : 'it would be folly'; }
// and the field's four
function hOddsTag(p) { const T = HODDS(); return p >= T.good ? 'GOOD' : p >= T.fair ? 'FAIR' : p >= T.hard ? 'HARD' : 'HOPELESS'; }
// the war table's line: theirs, yours, the word and the chance. [line, p]
function hTableOddsLine(foe, us) { const p = foe > 0 ? hOdds(us / foe) : 1; return ['theirs ' + r1(foe) + ', yours ' + r1(us) + ': ' + hOddsWord(p) + ' (' + hOddsPct(p) + '%)', p]; }

// ---------------- what a fighter is worth, from the numbers a blow is struck with ----------------
// one unit: what a blow of its does (its weapon's harm and its own, its skill) against what it takes to put it down (its
// health, its armour, its shield); the hurt it already carries counts against it, and a captain for a little more
function hUnitPow(u) {
  if (!u || u.prey) return 0; const K = HKIT[u.kit] || HKIT.fist, hp = u.maxhp || u.hp || 50, live = u.maxhp ? clamp(u.hp / u.maxhp, .05, 1) : 1, sk = u.skill === undefined ? .5 : u.skill;
  const harm = (K.dmg || 4) * (u.dm || 1) * (K.range ? 1.1 : 1) * (1 + .5 * (sk - .5)), tough = hp * (1 + (u.arm || 0) * 2) * (1 + (u.sh || 0) * .6);
  return Math.sqrt(max(1, harm * tough)) / HODDS().unit * (.5 + .5 * live) * (u.cap ? 1.15 : 1) / (u.capS ? HODDS().read : 1);   // (a stronghold's captain, whose great blows can be read: 3.5)
}
// one of theirs by class, as 7-raids.js hRaider and 17-sites.js make them (str: the rival's strength, or a camp's 1 + 1.3 lv)
function hClassPow(cls, str, tier) {
  const K = HRK[cls];
  if (!K) { const B = HBST[cls]; if (B) return hUnitPow({ kit: B.kit, hp: B.hp, maxhp: B.hp, dm: B.dm || 1, skill: .55 }); if (cls === 'husk') return hUnitPow({ kit: 'claw', hp: 42, maxhp: 42, dm: .82, skill: .36 }); if (cls === 'wight') return hUnitPow({ kit: 'maul', hp: 170, maxhp: 170, dm: 1, arm: .25, skill: .7, cap: 1 }); return HPOW[cls] || 1; }
  const E = BALANCE_CONFIG.econ.rival, hp = round(K.hp * (1 + E.hp * str));
  return hUnitPow({ kit: K.kit === 'club' && tier >= 2 ? 'axe' : K.kit, hp, maxhp: hp, dm: K.dm * (1 + E.dm * str), sh: K.sh || 0, arm: K.arm || 0, skill: K.cap ? .78 : min(.72, .36 + .05 * str), cap: K.cap || 0 });
}
// yours, at hand: you (worth a little more than your numbers, for the hand on the keys), every soldier and companion
// of yours within R of a point, and your towers when the fight is at home. { n, pow, you, towers }
function hForceAt(x, y, R, towers) {
  const c = HU.cmd, T = HODDS(), F = { n: 0, pow: 0, you: 0, towers: 0 };
  if (c && hAlive(c) && hypot(c.x - x, c.y - y) <= R) { F.you = hUnitPow(c) * T.you; F.pow += F.you; }
  for (const u of HU.list) { if (!hAlive(u) || u.team !== 0 || u === c || !(u.a || u.b || u.kin) || u.flee > 0 || u.wait) continue; if (hypot(u.x - x, u.y - y) > R) continue; F.n++; F.pow += hUnitPow(u); }
  if (towers) for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'tower' && L.lv > 0 && !L.fire) { F.pow += T.tower * L.lv; F.towers++; } }
  return F;
}
// theirs: a band of units, or a place as it is held now (what stands in it, and what waits in its tents)
function hBandPow(units) { let p = 0; for (const u of units) if (hAlive(u) && u.team !== 0 && !u.prey) p += hUnitPow(u); return p; }
function hSitePow(s) {
  const V = HSITE.live[s.id], rv = s.kind === 'hold' ? hRivalOf(s) : null, str = rv ? rv.str : 1 + s.lv * 1.3, tier = rv ? hTier(rv) : clamp(s.lv - 1, 0, 2); let p = 0;
  if (V && V.n0) { for (const u of V.units) if (!u.dead && !u.gone && !u.prey) p += hUnitPow(u); if (V.res && V.comp) for (const i of V.res) p += hClassPow(V.comp[i], str, tier); return p; }
  for (const k of hSiteHeld(s)) p += hClassPow(k, str, tier); return p;
}
// how many will fight there: everyone who stands in it, beasts too, and the reserve in the tents (the scouting count)
function hSiteCount(s) { const V = HSITE.live[s.id]; if (V && V.n0) { let n = V.res ? V.res.length : 0; for (const u of V.units) if (!u.dead && !u.gone && !u.prey) n++; return n; } return hSiteHeld(s).length; }
// the odds of a fight here and now: yours within R of a point against a weight of theirs. { us, foe, p, tag, n, you, towers }
function hFieldOdds(foePow, x, y, R, towers) { const F = hForceAt(x, y, R === undefined ? HODDS().near : R, towers), p = foePow > 0 ? hOdds(F.pow / foePow) : 1; return { us: F.pow, foe: foePow, p, tag: hOddsTag(p), n: F.n, you: F.you, towers: F.towers }; }

// ---------------- in the field ----------------
// the approach line's tail: who you bring, and how it would go (17-sites.js says the place; this says the fight)
function hApproachOdds(s) {
  const c = HU.cmd; if (!c || !hAlive(c)) return ''; const O = hFieldOdds(hSitePow(s), c.x, c.y, HODDS().near), K = s.kind !== 'grove' && hCastleOf(s), tents = K && s.kind === 'camp' && hCastleRes(K).length;
  return (O.n ? ' You bring ' + O.n : ' You come alone') + ': ' + O.tag + ' (' + hOddsPct(O.p) + '%).' + (tents && O.tag !== 'GOOD' ? ' Fire pots would burn the tents.' : '') + hCapWord(s);
}
// (3.5) its captain, you alone against them: when it would be folly, it is said what would make it a fight
function hCapOdds(s) { const V = HSITE.live[s.id], c = HU.cmd, cap = V && V.units && V.units.find(u => u.capS && hAlive(u)); if (!c || !cap) return null; return hOdds(hUnitPow(c) * HODDS().you / max(.01, hUnitPow(cap))); }
function hCapWord(s) { const p = hCapOdds(s); if (p === null || hOddsTag(p) !== 'HOPELESS') return ''; return ' Their captain alone would be too much for you: come back with ' + (HS.gear.w < 2 ? 'iron' : HS.gear.a < 2 ? 'mail' : 'soldiers') + '.'; }
// a band's name: how many, and who
function hBandWord(L) {
  const n = L.length, u = L[0]; if (!n) return '';
  let w = u.raid ? (u.rcls === 'torch' || L.some(o => o.rcls === 'torch') ? 'fire-raisers' : u.rcls === 'thief' ? 'thieves' : 'raiders')
    : u.rcls ? (u.site >= 0 && HC.sites[u.site] && HC.sites[u.site].kind === 'hold' ? 'soldiers' : L.every(o => o.rcls === 'archer' || o.rcls === 'spear') ? 'outlaw scouts' : 'outlaws')
    : u.pk === 'wolf' ? (n > 1 ? 'wolves' : 'wolf') : u.pk === 'dire' ? (n > 1 ? 'dire wolves' : 'dire wolf') : u.pk === 'husk' ? (n > 1 ? 'husks' : 'husk') : u.pk ? (n > 1 ? u.pk + 's' : u.pk) : u.boss ? (u.name || 'a boss') : (n > 1 ? 'foes' : 'foe');
  if (n === 1) w = { 'fire-raisers': 'fire-raiser', thieves: 'thief', raiders: 'raider', soldiers: 'soldier', 'outlaw scouts': 'outlaw scout', outlaws: 'outlaw' }[w] || w;   // ('1 OUTLAW', not '1 OUTLAWS')
  return (n > 1 && (u.pk === 'wolf' || u.pk === 'dire' || u.pk === 'gaunt') ? 'PACK OF ' : '') + n + ' ' + w.toUpperCase();   // ('PACK OF 3 WOLVES': 3.1)
}
// the tag's words for a band of theirs: '3 OUTLAW SCOUTS: HARD for you' (and whoever of yours stands with you)
function hBandTagText(L) { const u = HU.cmd; if (!u) return ''; const O = hFieldOdds(hBandPow(L), u.x, u.y, HODDS().near, false); return [hBandWord(L) + ': ' + O.tag + ' for you' + (O.n ? ' and ' + O.n : ''), HODDS_COL[O.tag], O]; }
// drawn over heads (14-view.js hOverDraw), after the trees and the night, so no tree top, tall grass or stone covers it: over every hostile band within tagR of you
function hOddsMarks(c, al) {
  const tw = hTwistTags(c);   // (4.9: a raid's twist, named over it: the ram, the snatchers, the champion, a holding being taken. 78-twists.js. The bands' tags stand clear of those words)
  const u = HU.cmd, T = HODDS(); if (!u || HWD.in || hMarkMode() === 'off') return; const done = new Set(), P = hKnowWho(), put = tw;   // (P: the foes wearing a plate: their band's tag goes up over it. 76-know.js. put: the tags drawn so far)
  const band = L => {
    let cx = 0, cy = 0, top = 1e9; for (const o of L) { cx += o.x; cy += o.y; top = min(top, o.y); } cx /= L.length; cy /= L.length;
    if (hypot(cx - u.x, cy - u.y) > T.tagR || !L.some(o => hFogSeen(o.x, o.y))) return;   // (drawn over the fog now: a band none of whom stands on ground yet seen keeps its words to itself)
    // over every head: drawn over the bodies now, it goes up above whoever stands just over the band (the warden in among
    // wolves, a soldier at the front), so it never lies across one of the fight
    const W = hBandTagText(L), hw = textW(W[0]) / 2 + 6; for (let k = 0; k < 3; k++) { let up = top; for (const o of HU.list) if (o.onScreen && !o.dead && !o.gone && !o.hid && abs(o.x - cx) < hw && o.y < up && o.y > top - 40) up = o.y; if (up === top) break; top = up; }
    // (and over the plate of any of the band who wears one, wherever that plate has gone: 76-know.js hKnowAt)
    let ty = top - 30; const kk = TOWN.z / VS.ui; for (const o of L) if (P.includes(o)) ty = min(ty, hKnowAt(o, kk, VS.uw, VS.uh)[1] / kk + TOWN.vt - 12);
    // (two bands side by side: the second tag stands over the first, not across it)
    const tx = round(cx), tw = textW(W[0]); ty = round(ty); for (let n = 0; n < 4; n++) { const o = put.find(r => abs(r[0] - tx) < (r[2] + tw) / 2 + 4 && abs(r[1] - ty) < 11); if (!o) break; ty = o[1] - 11; }
    // (and never across the banner: while one is up the tag goes under the band, as the prompt does, 14-view.js hPromptY; and
    // if it would lie across it there too, it waits till the banner has gone. 8-panels.js hBannerBox)
    const Bx = hBannerBox(VS.uw, VS.uh), over = y => !!Bx && Bx[4] > 0 && (y - 2 - TOWN.vt) * kk < Bx[3] + 2 && (y + 10 - TOWN.vt) * kk > Bx[1] - 2 && (tx + tw / 2 + 3 - TOWN.vl) * kk > Bx[0] && (tx - tw / 2 - 3 - TOWN.vl) * kk < Bx[2];
    if (over(ty)) { ty = round(max(...L.map(o => o.y)) + 12); if (over(ty)) return; }
    put.push([tx, ty, tw]);
    c.globalAlpha = .92; textC(c, W[0], tx, ty, W[1], 1, textS); c.globalAlpha = 1;
  };
  for (const q of HQ.list) { if (!q || q.team === 0 || !q.units) continue; const L = q.units.filter(o => hAlive(o) && !o.prey && !o.calm && o.team !== 0); if (!L.length) continue; L.forEach(o => done.add(o)); band(L); }
  // a band lying quiet (a den, a wallow) shows its tag too once you are near, before it has seen you; not one hidden in the trees (3.1)
  for (const q of HQ.list) { if (!q || q.team === 0 || !q.units) continue; const L = q.units.filter(o => hAlive(o) && !o.prey && o.calm && !o.lurk && o.team !== 0 && !done.has(o)); if (!L.length || hypot(q.cx - u.x, q.cy - u.y) > BALANCE_CONFIG.beasts.tag) continue; L.forEach(o => done.add(o)); band(L); }
  // the lone ones in no band (a boss, a husk out of its barrow)
  const lone = []; hNear(u.x, u.y, T.tagR, o => { if (hAlive(o) && o.team !== 0 && !o.prey && !o.calm && !done.has(o) && !o.sq && !o.duel) lone.push(o); });   /* (a champion who has called you out is named by 78-twists.js, with your chance alone) */ if (lone.length) band(lone);
}

// ---------------- raids ----------------
// the weight of a raid: its units once they stand, else its bands as planned
function hRaidPow(R) { const rv = HS.rivals[R.ri]; let foe = 0; if (R.units.some(hAlive)) return hBandPow(R.units); for (const g of R.groups) for (const cls of g.comp) foe += hClassPow(cls, rv.str, R.tier); return foe; }
// under the raid banner: how many against you and yours, the word, and what to do if it is bad
function hRaidOddsLine(R) {
  const O = hFieldOdds(hRaidPow(R), hMid(), HPLAN.walk, HODDS().home, true), bad = O.tag === 'HOPELESS' || O.tag === 'HARD';
  return R.n0 + ' against you and ' + O.n + (O.towers ? ' (and ' + O.towers + (O.towers > 1 ? ' towers)' : ' tower)') : '') + ': ' + O.tag + (bad ? '. hold ' + (hKeepOpen() ? hKeepNm() : 'the street') + ', or pay' : '');
}
// how many a rival comes with, from the raid's own size formula (7-raids.js hRaidPlan), with no grudge and with one: [lo, hi, a captain rides].
// (9.6: the smaller while their next band is thinned for a lord carried off: 89-peace.js hLordBandK)
function hRivalSize(rv) {
  const S = HS, E = BALANCE_CONFIG.econ.raid, k = hRaidSizeK() * hLordBandK(rv), one = g => max(E.min, round(clamp(round(E.base + rv.str * E.str + S.fire * E.fire + min(E.armyMost, S.army.length) * E.army + min(E.wonMost, S.won) * E.won + g * E.grudge), E.min, E.most) * k));
  const lo = one(0), hi = max(lo, one(max(2, rv.grudge))); return [lo, hi, hi >= 5 && hRaidCapOk(rv)];   // (a captain only once there is a wall, or from day 5: 7-raids.js)
}
const hRivalComes = rv => { const [lo, hi, cap] = hRivalSize(rv); return 'comes ' + (lo === hi ? lo : lo + '-' + hi) + ' strong' + (cap ? ', often with a captain' : ''); };
// the strength word, by how many they come with (7-raids.js hStrWord)
function hStrWordOf(rv) { const hi = hRivalSize(rv)[1]; return hi < 5 ? 'a few spears' : hi < 8 ? 'a warband' : hi < 12 ? 'a host' : 'an army'; }

// ---------------- the war table ----------------
// the odds for your whole army (every fit soldier and the pack) at a place, for the first thing that could be done there. [line, col, p] or null
function hArmyOddsLine(s) {
  const R = HC.regs[s.reg], kinds = hMissionKinds(s, R); if (!kinds.length || !hSiteHeld(s).length) return null; const k = kinds[0], W = hMissionWho(15), type = hSiteType(s, k), foe = hMissionFoe(k, s), us = hMissionPow(W[0], W[1], type);
  if (!(foe > 0)) return null; const p = hOdds(us / foe), tag = hOddsTag(p); return ['your whole army, to ' + HMIS[k].n.toLowerCase() + ' it: ' + tag + ' (' + hOddsPct(p) + '%)', HODDS_COL[tag], p];
}
// what taking a place gives, and what it does not (53-conquest.js: the land, the road, what it opens)
function hTakeWords(s) {
  const K = s.kind !== 'grove' && hCastleOf(s), R = HC.regs[s.reg], side = hSideOf(s), rk = K ? HCT_RANK[K.tier] : 0, F = BALANCE_CONFIG.conquest.flank, out = [];
  if (s.kind === 'hold') return 'taking it: no raid comes down the ' + hSideW(side) + ' road again, ' + R.name + ' is yours, and its carts come to you.';
  if (s.kind === 'den') return 'clearing it: the wild hunts here less, and a young one left in the den can be carried home.';
  if (s.kind === 'mine') return 'taking it: a cart of ore comes home from it each morning.';
  if (!K) return s.kind === 'barrow' ? 'clearing it: ember, and the dead lie still a while.' : 'clearing it: what they kept, and quiet ground for a while.';
  out.push('lights the ' + R.name + ' waystone'); if (rk >= 2) out.push("its smiths' craft: your forge works one metal past its own"); if (rk >= 3) out.push('what its warlock kept');
  return 'taking it: ' + out.join('; ') + '. It does ' + (rk >= F ? 'stop raids from the ' + hSideW(side) + ': a ' + K.tier + ' holds its road.' : 'NOT stop raids from the ' + hSideW(side) + ": only a warden's hall does" + (F >= 1 && F <= 4 ? ', or a ' + ['', 'stockade', 'fort', 'castle', 'fortress'][F] + ' of yours' : '') + '.');
}
// after a beaten raid: their hall can be answered only when the odds there are at least FAIR and the war table knows
// where it lies; else what it would take
function hHallWord(rv) {
  const S = HS, st = HC.sites[rv.site]; if (!st || rv.out) return ''; const seen = !!S.seen[st.reg];
  if (!seen) return ' Their hall lies somewhere ' + hWay(st.x, st.y) + ': scouts would put it on the map.';
  const W = hMissionWho(15), type = hSiteType(st, 'take'), foe = hMissionFoe('take', st), us = hMissionPow(W[0], W[1], type), p = foe > 0 ? hOdds(us / foe) : 1, T = HODDS();
  if (p >= T.fair) return ' Their hall could be answered now: the war table' + (mobileDevice ? '' : ' (' + hTableWay() + ')') + ' shows where it lies.';   // (6.8: M is the map, the table one tab over. 6.5: the letters from the key table)
  const n = hSiteHeld(st).length, heads = W[0].length + W[1].length, per = heads ? us / heads : 1.25, need = foe * Math.pow(T.fair / (1 - T.fair), 1 / 1.7), more = max(1, ceil((need - us) / max(.5, per)));
  return ' ' + cap1(rv.hold) + ' holds ' + n + ". You'd want about " + more + ' more under arms, or burn their stores first.';
}
