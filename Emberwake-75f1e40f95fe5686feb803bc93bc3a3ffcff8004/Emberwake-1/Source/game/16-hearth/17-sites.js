// ============================================================
//  THE HEARTH: the places of the country, and what lives in them.
//  The country is made with its places already in it (10-country.js: HC.sites). This file is what each one is:
//    den     a wolf den, a boar wallow or a bear's cave, by the land it lies in. Cleared, a young one can be taken from it
//    barrow  the dark's own: husks that stand among the stones until something living comes near; gaunts; a wight
//    ruin    what is left of somebody's tower, lived in again by whoever found it, with a cache worth having
//    camp    outlaws: a fire, tents, a watch, and a band of men who fight as a band (hWarband)
//    hold    another warden's hall inside its palisade, with their garrison and the warden. Empty it, put out their
//            fire and light your own, and it is yours: its carts come to your store every morning
//    mine    an old adit with something living in it. Cleared and claimed, it sends ore home each day
//    grove   a spring under old trees: nothing here means harm, and the water mends whoever drinks, once a day
//  What a place looks like is made from its seed (hSiteParts) and never changes; who is in it is made when you
//  (or a squad of yours) come near, and put away again when you are far off, remembering how many were left.
//  The beasts and the dark's things think as packs here, not as soldiers:
//    hPackMind   wolves: round you, turning; two at a time dart in from behind; all at once when you bleed; gone when half are dead
//    hHerdMind   boars and bears: left alone they leave you alone. Come close, or strike one, and all of them come at a run
//    hMobMind    husks: no fear and no plan. They come straight at the nearest living thing, moaning (71-danger.js hCry)
//    hPreyBrain  deer, hares, foxes: away from whatever comes near
//  How often something of the wild is met goes by how far out you are: hFarOut, hFarOften, hFarFew
//  HS.land[id]   what you have done to a place: { c: the day it was cleared, n: how many are left, own, left: loot not yet carried off, d }
// ============================================================
const HSITE = { live: {}, parts: new Map(), key: null, amb: [], ambT: 0 };
let HSSK = 60;   // the husk's look (hSiteLooks)
// what each beast is as a fighter. food: what the carcass is worth. shy: how near a thing may come before prey runs
const HBST = {
  wolf: { hp: 34, spd: 1.55, kit: 'bite', nerve: 46, light: 1, r: 4, food: 2, dm: BALANCE_CONFIG.beasts.bite.wolf }, hound: { hp: 40, spd: 1.6, kit: 'bite', nerve: 70, light: 1, r: 4 },
  boar: { hp: 62, spd: 1.35, kit: 'gore', nerve: 64, mass: 1.5, r: 5, food: 5 }, bear: { hp: 190, spd: 1.15, kit: 'maul', nerve: 999, mass: 2.4, r: 6, food: 9 },
  stag: { hp: 15, spd: 1.42, kit: 'fist', nerve: 999, r: 4, prey: 1, food: 5, shy: 96 }, doe: { hp: 12, spd: 1.45, kit: 'fist', nerve: 999, r: 4, prey: 1, food: 4, shy: 100 },   // (prey: quick, but a running warden gains on it, and two good blows bring it down)
  hare: { hp: 5, spd: 1.55, kit: 'fist', nerve: 999, r: 2, prey: 1, food: 1, shy: 56, light: 1 }, fox: { hp: 8, spd: 1.48, kit: 'fist', nerve: 999, r: 3, prey: 1, food: 1, shy: 72, light: 1 },
  gaunt: { hp: 44, spd: 1.6, kit: 'bite', nerve: 999, light: 1, r: 4, dm: 1.25 }, hawk: { hp: 22, spd: 2.1, kit: 'stoop', nerve: 80, fly: 1, r: 3, light: 1 }
};
// how much of a fight each is worth (the war table weighs a place by it)
const HPOW = { wolf: 1, boar: 1.7, bear: 4.4, husk: .9, gaunt: 1.5, wight: 3.4, shield: 1.3, brute: 1.2, spear: 1.1, archer: 1, captain: 3.4, stag: 0, doe: 0 };
const HSITE_BACK = { den: 4, barrow: 6, ruin: 9, camp: 8, hold: 3, mine: 8, grove: 0 };   // days until a cleared place is lived in again
const HSITE_TAKE = { den: 'search the den', barrow: 'open the barrow', ruin: 'search the ruin', camp: "take the camp's stores", mine: 'take what the mine holds' };

// ---------------- kept with the town ----------------
const hLandOf = s => HS.land[s.id] || (HS.land[s.id] = { c: 0, n: -1, own: 0, left: null, d: 0, y: 0 });
function hLandLoad(S, d) {
  S.land = {}; if (!d || typeof d !== 'object') return;
  for (const k in d) { const q = d[k], id = k | 0; if (!Array.isArray(q) || id < 0 || id > 255) continue; const left = Array.isArray(q[3]) ? {} : null; if (left) HRES.forEach((r, i) => { left[r] = max(0, q[3][i] | 0); }); const L = S.land[id] = { c: max(0, num(q[0], 0)), n: q[1] | 0, own: q[2] ? 1 : 0, left, d: q[4] | 0, y: max(0, num(q[5], 0)) };
    if (q.length > 6) { L.g = clamp(num(q[6], 1), 0, 1); if ((q[7] | 0) >= 0) L.m = q[7] | 0; L.lt = max(0, q[8] | 0); L.gi = clamp(num(q[9], 1), 0, 1); }
    if (q.length > 10) { L.bf = q[10] ? 1 : 0; L.bd = max(0, q[11] | 0) & 255; L.by = max(0, q[12] | 0) & 255; }
    if (q.length > 13 && num(q[13], 0) > 0 && num(q[13], 0) < 1) L.ch = clamp(num(q[13], 0), .05, .99);
    if (q.length > 14 && (q[14] | 0) > 0) L.gd = q[14] | 0; if (q[15]) L.bu = 1; }   // (burned: its village stood still from that day, though the days till it is lived in again are counted from later on. 96-hamlets.js)   // (the captain's wounds, kept: 3.5)   // (its barracks and braziers: 51-siege.js)   // (a stronghold's: 41-castles.js)   // (4.7: the day its gate was last struck: 41-castles.js hCastleMend)
}
function hLandSave() {
  const out = {};
  for (const k in HS.land) {
    const L = HS.land[k], fort = L.m !== undefined || L.g < 1 || L.gi < 1 || L.lt || L.bf || L.bd || L.by || L.ch || L.gd || L.bu;
    if (L.c || L.n >= 0 || L.own || L.d || L.y || fort) out[k] = [r2(L.c), L.n, L.own, L.left ? HRES.map(r => L.left[r] | 0) : 0, L.d | 0, r2(L.y || 0)].concat(fort ? [r2(L.g === undefined ? 1 : L.g), L.m === undefined ? -1 : L.m, L.lt | 0, r2(L.gi === undefined ? 1 : L.gi), L.bf | 0, L.bd | 0, L.by | 0].concat(L.ch || L.gd || L.bu ? [r2(L.ch || 0)] : []).concat(L.gd || L.bu ? [L.gd | 0] : []).concat(L.bu ? [1] : []) : []);
  }
  return out;
}
function hSitesBegin() { HSITE.live = {}; HSITE.amb = []; HSITE.ambT = 0; Object.assign(HNIGHT, { d: 0, lx: null, ly: null, due: null, bands: [] }); }

// ---------------- what each place is ----------------
function hDenKind(s) { const R = HC.regs[s.reg], b = R.bio, h = s.seed % 10; return R.home ? 'wolf' : b === 'fen' ? (h < 7 ? 'boar' : 'wolf') : b === 'crag' ? (h < 6 ? 'bear' : 'wolf') : b === 'wood' ? (h < 5 ? 'wolf' : h < 8 ? 'boar' : 'bear') : h < 6 ? 'wolf' : 'boar'; }
// What stands at a place: { list: [{ k, lv, x, y, seed, b: [half width, depth] of what cannot be walked through, flat, fire, glow }],
// spot: where its heart is (the cache, the mouth of the den, the fire), post: where whoever holds it stands }
function hSiteParts(s) {
  if (HSITE.key !== HC.key) { HSITE.key = HC.key; HSITE.parts.clear(); }
  let P = HSITE.parts.get(s.id); if (P) return P;
  const R = mulberry32((s.seed * 31 + 7) | 0), ri = (a, b) => a + floor(R() * (b - a + 1)), x = s.x, y = s.y, out = [], lv = s.lv;
  const put = (k, t, ox, oy, o) => { const p = Object.assign({ k, lv: t, x: round(x + ox), y: round(y + oy), seed: ri(0, 96) }, o); out.push(p); return p; };
  const pl = (t, ox, oy, o) => put('place', t, ox, oy, o), wild = (t, ox, oy) => put('wild', t, ox, oy), box = (ox, oy, hw, d, thin) => out.push({ k: '', x: round(x + ox), y: round(y + oy), b: [hw, d], thin });
  const ring = (n, r0, r1, fn) => { for (let i = 0; i < n; i++) { const a = (i + R() * .6) / n * TAU, r = r0 + R() * (r1 - r0); fn(cos(a) * r, sin(a) * r * .72, i); } };
  P = { list: out, spot: [x, y + 8], post: [x, y + 28, PI / 2], den: '' };
  if (s.kind === 'den') {
    const d = P.den = hDenKind(s);
    if (d === 'wolf') { pl(1, 0, -6, { b: [14, 8] }); ring(3, 22, 44, (ox, oy) => wild(9, ox, oy)); wild(0, -36, -20); wild(10, 34, -14); P.post = [x, y + 22, PI / 2]; }
    else if (d === 'boar') { pl(2, 0, 6, { flat: 1 }); ring(6, 26, 38, (ox, oy) => wild(11, ox, oy)); put('node', 0, -40, 22); P.spot = [x, y + 2]; P.post = [x + 4, y + 4, PI / 2]; }
    else { pl(0, 0, -10, { b: [21, 12] }); wild(6, -38, -6); wild(6, 40, -10); ring(3, 20, 40, (ox, oy) => { if (oy > 0) wild(9, ox, oy); }); P.post = [x, y + 20, PI / 2]; }
  } else if (s.kind === 'barrow') {
    pl(3, 0, -8, { b: [27, 12], glow: 1 }); ring(5 + lv, 50, 60, (ox, oy) => { if (abs(ox) > 16 || oy < 0) pl(4, ox, oy, { b: [4, 3] }); }); wild(0, -52, -30); wild(0, 48, -34); wild(9, 14, 18); P.post = [x, y + 30, PI / 2];
  } else if (s.kind === 'ruin') {
    pl(7, -26, -14, { b: [12, 9] }); pl(5, 12, -24, { b: [17, 5] }); pl(5, 40, 8, { b: [17, 5] }); pl(6, -2, 20); box(-13, 20, 4, 5); box(11, 20, 4, 5); pl(12, 10, -2, { b: [10, 5] }); wild(7, -44, 14); wild(7, 30, 30); wild(0, 46, -30);
    P.spot = [x + 10, y + 6]; P.post = [x, y + 36, PI / 2];
  } else if ((s.kind === 'camp' || s.kind === 'hold') && hCastleOf(s)) {   // (behind walls of its own: 41-castles.js)
    const K = P.castle = hCastleOf(s); P.spot = K.fire; P.post = [K.posts.yard[0], K.posts.yard[1], PI / 2];   // (its spot: by its fire)
  } else if (s.kind === 'camp') {
    pl(8, 0, 0, { fire: 62, b: [6, 4] }); const n = 2 + lv; for (let i = 0; i < n; i++) { const a = PI * (1.12 + .76 * (n > 1 ? i / (n - 1) : .5)); pl(74, cos(a) * 50, sin(a) * 34 - 4, { b: [11, 7] }); }
    pl(73, 62, 30, { b: [8, 4] }); pl(12, -24, 6, { b: [10, 5] }); put('node', 3, 44, -4); pl(11, -70, 26, { b: [16, 3], thin: 1 }); pl(11, -70, -30, { b: [16, 3], thin: 1 });
    P.spot = [x - 24, y + 14]; P.post = [x, y + 36, PI / 2];
  } else if (s.kind === 'hold') {
    const c = 20 * max(0, HC.sites.filter(q => q.kind === 'hold').indexOf(s)), hs = hearthSprite('hall', min(3, lv + 1), s.seed % 7), W = 112, N = -92, Sy = 84;
    put('hall', min(3, lv + 1), 0, -30, { seed: s.seed % 7, b: [min(62, (hs.w >> 1) - 6), 12], glow: 1, hall: 1 });
    for (let px = -W + 16; px <= W - 16; px += 32) pl(11, px, N); box(0, N, W, 4, 1);
    for (const px of [-96, -64, -40, 40, 64, 96]) pl(11, px, Sy); box(-68, Sy, 44, 4, 1); box(68, Sy, 44, 4, 1);
    for (let py = N + 6; py < Sy; py += 9) { pl(16, -W, py); pl(16, W, py); } box(-W, Sy, 3, Sy - N, 1); box(W, Sy, 3, Sy - N, 1);
    pl(15 + c, 0, Sy + 2); pl(8, 0, 26, { fire: 72, b: [6, 4] }); pl(14 + c, -72, -4, { b: [11, 7] }); pl(14 + c, 74, 0, { b: [11, 7] }); pl(14 + c, -66, 46, { b: [11, 7] }); pl(13 + c, -46, 72, { b: [8, 4] }); pl(13 + c, 48, 72, { b: [8, 4] }); pl(12, 66, 48, { b: [10, 5] });
    P.spot = [x, y + 36]; P.post = [x, y + 54, PI / 2];
  } else if (s.kind === 'mine') {
    pl(9, 0, -12, { b: [22, 12] }); wild(6, -42, -8); wild(6, 44, -4); wild(6, -22, -34); put('node', 3, 34, 16); put('node', 4, -30, 14); P.post = [x, y + 30, PI / 2];
  } else {
    pl(10, 0, 0, { b: [11, 5], glow: .7 }); wild(5, -32, -14); wild(4, 30, -22); wild(4, 42, 8); wild(4, -46, 14); ring(8, 16, 48, (ox, oy) => wild(8, ox, oy)); pl(4, 18, -18, { b: [4, 3] }); P.spot = [x, y + 9];
  }
  if (HC.dry && !P.castle) P.list = out.filter((p, i) => !i || hKindAt(p.x, p.y) !== HK.water);   // (no birch or stone of it stands in a stream that runs by)
  HSITE.parts.set(s.id, P); return P;
}
// what cannot be walked through (10-country.js asks, with the town's own)
function hSiteBlocks() { for (const s of HC.sites) { const P = hSiteParts(s); if (P.castle) hCastleBlocks(s, P.castle); for (const p of P.list) if (p.b) hBlock(p.x - p.b[0], p.y - p.b[1], p.x + p.b[0], p.y, p.thin ? { thin: 1 } : null); } }
// a place's fires burn while somebody keeps them: whoever holds it, or you
const hSiteLit = (s, L) => s.kind === 'hold' ? true : !L.c;
// what stands, for the frame being drawn (14-view.js asks)
function hSitesList(list, lights, shine, x0, x1, y0, y1) {
  hToolsList(list, x0, x1, y0, y1);   // (4.7: your ram, and ladders set against towers: 86-siege-tools.js)
  for (const s of HC.sites) {
    const K = hSiteParts(s).castle; if (K) { hCastleList(s, K, list, lights, shine, x0, x1, y0, y1); continue; }
    if (s.x + s.r + 90 < x0 || s.x - s.r - 90 > x1 || s.y + s.r + 60 < y0 || s.y - s.r - 100 > y1) continue; const L = hLandOf(s), lit = hSiteLit(s, L);
    for (const p of hSiteParts(s).list) {
      if (!p.k || p.x < x0 || p.x > x1 || p.y < y0 - 10 || p.y > y1 + 50) continue;
      if (p.flat) list.push([p.y - 30, 2, () => { const sp = hearthSprite(p.k, p.lv, p.seed); ctx.drawImage(sp.cv, p.x - sp.ax, p.y - sp.h); }]); else list.push([p.y, 0, [p.y, p.x, p.k, p.lv, p.seed]]);
      if (p.fire && lit) { lights.push([p.x, p.y - 8, p.fire]); list.push([p.y + .5, 2, () => hFlame(ctx, p.x, p.y - 6, 5, hFlameK())]); }
      if (p.glow && (lit || s.kind === 'grove' || s.kind === 'barrow')) { const sp = hearthSprite(p.k, p.lv, p.seed); shine.push([sp, p.x - sp.ax, p.y - sp.h, 0, p.glow]); if (p.hall) lights.push([p.x, p.y - 14, 46]); else lights.push([p.x, p.y - 8, 22]); }
    }
    if (s.kind === 'hold' && L.own && s.x > x0 && s.x < x1) list.push([s.y + 85, 2, () => hBannerDraw(ctx, s.x + 30, s.y + 86, 2)]);   // (your own colours at the gate of a hold you have taken)
  }
}
// an outlaw who would carry a club: in a land of SHIELD-BEARERS a shield, but for the home vale's (90-flow.js; R: the region)
const hClub = (k, R) => k === 'brute' && !(R && R.home) && hTraitK('club') < 1 ? 'shield' : k;
// who holds a place when it is at full strength
function hSiteComp(s) { const L = hSiteMen(s); return s.kind === 'hold' ? L : L.map(k => hClub(k, HC.regs[s.reg])); }
function hSiteMen(s) {
  const lv = s.lv, h = s.seed, out = [], add = (k, n) => { for (let i = 0; i < n; i++) out.push(k); }, K = (s.kind === 'camp' || s.kind === 'hold') && hCastleOf(s);
  if (K) return hCastleComp(s, K);   // (behind walls: its captain, its barracks, and the rest, in that order: 41-castles.js)
  if (s.kind === 'den') { const d = hDenKind(s); if (d === 'wolf') add('wolf', 2 + lv + (HC.regs[s.reg].home ? 0 : hTraitK('pack', 0))); else if (d === 'boar') add('boar', 1 + lv); else add('bear', lv >= 3 ? 2 : 1); }
  else if (s.kind === 'barrow') { add('husk', 2 + 2 * lv); if (lv >= 2) add('gaunt', lv - 1); if (lv >= 3) add('wight', 1); }
  else if (s.kind === 'ruin') { if (h & 1 || HC.regs[s.reg].home) add('husk', 1 + lv); else { add('brute', 1 + (lv >> 1)); add('archer', 1); add('spear', lv >> 1); } }
  else if (s.kind === 'camp') { add('shield', 1 + lv); add('brute', 1 + lv); add('archer', lv); add('spear', max(0, lv - 1)); if (lv >= 2) add('captain', 1); }
  else if (s.kind === 'mine') { if (h & 1) { add('husk', 2 + lv); add('gaunt', lv); } else { add('brute', 1 + lv); add('spear', lv); add('archer', 1); } }
  else if (s.kind === 'hold') { const rv = hRivalOf(s), n = rv ? clamp(round(5 + 2 * lv + rv.str * .6), 6, 15) : 8; for (let i = 0; i < n; i++) out.push(i % 4 === 3 ? 'archer' : i % 4 === 1 ? 'spear' : i % 4 === 2 ? 'brute' : 'shield'); out.push('captain'); }
  return out;
}
// how many are there now (as far as anyone knows), and how much of a fight that is
function hSiteHeld(s) { const L = hLandOf(s), V = HSITE.live[s.id], comp = hSiteComp(s); if (L.own || (s.kind === 'hold' && (hRivalOf(s) || {}).out)) return []; if (V && !V.net) return V.units.filter(u => !u.dead && !u.gone && !u.prey).map(u => u.pk).concat(V.res ? V.res.map(i => V.comp[i]) : []); if (L.c) return worldDays() < L.c + HSITE_BACK[s.kind] ? [] : comp; const K = hCastleOf(s); if (K && s.kind !== 'grove') { const dead = hCastleDead(L, comp, hCastleRoles(K, comp)); return comp.filter((k, i) => !(dead & (1 << i))); } return L.n >= 0 ? comp.slice(0, L.n) : comp; }
function hSiteStr(s) { const rv = s.kind === 'hold' ? hRivalOf(s) : null; let p = 0; for (const k of hSiteHeld(s)) p += HPOW[k] || 1; return p * (rv ? 1 + .07 * rv.str : 1 + .12 * (s.lv - 1)); }
function hSiteName(s) { const L = HS.land[s.id], mine = L && L.own; if (s.kind === 'hold') { const rv = hRivalOf(s); return rv ? rv.hold : 'the hold'; } return s.kind === 'den' ? 'the ' + ({ wolf: 'wolf den', boar: 'boar wallow', bear: "bear's cave" })[hDenKind(s)] : s.kind === 'barrow' ? 'the barrow' : s.kind === 'ruin' ? 'the old tower' : s.kind === 'camp' ? (hCastleOf(s) ? (mine ? 'your ' : "the outlaws' ") + hCastleOf(s).tier : "the outlaws' camp") : s.kind === 'mine' ? (mine ? 'your mine' : 'the old mine') : 'the spring'; }
function hSiteWho(s) { const H = hSiteHeld(s); if (!H.length) return 'nobody'; const n = {}; for (const k of H) { const w = HRK[k] ? (s.kind === 'hold' ? 'soldier' : 'outlaw') : k; n[w] = (n[w] | 0) + 1; } return Object.keys(n).map(w => n[w] + ' ' + (n[w] > 1 ? (w === 'wolf' ? 'wolves' : w + 's') : w)).join(', '); }
// what the land says about itself, under its name, the first time you walk into it
function hRegWord(R) {
  const m = HC.sites.find(s => s.reg === R.id && s.main); if (!m) return '';
  if (m.kind === 'hold') { const rv = hRivalOf(m); return rv ? (rv.out ? ': ' + rv.hold + ' is yours' : ': ' + rv.n + ' of ' + rv.hold + ' holds it') : ''; }
  const L = HS.land[m.id]; if (L && L.c) return L.own ? ': yours' : ': quiet, for now';
  return m.kind === 'camp' ? ': outlaw country' : m.kind === 'barrow' ? ': the dead do not lie still here' : m.kind === 'mine' ? ': an old mine, and something in it' : m.kind === 'den' ? ': ' + hDenKind(m) + ' country' : '';
}

// ---------------- who lives there ----------------
function hBeastUnit(kind, x, y, team, o) {
  const B = HBST[kind]; if (hFree(x, y, 4, team)) for (let k = 1; k < 9; k++) { const a = k * 2.4, X = x + cos(a) * k * 7, Y = y + sin(a) * k * 7; if (!hFree(X, Y, 4, team)) { x = X; y = Y; break; } }
  return hUnit(Object.assign({ team, x, y, kind, pk: kind, kit: B.kit, hp: B.hp, maxhp: B.hp, spd: B.spd, nerve: B.nerve, light: B.light || 0, mass: B.mass || 1, r: B.r, dm: B.dm || 1, fly: B.fly || 0, prey: B.prey || 0, shy: B.shy || 0, skill: .55, limp: !B.prey && team !== 0 ? 1 : 0, name: kind === 'pbear' ? 'a polar bear' : 'a ' + kind, dieSnd: kind === 'bear' || kind === 'pbear' ? 'roar' : 'thud', blood: kind === 'gaunt' ? '#6f6878' : '#c9423a', look: hLookBeast(kind, team && kind !== 'gaunt' ? { k: hTraitK('big') } : null), ang: Math.random() * TAU }, o));   // (ELDER BEASTS: the wild ones, bigger)
}
function hHusk(x, y, lv, wight) {
  const hp = wight ? 170 : 34 + 8 * lv; if (hFree(x, y, 4, 2)) { x += 14; y += 10; }
  return hUnit({ team: 2, x, y, man: 1, pk: wight ? 'wight' : 'husk', kit: wight ? 'maul' : 'claw', hp, maxhp: hp, spd: wight ? 1.05 : .96 + .05 * lv, dm: wight ? 1 : .72 + .1 * lv, arm: wight ? .25 : 0, nerve: 999, skill: wight ? .7 : .3 + .06 * lv, mass: wight ? 1.7 : 1, cap: wight ? 1 : 0, blood: '#6f6878', name: wight ? 'a barrow-wight' : 'a husk', dieSnd: 'thud', drop: wight ? ['ember', 4, 1] : ['ember', 1, .22], onDie: hWildDie, ang: PI / 2,
    look: hLookMan(SK[HSSK + (wight ? 1 : 0)] || SK[0], wight ? hItem('steel_greatsword') || hItem('iron_sword') : null, null, { kit: wight ? 'axe' : 'claw', k: wight ? 1.2 : 1 }) });
}
// what a kill leaves: meat off a beast, and now and then something off one of the others. It goes on your back if you are by, else straight home
function hWildDie(u, by) {
  if (!by || by.team !== 0) return; const B = HBST[u.kind], c = HU.cmd, D = u.drop || (B && B.food ? ['food', hTraitK('meat', B.food), 1] : null); if (!D || Math.random() > D[2]) return;
  let k = c && hAlive(c) && hDist(c, u) < 320 ? hPackAdd(D[0], D[1]) : 0; if (!k) k = hAdd(D[0], D[1]); if (k) hPopAt(u.x, u.y - 16, '+' + k + ' ' + D[0], HRES_COL[D[0]]);
}
// a band of beasts with one mind between them
function hWildBand(kind, n, x, y, team, wb, list) {
  const pack = kind === 'wolf' || kind === 'gaunt', q = hSquad({ team, brain: pack ? hPackMind : hHerdMind, ax: x, ay: y, dir: PI / 2, form: 'loose', see: 270, light: 1, pace: 1, wb: Object.assign({ st: 'calm', wake: pack ? 118 : kind === 'bear' || kind === 'pbear' ? 86 : 66, leash: 300, post: null, snd: pack ? 'snarl' : 'roar' }, wb) });   // (snd: what it gives as it wakes and comes for you. A pack snarls; a howl is a cry from far off. 71-danger.js)
  for (let i = 0; i < n; i++) {
    const lead = pack && i === 0 && n > 2, u = hBeastUnit(kind, x + ((i * 37) % 44) - 22, y + ((i * 53) % 28) - 14, team, { calm: q.wb.dark ? 0 : 1, onDie: hWildDie, drop: kind === 'gaunt' ? ['ember', 1, .35] : null });
    if (lead) { u.look = hLookBeast(kind, { k: 1.14 * (kind === 'wolf' ? hTraitK('big') : 1) }); u.maxhp = u.hp = round(u.hp * 1.4); u.cap = 1; u.name = kind === 'wolf' ? 'the pack leader' : u.name; q.cap = u; }
    if (kind === 'bear' || kind === 'pbear') u.onHurt = hBearHurt;
    hJoin(q, u); if (list) list.push(u);
  }
  q.cx = x; q.cy = y; return q;
}
function hBearHurt(v) { if (v.rage || v.hp > v.maxhp * .4 || v.hp <= 0) return; v.rage = 1; v.fast = .72; v.dm *= 1.3; hPopAt(v.x, v.y - 30, 'ENRAGED', '#ff6b6b'); if (v.onScreen) sfx('roar', 0); }
// strike one of a warden's people at home and a peace is over; and it is remembered either way
function hHoldHurt(v, a) { if (!a || a.team !== 0) return; const s = HC.sites[v.site], rv = s && hRivalOf(s), V = HSITE.live[v.site]; if (!rv) return; if (rv.truce) hTruceBreak(rv); if (V && !V.blood) { V.blood = 1; rv.grudge += 1.5; G.dirty = true; } }
function hScatter(q) { let left = 0; for (const u of q.units) { if (u.dead || u.gone) continue; if (!u.onScreen) u.gone = true; else { u.flee = max(u.flee, 200); left++; } } if (!left) q.wb.st = 'idle'; }
function hSiteSpawn(s) {
  const L = hLandOf(s), P = hSiteParts(s), post = P.post, V = HSITE.live[s.id] = { units: [], sq: [], n0: 0, told: 0, blood: 0 }, reg = HC.regs[s.reg];
  if (s.kind === 'grove') { ['stag', 'doe', 'doe'].forEach((k, i) => V.units.push(hBeastUnit(k, s.x + 20 + i * 27, s.y + 26 + (i & 1) * 12, 1, { calm: 1, brain: hPreyBrain, onDie: hWildDie }))); return; }
  const rv = s.kind === 'hold' ? hRivalOf(s) : null; if (L.own || (rv && rv.out)) return;
  if (L.c) { if (worldDays() < L.c + HSITE_BACK[s.kind]) return; L.c = L.bu = 0; L.n = -1; L.left = null; G.dirty = true; if (P.castle) { delete L.m; L.g = L.gi = 1; L.lt = 0; L.bf = L.bd = L.by = 0; } }
  if (P.castle) { hCastleSpawn(s, P.castle, V, L, rv); return; }   // (everyone at their post: 41-castles.js)
  const comp = hSiteComp(s), list = L.n >= 0 ? comp.slice(0, L.n) : comp, men = list.filter(k => HRK[k]), husks = list.filter(k => k === 'husk' || k === 'wight'); V.n0 = list.length || (L.n === 0 ? 1 : 0); if (!list.length) return;   // (one that an earlier save left empty and never quiet: hSitesTick makes it so. A stronghold does the same: hCastleSpawn)
  for (const kind of ['wolf', 'boar', 'bear', 'gaunt']) { const n = list.filter(k => k === kind).length; if (n) V.sq.push(hWildBand(kind, n, post[0], post[1], kind === 'gaunt' ? 2 : 1, { post, dark: kind === 'gaunt' ? 1 : 0, noRun: kind === 'gaunt' || kind === 'bear' ? 1 : 0, bold: kind === 'gaunt' ? 1 : 0 }, V.units)); }
  if (husks.length) {
    const q = hSquad({ team: 2, brain: hMobMind, ax: post[0], ay: post[1], dir: PI / 2, form: 'loose', see: 240, pace: .8, wb: { post, wake: 128 } });
    husks.forEach((k, i) => { const u = hHusk(post[0] + ((i * 37) % 60) - 30, post[1] + ((i * 53) % 30) - 15, s.lv, k === 'wight'); if (u.cap) q.cap = u; hJoin(q, u); V.units.push(u); }); q.cx = post[0]; q.cy = post[1]; V.sq.push(q);
  }
  if (men.length) {
    const team = rv ? 3 + HS.rivals.indexOf(rv) : 9, col = rv ? rv.col : 3, str = rv ? rv.str : 1 + s.lv * 1.3, tier = rv ? hTier(rv) : clamp(s.lv - 1, 0, 2), a = atan2(s.y - 184, s.x - hMid());
    const q = hSquad({ team, dl: 1 + tier, brain: hWarband, ax: post[0], ay: post[1], dir: post[2], col: HRCOL[col][0], home: rv ? [s.x, s.y + 30] : [s.x + cos(a) * 540, s.y + sin(a) * 540], onHome: rv ? null : hScatter, wb: { trait: rv ? rv.trait : ['bold', 'wary', 'sly', 'wary'][s.seed % 4], st: 'idle', post, leash: rv ? 330 : 280, see: 230, noRun: rv ? 1 : 0 } });
    men.forEach((cls, i) => { const u = hRaider(cls, post[0] + ((i * 37) % 70) - 35, post[1] + ((i * 53) % 36) - 18, team, col, str, tier, { pk: cls, site: s.id, onDie: hWildDie, drop: cls === 'captain' ? ['iron', 6, 1] : ['iron', 1, .4], ang: PI / 2, name: cls === 'captain' ? (rv ? rv.n : 'the outlaw chief') : rv ? rv.n + "'s " + cls : 'an outlaw' }); if (rv) u.onHurt = hHoldHurt; if (u.cap) q.cap = u; hJoin(q, u); V.units.push(u); });
    q.cx = post[0]; q.cy = post[1]; V.sq.push(q);
  }
}
function hSiteDespawn(s) { const V = HSITE.live[s.id], L = hLandOf(s); if (!V) return; if (V.k && V.n0 && !L.c) hCastleKeep(V, L); let n = V.res ? V.res.length : 0, ran = 0; for (const u of V.units) if (!u.dead && !u.gone) { if (!u.prey) { n++; if ((u.sq && u.sq.broke) || hypot(u.x - s.x, u.y - s.y) > s.r + 150) ran++; } u.gone = true; } for (const q of V.sq) q.gone = true; if (V.n0 && !L.c) { if (n && n < V.n0 && !V.k) hSiteFled(s, V, n, ran * 2 >= n); L.n = n; } delete HSITE.live[s.id]; }
function hSiteTell(s, n) {
  const rv = s.kind === 'hold' ? hRivalOf(s) : null, d = hDenKind(s);
  return s.kind === 'den' ? (d === 'wolf' ? 'Wolf tracks, and a den under the bank. They have not winded you yet.' : d === 'boar' ? 'A wallow, and boar in it. Left alone, they leave you alone.' : "A bear's cave. It will not come out for less than you.")
    : s.kind === 'barrow' ? 'A barrow. Whatever was laid in it has not stayed lying.' : s.kind === 'ruin' ? 'A ruin, and somebody living in what is left of it.' : s.kind === 'camp' ? (hCastleOf(s) ? (hCastleOf(s).tier === 'fort' ? "An outlaws' fort: stakes, a tower of logs at each corner with a bow on it, and " + n + ' of them behind its gate.' : "Stakes, and smoke behind them: an outlaws' stockade, " + n + ' of them inside.') : "Smoke: an outlaws' camp, " + n + ' of them round the fire.')
    : s.kind === 'mine' ? 'An old mine. Something has moved into it.' : rv ? cap1(rv.hold) + ': the hall of ' + rv.n + '. ' + (rv.truce ? 'There is peace between you: keep your blade down here.' : n + ' of their people stand between you and its fire.') : '';
}
function hSiteLoot(s) {
  if (s.kind !== 'grove' && hCastleOf(s)) return hCastleSpoils(s, hCastleOf(s));   // (a stronghold's: all that is kept in it, 41-castles.js)
  const lv = s.lv, d = hDenKind(s), q = hPackBlank(), rl = hTech('relicl') ? 2 : 1;
  if (s.kind === 'den') { q.food = hDenFood(s); q.ember = max(0, lv - 1); }   // (5.11: more of it; and hides, bones and finds for the satchel: 95-dens.js)
  else if (s.kind === 'barrow') { q.ember = 2 + 2 * lv; q.iron = 3 + 3 * lv; q.relics = (lv >= 2 ? 1 : 0) * rl + (lv >= 3 ? rl : 0); } else if (s.kind === 'ruin') { q.wood = 6; q.stone = 6 + 2 * lv; q.iron = 2 + 2 * lv; q.ember = lv > 1 ? 1 : 0; q.relics = lv >= 2 ? rl : 0; }
  else if (s.kind === 'camp') { q.food = 6 + 3 * lv; q.wood = 8; q.iron = 3 + 2 * lv; } else if (s.kind === 'mine') { q.ore = 8 + 4 * lv; q.stone = 6; q.crystal = lv >= 3 ? 1 : 0; } else return null;
  if (s.kind === 'barrow' || s.kind === 'mine') for (const r of ['ember', 'iron', 'ore', 'stone']) if (q[r]) q[r] = round(q[r] * hTraitK('deep'));   // (a HOLLOW land: 90-flow.js)
  return q;
}
// the last of them is dead, or gone: the place is quiet
function hSiteCleared(s, V) {
  const L = hLandOf(s), rv = s.kind === 'hold' ? hRivalOf(s) : null, nm = hSiteName(s), K = s.kind !== 'grove' && hCastleOf(s); L.c = max(.01, r2(worldDays())); L.n = 0; delete L.ch; G.dirty = true; sfx('quest', 0); const ran = hSiteRan(V), ranW = ran ? ran[0].toLowerCase() + ran.slice(1) + ' ' : ''; hGoalMine(s);   // ('the last wolf flees into the trees': 71-danger.js)
  if (!K) { L.left = hSiteLoot(s); hMatRuin(s); }
  if (s.kind === 'den') { hCraftDid('den', 1); hKinSeeDen(s); }   // (U.2: a den made quiet teaches the kennel: 98-craft.js. And the fire has seen what lived in it: 19-emberkin.js)   // (a stronghold's spoils stay where they are kept, to be broken open: 41-castles.js. A ruin's old books and plans: 60-explore.js)
  if (K || rv) hConqWatch(s);   // (who of yours was there, if no horn went: told afterwards, 53-conquest.js)
  if (K && s.kind === 'camp') hTrophy(s, HCT_RANK[K.tier]);   // (an outlaws' stronghold, of whatever rank: a trophy, 45-tiers.js; a warden's hall is one when it is taken)
  // (and the harder the place, the more those who took it learn)
  const xp = K ? [0, .6, .9, 1.5, 2.2][HCT_RANK[K.tier]] : s.kind === 'hold' ? 1.5 : .6, at = K ? [K.x, (K.yN + K.yS) / 2] : [s.x, s.y];
  for (const a of HS.army) { const u = a.u; if (u && hAlive(u) && hypot(u.x - at[0], u.y - at[1]) < 320) { hXp(a, u, xp); u.mor = min(100, u.mor + 20); if (Math.random() < .4) hBark(u, fpick(HBARK.cheer), '#ffd35a'); } }
  if (K || rv) hSiegeSum(s, V, K, rv);   // (the card: who fell, who earned a rank, what waits in its stores. 53-conquest.js)
  if (rv) { rv.str = max(1, rv.str - 1.5); rv.cd = max(rv.cd, 7200); G.banner = { text: nm.toUpperCase() + ' HAS FALLEN', sub: ranW + 'put out their fire and light your own, and it is yours', t: 0 }; hChron('Nobody is left to hold ' + nm + '. Its fire is yours to take.', '#ffd35a'); return; }
  G.banner = { text: nm.toUpperCase() + ' IS QUIET', sub: ranW + (K ? 'break open what they kept, and raise your banner by its fire: then it is yours, and sends a cart home each morning' : s.kind === 'den' ? 'what is in it is yours. a young one could be raised by hand, with a kennel to keep it' : s.kind === 'mine' ? 'take what it holds, and claim it: it will send ore home' : 'what they kept is yours to carry off'), t: 0 };   // (6.1: the banner is the one message of it: who ran, and what is yours now; the line below is kept by the chronicle)
  hChron(nm[0].toUpperCase() + nm.slice(1) + ' is cleared.', '#ffd35a');
}
function hSiteTake(s) {
  const L = hLandOf(s), Q = L.left; if (!Q) return false; const got = [], rg = hDenRg(s, L); let rest = 0;   // (rg: a den's hides and finds, the first time it is searched: 95-dens.js)
  for (const r of HRES) { const k = hPackAdd(r, Q[r]); if (k) { got.push('+' + hResN(k, r)); Q[r] -= k; } rest += Q[r]; }
  if (!got.length) { hSay('Your pack is full. Carry it home, and come back for the rest.', '#ff9a8a'); sfx('deny'); return false; }
  hDenRgGive(s, rg, got);
  sfx('pickup', 0); hSay('Carried off: ' + got.join(', ') + (rest ? '. There is more than you can carry.' : '.'), '#7ddc6f'); if (!rest) L.left = null; G.dirty = true; return false;
}
function hSpring(s) {
  const L = hLandOf(s), c = HU.cmd; L.d = hTownDay(); c.hp = c.maxhp; c.stam = 100; let n = 0; for (const u of HU.list) if (u.team === 0 && u !== c && hAlive(u) && hDist(u, c) < 150 && u.hp < u.maxhp) { u.hp = min(u.maxhp, u.hp + round(u.maxhp * .5)); n++; }
  sfx('heal', 0); sfx('shrine', 0); hFx('ring', c.x, c.y - 4, { life: 30, r: 40, col: '#8fd8ff' }); hSay('The water is cold, and it mends.' + (n ? ' Those with you drink too.' : ''), '#8fd8ff'); G.dirty = true;
}
// what the warden can do at a place, from where they stand (15-warden.js asks)
function hSiteNear(put) {
  const c = HU.cmd; hToolsNear(put);   // (4.7: your ram, and ladders at a stronghold's towers: 86-siege-tools.js)
  for (const s of HC.sites) {
    const K = hCastleOf(s); if (K ? c.x < K.x0 - 30 || c.x > K.x1 + 30 || c.y < K.yN - 30 || c.y > K.yS + 50 : abs(s.x - c.x) > s.r + 20 || abs(s.y - c.y) > s.r + 20) continue; const L = hLandOf(s), sp = hSiteParts(s).spot;
    if (s.kind === 'grove') { if ((L.d | 0) !== hTownDay()) put(sp[0], sp[1], 26, { label: 'drink at the spring', ref: s, hold: 40, h: 24, act: () => hSpring(s) }); continue; }
    if (K) hCastleNear(s, K, L, put);   // (its stores, the rest of its spoils, and a fallen camp's banner: 41-castles.js)
    if (!L.c || L.own) continue;
    if (s.kind === 'hold') { const rv = hRivalOf(s); if (rv && !rv.out) put(sp[0], sp[1], 28, { label: 'put out ' + rv.n + "'s fire, and light your own", ref: s, hold: 90, h: 24, act: () => { L.own = 1; hHoldTake(rv); } }); continue; }
    if (K) continue; if (L.left) hClearPut(put, s, sp, { label: HSITE_TAKE[s.kind], ref: s, hold: 50, h: 24, act: () => hSiteTake(s) });   // (5.11: from anywhere in the clearing: 95-dens.js)
    else if (s.kind === 'mine') put(sp[0], sp[1], 26, { label: 'claim the mine for Hearthhold', ref: s, hold: 60, h: 24, act: () => { L.own = 1; G.dirty = true; sfx('quest', 0); G.banner = { text: 'THE MINE IS YOURS', sub: 'a cart of ore will come home from it each morning', t: 0 }; hChron('The mine is Hearthhold\'s now.', '#ffd35a'); } });
  }
}
// each morning: what the places you hold send home. Returns how many sent a cart
function hLandDay(d) { hCastleMend(); let n = hCastleCarts(); for (const s of HC.sites) { const L = HS.land[s.id]; if (s.kind === 'mine' && L && L.own) { hAdd('ore', 3 + s.lv); hAdd('stone', 2); n++; } } return n; }

// ---------------- the minds of what lives out here ----------------
// someone not of theirs, come too near (those who creep are nearer before they are noticed)
function hIntruder(q, R) { if (q.shoo) return null; /* (5.19: being walked out of the town, it minds nobody: 94-threats.js) */ let who = null, bd = R; hNear(q.cx, q.cy, R, o => { if (!hAlive(o) || o.team === q.team || o.prey || o.fly || o.hid || (o.calm && o.team !== 0)) return; if (q.wb && q.wb.night1 ? hInGlow(o) : o.team === 0 && hWayQuietAt(o.x, o.y)) return; /* (2.11: on the quiet road, yours are let be; by the first night's wolves, whoever stands in the firelight) */ const d = hypot(o.x - q.cx, o.y - q.cy) / (o.sneak ? .6 : 1); if (d < bd) { bd = d; who = o; } }); return who; }
function hCalmDown(q) { const W = q.wb; W.st = 'calm'; q.ord = 'hold'; q.form = 'loose'; q.ringIn = 0; q.key = ''; q.tgt = null; q.goal = null; for (const u of q.units) { if (!W.dark) u.calm = 1; u.dart = 0; u.crouch = 0; u.flee = 0; u.tgt = null; } if (W.post) hSquadGo(q, W.post[0], W.post[1], W.post[2]); }
function hWildIdle(q, U) {
  const W = q.wb, t = HQ.t, c = HU.cmd; if ((t + q.id) % 60 < 15) for (const u of U) if (u.hp < u.maxhp) u.hp = min(u.maxhp, u.hp + 2);
  if ((t + q.id * 7) % 420 >= 15 || q.goal) return;
  if (W.post) for (let k = 0; k < 5; k++) { const x = W.post[0] + (hh(q.id, t, 1 + k * 2) - .5) * 44, y = W.post[1] + (hh(q.id, t, 2 + k * 2) - .5) * 26; if (k < 4 && (hFree(x, y, 6, q.team) || !hTileCost(hTileOf(x, y), true, q.team))) continue; hSquadGo(q, x, y, W.post[2]); break; }   // (post[2]: which way they look as they stand, if it matters. Never in a rock or a tree, where nobody's place round it would be open)
  else if (W.stalk && c && c.st !== 'down' && hypot(c.x - q.cx, c.y - q.cy) < 640) { const a = atan2(q.cy - c.y, q.cx - c.x) + (hh(q.id, t, 3) - .5); hSquadGo(q, c.x + cos(a) * 104, c.y + sin(a) * 104); }   // (by night they come to see what you are)
}
function hPackMind(q) {
  const W = q.wb, t = HQ.t, U = q.units.filter(hAlive), B = BALANCE_CONFIG.beasts; if (!U.length) return; const lost = 1 - q.n / max(1, q.n0);
  if (W.st === 'calm') {
    if (W.dark ? q.fn && q.fd < W.wake && !(q.foe && q.foe.team === 0 && hWayQuietAt(q.foe.x, q.foe.y)) : U.some(u => !u.calm) || hIntruder(q, W.wake)) { W.st = 'hunt'; W.t0 = t; W.dartT = t + 24; W.x0 = q.cx; W.y0 = q.cy; for (const u of U) u.calm = 0; q.form = 'ring'; q.ringIn = 1; q.ringR = B.dart.ring; q.key = ''; q.goal = null; q.path = null; q.ord = 'hold'; q.idleT = 0; if (U[0].onScreen) sfx(W.snd, 500); }
    else { hPackGrowl(q, U); hWildIdle(q, U); } return;   // (a growl first, when you come near: 71-danger.js)
  }
  // gone: each runs, and fades only once it is out of sight (3.1)
  if (W.st === 'gone') { for (const u of U) { if (!u.onScreen) u.gone = true; else u.flee = max(u.flee, 90); } return; }
  // its leader down, or half the pack: the rest are gone into the trees
  if (!W.noRun && ((q.cap && !hAlive(q.cap)) || lost >= .5 && q.n0 > 1 || q.mor < 18)) { hPackBreak(q, U); return; }
  if (!q.fn) { if (q.idleT > 300) hCalmDown(q); return; }
  if ((W.post && hypot(q.cx - W.post[0], q.cy - W.post[1]) > W.leash) || (W.night1 && q.foe && hInGlow(q.foe))) { hCalmDown(q); return; }   // (night1: back in the firelight, and they turn away)
  if (!W.post && W.x0 !== undefined && hypot(q.fx - W.x0, q.fy - W.y0) > B.chase) { W.st = 'gone'; W.t0 = t; for (const u of U) { u.flee = 200; u.crouch = 0; u.dart = 0; } return; }   // (too far from where it rose: it lets you go. 3.1)
  const f = q.foe, cornered = W.post && !W.night1 && hypot(q.fx - W.post[0], q.fy - W.post[1]) < 84;   // (you are standing in their den)
  // plainly outmatched, and not at their own door: they slink off
  if (!W.noRun && !cornered && q.fn > q.n * 1.6 && t - W.t0 > 120) { if (W.post) hCalmDown(q); else { W.st = 'gone'; W.t0 = t; for (const u of U) u.flee = 400; } return; }
  // all of them at once: when bold, once you are badly hurt, or after a long while (no longer just for being three to your one: 3.1). At their own den, they come quicker
  if ((W.bold && t - W.t0 > 150) || (f && f.hp < f.maxhp * B.charge.low) || t - W.t0 > B.charge.after) { if (q.ord !== 'charge') { q.ord = 'charge'; q.goal = null; for (const u of U) u.crouch = 0; } return; }
  // round it, turning; and one at a time, after a crouch you can see, one darts in from behind (3.1)
  q.ord = 'hold'; q.goal = null; q.ax = q.fx; q.ay = q.fy; q.dir += .22; q.tgt = null; q.ringR = B.dart.ring;
  if (t >= W.dartT && f && !U.some(u => u.crouch)) {
    // (each in its turn, the leader half as often; of those whose turn it is, the one most behind you)
    W.dartT = t + B.dart.every * (cornered ? B.dart.den : 1); const ring = U.filter(u => u.st === 'idle' && !(u.flee > 0) && !(u.dart > HU.t)), turn = u => (u.dartN | 0) * (u === q.cap ? 2 : 1);
    ring.sort((a, b) => turn(a) - turn(b) || cos(atan2(a.y - f.y, a.x - f.x) - f.ang) - cos(atan2(b.y - f.y, b.x - f.x) - f.ang));
    const u = ring[0]; if (u) { u.crouch = HU.t; u.dartAt = f; u.dart = HU.t + 9999; u.dartN = (u.dartN | 0) + 1; }   // (the dart's own time starts when the crouch ends: 16-squads.js)
  }
}
function hHerdMind(q) {
  const W = q.wb, t = HQ.t, U = q.units.filter(hAlive); if (!U.length) return;
  if (W.st === 'calm') { if (U.some(u => !u.calm) || hIntruder(q, W.wake)) { W.st = 'mad'; W.t0 = t; for (const u of U) u.calm = 0; q.ord = 'charge'; q.goal = null; q.path = null; q.form = 'loose'; q.key = ''; q.idleT = 0; if (U[0].onScreen) sfx(W.snd, 500); } else hWildIdle(q, U); return; }
  if (!q.fn) { if (q.idleT > 240) hCalmDown(q); return; }
  if (W.post && hypot(q.cx - W.post[0], q.cy - W.post[1]) > W.leash) { hCalmDown(q); return; }
  if (q.ord !== 'charge') { q.ord = 'charge'; q.goal = null; }
}
function hMobMind(q) {
  const W = q.wb, c = HU.cmd, t = HQ.t;
  if (q.fn && q.fd < W.wake && !(q.foe && q.foe.team === 0 && hWayQuietAt(q.foe.x, q.foe.y) && !q.units.some(u => u.hp < u.maxhp))) { if (q.ord !== 'charge') { q.ord = 'charge'; q.goal = null; q.path = null; if (q.units[0] && q.units[0].onScreen) sfx('moan', 600); } W.t0 = t; return; }   // (2.11: a walker on the quiet road is let be, until struck)
  if (q.ord === 'charge') { if (t - W.t0 > 240) { q.ord = 'hold'; if (W.post) hSquadGo(q, W.post[0], W.post[1], W.post[2]); } return; }
  if (W.seek && c && c.st !== 'down' && !q.goal && (t + q.id) % 90 < 15 && hypot(c.x - q.cx, c.y - q.cy) < 700 && !hWayQuietAt(c.x, c.y)) hSquadGo(q, c.x, c.y);   // (the dark's things come for whoever carries a light)
}
// is one of the game standing there already, or on its way there, or going by there (seen from the side, two so close
// are one heap with two heads). The whole of its way counts, from where it stands to where it is going: one held up short
// of its place stands where it was held, and one going by is in the way a while at the pace of grazing. (Its way may
// start well off: it is looked for that far round)
function hInFlank(u, x, y) { let hit = false; hNear(x, y, 140, o => { if (hit || o === u || !o.prey || !hAlive(o)) return; const g = o.go || [o.x, o.y], n = max(1, ceil(hypot(g[0] - o.x, g[1] - o.y) / 6)); for (let i = 0; i <= n && !hit; i++) if (abs(o.x + (g[0] - o.x) * i / n - x) < 24 && abs(o.y + (g[1] - o.y) * i / n - y) < 10) hit = true; }); return hit; }
// would the walk there go through where one of them stands, or is going to stand (one heap with it a while, going by).
// One it stands beside now does not count: that one it is walking away from
function hFlankWay(u, x, y) { const d = hypot(x - u.x, y - u.y), n = ceil(d / 6); let hit = false; hNear((u.x + x) / 2, (u.y + y) / 2, d / 2 + 120, o => { if (hit || o === u || !o.prey || !hAlive(o) || (abs(o.x - u.x) < 24 && abs(o.y - u.y) < 10)) return; const g = o.go || [o.x, o.y]; for (let i = 1; i < n && !hit; i++) if (abs(g[0] - u.x - (x - u.x) * i / n) < 20 && abs(g[1] - u.y - (y - u.y) * i / n) < 9) hit = true; }); return hit; }
function hPreyBrain(u) {
  u.calm = u.mark > HU.t ? 0 : 1;
  if ((HU.t + u.id) % 10 === 0) {
    let th = null, bd = u.shy; hNear(u.x, u.y, u.shy, o => { if (o === u || !hAlive(o) || o.prey || o.fly) return; const d = hDist(u, o); if (d < bd) { bd = d; th = o; } });
    if (th) { const a = atan2(u.y - th.y, u.x - th.x) + (hh(u.id, HU.t >> 6, 3) - .5) * 1.1; let x = u.x + cos(a) * 90, y = u.y + sin(a) * 90; if (hFree(x, y, u.r, 1)) { x = u.x + cos(a + 1.3) * 70; y = u.y + sin(a + 1.3) * 70; } u.run = [x, y]; u.runT = HU.t + 46; u.home = null; u.go = null; }
  }
  if (u.runT > HU.t) { hWalkTo(u, u.run[0], u.run[1], 1.1); return; }
  // at peace: a few steps, a mouthful, a look round; each in a place of its own
  if (HU.t >= (u.nextT | 0)) {
    const h = u.home || (u.home = [u.x, u.y]), t = HU.t; u.nextT = t + 110 + ((hh(u.id, t, 5) * 260) | 0); u.go = null;
    if (hh(u.id, t, 6) < .62 || hInFlank(u, u.x, u.y)) for (let k = 0; k < 8 && !u.go; k++) { const x = h[0] + (hh(u.id, t, 7 + k * 2) - .5) * 76, y = h[1] + (hh(u.id, t, 8 + k * 2) - .5) * 50; if (!hFree(x, y, u.r + 2, 1) && !hInFlank(u, x, y) && !hFlankWay(u, x, y)) u.go = [x, y]; }   // (never a place in the water, a tree or a rock: held up at its edge, it would stand where it was held)
  }
  if (u.go && (hWalkTo(u, u.go[0], u.go[1], .42) || u.stuck > 30)) u.go = null;
  if (!u.go && (HU.t + u.id) % 30 === 0 && u.nextT > HU.t + 1 && hInFlank(u, u.x, u.y)) u.nextT = HU.t + 1;   // (standing in another's place, held up or walked into: it moves off soon, not when it next would)
}

// ---------------- the life of the country, wherever you are ----------------
// How far out in the wild a point of the country is, 0 (home) to 1 (the ash along its edge): by how many regions out it
// lies, and by what the land is. Less of it about the town while its fire burns, round a lit waystone and a place of yours,
// and over a region you have taken
function hFarOut(x, y) {
  const C = HC, S = HS, F = BALANCE_CONFIG.farout, L = F.ring, dx = abs(x - hMid()), dy = abs(y - 184), r = min(L.length - 1.001, hypot(dx / HREG.w, dy / HREG.h)), q = floor(r), R = hRegAt(x, y);
  let v = lerp(L[q], L[q + 1], r - q) + F.land[R.bio] * min(1, r / 1.5); if (hConqReg(R.id)) v *= F.taken;
  const less = (p, [left, r0, r1]) => { v *= lerp(left, 1, hSm(r0, r1, hypot(x - p.x, y - p.y))); };
  if (C.way && S.way) for (const p of C.way.stones) if (S.way.lit[p.reg]) less(p, F.stone);
  for (const p of C.sites) if (S.land[p.id] && S.land[p.id].own) less(p, F.own);
  if (S.fire) v *= hSm(80, F.clear, hypot(max(0, dx - hTownHalf()), dy)); return clamp(v, 0, 1);
}
// The further out, the more often something turns up (`often` times as often, furthest out), and as many times fewer come at
// a time: in an hour no more of it comes than near home, and nothing stronger; only there is more often something about
const hFarOften = (x, y) => lerp(1, BALANCE_CONFIG.farout.often, hSm(.1, .85, hFarOut(x, y)));
// how many come, out of what would have been a band of n: n / k of them on the whole, a whole number by chance (0: nothing, this time)
function hFarFew(n, k) { const q = n / k, w = floor(q + 1e-9); return w + (Math.random() < q - w ? 1 : 0); }
// Deer on the edge of a wood, a hare in the grass; and after dark, what hunts. Made a little way past what you can see, and let go far behind you
function hAmbTick() {
  hNightTick();   // (the night roads: a band for so far walked in the dark, heard before it comes. 71-danger.js)
  const c = HU.cmd, A = HSITE; if (!c || HU.t % 45 || c.st === 'down') return;
  A.amb = A.amb.filter(u => { if (u.gone || u.dead) return false; if (hDist(u, c) > 860 && !u.onScreen && !hCoNearAny(u, 860)) { u.gone = true; return false; }   /* (nor while a friend is by it: 98-together.js) */ return true; });
  if (A.amb.length >= 13 || HU.t < A.ambT) return; const wd = hCoAny(), of = hFarOften(wd.x, wd.y), few = n => hFarFew(n, of); A.ambT = HU.t + round((200 + Math.random() * 380) / of);   // (the further out they walk, the more often, and the fewer at a time)
  const a = Math.random() * TAU, d = 400 + Math.random() * 130, x = wd.x + cos(a) * d, y = wd.y + sin(a) * d * .68;   // (round one of the wardens, when a friend is here: 99-abroad.js)
  if (hCoLeast(x, y) < 250 || !hInCountry(x, y, 50) || hFree(x, y, 6, 1) || (abs(x - hMid()) < hTownHalf() + 170 && y > 30 && y < 340) || HC.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 60) || hInCastle(x, y, 90)) return;
  if (typeof hWaySafe === 'function' && hWaySafe(x, y)) return;   // (nothing comes up out of the dark near a lit waystone: 49-wayside.js)
  const R = hRegAt(x, y), day = G.dn > .3, r = Math.random(), b = R.bio, deep = R.ring >= 2 || b === 'ash', L = A.amb, cold = hColdAt(x, y) > .5, prey = (k, n) => { const q = hGameKind(k, x, y, b, cold, day, r); for (let i = 0; i < n; i++) L.push(hBeastUnit(q, x + (i - (k === 'doe' ? 1.5 : 0)) * 27, y + (i & 1) * 10, 1, { calm: 1, brain: HGAME_BRAIN[q] || hPreyBrain, onDie: hWildDie, name: HGAME_NAME[q] || 'a ' + q })); };   // (which of the game it is goes by the land: 68-wildlife.js)
  if (hConqCalm(R)) { if (day && r < .5 && b !== 'ash') prey(r < .25 ? 'hare' : 'doe', 1); return; }   // (a region you have taken: the dark has pulled back from it, and the game comes back. 53-conquest.js)
  if (day && r >= .64 && Math.random() >= hTraitK('day')) return;   // (QUIET DAYS: what would hurt you turns up less by day. 90-flow.js)
  if (day) {
    let n = 0;
    if (r < .64) { if (!few(1)) return; if (r < .3 && b !== 'ash') { prey('stag', 1); prey('doe', 1 + (r < .15 ? 1 : 0)); } else if (r < .52) prey('hare', 1 + (r < .4 ? 1 : 0)); else prey('fox', 1); }
    else if (r < .74 && R.ring && (b === 'fen' || b === 'wood' || b === 'moor')) { n = few(2); if (n) hWildBand('boar', n, x, y, 1, { post: [x, y, 0] }, L); }
    else if (r < .79 && R.ring && (b === 'crag' || b === 'wood' || cold)) { if (few(1)) hWildBand(cold ? 'pbear' : 'bear', 1, x, y, 1, { post: [x, y, 0], noRun: 1 }, L); }   // (in the snowy north, the white bear: 66-lands.js)
    else if (r < .9 && R.ring) { const m = HC.sites.find(s => s.reg === R.id && s.kind === 'camp'); n = few(2 + R.ring); if (m && !hLandOf(m).c && n) hOutlaws(x, y, n, R.ring, L); }
    else if (R.home && b !== 'ash') prey(r < .8 ? 'hare' : r < .9 ? 'doe' : 'fox', 1);   // (round the hearth, where nothing hunts, there is more of the game)
  } else if (r < .3 && few(1)) prey(r < .2 ? 'hare' : 'fox', 1);   // (at night only small game here: the dark's own come by the road, a band for so far walked, heard first. 71-danger.js hNightTick)
}
// a band of the dead, that comes for whoever carries a light (the night roads: 71-danger.js)
function hHuskBand(n, x, y, ring, L) {
  const q = hSquad({ team: 2, brain: hMobMind, ax: x, ay: y, dir: 0, form: 'loose', see: 230, pace: .6, wb: { wake: 150, seek: 1 } });
  for (let i = 0; i < n; i++) { const u = hHusk(x + i * 12, y + (i & 1) * 9, ring + 1, false); hJoin(q, u); if (L) L.push(u); } q.cx = x; q.cy = y; return q;
}
// outlaws on the road, out of a camp nobody has dealt with
function hOutlaws(x, y, n, ring, list) {
  const a = atan2(y - 184, x - hMid()), q = hSquad({ team: 9, brain: hWarband, ax: x, ay: y, dir: a + PI, col: HRCOL[3][0], home: [x + cos(a) * 520, y + sin(a) * 520], onHome: hScatter, wb: { trait: 'wary', st: 'idle', post: [x, y, a + PI], leash: 320, see: 210 } });
  for (let i = 0; i < n; i++) { const cls = i % 3 === 2 ? 'archer' : i % 2 ? 'spear' : hClub('brute'), u = hRaider(cls, x + ((i * 37) % 40) - 20, y + ((i * 53) % 24) - 12, 9, 3, 1 + ring, clamp(ring - 1, 0, 2), { pk: cls, onDie: hWildDie, drop: ['iron', 1, .5], name: 'an outlaw' }); hJoin(q, u); list.push(u); }
  q.cx = x; q.cy = y;
}

// ---------------- a tick of all this ----------------
function hSitesTick() {
  const c = HU.cmd; if (!c || !HC.k) return; hAmbTick(); hCastlesTick(); if (HU.t % 30) return;
  const pts = [[c.x, c.y]]; for (const q of HARMY.q) if (q.n && q.ord !== 'follow') pts.push([q.cx, q.cy]); hCoPts(pts);   /* (and round a friend's warden: 98-together.js) */
  for (const s of HC.sites) {
    let d = 1e9; for (const p of pts) d = min(d, hypot(p[0] - s.x, p[1] - s.y)); const V = HSITE.live[s.id];
    if (!V) { if (d < 760) hSiteSpawn(s); continue; }
    let n = V.res ? V.res.length : 0; for (const u of V.units) if (!u.dead && !u.gone && !u.prey && !u.desert && !(u.sq && u.sq.broke)) n++;   // (the runners of a broken pack keep nothing: 3.1)   // (nor those who ran from a broken gate: 4.7, 86-siege-tools.js)
    if (V.n0 && !n && !hLandOf(s).c) hSiteCleared(s, V);   // (however far off you are by now: you may have fallen there, and your soldiers seen it through. Put away first, it stood empty for good, and never was quiet)
    if (d > 1150) { if (d > 2300 || !hSiteBusy(V)) hSiteDespawn(s); continue; } if (!V.n0) continue;   // (never while one of its own is hurt or chased, unless you are far off, as after fast travel: 71-danger.js)
    if (!V.told && n && hypot(c.x - s.x, c.y - s.y) < s.r + 170) { V.told = 1; const w = hSiteTell(s, n); if (w) hSay(w + hApproachOdds(s), '#b9bdd0'); }   // (1.5: and how it would go: 66-odds.js)
  }
}

// ---------------- how the places look ----------------
// one picture each, like everything else here. The kind is lv % 20; lv / 20 picks whose colours (HRCOL) a tent or a banner wears
HDRAW.place = function (K, lv, o) {
  const { rc, px, ri, R } = K, t = lv % 20, C = HRCOL[min(3, (lv / 20) | 0)], Wd = HPAL.wood, S = HPAL.stone, L = HPAL.leaf, D = HPAL.dirt, DK = '#0e0b14', BN = ['#8d8778', '#c9c3b0', '#e8e3d2'];
  if (t === 0) {   // a cave under a shoulder of rock
    K.begin(48, 31); hRock(K, 0, 30, 48, 30); rc(16, 15, 15, 16, DK); rc(18, 13, 11, 2, DK); rc(20, 12, 7, 1, DK); K.atop(() => { K.li(15, 13, 1, 17, .1); for (let k = 0; k < 7; k++) px(ri(3, 44), ri(3, 10), L[1 + ri(0, 1)]); }); rc(32, 29, 5, 1, BN[1]); px(34, 28, BN[2]); px(12, 30, BN[0]); K.tuft(1, 30); K.tuft(43, 30); return;
  }
  if (t === 1) {   // a den dug under a bank: earth thrown out in front, a root across the mouth
    K.begin(38, 21); hBlob(K, 19, 16, 17, ['', D[1], D[2], D[3], D[4]], 3.4); K.atop(() => { for (let x = 3; x < 35; x += 1 + (R() < .5 ? 1 : 0)) { const y = 8 + round((x - 19) * (x - 19) / 40); px(x, y, L[2 + ri(0, 2)]); if (R() < .5) px(x, y + 1, L[1]); } });
    rc(13, 12, 11, 9, DK); rc(15, 10, 7, 2, DK); K.line(11, 11, 25, 13, Wd[2]); px(12, 12, Wd[4]); rc(5, 19, 6, 2, D[3]); rc(26, 19, 7, 2, D[2]); rc(27, 18, 3, 1, BN[1]); px(8, 18, BN[2]); return;
  }
  if (t === 2) {   // a wallow: churned mud, and water standing in it
    K.begin(44, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 44; x++) { const d = ((x - 21.5) / 21) ** 2 + ((y - 7.5) / 7.5) ** 2 + (hh(x, y, 5) - .5) * .18; if (d < 1) px(x, y, d < .28 ? '#3d5a66' : d < .4 ? '#2c4450' : d < .75 ? D[1] : D[2]); }
    K.atop(() => { for (let k = 0; k < 14; k++) px(ri(4, 39), ri(2, 13), D[R() < .5 ? 0 : 3]); px(18, 6, '#8fb4c4'); px(24, 8, '#8fb4c4'); }); return;
  }
  if (t === 3) {   // a barrow: a long green mound, and a door of standing stones with something lit behind it
    K.begin(60, 31); hBlob(K, 30, 27, 28, ['', L[0], L[1], L[2], L[3]], 2.7); K.atop(() => { for (let k = 0; k < 44; k++) px(ri(4, 55), ri(12, 29), L[R() < .5 ? 1 : 3]); });
    K.stone(21, 14, 5, 17, S, true); K.stone(34, 14, 5, 17, S, true); K.stone(19, 11, 22, 4, S, true); rc(26, 15, 8, 16, DK); K.atop(() => { K.li(21, 14, 1, 17, .1); K.sh(38, 14, 1, 17, .2); }); px(29, 13, '#ff8a3d'); px(31, 13, '#ff8a3d'); px(30, 12, '#ffd35a'); o.glow.push([30, 23, 15, 1]); return;
  }
  if (t === 4) {   // a standing stone, cut with something
    const h = 20 + ri(0, 8); K.begin(11, h); rc(2, 3, 7, h - 3, S[3]); rc(3, 1, 5, 2, S[3]); rc(4, 0, 3, 1, S[4]); rc(2, 3, 2, h - 3, S[5]); rc(3, 1, 1, 2, S[5]); rc(7, 3, 2, h - 3, S[1]);
    K.atop(() => { for (let k = 0; k < 6; k++) px(ri(3, 7), ri(3, h - 3), S[2]); if (R() < .6) { const y = ri(6, h - 9); px(5, y, '#ff8a3d'); px(4, y + 1, '#ff8a3d'); px(6, y + 1, '#ff8a3d'); px(5, y + 2, '#ff8a3d'); } }); K.tuft(0, h - 1); return;
  }
  if (t === 5) {   // a length of old wall, the top of it gone
    const w = 30 + ri(0, 8); K.begin(w, 24); K.stone(0, 4, w, 20, S, true); let top = ri(0, 6); for (let x = 0; x < w; x++) { if (x % 3 === 0) top = clamp(top + ri(-3, 3), 0, 12); K.g.clearRect(x, 0, 1, 4 + top); } K.lit(0, 4, w, 20); K.atop(() => K.ivy(ri(0, w - 10), 8, 9, 14)); K.tuft(1, 23); return;
  }
  if (t === 6) {   // a doorway that outlasted its house
    K.begin(30, 36); K.stone(1, 10, 7, 26, S, true); K.stone(22, 10, 7, 26, S, true); for (let x = 1; x < 29; x++) { const u = (x - 14.5) / 14, y = round(10 - sqrt(max(0, 1 - u * u)) * 9); rc(x, y, 1, 4, S[x < 12 ? 4 : x < 20 ? 3 : 2]); px(x, y, S[5]); }
    rc(13, 0, 4, 3, S[4]); K.g.clearRect(22, 10, 7, ri(2, 8)); K.atop(() => { K.li(1, 10, 1, 26, .1); K.sh(27, 10, 2, 26, .2); K.ivy(0, 12, 8, 16); }); return;
  }
  if (t === 7) {   // the stub of a round tower
    K.begin(30, 46); K.stone(3, 8, 24, 38, S, true); K.atop(() => { K.li(3, 8, 5, 38, .1); K.sh(21, 8, 6, 38, .22); K.sh(25, 8, 2, 38, .2); }); let top = 0; for (let x = 3; x < 27; x++) { if (x % 2) top = clamp(top + ri(-3, 3) + (x > 16 ? 1 : 0), 0, 16); K.g.clearRect(x, 0, 1, 8 + top); }
    rc(11, 31, 8, 15, DK); rc(12, 29, 6, 2, DK); rc(13, 18, 2, 6, DK); K.atop(() => K.ivy(3, 14, 8, 20)); hRock(K, 0, 45, 9, 5); hRock(K, 22, 45, 8, 4); return;
  }
  if (t === 8) {   // a fire ring: stones, and what is burning in them
    K.begin(18, 11); rc(3, 6, 12, 4, HPAL.ash[1]); for (const [x, y] of [[1, 6], [3, 4], [6, 3], [10, 3], [13, 4], [15, 6], [14, 8], [10, 9], [6, 9], [2, 8]]) { rc(x, y, 3, 2, S[3]); px(x, y, S[5]); px(x + 2, y + 1, S[1]); }
    K.line(5, 8, 12, 5, Wd[1]); K.line(5, 5, 12, 8, Wd[2]); px(8, 6, '#ff8a3d'); px(9, 7, '#ffd35a'); px(7, 7, '#c2491d'); return;
  }
  if (t === 9) {   // an adit driven into the rock, timbered
    K.begin(50, 35); hRock(K, 0, 34, 50, 34); rc(18, 17, 14, 18, DK); K.post(15, 34, 19, Wd, 3); K.post(32, 34, 19, Wd, 3); rc(13, 14, 24, 3, Wd[3]); rc(13, 14, 24, 1, Wd[5]); rc(13, 16, 24, 1, Wd[1]); K.line(20, 34, 23, 26, HPAL.iron[3]); K.line(29, 34, 26, 26, HPAL.iron[3]); K.lantern(10, 18);
    K.atop(() => { for (let k = 0; k < 8; k++) { const x = ri(3, 46), y = ri(6, 30); if (x > 12 && x < 37 && y > 12) continue; px(x, y, '#8fb4d8'); } }); K.tuft(2, 34); K.tuft(44, 34); return;
  }
  if (t === 10) {   // a spring, kept in a ring of stone
    K.begin(26, 17); for (let y = 4; y < 17; y++) for (let x = 0; x < 26; x++) { const d = ((x - 12.5) / 12.5) ** 2 + ((y - 10) / 6.5) ** 2; if (d < 1) px(x, y, d > .6 ? S[y < 9 ? 4 : 2] : d > .5 ? S[1] : y < 9 ? '#2c5a78' : '#3d7a9a'); }
    K.atop(() => { px(9, 9, '#bfe6ff'); px(10, 9, '#8fc8ee'); px(14, 11, '#8fc8ee'); px(15, 12, '#bfe6ff'); px(12, 13, '#5a9cc0'); for (let k = 0; k < 4; k++) px(ri(1, 24), ri(6, 14), L[2]); }); rc(11, 0, 4, 6, S[3]); rc(11, 0, 1, 6, S[5]); rc(12, 0, 2, 1, S[5]); px(13, 3, '#8fd8ff'); o.glow.push([13, 10, 13, 'lamp']); return;
  }
  if (t === 11) {   // a run of palisade: sharpened trunks, bound with a rail
    K.begin(32, 27); for (let i = 0; i < 8; i++) { const x = i * 4, y = (i * 5 + ri(0, 2)) % 3; rc(x, y + 2, 4, 25 - y, Wd[2]); rc(x, y + 2, 1, 25 - y, Wd[4]); rc(x + 3, y + 2, 1, 25 - y, Wd[0]); rc(x + 1, y, 2, 2, Wd[3]); px(x + 1, y, Wd[5]); }
    rc(0, 12, 32, 2, Wd[1]); rc(0, 12, 32, 1, Wd[3]); for (let i = 0; i < 8; i += 2) px(i * 4 + 2, 13, HPAL.iron[4]); return;
  }
  if (t === 12) { K.begin(26, 15); K.crate(1, 14, 8); K.crate(9, 14, 6); K.crate(3, 6, 5); K.barrel(16, 14); K.sack(21, 14); px(12, 10, '#ffd35a'); px(5, 9, HPAL.iron[5]); return; }   // what somebody put by
  if (t === 13) {   // a watch platform on four legs, roofed in somebody's colours
    K.begin(22, 42); K.post(2, 41, 30, Wd, 2); K.post(18, 41, 30, Wd, 2); K.line(3, 40, 18, 16, Wd[1]); K.line(18, 40, 3, 16, Wd[1]); rc(0, 12, 22, 3, Wd[3]); rc(0, 12, 22, 1, Wd[5]); rc(0, 14, 22, 1, Wd[1]); K.post(1, 12, 9, Wd, 1); K.post(20, 12, 9, Wd, 1); rc(0, 6, 22, 1, Wd[2]);
    K.awning(0, 0, 22, 4, C[1], C[0]); for (let y = 16; y < 41; y += 4) rc(9, y, 4, 1, Wd[4]); rc(8, 15, 1, 26, Wd[2]); rc(13, 15, 1, 26, Wd[2]); return;
  }
  if (t === 14) {   // a tent of hides in somebody's colours
    K.begin(32, 24); for (let y = 2; y < 24; y++) { const hw = round((y - 2) * 15 / 21); for (let x = -hw; x <= hw; x++) px(16 + x, y, x < -hw * .3 ? C[0] : x > hw * .45 ? '#2a2230' : C[1]); } for (let y = 10; y < 24; y++) { const hw = round((y - 10) * 4 / 13); rc(16 - hw, y, hw * 2 + 1, 1, DK); }
    rc(16, 0, 1, 3, Wd[4]); K.atop(() => { for (let y = 6; y < 24; y += 5) rc(0, y, 32, 1, 'rgba(10,7,20,.2)'); K.li(4, 2, 8, 22, .06); }); K.line(8, 12, 1, 22, HPAL.cloth[1]); K.line(24, 12, 30, 22, HPAL.cloth[1]); return;
  }
  if (t === 15) {   // the way in: two trunks, a beam, and whose place this is hung from it
    K.begin(56, 42); K.post(1, 41, 38, Wd, 4); K.post(51, 41, 38, Wd, 4); rc(0, 5, 56, 3, Wd[2]); rc(0, 5, 56, 1, Wd[4]); rc(0, 7, 56, 1, Wd[0]); rc(2, 1, 2, 3, Wd[3]); rc(52, 1, 2, 3, Wd[3]);
    rc(22, 8, 12, 14, C[1]); rc(23, 8, 10, 13, C[0]); rc(27, 11, 2, 6, C[1]); rc(25, 13, 6, 2, C[1]); K.g.clearRect(27, 20, 2, 2); K.lantern(6, 12); K.lantern(47, 12); return;
  }
  K.begin(7, 27); rc(1, 4, 5, 23, Wd[2]); rc(1, 4, 1, 23, Wd[4]); rc(5, 4, 1, 23, Wd[0]); rc(2, 2, 3, 2, Wd[3]); rc(3, 0, 1, 2, Wd[4]); rc(1, 12, 5, 1, Wd[1]); px(3, 12, HPAL.iron[4]);   // one trunk of a palisade seen end on
};
// the looks of the dark's own: a husk (ash, with two coals for eyes) and the wight that some barrows keep
function hSiteLooks() {
  HSSK = SK.length;
  SK[HSSK] = folk(['..aaa..', '.aAAAa.', 'aaAAAaa', '.aeaea.', '.aaaaa.', '..aka..'], { a: '#544e5c', A: '#6f6878', e: '#ff8a3d', k: '#1b1820' }, -3, -6, { C: '#3d3844', c: '#544e5c', d: '#2a2630', e: '#1b1820', b: '#1b1820' }, LIMBS('#2a2630', '#1b1820', '#141018', '#544e5c', '#3d3844', '#6f6878', '#544e5c'), null);
  SK[HSSK + 1] = folk(['y.yyy.y', 'yyyyyyy', 'aaAAAaa', '.aeaea.', '.aaaaa.', '..aka..'], { a: '#3d3844', A: '#544e5c', e: '#ffd35a', k: '#0e0b14', y: '#b8860b' }, -3, -6, { C: '#2a2630', c: '#3d3844', d: '#1b1820', e: '#b8860b', b: '#0e0b14' }, LIMBS('#1b1820', '#141018', '#0e0b14', '#3d3844', '#2a2630', '#544e5c', '#3d3844'), ['#5c2c24', '#2a1418']);
}
