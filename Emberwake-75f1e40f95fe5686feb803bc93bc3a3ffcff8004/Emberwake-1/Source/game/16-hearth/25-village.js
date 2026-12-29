// ============================================================
//  THE HEARTH: the village itself, and the life in it.
//  A town is more than its buildings: the stones of its street and the paths to its yards, its lamps, benches,
//  fences and stalls, and the people who are nobody's workers: children at play, the lamplighter at dusk, the night
//  watch, the stallkeepers, the innkeeper (42-townlife.js), the carters off the realm's roads. All of it grows with the town (its fire, its homes, its
//  walls), and none of it is saved: it is worked out afresh from the town whenever it is wanted.
//    hVilGround   the paving and the paths, painted over the ground once for each shape of the town
//    hVilList     what stands (lamps, benches, stalls, the board, the fountain, fences, trees, bunting) and the village's people
//    hVilTick     a tick of it: the lamps and the lamplighter, the watch, the children, the stalls, the carts, a festival
//    hVilNear     what the warden can do here: read the board, look over a stall, talk to whoever is about
//    hVilOver     after the dark is laid on: a lantern, a wick, and who is talking to whom
//    hVilFest / hVilCheer / hVilCart   the town turns out when its fire is raised, cheers what is built, sees carts come in
// ============================================================
const HVIL = { gk: '', cv: null, gx: 0, pal: null, lk: '', lamps: [], pk: '', props: [], lit: {}, ppl: [], id: 0, fest: 0, first: 1, game: 'chase', it: null, itT: 0 };
const HVKID = ['Pip', 'Tilly', 'Bram', 'Nessa', 'Cobb', 'Lark', 'Wynn', 'Dilly'];
const HVTALK = {
  kid: ['Tag! You are it!', 'We are playing wardens and raiders. I am the warden.', 'Is it true the fire can be seen from the whole country?', 'My mother says the lamps keep the dark out. I am not afraid of it anyway.', 'When I am big I will have a sword and a hound.'],
  lamp: ['Every lamp in the town, every evening, one by one. Somebody has to.', 'Oil from the store and a light from the hearth. That is all there is to it.', 'The dark comes in fast this time of year. I go faster.'],
  watch: ['All quiet on the road. So far.', 'End to end till the sun is up. Get some sleep, warden.', 'Something moved past the west lamp. A fox, I think. I hope.', 'When the crows go up out of a wood, I look to the gate under them.'],
  inn: ['Ale by the door, a fire inside. Mind the step: I have just swept it.', 'They all come by after dark. The talk is better than the ale.', 'Wanderers ask for the warden by name now. Did you know that?'],
  cart: ['Goods off the roads, from a hearth beyond the hills.', 'Mind the cart. The wheel sticks.', 'A long road, and a good one, mostly.'],
  stall: [['Turnips! Onions! The fields did well this week.', 'Fresh from the rows this morning. Well, yesterday.'], ['Good wool, good linen. Feel that.', 'Cloth from three hearths over. The dye holds.'], ['Pots, jugs, bowls. Mind the stack.', 'Fired in the kiln by the river. Not one cracked. Yet.'], ['Bread! Smoked fish! Still warm, the bread.', 'Fish from the marsh, salted. Keeps all winter.']]
};
// the lamps are wanted from dusk until the morning is well up, and not at all while the fire burns low
const hVilDark = () => HS.fire > 0 && !HS.low && G.dn < .82;
// late in the day, before dark: when those with nothing to do drift to the fire
const hVilEve = () => G.clock > .47 && G.clock < .7 && G.dn > .3;
// the street is cleared: by a raid, the bell, or a foe about the warden in the town itself (what hunts them out in the country is
// nothing to the street). In a friend's town, when it is cleared there (99-alive.js)
const hVilAlarm = () => netGuest() ? !!HCO.shy : hRaidOn() || !!HDEF.on || !!HWD.danger && !!HU.cmd && hOnTown(HU.cmd.x, HU.cmd.y);
const hVilFestOn = () => HVIL.fest > 0 && !hVilAlarm();
const hVilMarket = () => HS.fire >= 3 && G.clock > .07 && G.clock < .5 && !hVilAlarm();   // (no market while the bell has rung: 43-defence.js)

// ---------------- the ground: paving and paths ----------------
// The street is cobbled outward from the square as the fire grows (the whole of it once the council has learned to
// cobble streets); the square is relaid, then widened and kerbed; a market is paved beside it; a path is worn to
// every yard of the near row (stones in it once the yard is built up), and a step at every door of the far row.
const HVG = { y0: 124, y1: 236, half: 820 };
function hVilGroundKey() {
  const S = HS; let k = min(8, S.fire) + ':' + hReach() + ':' + (hTech('cobbles') ? 1 : 0) + ':' + HC.x0 + ':' + hMid();
  for (const key in S.lots) { const L = S.lots[key]; if (L.lv > 0) k += ',' + key + L.k + L.lv + '.' + L.seed; }
  return k;
}
function hVilPaint() {
  const S = HS, C = HC, V = HVIL, mid = hMid(), X0 = round(mid - HVG.half), W = HVG.half * 2, Y0 = HVG.y0, H = HVG.y1 - HVG.y0, f = S.fire, half = hTownHalf();
  if (!V.pal) { const DR = HPAL.dirt.map(hRgb), ST = HPAL.stone.map(hRgb), mix = (p, q, k) => p.map((v, i) => round(v + (q[i] - v) * k)); V.pal = { DR, ST, J: mix(DR[2], ST[1], .35), SS: [mix(ST[1], ST[2], .5), ST[2], mix(ST[2], DR[4], .4), mix(ST[2], ST[3], .5), mix(ST[3], DR[5], .3), ST[3]] }; }
  const { DR, ST, J, SS } = V.pal;
  if (!V.cv || V.cv.width !== W || V.cv.height !== H) [V.cv, V.g] = mk(W, H);
  const img = V.g.createImageData(W, H), a = img.data;
  // how far each thing reaches at this size of town
  const sq = f >= 5 ? .56 : f >= 3 ? .36 : 0, apron = f >= 3, E = hTech('cobbles') || f >= 7 ? half + 24 : f >= 6 ? 470 : f >= 5 ? 330 : f >= 4 ? 196 : 0, gutter = f >= 5;
  // for each column: the middle of a path to a yard of the near row (and its yard's level), and a doorstep of the far row
  const pc = new Float32Array(W).fill(-1e4), pv = new Uint8Array(W), ps = new Uint8Array(W), dc = new Float32Array(W).fill(-1e4), dv = new Uint8Array(W);
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1 || key === HKEEP) continue; const mx = hLotAt(key)[0]; if (L.x !== undefined) { const b = hLotBox(key); if (b[1] > 212 || b[3] < 156) continue; }   // (only of what stands beside the road: further back the ground is worn, 79-trails.js)
    if (hKeyRow(key) === 's') { const c = mx + ((L.seed * 13) % 13) - 6 - X0; for (let x = max(0, floor(c - 9)); x < min(W, c + 10); x++) { pc[x] = c; pv[x] = L.lv; ps[x] = L.seed & 15; } }
    else { const s = hearthSprite(L.k, L.lv, L.seed), c = mx - s.ax + s.door - X0; for (let x = max(0, floor(c - 6)); x < min(W, c + 7); x++) { dc[x] = c; dv[x] = L.lv; } }
  }
  // setts: stones of cw by ch in courses, each course set off from the last (the old square's own courses), earth in the joints.
  // wear: how many of them are gone (and the ground beneath shows through)
  const sett = (lx, py, cw, ch, sd, wear) => {
    const rI = floor(py / ch), off = (rI & 1) * (cw >> 1) + ((rI * 5) % 3), gx = ((lx + off) % cw + cw) % cw, gy = ((py % ch) + ch) % ch, cell = hh(floor((lx + off) / cw), rI, SEED + sd);
    if (wear && hh(floor((lx + off) / cw), rI, SEED + sd + 50) < wear) return null;
    if (gx === 0 || gy === 0) return cell < .1 ? DR[3] : J;
    const t = cell > .88 ? 4 : cell > .66 ? 3 : cell > .42 ? 2 : cell > .14 ? 1 : 0; return gy === 1 && gx < cw - 1 ? SS[t + 1] : SS[t];
  };
  const kerb = (lx, py) => (((lx % 6) + 6) % 6 === 0 ? J : hh(lx >> 1, py >> 1, 23) > .5 ? SS[3] : SS[1]);
  for (let y = 0; y < H; y++) {
    const py = Y0 + y;
    for (let x = 0; x < W; x++) {
      const wx = X0 + x, dx = wx - mid, lx = wx - C.x0, o = (y * W + x) * 4; let c = null;
      if (abs(dx) > half + 60) continue;
      const hr = (dx / 21) * (dx / 21) + ((py - 155) / 9) * ((py - 155) / 9); if (hr < 1.15) continue;   // (the hearth's own ring is left as it is)
      const sp = hh(lx, py, 17), pl = (dx / 82) * (dx / 82) + ((py - 174) / 46) * ((py - 174) / 46), rd = abs(py - 184.5) - (12.5 + (hh(lx >> 2, 9, SEED) - .5) * 3);
      // the square, relaid, then widened to its old edge: worn at the edges, and thinning out behind the hearth
      let done = false;
      if (sq && pl < sq + (sp - .5) * .06) { done = true; c = sett(lx, py, 7, 5, 3, .07 + max(0, pl / sq - .55) * 1.5 + max(0, 150 - py) / 14); }
      // the market beside it, on the near side of the street
      else if (apron && py >= 196 && py <= 229 && abs(dx) <= 86) {
        const ex = max(0, abs(dx) - 72), ey = max(0, py - 218), e2 = ex * ex + ey * ey; if (e2 < 130) { done = true; c = sett(lx, py, 7, 5, 3, .08 + e2 / 150); }
      }
      if (done && !c) continue;
      // the street, cobbled out from the square: kerbs along its edges, a gutter down its middle, ragged where the cobbles end
      if (!c && E && rd < 0 && abs(dx) < E) {
        const edge = abs(dx) > E - 40 ? (abs(dx) - (E - 40)) / 40 : 0, cobble = sett(lx, py, 5, 4, 9, .06);
        if (!edge || hh(floor((lx + (floor(py / 4) & 1) * 2) / 5), floor(py / 4), SEED + 5) > edge) c = rd > -1.8 ? kerb(lx, py) : gutter && abs(py - 184.5) < 1 ? (sp < .5 ? J : ST[2]) : cobble;
      }
      // a step at a door of the far row
      if (!c && dc[x] > -1e4 && py >= 164 && py < 174 && rd >= -1) { const d = abs(x - dc[x]); if (d < 4.6 - (py > 170 ? 1 : 0)) c = dv[x] >= 3 ? (d > 3.4 || (py & 3) === 0 ? ST[2] : ST[sp < .5 ? 3 : 4]) : d > 3.5 ? DR[3] : DR[sp < .4 ? 4 : 5]; }
      // a path to a yard of the near row
      if (!c && pc[x] > -1e4 && py >= 195 && py < 236 && rd >= 0) {
        const cx = pc[x] + round(sin((py - 195) / 11 + ps[x]) * 1.6), hw = 3.2 + (hh(x >> 1, py >> 1, 5) - .5) * .9, d = abs(x - cx), lv = pv[x];
        if (d < hw) {
          if (lv >= 3) { const fr = floor((py + ps[x]) / 4), fc = floor((x - cx + 8 + (fr & 1) * 2) / 4); c = (py + ps[x]) % 4 === 0 || (x - cx + 8 + (fr & 1) * 2) % 4 === 0 ? DR[3] : ST[hh(fc, fr, SEED + 11) > .55 ? 4 : 3]; }
          else if (lv === 2 && d < 2.3 && (py + ps[x]) % 7 < 4) c = ST[(py + ps[x]) % 7 === 0 ? 4 : 3];
          else c = d > hw - 1 ? DR[3] : DR[sp < .35 ? 4 : 5];
        }
      }
      if (c) { a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255; }
    }
  }
  V.g.putImageData(img, 0, 0); V.gx = X0;
}
function hVilGround(c, left, top, vw, vh) {
  const S = HS; if (!S || !S.fire) return; const k = hVilGroundKey(); if (HVIL.gk !== k) { HVIL.gk = k; hVilPaint(); }
  if (left + vw < HVIL.gx || left > HVIL.gx + HVIL.cv.width || top > HVG.y1 || top + vh < HVG.y0) return;
  c.drawImage(HVIL.cv, HVIL.gx, HVG.y0);
}

// ---------------- what stands: lamps, benches, the market, fences, trees ----------------
// The lamps: one at each gap between the lots of the far row, inside the two at the town's ends (from a campfire);
// from a beacon, one on the near side of each gap too; and two at the corners of the market (from a great fire). One
// that a building has been put down over is not there (47-freeform.js)
function hVilLamps() {
  const S = HS, r = hReach(), key = S.fire + ':' + r + ':' + hMid() + ':' + HFREE.gen + ':' + (hTech('lamps') ? hTownHalf() : 0); if (HVIL.lk === key) return HVIL.lamps; HVIL.lk = key;
  const mid = hMid(), L = [];
  if (S.fire >= 3) for (const sg of [-1, 1]) L.push({ id: 'q' + sg, x: mid + sg * 88, y: HPLAN.r1 + 6 });
  // (room to breathe: a post at every lampEvery-th gap, the first always: BALANCE_CONFIG.space)
  const LE = max(1, BALANCE_CONFIG.space.lampEvery | 0);
  if (S.fire >= 2) for (let g = 1; g < r; g++) for (const sg of [-1, 1]) { if ((g - 1) % LE) continue; const x = mid + sg * (148 + 72 * (g - 1)); L.push({ id: 'n' + sg * g, x, y: HPLAN.n + 3 }); if (S.fire >= 4) L.push({ id: 's' + sg * g, x, y: HPLAN.r1 + 6 }); }
  if (S.fire >= 2 && hTech('lamps')) { const E = BALANCE_CONFIG.seen; for (let g = 1; g <= E.lamps; g++) for (const sg of [-1, 1]) L.push({ id: 'r' + sg * g, x: hGateX(sg) + sg * (24 + E.gap * (g - 1)), y: HPLAN.n + 3 }); }   // (5.9: LAMPLIGHTERS: on along the road out of each end: 96-seen.js)
  return HVIL.lamps = L.filter(l => !hUnderLot(l.x, l.y));
}
// the lamplighter's round: the market's two, then out along the far side of the west end and back along the near side, then the east
function hVilRoute() {
  const L = hVilLamps(), mid = hMid(), out = L.filter(l => l.id[0] === 'q').sort((a, b) => a.x - b.x);
  for (const sg of [-1, 1]) { const A = L.filter(l => l.id[0] !== 'q' && sign(l.x - mid) === sg); out.push(...A.filter(l => l.id[0] === 'n' || l.id[0] === 'r').sort((a, b) => abs(a.x - mid) - abs(b.x - mid)), ...A.filter(l => l.id[0] === 's').sort((a, b) => abs(b.x - mid) - abs(a.x - mid))); }
  return out;
}
function hVilProps() {
  const S = HS, r = hReach(), key = S.fire + ':' + r + ':' + hRealmOn() + ':' + hMid() + ':' + HFREE.gen + ':' + Object.keys(S.lots).filter(k => hKeyRow(k) === 's' && S.lots[k].lv > 0).map(k => k + S.lots[k].lv).join(','); if (HVIL.pk === key) return HVIL.props; HVIL.pk = key;
  // (the hearth's square is kept clear of buildings for good, and the market place from a great fire on; a garden tree, a
  // fence, a signpost, the cookfire, the notice board, a stall or the fountain that a building has been put down over is
  // not there, and the belfry stands elsewhere on the green: 47-freeform.js)
  const mid = hMid(), P = [], f = S.fire, put = (k, lv, seed, x, y, o) => { const w = { tree: 0, fence: 0, signpost: 0, cookfire: 8, board: 8, fountain: 12, stall: 14 }[k]; if (w !== undefined && [0, -w, w].some(d => hUnderLot(x + d, y))) return; P.push(Object.assign({ k, lv, seed, x: round(x), y }, o || {})); };
  if (f === 1) { put('logseat', 1, 1, mid - 50, 154); put('logseat', 0, 2, mid + 50, 154); }   // (two logs drawn up to a first fire, till there are benches: 56-fireside.js)
  if (f >= 2) { put('bench', 0, 1, mid - 52, 151, { seats: [-4, 4] }); put('bench', 0, 2, mid + 52, 151, { seats: [-4, 4] }); put('cookfire', 1, 3, mid - 72, 217, { fire: 1 }); }
  if (f >= 2 && hRealmOn()) put('board', 0, 4, mid + 72, 216, { board: 1 });
  if (f >= 2) { const q = [[74, 140], [-74, 140]].find(q => ![-15, 0, 13].some(d => hUnderLot(mid + q[0] + d, q[1]))) || [43, 139]; put('belfry', 0, 7, mid + q[0], q[1], { bell: 1 }); }   // (the alarm bell, on the green beside the keep: 43-defence.js. Where a building stands on its ground, on the other side of the green, or by the bench)
  if (f >= 3) { put('stall', 0, 0, mid - 40, 225, { stall: 0, g: (SEED >> 2) & 3 }); put('stall', 0, 0, mid + 40, 225, { stall: 1, g: ((SEED >> 2) + 1) & 3 }); }
  if (f >= 5) put('fountain', f >= 8 ? 1 : 0, 5, mid, 222, { fountain: 1 });
  if (f >= 1) for (const sg of [-1, 1]) put('signpost', sg < 0 ? 0 : 1, 6, hGateX(sg) - sg * 20, HPLAN.r1 + 10);
  // trees in the gardens behind the far row; fences along the yards of the near row, and a bush at the end of each
  for (let g = 1; g < r; g++) for (const sg of [-1, 1]) {
    const x = mid + sg * (148 + 72 * (g - 1)), q = hh(g, sg + 3, SEED + 41), TE = max(1, BALANCE_CONFIG.space.treeEvery | 0); if (g % TE === 0 || TE === 1) put('tree', q < .62 ? 0 : 1, (g * 7 + sg * 3 + 9) & 31, x + round((q - .5) * 12), 128 + round(q * 7));   // (room to breathe: a garden tree behind every treeEvery-th gap, between the lamps)
    const A = S.lots[sg * g + 's'], B = S.lots[sg * (g + 1) + 's'], la = A && A.lv > 0 ? A.lv : 0, lb = B && B.lv > 0 ? B.lv : 0;
    if (la || lb) { put('fence', max(la, lb) >= 3 ? 1 : 0, g, x, 213); put('tree', 2, (g * 5 + sg) & 15, x - sg * 22, 216); }
  }
  return HVIL.props = P;
}
// the stall's lv (its picture): the goods it sells, and whether it is open
const hVilStallOpen = p => HVIL.ppl.some(e => e.k === 'keep' && e.stall === p.stall && e.st === 'sell');
function hVilList(list, lights, shine, x0, x1) {
  const S = HS, V = HVIL, mid = hMid(); if (!S.fire) { hVilPeopleList(list, lights, x0, x1); return; }
  for (const p of hVilProps()) {
    if (p.x < x0 - 30 || p.x > x1 + 30) continue;
    if (p.stall !== undefined) { const s = hearthSprite('stall', p.g * 2 + (hVilStallOpen(p) ? 1 : 0), 0); list.push([p.y, 2, () => ctx.drawImage(s.cv, p.x - s.ax, p.y - s.h)]); continue; }
    if (p.fire) { const on = !S.low, s = hearthSprite('cookfire', on ? 1 : 0, 0); list.push([p.y, 2, () => { ctx.drawImage(s.cv, p.x - s.ax, p.y - s.h); if (on) hSmoke(ctx, p.x, p.y - 16, 2); }]); if (on) { shine.push([s, p.x - s.ax, p.y - s.h]); lights.push([p.x, p.y - 4, 36]); } continue; }
    if (p.board) { const s = hearthSprite('board', S.realm && S.realm.un > 0 ? 1 : 0, 0); list.push([p.y, 2, () => ctx.drawImage(s.cv, p.x - s.ax, p.y - s.h)]); continue; }
    if (p.bell) { hBelfryList(list, p); continue; }
    if (p.fountain) { const s = hearthSprite('fountain', p.lv, 0); list.push([p.y, 2, () => { ctx.drawImage(s.cv, p.x - s.ax, p.y - s.h); hVilSpray(ctx, p.x, p.y - 17); }]); continue; }
    const s = hearthSprite(p.k, p.lv, p.seed); list.push([p.y, 2, () => ctx.drawImage(s.cv, p.x - s.ax, p.y - s.h)]);
  }
  // the lamps of the street, lit or not; banners on the far side's from a high beacon, or once the town is a village
  const lamps = hVilLamps();
  for (const l of lamps) {
    if (l.x < x0 - 10 || l.x > x1 + 10) continue; const on = !!V.lit[l.id], s = hearthSprite('lamp', on ? 1 : 0, 0), flag = (S.fire >= 5 || hTierHas(3)) && l.id[0] === 'n';
    list.push([l.y, 2, () => { ctx.drawImage(s.cv, l.x - s.ax, l.y - s.h); if (flag) hFlag(ctx, l.x + 1, l.y - 29); }]);
    if (on) { lights.push([l.x, l.y - 30, 42]); shine.push([s, l.x - s.ax, l.y - s.h]); }
  }
  // bunting from lamp to lamp along the far side: for a festival, and for good once the fire is a crown of embers or the
  // town is a walled town (45-tiers.js)
  if (V.fest > 0 || S.fire >= 7 || hTierHas(4)) {
    const N = lamps.filter(l => l.id[0] === 'n').map(l => l.x).concat([hGateX(-1) + 8, hGateX(1) - 8]).sort((a, b) => a - b);
    for (let i = 0; i + 1 < N.length; i++) { const xa = N[i], xb = N[i + 1]; if (xb < x0 || xa > x1 || (xa < mid && xb > mid)) continue; list.push([HPLAN.n + 4, 2, () => hVilBunting(ctx, xa + 3, xb - 2, HPLAN.n - 31)]); }
  }
  hVilPeopleList(list, lights, x0, x1);
}
// a string of little flags, sagging between two posts
function hVilBunting(c, xa, xb, y) {
  const n = max(2, round((xb - xa) / 5)), sag = min(12, (xb - xa) * .06), cols = ['#d9532f', '#ffd35a', '#4f8c3c', '#e0d4b8', '#475875'];
  for (let i = 0; i <= n; i++) { const k = i / n, x = round(xa + (xb - xa) * k), yy = round(y + sag * sin(PI * k) + sin(TOWN.t * .05 + i) * .4); c.fillStyle = '#2a1e18'; c.fillRect(x, yy, 5, 1); if (i < n) { c.fillStyle = cols[i % cols.length]; c.fillRect(x + 1, yy + 1, 3, 1); c.fillRect(x + 2, yy + 2, 1, 2); } }
}
// water thrown up from the fountain's top and falling back into its basin
function hVilSpray(c, x, y) {
  const t = TOWN.t; c.fillStyle = '#bfe0f2';
  for (let i = 0; i < 6; i++) { const k = ((t * .9 + i * 11) % 22) / 22, sd = i & 1 ? 1 : -1, px = round(x + sd * (1 + k * 6)), py = round(y - 3 + k * k * 12 - k * 6); c.globalAlpha = .9 - k * .5; c.fillRect(px, py, 1, 1); }
  c.globalAlpha = 1; c.fillStyle = '#e8f6ff'; c.fillRect(x, y - 3 - ((t >> 3) & 1), 1, 2);
}

// ---------------- the village's people ----------------
// Each one: { k: kid | lamp (the lamplighter) | watch | keep (a stallkeeper) | cart (a carter), x, y, tx, ty, st, act }.
// They come out of a door of the far row (or walk in off the road) and go back the same way.
function hVilNew(k, x, y, o) { const e = Object.assign({ k, id: ++HVIL.id, x, y, px: x, py: y, tx: x, ty: y, face: 1, ph: 0, mv: 0, st: 'go', t: 0, act: '', seed: (Math.random() * 999) | 0, sk: 20 + ((Math.random() * 8) | 0), lane: HPLAN.r0 + 6 + ((Math.random() * 12) | 0), hx: x, hy: y }, o || {}); HVIL.ppl.push(e); return e; }
// a door of the far row near x (a home's first, if asked), or the edge of the square
function hVilDoor(x, homes) {
  let best = null, bd = 1e9;
  for (const key in HS.lots) { const L = HS.lots[key]; if (L.lv < 1 || hKeyRow(key) !== 'n' || key === HKEEP || (homes && L.k !== 'house')) continue; const s = hearthSprite(L.k, L.lv, L.seed), [mx, by] = hLotAt(key), dx = mx - s.ax + s.door, d = abs(dx - x); if (d < bd) { bd = d; best = [dx, by + 1, key]; } }
  return best || [hMid() + (x < hMid() ? -76 : 76), HPLAN.r0 + 2, null];
}
// a step toward where they are going: out to their lane, along it, then across (the same way the townsfolk walk)
function hVilStep(e, sp) {
  const r = hRoute(e, sp); if (r !== null) { if (!r) e.mv = 1; return r; }   // (round whatever stands in the way: 47-freeform.js)
  const dx = e.tx - e.x;
  if (abs(dx) > 1.5) {
    if (abs(e.y - e.lane) > 1.2 && abs(dx) > 12) { e.y += clamp(e.lane - e.y, -sp * 1.3, sp * 1.3); e.mv = 1; e.ph += sp * .42; }
    else { e.x += clamp(dx, -sp, sp); e.face = dx > 0 ? 1 : -1; e.mv = 1; e.ph += sp * .42; }
    return false;
  }
  if (abs(e.ty - e.y) > 1) { e.y += clamp(e.ty - e.y, -sp * 1.3, sp * 1.3); e.mv = 1; e.ph += sp * .42; return false; }
  return true;
}
// straight at it, over open ground (children at play)
function hVilRun(e, sp) {
  const dx = e.tx - e.x, dy = e.ty - e.y, d = hypot(dx, dy); if (d < 1.2) return true;
  e.x += dx / d * min(sp, d); e.y += dy / d * min(sp, d) * .8; if (abs(dx) > .3) e.face = dx > 0 ? 1 : -1; e.mv = 1; e.ph += sp * .5; return false;
}
const hVilCount = k => HVIL.ppl.filter(e => e.k === k && !e.gone).length;
// how many children the homes have: one for a cottage, two for a townhouse, and so on, six at most
function hVilKidsWant() { let n = 0; for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === 'house' && L.lv >= 2) n += L.lv - 1; } return min(6, n); }
function hVilWatchOn() { if (!HS.fire) return false; if (hWallLv() > 0) return true; for (const k in HS.lots) if (HS.lots[k].k === 'tower' && HS.lots[k].lv > 0) return true; return false; }
// the play: a box on the street through the square and the market's edge
const HVPLAY = { x: 70, y0: 176, y1: 207 };
function hVilTick() {
  const S = HS, V = HVIL; if (!S) return; const mid = hMid(), raid = hVilAlarm(), fest = hVilFestOn();
  if (V.fest > 0) { V.fest--; if (fest && S.fire && V.fest % 22 === 0) hFx('spark', mid + frand(-12, 12), HPLAN.fire - 34 - frand(0, 16), { life: 16 }); }
  // the lamps: lit one by one by the lamplighter at dusk (all at once if the town is first seen after dark), out by ones in the morning
  const lamps = hVilLamps();
  if (!hVilDark()) { if (S.low || !S.fire) V.lit = {}; else for (const l of lamps) if (V.lit[l.id] && Math.random() < 1 / 180) delete V.lit[l.id]; }
  else if (V.first) for (const l of lamps) V.lit[l.id] = 1;
  else if (!raid && lamps.some(l => !V.lit[l.id]) && !hVilCount('lamp')) { const d = hVilDoor(mid, true); hVilNew('lamp', d[0], d[1], { hx: d[0], hy: d[1], sk: 22, st: 'round' }); }
  // the children
  const kidsOut = !raid && S.fire > 0 && (fest || (G.clock > .03 && G.clock < .55)), want = kidsOut ? hVilKidsWant() : 0;
  if (hVilCount('kid') < want && (V.first || TOWN.t % 53 === 0)) {
    const homes = Object.keys(S.lots).filter(k => S.lots[k].k === 'house' && S.lots[k].lv >= 2), used = new Set(V.ppl.filter(e => e.k === 'kid').map(e => e.n));
    const n = HVKID.find(q => !used.has(q)) || 'Pip', key = homes[HVKID.indexOf(n) % homes.length], L = key && S.lots[key];
    if (L) { const s = hearthSprite('house', L.lv, L.seed), [mx, by] = hLotAt(key), dx = mx - s.ax + s.door, e = hVilNew('kid', dx, by + 1, { n, home: key, hx: dx, hy: by + 1, st: 'play', sk: 20 + (HVKID.indexOf(n) % 8) }); if (V.first) { e.x = e.px = mid + frand(-60, 60); e.y = e.py = frand(HPLAN.r0 + 6, HVPLAY.y1); } }
  }
  // the night watch, once there is a tower or a wall to keep
  if (hVilWatchOn() && G.dn <= .3 && !raid && !hVilCount('watch')) { const tw = Object.keys(S.lots).find(k => S.lots[k].k === 'tower' && S.lots[k].lv > 0), d = tw ? hVilDoor(hLotAt(tw)[0]) : hVilDoor(mid); hVilNew('watch', d[0], d[1], { hx: d[0], hy: d[1], sk: 25, skin: hTradeSk(25, 'watchman'), hat: HHAT.watchman, st: 'walk', side: d[0] < mid ? -1 : 1 }); }
  // the stallkeepers, while the market is open
  if (hVilMarket()) for (const p of hVilProps()) if (p.stall !== undefined && !V.ppl.some(e => e.k === 'keep' && e.stall === p.stall && !e.gone)) { const d = hVilDoor(p.x); hVilNew('keep', d[0], d[1], { hx: d[0], hy: d[1], stall: p.stall, g: p.g, sx: p.x, sy: p.y, sk: 21 + p.stall * 3, st: 'go' }); }
  hInnTick(raid);   // (the tavern's keeper: 42-townlife.js)
  for (const e of V.ppl) hVilOne(e, raid, fest);
  if (V.ppl.some(e => e.gone)) V.ppl = V.ppl.filter(e => !e.gone);
  V.first = 0;
}
function hVilOne(e, raid, fest) {
  const S = HS, V = HVIL, mid = hMid(); e.px = e.x; e.py = e.y; e.mv = 0; e.act = ''; e.t++; if (e.cheer > 0) e.cheer--;
  const home = () => { e.tx = e.hx; e.ty = e.hy; if (hVilStep(e, raid ? .95 : .55)) e.gone = 1; };
  switch (e.k) {
    case 'lamp': {
      if (e.st === 'home' || raid || !hVilDark()) { e.st = 'home'; home(); break; }
      const l = hVilRoute().find(q => !V.lit[q.id]); if (!l) { e.st = 'home'; break; }
      const sd = l.x < mid ? 1 : -1; e.tx = l.x + sd * 7; e.ty = l.y > HPLAN.r0 ? l.y - 4 : l.y + 5;
      if (e.cur !== l.id) { e.cur = l.id; e.lt = 0; }
      e.lane = l.y > HPLAN.r0 ? HPLAN.r1 - 5 : HPLAN.r0 + 5;
      if (hVilStep(e, .9)) { e.face = -sd; e.act = 'light'; if (++e.lt >= 24) { V.lit[l.id] = 1; hFx('spark', l.x, l.y - 34, { life: 12 }); } }
      break;
    }
    case 'watch': {
      if (e.st === 'home' || raid || G.dn > .3 || !hVilWatchOn()) { e.st = 'home'; home(); break; }
      if (e.st === 'look') { e.face = e.side; e.act = 'look'; if (e.t > 170) { e.st = 'walk'; e.side = -e.side; e.t = 0; } break; }
      e.tx = mid + e.side * (hTownHalf() - 26); e.ty = HPLAN.walk - 1; e.lane = HPLAN.walk - 1;
      if (hVilStep(e, .42)) { e.st = 'look'; e.t = 0; }
      break;
    }
    case 'keep': {
      if (e.st === 'home' || !hVilMarket() || !hVilProps().some(p => p.stall === e.stall)) { e.st = 'home'; home(); break; }
      e.tx = e.sx + (e.stall ? 5 : -5); e.ty = e.sy - 8; e.lane = HPLAN.r1 - 3;
      if (e.st === 'sell' || hVilStep(e, .5)) { e.st = 'sell'; e.x = e.tx; e.y = e.ty; e.face = e.stall ? -1 : 1; e.act = ((e.t + e.seed) % 520) < 70 ? 'call' : 'sell'; }
      break;
    }
    case 'cart': {
      if (raid && e.st !== 'out') { e.st = 'out'; e.load = 0; }
      if (e.st === 'in') { const d = hStoreDoor(e.x); e.tx = d[0] - e.side * 12; e.ty = d[1] + 5; e.lane = HPLAN.walk + 2; e.act = 'push'; if (hVilStep(e, .5)) { e.st = 'unload'; e.t = 0; } }
      else if (e.st === 'unload') { e.act = 'unload'; e.face = e.side < 0 ? 1 : -1; if (e.t === 50) e.load = 0; if (e.t > 90) e.st = 'out'; }
      else { e.tx = e.hx; e.ty = e.hy; e.lane = HPLAN.walk + 2; e.act = 'push'; if (hVilStep(e, .55)) e.gone = 1; }
      break;
    }
    case 'inn': hInnOne(e, raid, home); break;
    case 'visit': hEvOne(e, raid, home); break;   // (whoever has come up the road: 57-visitors.js)
    case 'kid': {
      if (raid || !(fest || (G.clock > .03 && G.clock < .55)) || !S.lots[e.home]) { e.st = 'home'; }
      if (e.st === 'home') { e.tx = e.hx; e.ty = e.hy; if (hVilRun(e, raid ? 1.05 : .7)) e.gone = 1; break; }
      if (e.cheer > 0) { e.act = 'cheer'; break; }
      hVilPlay(e, fest);
      break;
    }
  }
}
// what the children are playing: tag across the square, a ring, hopping on the stones, or wandering; at a festival they dance
function hVilPlay(e, fest) {
  const V = HVIL, mid = hMid(), K = V.ppl.filter(q => q.k === 'kid' && q.st === 'play' && !q.gone), n = K.length, i = K.indexOf(e);
  if (fest) { const a = i / max(1, n) * TAU + TOWN.t * .01; e.tx = mid + cos(a) * 30; e.ty = 184 + sin(a) * 8; hVilRun(e, .75); e.act = 'dance'; return; }
  if (TOWN.t % 900 === 0) { V.game = ['chase', 'ring', 'hop', 'wander'][((TOWN.t / 900) | 0) % 4]; V.it = null; }
  const g = n < 2 && V.game !== 'hop' ? 'wander' : V.game, box = (x, y) => [clamp(x, mid - HVPLAY.x, mid + HVPLAY.x), clamp(y, HVPLAY.y0, HVPLAY.y1)];
  if (g === 'chase') {
    if (!V.it || !K.includes(V.it)) { V.it = K[(TOWN.t >> 4) % n]; V.itT = 40; }
    if (e === V.it) {
      if (V.itT > 0) { V.itT--; e.act = 'count'; return; }
      let best = null, bd = 1e9; for (const q of K) if (q !== e) { const d = hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = q; } }
      if (!best) return; e.tx = best.x; e.ty = best.y; hVilRun(e, .66);
      if (bd < 5) { V.it = best; V.itT = 40; best.tag = 30; }
    } else {
      const it = V.it, dx = e.x - it.x, dy = e.y - it.y, d = hypot(dx, dy) || 1;
      if (d < 46) { const t = box(e.x + dx / d * 24 + sin(e.seed + TOWN.t * .02) * 10, e.y + dy / d * 14); e.tx = t[0]; e.ty = t[1]; hVilRun(e, .6); }
      else if (e.t % 60 === 0) { const t = box(e.x + frand(-20, 20), e.y + frand(-8, 8)); e.tx = t[0]; e.ty = t[1]; } else hVilRun(e, .3);
    }
    if (e.tag > 0) e.tag--;
    return;
  }
  if (g === 'ring') { const a = i / max(1, n) * TAU + TOWN.t * .008; e.tx = mid + cos(a) * 24; e.ty = 190 + sin(a) * 7; hVilRun(e, .5); e.act = 'skip'; return; }
  if (g === 'hop') { e.tx = mid - 30 + i * 12; e.ty = 202 - (i & 1) * 3; if (hVilRun(e, .5)) { e.act = 'hop'; e.face = 1; } return; }
  if (e.t % (120 + (e.seed % 90)) === 0) { const t = box(mid + frand(-HVPLAY.x, HVPLAY.x), frand(HVPLAY.y0, HVPLAY.y1)); e.tx = t[0]; e.ty = t[1]; }
  hVilRun(e, .45);
}
// the village's people as things that stand, and their lights
function hVilPeopleList(list, lights, x0, x1) {
  for (const e of HVIL.ppl) {
    if (e.gone || e.x < x0 || e.x > x1) continue; const ex = lerp(e.px, e.x, TOWN.al || 1), ey = lerp(e.py, e.y, TOWN.al || 1);
    list.push([e.y, 2, () => hVilDraw(e, ex, ey)]);
    if (e.k === 'watch') lights.push([ex + e.face * 4, ey - 12, 46]);
    if (e.k === 'lamp' && e.act === 'light') lights.push([ex + e.face * 9, ey - 34, 20]);
  }
}
// where a hand is, on the rig (before it is turned to face the way they face)
function hVilHand(P, main) {
  const hipY = -8 + P.crouch, shx = .5 * cos(P.lean) + 6 * sin(P.lean), shy = hipY + .5 * sin(P.lean) - 6 * cos(P.lean) + P.bob, A = main ? P.armA : P.armB, L = ARM * clamp(main ? P.armExt : P.armBext, .3, 1);
  return [(main ? shx : shx - 1.5) + cos(A) * L, shy + sin(A) * L];
}
function hVilDraw(e, x, y) {
  const S = e.skin || SK[e.sk] || SK[20], t = TOWN.t + e.seed, kid = e.k === 'kid', k = kid ? .72 : 1, a = e.cheer > 0 ? 'cheer' : e.act;   // (skin, hat: the coat and hat of a calling, 54-trades.js)
  const rig = c => {
    const P = basePose(); let wp = null, held = null; P.bob = sin(t * .05) * .4; P.armA = 1.25; P.armB = 1.7;
    if (e.mv) { const ph = e.ph, A = kid ? .85 : .7; P.l1a = sin(ph) * .8 * A; P.l1b = P.l1a - (.2 + .8 * max(0, cos(ph))) * A; P.l2a = sin(ph + PI) * .8 * A; P.l2b = P.l2a - (.2 + .8 * max(0, cos(ph + PI))) * A; P.bob = -abs(sin(ph)) * .9; P.armB = 1.6 - sin(ph) * .6; P.armA = 1.3 + sin(ph) * .3; }
    if (a === 'cheer') { const s = sin(t * .3); P.armA = -2.2 + s * .3; P.armB = -1.9 - s * .3; P.armExt = 1; P.armBext = 1; P.bob = -abs(sin(t * .22)) * 2.2; }
    else if (a === 'dance' || a === 'hop') { const s = sin(t * .16); P.bob = -abs(s) * 2.6; P.armA = -.5 + s * .9; P.armB = 2.4 - s * .9; }
    else if (a === 'skip') { P.bob -= abs(sin(t * .2)) * 1.2; P.armA = .4; P.armB = .5; P.armExt = .95; P.armBext = .95; }
    else if (a === 'count') { P.armA = -1.9; P.armB = -1.6; P.armExt = .55; P.armBext = .55; P.head = .25; P.lean = .1; }
    else if (a === 'light') { P.armA = -1.5; P.armExt = 1; P.armB = -1.25; P.armBext = .85; P.lean = -.1; P.head = -.25; }
    else if (a === 'call') { P.armA = -1.7 + sin(t * .3) * .35; P.armExt = 1; }
    else if (a === 'sell') { P.armA = 1.0 + sin(t * .045) * .3; P.armB = 1.2; P.lean = .05; }
    else if (a === 'unload') { const u = (t % 50) / 50; P.lean = .25 + sin(u * TAU) * .1; P.armA = .9 - sin(u * TAU) * .5; P.armB = 1.0 - sin(u * TAU) * .4; P.crouch = 1 + abs(sin(u * PI)) * 2; }
    else if (a === 'push') { P.armA = .15; P.armB = .25; P.armExt = 1; P.armBext = 1; P.lean = .16; }
    else if (a === 'look') { P.head = -.15; P.armA = 1.35; }
    else if (HACT[a]) { const w = HACT[a].pose(P, t, e); if (w) wp = w; }   // (the innkeeper's: 42-townlife.js)
    if (e.k === 'watch') { wp = IT.flint_spear; P.wAng = -1.62; if (a !== 'cheer') { P.armA = .62; P.armExt = .72; } P.armB = .95; P.armBext = .8; }
    if (e.hat) P.hat = e.hat;
    c.save(); c.scale(e.face * k, k); drawRig(c, P, S, wp && wp.held ? wp : null, null, null); if (HACT[a] && HACT[a].prop) HACT[a].prop(c, P, t, e);
    // what is carried that the rig cannot hold: the lamplighter's pole, the watch's lantern
    if (e.k === 'lamp') { const h = hVilHand(P, true), up = a === 'light', ex = up ? 7 : -6, ey = up ? -22 : -19; c.fillStyle = HPAL.wood[2]; for (let i = 0; i <= 22; i++) c.fillRect(round(h[0] + ex * i / 22), round(h[1] + ey * i / 22), 1, 1); c.fillStyle = HPAL.iron[3]; c.fillRect(round(h[0] + ex) - 1, round(h[1] + ey) - 1, 2, 2); held = [h[0] + ex, h[1] + ey - 1]; }
    if (e.k === 'watch') { const h = hVilHand(P, false); c.fillStyle = HPAL.iron[1]; c.fillRect(round(h[0]) - 1, round(h[1]), 3, 4); c.fillStyle = '#ffd98a'; c.fillRect(round(h[0]), round(h[1]) + 1, 1, 2); held = [h[0], h[1] + 2]; }
    c.restore(); return held;
  };
  // (9.1: their picture is kept between frames, held a few ticks: 13-figures.js hPicKept)
  const KK = BALANCE_CONFIG.perf.kept, held = hPicKept('v' + hPicId(e), 1, 0, a + '|' + e.face + '|' + (e.mv ? 1 : 0) + '|' + ((t / (!e.mv && (!a || HSTILL.has(a)) ? KK.slow : KK.fast)) | 0), rig, x, y);
  e.lx = held ? x + e.face * k * held[0] : null; e.ly = held ? y + k * held[1] : null;
  // (the carter's handcart, and the peddler's: 57-visitors.js)
  if (e.k === 'cart' || e.cart) { const s = hearthSprite('handcart', e.load ? e.gd : 0, 0); ctx.save(); ctx.translate(round(x + e.face * 10), 0); ctx.scale(e.face, 1); ctx.drawImage(s.cv, -s.ax, round(y) - s.h + 1); ctx.restore(); }
}
// after the dark: the watch's lantern, the lamplighter's wick, and a word between two who stand talking
function hVilOver(c) {
  const nk = clamp(1.2 - G.dn * 1.35, 0, .7);
  for (const e of HVIL.ppl) {
    if (e.gone || e.lx === null || e.lx === undefined) continue;
    if (e.k === 'watch') { c.globalAlpha = .25 + nk; c.fillStyle = '#ffd98a'; c.fillRect(round(e.lx) - 1, round(e.ly) - 1, 2, 3); c.globalAlpha = 1; }
    if (e.k === 'lamp') { c.fillStyle = (TOWN.t >> 2) & 1 ? '#ffd35a' : '#ff9a3d'; c.fillRect(round(e.lx), round(e.ly) - 1, 1, 2); }
  }
  for (const f of HS.folk) { const p = f.chat; if (!p || f.out || f.in || f.st !== 'idle' || ((floor(TOWN.t / 80) + (f.n < p.n ? 0 : 1)) & 1)) continue; hVilBubble(c, round(f.x) + f.face * 3, round(f.y) - 31); }
  hLifeOver(c);   // (the lanterns of the town's own people, the stranger's eyes: 55-homes.js)
}
function hVilBubble(c, x, y) {
  c.fillStyle = '#120d1f'; c.fillRect(x - 5, y - 1, 11, 7); c.fillRect(x - 6, y, 13, 5); c.fillStyle = '#f4efe6'; c.fillRect(x - 4, y, 9, 5); c.fillRect(x - 5, y + 1, 11, 3);
  c.fillStyle = '#120d1f'; c.fillRect(x - 1, y + 6, 2, 1); c.fillRect(x - 1, y + 7, 1, 1); c.fillStyle = '#f4efe6'; c.fillRect(x - 1, y + 5, 2, 1);
  c.fillStyle = '#6f6878'; for (let i = 0; i < 3; i++) if (((TOWN.t >> 4) % 4) > i) c.fillRect(x - 3 + i * 3, y + 2, 1, 1);
}

// ---------------- what the warden can do here ----------------
function hVilNear(put) {
  const S = HS; if (!S.fire) return;
  for (const p of hVilProps()) {
    if (p.board) put(p.x, p.y + 3, 22, { label: 'read the notice board', ref: 'vboard', h: 24, act: () => { hRealmOpen(0); } });
    if (p.bell && !hRaidOn() && !hRaidBellDue()) put(p.x - 15, p.y + 1, 20, { label: HDEF.on ? 'ring the all clear' : 'ring the bell', ref: 'vbell', hold: 40, h: 30, act: () => { hBellHand(); } });   // (the bell by hand: 43-defence.js)
    if (p.stall !== undefined && hVilStallOpen(p)) { const L = HVTALK.stall[p.g & 3]; put(p.x, p.y + 4, 22, { label: 'look over the stall', ref: 'vstall' + p.stall, h: 30, act: () => { say('Stallkeeper: ' + L[floor(worldDays() * 3 + p.stall) % L.length], 'wick'); sfx('ui'); hRealmOpen(3); } }); }
  }
  for (const e of HVIL.ppl) {
    if (e.gone) continue; const who = e.k === 'kid' ? e.n : e.k === 'lamp' ? 'the lamplighter' : e.k === 'watch' ? 'the watch' : e.k === 'cart' ? 'the carter' : e.k === 'inn' ? 'the innkeeper' : null; if (!who) continue;
    const L = HVTALK[e.k]; put(e.x, e.y, 13, { label: 'talk to ' + who, ref: e, h: e.k === 'kid' ? 20 : 26, act: () => { say((e.k === 'kid' ? e.n : cap1(who.replace('the ', ''))) + ': ' + L[(e.seed + floor(worldDays() * 3)) % L.length], 'wick'); sfx('ui'); } }, 7);
  }
}

// ---------------- the town turns out ----------------
// a festival, when the fire is raised: bunting, sparks off the hearth, and everyone with nothing to do dancing round it
// (and every home is the happier for it for days: 55-homes.js)
function hVilFest() { if (HS && HS.fire >= 2) { HVIL.fest = 2700; if (HS.life) HS.life.fest = hTownDay(); } }
// something is finished: whoever is about and idle turns to look, and cheers
function hVilCheer(x) {
  for (const f of HS.folk) if (!f.out && !f.in && !f.job && f.st === 'idle' && abs(f.x - x) < 180) { f.cheer = 60; f.face = x >= f.x ? 1 : -1; }
  for (const e of HVIL.ppl) if (e.k === 'kid' && abs(e.x - x) < 220) { e.cheer = 60; e.face = x >= e.x ? 1 : -1; }
}
// goods in off the realm's roads: a carter pushes them up the street to the store (sd: by which road)
function hVilCart(good, sd = Math.random() < .5 ? -1 : 1) {
  if (!HS.fire || hVilCount('cart') >= 2) return; const x = hGateX(sd) + sd * 102;
  const gd = { food: 1, wood: 4, planks: 4, stone: 5, blocks: 5, iron: 2, steel: 2, ore: 2, ember: 3, crystal: 2, relics: 2 }[good] || 1;
  const e = hVilNew('cart', x, HPLAN.walk + 2, { hx: x, hy: HPLAN.walk + 2, side: sd, st: 'in', gd, load: 1, sk: 23 + ((Math.random() * 3) | 0) }); e.lane = HPLAN.walk + 2; e.face = -sd;
}
function hVilReset() { Object.assign(HVIL, { gk: '', lk: '', pk: '', lit: {}, ppl: [], fest: 0, first: 1, it: null }); }

// ---------------- the pictures ----------------
Object.assign(HDRAW, {
  // a bench that faces the street
  bench(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood; K.begin(18, 10); const by = 9;
    rc(2, by - 8, 14, 2, Wd[3]); rc(2, by - 8, 14, 1, Wd[4]); rc(3, by - 6, 1, 3, Wd[1]); rc(14, by - 6, 1, 3, Wd[1]);
    rc(1, by - 4, 16, 2, Wd[4]); rc(1, by - 4, 16, 1, Wd[5]); rc(1, by - 2, 16, 1, Wd[1]); rc(2, by - 1, 1, 2, Wd[1]); rc(15, by - 1, 1, 2, Wd[1]); px(8, by - 7, Wd[2]); o.door = 9;
  },
  // a cookfire: a ring of stones, a tripod over it and a pot hanging from the tripod
  cookfire(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, I = HPAL.iron; K.begin(22, 19); const by = 18, cx = 10;
    rc(cx - 3, by - 2, 7, 2, lv ? '#24140c' : HPAL.ash[2]); px(cx - 2, by - 2, Wd[3]); px(cx + 2, by - 2, Wd[4]); if (!lv) px(cx, by - 2, HPAL.ash[4]);
    K.line(cx - 6, by, cx, by - 15, Wd[3]); K.line(cx + 6, by, cx, by - 15, Wd[2]); K.line(cx + 1, by - 1, cx, by - 15, Wd[1]); px(cx, by - 16, Wd[4]);
    rc(cx, by - 14, 1, 4, I[3]); rc(cx - 3, by - 10, 7, 4, I[1]); rc(cx - 3, by - 10, 7, 1, I[3]); rc(cx - 2, by - 6, 5, 1, I[0]); px(cx - 2, by - 9, I[4]);
    for (const [x, y] of [[cx - 8, by - 1], [cx - 5, by], [cx - 1, by], [cx + 3, by], [cx + 6, by - 1], [cx - 7, by - 3], [cx + 5, by - 3]]) { rc(x, y - 1, 3, 2, S[3]); px(x, y - 1, S[5]); px(x + 2, y, S[1]); }
    K.logs(15, by - 3, 6, 4);
    if (lv) { o.fire.push([cx, by - 2, 2]); o.glow.push([cx, by - 3, 10, 'coal']); }
    o.door = cx;
  },
  // a market stall: lv is the goods it sells (by twos) and whether it is open (the odd ones)
  stall(K, lv, o) {
    const { rc, px, ri } = K, Wd = HPAL.wood, g = (lv >> 1) & 3, open = lv & 1, cs = [['#8c3c27', '#e0d4b8'], ['#35435c', '#e0d4b8'], ['#34682f', '#dcc47c'], ['#6b2b1d', '#dcc47c']][g];
    K.begin(36, 32); const by = 31;
    K.post(3, by, 25, Wd, 2); K.post(31, by, 25, Wd, 2);
    if (open) K.awning(0, by - 28, 36, 7, cs[0], cs[1]);
    else { rc(1, by - 27, 34, 4, cs[0]); for (let i = 2; i < 34; i += 5) rc(i, by - 27, 2, 4, cs[1]); rc(1, by - 24, 34, 1, 'rgba(10,7,20,.35)'); for (const x of [6, 18, 29]) rc(x, by - 23, 1, 2, HPAL.cloth[1]); }
    rc(4, by - 12, 28, 3, Wd[3]); rc(4, by - 12, 28, 1, Wd[5]); K.plank(5, by - 9, 26, 9, Wd);
    if (!open) { rc(4, by - 14, 28, 5, HPAL.cloth[2]); rc(4, by - 14, 28, 1, HPAL.cloth[4]); for (let x = 6; x < 31; x += 6) rc(x, by - 13, 1, 4, HPAL.cloth[1]); rc(4, by - 10, 28, 1, HPAL.cloth[1]); o.door = 18; return; }
    if (g === 0) { for (let i = 0; i < 9; i++) { const c = ['#d9534f', '#e8a23c', '#74b04e', '#c9aa5c', '#96523f'][ri(0, 4)]; rc(5 + i * 3, by - 14, 2, 2, c); px(5 + i * 3, by - 14, 'rgba(255,255,255,.35)'); } rc(8, by - 21, 1, 6, HPAL.cloth[2]); rc(7, by - 16, 3, 2, '#aa5133'); K.sack(28, by - 12, HPAL.hay); }
    else if (g === 1) { for (let i = 0; i < 6; i++) { const c = ['#8c3c27', '#35435c', '#c9b998', '#4f8c3c', '#ad8c42', '#6e4d33'][i]; rc(5 + i * 4, by - 15 + (i & 1), 4, 3 - (i & 1), c); rc(5 + i * 4, by - 15 + (i & 1), 4, 1, 'rgba(255,255,255,.25)'); } rc(12, by - 21, 5, 7, '#ad6a52'); rc(12, by - 21, 5, 1, '#c28468'); rc(22, by - 21, 4, 6, '#5e7190'); }
    else if (g === 2) { for (let i = 0; i < 6; i++) { const x = 5 + i * 4 + ri(0, 1), c = i % 3 === 1 ? HPAL.slate[3] : HPAL.brick[3], h = 3 + (i & 1); rc(x, by - 11 - h, 3, h, c); px(x + 1, by - 12 - h, c); px(x, by - 11 - h, 'rgba(255,255,255,.3)'); } for (const x of [9, 24]) { rc(x, by - 21, 1, 3, HPAL.cloth[2]); rc(x - 1, by - 18, 3, 3, HPAL.brick[2]); } }
    else { for (let i = 0; i < 5; i++) { rc(5 + i * 5, by - 14, 4, 2, '#c9a06a'); rc(5 + i * 5, by - 14, 4, 1, '#e3c08a'); } for (const x of [8, 14, 20, 26]) { rc(x, by - 22, 1, 2, HPAL.cloth[2]); rc(x - 1, by - 20, 3, 5, HPAL.iron[4]); px(x, by - 16, HPAL.iron[2]); } }
    K.lantern(17, by - 21); o.door = 18;
  },
  // the notice board: news of the realm pinned up under a little roof; a fresh notice, sealed in red, when there is news unread
  board(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood; K.begin(20, 26); const by = 25;
    K.post(3, by, 21, Wd, 2); K.post(15, by, 21, Wd, 2);
    rc(0, by - 24, 20, 2, Wd[2]); rc(0, by - 24, 20, 1, Wd[4]); rc(1, by - 22, 18, 1, Wd[1]);
    rc(2, by - 20, 16, 12, Wd[1]); rc(3, by - 19, 14, 10, Wd[3]);
    rc(4, by - 18, 4, 6, '#e0d4b8'); for (let y = 0; y < 4; y++) rc(5, by - 17 + y + (y >> 1), 2, 1, '#8e7d62'); rc(9, by - 17, 5, 4, '#c9b998'); px(10, by - 16, '#6e604b'); px(12, by - 15, '#6e604b'); rc(14, by - 18, 3, 7, '#eee7cf'); px(15, by - 16, '#8e7d62');
    if (lv) { rc(8, by - 13, 6, 4, '#fff6d8'); rc(9, by - 12, 3, 1, '#8e7d62'); px(13, by - 10, '#d9534f'); }
    o.door = 10;
  },
  // a signpost at the town's end: the road onward (lv 1: east), and back to the hearth
  signpost(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood; K.begin(20, 24); const by = 23, cx = 10, d = lv ? 1 : -1;
    K.post(cx - 1, by, 22, Wd, 2);
    for (const [y, l, s] of [[by - 20, 8, d], [by - 14, 7, -d]]) { const x0 = s > 0 ? cx + 1 : cx - 1 - l; rc(x0, y, l, 3, Wd[3]); rc(x0, y, l, 1, Wd[5]); rc(x0, y + 2, l, 1, Wd[1]); px(s > 0 ? x0 + l : x0 - 1, y + 1, Wd[3]); for (let k = 0; k < l - 3; k += 2) px(x0 + 1 + k + (s > 0 ? 0 : 1), y + 1, Wd[1]); }
    K.tuft(cx - 5, by); K.tuft(cx + 3, by); o.door = cx;
  },
  // a fountain on the market: a basin of dressed stone, a column, and a bowl that the water falls from
  fountain(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, G2 = '#c9a03a'; K.begin(28, 26); const by = 25, cx = 14;
    for (let y = 0; y < 10; y++) { const hw = round(13 * sqrt(1 - ((y - 4.5) / 5.2) * ((y - 4.5) / 5.2))); rc(cx - hw, by - 9 + y, hw * 2, 1, y < 3 ? S[4] : S[y < 6 ? 3 : 2]); }
    for (let y = 1; y < 5; y++) { const hw = round(10 * sqrt(1 - ((y - 2.5) / 3) * ((y - 2.5) / 3))); rc(cx - hw, by - 9 + y, hw * 2, 1, y < 2 ? '#7fb0d6' : '#4f7fa8'); }
    rc(cx - 13, by - 5, 26, 1, S[5]); for (let x = cx - 12; x < cx + 12; x += 5) rc(x, by - 4, 1, 4, S[1]);
    rc(cx - 2, by - 18, 4, 12, S[3]); rc(cx - 2, by - 18, 1, 12, S[4]); rc(cx + 1, by - 18, 1, 12, S[1]);
    rc(cx - 5, by - 20, 10, 2, S[4]); rc(cx - 4, by - 18, 8, 1, S[2]); rc(cx - 4, by - 21, 8, 1, '#7fb0d6'); px(cx, by - 23, S[5]); rc(cx - 1, by - 22, 3, 1, S[4]);
    if (lv) { rc(cx - 13, by - 5, 26, 1, G2); rc(cx - 5, by - 20, 10, 1, G2); px(cx, by - 23, '#ffd35a'); }
    o.door = cx;
  },
  // a stretch of fence along the yards: pickets (lv 0) or a low wall of stone (lv 1)
  fence(K, lv, o) {
    const { rc, px, ri } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(42, 10); const by = 9;
    if (lv) { K.stone(0, by - 4, 42, 5, S); rc(0, by - 5, 42, 2, S[4]); rc(0, by - 5, 42, 1, S[5]); for (let x = 3; x < 42; x += 7) px(x, by - 5, S[3]); }
    else { rc(0, by - 6, 42, 1, Wd[3]); rc(0, by - 3, 42, 1, Wd[2]); for (let x = 1; x < 41; x += 4) { const h = 7 + ri(0, 1); rc(x, by - h + 1, 2, h, Wd[3]); px(x, by - h + 1, Wd[5]); rc(x + 1, by - h + 2, 1, h - 2, Wd[2]); } }
    K.tuft(ri(0, 10), by); K.tuft(ri(26, 38), by); o.door = 21;
  },
  // a handcart, facing the way it is pushed: empty (lv 0), or loaded with sacks, iron, embers, logs or stone
  handcart(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood, I = HPAL.iron; K.begin(20, 14); const by = 13;
    if (lv === 1) { K.sack(4, by - 7); K.sack(9, by - 7); K.sack(6, by - 10, HPAL.hay); }
    else if (lv === 2) { rc(4, by - 10, 10, 3, I[3]); rc(4, by - 10, 10, 1, I[4]); rc(5, by - 12, 7, 2, I[2]); rc(5, by - 12, 7, 1, I[5]); }
    else if (lv === 3) { K.crate(5, by - 7, 6); px(7, by - 10, '#ff7a2a'); px(8, by - 9, '#ffd35a'); }
    else if (lv === 4) K.logs(3, by - 11, 12, 4);
    else if (lv === 5) { for (const [x, y, w] of [[4, by - 10, 5], [9, by - 10, 5], [6, by - 12, 5]]) { rc(x, y, w, 3, HPAL.stone[3]); rc(x, y, w, 1, HPAL.stone[5]); } }
    rc(2, by - 7, 13, 3, Wd[3]); rc(2, by - 7, 13, 1, Wd[5]); rc(2, by - 4, 13, 1, Wd[1]); px(2, by - 8, Wd[4]); px(14, by - 8, Wd[4]);
    K.line(0, by - 9, 3, by - 6, Wd[2]); px(0, by - 10, Wd[4]);
    for (let a = 0; a < 16; a++) { const an = a / 16 * TAU; px(round(9 + cos(an) * 3), round(by - 3 + sin(an) * 3), a < 8 ? Wd[1] : Wd[2]); } rc(9, by - 3, 1, 1, I[4]); rc(14, by - 3, 1, 3, Wd[1]);
    o.door = 9;
  }
});
// where the idle go late in the day: a seat by the fire, on a log or a bench, and then a ring before it, sat on the ground
// (standing at its two ends, to warm their hands). [x, y, act, whether it is a seat]: 56-fireside.js
function hVilSpots() {
  const mid = hMid(), P = [];
  if (HS.fire >= 1) for (const sg of [-1, 1]) for (const d of [-4, 4]) P.push(HS.fire >= 2 ? [mid + sg * 52 + d, 152, 'sit', 1] : [mid + sg * 50 + d, 155, 'sit', 1]);
  for (const k of [8, 1, 0, 6, 3, 5, 2, 7, 4]) { const a = PI * (.12 + .76 * k / 8); P.push([round(mid + cos(a) * 40), round(167 + sin(a) * 9), k % 8 ? 'rest' : 'warm', 0]); }   // (the ends first, the middle last: nobody stands between you and the fire)
  return P;
}
