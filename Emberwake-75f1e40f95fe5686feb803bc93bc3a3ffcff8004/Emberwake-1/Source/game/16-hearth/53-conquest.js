// ================================================================
//  Emberwake — the Hearth: a stronghold taken changes the country.
//    the land        the region it stands in is yours: the wild hunts there far less often, what still comes is
//                    gentler, the night falls lighter over it, and its waystone is lit for you
//    the road        a warden's hall taken on one side of the country (a castle or a fortress; an outlaws' camp is a
//                    stockade or a fort, and holds it only if BALANCE_CONFIG.conquest.flank says so) holds that road: no raid comes down it again. A warden who lives on that side goes round by the other
//                    road, and with both held there is no road left for them (7-raids.js hRaidPlan)
//    what it opens   a fort or better: its smiths' craft, so that your forge works one metal past its own; a castle
//                    or a fortress: what its warlock kept, a spell or two out of one school; and the iron or steel in
//                    its forge, carried home. A stronghold taken counts toward the town's next tier (45-tiers.js)
//    the telling     a card when the last of them is down (the foes put down, who of yours fell, who earned a rank,
//                    what waits in its stores), your banner climbing its pole when it is yours, and a card of what
//                    that opened (4.8: WHAT THIS OPENED, a picture to each line and a line only where it is so: the
//                    arms the forge can make now, with the way to it; the waystone; the cart each morning; what was
//                    in its forge). Both stand until they are closed, after their banner and before any toast
//                    (68-messages.js); and when the town grows a tier, the hearthfire surges up
//    How much of each: BALANCE_CONFIG.conquest
// ================================================================
const HCONQ = { regs: null, tal: {}, raise: [], surge: 0, nk: 1, old: 0 };
const HCONQ_METAL = ['', 'copper', 'iron', 'steel', 'steel', 'ember-steel'];
// the banner pole's height, and the flame on the banner: for each of its six columns, the row it starts at and how many
const HCONQ_POLE = 60, HCONQ_FLAME = [[6, 3], [4, 5], [2, 7], [3, 6], [5, 4], [7, 2]];

// ---------------- written down and read back (1-hearth.js) ----------------
// sites: the strongholds taken, by id, and the day each was; metal: how many metals past its own your forge works;
// told: the roads already said to be held
function hConqBlank() { return { sites: {}, metal: 0, told: {} }; }
function hConqLoad(S, d) {
  Object.assign(HCONQ, { regs: null, tal: {}, raise: [], surge: 0, nk: 1, old: 0 }); S.conq = hConqBlank();
  if (!d || typeof d !== 'object') { HCONQ.old = 1; return; }   // (a town from before: what it had taken is counted quietly once the country is up)
  if (d.sites && typeof d.sites === 'object') for (const k in d.sites) if (/^\d{1,3}$/.test(k)) S.conq.sites[k] = max(0, d.sites[k] | 0);
  S.conq.metal = clamp(d.metal | 0, 0, BALANCE_CONFIG.conquest.metal.most);
  if (d.told && typeof d.told === 'object') for (const k of ['-1', '1']) if (d.told[k]) S.conq.told[k] = 1;
}
function hConqSave() { const Q = HS.conq; return { sites: Q.sites, metal: Q.metal, told: Q.told }; }

// ---------------- what is yours ----------------
const hConqRank = s => { const K = hCastleOf(s); return K ? HCT_RANK[K.tier] : 3; };
const hSideOf = s => s.x < hMid() ? -1 : 1;
// a stronghold taken: written down when it was, or (a town from before) its banner up, or its warden's fire put out
function hConqOwn(s) {
  const S = HS; if (!S || !s || !S.conq) return false; if (S.conq.sites[s.id] !== undefined) return true; const L = S.land[s.id]; if (!L) return false;
  if (s.kind === 'camp') return !!L.own && !!hCastleOf(s); if (s.kind === 'hold') { const rv = hRivalOf(s); return !!rv && !!rv.out; } return false;
}
function hConqRegs() {
  if (HCONQ.regs) return HCONQ.regs; const m = new Set(); if (!HC.sites || !HC.sites.length) return m;
  for (const s of HC.sites) if (hConqOwn(s)) m.add(s.reg); return (HCONQ.regs = m);
}
const hConqReg = id => hConqRegs().has(id);
// the wild, about to hunt somewhere: in a region you have taken, most of it does not (30-bestiary.js, 17-sites.js)
const hConqCalm = R => !!R && hConqReg(R.id) && Math.random() > BALANCE_CONFIG.conquest.calm;
// and what still comes there is so many rings gentler
const hConqRing = R => R && hConqReg(R.id) ? BALANCE_CONFIG.conquest.ring : 0;
// how dark the night falls where you are looking (14-view.js): lighter over a region you have taken, eased in and out
function hConqNight() {
  let k = 1; if (HS && HS.conq && HC.k && HC.regs) { const R = hRegAt(TOWN.camX, TOWN.camY); if (R && hConqReg(R.id)) k = BALANCE_CONFIG.conquest.night; }
  HCONQ.nk += (k - HCONQ.nk) * .04; return HCONQ.nk;
}
// is this road held: a warden's hall taken on its side of the country, or a camp of yours of the config's rank there
// (but: a place not to count, as it is being taken)
function hFlankHeld(side, but) {
  if (!HS || !HS.conq || !HC.sites) return false; const r0 = BALANCE_CONFIG.conquest.flank;
  return HC.sites.some(s => s !== but && hSideOf(s) === side && (s.kind === 'camp' || s.kind === 'hold') && hConqOwn(s) && (s.kind === 'hold' || hConqRank(s) >= r0));
}
// metals past its own that your forge works, from the smiths of the strongholds you have taken
const hSpoilMetal = () => HS && HS.conq ? min(BALANCE_CONFIG.conquest.metal.most, HS.conq.metal | 0) : 0;
// what your forge can work, for arms and armour (8-panels.js hArmsList, 6-army.js hArmsWhy): its own level, and their craft
function hForgeArms() { const f = hForgeLv(); return f ? f + hSpoilMetal() : 0; }

// ---------------- taken ----------------
// a stronghold is yours: its banner raised (41-castles.js hCastleRaise) or its warden's fire put out (7-raids.js
// hHoldTake). (x, y): where the banner goes up. Returns what it opened, in words
function hConquer(s, K, x, y) {
  const S = HS, Q = S && S.conq; if (!Q || !s || Q.sites[s.id] !== undefined) return null;
  const C = BALANCE_CONFIG.conquest, rank = K ? HCT_RANK[K.tier] : 3, was = [hFlankHeld(-1, s), hFlankHeld(1, s)], R = HC.regs[s.reg], got = [], rv = s.kind === 'hold' ? hRivalOf(s) : null;
  const fl0 = hForgeArms(), cart0 = hCartSum(s.id), card = [];   // (4.8: what the forge could make, and what the carts brought, before: the card says what changed)
  Q.sites[s.id] = hTownDay(); HCONQ.regs = null; hDirty(); if (K && s.kind === 'camp') hTrophy(s, rank);   // (its trophy, where it has none yet: one that a party raided or burned out, and that was empty when your banner went up. 45-tiers.js)
  // the land about it: the dark pulls back, and its waystone is lit
  got.push(['The dark pulls back from ' + R.name + ': the wild hunts there far less, and the night falls lighter.', '#8fd8ff']);
  const st = HC.way && HC.way.stones ? HC.way.stones.find(w => w.reg === s.reg) : null;
  if (st && S.way && !S.way.lit[s.reg]) { S.way.lit[s.reg] = hTownDay(); hWayKeptFix(); S.seen[s.reg] = 1; TOWN.bkey = ''; if (typeof hFogReveal === 'function') hFogReveal(st.x, st.y, BALANCE_CONFIG.travel.stone.see); hCoMapped({ se: [s.reg], fo: [[st.x, st.y, BALANCE_CONFIG.travel.stone.see]] }); got.push(['The waystone of ' + R.name + ' is lit for you.', '#ffb347']); card.push(['THE ' + R.name.toUpperCase() + ' WAYSTONE: travel there from any waystone', '#ffb347', HUI_IC.map]); }
  hMatSpoils(rank, got, x, y);   // (blacksteel and ember-heart crystals out of its vaults: 60-explore.js)
  // its smiths' craft
  if (rank >= C.metal.rank && Q.metal < C.metal.most) {
    Q.metal++; const f = hForgeLv();
    got.push([f ? "Their smiths' craft: your forge works " + HCONQ_METAL[min(5, f + hSpoilMetal())] + ' now, one metal past its own' + (hSpoilMetal() > 1 ? ' and one more' : '') + '.' : "Their smiths' craft: a forge you build will work " + hSpoilMetal() + ' metal' + (hSpoilMetal() > 1 ? 's' : '') + ' past its own.', '#ff9a3d']);
  }
  // (4.8) the arms your forge can make now that it could not before: the next blade and coat for your own hands, by name,
  // with the way to the forge (only where there is a forge, and only what it truly can now)
  { const fl1 = hForgeArms(), g = S.gear, W = HGEAR_W[g.w + 1], A = HGEAR_A[g.a + 1], n = [];
    if (hForgeLv() && fl1 > fl0) { if (W && W.forge > fl0 && W.forge <= fl1) n.push(hForgeNm(W)); if (A && A.forge > fl0 && A.forge <= fl1) n.push(A.n); }
    if (n.length) card.push([n.join(' and ') + ' can be forged now', '#ff9a3d', HUI_IC.anvil, { lab: 'GO TO THE FORGE', fn: hGoForge, tag: 'btn:go to the forge', ic: HUI_IC.anvil }]); }
  // what was in its forge
  const ore = C.ore[rank]; if (ore) { const g = {}; let full = 0; for (const r in ore) { g[r] = hAdd(r, ore[r]); if (g[r] < ore[r]) full = 1; } got.push(['Out of its forge, to your store: ' + (hGoods(g) || 'nothing') + (full ? ' (the store is full: the rest is left)' : '') + '.', HUI.gold]); card.push(['Out of its forge, to your store: ' + (hGoods(g) || 'nothing') + (full ? ' (the store is full)' : ''), HUI.gold, HICON[Object.keys(ore)[0]] || HICON.iron]); }
  // what its warlock kept
  const sp = hConqSpells(s, C.spells[rank] | 0);
  if (sp.length) { got.push(['From its warlock\'s shelf, ' + HPATH[HSPELL[sp[0]].p].n.toLowerCase() + ': ' + sp.map(k => HSPELL[k].n).join(' and ') + '. In the grimoire' + hKeyAfter('forge') + '.', HPATH[HSPELL[sp[0]].p].col]); card.push(['A spell: ' + sp.map(k => HSPELL[k].n).join(' and ') + ', in the grimoire' + hKeyAfter('forge'), HPATH[HSPELL[sp[0]].p].col, HUI_IC.book]); }
  // the cart each morning (an outlaws' camp: 41-castles.js hCastleCarts): what tomorrow's carts bring more than before
  if (s.kind === 'camp' && K) { const c1 = hCartSum(), d = {}; for (const r in c1) d[r] = c1[r] - (cart0[r] | 0); const w = hGoods(d); if (w) card.push(['A cart each morning: +' + w.replace(/, /g, ', +') + ' a day', HRES_COL.food, HICON.food]); }
  // the roads
  for (const sd of [-1, 1]) if (!was[sd > 0 ? 1 : 0] && hFlankHeld(sd)) { Q.told[sd] = 1; got.push(['The ' + hSideW(sd) + ' road is held. No raid comes down it now' + (hFlankHeld(-sd) ? ', nor down the ' + hSideW(-sd) + ': there is no road left for them.' : '.'), '#7ddc6f']); card.push([got[got.length - 1][0], '#7ddc6f', HUI_IC.shield]); hNews('The ' + hSideW(sd) + ' road is Hearthhold\'s, as far as ' + R.name + '.', '#7ddc6f'); }
  // the town's next tier
  const nt = hTierNow(); if (nt > (S.tier | 0)) { got.push(['Hearthhold is enough for a ' + HTIER[nt].n.toLowerCase() + ' now.', HUI.gold]); card.push([got[got.length - 1][0], HUI.gold, HUI_IC.crown]); }
  card.push(['The dark pulls back from ' + R.name + ': the wild hunts there far less, and the night falls lighter.', '#8fd8ff', HUI_IC.sun]);
  if (!hFlankHeld(hSideOf(s)) && s.kind === 'camp') { got.push(['A warden\'s hall taken on this side of the country would hold its road against raids.', HUI.dim]); card.push([got[got.length - 1][0], HUI.dim, HUI_IC.shield]); }
  HCONQ.raise.push({ x: round(x), y: round(y), t: 0, s: s.id });
  // (4.8: the card of the siege won is put away now: its last line, raise your banner, is done. Then this one, after the
  // banner, standing until it is closed: 68-messages.js)
  if (TOWN.report && TOWN.report.site === s.id) TOWN.report = null; TOWN.repq = TOWN.repq.filter(q => q.site !== s.id);
  hTell('WHAT THIS OPENED', HUI.gold, card, 60, { stay: 1, ic: HUI_IC.star, site: s.id });
  hLog('Taken: ' + hSiteName(s) + '. ' + got.map(q => q[0]).join(' '), '#ffd35a', 1);   // (6.11: one of the lines that matter most: QUESTS > IMPORTANT)
  return got;
}
// (4.8) the forge's card, on its ARMS face, from the card of what a stronghold opened
function hGoForge() { const k = hKindOn('forge'); if (!k) return; TOWN.sel = k; TOWN.razeAsk = null; HCARD.ftab = 1; sfx('ui'); }
// spells out of one school, from what a stronghold's warlock kept: the school is the place's own (by which it is), and
// if you know all of that one, the next
function hConqSpells(s, n) {
  const W = HS.witch, out = []; if (!W || n <= 0) return out; const P = ['arc', 'hex', 'rite'], i0 = s.id % 3;
  for (let j = 0; j < 3 && !out.length; j++) { const p = P[(i0 + j) % 3]; for (const k in HSPELL) if (out.length < n && HSPELL[k].p === p && !W.known.includes(k) && hLearn(k, 'kept in ' + hSiteName(s), true)) out.push(k); }
  return out;
}

// ---------------- the siege, told afterwards ----------------
// from the horn (or the moment the last of them falls, if no horn sounded): who of yours there was, their ranks and kills
function hConqWatch(s) {
  const T = HCONQ.tal[s.id]; if (T && HU.t - T.t < 72000 && HU.t >= T.t) return;
  HCONQ.tal[s.id] = { t: HU.t, army: HS.army.map(a => [a, hRankOf(a), a.k | 0]) };
}
// the last of them is down (17-sites.js hSiteCleared, after those who took it have learnt from it)
function hSiegeSum(s, V, K, rv) {
  const S = HS, T = HCONQ.tal[s.id]; delete HCONQ.tal[s.id]; if (!T) return null;
  const foes = V ? V.units.filter(u => u.dead && !u.prey).length : 0, cap = V && V.units.some(u => u.cap && u.dead), secs = max(0, round((HU.t - T.t) / 60));
  const fell = T.army.filter(q => !S.army.includes(q[0])).map(q => q[0].n), hurt = T.army.filter(q => S.army.includes(q[0]) && q[0].u && hAlive(q[0].u) && q[0].u.hp < q[0].u.maxhp * .5).length;
  const prom = T.army.filter(q => S.army.includes(q[0]) && hRankOf(q[0]) > q[1]).map(q => q[0].n + ' (' + HRANK[hRankOf(q[0])].toLowerCase() + ')');
  let theirs = 0; for (const q of T.army) if (S.army.includes(q[0])) theirs += max(0, (q[0].k | 0) - q[2]);
  const lines = [[hSiteName(s)[0].toUpperCase() + hSiteName(s).slice(1) + (secs > 20 ? ', in ' + floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') : '') + '.', HUI.paper],
    [foes + ' of them put down' + (cap ? ', their captain among them' : '') + (theirs ? '; ' + theirs + ' by your soldiers' : '') + '.', HUI.text],
    fell.length ? ['Fell: ' + fell.join(', ') + '.', HUI.bad] : T.army.length ? ['None of yours fell.', '#7ddc6f'] : null,
    hurt ? [hurt + ' of yours ' + (hurt === 1 ? 'is' : 'are') + ' badly hurt: bind their wounds, or leave it to a medic.', '#ff9a8a'] : null,
    prom.length ? ['Earned a rank: ' + prom.join(', ') + '.', HUI.gold] : null];
  if (K) { const q = hCastleSpoils(s, K), g = hGoods(q); if (g) lines.push(['In its stores, to break open: ' + g + '.', HUI.gold]); }
  if (rv) lines.push(['Put out ' + rv.n + "'s fire and light your own, and " + rv.hold + ' is yours.', HUI.dim]);
  else if (K && s.kind === 'camp') lines.push(['Raise your banner by its fire: then it is yours, and the land about it.', HUI.dim]);
  const nt = hTierNow(); if (nt > (S.tier | 0)) lines.push(['Hearthhold is enough for a ' + HTIER[nt].n.toLowerCase() + ' now.', HUI.gold]);
  hTell('A SIEGE WON', HUI.gold, lines, 60, { stay: 1, site: s.id });   // (4.8: after its banner, until it is closed; then the trophy: 68-messages.js)
  return lines;
}

// ---------------- the payoff ----------------
// the town has grown a tier (45-tiers.js hTierTick): the hearthfire surges up, a ring of light runs out from it, and the
// town makes a feast of it
function hTierSurge() {
  const x = hTierStdX(), y = HPLAN.fire; G.flash = max(G.flash, .45); G.flashCol = '255,190,90'; G.shake = max(G.shake, 3); HCONQ.surge = 120;
  for (let i = 0; i < 24; i++) hFx('ember', x + frand(-12, 12), y - 8 - frand(0, 10), { life: 50 + ((Math.random() * 60) | 0), ph: Math.random() * 6.3, dr: frand(-.3, .3) });
  for (let i = 0; i < 3; i++) hFx('ring', x, y - 4, { life: 30 + i * 14, r: 50 + i * 44, col: i ? '#ffb04a' : '#fff1a8' });
  sfx('fire', 0); hVilFest(); hVilCheer(x);
}
// a tick of it all (1-hearth.js hearthTick)
function hConqTick() {
  const S = HS, Q = S && S.conq; if (!Q) return; const C = BALANCE_CONFIG.conquest;
  if (HU.t % 600 === 0) HCONQ.regs = null;   // (the country can be made again under a town: what is yours is counted afresh now and then)
  if (HCONQ.old && HC.sites && HC.sites.length) {   // (a town from before: what it had taken, counted quietly, its smiths' craft with it)
    HCONQ.old = 0; for (const s of HC.sites) if (Q.sites[s.id] === undefined && hConqOwn(s)) { Q.sites[s.id] = 0; if (hConqRank(s) >= C.metal.rank && Q.metal < C.metal.most) Q.metal++; } HCONQ.regs = null;
  }
  if (HCONQ.surge > 0) { HCONQ.surge--; if (HCONQ.surge % 6 === 0) { const x = hTierStdX(); hFx('ember', x + frand(-6, 6), HPLAN.fire - 14, { life: 60, ph: Math.random() * 6.3, dr: frand(-.2, .2) }); } }
  for (const q of HCONQ.raise) {
    q.t++;
    if (q.t === C.raise) {   // (at the top: it catches the wind)
      sfx('horn', 0); sfx('quest', 0); hFx('burst', q.x + 5, q.y - 34, { life: 26 }); hFx('ring', q.x, q.y - 2, { life: 34, r: 46, col: '#ffd35a' }); G.flash = max(G.flash, .25); G.flashCol = '255,211,90';
      for (const a of S.army) { const u = a.u; if (u && hAlive(u) && hypot(u.x - q.x, u.y - q.y) < 320) { u.mor = min(100, u.mor + 15); if (Math.random() < .6) hBark(u, fpick(HBARK.cheer), '#ffd35a'); } }
    }
  }
  HCONQ.raise = HCONQ.raise.filter(q => q.t < C.raise + 360);
}
// over everything (14-view.js hOverDraw): a banner going up, and the hearthfire surging
function hConqDraw(c, x0, x1, y0, y1) {
  const C = BALANCE_CONFIG.conquest;
  for (const q of HCONQ.raise) {
    if (q.x < x0 - 30 || q.x > x1 + 20 || q.y < y0 - 70 || q.y > y1 + 10) continue;
    const k = clamp(q.t / C.raise, 0, 1), e = 1 - (1 - k) * (1 - k), x = q.x, y = q.y, top = y - HCONQ_POLE, fy = round(y - 14 - e * (HCONQ_POLE - 16)), up = k >= 1;
    c.globalAlpha = clamp((C.raise + 360 - q.t) / 60, 0, 1);
    // (its foot; the pole, dark at the edges; its gilt knob; the cord, hauled)
    c.fillStyle = '#1c140e'; c.fillRect(x - 2, y - 1, 5, 2); c.fillStyle = '#2a1e14'; c.fillRect(x - 1, top, 3, HCONQ_POLE); c.fillStyle = '#6a4a2c'; c.fillRect(x, top, 1, HCONQ_POLE);
    c.fillStyle = '#ffd35a'; c.fillRect(x - 1, top - 2, 3, 2); c.fillStyle = 'rgba(232,227,210,.55)'; c.fillRect(x + 2, fy + 11, 1, max(0, y - fy - 14));
    for (let i = 0; i < 18; i++) {   // (the banner: Hearthhold's red, edged dark, swallow-tailed, a flame on it, waving harder as it goes up)
      const w = round(sin(HU.t * .2 - i * .55) * (i / 18) * (1 + e) * 1.4), bx = x + 2 + i, ty = fy + w;
      for (const [a, b] of i >= 16 ? [[0, 4], [7, 11]] : [[0, 11]]) { c.fillStyle = '#4a120e'; c.fillRect(bx, ty + a, 1, b - a); c.fillStyle = i < 2 ? '#8a2520' : '#b8322a'; c.fillRect(bx, ty + a + (a ? 0 : 1), 1, b - a - 1); }
      if (i >= 6 && i <= 11) { const F = HCONQ_FLAME[i - 6]; c.fillStyle = '#ffd35a'; c.fillRect(bx, ty + F[0], 1, F[1]); if (i === 8 || i === 9) { c.fillStyle = '#fff1a8'; c.fillRect(bx, ty + 6, 1, 3); } }
    }
    if (up && q.t < C.raise + 40) { c.globalAlpha = (1 - (q.t - C.raise) / 40) * .7; c.fillStyle = '#fff1a8'; c.fillRect(x - 3, top - 5, 7, 7); }
    c.globalAlpha = 1;
  }
  if (HCONQ.surge > 0) {   // (the hearthfire, leaping)
    const x = round(hTierStdX()), y = HPLAN.fire, k = HCONQ.surge / 120, hgt = round(46 * min(1, (120 - HCONQ.surge) / 12) * (.4 + .6 * k)); if (x < x0 - 30 || x > x1 + 30) return;
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < hgt; i += 2) { const f = i / hgt, w = max(1, round((1 - f) * 9 + sin(HU.t * .5 + i * .4) * 1.5)); c.globalAlpha = k * (1 - f) * .55; c.fillStyle = f < .3 ? '#fff1a8' : f < .65 ? '#ffb04a' : '#ff6a2a'; c.fillRect(x - w + round(sin(HU.t * .3 + i * .2) * f * 3), y - 10 - i, w * 2, 2); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
}
