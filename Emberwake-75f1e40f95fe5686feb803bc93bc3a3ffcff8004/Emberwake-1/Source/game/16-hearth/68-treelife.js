// ============================================================
//  THE HEARTH: the trees' lives.
//  A tree is not there for ever. Now and then one near you comes down (more of them in a hard wind): it tips over about
//  its foot, slowly and then all at once, and lies beside its stump. The trunk is cut up or rots away; the stump puts out
//  a sprout; the sprout is a sapling, then a young tree, and at last the tree it was. So a wood has dead trees in it and
//  growing ones. Leaves come down off the trees in view, and seeds, turning as they fall: a seed that lands on open grass
//  where nothing stands may take, and a tree grows there that the country never had (never where something stands).
//  The woodcutters fell a real tree: it comes down as their load is cut, and the loads after it are cut out of the trunk
//  where it lies, until it is used up and they fell the next. A tree the town fells for a building is seen to fall too.
//    HS.tl        a tile's life: [the tile as it lies from the hearth, stage, the day the stage began, loads left in the
//                 trunk, the way it fell, 1 if it was sown]. Stage 0 coming down, 1 down, 2 a stump, 3 a sprout, 4 a
//                 sapling, 5 young; and of a sown one 11 a sprout, 12 a sapling, 13 young, 14 grown (until it falls)
//    hBoleFell    a standing tree comes down        hBoleTick    their days, the falls, and what is in the air
//  Kept with the town (hFreeSave), so friends see the same wood; the game the town runs in decides. What is in the air is
//  each game's own, and is left out by EFFECTS: PLAIN and FPS MODE. Numbers: BALANCE_CONFIG.treelife.
// ============================================================
const HBOLE = { m: new Map(), hs: null, sig: 0, falls: [], air: [], work: {}, t: 0, airT: 0, wildT: 0 };
const HBOLE_K = { wild: { 2: 1, 3: 1, 4: 1, 5: 1, 12: 1, 13: 1, 14: 1 }, tree: { 0: 1, 1: 1 } };   // (the grown trees: what can come down, and grow again)
const HBOLE_LEAF = ['#9bcc68', '#c2e08a', '#b8c85a', '#d9c36a', '#74b04e', '#e3d98a'];   // (light, to be seen against the wood)
const hBoleIs = (kind, lv) => !!(HBOLE_K[kind] && HBOLE_K[kind][lv]);
const hBolePine = (kind, lv) => kind === 'tree' ? lv === 1 : lv === 3 || lv === 12;
Object.assign(HSWAY_K.wild, { 18: .3, 19: .8, 20: .85, 27: .7 });   // (a sprout and the young trees sway too: 67-sway.js)

// ---------------- where a tile's tree stands ----------------
// the point a tile's own thing stands at (as 10-country.js hThings has it)
function hBolePoint(o) { const C = HC, tx = o % C.tw, ty = (o / C.tw) | 0; return [round(tx * 16 + hh(tx, ty, 71) * 15 + C.x0), round(ty * 16 + hh(tx, ty, 72) * 15 + C.y0)]; }
// the tile whose own thing stands at a point (-1: no tile's does)
function hBoleTileAt(x, y) { const C = HC, tx = (x - C.x0) >> 4, ty = (y - C.y0) >> 4; if (tx < 0 || ty < 0 || tx >= C.tw || ty >= C.th) return -1; const o = ty * C.tw + tx, p = hBolePoint(o); return p[0] === x && p[1] === y ? o : -1; }
// the grown tree that stands at a tile's own point now (null: none does)
function hBoleStands(o) {
  const C = HC; if (!C.k || o < 0 || o >= C.tw * C.th) return null; const tx = o % C.tw, ty = (o / C.tw) | 0, p = hBolePoint(o);
  for (const t of hThings(tx >> 4, ty >> 4)) { if (t[0] > p[1]) break; if (t[0] === p[1] && t[1] === p[0] && hBoleIs(t[2], t[3])) return t; }
  return null;
}
const hBoleFalling = o => HBOLE.falls.some(F => F.o === o);
// can the tree that stands at a point come down: a living one, and its tile's own (42-townlife.js: the woodcutters go to those first)
const hBoleCan = (x, y, lv) => lv !== 0 && hBoleTileAt(x, y) >= 0;
// what a tree sown on a tile grows up to be
function hBoleSownKind(o) { const C = HC, tx = o % C.tw, ty = (o / C.tw) | 0; return hh(tx, ty, 79) < .3 ? 3 : hh(tx, ty, 78) < .3 ? 4 : 2; }
// the picture of a trunk lying, by how much of it is left: whole with its crown on, limbed, the last lengths of it
function hBoleDownLv(e, pine) { const L = BALANCE_CONFIG.treelife.chop.loads, n = e[3]; return n > L * .6 ? (pine ? 22 : 21) + (e[4] < 0 ? 2 : 0) : n > L * .25 ? 25 : 26; }

// ---------------- kept with the town ----------------
function hBoleSig() { const A = HS.tl; let h = A.length; for (const e of A) h = (h * 31 + e[0] * 7 + e[1] * 13 + e[3]) | 0; return h; }
// a tile's tree has changed: what stands in its square is read again (and the woodcutters look for their trees again)
function hBoleRedo(o) { const C = HC; if (o < 0) return; C.things.delete((((o / C.tw) | 0) >> 4) * 64 + ((o % C.tw) >> 4)); HTL.wk = ''; }
function hBoleSet(o, st, n, dir, sown) {
  const S = HS; let e = HBOLE.m.get(o);
  if (!e) { e = [hTref(o), st, r2(worldDays()), n | 0, dir < 0 ? -1 : 1, sown ? 1 : 0]; S.tl.push(e); HBOLE.m.set(o, e); }
  else { e[1] = st; e[2] = r2(worldDays()); e[3] = n | 0; if (dir) e[4] = dir < 0 ? -1 : 1; }
  hBoleRedo(o); HBOLE.sig = hBoleSig(); return e;
}
function hBoleDrop(o) { const S = HS, e = HBOLE.m.get(o); if (!e) return; const i = S.tl.indexOf(e); if (i >= 0) S.tl.splice(i, 1); HBOLE.m.delete(o); hBoleRedo(o); HBOLE.sig = hBoleSig(); }
// the town's trees are not as this game last had them (another town, or word of them from the game the town runs in): the
// tiles that differ are read again, and a tree it is told has just come down is seen to fall here too
function hBoleSync() {
  const S = HS, T = HBOLE, old = T.m, same = T.hs === S || !!T.hs && hCoGuest(), M = new Map(); if (!Array.isArray(S.tl)) S.tl = [];
  for (const e of S.tl) { const o = hTo(e[0]); if (o >= 0 && !M.has(o)) M.set(o, e); }
  if (!same) { T.falls.length = 0; T.air.length = 0; T.work = {}; }
  else for (const [o, e] of M) { const q = old.get(o); if (e[1] > 1 || q && q[1] <= 2 || worldDays() - e[2] > .02 || hBoleFalling(o)) continue; const t = hBoleStands(o), u = HU.cmd; if (!t) continue; T.falls.push({ o, x: t[1], y: t[0], kind: t[2], lv: t[3], seed: t[4], t: 0, dir: e[4] < 0 ? -1 : 1 }); if (u && abs(u.x - t[1]) < 460 && abs(u.y - t[0]) < 300) sfx('creak', 200); }
  T.m = M; T.hs = S; T.sig = hBoleSig();
  for (const [o, e] of M) { const q = old.get(o); if (!q || q[1] !== e[1] || q[3] !== e[3]) hBoleRedo(o); }
  for (const o of old.keys()) if (!M.has(o)) hBoleRedo(o);
}
{ const f0 = hFreeLoad; hFreeLoad = function (S, d) {
  f0(S, d);
  S.tl = Array.isArray(d.tl) ? d.tl.filter(e => Array.isArray(e) && Number.isInteger(e[0]) && e[0] > 0 && Number.isInteger(e[1])).slice(0, BALANCE_CONFIG.treelife.most).map(e => [e[0], clamp(e[1], 0, 14), num(e[2], 0), clamp(e[3] | 0, 0, 99), e[4] < 0 ? -1 : 1, e[5] ? 1 : 0]) : [];
}; }
{ const f0 = hFreeSave; hFreeSave = function () { const d = f0(); d.tl = HS.tl || []; return d; }; }

// ---------------- what stands on its tile (10-country.js hThings asks) ----------------
// a tree's tile with a life: in place of the tree, what there is of it now
function hBolePut(list, e, o, X, Y, kind, lv, sd) {
  const st = e[1], pine = hBolePine(kind, lv) || hBoleCold(X, Y), d = e[4] < 0 ? -1 : 1;
  if (st <= 2) {
    list.push([Y, X, 'tree', 3, sd]);
    if (st <= 1 && !hBoleFalling(o)) { const k = hBoleDownLv(e, pine), s = hearthSprite('wild', k, sd); list.push([Y + 2, X + d * ((s.w >> 1) + 3), 'wild', k, sd]); }   // (down; or seen to land here before the game the town runs in has said it is down)
    return;
  }
  list.push([Y, X, 'wild', st === 3 || st === 11 ? 18 : st === 4 || st === 12 ? (pine ? 27 : 15) : pine ? 20 : 19, sd]);
}
// a tile of open grass where a seed took
function hBoleSown(list, e, o, X, Y, sd) { const lv = hBoleSownKind(o); if (e[1] === 14) list.push([Y, X, 'wild', lv, sd]); else hBolePut(list, e, o, X, Y, 'wild', lv, sd); }
// (in the cold north the young ones and the fallen are pines too, as the grown are: the rule 66-lands.js hThingsCold has,
// which lays the snow on them after)
function hBoleCold(x, y) { const k = hColdAt(x, y); return k > 0 && k >= .35 + hh(x, y, 7) * .4; }

// ---------------- coming down ----------------
// a standing tree comes down, the way dir says (-1 west, 1 east). False if none stands there, or it may not
function hBoleFell(o, dir) {
  const S = HS, B = BALANCE_CONFIG.treelife; if (!S || hCoGuest()) return false; if (!Array.isArray(S.tl)) S.tl = [];
  const e = HBOLE.m.get(o), t = hBoleStands(o); if (!t || e && e[1] !== 14 || !e && S.tl.length >= B.most || HFREE.burnt.has(o) || HFREE.cut.has(o)) return false;
  HBOLE.falls.push({ o, x: t[1], y: t[0], kind: t[2], lv: t[3], seed: t[4], t: 0, dir: dir < 0 ? -1 : 1 });
  hBoleSet(o, 0, B.chop.loads, dir < 0 ? -1 : 1, 0);
  const u = HU.cmd; if (u && abs(u.x - t[1]) < 460 && abs(u.y - t[0]) < 300) sfx('creak', 200);
  return true;
}
// it is down: the trunk lies there from now on; dust, leaves thrown up, and the sound of it
function hBoleLanded(F) {
  const u = HU.cmd, e = F.o >= 0 ? HBOLE.m.get(F.o) : null;
  if (e && e[1] === 0 && !hCoGuest()) { e[1] = 1; e[2] = r2(worldDays()); HBOLE.sig = hBoleSig(); }
  for (let k = 1; k <= 3; k++) hFx('dust', F.x + F.dir * k * 9, F.y, { life: 14 + k * 3 });
  if (!fxPlain()) { const N = HNAT; for (let k = 0; k < 10 && N.bits.length < 60; k++) N.bits.push([F.x + F.dir * (12 + Math.random() * 20), F.y - 2, (Math.random() - .5) * 1.2, (Math.random() - .5) * .5, 2 + Math.random() * 5, .6 + Math.random() * .9, 2, 46]); }
  if (u && abs(u.x - F.x) < 460 && abs(u.y - F.y) < 300) sfx('treefall', 120);
}
// a tree the town fells for a building is seen to come down too (47-freeform.js: the tile is grass at once, and its wood in the store)
{ const f0 = hCutTile; hCutTile = function (o, felled) {
  const t = felled && !HFREE.cut.has(o) ? hBoleStands(o) : null; f0(o, felled);
  if (t) HBOLE.falls.push({ o: -1, x: t[1], y: t[0], kind: t[2], lv: t[3], seed: t[4], t: 0, dir: t[1] >= hMid() ? 1 : -1 });
}; }
function hBoleFallDraw(c, F) {
  const s = hearthSprite(F.kind, F.lv, F.seed), T = BALANCE_CONFIG.treelife.fall.ticks, a = clamp((F.t + (TOWN.al || 0)) / T, 0, 1), over = F.t - T;
  c.save(); if (over > 0) c.globalAlpha = max(0, 1 - over / 40);
  c.translate(F.x, F.y); c.rotate(F.dir * 1.5 * (a * a * a * .6 + a * a * .4)); c.drawImage(s.cv, -s.ax, -s.h + 1); c.restore();
}
{ const f0 = hNatList; hNatList = function (list, x0, x1, y0, y1) {
  f0(list, x0, x1, y0, y1);
  for (const F of HBOLE.falls) if (F.x > x0 - 70 && F.x < x1 + 70 && F.y > y0 && F.y < y1 + 70) list.push([F.y + .5, 2, () => hBoleFallDraw(ctx, F)]);
}; }

// ---------------- their days ----------------
// each record a stage on when its time is up: the trunk rots away (or is cut up sooner), the stump sprouts, the sprout grows
function hBoleGrow() {
  const S = HS, B = BALANCE_CONFIG.treelife, D = B.days, now = worldDays(), L = B.chop.loads;
  for (let i = S.tl.length - 1; i >= 0; i--) {
    const e = S.tl[i], o = hTo(e[0]), st = e[1], age = now - e[2];
    if (o < 0 || HFREE.cut.has(o) || HFREE.under.has(o) || HFREE.burnt.has(o)) { S.tl.splice(i, 1); if (o >= 0) { HBOLE.m.delete(o); hBoleRedo(o); } continue; }
    if (st === 0) { if (!hBoleFalling(o)) { e[1] = 1; e[2] = r2(now); hBoleRedo(o); } continue; }
    if (st === 1) {
      const n = min(e[3], ceil(L * (1 - age / D.down))), was = hBoleDownLv(e, false);
      if (n <= 0) { e[1] = 2; e[2] = r2(now); e[3] = 0; hBoleRedo(o); } else if (n !== e[3]) { e[3] = n; if (hBoleDownLv(e, false) !== was) hBoleRedo(o); }
      continue;
    }
    const next = st === 2 ? D.stump : st === 3 || st === 11 ? D.sprout : st === 4 || st === 12 ? D.sapling : st === 5 || st === 13 ? D.young : Infinity; if (age < next) continue;
    if (st === 5 || st === 2 && e[5]) { S.tl.splice(i, 1); HBOLE.m.delete(o); hBoleRedo(o); continue; }   // (the tree it was, again; where one was sown and has died, the grass it grew on)
    e[1] = st + 1; e[2] = r2(now); hBoleRedo(o);
  }
  HBOLE.sig = hBoleSig();
}
// now and then a tree near one of the wardens comes down of itself: the more often the harder it blows, and then downwind
function hBoleWild() {
  const B = BALANCE_CONFIG.treelife.fall, C = HC, w = HWX.wind || 0; if (Math.random() > B.chance * (1 + w * B.wind)) return false;
  const c = hCoAny(); if (!c) return false;
  for (let k = 0; k < 16; k++) {
    const x = c.x + (Math.random() - .5) * 2 * B.r[0], y = c.y + (Math.random() - .5) * 2 * B.r[1]; if (!hInCountry(x, y, 20) || hInTown(x - hMid(), y)) continue;
    const o = hTileOf(x, y), t = hBoleStands(o); if (!t || hypot(t[1] - c.x, t[0] - c.y) < B.near) continue;
    if (hSanctGrove(t[1], t[0]) || C.sites.some(s => hypot(s.x - t[1], s.y - t[0]) < s.r + 24)) continue;
    if (hBoleFell(o, w > .2 ? (cos(hWindAng()) >= 0 ? 1 : -1) : Math.random() < .5 ? -1 : 1)) return true;
  }
  return false;
}

// ---------------- what is in the air: leaves, and seeds ----------------
// a grown tree in view, by chance
function hBoleInView() {
  const C = HC, x0 = TOWN.vl, y0 = TOWN.vt, x1 = x0 + TOWN.vw, y1 = y0 + TOWN.vh + 30; if (!(TOWN.vw > 0)) return null; let pick = null, n = 0;
  for (let j = max(0, floor((y0 - C.y0) / 256)); j <= min((C.H >> 8) - 1, floor((y1 - C.y0) / 256)); j++) for (let i = max(0, floor((x0 - C.x0) / 256)); i <= min((C.W >> 8) - 1, floor((x1 - C.x0) / 256)); i++)
    for (const t of hThings(i, j)) if (t[1] > x0 && t[1] < x1 && t[0] > y0 && t[0] < y1 && hBoleIs(t[2], t[3]) && Math.random() * ++n < 1) pick = t;
  return pick;
}
// a seed has landed: on open grass where nothing stands and nothing is built, it may take
function hBoleSeed(x, y) {
  const S = HS, C = HC, B = BALANCE_CONFIG.treelife; if (hCoGuest() || Math.random() > B.seed.take || !hInCountry(x, y, 24)) return false;
  const o = hTileOf(x, y), tx = o % C.tw, ty = (o / C.tw) | 0, p = hBolePoint(o), X = p[0], Y = p[1], lx = X - C.x0, ly = Y - C.y0;
  if (C.k[o] !== HK.grass || HBOLE.m.has(o) || HFREE.cut.has(o) || HFREE.under.has(o) || HFREE.burnt.has(o) || S.tl.length >= B.most || hInTown(X - hMid(), Y) || hOnClaim(X, Y, 60)) return false;
  if (hDepthAt(X, Y) > 0 || hMapAt(C.rd, lx, ly) < 150 || C.tr && hMapAt(C.tr, lx, ly) < C.trOpen) return false;
  let n = 0; for (const e of S.tl) if (e[5]) n++; if (n >= B.seed.most) return false;
  if (C.sites.some(s => hypot(s.x - X, s.y - Y) < s.r + 30) || C.nodes.some(q => abs(q.x - X) < 14 && abs(q.y - Y) < 12)) return false;
  for (const t of hThings(tx >> 4, ty >> 4)) if (abs(t[1] - X) < 12 && abs(t[0] - Y) < 10) return false;   // (something stands there already)
  hBoleSet(o, 11, 0, 1, 1); return true;
}
function hBoleAirTick() {
  const T = HBOLE, B = BALANCE_CONFIG.treelife.seed, A = T.air, w = HWX.wind || 0, wa = hWindAng(), wx = cos(wa) * (.12 + w * 1.4), wy = sin(wa) * (.04 + w * .5);
  for (let i = A.length - 1; i >= 0; i--) {
    const b = A[i]; b.t++;
    if (b.z > 0) { b.z -= b.vz; b.x += wx * (b.s ? .6 : 1) + sin(b.t * .13 + b.ph) * .35; b.y += wy * .4; if (b.z <= 0) { b.z = 0; b.life = b.t + 90; if (b.s) hBoleSeed(b.x, b.y); } }
    else if (b.t > b.life) A.splice(i, 1);
  }
  if (T.t < T.airT) return; T.airT = T.t + round(B.every / (1 + w * 3));
  const plain = fxPlain(); if (A.length >= B.air) return; const t = hBoleInView(); if (!t) return;
  const s = hearthSprite(t[2], t[3], t[4]), pine = hBolePine(t[2], t[3]), seed = Math.random() < B.share, x = t[1] + (Math.random() - .5) * s.w * .6, y = t[0] + 1 + Math.random() * 3;
  if (plain) { if (seed) hBoleSeed(x + wx * 60, y); return; }   // (nothing is seen in the air; a seed takes all the same)
  A.push({ x, y, z: s.h * (.45 + Math.random() * .4), vz: seed ? .24 : .12 + Math.random() * .12, s: seed ? 1 : 0, col: seed ? '#d9b98a' : pine ? '#6b4a2f' : HBOLE_LEAF[(Math.random() * HBOLE_LEAF.length) | 0], ph: Math.random() * 6.28, t: 0, life: 0 });
}
function hBoleAirDraw(c) {
  const A = HBOLE.air; if (!A.length) return; const x0 = TOWN.vl - 8, x1 = TOWN.vl + TOWN.vw + 8;
  for (const b of A) {
    if (b.x < x0 || b.x > x1) continue; const x = round(b.x), y = round(b.y - b.z), up = b.z > 0; c.fillStyle = b.col;
    if (b.s) { if (up && (b.t >> 2) & 1) c.fillRect(x - 1, y, 3, 1); else c.fillRect(x, y - 1, 1, up ? 3 : 2); }   // (a winged seed, turning as it comes down)
    else if (up && (b.t >> 3) & 1) c.fillRect(x, y, 1, 2); else c.fillRect(x, y, 2, 1);   // (a leaf, turning over as it comes down)
  }
}
{ const f0 = hFxDraw; hFxDraw = function (c, al) { f0(c, al); hBoleAirDraw(c); }; }

// ---------------- the woodcutters (42-townlife.js) ----------------
// the trunk the cutters of a side are cutting up, and where one of them stands to it: as hWoodSpots has a standing tree,
// [stand x, y, the side, the trunk's x, y, 0, its tile]
function hBoleWork(f, sg) {
  const o = HBOLE.work[sg], e = o >= 0 ? HBOLE.m.get(o) : null; if (!e || e[1] !== 1 || e[3] <= 0 || hBoleFalling(o)) return null;
  const p = hBolePoint(o), d = e[4] < 0 ? -1 : 1, px = p[0] + d * (6 + (f.seed % 3) * 7); return [px - sg * 7, p[1] + 3, sg, px, p[1] + 2, 0, o];
}
// (the other side's trunk only where their own side has no trees at all, as with the standing ones)
{ const f0 = hWoodFor; hWoodFor = function (f) { const sg = hLotSide(f.job), w = hCoGuest() ? null : hBoleWork(f, sg) || (hWoodSpots(sg).length ? null : hBoleWork(f, -sg)); if (w) { f.trip = (f.trip | 0) + 1; return w; } return f0(f); }; }
// a load cut out of a trunk
function hBoleLoad(o) {
  const e = HBOLE.m.get(o); if (!e || e[1] !== 1) return; const was = hBoleDownLv(e, false); e[3]--;
  if (e[3] <= 0) { e[1] = 2; e[2] = r2(worldDays()); e[3] = 0; hBoleRedo(o); } else if (hBoleDownLv(e, false) !== was) hBoleRedo(o);
  HBOLE.sig = hBoleSig();
}
// at the tree: a standing one comes down a little before the load is cut, away from whoever is at it, and is the trunk
// that side's cutters go to from then on, those already on their way to another tree too; every load carried off is one
// less in the trunk. Whoever comes to a tree or a trunk that has gone meanwhile looks for another from where they stand
{ const f0 = hWorkOut; hWorkOut = function (f, L) {
  const own = !hCoGuest(); let w = f.ws, st = f.st;
  if (own && st === 'wood' && w && !f.tool) f.tool = 'flint_axe';   // (the axe on the shoulder all the way out, whatever called them aside on the way)
  if (own && w && w[6] === undefined && (st === 'wood' || st === 'fell' && !f.tf)) {
    // (a tree of their side has come down: to its trunk, from the road or from the tree they were at. Else, at the tree,
    // it is felled: but not while another of that side is still on its way down)
    const due = st === 'fell' && f.t > f.wt - 70, q = due || (TOWN.t + f.seed) % 16 === 0 ? hBoleWork(f, w[2]) : null, e0 = due && !q ? HBOLE.m.get(HBOLE.work[w[2]]) : null;
    if (q) { w = f.ws = q; if (st === 'fell') { st = f.st = 'wood'; f.tool = 'flint_axe'; f.act = ''; } }
    else if (due && !(e0 && e0[1] === 0)) { f.tf = 1; const o = hBoleTileAt(w[3], w[4]); if (o >= 0 && hBoleFell(o, w[2])) HBOLE.work[w[2]] = o; }
  }
  f0(f, L); if (!own) return;
  if (st === 'fell' && f.st !== 'fell') { if (w && f.carry) { const o = w[6] !== undefined ? w[6] : hBoleTileAt(w[3], w[4]); if (o >= 0) hBoleLoad(o); } f.tf = 0; }
  if (st === 'wood' && f.st === 'fell' && w) {
    f.tf = 0; const q = hBoleWork(f, w[2]), o = w[6] === undefined ? hBoleTileAt(w[3], w[4]) : w[6], e = o >= 0 ? HBOLE.m.get(o) : null;
    const gone = w[6] === undefined ? o >= 0 && !hBoleStands(o) : !e || e[1] !== 1 || e[3] <= 0;
    if (w[6] === undefined && q || gone) { const n = q || hWoodFor(f); if (n) { f.ws = n; f.st = 'wood'; f.tool = 'flint_axe'; } else { f.st = 'start'; f.ws = null; } }
  }
}; }

// ---------------- a tick of it ----------------
function hBoleTick() {
  const S = HS, T = HBOLE, B = BALANCE_CONFIG.treelife; if (!S || !HC.k) return; if (!Array.isArray(S.tl)) S.tl = [];
  if (T.hs !== S || T.sig !== hBoleSig()) hBoleSync();
  T.t++;
  for (let i = T.falls.length - 1; i >= 0; i--) { const F = T.falls[i]; F.t++; if (F.t === B.fall.ticks) hBoleLanded(F); if (F.t >= B.fall.ticks + (F.o < 0 ? 40 : 0)) { T.falls.splice(i, 1); hBoleRedo(F.o); } }
  if (!hCoGuest()) { if (T.t % 120 === 7) hBoleGrow(); if (T.t >= T.wildT) { T.wildT = T.t + B.fall.every; hBoleWild(); } }
  hBoleAirTick();
}
{ const f0 = hNatureTick; hNatureTick = function () { f0(); hBoleTick(); }; }

// ---------------- their pictures (11-wild-art.js): 18 a sprout, 19 a young broadleaf, 20 a young pine; a tree just come
// down, its crown still on it: 21 a broadleaf, 22 a pine, 23 and 24 the same lying the other way; 25 a trunk limbed,
// 26 the last lengths of one; 27 a pine's sapling ----------------
{ const f0 = HDRAW.wild; HDRAW.wild = function (K, lv, o) {
  if (lv < 18 || lv > 27) return f0(K, lv, o);
  const { rc, px, ri, R } = K, L = HPAL.leaf, Wd = HPAL.wood, P = ['', L[2], L[3], L[4], L[5]];
  const flip = () => { const m = mk(K.W, K.H); m[1].drawImage(K.cv, 0, 0); K.g.clearRect(0, 0, K.W, K.H); K.g.save(); K.g.translate(K.W, 0); K.g.scale(-1, 1); K.g.drawImage(m[0], 0, 0); K.g.restore(); };
  if (lv === 18) { K.begin(7, 7); rc(3, 3, 1, 4, L[2]); px(2, 2, L[4]); px(1, 1, L[5]); px(4, 2, L[4]); px(5, 1, L[5]); px(3, 2, L[3]); px(2, 4, L[3]); return; }
  if (lv === 19) {
    const h = 22 + ri(0, 3), cx = 6; K.begin(13, h); rc(cx, 9, 2, h - 9, Wd[2]); rc(cx, 9, 1, h - 9, Wd[4]); px(cx - 1, h - 1, Wd[2]); px(cx + 2, h - 1, Wd[1]);
    hBlob(K, cx, 6, 5, P, 1.2); hBlob(K, cx - 3, 10, 3, P, 1.3); hBlob(K, cx + 4, 10, 3, P, 1.3); for (let k = 0; k < 5; k++) { const X = ri(2, 10), Y = ri(2, 11), c = P[R() < .5 ? 1 : 4]; K.atop(() => px(X, Y, c)); } return;
  }
  if (lv === 20) {
    const h = 23 + ri(0, 3), cx = 6; K.begin(13, h); rc(cx, 17, 1, h - 17, Wd[2]); px(cx - 1, h - 1, Wd[2]);
    for (let t = 0; t < 3; t++) { const y0 = 1 + t * 5, hw0 = 2 + t * 1.5; for (let r = 0; r < 7; r++) { const hw = round(1 + (hw0 - 1) * r / 6); for (let x = -hw; x <= hw; x++) px(cx + x, y0 + r, L[x < -hw * .3 ? 2 : x > hw * .45 ? 0 : 1]); } } px(cx, 0, L[2]); return;
  }
  if (lv === 21 || lv === 23) {
    const w = 38 + ri(0, 4); K.begin(w, 19); rc(1, 12, w - 17, 4, Wd[2]); rc(1, 12, w - 17, 1, Wd[4]); rc(1, 15, w - 17, 1, Wd[0]); rc(0, 12, 2, 4, Wd[5]); px(0, 13, Wd[3]); px(1, 14, Wd[3]);
    hBlob(K, w - 10, 9, 8, P, 1.25); hBlob(K, w - 19, 11, 6, P, 1.3); hBlob(K, w - 5, 12, 5, P, 1.3); for (let k = 0; k < 8; k++) { const X = ri(w - 22, w - 3), Y = ri(3, 15), c = P[R() < .5 ? 1 : 4]; K.atop(() => px(X, Y, c)); }
    if (lv === 23) flip(); return;
  }
  if (lv === 22 || lv === 24) {
    const w = 38 + ri(0, 4); K.begin(w, 17); rc(1, 8, 12, 3, Wd[2]); rc(1, 8, 12, 1, Wd[4]); rc(0, 8, 2, 3, Wd[5]); px(0, 9, Wd[3]);
    for (let x = 9; x < w - 1; x++) { const u = (x - 9) / (w - 10), hw = round((1 - u * .85) * 7.5 * (.6 + .4 * abs(sin(x * .9)))); for (let y = -hw; y <= hw; y++) px(x, 9 + y, L[y < -hw * .3 ? 2 : y > hw * .4 ? 0 : 1]); }
    if (lv === 24) flip(); return;
  }
  if (lv === 25) {
    const w = 22 + ri(0, 4); K.begin(w, 9); rc(1, 3, w - 3, 5, Wd[2]); rc(1, 3, w - 3, 1, Wd[4]); rc(1, 7, w - 3, 1, Wd[0]); rc(0, 3, 2, 5, Wd[5]); px(0, 5, Wd[3]); rc(w - 3, 3, 2, 5, Wd[5]); px(w - 2, 5, Wd[3]);
    for (let x = 5; x < w - 5; x += ri(3, 5)) px(x, 5, Wd[1]); px(ri(2, w - 3), 8, '#e8d2a0'); px(ri(2, w - 3), 8, '#e8d2a0'); return;
  }
  if (lv === 27) { const h = 13 + ri(0, 2), cx = 4; K.begin(9, h); rc(cx, h - 4, 1, 4, Wd[2]); for (let t = 0; t < 2; t++) { const y0 = 1 + t * 4, hw0 = 2 + t; for (let r = 0; r < 5; r++) { const hw = round(1 + (hw0 - 1) * r / 4); for (let x = -hw; x <= hw; x++) px(cx + x, y0 + r, L[x < -hw * .3 ? 2 : x > hw * .45 ? 0 : 1]); } } px(cx, 0, L[2]); return; }
  K.begin(15, 9); rc(1, 5, 6, 3, Wd[2]); rc(1, 5, 6, 1, Wd[4]); px(1, 6, Wd[5]); rc(8, 5, 6, 3, Wd[2]); rc(8, 5, 6, 1, Wd[4]); px(8, 6, Wd[5]); rc(4, 2, 6, 3, Wd[3]); rc(4, 2, 6, 1, Wd[5]); px(4, 3, Wd[5]); px(11, 8, '#e8d2a0'); px(3, 8, '#e8d2a0');
}; }
Object.assign(SFX, {
  creak() { noise(.34, .07, 240, 520, 9); noise(.28, .06, 380, 760, 11, undefined, .24); },   // (the wood gives, before it goes)
  treefall() { noise(.5, .3, 320, 70, .8); noise(.42, .13, 2600, 900, 1.2, 'highpass', .03); noise(.22, .16, 140, 60, 1, undefined, .1); }   // (the trunk on the ground, and its leaves after it)
});
