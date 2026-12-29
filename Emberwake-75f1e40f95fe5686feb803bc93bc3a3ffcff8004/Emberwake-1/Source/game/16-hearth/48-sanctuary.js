// ============================================================
//  THE HEARTH: the sanctuary. The country just about the cold hearth as it is found on the first morning, the places a
//  warden starts out from. Laid out once with the country (hSanctMake), by a hand of its own and last of all, so that
//  everything else in the country is as it was; the town's side of the road toward the nearest outlaws' camp, and the
//  other side:
//    sign      on the road toward the camp, past the town's ground: read, it puts the camp on your map
//    oldfire   a cold border brazier on the street's far verge, past the field: from a campfire up, four wood relight it,
//              and from then on it is one of the town's border braziers, claiming its ring of ground (47-freeform.js)
//    watch     a ruined watchtower on the camp's side: repaired, it sees a raid coming as far as a watch platform does,
//              and from its top a long way of the country goes on your map (7-raids.js asks hSanctWatch)
//    smithy    a forge fallen in, on the other side: repaired, two ore and a wood smelt an iron at it, as often as you like
//    outcrop   iron in the rock above the forge, and ore lying at its foot
//    grove     a stand of old timber, the giants of the wood (10-country.js asks HC.sanct.grove), and at its edge a
//              woodsman's block, fallen logs to cut and a stack of timber already cut (taken once)
//    runes     a runic shrine south of the town: knelt at, it teaches the next rune; after that, a blessing once a day
//  The three goals of the start ask after it (1-hearth.js: hGoal): a woodcutter's lodge for the grove, the brazier
//  rekindled, and the outlaws' palisade scouted. Its numbers: BALANCE_CONFIG.sanctuary.
//  Kept with the town, in HS.sanct: what has been read, lit, repaired and taken; the day of the last blessing; whether
//  the palisade has been scouted.
// ============================================================

const HSANCT_N = { sign: 'the signpost', oldfire: 'the cold brazier', watch: 'the old watchtower', smithy: 'the fallen forge', outcrop: 'the iron outcrop', camp: "the woodsman's block", runes: 'the runic shrine' };
function hSanctBlank() { return { sign: 0, lit: 0, watch: 0, smithy: 0, runes: 0, bless: 0, timber: 0, scout: 0 }; }
function hSanctLoad(S, d) { const q = S.sanct = hSanctBlank(); if (!d || typeof d !== 'object') return; for (const k in q) q[k] = max(0, d[k] | 0); }
function hSanctSave() { return Object.assign({}, HS.sanct); }
const hSanctAt = k => HC.sanct ? HC.sanct.list.find(p => p.k === k) || null : null;
const hSanctCamp = () => HC.sanct && HC.sanct.camp >= 0 ? HC.sites[HC.sanct.camp] || null : null;
// whether the old watchtower stands again (a watch platform's eyes, out on the road)
const hSanctWatch = () => !!(HS && HS.sanct && HS.sanct.watch && hSanctAt('watch'));
// whether the cold brazier is under a building put down over it, before it was lit (then it is gone)
// whether a lot is the cold brazier, rekindled (it stands where the cold one stood; it is not counted against the
// braziers the fire keeps: 47-freeform.js)
const hSanctOld = L => { const p = HS && HS.sanct && HS.sanct.lit ? hSanctAt('oldfire') : null; return !!p && L.x === p.x && L.y === p.y; };
const hSanctBuried = p => !HS.sanct.lit && typeof hUnderLot === 'function' && hUnderLot(p.x, p.y - 2);

// ---------------- laid out with the country ----------------
function hSanctMake() {
  const C = HC, B = BALANCE_CONFIG.sanctuary, A = B.at, R = mulberry32((SEED ^ 0x53414e43) | 0), mid = hMid(), P = [];
  // which way the first trouble lies: the nearest outlaws' camp (its side of the road is the sanctuary's '+')
  let cm = null, cd = 1e9; for (const s of C.sites) if (s.kind === 'camp') { const d = hypot(s.x - mid, s.y - 184); if (d < cd) { cd = d; cm = s; } }
  const sd = cm && cm.x < mid ? -1 : 1, Q = C.sanct = { list: P, camp: cm ? cm.id : -1, side: sd, grove: null };
  // dry, open ground that can be walked to, clear of every other place; well off the road (verge: on its verge; town:
  // in the town's own band, where nothing gathered may lie under it)
  const ok = (x, y, r, o) => {
    if (!hInCountry(x, y, r + 40)) return false; const t = hTileOf(x, y), k = C.k[t]; if (!C.ok[t] || !HK_COST[k] || k === HK.road || k === HK.bridge || (o.town && k !== HK.grass)) return false;
    if (!o.town && hInTown(x - mid, y)) return false;
    const lx = x - C.x0, ly = y - C.y0, rd = hMapAt(C.rd, lx, ly); if (o.verge ? rd < 140 || rd > 192 : rd < (o.town ? 140 : 188)) return false; if (hMapAt(C.wt, lx, ly) < 200) return false;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, X = x + cos(a) * r * .8, Y = y + sin(a) * r * .6, kk = hInCountry(X, Y, 8) ? C.k[hTileOf(X, Y)] : HK.water; if (kk === HK.water || kk === HK.bridge || (!o.verge && kk === HK.road)) return false; }
    for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + r + 30 + (o.clear && s !== cm ? o.clear : 0)) return false;   // (o.clear: the overlook, kept off other places' ground)
    if (o.wall) { const K = C.castles && C.castles[cm.id]; if (K ? x > K.x0 - o.wall && x < K.x1 + o.wall && y > K.yN - o.wall && y < K.yS + o.wall : hypot(cm.x - x, cm.y - y) < cm.r + o.wall) return false; }   // (and off the palisade's own stakes)
    for (const q of C.wild || []) if (hypot(q.x - x, q.y - y) < q.r + r + 40) return false;
    if (hInCastle(x, y, r + 40)) return false;
    for (const q of P) if (hypot(q.x - x, q.y - y) < q.r + r + 30) return false;
    if (o.town) for (const n of C.nodes) if (abs(n.x - x) + abs(n.y - y) < r + 24) return false;
    return true;
  };
  const find = (k, px, py, r, o = {}) => {
    for (let d = 0; d <= (o.far || 300); d += 12) {
      const n = max(1, round(d * TAU / 24)), a0 = R() * TAU;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, x = round(px + cos(a) * d), y = round(py + sin(a) * d * .8); if (ok(x, y, r, o)) { const p = { k, x, y, r, seed: (R() * 997) | 0, town: o.town ? 1 : 0 }; P.push(p); return p; } }
    }
    return null;
  };
  // (a place that finds no room where it belongs is looked for again, much further about and on a little less ground: in one
  // world of the fourth kind in a hundred the outcrop found none, and with it the only ore near the town was missing. A
  // country of an older kind keeps what it was begun with)
  const sure = (k, px, py, r, o = {}) => find(k, px, py, r, o) || (C.cv > 3 ? find(k, px, py, round(r * .8), Object.assign({}, o, { far: (o.far || 300) * 2.5 })) : null);
  // the signpost: on the road's verge, out past the town's ground toward the camp
  { const x = mid + sd * A.sign; let by = 184, br = 1e9; for (let y = -60; y < 430; y += 4) { const rd = hMapAt(C.rd, x - C.x0, y - C.y0); if (rd < br) { br = rd; by = y; } }
    if (!find('sign', x, by - 24, 16, { verge: 1, far: 160 })) sure('sign', x, by - 40, 16, { far: 240 }); }
  // the cold brazier, the watchtower, the fallen forge and the outcrop over it, the shrine
  // (where the street's verge there is crowded, a little smaller, further along it, over the road, or on the other side)
  for (const [s, y, r, far] of [[1, 228, 40, 96], [1, 228, 32, 180], [1, 140, 32, 160], [-1, 228, 32, 180], [-1, 140, 32, 160]]) if (find('oldfire', mid + s * sd * A.oldfire, y, r, { town: 1, far })) break;
  sure('watch', mid + sd * A.watch, A.watchY, 50);
  const sm = sure('smithy', mid + sd * A.smithy, A.smithyY, 56);
  const oc = sm ? sure('outcrop', sm.x - sd * 30, sm.y - 190, 70, { far: 260 }) : null;
  sure('runes', mid + sd * A.runes, A.runesY, 46);
  // the overlook (2.9): a cairn this side of the outlaws' palisade, as far before it as the scouting goal asks, on the
  // line from the hearth. Counting them from it scouts the place without a fight: it stands well outside the stakes, and
  // no other band's ground lies near it (a little less clear, a little further off, where the country is crowded)
  if (cm) { const O = B.overlook, d = hypot(cm.x - mid, cm.y - 184) || 1, ox = round(cm.x - (cm.x - mid) / d * O.at), oy = round(cm.y - (cm.y - 184) / d * O.at); let ov = null;
    for (const [c, far] of [[O.clear, 140], [O.clear / 2, 200], [0, 260]]) if ((ov = find('overlook', ox, oy, O.r, { far, clear: c, wall: O.wall }))) break;
    if (!ov) find('overlook', ox, oy, O.r, { far: 140 }); }   // (the nearest open ground, rather than none)
  // the grove: of the stretches of wood about the town, the thickest, and at its edge nearest home the woodsman's block
  let cp = null; { let best = null, bs = 0;
    for (let a = 0; a < 16; a++) for (const d of [680, 880, 1080]) {
      const ang = a / 16 * TAU, x = round(mid + cos(ang) * d), y = round(184 + sin(ang) * d * .7); if (!hInCountry(x, y, B.grove.r + 40) || hInTown(x - mid, y)) continue;
      if (C.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 80) || (C.wild || []).some(q => hypot(q.x - x, q.y - y) < q.r + 80) || hInCastle(x, y, 120) || P.some(q => hypot(q.x - x, q.y - y) < q.r + B.grove.r + 20)) continue;
      let n = 0, of = 0; for (let j = -150; j <= 150; j += 30) for (let i = -150; i <= 150; i += 30) { if (i * i + j * j > 150 * 150) continue; of++; if (C.k[hTileOf(x + i, y + j)] === HK.wood) n++; }
      const sc = n / of - d / 20000; if (sc > bs) { bs = sc; best = [x, y]; }
    }
    if (best && bs > .2) {
      const [gx, gy] = best, d = hypot(mid - gx, 184 - gy) || 1; Q.grove = { x: gx, y: gy, r: B.grove.r };
      cp = sure('camp', round(gx + (mid - gx) / d * B.grove.r * .8), round(gy + (184 - gy) / d * B.grove.r * .8), 54, { far: 200 });
    }
  }
  // each is open ground: the wood, the marsh and the rock in it made grass (in the town's band, only its wood, which
  // 10-country.js keeps cleared there as it reads the town's tiles: hSanctClear), nothing that grows stands in it
  // (10-country.js reads C.wildG), and what lay under it is out of reach
  for (const p of P) {
    hSanctOpenTiles(p);
    for (const n of C.nodes) if (!n.sanct && hypot(n.x - p.x, n.y - p.y) < p.r * .7) n.cz = 1;
  }
  // (and what lies to be gathered about them, on the open ground made so)
  if (cp) hSanctNodes(cp, 'log', B.grove.logs, 34, 76, R);
  if (oc) hSanctNodes(oc, 'ore', B.ore, 50, 110, R, 1);
  C.wildG = (C.wildG || []).concat(P.map(p => ({ x: p.x, y: p.y, r: p.r, sanct: p.k })));
}
// what lies to be gathered about a place: n of kind k, from d0 to d1 out from it (under: below it, at its foot, while
// there is room there), on open ground that can be walked to. Put after everything else in the country, so every other's number stays its own
function hSanctNodes(p, k, n, d0, d1, R, under) {
  const C = HC;
  for (let q = 0, t = 0; q < n && t < 400; t++) {
    const a = under && t < 150 ? PI * (.15 + .7 * R()) : R() * TAU, d = d0 + R() * (d1 - d0), x = round(p.x + cos(a) * d), y = round(p.y + sin(a) * d * .7), o = hTileOf(x, y);
    if (!hInCountry(x, y, 20) || C.k[o] !== HK.grass || !C.ok[o] || hMapAt(C.rd, x - C.x0, y - C.y0) < 150) continue;
    if (C.nodes.some(m => !m.cz && abs(m.x - x) + abs(m.y - y) < 34) || C.sites.some(s => hypot(s.x - x, s.y - y) < s.r + 12)) continue;
    C.nodes.push({ id: C.nodes.length, k, x, y, reg: hRegAt(x, y).id, seed: (R() * 997) | 0, sanct: 1 }); q++;
  }
}
// whether a point of the town's own band is the sanctuary's ground, kept open (10-country.js asks, when it reads the
// town's tiles: the cold brazier's ring stays clear however the wood about the town stands)
// the tiles of a place's open ground made grass: its wood, and off the town's street its marsh and rock too (a waystone's:
// wood and marsh). Done as the country is laid out, and again whenever the town's band is laid out afresh as the light
// grows (10-country.js: hCountryTown), which would otherwise put the wood back over a place within it
function hSanctOpenTiles(p, way) {
  const C = HC, more = way ? [HK.marsh] : p.town ? [] : [HK.marsh, HK.rock], m = way ? 16 : 0;   // (m: a way place's ground reaches a tile further, so that no tree of an edge tile leans into it)
  for (let j = floor((p.y - p.r - m - C.y0) / 16); j <= floor((p.y + p.r * 1.7 + m - C.y0) / 16); j++) for (let i = floor((p.x - p.r - m - C.x0) / 16); i <= floor((p.x + p.r + m - C.x0) / 16); i++) {
    if (i < 0 || j < 0 || i >= C.tw || j >= C.th) continue; const o = j * C.tw + i, k = C.k[o];
    if ((k === HK.wood || more.includes(k)) && hSanctOpen({ x: p.x, y: p.y, r: p.r + m }, C.x0 + i * 16 + 8, C.y0 + j * 16 + 8)) C.k[o] = HK.grass;
  }
}
function hSanctReopen() { const C = HC; if (!C.k) return; for (const p of C.sanct ? C.sanct.list : []) hSanctOpenTiles(p); for (const p of C.way ? C.way.stones.concat(C.way.spots || []) : []) hSanctOpenTiles(p, 1); }
function hSanctClear(x, y) { const Q = HC.sanct; if (!Q) return false; for (const p of Q.list) if (p.town && hSanctOpen(p, x, y)) return true; return false; }
// the open ground of a place: a ring of it, reaching further toward the viewer, so that no tall tree stands in front of it
const hSanctOpen = (p, x, y) => hypot(x - p.x, (y - p.y) * (y > p.y ? .6 : 1)) < p.r;
// the grove's giants (10-country.js asks, for a tile of wood): a tall fir where the land is dry, else a great broadleaf
function hSanctGrove(X, Y) { const g = HC.sanct && HC.sanct.grove; return !!g && hypot(X - g.x, (Y - g.y) * 1.2) < g.r; }

// ---------------- what each looks like ----------------
// [{ k, lv, x, y, seed, b: what cannot be walked through, as [half width, depth] }], as each now stands
function hSanctParts(p) {
  const S = HS.sanct, x = p.x, y = p.y, out = [], put = (k, lv, ox, oy, o) => { const q = Object.assign({ k, lv, x: x + ox, y: y + oy, seed: (p.seed + out.length * 13) % 97 }, o); out.push(q); return q; };
  if (p.k === 'sign') put('poi', HC.sanct.side > 0 ? 18 : 19, 0, 0, { b: [2, 2] });
  else if (p.k === 'oldfire') { if (!S.lit && !hSanctBuried(p)) { put('brazier', 0, 0, 0); put('wild', 9, -9, 4); } }
  else if (p.k === 'watch') { put('poi', S.watch ? 23 : 22, 0, 0, { b: [12, 8] }); put('wild', 7, 26, 10); if (!S.watch) { put('wild', 6, -28, 14); put('poi', 17, 18, 22); } else put('place', 5, -30, 18); }
  else if (p.k === 'smithy') { put('poi', S.smithy ? 21 : 20, 0, 0, { b: [26, 10] }); put('wild', 9, 34, 12); if (!S.smithy) put('wild', 17, -22, 16); }
  else if (p.k === 'outcrop') { put('poi', 28, 0, 0, { b: [30, 12] }); put('wild', 7, -40, 8); put('wild', 7, 38, 4); }
  else if (p.k === 'camp') { put('poi', 25, -14, 6, { b: [5, 3] }); if (!S.timber) put('poi', 26, 16, 0, { b: [14, 5] }); put('wild', 17, -6, -16); put('wild', 16, 26, 14); }
  else if (p.k === 'overlook') { put('wild', 7, 0, 0, { b: [10, 5] }); put('wild', 7, -14, 6); put('wild', 6, 16, 8); }
  else if (p.k === 'runes') { put('poi', 24, 0, 0, { b: [16, 8] }); put('place', 4, -34, 10, { b: [4, 3] }); put('place', 4, 32, 12, { b: [4, 3] }); put('wild', 16, -20, 24); }
  return out;
}
// what cannot be walked through (10-country.js asks, with the rest of the country's)
function hSanctBlocks() { if (!HC.sanct || !HS) return; for (const p of HC.sanct.list) for (const q of hSanctParts(p)) if (q.b) hBlock(q.x - q.b[0], q.y - q.b[1], q.x + q.b[0], q.y); }
// what stands, for the frame being drawn (14-view.js asks)
function hSanctList(list, lights, shine, x0, x1, y0, y1) {
  const C = HC; if (!C.sanct || !HS) return; const S = HS.sanct;
  for (const p of C.sanct.list) {
    if (p.x + p.r + 90 < x0 || p.x - p.r - 90 > x1 || p.y + p.r + 60 < y0 || p.y - p.r - 100 > y1) continue;
    for (const q of hSanctParts(p)) {
      if (q.x < x0 || q.x > x1 || q.y < y0 - 10 || q.y > y1 + 70) continue; const sp = hearthSprite(q.k, q.lv, q.seed); list.push([q.y, 0, [q.y, q.x, q.k, q.lv, q.seed]]);
      if (sp.glow.length || sp.fire.length || sp.win.length) shine.push([sp, q.x - sp.ax, q.y - sp.h, 0, 1]);
      for (const f of sp.fire) list.push([q.y + .5, 2, () => hFlame(ctx, q.x - sp.ax + f[0], q.y - sp.h + f[1], f[2], .9)]);
    }
    if (p.k === 'watch' && S.watch) lights.push([p.x, p.y - 64, 80, BALANCE_CONFIG.firelight.lamp]);
  }
}
// what gives light after dark (28-witch.js asks)
function hSanctLights(lights, x0, x1, y0, y1) {
  const C = HC; if (!C.sanct || !HS) return; const S = HS.sanct;
  for (const p of C.sanct.list) {
    if (p.x < x0 - 120 || p.x > x1 + 120 || p.y < y0 - 140 || p.y > y1 + 140) continue;
    if (p.k === 'smithy' && S.smithy) lights.push([p.x - 4, p.y - 12, 44, BALANCE_CONFIG.firelight.lamp]);
    else if (p.k === 'runes') lights.push([p.x, p.y - 22, S.runes ? 40 : 30]);
    else if (p.k === 'camp') lights.push([p.x - 14, p.y, 18, BALANCE_CONFIG.firelight.lamp]);
  }
}
// on the small map: each place, once it has been near enough to see (8-panels.js asks)
function hSanctMini(dot, P) {
  const C = HC; if (!C.sanct || !HS) return; const S = HS.sanct;
  for (const p of C.sanct.list) { if (p.k === 'oldfire' && (S.lit || hSanctBuried(p))) continue; if (!hFogSeen(p.x, p.y)) continue; dot(P(p.x, p.y), p.k === 'runes' ? '#8fd8ff' : p.k === 'oldfire' ? '#ff9a3d' : '#d8c8a0', 2); }
}

// ---------------- what can be done at each ----------------
// what is short of a price, in your pack and the store together ('' if nothing); and paying it, from the pack first
function hSanctLack(c) { const S = HS; for (const r in c) if ((S.pack[r] | 0) + (S.stock[r] | 0) < c[r]) return r; return ''; }
function hSanctPay(c) { const S = HS; for (const r in c) { let n = c[r]; const a = min(n, S.pack[r] | 0); S.pack[r] -= a; n -= a; S.stock[r] = max(0, S.stock[r] - n); } G.dirty = true; }
const hSanctCost = c => Object.keys(c).map(r => hResN(c[r], r)).join(', ');
function hSanctNear(put) {
  const C = HC, c = HU.cmd; if (!C.sanct || !HS || !c) return; const S = HS.sanct, B = BALANCE_CONFIG.sanctuary;
  for (const p of C.sanct.list) {
    if (abs(p.x - c.x) > p.r + 40 || abs(p.y - c.y) > p.r + 40) continue; const sx = p.x, sy = p.y + 10;
    if (p.k === 'sign') put(sx, sy, 28, { label: S.sign ? 'read the signpost again' : 'read the signpost', ref: 'sanct:sign', h: 26, act: () => hSanctRead(p) }, -4);
    else if (p.k === 'oldfire' && !S.lit && !hSanctBuried(p)) {
      const c0 = { wood: B.brazier.wood }, cold = HS.fire < B.brazier.fire, lack = hSanctLack(c0);
      put(sx, p.y + 6, B.brazier.reach, cold ? { label: 'the brazier wants a campfire at the hearth first', no: 1, ref: 'sanct:fire', h: 24, act: () => { sfx('deny'); hSay('Its light would claim nothing for a hearth this low. Raise the hearth to a campfire first.', '#ff9a8a'); } }
        : { label: lack ? 'rekindle the brazier: wants ' + hSanctCost(c0) : 'rekindle the brazier (' + hSanctCost(c0) + ')', ref: 'sanct:fire', hold: lack ? 0 : 50, h: 24, grey: !!lack, why: 1, act: () => hSanctKindle(p) }, -6);
    }
    else if (p.k === 'watch') {
      const c0 = { wood: B.watch.wood, stone: B.watch.stone }, lack = hSanctLack(c0);
      put(sx, sy, 34, S.watch ? { label: 'look out from the watchtower', ref: 'sanct:look', hold: 30, h: 30, act: () => hSanctLook(p) }
        : { label: lack ? 'repair the watchtower: wants ' + hSanctCost(c0) : 'repair the watchtower (' + hSanctCost(c0) + ')', ref: 'sanct:watch', hold: lack ? 0 : 90, h: 30, act: () => hSanctMend(p, 'watch', c0) }, -6);
    }
    else if (p.k === 'smithy') {
      const c0 = { wood: B.smithy.wood, stone: B.smithy.stone }, M = B.smelt, cs = { ore: M.ore, wood: M.wood };
      if (!S.smithy) { const lack = hSanctLack(c0); put(sx, sy, 34, { label: lack ? 'repair the forge: wants ' + hSanctCost(c0) : 'repair the forge (' + hSanctCost(c0) + ')', ref: 'sanct:smithy', hold: lack ? 0 : 90, h: 30, act: () => hSanctMend(p, 'smithy', c0) }, -6); }
      else { const lack = hSanctLack(cs); put(sx, sy, 34, { label: lack ? 'smelt iron: wants ' + hSanctCost(cs) : 'smelt iron (' + hSanctCost(cs) + ')', ref: 'sanct:smelt', hold: lack ? 0 : M.hold, h: 30, act: () => hSanctSmelt(p) }, -6); }
    }
    else if (p.k === 'overlook') { const cm = hSanctCamp(); if (cm && !S.scout) put(sx, sy, 40, { label: 'count the stakes from the overlook', ref: 'sanct:overlook', hold: 60, h: 20, act: () => hSanctScouted(cm, 'ridge') }, -8); else if (cm) put(sx, sy, 40, { label: 'look toward the palisade', ref: 'sanct:overlook2', h: 20, act: () => { const n = hSiteCount(cm); hSay(n ? 'About ' + n + ' of them behind the stakes, as before.' : 'The palisade stands empty.', '#ffd35a'); } }, -2); }
    else if (p.k === 'camp' && !S.timber) put(p.x + 16, p.y + 8, 26, { label: 'take the cut timber (+' + B.timber + ' wood)', ref: 'sanct:timber', hold: 40, h: 22, act: () => hSanctTimber(p) }, -4);
    else if (p.k === 'runes') {
      const today = hTownDay(); if (!S.runes) put(sx, sy, 32, { label: 'kneel at the runic shrine', ref: 'sanct:runes', hold: 60, h: 30, act: () => hSanctKneel(p) }, -6);
      else if (S.bless !== today) put(sx, sy, 32, { label: "ask the shrine's blessing", ref: 'sanct:bless', hold: 40, h: 30, act: () => hSanctBless(p) }, -6);
      else put(sx, sy, 32, { label: 'the shrine has blessed you today', ref: 'sanct:blessed', h: 30, act: () => hSay('The runes are quiet. Come back tomorrow.', '#8fd8ff') }, -6);
    }
  }
}
// the signpost: the name of the place the road goes to, and under it the outlaws' red mark. The camp goes on your map
function hSanctRead(p) {
  const S = HS, cm = hSanctCamp(), B = BALANCE_CONFIG.sanctuary; sfx('chime', 0);
  if (!cm) { hSay('The signpost reads only "the town". Its other arm has rotted away.', '#d8c8a0'); return; }
  const R = HC.regs[cm.reg], first = !S.sanct.sign; S.sanct.sign = 1; S.seen[cm.reg] = 1; if (typeof hFogReveal === 'function') hFogReveal(cm.x, cm.y, B.sign); G.dirty = true;
  if (first) G.banner = { text: 'THE ROAD TO ' + R.name.toUpperCase(), sub: 'an outlaws\' palisade lies ' + hWay(cm.x, cm.y) + ': it is on your map now', t: 0 };
  hChron('The signpost reads "' + R.name + '", ' + hWay(cm.x, cm.y) + '. Under it someone has cut a red mark: outlaws hold a palisade that way.', '#ffd35a');   // (6.1: under the banner the first time; news of its own after)
}
// the cold brazier rekindled: from now on a border brazier of the town's, where it stands, already lit
function hSanctKindle(p) {
  const S = HS, B = BALANCE_CONFIG.sanctuary, c0 = { wood: B.brazier.wood }; if (S.fire < B.brazier.fire || S.sanct.lit) return false;
  if (hSanctLack(c0)) { sfx('deny'); hSay('It wants ' + hSanctCost(c0) + ', from your pack or your store.', '#ff9a8a'); return false; }
  hSanctPay(c0); S.sanct.lit = 1; const key = 'b' + (S.lid = (S.lid | 0) + 1); S.lots[key] = { k: 'brazier', lv: 1, up: 0, b: 0, seed: p.seed % 97, acc: 0, x: p.x, y: p.y };
  sfx('fire', 0); hFx('ring', p.x, p.y - 20, { life: 24, r: 30, col: '#ffb347' }); if (typeof hClaimFix === 'function') hClaimFix(); hDirty();
  G.banner = { text: 'THE BORDER BRAZIER BURNS', sub: 'its light claims the ground about it: build there as on the town\'s own land', t: 0 };
  hChron('The old brazier catches. Its ring of light is the town\'s ground now.', '#ffb347'); return false;
}
// the watchtower or the forge made good
function hSanctMend(p, k, c0) {
  const S = HS; if (S.sanct[k]) return false; if (hSanctLack(c0)) { sfx('deny'); hSay('It wants ' + hSanctCost(c0) + ', from your pack or your store.', '#ff9a8a'); return false; }
  hSanctPay(c0); S.sanct[k] = 1; sfx('craft', 0); if (k !== 'watch') sfx('anvil', 0); hFx('dust', p.x, p.y - 4, { life: 18 }); TOWN.bkey = ''; hDirty();
  if (k === 'watch') { G.banner = { text: 'THE WATCHTOWER STANDS', sub: 'a raid on the road is seen from it as far as from a watch platform', t: 0 }; hSanctLook(p); }
  else { G.banner = { text: 'THE FORGE IS LIT AGAIN', sub: 'two ore and a wood smelt an iron here, as often as you like', t: 0 }; hChron('The forge draws again. Ore from the outcrop above it can be smelted here.', '#ffb347'); }
  return false;
}
// from the top of the tower: the country about it on your map
function hSanctLook(p) {
  const S = HS, B = BALANCE_CONFIG.sanctuary; sfx('fire', 0); let n = typeof hFogReveal === 'function' ? hFogReveal(p.x, p.y, B.watch.see) : 0;
  for (const R of HC.regs) if (!S.seen[R.id] && hypot(R.cx - p.x, R.cy - p.y) < B.watch.see) { S.seen[R.id] = 1; n++; }
  hSay(n ? 'From the top you can see a long way. The country about it is on your map now.' : 'The road is quiet, as far as you can see from up here.', '#ffd35a'); G.dirty = true; return false;
}
function hSanctSmelt(p) {
  const S = HS, M = BALANCE_CONFIG.sanctuary.smelt, cs = { ore: M.ore, wood: M.wood }; if (!S.sanct.smithy) return false;
  if (hSanctLack(cs)) { sfx('deny'); hSay('Smelting wants ' + hSanctCost(cs) + ', from your pack or your store.', '#ff9a8a'); return false; }
  hSanctPay(cs); let k = hPackAdd('iron', M.iron); if (k < M.iron) k += hAdd('iron', M.iron - k); sfx('anvil', 0);
  hPopAt(p.x, p.y - 34, '+' + M.iron + ' iron', HRES_COL.iron); hFx('dust', p.x - 6, p.y - 14, { life: 10 }); return !hSanctLack(cs);   // (held, it goes on while the ore lasts)
}
function hSanctTimber(p) {
  const S = HS, n = BALANCE_CONFIG.sanctuary.timber; if (S.sanct.timber) return false; S.sanct.timber = 1; TOWN.bkey = '';
  let k = hPackAdd('wood', n); if (k < n) k += hAdd('wood', n - k); sfx('pickup', 0); if (k) hPopAt(p.x + 16, p.y - 20, '+' + k + ' wood', HRES_COL.wood);
  hSay(k < n ? 'Good timber, cut and left to season. Your pack and the store could not hold all of it.' : 'Good timber, cut and left to season. Whoever cut it never came back for it.', '#d8c8a0'); hDirty(); return false;
}
function hSanctKneel(p) {
  const S = HS, W = S.witch, B = BALANCE_CONFIG.sanctuary.runes; if (S.sanct.runes) return false; S.sanct.runes = 1; S.sanct.bless = hTownDay();
  sfx('rite', 0); sfx('shrine', 0); hFx('ring', p.x, p.y - 6, { life: 28, r: 34, col: '#8fd8ff' }); G.dirty = true;
  if (!HSPELL_ON) { const u = HU.cmd; if (u && u.st !== 'down') u.hp = u.maxhp; return false; }   // (no runes now, 28-witch.js: the shrine closes your wounds, as its blessing does)
  if (W) { W.ess = min(hEssMax(), W.ess + B.ess); const k = HWILD_RUNES.find(r => !W.runes.includes(r)); if (k) { hRuneLearn(k, 'cut into the shrine\'s stone'); return false; } }
  hSay('The stones are warm under your hands. Your essence runs full.', '#8fd8ff'); return false;
}
function hSanctBless(p) {
  const S = HS, W = S.witch, B = BALANCE_CONFIG.sanctuary.runes, u = HU.cmd, today = hTownDay(); if (S.sanct.bless === today) return false; S.sanct.bless = today;
  if (u && u.st !== 'down') u.hp = u.maxhp; if (W) W.ess = min(hEssMax(), W.ess + B.bless);
  sfx('shrine', 0); hFx('ring', p.x, p.y - 6, { life: 24, r: 28, col: '#8fd8ff' }); hSay('The shrine\'s blessing: your wounds close' + (HSPELL_ON ? ', and your essence rises.' : '.'), '#8fd8ff'); G.dirty = true; return false;
}

// ---------------- a tick of it ----------------
// the palisade scouted: near enough to it to count its stakes (28-witch.js asks, with the old places)
function hSanctTick() {
  const S = HS, u = HU.cmd; if (!S || !S.sanct || !u || S.sanct.scout || HU.t % 20 || hCoGuest()) return;
  const cm = hSanctCamp(); if (!cm) return; const K = typeof hCastleOf === 'function' ? hCastleOf(cm) : null, cx = K ? K.x : cm.x, cy = K ? (K.yN + K.yS) / 2 : cm.y;
  hCoEach(w => { if (!S.sanct.scout && w.st !== 'down' && hypot(w.x - cx, w.y - cy) <= BALANCE_CONFIG.sanctuary.scout) hSanctScouted(cm, 'near'); });
}
// the palisade is scouted: from the ridge (the moment the goal asks for), or by coming near enough
function hSanctScouted(cm, how) {
  const S = HS; if (S.sanct.scout) return; const K = typeof hCastleOf === 'function' ? hCastleOf(cm) : null, cx = K ? K.x : cm.x, cy = K ? (K.yN + K.yS) / 2 : cm.y;
  S.sanct.scout = 1; S.seen[cm.reg] = 1; if (typeof hFogReveal === 'function') hFogReveal(cx, cy, 360); G.dirty = true; sfx('quest', 0);
  const L = hLandOf(cm), left = typeof hSiteCount === 'function' ? hSiteCount(cm) : max(0, L.n | 0), chief = left >= 6;   // (1.5: everyone who will fight there, the tents included: 66-odds.js)
  G.banner = { text: 'THE PALISADE, SCOUTED', sub: left ? 'a war band, ' + left + ' strong' + (chief ? ', and their chief' : '') + '. come back with soldiers' : 'it stands empty', t: 0 };
  hChron(how === 'ridge' ? (left ? 'From the ridge you count the stakes, and the men behind them: about ' + left + '. Not a fight for one alone. Go home.' : 'From the ridge: the palisade stands empty.') : (left ? 'Stakes, a watch platform each side of the gate, and about ' + left + ' of them inside. Not a fight for one alone.' : 'The palisade stands empty now.'), '#ffd35a');
}
// the goals' own questions (1-hearth.js: hGoal). A town already past them is not sent back to them
function hSanctLitGoal() { const S = HS; return !!S.sanct.lit || !hSanctAt('oldfire') || Object.values(S.lots).some(L => L.k === 'brazier' && L.lv > 0) || S.fire >= 3; }
function hSanctScoutGoal() { const S = HS, cm = hSanctCamp(); if (S.sanct.scout || !cm) return true; const L = HS.land[cm.id]; return !!(L && (L.c > 0 || L.own)); }   // (2.9: a drill yard does not scout anything)

// ---------------- the pictures (the place-of-the-wild kit's, numbered on from it: 31-wild-places.js) ----------------
const HSANCT_ART = {
  // a signpost: an arm toward the camp with the outlaws' red mark cut in it, and one back toward the fire with a flame
  // (18: the camp to the east; 19: to the west)
  18: (K, o) => hSanctSignArt(K, 1), 19: (K, o) => hSanctSignArt(K, -1),
  // the forge fallen in: its hearth of stone, its chimney broken off, the roof's timbers down across it, the anvil
  20: (K, o) => {
    const { rc, px, ri } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron; K.begin(58, 40);
    K.stone(6, 18, 26, 22, S, true); rc(6, 18, 26, 1, S[5]); let top = 0; for (let x = 6; x < 32; x++) { if (x % 2) top = clamp(top + ri(-2, 2), 0, 6); K.g.clearRect(x, 18, 1, top); }
    rc(13, 30, 12, 10, '#140f14'); rc(14, 31, 10, 1, HPAL.ash[3]); for (let k = 0; k < 6; k++) px(ri(14, 23), ri(33, 38), HPAL.ash[ri(1, 3)]);
    K.stone(10, 6, 7, 14, S); rc(9, 6, 9, 1, S[4]); K.g.clearRect(10, 6, 3, 3); K.g.clearRect(15, 6, 2, 1);
    K.line(30, 39, 52, 14, Wd[2], 2); K.line(36, 39, 56, 22, Wd[1], 2); K.line(26, 22, 50, 38, Wd[3], 2); K.line(40, 14, 56, 18, Wd[2]);
    for (const [tx, ty] of [[44, 30], [50, 26], [38, 34]]) { rc(tx, ty, 4, 2, HPAL.thatch[1]); px(tx + 1, ty, HPAL.thatch[3]); }
    rc(34, 33, 9, 3, I[2]); rc(33, 32, 11, 1, I[4]); rc(37, 36, 3, 4, I[1]); rc(35, 39, 7, 1, I[2]);
    hRock(K, 0, 39, 7, 4); hRock(K, 48, 39, 8, 4); K.atop(() => K.ivy(6, 26, 10, 14)); K.tuft(2, 39); K.tuft(53, 39);
  },
  // the forge made good: under a thatch on posts, the stone forge and its chimney, smoke from it and the fire in it, the
  // anvil on its block, a quench tub, tongs on the wall
  21: (K, o) => {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron; K.begin(58, 52);
    for (const pxx of [3, 53]) K.post(pxx, 51, 34, Wd, 3); K.roof(0, 10, 58, 10, 'thatch', 5); rc(2, 19, 54, 1, HPAL.beam[1]);
    K.stone(8, 30, 24, 22, S, true); rc(8, 30, 24, 1, S[5]); K.chim(15, 0, 8, 12, S); rc(13, 38, 14, 10, '#1b0c08'); rc(14, 41, 12, 6, '#5a1a0c'); rc(15, 43, 10, 3, '#c9452c'); rc(17, 44, 6, 1, '#ffb347'); px(19, 42, '#ffd35a');
    o.glow.push([20, 44, 16, 'coal']); o.fire.push([20, 42, 3]);
    rc(36, 42, 3, 10, Wd[2]); rc(35, 41, 5, 1, Wd[4]); rc(33, 38, 11, 3, I[3]); rc(32, 37, 13, 1, I[5]); rc(42, 38, 3, 1, I[3]); rc(36, 41, 5, 1, I[1]);
    rc(46, 44, 8, 8, Wd[2]); rc(46, 44, 8, 1, Wd[4]); rc(47, 45, 6, 2, '#2e4a6b'); rc(46, 48, 8, 1, I[2]);
    K.line(40, 22, 42, 30, I[3]); K.line(44, 22, 42, 30, I[2]); K.lit(8, 30, 24, 22); K.tuft(1, 51); K.tuft(55, 51);
  },
  // the watchtower in ruin: a stump of stone, its top broken jagged and open, stones fallen at its foot, ivy up it
  22: (K, o) => {
    const { rc, ri } = K, S = HPAL.stone; K.begin(30, 48);
    K.stone(5, 10, 20, 38, S, true); K.lit(5, 10, 20, 38); let top = 0; for (let x = 5; x < 25; x++) { top = clamp(top + ri(-3, 3), 0, 14); K.g.clearRect(x, 10, 1, top); }
    rc(11, 30, 7, 12, '#120d16'); rc(12, 29, 5, 1, '#120d16'); rc(13, 18, 3, 5, '#120d16');
    hRock(K, 0, 47, 8, 5); hRock(K, 22, 47, 8, 4); K.atop(() => { K.ivy(5, 24, 10, 24); K.sh(19, 10, 6, 38, .18); }); K.tuft(9, 47); K.tuft(19, 47);
  },
  // the watchtower made good: stone to the top, a timber hoard round its head, and a beacon burning in an iron basket
  23: (K, o) => {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron; K.begin(32, 74);
    K.stone(6, 26, 20, 48, S, true); K.lit(6, 26, 20, 48); rc(12, 58, 8, 16, '#120d16'); K.door(12, 60, 8, 14, { dark: 1 }); rc(14, 36, 3, 5, '#120d16'); px(15, 38, '#ffb347');
    rc(2, 18, 28, 8, Wd[2]); rc(2, 18, 28, 1, Wd[4]); rc(2, 25, 28, 1, Wd[0]); for (let x = 3; x < 30; x += 4) rc(x, 19, 1, 6, Wd[1]); for (const sx of [3, 27]) rc(sx, 26, 2, 5, Wd[1]);
    rc(4, 10, 2, 8, Wd[2]); rc(26, 10, 2, 8, Wd[2]); rc(4, 9, 24, 2, Wd[3]); rc(4, 9, 24, 1, Wd[5]);
    rc(12, 3, 8, 5, I[2]); rc(11, 2, 10, 1, I[4]); for (let x = 12; x < 20; x += 2) rc(x, 3, 1, 5, I[1]); rc(15, 8, 2, 2, I[1]);
    rc(13, 1, 6, 2, '#ffb347'); px(15, 0, '#ffd35a'); o.fire.push([16, 2, 5]); o.glow.push([16, 2, 30, 'fire']);
    K.atop(() => K.ivy(6, 60, 8, 14)); K.tuft(4, 73); K.tuft(25, 73);
  },
  // the runic shrine: a tall stone on a dais of two steps, its rune lit from within, a lesser stone either side
  24: (K, o) => {
    const { rc, px } = K, S = HPAL.stone, O = ['#1d2333', '#283246', '#35435c', '#475875', '#5e7190', '#7a8dab']; K.begin(50, 46);
    K.stone(2, 38, 46, 8, S, true); rc(2, 38, 46, 1, S[5]); K.stone(8, 32, 34, 7, S, true); rc(8, 32, 34, 1, S[5]);
    rc(19, 4, 12, 28, O[1]); rc(20, 2, 10, 2, O[1]); rc(22, 1, 6, 1, O[2]); rc(19, 4, 2, 28, O[3]); rc(29, 4, 2, 28, O[0]); rc(21, 3, 8, 1, O[4]);
    for (const [gx, gy] of [[24, 8], [25, 9], [26, 10], [25, 11], [24, 12], [25, 13], [25, 14], [25, 15], [24, 16], [26, 16], [25, 17]]) px(gx, gy, '#8fd8ff'); px(25, 12, '#d8f4ff');
    o.glow.push([25, 12, 14, 'rune']);
    for (const sx of [6, 38]) { rc(sx, 20, 6, 12, O[1]); rc(sx + 1, 18, 4, 2, O[1]); rc(sx, 20, 1, 12, O[3]); px(sx + 2, 24, '#8fd8ff'); px(sx + 3, 26, '#8fd8ff'); }
    K.lit(2, 32, 46, 14); K.tuft(0, 45); K.tuft(47, 45);
  },
  // the woodsman's block: a stump with an axe left in it, chips about it
  25: (K, o) => {
    const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron; K.begin(18, 16);
    rc(4, 8, 10, 8, Wd[2]); rc(4, 8, 1, 8, Wd[4]); rc(13, 8, 1, 8, Wd[1]); rc(4, 7, 10, 2, '#c9a06a'); rc(6, 7, 6, 1, '#e0c08a'); px(8, 8, Wd[3]);
    K.line(9, 7, 14, 1, Wd[3]); rc(7, 5, 4, 3, I[3]); px(7, 5, I[5]); px(10, 7, I[1]);
    for (const [cx, cy] of [[1, 14], [15, 13], [2, 11], [16, 15]]) rc(cx, cy, 2, 1, '#c9a06a');
  },
  // the timber cut and stacked to season, on bearers, a stake each end
  26: (K, o) => {
    const { rc } = K, Wd = HPAL.wood; K.begin(32, 18); rc(2, 15, 28, 2, Wd[1]);
    K.logpile(3, 15, 7, 3); K.post(1, 17, 12, Wd, 2); K.post(29, 17, 12, Wd, 2); rc(0, 4, 4, 1, Wd[4]); rc(28, 4, 4, 1, Wd[4]);
  },
  // the iron outcrop: a knuckle of rock streaked with rust, a seam of ore in it, a pick left leaning on it
  28: (K, o) => {
    const { rc, px, ri, R } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron, RU = ['#4a2418', '#6e3420', '#9a4a26', '#c2652e']; K.begin(68, 46);
    hRock(K, 2, 45, 64, 42); K.atop(() => {
      for (let k = 0; k < 7; k++) { const x0 = ri(6, 60), y0 = ri(10, 26), len = ri(8, 18); for (let t = 0; t < len; t++) { px(x0 + round(t * .3), y0 + t, RU[t < 3 ? 3 : 2]); if (R() < .5) px(x0 + round(t * .3) + 1, y0 + t, RU[1]); } }
      for (let x = 14; x < 54; x++) { const y = round(28 + sin(x * .21) * 3); px(x, y, RU[0]); px(x, y + 1, RU[1]); if (R() < .25) px(x, y - 1, '#d8a27a'); }
      K.sh(40, 4, 26, 42, .16);
    });
    K.line(54, 44, 60, 30, Wd[3]); rc(57, 28, 7, 2, I[3]); px(57, 29, I[5]); hRock(K, 0, 45, 10, 6); K.tuft(12, 45); K.tuft(46, 45);
  }
};
function hSanctSignArt(K, f) {
  const { rc, px } = K, Wd = HPAL.wood; K.begin(32, 34); const cx = 15, mx = x => f > 0 ? x : 31 - x;
  K.post(cx, 33, 30, Wd, 3); rc(cx - 1, 3, 5, 1, Wd[4]);
  // the upper arm, toward the camp: pointed at its end, the red mark cut in it
  for (let x = 4; x < 28; x++) { const tip = x > 24 ? x - 24 : 0; rc(mx(x), 7 + tip, 1, 6 - tip * 2, x % 5 === 0 ? Wd[2] : Wd[3]); }
  rc(f > 0 ? 4 : 5, 7, 23, 1, Wd[5]); for (const [x, y] of [[17, 9], [18, 10], [19, 9], [18, 9], [20, 10], [16, 10]]) px(mx(x), y, '#c9452c');
  // the lower arm, home: shorter, and a flame burnt into it
  for (let x = 6; x < 25; x++) { const tip = x < 9 ? 9 - x : 0; rc(mx(x), 16 + tip, 1, 5 - tip * 2, x % 4 === 0 ? Wd[2] : Wd[3]); }
  rc(f > 0 ? 9 : 7, 16, 16, 1, Wd[5]); px(mx(13), 18, '#ffb347'); px(mx(13), 17, '#ffd35a'); px(mx(12), 19, '#c9452c'); px(mx(14), 19, '#c9452c');
  K.tuft(cx - 5, 33); K.tuft(cx + 4, 33);
}
{ const base = HDRAW.poi; HDRAW.poi = function (K, lv, o) { const f = HSANCT_ART[lv]; if (f) f(K, o); else base(K, lv, o); }; }
