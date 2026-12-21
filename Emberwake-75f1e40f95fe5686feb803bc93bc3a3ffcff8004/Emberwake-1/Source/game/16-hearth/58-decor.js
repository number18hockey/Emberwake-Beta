// ============================================================
//  THE HEARTH: what the town puts down for the look of the place, and for the comfort of the homes near it.
//    decorations  a flowerbed, a bench, a fence, a dry-stone wall, a signpost, a banner, a fire bowl: each put down on
//                 the land as any building is (47-freeform.js), from THE VILLAGE in BUILD, and raised by the builders.
//                 What each costs, and what it gives the homes within reach of it, is BALANCE_CONFIG.village.decor
//                 (55-homes.js: hComfort). Fences and walls stand shoulder to shoulder, and so may any two of these
//    paving       PAVE THE GROUND, in BUILD: pressed and dragged over the land, it lays setts square by square (a square of
//                 the ground, 16 pixels), a stone each, on open ground or the road; the right button lifts them again and
//                 the stone comes back. Paving is walked as a worn path is, and a home paved to its door is the more
//                 comfortable. Kept with the town as tiles from the hearth (HS.life.pave: 57-visitors.js)
// ============================================================
const HDEC = BALANCE_CONFIG.village.decor;
Object.assign(HB, {
  flowers: { n: 'FLOWERBED', row: 'x', fire: 1, decor: 1, d: 'A bed of flowers edged with boards. The homes about it are the more comfortable for it.', lv: [{ n: 'FLOWERBED', c: hC(HDEC.flowers.cost), t: 4 }] },
  seat: { n: 'BENCH', row: 'x', fire: 1, decor: 1, d: 'A bench to sit on in the evening. The homes about it are the more comfortable for it.', lv: [{ n: 'BENCH', c: hC(HDEC.seat.cost), t: 4 }] },
  paling: { n: 'FENCE', row: 'x', fire: 1, decor: 1, run: 1, d: 'A length of picket fence. Put lengths side by side for a run of it; feet go round it.', lv: [{ n: 'FENCE', c: hC(HDEC.paling.cost), t: 2 }] },
  drywall: { n: 'DRY-STONE WALL', row: 'x', fire: 1, decor: 1, run: 1, d: 'A length of low wall of stones laid without mortar. Put lengths side by side for a run of it; feet go round it.', lv: [{ n: 'DRY-STONE WALL', c: hC(HDEC.drywall.cost), t: 3 }] },
  waypost: { n: 'SIGNPOST', row: 'x', fire: 1, decor: 1, d: 'A post with arms pointing the way, for those who come up the road.', lv: [{ n: 'SIGNPOST', c: hC(HDEC.waypost.cost), t: 3 }] },
  banner: { n: 'BANNER', row: 'x', fire: 1, decor: 1, d: "The town's banner on a pole, and a pennant over it. The homes about it are the more comfortable for it.", lv: [{ n: 'BANNER', c: hC(HDEC.banner.cost), t: 4 }] },
  firebowl: { n: 'FIRE BOWL', row: 'x', fire: 1, decor: 1, d: 'A stone bowl of fire on a plinth: light after dark, and somewhere warm to stand.', lv: [{ n: 'FIRE BOWL', c: hC(HDEC.firebowl.cost), t: 4 }] }
});
// what the decorations about a point give a home there (55-homes.js caps it)
function hDecorNear(x, y, r) { let n = 0; for (const k in HS.lots) { const L = HS.lots[k], D = HDEC[L.k]; if (D && L.lv > 0 && L.x !== undefined && hypot(L.x - x, L.y - y) < r) n += D.give; } return n; }

// ---------------- the pictures ----------------
Object.assign(HDRAW, {
  // a bed of flowers, edged with a board along its front
  flowers(K, lv, o) {
    const { rc, px, ri } = K, Wd = HPAL.wood; K.begin(22, 10); const by = 9;
    rc(1, by - 4, 20, 3, HPAL.dirt[1]); rc(1, by - 4, 20, 1, HPAL.dirt[2]); rc(0, by - 1, 22, 2, Wd[2]); rc(0, by - 1, 22, 1, Wd[4]); px(0, by - 2, Wd[3]); px(21, by - 2, Wd[3]);
    const C = [['#d9532f', '#ff8a5a'], ['#ffd35a', '#fff1a8'], ['#c58cf2', '#e6c8ff'], ['#f4efe6', '#ffffff'], ['#5a8fd8', '#9ac4ff']], a = C[ri(0, 4)], b = C[ri(0, 4)];
    for (let x = 2; x < 21; x += 2) { const h = ri(2, 4), c = (x >> 1) & 1 ? a : b; rc(x, by - 2 - h, 1, h, '#4f7a3a'); px(x + ((x >> 1) & 1 ? 1 : -1), by - 3, '#6a9a4a'); if (lv > 0 || x % 4 === 2) { px(x, by - 3 - h, c[0]); px(x + 1, by - 3 - h, c[0]); px(x, by - 4 - h, c[1]); } }
    o.door = 11;
  },
  // a bench with a back to it
  seat(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood; K.begin(20, 11); const by = 10;
    rc(2, by - 10, 2, 7, Wd[1]); rc(16, by - 10, 2, 7, Wd[1]); rc(1, by - 10, 18, 2, Wd[3]); rc(1, by - 10, 18, 1, Wd[5]);
    rc(1, by - 5, 18, 2, Wd[3]); rc(1, by - 5, 18, 1, Wd[5]); rc(1, by - 3, 18, 1, Wd[1]);
    rc(2, by - 3, 2, 4, Wd[2]); rc(16, by - 3, 2, 4, Wd[2]); px(2, by - 3, Wd[4]); px(16, by - 3, Wd[4]);
    o.door = 10;
  },
  // a length of picket fence: two rails, a picket every third pixel (it runs the whole width, to meet the next length)
  paling(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood; K.begin(24, 13); const by = 12;
    for (const y of [by - 8, by - 4]) { rc(0, y, 24, 1, Wd[3]); rc(0, y + 1, 24, 1, Wd[1]); }
    for (let x = 1; x < 24; x += 3) { rc(x, by - 9, 2, 10, Wd[2]); rc(x, by - 9, 1, 10, Wd[4]); px(x, by - 10, Wd[4]); }
    o.door = 12;
  },
  // a length of low wall, stones laid dry, a row of flat ones along its top
  drywall(K, lv, o) {
    const { rc } = K, S = HPAL.stone; K.begin(24, 10); const by = 9;
    K.stone(0, by - 7, 24, 8, S); rc(0, by - 8, 24, 2, S[3]); rc(0, by - 8, 24, 1, S[5]);
    for (let x = 3; x < 24; x += 6) rc(x, by - 8, 1, 2, S[1]);
    o.door = 12;
  },
  // a post with an arm east and an arm west, letters cut in them
  waypost(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(18, 24); const by = 23, cx = 8;
    rc(cx - 2, by - 1, 6, 2, S[2]); rc(cx - 2, by - 1, 6, 1, S[4]);
    rc(cx, by - 21, 2, 21, Wd[2]); rc(cx, by - 21, 1, 21, Wd[4]); px(cx, by - 22, Wd[4]);
    rc(cx + 2, by - 19, 6, 3, Wd[3]); rc(cx + 2, by - 19, 6, 1, Wd[5]); px(cx + 8, by - 18, Wd[3]); for (let x = cx + 3; x < cx + 8; x += 2) px(x, by - 18, Wd[0]);
    rc(cx - 6, by - 14, 6, 3, Wd[3]); rc(cx - 6, by - 14, 6, 1, Wd[5]); px(cx - 7, by - 13, Wd[3]); for (let x = cx - 5; x < cx; x += 2) px(x, by - 13, Wd[0]);
    o.door = cx;
  },
  // the town's banner: red, with the flame on it in gold, its foot cut in a swallowtail; a pennant flies over it
  banner(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(14, 34); const by = 33, cx = 6;
    rc(cx - 1, by - 1, 4, 2, S[2]); rc(cx, by - 31, 2, 31, Wd[2]); rc(cx, by - 31, 1, 31, Wd[4]); rc(cx - 5, by - 25, 12, 1, Wd[3]);
    rc(cx - 4, by - 24, 10, 11, '#8c2c24'); rc(cx - 4, by - 24, 1, 11, '#a93a2a'); rc(cx + 5, by - 24, 1, 11, '#6b2018');
    rc(cx - 4, by - 13, 4, 2, '#8c2c24'); rc(cx + 2, by - 13, 4, 2, '#8c2c24'); px(cx - 4, by - 11, '#6b2018'); px(cx + 5, by - 11, '#6b2018');
    rc(cx, by - 21, 2, 5, '#ffd35a'); px(cx - 1, by - 18, '#ffd35a'); px(cx + 2, by - 19, '#ffb347'); px(cx, by - 22, '#fff1a8'); rc(cx - 1, by - 16, 4, 1, '#c9a44a');
    if (lv > 0) o.flag.push([cx + 1, by - 31]);
    o.door = cx;
  },
  // a stone bowl on a plinth; burning once it is built
  firebowl(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone; K.begin(16, 16); const by = 15, cx = 8;
    K.stone(cx - 3, by - 7, 6, 8, S); rc(cx - 5, by - 1, 10, 2, S[2]); rc(cx - 5, by - 1, 10, 1, S[4]);
    rc(cx - 7, by - 11, 14, 4, S[2]); rc(cx - 7, by - 11, 14, 1, S[4]); rc(cx - 6, by - 7, 12, 1, S[1]); px(cx - 7, by - 12, S[3]); px(cx + 6, by - 12, S[3]);
    if (lv > 0) { rc(cx - 5, by - 12, 10, 1, '#ffb347'); px(cx - 2, by - 13, '#ff7a2a'); px(cx + 1, by - 13, '#ffd35a'); o.fire.push([cx, by - 12, 5]); o.glow.push([cx, by - 14, 50, 'fire']); }
    else rc(cx - 5, by - 12, 10, 1, HPAL.ash[2]);
    o.door = cx;
  },
  // a patch of setts (BUILD's picture of PAVE THE GROUND)
  setts(K) { const { rc } = K, S = HPAL.stone; K.begin(26, 13); for (let r = 0; r < 3; r++) for (let x = -(r & 1) * 3; x < 26; x += 6) { rc(max(0, x), r * 4 + 1, min(5, x + 5), 3, S[2 + ((x / 6 + r) & 1)]); rc(max(0, x), r * 4 + 1, min(5, x + 5), 1, S[4]); } }
});

// ---------------- paving ----------------
// HFREE.pave: the squares of the worn ground (47-freeform.js: hWearQ) that are paved, read from what the town keeps
function hPaveSet() {
  const F = HFREE, L = HS && HS.life; F.pave = new Set(); if (!L || !F.wear) return;
  L.pave = L.pave.filter(r => { const o = hTo(r), q = o >= 0 ? hWearQ(o) : -1; if (q < 0 || F.pave.has(q)) return false; F.pave.add(q); return true; });
}
const hPaved = o => { const q = o >= 0 ? hWearQ(o) : -1; return q >= 0 && !!HFREE.pave && HFREE.pave.has(q); };
// whether a point of the ground is under something that stands: a building and the ground it is given (of the old
// street too: hLotBox), or the hearth, a wall, a gate (47-freeform.js, 10-country.js). (A square whose middle is on a
// building's front line is the step before its door, and may be paved)
function hPaveUnder(x, y) {
  for (const k in HS.lots) { const b = hLotBox(k); if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true; }
  return HC.blocks.some(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
}
// why a square of the ground cannot be paved ('' if it can)
function hPaveWhy(o) {
  const C = HC, S = HS, P = BALANCE_CONFIG.village.pave; if (!C.k || o < 0 || hWearQ(o) < 0) return 'too far from the hearth';
  const k = C.k[o], x = hTileX(o), y = hTileY(o);
  return !hOnClaim(x, y) ? 'outside the land' : k !== HK.grass && k !== HK.road ? (k === HK.wood ? 'trees stand there: clear them first' : 'not on that ground')
    : hPaveUnder(x, y) ? 'something stands there'
    : (S.life ? S.life.pave.length : 0) >= P.most ? P.most + ' squares are paved: that is the most' : hStockN('stone') < P.stone ? 'not enough stone' : '';
}
// pave the square of the ground at (x, y), or lift it (undo). Gives how many changed
function hPaveAt(x, y, undo) {
  const S = HS, P = BALANCE_CONFIG.village.pave; if (!HC.k || !HFREE.wear) return 0; const o = hTileOf(x, y), q = hWearQ(o); if (q < 0) return 0;
  const L = S.life || (S.life = hLifeBlank()), r = hTref(o);
  if (undo) { if (!HFREE.pave.has(q)) return 0; HFREE.pave.delete(q); L.pave = L.pave.filter(v => v !== r); hAdd('stone', P.back); hWearLvSet(q); sfx('ui'); hDirty(); return 1; }
  if (HFREE.pave.has(q)) return 0;
  if (hPaveWhy(o)) { if (HFREE.sndT < TOWN.t) { HFREE.sndT = TOWN.t + 30; sfx('deny'); } return 0; }
  S.stock.stone = max(0, S.stock.stone - P.stone); HFREE.pave.add(q); L.pave.push(r); hWearLvSet(q); if (HFREE.sndT < TOWN.t) { HFREE.sndT = TOWN.t + 6; sfx('place'); } hDirty(); return 1;
}
// a paved square drawn into the worn ground's picture: setts in courses, four pixels deep and five long, each course set
// over by three, in the stone's own shades (laid out on the country's grid, so that squares side by side run on)
function hPavePaint(a, gx, gy) {
  const P = HFREE.sett || (HFREE.sett = HPAL.stone.map(hRgb));
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const p = (y * 16 + x) * 4, X = gx + x, Y = gy + y, row = Y >> 2, sx = X + (row & 1) * 3, col = floor(sx / 5), u = sx - col * 5, v = Y & 3, n = hh(col, row, 83);
    const c = u === 4 || v === 3 ? P[0] : v === 0 ? P[n < .5 ? 4 : 5] : P[n < .3 ? 1 : n < .75 ? 2 : 3];
    a[p] = c[0]; a[p + 1] = c[1]; a[p + 2] = c[2]; a[p + 3] = 255;
  }
}
// over the ground while it is in hand: the square under the pointer, gold where it may be paved (or is), red where not
function hPaveDraw(c, k) {
  if (!HC.k) return; const o = hTileOf(TOWN.mx, TOWN.my), x = hTileX(o) - 8, y = hTileY(o) - 8, ok = hPaved(o) || !hPaveWhy(o);
  c.fillStyle = (ok ? 'rgba(255,211,90,' : 'rgba(226,72,59,') + (.14 + .08 * k).toFixed(3) + ')'; c.fillRect(x, y, 16, 16); hFrame(c, x, y, 16, 16, ok ? '#ffd35a' : '#ff6b6b', 4);
}
function hPaveTip() {
  const P = BALANCE_CONFIG.village.pave, n = HS.life ? HS.life.pave.length : 0, o = HC.k ? hTileOf(TOWN.mx, TOWN.my) : -1, why = o >= 0 && !hPaved(o) ? hPaveWhy(o) : '';
  return [['PAVE THE GROUND', HUI.gold, HUI_IC.hammer], [(mobileDevice ? 'touch and drag' : 'press and drag') + ' over open ground or the road, on the land', HUI.dim], [n + ' squares paved, of ' + P.most + ' at most. each takes ' + P.stone + ' stone', HUI.mute], ...(why ? [[why, HUI.bad]] : o >= 0 && hPaved(o) ? [[mobileDevice ? 'paved' : 'paved: right-click lifts it, and its stone comes back', HUI.good]] : [])];
}
