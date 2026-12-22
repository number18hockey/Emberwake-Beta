// ============================================================
//  THE HEARTH: the keep, and the buildings that change the town's rules (1-hearth.js has their prices and levels;
//  37-, 38- and 39-...-art.js their pictures).
//    the keep          its own ground behind the fire (HKEEP), not a lot of the street: beds and room in the stores, as
//                      homes and stores give them (hBeds, hCap), and from a stone keep a bowman on its roof (hTowerTick
//                      shoots from any lot whose level has a reach)
//    the windmill      hFieldK: every field gives more (with the well's water). hThrift: the town eats less
//    the market        a workshop whose works are trades: 21-economy.js runs them like any other work
//    the archery range hBowK: archers hit harder and reach further: yours, and the bowmen on towers, the keep and the gates
//    the apothecary    hSalveMax / hSalveMend / hSalveFood; and from its second level a salve made each morning
//    the witch's tower hEssMore: more essence to draw on. hSpellK: spells cost less and come round sooner (28-witch.js)
//    the runic shrine  hRuneK: every rune does that much more. Essence fills fast near it, as by the old stones
//    the stables       hRideK: parties from the war table are quicker on the road (18-wartable.js)
//  HS.works is kept with the town: { salveDay } (the morning the last salve was made)
// ============================================================
// the level standing of the town's building of a kind (0: none), and what that level gives (its field f), or 0
const hLvOf = kind => { const k = hKindOn(kind); return k ? HS.lots[k].lv : 0; };
const hGive = (kind, f) => { const k = hKindOn(kind); return k ? hDef(HS.lots[k])[f] || 0 : 0; };
const hFieldK = () => hGive('well', 'boost') + hGive('mill', 'boost');
const hThrift = () => hGive('mill', 'thrift') + hTreeThrift();   // (tithe barns: 46-trees.js)
const hBowK = () => hGive('range', 'bowk');
const hSalveLv = () => hGive('apothecary', 'salve');
const hSalveMax = () => HSALVE_MAX + hSalveLv();
const hSalveMend = () => (.45 + .07 * hSalveLv()) * hRareK('salve') * hTreeSalveK();   // (a silverleaf poultice: 60-explore.js; herb lore: 46-trees.js)
const hSalveFood = () => hSalveLv() ? ceil(HGEAR_SALVE.food / 2) : HGEAR_SALVE.food;
const hEssMore = () => hGive('spire', 'ess');
const hSpellK = () => hGive('spire', 'spell');
const hRuneK = () => (1 + hGive('shrine', 'rune')) * (hTech('runes') ? 1.33 : 1);   // (runecarving: 46-trees.js)
const hRideK = () => 1 - hGive('stables', 'ride');
// craft-buildings ask for some of the craft to be known first
const hWitWhy = kind => HB[kind] && HB[kind].wit && !hGrimAny() ? 'once you know some witchcraft' : '';

// ---------------- kept with the town ----------------
function hWorksBlank() { return { works: { salveDay: 0 } }; }
function hWorksLoad(S, d) { const w = d && d.works; if (w && typeof w === 'object') S.works.salveDay = max(0, w.salveDay | 0); }
function hWorksSave() { return { works: { salveDay: HS.works.salveDay } }; }

// ---------------- each tick ----------------
function hWorksTick() {
  const S = HS; if (TOWN.t % 60 !== 13) return;
  // the apothecary's morning: a salve made and left for you, if you are short of one (from the herb garden too, with an
  // herbalist at its beds; and some mornings the herbalist puts by a mandrake root for the witch: 54-trades.js)
  const herb = hPostN('apothecary');
  if ((hSalveLv() >= 2 || herb) && G.clock > .02 && G.clock < .3) { const d = hTownDay(); if (S.works.salveDay !== d) { S.works.salveDay = d; if (S.gear.salve < hSalveMax()) { S.gear.salve++; hSay('A salve from the apothecary, made this morning and put by for you.', '#7ddc6f'); G.dirty = true; }
    if (herb && hWitchOn() && hh(d, 31, SEED | 0) < BALANCE_CONFIG.village.posts.herb.root) { hReagAdd('root', 1); hSay('The herbalist has put by a ' + HREAG.root.n.toLowerCase() + ' for you, pulled this morning. It screamed.', HREAG.root.col);   /* (8.4: the satchel's own name for it) */ } } }
}
// essence fills twice as fast near the runic shrine, as it does by the old stones in the wild (31-wild-places.js asks)
function hShrineNear(u) { const k = hKindOn('shrine'); if (!k || !u) return false; const [x, by] = hLotAt(k); return hypot(u.x - x, u.y - (by - 8)) < 70; }

// ---------------- what each gives, said in a line (the building's card, 8-panels.js) ----------------
// [icon, words, colour] for the lines a level of one of these gives; [] for a kind that says nothing more of its own
function hGiveLines(L, d) {
  const out = [], pc = k => round(k * 100) + '%';
  if (L.k === 'keep') { out.push([HUI_IC.bed, 'beds for ' + d.beds + ', room for ' + d.cap + ' more of each', HUI.text]); if (d.range) out.push([HUI_IC.sword, 'a bowman on its roof: ' + round(d.range * (1 + hBowK() / 2) / T) + ' paces each way', HUI.text]); else out.push([HUI_IC.moon, 'folk sleep here as in a home', HUI.dim]); }
  else if (L.k === 'mill') { out.push([HICON.food, 'every field gives ' + pc(d.boost) + ' more', HRES_COL.food]); out.push([HICON.food, 'the town eats ' + pc(d.thrift) + ' less', HRES_COL.food]); }
  else if (L.k === 'range') out.push([HUI_IC.sword, 'archers and bowmen: ' + pc(d.bowk) + ' harder, ' + pc(d.bowk / 2) + ' further', HUI.text]);
  else if (L.k === 'apothecary') { out.push([HUI_IC.flask, 'salves: half the food, mend ' + pc(hSalveMend()), '#7ddc6f']); out.push([HUI_IC.flask, 'you carry ' + hSalveMax() + (d.salve >= 2 ? ', and one is made each morning' : ''), '#7ddc6f']); }
  else if (L.k === 'spire') { out.push([HUI_IC.flask, 'spells: ' + pc(d.spell) + ' less essence, back ' + pc(d.spell) + ' sooner', '#c58cf2']); out.push([HUI_IC.flask, d.ess + ' more essence to draw on', '#c58cf2']); }
  else if (L.k === 'shrine') { out.push([HUI_IC.star, 'every rune you have cut: ' + pc(d.rune) + ' more', '#ffd35a']); out.push([HUI_IC.star, 'essence fills fast near it', '#c58cf2']); }
  else if (L.k === 'stables') out.push([HUI_IC.up, 'parties ride out and home ' + pc(d.ride) + ' sooner', HUI.text]);
  else if (L.k === 'lodge') out.push(...hLodgeLines(L));   // (more of the queue at once, more builders, each the better: 91-builders.js)
  // a post: who keeps it, and what that gives (54-trades.js)
  const key = Object.keys(HS.lots).find(k => HS.lots[k] === L), P = BALANCE_CONFIG.village.posts, n = key && L.lv > 0 ? (P.staff[L.k] || [])[L.lv - 1] | 0 : 0;
  if (n) {
    const F = HS.folk.filter(f => f.post === key).map(f => f.n), k = F.length, tr = HTRADE[L.k];
    const what = L.k === 'tavern' ? 'wanderers come ' + pc(P.inn.come) + ' sooner' : L.k === 'apothecary' ? 'a salve made every morning' + (hWitchOn() ? ', and now and then a ' + HREAG.root.n.toLowerCase() : '') : L.k === 'council' ? 'the council learns ' + pc(P.scribe.k) + ' faster for each' : L.k === 'tower' ? 'its bow reaches ' + pc(P.watch.range) + ' further' : 'training takes ' + pc(P.keeper.food) + ' less food and time';
    out.push([HICON.folk, (n > 1 ? tr + 's, ' + k + ' of ' + n + ': ' : tr + ': ') + (k ? F.join(', ') : 'nobody yet'), k ? HUI.text : HUI.want]);
    if (k) out.push([HICON.folk, what, '#8ff5e6']);   // (a post with nobody at it says that, and no more. One of the idle takes it up by themselves)
  }
  return out;
}
