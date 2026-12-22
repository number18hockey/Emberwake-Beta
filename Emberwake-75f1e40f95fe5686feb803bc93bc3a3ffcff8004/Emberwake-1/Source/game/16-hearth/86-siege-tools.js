// ============================================================
//  THE HEARTH: the siege toolkit (4.7). Tools built at home and brought to a stronghold, with the trees' upgrades
//  (46-trees.js: SIEGE CRAFT, MANTLETS, SCALING LADDERS) as improvements on top of them, not in place of them:
//    the ram        built at the saw pit (its card's SIEGE face). E at it: it goes along with you, or stays. Rolled up
//                   to a shut gate of theirs it swings by itself while one of yours stands by it (its crew), and the
//                   gate goes many times faster than to blades. It is a body in the fight: their men come at it, and
//                   its roof turns most of an arrow. Broken up, the saw pit builds another
//    ladders        made at the saw pit and carried (HS.gear.lad). E held at a tower's foot, outside the wall, sets one:
//                   whoever of yours stands at its foot storms the tower faster than from inside (41-castles.js
//                   hCastleBows), and E held there goes over the wall, or back
//    fire pots      made at the bloomery now (BALANCE_CONFIG.siege.pot), and the game says so where it matters
//    the pointing   the siege strip (51-siege.js hSiegeHud) and a stronghold's tooltip (8-panels.js) say what would help
//                   next, in the game's own numbers: how much faster a ram breaks this gate than the blade in your hand
//    a gate broken  their captain shouts down at you, the men of the yard sally out at whoever broke it, and the
//                   heart goes out of the rest: a part of the outlaws behind it run at once (the hurt first), and each
//                   of the others, but the captain, loses BALANCE_CONFIG.siege.sally.mor nerve. An outlaw who breaks and
//                   runs from then on is gone for good, off into the country. The captain and his guard wait at the keep
//  How much of each: BALANCE_CONFIG.siege.ram, .ladder, .sally, .mend, .pot
// ============================================================
const HSR = { u: null };   // the ram's body in the world, while there is one
const hRamCfg = () => BALANCE_CONFIG.siege.ram, hLadCfg = () => BALANCE_CONFIG.siege.ladder;
// the pictures for the card and the tooltips (made the first time they are wanted)
function hToolIc(k) {
  if (HUI_IC[k]) return HUI_IC[k];
  return (HUI_IC[k] = k === 'ram' ? spr(['...rr...', '..rRRr..', '.rRRRRr.', 'iwwwwwww', '.f.ff.f.', '.o....o.'], { r: '#6b4a2a', R: '#8a6644', w: '#c9a46a', i: '#8b8fa5', f: '#553a27', o: '#2a1e14' })
    : spr(['l...l', 'lllll', 'l...l', 'lllll', 'l...l', 'lllll', 'l...l'], { l: '#a8845c' }));
}

// ---------------- kept with the town (1-hearth.js) ----------------
// HS.ram: { x, y, hp, go (it goes along with you) }, or null. A town from before has none
function hRamLoad(d) { const C = hRamCfg(); return d && typeof d === 'object' && isFinite(d.x) && isFinite(d.y) ? { x: +d.x, y: +d.y, hp: clamp(num(d.hp, C.hp), 1, C.hp), go: d.go ? 1 : 0 } : null; }
function hRamSave() { const R = HS.ram; return R ? { x: round(R.x), y: round(R.y), hp: round(R.hp), go: R.go ? 1 : 0 } : 0; }

// ---------------- the ram ----------------
// its body: one of yours, which the warden's brain does not lead and nobody heals, but which their men can burn
function hRamBody(R) {
  const C = hRamCfg();
  return (HSR.u = hUnit({ team: 0, x: R.x, y: R.y, r: 7, hp: R.hp, maxhp: C.hp, spd: C.spd, mass: 8, nerve: 999, mor: 100, arm: C.arm, kit: 'fist', ram: 1, name: 'your ram', blood: '#8a6a44', dieSnd: 'brk', brain: hRamBrain, onHurt: hRamHurt, onDie: hRamDie }));
}
// a tick (41-castles.js hCastlesTick): the body made afresh when the world was (a world opened, a town read back), and
// where it is, kept with the town
function hRamTick() {
  const R = HS && HS.ram; let u = HSR.u;
  if (u && (u.gone || HU.list.indexOf(u) < 0)) u = HSR.u = null;
  if (!R) { if (u) { u.gone = true; HSR.u = null; } return; }
  if (!u) { if (!HC.k) return; u = hRamBody(R); }
  if (!u.dead) { R.x = u.x; R.y = u.y; R.hp = u.hp; }
}
// its mind: at a shut gate of theirs, at it; else, taken along, after the warden (brought on by the road when far behind)
function hRamBrain(u) {
  const R = HS.ram, C = hRamCfg(), c = HU.cmd; if (!R || !c) return;
  const g = hRamGate(u, C);
  if (g) { const [s, K, b, gx, gy] = g, d = hypot(gx - u.x, gy - u.y); u.atGate = 1; if (d > 2.5) hWalkTo(u, gx, gy); if (d > 10) { u.swing = 0; u.crew = 0; } else { u.ang = -PI / 2; hRamSwing(u, s, K, b, C); } return; }   // (jostled a little by those about it, it swings on)
  u.atGate = 0; u.swing = 0; u.crew = 0; if (!R.go || c.st === 'down' || HWD.fall || HWD.in) return;
  const d = hypot(c.x - u.x, c.y - u.y);
  if (d > C.far && !HWD.danger) hRamHop(u, c); else if (d > C.near) hWalkTo(u, c.x, c.y);
}
// the shut gate of theirs it is at, or near enough to go at: [site, castle, gate, where it stands to swing], or null
function hRamGate(u, C) {
  for (const id in HSITE.live) {
    const s = HC.sites[id], K = hCastleOf(s); if (!K || !K.gb) continue; const L = hLandOf(s); if (L.own || L.c) continue;
    for (const b of [K.gb, K.ib]) { if (!b || b.open || hCastleGateHp(s, K, b === K.ib) <= 0) continue; const gx = (b.x0 + b.x1) / 2, gy = b.y1 + 9; if (hypot(gx - u.x, gy - u.y) < C.reach) return [s, K, b, gx, gy]; }
  }
  return null;
}
// a swing, every `every` ticks while one of yours stands by it: the gate feels it through the gate's own rule
// (41-castles.js hCastleGateHurt: all of it on logs, most of it on stone, SIEGE CRAFT twice)
function hRamSwing(u, s, K, b, C) {
  let crew = 0; hNear(u.x, u.y, C.crew, o => { if (!crew && o !== u && o.team === 0 && hAlive(o) && !o.ram && hypot(o.x - u.x, o.y - u.y) < C.crew) crew = 1; });
  u.crew = crew; if (!crew) { u.swing = max(0, (u.swing | 0) - 2); return; }
  if ((u.swing = (u.swing | 0) + 1) < C.every) return; u.swing = 0; u.hitT = HU.t;
  const x = (b.x0 + b.x1) / 2; hCastleGateHurt(b, C.dmg, u); hFx('dust', x, b.y1 + 2, { life: 14 }); hFx('spark', x, b.y0 - 6, { life: 8 });
  if (u.onScreen) { sfx('brk', 70); G.shake = max(G.shake, 2); }
}
// brought on by the road: set down behind the warden, on open ground
function hRamHop(u, c) {
  for (let i = 0; i < 8; i++) { const a = atan2(u.y - c.y, u.x - c.x) + i * .8, x = c.x + cos(a) * 30, y = c.y + sin(a) * 30; if (hInCountry(x, y, 8) && !hFree(x, y, u.r, 0)) { u.x = u.px = x; u.y = u.py = y; u.path = null; u.lp = null; return; } }
}
// (its roof: an arrow, or a bolt from a tower, does `arrow` of its harm. Those of yours close in beside it, its crew,
// are under it too as far as the towers' bolts go: 41-castles.js hCastleBows)
function hRamHurt(v, a, dmg) { if (dmg > 0 && a && (a.tower || (HKIT[a.kit] && HKIT[a.kit].range))) v.hp = min(v.maxhp, v.hp + dmg * (1 - hRamCfg().arrow)); }
function hRamRoof(o) { const u = HSR.u, C = hRamCfg(); return u && !u.dead && o && o.team === 0 && o !== u && hypot(o.x - u.x, o.y - u.y) < C.roof ? C.arrow : 1; }
function hRamDie(u) { HS.ram = null; HSR.u = null; u.gone = true; hFx('burst', u.x, u.y - 8, { life: 24 }); hFx('puff', u.x, u.y - 4, { life: 30, r: 14 }); hSay('Your ram is broken up. The saw pit can build another.', '#ff9a8a'); G.dirty = true; }
// where it is, in words
function hRamWhere() {
  const R = HS.ram; if (!R) return ''; if (hAtHome(R.x) && abs(R.y - 184) < 160) return 'it is in the town';
  let best = null, bd = 420; for (const s of HC.sites || []) { const d = hypot(s.x - R.x, s.y - R.y); if (d < bd) { bd = d; best = s; } } return best ? 'it is out by ' + hSiteName(best) : 'it is out in the country';
}
// how fast a gate goes, in its points a second: to the blade in the warden's hand (its swing, the gate's feel for it) and
// to a ram (its swing and feel), SIEGE CRAFT for both. wood: a gate of logs. (The warden's three-blow round swings a
// little faster than one blow's wind and rest: .92 of it, with a breath between)
function hGateRates(wood) {
  const u = HU.cmd, C = hRamCfg(); if (!u) return [1, 1]; const K = HKIT[u.kit] || HKIT.fist;
  const blade = K.dmg * u.dm * (K.heavy ? 1.6 : 1) * hGateK(u, wood) * hTreeRamK(u) * 60 / ((K.wind + K.rec) * .92 + 4);
  return [blade, C.dmg * (wood ? 1 : C.stone) * hTreeRamK({ team: 0 }) * 60 / C.every];
}
const hRamTimes = wood => { const [b, r] = hGateRates(wood); return max(1, round(r / max(.01, b))); };
// what it does, in a line for the saw pit's card
function hRamWords() { const u = HU.cmd, n = hRamTimes(1), bl = u && u.kit === 'sword' ? 'sword' : 'blade'; return 'rolled up to a stronghold\'s gate, it breaks a gate of logs ' + n + ' times as fast as your ' + bl + ' (stone a little slower), and swings as long as one of yours stands by it. E at it: it goes along with you, or stays'; }

// ---------------- built at the saw pit ----------------
function hRamWhy() { const C = hRamCfg(); return HS.ram ? 'you have one: ' + hRamWhere() : !hKindOn('sawmill') ? 'needs a saw pit' : hLack(C.c) ? 'not enough ' + hLack(C.c) : ''; }
function hRamBuild() {
  if (hRamWhy()) { sfx('deny'); return false; } const C = hRamCfg(), k = hKindOn('sawmill'), [mx, by] = hLotAt(k); let at = [mx, by + 16];
  for (const [ox, oy] of [[0, 16], [0, 26], [20, 18], [-20, 18], [0, 36], [34, 22], [-34, 22]]) if (!hFree(mx + ox, by + oy, 7, 0)) { at = [mx + ox, by + oy]; break; }
  hPay(C.c); HS.ram = { x: at[0], y: at[1], hp: C.hp, go: 0 }; hRamTick(); sfx('craft', 0); hFx('puff', at[0], at[1] - 4, { life: 24, r: 12 });
  hSay('A ram is knocked together at the saw pit. E at it, and it goes along with you; at a shut gate of theirs it swings while one of yours stands by it.', '#7ddc6f'); G.dirty = true; return true;
}
function hLadMake() { const D = hLadCfg(), g = HS.gear; if ((g.lad | 0) >= D.most || hLack(D.c)) { sfx('deny'); return; } hPay(D.c); g.lad = (g.lad | 0) + 1; sfx('craft', 0); hSay('A ladder, lashed together. You carry ' + g.lad + '.', '#7ddc6f'); G.dirty = true; }
// where fire pots are made, by name: the forge level that makes them, and the face of its card (4.7)
function hPotWhere() { const f = HB.forge.lv[HGEAR_POT.forge - 1]; return 'made at the ' + f.n.toLowerCase() + (hForgeLv() >= HGEAR_POT.forge ? ': its card, ARMS' : ', the first forge (' + hCostWords(f.c) + ')'); }
// what the saw pit makes for a siege, as the forge's ARMS rows (8-panels.js hCardArms)
function hSiegeKit() {
  const C = hRamCfg(), D = hLadCfg(), g = HS.gear, lack = c => hLack(c) ? 'not enough ' + hLack(c) : '';
  return [{ n: 'A RAM', ic: hToolIc('ram'), c: C.c, why: hRamWhy(), d: hRamWords(), go: hRamBuild, lab: 'BUILD' },
    { n: 'A LADDER', ic: hToolIc('ladder'), c: D.c, why: (g.lad | 0) >= D.most ? 'you carry all you can' : lack(D.c), go: hLadMake, lab: 'MAKE',
      d: 'carried. E held at a tower\'s foot, outside a stronghold\'s wall, sets it: from its foot the tower is taken ' + D.k + ' times as fast, and you can climb over the wall. you carry ' + (g.lad | 0) + ' of ' + D.most }];
}
// the saw pit's two faces on its card: its work, and the siege toolkit (8-panels.js hCardLot)
function hCardSawTabs(c, x, y, w, tab) {
  ['WORK', 'SIEGE'].forEach((t, i) => { const bx = x + w - 21 - (2 - i) * 43; hBtn(c, bx, y + 6, 41, 11, t, () => { HCARD.stab = i; sfx('ui'); }, { on: tab === i, tag: 'btn:saw ' + t, tip: i ? [['SIEGE', HUI.gold, hToolIc('ram')], ['a ram and ladders, for a stronghold\'s gate and towers', HUI.dim]] : [['WORK', HUI.gold, HUI_IC.hammer], ['its sawyers: their hands and what they make', HUI.dim]] }); });
}
function hCardSiege(c, tx, ly, tw) {
  const list = hSiegeKit(), rh = 14, bw = 40;
  list.forEach((o, i) => {
    const ry = ly + i * rh, cw = hCostW(o.c), nw = tw - bw - cw - 24, tip = [[o.n, HUI.gold, o.ic], ...wrapText(o.d, 190).map(l => [l, HUI.paper])];
    if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(tx - 3, ry - 1, tw + 2, rh); }
    c.globalAlpha = o.why ? .55 : 1; c.drawImage(o.ic, tx, ry + 2); c.globalAlpha = 1; drawText(c, touchFitLabel(o.n, nw), tx + 11, ry + 3, o.why ? HUI.dim : HUI.gold);
    hCostRow(c, o.c, tx + tw - bw - 6 - cw, ry + 3, false);
    hBtn(c, tx + tw - bw, ry, bw, rh - 2, o.lab, o.go, { off: !!o.why, main: !o.why, why: o.why, cost: o.c, tag: 'btn:make ' + o.n, tip });
    if (inR(tx - 3, ry - 1, tw - bw - 4, rh)) TOWN.tip = [...tip, ...(o.why ? [[o.why, HUI.bad]] : [])];
  });
  const y3 = ly + list.length * rh + 2; c.drawImage(HUI_IC.fire, tx, y3 + 1); drawText(c, touchFitLabel('fire pots: ' + hPotWhere(), tw - 12), tx + 11, y3 + 2, HUI.mute);   // (and the rest of the toolkit, where it is made)
}

// ---------------- ladders at a stronghold's towers ----------------
// each tower's ladder: [its state (V.tw, V.gw: 41-castles.js hCastleBows), its foot outside the wall, the foot of the
// climb inside, its name]. The gatehouse's two bows share one ladder, beside the gate
function hLadSpots(K, V) {
  const out = [];
  K.towers.forEach((t, i) => { const T = V.tw[i]; if (!T) return; let dx = t.x - K.x, dy = t.y - K.y; const d = hypot(dx, dy) || 1; dx /= d; dy /= d; out.push([T, t.x + dx * 24, t.y + dy * 20, t.x - dx * 18, t.y - dy * 16, t.nm]); });   // (its foot clear of the tower's own footing, where a body can stand)
  if (K.gate.bows.length && V.gw && V.gw[0]) out.push([V.gw[0], K.gate.x - 24, K.yS + 12, K.gate.x - 24, K.yS - 14, 'gatehouse']);
  return out;
}
function hLadSet(s, T, x, y, nm) {
  const g = HS.gear, V = HSITE.live[s.id]; if (!(g.lad > 0)) { sfx('deny'); return; } g.lad--;
  for (const q of nm === 'gatehouse' && V && V.gw ? V.gw : [T]) q.lad = [x, y];
  sfx('thud', 0); hSay('A ladder against the ' + nm + '. Stand at its foot and it is taken ' + hLadCfg().k + ' times as fast; hold ' + hKeyE() + ' there to go over the wall.', '#e9dcc0'); hCastleAlarm(s, HU.cmd, 1); G.dirty = true;
}
function hLadClimb(x, y) {
  const c = HU.cmd;
  for (const [ox, oy] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [8, 8], [-8, 8], [8, -8], [-8, -8]]) if (!hFree(x + ox, y + oy, c.r, 0)) { c.x = c.px = x + ox; c.y = c.py = y + oy; c.path = null; c.lp = null; c.mx = null; sfx('thud', 0); return; }
  sfx('deny');
}

// ---------------- what the warden can do (17-sites.js hSiteNear) ----------------
function hToolsNear(put) {
  const c = HU.cmd, R = HS.ram, u = HSR.u, D = hLadCfg();
  if (R && u && hAlive(u)) put(u.x, u.y - 4, 26, { label: R.go ? 'leave the ram here' : 'take the ram along', ref: 'ram', h: 18, act: () => { R.go = R.go ? 0 : 1; sfx('ui'); hSay(R.go ? 'The ram rolls after you. At a shut gate of theirs it swings while one of yours stands by it.' : 'The ram stays here.', '#e9dcc0'); G.dirty = true; } }, 4);
  for (const id in HSITE.live) {
    const s = HC.sites[id], K = hCastleOf(s), V = HSITE.live[id]; if (!K || !V.tw) continue; const L = hLandOf(s); if (L.own) continue; const inside = hCastleIn(K, c.x, c.y);
    for (const [T, sx, sy, ix, iy, nm] of hLadSpots(K, V)) {
      const out = hypot(c.x - sx, c.y - sy), inn = hypot(c.x - ix, c.y - iy);
      if (T.lad) { if (!inside && out < D.reach) put(sx, sy, D.reach, { label: 'climb the ladder, over the wall', ref: 'lc' + id + nm, hold: D.climb, h: 30, act: () => hLadClimb(ix, iy) }); else if (inside && inn < D.reach) put(ix, iy, D.reach, { label: 'climb back over the wall', ref: 'lb' + id + nm, hold: D.climb, h: 30, act: () => hLadClimb(sx, sy) }); }
      else if (!T.down && !L.c && (HS.gear.lad | 0) > 0 && !inside && out < D.reach) put(sx, sy, D.reach, { label: 'set a ladder against the ' + nm, ref: 'ls' + id + nm, hold: D.hold, h: 30, act: () => hLadSet(s, T, sx, sy, nm) });
    }
  }
}

// ---------------- a gate broken through (41-castles.js hCastleGateHurt) ----------------
// their captain shouts down at you; and (the outer gate) the men of the yard sally out at whoever broke it, the captain
// and his guard wait at the keep (minding only who comes near it inside the walls), and the heart goes out of the rest:
// a part of the outlaws run at once, the hurt first, and the others are shaken (outnumbered where they stand, they break
// and run: 12-units.js hMorale). An outlaw who runs from a broken gate does not come back: he makes for the country and
// is gone (hGateRun). Not all of them out at once, nor all of them to the last man: that was more than any fair army
// could meet (a scripted siege, tests/hearth/siegetools.py: the warden down within seconds of the gate falling, every
// time, with the shaken men's nerve back in two seconds and the captain out at the gate with them)
const HGATE_TAUNT = [['COME IN, THEN!', 'Come in, then. The yard is narrow, and so are the graves in it.'], ['THROW THEM BACK!', 'The yard, out! Throw them back from the gate!'], ['INTO MY HANDS!', 'You have broken a door. Now come and break me.']];
function hGateFall(s, K, inner) {
  const V = HSITE.live[s.id], L = hLandOf(s), SA = BALANCE_CONFIG.siege.sally; if (!V || !V.k || L.own || L.c) return;
  const cap = V.units.find(u => (u.capS || u.cap) && hAlive(u)), w = HGATE_TAUNT[(s.seed + (inner ? 1 : 0)) % HGATE_TAUNT.length];
  if (cap) { hBark(cap, w[0], '#ff9a8a'); hSay((cap.name || 'Their captain').split(',')[0] + ': "' + w[1] + '"', '#ff9a8a'); }
  if (inner) return; let n = 0; const keep = V.sq.find(q => q.wb && q.wb.role === 'keep'), men = V.units.filter(u => hAlive(u) && u !== cap && u.sq !== keep);
  for (const u of V.units) if (hAlive(u) && u !== cap) { u.mor = max(0, u.mor - SA.mor); if (s.kind === 'camp') u.onRout = hGateRun; }
  if (s.kind === 'camp') men.sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp || a.ci - b.ci).slice(0, round(men.length * SA.run)).forEach(hGateRun);   // (the morale check: the hurt first)
  for (const q of V.sq) {
    const W = q.wb; if (!W || q.gone) continue;
    if (W.role === 'keep') { const P = W.post; W.see = W.leash = SA.keep; q.field = o => hCastleIn(K, o.x, o.y) && hypot(o.x - P[0], o.y - P[1]) < SA.keep; continue; }   // (the captain waits for you at his keep: into his hands)
    if (W.role !== 'yard' || !q.units.some(hAlive)) continue;
    W.post = [K.gate.x + ((n % 3) - 1) * 18, K.yS + SA.out, PI / 2]; W.leash = SA.r + 60; W.see = SA.r; W.patrol = null; W.sally = 1; q.field = o => hypot(o.x - K.gate.x, o.y - K.yS) < SA.r; q.pace = 1; if (W.st === 'guard' || W.st === 'home') W.st = 'idle'; n++;
  }
  if (n) { sfx('wardrum', 0); hSay('They come out of the broken gate at you!', '#ff9a8a'); }
}
// an outlaw who breaks while his gate lies broken: out of the gate and off into the country, and gone once he is far
// enough (out of the place's count: 17-sites.js hSitesTick; kept so: 41-castles.js hCastleKeep)
function hGateRun(u) { u.flee = 0; u.desert = 1; u.tgt = null; u.brain = hGateRunBrain; hBark(u, 'RUN!', '#ff9a8a'); }
function hGateRunBrain(u) {
  const s = HC.sites[u.site], K = s && hCastleOf(s), c = HU.cmd; if (!K) { u.gone = true; return; }
  if (hypot(u.x - K.x, u.y - (K.yN + K.yS) / 2) > BALANCE_CONFIG.siege.sally.far) { u.gone = true; hFx('puff', u.x, u.y - 6, { life: 16, r: 8 }); return; }
  if (hCastleIn(K, u.x, u.y)) { hWalkTo(u, K.gate.x, K.yS + 30, 1.1); return; }
  // (out: away from the place, and from the warden too while it is close, but never back in at the gate)
  const my = (K.yN + K.yS) / 2, fa = atan2(u.y - my, u.x - K.x), ca = c && hypot(c.x - u.x, c.y - u.y) < 80 ? atan2(u.y - c.y, u.x - c.x) : fa;
  let a = atan2(sin(fa) + sin(ca) * .6, cos(fa) + cos(ca) * .6); if (hCastleIn(K, u.x + cos(a) * 30, u.y + sin(a) * 30)) a = fa;
  hWalkTo(u, u.x + cos(a) * 80, u.y + sin(a) * 80, 1.1);
}

// ---------------- what would help (51-siege.js hSiegeHud, 8-panels.js) ----------------
// the next thing of the toolkit that would help against this place, in a line: [words, colour], or null
function hSiegeKitHint(s, K, V, L) {
  const g = hCastleGateHp(s, K, false), wood = !!HCT[K.tier].timber, u = HSR.u, R = HS.ram, n = hRamTimes(wood), B = hSiegeBar(K);
  if (g > 0) {
    const near = u && hAlive(u) && hypot(u.x - K.gate.x, u.y - K.yS) < 260;
    if (!R) return ['a ram would break this gate ' + (n === 2 ? 'twice' : n + ' times') + ' as fast: build one at the saw pit', HUI.gold];
    if (!near) return ['your ram would break this gate ' + (n === 2 ? 'twice' : n + ' times') + ' as fast: bring it (E at it)', HUI.gold];
    if (u.atGate && !u.crew) return ['the ram swings only with one of yours beside it', '#ff9a8a'];
  }
  const bows = (V.tw || []).concat(V.gw || []), up = bows.some((T, i) => !T.down && (i < K.towers.length ? K.towers[i].bow : 1));
  if (up && !(HS.gear.lad > 0) && !bows.some(T => T.lad)) return ['ladders from the saw pit: a tower is taken from one ' + hLadCfg().k + ' times as fast', '#e9dcc0'];
  if (up && HS.gear.lad > 0 && !bows.some(T => T.lad)) return ['set a ladder at a tower\'s foot, outside the wall (E held)', '#e9dcc0'];
  if (B && !L.bf && !(HS.gear.pots > 0)) return ['fire pots set its ' + hSiegeBarN(K) + ' alight: ' + hPotWhere(), '#ffb04a'];
  return null;
}
// a stronghold under the mouse, out in the country: what it is, how its gate stands, and what would help
function hCastleTipAt(x, y) {
  if (!HC.castles || !HC.sites) return null;
  for (const id in HC.castles) {
    const K = HC.castles[id]; if (x < K.x0 - 8 || x > K.x1 + 8 || y < K.yN - 34 || y > K.yS + 14) continue; const s = HC.sites[id], L = hLandOf(s), g = hCastleGateHp(s, K, false);
    const out = [[hSiteName(s).toUpperCase(), L.own ? '#7ddc6f' : HUI.gold, hToolIc('ram')]];
    if (L.own) { out.push(['yours: a cart comes home from it each morning', HUI.dim]); return out; }
    if (L.c) { out.push(['quiet: nobody holds it' + (s.kind === 'camp' ? '. raise your banner by its fire' : ''), HUI.dim]); return out; }
    out.push(['a ' + K.tier + ': its gate ' + (g > 0 ? round(g * 100) + '% whole' : 'broken through') + (HCT[K.tier].timber ? ', of logs' : ', of stone'), HUI.paper]);
    const V = HSITE.live[id]; if (V && V.k) { const h = hSiegeKitHint(s, K, V, L); if (h) out.push(h); } else if (g > 0) { const n = hRamTimes(!!HCT[K.tier].timber); out.push([(HS.ram ? 'your ram' : 'a ram') + ' would break this gate ' + (n === 2 ? 'twice' : n + ' times') + ' as fast' + (HS.ram ? '' : ': build one at the saw pit'), HUI.gold]); }
    return out;
  }
  return null;
}

// ---------------- the pictures (17-sites.js hSitesList) ----------------
function hToolsList(list, x0, x1, y0, y1) {
  const u = HSR.u; if (u && !u.dead && !u.gone && u.x > x0 - 20 && u.x < x1 + 20 && u.y > y0 - 10 && u.y < y1 + 30) list.push([u.y, 2, () => hRamDraw(ctx, u)]);
  for (const id in HSITE.live) {
    const V = HSITE.live[id], K = hCastleOf(HC.sites[id]); if (!K || !V.tw) continue;
    K.towers.forEach((t, i) => { const T = V.tw[i]; if (T && T.lad) list.push([T.lad[1], 2, () => hLadDraw(ctx, T.lad[0], T.lad[1], t.x + t.top[0], t.y + t.top[1] + 4)]); });
    const T = V.gw && V.gw[0], b = K.gate.bows[0]; if (T && T.lad && b) list.push([T.lad[1], 2, () => hLadDraw(ctx, T.lad[0], T.lad[1], b[0], b[1] + 6)]);
  }
}
// a ram: a roof of hides on a frame of timber on four wheels, the log hung under it. Going along, the log points the way
// it goes; at a gate it points up at it, drawn back as it is drawn up and forward as it lands
function hRamDraw(c, u) {
  const X = round(u.x), Y = round(u.y), f = u.atGate ? 0 : u.face || 1, C = hRamCfg(), sw = u.atGate && u.crew ? (u.swing | 0) / C.every : 0, hit = HU.t - (u.hitT | 0) < 8;
  c.fillStyle = 'rgba(10,7,20,.26)'; c.fillRect(X - 11, Y - 1, 23, 2);
  c.fillStyle = '#2a1e14'; for (const wx of [-9, 6]) { c.fillRect(X + wx, Y - 4, 4, 4); c.fillRect(X + wx + 1, Y - 9, 3, 3); }
  c.fillStyle = '#553a27'; c.fillRect(X - 9, Y - 14, 2, 10); c.fillRect(X + 7, Y - 14, 2, 10); c.fillRect(X - 9, Y - 6, 18, 2);
  if (f) { const back = X - f * 7, head = X + f * (12 + (hit ? 3 : 0) - round(sw * 4)); c.fillStyle = '#a8845c'; c.fillRect(min(back, head), Y - 11, abs(head - back), 3); c.fillStyle = '#6e4d33'; c.fillRect(min(back, head), Y - 9, abs(head - back), 1); c.fillStyle = '#8b8fa5'; c.fillRect(head - (f > 0 ? 0 : 3), Y - 12, 3, 5); }
  for (let i = 0; i < 7; i++) { const w = round(3 + i * 1.2); c.fillStyle = i === 0 ? '#3d2a1e' : i & 1 ? '#7a5636' : '#8a6644'; c.fillRect(X - w, Y - 20 + i, w * 2 + 1, 1); }
  c.fillStyle = '#3d2a1e'; c.fillRect(X - 10, Y - 13, 21, 1);
  if (!f) { const hy = Y - 24 - (hit ? 4 : 0) + round(sw * 4); c.fillStyle = '#a8845c'; c.fillRect(X - 1, hy, 3, Y - 18 - hy); c.fillStyle = '#8b8fa5'; c.fillRect(X - 2, hy - 2, 5, 3); }
  if (u.flash > 2) { c.globalAlpha = .5; c.fillStyle = '#fff'; c.fillRect(X - 10, Y - 20, 21, 16); c.globalAlpha = 1; }
  if (u.hp < u.maxhp) { const k = clamp(u.hp / u.maxhp, 0, 1); c.fillStyle = 'rgba(10,7,20,.75)'; c.fillRect(X - 9, Y - 30, 18, 3); c.fillStyle = k > .35 ? '#7ddc6f' : '#ff6b6b'; c.fillRect(X - 8, Y - 29, round(16 * k), 1); }
}
function hLadDraw(c, fx, fy, tx, ty) {
  const n = max(2, round(hypot(tx - fx, ty - fy) / 3));
  for (let i = 0; i <= n; i++) { const k = i / n, x = round(lerp(fx, tx, k)), y = round(lerp(fy, ty, k)); c.fillStyle = '#6b4a2a'; c.fillRect(x - 2, y, 1, 2); c.fillRect(x + 2, y, 1, 2); if (!(i & 1)) { c.fillStyle = '#a8845c'; c.fillRect(x - 1, y, 3, 1); } }
}
// a tooltip of your ram (8-panels.js hUnitTip)
function hRamTip(q) {
  const R = HS.ram, k = q.hp / q.maxhp;
  return [['YOUR RAM', '#9bcc68', hToolIc('ram')], [q.atGate ? (q.crew ? 'at their gate, swinging' : 'at their gate: it swings only with one of yours beside it') : R && R.go ? 'it goes along with you' : 'it stays where it is', HUI.paper],
    [round(k * 100) + '% whole', k > .5 ? HUI.dim : HUI.bad], [(mobileDevice ? 'touch it' : 'E at it') + ': ' + (R && R.go ? 'leave it' : 'take it along'), HUI.mute]];
}
