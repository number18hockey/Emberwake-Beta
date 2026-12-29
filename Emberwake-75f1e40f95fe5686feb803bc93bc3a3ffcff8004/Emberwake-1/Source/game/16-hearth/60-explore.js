// =====================================================================
//  EXPLORATION: the rare things each region keeps, what the town can make of them, a pack mule, and outposts
//
//  Every region of the country has things found nowhere else, and they go into the satchel with the reagents:
//    the Misty Woods (wood):     heartwood (a great oak split by a storm, or a forest spirit), silverleaf, dire pelts
//    the Cursed Marshes (fen):   bog iron, nightshade, and wraith essence (the bottled wisps off the bog wraiths)
//    the Highlands (crag, ash):  runestone shards; grimoires and lost blueprints in the ruins, barrows and mines
//    the enemy strongholds:      blacksteel and ember-heart crystals out of their vaults; cursed relics (the stock's own)
//  THE TOWN, FINDS shows what has been found and the RARE WORKS that can be made of it once, each for good: faster
//  building, better salves, a cloak, quicker gathering, a keener blade, lighter nights, stronger gates, more essence,
//  the old builders' plans (59-construct.js), blacksteel arms, and a hearthstone that eats less wood.
//
//  A pack mule from the stables (or, for the Nomad Coven, its wagon: 61-modes.js) follows the warden and carries more;
//  E by it sends it home with the load, and it comes back once the store has taken it. A lit waystone can be given an
//  OUTPOST, a brazier and a guard post: each morning a cart comes down the road from it with what that region gives.
//
//  All of it from BALANCE_CONFIG.explore. The new gatherable things are placed after everything else in the country,
//  by a hand of their own, so nothing that was there moves and every save's gathered nodes keep their numbers.
// =====================================================================
const HEXP = BALANCE_CONFIG.explore;

// ---------------- the things themselves ----------------
Object.assign(HREAG, {
  silverleaf: { n: 'SILVERLEAF', col: '#cfe8e0', d: 'a pale herb of the misty woods. it bruises silver' },
  pelt: { n: 'DIRE PELT', col: '#a08a70', d: "a dire wolf's hide, thick enough to turn a knife" },
  bogiron: { n: 'BOG IRON', col: '#b0704a', d: 'rust-red lumps raked out of the marsh. it smiths hard' },
  nightshade: { n: 'NIGHTSHADE', col: '#9a72d0', d: 'a purple berry of the cursed marsh. a drop dulls pain; more stops a heart' },
  runeshard: { n: 'RUNESTONE SHARD', col: '#9fb8d8', d: 'a chip off a standing stone, the old cut still in it' },
  grimoire: { n: 'GRIMOIRE', col: '#c79bff', d: 'the book of some dead witch, written small and close' },
  blueprint: { n: 'LOST BLUEPRINT', col: '#e8dcc0', d: "an old master builder's plan, drawn on vellum" },
  blacksteel: { n: 'BLACKSTEEL', col: '#7a7e94', d: 'the dark metal of the strongholds. it takes an edge and keeps it' },
  emberheart: { n: 'EMBER-HEART CRYSTAL', col: '#ff6a3a', d: 'a crystal with a coal at its heart that never goes out' }
});
// the twelve, by where they are found (relics are the stock's own). (8.4: FINDS lists each find by itself now, with every
// place it comes from: hFindFrom)
const HMAT = [
  { n: 'THE MISTY WOODS', col: '#9bcc68', k: ['heart', 'silverleaf', 'pelt'], how: 'heartwood from the great oaks split by storms (and from forest spirits), silverleaf in the undergrowth, pelts off the dire wolves' },
  { n: 'THE CURSED MARSHES', col: '#8ff5c8', k: ['bogiron', 'nightshade', 'wisp'], how: 'bog iron and nightshade in the fens; wraith essence is the light a bog wraith was, bottled when it falls' },
  { n: 'THE HIGHLANDS & RUINS', col: '#9fb8d8', k: ['runeshard', 'grimoire', 'blueprint'], how: 'runestone shards in the crags and the ash; grimoires and lost blueprints in ruins, barrows and old mines, more often up in the crags' },
  { n: 'THE STRONGHOLDS', col: '#ff9a8a', k: ['blacksteel', 'emberheart', 'relics'], how: 'blacksteel and ember-heart crystals out of the vaults of a stronghold you take (the greater it is, the more); cursed relics are found all over' }
];
const HMAT_N = { heart: 'HEARTWOOD', relics: 'CURSED RELICS' };   // (the wisp's own name is HREAG's: 29-runes.js)
const hMatName = k => HMAT_N[k] || (HREAG[k] ? HREAG[k].n : String(k).toUpperCase());
const hMatHave = k => k === 'relics' ? floor(HS.stock.relics) : (HS.witch.bag[k] | 0);
const hMatPct = v => round(v * 100) + '%';
function hMatGem(c, x, y, k, dim) { if (k === 'relics' || !HREAG[k]) { c.globalAlpha = dim ? .35 : 1; c.drawImage(HICON.relics, x - 1, y - 1); c.globalAlpha = 1; } else hReagGem(c, x, y, k, dim); }
// into the satchel (HS.mat.got counts what was ever found: 29-runes.js)
function hMatAdd(k, n, x, y) { return HS && HS.witch ? hReagAdd(k, n, x, y) : 0; }

// what dire wolves leave now as well
for (const [kind, k, n, p] of HEXP.drops) (HDROP[kind] || (HDROP[kind] = [])).push([k, n, p]);

// ---------------- where they lie ----------------
const HMAT_LAB = { heartoak: ['cut out the heartwood', 'chop'], silverleaf: ['gather silverleaf', 'pickup'], bogiron: ['rake out bog iron', 'mine'], nightshade: ['pick nightshade', 'pickup'], runeshard: ['chip off a runestone shard', 'mine'] };
const HMAT_RES = { heartoak: 'wood', silverleaf: 'food', bogiron: 'ore', nightshade: 'food', runeshard: 'stone' };   // (the colour of its chips: 27-feel.js)
for (const k in HEXP.node) { const D = HEXP.node[k], L = HMAT_LAB[k] || ['gather it', 'pickup']; HNODE[k] = { res: HMAT_RES[k] || 'wood', per: D.per, of: D.of, t: D.t, back: D.back, reag: D.reag, lab: L[0], snd: L[1] }; }
Object.assign(HNODE_LV, { heartoak: 8, silverleaf: 9, bogiron: 10, nightshade: 11, runeshard: 12 });
// laid out with the country (10-country.js asks, after everything else): open grass that can be walked to, well clear of
// the town and of every place, a handful in each region by its kind, a few more the further out
function hMatNodes() {
  const C = HC, R = mulberry32((SEED ^ 0x4d415453) | 0), N = HEXP.nodes, sanct = C.sanct ? C.sanct.list : [], mid = hMid(), way = C.way ? C.way.stones.concat(C.way.spots) : [];
  const ok = (x, y) => {
    const i = (x - C.x0) >> 4, j = (y - C.y0) >> 4, o = j * C.tw + i; if (i < 1 || j < 1 || i >= C.tw - 1 || j >= C.th - 1 || C.k[o] !== HK.grass || !C.ok[o]) return false;
    if (abs(x - mid) < 900 && y > -80 && y < 420) return false; if (C.nodes.some(q => abs(q.x - x) + abs(q.y - y) < 40)) return false;
    for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + 16) return false;
    for (const q of C.wild || []) if (hypot(q.x - x, q.y - y) < q.r + 16) return false;
    for (const q of sanct) if (hypot(q.x - x, q.y - y) < q.r + 16) return false;
    for (const q of way) if (hypot(q.x - x, q.y - y) < (q.r || 30) + 40) return false;
    return !hInCastle(x, y, 40);
  };
  for (const reg of C.regs) {
    const L = N[reg.bio]; if (reg.home || !L) continue;
    for (const [k, n, more] of L) for (let q = 0, m = n + more * max(0, (reg.ring | 0) - 1); q < m; q++)
      for (let t = 0; t < 60; t++) { const x = round(reg.x + 40 + R() * (HREG.w - 80)), y = round(reg.y + 40 + R() * (HREG.h - 80)); if (!ok(x, y)) continue; C.nodes.push({ id: C.nodes.length, k, x, y, reg: reg.id, seed: (R() * 997) | 0 }); break; }
  }
}
// one of them taken (15-warden.js hNodeTake asks): into the satchel, not the pack
function hMatTake(n, D) {
  const S = HS, q = S.nodes[n.id] || (S.nodes[n.id] = [0, 0]), k = D.per + (HWD.perk.find ? 1 : 0);
  hMatAdd(D.reag, k, n.x, n.y - 18); q[0]++; if (q[0] >= D.of) q[1] = D.back ? r2(worldDays() + D.back) : 0;
  sfx(D.snd, 0); hFx('dust', n.x, n.y - 4, { life: 16 }); hFeelStrike(n, true); G.dirty = true;
  return hNodeLeft(n) > 0;
}
// a ruin, a barrow or a mine is quiet (17-sites.js hSiteCleared asks, and 18-wartable.js for a party): now and then an old
// book or plan in it. Gives what was found, as { grimoire: 1, blueprint: 1 }
function hMatRuin(s) {
  const Rn = HEXP.ruin, got = {}, put = (r, n, y) => { const k = hMatAdd(r, n, s.x, s.y - y); if (k) got[r] = k; }; if (s.kind !== 'ruin' && s.kind !== 'barrow' && s.kind !== 'mine') return got;
  const k = HC.regs[s.reg] && HC.regs[s.reg].bio === 'crag' ? Rn.crag : 1;
  if (Math.random() < Rn.grimoire * k) put('grimoire', 1, 30);
  // (U.3: the first old place made quiet always holds a plan, now that plans teach buildings: 98-craft.js)
  const first = !HCRAFTS.all && !(HS.mat && HS.mat.got.blueprint) ? BALANCE_CONFIG.craft.first : 0;
  if (first) put('blueprint', first, 40); else if (Math.random() < Rn.blueprint * k) put('blueprint', 1, 40); return got;
}
// a stronghold is taken (53-conquest.js hConquer asks): what was in its vaults, by its rank
function hMatSpoils(rank, got, x, y) {
  const Sp = HEXP.spoils, r = clamp(rank | 0, 0, 4), b = Sp.blacksteel[r] | 0, e = Sp.emberheart[r] | 0, bp = HCRAFTS.all ? 0 : BALANCE_CONFIG.craft.hold;
  if (bp) { hMatAdd('blueprint', bp, x, y - 50); got.push(['Out of its vault: ' + (bp > 1 ? bp + ' lost blueprints' : 'a lost blueprint') + '. BUILD' + hKeyAfter('build') + ', PLANS: it teaches a plan at once.', '#e8dcc0']); }   // (U.3: 98-craft.js)
  if (!b && !e) return;
  if (b) hMatAdd('blacksteel', b, x, y - 30); if (e) hMatAdd('emberheart', e, x, y - 40);
  got.push(['Out of its vaults: ' + [b ? b + ' blacksteel' : '', e ? e + ' ember-heart crystal' + (e > 1 ? 's' : '') : ''].filter(Boolean).join(' and ') + '. THE TOWN, FINDS says what can be made of them.', '#ff9a3d']);
}

// ---------------- how they look on the ground ----------------
{
  const node1 = HDRAW.node; HDRAW.node = function (K, lv, o) {
    if (lv < 8 || lv > 12) { node1(K, lv, o); return; }
    const { rc, px, ri, R } = K, Wd = HPAL.wood, S = HPAL.stone, L = HPAL.leaf;
    if (lv === 8) {   // a great oak split by a storm: the green heartwood shows in the cleft
      K.begin(26, 27); const G = ['#3d5a2a', '#5a8a3a', '#9bcc68', '#d8f0a8'];
      hBlob(K, 13, 8, 8, ['', L[1], L[2], L[3], L[4]], 1.5); hBlob(K, 6, 10, 5, ['', L[1], L[2], L[3], L[4]], 1.4);
      rc(9, 11, 9, 14, Wd[2]); rc(9, 11, 2, 14, Wd[1]); rc(16, 11, 2, 14, Wd[3]); for (let y = 13; y < 24; y += ri(2, 4)) px(10 + ri(0, 6), y, Wd[1]);
      rc(12, 13, 3, 9, G[0]); rc(13, 14, 1, 7, G[2]); px(13, 15, G[3]); px(12, 18, G[1]);
      rc(6, 24, 15, 2, Wd[1]); px(7, 23, Wd[2]); px(19, 23, Wd[2]); K.tuft(2, 26); K.tuft(21, 26); o.glow.push([13, 17, 9, 1]); return;
    }
    if (lv === 9) {   // silverleaf: a low clump of pale leaves
      K.begin(14, 10); const C = ['#4a6a60', '#8ab0a4', '#cfe8e0', '#f4fffa'];
      for (const [x0, h] of [[2, 5], [5, 8], [8, 6], [11, 4]]) for (let y = 0; y < h; y++) { px(x0, 9 - y, C[y > h - 3 ? 2 : 1]); if (y > 1 && !(y & 1)) { px(x0 - 1, 9 - y, C[2]); px(x0 + 1, 10 - y, C[1]); } }
      px(5, 1, C[3]); px(8, 3, C[3]); px(2, 4, C[3]); rc(1, 9, 12, 1, C[0]); return;
    }
    if (lv === 10) {   // bog iron: rust-red lumps in a black pool
      K.begin(20, 9); rc(1, 4, 18, 4, '#1e2420'); rc(3, 3, 14, 1, '#1e2420'); rc(2, 8, 16, 1, '#2a3028'); px(5, 4, '#4a6a6a'); px(14, 6, '#4a6a6a');
      for (let k = 0; k < 6; k++) { const X = ri(3, 15), Y = ri(2, 6); rc(X, Y, 2, 2, '#8a4a2a'); px(X, Y, '#d08a5a'); }
      K.tuft(0, 8); K.tuft(17, 8); return;
    }
    if (lv === 11) {   // nightshade: a dark bush hung with purple berries
      K.begin(15, 12); hBlob(K, 7, 6, 6, ['', '#1e2a1e', '#2e3e2a', '#3e5236', '#52683e'], 1.3);
      for (let k = 0; k < 8; k++) { const X = ri(2, 12), Y = ri(2, 9); K.atop(() => { px(X, Y, '#7a5aa8'); if (R() < .5) px(X, Y - 1, '#c8a8f0'); }); } return;
    }
    // a broken standing stone, a rune still glowing in it
    K.begin(16, 20); hRock(K, 0, 19, 16, 5); rc(5, 3, 7, 15, S[2]); rc(5, 3, 2, 15, S[3]); rc(11, 4, 1, 14, S[1]); px(6, 2, S[3]); px(8, 2, S[2]); px(10, 3, S[2]);
    const g = '#9fd8ff'; px(8, 7, g); px(8, 8, g); px(9, 9, g); px(7, 10, g); px(8, 11, g); px(8, 12, g); px(9, 13, g); o.glow.push([8, 10, 14, 1]);
  };
}

// ---------------- what the town can make of them, once each ----------------
// effect fields (BALANCE_CONFIG.explore.works): build, salve, gather, night, gate, fuel multiply; hp, dm, arm, ess add
const HMATW = {
  beams: { n: 'HEARTWOOD BEAMS', d: D => 'frames of heartwood never warp: the town builds ' + hMatPct(D.build - 1) + ' faster' },
  poultice: { n: 'SILVERLEAF POULTICE', d: D => 'salves boiled with silverleaf and a drop of nightshade mend ' + hMatPct(D.salve - 1) + ' more' },
  cloak: { n: 'DIRE-PELT CLOAK', d: D => 'a cloak of dire wolf hide, pinned with heartwood: ' + D.hp + ' more health for you' },
  tools: { n: 'BOG-IRON TOOLS', d: D => 'heavy tools smithed of bog iron: whatever you gather takes ' + hMatPct(1 - D.gather) + ' less time' },
  edge: { n: 'NIGHTSHADE EDGE', d: D => 'your blade oiled with nightshade and wraith essence: it strikes ' + hMatPct(D.dm) + ' harder' },
  lanterns: { n: 'WISP LANTERNS', d: D => 'wraith light in glass, hung all about: the nights fall ' + hMatPct(1 - D.night) + ' lighter' },
  wards: { n: 'RUNESTONE WARDS', d: D => 'the old shards set into gates and walls: they stand ' + hMatPct(D.gate - 1) + ' longer' },
  studies: { n: 'GRIMOIRE STUDIES', d: D => 'what the dead witches wrote, read by the fire: ' + D.ess + ' more essence' },
  plans: { n: "THE OLD MASTERS' PLANS", d: () => { const P = BALANCE_CONFIG.construct.plans; return 'the lost blueprints, pieced together: a building taken down gives back ' + hMatPct(P.refund) + (P.fee ? ', and moving one costs less' : ', and moving one costs nothing'); } },
  blacksteel: { n: 'BLACKSTEEL ARMS', d: D => 'your blade and mail reforged with blacksteel: ' + hMatPct(D.dm) + ' harder blows and ' + hMatPct(D.arm) + ' more armour' },
  hearthstone: { n: 'EMBER-HEART HEARTHSTONE', d: D => 'an ember-heart crystal set under the hearth: the fire eats ' + hMatPct(1 - D.fuel) + ' less wood' }
};
function hMatOn(k) { return !!(HS && HS.mat && HS.mat.made[k]); }
function hRareK(f) { let k = 1; if (!HS || !HS.mat) return k; for (const id in HS.mat.made) { const D = HEXP.works[id]; if (D && typeof D[f] === 'number') k *= D[f]; } return k; }
function hRareAdd(f) { let n = 0; if (!HS || !HS.mat) return n; for (const id in HS.mat.made) { const D = HEXP.works[id]; if (D && typeof D[f] === 'number') n += D[f]; } return n; }
function hWorkWhy(id) {
  const S = HS, D = HEXP.works[id]; if (!D) return 'there is no such work'; if (S.mat.made[id]) return 'made already'; if (!S.fire) return 'the hearth is cold';
  if (D.at && !hKindOn(D.at)) return hNmNeed(D.at, 1);   // (9.11: made at a building of the town's: 'needs a KENNEL (BUILD: 25 wood, 5 stone)'. 88-satchel.js)
  return hPriceMore(hC(D.c), D.rg);   // (8.4: what it is short of, as its row says it: 'needs 2 more blacksteel and 4 more iron'. 1-hearth.js)
}
function hWorkMake(id) {
  const S = HS, D = HEXP.works[id], N = HMATW[id], why = hWorkWhy(id); if (why) { sfx('deny'); hSay(N.n.charAt(0) + N.n.slice(1).toLowerCase() + ': ' + why + '.', '#ff9a8a'); return false; }
  hReagPay(D.rg); hPay(hC(D.c)); S.mat.made[id] = hTownDay(); HWD.gkey = ''; for (const a of S.army) if (a.u) hSoldierStats(a, a.u);
  sfx('quest', 0); hToast(N.n, N.d(D), '#ffb347', HICON.relics); hLog('Made of rare things: ' + N.n.toLowerCase() + '.', '#ffb347'); G.dirty = true; return true;
}
// how the rare works reach the rest of the game (15-warden.js, 14-view.js, 28-witch.js ask)
function hGatherK() { return hRareK('gather'); }
function hWardenHp() { return hRareAdd('hp') + hHeirAdd('hp'); }
function hWardenDm() { return 1 + hRareAdd('dm') + hHeirAdd('dm'); }
function hWardenArm() { return hRareAdd('arm'); }
function hWardenKey() { return HS && HS.mat ? Object.keys(HS.mat.made).join(',') + '|' + hHeirKey() : ''; }
function hNightMul() { return HS ? hRareK('night') * hMoonNight() * hTraitK('night') : 1; }
function hEssExtra() { return hRareAdd('ess'); }

// ---------------- THE TOWN, FINDS ----------------
// (8.4: each find of the satchel once it has been held, in the satchel's own order: its name and how many, where it comes
// from and what uses it, in words; the kinds not held yet are one line under them, as the stores have it. Beside them the
// rare works that a find held goes into, each in words: its name, its price with what you have of each (red where short),
// and why MAKE waits. Each list goes on under the wheel, or a finger)
const HFIND = { top: 0 };   // (how far down the satchel's list the wheel has gone)
const hFindHeld = k => !!HS.witch && ((HS.witch.bag[k] | 0) > 0 || !!HS.witch.told['rg' + k] || (HS.mat && HS.mat.got[k] | 0) > 0);
// where a find comes from, a few words each: the beasts that leave it (HDROP; a lord by name), what grows or lies out in the
// country by region (HEXP.node), and every other place that gives one (HEXP, BALANCE_CONFIG.dens, moon, village,
// travel; HFIND_AT as 31-wild-places.js gives them)
const HFIND_NODE = { heartoak: 'oaks split by storms', silverleaf: 'the undergrowth', bogiron: 'bog pools', nightshade: 'berry bushes', runeshard: 'broken standing stones' };
const HFIND_AT = [["the hedge-witch's hut", ['root']], ['burned camps', ['root', 'ash']], ["the Ash Choir's ring", ['sigil']]];
function hFindFrom(k) {
  const C = BALANCE_CONFIG, out = [], at = b => 'the ' + HBIO_N[b], pl = s => s.replace(/f$/, 've').replace(/(ch|sh|s|x)$/, '$1e') + 's', reag = HREAG_K.includes(k), D = C.dens;
  for (const b in HDROP) if (HBEST[b] && HDROP[b].some(q => q[0] === k)) out.push(HBOSS[b] && HCRE[b] ? HCRE[b].n : pl(HBEST[b].n.toLowerCase()));
  for (const nk in HEXP.node) if (HEXP.node[nk].reag === k) { const B = Object.keys(HEXP.nodes).filter(b => HEXP.nodes[b].some(q => q[0] === nk)); out.push((HFIND_NODE[nk] || 'the wild') + (B.length ? ' in ' + hNameList(B.map(at)) : '')); }
  if (HEXP.ruin[k] > 0) out.push('ruins', 'barrows', 'old mines');   // (made quiet: hMatRuin)
  if ((HEXP.spoils[k] || []).some(n => n > 0) || (k === 'blueprint' && C.craft.hold > 0)) out.push("a stronghold's vaults");
  if (k === 'emberheart' && C.moon.heart > 0) out.push('a blood moon held off');
  if (k === 'hide' || (k === 'bonecharm' && D.charm > 0) || (D.trinket > 0 && D.trinkets.includes(k))) out.push('dens you clear');
  { const B = Object.keys(HEXP.outpost.finds).filter(b => HEXP.outpost.finds[b].includes(k)); if (B.length) out.push('outposts in ' + hNameList(B.map(at))); }
  for (const [s, K] of HFIND_AT) if (K.includes(k)) out.push(s);
  if (k === 'root' && C.travel.herbs.root > 0) out.push('herbs by the road');
  if (k === 'root' && C.village.posts.herb.root > 0) out.push('the herbalist');
  if (C.village.events.peddler.some(q => q.reag === k)) out.push('a peddler');
  if (reag) out.push('hidden caches'); if (reag && C.village.events.stranger.reag.n > 0) out.push('a stranger passing through');
  return out;
}
// what uses a find, a few words each: the runes and brews that take it, counted (the grimoire names them), each piece of the
// forge and rare work not made yet, by name, and a plan a lost blueprint teaches at once (98-craft.js)
function hFindFor(k) {
  const W = HS.witch, out = [], n = (T, K) => HSPELL_ON ? K.filter(q => T[q].c && T[q].c[k]).length : 0, r = n(HRUNE, HRUNE_K), b = n(HBREW, HBREW_K);   // (no runes, brews or masterworks now: 28-witch.js HSPELL_ON)
  if (r) out.push(r > 1 ? r + ' runes' : 'a rune'); if (b) out.push(b > 1 ? b + ' brews' : 'a brew');
  for (const M of HMASTER) if (HSPELL_ON && M.rg[k] && !W.mw[M.s]) out.push('the ' + M.n.toLowerCase());
  for (const id in HEXP.works) if (HEXP.works[id].rg[k] && HMATW[id] && !HS.mat.made[id]) out.push(HMATW[id].n.toLowerCase());
  if (k === 'blueprint' && !HCRAFTS.all) out.push('a plan learned at once (BUILD, PLANS)');
  out.push(...hSatFor(k));   // (9.11: a page of lore read out of a grimoire; the spells a sigil or ash pays for. 88-satchel.js)
  return out;
}
// (a list said whole in at most 'most' lines of a width; else as many of it as fit, and 'and 3 more': the row's tip says it all)
function hFindLines(pre, L, w, most) {
  const all = wrapText(pre + hNameList(L), w); if (all.length <= most) return { L: all, all: true };
  for (let n = L.length - 1; n > 0; n--) { const s = wrapText(pre + L.slice(0, n).join(', ') + ' and ' + (L.length - n) + ' more', w); if (s.length <= most || n === 1) return { L: s, all: false }; }
  return { L: all, all: true };
}
// the rows, laid out: their lines and heights, so a list can be scrolled a row at a time
function hFindRows(w) {
  const most = BALANCE_CONFIG.finds.lines;
  return Object.keys(HREAG).filter(k => hFindHeld(k) && !hReagDead(k)).map(k => { const F = hFindFrom(k), U = hFindFor(k), a = F.length && !textHushed('from', HUI.dim) ? hFindLines('from ', F, w, most) : { L: [], all: true }, b = U.length ? hFindLines('for ', U, w, most) : { L: ['keep it: the council will want it'], all: true };
    return { k, F, U, a, b, h: 13 + (a.L.length + b.L.length) * 9 }; });
}
// how far down a list of rows (each with its h) can go and still fill a room: the first row of the last roomful
function hFindMost(R, room) { let i = R.length, s = 0; while (i > 0 && s + R[i - 1].h <= room) s += R[--i].h; return i; }
function hLedFinds(c, x, y, w, h) {
  const S = HS, two = w >= 380, lw = two ? floor(w / 2) - 4 : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w, K = Object.keys(HREAG).filter(k => !hReagDead(k)), R = hFindRows(lw - 18), hid = K.length - R.length;
  // the foot of the satchel's column: the kinds not held yet, as one line; the mule and the outposts (6.3: whole, on two lines where they need them)
  const m = S.mule, P = S.post, foot = [];
  if (hid) foot.push([hid + (hid > 1 ? ' more kinds of finds lie' : ' more kind of find lies') + ' out there, not yet found', HUI.mute, 'row:finds unfound ' + hid]);
  // (8.4: less on the page: each only once there is a mule, or an outpost or a lit waystone to raise one by)
  if (two && (m || hModeIs('nomad'))) foot.push([m ? (m.wagon ? 'the wagon: ' : 'the mule: ') + (m.st === 'heel' ? 'at your heel, +' + hMuleCarry() + ' to carry' : m.st === 'back' ? 'coming back to you' : 'taking a load home') : 'the wagon is on its way', m ? HUI.text : HUI.mute]);
  if (two && (P.list.length || (S.way && Object.keys(S.way.lit || {}).some(r => S.way.lit[r])))) foot.push(['outposts: ' + P.list.length + ' of ' + HEXP.outpost.most + (P.carts.length ? ', ' + P.carts.length + ' cart' + (P.carts.length > 1 ? 's' : '') + ' on the road' : '') + (P.list.length ? '' : ' (raise one by a lit waystone)'), P.list.length ? HUI.text : HUI.mute]);
  const FL = foot.map(q => [wrapText(q[0], lw - 4), q[1], q[2]]), fh = FL.reduce((a, q) => a + q[0].length * 10, 0) + 2;
  const need = R.reduce((a, q) => a + q.h, 0), top0 = y + 12, bot = two ? y + h - fh : min(y + h - fh, top0 + max(need, 40), y + floor(h / 2) - fh), mt = hFindMost(R, bot - top0); HFIND.top = clamp(HFIND.top | 0, 0, mt);
  hHead(c, x, y, lw, 'THE SATCHEL', HUI.gold, mt ? pwheel() : '');
  if (mt) KIT.scrollers.push({ x, y: top0, w: lw, h: bot - top0, by: d => { HFIND.top = clamp(HFIND.top + d, 0, mt); } });
  let ly = top0;
  for (let i = HFIND.top; i < R.length && ly + R[i].h <= bot + 1; i++) {
    const q = R[i], k = q.k, n = hMatHave(k), s = String(n); let yy = ly + 10;
    hMatGem(c, x + 4, ly + 1, k, !n); drawText(c, HREAG[k].n.toLowerCase(), x + 14, ly, n ? HUI.text : HUI.mute); drawText(c, s, x + lw - 3 - textW(s), ly, n ? HUI.gold : HUI.mute);
    for (const l of q.a.L) { drawText(c, l, x + 14, yy, HUI.dim); yy += 9; } for (const l of q.b.L) { drawText(c, l, x + 14, yy, q.U.length ? HUI.paper : HUI.mute); yy += 9; }
    hit(x, ly - 1, lw, q.h - 2, () => { }, false, 'row:find ' + k);
    // (kept plain, the row leaves out where a find comes from: that is what the pointer tells)
    if (inR(x, ly - 1, lw, q.h - 2)) TOWN.tip = q.F.length && !q.a.L.length ? [['from ' + hNameList(q.F), HUI.paper, null, 1]] : [[HREAG[k].n, HREAG[k].col], ...wrapText(HREAG[k].d, 210).map(l => [l, HUI.paper]), ...(q.a.all ? [] : wrapText('from ' + hNameList(q.F), 210).map(l => [l, HUI.dim])), ...(q.b.all ? [] : wrapText('for ' + hNameList(q.U), 210).map(l => [l, HUI.dim])), ...hSatNowTip(k, 210)];   // (9.11: what it is for now: 88-satchel.js)
    ly += q.h;
  }
  if (!R.length) { drawText(c, 'nothing found yet', x + 2, ly, HUI.mute); ly += 12; }
  let fy = (mt ? bot : ly) + 2; for (const [L, col, tag] of FL) { L.forEach((l, j) => drawText(c, l, x + 2, fy + j * 10, col)); if (tag) hit(x, fy - 1, lw - 4, L.length * 10, () => { }, false, tag); fy += L.length * 10; }
  // the rare works: each that a find held goes into (or made), in words; the rest are one line under them
  const ids = Object.keys(HEXP.works), made = ids.filter(id => S.mat.made[id]).length, show = ids.filter(id => S.mat.made[id] || Object.keys(HEXP.works[id].rg).some(hFindHeld)), wait = ids.length - show.length;
  const WL = wait ? wrapText(wait + (wait > 1 ? ' more rare works wait' : ' more rare work waits') + ' on finds not yet found', rw - 4) : [];
  let ry = two ? y : fy + 4; const W = show.map(id => hWorkLay(id, rw)), wb = y + h - WL.length * 10 - (WL.length ? 2 : 0), wt = hFindMost(W, wb - ry - 13), top = clamp(UI.scroll | 0, 0, wt); UI.scroll = top;
  hHead(c, rx, ry, rw, 'RARE WORKS', HUI.gold, made + ' of ' + ids.length + (wt ? '  (' + pwheel() + ')' : '')); ry += 13;
  if (wt) KIT.scrollers.push({ x: rx, y: ry, w: rw, h: wb - ry, by: d => { UI.scroll = clamp((UI.scroll | 0) + d, 0, wt); } });
  for (let i = top; i < W.length && ry + W[i].h <= wb + 1; i++) { hWorkRow(c, rx, ry, rw, W[i]); ry += W[i].h; }
  if (WL.length) { const wy = (wt ? wb : ry) + 2; WL.forEach((l, j) => drawText(c, l, rx + 2, wy + j * 10, HUI.mute)); hit(rx, wy - 1, rw - 4, WL.length * 10, () => { }, false, 'row:works unfound ' + wait); }
}
// a rare work's row, laid out: its name, its price in words with what you have of each, and (MAKE greyed) why; made, its name
function hWorkLay(id, w) {
  const S = HS, D = HEXP.works[id], N = HMATW[id], made = !!S.mat.made[id], why = made ? '' : hWorkWhy(id), cc = hC(D.c), bw = 40, nl = wrapText(N.n, w - bw - 12);
  const pl = made ? [] : hPriceLines(cc, D.rg, w - 8), yl = why ? wrapText(why, w - 8) : [], nh = max(made ? 10 : 13, nl.length * 10);   // (the price starts under MAKE)
  return { id, made, why, cc, bw, nl, nh, pl, yl, h: 4 + nh + (pl.length + yl.length) * 9 + (made ? 2 : 3) };
}
function hWorkRow(c, x, y, w, q) {
  const S = HS, id = q.id, D = HEXP.works[id], N = HMATW[id], d = N.d(D), h = q.h - 2;
  hPlate(c, x, y, w, h, 'row'); q.nl.forEach((l, j) => textS(c, l, x + 4, y + 2 + j * 10, q.made ? HUI.good : q.why ? HUI.dim : HUI.gold));
  let ly = y + 2 + q.nh; hPriceDraw(c, q.pl, x + 4, ly); ly += q.pl.length * 9; q.yl.forEach((l, j) => drawText(c, l, x + 4, ly + j * 9, HUI.bad));
  const tip = [[N.n, q.made ? HUI.good : HUI.gold, HICON.relics], ...wrapText(d, 210).map(l => [l, HUI.paper]), [q.made ? 'made on day ' + S.mat.made[id] : 'needs ' + hReagStr(D.rg) + ', and from the store ' + hCostWords(q.cc), q.made ? HUI.good : HUI.dim]];
  if (q.made) c.drawImage(HUI_IC.tick, x + w - 14, y + 3);
  else hBtn(c, x + w - q.bw - 3, y + 2, q.bw, 12, 'MAKE', () => hWorkMake(id), { off: !!q.why, main: !q.why, why: q.why, tag: 'btn:work ' + id, say: 'MAKE ' + N.n, cost: q.cc, tip });
  if (inR(x, y, w - q.bw - 4, h)) { TOWN.tip = q.why && !q.made ? [...tip, [q.why, HUI.bad]] : tip; if (!q.made) hNeedOn(q.cc); }
}

// ---------------- the pack mule (or the coven's wagon) ----------------
function hMuleCarry() { return HS.mule && HS.mule.wagon ? BALANCE_CONFIG.modes.nomad.wagon : HEXP.mule.carry; }
function hExtraCarry() { const S = HS, m = S && S.mule, u = HU.cmd; return (m && m.st === 'heel' && u && hypot(u.x - m.x, u.y - m.y) < 200 ? hMuleCarry() : 0) + hHeirAdd('carry'); }   // (and a pack handed down: 62-endgame.js)
function hMuleNew(S, u) {
  const st = hKindOn('stables'), at = st && !hModeIs('nomad') ? hLotAt(st) : [u.x - 16, u.y + 4], w = hModeIs('nomad') ? 1 : 0;
  S.mule = { x: at[0], y: at[1] + 4, px: at[0], py: at[1] + 4, st: 'heel', load: hPackBlank(), wagon: w, face: 1, ph: 0, mv: 0 };
  hSay(w ? "The coven's wagon follows where you go: it carries " + hMuleCarry() + ' more. ' + hKeyE() + ' by it sends it home with your load, and ' + hKeyE() + ' by it out in the wild pitches camp.' : 'A pack mule from the stables follows you now: it carries ' + hMuleCarry() + ' more. ' + hKeyE() + ' by it out in the country sends it home with your load.', '#d9a066');
}
function hMuleTick(S, u) {
  const M = HEXP.mule; if (!S.mule) { if (u && TOWN.t % 60 === 0 && (hModeIs('nomad') || hKindOn('stables'))) hMuleNew(S, u); return; }
  const m = S.mule; m.px = m.x; m.py = m.y; m.mv = 0; if (m.st === 'heel' || m.st === 'wait') HMULEW.m = null;   // (where it has got to, the way it came by is done with: the next one is asked for from where it stands then)
  if (!m.wagon && !hKindOn('stables')) { for (const r of HRES) if (m.load[r]) hAdd(r, m.load[r]); S.mule = null; hSay('With the stables gone, the mule has gone with them.', '#b9bdd0'); return; }
  const step = (tx, ty, k, stop) => { const dx = tx - m.x, dy = ty - m.y, d = hypot(dx, dy); if (d <= stop) return true; const v = min(d - stop, M.speed * k); m.x += dx / d * v; m.y += dy / d * v; m.mv = 1; m.ph++; if (abs(dx) > 1) m.face = dx > 0 ? 1 : -1; return d - v <= stop; };
  if (m.st === 'heel' || m.st === 'back') {
    if (!u) return; const d = hypot(u.x - m.x, u.y - m.y);
    if (d > (m.st === 'heel' ? 700 : 4000)) { m.x = m.px = u.x - 16 * (u.face || 1); m.y = m.py = u.y + 4; m.st = 'heel'; return; }   // (left far behind, or you woke somewhere else: it finds you)
    if (m.st === 'back' && d > 90) { const at = hMuleWay(m, u.x, u.y); if (at) { step(at[0], at[1], 1.8, 0); return; } }
    if (step(u.x - 10 * (u.face || 1), u.y + 3, d > 120 ? 1.8 : 1, M.follow) && m.st === 'back') { m.st = 'heel'; hSay('The ' + (m.wagon ? 'wagon' : 'mule') + ' is back at your heel.', '#d9a066'); }
  } else if (m.st === 'home') { const [hx, hy] = hMuleHome(m), at = hMuleWay(m, hx, hy); if (at) step(at[0], at[1], 1.4, 0); else if (step(hx, hy, 1.4, 3)) m.st = 'wait'; }
  else if (m.st === 'wait' && TOWN.t % 30 === 0) {
    const got = []; for (const r of HRES) { const n = m.load[r] | 0; if (!n) continue; const k = min(n, max(0, hCap() - S.stock[r])); if (k <= 0) continue; S.stock[r] += k; m.load[r] -= k; hEver(r, k); got.push('+' + hResN(k, r)); }
    if (got.length) { hSay('The ' + (m.wagon ? 'wagon' : 'mule') + ' is home: ' + got.join(', ') + '.', '#7ddc6f'); G.dirty = true; }
    if (!HRES.some(r => m.load[r] > 0)) m.st = 'back'; else if (got.length) hSay('The store is full: the rest waits on its back until there is room.', '#ff9a8a');
  }
}
const hMuleHome = m => [hMid() + (m.x < hMid() ? -1 : 1) * 34, HPLAN.fire + 24];
// sent home, or on its way back to you, it finds its own way: round water and rock, and in at a gate. The next bend of that
// way, or null once it is past the last. (Kept here and not on the mule, which is written down, and told to friends, as it
// is. Asked for again when where it is bound has moved far, no oftener than every four seconds)
const HMULEW = { m: null, st: '', P: [], i: 0, tx: 0, ty: 0, t: 0 };
function hMuleWay(m, tx, ty) {
  const W = HMULEW; if (W.m !== m || W.st !== m.st || (hypot(W.tx - tx, W.ty - ty) > 200 && HU.t - W.t > 240)) Object.assign(W, { m, st: m.st, P: hPath(m.x, m.y, tx, ty, { team: 0, most: HC.tw * HC.th }) || [], i: 0, tx, ty, t: HU.t });
  while (W.i < W.P.length && hypot(W.P[W.i][0] - m.x, W.P[W.i][1] - m.y) < 3) W.i++; return W.P[W.i] || null;
}
function hMuleSend() {
  const S = HS, m = S.mule; if (!m || m.st !== 'heel') return false; if (!hPackN()) { sfx('deny'); hSay('Your pack is empty: there is nothing to send home.', '#ff9a8a'); return false; }
  for (const r of HRES) { m.load[r] = (m.load[r] | 0) + S.pack[r]; S.pack[r] = 0; } m.st = 'home'; G.dirty = true; sfx('pickup', 0);
  hSay('The ' + (m.wagon ? 'wagon rolls' : 'mule plods') + ' off toward Hearthhold with your load. It comes back to you once the store has taken it.', '#d9a066'); return false;
}
function hMuleDraw(m, x, y) {
  const s = hAnimSpr('horse', m.wagon ? 0 : 3, m.mv ? ((m.ph / 7) | 0) & 1 : 0), c = ctx, Wd = HPAL.wood, full = HRES.some(r => m.load[r] > 0) || (m.st === 'heel' && hPackN() > 0);
  c.save(); c.translate(round(x), round(y)); c.scale(m.face, 1);
  if (m.wagon) {   // a little covered wagon behind
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-24, -1, 30, 2); c.fillStyle = Wd[2]; c.fillRect(-22, -11, 15, 7); c.fillStyle = Wd[4]; c.fillRect(-22, -11, 15, 1);
    c.fillStyle = '#d8ccb0'; c.fillRect(-21, -18, 13, 7); c.fillStyle = '#efe6cf'; c.fillRect(-20, -19, 11, 1); c.fillStyle = '#b8a888'; c.fillRect(-21, -12, 13, 1);
    c.fillStyle = Wd[1]; c.fillRect(-20, -4, 4, 4); c.fillRect(-12, -4, 4, 4); c.fillStyle = Wd[3]; c.fillRect(-19, -3, 2, 2); c.fillRect(-11, -3, 2, 2); c.fillStyle = Wd[2]; c.fillRect(-7, -7, 4, 1);
  }
  c.drawImage(s, -5, -s.height + 1);
  if (!m.wagon) { c.fillStyle = full ? '#9a7a52' : '#6e5a40'; c.fillRect(-2, -9, 4, full ? 5 : 3); c.fillRect(3, -9, 3, full ? 5 : 3); c.fillStyle = '#c9a878'; c.fillRect(-2, -9, 8, 1); }
  c.restore();
}

// ---------------- outposts ----------------
const hPostAt = sid => HS.post.list.find(p => p.s === sid);
function hPostRaise(s) {
  const S = HS, O = HEXP.outpost, R = HC.regs[s.reg]; if (S.post.list.length >= O.most) { sfx('deny'); hSay('Hearthhold can keep ' + O.most + ' outposts, and no more.', '#ff9a8a'); return false; }
  const l = hSanctLack(O.cost); if (l) { sfx('deny'); hSay('An outpost wants ' + hSanctCost(O.cost) + ', from your pack or the store: there is not enough ' + l + '.', '#ff9a8a'); return false; }
  hSanctPay(O.cost); const at = hWayFreeAt(s.x + 46, s.y + 18, 9) || [s.x + 46, s.y + 18];
  S.post.list.push({ s: s.id, reg: s.reg, x: at[0], y: at[1], d: hTownDay() }); TOWN.bkey = ''; G.dirty = true;
  hFx('ring', at[0], at[1] - 10, { life: 30, r: 34, col: '#ffb347' }); for (let k = 0; k < 6; k++) hFx('dust', at[0] + frand(-12, 12), at[1] - 2, { life: 18 });
  sfx('quest', 0); G.banner = { text: 'AN OUTPOST IN ' + (R ? R.name.toUpperCase() : 'THE COUNTRY'), sub: 'its brazier is lit and a guard keeps it. every morning a cart comes home from it', t: 0 };
  hNews('An outpost was raised in ' + (R ? R.name : 'the country') + '.', '#ffb347'); hLog('An outpost was raised in ' + (R ? R.name : 'the country') + '.', '#ffb347'); return false;
}
function hPostTell(p) {
  const O = HEXP.outpost, R = HC.regs[p.reg], bio = R ? R.bio : 'vale', F = O.finds[bio] || [];
  hSay('The outpost in ' + (R ? R.name : 'the country') + ' sends ' + hSanctCost(O.cart[bio] || O.cart.vale) + ' every morning' + (F.length ? ', and now and then ' + F.map(k => hMatName(k).toLowerCase()).join(' or ') : '') + '.', '#ffb347'); return false;
}
// each new morning (7-raids.js hNewDay asks): every outpost raised before today sends a cart down the road
function hPostDay(d) {
  const S = HS, O = HEXP.outpost; if (!S || !S.post) return;
  S.post.list.forEach((p, i) => { if (p.d >= d || S.post.carts.length >= 12) return; const R = HC.regs[p.reg], bio = R ? R.bio : 'vale', F = O.finds[bio] || [], f = F.length && Math.random() < O.find ? F[(Math.random() * F.length) | 0] : ''; S.post.carts.push({ i, t: 0, g: Object.assign({}, O.cart[bio] || O.cart.vale), f }); });
}
const hCartHome = p => { const sd = p.x < hMid() ? -1 : 1; return [hGateX(sd) + sd * 22, 184]; };
// the way a cart takes from its outpost to the gate on its side: the way-finder's, so by the roads, round water and rock, and
// past no den or camp there is a way round. Found once for each outpost and for where that gate stands, and no more than one
// in a tick (null until then); and found anew once something stands in it (hCartWaysFix)
const HCARTW = { of: new Map(), t: -1 };
function hCartWay(p) {
  const [hx, hy] = hCartHome(p), key = HC.key + ':' + p.x + ':' + p.y + ':' + hx, W0 = HCARTW.of.get(key); if (W0 || HCARTW.t === HU.t) return W0 || null; HCARTW.t = HU.t;
  const P = hPath(p.x, p.y + 10, hx, hy, { team: 0, most: BALANCE_CONFIG.world.raidSearch[HC.cv] || 60000 }), pts = [[p.x, p.y + 10], ...(P || [])], e = pts[pts.length - 1], at = [0]; if (hypot(e[0] - hx, e[1] - hy) > 1) pts.push([hx, hy]);
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  if (HCARTW.of.size > 40) HCARTW.of.clear(); const W = { pts, at, len: at[at.length - 1], shut: hCartShut(pts) }; HCARTW.of.set(key, W); return W;
}
// how many stretches of a way go over what cannot be crossed (by its two ends there may be one: the post it sets out from)
function hCartShut(P) { let n = 0; for (let i = 1; i < P.length; i++) if (!hOpenLine(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 0)) n++; return n; }
// what can be crossed has been read again (10-country.js hBlocksBuild): a way that a wall or a building now stands in is let
// go of. (Not at once when the wall is paid for or the fire is raised: a way asked for in the ticks between goes by the ground
// as it was last read, and is looked at here like the rest)
function hCartWaysFix() { for (const [k, W] of HCARTW.of) if (hCartShut(W.pts) > W.shut) HCARTW.of.delete(k); }
const hCartLen = p => { const W = hCartWay(p); return W ? max(60, W.len / HEXP.outpost.speed) : 1e9; };   // (how many ticks it is on the road)
function hCartOn(W, d) { let i = 1; while (i < W.pts.length - 1 && W.at[i] < d) i++; const a = W.pts[i - 1], b = W.pts[i], k = clamp((d - W.at[i - 1]) / ((W.at[i] - W.at[i - 1]) || 1), 0, 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
// where one is, and which way it faces: [x, y, face], or null while its way is not known. (It faces the way it has come over
// the last steps and goes over the next, so that a road up or down the country does not turn it about at every bend)
function hCartPos(p, q) { const W = hCartWay(p); if (!W) return null; const d = clamp(q.t * HEXP.outpost.speed, 0, W.len), at = hCartOn(W, d), dx = hCartOn(W, d + 40)[0] - hCartOn(W, d - 40)[0]; return [at[0], at[1], abs(dx) > 14 ? (dx > 0 ? 1 : -1) : hCartHome(p)[0] > p.x ? 1 : -1]; }
// in a friend's game the carts go on from where they were told to be; the town that runs them says when one is in (99-alive.js)
function hCartsOn() { if (HS && HS.post) for (const q of HS.post.carts) q.t++; }
function hCartsTick(S) {
  const C = S.post.carts; for (let k = C.length - 1; k >= 0; k--) {
    const q = C[k], p = S.post.list[q.i]; if (!p) { C.splice(k, 1); continue; } if (++q.t < hCartLen(p)) continue; C.splice(k, 1);
    const got = []; for (const r in q.g) { const n = hAdd(r, q.g[r]); if (n) got.push('+' + hResN(n, r)); } if (q.f && hMatAdd(q.f, 1)) got.push('+1 ' + hMatName(q.f).toLowerCase());
    const R = HC.regs[p.reg]; hSay('A cart in from the outpost in ' + (R ? R.name : 'the country') + ': ' + (got.join(', ') || 'nothing the store had room for') + '.', '#7ddc6f'); G.dirty = true;
  }
}
function hPostBlocks() { if (!HS || !HS.post) return; for (const p of HS.post.list) { hBlock(p.x - 8, p.y - 5, p.x + 8, p.y); hBlock(p.x - 20, p.y, p.x - 12, p.y + 4); } }
function hPostDraw(p) {
  const x = round(p.x), y = round(p.y), c = ctx, Wd = HPAL.wood, f = (TOWN.t >> 4) & 1;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 10, y - 1, 20, 2);
  c.fillStyle = Wd[1]; c.fillRect(x - 7, y - 21, 2, 21); c.fillRect(x + 5, y - 21, 2, 21); c.fillStyle = Wd[2]; c.fillRect(x - 5, y - 13, 10, 1); c.fillRect(x - 5, y - 7, 10, 1);
  c.fillStyle = Wd[3]; c.fillRect(x - 9, y - 23, 18, 3); c.fillStyle = Wd[4]; c.fillRect(x - 9, y - 23, 18, 1); c.fillStyle = Wd[2]; c.fillRect(x - 9, y - 28, 1, 5); c.fillRect(x + 8, y - 28, 1, 5); c.fillRect(x - 9, y - 27, 18, 1);
  c.fillStyle = '#6a2a1c'; c.fillRect(x - 11, y - 32, 22, 4); c.fillStyle = '#a8432a'; c.fillRect(x - 10, y - 33, 20, 1); c.fillStyle = '#2a1e18'; c.fillRect(x - 3, y - 27, 2, 4);   // (the roof, and a guard's head at the rail)
  c.fillStyle = Wd[1]; c.fillRect(x + 9, y - 44, 1, 13); c.fillStyle = '#ff9a3d'; c.fillRect(x + 10, y - 44, 5 + f, 2); c.fillRect(x + 10, y - 42, 3 + f, 1);
}
function hBrazierDraw(x, y, lit) {
  const c = ctx, I = HPAL.iron, t = TOWN.t; x = round(x); y = round(y);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 4, y - 1, 8, 2); c.fillStyle = I[1]; c.fillRect(x - 3, y - 6, 1, 6); c.fillRect(x + 2, y - 6, 1, 6); c.fillRect(x - 1, y - 4, 2, 1);
  c.fillStyle = I[2]; c.fillRect(x - 4, y - 9, 8, 3); c.fillStyle = I[4]; c.fillRect(x - 4, y - 9, 8, 1);
  if (lit) for (let k = 0; k < 5; k++) { const h = 3 + (((t >> 2) + k * 3) % 4); c.fillStyle = k & 1 ? '#ffd35a' : '#ff8a3d'; c.fillRect(x - 3 + ((k * 3) >> 1), y - 9 - h, 1, h); }
}
function hCartDraw(x, y, face, ph) {
  const s = hAnimSpr('horse', 0, ((ph / 8) | 0) & 1), c = ctx, Wd = HPAL.wood;
  c.save(); c.translate(round(x), round(y)); c.scale(face, 1); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-15, -1, 32, 2); c.drawImage(s, 3, -s.height + 1);
  c.fillStyle = Wd[3]; c.fillRect(-14, -9, 14, 6); c.fillStyle = Wd[4]; c.fillRect(-14, -9, 14, 1); c.fillStyle = Wd[1]; c.fillRect(-14, -4, 14, 1);
  c.fillStyle = '#c9b48a'; c.fillRect(-12, -13, 5, 4); c.fillRect(-6, -12, 5, 3); c.fillStyle = '#e8d8b0'; c.fillRect(-12, -13, 5, 1);
  c.fillStyle = Wd[1]; c.fillRect(-12, -4, 4, 4); c.fillRect(-5, -4, 4, 4); c.fillStyle = Wd[2]; c.fillRect(0, -6, 4, 1); c.restore();
}

// ---------------- the frame, E, and each tick ----------------
function hExploreList(list, lights, x0, x1, y0, y1) {
  const S = HS; if (!S || !S.post) return; const al = TOWN.al || 1, m = S.mule;
  if (m && m.x > x0 && m.x < x1 && m.y > y0 && m.y < y1 + 20) { const x = lerp(m.px === undefined ? m.x : m.px, m.x, al), y = lerp(m.py === undefined ? m.y : m.py, m.y, al); list.push([m.y, 2, () => hMuleDraw(m, x, y)]); }
  for (const p of S.post.list) { if (p.x < x0 - 30 || p.x > x1 + 30 || p.y < y0 || p.y > y1 + 50) continue; list.push([p.y, 2, () => hPostDraw(p)]); list.push([p.y + 4, 2, () => hBrazierDraw(p.x - 16, p.y + 4, 1)]); lights.push([p.x - 16, p.y - 6, 58, BALANCE_CONFIG.firelight.lamp]); }
  for (const q of S.post.carts) { const p = S.post.list[q.i]; if (!p) continue; const at = hCartPos(p, q); if (!at) continue; const [x, y, face] = at; if (x < x0 || x > x1 || y < y0 || y > y1 + 20) continue; list.push([y, 2, () => hCartDraw(x, y, face, q.t)]); }
  hCampList(list, lights, x0, x1, y0, y1);   // (the coven's camp: 61-modes.js)
}
function hExploreNear(put) {
  const S = HS, u = HU.cmd; if (!S || !u || !S.post) return; const m = S.mule, home = hHomeAt(u.x, u.y, 150);
  if (m && m.st === 'heel' && !home) { const w = m.wagon ? 'wagon' : 'mule'; put(m.x, m.y, 22, { label: hPackN() ? 'send the ' + w + ' home with your load' : 'the ' + w + ': your pack is empty', ref: 'mule', h: 16, act: hMuleSend }, 4); }
  if (HC.way && S.way) for (const s of HC.way.stones) {
    if (abs(s.x - u.x) > 150 || abs(s.y - u.y) > 150 || !S.way.lit[s.reg]) continue; const p = hPostAt(s.id);
    if (p) { put(p.x, p.y, 26, { label: 'the outpost: a cart home each morning', ref: 'post:' + s.id, h: 32, act: () => hPostTell(p) }, 8); continue; }
    const full = S.post.list.length >= HEXP.outpost.most; put(s.x + 46, s.y + 18, 30, { label: full ? 'no more outposts can be kept' : 'raise an outpost: ' + hSanctCost(HEXP.outpost.cost), ref: 'postnew:' + s.id, hold: full ? 0 : 60, h: 22, act: () => hPostRaise(s) }, 10);
  }
  hCampNear(put);   // (61-modes.js)
}
function hExploreTick() { const S = HS; if (!S || !S.post) return; hMuleTick(S, HU.cmd); hCartsTick(S); }

// ---------------- kept with the town ----------------
function hExploreBlank() { return { mat: { made: {}, got: {} }, mule: null, post: { list: [], carts: [] } }; }
function hExploreLoad(S, d) {
  const m = d.mat; if (m && typeof m === 'object') { if (m.made && typeof m.made === 'object') for (const k in m.made) if (HEXP.works[k]) S.mat.made[k] = max(1, m.made[k] | 0); if (m.got && typeof m.got === 'object') for (const k in m.got) if (HREAG[k]) S.mat.got[k] = max(0, m.got[k] | 0); }
  const u = d.mule; if (u && isFinite(u.x) && isFinite(u.y)) { S.mule = { x: +u.x, y: +u.y, px: +u.x, py: +u.y, st: ['heel', 'home', 'wait', 'back'].includes(u.st) ? u.st : 'heel', load: hPackBlank(), wagon: u.wagon ? 1 : 0, face: 1, ph: 0, mv: 0 }; if (u.load && typeof u.load === 'object') for (const r of HRES) S.mule.load[r] = max(0, u.load[r] | 0); }
  const p = d.post; if (p && Array.isArray(p.list)) for (const q of p.list.slice(0, HEXP.outpost.most)) if (q && isFinite(q.x) && isFinite(q.y)) S.post.list.push({ s: q.s | 0, reg: q.reg | 0, x: round(+q.x), y: round(+q.y), d: q.d | 0 });
  if (p && Array.isArray(p.carts)) for (const q of p.carts.slice(0, 12)) if (q && S.post.list[q.i | 0] && q.g && typeof q.g === 'object') { const g = {}; for (const r in q.g) if (HRES.includes(r)) g[r] = max(0, q.g[r] | 0); S.post.carts.push({ i: q.i | 0, t: max(0, q.t | 0), g, f: HREAG[q.f] ? q.f : '' }); }
}
function hExploreSave() { const S = HS, m = S.mule; return { mat: S.mat, mule: m ? { x: round(m.x), y: round(m.y), st: m.st, load: m.load, wagon: m.wagon } : 0, post: { list: S.post.list, carts: S.post.carts.map(q => ({ i: q.i, t: q.t | 0, g: q.g, f: q.f })) } }; }
