// ============================================================
//  THE HEARTH
//  A Hearth world is the same endless land with one thing changed: where the old village stood there is bare ground,
//  the stubs of its walls, and a cold ring of stones. Light the fire and a town grows around it, lot by lot, along
//  the old road. You see it two ways, and both are the same live place:
//    from above (the town plan: 3-overhead.js)   you choose what is built and who does what
//    from the street (the old game: 4-street.js) you walk it, go out past the last light to scavenge, and come home
//
//  HS is the town (saved with its world). TOWN is what is on screen now (never saved).
//    HS.fire    the hearth's level, 0 cold to 6. The fire's light is the town's ground: it holds HS.fire lots each way
//    HS.fuel    0 to 1: the fire eats wood from the store by itself; unfed, it burns low and nobody new comes
//    HS.stock   { wood, stone, food, iron, ember }: what the town has (your pack is your own until you stow it)
//    HS.lots    what stands where: key = lot number + row ('-2n' far side of the street, '3s' near side, '0p' the plaza)
//               { k kind, lv level standing (0 while first built), up being built, b progress 0..1, seed, w workers wanted, acc made but not yet hauled }
//    HS.folk    the people: { n name, sk look, job (a lot key) or null, ... where they are and what they are doing }
//  A lot is 9 tiles wide; lot i has its middle 14 + (|i| - 1) * 9 tiles from the fire; the plaza is the 19 tiles between.
// ============================================================
const TOWN = { view: 'walk', camX: 0, camY: 0, zoomD: 0, sel: null, speed: 1, feed: [], pops: [], drag: null, gkey: '', gcv: null, gx: null, ncv: null, nx: null, tip: null, t: 0, scav: null, hoverKey: null, hoverFolk: null, overUi: false, razeAsk: null, vl: 0, vt: 0, z: 2, mx: 0, my: 0, esc: -1, report: null };
let HS = null;
const HRES = ['wood', 'stone', 'food', 'iron', 'ember'], HCOST = ['wood', 'stone', 'iron', 'ember'];
const HRES_COL = { wood: '#d9a066', stone: '#c3c7d8', food: '#9bcc68', iron: '#8fb4d8', ember: '#ff9a3d' };
function hearthOver() { return !!WORLD.hearth && TOWN.view === 'over' && G.state === 'play'; }
function hearthSpeed() { return hearthOver() && !UI.open && !G.dialog ? TOWN.speed : 1; }
// the hearth, level by level: its name, and what raising it to that level costs [wood, stone, iron, ember]
const HFIRE = [{ n: 'COLD HEARTH' }, { n: 'SPARK', c: [6] }, { n: 'CAMPFIRE', c: [20, 10] }, { n: 'GREAT FIRE', c: [50, 40, 8] }, { n: 'BEACON', c: [60, 100, 30, 8] }, { n: 'HIGH BEACON', c: [80, 180, 60, 25] }, { n: 'THE UNDYING FIRE', c: [100, 300, 120, 60] }];
// what can be built. row: 'n' a building on the far side of the street, 's' a yard on the near side. fire: the hearth it needs.
// res: what its workers bring in (rate: per worker, per day of work). c: cost [wood, stone, iron, ember]. t: seconds to build.
const HB = {
  house: { n: 'HOME', row: 'n', fire: 1, d: 'Beds under a roof. Wanderers stay where there is one.', lv: [{ n: 'HIDE TENT', c: [8], t: 14, beds: 2 }, { n: 'COTTAGE', c: [30, 12], t: 40, beds: 4 }, { n: 'TOWNHOUSE', c: [40, 60, 10], t: 80, beds: 6 }] },
  store: { n: 'STORE', row: 'n', fire: 1, d: 'Room to keep what is brought home. F here stows your pack.', lv: [{ n: 'STOCKPILE', c: [10], t: 14, cap: 150 }, { n: 'BARN', c: [50, 20], t: 50, cap: 400 }, { n: 'GRANARY', c: [60, 120, 20], t: 100, cap: 1000 }] },
  lumber: { n: 'WOODCUTTERS', row: 'n', fire: 1, res: 'wood', tool: 'flint_axe', d: 'Its folk go out to the trees and come home with wood.', lv: [{ n: "WOODCUTTERS' CAMP", c: [12], t: 18, slots: 2, rate: 40 }, { n: 'SAW YARD', c: [45, 20], t: 50, slots: 4, rate: 52 }] },
  mason: { n: 'STONECUTTERS', row: 'n', fire: 2, res: 'stone', tool: 'flint_pick', d: 'Its folk break stone out of the hills and cart it in.', lv: [{ n: "STONECUTTERS' YARD", c: [20], t: 22, slots: 2, rate: 30 }, { n: "MASONS' LODGE", c: [40, 40, 5], t: 55, slots: 4, rate: 42 }] },
  farm: { n: 'FIELD', row: 's', fire: 1, res: 'food', tool: 'stone_shovel', d: 'Two pairs of hands and a little patience: food for the town.', lv: [{ n: 'FIELD', c: [10], t: 16, slots: 2, rate: 36 }] },
  well: { n: 'WELL', row: 's', fire: 2, one: 1, d: 'Water within reach: every field gives a quarter more.', lv: [{ n: 'WELL', c: [0, 20], t: 25 }] },
  forge: { n: 'FORGE', row: 'n', fire: 2, res: 'iron', tool: 'flint_pick', d: 'Its folk dig ore out of the old seams and smelt it. A better forge arms every soldier better.', lv: [{ n: 'BLOOMERY', c: [20, 30], t: 40, slots: 2, rate: 7 }, { n: 'FORGE', c: [40, 60, 12], t: 70, slots: 3, rate: 9 }, { n: 'ARMOURY', c: [60, 120, 40, 6], t: 110, slots: 4, rate: 11 }] },
  barracks: { n: 'BARRACKS', row: 'n', fire: 2, d: 'Where townsfolk with no trade are made into soldiers.', lv: [{ n: 'DRILL YARD', c: [30, 10], t: 40, troops: 4 }, { n: 'BARRACKS', c: [50, 60, 10], t: 80, troops: 8 }, { n: 'GARRISON', c: [80, 140, 40], t: 130, troops: 12 }] },
  tower: { n: 'WATCHTOWER', row: 'n', fire: 2, d: 'An archer up high: a raid is seen sooner, and what comes near is shot at.', lv: [{ n: 'WATCH PLATFORM', c: [30], t: 35, range: 150, dmg: 8, up: 44 }, { n: 'WATCHTOWER', c: [40, 70, 8], t: 70, range: 185, dmg: 12, up: 58 }, { n: 'STONE TOWER', c: [40, 160, 30], t: 110, range: 215, dmg: 17, up: 76 }] },
  healer: { n: 'HEALER', row: 'n', fire: 3, one: 1, d: 'The wounded are carried here, and most of them walk out again.', lv: [{ n: "HEALER'S HUT", c: [40, 20, 0, 2], t: 50 }] },
  tavern: { n: 'TAVERN', row: 'n', fire: 3, one: 1, d: 'Word of a warm room travels: wanderers come twice as often, and soldiers keep their nerve.', lv: [{ n: 'TAVERN', c: [60, 30, 4], t: 60 }] }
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
function hPop(wx, text, col) { if (hearthOver()) { if (TOWN.pops.length < 24) TOWN.pops.push({ x: wx, text, col, t: 0 }); } else if (G.p && abs(wx - G.p.x) < 400) numPop(wx, hGround() - 26, text, col); }
function hDirty() { G.dirty = true; }
// the words that jump out of a fight (PERFECT, CLASH...) are for your own blows: a street full of soldiers stays readable
function hLoud(f) { return !WORLD.hearth || f === G.p || f === HMOB.me; }
// the town's own count of days, from the day its ground was first walked
const hTownDay = () => 1 + max(0, floor(worldDays() - (HS.born || 0)));

// ---------------- a new town, a town read from its save, a town written to it ----------------
function hearthNew() {
  const R = mulberry32((SEED ^ 0x48454152) | 0), ruins = {};
  for (const i of HLOTS) if (R() < .55) ruins[i + 'n'] = 1 + ((R() * 90) | 0);
  return { v: 1, fire: 0, fuel: 0, low: 0, stock: { wood: 0, stone: 0, food: 0, iron: 0, ember: 0 }, lots: {}, queue: [], ruins, folk: [], sites: {}, come: 0, eat: 0, hungry: 0, days: 0, told: {}, ...hArmyBlank(), ...hRaidBlank() };
}
function hearthLoad(d) {
  TOWN.sel = null; TOWN.feed = []; TOWN.pops = []; TOWN.report = null; TOWN.gkey = ''; TOWN.scav = null; TOWN.speed = 1; TOWN.view = 'walk'; TOWN.drag = null; TOWN.razeAsk = null; TOWN.hoverKey = null; TOWN.hoverFolk = null; hSiteClear();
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
  if (d.sites && typeof d.sites === 'object') for (const k in d.sites) if (Array.isArray(d.sites[k])) S.sites[k] = [d.sites[k][0] | 0, num(d.sites[k][1], 0)];
  if (d.told && typeof d.told === 'object') S.told = d.told;
  if (isFinite(d.born)) S.born = +d.born;
  hArmyLoad(S, d); hRaidLoad(S, d);
  hAssign();
}
function hearthSave() {
  const S = HS; if (!S) return null; const lots = {};
  for (const k in S.lots) { const L = S.lots[k]; lots[k] = { k: L.k, lv: L.lv, up: L.up, b: r2(L.b), seed: L.seed, acc: r1(L.acc || 0) }; if (L.w !== undefined) lots[k].w = L.w; if (L.fire) lots[k].fire = 1; }
  const stock = {}; for (const r of HRES) stock[r] = r1(S.stock[r]);
  return Object.assign({ v: 1, fire: S.fire, fuel: r2(S.fuel), stock, lots, ruins: S.ruins, folk: S.folk.map(f => [f.n, f.sk, f.job || 0]), sites: S.sites, come: S.come | 0, eat: r2(S.eat), hungry: S.hungry, days: r2(S.days), told: S.told, born: S.born }, hArmySave(), hRaidSave());
}
// the world has just opened
function hearthBegin(fresh) {
  const p = G.p; TOWN.camX = hMid(); TOWN.camY = 164; TOWN.zoomD = 0; TOWN.sel = null;
  TOWN.view = hAtHome(p.x + 3) && !DIM ? 'over' : 'walk';
  G.found.add('village');   // (this is home: no need to be told its name on walking in)
  G.banner = { text: 'HEARTHHOLD', sub: fresh ? 'a cold hearth on the old road. it is yours to light' : HS.fire ? 'day ' + hTownDay() + '. the fire is ' + (HS.low ? 'low' : 'lit') : 'the hearth is still cold', t: 0 };
  if (fresh) { say('A ring of cold stones, the stubs of old walls, and the road running out both ways into the dark.'); say('A fire needs wood. There is none here: go out along the road and bring some back. TAB walks you out.'); }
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
  const x = hLotPx(hKeyI(key)); if (!hearthOver() && G.p && abs(x - G.p.x) < 300) burst(x, hGround() - 20, 18, SPARK, 2, 40, { glow: 1, g: -.01 });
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
  if (!HS.fire) hearthStow(true);   // (the first wood goes straight from your pack to the stones)
  if (hFireWhy()) { sfx('deny'); if (!HS.fire) say('The stones are cold. Six pieces of wood would be enough for a spark.'); return false; }
  hPay(HFIRE[HS.fire + 1].c); HS.fire++; HS.fuel = 1; HS.low = 0; hDirty();
  const x = hMid(), y = hGround(); G.flash = .5; G.flashCol = '255,170,80'; sfx('fire', 0); sfx('shrine', 0); addShake(1.2);
  if (!hearthOver()) burst(x, y - 8, 46, SPARK, 3, 70, { glow: 1, g: -.02 });
  G.banner = { text: HS.fire === 1 ? 'THE HEARTH IS LIT' : HFIRE[HS.fire].n, sub: HS.fire === 1 ? 'light is ground you hold. others will see it' : 'the light reaches further: ' + hReach() + ' lots each way', t: 0 };
  if (HS.fire === 1) { HS.come = 200; say('There. Now it can be seen from the road, and the road is not empty. Someone will come.'); say('From above (TAB) the lit ground shows as plots. Pick one beside the fire and raise a tent.'); }
  return true;
}

// ---------------- your pack and the town's store ----------------
// what a thing is worth to the town; anything not here (tools, weapons, hides, cloth...) is yours to keep or craft with
const HVAL = {
  wood: { stick: 1, log: 3, plank: 2, bark: 1, reed: 1, twine: 1, rope: 2, resin: 1, charcoal: 1, logwall: 3, beam: 3, beamh: 3, platform: 1, ladder: 2, fence: 1, wattle: 1, thatch: 1, rootwood: 2 },
  stone: { rock: 1, flint: 1, cobble: 2, cutstone: 3, brick: 2, clay: 1, gravel: 1, mortar: 1, deepstone: 2, basalt: 2, slagrock: 1, mudbrick: 1, packed: 1, polished: 3 },
  iron: { coal: 1, copper_ore: 1, tin_ore: 1, iron_ore: 2, copper_bar: 3, tin_bar: 3, bronze_bar: 4, iron_bar: 5, steel_bar: 8, fittings: 2, chain: 2, rust_plate: 2, ancient_gear: 4 },
  ember: { cinder: 1, shard: 3, hollow_ash: 1, cinder_gland: 2, cinderite_ore: 2, charged_shard: 5, cinder_bar: 6, ember_bar: 10 }
};
function hItemValue(id) {
  const it = IT[id]; if (!it) return null; for (const r of HCOST) if (HVAL[r][id]) return [r, HVAL[r][id]];
  if (id === 'egg') return ['food', 1]; if (it.type === 'food' && it.food >= 4 && !it.brew) return ['food', max(1, round(it.food / 4))]; return null;
}
// what you carry of one resource, as the town would count it
function hCarried(res) { let n = 0; for (let i = 0; i < INV_N; i++) { const s = inv[i]; if (!s) continue; const v = hItemValue(s.id); if (v && v[0] === res) n += v[1] * s.n; } return n; }
// everything in your pack that the town can use goes into the store (food in your top row stays: those are your rations)
function hearthStow(quiet) {
  const got = {}; let full = false, any = false;
  for (let i = 0; i < INV_N; i++) {
    const s = inv[i]; if (!s) continue; const v = hItemValue(s.id); if (!v || (v[0] === 'food' && i < 10)) continue; any = true;
    const k = min(s.n, floor(max(0, hCap() - HS.stock[v[0]]) / v[1])); if (k <= 0) { full = true; continue; }
    HS.stock[v[0]] += k * v[1]; got[v[0]] = (got[v[0]] || 0) + k * v[1]; s.n -= k; if (s.n <= 0) inv[i] = null; else full = true;
  }
  const parts = HRES.filter(r => got[r]).map(r => '+' + got[r] + ' ' + r);
  if (parts.length) { G.dirty = true; sfx('pickup', 0); hSay('Stowed: ' + parts.join(', ') + '.', '#7ddc6f'); if (G.p && !hearthOver()) numPop(G.p.x + 3, G.p.y - 6, parts[0], HRES_COL[HRES.find(r => got[r])]); }
  if (!quiet) { if (full) hSay('The store is full (' + hCap() + ' of each). A bigger store holds more.', '#ff9a8a'); else if (!parts.length) hSay(any ? 'The store is full.' : 'Nothing in your pack the town can use.'); }
  return parts.length > 0;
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
    while (have.length < want) { const f = F.find(q => !q.job && !q.out && !q.party); if (!f) break; f.job = key; f.st = 'start'; f.t = 0; have.push(f); }
  }
}
const hIdle = () => HS.folk.filter(f => !f.job && !f.party).length;
// how fast a thing goes up: you alone at 1, half as much again for each pair of idle hands, up to four
const hBuildK = () => 1 + .5 * min(4, hIdle());

// ---------------- one tick of the town ----------------
function hearthTick() {
  const S = HS; if (!S) return; TOWN.t++; const day = G.dn > .3, p = G.p;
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
  // mouths (the first three find their own)
  S.eat += max(0, S.folk.length + S.army.length - 3) * 8 / 36000;
  while (S.eat >= 1) { S.eat--; if (S.stock.food >= 1) { S.stock.food--; S.hungry = 0; } else if (++S.hungry === 7) hSay('There is nothing to eat. Hungry hands work at half the pace.', '#ff9a8a'); }
  if (S.hungry > 40 && S.folk.length > 3) { const f = S.folk.filter(q => !q.out).pop(); if (f) { S.folk.splice(S.folk.indexOf(f), 1); S.hungry = 12; hSay(f.n + ' has left to find food elsewhere.', '#ff9a8a'); hAssign(); } }
  // wanderers come to the light
  if (S.fire > 0 && --S.come <= 0) { S.come = round((2400 + ((Math.random() * 2400) | 0)) * (hKindOn('tavern') ? .5 : 1)); if (!S.low && S.folk.length + S.army.length < hBeds() && (S.stock.food >= 4 || S.folk.length < 3) && S.hungry < 7) { hFolkCome(); if (S.folk.length === 1) S.come = 500; } }
  hFolkTick(day && !hRaidOn()); hScavTick(); hArmyTick(); hRaidTick();
  // at home, you eat from the store
  if (G.time % 150 === 0 && p && G.food < 60 && S.stock.food >= 1 && hAtHome(p.x + 3) && !DIM) { S.stock.food--; G.food = min(100, G.food + 14); }
  // trouble ends the view from above
  if (TOWN.view === 'over' && p && (p.dead || p.hurtT > 0 || !hAtHome(p.x + 3) || DIM)) hearthView('walk');
  for (let i = TOWN.feed.length - 1; i >= 0; i--) if (++TOWN.feed[i].t > 420) TOWN.feed.splice(i, 1);
  for (let i = TOWN.pops.length - 1; i >= 0; i--) if (++TOWN.pops[i].t > 70) TOWN.pops.splice(i, 1);
  if (TOWN.report && ++TOWN.report.t > 1300) TOWN.report = null;
  if (G.time % 600 === 0) { S.days = worldDays(); G.dirty = true; }
}
function hearthView(v) {
  if (v === 'over') { const p = G.p; if (!p || p.dead || DIM) return false; if (!hAtHome(p.x + 3)) { hSay('You must be home to see the town from above.', '#ff9a8a'); sfx('deny'); return false; } closeUI(); TOWN.camX = clamp(p.x + 3, hMid() - 500, hMid() + 500); }
  else { TOWN.sel = null; TOWN.drag = null; HARMY.psel = -1; HARMY.place = -1; if (UI.open === 'hearth') closeUI(); snapCam(); }
  TOWN.view = v; TOWN.scav = null; sfx('ui'); return true;
}
// the Hearth's own keys. Tab: the town from above and back. Escape closes what is chosen before it opens the menu.
function hearthKey(k, e) {
  if (!HS || G.dialog) return false;
  if (k === 'Tab') { if (UI.open && UI.open !== 'hearth') return false; pressed.Tab = false; hearthView(TOWN.view === 'over' ? 'walk' : 'over'); return true; }
  if (k === 'KeyL' && !DIM && (!UI.open || UI.open === 'hearth')) { toggleUI('hearth'); sfx('ui'); return true; }
  if (hArmyKey(k)) return true;
  if (TOWN.view !== 'over') return false;
  if (k === 'Escape' && (TOWN.sel || HARMY.psel >= 0) && !UI.open) { TOWN.sel = null; TOWN.razeAsk = null; HARMY.psel = -1; HARMY.place = -1; sfx('ui'); return true; }
  if (UI.open) return false;
  if (k === 'Digit1' || k === 'Digit2' || k === 'Digit3') TOWN.speed = +k[5];
  // (the street's keys do nothing up here: only the menu, sound and the chat line go on to the game)
  if (k === 'Escape' || k === 'KeyP' || k === 'KeyO' || k === 'Enter' || k === 'NumpadEnter') return false;
  pressed[k] = false; return true;
}
// what to do next, while the town is young
function hGoal() {
  const S = HS, has = k => Object.values(S.lots).some(L => L.k === k);
  if (!S.fire) { const w = floor(S.stock.wood + hCarried('wood')); return w < 6 ? { t: 'FIND WOOD FOR THE FIRE', s: 'walk out along the road (TAB). scavenge what was left there', n: w, of: 6 } : { t: 'STRIKE THE SPARK', s: hearthOver() ? 'choose the cold hearth' : 'go to the cold hearth and press F' }; }
  if (!has('house')) return { t: 'RAISE A TENT', s: 'from above (TAB): pick a lit plot on the far side of the street', n: floor(S.stock.wood), of: 8 };
  if (!has('store')) return { t: 'BUILD A STOCKPILE', s: 'the pile by the fire holds only 40 of each', n: floor(S.stock.wood), of: 10 };
  if (!has('lumber')) return { t: "BUILD A WOODCUTTERS' CAMP", s: 'its folk bring wood in while you are away', n: floor(S.stock.wood), of: 12 };
  if (!has('farm')) return { t: 'PLANT A FIELD', s: 'on the near side of the street. more than three mouths need feeding', n: floor(S.stock.wood), of: 10 };
  if (S.fire < 2) return { t: 'RAISE THE HEARTH TO A CAMPFIRE', s: '20 wood and 10 stone: the light takes in more ground', n: floor(min(S.stock.wood, 20) + min(S.stock.stone, 10)), of: 30 };
  if (!has('mason')) return { t: "BUILD A STONECUTTERS' YARD", s: 'stone for cottages, barns and walls', n: floor(S.stock.wood), of: 20 };
  if (!has('barracks')) return { t: 'MARK OUT A DRILL YARD', s: 'the road is not safe, and a light draws more than wanderers', n: floor(min(S.stock.wood, 30) + min(S.stock.stone, 10)), of: 40 };
  if (!S.army.length) return { t: 'TRAIN A SOLDIER', s: 'choose the drill yard on the plan. it takes someone with no trade, and a little iron', n: 0, of: 1 };
  if (S.raids && !has('tower')) return { t: 'RAISE A WATCH PLATFORM', s: 'someone up high sees a raid sooner, tells you what is in it, and shoots', n: floor(S.stock.wood), of: 30 };
  if (S.raids && !S.gate.w.lv && !S.gate.e.lv) return { t: 'CLOSE A ROAD WITH A GATE', s: 'from above: choose the road at either lamp. they must break it before they are in the street', n: floor(S.stock.wood), of: 40 };
  if (S.fire < 3) return { t: 'RAISE A GREAT FIRE', s: '50 wood, 40 stone and 8 iron. iron lies out on the road, in what the dark left', n: floor(min(S.stock.wood, 50) + min(S.stock.stone, 40) + min(S.stock.iron, 8)), of: 98 };
  return null;
}
