// =====================================================================
//  THE LONG GAME: blood moons, shadow rifts, and rekindling the ember in a new realm
//
//  BLOOD MOON   every so many days (by how the hearth is played: BALANCE_CONFIG.modes, moon) a red moon rises at dusk.
//               The dark's own come down both roads in howls through the night, for the hearth, the houses and the store,
//               and a wraith for the fire itself (85-moon.js); a warden's raid comes with them, bigger than any other, if
//               a warden can ride. See it out with the fire still burning and the town has relics, ember and an
//               ember-heart crystal for it at dawn, and more for how well the night went
//  SHADOW RIFT  once the town is a beacon (or a stronghold falls) a rift tears open somewhere far out: a ring of broken black
//               stone about a wound in the world. Step inside and it wakes: waves of the dark, each rift deeper and harder
//               than the last, with mutators of its own (frenzy, iron, swarm, gloom, blight). Clear them and seal its heart
//               (hold E) for ember, relics, blacksteel and now and then an ember-heart. Fall, or walk away, and it waits.
//               Another opens the next day, a depth further down, without end
//  REKINDLE     at a high beacon's fire (V) that has burned three days, or once a second blood moon is weathered with the fire at IV, or a rift of
//               depth 3 sealed, or every warden's hall taken, or a Last Hearth gone cold (9.8: BALANCE_CONFIG.rekindle.fire
//               and .or, 89-peace.js hEmberRoad), the ember can be carried on: a new world, a New Realm+ where the dark is
//               10% stronger, with the embers this town earned banked (its level, its tier, the strongholds taken, the
//               deepest rift, the blood moons, its days; more, rekindled at THE UNDYING FIRE, VI: rekindle.wait). Embers
//               buy HEIRLOOMS, which every realm after keeps. The old town stays in the list, its ember passed on
//
//  All of it from BALANCE_CONFIG.moon, .rift and .rekindle; kept in HS.endg (the moons and the rift) and HS.heir.
// =====================================================================
const HEND = { horde: [], wave: [], walls: null, wkey: '', pause: 0 };
const HRIFT_MUT = {
  frenzy: { n: 'FRENZY', col: '#ff6a5a', d: 'they hit harder and move faster' },
  iron: { n: 'IRON', col: '#9fb8d8', d: 'they are tougher, and armoured' },
  swarm: { n: 'SWARM', col: '#d9a066', d: 'half as many again, and frailer' },
  gloom: { n: 'GLOOM', col: '#8a6ac8', d: 'the dark inside the ring is deeper' },
  blight: { n: 'BLIGHT', col: '#8fd86a', d: 'standing in it eats at you' }
};

// ---------------- the blood moon ----------------
const hMoonEvery = () => BALANCE_CONFIG.modes[hModeOf()].moon | 0;
function hMoonDue(d) { const M = BALANCE_CONFIG.moon, e = hMoonEvery(); return e > 0 && d >= M.first && (d - M.first) % e === 0; }
function hMoonNext() { const M = BALANCE_CONFIG.moon; if (!hMoonEvery()) return 0; let d = max(M.first, hTownDay()); while (!hMoonDue(d) || d === HS.endg.moonDay) d++; return d; }
function hMoonNight() { return HS && HS.endg && HS.endg.moon ? 1.15 : 1; }
// each tick of the town: the night itself is in 85-moon.js (its howls, the wraith at the fire, the warnings before it);
// what it does to the store is counted as the moon's own (8.9: 87-morning.js)
function hMoonTick(S) { hOvnRun('the blood moon', () => hMoonGo(S)); }
// (9.4) it rises with its first howl, and its warden's raid (or the one already on the field, which counts as its own);
// the banner is said from what has come, once it has: the warden who rides with them by name, or with every rival at
// peace, that none does; and it says until when, in the HUD's own words (85-moon.js hMoonEndWord)
function hMoonRise(S, d) {
  const E = S.endg, M = BALANCE_CONFIG.moon; E.moon = 1; E.moonDay = d; E.moonRaid = 0; HEND.horde.length = 0; hMoonBegin(S);
  const n = hMoonHowl(S); hMoonCalls(); const sub = () => n + ' of the dark come for the town' + hMoonWho(S) + '. ' + (M.waves > 1 ? 'more will follow: ' : '') + 'keep the fire burning ' + hMoonEndWord();
  G.banner = { keep: 1, text: 'A BLOOD MOON RISES', sub: sub(), t: 0, re: b => { if (!E.moon) return false; b.sub = sub(); } };   // (one that waits its turn says what is so when it is shown, or is let go once the moon has set)
  hNews('A blood moon rose over Hearthhold.', '#ff6b6b'); hLog('A blood moon rose. The dark came down both roads for the town.', '#ff6b6b'); sfx('drum', 0); G.shake = max(G.shake, 4); G.dirty = true;
}
// (9.5) it sets at moon.until: a town whose fire still burns has the moon's reward, and more for how well the night went
// (85-moon.js hMoonHow), each said on the card with what was lost
function hMoonSet(S) {
  const E = S.endg, M = BALANCE_CONFIG.moon, held = S.fire > 0 && !S.low, H = hMoonHow(); E.moon = 0; E.moonRaid = 0;
  for (const u of HEND.horde) if (hAlive(u)) { u.gone = true; hFx('puff', u.x, u.y - 8, { life: 18 }); } HEND.horde.length = 0;
  if (held) {
    E.moons++; const got = [], more = []; for (const r in M.reward) { const k = hAdd(r, M.reward[r]); if (k) got.push(hResN(k, r)); } if (M.heart && hMatAdd('emberheart', M.heart)) got.push(M.heart + ' ember-heart crystal');
    for (const [w, r, n] of H.good) { const k = r === 'emberheart' ? (hMatAdd(r, n) ? n : 0) : hAdd(r, n); if (k) more.push([w + ': +' + (r === 'emberheart' ? k + ' ember-heart crystal' + (k > 1 ? 's' : '') : hResN(k, r)), '#7ddc6f']); }
    G.banner = { keep: 1, text: 'THE BLOOD MOON SETS', sub: 'the hearth burned through it. ' + (got.length ? got.join(', ') : 'the store had no room for what was given') + (more.length ? ', and more for how it went' : ''), t: 0 }; sfx('quest', 0);
    hReport('THE BLOOD MOON SETS', '#ffd35a', [['Hearthhold saw out the blood moon with its fire burning.', '#e9dcc0'], got.length ? ['for it: ' + got.join(', '), '#ffb347'] : null, ...more, ...H.bad.map(b => [b, '#ff9a8a']), ['blood moons weathered: ' + E.moons, HUI.dim]]);
    hLog(['Hearthhold saw out the blood moon with its fire burning', got.length ? 'for it: ' + got.join(', ') : '', ...more.map(q => q[0]), ...H.bad].filter(Boolean).map(s => cap1(s) + '.').join(' '), '#ffd35a', 1);   // (the card's own words, kept: with no cards coming up, only the chronicle says what the night gave)
  } else { G.banner = { text: 'THE BLOOD MOON SETS', sub: 'on a cold hearth. nothing is given for that', t: 0 }; hChron('The blood moon set over a cold hearth.', '#ff9a8a'); }
  hNews(held ? 'Hearthhold saw out the blood moon.' : 'The blood moon set over a cold hearth.', held ? '#7ddc6f' : '#ff9a8a'); G.dirty = true;
}
// the dark's own under a blood moon (9.5): each goes for what it was sent for (the hearth, a house, the store; the wraith
// for the fire itself: 85-moon.js), fighting whatever of yours comes near on the way (and giving no ground, or a cultist
// backing off would lead the soldiers down the road after it all night), and a shut gate in its way is broken first, as a
// raider breaks one (16-squads.js). At the hearth they tear at its fire
function hMoonBrain(u) {
  if (u.st !== 'idle') return;
  if (u.blk && u.blk.hurt && u.team !== (u.blk.own | 0) && !u.blk.open) { u.hack = u.blk; u.hackT = HU.t + 50; } else { const gb = hGateBeside(u); if (gb) { u.hack = gb; u.hackT = HU.t + 50; } }   // (the wall beside a shut gate: the gate, 12-units.js)
  const hk = u.hackT > HU.t && u.hack && !u.hack.open ? u.hack : null;
  if (hk) { if (hBlockNear(u, hk, (HKIT[u.kit].reach || 10) + 2)) { if (u.cd <= 0) hAttack(u, atan2(clamp(u.y, hk.y0, hk.y1) - u.y, clamp(u.x, hk.x0, hk.x1) - u.x) || 0, null); } else hWalkTo(u, clamp(u.x, hk.x0, hk.x1), clamp(u.y, hk.y0, hk.y1), 1); return; }
  if (u.mrole === 'douser') { hMoonDouserGo(u); return; } if (u.mrole === 'champ' && hMoonChampGo(u)) return;
  const t = hFoeNear(u, u.mrole === 'champ' ? 160 : u.mrole === 'house' || u.mrole === 'store' ? 70 : 120), K = HKIT[u.kit]; if (t) { hFight(u, t, K.range && hDist(u, t) < K.min + 10); return; }   // (none of them gives ground: a cultist at bay casts where it stands)
  if (u.mrole === 'house' && hMoonHouse(u)) return; if (u.mrole === 'store' && hMoonStore(u)) return;
  const hx = hMid(), hy = HPLAN.fire + 12, d = hypot(u.x - hx, u.y - hy);
  if (d > 28) { hWalkTo(u, hx + ((u.id % 5) - 2) * 7, hy, 1.1); return; }
  hMoonDouse(u);
}
// (63-director.js hDirectorTick asks, while no raid is on; and the moon as it rises): a blood moon brings a warden's raid
// with it, once. 9.9: a raid already on the field when it rises is its raid (no second comes after it), and none rides
// while the winners of a sack are home with your stores, or while the dark is busy at a rift
function hMoonCalls() {
  const S = HS, E = S && S.endg; if (!E || !E.moon || E.moonRaid) return false;
  E.moonRaid = 1; if (S.raid || S.fire < 2 || !hModeK('raids') || S.rest > 0 || hRiftQuiet()) return false;
  return !!hRaidStart();
}
function hRaidSizeK() { return hModeK('size') * (HS && HS.endg && HS.endg.moon ? BALANCE_CONFIG.moon.size : 1) * hNrK() * hDiffK('raid'); }   // (and how hard the country is: 73-difficulty.js)

// ---------------- the shadow rift ----------------
function hRiftSpot(S) {
  const C = HC, R = mulberry32((SEED ^ 0x52494654 ^ (S.endg.depth * 7919)) | 0), Q = BALANCE_CONFIG.rift, r = Q.r, mid = hMid(), sanct = C.sanct ? C.sanct.list : [], way = C.way ? C.way.stones.concat(C.way.spots) : [];
  const walk = (x, y) => { const i = (x - C.x0) >> 4, j = (y - C.y0) >> 4; if (i < 1 || j < 1 || i >= C.tw - 1 || j >= C.th - 1) return false; const o = j * C.tw + i; return !!C.ok[o] && !!HK_COST[C.k[o]]; };
  const regs = C.regs.filter(g => !g.home && (g.ring | 0) >= 1); if (!regs.length) return null;
  // (9.1: by its region's waystone, within rift.near, so THE ROAD comes close (84-rifts.js hRiftNearWay); failing that,
  // anywhere in the region with a waystone that near. Never on a cairn of one sealed before)
  for (let t = 0; t < 1000; t++) {
    const g = regs[(R() * regs.length) | 0], [x, y] = t < 700 ? hRiftNearWay(g, R) : [round(g.x + r + 30 + R() * (HREG.w - 2 * r - 60)), round(g.y + r + 30 + R() * (HREG.h - 2 * r - 60))];
    if (x === undefined || x < g.x + r + 30 || x > g.x + HREG.w - r - 30 || y < g.y + r + 30 || y > g.y + HREG.h - r - 30) continue;
    if (abs(x - mid) < 1300 && y > -400 && y < 800) continue; if (!walk(x, y) || C.k[hTileOf(x, y)] !== HK.grass) continue;
    let ok = true; for (let a = 0; a < 12 && ok; a++) for (const f of [.8, .55, .3]) ok = ok && walk(round(x + cos(a / 12 * TAU) * r * f), round(y + sin(a / 12 * TAU) * r * f)); if (!ok) continue;   // (9.2: open ground all through the ring, where its waves come out and you fight them, not only round its edge)
    if (C.sites.some(s => hypot(s.x - x, s.y - y) < s.r + r + 40) || (C.wild || []).some(q => hypot(q.x - x, q.y - y) < q.r + r + 40) || sanct.some(q => hypot(q.x - x, q.y - y) < q.r + r + 40) || way.some(q => hypot(q.x - x, q.y - y) < r + 80) || hInCastle(x, y, r + BALANCE_CONFIG.hamlet.reach)) continue;   // (well clear of a stronghold: its village stands outside the walls, 96-hamlets.js)
    if (S.post.list.some(p => hypot(p.x - x, p.y - y) < r + 80) || !C.way || !C.way.stones.some(q => hypot(q.x - x, q.y - y) <= Q.near) || hCairns().some(q => hypot(q.x - x, q.y - y) < r + 40)) continue;
    return { x, y, reg: g.id, seed: (R() * 1e6) | 0 };
  }
  return null;
}
function hRiftOpen(S) {
  const E = S.endg, at = hRiftSpot(S); if (!at) { E.riftNext = hTownDay() + 1; return; }
  const R = mulberry32(at.seed), keys = Object.keys(HRIFT_MUT), mut = [], n = min(3, 1 + floor((E.depth - 1) / 2)); while (mut.length < n) { const k = keys[(R() * keys.length) | 0]; if (!mut.includes(k)) mut.push(k); }
  E.rift = { x: at.x, y: at.y, reg: at.reg, seed: at.seed, depth: E.depth, st: 'open', wave: 0, mut }; TOWN.bkey = ''; G.dirty = true;
  if (typeof hFogReveal === 'function') hFogReveal(at.x, at.y, 320); const G2 = HC.regs[at.reg];
  G.banner = { keep: 1, text: 'A SHADOW RIFT TEARS OPEN', sub: 'in ' + (G2 ? G2.name : 'the far country') + ', depth ' + E.depth + ': ' + mut.map(k => HRIFT_MUT[k].n.toLowerCase()).join(', ') + '. the map shows where' + hKeyAfter('map'), t: 0 };
  hNews('A shadow rift tore open in ' + (G2 ? G2.name : 'the far country') + ' (depth ' + E.depth + ').', '#c58cf2', [at.x, at.y]); hLog('A shadow rift tore open in ' + (G2 ? G2.name : 'the far country') + ', depth ' + E.depth + '.', '#c58cf2'); sfx('rite', 0);
}
const hRiftHas = k => { const R = HS && HS.endg.rift; return !!R && R.mut.includes(k); };
function hRiftWave(S) {
  const E = S.endg, R = E.rift, Q = BALANCE_CONFIG.rift, M = Q.mut, dp = R.depth - 1, sw = hRiftHas('swarm'), n = hRiftWaveN(R);   // (how many, and what each mutator does: as its card says, 84-rifts.js)
  const pool = R.depth >= 5 ? ['dire', 'wraith', 'cultist', 'knight', 'witch', 'golem'] : R.depth >= 3 ? ['dire', 'wraith', 'cultist', 'knight', 'witch'] : ['dire', 'wraith', 'cultist'];
  R.wave++; HEND.wave.length = 0;
  for (let k = 0; k < n; k++) {
    let kind = pool[(Math.random() * pool.length) | 0]; if (kind === 'golem' && Math.random() < .7) kind = 'knight';   // (a bone golem only now and then)
    const a = Math.random() * TAU, d = Math.random() * Q.r * .45;
    const u = hCre(kind, R.x + cos(a) * d, R.y + sin(a) * d * .8, { team: 2, brain: hRiftBrain, rift: 1 });
    const hk = (1 + Q.hp * dp) * (hRiftHas('iron') ? M.iron.hp : 1) * (sw ? M.swarm.hp : 1); u.maxhp = round(u.maxhp * hk); u.hp = u.maxhp;
    u.dm *= (1 + Q.dm * dp) * (hRiftHas('frenzy') ? M.frenzy.dm : 1); if (hRiftHas('frenzy')) u.spd *= M.frenzy.spd; if (hRiftHas('iron')) u.arm = min(M.iron.most, (u.arm || 0) + M.iron.arm);
    HEND.wave.push(u); hFx('puff', u.x, u.y - 8, { life: 20 });
  }
  hToast('THE RIFT: WAVE ' + R.wave + ' OF ' + Q.waves, n + ' come out of the dark', '#c58cf2'); sfx('drum', 0);
}
function hRiftBrain(u) {
  if (u.st !== 'idle') return; const R = HS.endg.rift; const t = hFoeNear(u, 420); if (t) { hFight(u, t); return; }
  if (R && hypot(u.x - R.x, u.y - R.y) > BALANCE_CONFIG.rift.r * .6) hWalkTo(u, R.x, R.y, 1);
}
function hRiftClear(note) {
  for (const u of HEND.wave) if (hAlive(u)) { u.gone = true; hFx('puff', u.x, u.y - 8, { life: 18 }); } HEND.wave.length = 0;
  const R = HS.endg.rift; if (R) { R.held = BALANCE_CONFIG.rift.keep ? R.held | 0 : 0; R.st = 'open'; R.wave = R.held; } if (note) hRiftLeft(R, note); G.dirty = true;   // (9.2: only the wave you were in is lost, and the banner says what waits: 84-rifts.js)
}
function hRiftTick(S) {
  const E = S.endg, Q = BALANCE_CONFIG.rift, u = HU.cmd, d = hTownDay();
  if (!E.rift) { if ((S.fire >= Q.fire || E.riftCall) && d >= (E.riftNext | 0) && TOWN.t % 120 === 30 && !hMsgCards()) hRiftOpen(S); return; }   // (4.8: not while a card is up or waiting, as a stronghold's is under its banner: 68-messages.js)
  const R = E.rift; if (!u) return; const dist = hypot(u.x - R.x, u.y - R.y), down = u.st === 'down' || HWD.fall > 0;
  if (R.st === 'open') { hRiftDoor(R, down); return; }   // (9.3: a step into the ring asks first, and STEP IN wakes it: 84-rifts.js)
  if (R.st === 'seal' && Q.keep) return;   // (9.2: its waves all cleared, it waits to be sealed, whatever befalls you and however far you go)
  const out = dist > Q.r + Q.leave, F = down || out ? hCoThere(R.x, R.y, Q.r + Q.leave) : null; if (!down && !out) R.who = ''; else if (F) R.who = F;   // (a friend stands in it still: it goes on, and it is they who leave it in the end. 99-abroad.js)
  if (down && !F) { hRiftClear(R.who ? R.who + ' left the rift. What came out of it has gone back in.' : 'You fell in the rift, and it spat you out.'); return; }
  if (out && !F) { hRiftClear((R.who || 'You') + (R.who ? ' left' : ' walked away from') + ' the rift. What came out of it has gone back in.'); return; }
  hRiftEats(R);
  if (R.st === 'on') {
    for (let i = HEND.wave.length - 1; i >= 0; i--) if (!hAlive(HEND.wave[i])) HEND.wave.splice(i, 1);
    if (HEND.wave.length) return; if (R.wave > (R.held | 0)) { R.held = R.wave; if (R.wave < Q.waves) HEND.pause = Q.breath; }   // (9.2: a wave cleared is held, and a breath follows it, counted down on the HUD)
    if (HEND.pause > 0) { HEND.pause--; return; }
    if (R.wave < Q.waves) { hRiftWave(S); return; }
    R.st = 'seal'; G.banner = { text: 'THE RIFT LIES OPEN', sub: 'nothing more comes out of it. seal its heart: hold ' + hKeyE() + ' by it', t: 0 }; sfx('quest', 0); G.dirty = true;
  }
}
// standing in a rift of blight eats at you, never to the last of it (each game sees to its own warden: a friend's health is kept in theirs)
function hRiftEats(R) {
  const Q = BALANCE_CONFIG.rift, u = HU.cmd; if (HU.t % Q.mut.blight.every !== 0 || !hRiftHas('blight') || !u || u.st === 'down' || u.hp <= 1 || hypot(u.x - R.x, u.y - R.y) >= Q.r) return;
  u.hp = max(1, u.hp - Q.mut.blight.hp); if (u.onScreen) hFx('spark', u.x, u.y - 10, { life: 8, col: '#8fd86a' });
}
function hRiftSeal() {
  const S = HS, E = S.endg, R = E.rift; if (!R || R.st !== 'seal') return false; const W = hRiftGives(R.depth), got = [];   // (what its card said it gives: 84-rifts.js)
  const em = hAdd('ember', W.ember), rl = hAdd('relics', W.relics), bs = W.blacksteel, eh = W.heart;
  if (em) got.push(em + ' ember'); if (rl) got.push(hResN(rl, 'relics')); if (bs && hMatAdd('blacksteel', bs, R.x, R.y - 30)) got.push(bs + ' blacksteel'); if (eh && hMatAdd('emberheart', 1, R.x, R.y - 40)) got.push('an ember-heart crystal');
  E.best = max(E.best | 0, R.depth); E.sealed = (E.sealed | 0) + 1; E.depth = R.depth + 1; E.rift = null; E.riftNext = hTownDay() + 1; HEND.walls = null; TOWN.bkey = ''; G.dirty = true; hCairnRaise(R);   // (9.3: a cairn where it was)
  hFx('ring', R.x, R.y - 10, { life: 40, r: 60, col: '#c58cf2' }); sfx('rite', 0); G.shake = max(G.shake, 5);
  G.banner = { keep: 1, text: 'THE RIFT IS SEALED', sub: 'depth ' + R.depth + '. ' + (got.join(', ') || 'the store had no room for what it held') + '. ' + hRiftNextWords(E.depth), t: 0 };   // (9.3: and what is next)
  hNews('A shadow rift was sealed, depth ' + R.depth + '.', '#c58cf2'); hLog('A shadow rift was sealed at depth ' + R.depth + (got.length ? ': ' + got.join(', ') : '') + '. ' + cap1(hRiftNextWords(E.depth)) + '.', '#c58cf2'); return false;
}
// its broken walls: a ring of black stones, with gaps to come in by (worked out once for each rift)
function hRiftWalls() {
  const R = HS && HS.endg.rift; if (!R) return null; const key = R.x + ',' + R.y; if (HEND.wkey === key && HEND.walls) return HEND.walls;
  const Q = BALANCE_CONFIG.rift, rng = mulberry32(R.seed ^ 0x57414c4c), n = round(TAU * Q.r / 20), gaps = [0, 1, 2].map(i => (i / 3 + rng() * .12) * TAU), gw = Q.gap / Q.r / 2, out = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (gaps.some(g => abs(((a - g + PI * 3) % TAU) - PI) < gw)) continue; out.push({ x: round(R.x + cos(a) * Q.r), y: round(R.y + sin(a) * Q.r * .8), h: 12 + ((rng() * 12) | 0), s: (rng() * 99) | 0 }); }
  HEND.wkey = key; HEND.walls = out; return out;
}
function hEndBlocks() { const W = hRiftWalls(); if (W) for (const q of W) hBlock(q.x - 6, q.y - 4, q.x + 6, q.y); }
function hRiftStone(q) {
  const c = ctx, x = q.x, y = q.y, h = q.h, lean = (q.s % 3) - 1;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 7, y - 1, 14, 2); c.fillStyle = '#16121e'; c.fillRect(x - 5, y - h, 10, h); c.fillStyle = '#2a2236'; c.fillRect(x - 5 + lean, y - h - 3, 6, 4); c.fillRect(x - 5, y - h, 3, h);
  c.fillStyle = '#6a4aa8'; c.fillRect(x + 3, y - h + 2, 1, h - 4); if ((TOWN.t + q.s * 7) % 90 < 45) { c.fillStyle = '#c79bff'; c.fillRect(x - 1, y - h + 4 + (q.s % 5), 1, 2); }
}
function hRiftHeart(R) {
  const c = ctx, t = TOWN.t * .05, x = R.x, y = R.y, sealable = R.st === 'seal';
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 16, y - 2, 32, 4);
  for (let k = 0; k < 7; k++) { const a = t + k * .9, rr = 4 + k * 2; c.fillStyle = k & 1 ? (sealable ? '#c79bff' : '#6a3aa8') : '#1a0f2a'; c.fillRect(round(x + cos(a) * rr * .6) - 2, round(y - 16 + sin(a) * rr * .9) - 2, 4, 4); }
  c.fillStyle = '#0a0612'; c.fillRect(x - 2, y - 26, 4, 22); c.fillStyle = sealable ? '#f3e8ff' : '#9a6be0'; c.fillRect(x - 1, y - 24, 2, 18);
  hRiftSwirl(c, R);   // (9.2: the breath between waves, gathering: 84-rifts.js)
}

// ---------------- the frame, E, each tick ----------------
function hEndList(list, lights, x0, x1, y0, y1) {
  hCairnList(list, x0, x1, y0, y1);   // (9.3: where a rift was sealed, its cairn: 84-rifts.js)
  const R = HS && HS.endg && HS.endg.rift; if (!R || R.x < x0 - 220 || R.x > x1 + 220 || R.y < y0 - 200 || R.y > y1 + 200) return;
  for (const q of hRiftWalls() || []) if (q.x > x0 - 10 && q.x < x1 + 10 && q.y > y0 && q.y < y1 + 30) list.push([q.y, 2, () => hRiftStone(q)]);
  list.push([R.y, 2, () => hRiftHeart(R)]); lights.push([R.x, R.y - 14, R.st === 'seal' ? 90 : 60]);
}
function hEndNear(put) {
  const R = HS && HS.endg && HS.endg.rift, u = HU.cmd; if (!R || !u || abs(R.x - u.x) > 60 || abs(R.y - u.y) > 60) return;
  if (R.st === 'seal') put(R.x, R.y, 30, { label: 'seal the rift', ref: 'rift', hold: BALANCE_CONFIG.rift.seal, h: 28, act: hRiftSeal }, -10);
  else put(R.x, R.y, 30, { label: R.st === 'open' ? 'the rift: depth ' + R.depth : 'the rift: wave ' + R.wave + ' of ' + BALANCE_CONFIG.rift.waves, ref: 'rift:' + R.st, h: 28, act: () => { if (R.st === 'open') { if (!TOWN.ask) hRiftAsk(R); return false; } hSay('Depth ' + R.depth + ': ' + R.mut.map(k => HRIFT_MUT[k].n.toLowerCase() + ' (' + HRIFT_MUT[k].d + ')').join(', ') + '. Clear its waves, then seal its heart.', '#c58cf2'); return false; } }, 4);
}
// darker in a rift of gloom, red under a blood moon (14-view.js asks, over the night); and in a land of EMBER SKIES a red
// light over everything as the day comes and goes, deepest with the sun low, none by noon or in the dead of night (90-flow.js)
const hDuskRed = () => wt('embersky') ? BALANCE_CONFIG.flow.trait.embersky.red * clamp(1 - abs(G.dn - .6) / .4, 0, 1) : 0;
function hEndTint(left, top, vw, vh) {
  const S = HS; if (!S || !S.endg) return; const R = S.endg.rift, u = HU.cmd, red = hDuskRed();
  if (red > .004) { ctx.fillStyle = 'rgba(255,84,38,' + red.toFixed(3) + ')'; ctx.fillRect(left, top, vw, vh); }
  if (S.endg.moon) { ctx.fillStyle = 'rgba(150,16,28,' + (G.dn <= .3 ? .2 : .1) + ')'; ctx.fillRect(left, top, vw, vh); hMoonMark(); }   // (9.5: and a mark over the wraith that makes for the fire: 85-moon.js)
  if (R && R.st !== 'open' && u && R.mut.includes('gloom') && hypot(u.x - R.x, u.y - R.y) < BALANCE_CONFIG.rift.r + BALANCE_CONFIG.rift.mut.gloom.out) { ctx.fillStyle = 'rgba(20,6,40,' + BALANCE_CONFIG.rift.mut.gloom.dark + ')'; ctx.fillRect(left, top, vw, vh); }
}
function hEndTick() { const S = HS; if (!S || !S.endg || S.ended) return; hMoonTick(S); hRiftTick(S); }
// a stronghold has fallen (53-conquest.js hConquer asks): a rift opens even before the town is a beacon
function hEndConquer(s) { if (HS && HS.endg) HS.endg.riftCall = 1; }

// ---------------- rekindling the ember ----------------
function hNrK() { return 1 + ((HS && HS.heir && HS.heir.nr) | 0) * BALANCE_CONFIG.rekindle.nr; }
function hNrScale(u) { const k = hNrK(); if (k !== 1 && u && u.team !== 0) { u.maxhp = round(u.maxhp * k); u.hp = u.maxhp; u.dm *= k; } return u; }
function hHeirLv(k) { return HS && HS.heir && HS.heir.lv ? HS.heir.lv[k] | 0 : 0; }
function hHeirAdd(f) { let n = 0; const H = BALANCE_CONFIG.rekindle.heir; for (const k in H) if (typeof H[k][f] === 'number') n += H[k][f] * hHeirLv(k); return n; }
function hHeirK(f) { let m = 1; const H = BALANCE_CONFIG.rekindle.heir; for (const k in H) if (typeof H[k][f] === 'number') m *= Math.pow(H[k][f], hHeirLv(k)); return m; }
function hHeirKey() { const H = BALANCE_CONFIG.rekindle.heir; return Object.keys(H).map(k => hHeirLv(k)).join(''); }
const HHEIR_N = { stores: ["THE FOUNDERS' STORES", D => D.stock + ' wood, stone and food for every new town'], pack: ["A WAYFARER'S PACK", D => D.carry + ' more in your pack'], blade: ['THE OLD BLADE', D => round(D.dm * 100) + '% harder blows'], hearth: ['THE FIRST HEARTHSTONE', D => 'the fire eats ' + round((1 - D.fuel) * 100) + '% less wood'] };
// (9.8: f, the fire to count it at: LEGACY says what it would be at VI, where the ember is worth the more: rekindle.wait)
function hLegacyNow(f) {
  const S = HS, K = BALANCE_CONFIG.rekindle, L = K.legacy, E = S.endg, taken = S.conq && S.conq.sites ? Object.keys(S.conq.sites).length : 0, fire = f === undefined ? S.fire : f;
  return round((L.fire * fire + L.tier * hTierLv() + L.taken * taken + L.rift * (E.best | 0) + L.moon * (E.moons | 0) + L.days * hTownDay()) * (fire >= K.wait.fire ? K.wait.k : 1) * (1 + ((S.heir.nr | 0) * K.nrLegacy)));
}
function hRekindleWhy() {
  const S = HS; if (S.heir.done) return 'this town has passed its ember on'; if (WORLD.guest || !onlineCanBuild() || hCoOn()) return 'not while others are in the town with you';   // (one rule for every member: the ember is carried on from a town played alone)
  return hEmberRoad() ? '' : hEmberNeed();   // (9.8: the fire at V, a second blood moon at IV, a deep rift sealed, every hall taken, or the Last Hearth cold: 89-peace.js)
}
function hRekindleAsk() {
  const why = hRekindleWhy(); if (why) { sfx('deny'); hSay('The ember cannot be rekindled yet: ' + why + '.', '#ff9a8a'); return; } const S = HS, e = hLegacyNow(), W = BALANCE_CONFIG.rekindle.wait;
  hAsk('REKINDLE THE EMBER?', '#ffb347', ['Hearthhold passes into legend, and its ember is carried into a new realm: a new world. ' + hNrWord() + '.', 'This town is worth ' + e + ' embers, banked with the ' + (S.heir.embers | 0) + ' you have, to buy heirlooms that every realm after keeps.' + (S.fire < W.fire ? ' At ' + HROMAN[W.fire] + ' it would be worth ' + hLegacyNow(W.fire) + '.' : ''), 'This world stays in your list as it is.'],
    [['REKINDLE', () => hRekindleGo()], ['NOT YET', () => { }]]);
}
function hRekindleGo() {
  const S = HS; if (!S || hRekindleWhy()) { sfx('deny'); return false; }
  const H = S.heir, carry = { embers: (H.embers | 0) + hLegacyNow(), nr: (H.nr | 0) + 1, gen: (H.gen | 0) + 1, lv: Object.assign({}, H.lv), mode: S.mode, plans: Object.keys(S.craft.known) };   /* (U: the plans the line has learned go with the heir: 98-craft.js) */
  H.done = 1; G.dirty = true; hLog('The ember of Hearthhold was carried on, into a new realm.', '#ffb347'); saveWorld(true);
  HPEND.mode = carry.mode; HPEND.carry = carry; HPEND.hard = S.hard ? 1 : 0; sfx('quest', 0);   // (the heir's world has as many lives as this one: 63-calm.js)
  createWorld({ name: hRekindleName(carry.gen), seed: '', size: WORLD.size, shape: WORLD.shape, mode: WORLD.mode, skin: G.skin, hearth: 1 });
  return true;
}
function hRekindleName(gen) { const R = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let n = gen + 1, s = ''; for (const [v, l] of R) while (n >= v) { s += l; n -= v; } return (WORLD.name || 'World').replace(/ [IVXL]+$/, '').slice(0, 20) + ' ' + s; }
// a new town with an ember carried into it (61-modes.js hModeFresh asks)
function hEndFresh(S, carry) {
  if (!carry) return; const H = S.heir; H.embers = max(0, carry.embers | 0); H.nr = max(0, carry.nr | 0); H.gen = max(0, carry.gen | 0); H.done = 0;
  for (const k in BALANCE_CONFIG.rekindle.heir) H.lv[k] = clamp((carry.lv && carry.lv[k]) | 0, 0, BALANCE_CONFIG.rekindle.heir[k].cost.length);
  const st = hHeirAdd('stock'); if (st) for (const r of ['wood', 'stone', 'food']) S.stock[r] += st;
  if (Array.isArray(carry.plans)) for (const k of carry.plans) if (HCRAFT[k]) S.craft.known[k] = 1;   // (what the line knew how to build, the heir knows)
}
function hHeirBuy(k) {
  const S = HS, D = BALANCE_CONFIG.rekindle.heir[k], lv = hHeirLv(k), cost = D && D.cost[lv]; if (!D || cost === undefined) { sfx('deny'); return; }
  if ((S.heir.embers | 0) < cost) { sfx('deny'); hSay('That wants ' + cost + ' embers of legacy, and ' + (S.heir.embers | 0) + ' are banked.', '#ff9a8a'); return; }
  S.heir.embers -= cost; S.heir.lv[k] = lv + 1; if (D.stock) for (const r of ['wood', 'stone', 'food']) hAdd(r, D.stock); HWD.gkey = ''; G.dirty = true; sfx('quest', 0);
  hToast(HHEIR_N[k][0] + ' ' + HROMAN[lv + 1], HHEIR_N[k][1](D), '#ffb347', HICON.ember);
}

// ---------------- THE TOWN, LEGACY ----------------
function hLedLegacy(c, x, y, w, h) {
  const S = HS, E = S.endg, two = w >= 380, lw = two ? floor(w * .5) : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w, mk = hModeOf(); let ly = y;
  const para = (s, col, ww, xx, yy) => hQuiet(c, hStop(hSentence(s)), xx + 3, yy, ww - 6, col);   // (6.3: whole, never cut; and no room kept for what goes unsaid)
  hHead(c, x, ly, lw, 'HOW IT IS PLAYED', HUI.gold, HMODE_N[HMODE_K.indexOf(mk)].toLowerCase()); ly += 12; ly += para(HMODE_D[mk], HUI.paper, lw, x, ly) + 4;
  hHead(c, x, ly, lw, 'TRIALS', '#ff9a8a'); ly += 12;
  const nx = hMoonNext(); ly += para('blood moons weathered: ' + (E.moons | 0) + (E.moon ? ' (one is up now)' : nx ? ', the next on day ' + nx : ', none in this way of play'), E.moon ? HUI.bad : HUI.text, lw, x, ly) + 1;
  const R = E.rift, G2 = R && HC.regs[R.reg];
  ly += para(R ? 'a rift, depth ' + R.depth + ', in ' + (G2 ? G2.name : 'the far country') + (R.st === 'seal' ? ': seal it' : R.st === 'on' ? ': wave ' + R.wave : '') : (S.fire >= BALANCE_CONFIG.rift.fire || E.riftCall) ? 'the next rift opens soon, at depth ' + E.depth : 'rifts open once the town is a ' + HFIRE[BALANCE_CONFIG.rift.fire].n.toLowerCase(), R ? '#c58cf2' : HUI.mute, lw, x, ly) + 1;
  ly += para('rifts sealed: ' + (E.sealed | 0) + (E.best ? ', the deepest ' + E.best : ''), E.sealed ? HUI.text : HUI.dim, lw, x, ly) + 3;
  // the ember, and what it buys
  let ry = two ? y : ly + 2; const H = S.heir, why = hRekindleWhy(), step = hEmberStep();
  hHead(c, rx, ry, rw, 'THE EMBER', HUI.ember, (H.gen | 0) ? 'realm ' + ((H.gen | 0) + 1) : 'the first realm'); ry += 12;
  if (H.nr) ry += para('New Realm+' + H.nr + ': the dark is ' + round((hNrK() - 1) * 100) + '% stronger', '#ff9a8a', rw, rx, ry) + 1;
  ry += para('embers banked: ' + (H.embers | 0) + '.  ' + hEmberWorth(), HUI.gold, rw, rx, ry) + 2;   // (9.8: once it can be done, what it is worth now, and at VI: 89-peace.js)
  if (step) ry += para(step, '#ff9a8a', rw, rx, ry) + 2;   // (9.8: the next step, only while no road to it is open)
  hBtn(c, rx + 2, ry, min(rw - 4, 140), 15, H.done ? 'PASSED ON' : 'REKINDLE THE EMBER', hRekindleAsk, { off: !!why, danger: !why, why, tag: 'btn:rekindle', tip: [['REKINDLE THE EMBER', HUI.ember, HICON.ember], ['carry this town\'s ember into a new realm, its embers banked to buy heirlooms', HUI.paper], ...(H.done ? [] : [[hNrWord(), '#ff9a8a']]), [why || 'this world stays in your list', why ? HUI.bad : HUI.dim]] }); ry += 20;   // (9.8: the requirement once: 20-ui.js hBtn adds a why only where the tip has none)
  hHead(c, rx, ry, rw, 'HEIRLOOMS', HUI.gold, 'kept in every realm'); ry += 12;
  for (const k in BALANCE_CONFIG.rekindle.heir) {
    // (6.3: what an heirloom does, whole: the row as tall as its lines. 9.8: its name wraps too, never cut; its price in embers, spelled out on its tip)
    const D = BALANCE_CONFIG.rekindle.heir[k], lv = hHeirLv(k), cost = D.cost[lv], N = HHEIR_N[k], bw = 46, tw = rw - bw - 10, nl = wrapText(N[0] + (lv ? ' ' + HROMAN[lv] : ''), tw), said = N[1](D) + (lv ? ' (x' + lv + ')' : ''), dl = textHushed(said, HUI.mute) ? [] : wrapText(said, tw), rh = max(17, 8 + (nl.length - 1 + dl.length) * 9); if (ry + rh > y + h) break;
    hPlate(c, rx, ry, rw, rh, 'row'); nl.forEach((l, j) => textS(c, l, rx + 4, ry + 1 + j * 9, lv ? HUI.gold : HUI.dim)); dl.forEach((l, j) => drawText(c, l, rx + 4, ry + 9 + (nl.length - 1 + j) * 9, HUI.mute));
    if (!dl.length && inR(rx, ry, tw + 4, rh)) TOWN.tip = [[N[0], HUI.gold], [said, HUI.paper, null, 1]];   // (kept plain, what it does is under the pointer)
    if (cost === undefined) drawText(c, 'ALL', rx + rw - 22, ry + 5, HUI.good); else { const lack = (H.embers | 0) < cost, say = cost + ' embers, of the ' + (H.embers | 0) + ' banked' + (lack ? ': not enough' : ''); hBtn(c, rx + rw - bw - 2, ry + 2, bw, 13, String(cost), () => hHeirBuy(k), { icon: HICON.ember, off: lack, main: !lack, why: lack ? say : '', tag: 'btn:heir ' + k, say: N[0].toUpperCase(), tip: [[N[0], HUI.gold], ...(dl.length || lack ? [] : [[said, HUI.paper, null, 1]]), [say, lack ? HUI.bad : HUI.paper]] }); }
    ry += rh + 2;
  }
}

// ---------------- kept with the town ----------------
function hEndBlank() { return { endg: { moon: 0, moonDay: 0, moonRaid: 0, moons: 0, rift: null, depth: 1, best: 0, sealed: 0, riftNext: 0, riftCall: 0 }, heir: { embers: 0, nr: 0, gen: 0, done: 0, lv: {} } }; }
function hEndLoad(S, d) {
  HEND.horde.length = 0; HEND.wave.length = 0; HEND.walls = null; HEND.wkey = '';
  const e = d.endg; if (e && typeof e === 'object') {
    const E = S.endg; E.moon = e.moon ? 1 : 0; E.moonDay = e.moonDay | 0; E.moons = max(0, e.moons | 0); E.depth = max(1, e.depth | 0); E.best = max(0, e.best | 0); E.sealed = max(0, e.sealed | 0); E.riftNext = max(0, e.riftNext | 0); E.riftCall = e.riftCall ? 1 : 0;
    const R = e.rift, W = BALANCE_CONFIG.rift.waves, h = R ? clamp(R.held | 0, 0, W) : 0; if (R && isFinite(R.x) && isFinite(R.y) && Array.isArray(R.mut)) E.rift = { x: round(+R.x), y: round(+R.y), reg: R.reg | 0, seed: R.seed | 0, depth: max(1, R.depth | 0), st: h >= W ? 'seal' : 'open', wave: h, held: h, mut: R.mut.filter(k => HRIFT_MUT[k]).slice(0, 3) };   // (a rift left in the middle of a fight waits, as one walked away from, with the waves held that were: an old save, none)
    E.cairns = hCairnLoad(e.cairns);   // (9.3: where rifts were sealed: 84-rifts.js. An old save has none)
  }
  const h = d.heir; if (h && typeof h === 'object') { const H = S.heir; H.embers = max(0, h.embers | 0); H.nr = max(0, h.nr | 0); H.gen = max(0, h.gen | 0); H.done = h.done ? 1 : 0; if (h.lv && typeof h.lv === 'object') for (const k in BALANCE_CONFIG.rekindle.heir) H.lv[k] = clamp(h.lv[k] | 0, 0, BALANCE_CONFIG.rekindle.heir[k].cost.length); if (isFinite(h.m4) && h.m4 !== null) H.m4 = max(0, h.m4 | 0); if (isFinite(h.v5) && h.v5 !== null) H.v5 = max(0, h.v5 | 0); }   // (9.8: m4, the moons weathered before the fire stood at IV; v5, the day it first stood at V; an older save counts each from its first tick there: 89-peace.js hEmberMoons)
}
function hEndSave() { const S = HS, E = S.endg, R = E.rift; return { endg: { moon: E.moon, moonDay: E.moonDay, moons: E.moons, depth: E.depth, best: E.best, sealed: E.sealed, riftNext: E.riftNext, riftCall: E.riftCall, rift: R ? { x: R.x, y: R.y, reg: R.reg, seed: R.seed, depth: R.depth, mut: R.mut, held: R.held | 0 } : 0, cairns: hCairns() }, heir: S.heir }; }
