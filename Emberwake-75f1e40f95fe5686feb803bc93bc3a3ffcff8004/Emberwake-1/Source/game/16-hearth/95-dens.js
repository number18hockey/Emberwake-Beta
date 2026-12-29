// ============================================================
//  THE HEARTH: dens and what is in them (brief 5.11)
//    the loot       a cleared den holds more food than it did, and hides (for a hide lining), now and then a bone
//                   charm (for bone charms over the doors), and now and then what some traveller carried in and did not
//                   carry out (a find of the country's own). The food goes into your pack with the rest of the place's
//                   stores (17-sites.js hSiteTake); the rest into the satchel, the first time you search it (hDenRg)
//    the search     reaches the whole clearing, not only the den's mouth (hClearPut: 17-sites.js hSiteNear asks), and
//                   anything else to be done nearer to you than dens.near comes first
//    hold           E only tapped at a thing that has to be held says 'hold E' over it (hHoldHint: 15-warden.js asks)
//  Numbers: BALANCE_CONFIG.dens; the two works: BALANCE_CONFIG.explore.works (lining, charms)
// ============================================================
const HDEN = { hintT: -1e9 };

// ---------------- the new finds, and what the town makes of them (60-explore.js) ----------------
Object.assign(HREAG, {
  hide: { n: 'HIDES', col: '#b08a64', d: 'skins off a den, scraped and rolled. the town makes leather of them' },
  bonecharm: { n: 'BONE CHARM', col: '#e8e0c8', d: 'knucklebones on a thong, out of a den. hung over a door, they keep the night off' }
});
HMAT.push({ n: 'THE DENS', col: '#b08a64', k: ['hide', 'bonecharm'], how: 'hides out of every den you clear, the first time you search it, and now and then a bone charm' });   // (THE TOWN, FINDS lists them: 60-explore.js hLedFinds)
Object.assign(HMATW, {
  lining: { n: 'HIDE LINING', d: D => 'hides out of the dens, made into leather under whatever you wear: it stops ' + hMatPct(D.arm) + ' more of every blow' },
  charms: { n: 'BONE CHARMS', d: D => 'bone charms out of the dens, hung over every door: the nights fall ' + hMatPct(1 - D.night) + ' lighter' }
});

// ---------------- the den's loot ----------------
// (the food: 17-sites.js hSiteLoot asks, by the den's kind and level)
function hDenFood(s) { const D = BALANCE_CONFIG.dens, F = D.food[hDenKind(s)] || D.food.wolf; return F[0] + F[1] * s.lv; }
// what a cleared den holds for the satchel, the same each time it is asked (by the place and the day it was cleared)
function hDenFinds(s, L) {
  const D = BALANCE_CONFIG.dens, H = D.hide[hDenKind(s)] || D.hide.wolf, c = round((L.c || 0) * 100), out = { hide: H[0] + H[1] * s.lv };
  if (hh(s.seed, c, 7) < D.charm) out.bonecharm = 1;
  if (D.trinkets.length && hh(s.seed, c, 8) < D.trinket) { const k = D.trinkets[min(D.trinkets.length - 1, floor(hh(s.seed, c, 9) * D.trinkets.length))]; if (HREAG[k]) out[k] = (out[k] | 0) + 1; }
  return out;
}
// the first time the den is searched (what is left of its stores is still all of them): its finds; after that, none
function hDenRg(s, L) {
  if (s.kind !== 'den' || !L.left || hCastleOf(s)) return null; const Q = hSiteLoot(s); if (!Q) return null;
  for (const r of HRES) if ((L.left[r] | 0) !== (Q[r] | 0)) return null; return hDenFinds(s, L);
}
// into the satchel, each told over the den, and said with the rest of what was carried off
function hDenRgGive(s, rg, got) {
  if (!rg) return; let i = 0; for (const k in rg) { const n = hReagAdd(k, rg[k], s.x, s.y - 34 - 10 * i++); if (n) got.push('+' + n + ' ' + HREAG[k].n.toLowerCase()); }
}

// ---------------- the search, across the whole clearing ----------------
// (put: 15-warden.js hNearScan's. Anywhere in the clearing it counts as dens.near off, so whatever else is nearer than
// that to you, a chest or a log, comes first; and the den's own mouth, as near as you are to it)
function hClearPut(put, s, sp, o) { const u = HU.cmd, d = hypot(sp[0] - u.x, sp[1] - u.y), near = BALANCE_CONFIG.dens.near; put(sp[0], sp[1], max(26, s.r + 12), o, d > near ? near - d : 0); }

// ---------------- hold, said ----------------
// E only tapped at a thing that has to be held: it says so, over the thing, in the quiet way a press that comes to nothing
// says why (97-worn.js hWhyShow; a while apart). A: the press (15-warden.js HWD.act; by: a press began it). Nothing is said
// of a hold cut short, nor of the next load begun as E is let go: whoever does that knows
function hHoldHint(A) {
  const D = BALANCE_CONFIG.dens; if (!A.by || A.t >= D.tap || HU.t - HDEN.hintT < D.hint) return; HDEN.hintT = HU.t; hWhyShow('hold ' + hKeyE(), HWD.near);
}
// the words on the prompt: 'hold: ...' for a thing that is held
const hPromptWords = (label, hold) => hold > 0 && !/\bhold\b/.test(label) ? 'hold: ' + label : label;
