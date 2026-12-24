// a town far along, for the tests that look at every screen (tidy.py): the fire at its last step, a building of every kind
// raised as far as it goes, all of the council's work learned, a full army and four beasts. Made with the game's own functions
// where there is one; the stores are filled by hand before each. Returns what it could not do.
(() => {
  const log = [], S = HS;
  const fill = () => { const cap = Math.max(hCap(), 400); for (const r in S.stock) if (r !== 'relics' && r !== 'crystal') S.stock[r] = Math.max(S.stock[r], cap); S.stock.relics = Math.max(S.stock.relics, 12); S.stock.crystal = Math.max(S.stock.crystal, 40); };
  const quiet = () => { G.banner = null; G.bannerQ.length = 0; G.says = []; G.sayCur = null; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; };
  for (const k in HCRAFT) hCraftLearn(k, 'deed');
  const spot = kind => { const m = hMid(), seed = 5, out = [];
    for (let y = HPLAN.fire - 420; y < HPLAN.fire + 420; y += 12) for (let x = m - 900; x < m + 900; x += 12) {
      const g = hGridAt(kind, x, y, seed); if (hFreeWhy(kind, g[0], g[1], { seed })) continue; const fell = HFREE.chk.fell.length; let grow = 1; for (let lv = 2; lv <= HB[kind].lv.length; lv++) if (hFreeWhy(kind, g[0], g[1], { seed, lv })) { grow = 0; break; } if (!grow) continue; HFREE.chk.fell.length = fell; out.push([Math.hypot(g[0] - m, (g[1] - HPLAN.fire) * 1.5) + fell * 2000, g[0], g[1]]); }
    out.sort((a, b) => a[0] - b[0]); return out[0] ? [out[0][1], out[0][2]] : null; };
  const put = kind => { fill(); const s = spot(kind); if (!s) { fill(); const g = hGridAt(kind, hMid() + 200, HPLAN.fire + 80, 5); log.push('no room: ' + kind + ' (' + hFreeWhy(kind, g[0], g[1], { seed: 5 }) + ')'); return null; } hFreeWhy(kind, s[0], s[1], { seed: 5 }); const key = hBuildAt(kind, s[0], s[1], 5); if (key) hBuilt(key); else log.push('not built: ' + kind); return key; };
  const up = key => { let n = 0; for (let i = 0; i < 6; i++) { fill(); if (hUpgradeWhy(key)) break; if (!hUpgrade(key)) break; hBuilt(key); n++; } return n; };
  const learn = T => { fill(); const why = hResearchWhy(T); if (why) return why; hResearch(T); S.res.p = 1; hResearchTick(); return hTech(T.id) ? '' : 'not learned'; };
  const has = kind => Object.values(S.lots).some(L => L.k === kind && L.lv > 0);
  const fire = () => { for (let i = 0; i < 8; i++) { fill(); const why = hFireWhy(); if (why) return why; hRaiseFire(); quiet(); } return ''; };
  const tiers = () => { for (let i = 0; i < 6; i++) { const t = S.tier; hTierTick(); quiet(); if (S.tier === t) break; } };
  // three strongholds taken (the tiers and some of the council's work want them): the game's own trophy, for the first castles of the country
  const cs = Object.values(HC.castles || {}).slice(0, 4).map(K => HC.sites[K.id]); let rk = 1; for (const s of cs) { hTrophy(s, Math.min(4, rk++)); }
  log.push('trophies ' + JSON.stringify(S.troph));
  let last = '';
  const KINDS = ['keep', 'council', 'store', 'house', 'house', 'house', 'house', 'lumber', 'farm', 'farm', 'mason', 'mine', 'well', 'sawmill', 'forge', 'stoneworks', 'barracks', 'tower', 'healer', 'tavern', 'kennel', 'mill', 'spire', 'market', 'range', 'apothecary', 'shrine', 'stables', 'lodge'];
  const count = kind => Object.values(S.lots).filter(L => L.k === kind).length;
  for (let round = 0; round < 8; round++) {
    const f = fire();
    const want = {}; for (const kind of KINDS) want[kind] = (want[kind] | 0) + 1;
    for (const kind of Object.keys(want)) { if (S.fire < (HB[kind].fire || 1)) continue; while (count(kind) < want[kind]) { const key = put(kind); if (!key) break; up(key); } }
    for (const k of Object.keys(S.lots)) up(k);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { fill(); if (hGateWhy(side)) break; hGateRaise(side); const g = hGateOf(side); if (g.up) { g.b = 1; } for (let j = 0; j < 4 && g.up; j++) hGateRaiseTick(); }
    while (S.folk.length + S.army.length < hBeds() && S.folk.length < 60) { const n = S.folk.length; hFolkCome(); if (S.folk.length === n) break; }
    hAssign(); tiers();
    let n = 0; for (const T of HTECH) { if (hTech(T.id) || (T.alt && hTech(T.alt))) continue; if (!learn(T)) n++; }
    tiers(); quiet();
    const now = [S.fire, S.tier, Object.keys(S.lots).length, Object.keys(S.tech).length, f].join('/'); log.push('round ' + round + ': ' + now); if (now === last) break; last = now;
  }
  log.push('not at the top: ' + Object.keys(S.lots).filter(k => hNext(S.lots[k])).map(k => S.lots[k].k + S.lots[k].lv + ':' + hUpgradeWhy(k)).join(' | '));
  log.push('fire why: ' + hFireWhy()); log.push('tier needs: ' + (HTIER[S.tier + 1] ? HTIER[S.tier + 1].need.filter(q => !hTierOk(q)).join(' ; ') : 'top'));
  log.push('not learned: ' + HTECH.filter(T => !hTech(T.id)).map(T => T.id + ':' + hResearchWhy(T)).join(' | '));
  log.push('gates ' + JSON.stringify(S.gate));
  log.push('kinds missing: ' + Object.keys(HB).filter(k => !has(k)).join(','));
  for (const kind of ['lamp', 'campfire', 'flowers', 'seat', 'paling', 'drywall', 'waypost', 'banner', 'firebowl']) if (HB[kind]) put(kind);
  log.push('kinds missing at the end: ' + Object.keys(HB).filter(k => !has(k)).join(','));
  // soldiers to the cap, every arm in turn (hTrain), trained at once (a raw write: a.tr)
  { let i = 0, g = 0, bad = {}; while (S.army.length < hArmyCap() && g++ < 80) { fill(); while (S.folk.length + S.army.length < hBeds()) { const n = S.folk.length; hFolkCome(); if (S.folk.length === n) break; } const c = HCLS_K[i++ % HCLS_K.length], why = hTrainWhy(c); if (why) { bad[c] = why; if (Object.keys(bad).length >= HCLS_K.length) break; continue; } hTrain(c); } S.army.forEach(a => { a.tr = 1; }); log.push('army ' + S.army.length + '/' + hArmyCap() + ' ' + JSON.stringify(bad)); }
  // beasts (a raw write, as the tests do it)
  if (hKindOn('kennel')) { const mk = (k, role, xp) => S.beasts.push({ id: ++S.bid, n: fpick(HBN), k, xp, hp: 1, role, tr: 0, w: 0, kl: 0, u: null, aw: 0 }); mk('hound', 'pack', 8); mk('boar', 'pack', 30); mk('bear', 'heel', 80); if (HBK.hawk) mk('hawk', 'pack', 8); log.push('beast kinds ' + Object.keys(HBK).join(',') + ' match ' + Object.keys(HMATCH).join(',')); }
  // witchcraft: every spell and rune (hLearn, hRuneLearn), reagents (hReagAdd), a brew of each (hBrew); the pages and the bestiary by a raw write
  { const W = S.witch; for (const k in HSPELL) hLearn(k, '', 1); for (const k in HRUNE) hRuneLearn(k); for (const k in HREAG) hReagAdd(k, 9); const br = {}; for (const k in HBREW) { const why = hBrewWhy(k); if (why) br[k] = why; else hBrew(k); } log.push('brews ' + JSON.stringify(W.brews) + ' not: ' + JSON.stringify(br));
    for (const k in HLORE) if (!W.lore.includes(k)) W.lore.push(k); for (const k in HBEST) W.seen[k] = [3, 2]; W.ess = hEssMax(); }
  // finds: the spoils of a vault, a quiet ruin, a rare node
  { const u = HU.cmd; try { hMatSpoils(3, [], u.x + 30, u.y); hMatSpoils(2, [], u.x + 30, u.y); hMatRuin({ kind: 'ruin', reg: HC.regs.find(r => r.bio !== 'crag').id, x: u.x + 30, y: u.y }); } catch (e) { log.push('finds: ' + e.message); } log.push('mat ' + JSON.stringify(S.mat).slice(0, 300)); }
  // word on the road, as a town far along has had: long lines and short, and more of them than the war table's list holds
  for (const s of ['A pedlar came by with salt.', 'Thorne of Coldharbour went against the Narrows, and was thrown back.', 'The north road is quiet.', 'Odran of Greywater has raided Cinderfall, and come away with carts.', 'Wolves were seen by the old mine.',
    'Maelis of the Narrows went against Greywater in the night, and was thrown back from its gate with the loss of a cart.', 'A barrow stands open in Sallow Fell.', 'Thorne of Coldharbour has raided the Narrows, and come away with carts.']) hNews(s);
  // the waystones out in the country, every one lit, by the game's own hand: the road has the most places it can go
  { const W = (HC.way && HC.way.stones) || []; for (const s of W) { fill(); hWayLight(s); } log.push('waystones lit ' + W.filter(s => S.way.lit[s.reg]).length + ' of ' + W.length); }
  hDirty(); hAssign(); quiet();
  return log;
})()
