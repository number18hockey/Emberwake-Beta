// ============================================================
//  THE HEARTH: the wayside. What is met along the roads, so that a walk out into the country is never a long empty one,
//  and the waystones that make the roads your own. Laid out once with the country (hWayMake), by a hand of its own and
//  after everything else, so every other thing in the country is where it always was.
//    by the roads   a place every so often along every road, out past the home vale. Each holds one of:
//                   wagon     an abandoned supply wagon: searched, wood, food, iron, now and then ember or a relic
//                   herbs     a cluster of rare herbs: food, mandrake, and sometimes they mend you
//                   vein      a rich vein of ore in the rock: ore, ember, in the far country crystal
//                   rune      a flickering runestone: essence, and a boon (quick feet, far sight, or your wounds closed)
//                   shrine    a cursed shrine: cleansed, its shades rise and must be put down; after dark it wakes by itself
//                   ambush    an ambush clearing: outlaws (husks, in the ash) come out of the brush on both sides, and
//                             once they are beaten their stash is yours
//                   traveler  a trapped traveler: freed, they make for your fire if it has a bed for them, or pay you in
//                             what they carry and what they know of the country (wolves come to the cries, now and then)
//                   patrol    a scouts' bivouac: the scouts are out on the road when you come near, and what they carry,
//                             and the map they made, are yours when they are beaten
//                   What has been used holds something again (and something else) a few days later.
//    the road's luck  wherever the warden goes and nothing worth stopping for has come along for most of the gap
//                   (BALANCE_CONFIG.travel.gap: 15 to 20 seconds), one of these is put down ahead, just out of sight
//                   (along the road when on one), timed so that it is reached inside the gap, with time left over for
//                   another if that one is missed (hWayPulse). It goes when the warden is far from it.
//    waystones      one at the crossroads of each region but the home vale. Lit (wood and an ember), a waystone keeps the
//                   dark off its ground (nothing comes up out of the country near it: 17-sites.js asks hWaySafe), mends
//                   whoever of yours rests by it, is where a warden who falls near it wakes (15-warden.js), lights its
//                   region's roads with lamps and makes them quicker underfoot (12-units.js asks hWayPace), and puts
//                   the country about it on your map
//    the road       travel: from a lit waystone, the hearth or a place of yours, to another, at once; the day goes on as
//                   the road would have taken it (drawTravel: the board of where to go)
//  Its numbers: BALANCE_CONFIG.travel. Kept with the town, in HS.way: what by the roads has been used and when, which
//  waystones are lit, and how many journeys have been made.
// ============================================================

const HWAY = { tmp: [], live: {}, beat: 0, last: '', tgt: 1050, tset: 0, at: [], log: [], kept: 0, luckN: 0, lastK: '', tryT: 0, from: null, dests: null, sel: 0 };
const HWAY_K = ['wagon', 'herbs', 'vein', 'rune', 'shrine', 'ambush', 'traveler', 'patrol'];
const HWAY_N = { wagon: 'an abandoned supply wagon', herbs: 'a cluster of rare herbs', vein: 'a rich vein of ore', rune: 'a flickering runestone', shrine: 'a cursed shrine', ambush: 'an ambush clearing', traveler: 'a trapped traveler', patrol: "a scouts' bivouac" };
const HWAY_SAY = {
  wagon: 'A supply wagon, run off the road and left. Nobody has been through its crates yet.',
  herbs: 'Rare herbs grow thick here, where the ground has been turned: mandrake among them.',
  vein: 'A seam of ore shows in the rock by the road, rust-red and rich.',
  rune: 'A runestone by the way. The rune cut in it flickers, as if something were trying to wake it.',
  shrine: 'A shrine of black stone, old bones laid before it. It is cursed: you can feel it from here.',
  ambush: 'A tree down across the way, and brush heaped where nothing grows. Too neat.',
  traveler: 'Someone is calling for help. A traveler, caught and left.',
  patrol: 'A bivouac by the road, its fire still warm. Scouts camp here, and they will not be far off.'
};

// ---------------- kept with the town ----------------
// s: { spot: [state (0 fresh, 1 half done: an ambush beaten, its stash waiting; 2 done), day it was done, times renewed] }
// lit: { region: day its waystone was lit }
function hWayBlank() { return { s: {}, lit: {}, trips: 0 }; }
function hWayLoad(S, d) {
  const q = S.way = hWayBlank(); if (!d || typeof d !== 'object') return;
  if (d.s && typeof d.s === 'object') for (const k in d.s) { const r = d.s[k]; if (!/^\d{1,5}$/.test(k) || !Array.isArray(r)) continue; q.s[k] = [clamp(r[0] | 0, 0, 2), max(0, r[1] | 0), clamp(r[2] | 0, 0, 999)]; }
  if (d.lit && typeof d.lit === 'object') for (const k in d.lit) if (/^\d{1,3}$/.test(k)) q.lit[k] = max(1, d.lit[k] | 0);
  q.trips = max(0, d.trips | 0);
}
function hWaySave() {
  const S = HS.way, s = {}; for (const k in S.s) { const r = S.s[k], p = HC.way && HC.way.spots[k]; s[k] = [r[0] === 1 && !(p && hWayKind(p) === 'ambush') ? 0 : r[0], r[1], r[2]]; }
  return { s, lit: Object.assign({}, S.lit), trips: S.trips };
}
// a world has opened: nothing put down by the road's luck yet, nobody out
function hWayBegin() {
  Object.assign(HWAY, { tmp: [], live: {}, beat: HU.t, last: '', tset: 0, at: [], log: [], luckN: 0, lastK: '', tryT: 0, from: null, dests: null, sel: 0 });
  if (HC.way) for (const p of HC.way.spots) { p.said = 0; p.kk = null; } hWayKeptFix();
  // (a clearing the road's luck made in a wood is not kept: the trees stand again)
  if (HC.wildG && HC.wildG.some(g => g.tmp)) { HC.wildG = HC.wildG.filter(g => !g.tmp); HC.things.clear(); }
}
const hWayKeptFix = () => { HWAY.kept = HS && HS.way ? Object.keys(HS.way.lit).length : 0; };
const hWayRec = p => HS.way.s[p.id] || [0, 0, 0];
const hWaySt = p => p.tmp ? p.st : hWayRec(p)[0];
const hWayKey = p => p.tmp ? p.id : 's' + p.id;
const hWayTimes = p => p.tmp ? 1 : hWayRec(p)[2] + 1;
function hWaySet(p, st) { if (p.tmp) { p.st = st; return; } const S = HS.way.s, r = S[p.id] || (S[p.id] = [0, 0, 0]); r[0] = st; r[1] = hTownDay(); G.dirty = true; }
// which kind a place by the road holds now: by its ring and its land, and by how many times it has held something
function hWayPick(W, R, bio, no) {
  const B = BALANCE_CONFIG.travel.bio, L = []; let tot = 0;
  for (const k in W) { if (no && no.includes(k)) continue; const w = W[k] * (B[k] && B[k][bio] || 1); if (w > 0) { L.push([k, w]); tot += w; } }
  let r = R() * tot; for (const [k, w] of L) if ((r -= w) <= 0) return k; return L.length ? L[L.length - 1][0] : 'wagon';
}
function hWayKind(p) {
  if (p.tmp) return p.k; const n = hWayRec(p)[2];
  if (p.kk && p.kn === n) return p.kk; p.kn = n;
  return p.kk = hWayPick(BALANCE_CONFIG.travel.kinds[min(3, p.ring)], mulberry32((p.seed * 31 + n * 7919) | 0), p.bio, hWayQuietReg(p.reg) ? BALANCE_CONFIG.travel.quiet.kinds : null);
}
// ---------------- the quiet road (2.11) ----------------
// the stone nearest the hearth (null with no stones laid)
function hWayFirst() { const C = HC; if (!C.way || !C.way.stones.length) return null; if (C.way.first === undefined || !C.way.stones[C.way.first]) { let b = -1, bd = 1e9; for (const s of C.way.stones) { const d = hypot(s.x - hMid(), s.y - 184); if (d < bd) { bd = d; b = s.id; } } C.way.first = b; } return C.way.stones[C.way.first] || null; }
// whether the quiet road's rule holds now: the town in its first days, the first stone not yet lit
function hWayQuietOn() { const Q = BALANCE_CONFIG.travel.quiet, f = hWayFirst(); return !!(Q && f && HS && HS.way && !HS.way.lit[f.reg] && hTownDay() <= Q.days); }
// whether a region's roads are the quiet road: the hearth's own and the first stone's, while the rule holds
function hWayQuietReg(reg) { if (!hWayQuietOn()) return false; const f = hWayFirst(), home = HC.regs.find(r => r.home); return reg === f.reg || (home && reg === home.id); }
// whether a place is in the quiet country: in one of its regions, and not inside a hostile place (a den, barrow or camp
// walked into is woken, quiet or not)
// the quiet road, for those who would come at one of yours (2.11): a band of the country (a den's pack, a barrow's husks,
// a camp's outlaws, a stronghold's garrison or its bowmen, a band met on the road) is no enemy of one of yours who stands
// on the quiet ground, until it is struck, or walked into (hWayQuietAt). A raid's people, and the wolves of the first
// night, are not bound by it. u: the one looking; o: the one looked at. Asked for every pair that is near (hHostile), so
// the ground is read once a tick for each body looked at
function hWayQuietSpare(u, o) {
  if (hRingSpare(u, o)) return true;   // (5.12: and the first ring about the town, whatever the day: 94-threats.js)
  if (u.team === 0 || o.team !== 0 || u.raid || u.night1 || !HS || !HS.way) return false; const q = u.sq, Q = BALANCE_CONFIG.travel.quiet; if (!Q) return false; const t = HU.t;
  if (q && (q.raid || q.night1)) return false;
  if ((u.hurtT && t - u.hurtT < Q.provoked) || (q && q.hurtT && t - q.hurtT < Q.provoked)) return false;   // (struck lately: roused)
  if (o.qT !== t) { o.qT = t; o.qAt = hWayQuietAt(o.x, o.y); } return o.qAt;
}
// the ground about every den, barrow and camp not yet dealt with, as far as a body walking by would wake it, and a
// little further (poke + skirt): the way-finder keeps yours out of it where it can (hPath, 10-country.js). Made once, and
// again when a place is cleared
function hWayDanger() {
  const C = HC; if (!C.k || !HS || !HS.land) return null; const live = C.sites.filter(s => (s.kind === 'den' || s.kind === 'barrow' || s.kind === 'camp') && !hLandOf(s).c), key = live.map(s => s.id).join(',');
  if (C.dz && C.dzKey === key) return C.dz; const Q = BALANCE_CONFIG.travel.quiet, dz = new Uint8Array(C.tw * C.th);
  for (const s of live) {
    const R = s.r + Q.poke + Q.skirt, i0 = max(0, floor((s.x - R - C.x0) / 16)), i1 = min(C.tw - 1, floor((s.x + R - C.x0) / 16)), j0 = max(0, floor((s.y - R - C.y0) / 16)), j1 = min(C.th - 1, floor((s.y + R - C.y0) / 16));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (hypot(C.x0 + i * 16 + 8 - s.x, C.y0 + j * 16 + 8 - s.y) < R) dz[j * C.tw + i] = 1;
  }
  C.dz = dz; C.dzKey = key; return dz;
}
function hWayQuietAt(x, y) { const C = HC; if (!hWayQuietOn() || !hInCountry(x, y)) return false; const r = hRegAt(x, y); if (!r || !hWayQuietReg(r.id)) return false; const k = BALANCE_CONFIG.travel.quiet.poke; for (const s of C.sites) if ((s.kind === 'den' || s.kind === 'barrow' || s.kind === 'camp') && hypot(s.x - x, s.y - y) < s.r + k) return false; return true; }

// ---------------- laid out with the country ----------------
function hWayMake() {
  const C = HC, T = BALANCE_CONFIG.travel, Wy = T.way, R = mulberry32((SEED ^ 0x57415953) | 0), mid = hMid(), stones = [], spots = [], lamps = {};
  C.way = { stones, spots, lamps }; const sanct = C.sanct ? C.sanct.list : [];
  const clear = (x, y, r, m) => {
    for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + r + m) return false;
    for (const q of C.wild || []) if (hypot(q.x - x, q.y - y) < q.r + r + m) return false;
    for (const q of sanct) if (hypot(q.x - x, q.y - y) < q.r + r + m) return false;
    return !hInCastle(x, y, r + m + 90);
  };
  // dry, open ground that can be walked to, well clear of every other place (verge: on a road's verge, as a waystone
  // stands; else off the road altogether), with nothing of rock or water in its ring
  const ground = (x, y, r, verge) => {
    if (!hInCountry(x, y, r + 40) || hInTown(x - mid, y) || hypot(x - mid, (y - 184) * 1.6) < Wy.home * (verge ? .8 : 1)) return false;
    const t = hTileOf(x, y), k = C.k[t]; if (!C.ok[t] || !HK_COST[k] || k === HK.road || k === HK.bridge) return false;
    const lx = x - C.x0, ly = y - C.y0, rd = hMapAt(C.rd, lx, ly); if (rd < (verge ? 140 : 150) || (verge && rd > 236) || hMapAt(C.wt, lx, ly) < 200) return false;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, X = x + cos(a) * r * .8, Y = y + sin(a) * r * .6, kk = hInCountry(X, Y, 8) ? C.k[hTileOf(X, Y)] : HK.water; if (kk === HK.water || kk === HK.bridge || kk === HK.rock) return false; }
    return clear(x, y, r, 30);
  };
  // the waystones: on the verge of a road by each region's crossroads (or failing that, anywhere open near it), and
  // clear of every den, barrow and camp by travel.stone.clear (2.11: a stone is safe ground. Where no such spot is
  // found the nearest open one is taken as before)
  const hostile = C.sites.filter(q => q.kind === 'den' || q.kind === 'barrow' || q.kind === 'camp'), room = (x, y) => { let m = 1e9; for (const q of hostile) m = min(m, hypot(q.x - x, q.y - y) - q.r); return m; };
  for (const reg of C.regs) {
    if (reg.home) continue; let got = null, best = -1e9;
    // (the verge of a road first, open ground near the crossroads failing that; of what is found, the spot with the most
    // room from the hostile places: the first quiet one on the verge, else the best there is)
    for (const verge of [1, 0]) { for (let d = 30; d <= (verge ? 330 : 520) && !(got && best >= T.stone.clear); d += 12) {
      const n = max(1, round(d * TAU / 30)), a0 = R() * TAU;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, x = round(reg.cx + cos(a) * d), y = round(reg.cy + sin(a) * d * .8); if (hRegAt(x, y) !== reg || !ground(x, y, 26, verge)) continue; const m = room(x, y); if (m > best) { best = m; got = [x, y]; } if (m >= T.stone.clear) break; }
    } if (got && best >= T.stone.clear) break; }
    if (got) stones.push({ id: stones.length, reg: reg.id, x: got[0], y: got[1], r: 26, seed: (R() * 997) | 0, stone: 1 });
  }
  // the places by the roads: one every so often along each, out from its edge, the sides taken in turn
  const far = (x, y, m) => !spots.some(q => hypot(q.x - x, q.y - y) < m) && !stones.some(q => hypot(q.x - x, q.y - y) < m * .5);
  for (const road of C.roads) {
    const P = road.pts; let acc = 0, next = Wy.every[0] * (.15 + .6 * R()), side = R() < .5 ? 1 : -1;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i]; acc += hypot(bx - ax, by - ay); if (acc < next) continue;
      const a = atan2(by - ay, bx - ax); let ok = null;
      for (let tr = 0; tr < 6 && !ok; tr++) { const s = tr & 1 ? -side : side, off = road.hw + Wy.off[0] + R() * (Wy.off[1] - Wy.off[0]) + (tr >> 1) * 12, x = round(bx - sin(a) * off * s), y = round(by + cos(a) * off * s * .9); if (ground(x, y, Wy.r, 0) && far(x, y, Wy.apart)) ok = [x, y, s]; }
      if (!ok) { next = acc + 40; continue; }   // (no room here: a little further along)
      const reg = hRegAt(ok[0], ok[1]); spots.push({ id: spots.length, x: ok[0], y: ok[1], r: Wy.r, reg: reg.id, ring: reg.ring | 0, bio: reg.bio, seed: (R() * 99991) | 0, a, side: ok[2], said: 0, kk: null, kn: -1 });
      side = -ok[2]; acc = 0; next = Wy.every[0] + R() * (Wy.every[1] - Wy.every[0]);
    }
  }
  // the lamps a lit waystone hangs along its region's roads: on the open verge, the sides taken in turn
  for (const s of stones) lamps[s.reg] = [];
  for (const road of C.roads) {
    const P = road.pts; let acc = 0, sd = 1;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i]; acc += hypot(bx - ax, by - ay); if (acc < T.stone.lamp) continue; acc = 0; sd = -sd;
      const a = atan2(by - ay, bx - ax), off = road.hw + 12, x = round(bx - sin(a) * off * sd), y = round(by + cos(a) * off * sd), reg = hRegAt(x, y); if (!lamps[reg.id] || !hInCountry(x, y, 30)) continue;
      const t = hTileOf(x, y), tk = C.k[t]; if ((tk !== HK.grass && tk !== HK.wood && tk !== HK.marsh) || hMapAt(C.rd, x - C.x0, y - C.y0) < 140 || hMapAt(C.wt, x - C.x0, y - C.y0) < 200) continue;
      if (!clear(x, y, 6, 14) || spots.some(q => hypot(q.x - x, q.y - y) < q.r + 12) || stones.some(q => hypot(q.x - x, q.y - y) < 60)) continue;
      lamps[reg.id].push([x, y, (R() * 97) | 0]);
    }
  }
  // each is open ground: the wood and the marsh in it made grass, nothing that grows stands in it (10-country.js reads
  // C.wildG), and what lay to be gathered under it is out of reach
  const all = stones.concat(spots);
  for (const p of all) {
    hSanctOpenTiles(p, 1);
    for (const n of C.nodes) if (!n.cz && hypot(n.x - p.x, n.y - p.y) < p.r * .9) n.cz = 1;
  }
  C.wildG = (C.wildG || []).concat(all.map(p => ({ x: p.x, y: p.y, r: p.r, way: 1 })));
}

// ---------------- what each looks like ----------------
// [{ k, lv, x, y, seed, b: what cannot be walked through, as [half width, depth] }], as each now stands
function hWayParts(p) {
  const st = p.stone ? 0 : hWaySt(p), k = p.stone ? 'stone' : hWayKind(p), out = [], sd = p.seed | 0, put = (lv, ox, oy, b) => out.push({ k: 'poi', lv, x: p.x + ox, y: p.y + oy, seed: (sd + out.length * 13) % 97, b });
  if (k === 'wagon') put(st >= 2 ? 31 : 30, 0, 0, [20, 6]);
  else if (k === 'herbs') { const lv = st >= 2 ? 33 : 32; put(lv, 0, 0); put(lv, 20, 9); put(lv, -19, 11); }
  else if (k === 'vein') put(st >= 2 ? 35 : 34, 0, 0, [22, 8]);
  else if (k === 'rune') put(st >= 2 ? 37 : 36, 0, 0, [5, 3]);
  else if (k === 'shrine') put(st >= 2 ? 39 : 38, 0, 0, [13, 6]);
  else if (k === 'ambush') { put(40, 0, 0); if (st === 1) put(41, 20, 14, [7, 4]); }
  else if (k === 'traveler') put(st >= 2 ? 45 : 42 + sd % 3, 0, 0, st < 2 && sd % 3 === 0 ? [14, 5] : null);
  else if (k === 'patrol') put(st >= 2 ? 47 : 46, 0, 0, [12, 5]);
  else if (k === 'stone') put(HS.way.lit[p.reg] ? 49 : 48, 0, 0, [7, 5]);
  return out;
}
// what cannot be walked through (10-country.js asks, with the rest of the country's): the places by the roads and the
// waystones (what the road's luck puts down is too slight to stand in anyone's way)
function hWayBlocks() { if (!HC.way || !HS || !HS.way) return; for (const p of HC.way.stones.concat(HC.way.spots)) for (const q of hWayParts(p)) if (q.b) hBlock(q.x - q.b[0], q.y - q.b[1], q.x + q.b[0], q.y); }
// what stands, for the frame being drawn (14-view.js asks)
function hWayList(list, lights, shine, x0, x1, y0, y1) {
  const C = HC; if (!C.way || !HS || !HS.way) return;
  const add = p => {
    if (p.x + 90 < x0 || p.x - 90 > x1 || p.y + 60 < y0 || p.y - 100 > y1) return;
    for (const q of hWayParts(p)) {
      if (q.x < x0 || q.x > x1 || q.y < y0 - 10 || q.y > y1 + 70) continue; const sp = hearthSprite(q.k, q.lv, q.seed); list.push([q.y, 0, [q.y, q.x, q.k, q.lv, q.seed]]);
      if (sp.glow.length || sp.fire.length || sp.win.length) shine.push([sp, q.x - sp.ax, q.y - sp.h, 0, 1]);
      for (const f of sp.fire) list.push([q.y + .5, 2, () => hFlame(ctx, q.x - sp.ax + f[0], q.y - sp.h + f[1], f[2], .9)]);
    }
  };
  for (const p of C.way.spots) add(p); for (const p of HWAY.tmp) add(p); for (const s of C.way.stones) add(s);
  // the lamps along a kept region's roads
  for (const s of C.way.stones) {
    if (!HS.way.lit[s.reg]) continue; const R = C.regs[s.reg]; if (R.x > x1 || R.x + HREG.w < x0 || R.y > y1 + 70 || R.y + HREG.h < y0 - 10) continue;
    for (const L of C.way.lamps[s.reg] || []) { if (L[0] < x0 || L[0] > x1 || L[1] < y0 - 10 || L[1] > y1 + 70) continue; const sd = L[2] % 7, sp = hearthSprite('poi', 50, sd); list.push([L[1], 0, [L[1], L[0], 'poi', 50, sd]]); shine.push([sp, L[0] - sp.ax, L[1] - sp.h, 0, 1]); }
  }
}
// what gives light after dark (28-witch.js asks): a lit waystone a great ring of it, its lamps along the roads, a scouts'
// fire, a runestone, a cursed shrine's candles
function hWayLights(lights, x0, x1, y0, y1) {
  const C = HC; if (!C.way || !HS || !HS.way) return; const inb = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  for (const s of C.way.stones) {
    if (!HS.way.lit[s.reg]) continue; if (inb(s.x, s.y, 160)) lights.push([s.x, s.y - 30, 150, BALANCE_CONFIG.firelight.lamp]);
    const R = C.regs[s.reg]; if (R.x > x1 + 60 || R.x + HREG.w < x0 - 60 || R.y > y1 + 60 || R.y + HREG.h < y0 - 60) continue;
    for (const L of C.way.lamps[s.reg] || []) if (inb(L[0], L[1], 60)) lights.push([L[0] + 5, L[1] - 22, 46, BALANCE_CONFIG.firelight.lamp]);
  }
  const one = p => { if (!inb(p.x, p.y, 80) || hWaySt(p) >= 2) return; const k = hWayKind(p); if (k === 'patrol') lights.push([p.x + 10, p.y - 4, 40, BALANCE_CONFIG.firelight.lamp]); else if (k === 'rune') lights.push([p.x, p.y - 14, 26]); else if (k === 'shrine') lights.push([p.x, p.y - 12, 28]); };
  for (const p of C.way.spots) one(p); for (const p of HWAY.tmp) one(p);
}
// what shines in its own colour, over the dark and the fog (14-view.js asks): a runestone's rune flickering, a cursed
// shrine's red, the fire on a lit waystone
function hWayGlow(c, al) {
  const C = HC; if (!C.way || !HS || !HS.way) return; const t = HU.t, nk = hNightK(), L = TOWN.vl, T = TOWN.vt, Rt = L + TOWN.vw, B = T + TOWN.vh, inV = p => p.x > L - 60 && p.x < Rt + 60 && p.y > T - 60 && p.y < B + 90;
  const one = p => {
    if (!inV(p) || hWaySt(p) >= 2) return; const k = hWayKind(p);
    if (k === 'rune') { const f = .45 + .3 * sin(t * .13 + p.seed) + ((t + p.seed) % 47 < 3 ? .3 : 0); hGlowDot(c, p.x, p.y - 16, 10, '143,245,200', f * (.35 + nk)); }
    else if (k === 'shrine') hGlowDot(c, p.x, p.y - 14, 12, '255,80,64', (.3 + .2 * sin(t * .05 + p.seed)) * (.3 + nk));
  };
  for (const p of C.way.spots) one(p); for (const p of HWAY.tmp) one(p);
  for (const s of C.way.stones) if (inV(s) && HS.way.lit[s.reg]) hGlowDot(c, s.x, s.y - 38, 18, '255,170,80', .2 + .4 * nk + .05 * sin(t * .2 + s.seed));
}
// on the small map: the waystones (lit, or cold where the region is known), and what is by the roads once seen (8-panels.js asks)
function hWayMini(dot, P) {
  const C = HC; if (!C.way || !HS || !HS.way) return; const S = HS;
  for (const s of C.way.stones) { const lit = S.way.lit[s.reg]; if (lit) dot(P(s.x, s.y), '#ffb347', 3); else if (S.seen[s.reg]) dot(P(s.x, s.y), '#8b8fa3', 2); }
  const one = p => { if (hWaySt(p) >= 2 || !hFogSeen(p.x, p.y)) return; const k = hWayKind(p); dot(P(p.x, p.y), k === 'ambush' || k === 'patrol' || k === 'shrine' ? '#ff9a8a' : '#e9dcc0', 2); };
  for (const p of C.way.spots) one(p); for (const p of HWAY.tmp) one(p);
}
// on the war table: the waystones, lit and cold (18-wartable.js asks)
function hWayTable(c, P) {
  const C = HC; if (!C.way || !HS || !HS.way) return;
  for (const s of C.way.stones) { if (!HS.seen[s.reg]) continue; const p = P(s.x, s.y), lit = HS.way.lit[s.reg]; c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 3, 5, 6); c.fillStyle = lit ? '#ffb347' : '#5a5468'; c.fillRect(p[0] - 1, p[1] - 2, 3, 4); if (lit) { c.fillStyle = '#ffd35a'; c.fillRect(p[0], p[1] - 2, 1, 1); } }
}

// ---------------- what can be done at each ----------------
// a number from a range [a, b]; with a place given, iron, ore and the like grow by its ring
function hWayN(a, p) { return a[0] + floor(Math.random() * (a[1] - a[0] + 1)) + (p ? round(BALANCE_CONFIG.travel.ringK * a[0] * p.ring) : 0); }
function hWayAct(p, k, st, live) {
  const T = BALANCE_CONFIG.travel;
  if (k === 'wagon') return { label: 'search the wagon', hold: T.wagon.hold, act: () => hWayWagon(p) };
  if (k === 'herbs') return { label: 'gather the herbs', hold: T.herbs.hold, act: () => hWayHerbs(p) };
  if (k === 'vein') return { label: 'dig out the vein', hold: T.vein.hold, act: () => hWayVein(p) };
  if (k === 'rune') return { label: 'lay a hand on the runestone', hold: T.rune.hold, act: () => hWayRune(p) };
  if (k === 'shrine') return live ? { label: "the shrine's shades are up", act: () => hSay('Put the shades down first.', '#ff9a8a') } : { label: 'cleanse the shrine', hold: T.shrine.hold, act: () => hWayCleanse(p) };
  if (k === 'ambush') return st === 1 ? { label: "open the outlaws' stash", hold: T.ambush.hold, ox: 20, oy: 2, act: () => hWayStash(p) } : !live && hWaySafe(p.x, p.y) ? { label: 'search the clearing', hold: T.ambush.hold, act: () => hWayStash(p) } : null;
  if (k === 'traveler') return live ? { label: 'wolves are about the traveler', act: () => hSay('Drive the wolves off first.', '#ff9a8a') } : { label: 'free the traveler', hold: T.traveler.hold, act: () => hWayFree(p) };
  if (k === 'patrol') return live ? null : { label: 'search the bivouac', hold: T.patrol.hold, act: () => hWayBivouac(p) };
  return null;
}
// (15-warden.js asks: what the warden could do here)
function hWayNear(put) {
  const C = HC, u = HU.cmd, S = HS; if (!C.way || !S || !S.way || !u) return; const T = BALANCE_CONFIG.travel;
  const one = p => {
    if (abs(p.x - u.x) > p.r + 40 || abs(p.y - u.y) > p.r + 40) return; const st = hWaySt(p); if (st >= 2) return;
    const k = hWayKind(p), A = hWayAct(p, k, st, !!HWAY.live[hWayKey(p)]); if (!A) return;
    put(p.x + (A.ox | 0), p.y + 12 + (A.oy | 0), 32, { label: A.label, ref: 'way:' + p.id + ':' + st + (A.hold ? '' : 'n'), hold: A.hold || 0, h: 26, act: A.act }, -6);
  };
  for (const p of C.way.spots) one(p); for (const p of HWAY.tmp) one(p);
  // the waystones: lit, or the road from them
  for (const s of C.way.stones) {
    if (abs(s.x - u.x) > 80 || abs(s.y - u.y) > 80) continue;
    if (!S.way.lit[s.reg]) { const c0 = hWayCost(s), lack = hSanctLack(c0), foe = hFoeAware(u, 260); put(s.x, s.y + 10, 34, { label: foe ? 'the waystone: not with foes this near' : lack ? 'light the waystone: wants ' + hSanctCost(c0) : 'light the waystone (' + hSanctCost(c0) + ')', ref: 'waystone' + s.id, hold: lack || foe ? 0 : T.stone.hold, h: 30, tough: 1, grey: !!(foe || lack), why: 1, act: () => hWayLight(s) }, -6); }   /* (why: its words say what it waits on, so it is still named under another prompt: 15-warden.js hNearPick) */
    else put(s.x, s.y + 10, 34, { label: 'take the road from the waystone', ref: 'waytravel' + s.id, h: 30, act: () => hTravelOpen({ k: 'stone', id: s.reg, x: s.x, y: s.y + 26 }) }, -6);
  }
  // the hearth, and a place of yours, are where a journey can start as well
  // (the hearth: E there opens its card, where TAKE THE ROAD is; never the road itself, 8.12. 69-first-hour.js hHearthNear)
  for (const s of C.sites) { if (abs(s.x - u.x) > 600 || abs(s.y - u.y) > 600) continue; const a = hTravelSiteAt(s); if (abs(a[0] - u.x) > 50 || abs(a[1] - u.y) > 50 || !hTravelSiteOk(s)) continue; put(a[0], a[1], 40, { label: 'take the road from ' + hTravelFromName({ k: 'site', id: s.id }), ref: 'travel:site' + s.id, h: 26, act: () => hTravelOpen({ k: 'site', id: s.id, x: a[0], y: a[1] }) }, 8); }
}
function hWayWagon(p) {
  const T = BALANCE_CONFIG.travel.wagon, o = { wood: hWayN(T.wood), food: hWayN(T.food), iron: hWayN(T.iron, p) }; if (Math.random() < T.ember) o.ember = 1 + (Math.random() < .5 ? 1 : 0); if (Math.random() < T.relics) o.relics = 1;
  hWaySet(p, 2); hWildLoot(p, o); sfx('pickup', 0); hFx('dust', p.x, p.y - 4, { life: 14 });
  hSay(o.relics ? 'Under the sacking, wrapped in oilcloth: something old and holy. Whoever drove this knew what they carried.' : 'Whatever drove them off the road, they left in a hurry. Their loss.', '#d8c8a0'); return false;
}
function hWayHerbs(p) {
  const T = BALANCE_CONFIG.travel.herbs, u = HU.cmd; hWaySet(p, 2); hWildLoot(p, { food: hWayN(T.food) }); hReagAdd('root', T.root + (Math.random() < T.more ? 1 : 0), p.x, p.y - 52); sfx('pickup', 0);
  if (u && u.hp < u.maxhp * .9) { const n = round(u.maxhp * T.mend); u.hp = min(u.maxhp, u.hp + n); hPopAt(u.x, u.y - 28, '+' + n, '#7ddc6f'); hSay('You chew a leaf of it as you work. The ache goes out of your wounds.', '#7ddc6f'); }
  else hSay('Good herbs, and a root shaped like a little man among them.', '#9bcc68'); return false;
}
function hWayVein(p) {
  const T = BALANCE_CONFIG.travel.vein, o = { ore: hWayN(T.ore, p), ember: hWayN(T.ember) }; if (p.ring && Math.random() < T.crystal) o.crystal = 1;
  hWaySet(p, 2); hWildLoot(p, o); sfx('anvil', 0); hFx('dust', p.x, p.y - 6, { life: 16 }); G.shake = max(G.shake, 2);
  hSay(o.crystal ? 'The seam runs to crystal at its heart. You prise it out whole.' : 'The ore comes away in good lumps. A smelter will be glad of it.', '#d8a27a'); return false;
}
function hWayRune(p) {
  const T = BALANCE_CONFIG.travel.rune, u = HU.cmd, W = HS.witch, boon = ['swift', 'sight', 'mend'][(p.seed + hWayTimes(p)) % 3]; hWaySet(p, 2);
  if (W) W.ess = min(hEssMax(), W.ess + T.ess); sfx('rite', 0); hFx('ring', p.x, p.y - 10, { life: 24, r: 26, col: '#8ff5c8' }); G.dirty = true;
  if (boon === 'swift' && u) { u.haste = HU.t + T.swift; G.banner = { text: 'THE RUNE OF THE ROAD', sub: 'your feet are lighter for a while', t: 0 }; hChron('The rune flares once and goes dark. Your legs feel lighter.', '#8ff5c8', { me: 1 }); }
  else if (boon === 'sight') { if (typeof hFogReveal === 'function') hFogReveal(p.x, p.y, T.sight); for (const R of HC.regs) if (!HS.seen[R.id] && hypot(R.cx - p.x, R.cy - p.y) < T.sight) HS.seen[R.id] = 1; G.banner = { text: 'THE RUNE OF SIGHT', sub: 'the country about it is on your map', t: 0 }; hChron('For a moment you see the country about you as a bird would. It stays with you.', '#8ff5c8', { me: 1 }); }
  else { if (u) u.hp = u.maxhp; hSay('The rune is warm under your hand. Your wounds close.', '#8ff5c8'); }
  return false;
}
function hWayCleanse(p) { if (HWAY.live[hWayKey(p)]) return false; hWayKeep(p, 'shrine'); sfx('hexed', 0); hFx('ring', p.x, p.y - 8, { life: 26, r: 30, col: '#ff5a4a' }); hSay("The idol's eyes open as you break its candles. Shades come up out of the ground about it.", '#ff9a8a'); return false; }
function hWayStash(p) {
  const T = BALANCE_CONFIG.travel.ambush, o = { iron: hWayN([T.iron, T.iron], p), food: T.food, ember: T.ember }; if (Math.random() < T.relics) o.relics = 1;
  hWaySet(p, 2); hWildLoot(p, o); sfx('pickup', 0); hSay(o.relics ? 'The outlaws had been robbing a chapel as well as the road.' : 'What the outlaws had taken off the road, and not yet sold.', '#d8c8a0'); return false;
}
function hWayFree(p) {
  const T = BALANCE_CONFIG.travel.traveler, S = HS; if (HWAY.live[hWayKey(p)]) return false; hWaySet(p, 2); sfx('chime', 0); hFx('ring', p.x, p.y - 6, { life: 20, r: 18, col: '#ffd35a' });
  const bed = S.fire > 0 && S.folk.length + S.army.length < hBeds();
  if (bed) { S.come = min(S.come || T.come, T.come); hSay('"Bless you. I saw your fire from the hills; I will make for it. I can work." They will be at the hearth soon.', '#ffd35a'); }
  else { hWildLoot(p, { food: T.food, iron: T.iron }); hSay('"Bless you. Take this; it is all I have that is worth anything."', '#ffd35a'); }
  if (!hWayTip(p, 'They tell you of ')) hSay('"There is nothing out here you do not know already, I think."', '#d8c8a0'); G.dirty = true; return false;
}
function hWayBivouac(p) { const T = BALANCE_CONFIG.travel.patrol; hWaySet(p, 2); hWildLoot(p, { food: T.food, iron: 1 }); sfx('pickup', 0); hSay('The scouts have not come back to it. What they left is yours.', '#d8c8a0'); return false; }
// what a traveler or a scout's map tells you: the nearest place you do not know yet goes on your map
function hWayTip(p, said) {
  const S = HS; let best = null, bd = 1e9; for (const s of HC.sites) { if (S.seen[s.reg] && hFogSeen(s.x, s.y)) continue; const d = hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = s; } }
  if (!best) return false; S.seen[best.reg] = 1; if (typeof hFogReveal === 'function') hFogReveal(best.x, best.y, 360); G.dirty = true;
  hSay(said + hSiteName(best) + ', ' + hWayDir(p.x, p.y, best.x, best.y) + '. It is on your map now.', '#ffd35a'); return true;
}
function hWayDir(x0, y0, x1, y1) { const k = ((round(atan2(y1 - y0, x1 - x0) / (PI / 4)) % 8) + 8) % 8; return (hypot(x1 - x0, y1 - y0) < 900 ? 'a short way ' : 'away ') + ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][k]; }

// ---------------- who comes out ----------------
// a free point near another, on ground that can be stood on
function hWayFreeAt(x, y, r = 6) { for (let k = 0; k < 40; k++) { const a = k * 2.4, d = k * 5, X = x + cos(a) * d, Y = y + sin(a) * d * .8; if (hInCountry(X, Y, 20) && !hFree(X, Y, r, 0)) return [round(X), round(Y)]; } return null; }
// those who keep a place, or come to it: shades at a shrine, outlaws out of an ambush, scouts on the road, wolves at a
// traveler's cries. HWAY.live[key]: { p, k, units, n0 }
function hWayKeep(p, k) {
  const key = hWayKey(p), ring = p.ring | 0, V = HWAY.live[key] = { p, k, units: [], n0: 0 }, u = HU.cmd, deep = p.bio === 'ash';
  const at = (x, y) => hWayFreeAt(x, y) || [x, y];
  if (k === 'shrine') {
    const q = hSquad({ team: 2, brain: hMobMind, ax: p.x, ay: p.y + 24, dir: PI / 2, form: 'loose', see: 260, pace: .8, wb: { post: [p.x, p.y + 24, PI / 2], wake: 220, seek: 1 } });
    for (let i = 0, n = 2 + ring; i < n; i++) { const a = i / n * TAU, s = at(p.x + cos(a) * 36, p.y + 18 + sin(a) * 22), w = hHusk(s[0], s[1], ring + 1, false); hJoin(q, w); V.units.push(w); }
    if (ring >= 2) { const s = at(p.x, p.y + 36), w = hHusk(s[0], s[1], 3, true); q.cap = w; hJoin(q, w); V.units.push(w); } q.cx = p.x; q.cy = p.y + 24;
  } else if (k === 'ambush' || k === 'patrol') {
    const n = (k === 'ambush' ? 2 : 1) + ring + (k === 'patrol' ? 1 : 0), a = u ? atan2(u.y - p.y, u.x - p.x) : 0;
    if (k === 'ambush' && deep) {   // (out in the ash it is the dead that lie in wait)
      for (const sd of [-1, 1]) { const cx = u.x + cos(a + sd * PI / 2) * 90, cy = u.y + sin(a + sd * PI / 2) * 60, q = hSquad({ team: 2, brain: hMobMind, ax: cx, ay: cy, dir: a, form: 'loose', see: 300, pace: .9, wb: { wake: 300, seek: 1 } }); for (let i = 0; i < ceil(n / 2); i++) { const s = at(cx + i * 12, cy + (i & 1) * 9), w = hHusk(s[0], s[1], ring + 1, false); hJoin(q, w); V.units.push(w); } q.cx = cx; q.cy = cy; }
    } else {
      const sides = k === 'ambush' ? [-1, 1] : [0], CL = k === 'ambush' ? ['brute', 'spear', 'archer', 'brute', 'archer'].map(q => hClub(q, hRegAt(p.x, p.y))) : ['spear', 'archer', 'thief', 'spear', 'archer'];
      let i = 0;
      for (const sd of sides) {
        const cx = k === 'ambush' ? u.x + cos(a + sd * PI / 2) * 92 : p.x + 14, cy = k === 'ambush' ? u.y + sin(a + sd * PI / 2) * 62 : p.y + 16, m = k === 'ambush' ? ceil(n / 2) : n;
        const goal = k === 'patrol' ? hWayBeat(p, 1) : null, q = hSquad({ team: 9, brain: hWarband, ax: cx, ay: cy, dir: a, col: HRCOL[3][0], home: [cx - cos(a) * 520, cy - sin(a) * 520], onHome: hScatter, wb: { trait: k === 'ambush' ? 'bold' : 'wary', st: 'idle', see: k === 'ambush' ? 320 : 230, goal } });
        if (k === 'patrol') { q.wb.ends = [hWayBeat(p, 1), [p.x + 14, p.y + 16]]; q.wb.end = 0; q.onThere = hWayTurn; }
        for (let j = 0; j < m; j++, i++) { const cls = CL[i % CL.length], s = at(cx + ((j * 37) % 40) - 20, cy + ((j * 53) % 24) - 12), w = hRaider(cls, s[0], s[1], 9, 3, 1 + ring, clamp(ring - 1, 0, 2), { pk: cls, onDie: hWildDie, drop: ['iron', 1, .5], name: k === 'patrol' ? 'an outlaw scout' : 'an outlaw' }); hJoin(q, w); V.units.push(w); }
        q.cx = cx; q.cy = cy;
      }
    }
  } else if (k === 'wolves') { const a = Math.random() * TAU; hWildBand('wolf', 2 + ring + (ring ? hTraitK('pack', 0) : 0), p.x + cos(a) * 110, p.y + sin(a) * 70, 1, { stalk: 1, post: [p.x, p.y, 0] }, V.units); }
  V.n0 = V.units.length; return V;
}
// where the scouts walk to and back along the road (or, for those the road's luck put down, toward where you came from)
function hWayBeat(p, out) { const W = BALANCE_CONFIG.travel.patrol.walk, a = p.tmp ? p.a + PI : p.a + (p.seed & 1 ? PI : 0), x = p.x + cos(a) * W * out, y = p.y + sin(a) * W * out * .8; return hWayFreeAt(x, y, 8) || [p.x, p.y + 20]; }
function hWayTurn(q) { const W = q.wb; W.end = 1 - W.end; W.goal = W.ends[W.end]; W.st = 'idle'; }
// beaten: what each gives
function hWayBeaten(p, k) {
  const T = BALANCE_CONFIG.travel; sfx('quest', 0);
  if (k === 'shrine') { const S = T.shrine, W = HS.witch, o = { ember: S.ember }; if (p.ring >= 2) o.relics = S.relics; hWaySet(p, 2); if (W) W.ess = min(hEssMax(), W.ess + S.ess); hWildLoot(p, o); hFx('ring', p.x, p.y - 8, { life: 30, r: 40, col: '#8fd8ff' }); G.banner = { text: 'THE SHRINE IS CLEANSED', sub: 'the curse is lifted, and what was given to it is yours', t: 0 }; }
  else if (k === 'ambush') { hWaySet(p, 1); G.banner = { text: 'THE AMBUSH IS BEATEN', sub: 'their stash lies in the brush: open it', t: 0 }; }
  else if (k === 'patrol') { const P = T.patrol; hWaySet(p, 2); const u = HU.cmd; hWildLoot(u && hAlive(u) ? u : p, { iron: hWayN([P.iron, P.iron], p), food: P.food }); G.banner = { text: 'THE SCOUTS ARE BEATEN', sub: 'and the map they were making is yours', t: 0 }; hWayTip(p, 'Their map shows '); }
  else if (k === 'wolves') hSay('The wolves are gone. The traveler can be freed now.', '#ffd35a');
}
// gone off, not beaten: as it was
function hWayUnwake(p, k) { if ((k === 'shrine' || k === 'patrol') && hWaySt(p) !== 0) hWaySet(p, 0); }

// ---------------- a tick of it ----------------
function hWayTick() {
  const u = HU.cmd, C = HC, S = HS; if (!u || !C.way || !S || !S.way || hCoGuest()) return; const t = HU.t;   // (the road is the host's to run, for every warden on it: 99-abroad.js)
  if (t % 60 === 0 && HWAY.kept) hWayRest(u);
  if (t % 15) return;
  hWayPulse(u); hCoEach(hWayFind);
  if (t % 30 === 0) hWayLiveTick(u);
  if (t % 300 === 0) hWayRenew(u);
}
// what is near enough now: found, sprung, set out, woken
function hWayFind(u) {
  const T = BALANCE_CONFIG.travel, night = G.dn <= .3, down = u.st === 'down' || HWD.fall;
  const one = p => {
    const dx = p.x - u.x, dy = p.y - u.y; if (abs(dx) > 700 || abs(dy) > 700) return; const st = hWaySt(p); if (st >= 2 || down) return;
    const d = hypot(dx, dy), k = hWayKind(p), key = hWayKey(p), n = hWayTimes(p);
    if (d < T.see && p.said !== n) {
      p.said = n; if (p.tmp) p.met = HU.t; if (st === 0) { hSay(HWAY_SAY[k], k === 'ambush' || k === 'shrine' || k === 'patrol' ? '#ff9a8a' : '#d8c8a0'); sfx('chime', 0); hPopAt(p.x, p.y - 44, '!', '#ffd35a'); }
      if (k === 'traveler' && p.ring && !HWAY.live[key] && Math.random() < T.traveler.wolves) { hWayKeep(p, 'wolves'); hSay('Wolves have heard the cries as well. They are circling.', '#ff9a8a'); }
    }
    if (HWAY.live[key] || st !== 0) return;
    if (k === 'ambush' && d < T.ambush.spring && !hWaySafe(p.x, p.y)) { hWayKeep(p, 'ambush'); sfx('horn', 0); G.shake = max(G.shake, 3); G.banner = { text: 'AMBUSH!', sub: p.bio === 'ash' ? 'the dead come up out of the ash on both sides' : 'outlaws come out of the brush on both sides', t: 0 }; }
    else if (k === 'patrol' && d < T.patrol.wake && !hWaySafe(p.x, p.y)) hWayKeep(p, 'patrol');
    else if (k === 'shrine' && night && d < T.shrine.wake && !hWaySafe(p.x, p.y)) { hWayKeep(p, 'shrine'); sfx('hexed', 0); hSay('The shrine wakes in the dark. Shades come up out of the ground about it.', '#ff9a8a'); }
  };
  for (const p of HC.way.spots) one(p); for (const p of HWAY.tmp) one(p);
}
// those who came out: given up when you are far off, or beaten
function hWayLiveTick(u) {
  const T = BALANCE_CONFIG.travel;
  for (const key in HWAY.live) {
    const V = HWAY.live[key], p = V.p; let left = 0, d = hCoLeast(p.x, p.y); for (const w of V.units) if (!w.dead && !w.gone) { left++; d = min(d, hCoLeast(w.x, w.y)); }
    if (left && d > T.patrol.gone) { for (const w of V.units) if (!w.dead) w.gone = true; delete HWAY.live[key]; hWayUnwake(p, V.k); continue; }
    if (!left && V.n0) { delete HWAY.live[key]; const w = V.units.find(w => w.dead); if (w) hCoBy(w.x, w.y, () => hWayBeaten(p, V.k)); else hWayUnwake(p, V.k); }
  }
  // what the road's luck put down goes once you are far from it (or long past it, used; or missed and long left behind)
  const L = BALANCE_CONFIG.travel.luck;
  HWAY.tmp = HWAY.tmp.filter(p => { const d = hCoLeast(p.x, p.y); if (d < 1500 && !(hWaySt(p) >= 2 && d > 600) && !(p.due && !p.met && HU.t > p.due + L.most && d > 700 && !HWAY.live[p.id])) return true; hWayClear(p, false); const V = HWAY.live[p.id]; if (V) { for (const w of V.units) if (!w.dead) w.gone = true; delete HWAY.live[p.id]; } return false; });
}
// what has been used holds something again (and something else), a few days on, once you are well away from it
function hWayRenew(u) {
  const S = HS.way, day = hTownDay(), n = BALANCE_CONFIG.travel.renew; let any = false;
  for (const p of HC.way.spots) { const r = S.s[p.id]; if (!r || r[0] < 2 || day - r[1] < n || hCoLeast(p.x, p.y) < 900) continue; r[0] = 0; r[1] = day; r[2]++; p.kk = null; p.said = 0; any = true; }
  if (any) { TOWN.bkey = ''; G.dirty = true; }
}

// ---------------- the road's luck ----------------
// what is worth stopping for near the warden now ('' if nothing): the rule's clock starts again at each
function hWayWhat(u) {
  const C = HC, S = HS, T = BALANCE_CONFIG.travel, W = S.witch, mid = hMid();
  if (u.st === 'down' || HWD.fall) return 'down';
  if (hypot(u.x - mid, (u.y - 184) * 1.6) < T.luck.home) return 'home';
  if (HWD.danger || hFoeNear(u, 300)) return 'foes';
  if (HWD.act) return 'work';
  if (S.drop && hypot(S.drop.x - u.x, S.drop.y - u.y) < 200) return 'pack';
  for (const p of C.way.spots) if (abs(p.x - u.x) < T.see && abs(p.y - u.y) < T.see && hypot(p.x - u.x, p.y - u.y) < T.see && hWaySt(p) < 2) return hWayKind(p);
  for (const p of HWAY.tmp) if (hWaySt(p) < 2 && hypot(p.x - u.x, p.y - u.y) < T.see) return p.k;
  for (const k in HWAY.live) { const V = HWAY.live[k]; for (const w of V.units) if (!w.dead && !w.gone && abs(w.x - u.x) < T.see && abs(w.y - u.y) < T.see && hypot(w.x - u.x, w.y - u.y) < T.see) return V.k; }   // (a patrol that has walked up the road to you is met, wherever it set out from)
  for (const s of C.way.stones) if (abs(s.x - u.x) < 200 && abs(s.y - u.y) < 200 && hypot(s.x - u.x, s.y - u.y) < 200) return 'waystone';
  if (W) for (const p of C.wild || []) if ((W.wild[p.id] | 0) < 2 && hypot(p.x - u.x, p.y - u.y) < p.r + 140) return 'wild:' + p.k;
  for (const s of C.sites) { if (abs(s.x - u.x) > s.r + 220 || abs(s.y - u.y) > s.r + 220 || hypot(s.x - u.x, s.y - u.y) > s.r + 220) continue; const L = S.land[s.id]; if ((L && L.own) || hSiteHeld(s).length) return 'site:' + s.kind; }
  if (hInCastle(u.x, u.y, 260)) return 'castle';
  if (C.sanct) for (const p of C.sanct.list) if (hypot(p.x - u.x, p.y - u.y) < p.r + 80) return 'sanct';
  return '';
}
// each quarter of a second: what is met; and where nothing has been for most of the gap, something put down ahead
function hWayPulse(u) {
  const T = BALANCE_CONFIG.travel, L = T.luck, t = HU.t, A = HWAY.at;
  if (t % 30 === 0) { A.push([t, u.x, u.y]); if (A.length > 9) A.shift(); }
  const s0 = A.length >= 5 ? A[A.length - 5] : null, moved = s0 ? hypot(u.x - s0[1], u.y - s0[2]) : 0;
  let what = hWayWhat(u); if (!what && (!s0 || moved < L.move)) what = 'still';   // (standing about is not exploring: the clock waits)
  if (what) { if (t - HWAY.beat > 60 || what !== HWAY.last) { HWAY.log.push([t, what, t - HWAY.beat]); if (HWAY.log.length > 60) HWAY.log.shift(); } HWAY.beat = t; HWAY.last = what; HWAY.tset = 0; return; }
  if (!HWAY.tset) { HWAY.tset = 1; HWAY.tgt = round((L.aim[0] + Math.random() * (L.aim[1] - L.aim[0])) * 60); }
  const quiet = t - HWAY.beat, v = moved / max(1, t - s0[0]), a = atan2(u.y - s0[2], u.x - s0[1]), ca = cos(a), sa = sin(a);
  // how far ahead is just out of sight, the way the warden is going (nothing is ever put down in view)
  const vw = TOWN.vw || 320, vh = TOWN.vh || 180, edge = min(abs(ca) > .01 ? vw / 2 / abs(ca) : 1e9, abs(sa) > .01 ? vh / 2 / abs(sa) : 1e9), dist = clamp(edge + L.pad, L.near, L.far);
  // the gap all but run out (what was put down was missed, or nothing could be put down): one is put down just out of
  // sight, now, whatever else is still coming, so that the rule holds: nothing quiet for longer than the gap. (It is
  // timed from that distance, not from the nearest allowed: the nearest is in view going east or west, where nothing
  // may be put down, and a force that waited for it came too late)
  // (off the roads sooner by what is kept in hand: ways that wind among rocks miss what was put down straight ahead, and
  // there is then still time for one more)
  const offRoad = hMapAt(HC.rd, u.x - HC.x0, u.y - HC.y0) >= 200, leadNear = max(0, dist - T.see) / max(.2, v) * 1.15 + 60, force = quiet >= T.gap[1] * 60 - leadNear - 15 - (offRoad ? L.spare : 0);
  if (!force && (t < HWAY.tryT || HWAY.tmp.length >= L.cap)) return;
  // (room made: the oldest missed one taken back; failing that, the farthest out of sight that nobody is at, met and left
  // or not: eight passed by and left lying must not stop the road from giving more)
  if (force && HWAY.tmp.length >= L.cap) { let old = HWAY.tmp.find(p => p.tmp && !p.met && !HWAY.live[p.id] && hWaySt(p) < 2);
    if (!old) { const vl = TOWN.vl, vt = TOWN.vt, vw = TOWN.vw, vh = TOWN.vh; let od = -1; for (const p of HWAY.tmp) { if (!p.tmp || HWAY.live[p.id] || (vw && p.x > vl - 24 && p.x < vl + vw + 24 && p.y > vt - 30 && p.y < vt + vh + 40)) continue; const d = hypot(p.x - u.x, p.y - u.y); if (d > od) { od = d; old = p; } } }
    if (!old) return; hWayClear(old, false); HWAY.tmp.splice(HWAY.tmp.indexOf(old), 1); }
  // one already put down for this stretch, not met yet and not missed (not long past when it was due, and the warden not
  // going away from it): it is coming (when the gap has all but run out, only one put down near then still counts)
  // (off the roads there is no bend to bring you round to it: one put down then counts only while the way you go now would
  // still bring it into sight. A warden who turned off it was left with nothing for as long as it took to be given up)
  let wait = false;
  for (const p of HWAY.tmp) { if (!p.due || p.met || hWaySt(p) >= 2) continue; const d = hypot(p.x - u.x, p.y - u.y); p.nd = min(p.nd || 1e9, d);
    const past = d > T.see && (p.x - u.x) * ca + (p.y - u.y) * sa < -40;   // (gone by it)
    if (t < p.due + L.late && d < p.nd + L.away && d < L.far + 300 && !past && (!force || p.force && !(offRoad && abs((p.x - u.x) * sa - (p.y - u.y) * ca) > T.see))) wait = true; }
  if (wait) return;
  // met by the aim, and never so late that, missed, there would be no time for another inside the gap
  const lead = max(0, dist - T.see) / max(.2, v) * 1.15 + 60, due = min(HWAY.tgt, T.gap[1] * 60 - lead - L.spare); if (!force && quiet + lead < due) return;
  const p = hWayLuck(u, a, dist); if (!p) { HWAY.tryT = t + L.retry; return; }
  p.due = t + round(max(0, p.arc - T.see) / max(.2, v) * 1.15 + 60); if (force) p.force = 1;
}
// the point dist ahead of the warden: along the road when on one (its bends followed, and at a crossing or a road's end
// onto the road going on most nearly the same way), else straight on
function hWayAhead(u, a, dist) {
  const R = HC.roads, along = BALANCE_CONFIG.travel.luck.along; let r = null, i = 0, bd = 1e9;
  // (the road going the warden's way, before a nearer one that only crosses it: a thing put down along the wrong road
  // at a crossing is a thing never met)
  for (const q of R) { const P = q.pts; for (let k = 0; k < P.length; k++) { const dx = P[k][0] - u.x, dy = P[k][1] - u.y; if (abs(dx) > 60 || abs(dy) > 60) continue; const d = dx * dx + dy * dy; if (d >= 3600) continue;
    const tx = P[min(P.length - 1, k + 1)][0] - P[max(0, k - 1)][0], ty = P[min(P.length - 1, k + 1)][1] - P[max(0, k - 1)][1], al = abs((tx * cos(a) + ty * sin(a)) / (hypot(tx, ty) || 1)), s = d + (al < along ? 1e5 : 0);
    if (s < bd) { bd = s; r = q; i = k; } } }
  if (!r) return [u.x + cos(a) * dist, u.y + sin(a) * dist];
  let P = r.pts; const tx = P[min(P.length - 1, i + 1)][0] - P[max(0, i - 1)][0], ty = P[min(P.length - 1, i + 1)][1] - P[max(0, i - 1)][1], al = (tx * cos(a) + ty * sin(a)) / (hypot(tx, ty) || 1);
  if (abs(al) < BALANCE_CONFIG.travel.luck.along) return [u.x + cos(a) * dist, u.y + sin(a) * dist];   // (crossing the road, not going along it)
  let dir = al >= 0 ? 1 : -1;
  let x = u.x, y = u.y, left = dist, hop = 0, hx = cos(a), hy = sin(a);
  while (left > 0) {
    const n = i + dir;
    if (n < 0 || n >= P.length) {   // the road's end: onto whichever road meets it and goes on most nearly the same way
      if (hop++ > 3) break; let best = null, bs = -.2; const e = P[i];
      for (const q of R) { if (q === r) continue; const Q = q.pts; for (let k = 0; k < Q.length; k++) { if (abs(Q[k][0] - e[0]) > 40 || abs(Q[k][1] - e[1]) > 40) continue;
        for (const d of [1, -1]) { const m = k + d * 2; if (m < 0 || m >= Q.length) continue; const lx = Q[m][0] - Q[k][0], ly = Q[m][1] - Q[k][1], ll = hypot(lx, ly) || 1, s = (lx * hx + ly * hy) / ll; if (s > bs) { bs = s; best = [q, k, d]; } } } }
      if (!best) break; r = best[0]; P = r.pts; i = best[1]; dir = best[2]; continue;
    }
    const sx = P[n][0] - x, sy = P[n][1] - y, s = hypot(sx, sy);
    if (s > .01) { hx = sx / s; hy = sy / s; } if (s >= left) { x += hx * left; y += hy * left; left = 0; break; }
    left -= s; x = P[n][0]; y = P[n][1]; i = n;
  }
  return [x, y];
}
// something put down ahead of the warden: on open ground near where the way goes (by the road's verge when on a road),
// out of sight, clear of everything else
function hWayLuck(u, a, dist) {
  const C = HC, T = BALANCE_CONFIG.travel, L = T.luck, mid = hMid(), onRoad = hMapAt(C.rd, u.x - C.x0, u.y - C.y0) < 200, vl = TOWN.vl, vt = TOWN.vt, vw = TOWN.vw, vh = TOWN.vh;
  const ca = cos(a), sa = sin(a), ok = (x, y, verge, rough) => {
    if (onRoad) { if (hypot(x - u.x, y - u.y) < L.near * .7) return false; }
    else { const fw = (x - u.x) * ca + (y - u.y) * sa; if (fw > dist * reach + 10 || fw < L.near * .7) return false; }   // (no further along than it was timed for)
    if (!hInCountry(x, y, 60) || hInTown(x - mid, y) || hypot(x - mid, (y - 184) * 1.6) < L.home) return false;
    const o = hTileOf(x, y), k = C.k[o]; if (!(k === HK.grass || rough && (k === HK.wood || k === HK.marsh)) || !C.ok[o]) return false; const rd = hMapAt(C.rd, x - C.x0, y - C.y0); if (rd < 150 || (verge && rd > 250) || hMapAt(C.wt, x - C.x0, y - C.y0) < 200) return false;
    if (vw && x > vl - 24 && x < vl + vw + 24 && y > vt - 30 && y < vt + vh + 40) return false;   // (never in sight as it is put down)
    for (let i = 0; i < 6; i++) { const b = i * PI / 3, k = C.k[hTileOf(x + cos(b) * 24, y + sin(b) * 16)]; if (k === HK.water || k === HK.rock || k === HK.bridge) return false; }
    if (hFree(x, y, 14, 0)) return false;
    for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + 60) return false;
    for (const q of C.wild || []) if (hypot(q.x - x, q.y - y) < q.r + 50) return false;
    if (hInCastle(x, y, 80)) return false;
    for (const q of C.way.spots) if (abs(q.x - x) < 200 && abs(q.y - y) < 200 && hypot(q.x - x, q.y - y) < 160) return false;
    for (const q of C.way.stones.concat(HWAY.tmp)) if (hypot(q.x - x, q.y - y) < 160) return false;
    return true;
  };
  let at = null, arc = dist, reach = 1;
  // along the road: the verge about the point dist along it, then a little further or a little short of it; off the
  // road, about the point straight ahead
  // (open grass first; failing that, a little ground cleared in a wood or a marsh, so that a long wood is no emptier)
  const look = (cx, cy, verge, most, rough) => { for (let d = 0; d <= most; d += 20) { const n = d ? max(6, round(d * TAU / 28)) : 1; for (let i = 0; i < n; i++) { const b = i / n * TAU, x = round(cx + cos(b) * d), y = round(cy + sin(b) * d * .8); if (ok(x, y, verge, rough)) return [x, y]; } } return null; };
  if (onRoad) { const ks = [0, 40, -40, 80, -80, 120].filter(k => dist + k >= L.near * .8), cs = ks.map(k => hWayAhead(u, a, dist + k));
    for (const [verge, rough] of [[1, 0], [0, 0], [1, 1], [0, 1]]) for (let i = 0; i < ks.length && !at; i++) { at = look(cs[i][0], cs[i][1], verge, 60, rough); if (at) arc = dist + ks[i]; } }
  // straight on; failing that (water, rock or a castle ahead), a little to either side, or a little nearer
  for (const [da, f] of L.fan) for (const rough of [0, 1]) if (!at) { const b = a + da; at = look(u.x + cos(b) * dist * f, u.y + sin(b) * dist * f, 0, da || f < 1 ? 100 : 140, rough); arc = dist * f; }
  // and failing all that (a stretch of rock, water or a castle's ground ahead), wider and further about the way ahead
  if (!at) { reach = max(...L.wide.map(w => w[1])); for (const [da, f] of L.wide) for (const rough of [0, 1]) if (!at) { const b = a + da; at = look(u.x + cos(b) * dist * f, u.y + sin(b) * dist * f, 0, 120, rough); arc = dist * f; } }
  if (!at) return false;
  const reg = hRegAt(at[0], at[1]), ring = min(3, reg.ring | 0), no = [HWAY.lastK]; if (hWaySafe(at[0], at[1])) no.push('ambush', 'patrol');
  const k = hWayPick(L.kinds[ring], Math.random, reg.bio, no), p = { id: 'L' + (++HWAY.luckN), k, x: at[0], y: at[1], r: 30, reg: reg.id, ring: reg.ring | 0, bio: reg.bio, seed: (Math.random() * 99991) | 0, a, tmp: 1, st: 0, said: 0, met: 0, born: HU.t, arc, due: 0 };
  HWAY.tmp.push(p); HWAY.lastK = k; if (C.k[hTileOf(p.x, p.y)] !== HK.grass) hWayClear(p, true); return p;
}
// the trees taken from about one of those put down in a wood or a marsh (as its ground is laid out: C.wildG), and put
// back once it is gone; it is out of sight both times
function hWayClear(p, on) {
  const C = HC; if (on) { C.wildG = (C.wildG || []).concat([{ x: p.x, y: p.y, r: p.r + 6, way: 1, tmp: p.id }]); p.clr = 1; }
  else { if (!p.clr || !C.wildG) return; C.wildG = C.wildG.filter(g => g.tmp !== p.id); p.clr = 0; }
  const r = p.r + 40; for (let cy = floor((p.y - r - C.y0) / 256); cy <= floor((p.y + r - C.y0) / 256); cy++) for (let cx = floor((p.x - r - C.x0) / 256); cx <= floor((p.x + r - C.x0) / 256); cx++) C.things.delete(cy * 64 + cx);
}

// ---------------- the waystones ----------------
// what a stone asks to be lit: the nearest to the hearth its wood alone (travel.stone.first), so the road home is open from day 1
function hWayCost(s) { const T = BALANCE_CONFIG.travel.stone, C = HC; if (!T.first || !C.way) return T.cost; let b = null, bd = 1e9; for (const q of C.way.stones) { const d = hypot(q.x - hMid(), q.y - 184); if (d < bd) { bd = d; b = q; } } return b === s ? { wood: T.cost.wood } : T.cost; }
function hWayLight(s) {
  const S = HS, T = BALANCE_CONFIG.travel.stone, c0 = hWayCost(s); if (S.way.lit[s.reg]) return false;
  if (hFoeAware(HU.cmd, 260)) { sfx('deny'); hSay('Not with foes this near.', '#ff9a8a'); return false; }
  if (hSanctLack(c0)) { sfx('deny'); hSay('It wants ' + hSanctCost(c0) + ', from your pack or your store.', '#ff9a8a'); return false; }
  hSanctPay(c0); S.way.lit[s.reg] = hTownDay(); hWayKeptFix(); S.seen[s.reg] = 1; TOWN.bkey = '';
  let n = typeof hFogReveal === 'function' ? hFogReveal(s.x, s.y, T.see) : 0; for (const R of HC.regs) if (!S.seen[R.id] && hypot(R.cx - s.x, R.cy - s.y) < T.see) { S.seen[R.id] = 1; n++; }
  sfx('fire', 0); sfx('quest', 0); for (let i = 0; i < 3; i++) hFx('ring', s.x, s.y - 30, { life: 24 + i * 10, r: 30 + i * 26, col: '#ffb347' }); G.flash = max(G.flash, .2); G.flashCol = '255,179,71'; hDirty();
  const R = HC.regs[s.reg]; G.banner = { text: 'THE WAYSTONE OF ' + R.name.toUpperCase() + ' BURNS', sub: 'its roads are lit and quicker, nothing comes up out of the dark near it, and you can take the road from here', t: 0 };
  hChron('The waystone catches. Lamps along the roads of ' + R.name + ' answer it, one after another, out into the dark.', '#ffb347'); return false;
}
// whether a point lies in the safe ground about a lit waystone (17-sites.js asks, before anything comes up out of the country)
function hWaySafe(x, y) { if (hCampSafe(x, y)) return true; if (!HWAY.kept || !HC.way) return false; const r = BALANCE_CONFIG.travel.stone.safe; for (const s of HC.way.stones) if (HS.way.lit[s.reg] && abs(s.x - x) < r && abs(s.y - y) < r && hypot(s.x - x, s.y - y) < r) return true; return false; }   // (the coven's camp is a safe place too: 61-modes.js)
// whoever of yours rests by a lit waystone mends
function hWayRest(u) {
  const T = BALANCE_CONFIG.travel.stone;
  for (const s of HC.way.stones) {
    if (!HS.way.lit[s.reg] || hCoLeast(s.x, s.y) > 900) continue; const cy = s.y + 12;
    hNear(s.x, cy, T.rest, o => { if (o.team !== 0 || !hAlive(o) || o.hp >= o.maxhp || hypot(o.x - s.x, o.y - cy) > T.rest || HU.t - (o.hurtT | 0) < 120) return; o.hp = min(o.maxhp, o.hp + T.heal); if (o.onScreen && HU.t % 120 === 0) hFx('spark', o.x, o.y - 12, { life: 10 }); });
  }
}
// whether something hostile still holds a place close by this stone (a camp, a fort, a den...): nobody wakes at such a stone
function hWayFoul(s) {
  const R = BALANCE_CONFIG.fall.stoneNear;
  for (const st of HC.sites) { if (st.kind === 'grove' || abs(st.x - s.x) > R + 500 || abs(st.y - s.y) > R + 500) continue; if (hypot(st.x - s.x, st.y - s.y) - (st.r || 0) < R && hSiteHeld(st).length) return true; }
  return false;
}
// where a warden who falls near a lit waystone wakes (64-waking.js asks): by it, or null. Only a stone whose own safe
// ground the fall was in (not travel.stone.wake, 3,200 px, as it was), nearer to the fall than the hearth is (dHome), and
// with no hostile place still held beside it. [x, y] with the stone as .s
function hWayWakeAt(x, y, dHome = 1e9) {
  if (!HWAY.kept || !HC.way) return null; const T = BALANCE_CONFIG.travel.stone; let best = null, bd = min(T.safe, dHome);
  for (const s of HC.way.stones) { if (!HS.way.lit[s.reg]) continue; const d = hypot(s.x - x, s.y - y); if (d < bd && !hWayFoul(s)) { bd = d; best = s; } }
  if (!best) return null; const p = hWayFreeAt(best.x + 12, best.y + 26) || [best.x + 12, best.y + 26]; p.s = best; return p;
}
// how much quicker the road is underfoot here, for one of yours (12-units.js asks): a kept region's roads and bridges
function hWayPace(u) { const k = HC.k[hTileOf(u.x, u.y)]; if (k !== HK.road && k !== HK.bridge) return 1; return HS.way.lit[hRegAt(u.x, u.y).id] ? BALANCE_CONFIG.travel.stone.road : 1; }

// ---------------- the road: travel from one place of yours to another ----------------
// where a place of yours is stood at, coming or going: by its gate, if it has walls; else at its south edge
function hTravelSiteAt(s) { const K = typeof hCastleOf === 'function' ? hCastleOf(s) : null; return K ? [K.x, K.yS + 34] : [s.x, round(s.y + s.r * .6)]; }
function hTravelSiteOk(s) { const S = HS; if (!S.seen[s.reg]) return false; const L = S.land[s.id], rv = s.kind === 'hold' ? hRivalOf(s) : null; return !!((L && L.own) || (rv && rv.out)) || (s.kind !== 'grove' && !!(L && L.c) && !hSiteHeld(s).length); }
function hTravelCost(a, b) { const F = BALANCE_CONFIG.travel.fast; return min(F.most, hypot(b.x - a.x, b.y - a.y) / (F.pace * F.k) * 60 / 36000); }
function hTravelHours(dc) { const h = dc * 24; return h < .75 ? 'under an hour' : 'about ' + round(h) + (round(h) === 1 ? ' hour' : ' hours'); }
function hTravelFromName(F) { if (F.k === 'site') { const d = hTravelAll().find(q => q.k === 'site' && q.id === F.id); if (d) return d.n; } return F.k === 'home' ? 'the hearth' : F.k === 'stone' ? 'the waystone of ' + HC.regs[F.id].name : hSiteName(HC.sites[F.id]); }
// where the road goes from here: the hearth, every lit waystone, every place of yours or quiet; nearest first. Each by a
// name no other place has (8.12: hTravelAll)
function hTravelDests(F) {
  return hTravelAll().filter(d => !(d.k === F.k && d.id === F.id) && hypot(d.x - F.x, d.y - F.y) > 240).map(d => Object.assign(d, { dc: hTravelCost(F, d) })).sort((a, b) => (a.k === 'home' ? -1 : 0) - (b.k === 'home' ? -1 : 0) || a.dc - b.dc);
}
// (8.12) every place the road could go, wherever it is taken from, each with a name no other has (so a place is called
// the same from everywhere): the hearth, the waystone of its region, a hold by its own name; a kind's name where it is
// the only one of its kind ('the old mine'); else with its region ('the barrow in Sallow Fell'); two of a kind in one
// region, the one the old road runs by ('the barrow by the old road'), the rest by the side of the region each lies in
// ('the barrow in the north of Sallow Fell'). w: what is there, said after the name where the name does not say it: who
// the place was taken from ('husks')
function hTravelAll() {
  const C = HC, S = HS, out = [];
  if (S.fire > 0) out.push({ k: 'home', n: 'the hearth', x: hMid() + 16, y: HPLAN.fire + 30 });
  for (const s of C.way.stones) if (S.way.lit[s.reg]) out.push({ k: 'stone', id: s.reg, n: 'the waystone of ' + C.regs[s.reg].name, w: hRiftByStone(s), x: s.x + 12, y: s.y + 26 });   // (9.1: the one an open rift is by says so: 84-rifts.js)
  for (const s of C.sites) if (hTravelSiteOk(s)) { const a = hTravelSiteAt(s); out.push({ k: 'site', id: s.id, n: hSiteName(s), w: hTravelWhat(s), x: a[0], y: a[1] }); }
  hTravelNames(out); return out;
}
// (the qualifiers, in turn, on whatever still shares a name: the region; the old road, or the side of the region; and,
// should two still meet, a number, so that no two are ever the same)
function hTravelNames(D) {
  const C = HC, groups = () => { const m = new Map(); for (const d of D) { if (!m.has(d.n)) m.set(d.n, []); m.get(d.n).push(d); } return [...m.values()].filter(g => g.length > 1); };
  const reg = d => C.regs[d.k === 'site' ? C.sites[d.id].reg : d.id];
  for (const g of groups()) for (const d of g) if (d.k === 'site') { d.b = d.n; d.n += ' in ' + reg(d).name; }
  for (const g of groups()) {
    const old = g.filter(d => d.k === 'site' && hTravelByOldRoad(C.sites[d.id])), mx = g.reduce((a, d) => a + d.x, 0) / g.length, my = g.reduce((a, d) => a + d.y, 0) / g.length;
    if (old.length === 1) old[0].n = old[0].b + ' by the old road';
    const rest = g.filter(d => d.k === 'site' && !(old.length === 1 && d === old[0])), side = (d, eight) => { const a = atan2(d.y - my, d.x - mx), k = eight ? 8 : 4, i = ((round(a / (TAU / k)) % k) + k) % k; return eight ? ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][i] : ['east', 'south', 'west', 'north'][i]; };
    const four = rest.map(d => side(d, 0)), eight = new Set(four).size < four.length;
    rest.forEach(d => { d.n = d.b + ' in the ' + side(d, eight) + ' of ' + reg(d).name; });
  }
  for (const g of groups()) g.forEach((d, i) => { if (i) d.n += ' (' + (i + 1) + ')'; });
  return D;
}
// (a place the old road runs by: within road.near of it, the road through the town and on east and west)
function hTravelByOldRoad(s) { const n = BALANCE_CONFIG.told.road.near; for (const R of HC.roads) if (R.hw >= 10) for (const p of R.pts) if (abs(p[0] - s.x) < n + 24 && hypot(p[0] - s.x, p[1] - s.y) < n + R.hw) return true; return false; }
// (8.12) what is at a place the road goes, said after its name where the name does not say it: who it was taken from
const hTravelWhat = s => { const L = HS.land[s.id]; if (s.kind === 'hold' || s.kind === 'den' || s.kind === 'camp' || s.kind === 'grove' || (L && L.own)) return ''; const k = hSiteComp(s)[0]; return !k ? '' : HRK[k] ? 'outlaws' : k === 'wolf' ? 'wolves' : k + 's'; };
// (8.12) a place's name on THE ROAD, as wide as there is room for (up: in capitals): with what is there after it, or
// without that; where a line beside it says the region (drop), without its region; else cut. [the words, the region
// taken off them or '']: so a long name is never cut short where the line under it can say the rest. (tail: the number
// that tells two of a kind in one side of a region apart stands after the region, and stays with the name: cut off
// with the region, the two rows read the same)
const hTravelShow = d => d.n + (d.w ? ' (' + d.w + ')' : '');
function hTravelFit(d, w, up, drop) {
  const f = up ? s => s.toUpperCase() : s => s, fits = s => textW(f(s)) <= w, a = hTravelShow(d); if (fits(a)) return [f(a), '']; if (fits(d.n)) return [f(d.n), ''];
  const R = drop && d.k === 'site' ? HC.regs[HC.sites[d.id].reg] : null, tail = (d.n.match(/ \(\d+\)$/) || [''])[0], n0 = tail ? d.n.slice(0, -tail.length) : d.n, q = R && [' of ', ' in '].map(p => p + R.name).find(p => n0.endsWith(p));
  if (q) { const b = n0.slice(0, -q.length) + tail, bw = b + (d.w ? ' (' + d.w + ')' : ''); if (fits(bw)) return [f(bw), R.name]; if (fits(b)) return [f(b), R.name]; }
  return [tail ? touchFitLabel(f(n0), w - textW(f(tail))) + f(tail) : touchFitLabel(f(d.n), w), ''];
}
// a place's name in a row of the list, in w: as hTravelFit has it (what the line under it can say is left to that line);
// where that would cut the name short, whole and a little smaller; cut only where even that will not do. Returns what
// was left to the line under it
function hTravelName(c, d, x, y, w, col, drop) {
  const a = hTravelFit(d, w, false, drop), nw = textW(d.n); if (nw <= w || a[1] || w < nw * BALANCE_CONFIG.readable.shrink) { drawText(c, a[0], x, y, col); return a[1]; }
  drawText(c, d.n, x, y + 1, col, w / nw); return '';
}
// why the road cannot be taken now ('' if it can). d: where to (the road home is open in a raid: only the roads away
// from the town are shut). Only what knows you are there counts as near: a garrison idling behind its walls does not
function hTravelBar(d) {
  const u = HU.cmd; if (!u || u.st === 'down' || HWD.fall || HWD.in || HWD.road) return 'Not now.';
  if (hFoeAware(u, 260)) return 'Not with foes this near. Deal with them, or get clear of them first.';
  if (d && d.k === 'home') return '';
  if (hRaidOn()) return 'A raid is on the town: the only road to take now is the one home.';
  if (HDEF.on) return 'The town is standing to arms: the only road to take now is the one home.';
  return '';
}
// (to: a place to have chosen on it already, { k, id }: the war table's TRAVEL HERE, 18-wartable.js)
function hTravelOpen(F, to) {
  if (!onlineCanBuild()) return false; const home = { k: 'home' }, why = hTravelBar(home); if (why) { sfx('deny'); hSay(why, '#ff9a8a'); return false; }
  let D = hTravelDests(F); const shut = hTravelBar(); if (shut) { D = D.filter(d => d.k === 'home'); if (!D.length) { sfx('deny'); hSay(shut, '#ff9a8a'); return false; } hSay(shut, '#ffd35a'); }
  if (!D.length) { sfx('deny'); hSay('There is nowhere yet to take the road to: light the waystones out in the country, or take places and hold them.', '#ff9a8a'); return false; }
  closeUI(); TOWN.cmdv = false; HARMY.wheel = null; HWAY.from = F; HWAY.fromN = hTravelFromName(F); HWAY.dests = D; HWAY.sel = to ? max(0, D.findIndex(d => d.k === to.k && d.id === to.id)) : 0; UI.open = 'travel'; UI.scroll = 0; sfx('ui'); return false;
}
// (8.12) the war table's way onto the road: where the warden could take it from as they stand ({ k, x, y } as hTravelOpen
// takes it), or null. The hearth while they are on the town's ground; a lit waystone or a place of theirs they stand by
function hTravelFrom() {
  const u = HU.cmd, S = HS, C = HC, T = BALANCE_CONFIG.told.travel; if (!u || !S || !C.way) return null;
  if (S.fire > 0 && hJobOnGround(u)) return { k: 'home', x: hMid() + 16, y: HPLAN.fire + 30 };
  for (const s of C.way.stones) if (S.way.lit[s.reg] && hypot(s.x - u.x, s.y - u.y) < T.stone) return { k: 'stone', id: s.reg, x: s.x, y: s.y + 26 };
  for (const s of C.sites) if (abs(s.x - u.x) < s.r + T.site && abs(s.y - u.y) < s.r + T.site && hypot(s.x - u.x, s.y - u.y) < s.r + T.site && hTravelSiteOk(s)) { const a = hTravelSiteAt(s); return { k: 'site', id: s.id, x: a[0], y: a[1] }; }
  return null;
}
function hTravelClose() { if (UI.open === 'travel') closeUI(); HWAY.from = null; for (const k in pressed) pressed[k] = false; mouse.lp = mouse.rp = mouse.hp = false; mouse.l = mouse.r = false; sfx('ui'); }
function hTravelKey(k) {
  const D = HWAY.dests || []; if (!D.length) return;
  if (k.startsWith('Digit')) { const n = (+k[5] || 10) - 1; if (n < D.length) { HWAY.sel = n; sfx('ui'); } }
  else if (k === 'ArrowDown' || k === 'KeyS') { HWAY.sel = (HWAY.sel + 1) % D.length; sfx('ui'); }
  else if (k === 'ArrowUp' || k === 'KeyW') { HWAY.sel = (HWAY.sel + D.length - 1) % D.length; sfx('ui'); }
  else if (k === 'Enter' || k === 'Space') hTravelGo();
}
function hTravelGo() {
  const d = HWAY.dests && HWAY.dests[HWAY.sel]; if (!d) { sfx('deny'); return; }
  const why = hTravelBar(d); if (why) { sfx('deny'); hSay(why, '#ff9a8a'); return; }
  hTravelClose(); hTravelTo(d);
}
// the journey: the day goes on as the road would take it, and you are there, with whoever follows you
function hTravelTo(d) {
  // (home: by the fire, unless something is there that means harm: then the keep, or clear of them. 64-waking.js)
  const u = HU.cmd, S = HS, W = d.k === 'home' ? hWakeHome({}) : null, p = W ? [W.x, W.y] : hWayFreeAt(d.x, d.y, 6) || [d.x, d.y], dc = d.dc === undefined ? hTravelCost(u, d) : d.dc;
  hClockAdd(dc);   // (the hours pass, and any dawn in them turns the day: 1-hearth.js)
  u.x = u.px = p[0]; u.y = u.py = p[1]; u.kx = u.ky = 0; u.flee = 0; u.tgt = null; u.path = null; u.st = 'idle'; u.dash = null;
  u.stam = 100; HWD.in = W && W.in ? { key: HKEEP, calm: 0 } : null; u.hid = W && W.in ? 1 : 0; hGrace(BALANCE_CONFIG.fall.out);   // (the road always gives the breath back, and a moment's grace on arriving)
  const bring = (w, i) => { const a = i * 2.4, s = hWayFreeAt(p[0] + cos(a) * (18 + i * 3), p[1] + sin(a) * (12 + i * 2)) || p; w.x = w.px = w.sx = s[0]; w.y = w.py = w.sy = s[1]; w.path = null; w.tgt = null; w.flee = 0; };
  let i = 0;
  for (let j = 0; j < 4; j++) { const q = HARMY.q[j]; if (!q || S.sq[j].o !== 'follow' || !hSqMine(j)) continue; for (const w of q.units) if (hAlive(w)) bring(w, ++i); q.goal = null; q.path = null; q.ax = q.cx = p[0]; q.ay = q.cy = p[1]; q.key = ''; }
  for (const w of HU.list) if (w !== u && w.team === 0 && hAlive(w) && (w.kin || w.role === 'heel')) bring(w, ++i);
  HWD.fall = -60; HWD.act = null; TOWN.snap = 1; TOWN.cmdv = false; TOWN.sel = null; TOWN.razeAsk = null; TOWN.place = null; HWAY.at = []; HWAY.beat = HU.t; HWAY.tset = 0; S.way.trips++; G.dirty = true;
  if (typeof hFogReveal === 'function') hFogReveal(p[0], p[1], 260);
  G.banner = { text: d.n.toUpperCase(), sub: 'the road took ' + hTravelHours(dc), t: 0 }; sfx('quest', 0);
}
// (the board's words: what a place of yours is, when you would be there, who goes with you)
function hTravelSiteWhat(s) { if (!s) return ''; const L = HS.land[s.id]; return L && L.own ? 'yours: your banner flies over it' : s.kind === 'hold' ? 'its warden is gone from it' : 'cleared, and quiet for now'; }
function hTravelWhen(c) { return c < .06 ? 'at dawn' : c < .2 ? 'in the morning' : c < .4 ? 'about midday' : c < .54 ? 'in the afternoon' : c < .66 ? 'at dusk' : c < .94 ? 'after dark' : 'at dawn'; }
function hTravelWho() {
  const S = HS; let n = 0, kin = 0, beast = 0;
  for (let j = 0; j < 4; j++) { const q = HARMY.q[j]; if (q && S.sq[j] && S.sq[j].o === 'follow' && hSqMine(j)) for (const w of q.units) if (hAlive(w)) n++; }
  for (const w of HU.list) if (w !== HU.cmd && w.team === 0 && hAlive(w)) { if (w.kin) kin++; else if (w.role === 'heel') beast++; }
  const a = []; if (n) a.push(n + (n === 1 ? ' who follows you' : ' who follow you')); if (kin) a.push(kin === 1 ? 'your emberkin' : kin + ' emberkin'); if (beast) a.push('the beast at your heel');
  return a.length ? 'with you: ' + a.join(', ') : 'you go alone (squads set to follow go with you)';
}
// the board of where the road goes (1-menus-and-hud.js draws it while UI.open is 'travel'). The day waits while it is open
function drawTravel(c) {
  const S = HS, C = HC, F = HWAY.from, D = HWAY.dests; if (!S || !C.k || !HU.cmd || !F || !D || !C.way) { closeUI(); return; }
  const uw = VS.uw, uh = VS.uh, b = (G.time >> 3) & 1, mob = mobileDevice; TOWN.tip = null; HWAY.sel = clamp(HWAY.sel, 0, D.length - 1);
  c.fillStyle = 'rgba(8,6,14,.82)'; c.fillRect(0, 0, uw, uh); hPlate(c, 3, 3, uw - 6, uh - 6, 'panel'); c.drawImage(HUI_IC.map, 10, 6); textS(c, 'THE ROAD', 21, 6, HUI.gold);
  if (!mob) hBtn(c, uw - 19, 5, 12, 10, 'x', hTravelClose);
  // (kept plain, 63-calm.js: no PAUSED mark by its name and no line saying the day waits. It does wait: 83-holds.js)
  // the board on the left with what waits at the chosen place under it (on a narrow screen, the board above the list),
  // the list beside it
  const narrow = uw < 480, rowH = narrow ? 13 : 22, lw = narrow ? uw - 16 : clamp(round(uw * .36), 150, 240);
  let k, mx, my, lx, ly, lh, cardH = 0;
  if (narrow) { lh = min(uh * .58, 56 + D.length * rowH); k = min((uw - 16) / C.tw, (uh - 26 - lh - 6) / C.th); mx = round((uw - C.tw * k) / 2); my = 18; lx = 8; ly = round(my + C.th * k + 6); lh = uh - ly - 7; }
  else { const aw = uw - lw - 28; k = min(aw / C.tw, (uh - 28 - 74) / C.th); mx = 10 + round((aw - C.tw * k) / 2); my = 18; lx = uw - lw - 10; ly = 18; lh = uh - ly - 7; cardH = uh - 7 - (my + round(C.th * k) + 6); }
  const mw = round(C.tw * k), mh = round(C.th * k), P = (wx, wy) => [round(mx + (wx - C.x0) / 16 * k), round(my + (wy - C.y0) / 16 * k)];
  c.fillStyle = INK; c.fillRect(mx - 1, my - 1, mw + 2, mh + 2); c.drawImage(hCountryMap(), mx, my, mw, mh);
  for (const R of C.regs) if (!S.seen[R.id]) { const p0 = P(R.x, R.y), p1 = P(R.x + HREG.w, R.y + HREG.h); c.fillStyle = 'rgba(12,9,20,.82)'; c.fillRect(p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]); }
  hWayTable(c, P);
  const sel = D[HWAY.sel], f0 = P(F.x, F.y);
  if (sel) { const z = P(sel.x, sel.y), n = max(1, floor(hypot(z[0] - f0[0], z[1] - f0[1]) / 3)); c.fillStyle = '#ffd35a'; for (let i = 0; i <= n; i++) if (((i + (G.time >> 2)) & 3) < 2) c.fillRect(round(f0[0] + (z[0] - f0[0]) * i / n), round(f0[1] + (z[1] - f0[1]) * i / n), 1, 1); }
  D.forEach((d, i) => {
    const p = P(d.x, d.y), on = i === HWAY.sel, col = d.k === 'home' ? '#ff8a3d' : d.k === 'stone' ? '#ffb347' : '#7ddc6f';
    c.fillStyle = INK; c.fillRect(p[0] - 3, p[1] - 3, 7, 7); c.fillStyle = col; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); if (on && b) { c.fillStyle = '#fff6d8'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); }
    if (on) hFrame(c, p[0] - 6, p[1] - 6, 13, 13, '#ffd35a', 3);
    hit(p[0] - 6, p[1] - 6, 13, 13, () => { if (HWAY.sel !== i) sfx('ui'); HWAY.sel = i; }, false, 'btn:road ' + i);
    if (inR(p[0] - 6, p[1] - 6, 13, 13)) TOWN.tip = [[hTravelShow(d).toUpperCase(), col], ['the road takes ' + hTravelHours(d.dc), '#e9dcc0']];   // (8.12: by its own name, and what is there)
  });
  { const u = HU.cmd, p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = '#fff'; c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); }
  // what waits at the chosen place: where it is, what it is, when you would be there, and who goes with you (as wide as
  // the column the map stands in the middle of: under a square country's map alone the longest names had no room)
  if (cardH >= 60 && sel) {
    const cx = 10, cy = my + mh + 6, cw = uw - lw - 28, R = sel.k === 'home' ? null : hRegAt(sel.x, sel.y), col = sel.k === 'home' ? '#ff8a3d' : sel.k === 'stone' ? '#ffb347' : '#7ddc6f';
    hPlate(c, cx, cy, cw, cardH, 'card'); c.fillStyle = col; c.fillRect(cx + 6, cy + 7, 5, 5);
    const tf = hTravelFit(sel, cw - 24, true, true); textS(c, tf[0], cx + 15, cy + 5, HUI.gold);   // (8.12: its own name; the line under it says the region)
    // (each line whole: a little smaller where the card is narrow, over two lines where that is not enough, and left out,
    // whole, where the card has not the height for it. They were cut short with dots in a window 512 wide)
    let yy = cy + 20; const lw2 = cw - 14, line = (s, n, col) => { const k = min(1, lw2 / max(1, textW(s))), L = k >= BALANCE_CONFIG.readable.shrink ? [s] : wrapText(s, lw2); if (yy + (L.length - 1) * 9 + 7 > cy + cardH - 10) { yy = 1e9; return; }
      if (L.length === 1) drawText(c, s, cx + 7, yy + (k < 1 ? 1 : 0), col, k); else L.forEach((l, j) => drawText(c, l, cx + 7, yy + j * 9, col)); yy += L.length === 1 ? 11 : L.length * 9 + 2; };
    line(R || tf[1] ? 'in ' + (tf[1] || R.name) + (R ? ', ' + (HBIO_N[R.bio] || R.bio) : '') : 'the home vale, at your own fire', 0, '#c9bfa6');
    line(sel.k === 'home' ? 'the fire, the store and your beds' : sel.k === 'stone' ? 'a lit waystone: safe ground about it, and rest beside it' : hTravelSiteWhat(HC.sites[sel.id]), 1, '#e9dcc0');
    line('the road takes ' + hTravelHours(sel.dc) + ' of the day', 2, '#e9dcc0');
    line('you would be there ' + hTravelWhen((G.clock + sel.dc) % 1), 3, '#e9dcc0');
    line(hTravelWho(), 4, '#8b8fa3');
  }
  // the list: where, and how long the road takes; and the way to go
  hPlate(c, lx, ly, lw, lh, 'card'); textS(c, 'WHERE TO', lx + 6, ly + 5, HUI.gold); { const cs = D.length + (D.length === 1 ? ' road' : ' roads'), cr = min(lx + lw - 6, touchCloseLeft(ly + 3, ly + 14) - 4); if (cr - textW(cs) >= lx + 6 + textW('WHERE TO') + 8) drawText(c, cs, cr - textW(cs), ly + 5, '#8b8fa3'); }   // (short of a phone's CLOSE, where that comes down this far: on one held sideways the count stood under it)
  const top = ly + 18, room = lh - 18 - 26, rows = max(1, D.length * rowH <= room ? D.length : floor((room - 12) / rowH)), first = clamp(HWAY.sel - rows + 1, 0, max(0, D.length - rows));
  for (let i = first; i < min(D.length, first + rows); i++) {
    const d = D[i], y = top + (i - first) * rowH, on = i === HWAY.sel, hv = inR(lx + 3, y - 1, lw - 6, rowH - 1);
    if (on || hv) { c.fillStyle = on ? 'rgba(255,211,90,.16)' : 'rgba(255,255,255,.06)'; c.fillRect(lx + 3, y - 1, lw - 6, rowH - 1); }
    const key = !mob && i < 9 ? (i + 1) + ' ' : '', kw = textW(key), R = d.k === 'site' ? hRegAt(d.x, d.y) : null, col = d.k === 'home' ? '#ff8a3d' : d.k === 'stone' ? '#ffb347' : '#7ddc6f';
    const xr = (a, b) => min(lx + lw - 6, touchCloseLeft(y + a, y + b) - 4), nc = on ? '#fff1a8' : d.k === 'home' ? '#ffb347' : '#e9dcc0';   // (xr: where a line of this row ends: short of a phone's CLOSE, where that comes down beside it. On one held sideways the first row's name ran under it)
    if (key) drawText(c, key, lx + 6, y + 2, '#8b8fa3');
    if (narrow) {   // (one line each on a narrow screen: where, and how long)
      const hrs = hTravelHours(d.dc).replace('about ', ''), hw = textW(hrs), r1 = xr(2, 9); hTravelName(c, d, lx + 6 + kw, y + 2, r1 - hw - 12 - lx - kw, nc); drawText(c, hrs, r1 - hw, y + 2, '#8b8fa3');
    } else {
      const rest = hTravelName(c, d, lx + 6 + kw, y + 2, xr(2, 9) - 8 - lx - kw, nc, true);   // (8.12: its own name, and what is there: hTravelAll)
      c.fillStyle = col; c.fillRect(lx + 6 + kw, y + 13, 3, 3);
      if (!hTextWhole(c, hTravelHours(d.dc) + (rest ? ' \u00b7 ' + rest : R && !d.n.includes(R.name) ? ' \u00b7 ' + R.name : ''), lx + 12 + kw, y + 11, xr(11, 18) - 12 - lx - kw, '#8b8fa3')) drawText(c, hTravelHours(d.dc), lx + 12 + kw, y + 11, '#8b8fa3');   // (the region, where the name does not say it, or not all of it fitted)
    }
    hit(lx + 3, y - 1, lw - 6, rowH - 1, () => { if (HWAY.sel !== i) sfx('ui'); HWAY.sel = i; }, false, 'btn:road row ' + i);
  }
  if (D.length > rows && !hTextWhole(c, (D.length - rows) + ' more: ' + (mob ? 'touch them on the map' : 'the arrow keys, or the map'), lx + 6, top + rows * rowH, lw - 12, '#8b8fa3')) drawText(c, (D.length - rows) + ' more', lx + 6, top + rows * rowH, '#8b8fa3');   // (whole, a little smaller where the list is narrow: it was cut short with dots)
  hBtn(c, lx + 6, ly + lh - 22, lw - 12, 15, sel ? 'TAKE THE ROAD' + (mob ? '' : ' (ENTER)') : 'CHOOSE WHERE', hTravelGo, { main: !!sel, off: !sel });
  if (TOWN.tip) hTipDraw(c, TOWN.tip);
}

// ---------------- the pictures (the place-of-the-wild kit's, numbered on from the sanctuary's: 48-sanctuary.js) ----------------
// a wheel of a cart: its rim, spokes and hub (broken: a piece of the rim gone, and a spoke)
function hWayWheel(K, cx, cy, r, broken) {
  const Wd = HPAL.wood, I = HPAL.iron;
  for (let a = 0; a < TAU; a += .1) { if (broken && a > 4.1 && a < 5.3) continue; K.px(round(cx + cos(a) * r), round(cy + sin(a) * r), Wd[1]); K.px(round(cx + cos(a) * (r - 1)), round(cy + sin(a) * (r - 1)), a > 3.4 && a < 5.6 ? Wd[4] : Wd[3]); }
  for (let s = 0; s < 6; s++) { if (broken && s === 4) continue; const a = s * PI / 3 + .3; K.line(cx, cy, round(cx + cos(a) * (r - 2)), round(cy + sin(a) * (r - 2)), Wd[2]); }
  K.rc(cx - 1, cy - 1, 3, 3, I[2]); K.px(cx - 1, cy - 1, I[4]);
}
// a small figure: x its middle, y its feet. o: { col, hair, arms ('up', 'tied', or down), lie, sit }
function hWayFolk(K, x, y, o = {}) {
  const { rc, px } = K, sk = '#d9a066', hr = o.hair || '#4a3020', C = o.col || HPAL.cloth;
  if (o.lie) { rc(x - 6, y - 3, 9, 3, C[2]); rc(x - 6, y - 3, 9, 1, C[3]); rc(x + 3, y - 4, 3, 3, sk); px(x + 5, y - 4, hr); px(x + 5, y - 3, hr); if (o.arms === 'up') { px(x + 1, y - 4, sk); px(x + 1, y - 5, sk); px(x + 1, y - 6, sk); px(x + 2, y - 7, sk); } return; }
  const top = o.sit ? y - 9 : y - 12;
  if (!o.sit) { rc(x - 2, y - 3, 1, 3, HPAL.dirt[1]); rc(x + 1, y - 3, 1, 3, HPAL.dirt[1]); } else rc(x - 3, y - 2, 6, 2, C[1]);
  rc(x - 2, top + 3, 5, 6, C[2]); rc(x - 2, top + 3, 1, 6, C[3]); rc(x + 2, top + 3, 1, 6, C[1]);
  rc(x - 1, top, 3, 3, sk); rc(x - 1, top - 1, 3, 1, hr); px(x - 1, top, hr);
  if (o.arms === 'up') { px(x - 3, top + 3, sk); px(x - 3, top + 2, sk); px(x - 4, top + 1, sk); px(x + 3, top + 3, sk); px(x + 3, top + 2, sk); px(x + 4, top + 1, sk); }
  else if (o.arms !== 'tied') { rc(x - 3, top + 4, 1, 3, C[2]); rc(x + 3, top + 4, 1, 3, C[1]); px(x - 3, top + 7, sk); px(x + 3, top + 7, sk); }
}
function hWayWagonArt(K, o, done) {
  const { rc, px, ri, R } = K, Wd = HPAL.wood, Cl = HPAL.cloth, I = HPAL.iron; K.begin(54, 34);
  K.line(38, 30, 53, 33, Wd[1], 2); K.line(38, 27, 53, 30, Wd[3]);   // (the shafts, down on the ground where the horse was cut loose)
  hWayWheel(K, 12, 25, 7, done);   // (the far wheel, behind the bed)
  rc(3, 17, 37, 6, Wd[2]); rc(3, 17, 37, 1, Wd[4]); rc(3, 22, 37, 1, Wd[0]); for (let x = 7; x < 39; x += 6) rc(x, 18, 1, 4, Wd[1]); rc(3, 18, 1, 4, Wd[3]);
  // the tilt: three hoops, the canvas over them torn (more so once it has been gone through)
  for (const hx of [5, 18, 31]) { K.line(hx, 17, hx + 1, 6, Wd[1]); K.line(hx + 1, 6, hx + 4, 4, Wd[1]); K.line(hx + 4, 4, hx + 7, 6, Wd[1]); K.line(hx + 7, 6, hx + 8, 17, Wd[1]); }
  rc(5, 5, 32, 8, Cl[3]); rc(5, 5, 32, 1, Cl[5]); rc(6, 4, 30, 1, Cl[4]); for (let x = 5; x < 37; x += 4) rc(x, 6, 1, 7, Cl[2]); K.atop(() => K.sh(26, 4, 12, 10, .2));
  for (let k = 0; k < (done ? 5 : 2); k++) { const tx = ri(8, 32), ty = ri(6, 9); K.g.clearRect(tx, ty, ri(2, 4), ri(2, 4)); }
  if (!done) { K.crate(8, 16, 7); K.sack(17, 16); K.barrel(24, 16); K.crate(31, 16, 6); rc(9, 10, 5, 1, Cl[1]); }
  else { rc(8, 13, 7, 3, Wd[3]); rc(8, 13, 7, 1, Wd[5]); K.line(16, 15, 21, 12, Wd[2]); px(25, 15, Cl[2]); }
  hWayWheel(K, 31, 27, 7, false);   // (the near wheel)
  // what was in it, on the ground (scattered, once it has been gone through)
  if (done) { K.crate(42, 33, 5); K.line(1, 32, 6, 30, Wd[3]); K.line(44, 25, 50, 24, Wd[2]); K.sack(46, 33, HPAL.cloth); for (let k = 0; k < 6; k++) px(ri(0, 50), ri(29, 33), R() < .5 ? '#9bcc68' : HPAL.hay[2]); }
  else { K.sack(42, 33); px(48, 32, '#c9452c'); px(50, 33, '#c9452c'); }
  K.tuft(0, 33); K.tuft(36, 33);
}
function hWayHerbArt(K, o, done) {
  const { rc, px, ri, R } = K, L = HPAL.leaf; K.begin(20, 18);
  rc(2, 15, 16, 3, HPAL.dirt[2]); rc(3, 15, 14, 1, HPAL.dirt[4]); for (let k = 0; k < 6; k++) px(ri(3, 16), ri(16, 17), HPAL.dirt[1]);
  if (done) { for (let x = 4; x < 17; x += 3) { rc(x, 13, 1, 2, L[2]); px(x, 12, L[1]); } K.tuft(1, 15); return; }
  for (let s = 0; s < 6; s++) { const x = 3 + s * 3 + ri(0, 1), h = ri(7, 12); K.line(x, 15, x + ri(-1, 1), 15 - h, L[2]); px(x - 1, 15 - h + 3, L[4]); px(x + 1, 15 - h + 5, L[3]); const fc = s % 3 === 0 ? '#c58cf2' : s % 3 === 1 ? '#e8e3d2' : '#ffd35a'; px(x, 14 - h, fc); px(x + 1, 15 - h, fc); px(x - 1, 15 - h, fc); if (R() < .5) px(x, 13 - h, '#fff6d8'); }
  rc(8, 12, 5, 3, L[3]); px(9, 11, L[4]); px(12, 11, L[4]); rc(10, 14, 2, 2, '#d9a066');   // (the mandrake's rosette, its root just showing)
  K.tuft(0, 15); K.tuft(17, 15);
}
function hWayVeinArt(K, o, done) {
  const { rc, px, ri, R } = K, Wd = HPAL.wood, I = HPAL.iron, RU = ['#4a2418', '#6e3420', '#9a4a26', '#c2652e']; K.begin(48, 30);
  hRock(K, 2, 29, 44, 26); K.atop(() => {
    for (let k = 0; k < 5; k++) { const x0 = ri(6, 40), y0 = ri(8, 18), len = ri(6, 12); for (let t = 0; t < len; t++) { px(x0 + round(t * .3), y0 + t, RU[t < 3 ? 3 : 2]); if (R() < .4) px(x0 + round(t * .3) + 1, y0 + t, RU[1]); } }
    if (!done) { for (let x = 10; x < 38; x++) { const y = round(18 + sin(x * .25) * 3); px(x, y, RU[0]); px(x, y + 1, RU[2]); if (R() < .3) px(x, y - 1, '#ffd98a'); } px(18, 16, '#8fd8ff'); px(27, 19, '#8fd8ff'); }
    else { rc(14, 13, 18, 9, '#140f14'); rc(15, 14, 16, 2, '#2a1e24'); for (let k = 0; k < 8; k++) px(ri(15, 30), ri(15, 21), RU[ri(0, 1)]); }
    K.sh(30, 2, 18, 28, .16);
  });
  if (!done) { for (const [x, y] of [[6, 29], [38, 29], [43, 28]]) { rc(x, y - 2, 3, 2, RU[2]); px(x, y - 2, RU[3]); } }
  else { hRock(K, 4, 29, 8, 4); hRock(K, 36, 29, 9, 4); K.line(40, 29, 45, 21, Wd[3]); rc(43, 20, 4, 1, I[3]); }
  K.tuft(0, 29); K.tuft(20, 29);
}
function hWayRuneArt(K, o, done) {
  const { rc, px } = K, O = ['#1d2333', '#283246', '#35435c', '#475875', '#5e7190', '#7a8dab']; K.begin(18, 30);
  rc(2, 27, 14, 3, HPAL.stone[2]); rc(2, 27, 14, 1, HPAL.stone[4]);
  rc(4, 4, 10, 24, O[1]); rc(5, 2, 8, 2, O[1]); rc(6, 1, 6, 1, O[2]); rc(4, 4, 2, 24, O[3]); rc(12, 4, 2, 24, O[0]); rc(6, 3, 6, 1, O[4]);
  const G2 = done ? '#283246' : '#8ff5c8';
  for (const [gx, gy] of [[9, 8], [9, 9], [9, 10], [8, 11], [10, 11], [7, 12], [11, 12], [9, 13], [9, 14], [9, 15], [8, 16], [10, 17], [9, 18]]) px(gx, gy, G2);
  if (!done) { px(9, 12, '#e8fff4'); o.glow.push([9, 12, 11, 'rune']); } else { K.line(6, 6, 9, 14, O[0]); K.line(9, 14, 8, 22, O[0]); }
  K.atop(() => { K.ivy(4, 18, 10, 10); }); K.tuft(0, 29); K.tuft(15, 29);
}
function hWayShrineArt(K, o, done) {
  const { rc, px } = K, S = HPAL.stone, B = ['#141018', '#1e1824', '#2a2232', '#3a3044']; K.begin(32, 32);
  K.stone(3, 24, 26, 8, S, true); rc(3, 24, 26, 1, S[5]);
  rc(8, 8, 16, 16, B[1]); rc(8, 8, 2, 16, B[3]); rc(22, 8, 2, 16, B[0]); K.line(6, 9, 16, 1, B[2], 2); K.line(16, 1, 26, 9, B[2], 2); rc(11, 11, 10, 12, '#0a080c');
  if (!done) {
    rc(14, 13, 4, 10, B[2]); rc(13, 15, 6, 6, B[2]); rc(14, 12, 4, 2, B[3]); px(15, 14, '#ff5a4a'); px(17, 14, '#ff5a4a'); o.glow.push([16, 14, 8, 'coal']);   // (the idol, red-eyed)
    for (const cx of [5, 26]) { rc(cx, 20, 2, 4, '#7a1e1e'); px(cx, 19, '#ffb347'); o.fire.push([cx + 1, 18, 1]); }
    for (const [bx, by] of [[9, 26], [20, 27], [13, 28]]) { rc(bx, by, 4, 1, '#e8e3d2'); px(bx, by - 1, '#e8e3d2'); px(bx + 3, by + 1, '#c9b998'); }
    rc(23, 26, 3, 2, '#e8e3d2'); px(24, 26, B[0]);   // (a skull)
  } else {
    rc(12, 21, 8, 2, B[2]); px(13, 20, B[3]); px(18, 22, B[0]);   // (the idol thrown down)
    for (const cx of [5, 26]) { rc(cx, 21, 2, 3, '#e8e3d2'); px(cx, 20, HPAL.ash[2]); }
    K.line(15, 26, 15, 21, HPAL.leaf[2]); px(14, 22, HPAL.leaf[4]); px(16, 23, HPAL.leaf[3]); px(15, 20, '#e8e3d2');   // (a sprig laid there)
  }
  K.tuft(0, 31); K.tuft(29, 31);
}
function hWayTravArt(K, o, v) {
  const { rc, px, ri } = K, Wd = HPAL.wood, Cl = HPAL.cloth, red = ['#4c1e15', '#6b2b1d', '#8c3c27', '#aa5133'];
  if (v === 0) {   // pinned under a cart over on its side, one wheel in the air
    K.begin(40, 26); rc(8, 6, 22, 16, Wd[2]); rc(8, 6, 22, 1, Wd[4]); for (let y = 9; y < 22; y += 4) rc(8, y, 22, 1, Wd[1]); rc(8, 6, 1, 16, Wd[3]);
    hWayWheel(K, 18, 5, 5, false); K.line(30, 18, 39, 14, Wd[2]); hWayFolk(K, 33, 25, { lie: 1, arms: 'up', col: red });
    for (const [x, y] of [[3, 24], [6, 25], [1, 22]]) { rc(x, y - 2, 3, 2, '#c9452c'); px(x, y - 2, '#e86a4a'); }
    K.sack(10, 25); K.tuft(36, 25);
  } else if (v === 1) {   // in a hunter's net, staked down
    K.begin(28, 22); hWayFolk(K, 14, 20, { sit: 1, arms: 'up', col: red });
    for (let x = 4; x < 25; x += 3) K.line(x, 21, 14 + (x - 14) * .3, 6, '#c9b998'); for (let y = 9; y < 21; y += 3) rc(round(6 + (21 - y) * .15), y, round(16 - (21 - y) * .3), 1, '#a8956e');
    for (const sx of [2, 25]) { K.post(sx, 21, 6, Wd, 1); } K.line(14, 6, 14, 1, '#c9b998'); K.tuft(0, 21); K.tuft(24, 21);
  } else {   // tied to a post by the road
    K.begin(22, 30); K.post(9, 29, 28, Wd, 3); rc(8, 1, 5, 1, Wd[4]); hWayFolk(K, 11, 29, { arms: 'tied', col: red });
    for (const y of [19, 22, 25]) rc(8, y, 6, 1, '#c9b998'); rc(9, 14, 5, 1, '#e0d4b8');   // (the ropes, and a gag)
    rc(15, 28, 5, 2, Cl[1]); rc(16, 27, 3, 1, Cl[2]); K.tuft(2, 29); K.tuft(18, 29);   // (a hat, knocked off)
  }
}
const HWAY_ART = {
  30: (K, o) => hWayWagonArt(K, o, false), 31: (K, o) => hWayWagonArt(K, o, true),
  32: (K, o) => hWayHerbArt(K, o, false), 33: (K, o) => hWayHerbArt(K, o, true),
  34: (K, o) => hWayVeinArt(K, o, false), 35: (K, o) => hWayVeinArt(K, o, true),
  36: (K, o) => hWayRuneArt(K, o, false), 37: (K, o) => hWayRuneArt(K, o, true),
  38: (K, o) => hWayShrineArt(K, o, false), 39: (K, o) => hWayShrineArt(K, o, true),
  // the ambush clearing: a tree felled across the way, brush heaped either side to hide in, arrows stuck in the ground,
  // a helmet somebody lost
  40: (K, o) => {
    const { rc, px, ri } = K, Wd = HPAL.wood, L = HPAL.leaf, I = HPAL.iron; K.begin(60, 24);
    for (const bx of [0, 44]) for (let k = 0; k < 40; k++) { const x = bx + ri(0, 15), y = ri(8, 23); if (abs(x - bx - 8) * .6 + abs(y - 16) > 9) continue; px(x, y, L[ri(0, 2)]); }
    K.logs(12, 15, 34, 5); rc(12, 15, 34, 1, Wd[4]); for (const bx of [18, 27, 38]) { K.line(bx, 15, bx + 3, 10, Wd[2]); px(bx + 3, 9, L[2]); }
    rc(44, 14, 4, 6, '#c9a06a'); rc(45, 15, 2, 4, '#e0c08a'); px(45, 17, Wd[2]);   // (the cut end)
    for (const [ax, ay] of [[8, 23], [30, 22], [52, 21], [24, 23]]) { K.line(ax, ay, ax + 2, ay - 6, Wd[3]); px(ax + 2, ay - 7, '#e8e3d2'); px(ax + 3, ay - 6, '#e8e3d2'); }
    rc(33, 20, 5, 3, I[3]); rc(34, 19, 3, 1, I[4]); px(33, 22, I[1]);
  },
  // the outlaws' stash: a chest bound in iron, a red rag tied to it, a sack beside it
  41: (K, o) => { const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron; K.begin(18, 12); rc(1, 4, 12, 8, Wd[2]); rc(1, 4, 12, 1, Wd[4]); rc(1, 3, 12, 2, Wd[3]); for (const x of [3, 10]) rc(x, 3, 1, 9, I[2]); rc(6, 6, 2, 2, I[4]); px(12, 5, '#c9452c'); px(13, 6, '#c9452c'); K.sack(13, 11); },
  42: (K, o) => hWayTravArt(K, o, 0), 43: (K, o) => hWayTravArt(K, o, 1), 44: (K, o) => hWayTravArt(K, o, 2),
  // where a traveler was freed: the cut rope coiled on the ground, a dropped bundle
  45: (K, o) => { const { rc, px } = K; K.begin(22, 10); for (let a = 0; a < TAU; a += .3) px(round(7 + cos(a) * 4), round(6 + sin(a) * 2), '#c9b998'); K.line(11, 6, 18, 8, '#a8956e'); rc(14, 3, 6, 4, HPAL.cloth[2]); rc(14, 3, 6, 1, HPAL.cloth[4]); K.tuft(0, 9); },
  // the scouts' bivouac: a lean-to of red canvas on two poles, a fire in a ring of stones, a spear stuck in the ground
  // (47: given up: the lean-to down, the fire cold)
  46: (K, o) => hWayCampArt(K, o, false), 47: (K, o) => hWayCampArt(K, o, true),
  // the waystone: a pillar on two steps, a rune cut down its face, an iron bowl on its head (48 cold; 49 lit: fire in the bowl, the rune warm)
  48: (K, o) => hWayStoneArt(K, o, false), 49: (K, o) => hWayStoneArt(K, o, true),
  // a lamp on the road: a post with an arm, a lantern hung from it
  50: (K, o) => { const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron; K.begin(14, 30); K.post(3, 29, 28, Wd, 2); rc(3, 2, 9, 2, Wd[3]); rc(3, 2, 9, 1, Wd[5]); K.line(4, 6, 8, 3, Wd[2]); px(10, 4, I[3]); px(10, 5, I[3]); K.lantern(9, 6); K.tuft(0, 29); K.tuft(7, 29); }
};
function hWayCampArt(K, o, cold) {
  const { rc, px } = K, Wd = HPAL.wood, red = ['#3a1712', '#4c1e15', '#6b2b1d', '#8c3c27', '#aa5133'], S = HPAL.stone; K.begin(48, 30);
  if (!cold) { K.post(4, 29, 18, Wd, 2); K.post(24, 29, 20, Wd, 2); for (let y = 0; y < 18; y++) { const w = round(20 * (y / 18)); rc(4, 11 + y, w + 2, 1, red[y < 4 ? 3 : 2]); } K.line(5, 10, 26, 10, Wd[3]); for (let y = 12; y < 29; y += 4) rc(5, y, round(20 * ((y - 11) / 18)), 1, red[1]); rc(8, 26, 10, 3, HPAL.cloth[1]); }
  else { K.line(4, 28, 26, 22, Wd[2]); for (let x = 4; x < 28; x++) rc(x, 24 + round((28 - x) * .12), 1, 5 - round((28 - x) * .12), red[x & 1 ? 1 : 2]); }
  for (const [sx, sy] of [[30, 27], [34, 29], [39, 29], [42, 27], [36, 25], [33, 25], [40, 25]]) { rc(sx, sy - 1, 3, 2, S[3]); px(sx, sy - 1, S[5]); }
  if (!cold) { rc(34, 24, 6, 3, Wd[1]); rc(35, 22, 4, 2, '#c9452c'); px(36, 21, '#ffb347'); o.fire.push([37, 22, 3]); o.glow.push([37, 23, 18, 'fire']); K.line(45, 29, 46, 6, Wd[4]); px(46, 5, HPAL.iron[5]); px(46, 4, HPAL.iron[4]); }
  else { rc(34, 25, 6, 2, HPAL.ash[2]); px(36, 24, HPAL.ash[4]); }
  K.tuft(0, 29); K.tuft(44, 29);
}
function hWayStoneArt(K, o, lit) {
  const { rc, px } = K, S = HPAL.stone, I = HPAL.iron; K.begin(24, 48);
  K.stone(1, 42, 22, 6, S, true); rc(1, 42, 22, 1, S[5]); K.stone(4, 37, 16, 5, S, true); rc(4, 37, 16, 1, S[5]);
  for (let y = 12; y < 37; y++) { const w = 10 - round((37 - y) * .08); rc(12 - w / 2 | 0, y, w, 1, S[2 + ((y >> 2) & 1)]); px(12 - w / 2 | 0, y, S[4]); px((12 + w / 2 | 0) - 1, y, S[1]); }
  const rn = lit ? '#ffb347' : '#2a2932'; for (const [gx, gy] of [[12, 16], [12, 17], [12, 18], [11, 19], [13, 19], [12, 20], [12, 21], [11, 22], [13, 23], [12, 24], [12, 25], [12, 26]]) px(gx, gy, rn);
  rc(5, 8, 14, 4, I[2]); rc(4, 7, 16, 1, I[4]); rc(6, 11, 12, 1, I[1]); for (let x = 6; x < 18; x += 3) px(x, 9, I[1]); rc(10, 12, 4, 1, I[1]);
  if (lit) { rc(6, 5, 12, 3, '#c9452c'); rc(8, 4, 8, 2, '#ffb347'); px(11, 3, '#ffd35a'); px(13, 3, '#ffd35a'); o.fire.push([12, 4, 5]); o.glow.push([12, 5, 26, 'fire']); o.glow.push([12, 21, 8, 'lamp']); }
  else { rc(6, 6, 12, 1, HPAL.ash[2]); px(9, 6, HPAL.ash[4]); px(14, 6, HPAL.ash[3]); }
  K.atop(() => K.ivy(4, 28, 16, 10)); K.tuft(0, 47); K.tuft(21, 47);
}
{ const base = HDRAW.poi; HDRAW.poi = function (K, lv, o) { const f = HWAY_ART[lv]; if (f) f(K, o); else base(K, lv, o); }; }
