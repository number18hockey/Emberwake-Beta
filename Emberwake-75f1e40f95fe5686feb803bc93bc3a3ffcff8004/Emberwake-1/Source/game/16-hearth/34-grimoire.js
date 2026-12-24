// ============================================================
//  THE HEARTH: the grimoire, and the witch's part of what is written over the world.
//  The grimoire is five parts of the ledger's FORGE & MAGIC (F, 35-ledger.js), there once anything of witchcraft is found:
//    SPELLS     the twelve, by path. Four are to hand (Z X C V): a slot, then a spell, puts it there. One not yet
//               found says only where it is said to be found
//    RUNES      the eight, and what each is cut into: your own blade and coat, and the whole army's (at the forge)
//    BREWS      what the cauldron makes (by your own hearth, or a witch's), and the draughts carried
//    LORE       the pages found in the old places of the country (31-wild-places.js)
//    BESTIARY   every kind met in the wild: what it is, how it is beaten, what bites it and what glances off it
//  Over the world: the four spells to hand and the essence (hSpellStrip, over your wounds), and the name and the wounds
//  of whatever great thing is near (hBossBar).
//    HWIC   the witch's small pictures (a spell's, a rune's, the familiar, the bestiary, a brew, a page)
// ============================================================
const HWIC = { sp: {} };
const HGRIM = { tab: 0, slot: -1, pick: '', lore: '', beast: '' };
const HGRIM_TABS = [{ k: 'spells', n: 'SPELLS' }, { k: 'runes', n: 'RUNES' }, { k: 'brews', n: 'BREWS' }, { k: 'lore', n: 'LORE' }, { k: 'beasts', n: 'BESTIARY' }];
// where a rune not yet known is said to be found
const HRUNE_HOW = { kaun: 'cut into a rune obelisk, somewhere in the country', isa: 'cut into a rune obelisk', thurs: 'left in the dish at a crossroads shrine', sowilo: 'a reliquary the black knights guard', uruz: 'the Barrow King keeps it', algiz: 'cut into a rune obelisk', ehwaz: 'the Hollow Baron keeps it', berkana: 'cut into a rune obelisk' };
// what each kind of wound is called, on a bestiary page
const HDT_N = { fire: 'fire', frost: 'frost', edge: 'blades', blunt: 'clubs and mauls', arrow: 'arrows', hex: 'hexes' };
const hGrimAny = () => { const W = HS && HS.witch; return HSPELL_ON && !!W && (W.known.length > 0 || W.lore.length > 0 || W.runes.length > 0); };   // (no spells, runes or brews in the game now: 28-witch.js HSPELL_ON)
// (a name fitted to its slot, its tip saying it whole. 6.3: what a thing does is never put through this; it is wrapped or drawn smaller)
const hGrimCut = (s, w) => fitText(String(s), w);

// ---------------- the pictures ----------------
// (28-witch.js hWitchLooks asks, at the start)
function hGrimIcons() {
  const S = HWIC.sp, P = { p: '#7a4aa8', P: '#c58cf2', W: '#efd6ff', k: '#1b1020' };
  S.bolt = spr(['.......yY', '......yYO', '.....yYOy', '....yOOy.', '..yYOOy..', '.yOOOy...', 'yOWOy....', 'yOOy.....', '.yy......'], { y: '#ff7a2a', Y: '#ffb04a', O: '#ffd35a', W: '#fff1a8' });
  S.hex = spr(['.........', '..ppppp..', '.pPPPPPp.', 'pPPkkkPPp', 'pPkWkkkPp', 'pPPkkkPPp', '.pPPPPPp.', '..ppppp..', '.........'], P);
  S.dread = spr(['..wwwww..', '.wWWWWWw.', 'wWWWWWWWw', 'wWkkWkkWw', 'wWkkWkkWw', '.wWWkWWw.', '..wWWWw..', '..w.w.w..', '.........'], { w: '#8b7aa8', W: '#d8c8f0', k: '#1b1020' });
  S.leech = spr(['....r....', '....r....', '...rRr...', '...rRr...', '..rRRRr..', '.rRRWRRr.', '.rRRRWRr.', '..rRRRr..', '...rrr...'], { r: '#8f2f36', R: '#e2483b', W: '#ffb0a6' });
  S.bane = spr(['.....gg..', '....gGGg.', '.gg.gGlg.', 'gGGg.gg..', 'gGlGg....', '.gGg..gg.', '..g..gGGg', '.....gGlg', '......gg.'], { g: '#4f7a2a', G: '#9bcc68', l: '#d8f0a8' });
  S.frost = spr(['....w....', '.w..w..w.', '..w.w.w..', '...wWw...', 'wwwWWWwww', '...wWw...', '..w.w.w..', '.w..w..w.', '....w....'], { w: '#8fd8ff', W: '#e6f8ff' });
  S.storm = spr(['....yyy..', '...yYy...', '..yYy....', '.yYYYYy..', '....yYy..', '...yYy...', '..yYy....', '..yy.....', '.y.......'], { y: '#c9a040', Y: '#fff1a8' });
  S.flame = spr(['.y...y...', '.Y..yY.y.', 'yOy.YOyY.', 'yOYyOOYOy', 'YOOYOWOOY', 'OWOOWOWOO', 'OOWOOOOWO', 'ddddddddd'], { y: '#ff7a2a', Y: '#ffb04a', O: '#ffd35a', W: '#fff1a8', d: '#6b4a2a' });
  S.familiar = spr(['.........', '...kk....', '..kKyk...', '.kKKKk...', 'kKKKKKkk.', '.kKKKKKKk', '..kkKKkk.', '...k..k..'], { k: '#120d1f', K: '#4a4460', y: '#8fe07c' });
  S.chant = spr(['.w.....w.', '..w...w..', '.ddddddd.', 'dRRRRRRRd', 'dRwRwRwRd', 'dRRwRwRRd', 'dRwRwRwRd', '.ddddddd.'], { d: '#4f3626', R: '#8c3c27', w: '#e9dcc0' });
  S.raise = spr(['..w.w....', '..w.w.w..', 'w.w.w.w..', 'w.wwwww..', 'wwwwwww..', '.wwwwww..', '..wwww...', 'gggggggg.', '.g.gg.g..'], { w: '#8ff5c8', g: '#3d4440' });
  S.ward = spr(['...yyy...', '.yy...yy.', '.y..Y..y.', 'y..YYY..y', 'y...Y...y', 'y..Y.Y..y', '.y.....y.', '.yy...yy.', '...yyy...'], { y: '#ffe08a', Y: '#fff6d0' });
  HWIC.unknown = spr(['.........', '...kkk...', '..k...k..', '......k..', '.....k...', '....k....', '.........', '....k....', '.........'], { k: '#4a4460' });
  HWIC.fam = spr(['..kk....', '.kKKk...', 'kKyKKkk.', '.kKKKKKk', '..kkkk..'], { k: '#120d1f', K: '#5a5470', y: '#8fe07c' });
  HWIC.best = spr(['w......w', 'ww....ww', 'wWWWWWWw', 'WkWWWWkW', '.WWWWWW.', '..WkkW..', '...WW...'], { w: '#8b8fa3', W: '#e9dcc0', k: '#120d1f' });
  HWIC.brew = spr(['..ww...', '..gg...', '..gg...', '.g..g..', 'gpPPpg.', 'gPPWPg.', 'gpPPpg.', '.gggg..'], { g: '#c3c7d8', w: '#8a6644', p: '#7a4aa8', P: '#c58cf2', W: '#efd6ff' });
  HWIC.lore = spr(['.pppppp.', 'pPPPPPPp', '.PllllP.', '.PPPPPP.', '.PlllPP.', 'pPPPPPPp', '.pppppp.'], { p: '#8b7d62', P: '#e9dcc0', l: '#6f6888' });
  HWIC.book = spr(['.bbbbbb.', 'bBBBBBBb', 'bBByBBBb', 'bByyyBBb', 'bBByBBBb', 'bBBBBBBb', '.bbbbbb.'], { b: '#2a1f3a', B: '#5a2f5a', y: '#c58cf2' });
  HWIC.ess = spr(['..p..', '..p..', '.pPp.', 'pPPPp', 'pPWPp', 'pPPPp', '.ppp.'], P);
  for (const k in HRUNE) { const R = HRUNE[k], G = HGLYPH[R.g], [cv, g] = mk(5, 7); g.fillStyle = '#120d1f'; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'x') g.fillRect(i, j, 3, 3); g.fillStyle = R.col; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (G[j][i] === 'x') g.fillRect(i + 1, j + 1, 1, 1); HWIC['r' + R.g] = cv; }
}
const hSpellIc = k => HWIC.sp[k] || HWIC.unknown;
// a reagent, as a little stone of its colour
function hReagGem(c, x, y, k, dim) { const col = HREAG[k].col; c.fillStyle = HUI.ink; c.fillRect(x, y + 1, 7, 5); c.fillRect(x + 1, y, 5, 7); c.globalAlpha = dim ? .35 : 1; c.fillStyle = col; c.fillRect(x + 1, y + 1, 5, 5); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + 2, y + 2, 2, 1); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 1, y + 5, 5, 1); c.globalAlpha = 1; }
// a row of runes, as a border: the grimoire's own
function hRuneRow(c, x, y, w, col, seed) { c.globalAlpha = .5; for (let i = 0, n = floor(w / 7); i < n; i++) hGlyph(c, x + 2 + i * 7, y + 2, (i * 5 + (seed | 0)) % 8, col || HUI.br[3]); c.globalAlpha = 1; }

// ---------------- the book ----------------
// (it is five parts of the ledger's FORGE & MAGIC: 35-ledger.js. A part named opens it there; none, the one last read)
function hGrimOpen(tab) {
  if (!hGrimAny()) { sfx('deny'); return false; }
  const k = typeof tab === 'number' ? (HGRIM_TABS[tab] || {}).k : tab, last = HGRIM_TABS.some(t => t.k === HLED.sec.forge) ? HLED.sec.forge : 'spells';
  HGRIM.slot = -1; HGRIM.pick = ''; hLedger('forge', HGRIM_TABS.some(t => t.k === k) ? k : last); return true;
}
// a slot, then a spell (or a spell, then a slot): it is put there, and whatever was there goes where it came from
function hSlotSet(i, k) {
  const W = HS.witch; if (!W.known.includes(k)) return; const j = W.slot.indexOf(k); if (j === i) return;
  if (j >= 0) W.slot[j] = W.slot[i]; W.slot[i] = k; HGRIM.slot = -1; HGRIM.pick = ''; G.dirty = true; sfx('ui');
}
function hGrimSpells(c, x, y, w, h, W) {
  const mob = mobileDevice, cap = i => mob ? String(i + 1) : HSPELL_CAP[i];
  hHead(c, x, y, w, 'TO HAND', HUI.gold, w > 380 ? (mob ? 'touch a slot, then a spell' : 'a slot, then a spell: it is put there') : '');
  const sw = min(108, floor((w - 9) / 4)); hGrimSeen(W, W.known, 'ss');
  for (let i = 0; i < 4; i++) {
    const sx = x + i * (sw + 3), sy = y + 11, k = W.slot[i], D = k && HSPELL[k], on = HGRIM.slot === i, hv = inR(sx, sy, sw, 20);
    hPlate(c, sx, sy, sw, 20, 'inset'); if (on || hv) { c.fillStyle = on ? 'rgba(255,211,90,.16)' : 'rgba(255,236,200,.07)'; c.fillRect(sx + 1, sy + 1, sw - 2, 18); }
    if (on) { c.fillStyle = HUI.gold; c.fillRect(sx, sy, sw, 1); c.fillRect(sx, sy + 19, sw, 1); }
    const kw = hKeyCap(c, sx + 3, sy + 5, cap(i));
    if (D) { c.drawImage(hSpellIc(k), sx + kw + 6, sy + 5); drawText(c, hGrimCut(D.n, sw - kw - 22), sx + kw + 18, sy + 6, D.col); } else drawText(c, 'empty', sx + kw + 8, sy + 6, HUI.mute);
    hit(sx, sy, sw, 20, () => { if (HGRIM.pick) hSlotSet(i, HGRIM.pick); else { HGRIM.slot = on ? -1 : i; sfx('ui'); } }, false, 'btn:slot ' + (i + 1));
    if (hv) TOWN.tip = D ? [[D.n, D.col, hSpellIc(k)], [(mob ? 'its slot over your wounds' : cap(i)) + ' casts it', HUI.paper], ['click, then a spell, to put another here', HUI.mute]] : [['AN EMPTY SLOT', HUI.mute], ['click it, then a spell you know', HUI.dim]];
  }
  // the three paths
  const ty = y + 37, cw = floor((w - 8) / 3), rh = min(48, floor((h - 37 - 12) / 4)), paths = Object.keys(HPATH);
  paths.forEach((p, b) => {
    const cx = x + b * (cw + 4), L = HSPELL_K.filter(k => HSPELL[k].p === p); hHead(c, cx, ty, cw, HPATH[p].n, HPATH[p].col);
    L.forEach((k, i) => {
      const D = HSPELL[k], ry = ty + 12 + i * rh, kn = W.known.includes(k), sl = W.slot.indexOf(k), on = HGRIM.pick === k, hv = inR(cx, ry, cw, rh - 3);
      hPlate(c, cx, ry, cw, rh - 3, 'row');
      if (on || hv) { c.fillStyle = on ? 'rgba(255,211,90,.14)' : 'rgba(255,236,200,.06)'; c.fillRect(cx + 1, ry + 1, cw - 2, rh - 5); }
      c.fillStyle = kn ? D.col : HUI.ir[4]; c.fillRect(cx, ry, 2, rh - 3);
      c.globalAlpha = kn ? 1 : .5; c.drawImage(kn ? hSpellIc(k) : HWIC.unknown, cx + 5, ry + 4); c.globalAlpha = 1;
      drawText(c, kn ? hGrimCut(D.n, cw - 32) : '? ? ?', cx + 17, ry + 5, kn ? D.col : HUI.mute);
      if (sl >= 0) { const s = cap(sl); hKeyCap(c, cx + cw - textW(s) - 10, ry + 4, s); }
      if (rh >= 26) {
        const lines = kn ? [hSpellCost(D) + ' essence, ' + r1(hSpellCd(D) / 60) + 's cooldown'] : wrapText('found: ' + D.how, cw - 12).slice(0, max(1, floor((rh - 16) / 9)));
        lines.forEach((l, j) => drawText(c, l, cx + 6, ry + 15 + j * 9, kn ? HUI.dim : HUI.mute));
        if (kn && rh >= 36) { const cd = HWITCH.cd[k] | 0; hBar(c, cx + 6, ry + rh - 9, cw - 12, 2, cd > 0 ? 1 - min(1, cd / hSpellCd(D)) : 1, cd > 0 ? HUI.ir[5] : D.col); }
      }
      if (kn) hit(cx, ry, cw, rh - 3, () => { if (HGRIM.slot >= 0) hSlotSet(HGRIM.slot, k); else { HGRIM.pick = on ? '' : k; sfx('ui'); } }, false, 'btn:spell ' + k);
      if (hv) TOWN.tip = kn ? [[D.n, D.col, hSpellIc(k)], ...wrapText(D.d, 200).map(l => [l, HUI.paper]), [hSpellCost(D) + ' essence. ready again after ' + r1(hSpellCd(D) / 60) + 's' + (D.rng ? '. reaches ' + D.rng : ''), HUI.dim], [sl >= 0 ? 'to hand: ' + (mob ? 'slot ' + (sl + 1) : cap(sl)) : 'not to hand: click it, then a slot', sl >= 0 ? HUI.good : HUI.mute]]
        : [['A SPELL NOT YET FOUND', HUI.mute, HWIC.unknown], ['of ' + HPATH[p].n.toLowerCase(), HPATH[p].col], ...wrapText('said to be found: ' + D.how, 200).map(l => [l, HUI.dim])];
    });
  });
}
// the satchel: what the wild has given, for runes and brews
function hGrimBag(c, x, y, w, h, W) {
  hHead(c, x, y, w, 'THE SATCHEL'); let ly = y + 12;
  for (const k of HREAG_K) {
    const n = W.bag[k] | 0, hv = inR(x, ly - 1, w, 10); hReagGem(c, x + 2, ly, k, !n); drawText(c, hGrimCut(HREAG[k].n.toLowerCase(), w - 34), x + 12, ly, n ? HREAG[k].col : HUI.mute); drawText(c, String(n), x + w - 2 - textW(String(n)), ly, n ? HUI.text : HUI.mute);
    if (hv) TOWN.tip = [[HREAG[k].n + '  ' + n, HREAG[k].col], [HREAG[k].d, HUI.paper], ...wrapText('found: ' + HREAG[k].at, 190).map(l => [l, HUI.dim]), ...wrapText('left by: ' + hReagWho(k), 190).map(l => [l, HUI.mute]), ...hSatNowTip(k, 190)]; ly += 10;   // (6.13: where it is found. 9.11: and what it is for now, 88-satchel.js)
  }
  if (ly + 34 > y + h) return; ly += 4; hHead(c, x, ly, w, 'MASTERWORKS'); ly += 12;
  for (const M of HMASTER) { const done = W.mw[M.s], hv = inR(x, ly - 1, w, 10); c.drawImage(done ? HUI_IC.tick : M.s === 'w' ? HUI_IC.sword : HUI_IC.heart, x + 1, ly); drawText(c, hGrimCut(M.n.toLowerCase(), w - 12), x + 11, ly, done ? HUI.gold : HUI.dim); if (hv) TOWN.tip = [[M.n, HUI.gold], ...wrapText(M.d, 190).map(l => [l, HUI.paper]), [done ? 'forged' : 'at the forge, with ' + hReagStr(M.rg), done ? HUI.good : HUI.dim]]; ly += 10; }
}
const hReagWho = k => { const out = []; for (const b in HDROP) if (HDROP[b].some(d => d[0] === k)) out.push(HBEST[b] ? HBEST[b].n.toLowerCase() : b); return out.slice(0, 4).join(', ') || 'the old places'; };
// (6.13) a cost by name, a line for each of what it takes: where that is found, red where the satchel is short of it
function hReagWhere(o, m = 1) { const W = HS.witch, out = []; for (const r in o) if (HREAG[r] && HREAG[r].at) for (const l of wrapText(HREAG[r].n.toLowerCase() + ': ' + HREAG[r].at, 200)) out.push([l, (W.bag[r] | 0) < o[r] * m ? HUI.bad : HUI.mute]); return out; }
// (6.13) what was found out in the world points at where it is used next. A rune known and not cut into your own, not
// yet looked at on RUNES (or that could be cut into your own, its place empty, once you are home at the forge); a spell
// known, not to hand and not yet looked at on SPELLS. Either puts a gold pip on FORGE (the dock, the ledger's tab) and on
// its part of the book
function hRuneWaits() {
  const W = HS && HS.witch; if (!W) return '';
  const can = R => hForgeLv() > 0 && hStockN('ember') >= R.e && !hReagLack(R.c, 1);   // (what hRuneWhy asks, but where you stand: 29-runes.js. 6.6: the ember the top bar shows)
  for (const k of W.runes) { const R = HRUNE[k]; if (!R || W.rune[R.on] === k || hRuneQ(k, false)) continue; if (!W.told['rs' + k] || (!W.rune[R.on] && can(R))) return k; }
  return '';
}
function hSpellWaits() { const W = HS && HS.witch; return W ? W.known.find(k => HSPELL[k] && W.slot.indexOf(k) < 0 && !W.told['ss' + k]) || '' : ''; }
function hForgeWaits() {
  const r = hRuneWaits(); if (r) return 'the rune ' + HRUNE[r].n + ' waits: ' + (hForgeLv() > 0 ? 'cut it at the forge, at home' : 'the town needs a bloomery to cut it') + ' (RUNES)';
  const k = hSpellWaits(); return k ? HSPELL[k].n + ' is not to hand: put it in a slot (SPELLS)' : '';
}
// (a page of the book shown marks what it shows as looked at: kept with the witch, so the pip stays gone)
function hGrimSeen(W, keys, pre) { for (const k of keys) if (!W.told[pre + k]) { W.told[pre + k] = 1; G.dirty = true; } }
function hGrimRunes(c, x, y, w, h, W) {
  const sw = min(132, floor(w * .32)), lw = w - sw - 8, rh = min(25, floor((h - 26) / 8)), cutOK = hForgeLv() > 0; hGrimSeen(W, W.runes, 'rs');
  let ly = y;
  for (const on of ['w', 'a']) {
    hHead(c, x, ly, lw, on === 'w' ? 'FOR A BLADE' : 'FOR A COAT', HUI.gold, on === 'w' ? (cutOK ? 'cut at the forge, at home' : 'the town needs a bloomery') : ''); ly += 12;
    for (const k of HRUNE_K) {
      const R = HRUNE[k]; if (R.on !== on) continue; const kn = W.runes.includes(k), mine = W.rune[on] === k, army = W.arun[on] === k, hv = inR(x, ly, lw, rh - 2);
      hPlate(c, x, ly, lw, rh - 2, 'row'); c.fillStyle = kn ? R.col : HUI.ir[4]; c.fillRect(x, ly, 2, rh - 2);
      c.globalAlpha = kn ? 1 : .4; c.drawImage(HWIC['r' + R.g], x + 5, ly + 3); c.globalAlpha = 1;
      const bwid = 38, bx2 = x + lw - bwid * 2 - 7; drawText(c, kn ? R.n : '? ? ?', x + 14, ly + 3, kn ? R.col : HUI.mute);
      // (6.3: what it does, whole, on the line under its name and its buttons: a little smaller where it must be, never cut;
      // where even that will not do, the row's tip says it)
      if (rh >= 22) hTextWhole(c, kn ? R.d : 'found: ' + HRUNE_HOW[k], x + 14, ly + 14, lw - 18, kn ? HUI.dim : HUI.mute);
      if (kn) {
        const why1 = hRuneWhy(k, false), why2 = hRuneWhy(k, true), by2 = rh >= 22 ? ly + 2 : ly + round((rh - 2 - 12) / 2);
        const q1 = hRuneQ(k, false), q2 = hRuneQ(k, true);   // (being cut now: 52-works.js)
        hBtn(c, bx2, by2, bwid, 12, mine ? 'YOURS' : q1 ? 'STOP' : 'CUT', () => hRuneCut(k, false), { off: !!why1 && !q1, why: q1 ? hOrderWords(q1) : why1, on: mine, tag: 'btn:rune ' + k, tip: [['CUT ' + R.n + ' INTO YOUR ' + (on === 'w' ? 'BLADE' : 'COAT'), R.col], [R.d, HUI.paper], ['takes ' + hReagStr(R.c) + ', and ' + R.e + ' ember from the store', HUI.dim], ...hReagWhere(R.c)] });
        hBtn(c, bx2 + bwid + 3, by2, bwid, 12, q2 ? 'STOP' : 'ARMY', () => hRuneCut(k, true), { off: !!why2 && !q2, why: q2 ? hOrderWords(q2) : why2, on: army, tag: 'btn:rune army ' + k, tip: [['CUT ' + R.n + " INTO EVERY SOLDIER'S " + (on === 'w' ? 'BLADE' : 'COAT'), R.col], [R.d, HUI.paper], ['takes ' + hReagStr(R.c, 3) + ', and ' + R.e * 3 + ' ember from the store', HUI.dim], ...hReagWhere(R.c, 3)] });
      }
      if (hv && !TOWN.tip) TOWN.tip = kn ? [['THE RUNE ' + R.n, R.col, HWIC['r' + R.g]], [R.d, HUI.paper], [mine && army ? 'cut into yours and the army\'s' : mine ? 'cut into yours' : army ? "cut into the army's" : 'not cut into anything yet', HUI.dim]] : [['A RUNE NOT YET FOUND', HUI.mute], ['said to be found: ' + HRUNE_HOW[k], HUI.dim]];
      ly += rh;
    }
    ly += 2;
  }
  hGrimBag(c, x + lw + 8, y, sw, h, W);
}
function hGrimBrews(c, x, y, w, h, W) {
  const sw = min(132, floor(w * .32)), lw = w - sw - 8, near = hCauldronNear(), rh = min(30, floor((h - 14) / HBREW_K.length));
  hHead(c, x, y, lw, 'THE CAULDRON', HUI.gold, near ? 'one is at hand' : 'by your hearth, or a witch\'s'); let ly = y + 12;
  for (const k of HBREW_K) {
    const B = HBREW[k], n = W.brews[k] | 0, done = B.ink && W.known.includes(B.ink), hv = inR(x, ly, lw, rh - 2);
    hPlate(c, x, ly, lw, rh - 2, 'row'); c.fillStyle = B.col; c.fillRect(x, ly, 2, rh - 2);
    const three = rh >= 30, ny = three ? 2 : 3;   // (room for three lines: the name, what it takes, and where to find what is lacking)
    c.drawImage(B.ink ? HWIC.lore : HWIC.brew, x + 5, ly + ny); drawText(c, B.n, x + 16, ly + ny, done ? HUI.mute : B.col); if (!B.ink && n) drawText(c, 'x' + n, x + 20 + textW(B.n), ly + ny, HUI.text);
    const bwid = 38, bx2 = x + lw - (B.ink ? bwid : bwid * 2 + 3) - 4, by2 = ly + round((rh - 2 - 12) / 2);
    // (6.13: what it takes, each by its name and red where the satchel is short of it; under them, where the first of
    // what is lacking is found, or else what it does. The tip has where each is found)
    if (rh >= 20) {
      const lack = Object.keys(B.c).filter(r => (W.bag[r] | 0) < B.c[r]), cy2 = ly + (three ? 11 : 12); let px = x + 16;
      // (6.3: nothing here is cut. Each by its name where they all fit before the buttons, else by the count alone, the tip
      // naming them; the line under them whole, a little smaller if it must be (readable.shrink), or else left to the tip,
      // which has what it does and where each is found)
      const nm = r => B.c[r] + ' ' + HREAG[r].n.toLowerCase(), wide = Object.keys(B.c).reduce((a, r) => a + 16 + textW(nm(r)), 0) <= bx2 - 4 - px;
      for (const r in B.c) { const short = lack.includes(r), q = wide ? nm(r) : String(B.c[r]); if (px + 9 + textW(q) > bx2 - 4) break; hReagGem(c, px, cy2, r, short); px += 9; drawText(c, q, px, cy2, short ? HUI.bad : HUI.dim); px += textW(q) + (wide ? 7 : 5); }
      if (three) hTextWhole(c, done ? 'in the grimoire' : lack.length ? 'find ' + HREAG[lack[0]].n.toLowerCase() + ': ' + HREAG[lack[0]].at : B.d, x + 16, ly + 20, lw - 20, HUI.mute);   // (under the buttons: the whole width of the row)
    }
    if (done) drawText(c, 'known', x + lw - 30, by2 + 2, HUI.good);
    else { const q = hOrders().find(o => o.k === 'brew' && o.ref === k), why = hBrewWhy(k); hBtn(c, bx2, by2, bwid, 12, q ? 'STOP' : 'BREW', () => hBrew(k), { off: !!why && !q, why: q ? hOrderWords(q) : why, tag: 'btn:brew ' + k, tip: [[B.n, B.col], ...wrapText(B.d, 190).map(l => [l, HUI.paper]), ['takes ' + hReagStr(B.c), HUI.dim], ...hReagWhere(B.c)] }); }
    if (!B.ink) { const why = hDrinkWhy(k); hBtn(c, bx2 + bwid + 3, by2, bwid, 12, 'DRINK', () => hDrink(k), { off: !!why, why, main: !why, tag: 'btn:drink ' + k, tip: [['DRINK ' + B.n, B.col], ...wrapText(B.d, 190).map(l => [l, HUI.paper]), [n + ' carried, of ' + HBREW_MAX, HUI.dim]] }); }
    if (hv && !TOWN.tip) TOWN.tip = [[B.n, B.col, B.ink ? HWIC.lore : HWIC.brew], ...wrapText(B.d, 190).map(l => [l, HUI.paper]), ['takes ' + hReagStr(B.c), HUI.dim], ...hReagWhere(B.c)];
    ly += rh;
  }
  hGrimBag(c, x + lw + 8, y, sw, h, W);
}
// a list down the left, its page on the right
function hGrimList(c, x, y, w, h, keys, name, has, sel, pick, tag, right) {
  const n = keys.length, cols = n * 10 > h ? 2 : 1, per = ceil(n / cols), cw = floor((w - (cols - 1) * 4) / cols);
  keys.forEach((k, i) => {
    const cx = x + floor(i / per) * (cw + 4), ly = y + (i % per) * 10, kn = has(k), on = sel === k, hv = kn && inR(cx, ly - 1, cw, 10), rs = kn && right ? right(k) : '', rw = rs ? textW(rs) + 6 : 0;
    if (on || hv) { c.fillStyle = on ? 'rgba(255,211,90,.16)' : 'rgba(255,236,200,.07)'; c.fillRect(cx, ly - 1, cw, 10); }
    if (on) { c.fillStyle = HUI.gold; c.fillRect(cx, ly - 1, 1, 10); }
    drawText(c, kn ? hGrimCut(name(k), cw - 6 - rw) : '? ? ?', cx + 4, ly, kn ? (on ? HUI.gold : HUI.text) : HUI.mute);
    if (rs) drawText(c, rs, cx + cw - 3 - textW(rs), ly, HUI.dim);
    if (kn) hit(cx, ly - 1, cw, 10, () => { pick(k); sfx('ui'); }, false, tag + k);
  });
}
function hGrimPage(c, x, y, w, h) { hPlate(c, x, y, w, h, 'inset'); c.fillStyle = 'rgba(233,220,192,.05)'; c.fillRect(x + 1, y + 1, w - 2, h - 2); hRuneRow(c, x + 4, y + h - 9, w - 8, '#3d2a1a', 1); }
function hGrimLore(c, x, y, w, h, W) {
  const lw = min(150, floor(w * .36)), px = x + lw + 8, pw = w - lw - 8, P = HC.wild || [], found = P.filter(p => W.wild[p.id]).length, done = P.filter(p => (W.wild[p.id] | 0) >= 2).length;
  hHead(c, x, y, lw, 'PAGES', HUI.gold, W.lore.length + '/' + HLORE_K.length);
  if (!HLORE[HGRIM.lore] || !W.lore.includes(HGRIM.lore)) HGRIM.lore = W.lore.length ? W.lore[W.lore.length - 1] : '';
  hGrimList(c, x, y + 13, lw, h - 26 - hSatReadH(), HLORE_K, k => HLORE[k].t.toLowerCase(), k => W.lore.includes(k), HGRIM.lore, k => { HGRIM.lore = k; }, 'row:lore:');
  drawText(c, 'old places: ' + found + ' found, ' + done + ' done', x, y + h - 9, HUI.dim); hSatReadBtn(c, x, y + h - 25, lw);   // (9.11: READ A GRIMOIRE, while one is carried: 88-satchel.js)
  hGrimPage(c, px, y, pw, h); const L = HLORE[HGRIM.lore];
  if (!L) { wrapText('Nothing written here yet. The old places of the country keep their own stories: standing stones, obelisks, crypts, towers, the burned camps. Go and find them.', pw - 20).forEach((l, i) => drawText(c, l, px + 10, y + 12 + i * 10, HUI.mute)); return; }
  textS(c, L.t, px + 10, y + 9, '#e0c890'); c.fillStyle = HUI.br[2]; c.fillRect(px + 10, y + 20, pw - 20, 1);
  wrapText(L.d, pw - 22).forEach((l, i) => drawText(c, l, px + 10, y + 26 + i * 10, HUI.paper));
}
function hGrimBeasts(c, x, y, w, h, W) {
  const lw = min(150, floor(w * .36)), px = x + lw + 8, pw = w - lw - 8, seen = HBEST_K.filter(k => W.seen[k]);
  hHead(c, x, y, lw, 'MET', HUI.gold, seen.length + '/' + HBEST_K.length);
  if (!W.seen[HGRIM.beast]) HGRIM.beast = seen[0] || '';
  hGrimList(c, x, y + 13, lw, h - 16, HBEST_K, k => HBEST[k].n.toLowerCase(), k => !!W.seen[k], HGRIM.beast, k => { HGRIM.beast = k; }, 'row:beast:', k => W.seen[k][1] ? String(W.seen[k][1]) : '');
  hGrimPage(c, px, y, pw, h); const k = HGRIM.beast, B = HBEST[k];
  if (!B) { wrapText('No pages yet. Whatever is met in the wild is written here: what it is, how it is beaten, and what it fears.', pw - 20).forEach((l, i) => drawText(c, l, px + 10, y + 12 + i * 10, HUI.mute)); return; }
  const D = HCRE[k], kills = W.seen[k][1] | 0; textS(c, B.n, px + 10, y + 9, D && D.boss ? '#ff9a8a' : '#c58cf2'); const ks = kills + ' killed'; drawText(c, ks, px + pw - 10 - textW(ks), y + 9, HUI.dim);
  c.fillStyle = HUI.br[2]; c.fillRect(px + 10, y + 20, pw - 20, 1); let ly = y + 26;
  for (const l of wrapText(B.d, pw - 22)) { drawText(c, l, px + 10, ly, HUI.paper); ly += 10; } ly += 4;
  textS(c, 'HOW', px + 10, ly, HUI.gold); for (const l of wrapText(B.how, pw - 46)) { drawText(c, l, px + 34, ly, HUI.text); ly += 10; } ly += 4;
  if (D && D.wk) {
    const weak = Object.keys(D.wk).filter(t => D.wk[t] > 1).map(t => HDT_N[t] || t), hard = Object.keys(D.wk).filter(t => D.wk[t] < 1).map(t => HDT_N[t] || t);
    if (weak.length) { textS(c, 'BITES', px + 10, ly, '#8fe07c'); for (const l of wrapText(weak.join(', '), pw - 54)) { drawText(c, l, px + 44, ly, HUI.text); ly += 10; } }
    if (hard.length) { textS(c, 'GLANCES', px + 10, ly, '#ff9a8a'); for (const l of wrapText(hard.join(', '), pw - 62)) { drawText(c, l, px + 52, ly, HUI.text); ly += 10; } }
  }
  if (D && (D.dark || D.team === 2)) { drawText(c, 'one of the dark\'s own: the sun rune bites it', px + 10, ly + 2, HUI.dim); ly += 10; }
  if (D && D.bind) drawText(c, W.known.includes('familiar') ? 'beaten nearly to death, it can be bound' : 'something in it could be bound, by one who knew how', px + 10, ly + 2, '#8fe07c');
  const dr = HDROP[k]; if (dr && ly + 26 < y + h) { let gx = px + 10; const gy = y + h - 22; drawText(c, 'leaves:', gx, gy, HUI.dim); gx += textW('leaves:') + 5; for (const [r, n] of dr) { hReagGem(c, gx, gy, r); gx += 9; drawText(c, HREAG[r].n.toLowerCase(), gx, gy, HREAG[r].col); gx += textW(HREAG[r].n.toLowerCase()) + 8; } }
}

// ---------------- over the world ----------------
// the four spells to hand, and the essence: over your wounds. A press on a slot casts it at the nearest foe. Returns its height
function hSpellStrip(c, x, y, box) {
  const W = HS.witch; if (!hWitchOn()) return 0; const w = HUD_COLW, h = 23, t = HU.t, mob = mobileDevice, low = t - HWITCH.lowT < 40 && (G.time >> 3) & 1;
  hPlate(c, x, y, w, h, 'hud'); box(x, y, w, h);
  const sw = 38;
  for (let i = 0; i < 4; i++) {
    const sx = x + 4 + i * (sw + 1), sy = y + 3, k = W.slot[i], D = k && HSPELL[k], cd = k ? HWITCH.cd[k] | 0 : 0, poor = D && W.ess < hSpellCost(D) && !hSatStuff(D), hv = inR(sx, sy, sw, 13);   // (9.11: not poor with a find to burn for it: 88-satchel.js)
    c.fillStyle = HUI.ink; c.fillRect(sx, sy, sw, 13); c.fillStyle = hv ? '#2a2236' : '#17121e'; c.fillRect(sx + 1, sy + 1, sw - 2, 11);
    if (D) {
      c.globalAlpha = cd > 0 || poor ? .45 : 1; c.drawImage(hSpellIc(k), sx + 2, sy + 2); c.globalAlpha = 1;
      if (cd > 0) { const f = min(1, cd / hSpellCd(D)); c.fillStyle = 'rgba(10,8,16,.6)'; c.fillRect(sx + 1, sy + 1, sw - 2, round(11 * f)); const s = cd > 60 ? String(ceil(cd / 60)) : ''; if (s) drawText(c, s, sx + 13, sy + 3, HUI.dim); }
      else if (poor) { c.fillStyle = 'rgba(226,72,59,.18)'; c.fillRect(sx + 1, sy + 1, sw - 2, 11); hSlotCost(c, D, sx, sy); }   // (and what it costs, in red: 75-spells.js)
      else { c.fillStyle = D.col; c.fillRect(sx + 1, sy + 12, sw - 2, 1); hSatSlot(c, D, sx, sy); if (t - HWITCH.castT < 12 && HWITCH.castK === k) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(sx + 1, sy + 1, sw - 2, 11); } }
      if (hSlotCall(i) && (G.time >> 3) & 1) { c.fillStyle = '#ffd35a'; c.fillRect(sx - 1, sy - 1, sw + 2, 1); c.fillRect(sx - 1, sy + 13, sw + 2, 1); c.fillRect(sx - 1, sy - 1, 1, 15); c.fillRect(sx + sw, sy - 1, 1, 15); }   // (PRESS Z: the slot calls)
    } else drawText(c, '-', sx + 5, sy + 3, HUI.mute);
    const kc = mob ? String(i + 1) : HSPELL_CAP[i]; drawText(c, kc, sx + sw - 3 - textW(kc), sy + 3, D ? HUI.paper : HUI.mute);
    if (D) hit(sx, sy, sw, 13, () => hCastSlot(i, true), false, 'btn:cast ' + (i + 1));
    if (hv) TOWN.tip = D ? [[D.n, D.col, hSpellIc(k)], [hSpellCost(D) + ' essence' + (cd > 0 ? ', ready in ' + r1(cd / 60) + 's' : poor ? ': not enough essence' : hSatShort(D)), cd > 0 || poor ? HUI.bad : HUI.paper], [(mob ? 'touch' : kc + ', or click') + ': cast it at the nearest foe' + (mob ? '' : ' (' + kc + ' casts at the pointer)'), HUI.dim]] : [['AN EMPTY SLOT', HUI.mute], ['the grimoire (' + hGrimKey() + ') puts a spell here', HUI.dim]];
  }
  const ek = W.ess / hEssMax(); c.drawImage(HWIC.ess, x + 3, y + 16); hBar(c, x + 11, y + 18, w - 40, 2, ek, low ? '#ff9a8a' : '#c58cf2', { dark: '#7a4aa8', shine: ek >= 1 }); hEssTicks(c, x + 11, y + 18, w - 40); HSPX.strip = [x, y, w, h];   // (each spell's cost on the bar: 75-spells.js)
  const s = String(floor(W.ess)); drawText(c, s, x + w - 5 - textW(s), y + 15, low ? HUI.bad : HUI.text);
  if (inR(x, y + 15, w, 8)) TOWN.tip = [['ESSENCE  ' + floor(W.ess) + ' of ' + hEssMax(), '#c58cf2', HWIC.ess], ['spells are paid in it (the marks: what each costs).', HUI.paper], ['it fills by itself, faster after dark,', HUI.paper], ['and twice as fast by the old stones', HUI.paper]];
  return h;
}
// the great thing that is near: its name and its wounds, across the top. Returns the height it takes (0: none)
// (x0, x1: the room between the column on the left and the corner map, where there is enough of it)
function hBossBar(c, y, x0, x1) {
  const b = HWITCH.boss; if (!b || !hAlive(b)) return 0; const uw = VS.uw, k = clamp(b.hp / b.maxhp, 0, 1), n = (b.name || 'something').toUpperCase(); let w = min(240, uw - 140), x = round((uw - w) / 2);
  if (x1 - x0 >= 150) { w = min(w, x1 - x0); x = clamp(x, x0, x1 - w); } const mx = x + w / 2;
  // (a name too long for the plate with a mark at each end of it, an outlaw chief's on a phone held upright: in two lines,
  // and the plate a line taller. In one line it ran off both ends of the plate. 24: a mark stands 8 from the name and is 3
  // wide, and a dot is left beyond it)
  const L = textW(n) + 24 > w ? wrapText(n, w - 24) : [n], nh = (L.length - 1) * 9, nw = max(...L.map(l => textW(l)));
  hPlate(c, x, y, w, 20 + nh, 'glass'); L.forEach((l, i) => textC(c, l, mx, y + 3 + i * 9, '#ff9a8a'));
  hBar(c, x + 6, y + 13 + nh, w - 12, 3, k, k < .5 ? '#e2483b' : '#b8323a', { dark: '#5c1418', ticks: 2 });
  for (const s of [-1, 1]) hGlyph(c, mx + s * (nw / 2 + 8), y + 7 + round(nh / 2), (b.id + (s > 0 ? 3 : 0)) % 8, '#8f2f36');
  return 24 + nh;
}
