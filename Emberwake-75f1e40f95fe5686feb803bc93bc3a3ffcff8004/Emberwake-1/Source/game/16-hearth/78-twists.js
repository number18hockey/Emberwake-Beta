// ============================================================================
//  THE HEARTH: raids with a decision in them (brief 4.9), and the borders of your land (4.10).
//  Once the town has stood two raids, and has a wall, some of the raids the director sends bring one twist, never the
//  same twice running (BALANCE_CONFIG.twists):
//    RAM   a ram rolls up to a shut gate with two to push it, and breaks it in a time that is said: go out and burn it
//    GRAB  two quick ones slip in by an open road, take somebody of yours and run: catch the one who carries them
//    SITE  a few go round for your mine, or an outpost, outside the walls while the band comes on: ride out, or lose it
//    DUEL  their champion halts the band and calls you out: meet them alone (the chance is said, and what losing costs),
//          or refuse, and the whole band comes on with them. In a shared town they call out everybody in it, and whoever
//          takes it up first is the one who goes (99-questions.js)
//  Each is said by a banner or a card made from what is so, with a line in the chronicle, and marked where it is by the
//  one amber '!' of the corner map and the map (hTroubleAt); whoever is carried off is seen over the shoulder of the one
//  who has them (hSlungDraw). The borders: a line as you leave your land, and a horn and a line as you come close to a
//  rival's hall (BALANCE_CONFIG.envoy.border).
//  Hooks: 7-raids.js hRaidStart (hTwistPick) and hRaidOut (hTwistOut); 63-director.js hEnvoyTick (hTwistTick) and
//  hRaidAfter (hTwistAfter); 15-warden.js hNearScan (hTwistNear); 14-view.js (hTwistList); 13-figures.js hUnitDraw
//  (hSlungDraw); 8-panels.js hMiniDraw and 97-map.js hMapView (hTroubleAt); 18-wartable.js hMissionBegin.
// ============================================================================
const HTWC = () => BALANCE_CONFIG.twists;
// (site: a band at a holding outside the walls, which outlives the raid that sent it; ram: the ram, burned or not, lies a
// while after; force: the tests ask for one by name; ring, land: the border's words, each said once as it is crossed)
const HTW = { site: null, ram: null, force: '', ring: {}, land: -1 };
function hTwistBegin() { HTW.site = null; HTW.ram = null; HTW.force = ''; HTW.ring = {}; HTW.land = -1; }
// a road a thief can come in by: no gate stands on it, and no stronghold of yours holds it
const hRoadOpen = sd => !hGateUp(sd) && !hFlankHeld(sd);
const hTwistOpen = R => hRoadOpen(-R.side) ? -R.side : hRoadOpen(R.side) ? R.side : 0;
// a holding of yours outside the walls a band could go round for: your mine, or an outpost; the one nearest their hall
function hTwistSiteFor(rv) {
  const S = HS, h = HC.sites[rv.site]; if (!h) return null; let best = null, bd = 1e9;
  for (const s of HC.sites) { if (s.kind !== 'mine' || !hLandOf(s).own) continue; const d = hypot(s.x - h.x, s.y - h.y); if (d < bd) { const sp = hSiteParts(s).spot; bd = d; best = { kind: 'mine', id: s.id, tx: sp[0], ty: sp[1] }; } }
  if (S.post) for (const p of S.post.list) { const d = hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = { kind: 'post', p, tx: p.x, ty: p.y + 12 }; } }
  return best;
}
const hTwistSiteName = P => { const R = hRegAt(P.tx, P.ty); return (P.kind === 'mine' ? 'your mine' : 'your outpost') + (R && HS.seen[R.id] ? ' in ' + R.name : ''); };
// somebody of yours (the warden, a soldier, a beast of yours) within r of a point
function hYoursNear(x, y, r) { let k = false; hNear(x, y, r, o => { if (!k && o.team === 0 && hAlive(o) && hypot(o.x - x, o.y - y) < r) k = true; }); return k; }

// ---------------- which, and when ----------------
// a raid is on the road (7-raids.js hRaidStart): whether it brings a twist, and which. Only the raids the director sends
// (R.free), and not the moon's own
function hTwistPick(R) {
  const S = HS, C = HTWC(), rv = S.rivals[R.ri], force = HTW.force; HTW.force = '';
  if (!rv || !(R.free || force)) return;
  if (!force && (S.raids < C.from || hWallLv() < 1 || Math.random() >= C.p || (S.endg && S.endg.moon))) return;
  const g = R.groups[0], comp = g.comp, ties = hTies(), site = hTwistSiteFor(rv);
  const can = { ram: (R.k === 'assault' || R.k === 'pincer') && hGateUp(R.side) && comp.length >= 5, grab: R.k !== 'probe' && S.folk.length > C.grab.folk && !!hTwistOpen(R) && comp.length >= 4,
    site: !!site && comp.length >= C.site.n + 3, duel: (R.k === 'assault' || R.k === 'pincer') && comp.includes('captain') };
  const L = force ? (can[force] ? [force] : []) : Object.keys(can).filter(k => can[k] && k !== ties.tw); if (!L.length) return;
  const k = fpick(L), T = R.tw = { k, st: 'wait', t: 0, side: R.side }; ties.tw = k;
  // (two of the band go round as snatchers, in their place; a few go for the holding, and are no longer the band's)
  if (k === 'grab') { T.n = 0; for (let i = comp.length - 1; i >= 0 && T.n < C.grab.n; i--) if (comp[i] !== 'captain') { comp.splice(i, 1); T.n++; } }
  if (k === 'site') { const out = []; for (let i = comp.length - 1; i >= 0 && out.length < C.site.n; i--) if (comp[i] !== 'captain' && comp[i] !== 'torch' && comp[i] !== 'thief') out.push(comp.splice(i, 1)[0]); R.n0 -= out.length; hSiteSend(R, rv, site, out); T.st = 'on'; }
}
// a band comes out on the field (7-raids.js hRaidOut, before it is made): the ram and its crew come with the first; a
// champion who had not yet called you out never will; the snatchers slip in now at the latest
function hTwistOut(R, g, hx, hy) {
  const T = R.tw; if (!T || g !== R.groups[0]) return;
  if (T.k === 'ram' && T.st === 'wait') hRamMake(R, g, hx, hy);
  else if (T.k === 'duel' && T.st === 'wait') T.st = 'none';
  else if (T.k === 'grab' && T.st === 'wait') hGrabIn(R, T);
}
// each tick (63-director.js hEnvoyTick): the twist of the raid on, a band at a holding, the ram, and the borders
function hTwistTick() {
  const S = HS; if (!S) return; const R = S.raid, T = R && R.tw;
  if (T && R.st !== 'end') { T.t++; if (T.k === 'grab') hGrabTick(R, T); else if (T.k === 'duel') hDuelTick(R, T); }
  if (HTW.ram) hTwRamTick(HTW.ram);
  if (HTW.site) hSiteTick(HTW.site);
  if (HU.t % 15 === 0) hTwistBorder();
}
// one of a twist's people with no band about them: whoever comes near is fought, else on to the fire; when it is over,
// home the way they came, and gone once there
function hTwistLone(u, hx, hy, sd) {
  const R = u.raid; if (R && (R.leaving || R.sacked || R.paid || R.routed || R.called)) { if (hWalkTo(u, hx, hy, 1.1)) { u.gone = true; R.fled++; } return; }
  const f = hFoeNear(u, 200); if (f) { hFight(u, f); return; } hWalkTo(u, hMid() + sd * 28, HPLAN.walk, 1);
}

// ---------------- the ram ----------------
function hRamMake(R, g, hx, hy) {
  const S = HS, C = HTWC().ram, rv = S.rivals[R.ri], T = R.tw, sd = g.side, crew = [];
  for (const want of ['shield', 'brute', 'spear']) for (let i = g.comp.length - 1; i >= 0 && crew.length < C.crew; i--) if (g.comp[i] === want) crew.push(g.comp.splice(i, 1)[0]);
  if (!crew.length || !hGateUp(sd)) { g.comp.push(...crew); T.st = 'none'; return; }
  const bx = hGateX(sd) + sd * 18, x = bx + sd * clamp(abs(g.x - hGateX(sd)), 250, 600), M = HTW.ram = { R, sd, x, y: 184, px: x, bx, st: 'roll', bt: 0, crew: [], hx, hy, burnT: 0, hitT: -99 };
  T.st = 'on'; T.ram = M;
  crew.forEach((cls, i) => { const u = hRaider(cls, x + sd * 16, 184 + (i ? 7 : -7), 3 + R.ri, rv.col, rv.str, R.tier, { raid: R, onDie: hRaiderDie, name: rv.n + "'s " + cls, ang: sd > 0 ? PI : 0, brain: hRamCrew, ram: M }); M.crew.push(u); R.units.push(u); });
  const sw = hSideW(sd), say = () => 'it breaks the gate in about ' + hRamEta(M) + ' s. go out and burn it: hold ' + hKeyE() + ' by it';
  const re = B => { if (HTW.ram !== M || !hRamUp(M)) return false; B.sub = say(); };   // (if it waited behind another, the time is what it is when it shows, and it counts down while it stands)
  G.banner = { text: 'A RAM ON THE ' + sw.toUpperCase() + ' ROAD', sub: say(), t: 0, now: 1, re, live: re };
  hChron(rv.n + "'s people have brought a ram up the " + sw + ' road, ' + M.crew.length + ' to push it. Burn it before it breaks the gate.', '#ff9a8a'); sfx('wardrum', 0);
}
// how long the gate has, in seconds: what road the ram has left at its pace, and the blows a gate of its kind takes
function hRamEta(M) {
  const C = HTWC().ram, g = hGateOf(M.sd); if (!g.lv || g.down) return 0; const per = HGATE[g.lv].hp * C.share / hTreeGateK(), blows = max(1, ceil(g.hp / per));
  return max(1, round((abs(M.x - M.bx) / C.speed + blows * C.every - (M.x === M.bx ? M.bt : 0)) / 60));
}
const hRamUp = M => !!M && (M.st === 'roll' || M.st === 'bash' || M.st === 'still');
// its crew: keep behind it and push, and turn on whoever comes at it
function hRamCrew(u) {
  const M = u.ram, R = u.raid; if (!M || !R) return;
  if (!hRamUp(M)) { hTwistLone(u, M.hx, M.hy, M.sd); return; }
  const f = hFoeNear(u, 120); if (f && hypot(f.x - M.x, f.y - M.y) < 150) { hFight(u, f); return; }
  if (hWalkTo(u, M.x + M.sd * 15, M.y + (M.crew.indexOf(u) ? 7 : -7), 1)) u.ang = M.sd > 0 ? PI : 0;
}
function hTwRamTick(M) {
  const C = HTWC().ram, R = M.R; M.px = M.x;
  if (!hRamUp(M)) { if (M.st === 'burn' && ++M.burnT > 300) { M.st = 'ash'; M.burnT = 0; } else if (M.st !== 'burn' && ++M.burnT > 1500) HTW.ram = null; return; }   // (it burns down, and what is left lies a while)
  if (HS.raid !== R || R.leaving || R.sacked || R.paid || R.routed || R.called) { M.st = 'left'; M.burnT = 0; return; }
  const g = hGateOf(M.sd); if (!g.lv || g.down) { M.st = 'through'; M.burnT = 0; return; }
  if (!M.crew.some(u => hAlive(u) && !(u.flee > 0) && hypot(u.x - M.x, u.y - M.y) < 60)) { M.st = 'still'; return; }   // (nobody to push it)
  if (M.x !== M.bx) { M.st = 'roll'; const d = M.bx - M.x; M.x += sign(d) * min(C.speed, abs(d)); if (M.x === M.bx) hSay('The ram is at the ' + hSideW(M.sd) + ' gate.', '#ff9a8a'); return; }
  M.st = 'bash'; if (++M.bt < C.every) return; M.bt = 0; M.hitT = HU.t;
  hGateHurt(M.sd, HGATE[g.lv].hp * C.share, null); sfx('thud', 0); G.shake = max(G.shake, 1.5); hFx('dust', M.bx - M.sd * 8, 182, { life: 16 });
  if (g.down) { M.st = 'through'; M.burnT = 0; G.banner = { text: 'THE RAM IS THROUGH', sub: 'the ' + hSideW(M.sd) + ' gate is down, and they come in by it', t: 0, now: 1 }; }
}
function hRamBurn(M) {
  if (!hRamUp(M)) return; M.st = 'burn'; M.burnT = 0; sfx('fire', 0); hFx('burst', M.x, M.y - 8, { life: 18 });
  G.banner = { text: 'THE RAM BURNS', sub: 'the ' + hSideW(M.sd) + ' gate stands', t: 0 }; hChron('You set the ram alight. The ' + hSideW(M.sd) + ' gate stands.', '#7ddc6f');
}
// drawn in the world's order (14-view.js, by hTwistList): a hide roof on four wheels, the log under it, and its iron head
function hTwRamDraw(M) {
  const c = ctx, Wd = HPAL.wood, C = HTWC().ram, al = TOWN.al || 1, x = round(lerp(M.px, M.x, al)), y = round(M.y), sw = M.st === 'bash' ? round(-4 * sin(min(1, M.bt / C.every) * PI)) : 0;
  c.save(); c.translate(x, y); c.scale(M.sd > 0 ? -1 : 1, 1);
  if (M.st === 'ash') { c.fillStyle = '#2a2420'; c.fillRect(-15, -3, 30, 3); c.fillStyle = '#3d3530'; c.fillRect(-11, -5, 20, 2); if ((HU.t >> 4) & 1) { c.fillStyle = '#ff7a2a'; c.fillRect(-6, -5, 1, 1); c.fillRect(4, -4, 1, 1); } c.restore(); return; }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-17, -1, 34, 3);
  c.fillStyle = Wd[1]; for (const wx of [-12, -3, 6, 13]) c.fillRect(wx - 2, -5, 4, 5); c.fillStyle = Wd[3]; for (const wx of [-12, -3, 6, 13]) c.fillRect(wx - 1, -4, 2, 2);
  c.fillStyle = Wd[2]; c.fillRect(-15, -9, 30, 4); c.fillStyle = Wd[4]; c.fillRect(-15, -9, 30, 1);
  c.fillStyle = Wd[3]; c.fillRect(-10 + sw, -13, 34, 4); c.fillStyle = Wd[5]; c.fillRect(-10 + sw, -13, 34, 1); c.fillStyle = '#8f949c'; c.fillRect(22 + sw, -14, 4, 6); c.fillStyle = '#c3c7d8'; c.fillRect(22 + sw, -14, 4, 1);
  c.fillStyle = '#6b4a2e'; c.fillRect(-16, -21, 31, 8); c.fillStyle = '#87603d'; c.fillRect(-14, -24, 27, 3); c.fillStyle = '#a07a50'; c.fillRect(-12, -25, 23, 1); c.fillStyle = Wd[1]; c.fillRect(-16, -14, 31, 1);
  c.restore();
  if (M.st === 'burn') { const k = max(.3, 1 - M.burnT / 300); for (let j = 0; j < 4; j++) hFlame(c, x - 12 + j * 8, y - 18 + (j & 1) * 3, 4 + (j & 1), k); }
}
function hTwistList(list, lights) { const M = HTW.ram; if (!M) return; list.push([M.y, 2, () => hTwRamDraw(M)]); if (M.st === 'burn') lights.push([M.x, M.y - 12, 72, BALANCE_CONFIG.firelight.lamp]); }
// E at the ram: set it alight. It takes a blow and goes on (tough), as the crew will see to it that it does not
function hTwistNear(put) { const M = HTW.ram, C = HTWC().ram; if (hRamUp(M)) put(M.x, M.y, C.reach, { label: 'set the ram alight', ref: M, hold: C.burn, tough: 1, h: 26, act: () => hRamBurn(M) }, -12); }

// ---------------- the snatchers ----------------
function hGrabTick(R, T) {
  const C = HTWC().grab, g = R.groups[0];
  if (T.st === 'wait') { if (g.st === 'out' || hypot(g.x - hGateX(g.side), g.y - 184) < C.at) hGrabIn(R, T); return; }
  if (T.takers) for (const u of T.takers) if (u.carry && u.gone && !u.dead) hGrabGone(R, T, u, 1);   // (gone off the edge of the field: 7-raids.js hRaidFight counted them)
}
// where down the road a snatcher is gone: grab.far past the gate, or as near it as the ground lets anyone walk (past
// about 750 px the road can turn off into rock or water, and a point nobody can reach would keep them on the field).
// The way out stops grab.short short of it, on the way there: where the far end is rock, the nearest ground the search
// finds can lie past it, round the rock, and the chase would be longer than the road says. And where the way there ends
// short of that (against rock or water, or at a thing that stands by the road), its end may be no place to stand
// either: the nearest ground to it that is (hTwistStand)
function hGrabExit(R, sd) {
  const C = HTWC().grab, team = 3 + R.ri, gx = hGateX(sd), fx = gx + sd * C.far, P = hPath(gx + sd * 70, 184, fx, 184, { team, most: BALANCE_CONFIG.world.raidSearch[HC.cv] || 60000 });
  if (!P || !P.length) return [fx, 184];
  const at = C.far - C.short; let a = [gx + sd * 70, 184];
  for (const p of P) {
    const da = (a[0] - gx) * sd, dp = (p[0] - gx) * sd;
    if (dp >= at) { const k = dp > da ? clamp((at - da) / (dp - da), 0, 1) : 1, q = [a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k]; return hFree(q[0], q[1], 5, team) ? hTwistStand(p[0], p[1], team) : q; }   // (a point on the way between two of its steps can be stood on; if not, the step itself)
    a = p;
  }
  const e = P[P.length - 1]; return hTwistStand(e[0], e[1], team);
}
// a snatcher is out when they are at their way out, or as near it as a body gets: the other of them may be standing on
// the very spot, and to wait for it kept the one who carries on the field
function hGrabOut(u, E, pace) { return hWalkTo(u, E[0], E[1], pace) || hypot(u.x - E[0], u.y - E[1]) < (HTWC().grab.out || 16); }
function hGrabIn(R, T) {
  const S = HS, rv = S.rivals[R.ri], sd = hTwistOpen(R); T.t = 0;
  if (!sd || !T.n) { R.n0 -= T.n | 0; T.n = 0; T.st = 'none'; return; }   // (a gate was hung on the open road after all: they never came, and are not counted)
  T.sd = sd; T.st = 'seek'; T.takers = []; T.ex = hGrabExit(R, sd); const x = hGateX(sd) + sd * 200;
  for (let i = 0; i < T.n; i++) { const u = hRaider('thief', x + sd * i * 14, 184 + (i ? 7 : -7), 3 + R.ri, rv.col, rv.str, R.tier, { raid: R, onDie: hGrabDie, name: rv.n + "'s snatcher", nerve: 999, brain: hGrabBrain, grab: T, ang: sd > 0 ? PI : 0 }); T.takers.push(u); R.units.push(u); }
  hSay(T.n + ' of ' + rv.n + "'s are slipping in by the open " + hSideW(sd) + ' road, after your people. Keep them off your folk.', '#ff9a8a');
}
function hGrabBrain(u) {
  const S = HS, T = u.grab, R = u.raid, C = HTWC().grab, E = T.ex || [hGateX(T.sd) + T.sd * C.far, 184];
  if (u.carry) { if (R.called) { hGrabFree(R, T, u, 'peace'); return; } if (hGrabOut(u, E, C.pace)) hGrabGone(R, T, u, 0); return; }
  if ((T.st !== 'seek' && T.st !== 'carry') || R.leaving || R.sacked || R.paid || R.routed || R.called || (T.st === 'seek' && T.t > C.most)) { if (hGrabOut(u, E, 1)) { u.gone = true; R.fled++; } return; }   // (it is over, or they have looked long enough: out the way they came)
  const cu = T.takers.find(o => o.carry && hAlive(o));
  if (cu) { const f = hFoeNear(u, 140); if (f && hDist(f, cu) < 90) { hFight(u, f); return; } hWalkTo(u, cu.x + T.sd * 12, cu.y + 6, 1); return; }   // (the other keeps at the back of the one who carries, and turns on whoever comes after them)
  let best = null, bd = 1e9; for (const f of S.folk) { if (f.in || f.out) continue; const d = hypot(f.x - u.x, f.y - u.y); if (d < bd) { bd = d; best = f; } }
  if (!best) { hWalkTo(u, hMid() + T.sd * 40, HPLAN.walk, 1); return; }
  if (bd < C.reach) { hGrabTake(R, T, u, best); return; } hWalkTo(u, best.x, best.y, 1);
}
function hGrabTake(R, T, u, f) {
  const S = HS, i = S.folk.indexOf(f), rv = S.rivals[R.ri], sw = hSideW(T.sd); if (i < 0) return;
  if (f.chore && typeof hChoreEnd === 'function') hChoreEnd(f); S.folk.splice(i, 1); for (const o of S.folk) if (o.chat === f) o.chat = null; if (HDEF.ringer === f) HDEF.ringer = null;
  f.chat = null; f.carry = null; f.n8 = 0; f.tool = null; f.act = ''; f.shel = 0; f.in = 0; u.carry = f; u.slung = f.sk + ':' + (hTradeOf(f) || ''); T.who = f.n; T.st = 'carry'; hAssign(); G.dirty = true; sfx('horn', 0);
  G.banner = { text: 'THEY HAVE TAKEN ' + f.n.toUpperCase(), sub: 'one of ' + rv.n + "'s runs for the " + sw + ' road with ' + f.n + ': stop them before they are far down it', t: 0, now: 1, re: () => T.st === 'carry' };
  hChron(rv.n + "'s people have taken " + f.n + ' and run for the ' + sw + ' road!', '#ff6b6b');
}
function hGrabDie(u, by) { hRaiderDie(u, by); if (u.carry) hGrabFree(u.raid, u.grab, u, 'down'); }
function hGrabFree(R, T, u, why) {
  const S = HS, f = u.carry; u.carry = null; u.slung = ''; if (!f) return;
  f.x = f.px = u.x; f.y = f.py = u.y; f.out = 0; f.in = 0; f.shel = 0; f.job = null; f.st = 'come'; f.t = 0; f.wait = 30; hGo(f, hMid() + T.sd * 30, f.lane); S.folk.push(f); hAssign();
  T.st = 'free'; T.freed = f.n; G.dirty = true;
  if (why === 'peace') { hSay('The peace holds: they let ' + f.n + ' go, and ' + f.n + ' walks home.', '#7ddc6f'); return; }
  G.banner = { text: f.n.toUpperCase() + ' IS FREE', sub: 'the one who carried ' + f.n + ' is down, and ' + f.n + ' walks home', t: 0 }; hChron(f.n + ' is free, and walks home.', '#7ddc6f'); sfx('quest', 0);
}
// (end: the raid ended as they went, and its card says it, so there is no banner over the card)
function hGrabGone(R, T, u, counted, end) {
  const S = HS, f = u.carry, rv = S.rivals[R.ri]; u.carry = null; u.slung = ''; if (!counted) { u.gone = true; R.fled++; } if (!f) return;
  T.st = 'gone'; T.lost = f.n; hTies().held.push([R.ri, f.n, f.sk]); G.dirty = true;
  if (!end) G.banner = { text: f.n.toUpperCase() + ' IS GONE', sub: 'carried down the ' + hSideW(T.sd) + ' road to ' + rv.hold + '. peace with ' + rv.n + ' would bring ' + f.n + ' home', t: 0 };
  hChron(f.n + ' is gone: carried off down the ' + hSideW(T.sd) + ' road to ' + rv.hold + '.', '#ff6b6b', { imp: 1 }); hNews(rv.n + "'s people carried " + f.n + ' off from Hearthhold.', '#ff6b6b'); sfx('deny', 0);
}
// whoever is carried off, across the shoulders of the one who has them, in the coat of their trade, kicking (13-figures.js
// hUnitDraw, before the raider is drawn. slung: 'their looks:their trade', a plain word, so that a friend's game is told it)
function hSlungDraw(c, u, X, Y) {
  const [sk, tr] = u.slung.split(':'), s = hFigure(hLookMan(hTradeSk(sk | 0, tr), null, null, { kit: 'none', hat: HHAT[tr] || 0 }), 'd', 0);
  c.drawImage(s.cv, X - (s.cv.width >> 1), Y - 21 - (s.cv.height >> 1) - ((HU.t >> 3) & 1));
}

// ---------------- the champion ----------------
// who meets them: you, or in a shared town whichever of its members took it up (T.by, their key; T.nm, their name, by which
// it is told in every game. null: they are not in the town any more)
const hDuelMan = T => T.by ? hMemUnit(T.by) : HU.cmd;
const hDuelHurt = c => !c || !hAlive(c) || c.hp <= c.maxhp * HTWC().duel.yield;
// is a blow of a's at the champion v none of theirs to strike? It is between the two who meet, and until one is found any
// warden may begin it (a soldier's arrow gone astray, or another member of the town, does nothing: 12-units.js, 98-together.js)
function hDuelShut(v, a) { const T = v.raid && v.raid.tw; return !!T && T.u === v && (T.st === 'meet' || T.st === 'fight' ? a !== hDuelMan(T) : T.st === 'call' && !(a && (a === HU.cmd || a.partner))); }
function hDuelTick(R, T) {
  const C = HTWC().duel, g = R.groups[0], c = hDuelMan(T), u = T.u;
  if (T.st === 'wait') { if (g.st === 'march' && hypot(g.x - hGateX(g.side), g.y - 184) <= C.at) hDuelCall(R, T); return; }
  if (T.st === 'call' || T.st === 'meet' || T.st === 'fight') {
    if (R.leaving || R.called || R.sacked || R.paid) { T.st = 'off'; return; }   // (peace, or it ended some other way: the champion goes home with the rest)
    R.groups.forEach((q, i) => { if (q.st === 'march') q.wait = (T.waits[i] | 0) + 1; });   // (the band stands where it is while the challenge stands: 7-raids.js hRaidMarch takes the one back off)
    if (!hAlive(u)) { hDuelWon(R, T, 'down'); return; }
  }
  if (T.st === 'call') {
    const by = u.hurtBy; if (by && (by === HU.cmd || by.partner && COOP.peers.get(by.partner))) { if (T.card && HTQ.A === T.card) hTqOff(); if (T.card && TOWN.ask === T.card) TOWN.ask = null; hDuelMeet(R, T, by.partner ? COOP.peers.get(by.partner) : undefined); return; }   // (whoever strikes him while he waits for an answer has given it)
    if (T.asked) { if (TOWN.ask !== T.card && HTQ.A !== T.card) hDuelRelease(R, T, 'refused'); else if (hCoHost() && T.t - T.asked > C.wait) { hTqOff(); hDuelRelease(R, T, 'late'); } return; }   // (the card went without an answer. With friends in the town the day goes on behind it: they wait as long for an answer as they would for you)
    const free = hCoHost() ? !HTQ.A : !TOWN.ask && !G.dialog && !UI.open && !HWD.in && !TOWN.place && !(HWD.fall > 0) && !hMsgBannerUp();   // (the challenge's card waits out a banner standing, the horn's among them: never one over the other)
    if (free && (hypot(u.x - T.sx, u.y - T.sy) < 40 || T.t > 240)) { T.asked = T.t || 1; hDuelAsk(R, T); } else if (T.t > C.ask) hDuelRelease(R, T, 'late');
    return;
  }
  if (T.st === 'meet') {
    if (T.t > C.wait) { hDuelRelease(R, T, 'late'); return; }
    if (c && hAlive(c) && (hDist(c, u) < C.meet || u.hp < T.hp0)) { T.st = 'fight'; T.t = 0; G.banner = { text: (T.nm ? T.nm.toUpperCase() : 'YOU') + ' AND ' + T.who.toUpperCase(), sub: 'nobody else fights. whoever is down to a quarter of their health yields', t: 0, now: 1, re: () => T.st === 'fight' }; sfx('wardrum', 0); hDuelTell(T, 'You and ' + T.who + '. Nobody else fights. Whoever is down to a quarter of their health yields.'); }
    return;
  }
  if (T.st === 'fight') {
    if (u.hp <= u.maxhp * C.yield) { hDuelWon(R, T, 'yield'); return; }
    const far = !c || hDist(c, u) > C.far; if (!c || (c === HU.cmd && HWD.fall > 0) || !hAlive(c) || c.hp <= c.maxhp * C.yield || far) hDuelLost(R, T, far ? 'walked' : 'yield');
    return;
  }
  // refused, or waited too long: once the band stands on the field, the champion is its captain again
  if ((T.st === 'refused' || T.st === 'late') && !T.joined && hAlive(u) && g.st === 'out') {
    T.joined = 1; u.brain = null; u.safeT = 0; u.nerve = u.mor = 96; u.duel = 0; const q = R.sq.find(o => !o.gone && o.onThere === hRaidAtFire);
    if (q) { hJoin(q, u); q.cap = u; } else u.brain = o => hTwistLone(o, T.hx, T.hy, T.side);
  }
}
function hDuelCall(R, T) {
  const S = HS, rv = S.rivals[R.ri], g = R.groups[0], C = HTWC().duel, i = g.comp.indexOf('captain'); if (i < 0) { T.st = 'none'; return; }
  g.comp.splice(i, 1); T.waits = R.groups.map(q => q.wait | 0); T.hx = g.x; T.hy = g.y;
  const u = T.u = hRaider('captain', g.x, g.y, 3 + R.ri, rv.col, rv.str, R.tier, { raid: R, onDie: hRaiderDie, name: hRaidCapWho(rv), ang: g.side > 0 ? PI : 0, nerve: 999, brain: hDuelBrain, duel: 1, safeT: HU.t + 1e9 });
  hRaidCapUp(rv, u, R); R.cap = u; R.units.push(u); T.who = R.capN; T.sx = hGateX(g.side) + g.side * C.stand; T.sy = 184; T.st = 'call'; T.t = 0;
  if (!R.seen) hRaidHorn(R);
  hSay(hRaidCapWho(rv) + ' comes on alone, ahead of the band, to ' + hGateName(g.side) + '.', '#ffd35a');
}
// one warden against the champion alone, as the field's own sums weigh it (66-odds.js), and nothing if they are already down
// to the point of yielding
const hDuelOdds = (T, c = HU.cmd) => hDuelHurt(c) ? 0 : hOdds(hDuelPow(c) * HODDS().you / max(.01, hUnitPow(T.u)));
// (what a friend's arms are worth is what their own game last said of them)
const hDuelPow = c => { const P = c.partner && hCoHost() ? COOP.peers.get(c.partner) : null; return hUnitPow(P && P.pw ? Object.assign({}, c, { dm: P.pw[0], arm: P.pw[1] }) : c); };
function hDuelAsk(R, T) {
  if (!hQuestOn() && !hTqPop()) { hDuelRelease(R, T, 'refused'); return; }   // (with quest popups off nobody calls you out: they all come on. 63-calm.js)
  const rv = HS.rivals[R.ri], sw = hSideW(T.side); T.p = hDuelOdds(T);
  hTqTake(() => hAsk('A CHALLENGE ' + (hGateOf(T.side).lv ? 'AT THE ' + sw.toUpperCase() + ' GATE' : 'FROM THE ' + sw.toUpperCase()), HRCOL[rv.col][0], hDuelLines(R, T, HU.cmd), [['MEET ' + T.who.toUpperCase(), P => hDuelMeet(R, T, P), hDuelHurt(HU.cmd), 'you are too hurt', 'btn:MEET', c => !hDuelHurt(c)], ['REFUSE: THEY COME ON', () => hDuelRelease(R, T, 'refused'), 0, '', 'btn:REFUSE']]),
    'duel', A => { T.card = A; A.per = c => hDuelLines(R, T, c); A.ok = () => T.st === 'call' && HS.raid === R; });   // (ok: a peace made meanwhile, or the champion shot down where they stand)
}
// what the card says to whoever reads it (c: their warden)
function hDuelLines(R, T, c) {
  const S = HS, C = HTWC().duel, rv = S.rivals[R.ri], p = hDuelOdds(T, c), n = R.groups.reduce((a, g) => a + (g.st === 'march' ? g.comp.length : 0), 0), food = floor(max(0, S.stock.food) * C.take), wood = floor(max(0, S.stock.wood) * C.take), hurt = hDuelHurt(c), far = c ? hypot(c.x - T.sx, c.y - T.sy) : 0;
  return [hRaidCapWho(rv) + ' has come out ahead of the band and calls ' + (hCoOn() ? 'one of you out: whoever takes it up meets ' : 'you out: you and ') + T.who + ', alone, ' + hGateAt(T.side) + '. The band, ' + n + ' strong, waits down the road.',
    hurt ? 'You are too hurt to meet anyone now.' : 'You against ' + T.who + ': ' + hOddsWord(p) + ' (' + hOddsPct(p) + '%).' + (far > 600 ? ' You are a long walk from there, and ' + T.who + ' waits ' + round(C.wait / 60) + ' s.' : ''),
    'Win, and the band turns for home. Lose (whoever is down to a quarter of their health yields), and they take ' + food + ' food and ' + wood + ' wood, and go.',
    'Refuse, and they all come on, ' + T.who + ' with them.'];
}
// taken up (P: by a friend; nobody: by you)
function hDuelMeet(R, T, P) {
  const co = hCoOn(); T.st = 'meet'; T.t = 0; T.hp0 = T.u.hp; T.by = co ? P ? P.mk : hMemMe() : ''; T.nm = co ? P ? P.name : coopName() : ''; T.p = hDuelOdds(T, hDuelMan(T));
  hSay(co ? T.nm + ' goes out to ' + hGateName(T.side) + ' to face ' + T.who + '. Nobody else joins in.' : 'Go out to ' + hGateName(T.side) + ' and face ' + T.who + '. Nobody else of yours will join in.', '#ffd35a');
}
// a word to a friend who has taken it up, alone (where the town runs a banner says it)
function hDuelTell(T, text) { const P = T.by && hCoHost() ? hCoPeers().find(P => P.mk === T.by) : null; if (P) sendTo(P, { t: 'Hsay', l: [[text, '#ffd35a', 0]] }); }
function hDuelRelease(R, T, why) {
  T.st = why; R.groups.forEach((q, i) => { if (q.st === 'march') q.wait = T.waits ? T.waits[i] | 0 : 0; });
  T.co = hCoOn() ? 1 : 0; hSay(why === 'refused' ? (T.co ? 'Nobody will meet ' : 'You will not meet ') + T.who + '. The band comes on, ' + T.who + ' with it.' : T.who + ' has waited long enough: the band comes on.', '#ff9a8a');
}
function hDuelWon(R, T, how) {
  const S = HS, u = T.u; T.st = 'won'; T.how = how; for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.fled += g.comp.length; }
  R.routed = 1; R.leaving = 1; if (R.st !== 'on') { R.st = 'on'; R.onT = 0; } if (u && hAlive(u)) u.tgt = null;
  G.banner = { text: T.who.toUpperCase() + (how === 'down' ? ' IS DOWN' : ' YIELDS'), sub: how === 'down' ? 'the band turns for home without its champion' : T.who + ' walks back to the band, and the band turns for home', t: 0, now: 1 };
  hChron((T.nm || 'You') + ' beat ' + T.who + ' ' + hGateAt(T.side) + '. ' + S.rivals[R.ri].n + "'s band goes home.", '#7ddc6f'); sfx('quest', 0);
}
function hDuelLost(R, T, how) {
  const S = HS, C = HTWC().duel, food = floor(max(0, S.stock.food) * C.take), wood = floor(max(0, S.stock.wood) * C.take);
  S.stock.food -= food; S.stock.wood -= wood; R.paid = { food, wood }; R.leaving = 1; T.st = 'lost'; T.how = how; for (const g of R.groups) if (g.st === 'march') { g.st = 'out'; R.fled += g.comp.length; }
  if (R.st !== 'on') { R.st = 'on'; R.onT = 0; } if (T.u) T.u.tgt = null; { const c = hDuelMan(T); if (c === HU.cmd) { if (c && c.st !== 'down') hGrace(180); } else if (c) { c.inv = max(c.inv | 0, 180); c.safeT = max(c.safeT | 0, HU.t + 180); } }
  G.banner = { text: T.nm ? T.nm.toUpperCase() + (how === 'walked' ? ' WALKED AWAY' : ' YIELDS') : how === 'walked' ? 'YOU WALKED AWAY' : 'YOU YIELD', sub: T.who + ' takes ' + food + ' food and ' + wood + ' wood, and the band goes home with it', t: 0, now: 1 };
  hChron(T.who + ' had the better of ' + (T.nm || 'you') + '. The band takes ' + food + ' food and ' + wood + ' wood, and goes.', '#ff9a8a'); G.dirty = true;
}
function hDuelBrain(u) {
  const R = u.raid, T = R && R.tw, c = T && hDuelMan(T); if (!T || T.u !== u) return;
  if (T.st === 'fight') { if (c && hAlive(c)) hFight(u, c); return; }
  if (T.st === 'call' || T.st === 'meet') { if (hWalkTo(u, T.sx, T.sy, .8)) u.ang = T.side > 0 ? PI : 0; return; }
  if (T.st === 'refused' || T.st === 'late') { const g = R.groups[0]; if (g.st === 'march') hWalkTo(u, g.x, g.y, 1); return; }   // (to the band, and on with it: hDuelTick puts them in its ranks once it stands)
  if (hWalkTo(u, T.hx, T.hy, 1.05) || (!u.onScreen && hCoLeast(u.x, u.y) > 320)) { u.gone = true; R.fled++; }   // (won, lost, or called off: home)
}

// ---------------- a band at a holding outside the walls ----------------
function hSiteSend(R, rv, tg, comp) { const d = hSiteDoor(HC.sites[rv.site]); R.tw.site = HTW.site = Object.assign({ ri: R.ri, R, comp, x: d[0], y: d[1], x0: d[0], y0: d[1], st: 'road', t: 0, hold: 0, said: 0, q: null, n0: comp.length, dead: 0 }, tg); }
function hSiteTick(P) {
  const S = HS, C = HTWC().site, rv = S.rivals[P.ri], c = HU.cmd, team = 3 + P.ri; P.t++;
  const mine = P.kind === 'mine' ? hLandOf(HC.sites[P.id]).own : S.post && S.post.list.includes(P.p);
  if (!rv || rv.out || !mine) { hSiteEnd(P, 'home'); return; }   // (theirs is gone, or the holding is no longer yours)
  if (P.st === 'road') {
    if (HU.truce[team] || P.R.called) { hSiteEnd(P, 'peace'); return; }
    if (S.raid !== P.R) { hSiteEnd(P, 'home'); return; }   // (the raid that sent them was over before they got there)
    const d = hypot(P.tx - P.x, P.ty - P.y); if (d > .85) { P.x += (P.tx - P.x) / d * .85; P.y += (P.ty - P.y) / d * .85; }
    if (!P.said && (P.R.seen || d < C.see)) hSiteSaid(P, rv, d);
    if (d <= .85 || (c && hAlive(c) && hypot(c.x - P.x, c.y - P.y) < C.near)) hSiteOut(P, rv);
    return;
  }
  const q = P.q, live = q ? q.units.filter(u => hAlive(u)) : []; if (!live.length) { hSiteEnd(P, 'held'); return; }
  if (HU.truce[team]) { hSiteLeave(q); hSiteEnd(P, 'peace'); return; }
  if (q.wb.st === 'retreat') return;   // (broken: running for home, and the holding is safe once the last is gone)
  if (hypot(q.cx - P.tx, q.cy - P.ty) < C.r && !hYoursNear(P.tx, P.ty, C.r) && ++P.hold >= C.hold) hSiteTaken(P, rv);
}
function hSiteSaid(P, rv, d) {
  P.said = 1; const nm = hTwistSiteName(P), say = d => P.n0 + ' of ' + rv.n + "'s are on the road to " + nm + ', there in about ' + max(1, round(d / .85 / 60)) + ' s. ride out to it, or let it go';
  const re = B => { if (HTW.site !== P || P.st !== 'road') return false; B.sub = say(hypot(P.tx - P.x, P.ty - P.y)); };
  G.banner = { text: 'THEY GO FOR ' + (P.kind === 'mine' ? 'YOUR MINE' : 'YOUR OUTPOST'), sub: say(d), t: 0, now: 1, re, live: re };
  hChron(P.n0 + ' of ' + rv.n + "'s people have gone round for " + nm + ', while the rest come on at your gate.', '#ff9a8a');
}
// a point near (x, y) where a body can stand and that can be walked to from the town: the band's road is drawn straight
// across the map, and what comes out on it comes out on dry ground
function hTwistStand(x, y, team) { for (let r = 0; r <= 160; r += 8) for (let k = 0, n = r ? 16 : 1; k < n; k++) { const a = k / n * 2 * PI, px = x + cos(a) * r, py = y + sin(a) * r; if (hInCountry(px, py, 20) && !hFree(px, py, 5, team) && HC.ok[hTileOf(px, py)]) return [px, py]; } return [x, y]; }
function hSiteOut(P, rv) {
  const team = 3 + P.ri; [P.x, P.y] = hTwistStand(P.x, P.y, team); const tier = hTier(rv), C = HTWC().site, q = hSquad({ team, dl: 1 + tier, brain: hWarband, home: [P.x0, P.y0], col: HRCOL[rv.col][0], wb: { trait: 'bold', st: 'idle', post: [P.tx, P.ty], leash: C.r * 2, see: 220 }, onBreak: () => {}, onHome: q => { for (const u of q.units) if (!u.dead && !u.gone) u.gone = true; } });
  P.comp.forEach((cls, i) => { const at = hTwistStand(P.x + ((i * 37) % 30) - 15, P.y + ((i * 53) % 20) - 10, team), u = hRaider(cls, at[0], at[1], team, rv.col, rv.str, tier, { raid: P.R, onDie: () => { P.dead++; }, name: rv.n + "'s " + cls }); hJoin(q, u); });   // (raid: they are the raid's people, named and fought as such, though not counted in its numbers)
  q.cx = P.x; q.cy = P.y; P.q = q; P.st = 'on'; if (!P.said) hSiteSaid(P, rv, hypot(P.tx - P.x, P.ty - P.y));
}
function hSiteLeave(q) { if (!q || !q.wb || q.wb.st === 'retreat') return; q.wb.st = 'retreat'; q.form = 'loose'; q.key = ''; q.tgt = null; hSquadGo(q, q.home[0], q.home[1], undefined, 'back'); }
function hSiteTaken(P, rv) {
  const S = HS, nm = hTwistSiteName(P);
  if (P.kind === 'mine') { const L = hLandOf(HC.sites[P.id]); L.own = 0; L.c = max(.01, r2(worldDays())); L.n = 0; L.left = null; }
  else { const i = S.post.list.indexOf(P.p); P.p.d = max(P.p.d | 0, hTownDay() + 2); S.post.carts = S.post.carts.filter(q => q.i !== i); }
  hSiteLeave(P.q); P.st = 'taken'; HTW.site = null; G.dirty = true; sfx('deny', 0);
  G.banner = P.kind === 'mine' ? { text: 'YOUR MINE IS LOST', sub: rv.n + "'s people drove your miners off it. walk out and claim it again", t: 0 } : { text: 'YOUR OUTPOST IS BURNED', sub: 'its brazier is out: no cart from it for two days', t: 0 };
  hChron(cap1(nm) + (P.kind === 'mine' ? ' is lost to ' + rv.n + "'s people: no ore from it until you claim it again." : ' is burned by ' + rv.n + "'s people: no cart from it for two days."), '#ff6b6b', { imp: 1 }); hNews(rv.n + "'s people " + (P.kind === 'mine' ? 'took' : 'burned') + ' ' + nm.replace('your ', "Hearthhold's ") + '.', '#ff6b6b');
}
function hSiteEnd(P, why) {
  HTW.site = null; P.st = why; const S = HS, rv = S.rivals[P.ri], nm = hTwistSiteName(P);
  if (why === 'held') { G.banner = { text: (P.kind === 'mine' ? 'YOUR MINE' : 'YOUR OUTPOST') + ' IS HELD', sub: P.dead + ' of ' + P.n0 + ' lie by it' + (P.dead < P.n0 ? ', and the rest ran' : ''), t: 0 }; hChron(cap1(nm) + ' is held.', '#7ddc6f'); sfx('quest', 0); }
  else if (P.said && rv) hSay('The band on the road to ' + nm + ' has turned for home' + (why === 'peace' ? ': the peace holds.' : '.'), '#b9bdd0');
}

// ---------------- borders (4.10) ----------------
// your land: the vale your fire stands in, and every region a place of yours holds (53-conquest.js)
const hOwnLand = R => !!R && (!!R.home || hConqReg(R.id));
// the ring round a rival's hall: its walls and so far past them. [x, y, r]
function hHallRing(s) { const K = hCastleOf(s), B = BALANCE_CONFIG.envoy.border; if (K) return [(K.x0 + K.x1) / 2, (K.yN + K.yS) / 2, max(K.x1 - K.x0, K.yS - K.yN) / 2 + B.r]; return [s.x, s.y, s.r + B.r]; }
// whose a region is, in words
function hRegWhose(R) { for (const rv of HS.rivals) { const s = HC.sites[rv.site]; if (s && s.reg === R.id && !rv.out) return rv.n + "'s ground, where " + rv.hold + ' stands'; } return HC.sites.some(s => s.reg === R.id && s.kind === 'camp' && !hLandOf(s).own) ? "outlaws' country" : 'the wild'; }
function hTwistBorder() {
  const S = HS, u = HU.cmd; if (!u || !hAlive(u) || HWD.in || HWD.fall > 0 || !HC.regs) return; const R = hRegAt(u.x, u.y); if (!R) return; const own = hOwnLand(R) ? 1 : 0, B = BALANCE_CONFIG.envoy.border;
  if (HTW.land >= 0 && own !== HTW.land) { if (own) hPopAt(u.x, u.y - 34, 'YOUR LAND', '#7ddc6f'); else { hPopAt(u.x, u.y - 34, 'LEAVING YOUR LAND', '#ffd35a', { big: 1 }); hSay('You are leaving your land: ' + (S.seen[R.id] ? R.name : 'ground nobody of yours has walked') + ', ' + hRegWhose(R) + '.', '#ffd35a'); } }
  HTW.land = own;
  for (const rv of S.rivals) {
    const s = HC.sites[rv.site]; if (!s || rv.out) continue; const [cx, cy, rr] = hHallRing(s), inside = hypot(u.x - cx, u.y - cy) < rr, st = HTW.ring[rv.site] || (HTW.ring[rv.site] = { in: inside ? 1 : 0, out: -1e9 });
    if (inside && !st.in) { st.in = 1; if (HU.t - st.out >= B.again) hHallWarn(rv, s); } else if (!inside && st.in) { st.in = 0; st.out = HU.t; }
  }
}
function hHallWarn(rv, s) {
  const who = hSiteWho(s), tr = rv.truce ? ' there is peace between you: lay a hand on theirs, and it is broken.' : '';
  G.banner = { text: rv.hold.toUpperCase() + ': ' + rv.n.toUpperCase() + "'S HALL", sub: 'their ground. ' + (who === 'nobody' ? 'nobody holds it.' : who + ' hold it.') + hApproachOdds(s) + tr, t: 0, now: 1 };
  hChron('You are on ' + rv.n + "'s ground: " + rv.hold + ' is close.', HRCOL[rv.col][0]); sfx('horn', 0);
}

// ---------------- marks: on the ground, over heads, at the screen's edge ----------------
// on the ground (69-first-hour.js hGoalMark): the ring round each rival's hall, and round a holding a band is going for
function hTwistMarks(c) {
  if (!HS || HWD.in || !HC.sites) return; const x0 = TOWN.vl, y0 = TOWN.vt, x1 = x0 + TOWN.vw, y1 = y0 + TOWN.vh;
  const ring = (cx, cy, rr, col, a, step) => { if (cx + rr < x0 || cx - rr > x1 || cy + rr < y0 || cy - rr > y1) return; const n = max(16, round(rr * 2 * PI / step)); c.fillStyle = col; c.globalAlpha = a; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, x = cx + cos(t) * rr, y = cy + sin(t) * rr; if (x < x0 - 4 || x > x1 + 4 || y < y0 - 4 || y > y1 + 4) continue; c.fillRect(round(x) - 1, round(y) - 1, 3, 2); } c.globalAlpha = 1; };
  for (const rv of HS.rivals) { if (rv.out) continue; const s = HC.sites[rv.site]; if (!s) continue; const [cx, cy, rr] = hHallRing(s); ring(cx, cy, rr, HRCOL[rv.col][0], .5, 14); }
  const P = HTW.site; if (P && P.said) ring(P.tx, P.ty, HTWC().site.r, '#ff6b6b', .45 + .3 * sin(performance.now() / 220), 10);
}
// over heads (66-odds.js hOddsMarks): what each twist's people are, and how long a thing has. Gives back where each went
// ([x, y, width], as hOddsMarks keeps its own), so that the bands' tags drawn after stand clear of them
function hTwistTags(c) {
  const put = []; if (!HS || HWD.in) return put; const tag = (x, y, s, col) => { c.globalAlpha = .95; textC(c, s, round(x), round(y), col, 1, textS); c.globalAlpha = 1; put.push([round(x), round(y), textW(s)]); };
  const M = HTW.ram; if (hRamUp(M)) tag(M.x, M.y - 44, 'RAM: THE GATE IN ' + hRamEta(M) + ' s', '#ff6b6b'); else if (M && M.st === 'burn') tag(M.x, M.y - 44, 'THE RAM BURNS', '#ffd35a');
  const R = HS.raid, T = R && R.tw;
  if (T && T.k === 'grab' && T.takers) for (const o of T.takers) if (hAlive(o) && o.onScreen) tag(o.x, o.y - 46, o.carry ? 'HAS ' + o.carry.n.toUpperCase() : 'SNATCHER', o.carry ? '#ff6b6b' : '#ff9a8a');
  if (T && T.k === 'duel' && hAlive(T.u) && T.u.onScreen) tag(T.u.x, T.u.y - 50, T.st === 'won' ? T.who.toUpperCase() + ' YIELDS' : 'CHAMPION: ' + T.who.toUpperCase() + (T.p !== undefined && T.st !== 'refused' && T.st !== 'late' ? ' (' + hOddsPct(T.p) + '%)' : ''), '#ffd35a');
  const P = HTW.site; if (P && P.st === 'on') tag(P.tx, P.ty - 40, (P.kind === 'mine' ? 'YOUR MINE' : 'YOUR OUTPOST') + ': THEIRS IN ' + max(0, ceil((HTWC().site.hold - P.hold) / 60)) + ' s', '#ff6b6b');
  return put;
}
// the screen's edge (69-first-hour.js hGoalArrow): the thing to act on, before the goal
function hTwistAt() {
  const S = HS, R = S && S.raid, T = R && R.tw; if (!S || !HU.cmd) return null; const M = HTW.ram;
  if (hRamUp(M)) return { at: [M.x, M.y], t: 'THE RAM: BURN IT' };
  if (T && T.k === 'grab' && T.takers) { const o = T.takers.find(q => q.carry && hAlive(q)); if (o) return { at: [o.x, o.y], t: o.carry.n.toUpperCase() + ' IS CARRIED OFF' }; }
  if (T && T.k === 'duel' && T.st === 'meet' && hAlive(T.u)) return { at: [T.u.x, T.u.y], t: T.who.toUpperCase() + ' WAITS' };
  const P = HTW.site; if (P && P.said && (P.st === 'road' || P.st === 'on')) return { at: [P.tx, P.ty], t: (P.st === 'on' ? 'THEY ARE AT ' : 'THEY GO FOR ') + (P.kind === 'mine' ? 'YOUR MINE' : 'YOUR OUTPOST') };
  return null;
}
// what wants the warden now, wherever they are: the fire while raiders hold it or a wraith comes for it, else the thing a
// raid's twist hangs on, else the wolves of the first night (69-first-hour.js). { at: [x, y], t: what it is }, or null (tr: told by the host, 98-together.js). It is shown by a
// small '!' on the corner map, at its edge when it lies further off, and on the map: no words over it and no arrow
function hTroubleAt() {
  const S = HS; if (!S) return null; if (hCoGuest()) return HCO.tr; const R = S.raid, w = S.endg && S.endg.moon ? hMoonDouser() : null;
  if (R && R.st === 'on' && R.hold > 0 && !R.sacked) return { at: [hMid(), HPLAN.fire], t: "THEY'RE AT THE FIRE" };
  return w ? { at: [w.x, w.y], t: w.atFire ? 'A WRAITH IS AT THE FIRE' : 'A WRAITH COMES FOR THE FIRE' } : hTwistAt() || hNightOneAt();
}
function hTroubleMini(c, P, x, y, w, h) {
  const q = HU.cmd && hTroubleAt(); if (!q) return; const [px, py] = hMiniAt(P, q.at[0], q.at[1], x, y, w, h);
  c.fillStyle = (G.time >> 4) & 1 ? '#fff1c8' : INK; c.fillRect(px - 3, py - 4, 7, 9); c.fillStyle = '#ffb02e'; c.fillRect(px - 2, py - 3, 5, 7); c.fillStyle = INK; c.fillRect(px, py - 2, 1, 3); c.fillRect(px, py + 2, 1, 1);
  TOWN.miniM.push([px, py, q.t, '#ffb02e']);
}

// ---------------- the telling ----------------
// the raid is over (63-director.js hRaidAfter): what its twist came to, on the raid's own card (or in a word, when a peace
// called it home and there is no card)
function hTwistAfter(R, rv) {
  const T = R.tw; if (!T || T.st === 'none' || T.st === 'wait') return; const L = [];
  if (T.k === 'grab' && T.takers) for (const u of T.takers) if (u.carry) hGrabGone(R, T, u, 1, 1);   // (one who slipped off the field with somebody as the raid ended: they are gone with them, and held)
  if (T.k === 'ram' && T.ram) { const M = T.ram, gw = hSideW(M.sd); L.push(M.st === 'burn' || M.st === 'ash' ? ['the ram: burned before the ' + gw + ' gate', '#7ddc6f'] : M.st === 'through' ? ['the ram broke the ' + gw + ' gate', '#ff9a8a'] : ['the ram: left standing before the ' + gw + ' gate', '#b9bdd0']); if (hRamUp(M)) { M.st = 'left'; M.burnT = 0; } }
  if (T.k === 'grab' && T.sd) L.push(T.lost ? ['carried off down the ' + hSideW(T.sd) + ' road: ' + T.lost, '#ff6b6b'] : T.freed ? ['snatched, and won back: ' + T.freed, '#7ddc6f'] : [T.n + ' came in by the open ' + hSideW(T.sd) + ' road for your people, and took nobody', '#7ddc6f']);
  if (T.k === 'duel' && T.who) L.push(T.st === 'won' ? [(T.nm || 'you') + ' beat ' + T.who + ' ' + hGateAt(T.side) + ', and the band went home', '#7ddc6f'] : T.st === 'lost' ? [T.who + ' had the better of ' + (T.nm || 'you') + ' ' + hGateAt(T.side), '#ff9a8a'] : T.st === 'refused' ? [(T.co ? 'nobody would meet ' : 'you would not meet ') + T.who + ': the band came on with them', '#b9bdd0'] : T.st === 'late' ? [T.who + ' called you out, and nobody came', '#b9bdd0'] : null);
  if (T.k === 'site' && T.site) { const P = T.site, nm = hTwistSiteName(P); L.push(P.st === 'taken' ? ['lost while they were at your gate: ' + nm, '#ff6b6b'] : P.st === 'held' ? ['held: ' + nm + ', where ' + P.dead + ' of ' + P.n0 + ' of theirs lie', '#7ddc6f'] : P.st === 'on' ? [P.n0 + ' of theirs are still at ' + nm, '#ff9a8a'] : ['the band sent round for ' + nm + ' turned for home', '#b9bdd0']); }
  const lines = L.filter(Boolean); if (!lines.length) return;
  const Rp = hRaidCardOf(rv); if (Rp) Rp.lines.splice(min(2, Rp.lines.length), 0, ...lines); else hSay(cap1(lines[0][0]) + '.', lines[0][1]);
}
// the card a raid's end has just put up for this rival (7-raids.js hRaidEnd): the newest whose first line names them
function hRaidCardOf(rv) { const all = [TOWN.report, ...(TOWN.repq || [])].filter(Boolean), head = rv.n + ' of ' + rv.hold + ': '; for (let i = all.length - 1; i >= 0; i--) { const l = all[i].lines && all[i].lines[0]; if (l && String(Array.isArray(l) ? l[0] : l).startsWith(head)) return all[i]; } return null; }
