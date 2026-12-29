// ============================================================
//  THE HEARTH: what the town is, and the strongholds it has taken.
//  Five steps (HTIER), each a thing the whole town has to be, not one building or one fire:
//    I    CAMP          a fire on the road, and somebody who stays by it
//    II   HAMLET        a campfire, two homes, six people
//    III  VILLAGE       a great fire and a great hall, twelve people, a tavern or a market, a palisade across the road
//    IV   WALLED TOWN   a high beacon, a stone keep, stone walls, twenty people, and a stronghold of the country taken
//    V    CITADEL       a crown of embers, a castle keep behind a gatehouse, thirty people, and a castle taken (a castle or a
//                         fortress, whoever held it)
//  What the town is now (hTierNow) is read from the town as it stands; what it has been (HS.tier) is what has been told
//  and paid: renown and goods once, and a boon that is kept for good. hTierLv is the higher of the two. The council
//  learns what is in a column of the upgrade trees (46-trees.js) once the town is that far along: the first column at a
//  hamlet, the fourth at a citadel. The town shows it: a standard by the hearth that grows with it, banners on the far
//  side's lamps from a village and bunting from a walled town (25-village.js), and a seal on the bar across the top.
//  A stronghold taken (an outlaws' camp cleared, behind whatever walls; a warden's hall taken by its fire) is a
//  trophy, kept as HS.troph[its site's id] = its rank (1 a stockade to 4 a fortress): renown by how hard it was, what
//  the two highest steps need, and what some of the upgrades want.
//  (Not to be mixed up with hTier in 7-raids.js: how strong a warden's raiders are.)
// ============================================================
const HTIER = [
  { n: 'NO TOWN', d: 'a ring of cold stones by the road', need: [] },
  { n: 'CAMP', d: 'a fire on the road, and somebody who stays by it', need: [['fire', 1]] },
  { n: 'HAMLET', d: 'a few roofs round a fire, and people under them', need: [['fire', 2], ['homes', 2], ['souls', 6]], rn: 15, g: { wood: 40, stone: 25, food: 20 }, boon: 'wanderers come a fifth more often', bs: 'wanderers come a fifth more often' },
  { n: 'VILLAGE', d: 'a great hall, somewhere to drink or to trade, and a palisade across the road', need: [['fire', 3], ['keep', 2], ['souls', 12], ['inn', 1], ['walls', 1]], rn: 30, g: { planks: 25, iron: 20 }, boon: 'the stores hold a tenth more, and the council learns a fifth faster', bs: 'stores +10%, learning +20%' },
  { n: 'WALLED TOWN', d: 'stone walls round a stone keep, and a stronghold of the country taken', need: [['fire', 5], ['keep', 3], ['walls', 2], ['souls', 20], ['won', 1]], rn: 50, g: { blocks: 30, steel: 8, ember: 12 }, boon: 'room for four more under arms, and raids come a fifth less often', bs: 'army room +4, raids a fifth rarer' },
  { n: 'CITADEL', d: 'a castle keep behind a gatehouse, and a castle of the country taken', need: [['fire', 7], ['keep', 4], ['walls', 3], ['souls', 30], ['won', 3]], rn: 100, g: { relics: 3, crystal: 3, steel: 20 }, boon: "a quarter more renown from every deed and stronghold, and the town's bows strike a quarter harder", bs: 'renown +25%, the town\'s bows +25%' }
];
const HTIER_COL = ['', 'first', 'second', 'third', 'fourth'];
// what is carried home from a stronghold taken, by its rank (41-castles.js: HCT_RANK). n3/n4 end in the hold's name
const HTROPHY = [null, { n: "AN OUTLAW'S STANDARD", k: 'stockade', rn: 10 }, { n: "A CHIEF'S WAR-AXE", k: 'fort', rn: 20 }, { n: 'THE KEYS OF ', k: 'castle', rn: 45 }, { n: 'THE IRON CROWN OF ', k: 'fortress', rn: 70 }];
const HTIER_RT = { quiet: 0, own: 0, ic: {}, tic: {}, sp: {} };

// ---------------- what the town is ----------------
const hTierHomes = () => { let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'house' && L.lv > 0) n++; } return n; };
const hTierKeep = () => { const L = HS.lots[HKEEP]; return L && L.k === 'keep' ? L.lv : 0; };
const hTrophyTop = () => { let t = 0; for (const k in HS.troph) t = max(t, HS.troph[k] | 0); return t; };
// one of a step's needs, met or not: [kind, how much]
function hTierOk(q) {
  const S = HS, n = q[1];
  switch (q[0]) {
    case 'fire': return S.fire >= n;
    case 'homes': return hTierHomes() >= n;
    case 'souls': return hSouls(S) >= n;
    case 'keep': return hTierKeep() >= n;
    case 'inn': return hHas('tavern') || hHas('market');
    case 'walls': return hWallUp(n) >= 1;   // (5.8: a gate standing, not one broken or never built: 93-goals.js)
    case 'won': return hTrophyTop() >= n;
  }
  return false;
}
// the same need, as the page and the tips say it: s what it is, have / of where it is counted, ic its picture, go where it is done
function hTierNeedOf(q) {
  const S = HS, n = q[1], ok = hTierOk(q), home = key => () => { if (hPlaceHome()) { closeUI(); TOWN.sel = key; sfx('ui'); } else { sfx('deny'); hSay('That is done at home: go back to the fire first.', HUI.dim); } };
  switch (q[0]) {
    case 'fire': return { ok, s: hFireStep(n).toLowerCase(), have: S.fire, of: n, ic: HUI_IC.fire, go: home('0p'), where: 'the hearth' };
    case 'homes': return { ok, s: n + ' homes', have: hTierHomes(), of: n, ic: HUI_IC.bed, go: () => hLedger('build'), where: 'BUILD' };
    case 'souls': return { ok, s: n + ' people', have: hSouls(S), of: n, ic: HICON.folk, go: () => hLedger('town', 'people'), where: 'the people of the town' };
    case 'keep': return { ok, s: hTierKeepWord(n), have: hTierKeep(), of: n, ic: HUI_IC.up, go: S.lots[HKEEP] ? home(HKEEP) : () => hLedger('build'), where: S.lots[HKEEP] ? 'the ' + hNm('keep', hTierKeep()).toLowerCase() + "'s card (at home)" : 'BUILD' };
    case 'inn': return { ok, s: hNmA(hNm('tavern')).toLowerCase() + ' or ' + hNm('market').toLowerCase(), have: ok ? 1 : 0, of: 1, ic: HUI_IC.hammer, go: () => hLedger('build'), where: 'BUILD' };
    case 'walls': return { ok, s: hWallWord(n), have: min(1, hWallUp(n)), of: 1, ic: HUI_IC.shield, go: home('gw'), where: 'the road, at either lamp (at home)' };
    case 'won': return { ok, s: n >= 3 ? 'a castle taken' : 'a stronghold taken', have: ok ? 1 : 0, of: 1, ic: HUI_IC.crown, go: () => { closeUI(); hTableToggle(); }, where: 'the war table' };
  }
  return { ok, s: '?', ic: HUI_IC.star };
}
const hTierDone = t => HTIER[t] ? HTIER[t].need.filter(hTierOk).length : 0;
// the highest step the town is, as it stands now (each on top of the one before it)
function hTierNow() { if (!HS) return 0; let t = 0; while (t + 1 < HTIER.length && HTIER[t + 1].need.every(hTierOk)) t++; return t; }
const hTierLv = () => HS ? max(HS.tier | 0, hTierNow()) : 0;
// a boon of a step the town has been told it is (cheap: asked for in what is counted every moment)
const hTierHas = t => !!HS && (HS.tier | 0) >= t;
const hRenownK = () => hTierHas(5) ? 1.25 : 1;
const hTownBowK = () => hTierHas(5) ? 1.25 : 1;   // (the towers', the keep's and the gatehouse's bows: 7-raids.js)

// ---------------- written down and read back (1-hearth.js) ----------------
function hTierBlank() { HTIER_RT.quiet = HTIER_RT.own = 0; return { tier: 0, troph: {} }; }
function hTierLoad(S, d) {
  S.tier = clamp(d.tier | 0, 0, HTIER.length - 1);
  if (d.troph && typeof d.troph === 'object') for (const k in d.troph) { const v = d.troph[k] | 0; if (/^\d+$/.test(k) && v >= 1 && v <= 4) S.troph[k] = v; }
  HTIER_RT.quiet = d.tier === undefined ? 1 : 0; HTIER_RT.own = 1;   // (a town from before there were tiers: counted quietly, on its first moments)
}
function hTierSave() { return { tier: HS.tier | 0, troph: HS.troph }; }

// ---------------- told, once, as the town becomes each ----------------
// (21-economy.js: hEconTick, a few times a second)
function hTierTick() {
  const S = HS; if (!S) return; const quiet = HTIER_RT.quiet;
  if (quiet) { HTIER_RT.quiet = 0; hTrophyCount(); S.tier = max(S.tier | 0, hTierNow()); return; }   // (nothing said or paid for what it already was)
  if (HTIER_RT.own) { HTIER_RT.own = 0; for (const s of HC.sites) { const L = S.land[s.id], K = L && L.own && s.kind === 'camp' && hCastleOf(s); if (K) hTrophy(s, HCT_RANK[K.tier]); } }   // (a town just opened: a stronghold of outlaws that a party took for it before that counted is counted now)
  if (hTierNow() <= (S.tier | 0)) return;
  const t = (S.tier | 0) + 1, T = HTIER[t]; S.tier = t; hLandDeepen(); hDirty();   // (hLandDeepen: 47-land.js)
  if (t === 1) { hLog('A camp by the road: a fire, and somebody who stays by it.', '#ffd35a'); return; }
  const rn = round(T.rn * hRenownK()), goods = hGoods(T.g); S.renown += rn; for (const r in T.g) hOvnNote(r, hAdd(r, T.g[r]), T.n.toLowerCase());   // (8.9: the night's count has it by the tier's name: 87-morning.js)
  // (6.1: one event, one message: the banner, with what the town is given written under it in gold where a deed's line goes)
  G.banner = { keep: 1, text: 'HEARTHHOLD IS A ' + T.n, sub: T.boon + '. the council can learn what ' + hNmA(T.n.toLowerCase()) + ' can now', deed: '+' + rn + ' renown' + (goods ? ', ' + goods : ''), t: 0 };
  sfx('shrine', 0); sfx('horn', 0);
  hLog('Hearthhold is a ' + T.n.toLowerCase() + ' now: ' + T.d + '. +' + rn + ' renown' + (goods ? '; ' + goods + ' to the store' : '') + '.', '#ffd35a');
  hNews('Hearthhold is spoken of as a ' + T.n.toLowerCase() + ' now.', '#ffd35a');
  const m = hTierStdX(); hFx('ring', m, HPLAN.fire - 26, { life: 34, r: 30, col: '#ffd35a' }); hFx('burst', m, HPLAN.fire - 30, { life: 24 });
  hTierSurge();   // (the hearthfire leaps, and the town makes a feast of it: 53-conquest.js)
}
// the next step, as a goal for the quest line (1-hearth.js: hGoal), or null when the town is all it can be
function hTierGoal() {
  const t = hTierLv() + 1, T = HTIER[t]; if (!T) return null; const q = T.need.find(q => !hTierOk(q)); if (!q) return null; const N = hTierNeedOf(q);
  return { t: 'BECOME A ' + T.n, s: 'it still wants ' + N.s + (N.of ? ' (' + min(N.have, N.of) + ' of ' + N.of + ')' : '') + '. all of it: QUESTS, TOWN', n: hTierDone(t), of: T.need.length };
}

// ---------------- trophies ----------------
// a stronghold has fallen to you (17-sites.js: an outlaws' camp cleared; 18-wartable.js: by a party; 53-conquest.js: your
// banner raised over an empty one; 7-raids.js: a warden's hall taken by its fire). Once for each
function hTrophy(s, rank) {
  const S = HS; if (!S || !s || !(rank >= 1) || S.troph[s.id]) return; rank = min(4, rank | 0); S.troph[s.id] = rank; hDirty();
  const T = HTROPHY[rank], nm = hTrophyName(s, rank), rn = round(T.rn * hRenownK()); S.renown += rn;
  hToast('A TROPHY: ' + nm, 'carried home from ' + hSiteName(s) + '.  +' + rn + ' renown', HUI.gold, hTrophyIc(rank), { keep: 1, first: 1 }); sfx('quest', 0);   // (4.8: kept for its turn, straight after the banner and the card: 68-messages.js)
  hLog('A trophy: ' + nm.toLowerCase() + ', from ' + hSiteName(s) + '. +' + rn + ' renown.', '#ffd35a');
}
function hTrophyName(s, rank) { const T = HTROPHY[rank]; if (rank < 3) return T.n; const rv = s.kind === 'hold' ? hRivalOf(s) : null; return T.n + (rv ? rv.hold : hSiteName(s)).toUpperCase(); }
// a town from before there were trophies: what it has already taken is counted, quietly
function hTrophyCount() {
  if (!HC || !HC.sites) return;
  for (const s of HC.sites) {
    if (HS.troph[s.id]) continue; const K = hCastleOf(s); if (!K) continue; const L = HS.land[s.id];
    if (s.kind === 'camp' && L && (L.c > 0 || L.own)) HS.troph[s.id] = HCT_RANK[K.tier];
    else if (s.kind === 'hold') { const rv = hRivalOf(s); if (rv && rv.out) HS.troph[s.id] = HCT_RANK[K.tier]; }
  }
}
// every stronghold of the country, the hardest last: [site, rank, taken]
function hTrophyAll() {
  const out = []; if (!HC || !HC.sites) return out;
  for (const s of HC.sites) { const K = hCastleOf(s); if (K && (s.kind === 'camp' || s.kind === 'hold')) out.push([s, HCT_RANK[K.tier], HS.troph[s.id] | 0]); }
  return out.sort((a, b) => a[1] - b[1] || a[0].id - b[0].id);
}

// ---------------- pictures ----------------
// what is pressed into the wax for each step (a silhouette: the seal colours it)
const HTIER_ART = [null,
  ['...a....', '..aaa...', '..aaa...', '.aa.aa..', 'aaa.aaa.'],
  ['...a....', '..aaa...', '.aaaaa..', '.aaaaa..', '.aa.aa..'],
  ['.a......', 'aaa..a..', 'aaa.aaa.', 'aaaaaaaa', 'a.aaa.aa'],
  ['a.a.a.a.', 'aaaaaaa.', 'aaaaaaa.', 'aa...aa.', 'aa...aa.'],
  ['...a....', 'a.aaa.a.', 'aaaaaaa.', 'aaa.aaa.', 'aa...aa.']];
const hTierIc = t => HTIER_RT.ic[t] || (HTIER_RT.ic[t] = spr(HTIER_ART[clamp(t | 0, 1, 5)], { a: '#ffffff' }));
const HTROPHY_ART = [null,
  ['a.......', 'aaaa....', 'aaaaa...', 'aaaa....', 'a.......', 'a.......'],
  ['aaa.....', 'aaaa....', 'aaa.a...', '.....a..', '......a.', '.......a'],
  ['.aa.....', 'a..a....', '.aa.....', '..a.....', '..aa....', '..a.....', '..aa....'],
  ['a..a..a.', 'aa.a.aa.', 'aaaaaaa.', 'aaaaaaa.']];
const hTrophyIc = r => HTIER_RT.tic[r] || (HTIER_RT.tic[r] = spr(HTROPHY_ART[clamp(r | 0, 1, 4)], { a: '#ffd35a' }));

// the seal on the bar across the top, after the fire's name (8-panels.js: hTopBar): what the town is, and the way to it
function hTierHud(c, x, y) {
  const t = hTierLv(), T = HTIER[t], N = HTIER[t + 1], over = inR(x - 9, y - 9, 18, 19);
  hSeal(c, x, y, 7, hTierIc(max(1, t)), t ? HUI.wax : HUI.ir[4]);
  if (over) { c.fillStyle = 'rgba(255,211,90,.16)'; c.fillRect(x - 8, y + 8, 16, 1); }
  if (over) TOWN.tip = [[t ? 'HEARTHHOLD: A ' + T.n + '  (' + hTownLad(t) + ')' : 'NOT YET A TOWN', HUI.gold, hTierIc(max(1, t))], [T.d, HUI.paper],
    N ? ['next, a ' + N.n.toLowerCase() + ': ' + hTierDone(t + 1) + ' of ' + N.need.length + ' things done', HUI.dim] : ['the town is all it can be', HUI.good], [(mobileDevice ? 'touch' : 'click') + ': the tiers, in QUESTS', HUI.mute]];
  hit(x - 9, y - 9, 18, 19, () => hLedger('quests', 'tiers'), false, 'btn:tiers');
}

// ---------------- the standard by the hearth ----------------
// a pole of its own for each step, and what flies from it (drawn live, so it moves): a rag on a stake at a camp, a
// pennant at a hamlet, a banner on a crossbar at a village, a swallow-tailed banner on an iron-shod pole over a stone
// foot at a walled town, and at a citadel a great gonfalon under a crown, braziers burning on its plinth
const HTIER_STD = [null, { h: 24, cl: 'rag', at: [3, 3] }, { h: 32, cl: 'pen', at: [3, 3] }, { h: 38, cl: 'hang', at: [-3, 5], w: 8, l: 12 },
  { h: 46, cl: 'swal', at: [3, 5] }, { h: 54, cl: 'gon', at: [-4, 6], w: 11, l: 17 }];
function hTierStdSp(t) {
  return HTIER_RT.sp[t] || (HTIER_RT.sp[t] = (() => {
    const D = HTIER_STD[t], H = D.h, W = 26, ax = 12, [cv, g] = mk(W, H), rc = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const Wd = HPAL.wood, I = HPAL.iron, St = HPAL.stone, Au = ['#6b4a1a', '#a8842e', '#ffd35a'];
    const foot = t >= 5 ? H - 6 : t >= 4 ? H - 3 : H;   // (where the pole meets what it stands in)
    // the pole: two wide, lit on its left; a stake leans a little
    if (t === 1) { for (let y = 2; y < H; y++) { const dx = y < 9 ? 1 : 0; rc(ax + dx, y, 1, 1, Wd[3]); rc(ax + 1 + dx, y, 1, 1, Wd[1]); } rc(ax - 1, H - 2, 4, 2, HPAL.dirt[2]); rc(ax + 1, 3, 2, 1, Wd[4]); }
    else {
      const top = t >= 4 ? 5 : 3; rc(ax, top, 1, foot - top, t >= 4 ? Wd[4] : Wd[3]); rc(ax + 1, top, 1, foot - top, Wd[1]);
      if (t === 2) { rc(ax, 1, 2, 2, Wd[4]); rc(ax + 1, 2, 1, 1, Wd[2]); }
      if (t === 3) { rc(ax - 4, 4, 10, 1, Wd[3]); rc(ax - 4, 5, 10, 1, Wd[1]); rc(ax - 1, 0, 4, 3, Au[1]); rc(ax, 0, 1, 1, Au[2]); rc(ax - 1, 2, 4, 1, Au[0]); }
      if (t === 4) { rc(ax, 0, 2, 1, I[4]); rc(ax - 1, 1, 4, 1, I[3]); rc(ax, 2, 2, 3, I[2]); rc(ax, 2, 1, 2, I[5]); for (let y = foot - 5; y < foot; y += 2) rc(ax, y, 2, 1, I[3]);   // (a spear's head, and iron bands near its foot)
        rc(ax - 3, H - 3, 8, 3, St[2]); rc(ax - 3, H - 3, 8, 1, St[4]); rc(ax + 4, H - 2, 1, 2, St[0]); }
      if (t === 5) {
        rc(ax - 5, 5, 13, 1, Wd[3]); rc(ax - 5, 6, 13, 1, Wd[1]); rc(ax - 6, 5, 1, 2, Au[1]); rc(ax + 8, 5, 1, 2, Au[1]);
        rc(ax - 2, 3, 6, 2, Au[1]); rc(ax - 2, 4, 6, 1, Au[0]); rc(ax - 2, 1, 1, 2, Au[2]); rc(ax, 0, 2, 3, Au[2]); rc(ax + 3, 1, 1, 2, Au[2]); rc(ax, 0, 1, 1, '#fff1a8');   // (a crown on its top)
        rc(ax - 5, H - 6, 12, 3, St[3]); rc(ax - 5, H - 6, 12, 1, St[5]); rc(ax - 7, H - 3, 16, 3, St[2]); rc(ax - 7, H - 3, 16, 1, St[4]); rc(ax + 8, H - 2, 1, 2, St[0]);
        for (const bx of [ax - 7, ax + 8]) { rc(bx - 1, H - 8, 3, 1, I[4]); rc(bx - 1, H - 7, 3, 1, I[2]); rc(bx, H - 6, 1, 3, I[1]); }   // (two braziers on the plinth's corners)
      }
    }
    return { cv, ax, h: H, w: W, foot };
  })());
}
// what flies from it, this moment. x, y: the top left of its picture
function hTierCloth(c, x, y, t) {
  const D = HTIER_STD[t], ph = TOWN.t * .12, [dk, lt, dv] = HFLAG_TOWN, Au = '#ffd35a', px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), w, h); };
  const ax = x + 12, fx = ax + D.at[0], fy = y + D.at[1];
  if (D.cl === 'rag' || D.cl === 'pen' || D.cl === 'swal') {
    // a cloth flying out from the pole: column by column, each a little further along the wave
    const L = D.cl === 'rag' ? 5 : D.cl === 'pen' ? 11 : 13, H0 = D.cl === 'rag' ? 3 : D.cl === 'pen' ? 6 : 8, C = D.cl === 'rag' ? ['#6e604b', '#8e7d62'] : [dk, lt];
    for (let i = 0; i < L; i++) {
      const dy = sin(ph - i * .75) * i * .22, k = i / L, hh = D.cl === 'pen' ? max(1, round(H0 * (1 - k))) : H0, top = fy + dy + (D.cl === 'pen' ? (H0 - hh) / 2 : 0) + (D.cl === 'rag' && i > 2 ? 1 : 0);
      if (D.cl === 'swal' && i >= L - 4) { const notch = i - (L - 4) + 1; px(fx + i, top, 1, (hh - notch) >> 1, i % 3 === 2 ? C[0] : C[1]); px(fx + i, top + hh - ((hh - notch) >> 1), 1, (hh - notch) >> 1, i % 3 === 2 ? C[0] : C[1]); continue; }
      px(fx + i, top, 1, hh, i % 3 === 2 ? C[0] : C[1]);
      if (D.cl === 'swal') { px(fx + i, top, 1, 1, Au); px(fx + i, top + hh - 1, 1, 1, Au); }
    }
    if (D.cl !== 'rag') { const i = D.cl === 'pen' ? 2 : 4, dy = sin(ph - i * .75) * i * .22, my = fy + dy + (D.cl === 'pen' ? 2 : 2); px(fx + i, my, 2, 1, dv); px(fx + i, my + 1, 1, 2, dv); if (D.cl === 'swal') { px(fx + i + 1, my - 1, 1, 2, dv); px(fx + i + 2, my + 1, 1, 2, dv); } }
    return;
  }
  // a banner hung from a crossbar: row by row, the lower the further it swings
  const W = D.w, L = D.l;
  for (let j = 0; j < L; j++) {
    const dx = sin(TOWN.t * .07 - j * .3) * (j / L) * 1.6, yy = fy + j; let x0 = fx, w = W;
    if (D.cl === 'hang' && j >= L - 3) { const k = j - (L - 3) + 1; x0 += k; w -= 2 * k; }   // (cut to a point)
    if (D.cl === 'gon' && j >= L - 4) { for (let q = 0; q < 3; q++) { const tw = 3, tx = fx + q * 4; if (j - (L - 4) < 4 - (q === 1 ? 0 : 1)) px(tx + dx, yy, tw, 1, q === 1 ? lt : dk); } continue; }   // (three tails)
    if (w <= 0) continue; px(x0 + dx, yy, w, 1, lt);
    for (let i = 2; i < w; i += 3) px(x0 + dx + i, yy, 1, 1, dk);
    if (D.cl === 'gon') { px(x0 + dx, yy, 1, 1, Au); px(x0 + dx + w - 1, yy, 1, 1, Au); }
  }
  // the device: the town's flame, gold, in the middle of the cloth (with a band of gold over it on the gonfalon)
  { const cx = fx + (W >> 1) - 1, cy = fy + (D.cl === 'gon' ? 5 : 3), sw = j => sin(TOWN.t * .07 - j * .3) * (j / L) * 1.6;
    if (D.cl === 'gon') for (let i = 0; i < W; i++) px(fx + i + sw(1), fy + 1, 1, 1, Au);
    px(cx + sw(cy - fy), cy, 2, 1, dv); px(cx - 1 + sw(cy - fy + 1), cy + 1, 4, 2, dv); px(cx + sw(cy - fy + 3), cy + 3, 2, 1, dv); px(cx + 1 + sw(cy - fy - 1), cy - 1, 1, 1, dv); }
}
// its place among what stands in the town (14-view.js: hTownList): to the right of the hearth, clear of it however big it
// has grown (the wood pile is on its left)
const hTierStdX = () => { const s = hHearthSpr(); return hMid() + max(25, s.w - s.ax + 7); };
function hTierStdList(list, lights, x0, x1) {
  const t = HS.tier | 0; if (!t) return; const x = hTierStdX(), y = HPLAN.fire + 3; if (x < x0 - 30 || x > x1 + 30) return; const sp = hTierStdSp(t);
  list.push([y, 2, () => { ctx.drawImage(sp.cv, x - sp.ax, y - sp.h); hTierCloth(ctx, x - sp.ax, y - sp.h, t); if (t >= 5 && !HS.low) for (const bx of [x - 7, x + 8]) hFlame(ctx, bx + .5, y - 8, 1, .8); }]);
  if (t >= 5 && !HS.low) lights.push([x, y - 8, 34]);
}

// ---------------- the pages: QUESTS, TIERS (35-ledger.js), and a part of NOW ----------------
// the five seals in a row, a rule between them lit as far as the town has come
function hTierTrack(c, x, y, w) {
  const lv = hTierLv(), n = HTIER.length - 1, gap = (w - 30) / (n - 1), xs = i => round(x + 15 + (i - 1) * gap), cy = y + 13;
  c.fillStyle = HUI.ir[0]; c.fillRect(xs(1), cy - 2, xs(n) - xs(1), 4); c.fillStyle = HUI.ir[3]; c.fillRect(xs(1), cy - 1, xs(n) - xs(1), 2);
  const lit = lv >= 1 ? xs(lv) - xs(1) + (lv < n ? round(gap * hTierDone(lv + 1) / HTIER[lv + 1].need.length) : 0) : 0;
  if (lit > 0) { c.fillStyle = HUI.br[3]; c.fillRect(xs(1), cy - 1, lit, 2); c.fillStyle = HUI.gold; c.fillRect(xs(1), cy - 1, lit, 1); }
  for (let i = 1; i <= n; i++) {
    const on = i <= lv, nx = i === lv + 1, X = xs(i), T = HTIER[i], over = inR(X - 12, y, 24, 34);
    if (i === lv) { const k = .5 + .5 * sin(performance.now() / 300); c.globalAlpha = .35 + .4 * k; c.drawImage(hUiCache('seal|12|' + HUI.gold, () => hSealImg(12, HUI.gold)), X - 14, cy - 14); c.globalAlpha = 1; }
    hSeal(c, X, cy, 9, hTierIc(i), on ? HUI.wax : nx ? HUI.br[3] : HUI.ir[4]);
    drawText(c, i + '/' + n, X - (textW(i + '/' + n) >> 1), y - 1 - 7, on ? HUI.gold : HUI.mute);   // (5.8: the town's ladder in plain numbers, the fire's in its names: no two rows of roman numerals)
    const nm = T.n; drawText(c, nm, round(clamp(X - (textW(nm) >> 1), x, x + w - textW(nm) - 2)), cy + 13, on ? HUI.gold : nx ? HUI.text : HUI.mute);
    if (over) TOWN.tip = [[hTownLad(i), on ? HUI.gold : HUI.dim, hTierIc(i)], [T.d, HUI.paper], ...(T.boon ? [['boon: ' + T.boon, on ? HUI.good : HUI.dim]] : []), ...(i >= 2 ? [['opens what ' + hNmA(T.n.toLowerCase()) + ' can learn, in the upgrades', HUI.dim]] : []),
      [on ? 'Hearthhold is this' + (HS.tier >= i ? '' : ' (told in a moment)') : hTierDone(i) + ' of ' + T.need.length + ' things done', on ? HUI.good : HUI.mute]];
  }
}
// a step's needs, one to a row, ticked or locked; each goes to where it is done. Returns the y under them
function hTierNeeds(c, x, y, w, t, rows) {
  const T = HTIER[t]; let ly = y;
  for (const q of T.need.slice(0, rows || 9)) {
    const N = hTierNeedOf(q), over = inR(x, ly - 1, w, 10), cnt = N.of ? min(N.have, N.of) + '/' + N.of : '';
    if (over && !N.ok) { c.fillStyle = 'rgba(255,211,90,.08)'; c.fillRect(x, ly - 1, w, 10); }
    c.drawImage(N.ok ? HUI_IC.tick : HUI_IC.lock, x + 2, ly + 1); c.drawImage(N.ic, x + 10, ly - 1);
    { const rw = w - 26 - (cnt ? textW(cnt) + 4 : 0); if (!hTextWhole(c, N.s, x + 21, ly, rw, N.ok ? HUI.good : HUI.text)) drawText(c, touchFitLabel(N.s, rw), x + 21, ly, N.ok ? HUI.good : HUI.text); }   // (6.3: whole, a little smaller if it must be; where not even that will do, its tip says it)
    if (cnt) drawText(c, cnt, x + w - 2 - textW(cnt), ly, N.ok ? HUI.good : HUI.dim);
    if (over) TOWN.tip = [[N.s.toUpperCase(), N.ok ? HUI.good : HUI.gold, N.ic], [N.ok ? 'done' : 'not yet' + (N.of ? ': ' + min(N.have, N.of) + ' of ' + N.of : ''), N.ok ? HUI.good : HUI.bad], ...(N.ok ? [] : [[(mobileDevice ? 'touch' : 'click') + ': ' + N.where, HUI.dim]])];
    if (!N.ok && N.go) hit(x, ly - 1, w, 10, N.go, false, 'btn:tier need ' + q[0]);
    ly += 10;
  }
  return ly;
}
// what a step brings: renown and goods once, its boon for good, and the column of upgrades it opens
function hTierGifts(c, x, y, w, t) {
  const T = HTIER[t]; let ly = y; if (!T || !T.rn) return ly;
  c.drawImage(HUI_IC.crown, x + 2, ly + 1); let gx = x + 13; const rs = '+' + round(T.rn * hRenownK()); drawText(c, rs, gx, ly, HUI.gold); gx += textW(rs) + 7;
  for (const r in T.g) { const s = '+' + T.g[r], ww = 10 + textW(s) + 5; if (gx + ww > x + w) break; c.drawImage(HICON[r], gx, ly); drawText(c, s, gx + 10, ly, HUI.text); gx += ww; }
  ly += 11; for (const l of wrapText(T.boon, w - 8)) { drawText(c, l, x + 4, ly, HUI.good); ly += 9; }
  for (const l of wrapText('opens what ' + hNmA(T.n.toLowerCase()) + ' can learn, in the upgrades', w - 8)) { drawText(c, l, x + 4, ly, HUI.dim); ly += 9; } return ly + 1;   // (6.3: whole)
}
// QUESTS, TIERS: the five, what the next wants and brings, what has been granted, and the strongholds of the country
function hLedTiers(c, x, y, w, h) {
  const S = HS, lv = hTierLv(), N = HTIER[lv + 1], two = w >= 380, lw = two ? floor(w * .52) : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w, ty = y + h - 44;
  hHead(c, x, y, w, lv ? 'HEARTHHOLD: A ' + HTIER[lv].n : 'NOT YET A TOWN', HUI.gold, 'town ' + lv + '/' + (HTIER.length - 1)); hTierTrack(c, x, y + 18, w);
  let ly = y + 60, ry = ly;
  if (N) {
    hHead(c, x, ly, lw, 'TO BE A ' + N.n, HUI.ember, hTierDone(lv + 1) + ' of ' + N.need.length); ly = hTierNeeds(c, x, ly + 13, lw, lv + 1);
    if (N.rn) { if (!two) ry = ly + 4; hHead(c, rx, ry, rw, 'WHAT IT BRINGS', HUI.gold); ry = hTierGifts(c, rx, ry + 13, rw, lv + 1); if (!two) ly = ry; }
  } else { drawText(c, 'Hearthhold is a citadel: there is no more it can be.', x + 4, ly, HUI.gold); ly += 12; }
  // what it has been granted, a line each (the whole of each is in the tip over its seal, above)
  const kept = HTIER.slice(2, (S.tier | 0) + 1).filter(T => T.bs); ly += 5;
  if (kept.length && ly + 23 <= ty) { hHead(c, x, ly, lw, 'GRANTED', HUI.gold, kept.length + ' of 4'); ly += 13; for (const T of kept) { if (ly + 10 > ty) break; c.drawImage(hTierIc(HTIER.indexOf(T)), x + 2, ly); drawText(c, touchFitLabel(T.bs, lw - 16), x + 13, ly + 1, HUI.good); ly += 10; } }
  hTrophyRow(c, x, max(ly + 4, ty), w);
}
// the strongholds of the country in a row, each a seal over what it is: lit where it has fallen to you
function hTrophyRow(c, x, y, w) {
  const all = hTrophyAll(), got = all.filter(q => q[2]).length; hHead(c, x, y, w, 'TROPHIES', HUI.gold, got + ' of ' + all.length + ' strongholds taken'); if (!all.length) { drawText(c, 'none known yet', x + 4, y + 14, HUI.mute); return; }
  const step = min(66, floor((w - 4) / all.length)); let sx = x + 2;
  for (const [s, rank, won] of all) {
    const over = inR(sx, y + 11, step - 2, 32), cx = sx + (step >> 1) - 1, R = HC.regs[s.reg], kind = HTROPHY[rank].k;
    if (over) { c.fillStyle = 'rgba(255,236,200,.06)'; c.fillRect(sx, y + 11, step - 2, 32); }
    hSeal(c, cx, y + 21, 8, hTrophyIc(rank), won ? HUI.wax : HUI.ir[3]);
    if (textW(kind) <= step - 4) drawText(c, kind, cx - (textW(kind) >> 1), y + 32, won ? HUI.gold : HUI.dim);   // (6.3: whole or not at all. Where many strongholds are known on a narrow screen its seal says its kind, and a touch its name)
    if (over) TOWN.tip = [[won ? hTrophyName(s, won) : hSiteName(s).toUpperCase(), won ? HUI.gold : HUI.dim, hTrophyIc(rank)], [(s.kind === 'hold' ? "a warden's " : "an outlaws' ") + kind + (R ? ', in ' + R.name : ''), HUI.paper], [won ? 'taken: its trophy is in ' + hKeepNm() : 'not yet taken. ' + (rank >= 3 ? 'take it by its fire' : 'clear it') + ': +' + round(HTROPHY[rank].rn * hRenownK()) + ' renown', won ? HUI.good : HUI.dim], [(mobileDevice ? 'touch' : 'click') + ': the war table', HUI.mute]];
    hit(sx, y + 11, step - 2, 32, () => { closeUI(); hTableToggle(); }, false, 'btn:trophy ' + s.id); sx += step;
  }
}
// on QUESTS, NOW: the next step in brief, under the fire's next level. Returns nothing; draws only where there is room
function hTierBlock(c, x, y, w, h) {
  const lv = hTierLv(), N = HTIER[lv + 1]; if (h < 34) return;
  if (!N) { hHead(c, x, y, w, 'HEARTHHOLD IS A CITADEL', HUI.gold); return; }
  hHead(c, x, y, w, (lv ? hTownLad(lv) : 'TOWN: NOT YET') + '. NEXT, ' + N.n, HUI.gold, hTierDone(lv + 1) + ' of ' + N.need.length);   // (5.8: the second ladder, named, under the fire's)
  hTierNeeds(c, x, y + 13, w, lv + 1, max(1, floor((h - 14) / 10)));
}
