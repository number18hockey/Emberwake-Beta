// =====================================================================
//  THE SATCHEL: a use for every find, by the fire it is found at (9.11)
//  Each kind the satchel holds goes into something the town can make by the time it turns up, and says so: its tip (THE
//  TOWN, FINDS; the grimoire's satchel) names what it is for now, and the line when it first goes in says where.
//    the rare works   four more, made once each as the rest are (BALANCE_CONFIG.satchel.works joins explore.works):
//                     FANG COLLARS (a kennel must stand), FUR CLOAKS and BLACKSTEEL HEADS (a forge), MANDRAKE SALVES
//    the spells       a spell the essence will not pay for burns a cult sigil, some grave ash or a bone charm instead
//                     (28-witch.js hCastWhy, hCast; on the strip, the find it would burn: 34-grimoire.js hSpellStrip)
//    a grimoire       read (FORGE & MAGIC, LORE): the dead witch wrote of an old place, and it goes on the map, with its
//                     page in the grimoire (the lost blueprint teaches a plan at once: 98-craft.js)
//    hSatUses(k)      every use a find has, in the order offered; hSatNow(k) the one its tip and its first line name
//  The numbers: BALANCE_CONFIG.satchel
// =====================================================================
const HSAT = BALANCE_CONFIG.satchel;
Object.assign(HEXP.works, HSAT.works);   // (listed, made and kept as every rare work is: 60-explore.js)
// (no spells, runes or brews now: 28-witch.js HSPELL_ON. The grimoire's studies gave only essence, so they are not made;
// a find that went into nothing but those is no longer found (29-runes.js hReagAdd), given at random, or listed in FINDS)
if (!HSPELL_ON) delete HEXP.works.studies;
function hReagDead(k) { return !HSPELL_ON && !!HREAG[k] && k !== 'blueprint' && !Object.values(HEXP.works).some(D => D.rg && D.rg[k]); }
if (!HSPELL_ON) for (let i = HREAG_K.length - 1; i >= 0; i--) if (hReagDead(HREAG_K[i])) HREAG_K.splice(i, 1);
Object.assign(HMATW, {
  collars: { n: 'FANG COLLARS', d: D => 'collars studded with dire fangs, for the beasts of the kennel: they bite ' + hMatPct(D.bite - 1) + ' harder' },
  furs: { n: 'FUR CLOAKS', d: D => 'cloaks of dire pelt for whoever works after dark: the builders and the recruits keep on at ' + hSatPace(hSatNight('build', D.warm)) + ', not ' + hSatPace(hSatNight('build', 1)) },
  salves: { n: 'MANDRAKE SALVES', d: D => 'salves boiled down with mandrake root: they mend ' + hMatPct(D.salve - 1) + ' more' },
  heads: { n: 'BLACKSTEEL HEADS', d: D => 'spears and arrows headed with blacksteel: your soldiers strike ' + hMatPct(D.sdm - 1) + ' harder' }
});

// ---------------- what each find is for ----------------
// where a kind of use is made, as a line names it: the part of the ledger and its key ('FINDS (T)'); whole, with the
// tab it is in ('THE TOWN, FINDS (T)')
const hSatIn = (w, whole) => w === 'plan' ? 'BUILD' + hKeyAfter('build') + ', PLANS' : w === 'work' ? (whole ? 'THE TOWN, ' : '') + 'FINDS' + hKeyAfter('town') : (whole ? 'FORGE & MAGIC, ' : '') + w.toUpperCase() + hKeyAfter('forge');
// a lost blueprint can teach a plan now: plans are learned in this town, and BUILD names one to learn (98-craft.js)
const hSatPlanOn = () => !HCRAFTS.all && !!HS.craft && hCraftShown('', false).length > 0;
// the finds a spell may burn
const hSatSpellK = k => Object.values(HSAT.spell.by).some(L => L.includes(k));
// every use a find has now, in the order offered: a plan or a page it opens at once (0), the rare works of it alone (1),
// the brews (2), the rare works it goes into with other finds (3), the forge's masterworks (4), the runes known (5), and
// the spells it pays for (6). Each: { r, n what it is, w where it is made, why (nothing: it can be made now), s the line
// when it first goes into the satchel, at the kind of place ('work', 'brews', 'arms', 'runes', 'lore', 'plan', 'spell'), id
// which it is there (a rare work's, a brew's, a rune's key; a masterwork's name) }
function hSatUses(k) {
  const S = HS, W = S && S.witch, out = []; if (!W || !HREAG[k] || !S.mat) return out;
  const add = (r, n, w, why, s, id) => out.push({ r, n, at: w, w: w === 'spell' ? 'when essence runs short' : 'in ' + hSatIn(w), why: why || '', s: s + (w === 'spell' ? '' : ': ' + hSatIn(w, 1) + '.'), id }), more = o => hPriceMore(null, o);
  if (k === 'blueprint' && hSatPlanOn()) add(0, 'a new plan', 'plan', more({ blueprint: 1 }), 'It teaches a plan at once', 'plan');
  if (HSPELL_ON && k === 'grimoire' && hSatPlace()) add(0, 'a page of lore', 'lore', more({ grimoire: HSAT.read.take }), 'Read, it tells of an old place', 'read');
  for (const id in HEXP.works) { const D = HEXP.works[id]; if (!D.rg[k] || !HMATW[id] || S.mat.made[id]) continue; const N = HMATW[id].n.toLowerCase(); add(Object.keys(D.rg).length > 1 ? 3 : 1, N, 'work', hWorkWhy(id), 'It goes into ' + N, id); }
  if (!HSPELL_ON) return out.sort((a, b) => a.r - b.r);   // (no brews, masterworks, runes or spells now: 28-witch.js HSPELL_ON)
  for (const b of HBREW_K) { const B = HBREW[b]; if (!B.c[k] || (B.ink && W.known.includes(B.ink))) continue; const N = B.n.toLowerCase(); add(2, N, 'brews', (W.brews[b] | 0) >= HBREW_MAX ? 'you carry all you can' : more(B.c), 'It goes into ' + N + ', brewed at a cauldron', b); }
  const A = HMASTER.some(M => M.rg[k] && !W.mw[M.s]) ? hArmsList() : [], M0 = HMASTER.find(q => !W.mw[q.s]);
  for (const M of HMASTER) { if (!M.rg[k] || W.mw[M.s]) continue; const o = A.find(q => q.n === M.n), N = 'the ' + M.n.toLowerCase(); add(4, N, 'arms', hOrderOf(M.n) ? 'at the forge now' : o ? o.why : M0 && M0 !== M ? 'once the ' + M0.n.toLowerCase() + ' is forged' : 'once you know a spell', 'It goes into ' + N + ', at the forge', M.n); }
  for (const rk of HRUNE_K) { const R = HRUNE[rk]; if (!R.c[k] || !W.runes.includes(rk) || W.rune[R.on] === rk) continue; const N = 'the rune ' + R.n; add(5, N, 'runes', hRuneQ(rk, false) ? 'at the forge now' : hForgeLv() < 1 ? 'there is no forge in the town' : hStockN('ember') < R.e ? 'not enough ember in the store' : more(R.c), 'It cuts ' + N + ' into your ' + (R.on === 'w' ? 'blade' : 'coat') + ' at the forge', rk); }
  if (hSatSpellK(k)) add(6, 'your spells', 'spell', !W.known.length ? 'once you know a spell' : more({ [k]: HSAT.spell.take }), 'When your essence runs short, a spell burns it instead.', 'spell');
  return out.sort((a, b) => a.r - b.r);
}
// the one its tip names: the first that can be made now, else the first
function hSatNow(k) { const U = hSatUses(k); return U.find(u => !u.why) || U[0] || null; }
// its tip's line: 'now: fang collars, in FINDS (T)'; or what the first waits for: 'next: fur cloaks: needs a BLOOMERY'
function hSatNowTip(k, w) { const u = hSatNow(k); return u ? wrapText(u.why ? 'next: ' + u.n + ': ' + u.why : 'now: ' + u.n + ', ' + u.w, w).map(l => [l, u.why ? HUI.dim : HUI.good]) : []; }
// what the line says when a find first goes into the satchel, after what it is (29-runes.js hReagAdd)
function hSatPick(k) { const u = hSatNow(k); return u ? u.s : hSatIn('work', 1) + ' says what can be made of it.'; }
// what FINDS' row adds to what uses it (60-explore.js hFindFor)
function hSatFor(k) { const out = []; if (!HSPELL_ON) return out; if (k === 'grimoire' && hSatPlace()) out.push('a page of lore'); if (hSatSpellK(k)) out.push('your spells'); return out; }

// ---------------- the spells ----------------
// the find a spell burns when the essence will not pay for it: the first of its path's list that is carried ('' with none
// carried, or with essence enough)
function hSatStuff(D) {
  const W = HS && HS.witch; if (!W || !D || W.ess >= hSpellCost(D)) return '';
  return (HSAT.spell.by[D.p] || []).find(k => (W.bag[k] | 0) >= HSAT.spell.take) || '';
}
// a spell cast is paid for: in essence, or else in what the satchel burns for it (28-witch.js hCast)
function hSatSpend(D) {
  const W = HS.witch, k = hSatStuff(D), u = HU.cmd; if (!k) { W.ess -= hSpellCost(D); return; }
  const n = HSAT.spell.take, nm = HREAG[k].n.toLowerCase(); W.bag[k] = max(0, (W.bag[k] | 0) - n); G.dirty = true;
  if (u) hPopAt(u.x, u.y - 40, '-' + n + ' ' + nm, HREAG[k].col);
  if (!W.told.satspell) { W.told.satspell = 1; hSay('Your essence ran short: the spell burned ' + n + ' ' + nm + ' out of your satchel instead.', HREAG[k].col); }
}
// on the strip: the find a spell will burn, where a spell the essence cannot pay for shows its cost (34-grimoire.js)
function hSatSlot(c, D, sx, sy) { const k = hSatStuff(D); if (k) hReagGem(c, sx + 14, sy + 4, k); }
// and its tip says so: '12 essence: short, so it burns 1 cult sigil (of 6)'
function hSatShort(D) { const k = hSatStuff(D); return k ? ': short, so it burns ' + HSAT.spell.take + ' ' + HREAG[k].n.toLowerCase() + ' (of ' + (HS.witch.bag[k] | 0) + ')' : ''; }

// ---------------- a grimoire, read ----------------
// the old places not yet found that a grimoire may tell of
const hSatPlaces = () => { const W = HS && HS.witch; return W && HC.wild ? HC.wild.filter(p => !W.wild[p.id] && HSAT.read.kinds.includes(p.k)) : []; };
// the page a place gives when it is found, worked out as 31-wild-places.js hWildFound does
function hSatPage(p) { const W = HS.witch, n = k => W.lore.filter(q => q.indexOf(k) === 0).length; return p.k === 'obelisk' ? 'rune' + min(4, n('rune') + 1) : p.k === 'tower' ? (n('tower') ? 'tower2' : 'tower') : p.k === 'camp' ? (n('camp') ? 'camp2' : 'camp') : p.k === 'lair' ? p.boss : p.k; }
// the one a grimoire tells of: the nearest to you of those whose page is not yet in the grimoire; else the nearest
function hSatPlace() {
  const u = HU.cmd, x = u ? u.x : hMid(), y = u ? u.y : HPLAN.fire, W = HS.witch; let b = null, bd = 1e12;
  for (const p of hSatPlaces()) { const d = hypot(p.x - x, p.y - y) + (W.lore.includes(hSatPage(p)) ? 1e9 : 0); if (d < bd) { bd = d; b = p; } }
  return b;
}
const hSatReadOn = () => !!HS && !!HS.witch && (HS.witch.bag.grimoire | 0) >= HSAT.read.take && !!hSatPlace();
// read: the place goes on the map (found, as if you had come near it: what it keeps is still there to be had) and its page
// into the grimoire, shown at once
function hSatRead() {
  const W = HS.witch, p = hSatPlace(), u = HU.cmd; if (!p || (W.bag.grimoire | 0) < HSAT.read.take) { sfx('deny'); return false; }
  W.bag.grimoire -= HSAT.read.take; W.wild[p.id] = 1; G.dirty = true; const key = hSatPage(p); sfx('chime', 0);
  hSay('The dead witch wrote of ' + hWildName(p) + (u ? ', ' + hDirWord(p.x - u.x, p.y - u.y) + ' of here' : '') + ': it is on your map now (' + hKey('map') + ').', '#c79bff');
  if (hLoreGive(key)) HGRIM.lore = key; return true;
}
// LORE's line for it, under the pages: READ A GRIMOIRE, while one is carried and an old place is left to tell of
const hSatReadH = () => hSatReadOn() ? 15 : 0;
function hSatReadBtn(c, x, y, w) {
  if (!hSatReadOn()) return; const n = HS.witch.bag.grimoire | 0;
  hBtn(c, x, y, w, 12, 'READ A GRIMOIRE', hSatRead, { tag: 'btn:read grimoire', tip: [['READ A GRIMOIRE', '#c79bff', HWIC.lore], ...wrapText('you carry ' + n + '. the dead witch wrote of an old place: it goes on your map, and its page in here', 200).map(l => [l, HUI.paper])] });
}

// ---------------- the night's work, in fur cloaks ----------------
// the pace the builders (build) and those in training (train) keep after dark: BALANCE_CONFIG.work.night's, and more in
// fur cloaks (k: so much more, for a line that says what they would do), never past full (91-builders.js, 81-muster.js)
const hSatNight = (which, k) => min(1, BALANCE_CONFIG.work.night[which] * (k === undefined ? hRareK('warm') : k));
// a pace in words: 'half pace', 'three-quarter pace', 'full pace', else so many in a hundred
const hSatPace = k => k >= 1 ? 'full pace' : abs(k - .5) < .01 ? 'half pace' : abs(k - .75) < .01 ? 'three-quarter pace' : round(k * 100) + '% pace';

// ---------------- a salve, in words ----------------
// how much of your wounds one mends now, with the apothecary and the salves the rare works make better (35-ledger.js, 8-panels.js)
const hSatMend = () => { const k = hSalveMend(); return k >= 1 ? 'all your wounds' : k >= .7 ? 'most of your wounds' : k > .5 ? 'more than half your wounds' : 'nearly half your wounds'; };
