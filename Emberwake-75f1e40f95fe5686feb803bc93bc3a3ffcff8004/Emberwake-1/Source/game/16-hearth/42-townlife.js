// ============================================================
//  THE HEARTH: the town at work, as it is seen (5-folk.js has its people and their day; 25-village.js the village's own).
//  What a yard makes is counted by hearthTick from how many hands it has, wherever they stand (hWorkTick): the walks and
//  the work here are how that is seen, and how what is made gets to the store. Two chores do more than show: a gate
//  mended by hand comes back faster than it mends itself, and a fire with buckets thrown on it goes out sooner.
//    the woods     woodcutters walk out of the nearer gate to the trees past it (hWoodSpots), fell, and carry logs home
//    the quarry    quarrymen break stone at the quarry's face; miners dig the prospect pit, and later go down the mine
//    the benches   the anvil rings and sparks, and now and then the bellows breathe; sawdust flies, and chips off the
//                  stone; the market's traders haggle
//    the builders  between blows, one or two go to the store for what the building is made of, and carry it back
//    chores        whoever is free mends a gate that was hacked at (by day, once it is quiet), and runs water to a fire
//    the tavern    an innkeeper keeps its door; after dark some of the town stand drinking there before bed
//  How each new thing they do is drawn, and what is in their hands for it: HACT (hFolkDraw and hVilDraw ask it).
// ============================================================
const HTL = { wk: '', wood: null };

// ---------------- the woods ----------------
// the trees just past either gate that a woodcutter can walk to, nearest first: [stand x, y, facing, the tree's x, y].
// Not the trees by the road itself, nor any by a stronghold or a den; worked out again when the town or its light changes
function hWoodSpots(sg) {
  const C = HC, mid = hMid(), half = hTownHalf(), key = C.key + ':' + mid + ':' + half;
  if (HTL.wk !== key || !HTL.wood) {
    HTL.wk = key; HTL.wood = {};
    for (const s of [-1, 1]) {
      const gx = mid + s * (half + 8), xa = s < 0 ? gx - 300 : gx + 24, xb = s < 0 ? gx - 24 : gx + 300, ya = 34, yb = 334, out = [];
      for (let j = max(0, floor((ya - C.y0) / 256)); j <= min((C.H >> 8) - 1, floor((yb - C.y0) / 256)); j++)
        for (let i = max(0, floor((xa - C.x0) / 256)); i <= min((C.W >> 8) - 1, floor((xb - C.x0) / 256)); i++)
          for (const t of hThings(i, j)) {
            const ty = t[0], tx = t[1], lv = t[3]; if (t[2] !== 'wild' || !(lv === 0 || (lv >= 2 && lv <= 5) || (lv >= 12 && lv <= 14)) || tx < xa || tx > xb || ty < ya || ty > yb || abs(ty - 184) < 24) continue;
            const sx = tx - s * 7, sy = ty + 1;
            if (abs(sx - mid) < half + 28 || !hInCountry(sx, sy, 20) || !hOpenLine(sx, 184, sx, sy, 0) || hInCastle(sx, sy, 240) || C.sites.some(q => q.kind !== 'grove' && hypot(q.x - sx, q.y - sy) < q.r + 120)) continue;
            out.push([sx, sy, s, tx, ty, abs(sx - gx) + abs(sy - 184) * .7 + (hBoleCan(tx, ty, lv) ? 0 : 500)]);   // (a tree that can come down before one that cannot: 68-treelife.js)
          }
      out.sort((a, b) => a[5] - b[5]); HTL.wood[s] = out.slice(0, 8);
    }
  }
  return HTL.wood[sg] || [];
}
// the tree a woodcutter goes to: past the gate on the side their lodge stands (or the other, if that side has none);
// they share the nearest few, going round them a tree at a time
function hWoodFor(f) {
  const sg = hLotSide(f.job); let A = hWoodSpots(sg); if (!A.length) A = hWoodSpots(-sg); if (!A.length) return null;
  f.trip = (f.trip | 0) + 1; return A[(f.seed + f.trip * 3) % min(A.length, 6)];
}
// where the mine's mouth is: in front of the dark door of its adit
const hMineMouth = key => { const L = HS.lots[key], s = hearthSprite(L.k, max(1, L.lv), L.seed), at = hLotAt(key); return [at[0] - s.ax + s.door, at[1] + 3]; };
// a short way straight across a yard (the street's lanes are for the long walks)
function hTLWalk(f, sp) {
  const dx = f.tx - f.x, dy = f.ty - f.y, d = hypot(dx, dy); if (d < 1.2) return true;
  f.x += dx / d * min(sp, d); f.y += dy / d * min(sp, d); if (abs(dx) > .3) f.face = dx > 0 ? 1 : -1; f.mv = 1; f.ph += sp * .42; return false;
}
// something of theirs close by (looked for now and then): the woodcutters come in early
function hTLFoeNear(f, r) {
  if ((TOWN.t + f.seed) % 15) return false;
  for (const u of HU.list) if (u.team !== 0 && !u.dead && !u.gone && !u.prey && !HU.truce[u.team] && abs(u.x - f.x) < r && abs(u.y - f.y) < r) return true;
  return false;
}

// ---------------- going to the work ----------------
// at the yard and ready: where the work is. True if it is somewhere of its own; false, and the old ways do (5-folk.js)
function hWorkGo(f, L, D) {
  if (L.k === 'lumber') { const w = hWoodFor(f); if (!w) return false; f.ws = w; f.st = 'wood'; f.tool = D.tool; hGo(f, w[0], w[1]); return true; }
  if (L.k === 'mason') { f.st = 'field'; return true; }
  if (L.k === 'mine') { if (L.lv >= 2) { f.st = 'shaft'; f.tool = D.tool; } else f.st = 'field'; return true; }
  return false;
}
// the work away from the yard: out to a tree, and felling it; down the mine
function hWorkOut(f, L) {
  if (f.st === 'wood') {   // (to the tree, the axe on the shoulder)
    const w = f.ws; if (!w) { f.st = 'start'; return; } hGo(f, w[0], w[1]);
    if (hStep(f, .6)) { const H = BALANCE_CONFIG.flow.haul.fell; f.st = 'fell'; f.t = 0; f.wt = H[0] + ((Math.random() * H[1]) | 0); f.tool = null; }
    return;
  }
  if (f.st === 'fell') {   // (the axe at the trunk, chips off it at each blow; home with the logs once a load is cut)
    const w = f.ws; if (!w) { f.st = 'start'; return; }
    f.act = 'chop'; f.face = w[2];
    hWorkBeat(f, w[3] - w[2], w[4] + 1);
    if (f.t > f.wt || hTLFoeNear(f, 150)) { f.st = 'back'; f.carry = hLotRes(L); f.ws = null; hGoLot(f, f.job); }
    return;
  }
  if (f.st === 'shaft') {   // (straight to the mine's mouth with the pick, and down: out of sight until the load is dug)
    const m = hMineMouth(f.job); f.tx = m[0]; f.ty = m[1];
    if (hTLWalk(f, .5)) { f.out = 420 + ((Math.random() * 420) | 0); f.tool = null; }
  }
}

// ---------------- at the yard ----------------
// where in the yard a worker stands, moving along it now and then: quarrymen along the quarry's face (the stone is on its
// right), smiths either side of the forge's mouth, everyone else anywhere about the yard
function hFieldSpot(f, L, D) {
  const key = f.job, [mx, by] = hLotAt(key);   // (by: the line the lot's foot is on, wherever it was put down)
  if (L.k === 'mason' || L.k === 'forge') {
    const s = hearthSprite(L.k, max(1, L.lv), L.seed);
    if (L.k === 'mason') return [mx + frand(-2, max(4, s.w - s.ax - 10)), by + frand(2, 6)];
    return [mx - s.ax + s.door + (f.seed & 1 ? 1 : -1) * frand(7, 16), by + frand(2, 6)];
  }
  return [mx + frand(-26, 26) * (D.make ? .6 : 1), hKeyRow(key) === 'n' ? by + frand(2, 7) : by - frand(3, 14)];
}
// at the work: what they do there
function hFieldWork(f, L, D) {
  const mx = hLotAt(f.job)[0];
  if (!D.make) { f.act = L.k === 'mason' ? 'pick' : L.k === 'mine' ? 'dig' : ((f.t / 85) | 0) % 2 ? 'hoe' : 'tend'; hWorkBeat(f); return; }
  if (L.short && !(L.k === 'forge' && hForgeBusy())) { f.act = ''; return; }   // (nothing to work: they stand at the bench and wait. The forge's smiths have its orders: 52-works.js)
  f.face = mx >= f.x ? 1 : -1; f.act = L.k === 'market' ? 'trade' : L.k === 'sawmill' ? 'saw' : L.k === 'stoneworks' ? 'chisel' : 'smith';
  if (L.k === 'forge' && (f.seed & 1) && (((TOWN.t + f.seed) / 640) | 0) % 3 === 1) { f.act = 'bellows'; f.face = hForgeDoor(f.job, L) >= f.x ? 1 : -1; }   // (a turn at the bellows: the fire in the forge's mouth roars up)
  hWorkBeat(f);
}
const hForgeDoor = (key, L) => { const s = hearthSprite(L.k, max(1, L.lv), L.seed); return hLotAt(key)[0] - s.ax + s.door; };
// what flies off someone's work at each blow, and the sound of it at every other, by what they are at. (x, y): the foot of
// what they strike, where that is not just before them. Whoever does the work calls it; in a friend's town it is called
// for each of the folk who is seen at it there (99-alive.js)
function hWorkBeat(f, x = f.x + f.face * 9, y = f.y) {
  const t = TOWN.t + f.seed, L = f.job && HS.lots[f.job], loud = (every, name) => { if ((t / every | 0) & 1) hFolkSound(f, name); };
  switch (f.act) {
    case 'chop': if (t % 44 === 22) { hFeelChipsOf(x, y - 8, 'wood', 3); loud(44, 'chop'); } break;
    case 'pick': if (t % 50 === 24) { hFeelChipsOf(x, y - 2, 'stone', 4); hFx('spark', x, y - 4, { life: 5 }); loud(50, 'mine'); } break;
    case 'dig': if (t % 48 === 23) { hFeelChipsOf(x, y, 'ore', 3); loud(48, 'mine'); } break;
    case 'mend': if (t % 34 === 17) { hFeelChipsOf(x, y - 8, 'wood', 2); loud(34, 'thud'); } break;
    case 'build': if (t % 40 === 26) { hFolkSound(f, f.seed & 1 ? 'thud' : 'saw'); hFeelChipsOf(x, y - 9, 'wood', 2); } break;
    case 'saw': if (t % 30 === 15) hFeelChips(x, y - 6, '#f0d9a4', 2, '#c9a46a'); if (t % 64 === 9) hFolkSound(f, 'saw'); break;
    case 'chisel': if (t % 26 === 13) hFeelChipsOf(x - f.face, y - 3, 'stone', 2); if (t % 64 === 9) hFolkSound(f, 'chisel'); break;
    case 'smith':
      if (!L || L.k !== 'forge') { if (t % 64 === 9) hFolkSound(f, 'clink'); }
      else if (t % 52 === 25) { hFx('spark', x, y - 6, { life: 6 }); hFeelChips(x, y - 6, '#ffd35a', 3, '#ff8a3d'); loud(52, 'anvil'); }
      break;
    case 'bellows': if (L && t % 40 === 10) { const d = hForgeDoor(f.job, L), by = hLotAt(f.job)[1]; hFolkSound(f, 'bellows'); for (let k = 0; k < 2; k++) hFx('spark', d + frand(-3, 3), by - 9 - frand(0, 7), { life: 8 }); } break;
    case 'douse': if (f.t === 8) { hFeelChips(x, y - 14, '#9ad4ff', 6, '#4f8fd0'); hFx('puff', x, y - 18, { life: 18, r: 7 }); hFolkSound(f, 'splash'); } break;
  }
}

// ---------------- the builders ----------------
// what a building going up is mostly made of: what its builders carry to it from the store
function hSiteStuff(L) {
  const N = hNext(L), c = N ? N.c : []; let best = 'wood', n = 0;
  for (const [r, i] of [['wood', 0], ['stone', 1], ['planks', 4], ['blocks', 5]]) if ((c[i] | 0) > n) { n = c[i] | 0; best = r; }
  return best;
}
// one of the four at a building going up: at it with a hammer, and every so often off to the store for more of what it
// is made of (two of them away at once at most, and only if the store is not too far off)
function hBuilder(f, site, i, T) {
  const L = HS.lots[site], lx = hLotAt(site)[0];
  if (f.fetch === 1) { const d = hStoreDoor(lx); hGo(f, d[0], d[1]); if (hStep(f, .62)) { f.fetch = 2; f.carry = hSiteStuff(L); f.n8 = 0; } return; }
  const p = hLotStand(site, i); hGo(f, p[0], p[1]);
  if (!hStep(f, f.fetch === 2 ? .5 : .6)) return;
  if (f.fetch === 2) { f.fetch = 0; f.carry = null; f.bt = 0; hFx('dust', f.x + f.face * 6, f.y, { life: 14 }); hFolkSound(f, 'thud'); }
  f.act = 'build'; f.face = lx >= f.x ? 1 : -1; hCrewAt(site);   // (one more pair of hands at it: 91-builders.js)
  hWorkBeat(f);
  if ((f.bt = (f.bt | 0) + 1) > 420 + (f.seed % 300) && T.fetch < 2 && abs(hStoreDoor(lx)[0] - lx) < 520) { f.fetch = 1; T.fetch++; }
}

// ---------------- chores: what wants hands now ----------------
// a building alight: three with buckets (in a raid, only once a bucket line has been ordered: the rest are indoors); a gate
// that was hacked at: two to mend it, by day, once nothing has hit it for a while, and while there is wood for it
function hChores() {
  const S = HS, out = [], raid = hRaidOn();
  for (const key in S.lots) { const L = S.lots[key]; if (L.fire && L.lv > 0 && (!raid || L.bucket)) out.push({ id: 'f' + key, k: 'fire', key, n: 3 }); }
  if (!raid && G.dn >= .3 && S.stock.wood >= 1) for (const sg of [-1, 1]) { const g = hGateOf(sg); if (g.lv && g.hp < HGATE[g.lv].hp && HU.t - (g.hitT | 0) >= 600) out.push({ id: 'g' + sg, k: 'mend', sg, n: 2 }); }
  if (!raid && G.dn >= .3) for (const sg of [-1, 1]) if (hGateOf(sg).up) out.push({ id: 'r' + sg, k: 'raise', sg, n: BALANCE_CONFIG.gate.hands });   // (8.7: a gate laid out, by day)
  return out;
}
// what is counted once a tick before anyone moves: the chores, who is at each, how many builders are off to the store
function hTLTally(S) {
  const T = { C: hChores(), ch: {}, fetch: 0, idle: 0 };
  for (const f of S.folk) { if (f.chore) T.ch[f.chore] = (T.ch[f.chore] | 0) + 1; if (f.fetch) T.fetch++; if (!f.job && !f.out && f.st === 'idle') T.idle++; }
  return T;
}
// someone with no trade: a chore, if one wants hands (a fire before a gate; and a gate only from those the building
// does not need). True while they are at one
function hChore(f, T, site) {
  if (f.job || f.out || f.st === 'come') { if (f.chore) hChoreEnd(f); return false; }
  let c = f.chore ? T.C.find(q => q.id === f.chore) : null;
  if (f.chore && !c) { hChoreEnd(f); return false; }
  if (c && (c.k === 'mend' || c.k === 'raise')) {   // a fire that wants hands takes a mender (or a builder) off the gate
    const fc = T.C.find(q => q.k === 'fire' && (T.ch[q.id] | 0) < q.n);
    if (fc) { T.ch[c.id]--; T.ch[fc.id] = (T.ch[fc.id] | 0) + 1; c = fc; f.chore = fc.id; f.cs = 0; f.t = 0; f.act = ''; }
  }
  if (!c) {
    if (f.st !== 'idle' && f.st !== 'home') return false;
    const spare = f.st === 'idle' && f.act !== 'build' && !f.fetch && (!site || T.idle > HWORK.plan.most);   // (the builders take the first so many: 91-builders.js hCrewPlan)
    c = T.C.find(q => (T.ch[q.id] | 0) < q.n && (q.k === 'fire' || spare || q.k === 'raise' && f.st === 'idle' && f.act !== 'build' && !f.fetch)); if (!c) return false;   // (8.7: a gate going up before the buildings: whoever is not already at one)
    T.ch[c.id] = (T.ch[c.id] | 0) + 1; if (f.st === 'idle') T.idle--;
    if (f.chat) { if (f.chat.chat === f) f.chat.chat = null; f.chat = null; }
    f.chore = c.id; f.cs = 0; f.t = 0; f.in = 0; f.tool = null;
  }
  f.st = 'chore';
  if (c.k === 'mend') hMend(f, c); else if (c.k === 'raise') hRaise(f, c); else hBuckets(f, c);
  return true;
}
function hChoreEnd(f) { f.chore = null; f.cs = 0; if (f.carry === 'water') f.carry = null; if (f.st === 'chore') { f.st = 'idle'; f.t = 0; f.wait = 30; } }
// a gate: just inside it, a hammer at its timbers. Each pair of hands mends it as fast again as it mends itself, out of
// the same wood (7-raids.js: hGateMendStep)
function hMend(f, c) {
  const sg = c.sg, gx = hGateX(sg), y = 174 + ((f.seed * 7) % 20); hGo(f, gx - sg * (9 + (f.seed % 3) * 4), y);
  if (!hStep(f, .62)) return;
  f.act = 'mend'; f.face = sg; hWorkBeat(f, gx - sg * 3, y);
  if (HU.t % 12 === 6) hGateMendStep(sg < 0 ? 'w' : 'e');
}
// (8.7) a gate laid out: either side of the road where it is to stand, a hammer at its timbers. Each counts at it as a
// builder does at a building (91-builders.js hGateRaiseTick)
function hRaise(f, c) {
  const sg = c.sg, gx = hGateX(sg), y = f.seed & 1 ? 170 + (f.seed % 3) * 3 : 198 - (f.seed % 3) * 3; hGo(f, gx - sg * (6 + (f.seed % 3) * 4), y);
  if (!hStep(f, .62)) return;
  f.act = 'mend'; f.face = sg; HGB.atN[sg < 0 ? 'w' : 'e']++; hWorkBeat(f, gx, y);
}
// where a bucket is filled: at the well, or the fountain, or the water butt by the store's door
function hWaterAt(f) {
  const w = hKindOn('well'); if (w) { const at = hLotAt(w); return [at[0] + ((f.seed * 5) % 16) - 8, at[1] - 6]; }
  const p = hVilProps().find(q => q.fountain); if (p) return [p.x + ((f.seed * 5) % 14) - 7, p.y + 3];
  const d = hStoreDoor(f.x); return [d[0] + 6, d[1] + 1];
}
// a fire: to the water for a bucket, to the fire, and throw it. Each one thrown brings the fire that much nearer out
function hBuckets(f, c) {
  const L = HS.lots[c.key]; if (!L) return;
  if (f.cs === 0) { const w = hWaterAt(f); hGo(f, w[0], w[1]); if (hStep(f, .7)) { f.cs = 1; f.t = 0; } return; }
  if (f.cs === 1) { f.act = 'fill'; if (f.t > 24) { f.cs = 2; f.carry = 'water'; f.n8 = 0; } return; }
  const b = hBurnSpot(c.key);
  if (f.cs === 2) { hGo(f, b[0] + ((f.seed * 11) % 30) - 15, b[1] + 2 + (f.seed % 5)); if (hStep(f, .62)) { f.cs = 3; f.t = 0; f.carry = null; } return; }
  f.act = 'douse'; f.face = b[0] >= f.x ? 1 : -1;
  if (f.t === 8) { hWorkBeat(f, b[0] + ((f.seed * 3) % 20) - 10, b[1] - 2); L.out = (L.out | 0) + 70; }
  if (f.t > 22) f.cs = 0;
}

// ---------------- the tavern ----------------
// some of the town (two in five, eight at most) stop at the tavern on the way home: early in the night, in peace
const HPUB_LATE = .74;
function hPubFor(f) {
  const key = hKindOn('tavern'); if (!key || G.clock >= HPUB_LATE || G.clock < .5 || hVilAlarm() || f.seed % 5 > 1) return null;
  return HS.folk.filter(q => q.pub).length < 8 ? key : null;
}
// standing at its door with a tankard, until late; then home as the rest (true while there)
function hPub(f, i) {
  const L = HS.lots[f.pub];
  if (!L || L.lv < 1 || G.clock >= HPUB_LATE || G.clock < .5 || hVilAlarm()) {
    f.pub = null; if (f.hk) hGoLot(f, f.hk); else hGo(f, hMid() + (i % 2 ? 1 : -1) * 22, HPLAN.fire + 5); return false;
  }
  const s = hearthSprite('tavern', L.lv, L.seed), door = hLotAt(f.pub)[0] - s.ax + s.door, k = f.seed % 8;
  hGo(f, door + (k < 4 ? -1 : 1) * (9 + (k % 4) * 6), hLotAt(f.pub)[1] + 4 + ((f.seed >> 3) % 6));
  if (!hStep(f, .5)) return true;
  const t = TOWN.t + f.seed; f.act = (t % 1100) < 50 ? 'toast' : 'drink'; f.face = door >= f.x ? 1 : -1;
  return true;
}
// the innkeeper: out of the tavern's door by day to sweep the step and keep the door; after dark at the door with a
// tankard for whoever comes; indoors when the last of them go home (25-village.js asks, as for its own people). Once one
// of the town keeps the tavern as their post, it is they who do it (54-trades.js)
function hInnTick(raid) {
  const key = hKindOn('tavern'); if (!key || raid || hVilCount('inn') || hPostN('tavern') || G.clock < .02 || G.clock >= HPUB_LATE) return;
  const L = HS.lots[key], s = hearthSprite('tavern', L.lv, L.seed), [mx, by] = hLotAt(key), x = mx - s.ax + s.door;
  hVilNew('inn', x, by + 1, { hx: x, hy: by + 1, key, sk: 26, skin: hTradeSk(26, 'innkeeper'), hat: HHAT.innkeeper, st: 'sweep', lane: by + 6 });
}
function hInnOne(e, raid, home) {
  const L = HS.lots[e.key]; if (e.st === 'home' || raid || !L || L.lv < 1 || hPostN('tavern') || G.clock < .02 || G.clock >= HPUB_LATE) { e.st = 'home'; home(); return; }
  const s = hearthSprite('tavern', L.lv, L.seed), [mx, by] = hLotAt(e.key), door = mx - s.ax + s.door;
  if (G.dn <= .3 || hVilEve()) { e.tx = door + 5; e.ty = by + 2; if (hVilStep(e, .5)) { e.act = 'serve'; e.face = -1; } return; }
  if (e.st === 'sweep') { e.tx = door + sin((e.t + e.seed) * .012) * 16; e.ty = by + 4; hVilStep(e, .3); e.act = 'sweep'; if (e.t > 520) { e.st = 'host'; e.t = 0; } return; }
  e.tx = door - 6; e.ty = by + 2; if (hVilStep(e, .45)) { e.act = 'host'; e.face = 1; } if (e.t > 700) { e.st = 'sweep'; e.t = 0; }
}

// ---------------- how it is all drawn ----------------
// each: pose(P, t, f) sets the body (t: the clock, with their own offset) and gives what is in the hand, if a tool or a
// weapon; prop(c, P, t, f) draws anything else, beside them or in a hand, in the same frame (facing to the right)
const hTLHand = (P, main) => hVilHand(P, main);
function hPropRubble(c) { c.fillStyle = INK; c.fillRect(6, -4, 8, 4); c.fillStyle = HPAL.stone[3]; c.fillRect(7, -3, 6, 3); c.fillStyle = HPAL.stone[5]; c.fillRect(7, -3, 3, 1); c.fillStyle = HPAL.stone[1]; c.fillRect(12, -2, 1, 2); }
function hPropAnvil(c) { const I = HPAL.iron; c.fillStyle = INK; c.fillRect(5, -7, 10, 3); c.fillRect(7, -5, 6, 5); c.fillStyle = I[3]; c.fillRect(6, -6, 8, 1); c.fillStyle = I[4]; c.fillRect(6, -6, 3, 1); c.fillStyle = I[2]; c.fillRect(8, -4, 4, 4); c.fillStyle = I[1]; c.fillRect(8, -1, 4, 1); }
function hPropBlock(c) { c.fillStyle = INK; c.fillRect(6, -5, 7, 5); c.fillStyle = '#e6dcc4'; c.fillRect(7, -4, 5, 4); c.fillStyle = '#fff8e6'; c.fillRect(7, -4, 5, 1); c.fillStyle = '#9a8f78'; c.fillRect(11, -3, 1, 3); }
function hPropTankard(c, P) { const h = hTLHand(P, true), x = round(h[0]) - 1, y = round(h[1]) - 3; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 5, 5); c.fillStyle = HPAL.wood[3]; c.fillRect(x, y, 3, 3); c.fillStyle = HPAL.wood[1]; c.fillRect(x, y + 2, 3, 1); c.fillStyle = '#fff6d8'; c.fillRect(x, y, 3, 1); }
function hPropBucket(c, P) { const h = hTLHand(P, true), x = round(h[0]) - 2, y = round(h[1]) - 1; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 6, 5); c.fillStyle = HPAL.wood[2]; c.fillRect(x, y, 4, 3); c.fillStyle = '#9ad4ff'; c.fillRect(x, y, 4, 1); }
function hPropBroom(c, P) { const h = hTLHand(P, true), b = hTLHand(P, false), ex = 9, ey = 9; c.fillStyle = HPAL.wood[2]; for (let i = 0; i <= 14; i++) c.fillRect(round(b[0] + (h[0] + ex - b[0]) * i / 14), round(b[1] + (h[1] + ey - b[1]) * i / 14), 1, 1); c.fillStyle = '#c9a46a'; c.fillRect(round(h[0] + ex) - 2, round(h[1] + ey) - 1, 5, 2); c.fillStyle = '#8a6644'; c.fillRect(round(h[0] + ex) - 2, round(h[1] + ey), 5, 1); }
const HACT = {
  chop: { pose(P, t) { const u = (t % 44) / 44; P.wAng = lerp(-2.3, .15, ease.out3(u)); P.armA = P.wAng * .9; P.armExt = 1; P.armB = P.armA + .3; P.armBext = .9; P.lean = .14; return IT.flint_axe; } },
  pick: { pose(P, t) { const u = (t % 50) / 50; P.wAng = lerp(-2.7, 1.15, ease.out3(u)); P.armA = P.wAng * .85; P.armExt = 1; P.armB = P.armA + .2; P.armBext = .9; P.lean = .2; P.crouch = 1; return IT.flint_pick; }, prop: hPropRubble },
  dig: { pose(P, t) { const u = (t % 48) / 48; P.wAng = lerp(-1.9, 1.4, ease.out3(u)); P.armA = P.wAng * .8; P.armExt = 1; P.lean = .3; P.crouch = 3; return IT.flint_pick; } },
  mend: { pose(P, t) { const u = (t % 34) / 34; P.wAng = lerp(-2.5, .3, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .1; return IT.stone_hammer; } },
  bellows: { pose(P, t) { const s = sin(t * .16); P.armA = .5 + s * .45; P.armB = .7 + s * .45; P.armExt = .85; P.armBext = .85; P.crouch = 2 + s; P.lean = .25; return null; } },
  trade: { pose(P, t) { const k = ((t / 160) | 0) % 3; if (k === 0) { P.armA = .2 + sin(t * .09) * .35; P.armExt = 1; P.head = .06; } else if (k === 1) { P.armA = .9; P.armB = .7; P.armExt = .8; P.armBext = .8; P.bob += sin(t * .2) * .4; } else { P.armA = -1 + sin(t * .12) * .4; P.armExt = .9; } return null; } },
  fill: { pose(P) { P.crouch = 4; P.lean = .4; P.armA = 1.3; P.armB = 1.45; P.armExt = 1; P.armBext = 1; return null; }, prop: hPropBucket },
  douse: { pose(P, t, f) { const u = min(1, (f.t || 0) / 12); P.armA = lerp(1.3, -.5, ease.out3(u)); P.armB = P.armA + .15; P.armExt = 1; P.armBext = 1; P.lean = lerp(.1, -.08, u); return null; }, prop: hPropBucket },
  drink: { pose(P, t) { const up = (t % 170) < 34; P.armA = up ? -1.2 : .95; P.armExt = up ? .62 : .7; P.head = up ? -.25 : 0; P.armB = 1.6; return null; }, prop: hPropTankard },
  toast: { pose(P, t) { P.armA = -2 + sin(t * .3) * .15; P.armExt = 1; P.bob = -abs(sin(t * .2)) * 1.4; P.armB = 1.4; return null; }, prop: hPropTankard },
  sweep: { pose(P, t) { const s = sin(t * .2); P.armA = 1.05 + s * .25; P.armB = .75 + s * .25; P.armExt = .95; P.armBext = .7; P.lean = .18; return null; }, prop: hPropBroom },
  host: { pose(P, t) { P.armA = 1.05; P.armB = 1.9; P.armExt = .5; P.armBext = .5; P.head = sin(t * .02) * .08; return null; } },
  serve: { pose(P, t) { P.armA = .35 + sin(t * .05) * .15; P.armExt = .9; P.armB = 1.5; return null; }, prop: hPropTankard }
};
// what stands at the feet of the old work at its bench: the anvil at the forge, a block at the stoneworks
const HPROP = { smith: (c, P, t, f) => { const L = f.job && HS.lots[f.job]; if (L && L.k === 'forge') hPropAnvil(c); }, chisel: hPropBlock };

// ---------------- its pictures and its sounds ----------------
function hTownLifeLooks() {
  HCARRY.water = { icon: spr(['........', '.d....d.', '.dwwwwd.', 'dWbbbbWd', 'dWWWWWWd', 'dWWWWWWd', '.dWWWWd.', '..dddd..'], { d: '#3d2a1e', w: '#9ad4ff', b: '#4f8fd0', W: '#8a6644' }) };
}
SFX.splash = () => { noise(.2, .22, 1800, 500, .8); noise(.12, .1, 4000, 2500, 2, 'highpass', .05); };
// what someone is at, in a few words, where it is one of these (null: 5-folk.js says it the old way)
function hFolkNow(f, L) {
  { const w = hSideNow(f); if (w) return w; }   // (by the fire: 56-fireside.js)
  if (f === HDEF.ringer && HDEF.toll > 0 && !HDEF.clear) return f.act === 'ring' ? 'ringing the bell' : 'running to ring the bell';   // (the bell, and the shelter: 43-defence.js)
  if (f.shel) { const K = f.shk === HKEEP; return f.in ? (K ? 'sheltering in ' + hKeepNm() : 'indoors till it is quiet') : f.act === 'cower' ? 'taking cover by the fire' : K ? 'running for ' + hKeepNm() : 'running for cover'; }
  if (f.chore) return f.chore[0] === 'g' ? 'mending the ' + (f.chore === 'g-1' ? 'west' : 'east') + ' gate' : f.chore[0] === 'r' ? 'raising the ' + (f.chore === 'r-1' ? 'west' : 'east') + ' gate' : f.carry === 'water' ? 'carrying water to the fire' : f.cs === 3 ? 'throwing water on the fire' : 'fetching water for the fire';
  if (f.fetch === 1) return 'off to the store for the builders';
  if (f.fetch === 2) return 'carrying ' + f.carry + ' to the building';
  if (f.pub) return f.act === 'drink' || f.act === 'toast' ? 'drinking at the tavern' : 'off to the tavern';
  const v = hSupNow(f) || hPostNow(f); if (v) return v;   // (at supper, or at a post: 55-homes.js, 54-trades.js)
  if (!L) return null;
  const side = f.ws ? (f.ws[2] < 0 ? 'west' : 'east') : '';
  if (f.st === 'wood') return 'off to the woods past the ' + side + ' gate';
  if (f.st === 'fell') return 'felling trees past the ' + side + ' gate';
  if (f.st === 'shaft') return 'going down the mine';
  if (f.out && L.k === 'mine') return 'down the mine';
  if (f.st === 'field' && !(L.short && !(L.k === 'forge' && hForgeBusy()))) {
    if (L.k === 'mason') return 'breaking stone at the quarry';
    if (L.k === 'mine') return 'digging the pit';
    if (L.k === 'forge') return f.act === 'bellows' ? 'working the bellows' : 'at the anvil';
    if (L.k === 'market') return 'haggling at the stalls';
  }
  return null;
}
