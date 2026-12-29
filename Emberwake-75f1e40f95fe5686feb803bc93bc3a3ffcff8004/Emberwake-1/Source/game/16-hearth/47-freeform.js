// ============================================================
//  THE HEARTH: building where you like.
//  The town is not a row of plots. The fire's light claims land about it, a rounded square stretched along the old road
//  that grows with the fire and with the town's tier, and every lit border brazier claims a ring of ground past the walls
//  (hClaim). Anything may be put down anywhere on that land, its squares laid on a grid (BALANCE_CONFIG.build): each kind
//  covers so many squares across and deep, and goes where those are clear of other buildings, of the road and the
//  hearth's square, of water, rock and bog. Trees under it are felled first by the idle folk (it is not raised until
//  they are down), and an old ruin under it gives up its stone. Braziers and wayfires may go past the land: the frontier.
//  The town's people find their way round what stands (hRoute): straight where the way is open, else round it. Where
//  they walk most they wear tracks, then paths, into the ground; a path is quicker underfoot, and the way-finder keeps to it.
//    hClaim / hOnClaim    the land, and whether a point is on it        hFoot / hLotBox   a kind's squares, a lot's ground
//    hFreeWhy             why a kind cannot go at a point ('' if it can)   hBuildAt   put one down there
//    hWallFix             where the town's walls stand: just outside the land, and past any building in their way
//    hFell*               trees marked for felling, and the felling      hWear*     the worn paths     hRoute   walking round
//  A tile is kept in the save by where it lies from the hearth's own tile (hTref), not by where it lies in the country.
// ============================================================
const HFREE = { land: null, lt: -1, lhs: null, fixed: '', cut: new Set(), burnt: new Set(), under: new Set(), fell: new Set(), wait: new Set(), fellN: 0, fspot: null,
  ck: null, wear: null, wl: null, wi0: 0, wj0: 0, ww: 0, wh: 0, wcv: null, wg: null, wimg: null, rt: 0, gen: 0, chk: null, sndT: 0, ul: [], ulg: -1, ulh: null };
const HWEAR_ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const HKEPT = { square: "the hearth's square", green: 'the green by the hearth', market: 'the market place' };

// ---------------- tiles, as they lie from the hearth ----------------
const hTi0 = () => (hMid() - HC.x0) >> 4, hTj0 = () => (HPLAN.fire - HC.y0) >> 4;
const hTref = o => ((o % HC.tw) - hTi0() + 512) * 1024 + (((o / HC.tw) | 0) - hTj0() + 512);
function hTo(r) { const i = ((r / 1024) | 0) - 512 + hTi0(), j = (r % 1024) - 512 + hTj0(); return i >= 0 && j >= 0 && i < HC.tw && j < HC.th ? j * HC.tw + i : -1; }
const hTileX = o => HC.x0 + (o % HC.tw) * 16 + 8, hTileY = o => HC.y0 + ((o / HC.tw) | 0) * 16 + 8;
const hBoxHit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
// a tile's ground has changed: what stands on it, its square of painted ground and the small map are worked out again
function hTileRedo(o) { const C = HC, key = (((o / C.tw) | 0) >> 4) * 64 + ((o % C.tw) >> 4); C.things.delete(key); hChunkRedo(key); C.map = null; }   // (6.9: the old picture stays up until the new one is painted: 10-country.js)

// ---------------- the land ----------------
// the rounded square about the road at the fire (as wide as the fire's level and the town's tier make it), and a ring
// about every built border brazier while the hearth is lit. Worked out once a tick
function hClaim() {
  const S = HS, B = BALANCE_CONFIG.build, f = S ? clamp(S.fire | 0, 0, 8) : 0, t = S ? max(0, (S.tier | 0) - 1) : 0, A = HFREE.land;
  if (A && HFREE.lt === TOWN.t && HFREE.lhs === S && A.f === f && A.t === t) return A;
  const rings = []; if (S && f > 0) for (const k in S.lots) { const L = S.lots[k]; if (L.k === 'brazier' && L.lv > 0 && L.x !== undefined) rings.push([L.x, L.y - 3, B.brazier.r]); }
  const rx = B.land.rx[f] + t * B.land.tier[0], ry = min(B.land.deepest, B.land.ry[f] + t * B.land.tier[1]), key = rx + ':' + ry + ':' + rings.map(r => r[0] + ',' + r[1]).join(';');
  HFREE.lt = TOWN.t; HFREE.lhs = S; if (A && A.key === key && A.cx === hMid()) { A.f = f; A.t = t; return A; }
  return HFREE.land = { cx: hMid(), cy: B.land.cy, rx, ry, rings, key, f, t, n: B.land.round };
}
function hOnClaim(x, y, m = 0) {
  const A = hClaim(), dx = abs(x - A.cx) / (A.rx + m), dy = abs(y - A.cy) / (A.ry + m); if (dx ** A.n + dy ** A.n <= 1) return true;
  for (const r of A.rings) if (hypot(x - r[0], y - r[1]) <= r[2] + m) return true; return false;
}
// how wide the land is, in squares of the building grid (the fire's tip and its banner say)
const hLandSquares = () => round(2 * hClaim().rx / BALANCE_CONFIG.build.cell);
// how far a point lies past the land (0 on it)
function hClaimGap(x, y) {
  const A = hClaim(), dx = x - A.cx, dy = y - A.cy, q = (abs(dx / A.rx) ** A.n + abs(dy / A.ry) ** A.n) ** (1 / A.n); let g = q <= 1 ? 0 : hypot(dx, dy) * (1 - 1 / q);
  for (const r of A.rings) g = min(g, max(0, hypot(x - r[0], y - r[1]) - r[2])); return g;
}
// (8.6) what a border brazier with its foot at (x, y) would add to the land: the squares of the building grid in its
// ring, on the country, that neither the land nor a brazier lit or going up holds already. { n, cells: [[x, y] centres] }
function hBrazierGain(x, y) {
  const B = BALANCE_CONFIG.build, c = B.cell, r = B.brazier.r, cy = y - 3, [rn, rs] = B.street, m = hMid(), cells = [], up = [];
  for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'brazier' && !(L.lv > 0) && L.x !== undefined) up.push([L.x, L.y - 3]); }
  for (let gx = m + ceil((x - r - m) / c) * c; gx <= x + r; gx += c) for (const [y0, d] of [[rn - c / 2, -1], [rs + c / 2, 1]]) for (let gy = y0; d < 0 ? gy >= cy - r : gy <= cy + r; gy += d * c) {
    if (hypot(gx - x, gy - cy) > r || !hInCountry(gx, gy, 0) || hOnClaim(gx, gy) || up.some(q => hypot(gx - q[0], gy - q[1]) <= r)) continue; cells.push([gx, gy]);
  }
  return { n: cells.length, cells };
}
// its count as the ghost and its tip say it: green with the squares, red where it adds none
const hBrazierSay = n => n > 0 ? ['+' + n + (n === 1 ? ' square' : ' squares'), HUI.good] : ['+0: too close to the land\'s heart', HUI.bad];
// each tick: the walls stand just outside the land, and so many ways may be looked for
function hClaimFix() {
  const A = hClaim(); HFREE.rt = BALANCE_CONFIG.route.perTick; if (HFREE.fixed === A.key) return;
  HFREE.fixed = A.key; hWallFix();
}

// ---------------- the walls' lines ----------------
// The walls stand just outside the land. But no building stands in a wall: where the land's edge runs through one, or hard
// by it (it was put down in a brazier's ring before the land came out so far, or before there was a wall, or it has been
// raised wider since), that whole side stands further out, past it, with its corners and its gate, and it comes in again
// when the building is gone or the land has grown past it. Nothing of this is kept with the town: it is worked out from
// the lots and the land, whenever the land changes (hClaimFix) and whenever the ground is read again (7-raids.js
// hWallBlocks). A line goes by its number: 0 the west side's x, 1 the north run's y, 2 the east side's x, 3 the south run's y.
// which of the lines q run through a box, or nearer to it than m ([across the screen, up or down it])
const hWallOn = (b, q, m) => { const g = [b[0] - m[0], b[1] - m[1], b[2] + m[0], b[3] + m[1]]; return [0, 1, 2, 3].filter(i => { const a = i & 1, z = 1 - a; return g[a] < q[i] && g[a + 2] > q[i] && g[z] < q[z + 2] && g[z + 2] > q[z]; }); };
// where line i stands once it has gone past a box; null if that is further out than a wall ever stands
const hWallPast = (b, i) => { const W = BALANCE_CONFIG.build.wall, v = b[i] + (i < 2 ? -1 : 1) * W.near[i & 1], far = i & 1 ? W.far[i === 1 ? 1 : 2] : hMid() + (i - 1) * W.far[0]; return (i < 2 ? v < far : v > far) ? null : v; };
// the four lines worked out: HWALL.n and .s, and in .w and .e how much further out than the land's own edge the two sides
// stand. Past one building there may be the next, so they are looked at again until nothing stands in them; it makes no
// difference which lot is asked first. The old street's plots lie inside every wall there can be and are not asked, and a
// fence or a dry-stone wall runs up to the town's wall and on: the wall does not move for one
function hWallFix() {
  const A = hClaim(), S = HS, mid = hMid(), c = BALANCE_CONFIG.build.cell, W = BALANCE_CONFIG.build.wall, at = [mid - A.rx - 8, round(A.cy - A.ry - 10), mid + A.rx + 8, round(A.cy + A.ry + 10)], P = []; let q = at, more = 1;
  for (const k in S.lots) { const L = S.lots[k], D = HB[L.k]; if (L.x !== undefined && D && !D.run) P.push(hLotBox(k)); }
  { const o = S.sanct && !S.sanct.lit && hSanctAt('oldfire'); if (o) P.push([o.x - c / 2, o.y - c, o.x + c / 2, o.y]); }   // (the sanctuary's old brazier, cold still, on the ground it will have when it burns: 48-sanctuary.js)
  while (more) { more = 0; const n = q.slice(); for (const b of P) for (const i of hWallOn(b, q, b[2] - b[0] > c ? W.wide : W.small)) { const v = hWallPast(b, i); if (v !== null && (i < 2 ? v < n[i] : v > n[i])) { n[i] = v; more = 1; } } q = n; }
  HWALL.w = at[0] - q[0]; HWALL.n = q[1]; HWALL.e = q[2] - at[2]; HWALL.s = q[3];
}

// ---------------- what a building covers ----------------
// the squares a kind covers at a level, [across, deep]: as BALANCE_CONFIG has it, or as many more across as its picture
// is wider (a building raised wider must have room beside it to grow)
function hFoot(kind, lv, seed) {
  const B = BALANCE_CONFIG.build, F = B.footprint[kind] || B.footprint.other; if (!HB[kind]) return F;
  const s = hearthSprite(kind, max(1, lv | 0), seed | 0); return [max(F[0], ceil((s.w - 6) / B.cell)), F[1]];
}
// the ground a lot covers, [x0, y0, x1, y1], its front edge on the line it stands on; at a level (else at the level it
// stands at, or is being raised to)
function hLotBox(key, lv) {
  const L = HS.lots[key], [x, y] = hLotAt(key), c = BALANCE_CONFIG.build.cell; if (!L) return [x - 30, y - 30, x + 30, y];
  // (a lot of the old street was laid out to fit its plot at every level: the room it will grow into is kept for it)
  const old = L.x === undefined, [fw, fd] = hFoot(L.k, old ? HB[L.k].lv.length : lv || max(1, L.lv + (L.up ? 1 : 0)), L.seed); let y0 = y - fd * c;
  if (old && key !== HKEEP && hKeyRow(key) === 's') y0 = max(y0, HPLAN.r1 + 4);   // (an old yard by the road stops short of it)
  return [x - fw * c / 2, y0, x + fw * c / 2, y];
}
// a lot's ground with the strip in front of it (and a little either side) where no tree may stand to hide it
function hApron(b) { const A = BALANCE_CONFIG.build.apron; return [b[0] - A.side, b[1], b[2] + A.side, b[3] + A.front]; }
// an old ruin's stones, where the street's plots were
function hRuinBox(key) { const s = hearthSprite('ruin', 0, HS.ruins[key] % 7), x = hLotPx(hKeyI(key)), y = HPLAN.n; return [x - s.w / 2, y - min(s.h, 26), x + s.w / 2, y]; }
// which way a lot lies from the fire (-1 west, 1 east), and a number for it that no other lot has
const hLotSide = key => hLotAt(key)[0] < hMid() ? -1 : 1;
const hLotNum = key => key[0] === 'b' ? 100 + (parseInt(key.slice(1), 10) | 0) : hKeyI(key) | 0;
// where a kind would go with the pointer at (mx, my): its squares on the grid, about the pointer. [x, y]: its foot.
// Pointing on the far side of the road's middle puts it on the far side, its front on the grid run back from the road's
// near edge (and never over the road); pointing on the near side puts it on the near side, its back on the grid run
// down from the road's far edge
function hGridAt(kind, mx, my, seed, lv) {
  const B = BALANCE_CONFIG.build, c = B.cell, [fw, fd] = hFoot(kind, lv || 1, seed), gx = hMid() - c / 2, [rn, rs] = B.street;   // (lv: a building being moved, at the level it stands at)
  const x0 = gx + round((mx - fw * c / 2 - gx) / c) * c;
  const y1 = my < (rn + rs) / 2 ? min(rn, rn + round((my + fd * c / 2 - rn) / c) * c) : max(rs, rs + round((my - fd * c / 2 - rs) / c) * c) + fd * c;
  return [x0 + fw * c / 2, y1];
}

// ---------------- whether it may go there ----------------
// what the town must have before a kind can be laid out at all ('' if nothing). lack: whether being short counts
function hKindWhy(kind, lack) {
  const S = HS, D = HB[kind], B = BALANCE_CONFIG.build; if (!D) return 'not here'; if (!hCraftKnown(kind)) return hCraftWhy(kind);   /* (U.1: its plan first: 98-craft.js) */ if (S.fire < D.fire) return hNeedFire(D.fire);
  const wit = hWitWhy(kind); if (wit) return wit;
  // (the sanctuary's old brazier, rekindled, is the town's over and above what the fire keeps: 48-sanctuary.js)
  let n = 0; for (const k in S.lots) if (S.lots[k].k === kind && !(kind === 'brazier' && hSanctOld(S.lots[k]))) n++;
  if (D.one && n) return 'the town has one';
  if (kind === 'brazier') { const m = B.brazier.most[clamp(S.fire, 0, 8)]; if (n >= m) return 'the fire keeps ' + m + ' lit at most: raise it for more'; }
  if (kind === 'campfire' && n >= B.wayfire.most) return B.wayfire.most + ' wayfires at most';
  const short = lack !== false && hLack(D.lv[0].c); return short ? 'not enough ' + short : '';
}
// whether the ground in a box will take a kind ('' if it will). skip: a lot not to count (the one being raised in place);
// grow: it is that one, raised wider. Fills HFREE.chk: the tiles of wood to fell, the ruins to clear, the tiles that will not do
function hSpotWhy(kind, box, skip, grow) {
  const S = HS, B = BALANCE_CONFIG.build, C = HC, chk = HFREE.chk, [x0, y0, x1, y1] = box, mx = (x0 + x1) / 2;
  // where: on the land; a brazier within reach of it; a wayfire where the warden stands
  if (!grow) {
    if (kind === 'campfire') { const u = HU.cmd; if (!u || hypot(u.x - mx, u.y - y1) > B.wayfire.near) return 'too far from you: a wayfire is lit near where you stand'; }
    else if (kind === 'brazier') { if (hClaimGap(mx, y1) > B.brazier.reach) return 'too far past the land: set it nearer the walls'; }
    else for (const [px, py] of [[x0 + 2, y0 + 2], [x1 - 2, y0 + 2], [x0 + 2, y1 - 2], [x1 - 2, y1 - 2], [mx, (y0 + y1) / 2]]) if (!hOnClaim(px, py)) return 'outside the land: raise the fire, or light a border brazier';
  }
  // the country under it: no water, rock or bog, and the road kept clear. Trees are felled first: those under it, and
  // those just in front of it that would hide it (its apron)
  let why = ''; const ap = hApron(box), i0 = (floor(ap[0]) - C.x0) >> 4, i1 = (ceil(ap[2]) - 1 - C.x0) >> 4, j0 = (floor(ap[1]) - C.y0) >> 4, j1 = (ceil(ap[3]) - 1 - C.y0) >> 4;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = C.x0 + i * 16 + 8, cy = C.y0 + j * 16 + 8, on = cx > x0 - 8 && cx < x1 + 8 && cy > y0 - 8 && cy < y1 + 8;   // (a tile under it, not only in its apron)
    if (i < 0 || j < 0 || i >= C.tw || j >= C.th) { if (on) why = why || 'off the edge of the country'; continue; }
    const o = j * C.tw + i, k = C.k[o], w = !on ? '' : k === HK.water || k === HK.bridge ? 'water' : k === HK.rock ? 'too steep: rock' : k === HK.marsh ? 'too wet: bog' : k === HK.road ? 'the road is kept clear' : '';
    if (w) { chk.bad.push(o); why = why || w; } else if (k === HK.wood && (on || (cx > ap[0] && cx < ap[2] && cy > ap[1] && cy < ap[3]))) chk.fell.push(o);
  }
  if (why) return why;
  // the ground kept clear about the hearth, the walls and gates, the places of the wild, and every other building (with
  // the step before its door)
  const mid = hMid(); for (const n in B.kept) { if (B.keptFrom[n] && S.fire < B.keptFrom[n]) continue; const q = B.kept[n]; if (hBoxHit(box, [mid + q[0], q[1], mid + q[2], q[3]])) return HKEPT[n] + ' is kept clear'; }   // (keptFrom: the market place waits for the market)
  // (seen from the front nothing new stands up against a wall or in the side of one: what is wider than a square keeps a
  // few steps off. A building raised wider is not held back by one: the wall goes round it, as far out as a wall can go)
  if (hWallLv() && hWallOn(box, hWallQ(), grow || x1 - x0 <= B.cell ? B.wall.small : B.wall.near).some(i => !grow || hWallPast(box, i) === null)) return 'the wall is in the way';
  for (const b of C.blocks) if (!b.lot && !(grow && (b.pal || b.g)) && hBoxHit(box, [b.x0, b.y0, b.x1, b.y1])) return b.wall || b.g ? 'the wall is in the way' : 'something stands here';
  // (with the step before each door kept: two decorations need none between them, 58-decor.js)
  const dec = !!HB[kind].decor, [fw0, fd0] = hFoot(kind, 1, 0), small = fw0 <= B.step.upTo && fd0 <= B.step.upTo;
  // (room to breathe: a new building of three squares or more keeps a gap beside and behind it to the next, and a small one
  // to a big one; not a decoration or a fence, and not a building raised in place: BALANCE_CONFIG.space.gap)
  const bigK = k => { const f = hFoot(k, 1, 0); return f[0] > B.step.upTo || f[1] > B.step.upTo; }, gapOk = !grow && !dec && !HB[kind].run, me = bigK(kind), GAP = BALANCE_CONFIG.space.gap;
  for (const k in S.lots) { if (k === skip) continue; const b = hLotBox(k), o = HB[S.lots[k].k], m = dec && o.decor ? 0 : small ? B.step.small : B.step.big, g = gapOk && !o.decor && !o.run && (me || bigK(S.lots[k].k)) ? GAP : 0; if (hBoxHit([x0 - g, y0 - g, x1 + g, y1 + m], [b[0], b[1], b[2], b[3] + m])) { const nm = hDef(S.lots[k]).n.toLowerCase(); return grow ? 'no room to grow: the ' + nm + ' is in the way' : 'too close to the ' + nm; } }   // (called what its own card calls it)
  for (const k in S.ruins) if (!S.lots[k] && hBoxHit(box, hRuinBox(k))) chk.ruin.push(k);
  return '';
}
// why a kind cannot be put down with its foot at (x, y) ('' if it can). o.seed: its look; o.skip, o.lv: a lot raised in
// place to that level (only its room to grow is asked); o.move, o.lv: a lot of that level being moved (the ground is
// asked as for anything new, where it stands now not counted; it is already the town's, and paid for: 59-construct.js)
function hFreeWhy(kind, x, y, o) {
  const c = BALANCE_CONFIG.build.cell, grow = !!(o && o.skip), mv = !!(o && o.move); HFREE.chk = { fell: [], ruin: [], bad: [], box: null };
  if (!HB[kind] || !HC.k) return 'not here';
  const [fw, fd] = hFoot(kind, (o && o.lv) || 1, o && o.seed), box = HFREE.chk.box = [x - fw * c / 2, y - fd * c, x + fw * c / 2, y];
  const kw = grow || mv ? '' : hKindWhy(kind, false); if (kw) return kw;
  const sw = hSpotWhy(kind, box, grow ? o.skip : mv ? o.move : null, grow); if (sw) return sw;
  const short = grow || mv ? '' : hLack(HB[kind].lv[0].c); return short ? 'not enough ' + short : '';
}
// a lot about to be raised a level: whether its picture, wider, has the room
// (HFREE.chk is left with what would be felled for it: nothing, unless it grows wider)
function hGrowWhy(key) {
  const L = HS.lots[key]; HFREE.chk = { fell: [], ruin: [], bad: [], box: null };
  if (!L || L.x === undefined || !HB[L.k].lv[L.lv]) return '';   // (a lot of the old street has its room kept: hLotBox)
  const now = hFoot(L.k, max(1, L.lv), L.seed), nx = hFoot(L.k, L.lv + 1, L.seed); if (nx[0] <= now[0]) return '';
  const [x, y] = hLotAt(key); return hFreeWhy(L.k, x, y, { skip: key, lv: L.lv + 1, seed: L.seed });
}
// put one down with its foot at (x, y): paid for, its ground marked for felling, any ruin under it cleared for its stone.
// Gives the new lot's key, or null
function hBuildAt(kind, x, y, seed) {
  if (!onlineCanBuild()) return null; x = round(x); y = round(y); seed = seed === undefined ? (Math.random() * 97) | 0 : seed | 0;
  if (hFreeWhy(kind, x, y, { seed })) { sfx('deny'); return null; }
  const S = HS, chk = HFREE.chk, key = kind === 'keep' ? HKEEP : 'b' + (S.lid = (S.lid | 0) + 1);
  hPay(HB[kind].lv[0].c, 'building the ' + HB[kind].lv[0].n.toLowerCase()); S.lots[key] = { k: kind, lv: 0, up: 1, b: 0, seed, acc: 0, x, y }; S.queue.push(key);
  if (chk.ruin.length) { for (const r of chk.ruin) delete S.ruins[r]; if (hAdd('stone', BALANCE_CONFIG.build.ruin.stone * chk.ruin.length, x)) hSay('Old stone, pulled out of the ruin. It will serve again.'); }
  if (chk.fell.length) hFellAdd(chk.fell, key);
  sfx('place', 0); hDirty(); return key;
}

// ---------------- felling ----------------
// A mark is [the tile as it lies from the hearth, the lot it is cleared for (or 0: marked with CLEAR TREES)]. The marks of
// the buildings being worked are cut first; a lot does not rise while its ground still has trees on it
function hFellAdd(tiles, key) {
  const S = HS;
  for (const o of tiles) { if (HFREE.fell.has(o)) { if (key) { const r = hTref(o), e = S.fell.find(q => q[0] === r); if (e && !e[1]) e[1] = key; } continue; } HFREE.fell.add(o); S.fell.push([hTref(o), key || 0]); }
  hFellWaitSet();
}
function hFellWaitSet() { HFREE.wait = new Set(HS.fell.filter(e => e[1]).map(e => e[1])); }
const hFellWait = key => HFREE.wait.has(key);
function hFellDrop(e) { const S = HS, i = S.fell.indexOf(e); if (i >= 0) S.fell.splice(i, 1); HFREE.fell.delete(hTo(e[0])); hFellWaitSet(); }
// the mark being cut now: those of a building being worked first (the first few of the queue, in its order, or the one the
// warden builds at: 91-builders.js), then those for no building. A building still waiting its turn keeps its trees till then
function hFellNow() {
  const S = HS; if (!S.fell.length) return null; const q = hQueue(), on = hSites(), wk = hWardenSite();
  for (const k of q) if (on.includes(k) || k === wk) { const e = S.fell.find(m => m[1] === k); if (e) return e; }
  return S.fell.find(m => !m[1] || !q.includes(m[1])) || null;
}
// a tile of wood cut: grass and stumps from now on (felled: by hand, and the wood goes to the store)
function hCutTile(o, felled) {
  const S = HS, C = HC; if (HFREE.cut.has(o)) return; HFREE.cut.add(o); S.cut.push(hTref(o)); C.k[o] = HK.grass; hTileRedo(o);
  if (!felled) return; const x = hTileX(o), y = hTileY(o), u = HU.cmd;
  hAdd('wood', BALANCE_CONFIG.build.clear.wood, x); hFx('dust', x, y, { life: 16 }); hFeelChipsOf(x, y - 6, 'wood', 5);
  if (u && abs(u.x - x) < 300 && abs(u.y - y) < 200) sfx('brk', 30);
}
// each tick: the mark being cut comes down by so much (you at 1, and each feller at it 1 more); where it is, for the fellers
function hFellTick() {
  const S = HS, E = hFellNow(), n = HFREE.fellN; HFREE.fellN = 0; HFREE.fspot = null; if (!E) return;
  const o = hTo(E[0]); if (o < 0 || HC.k[o] !== HK.wood) { hFellDrop(E); S.fellB = 0; return; }   // (gone already)
  HFREE.fspot = [hTileX(o), hTileY(o) + 4, o];
  S.fellB = (S.fellB || 0) + (1 + n) / BALANCE_CONFIG.build.clear.ticks; if (S.fellB < 1) return;
  S.fellB = 0; hFellDrop(E); hCutTile(o, true);
}
// one of the idle folk at the tree being cut (n: which of them): round its trunk, and the axe
function hFeller(f, at, n) {
  const x = at[0] + (n & 1 ? -1 : 1) * (8 + (n >> 1) * 5), y = at[1] + (n % 3) - 1; hGo(f, x, y); f.tool = 'flint_axe'; f.fellT = TOWN.t;
  if (!hStep(f, .6)) return; f.act = 'chop'; f.face = at[0] >= f.x ? 1 : -1; HFREE.fellN++; hWorkBeat(f, at[0], at[1] - 1);
}
// CLEAR TREES: the wood in the three by three tiles about a point is marked for felling, on the land only. undo: the marks
// made there with CLEAR TREES are taken off. Gives how many changed
function hClearAt(x, y, undo) {
  const C = HC, S = HS, B = BALANCE_CONFIG.build.clear; if (!C.k) return 0; const i = (x - C.x0) >> 4, j = (y - C.y0) >> 4, at = [];
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const I = i + a, J = j + b; if (I >= 0 && J >= 0 && I < C.tw && J < C.th) at.push(J * C.tw + I); }
  if (undo) { let n = 0; for (const o of at) { const r = hTref(o), e = S.fell.find(q => q[0] === r && !q[1]); if (e) { hFellDrop(e); n++; } } return n; }
  const add = at.filter(o => C.k[o] === HK.wood && !HFREE.fell.has(o) && hOnClaim(hTileX(o), hTileY(o), 8)), room = B.most - S.fell.length;
  if (!add.length) return 0; if (room <= 0) { if (HFREE.sndT < TOWN.t) { HFREE.sndT = TOWN.t + 60; sfx('deny'); hSay('Enough is marked for now: let them cut that first.'); } return 0; }
  hFellAdd(add.slice(0, room), 0); if (HFREE.sndT < TOWN.t) { HFREE.sndT = TOWN.t + 8; sfx('ui'); } return min(room, add.length);
}

// ---------------- worn ground ----------------
// A count for each tile of the town's ground (HPLAN's box): one more each time someone walks onto it, a little less as
// time passes. At paths.faint a track shows, at paths.worn a path; the way-finder holds them cheaper, and feet are quicker on them
function hWearInit() {
  const C = HC, S = HS; HFREE.wi0 = max(0, (hMid() - HPLAN.half - C.x0) >> 4); HFREE.wj0 = max(0, (HPLAN.top - C.y0) >> 4);
  HFREE.ww = min(C.tw - HFREE.wi0, ((HPLAN.half * 2) >> 4) + 1); HFREE.wh = min(C.th - HFREE.wj0, ((HPLAN.bot - HPLAN.top) >> 4) + 1);
  const n = HFREE.ww * HFREE.wh, W = S.wear; HFREE.wear = new Float32Array(n); HFREE.wl = new Uint8Array(n); HFREE.wk = new Uint8Array(n);
  if (W && W.w === HFREE.ww && W.h === HFREE.wh && typeof W.s === 'string' && W.s.length === n) for (let q = 0; q < n; q++) HFREE.wear[q] = max(0, HWEAR_ABC.indexOf(W.s[q]));
  if (!HFREE.ck || HFREE.ck.length !== C.tw * C.th) HFREE.ck = new Float32Array(C.tw * C.th); HFREE.ck.fill(1);
  const m = mk(HFREE.ww * 16, HFREE.wh * 16); HFREE.wcv = m[0]; HFREE.wg = null; HFREE.wimg = null;
  hPaveSet();   // (the squares the town has paved: 58-decor.js)
  for (let q = 0; q < n; q++) hWearLvSet(q); HFREE.wg = m[1]; for (let q = 0; q < n; q++) hWearPaint(q);   // (every tile's wear first: a tile is painted by its neighbours' too)
}
const hWearQ = o => { if (!HFREE.wear) return -1; const i = (o % HC.tw) - HFREE.wi0, j = ((o / HC.tw) | 0) - HFREE.wj0; return i >= 0 && j >= 0 && i < HFREE.ww && j < HFREE.wh ? j * HFREE.ww + i : -1; };
function hWearAdd(o) { const q = hWearQ(o); if (q < 0) return; const W = HFREE.wear; W[q] = min(BALANCE_CONFIG.paths.most, W[q] + 1); hWearLvSet(q); }
// how worn a tile is: 0 ground, 1 a track, 2 a path (a paved square is walked as a path: 58-decor.js)
const hWearLv = o => { const q = hWearQ(o); return q < 0 ? 0 : HFREE.wl[q]; };
function hWearLvSet(q) {
  const P = BALANCE_CONFIG.paths, v = HFREE.wear[q], pv = !!HFREE.pave && HFREE.pave.has(q), l = pv || v >= P.worn ? 2 : v >= P.faint ? 1 : 0, o = (HFREE.wj0 + ((q / HFREE.ww) | 0)) * HC.tw + HFREE.wi0 + q % HFREE.ww;
  // (where a trail or a door's path runs the ground is painted as that already, so no worn earth is laid over it: 79-trails.js)
  const pk = pv ? 3 : HC.tk && HC.tk[o] === 2 ? 0 : l; if (HFREE.wl[q] === l && HFREE.wk[q] === pk) return;
  HFREE.wl[q] = l; HFREE.wk[q] = pk; HFREE.ck[o] = P.cost[l]; if (!HFREE.wg) return;
  const i = q % HFREE.ww, j = (q / HFREE.ww) | 0; for (let b = max(0, j - 1); b <= min(HFREE.wh - 1, j + 1); b++) for (let a = max(0, i - 1); a <= min(HFREE.ww - 1, i + 1); a++) hWearPaint(b * HFREE.ww + a);
}
// a tile of the worn ground drawn afresh: setts, where they are laid (3); else bare earth, as much as its own wear and
// that of the tiles about it have it, so that one runs into the next, slantwise too: a scatter of it for a track, closed
// for a path. It runs up to a road, a trail or setts beside it, and spills nothing over from them onto the grass
function hWearPaint(q) {
  const g = HFREE.wg, F = HFREE; if (!g) return; const ww = F.ww, i = q % ww, j = (q / ww) | 0, gx = (F.wi0 + i) * 16, gy = (F.wj0 + j) * 16, C = HC;
  const im = F.wimg || (F.wimg = g.createImageData(16, 16)), a = im.data, D = F.dirt || (F.dirt = HPAL.dirt.map(hRgb));
  if (F.wk[q] === 3) { hPavePaint(a, gx, gy); g.putImageData(im, i * 16, j * 16); return; }
  const hard = q => { const o = (F.wj0 + ((q / ww) | 0)) * C.tw + F.wi0 + q % ww; return F.wk[q] === 3 || (C.tk && C.tk[o] === 2) || C.k[o] === HK.road || C.k[o] === HK.bridge; }, me = hard(q), W = []; let any = 0;
  for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const I = i + c, J = j + b, n = J * ww + I, v = I < 0 || J < 0 || I >= ww || J >= F.wh ? 0 : !me && (b || c) && hard(n) ? F.wl[q] : F.wl[n]; W.push(v); any |= v; }
  if (!any || (F.wk[q] === 0 && F.wl[q])) { g.clearRect(i * 16, j * 16, 16, 16); return; }   // (nothing worn here; or a trail's own ground)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const p = (y * 16 + x) * 4, n = hh((gx + x) >> 1, (gy + y) >> 1, 61), u = (x - 7.5) / 16, v = (y - 7.5) / 16, su = u < 0 ? 0 : 2, sv = v < 0 ? 0 : 6, ku = abs(u), kv = abs(v);
    const mix = m => (W[4] >= m ? (1 - ku) * (1 - kv) : 0) + (W[3 + su] >= m ? ku * (1 - kv) : 0) + (W[sv + 1] >= m ? (1 - ku) * kv : 0) + (W[sv + su] >= m ? ku * kv : 0);
    const path = mix(2) > .42 + (n - .5) * .3, on = path || n < (mix(1) - .3) * .85;
    if (!on) { a[p + 3] = 0; continue; } const m = hh(gx + x, gy + y, 62), c = D[m < .3 ? 2 : m < .75 ? 3 : 4]; a[p] = c[0]; a[p + 1] = c[1]; a[p + 2] = c[2]; a[p + 3] = path ? 210 : 130;
  }
  g.putImageData(im, i * 16, j * 16);
}
// (as it is kept: one letter a tile)
function hWearSave() {
  if (!HFREE.wear || HFREE.lhs !== HS) return HS.wear || null; let s = ''; const W = HFREE.wear;
  for (let q = 0; q < W.length; q++) s += HWEAR_ABC[clamp(round(W[q]), 0, HWEAR_ABC.length - 1)];
  return { w: HFREE.ww, h: HFREE.wh, s };
}
function hWearDraw(c) { if (HFREE.wcv && HC.k && HFREE.lhs === HS) c.drawImage(HFREE.wcv, HC.x0 + HFREE.wi0 * 16, HC.y0 + HFREE.wj0 * 16); }

// ---------------- walking round what stands ----------------
// One step toward (e.tx, e.ty) for one of the town's people: straight where the way is open the whole way, else along a
// way found over the tiles (only so many are looked for each tick: the rest go straight a moment longer). True once
// there; null where there is no country to walk (the old street walk is used). Each tile walked onto is worn a little
function hRoute(e, sp) {
  const C = HC; if (!C.k || !HFREE.ck) return null; const tx = e.tx, ty = e.ty;
  if (abs(tx - e.x) <= 1.5 && abs(ty - e.y) <= 1) return true;
  let R = e.rt; if (R && (R.g !== HFREE.gen || hypot(R.tx - tx, R.ty - ty) > 14)) R = e.rt = null;
  if (!R) {
    if (hWalkLine(e.x, e.y, tx, ty, true, 0)) R = e.rt = { tx, ty, g: HFREE.gen, p: null, i: 0 };
    else if (HFREE.rt > 0) { HFREE.rt--; const p = hPath(e.x, e.y, tx, ty, { light: true, most: BALANCE_CONFIG.route.most }); R = e.rt = { tx, ty, g: HFREE.gen, p: p && p.length > 1 ? p : null, i: 0 }; }
  }
  let gx = tx, gy = ty;
  if (R) { R.tx = tx; R.ty = ty; if (R.p) { const P = R.p, sh = ((e.seed | 0) % 5) - 2; while (R.i < P.length - 1 && hypot(P[R.i][0] + sh - e.x, P[R.i][1] + sh - e.y) < 3) R.i++; if (R.i < P.length - 1) { gx = P[R.i][0] + sh; gy = P[R.i][1] + sh; } } }
  const o0 = hTileOf(e.x, e.y), k = BALANCE_CONFIG.paths.speed[hWearLv(o0)], mx = gx - e.x, my = gy - e.y, d = hypot(mx, my), st = min(d, sp * k);
  if (d > .01) { e.x += mx / d * st; e.y += my / d * st; if (abs(mx) > .3) e.face = mx > 0 ? 1 : -1; }
  e.mv = abs(my) > abs(mx) * 1.5 ? 2 : 1; e.ph += sp * .42;
  const o = hTileOf(e.x, e.y); if (o !== e.wo) { e.wo = o; if (!e.paw) hWearAdd(o); }   // (paw: a dog's feet wear nothing: 56-fireside.js)
  return false;
}

// ---------------- each tick, and a town opened ----------------
function hFreeTick() {
  hFellTick();
  // a wayfire: whoever of yours rests by it mends
  if (TOWN.t % 60 === 0) { const S = HS, k = BALANCE_CONFIG.build.wayfire.heal; for (const key in S.lots) { const L = S.lots[key]; if (L.k !== 'campfire' || L.lv < 1 || L.x === undefined) continue; for (const u of HU.list) if (u.team === 0 && !u.dead && u.st !== 'down' && u.hp < u.maxhp && abs(u.x - L.x) < 40 && abs(u.y - L.y) < 28) { u.hp = min(u.maxhp, u.hp + k); if (u.onScreen) hFx('spark', u.x, u.y - 12, { life: 10 }); } } }
  hWearFade();
}
// worn ground grows over again (in a friend's town too: 99-alive.js)
function hWearFade() {
  const P = BALANCE_CONFIG.paths; if (HFREE.wear && TOWN.t % P.fadeEvery === 0) { const W = HFREE.wear; for (let q = 0; q < W.length; q++) if (W[q] > 0) { W[q] *= P.fade; if (W[q] < .05) W[q] = 0; hWearLvSet(q); } }
}
// the world has just opened (its country made): the felled and the marked, as tiles of this country, and any felled in
// a town opened before put back as it grew; the worn ground; the walls fitted to the land
function hFreeBegin() {
  const S = HS, C = HC; HFREE.land = null; HFREE.lhs = null; HFREE.fixed = ''; HFREE.gen++; HFREE.fellN = 0; HFREE.fspot = null; hClaimFix();
  const old = HFREE.cut; HFREE.cut = new Set(); for (const r of S.cut) { const o = hTo(r); if (o >= 0) HFREE.cut.add(o); }
  for (const o of old) if (!HFREE.cut.has(o) && o < C.k.length) { C.k[o] = hKindPx((o % C.tw) * 16 + 8, ((o / C.tw) | 0) * 16 + 8, C.sites); hTileRedo(o); }
  for (const o of HFREE.cut) if (C.k[o] !== HK.grass) { C.k[o] = HK.grass; hTileRedo(o); }
  { const was = HFREE.burnt; HFREE.burnt = new Set(); for (const r of S.burnt || []) { const o = hTo(r); if (o >= 0) HFREE.burnt.add(o); } for (const o of was) if (!HFREE.burnt.has(o) && o < C.k.length) hTileRedo(o); for (const o of HFREE.burnt) if (!was.has(o)) hTileRedo(o); }   // (the trees lightning has burned: 65-weather.js)
  HC.lit = -1; hCountryTown();   // (the street as wide as the town now is, before the marks on its wood are read back: 10-country.js lays the country out as it first was)
  HFREE.fell = new Set(); S.fell = S.fell.filter(e => { const o = hTo(e[0]); if (o < 0 || HFREE.fell.has(o) || C.k[o] !== HK.wood) return false; if (e[1] && !S.lots[e[1]]) e[1] = 0; HFREE.fell.add(o); return true; }); hFellWaitSet();
  for (const o of HFREE.under) hTileRedo(o); HFREE.under = new Set(); hWearInit();
}
// (from the town's own save: hearthLoad)
function hFreeLoad(S, d) {
  if (Array.isArray(d.cut)) S.cut = d.cut.filter(r => Number.isInteger(r) && r > 0).slice(0, 20000);
  if (Array.isArray(d.burnt)) S.burnt = d.burnt.filter(r => Number.isInteger(r) && r > 0).slice(0, 6000);
  if (Array.isArray(d.mud)) { S.mud = clamp(num(d.mud[0], 0), 0, 1); S.dry = clamp(num(d.mud[1], 0), 0, 9); }   // (how wet the ground is, and how long it has been dry: 65-wet-ground.js)
  if (Array.isArray(d.fell)) S.fell = d.fell.filter(e => Array.isArray(e) && Number.isInteger(e[0])).slice(0, BALANCE_CONFIG.build.clear.most + 400).map(e => [e[0], typeof e[1] === 'string' ? e[1] : 0]);
  if (d.wear && typeof d.wear === 'object' && typeof d.wear.s === 'string') S.wear = { w: d.wear.w | 0, h: d.wear.h | 0, s: d.wear.s };
  S.lid = max(S.lid | 0, d.lid | 0); for (const k in S.lots) if (k[0] === 'b') S.lid = max(S.lid, parseInt(k.slice(1), 10) | 0); S.fellB = clamp(num(d.fellB, 0), 0, 1);
}
function hFreeSave() { const S = HS; return { cut: S.cut, burnt: S.burnt || [], mud: [r2(S.mud || 0), r2(S.dry || 0)], fell: S.fell, wear: hWearSave(), lid: S.lid | 0, fellB: r2(S.fellB || 0) }; }
// whether a point of the ground lies under a building put down where you liked: a lamp, a garden tree, a fence, a
// signpost or a thing of the market that stood there makes way for it (25-village.js)
function hUnderLot(x, y) {
  const F = HFREE; if (F.ulg !== F.gen || F.ulh !== HS) { F.ulg = F.gen; F.ulh = HS; F.ul = []; for (const k in HS.lots) if (HS.lots[k].x !== undefined) F.ul.push(hLotBox(k)); }
  for (const b of F.ul) if (x > b[0] && x < b[2] && y > b[1] && y <= b[3]) return true; return false;
}
// the tiles under every building (nothing grows or lies there); any that changed are drawn again
function hUnderSet(boxes) {
  const C = HC, U = new Set();
  for (const b of boxes) { const i0 = max(0, (floor(b[0]) - C.x0) >> 4), i1 = min(C.tw - 1, (ceil(b[2]) - C.x0) >> 4), j0 = max(0, (floor(b[1]) - C.y0) >> 4), j1 = min(C.th - 1, (ceil(b[3]) - C.y0) >> 4);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = C.x0 + i * 16 + 8, cy = C.y0 + j * 16 + 8; if (cx > b[0] && cx < b[2] && cy > b[1] && cy < b[3] + 4) U.add(j * C.tw + i); } }
  for (const o of U) if (!HFREE.under.has(o)) hTileRedo(o); for (const o of HFREE.under) if (!U.has(o)) hTileRedo(o);
  HFREE.under = U;
}

// ---------------- what is seen: the land's edge, the marks, the ghost ----------------
// the edge of the land (and the braziers' rings) as a ring of pegs and a faint wash: while something is in hand. Each peg
// has a dark foot under it, so that it reads over the trees as well as over the grass. far: how far past it a frontier
// work may go (a brazier), or the reach about the warden (a wayfire)
function hClaimDraw(c, k, kind) {
  const A = hClaim(), B = BALANCE_CONFIG.build, e = 2 / A.n, sq = (v, p) => sign(v) * abs(v) ** p;
  // (a point of the edge, a of the way round: a rounded square for the land, a circle for a ring)
  const at = (cx, cy, rx, ry, a, p) => [cx + rx * sq(cos(a), p), cy + ry * sq(sin(a), p)];
  const ring = (cx, cy, rx, ry, p, col, step) => { const n = max(24, round((rx + ry) * PI / step)), Q = [];
    for (let i = 0; i < n; i++) { const q = at(cx, cy, rx, ry, i / n * TAU, p); Q.push(round(q[0]), round(q[1])); }
    c.fillStyle = 'rgba(24,14,8,.5)'; for (let i = 0; i < Q.length; i += 2) c.fillRect(Q[i] - 1, Q[i + 1] - 1, 4, 4);
    c.fillStyle = col; for (let i = 0; i < Q.length; i += 2) c.fillRect(Q[i], Q[i + 1], 2, 2); };
  const wash = (cx, cy, rx, ry, p) => { c.beginPath(); for (let i = 0; i <= 96; i++) { const q = at(cx, cy, rx, ry, i / 96 * TAU, p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.fill(); };
  c.fillStyle = 'rgba(255,211,90,.05)'; wash(A.cx, A.cy, A.rx, A.ry, e); for (const r of A.rings) wash(r[0], r[1], r[2], r[2], 1);
  const col = 'rgba(255,211,90,' + (.5 + .3 * k).toFixed(3) + ')'; ring(A.cx, A.cy, A.rx, A.ry, e, col, 5); for (const r of A.rings) ring(r[0], r[1], r[2], r[2], 1, col, 5);
  if (kind !== 'brazier' && kind !== 'campfire' && kind !== 'clear' && kind !== 'pave') for (const n in B.kept) { if (B.keptFrom[n] && HS.fire < B.keptFrom[n]) continue; const q = B.kept[n], x0 = A.cx + q[0], w = q[2] - q[0], h = q[3] - q[1]; c.fillStyle = 'rgba(226,72,59,' + (.08 + .04 * k).toFixed(3) + ')'; c.fillRect(x0, q[1], w, h); c.fillStyle = 'rgba(255,154,154,.35)'; for (let i = 0; i < w; i += 6) { c.fillRect(x0 + i, q[1], 3, 1); c.fillRect(x0 + i, q[3] - 1, 3, 1); } }   // (2.7: the grounds kept clear, tinted. Not named: 63-calm.js)
  if (kind === 'brazier') { const R = B.brazier.reach; ring(A.cx, A.cy, A.rx + R, A.ry + R, e, 'rgba(255,154,61,' + (.3 + .2 * k).toFixed(3) + ')', 9); }
  if (kind === 'campfire') { const u = HU.cmd; if (u) ring(u.x, u.y, B.wayfire.near, B.wayfire.near, 1, 'rgba(255,154,61,' + (.35 + .2 * k).toFixed(3) + ')', 9); }
}
// trees marked for felling: a notch on each, and how far along the one being cut is
function hFreeMarks(c) {
  if (!HFREE.fell.size) return; const l = TOWN.vl - 16, r = TOWN.vl + TOWN.vw + 16, t = TOWN.vt - 16, b = TOWN.vt + TOWN.vh + 16, k = ((performance.now() / 300) | 0) & 1;
  for (const o of HFREE.fell) { const x = hTileX(o), y = hTileY(o); if (x < l || x > r || y < t || y > b) continue; c.fillStyle = HUI.ink; c.fillRect(x - 3, y - 1, 7, 3); c.fillStyle = k ? '#ffd35a' : '#e8b84a'; c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2 + k, 1, 2); }
  const F = HFREE.fspot; if (F && HS.fellB > 0) { const x = F[0] - 8, y = F[1] + 4; c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, 18, 3); c.fillStyle = '#ffd35a'; c.fillRect(x, y, round(16 * clamp(HS.fellB, 0, 1)), 1); }
}
// where the thing in hand would go now: { x, y, why, chk }, worked out once for each square it is over
function hPlaceGhost() {
  const P = TOWN.place; if (!P || P.k === 'gate' || P.k === 'clear' || P.k === 'pave') return null; let [x, y] = hGridAt(P.k, TOWN.mx, TOWN.my, P.seed, P.lv);
  if (!P.move && !HB[P.k].decor && P.k !== 'brazier' && P.k !== 'campfire' && hFreeWhy(P.k, x, y, { seed: P.seed })) { const sn = hRoomSnap(P.k, x, y); if (sn) { x = sn[0]; y = sn[1]; } }   // (2.7: it snaps to the nearest place it could go)
  const key = x + ',' + y + ':' + TOWN.t;
  if (P.g && P.g.key === key) return P.g; const why = P.move ? hConMoveWhy(P, x, y) : hFreeWhy(P.k, x, y, { seed: P.seed }); return P.g = { x, y, why, chk: HFREE.chk, key, at: x + ',' + y };   // (one being moved: 59-construct.js)
}
// over the ground while it is in hand: the squares it would take, green where it will go and red where it will not;
// a notch on each tree that would come down first; and a ghost of it
function hGhostDraw(c, k) {
  const g = hPlaceGhost(); if (!g) return; const P = TOWN.place, cell = BALANCE_CONFIG.build.cell, b = g.chk.box; if (!b) return;
  const gain = P.k === 'brazier' && !P.move ? hGhostGain(c, g, k) : -1;   // (8.6: a border brazier shows the land it would add first)
  const ok = !g.why && gain !== 0, fill = ok ? 'rgba(127,201,127,' : 'rgba(226,72,59,', edge = ok ? '#9bea8f' : '#ff6b6b';
  for (let y = b[1]; y < b[3] - 1; y += cell) for (let x = b[0]; x < b[2] - 1; x += cell) { c.fillStyle = fill + (.18 + .08 * k).toFixed(3) + ')'; c.fillRect(round(x) + 1, round(y) + 1, cell - 2, cell - 2); }
  hFrame(c, round(b[0]), round(b[1]), round(b[2] - b[0]), round(b[3] - b[1]), edge, 6);
  for (const o of g.chk.bad) { c.fillStyle = 'rgba(255,107,107,.45)'; c.fillRect(hTileX(o) - 8, hTileY(o) - 8, 16, 16); }
  for (const o of g.chk.fell) { const x = hTileX(o), y = hTileY(o); c.fillStyle = '#ffd35a'; c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 2); }
  const s = hearthSprite(P.k, P.lv || 1, P.seed); c.globalAlpha = ok ? .62 + .12 * k : .38; c.drawImage(s.cv, round(g.x - s.ax), round(g.y - s.h)); c.globalAlpha = 1;
}
// (8.6) a border brazier in hand: the squares its ring would add, washed green, and the new edge as pegs where the ring
// runs past the land. No count is written over it (kept plain: 63-calm.js); the green squares and pegs say it
function hGhostGain(c, g, k) {
  if (!g.gain) g.gain = hBrazierGain(g.x, g.y); const N = g.gain, B = BALANCE_CONFIG.build, cell = B.cell, r = B.brazier.r, cy = g.y - 3, n = max(24, round(TAU * r / 5));
  c.fillStyle = 'rgba(155,234,143,' + (.1 + .05 * k).toFixed(3) + ')'; for (const [x, y] of N.cells) c.fillRect(round(x - cell / 2) + 2, round(y - cell / 2) + 2, cell - 4, cell - 4);
  for (let i = 0; i < n; i++) { const x = round(g.x + r * cos(i / n * TAU)), y = round(cy + r * sin(i / n * TAU)); if (hOnClaim(x, y)) continue; c.fillStyle = 'rgba(24,14,8,.5)'; c.fillRect(x - 1, y - 1, 4, 4); c.fillStyle = '#9bea8f'; c.fillRect(x, y, 2, 2); }
  return N.n;
}
// CLEAR TREES in hand: the square of tiles it marks
function hClearDraw(c, k) {
  const C = HC; if (!C.k) return; const i = (TOWN.mx - C.x0) >> 4, j = (TOWN.my - C.y0) >> 4, x = C.x0 + (i - 1) * 16, y = C.y0 + (j - 1) * 16;
  c.fillStyle = 'rgba(255,211,90,' + (.08 + .06 * k).toFixed(3) + ')'; c.fillRect(x, y, 48, 48); hFrame(c, x, y, 48, 48, '#ffd35a', 6);
}

// ---------------- the frontier's own: a border brazier and a wayfire ----------------
Object.assign(HDRAW, {
  // an iron bowl on a stone post; burning once it is built
  brazier(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, I = HPAL.iron; K.begin(16, 30); const by = 29, cx = 8;
    K.stone(cx - 5, by - 4, 10, 4, S, true); rc(cx - 4, by - 5, 8, 1, S[4]);
    rc(cx - 2, by - 18, 4, 13, S[2]); rc(cx - 2, by - 18, 1, 13, S[4]); rc(cx + 1, by - 18, 1, 13, S[1]); rc(cx - 3, by - 10, 6, 1, I[2]);
    rc(cx - 6, by - 22, 12, 4, I[2]); rc(cx - 6, by - 22, 12, 1, I[4]); rc(cx - 5, by - 18, 10, 1, I[1]); px(cx - 6, by - 23, I[3]); px(cx + 5, by - 23, I[3]);
    if (lv > 0) { rc(cx - 4, by - 23, 8, 1, '#ffb347'); px(cx - 2, by - 24, '#ff7a2a'); px(cx + 1, by - 24, '#ffd35a'); o.fire.push([cx, by - 23, 5]); o.glow.push([cx, by - 26, 52, 'fire']); }
    else rc(cx - 4, by - 23, 8, 1, HPAL.ash[2]);
    o.door = cx;
  },
  // a ring of stones with logs laid in it, and the fire
  campfire(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood; K.begin(22, 14); const by = 13, cx = 11;
    rc(cx - 5, by - 3, 11, 3, lv > 0 ? '#24140c' : HPAL.ash[2]);
    for (const [x, y] of [[cx - 9, by - 2], [cx - 6, by], [cx - 2, by], [cx + 2, by], [cx + 6, by], [cx + 8, by - 2], [cx - 7, by - 4], [cx + 6, by - 4], [cx - 2, by - 5], [cx + 2, by - 5]]) { rc(x, y - 1, 3, 2, S[3]); px(x, y - 1, S[5]); px(x + 2, y, S[1]); }
    K.line(cx - 4, by - 2, cx + 3, by - 6, Wd[3]); K.line(cx + 4, by - 2, cx - 3, by - 6, Wd[2]);
    if (lv > 0) { px(cx, by - 6, '#ffd35a'); px(cx - 1, by - 5, '#ff7a2a'); px(cx + 1, by - 4, '#ffb347'); o.fire.push([cx, by - 5, 4]); o.glow.push([cx, by - 7, 44, 'fire']); }
    o.door = cx;
  }
});
