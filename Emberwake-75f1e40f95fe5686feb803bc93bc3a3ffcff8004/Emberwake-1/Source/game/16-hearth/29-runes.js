// ============================================================
//  THE HEARTH: reagents, runes, the cauldron, and the forge's masterworks.
//  What the country's stranger things leave behind (a dire wolf's fang, a wraith's light caught in glass, a golem's
//  marrow) goes into the warden's satchel (HS.witch.bag), not the town's stores: it is witch's stuff.
//    HREAG / HDROP   the reagents, and who leaves which         hReagDrop   one of the dark's things killed by you or yours
//    HRUNE           eight runes: five for a blade, three for a coat. One of each is cut into your own (HS.witch.rune),
//                    and one of each into the whole army's (HS.witch.arun), at the forge, at home
//    HBREW           the cauldron (by your own hearth, or a witch's): draughts for you and yours, essence, and two inks
//                    that each teach a spell
//    HMASTER         two pieces the forge can make only with what the wild gives (8-panels.js lists them with the rest)
// ============================================================
// (at: where it is found, in a few words: BREWS names it under what lacks it, the satchel under the pointer. 6.13;
// who walks where: 30-bestiary.js hBestTick, 17-sites.js, 31-wild-places.js and 49-wayside.js)
const HREAG = {
  fang: { n: 'DIRE FANG', col: '#e8e3d2', d: "a dire wolf's tooth, as long as a finger", at: 'dire wolves, in the pinewoods after dark' },
  ash: { n: 'GRAVE ASH', col: '#a9adbf', d: 'what is left of the risen dead. it is still warm', at: 'the risen dead of barrows and old mines' },
  wisp: { n: 'WRAITH ESSENCE', col: '#8ff5c8', d: 'the light a bog wraith was, caught in glass', at: 'bog wraiths, in the marshes after dark' },   // (6.5: one name, as FINDS has it: it was 'bottled wisp' in the feed)
  heart: { n: 'HEARTWOOD', col: '#9bcc68', d: 'green wood out of a forest spirit. it never dries', at: 'forest spirits, in the pinewoods by day' },
  sigil: { n: 'CULT SIGIL', col: '#c58cf2', d: "a cultist's iron sign, cut with the eightfold mark", at: 'cultists, on the moors and in the marshes' },
  eye: { n: "HAG'S EYE", col: '#ffd35a', d: "a coven witch's glass eye. it still looks about", at: 'coven witches, in the marshes after dark' },
  cinder: { n: 'BLACK CINDER', col: '#ff6a2a', d: 'the coal at the heart of a corrupted knight', at: 'corrupted knights, in the crags and the ash' },
  marrow: { n: 'GOLEM MARROW', col: '#e0d4b8', d: "the binding in a bone golem's bones", at: 'bone golems, in the crags after dark' },
  root: { n: 'MANDRAKE', col: '#d9a066', d: 'a root shaped like a little man. it grows where witches have been', at: 'rare herbs by the roads, and burned camps' }
};
const HREAG_K = Object.keys(HREAG);
// what each kind leaves: [reagent, how many, how often]
const HDROP = {
  dire: [['fang', 1, .85]], wolf: [['fang', 1, .12]], gaunt: [['ash', 1, .5]], husk: [['ash', 1, .3]], wight: [['ash', 3, 1], ['root', 1, .5]],
  wraith: [['wisp', 1, .85]], spirit: [['heart', 1, 1], ['root', 1, .4]], cultist: [['sigil', 1, .7], ['root', 1, .2]], witch: [['eye', 1, .9], ['root', 1, .5]],
  knight: [['cinder', 1, .8]], golem: [['marrow', 2, 1], ['ash', 2, 1]], baron: [['cinder', 4, 1], ['eye', 1, 1]], gristle: [['eye', 3, 1], ['root', 3, 1]], king: [['marrow', 4, 1], ['ash', 4, 1]]
};
function hReagAdd(k, n, x, y) {
  const W = HS.witch; if (!W || !HREAG[k] || n <= 0 || hReagDead(k)) return 0; W.bag[k] = min(999, (W.bag[k] | 0) + n); G.dirty = true;   // (hReagDead: a find that went only into spells and brews is found no more. 88-satchel.js)
  if (x !== undefined) hPopAt(x, y, '+' + n + ' ' + HREAG[k].n.toLowerCase(), HREAG[k].col);
  if (!W.told['rg' + k]) { W.told['rg' + k] = 1; hSay('Into your satchel: ' + HREAG[k].n.toLowerCase() + ', ' + HREAG[k].d + '. ' + hSatPick(k), HREAG[k].col); }   // (9.11: and what it goes into now, and where that is made: 88-satchel.js)
  if (HS.mat && !HREAG_K.includes(k)) HS.mat.got[k] = (HS.mat.got[k] | 0) + n;   // (how many ever found)
  return n;
}
// one of them is dead, and it was you or yours: what it leaves goes into your satchel (if you are near; else it is lost)
function hReagDrop(u) {
  const D = HDROP[u.bk || u.pk]; if (!D) return; const c = HU.cmd; if (!c || hDist(c, u) > 420) return;
  for (const [k, n, p] of D) if (Math.random() < p) hReagAdd(k, n, u.x, u.y - 22);
}
const hReagHave = (o, k = 1) => { const W = HS.witch; for (const r in o) if ((W.bag[r] | 0) < o[r] * k) return false; return true; };
const hReagLack = (o, k = 1) => hPriceLack(null, o, k);   // (8.3: with numbers, 'needs 3 black cinder, you have 1': 1-hearth.js)
const hReagPay = (o, k = 1) => { const W = HS.witch; for (const r in o) W.bag[r] = max(0, (W.bag[r] | 0) - o[r] * k); G.dirty = true; };
const hReagStr = (o, k = 1) => Object.keys(o).map(r => o[r] * k + ' ' + HREAG[r].n.toLowerCase()).join(', ');

// ---------------- runes ----------------
// on: 'w' a blade, 'a' a coat. g: its glyph. c: the reagents it is cut with (the army's: three times as much), e: ember
const HRUNE = {
  kaun: { n: 'KAUN', on: 'w', g: 0, col: '#ff8a3d', d: 'fire: what the blade strikes catches alight', c: { cinder: 1, root: 1 }, e: 2 },
  isa: { n: 'ISA', on: 'w', g: 1, col: '#8fd8ff', d: 'ice: what the blade strikes is slowed', c: { wisp: 1, root: 1 }, e: 2 },
  thurs: { n: 'THURS', on: 'w', g: 2, col: '#c58cf2', d: 'the thorn: what the blade strikes is cursed a while', c: { sigil: 1, eye: 1 }, e: 2 },
  sowilo: { n: 'SOWILO', on: 'w', g: 3, col: '#fff1a8', d: "the sun: the blade bites the dark's own things half again as deep", c: { ash: 2, heart: 1 }, e: 3 },
  uruz: { n: 'URUZ', on: 'w', g: 4, col: '#e2483b', d: 'the aurochs: a fifth of every wound the blade gives mends whoever holds it', c: { fang: 2, marrow: 1 }, e: 3 },
  algiz: { n: 'ALGIZ', on: 'a', g: 5, col: '#8fe07c', d: 'the elk: less of every blow gets through the coat', c: { heart: 1, marrow: 1 }, e: 2 },
  ehwaz: { n: 'EHWAZ', on: 'a', g: 6, col: '#ffd35a', d: 'the horse: a quarter of every blow struck in close comes back on whoever struck it', c: { fang: 1, cinder: 1 }, e: 2 },
  berkana: { n: 'BERKANA', on: 'a', g: 7, col: '#c8f07c', d: 'the birch: wounds close by themselves, even in a fight', c: { heart: 2, root: 1 }, e: 2 }
};
const HRUNE_K = Object.keys(HRUNE);
function hRuneLearn(k, why) {
  const W = HS.witch, R = HRUNE[k]; if (!HSPELL_ON || !W || !R || W.runes.includes(k)) return false; W.runes.push(k); G.dirty = true; sfx('newmove', 0); sfx('chime', 0);   // (no runes now: 28-witch.js HSPELL_ON)
  G.banner = { text: 'THE RUNE ' + R.n, sub: (why ? why + '. ' : '') + R.d + '. cut it at the forge, at home', t: 0 };
  hChron('A rune learned: ' + R.n.toLowerCase() + '. ' + R.d + '. It can be cut into a ' + (R.on === 'w' ? 'blade' : 'coat') + ' at the forge, from the grimoire.', R.col); return true;
}
// whether it can be cut now: the army's costs three times as much
function hRuneWhy(k, army) {
  const W = HS.witch, R = HRUNE[k], u = HU.cmd; if (!R || !W.runes.includes(k)) return 'not known';
  if ((army ? W.arun : W.rune)[R.on] === k) return 'already cut';
  if (hForgeLv() < 1) return 'there is no forge in the town';
  if (!u || !(hAtHome(u.x) && abs(u.y - 184) < 150)) return 'at the forge, at home';
  const m = army ? 3 : 1; if (hStockN('ember') < R.e * m) return 'not enough ember in the store';
  return hReagLack(R.c, m);
}
// (paid now, and cut at the forge by your own hand for a while: 52-works.js. Pressed again, it is stopped)
const hRuneQ = (k, army) => hOrders().find(o => o.k === 'rune' && o.ref === k && !o.army === !army) || null;
function hRuneCut(k, army) {
  const q = hRuneQ(k, army); if (q) { hOrderBack(q); return false; }
  if (hRuneWhy(k, army)) { sfx('deny'); return false; } const R = HRUNE[k], m = army ? 3 : 1, S = BALANCE_CONFIG.work.secs;
  hReagPay(R.c, m); HS.stock.ember = max(0, HS.stock.ember - R.e * m); sfx('anvil', 0);
  return hOrderGive({ k: 'rune', ref: k, n: 'RUNE OF ' + R.n + (army ? ', FOR THE ARMY' : ''), army: army ? 1 : 0, secs: army ? S.runeArmy : S.rune, c: hC({ ember: R.e * m }), rg: R.c, m });
}
// a blow's sweep shows the rune in the blade (12-units.js asks)
function hRuneSlash(u) { const k = hRuneOf(u, 'w'); return k ? HRUNE[k].col : null; }
// berkana mends; a carved coat glows faintly in the dark (33-witch-air.js draws the glow)
function hRuneTick() {
  if (HU.t % 60) return; const W = HS.witch, rk = W.rune.a === 'berkana' || W.arun.a === 'berkana' ? hRuneK() : 1;
  for (const u of HU.list) { if (!hAlive(u) || u.team !== 0 || u.hp >= u.maxhp) continue; if (hRuneOf(u, 'a') === 'berkana') u.hp = min(u.maxhp, u.hp + (u === HU.cmd ? 1.6 : 1) * rk); if (u.ws && u.ws.mend > HU.t) u.hp = min(u.maxhp, u.hp + 1); }
  if (W.rune.a === 'berkana' && HU.cmd && HU.cmd.hp < HU.cmd.maxhp && HU.cmd.onScreen && HU.t % 240 === 0) hFx('ring', HU.cmd.x, HU.cmd.y - 4, { life: 18, r: 10, col: HRUNE.berkana.col });
}

// ---------------- the cauldron ----------------
// drink: what it does, to whom. ink: brewed once, and the spell is known
const HBREW = {
  ess: { n: 'ESSENCE PHILTRE', col: '#c58cf2', c: { eye: 1, root: 1 }, d: 'forty essence back, at once', drink() { const W = HS.witch; W.ess = min(hEssMax(), W.ess + 40); } },
  wolf: { n: 'WOLFSBLOOD', col: '#e2483b', c: { fang: 2, root: 1 }, d: 'you, and everyone of yours near you, run faster and strike harder, a while', drink() { hBrewAll(140, u => { hStatus(u, 'chant', 1500, HU.cmd); u.haste = HU.t + 1500; }); } },
  bark: { n: 'IRONBARK TONIC', col: '#9bcc68', c: { heart: 1, root: 1 }, d: 'you, and everyone of yours near you, take less from every blow and mend a little, a while', drink() { hBrewAll(140, u => { hStatus(u, 'bark', 2400, HU.cmd); hStatus(u, 'mend', 2400, HU.cmd); }); } },
  oil: { n: 'WITCH-FIRE OIL', col: '#ff8a3d', c: { cinder: 1, root: 1 }, d: 'every blade of yours leaves pitch on what it strikes, and a heavy blow sets it alight: fire on pitch, and it goes up. For most of a day', drink() { HWITCH.oil = HU.t + 9000; } },
  night: { n: 'NIGHT-EYE DRAUGHT', col: '#8ff5c8', c: { wisp: 1, root: 1 }, d: 'you see far into the dark, and the fog draws back from you, until the sun is up', drink() { HWITCH.night = HU.t + 12000; } },
  salamander: { n: 'SALAMANDER INK', ink: 'flame', col: '#ff6a2a', c: { cinder: 2, root: 1 }, d: 'written into the grimoire, it teaches the WALL OF FLAME' },
  drum: { n: 'WAR-DRUM INK', ink: 'chant', col: '#c8f07c', c: { fang: 2, sigil: 1, root: 1 }, d: 'written into the grimoire, it teaches the WAR CHANT' }
};
const HBREW_K = Object.keys(HBREW), HBREW_MAX = 5;
function hBrewAll(R, fn) { const c = HU.cmd; if (!c) return; for (const u of HU.list) if (u.team === 0 && hAlive(u) && hDist(u, c) <= R) fn(u); hFx('ring', c.x, c.y - 4, { life: 26, r: R * .5, col: '#c8f07c' }); }
// a cauldron: your own hearth, lit, or a witch's (31-wild-places.js says where those are)
function hCauldronNear() { const u = HU.cmd; if (!u) return false; if (HS.fire && hypot(u.x - hMid(), u.y - (HPLAN.fire + 4)) < 70) return true; return typeof hWildCauldron === 'function' && hWildCauldron(u); }
function hBrewWhy(k) {
  const W = HS.witch, B = HBREW[k]; if (!B) return 'no such thing';
  if (B.ink && W.known.includes(B.ink)) return 'already in the grimoire';
  if (!B.ink && (W.brews[k] | 0) >= HBREW_MAX) return 'you carry all you can';
  if (HU.cmd && hOrders().some(o => o.k === 'brew' && o.ref !== k && o.at !== '0p' && hypot(o.x - HU.cmd.x, o.y - HU.cmd.y) > 200)) return 'a brew waits at another cauldron';
  if (!hCauldronNear()) return 'at a cauldron: your own hearth, or a witch\'s';
  return hReagLack(B.c);
}
// (paid now, and stirred at the cauldron it is begun at, by your own hand, for a while: 52-works.js. Pressed again, it is stopped)
function hBrew(k) {
  const q = hOrders().find(o => o.k === 'brew' && o.ref === k); if (q) { hOrderBack(q); return false; }
  if (hBrewWhy(k)) { sfx('deny'); return false; } const B = HBREW[k], u = HU.cmd, S = BALANCE_CONFIG.work.secs, home = HS.fire && hypot(u.x - hMid(), u.y - (HPLAN.fire + 4)) < 70; hReagPay(B.c); sfx('stir', 0);
  if (u) for (let i = 0; i < 6; i++) hFx('dust', u.x + frand(-8, 8), u.y - 6 - i * 2, { life: 20 });
  return hOrderGive({ k: 'brew', ref: k, n: B.n, secs: B.ink ? S.ink : S.brew, rg: B.c, at: home ? '0p' : null, x: round(u.x), y: round(u.y) + 10 });
}
function hDrinkWhy(k) { const W = HS.witch, B = HBREW[k], u = HU.cmd; if (!B || B.ink) return 'not a draught'; if (!(W.brews[k] | 0)) return 'none brewed'; if (!u || !hAlive(u)) return 'you are down'; if (k === 'ess' && W.ess >= hEssMax()) return 'your essence is full'; return ''; }
function hDrink(k) {
  if (hDrinkWhy(k)) { sfx('deny'); return false; } const W = HS.witch, B = HBREW[k], u = HU.cmd; W.brews[k]--; B.drink(); sfx('heal', 0);
  hPopAt(u.x, u.y - 30, B.n, B.col); hFx('ring', u.x, u.y - 4, { life: 22, r: 16, col: B.col }); G.dirty = true; return true;
}

// ---------------- the forge's masterworks ----------------
// s: which of HS.witch.mw it is. c: goods from the store (HCOST's order, by name with hC). rg: what the wild gave
const HMASTER = [
  { s: 'w', n: 'RUNE-FORGED BLADE', forge: 2, c: hC({ iron: 16, ember: 4 }), rg: { fang: 3, marrow: 1 }, d: 'a blade quenched in golem marrow: your own blows land a sixth harder, and it takes a rune brighter' },
  { s: 'a', n: 'WITCH-WARDED MAIL', forge: 2, c: hC({ iron: 20, ember: 3 }), rg: { cinder: 2, heart: 2 }, d: 'mail sewn with heartwood and cinder: a tenth less of every blow gets through' }
];
// (8-panels.js hArmsList asks: a row the forge lists after its own, one masterwork at a time, where there is room)
// (8.3: fw, the forge's level it waits for (0: none), named and priced as everything else at the forge is)
function hWitchArms(out, fw) {
  const W = HS.witch; if (!W || !hWitchOn() || out.length > 5) return;
  const M = HMASTER.find(q => !W.mw[q.s]); if (M) out.push({ n: M.n, ic: M.s === 'w' ? HUI_IC.sword : HUI_IC.heart, c: M.c, lv: fw(M.forge), why: fw(M.forge) ? hNmNeed('forge', fw(M.forge)) : hPriceLack(M.c, M.rg), d: M.d + '. it also wants ' + hReagStr(M.rg), secs: BALANCE_CONFIG.work.secs.master, rg: M.rg, pay: () => hReagPay(M.rg), go: () => { W.mw[M.s] = 1; } });   // (what the wild gave is taken when it is ordered: 52-works.js)
}
