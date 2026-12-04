// ============================================================
//  THE HEARTH
//  A town on the old road, in the middle of a country (10-country.js) that is all seen from above: the same
//  ground for building, for walking out to gather, and for fighting. There is no other view to change to.
//  You are the warden: one figure on that ground (15-warden.js), with a town to raise and soldiers to lead.
//
//  HS is the town (saved with its world). TOWN is what is on screen now (never saved).
//    HS.fire    the hearth's level, 0 cold to 6. The fire's light is the town's ground: it holds HS.fire lots each way
//    HS.fuel    0 to 1: the fire eats wood from the store by itself; unfed, it burns low and nobody new comes
//    HS.stock   { wood, stone, food, iron, ember }: what the town has       HS.pack   what is on your own back
//    HS.lots    what stands where: key = lot number + row ('-2n' far side of the street, '3s' near side, '0p' the hearth)
//               { k kind, lv level standing (0 while first built), up being built, b progress 0..1, seed, w workers wanted, acc made but not yet hauled }
//    HS.folk    the people: { n name, sk look, job (a lot key) or null, ... where they are and what they are doing }
//    HS.gear    what you carry: { w weapon, a armour, sh shield, salve, pots }     HS.land   what is known of each place (17-sites.js)
//  A lot is 72 pixels wide; lot i has its middle 14 + (|i| - 1) * 9 tiles from the fire.
//    hearthStep   one tick of a Hearth world (the old game's tick stands aside)      hearthTick   the town's part of it
// ============================================================
const TOWN = { camX: 0, camY: 0, zoomD: 0, sel: null, speed: 1, feed: [], pops: [], drag: null, ncv: null, nx: null, tip: null, t: 0, hoverKey: null, hoverFolk: null, hoverUnit: null, overUi: false, razeAsk: null, vl: 0, vt: 0, vw: 0, vh: 0, z: 2, mx: 0, my: 0, report: null, repq: [], cmdv: false, snap: 1, ask: null, bkey: '', bpage: 0 };
let HS = null;
const HRES = ['wood', 'stone', 'food', 'iron', 'ember'], HCOST = ['wood', 'stone', 'iron', 'ember'];
const HRES_COL = { wood: '#d9a066', stone: '#c3c7d8', food: '#9bcc68', iron: '#8fb4d8', ember: '#ff9a3d' };
// a Hearth world is always seen from above
function hearthOver() { return !!WORLD.hearth && G.state === 'play'; }
// how fast the day runs: as you set it; a quarter while you look down on the field to command; stopped over the war table
function hearthSpeed() { if (!hearthOver() || !HS) return 1; if (UI.open === 'wartable') return 0; return UI.open || G.dialog ? 1 : TOWN.cmdv ? .25 : HWD.danger || HWD.fall ? min(1, TOWN.speed) : TOWN.speed; }
// the hearth, level by level: its name, and what raising it to that level costs [wood, stone, iron, ember]
const HFIRE = [{ n: 'COLD HEARTH' }, { n: 'SPARK', c: [6] }, { n: 'CAMPFIRE', c: [20, 10] }, { n: 'GREAT FIRE', c: [50, 40, 8] }, { n: 'BEACON', c: [60, 100, 30, 8] }, { n: 'HIGH BEACON', c: [80, 180, 60, 25] }, { n: 'THE UNDYING FIRE', c: [100, 300, 120, 60] }];
// what can be built. row: 'n' a building on the far side of the street, 's' a yard on the near side. fire: the hearth it needs.
// res: what its workers bring in (rate: per worker, per day of work). c: cost [wood, stone, iron, ember]. t: seconds to build.
const HB = {
  house: { n: 'HOME', row: 'n', fire: 1, d: 'Beds under a roof. Wanderers stay where there is one.', lv: [{ n: 'HIDE TENT', c: [8], t: 14, beds: 2 }, { n: 'COTTAGE', c: [30, 12], t: 40, beds: 4 }, { n: 'TOWNHOUSE', c: [40, 60, 10], t: 80, beds: 6 }] },
  store: { n: 'STORE', row: 'n', fire: 1, d: 'Room to keep what is brought home. What is on your back goes in as you pass its door.', lv: [{ n: 'STOCKPILE', c: [10], t: 14, cap: 150 }, { n: 'BARN', c: [50, 20], t: 50, cap: 400 }, { n: 'GRANARY', c: [60, 120, 20], t: 100, cap: 1000 }] },
  lumber: { n: 'WOODCUTTERS', row: 'n', fire: 1, res: 'wood', tool: 'flint_axe', d: 'Its folk go out to the trees and come home with wood.', lv: [{ n: "WOODCUTTERS' CAMP", c: [12], t: 18, slots: 2, rate: 40 }, { n: 'SAW YARD', c: [45, 20], t: 50, slots: 4, rate: 52 }] },
  mason: { n: 'STONECUTTERS', row: 'n', fire: 2, res: 'stone', tool: 'flint_pick', d: 'Its folk break stone out of the hills and cart it in.', lv: [{ n: "STONECUTTERS' YARD", c: [20], t: 22, slots: 2, rate: 30 }, { n: "MASONS' LODGE", c: [40, 40, 5], t: 55, slots: 4, rate: 42 }] },
  farm: { n: 'FIELD', row: 's', fire: 1, res: 'food', tool: 'stone_shovel', d: 'Two pairs of hands and a little patience: food for the town.', lv: [{ n: 'FIELD', c: [10], t: 16, slots: 2, rate: 36 }] },
  well: { n: 'WELL', row: 's', fire: 2, one: 1, d: 'Water within reach: every field gives a quarter more.', lv: [{ n: 'WELL', c: [0, 20], t: 25 }] },
  forge: { n: 'FORGE', row: 'n', fire: 2, res: 'iron', tool: 'flint_pick', d: 'Its folk dig ore out of the old seams and smelt it. A better forge arms every soldier better.', lv: [{ n: 'BLOOMERY', c: [20, 30], t: 40, slots: 2, rate: 7 }, { n: 'FORGE', c: [40, 60, 12], t: 70, slots: 3, rate: 9 }, { n: 'ARMOURY', c: [60, 120, 40, 6], t: 110, slots: 4, rate: 11 }] },
  barracks: { n: 'BARRACKS', row: 'n', fire: 2, d: 'Where townsfolk with no trade are made into soldiers.', lv: [{ n: 'DRILL YARD', c: [30, 10], t: 40, troops: 4 }, { n: 'BARRACKS', c: [50, 60, 10], t: 80, troops: 8 }, { n: 'GARRISON', c: [80, 140, 40], t: 130, troops: 12 }] },
  tower: { n: 'WATCHTOWER', row: 'n', fire: 2, d: 'An archer up high: a raid is seen sooner, and what comes near is shot at.', lv: [{ n: 'WATCH PLATFORM', c: [30], t: 35, range: 150, dmg: 8, up: 44 }, { n: 'WATCHTOWER', c: [40, 70, 8], t: 70, range: 185, dmg: 12, up: 58 }, { n: 'STONE TOWER', c: [40, 160, 30], t: 110, range: 215, dmg: 17, up: 76 }] },
  healer: { n: 'HEALER', row: 'n', fire: 3, one: 1, d: 'The wounded are carried here, and most of them walk out again.', lv: [{ n: "HEALER'S HUT", c: [40, 20, 0, 2], t: 50 }] },
  tavern: { n: 'TAVERN', row: 'n', fire: 3, one: 1, d: 'Word of a warm room travels: wanderers come twice as often, and soldiers keep their nerve.', lv: [{ n: 'TAVERN', c: [60, 30, 4], t: 60 }] },
  kennel: { n: 'KENNEL', row: 's', fire: 2, one: 1, d: 'Pens for what you bring home alive from the dens. A beast kept here can be fed, trained and taken out to war.', lv: [{ n: 'KENNEL', c: [25, 5], t: 30, pens: 2 }, { n: 'BEAST YARD', c: [40, 40, 6], t: 60, pens: 4, fire: 3 }, { n: 'MENAGERIE', c: [60, 90, 20, 4], t: 100, pens: 6, fire: 4 }] }
};
const HLOTS = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const hLotX = i => SPAWN_X + (i ? sign(i) * (14 + (abs(i) - 1) * 9) : 0);   // a lot's middle, in tiles
const hLotPx = i => hLotX(i) * T + 4, hMid = () => SPAWN_X * T + 4, hGround = () => VIL_Y * T;
const hReach = () => HS ? min(6, HS.fire) : 0;
const hTownHalf = () => (hReach() ? 18.5 + (hReach() - 1) * 9 : 10) * T;   // half the lit street, in pixels
const hAtHome = x => abs(x - hMid()) < hTownHalf() + 40;
const hKeyI = key => parseInt(key, 10), hKeyRow = key => key[key.length - 1];
const hDef = L => HB[L.k].lv[max(0, L.lv - 1)], hNext = L => HB[L.k].lv[L.lv] || null;
const hKindOn = kind => { for (const k in HS.lots) if (HS.lots[k].k === kind && HS.lots[k].lv > 0) return k; return null; };
function hCap() { let c = 40; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'store' && L.lv > 0) c += hDef(L).cap; } return c; }
function hBeds() { let b = HS.fire > 0 ? 2 : 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'house' && L.lv > 0) b += hDef(L).beds; } return b; }
const hCan = c => !c || HCOST.every((r, k) => HS.stock[r] >= (c[k] | 0));
const hLack = c => { for (let k = 0; k < 4; k++) if (HS.stock[HCOST[k]] < ((c && c[k]) | 0)) return HCOST[k]; return ''; };
function hPay(c) { if (c) HCOST.forEach((r, k) => { HS.stock[r] -= c[k] | 0; }); G.dirty = true; }
function hAdd(res, n, wx) { const k = min(n, max(0, hCap() - HS.stock[res])); if (k > 0) { HS.stock[res] += k; G.dirty = true; if (wx !== undefined) hPop(wx, '+' + k, HRES_COL[res]); } return k; }
function hSay(text, col) { const F = TOWN.feed; if (F.length && F[0].text === text && F[0].t < 200) return; F.unshift({ text, col: col || '#d8d4e6', t: 0 }); if (F.length > 5) F.pop(); }
function hPop(wx, text, col) { if (TOWN.pops.length < 24) TOWN.pops.push({ x: wx, text, col, t: 0 }); }
function hDirty() { G.dirty = true; }
// the words that jump out of a fight (PERFECT, CLASH...) are for your own blows: a street full of soldiers stays readable
function hLoud(f) { return !WORLD.hearth || f === G.p; }
// the town's own count of days, from the day its ground was first walked
const hTownDay = () => 1 + max(0, floor(worldDays() - (HS.born || 0)));

// ---------------- a new town, a town read from its save, a town written to it ----------------
function hearthNew() {
  const R = mulberry32((SEED ^ 0x48454152) | 0), ruins = {};
  for (const i of HLOTS) if (R() < .55) ruins[i + 'n'] = 1 + ((R() * 90) | 0);
  return { v: 2, fire: 0, fuel: 0, low: 0, stock: { wood: 0, stone: 0, food: 0, iron: 0, ember: 0 }, lots: {}, queue: [], ruins, folk: [], come: 0, eat: 0, hungry: 0, days: 0, told: {},
    pack: hPackBlank(), gear: { w: 0, a: 0, sh: 0, salve: 1, pots: 0 }, nodes: {}, land: {}, seen: {}, drop: null, cmd: null, ...hArmyBlank(), ...hRaidBlank(), ...hBeastBlank(), ...hMissionBlank() };
}
function hearthLoad(d) {
  Object.assign(TOWN, { sel: null, feed: [], pops: [], report: null, repq: [], speed: 1, drag: null, razeAsk: null, hoverKey: null, hoverFolk: null, hoverUnit: null, cmdv: false, snap: 1, ask: null, bkey: '', tip: null, zoomD: 0 });
  hArmyLoad(null, null);
  if (d === undefined) { HS = null; return; }
  const S = hearthNew(); HS = S; if (!d || typeof d !== 'object') return;
  S.fire = clamp(d.fire | 0, 0, 6); S.fuel = clamp(num(d.fuel, 0), 0, 1); S.come = num(d.come, 0); S.eat = num(d.eat, 0); S.hungry = max(0, d.hungry | 0); S.days = max(0, num(d.days, 0));
  for (const r of HRES) S.stock[r] = max(0, num(d.stock && d.stock[r], 0));
  if (d.ruins && typeof d.ruins === 'object') { S.ruins = {}; for (const k in d.ruins) if (/^-?[1-6]n$/.test(k)) S.ruins[k] = d.ruins[k] | 0; }
  if (d.lots && typeof d.lots === 'object') for (const k in d.lots) {
    const q = d.lots[k]; if (!q || !HB[q.k] || !/^-?[0-6][nsp]$/.test(k) || HB[q.k].row !== hKeyRow(k)) continue;
    const L = { k: q.k, lv: clamp(q.lv | 0, 0, HB[q.k].lv.length), up: q.up ? 1 : 0, b: clamp(num(q.b, 0), 0, 1), seed: q.seed | 0, acc: max(0, num(q.acc, 0)) }; if (q.w !== undefined) L.w = max(0, q.w | 0);
    if (L.lv >= HB[q.k].lv.length) L.up = 0; if (!L.lv && !L.up) continue; S.lots[k] = L; if (L.up) S.queue.push(k); delete S.ruins[k];
  }
  if (Array.isArray(d.folk)) for (const q of d.folk.slice(0, 80)) if (Array.isArray(q) && typeof q[0] === 'string') S.folk.push(hFolkNew(q[0].slice(0, 12), q[1] | 0, typeof q[2] === 'string' && S.lots[q[2]] ? q[2] : null));
  if (d.told && typeof d.told === 'object') S.told = d.told;
  if (isFinite(d.born)) S.born = +d.born;
  // the warden's own: the pack, what is carried and worn, where they stood
  if (d.pack && typeof d.pack === 'object') for (const r of HRES) S.pack[r] = max(0, d.pack[r] | 0);
  if (d.gear && typeof d.gear === 'object') { const g = d.gear; S.gear = { w: clamp(g.w | 0, 0, HGEAR_W.length - 1), a: clamp(g.a | 0, 0, HGEAR_A.length - 1), sh: g.sh ? 1 : 0, salve: clamp(g.salve | 0, 0, 9), pots: clamp(g.pots | 0, 0, 9) }; }
  if (d.nodes && typeof d.nodes === 'object') for (const k in d.nodes) if (Array.isArray(d.nodes[k])) S.nodes[k] = [d.nodes[k][0] | 0, num(d.nodes[k][1], 0)];
  if (d.seen && typeof d.seen === 'object') for (const k in d.seen) S.seen[k] = 1;
  if (d.drop && isFinite(d.drop.x) && isFinite(d.drop.y) && d.drop.pack) { S.drop = { x: +d.drop.x, y: +d.drop.y, k: 'bundle', seed: 0, pack: hPackBlank() }; for (const r of HRES) S.drop.pack[r] = max(0, d.drop.pack[r] | 0); }
  if (d.cmd && isFinite(d.cmd.x) && isFinite(d.cmd.y)) S.cmd = { x: +d.cmd.x, y: +d.cmd.y, hp: clamp(num(d.cmd.hp, 1), .1, 1) };
  hLandLoad(S, d.land); hArmyLoad(S, d); hRaidLoad(S, d); hBeastLoad(S, d); hMissionLoad(S, d);
  hAssign();
}
function hearthSave() {
  const S = HS; if (!S) return null; const lots = {}, u = HU.cmd;
  for (const k in S.lots) { const L = S.lots[k]; lots[k] = { k: L.k, lv: L.lv, up: L.up, b: r2(L.b), seed: L.seed, acc: r1(L.acc || 0) }; if (L.w !== undefined) lots[k].w = L.w; if (L.fire) lots[k].fire = 1; }
  const stock = {}; for (const r of HRES) stock[r] = r1(S.stock[r]);
  return Object.assign({ v: 2, fire: S.fire, fuel: r2(S.fuel), stock, lots, ruins: S.ruins, folk: S.folk.map(f => [f.n, f.sk, f.job || 0]), come: S.come | 0, eat: r2(S.eat), hungry: S.hungry, days: r2(S.days), told: S.told, born: S.born,
    pack: S.pack, gear: S.gear, nodes: S.nodes, seen: S.seen, drop: S.drop ? { x: S.drop.x, y: S.drop.y, pack: S.drop.pack } : 0, cmd: u && u.st !== 'down' && !HWD.fall ? { x: round(u.x), y: round(u.y), hp: r2(u.hp / u.maxhp) } : 0, land: hLandSave() }, hArmySave(), hRaidSave(), hBeastSave(), hMissionSave());
}
// what of the town cannot be walked through, as one word: when it changes, the ground is read again
function hBlockKey() { const S = HS; let s = S.fire + ':' + S.gate.w.lv + S.gate.e.lv; for (const k in S.lots) { const L = S.lots[k]; s += k + L.k + (L.lv + (L.up ? 1 : 0)); } return s; }
// the world has just opened: the country is made (or is still there), and everyone takes their place in it
function hearthBegin(fresh) {
  const S = HS; G.found.add('village'); if (S.born === undefined) S.born = worldDays();
  hCountryMake(); HC.lit = -1; hCountryTown(); hBlocksBuild(); TOWN.bkey = hBlockKey();
  hUnitsBegin();
  { const c = S.cmd, at = c && hInCountry(c.x, c.y, 30) && hFree(c.x, c.y, 4, 0) === 0 ? [c.x, c.y] : [hMid() + 18, HPLAN.fire + 16], u = hCmdMake(at[0], at[1]); if (c) u.hp = max(1, round(u.maxhp * c.hp)); HWD.reg = -1; HWD.fall = 0; HWD.fade = 0; HWD.act = null; HWD.near = null; HWD.danger = 0; }
  hSitesBegin(); hArmyBegin(); hRaidBegin(); hBeastBegin(); hMissionBegin();
  Object.assign(TOWN, { snap: 1, cmdv: false, zoomD: 0, sel: null });
  G.banner = { text: 'HEARTHHOLD', sub: fresh ? 'a cold hearth on the old road. it is yours to light' : S.fire ? 'day ' + hTownDay() + '. the fire is ' + (S.low ? 'low' : 'lit') : 'the hearth is still cold', t: 0 };
  if (fresh) { say('A ring of cold stones, the stubs of old walls, and the road running out both ways into the trees.'); say(mobileDevice ? 'A fire needs wood. Some lies fallen along the road: walk out with the stick, stand by it and hold USE.' : 'A fire needs wood. Some lies fallen along the road: walk out (W A S D), stand by it and hold E.'); }
}

// ---------------- building ----------------
function hWhyNot(key, kind) {
  const D = HB[kind], i = hKeyI(key); if (!D || D.row !== hKeyRow(key)) return 'not here';
  if (abs(i) > hReach()) return 'the light does not reach this far';
  if (HS.lots[key]) return 'something stands here';
  if (HS.fire < D.fire) return 'needs a ' + HFIRE[D.fire].n;
  if (D.one && Object.values(HS.lots).some(L => L.k === kind)) return 'the town has one';
  const lack = hLack(D.lv[0].c); return lack ? 'not enough ' + lack : '';
}
function hBuild(key, kind) {
  if (hWhyNot(key, kind)) { sfx('deny'); return false; }
  hPay(HB[kind].lv[0].c); HS.lots[key] = { k: kind, lv: 0, up: 1, b: 0, seed: (Math.random() * 97) | 0, acc: 0 }; HS.queue.push(key);
  if (HS.ruins[key]) { delete HS.ruins[key]; if (hAdd('stone', 6, hLotPx(hKeyI(key)))) hSay('Old stone, pulled out of the ruin. It will serve again.'); }
  sfx('place', 0); hDirty(); return true;
}
function hUpgradeWhy(key) { const L = HS.lots[key], N = L && hNext(L); if (!L || L.up) return 'being built'; if (L.fire) return 'it is burning'; if (!N) return 'as good as it gets'; if (N.fire && HS.fire < N.fire) return 'needs a ' + HFIRE[N.fire].n; const lack = hLack(N.c); return lack ? 'not enough ' + lack : ''; }
function hUpgrade(key) { if (hUpgradeWhy(key)) { sfx('deny'); return false; } const L = HS.lots[key]; hPay(hNext(L).c); L.up = 1; L.b = 0; HS.queue.push(key); sfx('place', 0); hDirty(); return true; }
function hBuilt(key) {
  const L = HS.lots[key]; L.lv++; L.up = 0; L.b = 0; HS.queue = HS.queue.filter(k => k !== key);
  hSay('The ' + hDef(L).n.toLowerCase() + ' is finished.', '#ffd35a'); sfx('craft', 0); hDirty(); hAssign();
  hFx('ring', hLotPx(hKeyI(key)), (hKeyRow(key) === 'n' ? HPLAN.n : HPLAN.s) - 6, { life: 26, r: 30, col: '#ffd35a' });
}
// (taking a thing down gives back half of what went into it)
function hRaze(key) {
  const L = HS.lots[key]; if (!L) return; const D = HB[L.k], back = [0, 0, 0, 0];
  for (let l = 0; l < L.lv + (L.up ? 1 : 0) && l < D.lv.length; l++) D.lv[l].c.forEach((n, k) => { back[k] += n; });
  HCOST.forEach((r, k) => { HS.stock[r] = min(max(hCap(), HS.stock[r]), HS.stock[r] + floor(back[k] / 2)); });
  if (L.wf) L.wf.gone = true;
  delete HS.lots[key]; HS.queue = HS.queue.filter(k => k !== key); for (const f of HS.folk) if (f.job === key) hFolkFree(f);
  hSay('The ' + D.n.toLowerCase() + ' is taken down.'); sfx('brk', 0); hDirty(); hAssign();
}
const hFeedCost = () => 2 + HS.fire;
function hFireWhy() { const N = HFIRE[HS.fire + 1]; if (!N) return 'it will never go out now'; const lack = hLack(N.c); return lack ? 'not enough ' + lack : ''; }
function hRaiseFire() {
  if (!HS.fire) hBank(true);   // (the first wood goes straight from your pack to the stones)
  if (hFireWhy()) { sfx('deny'); if (!HS.fire) say('The stones are cold. Six pieces of wood would be enough for a spark.'); return false; }
  hPay(HFIRE[HS.fire + 1].c); HS.fire++; HS.fuel = 1; HS.low = 0; hDirty();
  G.flash = .5; G.flashCol = '255,170,80'; sfx('fire', 0); sfx('shrine', 0); G.shake = max(G.shake, 5); hFx('burst', hMid(), HPLAN.fire - 8, { life: 26 }); hFx('ring', hMid(), HPLAN.fire - 4, { life: 34, r: 60, col: '#ffb04a' });
  G.banner = { text: HS.fire === 1 ? 'THE HEARTH IS LIT' : HFIRE[HS.fire].n, sub: HS.fire === 1 ? 'light is ground you hold. others will see it' : 'the light reaches further: ' + hReach() + ' lots each way', t: 0 };
  if (HS.fire === 1) { HS.come = 200; say('There. Now it can be seen from the road, and the road is not empty. Someone will come.'); say((mobileDevice ? 'Tap' : 'Click') + ' one of the pegged plots beside the fire and raise a tent: a wanderer stays where there is a bed.'); }
  return true;
}

// ---------------- who works where ----------------
const hWorkKeys = () => Object.keys(HS.lots).filter(k => HS.lots[k].lv > 0 && HB[HS.lots[k].k].res).sort((a, b) => (HB[HS.lots[a].k].res === 'food' ? 0 : 1) - (HB[HS.lots[b].k].res === 'food' ? 0 : 1));
const hWorkers = key => HS.folk.filter(f => f.job === key).length;
const hWant = L => min(hDef(L).slots, L.w === undefined ? hDef(L).slots : L.w);
function hAssign() {
  const F = HS.folk; for (const f of F) if (f.job && !(HS.lots[f.job] && HS.lots[f.job].lv > 0 && HB[HS.lots[f.job].k].res)) hFolkFree(f);
  for (const key of hWorkKeys()) {
    const L = HS.lots[key], want = hWant(L), have = F.filter(f => f.job === key);
    while (have.length > want) hFolkFree(have.pop());
    while (have.length < want) { const f = F.find(q => !q.job && !q.out); if (!f) break; f.job = key; f.st = 'start'; f.t = 0; have.push(f); }
  }
}
const hIdle = () => HS.folk.filter(f => !f.job).length;
// how fast a thing goes up: you alone at 1, half as much again for each pair of idle hands, up to four
const hBuildK = () => 1 + .5 * min(4, hIdle());

// ---------------- one tick of the town ----------------
function hearthTick() {
  const S = HS; if (!S) return; TOWN.t++; const day = G.dn > .3;
  if (S.born === undefined) S.born = worldDays();
  // the fire eats wood out of the store; unfed it burns low
  if (S.fire > 0) {
    S.fuel -= (.5 + .25 * S.fire) / 36000;
    if (S.doused > 0) S.doused--;   // (put out by raiders: it takes a while to coax back)
    else if (S.fuel < .45 && S.stock.wood >= hFeedCost()) { S.stock.wood -= hFeedCost(); S.fuel = min(1, S.fuel + .5); }
    if (S.fuel <= 0) { S.fuel = 0; if (!S.low) { S.low = 1; hSay('The fire burns low. It needs wood.', '#ff9a8a'); } } else if (S.low && S.fuel > .2) S.low = 0;
  }
  // builders take one job at a time
  if (S.queue.length) { const key = S.queue[0], L = S.lots[key]; if (!L || !L.up) S.queue.shift(); else { L.b += hBuildK() / (hNext(L).t * 60); if (L.b >= 1) hBuilt(key); } }
  // work by daylight: what is made waits at the yard until someone carries it in
  if (day && !hRaidOn()) { const well = hKindOn('well') ? 1.25 : 1, eff = S.hungry > 6 ? .5 : 1; for (const key in S.lots) { const L = S.lots[key], D = HB[L.k]; if (!D.res || L.lv < 1) continue; const n = hWorkers(key); if (n) L.acc = min(60, (L.acc || 0) + hDef(L).rate * n * eff * (D.res === 'food' ? well : 1) / 21600); } }
  // mouths (the first three find their own; a beast in the pens eats as it is fed: 19-beasts.js)
  S.eat += max(0, S.folk.length + S.army.length - 3) * 8 / 36000;
  while (S.eat >= 1) { S.eat--; if (S.stock.food >= 1) { S.stock.food--; S.hungry = 0; } else if (++S.hungry === 7) hSay('There is nothing to eat. Hungry hands work at half the pace.', '#ff9a8a'); }
  if (S.hungry > 40 && S.folk.length > 3) { const f = S.folk.filter(q => !q.out).pop(); if (f) { S.folk.splice(S.folk.indexOf(f), 1); S.hungry = 12; hSay(f.n + ' has left to find food elsewhere.', '#ff9a8a'); hAssign(); } }
  // wanderers come to the light
  if (S.fire > 0 && --S.come <= 0) { S.come = round((2400 + ((Math.random() * 2400) | 0)) * (hKindOn('tavern') ? .5 : 1)); if (!S.low && S.folk.length + S.army.length < hBeds() && (S.stock.food >= 4 || S.folk.length < 3) && S.hungry < 7) { hFolkCome(); if (S.folk.length === 1) S.come = 500; } }
  // everyone: the townsfolk, then whoever fights, then you, then what each side wants done
  hFolkTick(day && !hRaidOn());
  hSquadsTick(); hUnitsTick(); hWardenTick(); hArmyTick(); hSitesTick(); hRaidTick(); hMissionTick(); hBeastTick();
  // something was built, raised or taken down: what can be walked through is read again
  if (TOWN.t % 6 === 0) { const k = hBlockKey(); if (k !== TOWN.bkey) { TOWN.bkey = k; hCountryTown(); hBlocksBuild(); } }
  for (let i = TOWN.feed.length - 1; i >= 0; i--) if (++TOWN.feed[i].t > 420) TOWN.feed.splice(i, 1);
  for (let i = TOWN.pops.length - 1; i >= 0; i--) if (++TOWN.pops[i].t > 70) TOWN.pops.splice(i, 1);
  if (TOWN.report && ++TOWN.report.t > (TOWN.repq.length ? 700 : 1300)) TOWN.report = null;
  if (!TOWN.report && TOWN.repq.length) TOWN.report = TOWN.repq.shift();   // (the next telling, once the last is read)
  if (TOWN.ask) TOWN.ask.t++;
  if (TOWN.t % 600 === 0) { S.days = worldDays(); G.dirty = true; }
}
// one tick of a Hearth world. None of the old game's machinery runs here: the clock and the year, what is said, the town.
function hearthStep() {
  G.time++; { const dc = traitClock(G.clock) * seasonClock(G.clock) / 36000; G.clock = (G.clock + dc) % 1; G.played += 1 / 60; tickYear(dc); } updateSun();
  tickParts();
  if (G.banner) { if (++G.banner.t > 230) G.banner = null; }
  if (!G.sayCur && G.says.length) { const s = G.says.shift(); G.sayCur = { text: s.text, who: s.who, t: 0 }; }
  if (G.sayCur) { const s = G.sayCur; s.t++; if (s.t > s.text.length * 1.4 + 190) G.sayCur = null; }
  hearthTick();
  if (G.slowT > 0) G.slowT--;
  if (G.savedNote && ++G.savedNote.t > 120) G.savedNote = null;
  if (WORLD.id && G.dirty && ++G.saveT > 3600) saveWorld(true);
  endTick();
}
// looking down on the field to command (TAB), and back to your own two feet
function hCmdView(on) {
  const u = HU.cmd; if (on && (!u || u.st === 'down' || HWD.fall)) { sfx('deny'); return; }
  TOWN.cmdv = !!on; TOWN.sel = null; TOWN.razeAsk = null; TOWN.drag = null; HARMY.wheel = null; if (on && u) { TOWN.camX = u.x; TOWN.camY = u.y - 12; } else TOWN.snap = 0; sfx('ui');
}
// the war table (M): the whole country at once. The day stands still while it is open, so nothing is waiting to be cleared when it shuts
function hTableToggle() {
  if (UI.open === 'wartable') { closeUI(); for (const k in pressed) pressed[k] = false; mouse.lp = mouse.rp = mouse.hp = false; mouse.l = mouse.r = false; sfx('ui'); return; }
  if (HWD.fall || !HU.cmd) { sfx('deny'); return; }
  closeUI(); TOWN.cmdv = false; HARMY.wheel = null; UI.open = 'wartable'; UI.scroll = 0; hTableOpen(); sfx('ui');
}
// the Hearth's own keys. Everything the warden does with a key is read in the tick (15-warden.js); these open and close things.
function hearthKey(k, e) {
  if (!HS || G.dialog) return false; const open = UI.open;
  if (k === 'KeyM' && (!open || open === 'wartable')) { hTableToggle(); pressed[k] = false; return true; }
  if (open === 'wartable') { if (k === 'Escape') hTableToggle(); else hTableKey(k); pressed[k] = false; return true; }
  if (k === 'KeyL' && (!open || open === 'hearth')) { toggleUI('hearth'); pressed[k] = false; return true; }
  if (k === 'Tab') { if (!open) hCmdView(!TOWN.cmdv); pressed[k] = false; return true; }
  // (a panel is open: Escape and P close it the old way, the sound key still works, and nothing else is anyone's)
  if (open) { if (k === 'Escape' || k === 'KeyP' || k === 'KeyO') return false; pressed[k] = false; return true; }
  if (k === 'Escape') {
    if (HARMY.wheel) { hWheelClose(true); pressed[k] = false; return true; }
    if (TOWN.ask && TOWN.ask.esc) { const f = TOWN.ask.esc; TOWN.ask = null; f(); pressed[k] = false; return true; }
    if (TOWN.cmdv) { hCmdView(false); pressed[k] = false; return true; }
    if (TOWN.sel) { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); pressed[k] = false; return true; }
    return false;
  }
  if (hArmyKey(k)) return true;
  if (k === 'KeyP' || k === 'KeyO') return false;
  return true;   // (W A S D, SPACE, E, H, G...: the tick reads them. None of the old game's keys mean anything here)
}
// the way to a place from the fire, in a word or two
function hWay(x, y) {
  const dx = x - hMid(), dy = y - 184, d = hypot(dx, dy), a = atan2(dy, dx), k = ((round(a / (PI / 4)) % 8) + 8) % 8;
  return (d < 700 ? 'a short way ' : d < 1500 ? '' : 'far ') + ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][k];
}
// what to do next, while the town is young
function hGoal() {
  const S = HS, has = k => Object.values(S.lots).some(L => L.k === k), E = mobileDevice ? 'USE' : 'E', tap = mobileDevice ? 'tap' : 'click';
  if (!S.fire) { const w = floor(S.stock.wood + S.pack.wood); return w < 6 ? { t: 'FIND WOOD FOR THE FIRE', s: 'fallen wood lies along the road, both ways. stand by it and hold ' + E, n: w, of: 6 } : { t: 'STRIKE THE SPARK', s: 'go to the ring of cold stones and press ' + E }; }
  if (!has('house')) return { t: 'RAISE A TENT', s: tap + ' a pegged plot on the far side of the street', n: floor(S.stock.wood), of: 8 };
  if (!has('store')) return { t: 'BUILD A STOCKPILE', s: 'the pile by the fire holds only 40 of each', n: floor(S.stock.wood), of: 10 };
  if (!has('lumber')) return { t: "BUILD A WOODCUTTERS' CAMP", s: 'its folk bring wood in while you are away', n: floor(S.stock.wood), of: 12 };
  if (!has('farm')) return { t: 'PLANT A FIELD', s: 'on the near side of the street. more than three mouths need feeding', n: floor(S.stock.wood), of: 10 };
  if (S.fire < 2) return { t: 'RAISE THE HEARTH TO A CAMPFIRE', s: '20 wood and 10 stone: the light takes in more ground. ' + tap + ' the hearth', n: floor(min(S.stock.wood, 20) + min(S.stock.stone, 10)), of: 30 };
  if (!has('mason')) return { t: "BUILD A STONECUTTERS' YARD", s: 'stone for cottages, barns and walls', n: floor(S.stock.wood), of: 20 };
  if (!has('barracks')) return { t: 'MARK OUT A DRILL YARD', s: 'the road is not safe, and a light draws more than wanderers', n: floor(min(S.stock.wood, 30) + min(S.stock.stone, 10)), of: 40 };
  if (!S.army.length) return { t: 'TRAIN A SOLDIER', s: tap + ' the drill yard. it takes someone with no trade, and a little iron: old wrecks along the road have some', n: 0, of: 1 };
  { const den = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home); if (den && !hLandOf(den).c && S.army.length < 9) return { t: 'CLEAR THE WOLF DEN', s: 'it lies ' + hWay(den.x, den.y) + ' of the fire. take your soldiers: ' + (mobileDevice ? "touch a squad's row, then FOLLOW ME" : 'hold Q, then FOLLOW ME'), n: min(3, S.army.length), of: 3 }; }
  if (S.raids && !has('tower')) return { t: 'RAISE A WATCH PLATFORM', s: 'someone up high sees a raid sooner, tells you what is in it, and shoots', n: floor(S.stock.wood), of: 30 };
  if (S.raids && !S.gate.w.lv && !S.gate.e.lv) return { t: 'CLOSE A ROAD WITH A GATE', s: tap + ' the road at either lamp. they must break it before they are in the street', n: floor(S.stock.wood), of: 40 };
  if (!has('kennel') && !S.told.kennel) return { t: 'BUILD A KENNEL', s: 'on the near side of the street. what lived in a den you have cleared can be brought home and tamed', n: floor(min(S.stock.wood, 25) + min(S.stock.stone, 5)), of: 30 };
  if (has('kennel') && !S.beasts.length && !S.told.beast) return { t: 'BRING A YOUNG ONE HOME', s: 'a den you have cleared has one left alone in it, for a few days. it wants meat from your pack: hunt on the way' };
  if (S.fire < 3) return { t: 'RAISE A GREAT FIRE', s: '50 wood, 40 stone and 8 iron. iron lies in old wrecks, and in the hills', n: floor(min(S.stock.wood, 50) + min(S.stock.stone, 40) + min(S.stock.iron, 8)), of: 98 };
  if (!S.told.table) return { t: 'LOOK AT THE WAR TABLE', s: (mobileDevice ? 'WAR TABLE' : 'M') + ': the whole country, who holds what, and where a squad could be sent without you' };
  return null;
}
