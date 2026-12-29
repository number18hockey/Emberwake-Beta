// ============================================================
//  THE HEARTH: old chests, and the rare blades in them
//    where          an old chest bound with iron stands in every den, barrow and ruin, and by the fire of every
//                   stronghold. It is there from the first, shut. E held opens it once the place is quiet (a stronghold's,
//                   once it is yours). Nothing marks it and nothing tells of it: it is there to be seen
//    what is in it  a rare blade; or iron and ember, and steel where it is harder (hChestHolds). The first chest you ever
//                   open has a blade in it for certain; after that a blade is by chance (loot.blade), until you have had
//                   all four
//    a rare blade   the four of them come in the order of HBLADES, each drawn as the old game drew it (IT, 04-items). It
//                   goes into your hand in place of the one before it (HS.gear.r). Its metal is still the forge's
//                   (HS.gear.w): it is as good as the sword the forge has made you, some way harder, and with one thing of
//                   its own (loot.blades). The forge's next metal goes on its edge, and is called so (hForgeNm)
//    whose          each player's own. Which chests you have opened, and what is left in them, is kept with what you carry
//                   (HS.gear.ch: a place's id to [the clearing it was opened after, what is left in it or 0]), so a friend
//                   beside you opens the same chest for themselves, and nothing of it has to be told
//  Numbers: BALANCE_CONFIG.loot
// ============================================================
const HBLADES = [null,
  { n: 'SKYGLASS SABRE', it: 'glass_sabre', kit: 'skyglass' },   // the quick one
  { n: 'BONE CLEAVER', it: 'bone_cleaver', kit: 'bonecleaver' },   // the wide one: three at once, every blow
  { n: 'CINDER GREATSWORD', it: 'cinder_greatsword', kit: 'cinder' },   // the long one
  { n: 'KINDLED BLADE', it: 'kblade', kit: 'kindled' }];   // the best of them
for (const B of HBLADES) if (B) HKIT[B.kit] = Object.assign({}, HKIT.sword, BALANCE_CONFIG.loot.blades[B.kit]);   // (a kit like any other, by a name both games know: a friend's blow is told by it, 98-together.js)

// ---------------- the blade in your hand ----------------
// what is in the warden's hand, as HGEAR_W has it (n, kit, it, dm): the forge's own, or the rare blade in the forge's metal
function hBlade(g) {
  const W = HGEAR_W[max(1, g.w | 0)], B = HBLADES[g.r | 0]; if (!B) return HGEAR_W[g.w | 0];
  return { n: B.n, it: B.it, kit: B.kit, dm: W.dm * BALANCE_CONFIG.loot.blades[B.kit].k };
}
const hForgeNm = W => HS.gear.r ? W.n.replace('SWORD', 'EDGE') : W.n;   // (what the forge calls its next metal: IRON SWORD; with a rare blade in hand, IRON EDGE)
// found: it is in your hand, sharp, in the metal you had (a club's: copper). A sword the forge had begun becomes an edge
// for it, or, where that metal is already on it, is given back when its time comes (52-works.js hOrderDone)
function hBladeTake(b, x, y) {
  const g = HS.gear, B = HBLADES[b], W = HGEAR_W[(g.w | 0) + 1], o = g.w && !g.r && W ? hOrders().find(q => q.k === 'gear' && q.ref === W.n) : null;
  g.r = b; if (!g.w) g.w = 1; g.e = 1; if (o) o.ref = o.n = hForgeNm(W); HWD.gkey = ''; G.dirty = true;
  sfx('clink', 0); hFx('found', x, y - 10, { life: 100, it: B.it }); hSay('In an old chest: the ' + B.n.toLowerCase() + '. It is in your hand now.', '#ffd35a', { imp: 1 });
}

// ---------------- the chests ----------------
// what is kept of them, made safe (15-warden.js hGearLoad: the town's save, and a friend's kit)
function hChestLoad(d) {
  const out = {}; if (!d || typeof d !== 'object') return out;
  for (const id of Object.keys(d).slice(0, 400)) {
    const q = d[id]; if (!/^\d{1,4}$/.test(id) || !Array.isArray(q)) continue; const L = {};
    if (q[1] && typeof q[1] === 'object') for (const r of HRES) { const n = clamp(q[1][r] | 0, 0, 99); if (n) L[r] = n; }
    out[id] = [max(1, q[0] | 0), Object.keys(L).length ? L : 0];
  }
  return out;
}
const HCHEST = { key: null, at: [] };
// every chest of this country, { s, x, y }: worked out once from where its places lie, so an old world has them too
function hChests() {
  const C = HC; if (HCHEST.key === C.key || C.lay) return HCHEST.at; HCHEST.key = C.key; const A = BALANCE_CONFIG.loot.at;
  return HCHEST.at = C.sites.filter(s => s.kind === 'den' || s.kind === 'barrow' || s.kind === 'ruin' || hCastleOf(s)).map(s => {
    const K = hCastleOf(s), p = K ? K.fire : hSiteParts(s).spot, o = K ? A.hold : A[s.kind];
    const q = [o, [-o[0], o[1]]].find(q => hKindAt(p[0] + q[0], p[1] + q[1]) !== HK.water) || [0, 0];   // (on its other side where a pool lies; the heart of a place is always dry: 10-country.js hDryPlaces)
    return { s, x: round(p[0] + q[0]), y: round(p[1] + q[1]) };
  });
}
// which clearing of its place a chest belongs to: a stronghold's is opened once and for all; any other place's fills again
// when something has moved in and been driven out again (0: it is lived in)
const hChestKey = s => hCastleOf(s) ? 1 : hLandOf(s).c > 0 ? max(1, round(hLandOf(s).c * 100)) : 0;
const hChestGot = () => HS.gear.ch || (HS.gear.ch = {});
// can: it may be opened now. open: you have opened it. left: what is still in it, or 0
function hChestOf(s) {
  const L = hLandOf(s), q = hChestGot()[s.id], open = !!q && q[0] === hChestKey(s);
  return { can: hCastleOf(s) ? !!L.own : L.c > 0 && worldDays() < L.c + HSITE_BACK[s.kind], open, left: open ? q[1] : 0 };
}
// what it holds for you: { r: the next blade } or goods. The same each time it is asked (by the place and its clearing)
function hChestHolds(s) {
  const C = BALANCE_CONFIG.loot, n = HS.gear.r | 0, c = round((hLandOf(s).c || 0) * 100), p = hCastleOf(s) ? C.blade.hold : C.blade[s.kind] || 0, out = {};
  if (p > 0 && n + 1 < HBLADES.length && (!n || hh(s.seed, c, 11) < p)) return { r: n + 1 };
  for (const k in C.metal) { const m = floor(C.metal[k][0] + C.metal[k][1] * (s.lv - 1)); if (m > 0) out[k] = m; }
  return out;
}
function hChestOpen(s) {
  const q = hChests().find(c => c.s === s), o = q && hChestOf(s), G0 = hChestGot(), got = [], rest = {}; if (!q || !o.can || (o.open && !o.left)) { sfx('deny'); return false; }
  let L = o.left; G.dirty = true;
  if (!o.open) {
    for (const id in G0) { const p = HC.sites[id]; if (!p || G0[id][0] !== hChestKey(p)) delete G0[id]; }   // (a place lived in again since: its chest is shut and full again, and nothing need be kept of it)
    L = hChestHolds(s); sfx('lid', 0); hFx('puff', q.x, q.y - 3, { life: 22, r: 9 });
    if (L.r) { G0[s.id] = [hChestKey(s), 0]; hBladeTake(L.r, q.x, q.y); return false; }
  }
  for (const r of HRES) { const n = L[r] | 0; if (!n) continue; const k = hPackAdd(r, n); if (k) got.push('+' + hResN(k, r)); if (k < n) rest[r] = n - k; }
  const more = Object.keys(rest).length > 0; G0[s.id] = [hChestKey(s), more ? rest : 0];
  if (!got.length) { sfx('deny'); hSay('Your pack is full. Carry it home, and come back for the rest.', '#ff9a8a'); return false; }
  sfx('pickup', 0); hSay('Out of the old chest: ' + got.join(', ') + (more ? '. There is more than you can carry.' : '.'), '#7ddc6f'); return false;
}
// what the warden can do at one (15-warden.js hNearScan asks). In a friend's game too, and there it is that game's own
// doing: what is in it for them is theirs, and the town has no part in it (so it is not asked of the host: 99-abroad.js)
function hChestNear(put) {
  const u = HU.cmd; if (!onlineCanBuild()) return;
  for (const q of hChests()) {
    if (abs(q.x - u.x) > 40 || abs(q.y - u.y) > 40) continue; const o = hChestOf(q.s); if (!o.can || (o.open && !o.left)) continue;
    put(q.x, q.y, 24, { label: o.left ? 'take the rest' : 'open the old chest', ref: 'chest' + q.s.id, hold: BALANCE_CONFIG.loot.hold, h: 16, act: () => hChestOpen(q.s) });
  }
}

// ---------------- what is seen and heard of it ----------------
// the chests in view, among what stands (14-view.js: drawn back to front with everything else)
function hChestList(list, x0, x1, y0, y1) {
  for (const q of hChests()) if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) list.push([q.y, 0, [q.y, q.x, 'chest', hChestOf(q.s).open ? 1 : 0, 0]]);
}
// a long low chest of dark planks, bound with iron, with a brass lock; open (lv 1), its lid stands back and it is dark inside
HDRAW.chest = function (K, lv, o) {
  const { rc, px } = K, W = HPAL.wood, I = HPAL.iron, by = lv ? 17 : 13; K.begin(18, by + 1);
  rc(1, by - 6, 16, 7, W[2]); rc(1, by - 6, 16, 1, W[3]); rc(1, by - 3, 16, 1, W[1]); rc(1, by, 16, 1, W[1]);
  if (lv) { rc(1, by - 16, 16, 1, W[3]); rc(1, by - 15, 16, 6, W[2]); rc(2, by - 14, 14, 4, W[1]); rc(2, by - 8, 14, 2, '#120d0b'); }
  else { rc(2, by - 12, 14, 1, W[4]); rc(1, by - 11, 16, 4, W[3]); rc(1, by - 11, 16, 1, W[4]); rc(1, by - 8, 16, 1, W[1]); }
  for (const x of [3, 13]) { rc(x, lv ? by - 15 : by - 11, 2, lv ? 6 : 4, I[3]); rc(x, by - 6, 2, 7, I[2]); }
  if (!lv) { rc(8, by - 8, 2, 4, '#c9982f'); px(8, by - 8, '#fff1a8'); px(8, by - 5, '#2a1c18'); }
};
// the blade that was in it, held up over it for a moment (the item's own picture, its point upward: it is drawn lying, grip to the left)
HFXK.found = (c, f, k, t) => {
  const I = IT[f.it], im = I && I.held; if (!im) return; const p = min(1, t / 26), up = 26 * p * (2 - p); c.save(); c.globalAlpha = k > .8 ? (1 - k) / .2 : min(1, t / 6);
  c.translate(round(f.x), round(f.y - up)); c.rotate(-PI / 2); c.drawImage(im, -(im.width >> 1), -(im.height >> 1)); c.restore();
};
SFX.lid = () => { noise(.3, .07, 320, 700, 9); noise(.05, .3, 500, 220, 1.2, undefined, .3); noise(.1, .26, 240, 90, .9, 'lowpass', .3); };   // (an old hinge, then the lid gone back against the wood)
