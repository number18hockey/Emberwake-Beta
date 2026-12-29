// ============================================================
//  THE HEARTH: who comes against it, and what stands in their way.
//  You are not the only warden in this country. Three others hold fires of their own, out in its far regions
//  (HS.rivals: a name, a hold, a temper, a strength that grows, and what they think of you). Each has people, a
//  hall and a road to your gate, and each does what its temper says:
//    probe     a handful, to see what you have: they leave when it costs
//    assault   shields, spears and bows behind a captain: break the captain and the rest lose heart
//    pincer    both roads, the second a little after the first
//    thieves   fast and quiet: into the store, out with what they can carry (cut them down and it is dropped)
//    fire      fire-raisers behind a screen: a building alight loses a level if nobody puts it out
//  A raid is a real march: it leaves their hold, comes down the roads, and can be met anywhere along the way.
//  A horn sounds when it is seen (a watchtower sees much further, and tells you who it is and how many).
//  A palisade with a gate on each road stops them where they must break it; towers shoot; your squads do the rest.
//  They also send riders: one asks tribute, one, after enough of their people lie on your road, asks peace.
//  A warden's own hold can be taken (17-sites.js): then their carts come to your store each morning.
// ============================================================
const HRN = ['Varga', 'Odran', 'Sek', 'Morwen', 'Hask', 'Ilse', 'Brand', 'Ketil', 'Runa', 'Thorne', 'Aske', 'Dagny'], HRH = ['Cinderfall', 'Greywater', 'the Black Mile', 'Ashford', 'Coldharbour', 'the Narrows', 'Hollow Cross', 'Saltmarsh', 'Kettle Rock', 'Dunmere'];
// (a rival's captain's name, the same for that rival every time. 3.5)
const HRCAPN = ['Asger', 'Hrolf', 'Brannoc', 'Ulla', 'Gorm', 'Sigrun', 'Tostig', 'Edda', 'Halvard', 'Wulf', 'Ragna', 'Orm'];
const HRT = { bold: { flee: .3, d: 'comes straight on, and does not run early' }, wary: { flee: .62, d: 'tests you first, and leaves when it costs' }, sly: { flee: .45, d: 'shows you one hand and strikes with the other' }, cruel: { flee: .22, d: 'comes with fire, for the houses' } };
const HRCOL = [['#b0442c', '#5c2c24'], ['#8a6aa0', '#3c2f4a'], ['#7a8a3a', '#3e4620'], ['#b89a4a', '#5e5230']];   // (no rival in the warden's teal: the third wears olive. 3.8)
// those who come: what they carry (by how well armed their warden is: tier 0 to 3), and what they are as fighters
const HRK = {
  shield: { kit: 'sword', lk: 'sword', wid: ['copper_shortsword', 'bronze_sword', 'iron_sword', 'steel_sword'], off: 1, sh: .55, hp: 80, dm: .8, arm: .1, spd: 1.16, look: 0 },
  brute: { kit: 'club', lk: 'sword', wid: ['wood_club', 'bronze_mace', 'iron_battleaxe', 'steel_greataxe'], hp: 74, dm: .9, arm: .06, spd: 1.14, look: 1 },
  spear: { kit: 'spear', lk: 'spear', wid: ['flint_spear', 'bronze_spear', 'iron_spear', 'steel_spear'], hp: 62, dm: .8, arm: .06, spd: 1.16, look: 0 },
  archer: { kit: 'bow', lk: 'bow', wid: ['wood_shortbow', 'wood_shortbow', 'bone_recurve', 'glass_longbow'], hp: 44, dm: .8, spd: 1.22, look: 2 },
  torch: { kit: 'torch', lk: 'sword', wid: ['torch', 'torch', 'torch', 'torch'], hp: 48, dm: .8, spd: 1.3, look: 2, torch: 30, light: 1 },
  thief: { kit: 'knife', lk: 'sword', wid: ['flint_daggers', 'iron_daggers', 'iron_daggers', 'steel_daggers'], hp: 42, dm: .9, spd: 1.58, look: 2, light: 1, sneak: 1 },
  captain: { kit: 'axe', lk: 'axe', wid: ['bronze_battleaxe', 'iron_battleaxe', 'steel_greataxe', 'steel_greataxe'], hp: 190, dm: 1.1, arm: .2, spd: 1.12, look: 3, cap: 1, mass: 1.5, k: 1.12 }
};
const HRAID_N = { probe: 'A PROBE', assault: 'AN ASSAULT', pincer: 'BOTH ROADS AT ONCE', thieves: 'THIEVES', fire: 'FIRE-RAISERS' };
// fire: the town level it needs (II, if it does not say). bow: a bowman on the gatehouse's tower (hTowerTick)
const HGATE = [null, { n: 'PALISADE AND GATE', c: [40], hp: 900 }, { n: 'STONE WALL AND GATE', c: [30, 120, 15], hp: 2600 },
  { n: 'GATEHOUSE AND BATTLEMENTS', c: hC({ planks: 40, blocks: 120, steel: 15 }), hp: 5200, fire: 5, bow: { range: 190, dmg: 12 } }];
// the furthest north and the furthest south the walls stand; w and e: how much further out than the land's own edge the west
// and the east side stand, past a building there; line: all of it, run by run (47-land.js hWallFix works them all out);
// posts: the posterns' blocks (8.7)
const HWALL = { n: 100, s: 270, w: 0, e: 0, line: null, posts: [] };
const hSideW = s => s < 0 ? 'west' : 'east';
let HRSK = 40;

// ---------------- kept with the town ----------------
function hRaidBlank() { return { rivals: [], raid: null, nextRaid: 0, gate: { w: { lv: 0, hp: 0 }, e: { lv: 0, hp: 0 } }, raids: 0, won: 0, dayN: 0 }; }
function hRaidLoad(S, d) {
  if (!S || !d) return;
  if (Array.isArray(d.rivals)) for (const q of d.rivals.slice(0, 6)) { if (!q || typeof q.n !== 'string' || !HRT[q.trait]) continue; const has = isFinite(q.site); S.rivals.push({ n: q.n.slice(0, 12), hold: String(q.hold || 'the road').slice(0, 20), trait: q.trait, str: clamp(num(q.str, 1), 1, 12), col: clamp(q.col | 0, 0, 2), beat: max(0, q.beat | 0), site: has ? q.site | 0 : -1, out: has && q.out ? 1 : 0, cd: max(0, q.cd | 0), grudge: max(0, num(q.grudge, 0)), truce: has ? max(0, num(q.truce, 0)) : 0, asked: max(0, num(q.asked, 0)), peace: q.peace ? 1 : 0, owe: typeof q.owe === 'string' ? q.owe : null, cowed: max(0, q.cowed | 0), down: max(0, q.down | 0), capN: HRCAPN.includes(q.capN) ? q.capN : '', capScar: max(0, q.capScar | 0), capDown: max(0, q.capDown | 0), capBack: q.capBack ? 1 : 0, scar: max(0, q.scar | 0), lordBack: q.lordBack ? 1 : 0, fade: max(0, num(q.fade, 0)), termsT: q.termsT > 0 ? HU.t + min(q.termsT | 0, round(HTERMS().answer * HDAY)) : 0, termsP: q.termsP && typeof q.termsP === 'object' ? q.termsP : null }); }   // (1.7, 1.10: the director's fields)
  S.doused = max(0, d.doused | 0); S.rebuild = null; if (d.rebuild && typeof d.rebuild.want === 'object') { const w = {}; for (const r of HRES) { const n = d.rebuild.want[r] | 0; if (n > 0) w[r] = n; } S.rebuild = { want: w, day: max(1, d.rebuild.day | 0) }; }   // (4.12: the fire stays out, and the way back stays asked, across a reload)
  S.rest = max(0, d.rest | 0); S.sacks = max(0, d.sacks | 0); S.lastRi = isFinite(d.lastRi) ? d.lastRi | 0 : -1; S.lastN = max(0, d.lastN | 0); S.nightN = max(0, d.nightN | 0); S.lit = d.lit || d.raids > 0 ? 1 : 0;
  for (const s of ['w', 'e']) { const g = d.gate && d.gate[s]; if (g) { const lv = clamp(g.lv | 0, 0, HGATE.length - 1); S.gate[s] = { lv, hp: lv ? clamp(num(g.hp, 0), 0, HGATE[lv].hp) : 0, down: lv && (!(g.hp > 0) || (g.dn && g.hp <= HGATE[lv].hp * .25)) ? 1 : 0, mw: g.mw | 0, up: (g.up | 0) === lv + 1 && HGATE[lv + 1] ? lv + 1 : 0, b: (g.up | 0) === lv + 1 ? clamp(num(g.b, 0), 0, 1) : 0 }; } }   // (dn, mw: still down while it is mended, the wood it has taken. up, b: the next going up, and how far (8.7). Older saves have none of them)
  S.raids = max(0, d.raids | 0); S.won = max(0, d.won | 0); S.dayN = max(0, d.dayN | 0);
  S.nextRaid = max(0, d.nextRaid | 0); if (d.raidOn) S.nextRaid = 900;   // (left in the middle of one: they come again soon)
  for (const k in S.lots) { const q = d.lots && d.lots[k]; if (q && q.fire) { S.lots[k].fire = 1; S.lots[k].bucket = q.bucket ? 1 : 0; } }
}
function hRaidSave() { const S = HS; return { rivals: S.rivals.map(r => ({ n: r.n, hold: r.hold, trait: r.trait, str: r1(r.str), col: r.col, beat: r.beat, site: r.site, out: r.out, cd: r.cd | 0, grudge: r1(r.grudge), truce: r.truce, asked: r.asked, peace: r.peace, owe: r.owe || 0, cowed: r.cowed | 0, down: r.down | 0, capN: r.capN || '', capScar: r.capScar | 0, capDown: r.capDown | 0, capBack: r.capBack | 0, scar: r.scar | 0, lordBack: r.lordBack | 0, fade: r1(r.fade || 0), termsT: r.termsT > 0 ? max(1, r.termsT - HU.t) : 0, termsP: r.termsP || 0 })), doused: S.doused | 0, rebuild: S.rebuild ? { want: S.rebuild.want, day: S.rebuild.day } : 0, rest: S.rest | 0, sacks: S.sacks | 0, lastRi: S.lastRi === undefined ? -1 : S.lastRi, lastN: S.lastN | 0, nightN: S.nightN | 0, lit: S.lit | 0, gate: { w: hGateSave(S.gate.w), e: hGateSave(S.gate.e) }, raids: S.raids, won: S.won, dayN: S.dayN, nextRaid: S.nextRaid | 0, raidOn: S.raid ? 1 : 0 }; }
// the world has opened and its country is made: the other wardens are whoever holds its three halls
function hRaidBegin() {
  const S = HS, holds = HC.sites.filter(s => s.kind === 'hold'), old = S.rivals, R = mulberry32((SEED ^ 0x52495641) | 0), names = hShuffle(HRN.slice(), R), places = hShuffle(HRH.slice(), R), traits = hShuffle(Object.keys(HRT), R);
  S.rivals = holds.map((s, i) => { const o = old[i], keep = !!o && o.site === s.id; return { n: keep ? o.n : names[i], hold: keep ? o.hold : places[i], trait: keep ? o.trait : traits[i], str: o ? o.str : 1 + i * .5 + (HC.regs[s.reg].ring >= 2 ? .5 + (HC.regs[s.reg].ring - 2) * .5 : 0), col: i, beat: o ? o.beat : 0, site: s.id, out: keep ? o.out : 0, cd: keep ? o.cd : 0, grudge: keep ? o.grudge : 0, truce: keep ? o.truce : 0, asked: keep ? o.asked : 0, peace: keep ? o.peace : 0, owe: keep ? o.owe : null, cowed: keep ? o.cowed : 0, down: keep ? o.down : 0, capN: keep ? o.capN || '' : '', capScar: keep ? o.capScar | 0 : 0, capDown: keep ? o.capDown | 0 : 0, capBack: keep ? o.capBack | 0 : 0, scar: keep ? o.scar | 0 : 0, lordBack: keep ? o.lordBack | 0 : 0, fade: keep ? o.fade : 0, termsT: keep ? o.termsT : 0, termsP: keep ? o.termsP : null }; });
  HU.truce = {}; S.rivals.forEach((r, i) => { if (r.truce) HU.truce[3 + i] = 1; }); S.raid = null; TOWN.ask = null;
}
const hRivalOf = site => HS.rivals.find(r => r.site === site.id) || null;
const hStrWord = r => hStrWordOf(r);   // (1.5: by how many they come with, from the raid's own size formula: 66-odds.js)
const hTier = r => clamp(floor((r.str - 1) / 3), 0, 3);

// ---------------- one of theirs ----------------
// cls: a key of HRK. team: whose. col: which colours (HRCOL). str: how strong their warden is. o: anything else the unit is to have
function hRaider(cls, x, y, team, col, str, tier, o) {
  const K = HRK[cls], kit = K.kit === 'club' && tier >= 2 ? 'axe' : K.kit, hp = round(K.hp * (1 + BALANCE_CONFIG.econ.rival.hp * str));
  if (hFree(x, y, 4, team)) { for (let k = 1; k < 9; k++) { const a = k * 2.4, X = x + cos(a) * k * 7, Y = y + sin(a) * k * 7; if (!hFree(X, Y, 4, team)) { x = X; y = Y; break; } } }
  return hUnit(Object.assign({ team, x, y, man: 1, kit, hp, maxhp: hp, spd: K.spd, dm: K.dm * (1 + BALANCE_CONFIG.econ.rival.dm * str), sh: K.sh || 0, arm: K.arm || 0, light: K.light || 0, sneak: K.sneak || 0, fastK: K.light ? 1 : 0, mass: K.mass || 1, skill: K.cap ? .78 : min(.72, .36 + .05 * str), nerve: K.cap ? 96 : 50 + 2 * str, cap: K.cap || 0, torch: K.torch || 0, rcls: cls,
    look: hLookMan(SK[HRSK + col * 4 + K.look] || SK[28], hItem(K.wid[tier]) || hItem(K.wid[0]), K.off ? IT.shield : null, { kit: kit === 'axe' ? 'axe' : K.lk, k: K.k || 1 }) }, o));
}

// ---------------- walls and gates ----------------
const hGateOf = side => HS.gate[side < 0 ? 'w' : 'e'], hGateX = side => hMid() + side * (hTownHalf() + 8 + (side < 0 ? HWALL.w : HWALL.e));
// the box all of the walls stand in, or would: [west, north, east, south]. (Their line has steps in it: hInRing, 47-land.js,
// says whether a point is inside it.) And whether a point lies between the west side
// and the east (m: so much further out than they stand; less than nothing, so much further in)
const hWallQ = () => [hGateX(-1), HWALL.n, hGateX(1), HWALL.s], hWallIn = (x, m = 0) => x > hGateX(-1) - m && x < hGateX(1) + m;
const hGateUp = side => { const g = hGateOf(side); return g.lv > 0 && !g.down; };
// where they make for, in words: the gate across that road, or the side of the town where there is none yet
const hGateName = (side, two) => two ? (hGateOf(-1).lv && hGateOf(1).lv ? 'both gates' : 'both sides of the town') : 'the ' + hSideW(side) + (hGateOf(side).lv ? ' gate' : ' side of the town');
const hGateAt = side => (hGateOf(side).lv ? 'before ' : 'on ') + hGateName(side);
const hWallLv = () => max(HS.gate.w.lv, HS.gate.e.lv);
const hFitN = () => HS.army.filter(a => hFit(a)).length;   // (4.3: soldiers who could stand in a fight now: not abed, not down, not in training. 6-army.js)
// ---------------- a rival's captain (3.5) ----------------
// the captain rides only once the town has a wall, or from siege.captain.raid.day on; never while the rival and the captain are both laid up
const hRaidCapOk = rv => (hWallLv() > 0 || hTownDay() >= BALANCE_CONFIG.siege.captain.raid.day) && (hLordUp(rv) || !(rv.capDown > hTownDay()));
// the captain's name: one of HRCAPN, the same for that rival every time (a rival kept from before this was asked gets one now)
function hCapName(rv) { if (!rv.capN) { const i = HS.rivals.indexOf(rv); let k = 0; for (const ch of rv.n) k = (k * 31 + ch.charCodeAt(0)) | 0; rv.capN = HRCAPN[(abs(k) + max(0, i) * 5) % HRCAPN.length]; } return rv.capN; }
// who leads: the rival, or, while they are laid up, their captain by name
const hRaidCapWho = rv => hLordUp(rv) ? rv.n : hCapName(rv) + ', ' + rv.n + "'s captain";
// (6.5) who is on the road: the rival, or while they are carried home and abed (63-director.js hLordDown), their men
const hRaidWho = rv => hLordUp(rv) ? rv.n + ' of ' + rv.hold : rv.n + "'s men from " + rv.hold;
// (6.11) a raid's line on the news board: who, how many and when (the hour the horn blew), so two raids of one day never
// read as one told twice. end: how it ended (won, sacked, paid, called, or gone), none while they are still on the road
const HRAID_WHEN = { DAWN: 'at dawn', MORNING: 'in the morning', MIDDAY: 'at midday', AFTERNOON: 'in the afternoon', DUSK: 'at dusk', NIGHT: 'by night' };
function hRaidNews(R, rv, end, carts) {
  const when = R.when || (R.when = R.night ? 'by night' : HRAID_WHEN[hHourWord()] || 'by day'), one = hLordUp(rv), who = hRaidWho(rv), n = ' (' + R.n0 + ' strong, ' + when + ')';
  if (!end) return hWatchLv() > 0 ? who + ' came down ' + R.road + ' against your gate' + n + '.' : 'Raiders came down ' + R.road + ' against your gate ' + when + '.';
  if (end === 'called') return who + ' turned for home on the road: the peace held.';
  if (end === 'won') return who + ' came against your gate' + n + ', and ' + (one ? 'was' : 'were') + ' beaten back.';
  if (end === 'sacked') return 'Hearthhold was sacked by ' + who + n + '.';
  if (end === 'paid') return 'Hearthhold paid ' + who + n + ' to go home.';
  return who + ' came to your gate' + n + ', and went home ' + (carts ? 'with carts.' : 'again.');
}
// the one who leads is a boss: a bar of their own when near (28-witch.js hBossLook). Left for dead before, they come again
// scarred, the tougher for it, and it is said once
function hRaidCapUp(rv, u, R) {
  const C = BALANCE_CONFIG.siege.captain.raid, lord = hLordUp(rv), scars = min(C.scarMost, lord ? rv.scar | 0 : rv.capScar | 0); u.boss = 1;
  if (lord) u.lordU = 1; else u.capR = 1; R.capN = lord ? rv.n : hCapName(rv);
  if (scars > 0) { u.maxhp = u.hp = round(u.maxhp * (1 + C.scar * scars)); u.scar = scars; }
  if (lord ? rv.lordBack : rv.capBack) { if (lord) rv.lordBack = 0; else rv.capBack = 0; hSay((lord ? rv.n : hCapName(rv)) + ', whom you left for dead, comes again' + (scars ? ', scarred, and the harder for it.' : '.'), '#ff9a8a'); hPopAt(u.x, u.y - 30, 'COMES AGAIN', '#ff9a8a', { big: 1 }); }
}
// a rival's captain left for dead (the rival themselves is 63-director.js hLordDown): carried home, and the men come alone a while
function hRaidCapDown(rv) { const C = BALANCE_CONFIG.siege.captain.raid, d = hTownDay(); rv.capScar = (rv.capScar | 0) + 1; rv.capDown = d + C.down; rv.capBack = 1; hSay(hCapName(rv) + ' is dragged off the field alive. ' + rv.n + ' sends the men alone for ' + C.down + ' days.', '#ffd35a'); }
function hGateWhy(side) { const g = hGateOf(side), N = HGATE[g.lv + 1]; if (!N) return 'as strong as it gets'; if (g.up) return 'going up: ' + floor(g.b * 100) + '%'; if (!hWallLv() && !hCraftKnown('gate')) return hCraftWhy('gate');   /* (U.1: the first palisade wants its plan: 98-craft.js) */ if (HS.fire < (N.fire || 2)) return hNeedFire(N.fire || 2); if (hRaidOn()) return 'not while they are at it'; return hLackSay(N.c); }   // (8.3: with numbers)
// at once, paid for: a town set up so (old saves, the tests). A player's gate is laid out and built by hand (hGateLay)
function hGateRaise(side) {
  if (hGateWhy(side)) { sfx('deny'); return false; } const g = hGateOf(side); hPay(HGATE[g.lv + 1].c, 'the ' + hSideW(side) + ' gate'); g.up = g.lv + 1; hGateDone(side); return true;
}
// (8.7) a gate laid out: paid for now, and built at the road's lamp by whoever has no trade and by the warden (E held at
// it): 91-builders.js hGateRaiseTick. The walls and the doors come when it stands
function hGateLay(side) {
  if (hGateWhy(side)) { sfx('deny'); return false; } const g = hGateOf(side); g.up = g.lv + 1; g.b = 0; hPay(HGATE[g.up].c, 'the ' + hSideW(side) + ' gate'); sfx('place', 0); hDirty(); return true;
}
// it stands, whole (the road still open is said by its goal and a line under it: 93-goals.js, hRoadOpenLine)
function hGateDone(side) {
  const g = hGateOf(side), first = !hWallLv(); g.lv = g.up || g.lv + 1; g.up = 0; g.b = 0; g.hp = HGATE[g.lv].hp; g.down = 0;
  hSay(first ? 'A palisade goes up round the town, with a gate on the ' + hSideW(side) + ' road.' : g.lv > 2 ? 'A gatehouse stands over the ' + hSideW(side) + ' road: two towers and a portcullis, and battlements along the walls.' : 'The ' + hSideW(side) + ' gate stands: ' + (g.lv > 1 ? 'stone' : 'timber') + '.', '#ffd35a'); sfx('craft', 0); hDirty(); TOWN.bkey = '';
}
// what hacks at a gate, and how much of the blow it feels: axes and clubs break one, fire eats timber, and swords do next to nothing
function hGateBlockHurt(b, dmg, u) { const K = u ? u.kit : 'fist', lv = hGateOf(b.side).lv; hGateHurt(b.side, dmg * (K === 'axe' || K === 'maul' ? .7 : K === 'club' || K === 'gore' ? .45 : K === 'torch' ? (lv > 1 ? .15 : 1.5) : .2), u); }
function hGateHurt(side, d, u) {
  const g = hGateOf(side), S = HS; if (!g.lv || g.down) return; g.hp -= d / hTreeGateK(); g.flash = 5; g.hitT = HU.t;
  if (u && u.team !== 0 && !S.told.gate && HKIT[u.kit].heavy) { S.told.gate = 1; hNarrate('Swords do little to a gate. It is their axes that break one: mark the one who carries it (' + (mobileDevice ? "touch a squad's row" : 'hold ' + hKeyLetter('orders')) + ', STRIKE THAT ONE) and the gate stands longer.', () => !!HS.raid && !g.down); }   /* (6.15: only while they are still at a gate that stands) */
  if (g.hp <= 0) { g.hp = 0; g.down = 1; const b = HC.gates[side < 0 ? 1 : 2]; if (b) b.open = true; hRaidNote('gate', hSideW(side)); hSay('The ' + hSideW(side) + ' gate is down!', '#ff6b6b', { imp: 1 }); sfx('brk', 0); G.shake = max(G.shake, 4); hFx('burst', hGateX(side), 184, { life: 22 }); G.dirty = true; }
}
// with nobody at it for a while (BALANCE_CONFIG.gate.quiet), a gate is mended out of the wood store, by day, and by night
// while no foe is near it; it shuts again once a quarter of it stands (whoever is free mends it as fast again by day,
// 42-townlife.js, and the warden with E at any hour: 91-builders.js)
function hGateTick() {
  const S = HS, raid = hRaidOn(); for (const b of HWALL.posts) b.shut = raid ? 1 : 0; hWallBump();   // (8.7: the posterns shut while a raid is on)
  if (HU.t % 12 || raid) return;
  for (const s of ['w', 'e']) { const g = S.gate[s]; if (!g.lv || g.hp >= HGATE[g.lv].hp || HU.t - (g.hitT | 0) < BALANCE_CONFIG.gate.quiet || (G.dn < .3 && !hGateNightOk(s === 'w' ? -1 : 1))) continue; hGateMendStep(s); }
}
// how a gate is kept (dn: down still, being mended; mw: the wood its mending has taken so far)
const hGateSave = g => Object.assign({ lv: g.lv, hp: round(g.hp) }, g.down && g.hp > 0 ? { dn: 1 } : {}, g.mw ? { mw: g.mw } : {}, g.up ? { up: g.up, b: round(g.b * 1000) / 1000 } : {});
// a gate mended by one: a piece of wood from the store for every twenty; hung again once a quarter of it stands. The news
// says the wood it took (mw), when it is hung again and when it is whole
function hGateMendStep(s) {
  const S = HS, g = S.gate[s], M = HGATE[g.lv] && HGATE[g.lv].hp, nm = s === 'w' ? 'west' : 'east'; if (!g.lv || g.hp >= M) return false;
  if (g.hp % 20 < 1) { if (S.stock.wood < 1 + hKeep('wood')) return false; S.stock.wood--; g.mw = (g.mw | 0) + 1; hGateWoodNote(); }   // (never the fire's own wood: 21-economy.js hKeep, 5.16)
  g.hp = min(M, g.hp + 1); const w = g.mw | 0;
  if (g.down && g.hp > M * .25) { g.down = 0; const b = HC.gates[s === 'w' ? 1 : 2]; if (b) b.open = false; hSay('The ' + nm + ' gate is hung again (' + w + ' wood so far).', '#7ddc6f'); }
  if (g.hp >= M) { if (w) hSay('The ' + nm + ' gate is whole again: its mending took ' + w + ' wood.', '#7ddc6f'); g.mw = 0; }
  return true;
}
// what cannot be walked through (10-country.js asks): the ring, and a gate across each road that has one
function hWallBlocks() {
  hWallFix(); HWALL.posts = []; const lv = hWallLv(); if (!lv) return; const L = hWallLine(), hw = BALANCE_CONFIG.gate.postern.w / 2, shut = hRaidOn() ? 1 : 0;   // (the line first: a building may stand across it that did not before)
  // (8.7) the north and the south runs, broken by their posterns: small doors your own go through, shut while a raid is
  // on. Nobody else's, and nobody's way is looked for through one (its ground stays solid): the folk go by the gates
  for (const r of L.h) {
    const y = r.y; let x0 = r.x0 - 3; for (const px of hPosterns(r)) { hBlock(x0, y - 2, px - hw, y + 2, { thin: 1, wall: 1, pal: 1 }); HWALL.posts.push(hBlock(px - hw, y - 2, px + hw, y + 2, { thin: 1, wall: 1, pal: 1, post: 1, own: 0, shut, px })); x0 = px + hw; }
    hBlock(x0, y - 2, r.x1 + 3, y + 2, { thin: 1, wall: 1, pal: 1 });
  }
  for (const v of L.v) hBlock(v.x - 3, v.y0 - 2, v.x + 3, v.y1 + 2, { thin: 1, wall: 1, pal: 1 });   // (where the land steps: 47-land.js)
  for (const sg of [-1, 1]) {
    const v = L.g[sg < 0 ? 0 : 1], x = v.x, g = hGateOf(sg); hBlock(x - 3, v.y0 - 2, x + 3, 167.5, { thin: 1, wall: 1, pal: 1 }); hBlock(x - 3, 200.5, x + 3, v.y1 + 2, { thin: 1, wall: 1, pal: 1 });
    if (g.lv > 0) hBlock(x - 3, 168, x + 3, 199.5, { g: sg < 0 ? 1 : 2, own: 0, open: !!g.down, side: sg, hurt: hGateBlockHurt });
  }
}
// (8.7) where the posterns of a run of the wall stand (r: { x0, x1, y }, 47-land.js hWallLine): one wherever a road or a
// trail of the country meets it; then one over the fire's road, and every gate.postern.every along from there, where there
// is none near already. Each is moved a square or two where the ground on either side of it is no good underfoot or a
// building stands at it (or left out)
function hPosterns(r) {
  const P = BALANCE_CONFIG.gate.postern, mid = hMid(), y = r.y, a = r.x0 + P.in, b = r.x1 - P.in, C = HC, out = [], wet = hWallWet(r), ok = (x, yy) => hInCountry(x, yy, 6) && !!HK_COST[HC.k[hTileOf(x, yy)]] && !HC.blocks.some(b => !b.wall && x + 8 > b.x0 && x - 8 < b.x1 && yy + 8 > b.y0 && yy - 8 < b.y1);
  const put = at => { for (const d of [0, 24, -24, 48, -48]) { const x = at + d; if (x >= a && x <= b && !wet.some(w => x > w[0] - 10 && x < w[1] + 10) && !out.some(q => abs(q - x) < P.apart) && ok(x, y - 14) && ok(x, y + 14)) { out.push(x); break; } } };
  for (let x = a, from = null; x <= b + 4; x += 4) { const lx = x - C.x0, ly = y - C.y0, way = x <= b && (hMapAt(C.rd, lx, ly) < 128 || !!C.tr0 && hMapAt(C.tr0, lx, ly) < 128); if (way) { if (from === null) from = x; } else if (from !== null) { put(round((from + x - 4) / 2)); from = null; } }
  for (let k = ceil((a - mid) / P.every); k * P.every <= b - mid; k++) put(mid + k * P.every); return out.sort((p, q) => p - q);
}
// (8.7) walking into the palisade: after gate.bump ticks of it, once a bump, the way through is said by the warden ('the
// gate is that way' and an arrow, or a postern), short-lived, as 'not now: foes near' is (83-holds.js): faint, over their
// head, as every press that comes to nothing is answered (97-worn.js hWhyShow). Said again in
// the same bump only where the arrow has turned (along the wall into its corner: now down it), three times at most.
// A bump ends a little after they come off the wall
const HBUMP = { n: 0, off: 0, said: '', k: 0 };
function hWallBump() {
  const u = HU.cmd, b = u && u.blk; if (!(b && b.pal && (!b.post || b.shut) && !HWD.fall)) { if (++HBUMP.off > 20) { HBUMP.n = 0; HBUMP.said = ''; HBUMP.k = 0; } return; }
  if (hInDoor(u)) return;   // (in a doorway on the way through, a post brushed is no bump)
  HBUMP.off = 0; if (++HBUMP.n % BALANCE_CONFIG.gate.bump || HBUMP.k >= 3) return; const w = hWayThrough(u); if (!w || w === HBUMP.said) return;
  HBUMP.said = w; HBUMP.k++; hPopAt(u.x, u.y - 34, w, '#ffd35a'); hWhyShow(w);
}
const hInDoor = u => HWALL.posts.some(p => !p.shut && abs(u.x - p.px) <= p.x1 - p.px + u.r + 2 && abs(u.y - (p.y0 + p.y1) / 2) <= u.r + 5) || [-1, 1].some(sg => abs(u.x - hGateX(sg)) <= u.r + 6 && u.y > 164 && u.y < 204);
// the nearest way through the ring from where someone stands: a gateway (its gate, or the open road) or an open postern,
// in a few words with an arrow: along the run of wall they are against, toward it; at a corner, or level with it, the
// other way (along the wall into the corner, then down it to the gate)
function hWayThrough(u) {
  const opts = [];
  for (const sg of [-1, 1]) opts.push([hGateX(sg), 184, hGateOf(sg).lv ? 'the gate is that way' : 'the road out is that way']);
  for (const b of HWALL.posts) if (!b.shut) opts.push([b.px, (b.y0 + b.y1) / 2, 'a postern is that way']);
  let best = null, bd = 1e9; for (const o of opts) { const d = hypot(o[0] - u.x, o[1] - u.y); if (d < bd) { bd = d; best = o; } } if (!best) return '';
  const dx = best[0] - u.x, dy = best[1] - u.y, b = u.blk; let h = b && b.x1 !== undefined ? b.x1 - b.x0 > b.y1 - b.y0 : abs(dx) >= abs(dy);
  if (h ? abs(dx) < 4 || hFree(u.x + sign(dx) * 3, u.y, u.r, u.team) : abs(dy) < 4 || hFree(u.x, u.y + sign(dy) * 3, u.r, u.team)) h = !h;
  return best[2] + ' ' + (h ? (dx < 0 ? '←' : '→') : dy < 0 ? '↑' : '↓');
}
// (8.7) the line under the task while a road runs open through the palisade: its words and its tip (8-panels.js). Not
// while the task itself is to shut it: that card says it already
function hRoadOpenLine() {
  if (!HS || !hWallLv() || hRaidOn()) return null; const sd = [-1, 1].find(s => !hGateOf(s).lv); if (!sd) return null; const g = hGoal(); if (g && g.id && g.id.split(':')[0] === 'gate') return null; const w = hSideW(sd), up = hGateOf(sd).up;
  return ['the ' + w + ' road is open', [['THE ' + w.toUpperCase() + ' ROAD IS OPEN', HUI.gold], ['the palisade stands, but this road runs straight into the street: whoever comes down it walks in', HUI.paper], [up ? 'its gate is going up: ' + floor(hGateOf(sd).b * 100) + '%' : 'BUILD a gate across it, at its lamp', HUI.mute]]];
}
// an arrow shot from outside at someone inside: where it would meet the wall, or null if nothing stands in its way
function hWallCross(sx, sy, tx, ty) {
  if (!HS || !hWallLv() || hInRing(sx, sy) || !hInRing(tx, ty)) return null; const L = hWallLine(), mid = L.mid, dx = tx - sx, dy = ty - sy; let t = 2, wx = 0;
  // (the first of its runs that the arrow comes to: across the screen, down it, or one of the two with a gate in it)
  const down = (v, gate) => { const k = dx ? (v.x - sx) / dx : 2, y = sy + dy * k; if (k > 0 && k <= 1 && k < t && y >= v.y0 && y <= v.y1) { t = k; wx = gate ? v.x : 0; } };
  for (const r of L.h) { const k = dy ? (r.y - sy) / dy : 2, x = sx + dx * k; if (k > 0 && k <= 1 && k < t && x >= r.x0 && x <= r.x1) { t = k; wx = 0; } }
  for (const v of L.v) down(v, 0); for (const v of L.g) down(v, 1);
  if (t > 1) return null; const px = sx + dx * t, py = sy + dy * t;
  if (wx && py > 168 && py < 200 && !hGateUp(wx < mid ? -1 : 1)) return null;   // (through an open gateway)
  return [px, py];
}
// (the ring and its gates as they look: 40-walls.js)

// ---------------- the watch on the towers ----------------
// each tower has someone with a bow up it (and the keep, once it is of stone): whatever of theirs comes within its reach is
// shot at. The archery range makes them all hit harder and reach further (hBowK, 36-buildings.js)
function hTowerTick() {
  const S = HS; if (HU.t % 6) return; const bk = hBowK();
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1 || L.fire || (L.cdT | 0) > HU.t) continue; const d = hDef(L); if (!d.range) continue; const [x, by] = hLotAt(key), y = by - 4;
    const W = L.wu || (L.wu = { team: 0, id: 9000 + hLotNum(key), dm: 1, skill: .72, calm: 0, x, y, px: x, py: y }); W.x = W.px = x; W.y = W.py = y; W.dm = 1 + .1 * hForgeLv(); W.onScreen = abs(x - TOWN.camX) < 400 && abs(y - TOWN.camY) < 260;
    const t = hFoeNear(W, d.range * (1 + bk / 2) * hWatchK(key), (o, dd) => dd + (o.sh > 0 ? 30 : 0) - (o.torch ? 60 : 0)); if (!t) { L.cdT = HU.t + 18; continue; }
    L.cdT = HU.t + 84 - L.lv * 10; W.dir = t.x < x ? -1 : 1; W.shotT = HU.t; W.gap = 84 - L.lv * 10; hShoot(W, t, { shot: 5.2, dmg: d.dmg * (1 + bk) * hTownBowK(), snd: 'bolt' });   // (dir, shotT, gap: how the bowman up there is drawn, 43-defence.js)
  }
  // (and one on the tall tower of each gatehouse, while it stands)
  for (const sg of [-1, 1]) {
    const g = hGateOf(sg), B = g.lv && HGATE[g.lv].bow; if (!B || g.down || (g.cdT | 0) > HU.t) continue; const x = hGateX(sg), y = 163;
    const W = g.wu || (g.wu = { team: 0, id: 9100 + sg, dm: 1, skill: .72, calm: 0, x, y, px: x, py: y }); W.x = W.px = x; W.y = W.py = y; W.dm = 1 + .1 * hForgeLv(); W.onScreen = abs(x - TOWN.camX) < 400 && abs(y - TOWN.camY) < 260;
    const t = hFoeNear(W, B.range * (1 + bk / 2), (o, dd) => dd + (o.sh > 0 ? 30 : 0) - (o.torch ? 60 : 0)); if (!t) { g.cdT = HU.t + 18; continue; }
    g.cdT = HU.t + 54; W.dir = t.x < x ? -1 : 1; W.shotT = HU.t; W.gap = 54; hShoot(W, t, { shot: 5.2, dmg: B.dmg * (1 + bk) * hTownBowK(), snd: 'bolt' });
  }
}

// ---------------- a building alight ----------------
function hSetFire(key) { const L = HS.lots[key]; if (!L || L.fire || L.lv < 1) return; L.fire = 1; L.out = 0; L.bucket = 0; hSay('The ' + hDef(L).n.toLowerCase() + ' is burning!', '#ff6b6b'); sfx('fire', 0); G.dirty = true; if (!HS.told.burn) { HS.told.burn = 1; hNarrate('A building alight loses a level if it is left. Go to it and beat it out (' + hKeyE() + '), or choose it and order a bucket line.', () => Object.values(HS.lots).some(q => q.fire)); } }   /* (6.15: only while something still burns) */
function hPutOut(key, by) { const L = HS.lots[key]; if (!L || !L.fire) return; L.fire = 0; L.out = 0; L.bucket = 0; hSay((by || 'The fire at the ' + hDef(L).n.toLowerCase()) + (by ? ' beat out the fire at the ' + hDef(L).n.toLowerCase() + '.' : ' is out.'), '#7ddc6f'); sfx('heal', 0); G.dirty = true; }
// hands sent to a fire with buckets, from the building's card
function hBucketLine(key) { const L = HS.lots[key]; if (!L || !L.fire || L.bucket) { sfx('deny'); return false; } L.bucket = 1; sfx('ui'); hSay('Hands to the ' + hDef(L).n.toLowerCase() + ', with buckets.'); return true; }
function hFireTick() {
  const S = HS, raid = hRaidOn(), well = hKindOn('well');
  for (const key in S.lots) {
    const L = S.lots[key]; if (!L.fire) continue;
    // (in a raid everyone is indoors, and it burns until someone is sent: you, with E, or a bucket line ordered from its card)
    if (raid && !L.bucket) L.fire++; else if ((L.out = (L.out | 0) + (well ? 2 : 1)) > 420) { hPutOut(key); continue; }
    if (L.fire > 1700) {   // nobody came: it loses a level, and at the last it is a ruin again
      L.fire = 0; L.out = 0; L.bucket = 0; const nm = hDef(L).n.toLowerCase(); L.lv--; L.wu = null;
      hRaidNote('burned', nm); if (L.lv < 1) { delete S.lots[key]; S.queue = S.queue.filter(k => k !== key); S.ruins[key] = 1 + (L.seed % 90); for (const f of S.folk) if (f.job === key) hFolkFree(f); if (TOWN.sel === key) TOWN.sel = null; hSay('The ' + nm + ' has burned to the ground.', '#ff6b6b'); }
      else hSay('The ' + nm + ' is gutted: what is left is a ' + hDef(L).n.toLowerCase() + '.', '#ff6b6b');
      sfx('brk', 0); hAssign(); hDirty();
    }
  }
}
function hBurnDraw(c, s, x, y) { const k = .8 + .2 * sin(G.time * .3); for (let j = 0; j < 3; j++) hFlame(c, x + round(s.w * (.22 + .28 * j)), y + round(s.h * (j === 1 ? .28 : .5)), 5 + (j & 1), k); }
const hBurnSpot = key => { const [x, by] = hLotAt(key); return key === HKEEP ? [x + 40, by + 8] : [x, by + 10]; };   // (the keep is reached round the side of the fire)
function hBurnPick(x) { const S = HS; let key = null, bd = 1e9; for (const k in S.lots) { const L = S.lots[k]; if (L.lv < 1 || L.fire || hKeyRow(k) !== 'n') continue; const d = abs(hLotAt(k)[0] - x); if (d < bd) { bd = d; key = k; } } return key; }

// ---------------- the raid ----------------
// what happened in it, kept for the telling afterwards (who went down, who was carried out, who died, who earned a rank, what burned)
function hRaidNote(kind, what) { const R = HS && HS.raid; if (R && R.log && R.log[kind] && !R.log[kind].includes(what)) R.log[kind].push(what); }
const hRaidOn = () => !!(HS && HS.raid && HS.raid.st === 'on');
const hSpot = () => { let lv = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'tower') lv = max(lv, L.lv); } return max([1100, 1700, 2000, 2300][lv], hSanctWatch() ? BALANCE_CONFIG.sanctuary.watch.spot : 0); };   // (the old watchtower, made good, sees as far as a platform: 48-sanctuary.js)
// (4.1) the watch: the tower's level (the old watchtower made good counts as the first); and how many seconds ahead of
// them the horn sounds: raid.warn.s at the least (more on EASY, never less), and more for each level of the tower
const hWatchLv = () => { let lv = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'tower') lv = max(lv, L.lv); } return max(lv, hSanctWatch() ? 1 : 0); };
const hWarnMin = () => BALANCE_CONFIG.raid.warn.s * max(1, hDiffK('warn'));
const hWarnS = () => hWarnMin() + (BALANCE_CONFIG.raid.warn.tower[min(3, hWatchLv())] || 0) * hDiffK('warn');
// the road a band is really on, in a word: which way it lies from the fire, where it is now (not the gate it makes for)
const hRoadW = g => hDirWord(g.x - hMid(), g.y - 184);
function hRaidRoad(R) { const L = []; for (const g of R.groups) if (g.st === 'march') { const w = hRoadW(g); if (!L.includes(w)) L.push(w); } if (!L.length) L.push(hSideW(R.side)); return L.length > 1 ? 'the ' + L.join(' and the ') + ' roads' : 'the ' + L[0] + ' road'; }
// how far a marching band has still to go, in pixels: what is left of its road, and its wait at the start, walked
function hGroupLeft(g) {
  const gx = hGateX(g.side), out = (x, y) => hypot(x - gx, y - 184) < 280; let d = g.wait * .85, x = g.x, y = g.y; if (out(x, y)) return d;
  for (let i = g.pi; i < g.pts.length; i++) { const p = g.pts[i], L = hypot(p[0] - x, p[1] - y), n = max(1, ceil(L / 16)); for (let j = 1; j <= n; j++) if (out(x + (p[0] - x) * j / n, y + (p[1] - y) * j / n)) return d + L * j / n; d += L; x = p[0]; y = p[1]; }
  return d;
}
// how many a rival brings: what they are themselves, and what your fire, your army and the raids you have beaten off draw
// down on you (g: their grudge; n: how many of yours count). And the most that ever come: no more than the town can field.
// (One sum for the raid itself, for what the odds say of them and for what a grudge adds: 66-odds.js, 63-director.js)
function hRaidWant(rv, g, n) { const S = HS, E = BALANCE_CONFIG.econ.raid; return clamp(round(E.base + rv.str * E.str + S.fire * E.fire + min(E.armyMost, n) * E.army + min(E.wonMost, S.won) * E.won + g * E.grudge), E.min, E.most); }
function hRaidMost(n) { const E = BALANCE_CONFIG.econ.raid; return max(E.min, round(n * E.cap.per + E.cap.warden + hWallLv() * E.cap.wall)); }
// (wantK, wantRi: a kind and a warden asked for by name; the tests use them)
function hRaidPlan(wantK, wantRi, wantN) {
  const S = HS, live = S.rivals.filter((r, i) => wantRi === undefined ? hRaidCan(r) : (i === wantRi && !r.out && !r.truce)); if (!live.length) return null;   // (asked for by name, a rival comes whatever their rest: the tests)
  if (hFlankHeld(-1) && hFlankHeld(1)) return null;   // (both roads are yours: there is no way to the town left for them. 53-conquest.js)
  const rv = wantRi === undefined ? hRaidPick(live) : live[0]; if (!rv) return null; const ri = S.rivals.indexOf(rv), st = HC.sites[rv.site];   // (63-director.js: never the same rival twice in a row while another can, never three times)
  const night = G.dn < .3, tr = rv.trait, r = Math.random(), from = st.x < hMid() ? -1 : 1, team = 3 + ri;
  let k = S.raids < 1 ? 'probe' : tr === 'wary' ? (r < .5 ? 'probe' : r < .8 ? 'assault' : 'thieves') : tr === 'sly' ? (r < .4 ? 'pincer' : r < .7 ? 'thieves' : 'assault') : tr === 'cruel' ? (r < .55 ? 'fire' : r < .85 ? 'assault' : 'pincer') : (r < .6 ? 'assault' : r < .8 ? 'pincer' : 'probe');
  if (k === 'thieves' && !night && Math.random() < .6) k = 'probe'; if (HRAID_N[wantK]) k = wantK;
  if (k === 'thieves' && hGateUp(-1) && hGateUp(1)) k = wantK ? k : 'probe';   // (with both roads shut there is no way in for a thief)
  if (k === 'fire' && !hBurnPick(hMid())) k = 'assault';
  // (4.3: only the soldiers who can fight count, and a raid is never bigger than what the town can field: BALANCE_CONFIG.econ.raid.cap)
  const E = BALANCE_CONFIG.econ.raid, fit = hFitN(), want = hRaidWant(rv, rv.grudge, fit), most = hRaidMost(fit);
  const size = wantN ? wantN : hLordThin(rv, max(E.min, round(min(want, most) * hRaidSizeK())), k), G1 = [], G2 = [];   // (hRaidSizeK: the Last Hearth, a blood moon, a realm made new: 61-modes.js, 62-endgame.js. 9.6: hLordThin, the smaller after their lord was carried off: 89-peace.js)   // (BALANCE_CONFIG.econ: no longer without end)
  // which road: their own; but the sly, and thieves, take whichever is not shut
  // (a road held by a stronghold of yours is not one they can come down: they go round by the other. 53-conquest.js)
  let side = hFlankHeld(from) ? -from : from; if ((tr === 'sly' || k === 'thieves') && hGateUp(side) && !hGateUp(-side) && !hFlankHeld(-side)) side = -side;
  if (k === 'pincer' && hFlankHeld(-side)) k = 'assault';
  if (k === 'probe') { const Pb = BALANCE_CONFIG.raid.probe, n = wantN ? wantN : hTownDay() <= Pb.day ? Pb.early : max(Pb.n, round(size * Pb.share)); for (let i = 0; i < n; i++) G1.push(i % 3 === 2 ? 'archer' : i % 2 ? 'spear' : 'brute'); }   // (4.3: the first probes, on day two, are two men)
  else if (k === 'thieves') { const n = clamp(round(size * .5), 2, 5); for (let i = 0; i < n; i++) G1.push('thief'); G1.push('brute', 'spear'); }
  else if (k === 'fire') { const n = clamp(round(size * .35), 2, 4); for (let i = 0; i < size - n; i++) G1.push(i % 4 === 3 ? 'archer' : i % 2 ? 'shield' : 'brute'); for (let i = 0; i < n; i++) G1.push('torch'); }
  else {
    const two = k === 'pincer', n1 = two ? ceil(size * .55) : size;
    const capOk = hRaidCapOk(rv); for (let i = 0; i < n1; i++) G1.push(i === 0 && size >= 6 && capOk ? 'captain' : i % 4 === 3 ? 'archer' : i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'brute' : 'shield');
    if (two) for (let i = 0; i < size - n1 + 1; i++) G2.push(i % 3 === 2 ? 'archer' : i % 2 ? 'brute' : 'shield');
  }
  const grp = (sd, comp, wait) => { const [fx, fy] = hSiteDoor(st), tx = hGateX(sd) + sd * 70, K = hRaidKeepOff(); let P = hPath(fx, fy, tx, 184, { team, most: BALANCE_CONFIG.world.raidSearch[HC.cv] || 60000, out: K }); if (!P) P = hRaidRoundRoad(fx, fy, tx, 184, K); else if (P.partial) { const e = P[P.length - 1]; P = P.concat(hRaidRoundRoad(e[0], e[1], tx, 184, K)); } const g = { side: sd, comp, wait, st: 'march', x: fx, y: fy, pts: [[fx, fy], ...P], pi: 1 }; g.wait += max(0, ceil(((hWarnS() + 2) * 60 * .85 - hGroupLeft(g)) / .85)); return g; };   // (4.1: never less than raid.warn.s of warning, and the watchtower's more, however short their road: they wait at its end until they have been seen)
  const groups = [grp(side, G1, 0)]; if (G2.length) groups.push(grp(-side, G2, 240));
  return { k, ri, side, two: G2.length ? 1 : 0, tier: hTier(rv), groups, t: 0, onT: 0, st: 'march', n0: G1.length + G2.length, dead: 0, fled: 0, seen: 0, hold: 0, atT: -999, took: {}, units: [], sq: [], cap: null, routed: 0, sacked: 0, night: night ? 1 : 0, fit, startT: HU.t, log: { fell: [], prom: [], burned: [], gate: [] } };
}
// (the tests, and the war table's word of it: start one now)
function hRaidStart(wantK, wantRi, wantN) { const R = hRaidPlan(wantK, wantRi, wantN); if (R) { HS.raid = R; R.free = wantK === undefined && wantRi === undefined && !wantN ? 1 : 0; hRaidBegan(R); hTwistPick(R); } return R; }   // (wantN: how many, for the director's probe of two)
function hRaidEta(R) { let far = 0; for (const g of R.groups) { if (g.st !== 'march') continue; far = max(far, hGroupLeft(g)); } return max(0, far / .85 / 60); }
// (4.1) seconds until the first of them is on the town's doorstep: what the horn and the strip count down
function hRaidEta1(R) { if (R.net) return R.eta;   /* (a friend's game is told it: 98-together.js hCoRaidIn) */ let near = 1e9; for (const g of R.groups) if (g.st === 'march') near = min(near, hGroupLeft(g)); return near >= 1e9 ? 0 : max(0, near / .85 / 60); }
// (4.1) the road they are really on is named (the way it lies from the fire, not the gate they make for), the day drops to
// 1x and it is said, the bell rings once they are raid.warn.bell seconds off (43-defence.js), and it is never less than
// raid.warn.s ahead of them (hRaidPlan). A watchtower says who and how many, and sooner
function hRaidHorn(R) {
  const S = HS, rv = S.rivals[R.ri], tower = hWatchLv() > 0, road = R.road = hRaidRoad(R), gate = hGateName(R.side, R.two), fast = TOWN.speed > 1, eta = round(hRaidEta1(R)); R.seen = 1; R.hornT = HU.t; R.hornEta = eta;
  if (fast) TOWN.speed = 1; hRestEnd('The horn! You are on your feet.', '#ff9a8a');   // (and nobody sleeps through it: 69-first-hour.js)
  sfx('horn', 0); sfx('howl', 0); G.shake = max(G.shake, 1.5);
  const B = { text: tower ? HRAID_N[R.k] : 'A HORN ON THE ROAD', sub: (tower ? hRaidWho(rv) + ', ' + R.n0 + ' strong, on ' + road : 'something is coming down ' + road + '. no watchtower: no knowing what') + ', making for ' + gate + (fast ? '. the day slows to 1x' : ''), t: 0, now: 1 };
  B.re = () => HS.raid === R && R.st === 'march';   // (if it waited behind another banner, it shows only while they are still on the road)
  if (tower) B.sub += '. ' + hRaidOddsLine(R);   // (1.5: how it would go, from the numbers the fight uses, when the watch can count them: 66-odds.js)
  hRaidAlert(R, B); G.banner = B;   // (far from home: how far it is and which way, and the way back offered. 64-waking.js. The banner is whole before it shows: now: 1, it goes up at once, 05-physics/1-bodies.js)
  hSay((tower ? 'The watch calls it: ' + hRaidWho(rv) + (hLordUp(rv) ? ' is' : ' are') + ' on ' + road + ', ' + R.n0 + ' strong' + hLordThinSay(R) : 'A horn. Something is coming down ' + road) + ', making for ' + gate + ': about ' + eta + 's off.' + (fast ? ' The day slows to 1x.' : ''), '#ff9a8a', { imp: 1 });
  R.news = hNews(hRaidNews(R, rv), '#ff9a8a');   // (6.11: on the news board from the horn on, made good when it ends: hRaidEnd)
  if (!S.told.raid) { S.told.raid = 1; hNarrate('They have seen your light. Squads at their posts stand to the road it comes by. ' + (mobileDevice ? "Touch a squad's row to give it an order; the eye under the map shows" : 'Hold ' + hKeyLetter('orders') + ' to give an order; ' + hKeyLetter('view') + ' shows') + ' the whole field from above, and slows the day while you look.', () => !!HS.raid); }   // (6.15: only while the raid it speaks of is still coming, or on)
}
// a marching band, a step further along its road
function hRaidMarch(R, g) {
  if (!R.seen && (hypot(g.x - hMid(), g.y - 184) < hSpot() * hDiffK('warn') || (R.t % 10 === 0 && hRaidEta1(R) <= hWarnS() + .5))) hRaidHorn(R);   // (heard sooner on EASY, later on HARD: 73-difficulty.js; and never less than raid.warn ahead of them, 4.1, while they wait at their road's end too)
  if (g.wait > 0) { g.wait--; return; } let sp = .85; const P = g.pts, c = HU.cmd;
  while (sp > 0 && g.pi < P.length) { const p = P[g.pi], d = hypot(p[0] - g.x, p[1] - g.y); if (d <= sp) { g.x = p[0]; g.y = p[1]; g.pi++; sp -= d; } else { g.x += (p[0] - g.x) / d * sp; g.y += (p[1] - g.y) / d * sp; sp = 0; } }
  // near the town, or near you: they are there in the flesh
  if (g.pi >= P.length || hypot(g.x - hGateX(g.side), g.y - 184) < 280 || (c && c.st !== 'down' && hypot(c.x - g.x, c.y - g.y) < 420)) hRaidOut(R, g);
}
// the town's own land and a margin (raid.road.off) about it, which a raid's road goes round and never through: a band
// for the far gate goes about the town to come out at it, and is never on the land before it comes out (4.1, 4.15)
// (measured from the walls' lines, which are the land's but where a side stands further out, past a building)
function hRaidKeepOff() { const A = hClaim(), m = BALANCE_CONFIG.raid.road.off, [w, n, e, s] = hWallQ(); return { cx: (w + e) / 2, cy: (n + s) / 2, rx: (e - w) / 2 - 8 + m, ry: (s - n) / 2 - 10 + m, n: A.n, at: A.deep ? (x, y) => hInRing(x, y, 8 - m) : null }; }   // (at: land that goes in steps is asked itself, 47-land.js: rx and ry are the box about it)
// where no way over the land can be found (a place whose door stands in rock, or a search that ran out), the road still goes
// round the town and never through it: by the corners of the ground it keeps off, on the side the road comes from
function hRaidRoundRoad(fx, fy, tx, ty, K) {
  const inK = K.at || ((x, y) => (abs(x - K.cx) / K.rx) ** K.n + (abs(y - K.cy) / K.ry) ** K.n <= 1); if (hLineOff(inK, [fx, fy], [tx, ty])) return [[tx, ty]];
  const m = BALANCE_CONFIG.raid.road.round, vy = K.cy + (fy < K.cy ? -1 : 1) * (K.ry + m), sx = tx < K.cx ? -1 : 1, near = [K.cx + sx * (K.rx + m), vy], far = [K.cx - sx * (K.rx + m), vy];
  return hLineOff(inK, [fx, fy], near) ? [near, [tx, ty]] : [far, near, [tx, ty]];
}
function hRaidOut(R, g) {
  const S = HS, rv = S.rivals[R.ri], team = 3 + R.ri, mid = hMid(), dir = atan2(184 - g.y, hGateX(g.side) - g.x); g.st = 'out';
  // home: back along the way they came, a good bowshot and more
  let hx = g.x, hy = g.y, left = 640; for (let i = g.pi - 1; i >= 0 && left > 0; i--) { const p = g.pts[i], d = hypot(p[0] - hx, p[1] - hy) || 1; if (d >= left) { hx += (p[0] - hx) / d * left; hy += (p[1] - hy) / d * left; left = 0; } else { hx = p[0]; hy = p[1]; left -= d; } }
  const make = (list, wb, o) => {
    if (!list.length) return; const q = hSquad(Object.assign({ team, dl: 1 + R.tier, brain: hWarband, home: [hx, hy], col: HRCOL[rv.col][0], raid: R, wb: Object.assign({ trait: rv.trait, st: 'idle', go: hRaidGo }, wb), onBreak: hRaidBroke, onHome: hRaidHome, ax: g.x, ay: g.y, dir, kids: R.sq }, o));
    list.forEach((cls, i) => { const u = hRaider(cls, g.x + ((i * 37) % 44) - 22, g.y + ((i * 53) % 32) - 16, team, rv.col, rv.str, R.tier, { raid: R, onDie: hRaiderDie, name: cls === 'captain' ? hRaidCapWho(rv) : cls === 'thief' ? 'a thief' : cls === 'torch' ? 'a fire-raiser' : rv.n + "'s " + cls, ang: dir }); if (cls === 'captain') hRaidCapUp(rv, u, R); if (u.cap) { q.cap = u; R.cap = u; } if (o && o.each) o.each(u); hJoin(q, u); R.units.push(u); });
    q.cx = g.x; q.cy = g.y; R.sq.push(q);
  };
  hTwistOut(R, g, hx, hy);   // (4.9: a ram and its crew go with the first band out, and a champion who never called stays in it: 78-twists.js)
  const main = g.comp.filter(c => c !== 'thief' && c !== 'torch'), th = g.comp.filter(c => c === 'thief'), to = g.comp.filter(c => c === 'torch');
  const aims = [], n0 = R.sq.length;
  make(main, { trait: R.k === 'probe' || th.length ? 'wary' : rv.trait, goal: [mid + g.side * 28, HPLAN.walk], aim: 'the hearth' }, { onThere: hRaidAtFire }); if (main.length) aims.push('the hearth');
  if (th.length) { const d = hStoreDoor(mid + g.side * 60); make(th, { trait: 'wary', goal: [d[0], d[1] + 6], see: 46, aim: 'the store' }, { onThere: hThievesThere, light: 1, pace: 1.15 }); aims.push((main.length ? 'thieves for ' : '') + 'the store'); }
  if (to.length) { const key = hBurnPick(mid + g.side * hTownHalf()); if (key) { const nm = 'the ' + hDef(HS.lots[key]).n.toLowerCase(); make(to, { trait: 'cruel', goal: hBurnSpot(key), see: 70, key, n: 0, aim: nm }, { onThere: hTorchThere, light: 1, each: u => { u.burnKey = key; } }); aims.push('torches for ' + nm); } else make(to, { trait: rv.trait, goal: [mid + g.side * 28, HPLAN.walk], aim: 'the hearth' }, { onThere: hRaidAtFire }); }
  if (R.st !== 'on') { R.st = 'on'; R.onT = 0; R.outT = HU.t; if (!R.seen) hRaidHorn(R); sfx('horn', 0); sfx('drum', 0); }
  hRaidAims(R, g, aims, R.sq.slice(n0));
}
// (4.2) what they make for, said as they come out on the town's doorstep, and shown: a shout over the band, and a ring at the place
function hRaidAims(R, g, aims, Q) {
  const rv = HS.rivals[R.ri]; if (!aims.length) return; R.aims = (R.aims || []).concat(aims);
  hSay(rv.n + "'s people make for " + (aims.length > 1 ? aims.slice(0, -1).join(', ') + ' and ' + aims[aims.length - 1] : aims[0]) + '!', '#ff9a8a');
  for (const q of Q) { const W = q.wb; if (!W || !W.goal) continue; const u = q.units.find(hAlive); if (u) hBark(u, 'FOR ' + W.aim.toUpperCase() + '!', '#ff9a8a'); W.aimT = HU.t; }
}
// (4.2) the way in: with a wall about the town, by the gate on their side (it is broken if it stands: 16-squads.js), and
// then on to the place; with no wall, or already inside it, straight there
function hRaidGo(q, x, y) {
  const out = !hInRing(q.cx, q.cy, 6), inn = hInRing(x, y, 6);
  if (!hWallLv() || !out || !inn) { hSquadGo(q, x, y); return; }
  const sd = q.cx < hMid() ? -1 : 1, gx = hGateX(sd); hSquadGo(q, gx + sd * 34, 184); q.way = [[gx - sd * 30, 184], [x, y]];
}
// (4.2) a band of a raid never stands about. Each time its brain looks (16-squads.js hWarband): has it come a step nearer
// anything, or struck, or been struck, or is it holding the place it came for? With none of that for raid.commit.still
// ticks, it commits: at whoever is within commit.see of it, or on again for what it came for (by the gate, if there is a
// wall). After commit.tries of that it gives it up and goes home
function hRaidCommit(q) {
  const W = q.wb, C = BALANCE_CONFIG.raid.commit, R = q.raid, t = HU.t; if (!R || W.st === 'retreat' || R.sacked || R.paid || R.leaving || R.routed) { W.cm = null; return; }
  let busy = false; for (const u of q.units) if (hAlive(u) && (u.st === 'wind' || u.st === 'rec' || t - (u.struck | 0) < 90)) { busy = true; break; }   // (busy is striking: a band that only stands and takes a tower's arrows is not fighting)
  const there = W.goal && hypot(q.cx - W.goal[0], q.cy - W.goal[1]) < 80;
  if (!W.cm || busy || there || hypot(q.cx - W.cm[0], q.cy - W.cm[1]) > C.step) { W.cm = [q.cx, q.cy, t]; return; }
  if (t - W.cm[2] < C.still) return; W.cm = [q.cx, q.cy, t]; W.tries = (W.tries | 0) + 1;
  if (W.tries > C.tries) { hRaidLeave(q); return; }
  const f = q.foe && q.fd < C.see ? q.foe : null, u0 = q.units.find(hAlive);
  if (f) { W.st = 'charge'; W.t0 = HQ.t; q.ord = 'charge'; q.goal = null; q.path = null; q.way = null; q.tgt = f; if (u0) hBark(u0, 'AT THEM!', '#ff9a8a'); return; }
  if (W.goal) { W.st = 'march'; q.form = 'column'; q.key = ''; hRaidGo(q, W.goal[0], W.goal[1]); if (u0) hBark(u0, 'ON! FOR ' + (W.aim || 'the hearth').toUpperCase() + '!', '#ff9a8a'); }
  else hRaidLeave(q);
}
// what each band does once it stands where it was bound, with nobody there to stop it
function hRaidAtFire(q) { const R = q.raid, W = q.wb, K = BALANCE_CONFIG.raid.sack; if (!R || R.sacked || R.paid || hypot(q.cx - W.goal[0], q.cy - W.goal[1]) > 74) return; R.atT = HU.t; R.hold += 15; hHoldAlert(R, R.hold / K.hold); if (R.hold > K.hold) hSack(R); }
// (4.12) the hold meter's alerts: a horn, a banner and a line as the hold passes each share of raid.alert.at, wherever
// the warden is (with the way home, when that is far). Once each, in a raid
function hHoldAlert(R, k) {
  const at = BALANCE_CONFIG.raid.alert.at, rv = HS.rivals[R.ri], u = HU.cmd; let i = R.al | 0; if (i >= at.length || k < at[i]) return;
  while (i < at.length && k >= at[i]) i++; R.al = i; const pc = round(at[i - 1] * 100), far = u && !hOnClaim(u.x, u.y, 20) ? hPaces(hFromHome(u)) + ' paces to the ' + hDirWord(hMid() - u.x, HPLAN.fire - u.y) : '';   // (away: off the town's own land)
  const top = i === 1 ? "THEY'RE AT THE FIRE" : 'THE HEARTH IS ALL BUT THEIRS';
  G.banner = { text: top, sub: rv.n + "'s people hold the hearth: " + pc + '%' + (far ? '. home lies ' + far : '. drive them off it'), t: 0, now: 1 }; sfx('horn', 0); G.shake = max(G.shake, 2); G.dirty = true;
  hChron((i === 1 ? "They're at the fire! " + rv.n + "'s people hold the hearth: " + pc + '% of it is theirs.' : 'The hearth is all but theirs: ' + pc + '%. Drive them off it, or the store goes down the road.') + (far ? ' The fire lies ' + far + '.' : ''), '#ff6b6b');   // (6.1: the banner tells it; the chronicle keeps the line)
}
function hRaidLeave(q) { const W = q.wb; if (W.st === 'retreat') return; W.st = 'retreat'; q.form = 'loose'; q.key = ''; q.tgt = null; hSquadGo(q, q.home[0], q.home[1], undefined, 'back'); }
function hThievesThere(q) {
  const S = HS, R = q.raid, W = q.wb; if (W.done || hypot(q.cx - W.goal[0], q.cy - W.goal[1]) > 64) return; W.done = 1;
  let res = 'wood', n = 0; for (const r of ['wood', 'stone', 'food', 'iron']) if (S.stock[r] > n) { n = S.stock[r]; res = r; }
  const men = q.units.filter(hAlive), per = min(12, floor(n / max(1, men.length)));
  if (per > 0) { for (const u of men) { u.loot = [res, per]; S.stock[res] -= per; R.took[res] = (R.took[res] | 0) + per; } hSay('Thieves are into the store: ' + per * men.length + ' ' + res + ' gone. Cut them down and it is dropped.', '#ff9a8a'); sfx('deny', 0); G.dirty = true; }
  hRaidLeave(q);
}
function hTorchThere(q) {
  const S = HS, W = q.wb, L = S.lots[W.key];
  if (!L || L.fire || L.lv < 1) { if (L && L.fire) W.n++; const k2 = W.n >= 2 ? null : hBurnPick(q.cx); if (!k2) { hRaidLeave(q); return; } W.key = k2; W.goal = hBurnSpot(k2); W.st = 'idle'; for (const u of q.units) u.burnKey = k2; return; }
  if (hypot(q.cx - W.goal[0], q.cy - W.goal[1]) > 54) return;
  for (const u of q.units) if (hAlive(u) && !(u.answer > HU.t) && u.st === 'idle' && u.cd <= 0) hAttack(u, -PI / 2, null);   // (one fighting whoever strikes it lights nothing: 77-answer.js)
}
// (4.15) a band that breaks runs, and runs for good (hRout). The rest of the raid fights on only when something real holds
// it, and that is said: a band still fighting (about its captain, when he stands), or more of them still on the road.
// Otherwise the whole raid is broken: every one of them runs, and whoever has not yet come turns back
function hRaidBroke(q) {
  const R = q.raid, rv = R && HS.rivals[R.ri]; if (!R || R.routed) return;
  const on = R.sq.filter(o => o !== q && o.n > 0 && o.wb && o.wb.st !== 'retreat' && o.units.some(u => hAlive(u) && !u.rout)), wave = R.groups.some(g => g.st === 'march'), cap = R.cap && hAlive(R.cap) && !R.cap.rout && R.cap.sq !== q ? R.cap : null;
  if (on.length || wave) { hRoutBand(q, R); hSay('One of ' + rv.n + "'s bands breaks and runs" + (on.length ? '; the rest fight on' + (cap ? ' about ' + (cap.name || 'their captain') : '') : ', but more of them are still on the road') + '.', '#ffd35a'); return; }
  R.routed = 1; R.routT = HU.t; for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.back = (R.back | 0) + g.comp.length; }
  for (const o of R.sq) hRoutBand(o, R); for (const u of R.units) if (hAlive(u) && !u.rout) hRout(u);
  hSay('They are breaking: ' + rv.n + "'s people run for the road.", '#ffd35a'); sfx('horn', 0);
}
function hRoutBand(q, R) { const W = q.wb; if (W && W.st !== 'retreat') { W.st = 'retreat'; q.form = 'loose'; q.key = ''; q.tgt = null; } for (const u of q.units) if (hAlive(u) && !u.rout) hRout(u); const u0 = q.units.find(hAlive); if (u0) hPopAt(u0.x, u0.y - 30, 'THEY RUN', '#ffd35a'); }
function hRout(u) { u.rout = 1; u.routT = HU.t; u.tgt = null; u.atkT = null; u.flee = 0; u.routTo = null; if (u.st === 'wind') u.st = 'idle'; hAnswerPass(u); }
// a routed raider's step (12-units.js hUnitTick, in place of its brain): for the nearest open road out of the town and
// past the land's edge, at raid.rout.pace, striking nobody (hHit: nor does anything he loosed before he ran)
function hRoutStep(u) {
  u.tgt = null; u.atkT = null; if (u.st === 'wind') u.st = 'idle';
  if (!u.routTo || (HU.t + u.id) % 30 === 0 || hypot(u.routTo[0] - u.x, u.routTo[1] - u.y) < 6) u.routTo = hRoutExit(u);
  hWalkTo(u, u.routTo[0], u.routTo[1], BALANCE_CONFIG.raid.rout.pace);
}
function hRoutExit(u) {
  const mid = hMid(), P = BALANCE_CONFIG.raid.rout, inW = hWallLv() && hInRing(u.x, u.y, 2);
  if (!inW && !hOnClaim(u.x, u.y)) { const dx = u.x - mid, dy = u.y - 184, d = hypot(dx, dy) || 1; return [u.x + dx / d * 300, u.y + dy / d * 300]; }   // (out in the open already: straight away from the town)
  let sd = u.x < mid ? -1 : 1; if (inW && hGateUp(sd) && !hGateUp(-sd)) sd = -sd;   // (the way out that is open, if only one is)
  const gx = hGateX(sd), ix = gx - sd * 18; if (inW) return abs(u.y - 184) > 4 && hypot(u.x - ix, u.y - 184) > 5 ? [ix, 184] : [gx + sd * 44, 184];   // (to the gate's mouth, in line with it, then straight through)
  return [gx + sd * (P.edge + 260), 184];
}
// gone, and counted once: one who ran (R.fled) is one who left the field
function hRaidGone(u, R) { if (u.gone || u.dead) return; u.gone = true; R.fled++; }
function hRaidHome(q) { for (const u of q.units) if (q.raid) { if (!u.rout) hRaidGone(u, q.raid); } else if (!u.dead) u.gone = true; }   // (one who ran walks off the field on his own feet: hRoutStep)
function hRaiderDie(u, by) {
  const R = u.raid, S = HS; if (!R) return; R.dead++; hAnswerPass(u);   // (one who was answering the caster: another takes it up. 77-answer.js)
  if (by && by.team !== 0 && by.team !== u.team && !by.raid) R.wild = (R.wild | 0) + 1;   // (4.8: the wolves or the husks had him, not you: the card says so)
  if (u.loot) { const k = hAdd(u.loot[0], u.loot[1]); R.took[u.loot[0]] = max(0, (R.took[u.loot[0]] | 0) - u.loot[1]); hPopAt(u.x, u.y - 22, '+' + k + ' ' + u.loot[0], HRES_COL[u.loot[0]]); u.loot = null; }
  if (u.cap) { const rv = S.rivals[R.ri], lord = !!u.lordU || u.name === rv.n; hSay((lord ? rv.n : u.name || rv.n + "'s captain") + ' is down!', '#ffd35a'); if (lord) hLordDown(rv); else if (u.capR) hRaidCapDown(rv); for (const q of HARMY.q) if (q.n) for (const o of q.units) o.mor = min(100, o.mor + 16); }   // (1.7: a downed lord sits out: 63-director.js)
}
// the hearth taken and held. What it costs is real, and the card afterwards says all of it (BALANCE_CONFIG.raid.sack): a
// share of everything in the store goes down the road with them, the fire is put out, a building is gutted (or, in a
// town with nothing above its first level, set alight), and now and then somebody is carried off
function hSackBurn(R) {
  const S = HS, x = hMid() + R.side * hTownHalf(), keys = Object.keys(S.lots).filter(k => { const L = S.lots[k]; return L.lv >= 1 && !L.fire && !L.up && k !== HKEEP && hKeyRow(k) === 'n'; }).sort((a, b) => abs(hLotAt(a)[0] - x) - abs(hLotAt(b)[0] - x));
  const big = keys.find(k => S.lots[k].lv >= 2); if (big) { const L = S.lots[big], was = hDef(L).n.toLowerCase(); L.lv--; L.wu = null; hAssign(); hDirty(); return { n: was, how: 'gutted', now: hDef(L).n.toLowerCase() }; }
  if (keys.length) { const L = S.lots[keys[0]]; hSetFire(keys[0]); return { n: hDef(L).n.toLowerCase(), how: 'alight' }; }
  return null;
}
// (they go on foot, out at the door they had shut behind them and off on the raiders' side: 96-hearts.js hWalker. ri: whose
// people have them. Like anyone carried off, they come home with a peace made there, or when the hall is yours: 63-director.js hHeldHome)
function hSackTake(p, side, ri) {
  const S = HS, at = S.folk.filter(f => !f.out); if (S.folk.length <= 4 || !at.length || Math.random() >= p) return '';
  const f = at[at.length - 1]; if (hFolkGone(f)) { hWalker(f, 'leave'); f.away.sg = side; f.away.n = 0; hAwayAim(f); } if (ri >= 0) hTies().held.push([ri, f.n, f.sk]); return f.n;
}
function hSack(R) {
  const S = HS, rv = S.rivals[R.ri], K = BALANCE_CONFIG.raid.sack; R.sacked = 1; R.lost = {};
  const keepW = ceil(K.keep * hFireDay()); R.left = {};   // (4.12: they never take the fire's wood for the day to come)
  for (const r of HRES) { let left = floor(S.stock[r] * (1 - K.share)); if (r === 'wood') left = max(left, min(floor(S.stock.wood), keepW)); const n = round(S.stock[r] - left); if (n > 0) R.lost[r] = n; S.stock[r] = left; R.left[r] = floor(left); }
  S.fuel = 0; S.low = 1; S.doused = K.doused; hRebuildStart(R);
  R.hurt = K.burn > 0 ? hSackBurn(R) : null; R.taken = hSackTake(K.taken, R.side, R.ri);
  const what = HRES.filter(r => R.lost[r] > 0).map(r => hResN(R.lost[r], r));
  G.banner = { keep: 1, text: 'THE HEARTH IS SACKED', sub: (what.length ? what.slice(0, 3).join(', ') + (what.length > 3 ? ' and more' : '') + ' gone down the road' : 'there was nothing in the store to take') + ', and the fire is out', t: 0 }; sfx('roar', 0); G.shake = max(G.shake, 5); G.dirty = true;
  hChron(rv.n + "'s people have the hearth. They take what they want and put the fire out." + (R.hurt ? (R.hurt.how === 'gutted' ? ' The ' + R.hurt.n + ' is gutted.' : ' The ' + R.hurt.n + ' is alight.') : '') + (R.taken ? ' ' + R.taken + ' is carried off down the road.' : ''), '#ff6b6b', { imp: 1 });   // (6.1: the banner and the card tell it. 6.11: kept in IMPORTANT)
  for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q);
}
// (4.12) after a sack, the way back: the fire relit (hRelight, or it catches by itself), and the store asked back to a share
// of what was taken (raid.sack.goal), never more than raid.sack.goalDay of a day's income of it, so that the day's grace
// (no raid comes: pace.sackRest) is enough to meet it. The goal chain asks it first (hGoal)
function hRebuildStart(R) {
  const S = HS, K = BALANCE_CONFIG.raid.sack, want = {};
  for (const r of ['wood', 'food', 'stone']) { const n = min(round((R.lost[r] | 0) * K.goal), floor(max(0, hRate(r)) * K.goalDay)); if (n >= 1) want[r] = min(hCap(), (R.left[r] | 0) + n); }
  S.rebuild = { want, day: hTownDay() };
}
function hRebuildGoal() {
  const S = HS, B = S.rebuild; if (!B) return null; const K = BALANCE_CONFIG.raid.sack, E = hKeyE(), fireAt = [hMid(), HPLAN.fire + 2];
  if (S.doused > 0) { const n = min(K.relight, floor(hHave('wood'))); return { t: 'RELIGHT THE HEARTH', s: 'they put it out. hold ' + E + ' at it with ' + K.relight + ' wood to coax it back now, or it catches by itself ' + hDousedWhen(), parts: [['wood', n, K.relight]], n, of: K.relight, at: fireAt, hint: n >= K.relight ? 'hold ' + E + ' at the hearth' : 'wood ' + n + '/' + K.relight }; }
  if (!(S.rest > 0) || hTownDay() > B.day + 1) { S.rebuild = null; return null; }   // (the day's grace is out: the goals go on as they were)
  const parts = HRES.filter(r => B.want[r] > 0).map(r => [r, min(B.want[r], floor(hHave(r))), B.want[r]]);
  if (!parts.length || hGoalReady(parts)) { S.rebuild = null; if (parts.length) { hSay('The store is coming back. The town is on its feet again.', '#7ddc6f'); sfx('quest', 0); } return null; }
  const [n, of] = hGoalSum(parts); return { t: 'WIN BACK THE STORE', s: 'they took a third of it. half of that again sets the town on its feet, and no raid comes for a day', parts, n, of, hint: hGoalParts(parts) };
}

// the telling of it, once it is over: a card with the names in it (8-panels.js draws it; it waits for the banner to pass)
// (one at a time, in order, and none put out by the next: past six waiting, a telling goes onto the end of the last)
// (6.5) a card's title folded into the one before it: lower case, but a squad's numeral stays one ('squads II and III')
const hTitleLow = t => t.toLowerCase().replace(/\b(i|ii|iii|iv)\b/g, m => m.toUpperCase());
function hReport(title, col, lines, wait) {
  const Rp = { t: wait === undefined ? -150 : -wait, title, col, lines: lines.filter(Boolean) }, Q = TOWN.repq; if (TOWN.report && TOWN.report.world) hWorldYield(TOWN.report);   // (6.12: THIS WORLD gives way to any other card: 83-holds.js)
  if (!TOWN.report) TOWN.report = Rp; else if (Q.length < 6) Q.push(Rp); else { const L = Q[Q.length - 1]; L.lines = L.lines.concat([[hTitleLow(title), col]], Rp.lines).slice(0, 16); }
}
function hRaidEnd(R) {
  const S = HS, rv = S.rivals[R.ri], won = !R.sacked && !R.paid && (R.dead >= R.n0 * .5 || R.routed || R.fled < 1), L = R.log, iron = round(R.dead * 2 * hVocK('spoils')), emb = round((R.dead + (R.cap && R.cap.dead ? 5 : 0)) * hVocK('spoils'));   // (a great fire's men strip the field the cleaner: 61-modes.js)
  if (R.called) { S.raid = null; R.st = 'end'; hRaidAfter(R, rv, false); if (R.seen) { hSay(rv.n + "'s people turn for home. The peace holds.", '#7ddc6f', { imp: 1 }); hNews(hRaidNews(R, rv, 'called'), '#7ddc6f', null, R.news); } G.dirty = true; return; }   // (called home by a peace made while they were on the road)
  S.raids++; S.raid = null; R.st = 'end';
  const took = HRES.filter(r => R.took[r] > 0).map(r => hResN(R.took[r], r)), lost = R.lost ? HRES.filter(r => R.lost[r] > 0).map(r => hResN(R.lost[r], r)) : [], hall = won ? hHallWord(rv) : '';
  hReport(won ? 'THE RAID IS BROKEN' : R.sacked ? 'THE HEARTH WAS SACKED' : R.paid ? 'THEY TOOK THE PAYMENT' : 'THEY ARE GONE', won ? '#ffd35a' : '#ff6b6b', [
    [rv.n + ' of ' + rv.hold + ': ' + HRAID_N[R.k].toLowerCase() + (R.night ? ', by night' : ''), HRCOL[rv.col][0]],
    [R.n0 + ' came. ' + R.dead + (R.dead === 1 ? ' lies' : ' lie') + ' where they fell, ' + R.fled + ' ran' + (R.back ? ', ' + R.back + ' turned back on the road' : '') + '.', '#e9dcc0'],
    R.wild ? ['the wild fell on ' + (R.wild === 1 ? 'one' : R.wild) + ' of them: wolves and worse do not care whose they are', '#8fd16a'] : null,
    L.fell.length ? ['dead: ' + L.fell.join(', '), '#ff6b6b'] : null,
    hFeetLine(L),   // (1.6: never 'on their feet' while someone lies abed; companions counted: 67-fallen.js)
    L.prom.length ? ['earned a rank: ' + L.prom.join(', '), '#ffd35a'] : null,
    L.gate.length ? ['broken through: the ' + L.gate.join(' and the ') + ' gate', '#ff9a8a'] : null, L.burned.length ? ['lost to fire: the ' + L.burned.join(', the '), '#ff9a8a'] : null,
    R.sacked ? [lost.length ? 'taken from the store: ' + HRES.filter(r => R.lost[r] > 0).map(r => hResN(R.lost[r], r) + ' (' + (R.left[r] | 0) + ' left)').join(', ') : 'the store was empty: they took nothing from it', '#ff6b6b'] : took.length ? ['taken: ' + took.join(', '), '#ff9a8a'] : null,
    R.sacked ? ['the fire was put out' + (R.hurt ? (R.hurt.how === 'gutted' ? ', and the ' + R.hurt.n + ' gutted: it is a ' + R.hurt.now + ' now' : ', and the ' + R.hurt.n + ' set alight') : ''), '#ff6b6b'] : null,
    R.sacked && R.taken ? ['carried off: ' + R.taken, '#ff6b6b'] : null,
    R.sacked ? ['the way back: relight the fire (hold ' + hKeyE() + ' at it, ' + BALANCE_CONFIG.raid.sack.relight + ' wood), win back the store; no raid comes for a day', '#ffd35a'] : null,
    R.paid ? ['paid to go: ' + R.paid.food + ' food, ' + R.paid.wood + ' wood. nothing burned, and nobody was taken', '#ff9a8a'] : null,
    won ? ['off them: ' + iron + ' iron, ' + emb + ' ember, now in your store', '#8fb4d8'] : null,
    hall ? [hall.trim(), '#ffd35a'] : null], BALANCE_CONFIG.msg.cardWait);   // (6.1: whether their hall can be answered, on the card. 8.14: the card is the telling of it, with no banner of the same words before it; its lines go to the chronicle)
  hRaidAfter(R, rv, won);   // (what it leaves behind it: the rival's rest, what it learned, when the next may come. 63-director.js)
  for (const a of S.army) if (!a.w) a.raids = (a.raids | 0) + 1;   // (a raid stood, on their record)
  if (won) {
    S.won++; hAdd('iron', iron); hAdd('ember', emb);
    for (const a of S.army) { const u = a.u; if (u && hAlive(u) && hFit(a)) { a.xp += .5; u.mor = min(100, u.mor + 25); if (Math.random() < .5) hBark(u, fpick(HBARK.cheer), '#ffd35a'); } }
    hLog(hRaidWho(rv) + (hLordUp(rv) ? ' is' : ' are') + ' beaten back.' + (iron || emb ? ' ' + iron + ' iron and ' + emb + ' ember off them.' : '') + hall, '#ffd35a', 1); sfx('quest', 0);
  } else if (R.paid) hLog(rv.n + "'s people are gone, paid.", '#ff9a8a', 1);
  else if (!R.sacked) hLog(rv.n + "'s people are gone" + (took.length ? ', with ' + took.join(', ') + '.' : '.'), '#ff9a8a', 1);
  hFallenAfter(R);   // (1.6: the death cards that waited, and the promotions, after the report)
  hNews(hRaidNews(R, rv, won ? 'won' : R.sacked ? 'sacked' : R.paid ? 'paid' : 'gone', took.length > 0), won ? '#7ddc6f' : '#ff9a8a', null, R.news);   // (6.11: the line the horn put up, made good)
  G.dirty = true;
}
// a raider who only stands off gives it up (3.2): a bowman with nobody of his band left standing to close for him, or
// the last of his band with no foe near him, for raid.standOff.t ticks, runs for home, flagged as he goes (14-view.js).
// Whoever runs and is out of sight is gone. Asked every 30 ticks, from hRaidFight
function hRaidStandOff(R) {
  const T = BALANCE_CONFIG.raid.standOff; if (R.sacked || R.paid) return;
  for (const u of R.units) {
    if (!hAlive(u)) continue; const q = u.sq;
    if (u.runs) { if (!u.onScreen && u.flee > 0) hRaidGone(u, R); continue; }
    if (u.flee > 0 || !q || !q.wb || q.wb.st === 'retreat' || q.wb.st === 'march') { u.offT = 0; continue; }
    const mates = q.units.filter(o => o !== u && hAlive(o) && !(o.flee > 0)), bow = !!HKIT[u.kit].shot;
    const off = bow ? !mates.some(o => !HKIT[o.kit].shot) : !mates.length && !hFoeNear(u, T.near);
    if (!off) { u.offT = 0; continue; } u.offT = (u.offT | 0) + 30; if (u.offT < T.t) continue;
    u.runs = 1; u.flee = 3600; u.tgt = null; u.fleeTo = null; if (u.st === 'wind') u.st = 'idle'; hPopAt(u.x, u.y - 30, 'HE GIVES IT UP', '#ffd35a');
  }
}
function hRaidFight(R) {
  const S = HS, c = HU.cmd, mid = hMid(), B = BALANCE_CONFIG.raid, K = B.sack; R.onT++; if (HU.t - R.atT > 40 && R.hold > 0) R.hold--;
  if (R.onT % 30) return; let alive = 0, seen = false, back = true;
  // it is over for them (sacked, paid, given up, or every band of them running): the last of them is off the field by
  // sack.out ticks after, seen or not a little later. A raid's bar never outlasts the raid
  for (const q of HQ.list) if (q.raid === R && q.wb && q.n > 0 && q.wb.st !== 'retreat') back = false; if (!R.groups.every(g => g.st === 'out')) back = false;
  if ((R.sacked || R.paid || R.leaving || back) && !R.endBy) { R.endBy = R.onT + K.out; for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q); }
  const P = B.rout;
  for (const u of R.units) {
    if (u.dead || u.gone) continue; const q = u.sq, h = q && q.home;
    if (u.rout) { const gap = hClaimGap(u.x, u.y); if ((gap > P.edge && !u.onScreen) || gap > P.far || HU.t - u.routT >= P.t - 30) { hRaidGone(u, R); continue; } }   // (4.15: routed means gone, within raid.rout.t)
    if (!u.rout && h && (u.flee > 0 || (q.wb && q.wb.st === 'retreat')) && hypot(u.x - h[0], u.y - h[1]) < 90) { hRaidGone(u, R); continue; }
    if (R.onT > 3600 && hypot(u.x - mid, u.y - 184) > hTownHalf() + 1000 && !(c && hDist(c, u) < 520)) { hRaidGone(u, R); continue; }
    if (R.endBy && R.onT > R.endBy && (!u.onScreen || R.onT > R.endBy + 600)) { hRaidGone(u, R); continue; }   // (no raid lasts for ever: whoever is still about has slipped away)
    alive++; if (u.onScreen) seen = true; if (!R.town && hOnClaim(u.x, u.y, 30)) R.town = 1;   // (town: they are in it, and from now do not follow the warden out of it. 64-waking.js)
  }
  hRaidStandOff(R);
  if (alive && seen && R.onT % 180 === 60 && !R.routed && !R.endBy) sfx('drum', 0);   // (their drum, while they still mean it)
  // the warden has hidden and let them: they have it soon, whatever stands in the way
  if (R.hide && !R.sacked && !R.paid && !R.leaving) { R.yieldT = (R.yieldT | 0) + 30; if (R.yieldT >= K.yield) hSack(R); }
  if (R.onT > B.giveUp && !R.leaving) { R.leaving = 1; for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q); }   // (a raid that has gone nowhere gives it up)
  if (!alive && R.groups.every(g => g.st === 'out')) hRaidEnd(R);
}
function hRaidTick() {
  const S = HS; for (const r of S.rivals) if (r.cd > 0) r.cd--;
  hTowerTick(); hGateTick(); hFireTick();
  { const d = hTownDay(); if (d !== S.dayN) { if (S.dayN && d > S.dayN) hNewDay(d); S.dayN = d; } }
  if (S.rest > 0) S.rest--; hTruceTick(); hEnvoyTick();   // (1.7, 1.10: a truce ends on its day but never in a raid; a rider owed comes once nothing else is up. 63-director.js)
  const R = S.raid;
  if (!R) { hDirectorTick(); return; }   // (whether one starts, and whose: 63-director.js)
  R.t++; for (const g of R.groups) if (g.st === 'march') { if (!(g.x === g.x && g.y === g.y) || R.t > 26000) { g.x = hGateX(g.side) + g.side * 240; g.y = 184; g.pi = g.pts.length; } hRaidMarch(R, g); }
  if (R.st === 'on') hRaidFight(R);
}

// ---------------- the other wardens, day by day ----------------
// each new morning: carts from what you hold, the others grow and quarrel, and now and then one sends a rider
function hNewDay(d) {
  const S = HS, live = S.rivals.filter(r => !r.out); let carts = 0; hLandDawn();   // (a town from before the land grew deep grows into it: 47-land.js)
  { const H = BALANCE_CONFIG.econ.hold; let f = 1; for (const r of S.rivals) if (r.out) { for (const k in H) hAdd(k, max(1, round(H[k] * f))); f *= BALANCE_CONFIG.econ.fall; carts++; } }   // (each beyond the first sends less: BALANCE_CONFIG.econ.fall)
  if (typeof hLandDay === 'function') carts += hLandDay(d);
  hPostDay(d);   // (each outpost sends a cart down the road, told of when it comes in: 60-explore.js)
  if (carts) hSay('Carts in from what you hold: ' + carts + (carts === 1 ? ' place sends' : ' places send') + ' its share.', '#7ddc6f');
  S.nightN = 0;   // (1.7: a new night's count of raids)
  S.rivals.forEach((r, i) => { if (r.out) { hHeldHome(r, ', free'); return; } const E = BALANCE_CONFIG.econ.rival; r.str = min(E.most, r.str + E.day); if (r.fade > 0) { const f = min(r.fade, E.fadeDay); r.str = max(E.floor, r.str - f); r.fade = max(0, r.fade - f); } if (r.grudge > 0) r.grudge = max(0, r.grudge - .5); });   // (a sack's gain fades, fadeDay a day; a truce ends in hTruceTick, never during a raid: 63-director.js. A hall that is yours holds nobody: one taken before that was so, or somebody brought there as it fell)
  if (live.length > 1 && Math.random() < .4) { const a = live[(Math.random() * live.length) | 0], rest = live.filter(r => r !== a), b = rest[(Math.random() * rest.length) | 0], win = Math.random() < a.str / (a.str + b.str); (win ? a : b).str = min(12, (win ? a : b).str + .3); (win ? b : a).str = max(1, (win ? b : a).str - .5); const t = a.n + ' of ' + a.hold + (win ? ' has raided ' + b.hold + ', and come away with carts.' : ' went against ' + b.hold + ', and was thrown back.'); hSay('Word on the road: ' + t, '#b9bdd0'); hNews(t); }
  if (live.length && Math.random() < .3) hRivalClears(fpick(live));
  hRidersDay(d);   // (4.10: no tribute is asked on the morning any more: a rider comes ahead of a band, or after a beating. 63-director.js)
  G.dirty = true;
}
function hAsk(title, col, lines, opts) { TOWN.ask = { title, col, lines, opts, t: 12, hold: 1 }; sfx('quest', 0); }   // (6.12: one rule, every question holds the game until it is answered (1-hearth.js hearthSpeed: 83-holds.js), so it is drawn whole at once, since nothing ticks. Callers from before still pass a fifth `hold`: it is not read)
function hRaidCallOff(R) {
  R.called = 1; R.leaving = 1; for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.fled += g.comp.length; }
  for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q); if (R.st !== 'on') { R.st = 'on'; R.onT = 0; }
}
// (1.7: no two truces end on the same day: 63-director.js hTruceEnd)
function hTruce(r, days) { r.truce = hTruceEnd(r, days); r.grudge = 0; r.owe = r.owe === 'terms' ? r.owe : null; r.termsT = 0; HU.truce[3 + HS.rivals.indexOf(r)] = 1; { const T = hTies(), i = HS.rivals.indexOf(r); T.meek = T.meek.filter(q => q !== i); } hHeldHome(r); if (HS.raid && HS.raid.ri === HS.rivals.indexOf(r) && !HS.raid.sacked) hRaidCallOff(HS.raid); hNews('Peace with ' + r.n + ' of ' + r.hold + ', until day ' + r.truce + '.', '#7ddc6f'); G.dirty = true; }
// one of the others has cleared a place near their own hall: it lies quiet a while, as if you had done it (and they took what was in it)
function hRivalClears(r) {
  const C = HC, st = C.sites[r.site]; if (!st) return; const R0 = C.regs[st.reg];
  const near = C.sites.filter(s => { const R = C.regs[s.reg]; return s.kind !== 'hold' && s.kind !== 'grove' && !R.home && abs(R.i - R0.i) <= 1 && abs(R.j - R0.j) <= 1 && !HSITE.live[s.id] && !hLandOf(s).own && !hGoalIsMine(s) && hSiteHeld(s).length > 0 && !HS.missions.some(M => M.site === s.id); });   // (5.7: never a place you cleared: one claim on a place, 93-goals.js)
  if (!near.length) return; const s = fpick(near), L = hLandOf(s); L.c = max(.01, r2(worldDays())); L.bu = 0; L.n = 0; L.left = null; if (hCastleOf(s)) L.lt = hCastleLtAll(hCastleOf(s)); r.str = min(12, r.str + .25);   // (and what was kept in it went home with them)
  const t = r.n + ' of ' + r.hold + ' has ' + (s.kind === 'den' ? 'hunted out ' : s.kind === 'camp' ? 'burned out ' : 'cleared ') + hSiteName(s) + ' in ' + C.regs[s.reg].name + '.'; hNews(t, '', [s.x, s.y]); if (HS.seen[s.reg]) hSay('Word on the road: ' + t, '#b9bdd0'); G.dirty = true;
}
function hTruceBreak(r) { if (!r.truce) return; r.truce = 0; delete HU.truce[3 + HS.rivals.indexOf(r)]; r.grudge += 3; hRelWhy(r, 'you broke the peace'); hSay('You have broken the peace with ' + r.n + ' of ' + r.hold + '. It will be remembered.', '#ff6b6b'); hNews('You broke the peace with ' + r.n + ' of ' + r.hold + '.', '#ff6b6b'); G.dirty = true; }
// a rider comes (63-director.js hEnvoyTick): the cards are built there (4.10). R: the band it rides ahead of, if any
function hEnvoy(r, kind, R) {
  if (!hQuestOn() && kind !== 'terms' && kind !== 'debt') return;   // (with quest popups off no rider comes to stop the game and ask: a band just comes on, and nothing is offered. The answer to terms you asked for, and a debt you agreed to, still come. 63-calm.js)
  if (kind === 'terms') return hTermsAnswer(r);   // (the answer to ASK FOR TERMS)
  if (kind === 'yield') return hRiderYield(r);   // (9.6: their lord abed, their steward yields the hall: 89-peace.js)
  if (kind !== 'debt' && hHeartGone(r)) return hRiderHeart(r, R);   // (9.6: a lord carried off three times: whatever the rider came for, a long peace or tribute)
  if (kind === 'cowed') return hRiderCowed(r);   // (after a crushing defeat they pay you)
  if (kind === 'peace') return hRiderPeace(r);   // (peace earned by a second beating)
  if (kind === 'meek') return hRiderMeek(r, R);   // (ahead of the band of a rival whose last band you broke)
  if (kind === 'debt') return hRiderDebt(r);   // (what is owed on terms comes due)
  return hRiderTribute(r, R);   // (a demand, ahead of their band)
}
// a warden's hold is taken: their people scatter, and its carts come to you
function hHoldTake(r) {
  const S = HS; if (r.out) return; r.out = 1; r.truce = 0; delete HU.truce[3 + S.rivals.indexOf(r)]; hAdd('ember', 8); hAdd('iron', 14); hAdd('relics', hTech('relicl') ? 4 : 2); hDirty(); hHeldHome(r, ', free');
  { const s = HC.sites && HC.sites[r.site], K = s && hCastleOf(s); if (s) hTrophy(s, K ? HCT_RANK[K.tier] : 3); }   // (its trophy: 45-tiers.js)
  if (S.raid && S.rivals[S.raid.ri] === r) { for (const q of HQ.list) if (q.raid === S.raid && q.wb) hRaidLeave(q); for (const g of S.raid.groups) if (g.st === 'march') g.st = 'out'; }
  G.banner = { keep: 1, text: r.hold.toUpperCase() + ' IS YOURS', sub: 'its fire burns for Hearthhold now. carts will come in each morning', t: 0 }; G.flash = .5; G.flashCol = '255,170,80'; sfx('shrine', 0); sfx('fire', 0); G.shake = max(G.shake, 2);
  hChron('You put out ' + r.n + "'s fire and light your own. " + cap1(r.hold) + ' is yours.', '#ffd35a'); hNews(cap1(r.hold) + ' has fallen to Hearthhold. ' + r.n + ' is a warden of nothing now.', '#ffd35a');
  if (S.rivals.every(q => q.out)) { G.banner = { keep: 1, text: 'THE COUNTRY IS YOURS', sub: 'every hall in it burns your fire', t: 0 }; say('There is no other warden left in this country. What is still out in the dark is only the dark.'); }
  { const s = HC.sites && HC.sites[r.site]; if (s) { const sp = hSiteParts(s).spot; hConquer(s, hCastleOf(s), sp[0] + 16, sp[1] + 4); } }   // (the land about it, its road, what it opens: 53-conquest.js)
}
const hLand = () => HS.rivals.filter(r => r.out).length;

// ---------------- the interface (called by 8-panels.js) ----------------
// the strip under the stock: a raid seen on the road, or one going on
// (kept plain, 63-calm.js: nothing while all is quiet or while nothing has been heard yet; once a raid is called, two
// skulls and how long until it comes, with an arrow on the side of the gate they make for, then how many are left, and the
// bar of the hold at the fire. No words: the way home from far off is in the pause menu, 64-waking.js)
function hRaidHud(c, y) {
  const S = HS, R = S && S.raid; if (!R || (R.st === 'march' && !R.seen)) return 0;
  const warn = R.st === 'march', left = warn ? ceil(hRaidEta1(R)) : 0;
  let n = 0; if (R.net) n = R.nLeft | 0; /* (told by the host: 98-together.js) */ else if (!warn) { for (const u of R.units) if (!u.dead && !u.gone && !u.rout) n++; for (const g of R.groups) if (g.st === 'march') n += g.comp.length; }   // (4.15: those running for the road are gone already)
  const s = warn ? floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : String(n), w = textW(s) + 20, pad = warn ? 17 : 8, x = hTopMid(w + pad * 2) + pad, pulse = warn && (G.time >> 4) & 1;   // (x: in the middle, or clear of the task at hand: 8-panels.js)
  const K = BALANCE_CONFIG.raid.sack, hold = !warn && R.hold > 0 && !R.sacked ? clamp(R.hold / K.hold, 0, 1) : 0, hh = hold ? 21 : 14;   // (4.12: the hold at the fire, a thick bar of its own under the count)
  hPlate(c, x - 8, y, w + 16, hh, 'hud', '#ff6b6b'); if (pulse || (hold > .5 && (G.time >> 3) & 1)) { c.fillStyle = 'rgba(255,90,70,.16)'; c.fillRect(x - 8, y, w + 16, hh); }
  c.drawImage(HUI_IC.skull, x - 3, y + 3); c.drawImage(HUI_IC.skull, x + w - 5, y + 3); textC(c, s, x + w / 2, y + 4, '#ffd9c0', 1, textS);
  if (warn) for (const sd of [-1, 1]) if (R.two || sd === R.side) hRaidWay(c, sd < 0 ? x - 11 : x + w + 10, y + 7, sd);
  if (hold) { hBar(c, x + 4, y + 13, w - 8, 5, hold, hold > .8 ? '#ff4a3a' : '#ff6b6b', { dark: '#5c1e1a' }); for (const a of BALANCE_CONFIG.raid.alert.at) { c.fillStyle = '#ffd9c0'; c.fillRect(x + 4 + round((w - 8) * a), y + 12, 1, 7); } }
  return hh + 4;
}
// a small red arrow, its foot at (x, y), pointing west (sd -1) or east (1)
function hRaidWay(c, x, y, sd) { for (const m of [1, 0]) { c.fillStyle = m ? INK : '#ff6b6b'; for (let i = -m; i < 4 + m; i++) { const r = min(3 + m, 3 - i + m); c.fillRect(x + sd * i, y - r, 1, r * 2 + 1); } } }
// (4.1) the bell rings, wherever the warden is, once a raid is called and the first of them is raid.warn.bell seconds off
function hRaidBellDue() { const R = HS && HS.raid; return !!(R && R.seen && R.st === 'march' && !R.called && hRaidEta1(R) <= BALANCE_CONFIG.raid.warn.bell); }
// (4.1) the minimap: each band on its road, as a red arrow pointing the way it goes, and the road it has still to come by
// in a dotted line to the gate, as far as that ground has been seen (the black of the map gives no road away). Before the
// horn, dim and still; once called, bright, the arrow blinking
function hRaidMini(c, P, inb, b) {
  const R = HS.raid; if (!R) return;
  for (const g of R.groups) {
    if (g.st !== 'march') continue; const seen = !!R.seen, p = P(g.x, g.y), nx = g.pts[min(g.pi, g.pts.length - 1)], a = atan2(nx[1] - g.y, nx[0] - g.x) || 0;
    c.fillStyle = seen ? 'rgba(255,107,107,.55)' : 'rgba(255,107,107,.25)'; let x = g.x, y = g.y, k = 0;
    for (let i = g.pi; i < g.pts.length; i++) { const q = g.pts[i], d = hypot(q[0] - x, q[1] - y); for (let s = 0; s < d; s += 32) { if (++k % 3) continue; const X = x + (q[0] - x) * s / d, Y = y + (q[1] - y) * s / d, m = P(X, Y); if (inb(m) && (hTech('maps') || hFogSeen(X, Y))) c.fillRect(m[0], m[1], 1, 1); } x = q[0]; y = q[1]; }
    if (!inb(p) || (seen && !b)) continue; const ca = cos(a), sa = sin(a), pt = (f, s) => [round(p[0] + ca * f - sa * s), round(p[1] + sa * f + ca * s)];
    c.fillStyle = INK; for (const [f, s] of [[3, 0], [2, 0], [1, -1], [1, 1], [0, -2], [0, 2], [0, 0], [-1, 0], [-2, 0]]) { const q = pt(f, s); c.fillRect(q[0] - 1, q[1] - 1, 3, 3); }
    c.fillStyle = seen ? '#ff6b6b' : '#a0605a'; for (const [f, s] of [[3, 0], [2, 0], [1, -1], [1, 0], [1, 1], [0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-1, 0], [-2, 0]]) { const q = pt(f, s); c.fillRect(q[0], q[1], 1, 1); }
  }
}
// (4.2, 4.12) in the world, over everything: a ring at what each band makes for, a few seconds after it is said; and the
// hold at the fire, an arc that fills as they stand there, with its share in words (14-view.js hOverDraw)
function hRaidOverDraw(c) {
  const R = HS && HS.raid; if (!R) return; const t = HU.t, A = BALANCE_CONFIG.raid.alert;
  // (no ring and no words at what each band makes for: where they go is seen by watching them. 63-calm.js)
  if (R.hold > 0 && !R.sacked && R.st === 'on') {
    const k = clamp(R.hold / BALANCE_CONFIG.raid.sack.hold, 0, 1), x = hMid(), y = HPLAN.fire + 4, r = 26, hot = k > A.at[1], b = (t >> (hot ? 2 : 3)) & 1;
    c.lineWidth = 3; c.strokeStyle = 'rgba(18,13,31,.7)'; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.stroke();
    c.strokeStyle = hot && b ? '#ffd35a' : '#ff4a3a'; c.beginPath(); c.arc(x, y, r, -PI / 2, -PI / 2 + PI * 2 * k); c.stroke(); c.lineWidth = 1;   // (the arc alone: no words. 63-calm.js)
  }
}
// a road's end chosen: its wall and gate
function hCardGate(c, x, y, w, h, side) {
  const g = hGateOf(side), N = HGATE[g.lv + 1], s = hearthSprite('gate', max(1, g.lv), 0), pw = 74, tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21, ring = hWallLv() > 0;
  hPlate(c, x + 8, y + 9, pw, h - 30, 'inset'); if (!g.lv) c.globalAlpha = .4; hThumb(c, s, x + 11, y + 12, pw - 6, h - 37); c.globalAlpha = 1; hPips(c, x + 8 + round((pw - 16) / 2), y + h - 16, HGATE.length - 1, g.lv, HUI.gold);
  drawText(c, g.lv ? ['', 'TIMBER GATE', 'STONE GATE', 'GATEHOUSE'][g.lv] + (g.down ? ': BROKEN THROUGH' : '') : g.up ? 'GOING UP: ' + floor(g.b * 100) + '%' : 'OPEN: NOTHING STANDS IN THE WAY', tx, y + 9, g.down ? HUI.bad : g.lv ? HUI.dim : g.up ? HUI.gold : '#ffb0a6'); let ly = y + 21;
  wrapText(g.lv ? (g.down ? 'Broken through. It mends out of the wood store once nobody is at it, by night too while no foe is near. Hold ' + hKeyE() + ' at it to help.' : 'Whoever comes down this road must break it first. Your own people pass, and those behind the wall are hard to hit from outside it.') : ring ? 'The palisade stands, but this road runs straight through it. A gate here would shut the ring.' : 'Nothing stands between this road and the street. A gate brings a palisade round the whole town with it.', tw).slice(0, 3).forEach(l => { drawText(c, l, tx, ly, HUI.dim); ly += 9; });
  if (g.lv) { const bw = min(110, tw - 64); c.drawImage(HUI_IC.heart, tx, ly + 2); hBar(c, tx + 11, ly + 3, bw, 4, g.hp / HGATE[g.lv].hp, g.down ? '#ff6b6b' : HUI.gold, { shine: !g.down }); const hs = round(g.hp) + ' of ' + HGATE[g.lv].hp; drawText(c, hs, tx + 17 + bw, ly + 2, HUI.text);
    const M = hGateMendNow(side < 0 ? 'w' : 'e'), ml = M && M.k !== 'struck' ? (M.on ? 'MENDING ' + M.pct + '%' : 'MENDING WAITS') : '', mx = tx + 23 + bw + textW(hs);   // (5.20: on its row if there is room, else under it: 91-builders.js)
    if (ml && mx + textW(ml) <= x + w - 10) drawText(c, ml, mx, ly + 2, M.on ? '#7ddc6f' : '#ffb070'); else if (ml && ly + 22 < by) drawText(c, ml, tx + 11, ly + 12, M.on ? '#7ddc6f' : '#ffb070'); }
  if (N) { const why = hGateWhy(side); hRaiseRow(c, tx, by, x + w - 10 - tx, ['BUILD A GATE', 'IN STONE', 'A GATEHOUSE'][g.lv], ['GATE', 'STONE', 'GATEHOUSE'][g.lv], N.c, () => hGateLay(side), { off: !!why, main: !why, icon: HUI_IC.up, why, tag: 'btn:gate', tip: [[N.n, HUI.gold, HUI_IC.up], [['they must break it before they are in the street', 'stone: fire does nothing to it, and it takes three times the breaking', 'two towers and a portcullis: twice the breaking again, and a bowman on the tall one. the walls are battlemented all round'][g.lv], HUI.dim]] }); }
  else drawText(c, 'as strong as a gate gets', tx, by + 4, HUI.gold);
}
// the looks of those who come: four sets of colours (three wardens' and the roads' own outlaws), each with a foot soldier, a brute, a runner and a captain
function hRaidLooks() {
  HRSK = SK.length;
  const heads = [['..mmm..', '.mmmmm.', 'mmmmmmm', '.mkkyk.', '.kkkkk.', '..kkk..'], ['.hhhhh.', 'hhhhhhh', 'hsssssh', '.ssyys.', '.sbbbs.', '..bbb..'], ['..ccc..', '.ccccc.', 'ccccccc', 'cckkyc.', '.ckkkc.', '..ccc..'], ['m.mmm.m', 'mmmmmmm', 'mmMMMmm', '.mkyym.', '.mkkkm.', '..mmm..']];
  HRCOL.forEach((q, ci) => heads.forEach((rows, k) => {
    const pal = { m: '#4a4452', M: '#8b8fa5', k: '#2a2230', y: '#ff7a2a', h: '#2a2019', s: '#c98a64', b: '#3a2a22', c: q[1] };
    const torso = k === 3 ? { C: '#4a4452', c: '#6a6478', d: '#2e2a36', e: q[0], b: '#1d131b' } : { C: q[1], c: q[0], d: '#2a2230', e: '#1d131b', b: '#1d131b' };
    SK[HRSK + ci * 4 + k] = folk(rows, pal, -3, -6, torso, LIMBS('#2e2a36', '#231f2a', '#17121f', k === 3 ? '#6a6478' : q[0], k === 3 ? '#4a4452' : q[1], '#c98a64', '#a87050'), k === 3 ? [q[0], q[1]] : null);
  }));
}
