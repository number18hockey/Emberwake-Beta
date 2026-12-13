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
const HWALL = { n: 100, s: 270 };   // the lines the north and the south wall stand on
const hSideW = s => s < 0 ? 'west' : 'east';
let HRSK = 40;

// ---------------- kept with the town ----------------
function hRaidBlank() { return { rivals: [], raid: null, nextRaid: 0, gate: { w: { lv: 0, hp: 0 }, e: { lv: 0, hp: 0 } }, raids: 0, won: 0, dayN: 0 }; }
function hRaidLoad(S, d) {
  if (!S || !d) return;
  if (Array.isArray(d.rivals)) for (const q of d.rivals.slice(0, 6)) { if (!q || typeof q.n !== 'string' || !HRT[q.trait]) continue; const has = isFinite(q.site); S.rivals.push({ n: q.n.slice(0, 12), hold: String(q.hold || 'the road').slice(0, 20), trait: q.trait, str: clamp(num(q.str, 1), 1, 12), col: clamp(q.col | 0, 0, 2), beat: max(0, q.beat | 0), site: has ? q.site | 0 : -1, out: has && q.out ? 1 : 0, cd: max(0, q.cd | 0), grudge: max(0, num(q.grudge, 0)), truce: has ? max(0, num(q.truce, 0)) : 0, asked: max(0, num(q.asked, 0)), peace: q.peace ? 1 : 0, owe: typeof q.owe === 'string' ? q.owe : null, cowed: max(0, q.cowed | 0), down: max(0, q.down | 0), capN: HRCAPN.includes(q.capN) ? q.capN : '', capScar: max(0, q.capScar | 0), capDown: max(0, q.capDown | 0), capBack: q.capBack ? 1 : 0, scar: max(0, q.scar | 0), lordBack: q.lordBack ? 1 : 0, fade: max(0, num(q.fade, 0)), termsT: q.termsT > 0 ? HU.t + (q.termsT | 0) : 0, termsP: q.termsP && typeof q.termsP === 'object' ? q.termsP : null }); }   // (1.7, 1.10: the director's fields)
  S.rest = max(0, d.rest | 0); S.sacks = max(0, d.sacks | 0); S.lastRi = isFinite(d.lastRi) ? d.lastRi | 0 : -1; S.lastN = max(0, d.lastN | 0); S.nightN = max(0, d.nightN | 0); S.lit = d.lit || d.raids > 0 ? 1 : 0;
  for (const s of ['w', 'e']) { const g = d.gate && d.gate[s]; if (g) { const lv = clamp(g.lv | 0, 0, HGATE.length - 1); S.gate[s] = { lv, hp: lv ? clamp(num(g.hp, 0), 0, HGATE[lv].hp) : 0, down: lv && !(g.hp > 0) ? 1 : 0 }; } }
  S.raids = max(0, d.raids | 0); S.won = max(0, d.won | 0); S.dayN = max(0, d.dayN | 0);
  S.nextRaid = max(0, d.nextRaid | 0); if (d.raidOn) S.nextRaid = 900;   // (left in the middle of one: they come again soon)
  for (const k in S.lots) { const q = d.lots && d.lots[k]; if (q && q.fire) S.lots[k].fire = 1; }
}
function hRaidSave() { const S = HS; return { rivals: S.rivals.map(r => ({ n: r.n, hold: r.hold, trait: r.trait, str: r1(r.str), col: r.col, beat: r.beat, site: r.site, out: r.out, cd: r.cd | 0, grudge: r1(r.grudge), truce: r.truce, asked: r.asked, peace: r.peace, owe: r.owe || 0, cowed: r.cowed | 0, down: r.down | 0, capN: r.capN || '', capScar: r.capScar | 0, capDown: r.capDown | 0, capBack: r.capBack | 0, scar: r.scar | 0, lordBack: r.lordBack | 0, fade: r1(r.fade || 0), termsT: r.termsT > 0 ? max(1, r.termsT - HU.t) : 0, termsP: r.termsP || 0 })), rest: S.rest | 0, sacks: S.sacks | 0, lastRi: S.lastRi === undefined ? -1 : S.lastRi, lastN: S.lastN | 0, nightN: S.nightN | 0, lit: S.lit | 0, gate: { w: { lv: S.gate.w.lv, hp: round(S.gate.w.hp) }, e: { lv: S.gate.e.lv, hp: round(S.gate.e.hp) } }, raids: S.raids, won: S.won, dayN: S.dayN, nextRaid: S.nextRaid | 0, raidOn: S.raid ? 1 : 0 }; }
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
const hGateOf = side => HS.gate[side < 0 ? 'w' : 'e'], hGateX = side => hMid() + side * (hTownHalf() + 8);
const hGateUp = side => { const g = hGateOf(side); return g.lv > 0 && !g.down; };
const hWallLv = () => max(HS.gate.w.lv, HS.gate.e.lv);
// ---------------- a rival's captain (3.5) ----------------
// the captain rides only once the town has a wall, or from siege.captain.raid.day on; never while the rival and the captain are both laid up
const hRaidCapOk = rv => (hWallLv() > 0 || hTownDay() >= BALANCE_CONFIG.siege.captain.raid.day) && (hLordUp(rv) || !(rv.capDown > hTownDay()));
// the captain's name: one of HRCAPN, the same for that rival every time (a rival kept from before this was asked gets one now)
function hCapName(rv) { if (!rv.capN) { const i = HS.rivals.indexOf(rv); let k = 0; for (const ch of rv.n) k = (k * 31 + ch.charCodeAt(0)) | 0; rv.capN = HRCAPN[(abs(k) + max(0, i) * 5) % HRCAPN.length]; } return rv.capN; }
// who leads: the rival, or, while they are laid up, their captain by name
const hRaidCapWho = rv => hLordUp(rv) ? rv.n : hCapName(rv) + ', ' + rv.n + "'s captain";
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
function hGateWhy(side) { const g = hGateOf(side), N = HGATE[g.lv + 1]; if (!N) return 'as strong as it gets'; if (HS.fire < (N.fire || 2)) return hNeedFire(N.fire || 2); if (hRaidOn()) return 'not while they are at it'; const lack = hLack(N.c); return lack ? 'not enough ' + lack : ''; }
function hGateRaise(side) {
  if (hGateWhy(side)) { sfx('deny'); return false; } const g = hGateOf(side), first = !hWallLv(); g.lv++; hPay(HGATE[g.lv].c); g.hp = HGATE[g.lv].hp; g.down = 0;
  hSay(first ? 'A palisade goes up round the town, with a gate on the ' + hSideW(side) + ' road. The other road is still open.' : g.lv > 2 ? 'A gatehouse stands over the ' + hSideW(side) + ' road: two towers and a portcullis, and battlements along the walls.' : 'The ' + hSideW(side) + ' gate stands: ' + (g.lv > 1 ? 'stone' : 'timber') + '.', '#ffd35a'); sfx('craft', 0); hDirty(); TOWN.bkey = ''; return true;
}
// what hacks at a gate, and how much of the blow it feels: axes and clubs break one, fire eats timber, and swords do next to nothing
function hGateBlockHurt(b, dmg, u) { const K = u ? u.kit : 'fist', lv = hGateOf(b.side).lv; hGateHurt(b.side, dmg * (K === 'axe' || K === 'maul' ? .7 : K === 'club' || K === 'gore' ? .45 : K === 'torch' ? (lv > 1 ? .15 : 1.5) : .2), u); }
function hGateHurt(side, d, u) {
  const g = hGateOf(side), S = HS; if (!g.lv || g.down) return; g.hp -= d / hTreeGateK(); g.flash = 5; g.hitT = HU.t;
  if (u && u.team !== 0 && !S.told.gate && HKIT[u.kit].heavy) { S.told.gate = 1; say('Swords do little to a gate. It is their axes that break one: mark the one who carries it (' + (mobileDevice ? "touch a squad's row" : 'hold Q') + ', STRIKE THAT ONE) and the gate stands longer.'); }
  if (g.hp <= 0) { g.hp = 0; g.down = 1; const b = HC.gates[side < 0 ? 1 : 2]; if (b) b.open = true; hRaidNote('gate', hSideW(side)); hSay('The ' + hSideW(side) + ' gate is down!', '#ff6b6b'); sfx('brk', 0); G.shake = max(G.shake, 4); hFx('burst', hGateX(side), 184, { life: 22 }); G.dirty = true; }
}
// by day, with nobody at it, a gate is mended out of the wood store; it shuts again once a quarter of it stands
// (and whoever is free mends it as fast again, by hand: 42-townlife.js)
function hGateTick() {
  const S = HS; if (HU.t % 12 || hRaidOn() || G.dn < .3) return;
  for (const s of ['w', 'e']) { const g = S.gate[s]; if (!g.lv || g.hp >= HGATE[g.lv].hp || HU.t - (g.hitT | 0) < 600) continue; hGateMendStep(s); }
}
// a gate mended by one: a piece of wood from the store for every twenty; hung again once a quarter of it stands
function hGateMendStep(s) {
  const S = HS, g = S.gate[s]; if (!g.lv || g.hp >= HGATE[g.lv].hp) return false;
  if (g.hp % 20 < 1) { if (S.stock.wood < 1) return false; S.stock.wood--; }
  g.hp = min(HGATE[g.lv].hp, g.hp + 1);
  if (g.down && g.hp > HGATE[g.lv].hp * .25) { g.down = 0; const b = HC.gates[s === 'w' ? 1 : 2]; if (b) b.open = false; hSay('The ' + (s === 'w' ? 'west' : 'east') + ' gate is hung again.', '#7ddc6f'); }
  return true;
}
// what cannot be walked through (10-country.js asks): the ring, and a gate across each road that has one
function hWallBlocks() {
  const lv = hWallLv(); if (!lv) return; const mid = hMid(), X = hTownHalf() + 8;
  hBlock(mid - X - 3, HWALL.n - 2, mid + X + 3, HWALL.n + 2, { thin: 1, wall: 1 }); hBlock(mid - X - 3, HWALL.s - 2, mid + X + 3, HWALL.s + 2, { thin: 1, wall: 1 });
  for (const sg of [-1, 1]) {
    const x = mid + sg * X, g = hGateOf(sg); hBlock(x - 3, HWALL.n - 2, x + 3, 167.5, { thin: 1, wall: 1 }); hBlock(x - 3, 200.5, x + 3, HWALL.s + 2, { thin: 1, wall: 1 });
    if (g.lv > 0) hBlock(x - 3, 168, x + 3, 199.5, { g: sg < 0 ? 1 : 2, own: 0, open: !!g.down, side: sg, hurt: hGateBlockHurt });
  }
}
// an arrow shot from outside at someone inside: where it would meet the wall, or null if nothing stands in its way
function hWallCross(sx, sy, tx, ty) {
  if (!HS || !hWallLv()) return null; const mid = hMid(), X = hTownHalf() + 8, x0 = mid - X, x1 = mid + X, y0 = HWALL.n, y1 = HWALL.s;
  const inS = sx > x0 && sx < x1 && sy > y0 && sy < y1, inT = tx > x0 && tx < x1 && ty > y0 && ty < y1; if (inS || !inT) return null;
  let t = 0, wx = 0; const dx = tx - sx, dy = ty - sy;
  if (dx) { for (const x of [x0, x1]) { const k = (x - sx) / dx; if (k > t && k <= 1) { const y = sy + dy * k; if (y >= y0 && y <= y1) { t = k; wx = x; } } } }
  if (dy) { for (const y of [y0, y1]) { const k = (y - sy) / dy; if (k > t && k <= 1) { const x = sx + dx * k; if (x >= x0 && x <= x1) { t = k; wx = 0; } } } }
  if (!t) return null; const px = sx + dx * t, py = sy + dy * t;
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
function hSetFire(key) { const L = HS.lots[key]; if (!L || L.fire || L.lv < 1) return; L.fire = 1; L.out = 0; L.bucket = 0; hSay('The ' + hDef(L).n.toLowerCase() + ' is burning!', '#ff6b6b'); sfx('fire', 0); G.dirty = true; if (!HS.told.burn) { HS.told.burn = 1; say('A building alight loses a level if it is left. Go to it and beat it out (' + (mobileDevice ? 'USE' : 'E') + '), or choose it and order a bucket line.'); } }
function hPutOut(key, by) { const L = HS.lots[key]; if (!L || !L.fire) return; L.fire = 0; L.out = 0; L.bucket = 0; hSay((by || 'The fire at the ' + hDef(L).n.toLowerCase()) + (by ? ' beat out the fire at the ' + hDef(L).n.toLowerCase() + '.' : ' is out.'), '#7ddc6f'); sfx('heal', 0); G.dirty = true; }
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
  const E = BALANCE_CONFIG.econ.raid, size = max(E.min, round(clamp(round(E.base + rv.str * E.str + S.fire * E.fire + min(E.armyMost, S.army.length) * E.army + min(E.wonMost, S.won) * E.won + rv.grudge * E.grudge), E.min, E.most) * hRaidSizeK())) * (wantN ? 0 : 1) + (wantN | 0), G1 = [], G2 = [];   // (hRaidSizeK: the Last Hearth, a blood moon, a realm made new: 61-modes.js, 62-endgame.js)   // (BALANCE_CONFIG.econ: no longer without end)
  // which road: their own; but the sly, and thieves, take whichever is not shut
  // (a road held by a stronghold of yours is not one they can come down: they go round by the other. 53-conquest.js)
  let side = hFlankHeld(from) ? -from : from; if ((tr === 'sly' || k === 'thieves') && hGateUp(side) && !hGateUp(-side) && !hFlankHeld(-side)) side = -side;
  if (k === 'pincer' && hFlankHeld(-side)) k = 'assault';
  if (k === 'probe') { const n = wantN ? wantN : max(3, round(size * .5)); for (let i = 0; i < n; i++) G1.push(i % 3 === 2 ? 'archer' : i % 2 ? 'spear' : 'brute'); }
  else if (k === 'thieves') { const n = clamp(round(size * .5), 2, 5); for (let i = 0; i < n; i++) G1.push('thief'); G1.push('brute', 'spear'); }
  else if (k === 'fire') { const n = clamp(round(size * .35), 2, 4); for (let i = 0; i < size - n; i++) G1.push(i % 4 === 3 ? 'archer' : i % 2 ? 'shield' : 'brute'); for (let i = 0; i < n; i++) G1.push('torch'); }
  else {
    const two = k === 'pincer', n1 = two ? ceil(size * .55) : size;
    const capOk = hRaidCapOk(rv); for (let i = 0; i < n1; i++) G1.push(i === 0 && size >= 5 && capOk ? 'captain' : i % 4 === 3 ? 'archer' : i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'brute' : 'shield');
    if (two) for (let i = 0; i < size - n1 + 1; i++) G2.push(i % 3 === 2 ? 'archer' : i % 2 ? 'brute' : 'shield');
  }
  const grp = (sd, comp, wait) => { const [fx, fy] = hSiteDoor(st), tx = hGateX(sd) + sd * 70, P = hPath(fx, fy, tx, 184, { team, most: BALANCE_CONFIG.world.raidSearch[HC.cv] || 60000 }) || [[tx, 184]]; return { side: sd, comp, wait, st: 'march', x: fx, y: fy, pts: [[fx, fy], ...P], pi: 1 }; };
  const groups = [grp(side, G1, 0)]; if (G2.length) groups.push(grp(-side, G2, 240));
  return { k, ri, side, two: G2.length ? 1 : 0, tier: hTier(rv), groups, t: 0, onT: 0, st: 'march', n0: G1.length + G2.length, dead: 0, fled: 0, seen: 0, hold: 0, atT: -999, took: {}, units: [], sq: [], cap: null, routed: 0, sacked: 0, night: night ? 1 : 0, log: { down: [], saved: [], fell: [], prom: [], burned: [], gate: [] } };
}
// (the tests, and the war table's word of it: start one now)
function hRaidStart(wantK, wantRi, wantN) { const R = hRaidPlan(wantK, wantRi, wantN); if (R) { HS.raid = R; hRaidBegan(R); } return R; }   // (wantN: how many, for the director's probe of two)
function hRaidEta(R) { let far = 0; for (const g of R.groups) { if (g.st !== 'march') continue; let d = g.wait * .85, x = g.x, y = g.y; for (let i = g.pi; i < g.pts.length; i++) { d += hypot(g.pts[i][0] - x, g.pts[i][1] - y); x = g.pts[i][0]; y = g.pts[i][1]; } far = max(far, d - 280); } return max(0, far / .85 / 60); }
function hRaidHorn(R) {
  const S = HS, rv = S.rivals[R.ri], tower = !!hKindOn('tower') || hSanctWatch(); R.seen = 1;
  sfx('horn', 0); sfx('howl', 0); G.shake = max(G.shake, 1.5);
  G.banner = { text: tower ? HRAID_N[R.k] : 'A HORN ON THE ROAD', sub: tower ? rv.n + ' of ' + rv.hold + ', ' + R.n0 + ' strong, from the ' + (R.two ? 'west and the east' : hSideW(R.side)) : 'something is coming from the ' + hSideW(R.side) + '. no watchtower: no knowing what', t: 0, now: 1 };
  if (tower) G.banner.sub += '. ' + hRaidOddsLine(R);   // (1.5: how it would go, from the numbers the fight uses, when the watch can count them: 66-odds.js)
  hSay(tower ? 'The watch calls it: ' + rv.n + ' of ' + rv.hold + ' is on the ' + hSideW(R.side) + ' road, ' + R.n0 + ' strong.' : 'A horn. Something is coming down the ' + hSideW(R.side) + ' road.', '#ff9a8a');
  hRaidAlert(R);   // (far from home: how far it is and which way, and the way back offered. 64-waking.js)
  if (!S.told.raid) { S.told.raid = 1; say('They have seen your light. Squads at their posts stand to the road it comes by. ' + (mobileDevice ? "Touch a squad's row to give it an order; COMMAND shows" : 'Hold Q to give an order; TAB shows') + ' the whole field from above, and slows the day while you look.'); }
}
// a marching band, a step further along its road
function hRaidMarch(R, g) {
  if (g.wait > 0) { g.wait--; return; } let sp = .85; const P = g.pts, c = HU.cmd;
  while (sp > 0 && g.pi < P.length) { const p = P[g.pi], d = hypot(p[0] - g.x, p[1] - g.y); if (d <= sp) { g.x = p[0]; g.y = p[1]; g.pi++; sp -= d; } else { g.x += (p[0] - g.x) / d * sp; g.y += (p[1] - g.y) / d * sp; sp = 0; } }
  if (!R.seen && hypot(g.x - hMid(), g.y - 184) < hSpot() * hDiffK('warn')) hRaidHorn(R);   // (heard sooner on EASY, later on HARD: 73-difficulty.js)
  // near the town, or near you: they are there in the flesh
  if (g.pi >= P.length || hypot(g.x - hGateX(g.side), g.y - 184) < 280 || (c && c.st !== 'down' && hypot(c.x - g.x, c.y - g.y) < 420)) hRaidOut(R, g);
}
function hRaidOut(R, g) {
  const S = HS, rv = S.rivals[R.ri], team = 3 + R.ri, mid = hMid(), dir = atan2(184 - g.y, hGateX(g.side) - g.x); g.st = 'out';
  // home: back along the way they came, a good bowshot and more
  let hx = g.x, hy = g.y, left = 640; for (let i = g.pi - 1; i >= 0 && left > 0; i--) { const p = g.pts[i], d = hypot(p[0] - hx, p[1] - hy) || 1; if (d >= left) { hx += (p[0] - hx) / d * left; hy += (p[1] - hy) / d * left; left = 0; } else { hx = p[0]; hy = p[1]; left -= d; } }
  const make = (list, wb, o) => {
    if (!list.length) return; const q = hSquad(Object.assign({ team, dl: 1 + R.tier, brain: hWarband, home: [hx, hy], col: HRCOL[rv.col][0], raid: R, wb: Object.assign({ trait: rv.trait, st: 'idle' }, wb), onBreak: hRaidBroke, onHome: hRaidHome, ax: g.x, ay: g.y, dir, kids: R.sq }, o));
    list.forEach((cls, i) => { const u = hRaider(cls, g.x + ((i * 37) % 44) - 22, g.y + ((i * 53) % 32) - 16, team, rv.col, rv.str, R.tier, { raid: R, onDie: hRaiderDie, name: cls === 'captain' ? hRaidCapWho(rv) : cls === 'thief' ? 'a thief' : cls === 'torch' ? 'a fire-raiser' : rv.n + "'s " + cls, ang: dir }); if (cls === 'captain') hRaidCapUp(rv, u, R); if (u.cap) { q.cap = u; R.cap = u; } if (o && o.each) o.each(u); hJoin(q, u); R.units.push(u); });
    q.cx = g.x; q.cy = g.y; R.sq.push(q);
  };
  const main = g.comp.filter(c => c !== 'thief' && c !== 'torch'), th = g.comp.filter(c => c === 'thief'), to = g.comp.filter(c => c === 'torch');
  make(main, { trait: R.k === 'probe' || th.length ? 'wary' : rv.trait, goal: [mid + g.side * 28, HPLAN.walk] }, { onThere: hRaidAtFire });
  if (th.length) { const d = hStoreDoor(mid + g.side * 60); make(th, { trait: 'wary', goal: [d[0], d[1] + 6], see: 46 }, { onThere: hThievesThere, light: 1, pace: 1.15 }); }
  if (to.length) { const key = hBurnPick(mid + g.side * hTownHalf()); if (key) make(to, { trait: 'cruel', goal: hBurnSpot(key), see: 70, key, n: 0 }, { onThere: hTorchThere, light: 1, each: u => { u.burnKey = key; } }); else make(to, { trait: rv.trait, goal: [mid + g.side * 28, HPLAN.walk] }, { onThere: hRaidAtFire }); }
  if (R.st !== 'on') { R.st = 'on'; R.onT = 0; if (!R.seen) hRaidHorn(R); sfx('horn', 0); sfx('drum', 0); }
}
// what each band does once it stands where it was bound, with nobody there to stop it
function hRaidAtFire(q) { const R = q.raid, W = q.wb; if (!R || R.sacked || R.paid || hypot(q.cx - W.goal[0], q.cy - W.goal[1]) > 74) return; R.atT = HU.t; R.hold += 15; if (R.hold > BALANCE_CONFIG.raid.sack.hold) hSack(R); }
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
function hRaidBroke(q) { const R = q.raid, rv = R && HS.rivals[R.ri]; if (!R || R.routed) return; R.routed = 1; hSay('They are breaking: ' + rv.n + "'s people run for the road.", '#ffd35a'); sfx('horn', 0); }
function hRaidHome(q) { for (const u of q.units) if (!u.dead && !u.gone) { u.gone = true; if (q.raid) q.raid.fled++; } }
function hRaiderDie(u, by) {
  const R = u.raid, S = HS; if (!R) return; R.dead++; hAnswerPass(u);   // (one who was answering the caster: another takes it up. 77-answer.js)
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
function hSackTake(p) {
  const S = HS, at = S.folk.filter(f => !f.out); if (S.folk.length <= 4 || !at.length || Math.random() >= p) return '';
  const f = at[at.length - 1]; S.folk.splice(S.folk.indexOf(f), 1); hAssign(); return f.n;
}
function hSack(R) {
  const S = HS, rv = S.rivals[R.ri], K = BALANCE_CONFIG.raid.sack; R.sacked = 1; R.lost = {};
  for (const r of HRES) { const left = floor(S.stock[r] * (1 - K.share)), n = round(S.stock[r] - left); if (n > 0) R.lost[r] = n; S.stock[r] = left; }
  S.fuel = 0; S.low = 1; S.doused = 2400;
  R.hurt = K.burn > 0 ? hSackBurn(R) : null; R.taken = hSackTake(K.taken);
  const what = HRES.filter(r => R.lost[r] > 0).map(r => R.lost[r] + ' ' + r);
  hSay(rv.n + "'s people have the hearth. They take what they want and put the fire out." + (R.hurt ? (R.hurt.how === 'gutted' ? ' The ' + R.hurt.n + ' is gutted.' : ' The ' + R.hurt.n + ' is alight.') : '') + (R.taken ? ' ' + R.taken + ' is carried off down the road.' : ''), '#ff6b6b');
  G.banner = { text: 'THE HEARTH IS SACKED', sub: (what.length ? what.slice(0, 3).join(', ') + (what.length > 3 ? ' and more' : '') + ' gone down the road' : 'there was nothing in the store to take') + ', and the fire is out', t: 0 }; sfx('roar', 0); G.shake = max(G.shake, 5); G.dirty = true;
  for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q);
}
// the telling of it, once it is over: a card with the names in it (8-panels.js draws it; it waits for the banner to pass)
function hReport(title, col, lines, wait) { const Rp = { t: wait === undefined ? -150 : -wait, title, col, lines: lines.filter(Boolean) }; if (TOWN.report && TOWN.repq.length < 4) TOWN.repq.push(Rp); else TOWN.report = Rp; }
function hRaidEnd(R) {
  const S = HS, rv = S.rivals[R.ri], won = !R.sacked && !R.paid && (R.dead >= R.n0 * .5 || R.routed || R.fled < 1), L = R.log, iron = round(R.dead * 2 * hVocK('spoils')), emb = round((R.dead + (R.cap && R.cap.dead ? 5 : 0)) * hVocK('spoils'));   // (a lord's men strip the field the cleaner: 61-modes.js)
  for (const a of S.army.slice()) if (a.dn) hDownEnd(a, Math.random() < (won ? .92 : .45), false);   // (the field is quiet now: whoever still lies on it is seen to)
  if (R.called) { S.raid = null; R.st = 'end'; hRaidAfter(R, rv, false); if (R.seen) hSay(rv.n + "'s people turn for home. The peace holds.", '#7ddc6f'); G.dirty = true; return; }   // (called home by a peace made while they were on the road)
  S.raids++; S.raid = null; R.st = 'end';
  const took = HRES.filter(r => R.took[r] > 0).map(r => R.took[r] + ' ' + r), lost = R.lost ? HRES.filter(r => R.lost[r] > 0).map(r => R.lost[r] + ' ' + r) : [];
  hReport(won ? 'THE RAID IS BROKEN' : R.sacked ? 'THE HEARTH WAS SACKED' : R.paid ? 'THEY TOOK THE PAYMENT' : 'THEY ARE GONE', won ? '#ffd35a' : '#ff6b6b', [
    [rv.n + ' of ' + rv.hold + ': ' + HRAID_N[R.k].toLowerCase() + (R.night ? ', by night' : ''), HRCOL[rv.col][0]],
    [R.n0 + ' came. ' + R.dead + (R.dead === 1 ? ' lies' : ' lie') + ' where they fell, ' + R.fled + ' ran.', '#e9dcc0'],
    L.saved.length ? ['carried home: ' + L.saved.join(', '), '#ff9a8a'] : null, L.fell.length ? ['dead: ' + L.fell.join(', '), '#ff6b6b'] : null,
    hFeetLine(L),   // (1.6: never 'on their feet' while someone lies abed; companions counted: 67-fallen.js)
    L.prom.length ? ['earned a rank: ' + L.prom.join(', '), '#ffd35a'] : null,
    L.gate.length ? ['broken through: the ' + L.gate.join(' and the ') + ' gate', '#ff9a8a'] : null, L.burned.length ? ['lost to fire: the ' + L.burned.join(', the '), '#ff9a8a'] : null,
    R.sacked ? [lost.length ? 'taken from the store: ' + lost.join(', ') : 'the store was empty: they took nothing from it', '#ff6b6b'] : took.length ? ['taken: ' + took.join(', '), '#ff9a8a'] : null,
    R.sacked ? ['the fire was put out' + (R.hurt ? (R.hurt.how === 'gutted' ? ', and the ' + R.hurt.n + ' gutted: it is a ' + R.hurt.now + ' now' : ', and the ' + R.hurt.n + ' set alight') : ''), '#ff6b6b'] : null,
    R.sacked && R.taken ? ['carried off: ' + R.taken, '#ff6b6b'] : null,
    R.paid ? ['paid to go: ' + R.paid.food + ' food, ' + R.paid.wood + ' wood. nothing burned, and nobody was taken', '#ff9a8a'] : null,
    won ? ['off them: ' + iron + ' iron, ' + emb + ' ember', '#8fb4d8'] : null]);
  hRaidAfter(R, rv, won);   // (what it leaves behind it: the rival's rest, what it learned, when the next may come. 63-director.js)
  for (const a of S.army) if (!a.w && !a.dn) a.raids = (a.raids | 0) + 1;   // (a raid stood, on their record)
  if (won) {
    S.won++; hAdd('iron', iron); hAdd('ember', emb);
    for (const a of S.army) { const u = a.u; if (u && hAlive(u) && hFit(a)) { a.xp += .5; u.mor = min(100, u.mor + 25); if (Math.random() < .5) hBark(u, fpick(HBARK.cheer), '#ffd35a'); } }
    G.banner = { text: 'THE RAID IS BROKEN', sub: R.dead + ' of ' + R.n0 + ' lie where they fell. off them: ' + iron + ' iron, ' + emb + ' ember', t: 0 }; hSay(rv.n + ' of ' + rv.hold + ' is beaten back.' + hHallWord(rv), '#ffd35a'); sfx('quest', 0);
  } else if (R.paid) { G.banner = { text: 'THEY TOOK THE PAYMENT', sub: R.paid.food + ' food and ' + R.paid.wood + ' wood, and nothing else', t: 0 }; hSay(rv.n + "'s people are gone, paid.", '#ff9a8a'); }
  else if (!R.sacked) { G.banner = { text: 'THEY ARE GONE', sub: took.length ? 'with ' + took.join(', ') : 'and they will be back', t: 0 }; hSay(rv.n + "'s people are gone" + (took.length ? ', with ' + took.join(', ') + '.' : '.'), '#ff9a8a'); }
  if (G.banner && L.fell.length) G.banner.red = hFellLine(L.fell);   // (1.6: the cost, in red, on a line of its own)
  hFallenAfter(R);   // (1.6: the death cards that waited, and the promotions, after the report)
  hNews(won ? rv.n + ' of ' + rv.hold + ' came against your gate, and was beaten back.' : R.sacked ? 'Hearthhold was sacked by ' + rv.n + ' of ' + rv.hold + '.' : R.paid ? 'Hearthhold paid ' + rv.n + ' of ' + rv.hold + ' to go home.' : rv.n + ' of ' + rv.hold + ' came to your gate' + (took.length ? ', and went home with carts.' : ', and went home again.'), won ? '#7ddc6f' : '#ff9a8a');
  G.dirty = true;
}
// a raider who only stands off gives it up (3.2): a bowman with nobody of his band left standing to close for him, or
// the last of his band with no foe near him, for raid.standOff.t ticks, runs for home, flagged as he goes (14-view.js).
// Whoever runs and is out of sight is gone. Asked every 30 ticks, from hRaidFight
function hRaidStandOff(R) {
  const T = BALANCE_CONFIG.raid.standOff; if (R.sacked || R.paid) return;
  for (const u of R.units) {
    if (!hAlive(u)) continue; const q = u.sq;
    if (u.runs) { if (!u.onScreen && u.flee > 0) { u.gone = true; R.fled++; } continue; }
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
  for (const u of R.units) {
    if (u.dead || u.gone) continue; const q = u.sq, h = q && q.home;
    if (h && (u.flee > 0 || (q.wb && q.wb.st === 'retreat')) && hypot(u.x - h[0], u.y - h[1]) < 90) { u.gone = true; R.fled++; continue; }
    if (R.onT > 3600 && hypot(u.x - mid, u.y - 184) > hTownHalf() + 1000 && !(c && hDist(c, u) < 520)) { u.gone = true; R.fled++; continue; }
    if (R.endBy && R.onT > R.endBy && (!u.onScreen || R.onT > R.endBy + 600)) { u.gone = true; R.fled++; continue; }   // (no raid lasts for ever: whoever is still about has slipped away)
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
  const S = HS, live = S.rivals.filter(r => !r.out); let carts = 0;
  { const H = BALANCE_CONFIG.econ.hold; let f = 1; for (const r of S.rivals) if (r.out) { for (const k in H) hAdd(k, max(1, round(H[k] * f))); f *= BALANCE_CONFIG.econ.fall; carts++; } }   // (each beyond the first sends less: BALANCE_CONFIG.econ.fall)
  if (typeof hLandDay === 'function') carts += hLandDay(d);
  hPostDay(d);   // (each outpost sends a cart down the road, told of when it comes in: 60-explore.js)
  if (carts) hSay('Carts in from what you hold: ' + carts + (carts === 1 ? ' place sends' : ' places send') + ' its share.', '#7ddc6f');
  S.nightN = 0;   // (1.7: a new night's count of raids)
  S.rivals.forEach((r, i) => { if (r.out) return; const E = BALANCE_CONFIG.econ.rival; r.str = min(E.most, r.str + E.day); if (r.fade > 0) { const f = min(r.fade, E.fadeDay); r.str = max(E.floor, r.str - f); r.fade = max(0, r.fade - f); } if (r.grudge > 0) r.grudge = max(0, r.grudge - .5); });   // (a sack's gain fades, fadeDay a day; a truce ends in hTruceTick, never during a raid: 63-director.js)
  if (live.length > 1 && Math.random() < .4) { const a = live[(Math.random() * live.length) | 0], rest = live.filter(r => r !== a), b = rest[(Math.random() * rest.length) | 0], win = Math.random() < a.str / (a.str + b.str); (win ? a : b).str = min(12, (win ? a : b).str + .3); (win ? b : a).str = max(1, (win ? b : a).str - .5); const t = a.n + ' of ' + a.hold + (win ? ' has raided ' + b.hold + ', and come away with carts.' : ' went against ' + b.hold + ', and was thrown back.'); hSay('Word on the road: ' + t, '#b9bdd0'); hNews(t); }
  if (live.length && Math.random() < .3) hRivalClears(fpick(live));
  if (S.fire >= 2 && S.raids >= 1) for (const r of live) {   // (a tribute ask is owed, and comes once no raid or card is up: hEnvoyTick. Never from the cowed. Peace is owed by hRaidAfter, every second beating)
    if (r.truce || r.owe || r.cowed > d) continue;
    if (r.str >= 2.5 && d >= (r.asked || 0) && Math.random() < .3) { r.asked = d + 4; r.owe = 'tribute'; break; }
  }
  G.dirty = true;
}
function hAsk(title, col, lines, opts, hold) { TOWN.ask = { title, col, lines, opts, t: hold ? 12 : 0, hold: !!hold }; sfx('quest', 0); }   // (hold: the game waits while it stands, 1-hearth.js hearthSpeed; drawn whole at once, since nothing ticks)
function hRaidCallOff(R) {
  R.called = 1; R.leaving = 1; for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.fled += g.comp.length; }
  for (const q of HQ.list) if (q.raid === R && q.wb) hRaidLeave(q); if (R.st !== 'on') { R.st = 'on'; R.onT = 0; }
}
// (1.7: no two truces end on the same day: 63-director.js hTruceEnd)
function hTruce(r, days) { r.truce = hTruceEnd(r, days); r.grudge = 0; r.owe = r.owe === 'terms' ? r.owe : null; r.termsT = 0; HU.truce[3 + HS.rivals.indexOf(r)] = 1; if (HS.raid && HS.raid.ri === HS.rivals.indexOf(r) && !HS.raid.sacked) hRaidCallOff(HS.raid); hNews('Peace with ' + r.n + ' of ' + r.hold + ', until day ' + r.truce + '.', '#7ddc6f'); G.dirty = true; }
// one of the others has cleared a place near their own hall: it lies quiet a while, as if you had done it (and they took what was in it)
function hRivalClears(r) {
  const C = HC, st = C.sites[r.site]; if (!st) return; const R0 = C.regs[st.reg];
  const near = C.sites.filter(s => { const R = C.regs[s.reg]; return s.kind !== 'hold' && s.kind !== 'grove' && !R.home && abs(R.i - R0.i) <= 1 && abs(R.j - R0.j) <= 1 && !HSITE.live[s.id] && !hLandOf(s).own && hSiteHeld(s).length > 0 && !HS.missions.some(M => M.site === s.id); });
  if (!near.length) return; const s = fpick(near), L = hLandOf(s); L.c = max(.01, r2(worldDays())); L.n = 0; L.left = null; if (hCastleOf(s)) L.lt = hCastleLtAll(hCastleOf(s)); r.str = min(12, r.str + .25);   // (and what was kept in it went home with them)
  const t = r.n + ' of ' + r.hold + ' has ' + (s.kind === 'den' ? 'hunted out ' : s.kind === 'camp' ? 'burned out ' : 'cleared ') + hSiteName(s) + ' in ' + C.regs[s.reg].name + '.'; hNews(t); if (HS.seen[s.reg]) hSay('Word on the road: ' + t, '#b9bdd0'); G.dirty = true;
}
function hTruceBreak(r) { if (!r.truce) return; r.truce = 0; delete HU.truce[3 + HS.rivals.indexOf(r)]; r.grudge += 3; hSay('You have broken the peace with ' + r.n + ' of ' + r.hold + '. It will be remembered.', '#ff6b6b'); hNews('You broke the peace with ' + r.n + ' of ' + r.hold + '.', '#ff6b6b'); G.dirty = true; }
function hEnvoy(r, kind) {
  const S = HS, col = HRCOL[r.col][0];
  if (kind === 'terms') return hTermsAnswer(r);   // (the answer to ASK FOR TERMS: 63-director.js)
  if (kind === 'cowed') return hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' has lost too many on your road to want more of it, and sends a gift: a cart of iron, and ' + BALANCE_CONFIG.raid.terms.days + ' days with no raids. ' + (r.trait === 'cruel' ? 'The rider does not meet your eye.' : 'The rider asks only that yours keep off their road as well.')], [['TAKE THE PEACE', () => { hTruce(r, BALANCE_CONFIG.raid.terms.days); hAdd('iron', 12); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for ' + BALANCE_CONFIG.raid.terms.days + ' days. Their iron is in the store.', '#7ddc6f'); }], ['SEND THE RIDER BACK', () => { r.grudge += 1; hSay('The rider goes back to ' + r.hold + ' with the cart. ' + r.n + ' will not forget it.', '#ff9a8a'); }]], 1);
  if (kind === 'peace') { r.peace = 1; hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [r.n + ' has left enough people lying on your road, and offers peace: four days with no raids, and a cart of iron to seal it.', 'While it holds, their people will not touch yours, and yours must not touch theirs.'], [['TAKE THE PEACE', () => { hTruce(r, 4); hAdd('iron', 10); hSay('Peace with ' + r.n + ' of ' + r.hold + ', for four days. Their cart of iron is in the store.', '#7ddc6f'); }], ['SEND THE RIDER BACK', () => { r.grudge += 1; hSay('The rider goes back to ' + r.hold + ' with nothing.', '#b9bdd0'); }]], 1); return; }
  const wood = 10 + round(r.str * 3), food = 6 + round(r.str * 2), iron = r.str >= 5 ? 4 : 0, can = S.stock.wood >= wood && S.stock.food >= food && S.stock.iron >= iron, what = wood + ' wood, ' + food + ' food' + (iron ? ', ' + iron + ' iron' : '');
  const word = { bold: r.n + ' does not ask twice. ' + what + ', or ' + r.n + ' comes for it in person.', wary: r.n + ' would sooner trade than bleed. Send ' + what + ', and ' + r.hold + ' keeps to its own road for a while.', sly: r.n + ' says a gift now is cheaper than a wall later. ' + what + ' would be remembered kindly.', cruel: r.n + ' says your roofs burn as well as any. ' + what + ', and they stay roofs.' }[r.trait];
  hAsk('A RIDER FROM ' + r.hold.toUpperCase(), col, [word, 'Pay, and there are three days of peace. Refuse, and it will be held against you.'], [['PAY', () => { S.stock.wood -= wood; S.stock.food -= food; S.stock.iron -= iron; hTruce(r, 3); hSay('The rider leaves with ' + what + '. Three days of peace with ' + r.hold + '.', '#7ddc6f'); }, !can, 'not enough in the store'], ['REFUSE', () => { r.grudge += 2; hSay('The rider goes back to ' + r.hold + ' with nothing. ' + r.n + ' will not forget it.', '#ff9a8a'); }]], 1);
}
// a warden's hold is taken: their people scatter, and its carts come to you
function hHoldTake(r) {
  const S = HS; if (r.out) return; r.out = 1; r.truce = 0; delete HU.truce[3 + S.rivals.indexOf(r)]; hAdd('ember', 8); hAdd('iron', 14); hAdd('relics', hTech('relicl') ? 4 : 2); hDirty();
  { const s = HC.sites && HC.sites[r.site], K = s && hCastleOf(s); if (s) hTrophy(s, K ? HCT_RANK[K.tier] : 3); }   // (its trophy: 45-tiers.js)
  if (S.raid && S.rivals[S.raid.ri] === r) { for (const q of HQ.list) if (q.raid === S.raid && q.wb) hRaidLeave(q); for (const g of S.raid.groups) if (g.st === 'march') g.st = 'out'; }
  G.banner = { text: r.hold.toUpperCase() + ' IS YOURS', sub: 'its fire burns for Hearthhold now. carts will come in each morning', t: 0 }; G.flash = .5; G.flashCol = '255,170,80'; sfx('shrine', 0); sfx('fire', 0); G.shake = max(G.shake, 2);
  hSay('You put out ' + r.n + "'s fire and light your own. " + r.hold + ' is yours.', '#ffd35a'); hNews(r.hold + ' has fallen to Hearthhold. ' + r.n + ' is a warden of nothing now.', '#ffd35a');
  if (S.rivals.every(q => q.out)) { G.banner = { text: 'THE COUNTRY IS YOURS', sub: 'every hall in it burns your fire', t: 0 }; say('There is no other warden left in this country. What is still out in the dark is only the dark.'); }
  { const s = HC.sites && HC.sites[r.site]; if (s) { const sp = hSiteParts(s).spot; hConquer(s, hCastleOf(s), sp[0] + 16, sp[1] + 4); } }   // (the land about it, its road, what it opens: 53-conquest.js)
}
const hLand = () => HS.rivals.filter(r => r.out).length;

// ---------------- the interface (called by 8-panels.js) ----------------
// the strip under the stock: a raid seen on the road, or one going on
function hRaidHud(c, y) {
  const S = HS, R = S && S.raid; if (!R) return hQuietHud(c, y); if (R.st === 'march' && !R.seen) return 0; /* (1.7: 'raids: quiet for now', and why: 63-director.js) */ const uw = VS.uw, rv = S.rivals[R.ri], warn = R.st === 'march', left = warn ? ceil(hRaidEta(R)) : 0, tower = !!hKindOn('tower') || hSanctWatch();
  let n = 0; if (!warn) { for (const u of R.units) if (!u.dead && !u.gone) n++; for (const g of R.groups) if (g.st === 'march') n += g.comp.length; }
  const cap = R.cap && hAlive(R.cap) && R.capN && R.capN !== rv.n ? R.capN.toUpperCase() : '', lead = R.cap && hAlive(R.cap) && R.cap.lordU;   // (3.9: who leads them, by name)
  const s = warn ? (tower ? rv.n.toUpperCase() + ', ' + R.n0 + ' STRONG, FROM THE ' : 'RAID FROM THE ') + hSideW(R.side).toUpperCase() + '  ' + floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : (tower || lead ? rv.n.toUpperCase() + (lead ? ' IN PERSON' : '') + ': ' : 'RAID: ') + n + ' LEFT' + (cap ? ', LED BY ' + cap : ''), w = textW(s) + 20, x = round((uw - w) / 2), pulse = warn && (G.time >> 4) & 1;
  hPlate(c, x - 8, y, w + 16, 14, 'card', '#ff6b6b'); if (pulse) { c.fillStyle = 'rgba(255,90,70,.16)'; c.fillRect(x - 8, y, w + 16, 14); }
  c.drawImage(HUI_IC.skull, x - 3, y + 3); c.drawImage(HUI_IC.skull, x + w - 5, y + 3); textC(c, s, uw / 2, y + 4, '#ffd9c0', 1, textS);
  if (!warn && R.hold > 0) { hBar(c, x + 4, y + 11, w - 8, 2, clamp(R.hold / BALANCE_CONFIG.raid.sack.hold, 0, 1), '#ff6b6b'); if (inR(x, y, w, 14)) TOWN.tip = [['THEY ARE AT THE HEARTH', '#ff6b6b', HUI_IC.skull], ['drive them off it before the bar fills, or it is sacked', HUI.paper]]; }
  else if (warn && inR(x, y, w, 14)) TOWN.tip = [['A RAID IS COMING', '#ff6b6b', HUI_IC.skull], [tower ? 'the watchtower saw them: ' + R.n0 + ' of them' : 'a watchtower would say who, and how many', HUI.paper], ['shut the gates, man the posts, call the squads home', HUI.dim]];
  // far from home: the way back, right there (64-waking.js)
  if (hRaidFar() && !TOWN.ask) { const n = hHomeCost(), t = 'RETURN TO THE HEARTH' + (n ? ' (' + n + ' FOOD)' : ''), bw = textW(t) + 18; hBtn(c, round((uw - bw) / 2), y + 17, bw, 14, t, () => { hReturnHome(); }, { main: 1, tag: 'btn:RETURN TO THE HEARTH', tip: [['RETURN TO THE HEARTH', HUI.gold], [hHomeHint(), HUI.paper], ['you arrive in the keep, or clear of them', HUI.dim]] }); return 36; }
  return 18;
}
// a road's end chosen: its wall and gate
function hCardGate(c, x, y, w, h, side) {
  const g = hGateOf(side), N = HGATE[g.lv + 1], s = hearthSprite('gate', max(1, g.lv), 0), pw = 74, tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21, ring = hWallLv() > 0;
  hPlate(c, x + 8, y + 9, pw, h - 30, 'inset'); if (!g.lv) c.globalAlpha = .4; hThumb(c, s, x + 11, y + 12, pw - 6, h - 37); c.globalAlpha = 1; hPips(c, x + 8 + round((pw - 16) / 2), y + h - 16, HGATE.length - 1, g.lv, HUI.gold);
  drawText(c, g.lv ? ['', 'TIMBER GATE', 'STONE GATE', 'GATEHOUSE'][g.lv] + (g.down ? ': BROKEN THROUGH' : '') : 'OPEN: NOTHING STANDS IN THE WAY', tx, y + 9, g.down ? HUI.bad : g.lv ? HUI.dim : '#ffb0a6'); let ly = y + 21;
  wrapText(g.lv ? (g.down ? 'Broken through. It is mended by day, out of the wood store, once nobody is at it.' : 'Whoever comes down this road must break it first. Your own people pass, and those behind the wall are hard to hit from outside it.') : ring ? 'The palisade stands, but this road runs straight through it. A gate here would shut the ring.' : 'Nothing stands between this road and the street. A gate brings a palisade round the whole town with it.', tw).slice(0, 3).forEach(l => { drawText(c, l, tx, ly, HUI.dim); ly += 9; });
  if (g.lv) { const bw = min(110, tw - 64); c.drawImage(HUI_IC.heart, tx, ly + 2); hBar(c, tx + 11, ly + 3, bw, 4, g.hp / HGATE[g.lv].hp, g.down ? '#ff6b6b' : HUI.gold, { shine: !g.down }); drawText(c, round(g.hp) + ' of ' + HGATE[g.lv].hp, tx + 17 + bw, ly + 2, HUI.text); }
  if (N) { const why = hGateWhy(side); hRaiseRow(c, tx, by, x + w - 10 - tx, ['BUILD A GATE', 'IN STONE', 'A GATEHOUSE'][g.lv], ['GATE', 'STONE', 'GATEHOUSE'][g.lv], N.c, () => hGateRaise(side), { off: !!why, main: !why, icon: HUI_IC.up, why, tag: 'btn:gate', tip: [[N.n, HUI.gold, HUI_IC.up], [['they must break it before they are in the street', 'stone: fire does nothing to it, and it takes three times the breaking', 'two towers and a portcullis: twice the breaking again, and a bowman on the tall one. the walls are battlemented all round'][g.lv], HUI.dim]] }); }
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
