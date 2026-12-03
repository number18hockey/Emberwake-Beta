// ============================================================
//  THE HEARTH: who comes against it, and what stands in their way.
//  You are not the only warden on the old road. One holds a fire out to the west and one to the east (HS.rivals: a name,
//  a hold, a temper, a strength that grows). In this build they are played by the game, not by other people.
//  Every few minutes one of them sends something down the road, and it is not the same thing twice:
//    probe     a handful, to see what you have: they leave when it costs
//    assault   shields, spears and bows behind a captain: break the captain and the rest lose heart
//    pincer    both roads, the second a little after the first
//    thieves   fast and quiet: into the store, out with what they can carry (cut them down and it is dropped)
//    fire      fire-raisers behind a screen: a building alight loses a level if nobody puts it out
//  A horn sounds first (a watchtower sees further: more warning, and it tells you what is coming).
//  A gate at the lamp stops them where they must break it; a watchtower shoots; your squads do the rest.
//  If you are away when they arrive, the garrison you left stands or falls by its own strength.
//  A warden whose raids you have broken can be answered: march to their camp, break it, put out their fire and
//  light your own. The camp is yours then (carts come in from it each morning), and someone new settles further out.
// ============================================================
const HRN = ['Varga', 'Odran', 'Sek', 'Morwen', 'Hask', 'Ilse', 'Brand', 'Ketil', 'Runa', 'Thorne', 'Aske', 'Dagny'], HRH = ['Cinderfall', 'Greywater', 'the Black Mile', 'Ashford', 'Coldharbour', 'the Narrows', 'Hollow Cross', 'Saltmarsh', 'Kettle Rock', 'Dunmere'];
const HRT = { bold: { flee: .3, d: 'comes straight on, and does not run early' }, wary: { flee: .62, d: 'tests you first, and leaves when it costs' }, sly: { flee: .45, d: 'shows you one hand and strikes with the other' }, cruel: { flee: .22, d: 'comes with fire, for the houses' } };
const HRCOL = [['#b0442c', '#5c2c24'], ['#8a6aa0', '#3c2f4a'], ['#4f8a9a', '#2a4650'], ['#b89a4a', '#5e5230']];
const HRK = {
  shield: { wid: ['copper_shortsword', 'bronze_sword', 'iron_sword', 'steel_sword'], off: 'shield', hp: 80, dm: .5, look: 0 },
  brute: { wid: ['wood_club', 'bronze_mace', 'iron_battleaxe', 'steel_greataxe'], hp: 72, dm: .46, look: 1 },
  spear: { wid: ['flint_spear', 'bronze_spear', 'iron_spear', 'steel_spear'], hp: 62, dm: .5, look: 0 },
  archer: { wid: ['wood_shortbow', 'wood_longbow', 'bone_recurve', 'glass_longbow'], hp: 44, dm: .55, look: 2 },
  torch: { wid: ['flint_daggers', 'iron_daggers', 'iron_daggers', 'steel_daggers'], hp: 48, dm: .45, look: 2, torch: 1 },
  thief: { wid: ['flint_daggers', 'iron_daggers', 'iron_daggers', 'steel_daggers'], hp: 42, dm: .42, look: 2, thief: 1 },
  captain: { wid: ['bronze_battleaxe', 'iron_battleaxe', 'steel_greatsword', 'steel_halberd'], hp: 190, dm: .66, look: 3, cap: 1 }
};
const HRAID_N = { probe: 'A PROBE', assault: 'AN ASSAULT', pincer: 'BOTH ROADS AT ONCE', thieves: 'THIEVES', fire: 'FIRE-RAISERS' };
const HGATE = [null, { n: 'PALISADE GATE', c: [40], hp: 480 }, { n: 'STONE GATE', c: [30, 120, 15], hp: 1400 }];
const hSideW = s => s < 0 ? 'west' : 'east';

// ---------------- kept with the town ----------------
function hRaidBlank() { return { rivals: [], raid: null, nextRaid: 0, gate: { w: { lv: 0, hp: 0 }, e: { lv: 0, hp: 0 } }, raids: 0, won: 0, dayN: 0 }; }
function hRivalNew(side, far, str) {
  const used = HS ? HS.rivals.map(r => r.n) : [], R = mulberry32((SEED ^ (side * 7919 + far * 1310 + used.length * 977 + 55)) | 0);
  let n = HRN[(R() * HRN.length) | 0], k = 0; while (used.includes(n) && k++ < 30) n = HRN[(R() * HRN.length) | 0];
  return { n, hold: HRH[(R() * HRH.length) | 0], side, trait: Object.keys(HRT)[(R() * 4) | 0], str, col: (used.length + ((R() * 2) | 0)) % HRCOL.length, beat: 0, far, out: 0, cd: 0, up: 0, open: 0, men: null };
}
function hRaidLoad(S, d) {
  if (!S || !d) return;
  if (Array.isArray(d.rivals)) for (const q of d.rivals.slice(0, 12)) { if (!q || typeof q.n !== 'string' || !HRT[q.trait]) continue; S.rivals.push({ n: q.n.slice(0, 12), hold: String(q.hold || 'the road').slice(0, 20), side: q.side < 0 ? -1 : 1, trait: q.trait, str: clamp(num(q.str, 1), 1, 12), col: clamp(q.col | 0, 0, HRCOL.length - 1), beat: max(0, q.beat | 0), far: clamp(q.far | 0, 0, 6), out: q.out ? 1 : 0, cd: max(0, q.cd | 0), up: 0, open: 0, men: null }); }
  for (const s of ['w', 'e']) { const g = d.gate && d.gate[s]; if (g) S.gate[s] = { lv: clamp(g.lv | 0, 0, 2), hp: max(0, num(g.hp, 0)) }; }
  S.raids = max(0, d.raids | 0); S.won = max(0, d.won | 0); S.dayN = max(0, d.dayN | 0);
  S.nextRaid = max(0, d.nextRaid | 0); if (d.raidOn) S.nextRaid = 900;   // (left in the middle of one: they come again soon)
  for (const k in S.lots) { const q = d.lots && d.lots[k]; if (q && q.fire) S.lots[k].fire = 1; }
}
function hRaidSave() { const S = HS; return { rivals: S.rivals.map(r => ({ n: r.n, hold: r.hold, side: r.side, trait: r.trait, str: r1(r.str), col: r.col, beat: r.beat, far: r.far, out: r.out, cd: r.cd | 0 })), gate: { w: { lv: S.gate.w.lv, hp: round(S.gate.w.hp) }, e: { lv: S.gate.e.lv, hp: round(S.gate.e.hp) } }, raids: S.raids, won: S.won, dayN: S.dayN, nextRaid: S.nextRaid | 0, raidOn: S.raid ? 1 : 0 }; }

// ---------------- gates ----------------
const hGateOf = side => HS.gate[side < 0 ? 'w' : 'e'], hGateX = side => hMid() + side * (hTownHalf() + 8);
function hGateWhy(side) { const g = hGateOf(side), N = HGATE[g.lv + 1]; if (!N) return 'as strong as it gets'; if (HS.fire < 2) return 'needs a CAMPFIRE'; if (HS.raid && HS.raid.st === 'on') return 'not while they are at it'; const lack = hLack(N.c); return lack ? 'not enough ' + lack : ''; }
function hGateRaise(side) { if (hGateWhy(side)) { sfx('deny'); return false; } const g = hGateOf(side); g.lv++; hPay(HGATE[g.lv].c); g.hp = HGATE[g.lv].hp; hSay('The ' + hSideW(side) + ' gate stands: a ' + HGATE[g.lv].n.toLowerCase() + '.', '#ffd35a'); sfx('craft', 0); hDirty(); return true; }
function hGateHurt(side, d) {
  const g = hGateOf(side); if (!g.lv || g.hp <= 0) return; g.hp -= d; g.flash = 5; const near = !hearthOver() && abs(hGateX(side) - G.p.x) < 420; if (near || (hearthOver() && Math.random() < .4)) sfx('thud', 8);
  if (near) dust(hGateX(side), hGround() - 14, 3, '#8a6644');
  if (g.hp <= 0) { g.hp = 0; hRaidNote('gate', hSideW(side)); hSay('The ' + hSideW(side) + ' gate is down!', '#ff6b6b'); sfx('brk', 0); addShake(3); if (near) burst(hGateX(side), hGround() - 20, 34, ['#8a6644', '#553a27', '#3d2a1e'], 3, 50, { g: .08 }); G.dirty = true; }
}
// by day, with nobody at it, a gate is mended out of the wood store
function hGateTick() { const S = HS; if (G.time % 12 || (S.raid && S.raid.st === 'on') || G.dn < .3) return; for (const s of ['w', 'e']) { const g = S.gate[s]; if (!g.lv || g.hp >= HGATE[g.lv].hp) continue; if (g.hp % 20 < 1) { if (S.stock.wood < 1) continue; S.stock.wood--; } g.hp = min(HGATE[g.lv].hp, g.hp + 1); } }
function hGateDraw(c, side, by, plan) {
  const g = hGateOf(side); if (!g.lv) return; const x = round(hGateX(side)), down = g.hp <= 0;
  if (plan) {   // on the plan it runs across the road: a row of stakes (or stone piers), with the way through in the middle
    const y0 = HPLAN.r0 - 8, y1 = HPLAN.r1 + 9, stone = g.lv >= 2, A = stone ? HPAL.stone : HPAL.wood, open = hGateOpen(side), W = HPAL.wood;
    for (let y = y0; y <= y1; y += 4) {
      const door = y > HPLAN.walk - 11 && y < HPLAN.walk + 8, hg = down ? ((y * 7) % 5 < 2 ? 0 : 3) : door ? 8 : stone ? 12 : 11 + ((y >> 2) & 1);
      if (!hg || (door && (down || open))) continue;
      c.fillStyle = INK; c.fillRect(x - 3, y - hg - 1, stone && !door ? 7 : 6, hg + 2);
      if (door) { c.fillStyle = g.flash > 0 ? '#c9a06a' : W[2]; c.fillRect(x - 2, y - hg, 4, hg); c.fillStyle = W[4]; c.fillRect(x - 2, y - hg, 1, hg); c.fillStyle = HPAL.iron[2]; c.fillRect(x - 2, y - hg + 2, 4, 1); c.fillRect(x - 2, y - 3, 4, 1); }
      else if (stone) { c.fillStyle = A[2]; c.fillRect(x - 2, y - hg, 5, hg); c.fillStyle = A[4]; c.fillRect(x - 2, y - hg, 5, 2); c.fillStyle = A[1]; c.fillRect(x - 2, y - hg + 6, 5, 1); c.fillRect(x, y - hg + 2, 1, 4); }
      else { c.fillStyle = A[2]; c.fillRect(x - 2, y - hg, 4, hg); c.fillStyle = A[4]; c.fillRect(x - 2, y - hg, 1, hg); c.fillStyle = A[5]; c.fillRect(x - 1, y - hg - 1, 2, 1); }
    }
    if (g.flash > 0) g.flash--;
    if (!down && g.hp < HGATE[g.lv].hp) { c.fillStyle = INK; c.fillRect(x - 11, y0 - 19, 22, 3); c.fillStyle = '#ffd35a'; c.fillRect(x - 10, y0 - 18, max(1, round(20 * g.hp / HGATE[g.lv].hp)), 1); }
    return;
  }
  const s = hearthSprite('gate', g.lv, 0); if (down) c.globalAlpha = .45; c.drawImage(s.cv, x - s.ax, by - s.h); c.globalAlpha = 1;
  if (!down && !hGateOpen(side) && s.gate) { const q = s.gate, gx = x - s.ax + q[0], gy = by - s.h + q[1]; c.fillStyle = g.flash > 0 ? '#c9a06a' : HPAL.wood[2]; c.fillRect(gx, gy, q[2], q[3]); c.fillStyle = HPAL.wood[4]; for (let i = 0; i < q[2]; i += 4) c.fillRect(gx + i, gy, 1, q[3]); c.fillStyle = HPAL.iron[2]; c.fillRect(gx, gy + 8, q[2], 2); c.fillRect(gx, gy + q[3] - 10, q[2], 2); c.fillStyle = INK; c.fillRect(gx + (q[2] >> 1), gy, 1, q[3]); }
  if (g.flash > 0) g.flash--;
  if (!down && g.hp < HGATE[g.lv].hp) { c.fillStyle = '#120d1f'; c.fillRect(x - 11, by - s.h - 5, 22, 3); c.fillStyle = '#ffd35a'; c.fillRect(x - 10, by - s.h - 4, max(1, round(20 * g.hp / HGATE[g.lv].hp)), 1); }
}
// true where a standing gate lies between a point on the road and the fire
function hGateBars(x) { const side = x < hMid() ? -1 : 1, g = hGateOf(side); return g.lv > 0 && g.hp > 0 && (x - hGateX(side)) * side > 0; }
// the doors stand open by day in peace, and for any friend who comes up to them
function hGateOpen(side) { const R = HS.raid, x = hGateX(side); if (!(R && R.st !== 'end') && G.dn > .3) return true; if (G.p && !G.p.dead && abs(G.p.x + 3 - x) < 30) return true; const on = R && R.st === 'on'; for (const a of HS.army) if (a.f && !a.f.dead && abs(a.f.x + 3 - x) < 26 && !(on && (HS.sq[a.sq].o === 'post' || HS.sq[a.sq].o === 'hold'))) return true; return false; }   // (in a raid, those posted behind it keep it shut)

// ---------------- the watch on the towers ----------------
function hWatchSync() {
  const S = HS, p = G.p;
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.k !== 'tower') continue; let f = L.wf; if (f && (f.gone || !G.fighters.includes(f))) f = L.wf = null;
    if (L.lv < 1 || DIM) { if (f) { f.gone = true; L.wf = null; } continue; }
    const d = hDef(L), x = hLotPx(hKeyI(key)) - 3, y = hGround() - d.up - 20;
    if (!f) { if (!chunkReadyAt(floor(x / T)) || abs(x - p.x) > 1000) continue; f = L.wf = newFighter(x, y, { name: 'WATCH', team: 'p', skin: 34, noHit: true, watch: d.up, hQuiet: 2, wcd: 60, onGround: true }); G.fighters.push(f); }
    if (abs(x - p.x) > 1300) { f.gone = true; L.wf = null; continue; }
    f.x = f.px = x; f.y = f.py = y; f.watch = d.up; f.hurtT = f.flash = f.inv = 0; f.wid = HCLS.bow.wid[min(3, hForgeLv())]; if (--f.wcd > 0) continue; f.wcd = 10;
    let best = null, bd = d.range; for (const e of foesOf(f)) { if (e.dead || e.noHit || e.type === 'dummy' || !(e.hp > 0)) continue; const dd = abs(e.x + e.w / 2 - (x + 3)); if (dd < bd && abs(e.y - hGround()) < 90) { bd = dd; best = e; } }
    if (!best) continue;
    const sx = x + 3, sy = y + 6, ex = best.x + best.w / 2 + (best.vx || 0) * 12, ey = best.y + best.h * .4, dist = max(1, hypot(ex - sx, ey - sy)), sp = 5.4;
    f.face = ex < sx ? -1 : 1; f.wcd = 84 - L.lv * 10; spawnProj({ type: 'arrow', x: sx + f.face * 4, y: sy, vx: (ex - sx) / dist * sp, vy: (ey - sy) / dist * sp - dist * .0035, g: .03, dmg: d.dmg, owner: f, life: 90, r: 3, kb: [1.6, -.8] }); if (!hearthOver() && abs(x - p.x) < 400) sfx('bolt', 30);
  }
}

// ---------------- a building alight ----------------
function hSetFire(key) { const L = HS.lots[key]; if (!L || L.fire || L.lv < 1) return; L.fire = 1; L.out = 0; L.bucket = 0; hSay('The ' + hDef(L).n.toLowerCase() + ' is burning!', '#ff6b6b'); sfx('fire', 0); G.dirty = true; }
function hPutOut(key, by) { const L = HS.lots[key]; if (!L || !L.fire) return; L.fire = 0; L.out = 0; L.bucket = 0; hSay((by || 'The fire at the ' + hDef(L).n.toLowerCase()) + (by ? ' beat out the fire at the ' + hDef(L).n.toLowerCase() + '.' : ' is out.'), '#7ddc6f'); sfx('heal', 0); G.dirty = true; }
function hFireTick() {
  const S = HS, raid = S.raid && S.raid.st === 'on', well = hKindOn('well'), p = G.p;
  for (const key in S.lots) {
    const L = S.lots[key]; if (!L.fire) continue; const mx = hLotPx(hKeyI(key));
    if (!hearthOver() && abs(mx - p.x) < 400 && G.time % 3 === 0) P(mx + frand(-20, 20), hGround() - frand(8, 30), frand(-.3, .3), frand(-1.4, -.5), 26, fpick(SPARK), { glow: 1, g: -.01 });
    // (in a raid everyone is indoors, and it burns until someone is sent: you, with F, or a bucket line ordered from above)
    if (raid && !L.bucket) L.fire++; else if ((L.out = (L.out | 0) + (well ? 2 : 1)) > 420) { hPutOut(key); continue; }
    if (L.fire > 1700) {   // nobody came: it loses a level, and at the last it is a ruin again
      L.fire = 0; L.out = 0; L.bucket = 0; const nm = hDef(L).n.toLowerCase(); L.lv--; if (L.wf) { L.wf.gone = true; L.wf = null; }
      hRaidNote('burned', nm); if (L.lv < 1) { delete S.lots[key]; S.queue = S.queue.filter(k => k !== key); S.ruins[key] = 1 + (L.seed % 90); for (const f of S.folk) if (f.job === key) hFolkFree(f); if (TOWN.sel === key) TOWN.sel = null; hSay('The ' + nm + ' has burned to the ground.', '#ff6b6b'); }
      else hSay('The ' + nm + ' is gutted: what is left is a ' + hDef(L).n.toLowerCase() + '.', '#ff6b6b');
      sfx('brk', 0); hAssign(); hDirty();
    }
  }
}
function hBurnDraw(c, s, x, y) { const k = .8 + .2 * sin(G.time * .3); for (let j = 0; j < 3; j++) hFlame(c, x + round(s.w * (.22 + .28 * j)), y + round(s.h * (j === 1 ? .28 : .5)), 5 + (j & 1), k); }

// ---------------- the raid ----------------
// what happened in it, kept for the telling afterwards (who went down, who was carried out, who died, who earned a rank, what burned)
function hRaidNote(kind, what) { const R = HS && HS.raid; if (R && R.log && R.log[kind] && !R.log[kind].includes(what)) R.log[kind].push(what); }
// (wantK, wantSide: a kind and a road asked for by name; the tests use them)
function hRaidPlan(wantK, wantSide) {
  const S = HS, live = S.rivals.filter(r => !r.out && r.cd <= 0 && (!wantSide || r.side === wantSide)); if (!live.length) return null;
  const rv = live[(Math.random() * live.length) | 0], night = G.dn < .3, tr = rv.trait, r = Math.random(), side = rv.side, W = [];
  let k = S.raids < 1 ? 'probe' : tr === 'wary' ? (r < .5 ? 'probe' : r < .8 ? 'assault' : 'thieves') : tr === 'sly' ? (r < .4 ? 'pincer' : r < .7 ? 'thieves' : 'assault') : tr === 'cruel' ? (r < .55 ? 'fire' : r < .85 ? 'assault' : 'pincer') : (r < .6 ? 'assault' : r < .8 ? 'pincer' : 'probe');
  if (k === 'thieves' && !night && Math.random() < .6) k = 'probe'; if (HRAID_N[wantK]) k = wantK; if (k === 'fire' && !Object.keys(S.lots).some(q => S.lots[q].lv > 0 && hKeyRow(q) === 'n')) k = 'assault';
  const size = clamp(round(2 + rv.str * .7 + S.fire * .4 + min(12, S.army.length) * .45 + S.won * .2), 3, 16), add = (cls, sd, t) => W.push([cls, sd, t]);
  if (k === 'probe') { const n = max(3, round(size * .5)); for (let i = 0; i < n; i++) add(i % 3 === 2 ? 'archer' : i % 2 ? 'spear' : 'brute', side, i * 20); }
  else if (k === 'thieves') { const n = clamp(round(size * .5), 2, 5); for (let i = 0; i < n; i++) add('thief', i % 2 && S.raids > 2 ? -side : side, 30 + i * 50); add('brute', side, 0); }
  else if (k === 'fire') { const n = clamp(round(size * .35), 2, 4); for (let i = 0; i < size - n; i++) add(i % 4 === 3 ? 'archer' : i % 2 ? 'shield' : 'brute', side, i * 16); for (let i = 0; i < n; i++) add('torch', side, 140 + i * 40); }
  else {
    const two = k === 'pincer', n1 = two ? ceil(size * .55) : size;
    for (let i = 0; i < n1; i++) add(i === 0 && size >= 5 ? 'captain' : i % 4 === 3 ? 'archer' : i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'brute' : 'shield', side, i * 16);
    if (two) for (let i = 0; i < size - n1 + 1; i++) add(i % 3 === 2 ? 'archer' : i % 2 ? 'brute' : 'shield', -side, 520 + i * 16);
  }
  W.sort((a, b) => a[2] - b[2]);
  return { k, ri: S.rivals.indexOf(rv), side, tier: clamp(floor((rv.str - 1) / 3), 0, 3), wave: W, t: 0, st: 'warn', warn: hKindOn('tower') ? 2700 : 1500, n0: W.length, dead: 0, fled: 0, mor: 1, hold: 0, atFire: -99, took: {}, rid: 0, cap: null, routed: 0, sacked: 0, kills: 0, night: night ? 1 : 0, log: { down: [], saved: [], fell: [], prom: [], burned: [], gate: [] } };
}
function hRaidHorn(R) {
  const S = HS, rv = S.rivals[R.ri], tower = !!hKindOn('tower'), both = R.wave.some(w => w[1] !== R.side);
  sfx('horn', 0); sfx('howl', 0); addShake(1);
  G.banner = { text: tower ? HRAID_N[R.k] : 'A HORN ON THE ROAD', sub: tower ? rv.n + ' of ' + rv.hold + ', ' + R.n0 + ' strong, from the ' + (both ? 'west and the east' : hSideW(R.side)) : 'something is coming from the ' + hSideW(R.side) + '. no watchtower: no knowing what', t: 0 };
  hSay(tower ? 'The watch calls it: ' + rv.n + ' of ' + rv.hold + ' is on the ' + hSideW(R.side) + ' road, ' + R.n0 + ' strong.' : 'A horn. Something is coming down the ' + hSideW(R.side) + ' road.', '#ff9a8a');
  if (!S.told.raid) { S.told.raid = 1; say('They have seen your light. Soldiers at their posts will meet them; hold Z in the street to order a squad, or choose one from above.'); }
}
function hRaiderSpawn(R, cls, side, camp) {
  const K = HRK[cls], rv = camp || HS.rivals[R.ri], half = hTownHalf(); let x = camp ? hCampTx(camp) * T + 4 + (((R.rid * 53) % 150) - 75) : hMid() + side * (half + 300 + ((R.rid * 37) % 60));
  while (!camp && !chunkReadyAt(floor(x / T)) && abs(x - hMid()) > half + 60) x -= side * 40;
  const tx = clamp(floor(x / T), 2, WW - 3), wid = K.wid[R.tier], hp = round(K.hp * (1 + .06 * rv.str));
  const f = newFighter(x, (groundAt(tx) - 3) * T, { name: K.cap ? rv.n.toUpperCase() : cls === 'thief' ? 'THIEF' : cls === 'torch' ? 'FIRE-RAISER' : 'RAIDER', skin: HRSK + rv.col * 4 + K.look, team: 'r', lamp: !camp && R.night && R.rid % 3 === 0 ? 1 : 0, wid: IT[wid] ? wid : 'copper_shortsword', hp, maxhp: hp, ai: newBrain(K.cap ? .72 : min(.68, .32 + .05 * rv.str)), dmgMul: K.dm * (1 + .04 * rv.str), offhand: K.off || null, arms: [], raider: R, rk: K, rcls: cls, rside: side, rid: ++R.rid, torch: K.torch ? 1 : 0, hThink: camp ? hCampThink : hRaiderThink, spawnT: 20, hQuiet: K.cap ? 0 : 1 });
  while (boxHits(f.x, f.y, f.w, f.h)) f.y -= T; f.py = f.y; f.face = -side; f.ai.atkCd = 40; G.fighters.push(f); if (K.cap) R.cap = f; return f;
}
// what a raider wants: a fight if one is near, the gate if it stands, and then what they came for
function hRaiderThink(f) {
  const B = f.ai, I = B.I, R = f.raider, S = HS; if (f.dead || !S) return aiThink(f);
  const cx = f.x + 3, side = f.rside, K = f.rk, mid = hMid(); if (S.raid !== R) f.flee = 1;
  if (f.flee) { B.tgt = null; B.retarget = 40; f.inside = 1; hWalk(f, I, mid + side * (hTownHalf() + 900)); if (abs(cx - mid) > hTownHalf() + 320 || !chunkReadyAt(floor((cx + side * 30) / T))) { f.gone = true; R.fled++; } return I; }
  const g = hGateOf(side), gx = hGateX(side); if (!(g.lv > 0 && g.hp > 0) && (cx - gx) * side < -4) f.inside = 1; const shut = g.lv > 0 && g.hp > 0 && !f.inside;
  const reach = K.thief ? 22 : K.torch ? 30 : f.rcls === 'archer' ? 250 : 130; let foe = null, fd = reach;
  // (with the gate shut, only bows trouble those behind it: the rest fight what is out here with them, or in the gateway)
  for (const o of foesOf(f)) { if (o.dead || o.noHit || o.hollow) continue; const ox = o.x + 3, d = abs(ox - cx); if (shut && f.rcls !== 'archer' && (ox - gx) * side < -6 && d > 26) continue; if (d < fd && abs(o.y - f.y) < 90) { fd = d; foe = o; } }
  if (foe && !f.loot) { B.tgt = foe; B.retarget = 40; B.home = null; return aiThink(f); }
  B.tgt = null; B.retarget = 40;
  if (shut) {
    if (!hWalk(f, I, gx + side * (f.rcls === 'archer' ? 70 + (f.rid % 4) * 12 : 13), -side)) return I;
    I.md = 0; I.wx = gx; I.wy = f.y + 8; R.gateT = G.time; if (f.rcls === 'archer') return I;
    if (f.state === 'normal' && (G.time + f.rid * 11) % 38 === 0) { if (K.cap || f.rcls === 'brute') I.rp = true; else I.lp = true; }
    if (f.atk && f.atk.phase === 1 && f.gHit !== f.atk) {   // (a sword does little to a gate: it is the axes and clubs that break one, and fire that eats a palisade, and next to nothing does for stone)
      const heavy = f.rcls === 'brute' || K.cap; f.gHit = f.atk; hGateHurt(side, ((IT[f.wid] && IT[f.wid].dmg) || 8) * (heavy ? .6 : K.torch ? (hGateOf(side).lv > 1 ? .15 : 1.5) : .2));
      if (heavy && !S.told.gate) { S.told.gate = 1; say('Swords do little to a gate. It is their brutes and their captain who break one: mark them (hold Z, STRIKE THAT ONE) and it stands longer.'); }
    }
    return I;
  }
  if (K.thief) {
    const d = hStoreDoor(cx); if (hWalk(f, I, d[0], 0)) { let res = 'wood', n = 0; for (const r of ['wood', 'stone', 'food', 'iron']) if (S.stock[r] > n) { n = S.stock[r]; res = r; } const take = min(14, floor(n)); if (take > 0) { S.stock[res] -= take; f.loot = [res, take]; R.took[res] = (R.took[res] | 0) + take; hSay('A thief is into the store: ' + take + ' ' + res + ' gone.', '#ff9a8a'); G.dirty = true; } f.flee = 1; }
    return I;
  }
  if (K.torch) {
    let key = f.burnK; if (!key || !S.lots[key] || S.lots[key].fire || S.lots[key].lv < 1) { key = null; let bd = 1e9; for (const k2 in S.lots) { const L = S.lots[k2]; if (L.lv < 1 || L.fire || hKeyRow(k2) !== 'n') continue; const d = abs(hLotPx(hKeyI(k2)) - cx); if (d < bd) { bd = d; key = k2; } } f.burnK = key; f.burnT = 0; }
    if (!key) { f.flee = 1; return I; }
    if (hWalk(f, I, hLotPx(hKeyI(key)) + side * 6, -side) && ++f.burnT > 110) { hSetFire(key); f.burnK = null; f.burned = (f.burned | 0) + 1; if (f.burned >= 2) f.flee = 1; }
    return I;
  }
  if (hWalk(f, I, mid + side * (10 + (f.rid % 5) * 7), -side)) R.atFire = G.time;
  return I;
}
function hRaiderDrops(f) { const x = f.x + 3, y = f.y + 8, r = Math.random(); spawnDrop(r < .5 ? 'iron_ore' : 'cinder', randi(1, 2), x, y); if (r > .82) spawnDrop('salve', 1, x, y); if (f.rk.cap) { spawnDrop('shard', randi(2, 3), x, y); spawnDrop('iron_bar', randi(1, 2), x, y); } }
// the hearth taken and held: the fire is put out and a third of everything goes down the road with them
function hSack(R) {
  const S = HS, rv = S.rivals[R.ri]; R.sacked = 1; for (const r of HRES) S.stock[r] = floor(S.stock[r] * .66); S.fuel = 0; S.low = 1; S.doused = 2400;
  hSay(rv.n + "'s people have the hearth. They take what they want and put the fire out.", '#ff6b6b'); G.banner = { text: 'THE HEARTH IS SACKED', sub: 'a third of the store is gone down the road, and the fire is out', t: 0 }; sfx('roar', 0); addShake(4); G.dirty = true;
  for (const f of G.fighters) if (f.raider === R && !f.dead) f.flee = 1;
}
// the telling of it, once it is over: a card with the names in it (8-panels.js draws it; it waits for the banner to pass)
function hReport(title, col, lines) { TOWN.report = { t: -150, title, col, lines: lines.filter(Boolean) }; }
function hRaidEnd(R) {
  const S = HS, rv = S.rivals[R.ri], won = !R.sacked && (R.dead >= R.n0 * .5 || R.routed || R.fled < 1), L = R.log, iron = R.dead * 2, emb = R.dead + (R.cap && R.cap.dead ? 5 : 0);
  for (const a of S.army.slice()) if (a.dn) hDownEnd(a, Math.random() < (won ? .92 : .45), false);   // (the street is quiet now: whoever still lies in it is seen to)
  S.raids++; S.raid = null;
  const took = HRES.filter(r => R.took[r]).map(r => R.took[r] + ' ' + r);
  hReport(won ? 'THE RAID IS BROKEN' : R.sacked ? 'THE HEARTH WAS SACKED' : 'THEY ARE GONE', won ? '#ffd35a' : '#ff6b6b', [
    [rv.n + ' of ' + rv.hold + ': ' + HRAID_N[R.k].toLowerCase() + (R.night ? ', by night' : ''), HRCOL[rv.col][0]],
    [R.n0 + ' came. ' + R.dead + (R.dead === 1 ? ' lies' : ' lie') + ' in the street, ' + R.fled + ' ran.', '#e9dcc0'],
    L.saved.length ? ['carried home: ' + L.saved.join(', '), '#ff9a8a'] : null, L.fell.length ? ['dead: ' + L.fell.join(', '), '#ff6b6b'] : null,
    !L.saved.length && !L.fell.length && S.army.length ? ['every one of yours is on their feet', '#7ddc6f'] : null,
    L.prom.length ? ['earned a rank: ' + L.prom.join(', '), '#ffd35a'] : null,
    L.gate.length ? ['broken through: the ' + L.gate.join(' and the ') + ' gate', '#ff9a8a'] : null, L.burned.length ? ['lost to fire: the ' + L.burned.join(', the '), '#ff9a8a'] : null,
    R.sacked ? ['a third of the store went down the road with them', '#ff6b6b'] : took.length ? ['taken: ' + took.join(', '), '#ff9a8a'] : null,
    won ? ['off them: ' + iron + ' iron, ' + emb + ' ember', '#8fb4d8'] : null]);
  if (won) {
    S.won++; rv.beat++; S.stock.iron += iron; S.stock.ember += emb;
    for (const a of S.army) if (a.f && !a.f.dead && hFit(a)) { a.xp += .5; if (Math.random() < .7) a.cheer = 60 + ((Math.random() * 90) | 0); } for (const q of HARMY.sq) q.mor = min(1, q.mor + .25);
    G.banner = { text: 'THE RAID IS BROKEN', sub: R.dead + ' of ' + R.n0 + ' lie in the street. off them: ' + iron + ' iron, ' + emb + ' ember', t: 0 }; hSay(rv.n + ' of ' + rv.hold + ' is beaten back.' + (rv.beat >= 2 ? ' Their camp could be answered now: it lies ' + hSideW(rv.side) + ' along the road.' : ''), '#ffd35a'); sfx('quest', 0);
  } else if (!R.sacked) { G.banner = { text: 'THEY ARE GONE', sub: took.length ? 'with ' + took.join(', ') : 'and they will be back', t: 0 }; hSay(rv.n + "'s people are gone" + (took.length ? ', with ' + took.join(', ') + '.' : '.'), '#ff9a8a'); }
  rv.str = min(12, rv.str + (won ? .6 : 1)); S.nextRaid = hRaidGap(); G.dirty = true;
}
// they came while you were out on the road: what you left behind answers for itself
function hRaidAway(R) {
  const S = HS, rv = S.rivals[R.ri]; let def = 0; const home = S.army.filter(a => hFit(a) && S.sq[a.sq].o !== 'follow');
  for (const a of home) def += 1 + hRankOf(a) * .5; for (const k in S.lots) if (S.lots[k].k === 'tower' && S.lots[k].lv > 0) def += 1 + S.lots[k].lv * .6; for (const s of ['w', 'e']) if (S.gate[s].hp > 0) def += S.gate[s].lv * 1.5;
  const att = R.n0 * (.8 + .2 * rv.str), held = Math.random() < def / (def + att + .001); S.raids++; S.raid = null; let hurt = 0;
  for (const a of home) if (Math.random() < (held ? .12 : .32)) { a.w = 14000; a.hp = .1; if (a.f) { a.f.gone = true; a.f = null; } hurt++; }
  if (held) { S.won++; rv.beat++; S.stock.iron += R.n0; S.stock.ember += floor(R.n0 / 2); }
  else { for (const r of HRES) S.stock[r] = floor(S.stock[r] * .72); const ks = Object.keys(S.lots).filter(k => S.lots[k].lv > 0 && hKeyRow(k) === 'n'); if (ks.length && R.k === 'fire') hSetFire(ks[(Math.random() * ks.length) | 0]); for (const s of ['w', 'e']) if (S.gate[s].lv) S.gate[s].hp = floor(S.gate[s].hp * .4); }
  hReport(held ? 'HEARTHHOLD HELD' : 'HEARTHHOLD WAS RAIDED', held ? '#ffd35a' : '#ff6b6b', [[rv.n + ' of ' + rv.hold + ': ' + HRAID_N[R.k].toLowerCase() + ', while you were out on the road', HRCOL[rv.col][0]], [held ? 'those you left behind broke it' : 'nobody could stop them: they took a share of the store', '#e9dcc0'], hurt ? [hurt + ' of yours wounded, and abed', '#ff9a8a'] : null, held ? ['off them: ' + R.n0 + ' iron, ' + floor(R.n0 / 2) + ' ember', '#8fb4d8'] : null]);
  G.banner = { text: held ? 'HEARTHHOLD HELD' : 'HEARTHHOLD WAS RAIDED', sub: (held ? 'those you left behind broke ' + rv.n + "'s raid" : rv.n + ' of ' + rv.hold + ' took a share of the store') + (hurt ? '. ' + hurt + ' wounded' : ''), t: 0 };
  hSay(held ? 'Word from home: the garrison held against ' + rv.n + '.' : 'Word from home: ' + rv.n + ' of ' + rv.hold + ' came, and nobody could stop them.', held ? '#ffd35a' : '#ff6b6b'); sfx(held ? 'quest' : 'roar', 0);
  rv.str = min(12, rv.str + (held ? .6 : 1)); S.nextRaid = hRaidGap(); G.dirty = true;
}
const hRaidGap = () => round(12000 + Math.random() * 9600);   // between one raid and the next: three to six minutes
const hRaidOn = () => !!(HS && HS.raid && HS.raid.st === 'on');
function hRaidTick() {
  const S = HS, p = G.p; if (!S.rivals.length) { S.rivals.push(hRivalNew(-1, 0, 1)); S.rivals.push(hRivalNew(1, 0, 1.5)); }
  for (const r of S.rivals) if (r.cd > 0) r.cd--;
  hWatchSync(); hGateTick(); hFireTick(); hCampTick();
  // carts from the camps you hold, each new morning
  { const d = hTownDay(); if (d !== S.dayN) { if (S.dayN && d > S.dayN) for (const r of S.rivals) if (r.out) { hAdd('wood', 8); hAdd('stone', 5); hAdd('food', 4); hAdd('iron', 2); hSay('Carts in from ' + r.hold + '.', '#7ddc6f'); } S.dayN = d; } }
  const R = S.raid;
  if (!R) {
    if (S.fire < 2 || DIM || !(S.raids || hKindOn('barracks') || hTownDay() >= 3)) return; if (!S.nextRaid) S.nextRaid = 5400 + ((Math.random() * 5400) | 0);   // (nobody comes until there is a yard to drill in, or the third day)
    if (--S.nextRaid > 0) return; const plan = hRaidPlan(); if (!plan) { S.nextRaid = 3600; return; } S.raid = plan; hRaidHorn(plan); return;
  }
  R.t++; const near = abs(p.x + 3 - hMid()) < hTownHalf() + 520 && !DIM, rv = S.rivals[R.ri];
  if (R.st === 'warn') { if (R.t >= R.warn) { if (!near) { hRaidAway(R); return; } R.st = 'on'; R.t = 0; sfx('horn', 0); sfx('drum', 0); } return; }
  if (!near && R.t > 240) { for (const f of G.fighters) if (f.raider === R) f.gone = true; hRaidAway(R); return; }
  while (R.wave.length && R.wave[0][2] <= R.t) { const w = R.wave.shift(); hRaiderSpawn(R, w[0], w[1]); }
  let alive = 0, def = false; const mid = hMid();
  for (const f of G.fighters) {
    if (f.team === 'p' && !f.dead && !f.noHit && abs(f.x + 3 - mid) < 120) def = true;
    if (f.raider !== R || f.gone) continue;
    if (f.dead) { if (!f.counted) { f.counted = 1; R.dead++; R.mor -= f.rk.cap ? .4 : .9 / R.n0; hRaiderDrops(f); if (f.loot) { hAdd(f.loot[0], f.loot[1], f.x); f.loot = null; } if (f.rk.cap) { hSay(rv.n + ' is down!', '#ffd35a'); for (const q of HARMY.sq) q.mor = min(1, q.mor + .2); } } if (f.deadT > 90) f.gone = true; continue; }
    alive++; if ((f.torch || f.lamp) && G.time % 5 === 0 && !hearthOver()) P(f.x + 3 + f.face * 4, f.y + 2, frand(-.2, .2), frand(-.9, -.4), 14, fpick(SPARK), { glow: 1, g: -.01 });
    const g = hGateOf(f.rside); if (g.lv && g.hp > 0 && !f.inside && !f.flee) { const lim = hGateX(f.rside) + f.rside * 9; if ((f.x + 3 - lim) * f.rside < 0) { f.x = lim - 3; if (f.vx * f.rside < 0) f.vx = 0; } }
  }
  // a standing gate stops what is shot at it from the road (those behind it shoot out through its slits)
  for (const q of G.projs) { const o = q.owner; if (!o || o.raider !== R || o.inside || q.life <= 1) continue; const g = hGateOf(o.rside), gx = hGateX(o.rside); if (g.lv && g.hp > 0 && (q.x - gx) * o.rside < 3 && q.y > hGround() - 60) { q.life = 1; q.dmg = 0; if (!hearthOver() && abs(gx - G.p.x) < 420) { sparks(gx + o.rside * 3, q.y, 3); sfx('thud', 12); } } }
  if (alive && R.t % 170 === 60 && !R.routed) sfx('drum', 0);   // (their drum, while they still mean it)
  if (alive && G.time - (R.gateT || -9) < 3) R.mor -= R.k === 'probe' ? .00025 : .00006;   // (kept standing outside a shut gate, they lose heart: a handful sent to look soon has seen enough)
  if (R.mor < HRT[rv.trait].flee && !R.routed && alive) { R.routed = 1; for (const f of G.fighters) if (f.raider === R && !f.dead && (!f.rk.cap || R.mor < .15)) f.flee = 1; hSay('They are breaking: ' + rv.n + "'s people run for the road.", '#ffd35a'); sfx('horn', 0); }
  if (G.time - R.atFire <= 2 && !def && !R.sacked) { if (++R.hold > 900) hSack(R); } else R.hold = max(0, R.hold - 2);
  if (!R.wave.length && !alive && R.t > 60) hRaidEnd(R);
}

// ---------------- their camps, and yours ----------------
const hCampTx = r => SPAWN_X + r.side * (VIL_W + 110 + r.far * 60);
function hCampThink(f) {
  const B = f.ai, I = B.I, C = f.raider; if (f.dead) return aiThink(f); const cx = f.x + 3, home = C.x + (((f.rid * 41) % 120) - 60); let foe = null, fd = 230;
  for (const o of foesOf(f)) { if (o.dead || o.noHit || o.hollow) continue; const d = abs(o.x + 3 - cx); if (d < fd && abs(o.y - f.y) < 110) { fd = d; foe = o; } }
  if (foe) { B.tgt = foe; B.retarget = 40; B.home = { x: C.x, r: 210 }; return aiThink(f); }
  B.tgt = null; B.retarget = 40; hWalk(f, I, home, -f.rside); return I;
}
function hCampTick() {
  const S = HS, p = G.p; if (G.time % 20 || DIM) return;
  for (const r of S.rivals) {
    if (r.out) continue; const tx = hCampTx(r), x = tx * T + 4, d = abs(p.x + 3 - x), busy = S.raid && S.rivals[S.raid.ri] === r;
    if (!r.up && d < 430 && chunkReadyAt(tx - 12) && chunkReadyAt(tx + 12) && !busy) {
      r.up = 1; r.open = 0; const C = r.men = { camp: r, x, rid: 0, tier: clamp(floor((r.str - 1) / 3), 0, 3), list: [] }, n = clamp(round(3 + r.str), 3, 9);
      for (let i = 0; i < n; i++) C.list.push(hRaiderSpawn(C, i === 0 ? 'captain' : i % 4 === 3 ? 'archer' : i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'brute' : 'shield', r.side, r));
      G.banner = { text: r.hold.toUpperCase(), sub: 'the camp of ' + r.n + '. ' + HRT[r.trait].d, t: 0 }; sfx('howl', 0);
    }
    if (r.up && d > 950) { for (const f of r.men.list) f.gone = true; r.up = 0; r.men = null; continue; }
    if (r.up && !r.open) { for (const f of r.men.list) if (f.dead && !f.counted) { f.counted = 1; hRaiderDrops(f); } if (r.men.list.every(f => f.dead || f.gone)) { r.open = 1; hSay('The camp at ' + r.hold + ' is broken. Its fire is yours to put out.', '#ffd35a'); sfx('quest', 0); } }
  }
}
function hCampTake(r) {
  const S = HS; if (!r.open || r.out) return; r.out = 1; r.up = 0; r.men = null; S.stock.ember += 8; S.stock.iron += 14; hDirty();
  G.banner = { text: r.hold.toUpperCase() + ' IS YOURS', sub: 'its fire burns for Hearthhold now. carts will come in each morning', t: 0 }; G.flash = .5; G.flashCol = '255,170,80'; sfx('shrine', 0); sfx('fire', 0); addShake(1.5);
  hSay('You put out ' + r.n + "'s fire and light your own. " + r.hold + ' is yours.', '#ffd35a');
  const nr = hRivalNew(r.side, min(6, r.far + 1), min(12, r.str + 1)); nr.cd = 54000; S.rivals.push(nr); hSay('Word will travel. Someone else will take the road beyond it.', '#b9bdd0');
}
const hLand = () => HS.rivals.filter(r => r.out).length;
// a camp in the street's back layer: tents, a ring of stakes, the fire, a banner (theirs, or yours once it is taken)
function hCampsBack(w, x0, x1) {
  for (const r of HS.rivals) {
    const tx = hCampTx(r), X = tx * T + 4; if (X < x0 - 140 || X > x1 + 140 || !chunkReadyAt(tx - 12) || !chunkReadyAt(tx + 12)) continue;
    const gy = t => groundAt(clamp(tx + t, 2, WW - 3)) * T;
    for (const t of [-11, -5, 7]) { const s = hearthSprite('house', 1, 11 + t), y = gy(t); w.drawImage(s.cv, X + t * T - s.ax, y - s.h); }
    for (const t of [-15, -14, 12, 13]) { const y = gy(t), x = X + t * T; w.fillStyle = HPAL.wood[1]; w.fillRect(x, y - 15, 3, 15); w.fillStyle = HPAL.wood[3]; w.fillRect(x, y - 15, 1, 15); w.fillStyle = HPAL.wood[4]; w.fillRect(x + 1, y - 17, 1, 2); }
    { const s = hearthSprite('hearth', 2, 0), y = gy(0); w.drawImage(s.cv, X - s.ax, y - s.h); }
    { const y = gy(3), x = X + 3 * T, c = r.out ? ['#ff8a3d', '#b85a1e'] : HRCOL[r.col], wv = sin(G.time * .1 + tx) > 0 ? 1 : 0; w.fillStyle = '#2a2019'; w.fillRect(x, y - 34, 1, 34); w.fillStyle = c[1]; w.fillRect(x + 1, y - 34, 10, 8); w.fillStyle = c[0]; w.fillRect(x + 1, y - 34 + wv, 9, 6); }
  }
}
function hCampsGlow(f, x0, x1) { for (const r of HS.rivals) { const tx = hCampTx(r), X = tx * T + 4; if (X < x0 - 60 || X > x1 + 60 || !chunkReadyAt(tx)) continue; if (r.open && !r.out) continue; const s = hearthSprite('hearth', 2, 0), y = groundAt(tx) * T; for (const q of s.fire) hFlame(f, X - s.ax + q[0], y - s.h + q[1], q[2], .9); } }
function hCampsLight(x0, x1) { for (const r of HS.rivals) { const tx = hCampTx(r), X = tx * T + 4; if (X < x0 - 200 || X > x1 + 200 || !chunkReadyAt(tx) || (r.open && !r.out)) continue; addLight(X, groundAt(tx) * T - 10, .9, .55, .25); } }

// ---------------- the interface (called by 8-panels.js) ----------------
// the strip under the stock: a raid coming, or one going on
function hRaidHud(c, y) {
  const S = HS, R = S && S.raid; if (!R) return 0; const uw = VS.uw, rv = S.rivals[R.ri], warn = R.st === 'warn', left = warn ? ceil((R.warn - R.t) / 60) : 0, tower = !!hKindOn('tower');
  let n = 0; if (!warn) for (const f of G.fighters) if (f.raider === R && !f.dead && !f.gone) n++; n += warn ? 0 : R.wave.length;
  const s = warn ? 'RAID FROM THE ' + hSideW(R.side).toUpperCase() + '  ' + floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : (tower ? rv.n.toUpperCase() + ': ' : 'RAID: ') + n + ' LEFT', w = textW(s) + 20, x = round((uw - w) / 2), pulse = warn && (G.time >> 4) & 1;
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, 15); c.fillStyle = pulse ? '#5c2c24' : '#3a1820'; c.fillRect(x, y, w, 13); c.fillStyle = '#ff6b6b'; c.fillRect(x, y, w, 1);
  textC(c, s, uw / 2, y + 3, '#ffd9c0', 1, drawText);
  if (!warn) { c.fillStyle = '#231f31'; c.fillRect(x + 4, y + 11, w - 8, 1); c.fillStyle = '#ff6b6b'; c.fillRect(x + 4, y + 11, round((w - 8) * clamp(R.mor, 0, 1)), 1); }
  return 17;
}
// the road: your fire in the middle, the others out along it
function hRoadStrip(c, x, y, w) {
  const S = HS; if (!S.rivals.length || S.fire < 2) return; const mid = x + w / 2, span = (VIL_W + 110 + 6 * 60) * 1.05;
  c.fillStyle = 'rgba(18,13,31,.6)'; c.fillRect(x - 3, y - 6, w + 6, 13); c.fillStyle = '#4a4460'; c.fillRect(x, y, w, 1);
  const hw = round(hTownHalf() / T / span * w / 2); c.fillStyle = '#ff8a3d'; c.fillRect(round(mid - hw), y - 1, hw * 2, 3); c.fillStyle = '#ffd35a'; c.fillRect(round(mid) - 1, y - 3, 3, 5);
  for (const r of S.rivals) {
    const fx = round(mid + r.side * (VIL_W + 110 + r.far * 60) / span * w / 2), col = r.out ? '#ff8a3d' : HRCOL[r.col][0], soon = r.cd > 0;
    c.fillStyle = INK; c.fillRect(fx - 1, y - 6, 7, 9); c.fillStyle = '#b9bdd0'; c.fillRect(fx, y - 5, 1, 8); c.globalAlpha = soon ? .4 : 1; c.fillStyle = col; c.fillRect(fx + 1, y - 5, 4, 3); c.globalAlpha = 1;
    if (S.raid && S.rivals[S.raid.ri] === r && (G.time >> 4) & 1) { c.fillStyle = '#ff6b6b'; c.fillRect(fx - r.side * 5, y - 1, 3, 3); }
    if (inR(fx - 3, y - 7, 11, 13)) TOWN.tip = r.out ? [[r.hold.toUpperCase(), '#ff8a3d'], ['yours: carts come in each morning', '#b9bdd0']] : [[r.n + ' of ' + r.hold, col], [soon ? 'not yet settled' : (r.str < 2.5 ? 'a few spears' : r.str < 5 ? 'a warband' : r.str < 8 ? 'a host' : 'an army') + ', ' + r.trait + ': ' + HRT[r.trait].d, '#e9dcc0'], [r.beat ? r.beat + (r.beat === 1 ? ' raid' : ' raids') + ' broken' + (r.beat >= 2 ? '. the camp can be answered' : '') : 'another warden on the old road (played by the game)', '#8b8fa3']];
  }
}
// a gate chosen on the plan
function hCardGate(c, x, y, w, h, side) {
  const S = HS, g = hGateOf(side), N = HGATE[g.lv + 1], s = hearthSprite('gate', max(1, g.lv), 0), tx = x + 76, tw = w - 86, by = y + h - 19;
  c.fillStyle = '#231f31'; c.fillRect(x + 6, y + 6, 62, h - 12); if (!g.lv) c.globalAlpha = .4; hThumb(c, s, x + 8, y + 8, 58, h - 18); c.globalAlpha = 1;
  textS(c, 'THE ' + hSideW(side).toUpperCase() + ' ROAD: ' + (g.lv ? HGATE[g.lv].n + (g.hp <= 0 ? ' (DOWN)' : '') : 'OPEN'), tx, y + 6, '#ffd35a'); let ly = y + 19;
  wrapText(g.lv ? (g.hp <= 0 ? 'Broken through. It is mended by day, out of the wood store, when nobody is at it.' : 'Whoever comes down this road must break it first. Your own people pass, and shoot out through it.') : 'Nothing stands between this road and the street. A gate would hold a raid here, at the lamp.', tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, '#b9bdd0'); ly += 9; });
  if (g.lv) { bar(c, tx, ly + 2, min(110, tw), 3, g.hp / HGATE[g.lv].hp, '#ffd35a', '#b8860b'); drawText(c, round(g.hp) + ' of ' + HGATE[g.lv].hp, tx + min(110, tw) + 6, ly, '#fff'); }
  // a party down this road
  { const py = by - 18, P = S.party.find(q => q.side === side), why = hPartyWhy(side), free = S.folk.filter(f => !f.job && !f.out && !f.party).length, esc = TOWN.esc >= 0 && S.army.some(a => a.sq === TOWN.esc && hFit(a)) ? TOWN.esc : -1;
    if (P) drawText(c, 'a party of ' + P.n + ' is out this way' + (P.esc >= 0 ? ', with squad ' + HSQ[P.esc].n : ''), tx, py + 3, '#8ff5e6');
    else {
      const lab = 'SEND A PARTY', bw = textW(lab) + 14, el = esc < 0 ? 'ALONE' : 'WITH SQUAD ' + HSQ[esc].n, ew = textW('WITH SQUAD III') + 12;
      button(c, tx, py, bw, 14, lab, () => hPartySend(side, esc), { off: !!why });
      button(c, tx + bw + 4, py, ew, 14, el, () => { let k = TOWN.esc; for (let n = 0; n < 4; n++) { k = k >= 2 ? -1 : k + 1; if (k < 0 || S.army.some(a => a.sq === k && hFit(a))) break; } TOWN.esc = k; sfx('ui'); }, { col: esc < 0 ? '#b9bdd0' : HSQ[esc].col });
      if (inR(tx, py, bw, 14)) TOWN.tip = [['A PARTY DOWN THE ROAD', '#8ff5e6'], [min(3, free) + ' with no trade go out, and come back with what they can carry', '#b9bdd0'], [why || 'alone, one in ten does not come back', why ? '#ff9a8a' : '#8b8fa3']];
      else if (inR(tx + bw + 4, py, ew, 14)) TOWN.tip = [['AN ESCORT', '#ffd35a'], ['a squad beside them: nobody is lost, and they go further and bring more', '#b9bdd0'], ['but a squad on the road is not at its post', '#8b8fa3']];
    }
  }
  if (N) { const why = hGateWhy(side), lab = (g.lv ? 'RAISE: ' : 'BUILD: ') + N.n, bw = textW(lab) + 14; button(c, tx, by, bw, 14, lab, () => hGateRaise(side), { off: !!why }); hCostRow(c, N.c, tx + bw + 6, by + 3, false); if (inR(tx, by, bw, 14) && why) TOWN.tip = [[N.n, '#ffd35a'], [why, '#ff9a8a']]; }
}
// the looks of those who come: four wardens' colours, each with a foot soldier, a brute, a runner and a captain (sixteen looks, from HRSK up)
let HRSK = 40;
function hRaidLooks() {
  HRSK = SK.length;
  const heads = [['..mmm..', '.mmmmm.', 'mmmmmmm', '.mkkyk.', '.kkkkk.', '..kkk..'], ['.hhhhh.', 'hhhhhhh', 'hsssssh', '.ssyys.', '.sbbbs.', '..bbb..'], ['..ccc..', '.ccccc.', 'ccccccc', 'cckkyc.', '.ckkkc.', '..ccc..'], ['m.mmm.m', 'mmmmmmm', 'mmMMMmm', '.mkyym.', '.mkkkm.', '..mmm..']];
  HRCOL.forEach((q, ci) => heads.forEach((rows, k) => {
    const pal = { m: '#4a4452', M: '#8b8fa5', k: '#2a2230', y: '#ff7a2a', h: '#2a2019', s: '#c98a64', b: '#3a2a22', c: q[1] };
    const torso = k === 3 ? { C: '#4a4452', c: '#6a6478', d: '#2e2a36', e: q[0], b: '#1d131b' } : { C: q[1], c: q[0], d: '#2a2230', e: '#1d131b', b: '#1d131b' };
    SK[HRSK + ci * 4 + k] = folk(rows, pal, -3, -6, torso, LIMBS('#2e2a36', '#231f2a', '#17121f', k === 3 ? '#6a6478' : q[0], k === 3 ? '#4a4452' : q[1], '#c98a64', '#a87050'), k === 3 ? [q[0], q[1]] : null);
  }));
}
