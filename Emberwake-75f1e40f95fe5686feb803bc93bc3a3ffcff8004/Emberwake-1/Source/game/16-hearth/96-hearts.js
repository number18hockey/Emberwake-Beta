// ============================================================
//  THE HEARTH: the people's hearts (wish list of 2026-12-27, batch G).
//  What each of the town's people carries that no card says: how they are in themselves, whether they are hurt, how long
//  they have been here, and, very rarely, whether they mean the town harm.
//    hurt        work can hurt whoever does it (the mine and the axe most, the field least; more in the dusk, in a storm
//                and on an empty store), and so can an enemy's blow on anyone it reaches out of doors: a raider with
//                nobody left to fight strikes at whoever stands by. Hurt, they limp, walk at about half their pace and
//                do half their work, for three days. A while under the healer's roof mends it (they take themselves
//                there by day), or a while beside a medic of the army within the walls, whichever is nearer; herb beds
//                shorten the three days. Hurt in a fight and
//                struck again, they may die of it.
//    morale      a number from 0 to 100 that is never shown. Each morning it moves toward where their home and its
//                comforts put it (55-homes.js), less for a town where nothing new has been finished in days and for an
//                empty store. A blow from a warden, a death, a raid lost or won, a building finished and a festival
//                move it at once.
//    revolt      a town whose morale is low, or where nothing has changed for a long time, may rise one morning: nobody
//                works, they run about the street by day, and the squads stand at their posts and take no order. It
//                ends when something is finished, the fire raised, a festival held or a raid beaten; else in a day and
//                a half.
//    leaving     now and then, of a morning, someone takes to the road again: the newer they are and the worse they
//                live, the likelier. They are off the roll at once and walk out with a bundle, on and on, until they
//                are among trees or nobody can see them. One sent away walks out the same way. Nobody vanishes on the spot.
//    harm        once in a great while one of them turns (the chance is asked for each of them four times a day; one at
//                a time). Nothing shows it. Now and then they steal from the store, undo part of a building going up or
//                trample a field, or set a house alight by night: only when nobody is near. Whoever sees it done (a
//                warden, a soldier, the watch, anyone awake out of doors) has them sent away for good. And when raiders
//                are out in the street they go over to them.
//    the warden  a blow of your own on one of the town is felt, by them and by everyone who saw it. A second soon after
//                hurts them.
//  Numbers: BALANCE_CONFIG.hearts. Kept in the save (hearts), each of the people by name; the town's own days are its
//  clock (hHeartNow). In a shared town all of it is the host's: a friend's game is told what there is to see (who limps,
//  who walks away), and a friend's blow on one of the town is asked of the town (98-together.js).
// ============================================================
const HHEART = { w: null, gone: [], id: 0, askN: undefined, festD: 0, now: 0, riot: false, hitT: -1 };
const HHK = () => BALANCE_CONFIG.hearts;
const HHURT_BY = ['work', 'fight', 'blow'];
// the town's own time, in days and parts of a day: the day's number and how far past dawn it stands (1-hearth.js). It is
// kept with the town and told to a friend's game, so "until then" means the same in every copy of the town
const hHeartNow = () => hTownDay() + hDayPhase();
const hHeartsOf = S => S.hearts || (S.hearts = hHeartsBlank().hearts);

// ---------------- kept with the town ----------------
// rev: until when the town is risen (0: it is not). revD: the day the last rising ended. newD: the day something new was
// last finished. dawn: the day whose morning has been looked at. left: the names of the last few who went, were sent
// away or died (nobody new is given one of them: hNamesUsed below)
function hHeartsBlank() { return { hearts: { rev: 0, revD: 0, newD: 0, dawn: 0, left: [] } }; }
// (each of the people, by name: morale, the day they came, hurt until when and by what, turned, the next deed, what they took)
function hHeartsSave() {
  const S = HS, H = hHeartsOf(S), f = {};
  for (const p of S.folk) { const h = hHurt(p), a = [round(hMorOf(p)), p.day0 | 0, h ? r2(p.hurt) : 0, h ? max(0, HHURT_BY.indexOf(p.hurtBy)) : 0, p.evil ? 1 : 0, p.evil ? r2(p.evD || 0) : 0]; if (p.loot) a.push(p.loot); f[p.n] = a; }
  return { hearts: { f, rev: r2(H.rev || 0), revD: H.revD | 0, newD: H.newD | 0, dawn: H.dawn | 0, left: (H.left || []).slice(-8) } };
}
function hHeartsLoad(S, d) {
  const q = d && d.hearts && typeof d.hearts === 'object' ? d.hearts : null, H = S.hearts = hHeartsBlank().hearts, F = q && q.f && typeof q.f === 'object' ? q.f : {}, M = HHK().mor;
  if (q) { H.rev = max(0, num(q.rev, 0)); H.revD = max(0, q.revD | 0); H.newD = max(0, q.newD | 0); H.dawn = max(0, q.dawn | 0); if (Array.isArray(q.left)) H.left = q.left.filter(n => typeof n === 'string' && n.length < 40).slice(-8); }
  for (const p of S.folk) {
    const a = Array.isArray(F[p.n]) ? F[p.n] : null; if (!a) { if (!q) p.day0 = max(1, (S.day | 0) - 8); continue; }   // (a town from before this: its people are no newcomers)
    p.mor = clamp(num(a[0], M.start), 0, 100); p.day0 = max(0, a[1] | 0); if (a[2] > 0) { p.hurt = +a[2]; p.hurtBy = HHURT_BY[a[3] | 0] || 'work'; }
    if (a[4]) { p.evil = 1; p.evD = max(0, num(a[5], 0)); }
    if (a[6] && typeof a[6] === 'object') { const L = {}; let n = 0; for (const r of HRES) if (a[6][r] > 0) { L[r] = a[6][r] | 0; n++; } if (n) p.loot = L; }
  }
}

// ---------------- morale ----------------
const hMorOf = f => f.mor === undefined ? HHK().mor.start : f.mor;
function hMor(f, d) { f.mor = clamp(hMorOf(f) + d, 0, 100); }
function hMorAll(d, but) { for (const f of HS.folk) if (f !== but) hMor(f, d); G.dirty = true; }
function hMorMean() { const F = HS.folk; return F.length ? F.reduce((a, f) => a + hMorOf(f), 0) / F.length : HHK().mor.start; }
// something new stands, or a raid is beaten: the days with nothing new are counted from now, and a rising is over
function hHeartNew(m) {
  const S = HS; if (!S || hCoGuest()) return; const H = hHeartsOf(S); H.newD = hTownDay(); if (m) hMorAll(m); if (H.rev > 0) hRevoltEnd(); G.dirty = true;
}
// how a raid ended, felt by everyone (7-raids.js hRaidEnd)
function hHeartRaid(R, won) {
  const M = HHK().mor, fell = R.log && Array.isArray(R.log.fell) ? R.log.fell.length : 0;
  hMorAll(won ? M.won : R.sacked ? -M.sacked : R.paid ? -M.paid : R.hide ? -M.hid : -M.lost);
  if (fell) hMorAll(-min(M.soldiers, fell * M.soldier));
  if (won) hHeartNew(0);
}
// the morning: everyone's morale moves toward where their life puts it; then whether the town rises, and whether someone leaves
function hHeartMorning() {
  const S = HS, H = hHeartsOf(S), M = HHK().mor, d = hTownDay(), stale = clamp((d - H.newD - M.stale[0]) * M.stale[1], 0, M.stale[2]), hungry = S.hungry > 6 ? M.hungry : 0;
  for (const f of S.folk) { const m = hMorOf(f), base = M.base[hMoodOf(f)] - stale - hungry; f.mor = clamp(m + (base - m) * M.pull, 0, 100); }
  hRevoltAsk(); if (!hRevolt()) hLeaveAsk();
  G.dirty = true;
}

// ---------------- hurt ----------------
const hHurt = f => f.hurt > 0 && f.hurt > hHeartNow();
function hHurtSet(f, by) {
  const S = HS, B = HHK().hurt, M = HHK().mor, was = hHurt(f), L = f.job && S.lots[f.job];
  f.hurt = r2(hHeartNow() + B.days * (hKindOn('apothecary') ? B.herbs : 1)); f.hurtBy = by; f.heal = 0;
  if (was) return;
  hMor(f, -M.hurt); if (f.job) for (const o of S.folk) if (o !== f && o.job === f.job) hMor(o, -M.mates);
  hSay(by === 'work' ? f.n + ' has been hurt at ' + (L ? 'the ' + hDef(L).n.toLowerCase() : 'the building') + '.' : by === 'fight' ? f.n + ' has been struck, and is hurt.' : f.n + " has been hurt by a warden's blow.", '#ff9a8a');
  hDirty();
}
function hHealed(f) { f.hurt = 0; f.hurtBy = null; f.heal = 0; if (f.hgo) hHeartFree(f); hDirty(); }
// where the hurt are mended: the healer's roof (not while it burns), or the nearest of the army's medics who is in the
// town, at its gates (a squad's post is a step outside them) or on their leader's round down the road (96-leaders.js),
// whichever of the two is nearer (hHealStep). on: someone is on their way to one already, and a medic who has stepped a
// little further off is still theirs
function hHealHut() { const k = hKindOn('healer'); return k && !HS.lots[k].fire ? k : null; }
function hHealMedic(f, on) { const far = HHK().hurt.medicAt[on ? 1 : 0]; let best = null, bd = 1e9; for (const a of HS.army) { const u = a.u; if (!u || !(u.medic > 0) || !hFit(a) || !hAlive(u) || !hInWalls(u, far)) continue; const d = hypot(u.x - f.x, u.y - f.y); if (d < bd) { bd = d; best = u; } } return best; }
// work, asked now and then whether it has hurt someone: by the yard, and the more in the dusk, in foul weather and on an
// empty store. Hurt already and hurt again in rough conditions, they may die of it
function hHurtAtWork() {
  const S = HS, B = HHK().hurt, dice = HHK().dice; if (!(dice > 0) || G.dn <= .3 || S.raid || HDEF.on || hRevolt()) return;
  const W = HWX, rough = (G.dn < .5 ? 1 : 0) + (W.amt > .3 && (W.k === 'storm' || W.k === 'gale' || W.k === 'hail') ? 1 : 0) + (S.hungry > 6 ? 1 : 0), k = Math.pow(B.rough, rough) * B.every / B.day * dice;
  for (const f of S.folk.slice()) {
    const L = f.job && S.lots[f.job], kind = L ? L.k : f.act === 'build' ? 'build' : ''; if (!kind || f.in || f.shel || f.hgo || f.ev || f.riot || f.st === 'come' || f.st === 'home') continue;
    if (Math.random() >= (B.work[kind] || B.other) * k * hSoulK(f, 'hardy')) continue;   // (the hardy less often: 96-souls.js)
    if (!hHurt(f)) hHurtSet(f, 'work');
    else if (rough && Math.random() < B.die) hFolkDie(f, f.n + ' has died of their hurts at ' + (L ? 'the ' + hDef(L).n.toLowerCase() : 'the building') + '.');
  }
}
// each yard: how much of its work its hands do, for the hurt among them (L.hf: hWorkK)
function hHurtYards() {
  const S = HS, B = HHK().hurt, n = {}, h = {};
  for (const f of S.folk) if (f.job) { n[f.job] = (n[f.job] | 0) + 1; if (hHurt(f)) h[f.job] = (h[f.job] | 0) + 1; }
  for (const k in S.lots) S.lots[k].hf = n[k] ? 1 - (h[k] | 0) / n[k] * (1 - B.yard) : 1;
}
{ const f0 = hWorkK; hWorkK = function (L) { const k = f0.apply(this, arguments); return hRevolt() ? 0 : L && L.hf !== undefined ? k * L.hf : k; }; }
// the hurt walk slower, wherever they are going
{ const f0 = hStep; hStep = function (f, sp) { return f0.call(this, f, f.hurt > 0 && hHurt(f) ? sp * HHK().hurt.pace : sp); }; }

// ---------------- blows ----------------
// a blow has been struck (12-units.js hStrike): it lands on one of the town too, if they stand in its reach and its arc.
// An enemy's hurts them; the warden's own is felt (and counts only when it landed on nothing else)
{ const f0 = hHit; hHit = function (a) { if (a && a === HU.cmd) HHEART.hitT = HU.t; return f0.apply(this, arguments); }; }
{ const f0 = hStrike; hStrike = function (u) { const setp = u.setp, a = u.aa, K = HKIT[u.kit], r = f0.apply(this, arguments); if (!setp && K && !K.range) hBlowFolk(u, K, a); return r; }; }
function hBlowFolk(u, K, a) {
  const S = HS; if (!S || !S.folk || !S.folk.length) return; const mine = u === HU.cmd, foe = u.team !== 0 && !u.calm && !u.prey && !HU.truce[u.team];
  if (mine ? !onlineCanBuild() || HHEART.hitT === HU.t || (hCoGuest() && COOP.permission !== 'partner') : !foe || hCoGuest()) return;
  const reach = K.reach + (K.lunge ? K.lunge * 3 : 0) + (u.rch || 0); let best = null, bs = 1e9;
  for (const f of S.folk) {
    if (f.out || f.in) continue; const dx = f.x - u.x, dy = f.y - u.y; if (abs(dx) > reach + 5 || abs(dy) > reach + 5) continue; const d = hypot(dx, dy); if (d > reach + 4) continue;
    let da = atan2(dy, dx) - a; da = atan2(sin(da), cos(da)); if (abs(da) > K.arc + (d < 8 ? .6 : 0)) continue; const s = abs(da) + d * .02; if (s < bs) { bs = s; best = f; }
  }
  if (!best) return; if (mine) hHeartHit(best); else hFoeBlow(best, u);
}
// a warden has struck one of the town (in a friend's game: asked of the town, 98-together.js)
function hHeartHit(f) {
  const S = HS; if (!S || !f || !S.folk.includes(f) || f.out || f.in) return false;
  if (hCoGuest()) return true;
  const M = HHK().mor, B = HHK().hurt, c = HU.cmd;
  hMor(f, -M.hit); for (const o of S.folk) if (o !== f && !o.out && !o.in && hypot(o.x - f.x, o.y - f.y) < M.sawR) hMor(o, -M.saw);
  f.reel = B.reel; if (c) f.face = c.x >= f.x ? 1 : -1; hFx('dust', f.x, f.y - 10, { life: 12 }); hFolkSound(f, 'thud');
  if (f.hitT > TOWN.t && !hHurt(f)) hHurtSet(f, 'blow'); f.hitT = TOWN.t + B.again;
  G.dirty = true; return true;
}
// an enemy's blow has landed on one of the town: hurt; or, hurt in a fight already, perhaps dead of it
function hFoeBlow(f, u) {
  const B = HHK().hurt; if (f.hitF > TOWN.t) return; f.hitF = TOWN.t + B.gap; f.face = u.x >= f.x ? 1 : -1;
  if (Math.random() >= hSoulK(f, 'nimble')) { hFx('dust', f.x, f.y - 2, { life: 10 }); return; }   // (the nimble slip it, as often as not: 96-souls.js)
  hFx('dust', f.x, f.y - 10, { life: 12 }); hFolkSound(f, 'thud');
  if (hHurt(f) && f.hurtBy === 'fight' && Math.random() < B.die * HHK().dice) { hFolkDie(f, f.n + (u.raid ? ' has been killed in the raid.' : ' has been killed by ' + (u.name || 'a beast') + '.')); return; }
  hHurtSet(f, 'fight');
}
// while there is danger: an enemy with nobody to fight, and one of the town within arm's reach out of doors, strikes at them
// (never one who runs)
function hFoesAtFolk() {
  const S = HS; if (!S.raid && !HWD.danger && !HDEF.on) return;
  for (const f of S.folk) {
    if (f.out || f.in || f.hitF > TOWN.t) continue;
    hNear(f.x, f.y, 26, u => {
      if (u.team === 0 || u.calm || u.prey || u.fly || !hAlive(u) || u.st !== 'idle' || u.cd > 0 || u.rout || u.flee > 0 || HU.truce[u.team]) return; const K = HKIT[u.kit]; if (!K || K.range) return;
      if (hypot(u.x - f.x, u.y - f.y) > K.reach + 5 || (u.atkT && hAlive(u.atkT)) || hFoeNear(u, 40)) return;
      hAttack(u, atan2(f.y - u.y, f.x - u.x), null);
    });
  }
}

// ---------------- off the roll ----------------
// one of the town is no longer of it (as 65-whirlwind.js hTorTake: whatever they held, kept or were asked for is let go)
function hFolkGone(f) {
  const S = HS, i = S.folk.indexOf(f); if (i < 0) return false; if (f.chore) hChoreEnd(f); if (f.post) hPostFree(f); S.folk.splice(i, 1);
  const H = hHeartsOf(S), left = H.left || (H.left = []); left.push(f.n); if (left.length > 8) left.shift();
  for (const o of S.folk) if (o.chat === f) o.chat = null; if (HDEF.ringer === f) HDEF.ringer = null; if (TOWN.hoverFolk === f) TOWN.hoverFolk = null;
  f.job = null; f.shel = 0; f.in = 0; f.out = 0; f.tool = null; f.chat = null; f.wave = 0; f.cheer = 0; f.act = ''; f.ev = null; f.hgo = 0; f.riot = 0; f.reel = 0; f.carry = null; f.n8 = 0; f.sat = ''; f.st = 'idle';
  hAssign(); hDirty(); return true;
}
function hFolkDie(f, said) {
  const hid = !!f.out; if (!hFolkGone(f)) return;
  if (!hid) { hWalker(f, 'dead'); hFolkSound(f, 'thud'); }
  hMorAll(-HHK().mor.death); hSay(said, '#ff6b6b', { imp: 1 });
}
// someone takes to the road (why: 'hungry', the store was empty too long; 'ban', sent away; else of their own accord)
function hFolkLeaves(f, why) {
  if (!hFolkGone(f)) return false; hWalker(f, why === 'ban' ? 'ban' : 'leave');
  if (why !== 'ban') hSay(why === 'hungry' ? f.n + ' has left to find food elsewhere.' : f.n + ' is leaving the town, and takes the road out.', '#ff9a8a');
  return true;
}
// whether someone leaves this morning: one at most, the newer and the worse housed the likelier
function hLeaveAsk() {
  const S = HS, B = HHK().leave, d = hTownDay(), dice = HHK().dice; if (!(dice > 0) || S.folk.length < B.folk || S.raid) return;
  const L = S.folk.filter(f => !f.out && !f.evil && !f.ev && !f.hgo && !hHurt(f)), n = L.length, i0 = (Math.random() * n) | 0;
  for (let i = 0; i < n; i++) { const f = L[(i0 + i) % n], p = B.p * Math.pow(.5, max(0, d - (f.day0 || d)) / B.half) * B.mood[hMoodOf(f)] * dice * hSoulK(f, 'steady'); if (Math.random() < p) { hFolkLeaves(f, 'road'); return; } }   // (the steady less readily: 96-souls.js)
}

// (67-fallen.js: the names in use. Whoever is given a name next is not given one of theirs)
{ const f0 = hNamesUsed; hNamesUsed = function () { const u = f0.apply(this, arguments), H = HS && HS.hearts; if (H && H.left) for (const n of H.left) u.add(n); return u; }; }

// ---------------- those walking away, and those who lie where they fell ----------------
// (they are no longer of the town: HHEART.gone holds them until they are out of sight. k: 'leave', 'ban' or 'dead')
function hWalker(f, k) {
  const H = HHEART; f.away = { k, t: 0, a: 1, n: 0, sg: 0, fade: 0, gx: f.x, gy: f.y }; f.gid = ++H.id; f.px = f.x; f.py = f.y; f.rt = null; f.mv = 0;
  if (k === 'dead') f.act = 'fall'; else { f.carry = 'bundle'; hAwayAim(f); }
  H.gone.push(f); if (H.gone.length > 8) H.gone.shift();
}
// where they make for: the nearest trees out along their side of the road, or on along the road; each time they get
// there and are still watched, somewhere further
function hAwayAim(f) {
  const A = f.away, C = HC, mid = hMid(), sg = A.sg || (A.sg = f.x >= mid ? 1 : -1), n = ++A.n;
  let gx = mid + sg * (hTownHalf() + 300 + n * 360), gy = HPLAN.walk + (((f.seed * 7 + n * 13) % 9) - 4) * 30;
  if (C.k) {
    let bd = 1e9;
    for (let k = 0; k < 24; k++) { const x = f.x + sg * (120 + (k % 8) * 70), y = HPLAN.walk + ((k >> 3) - 1) * 150 + ((f.seed + k * 5) % 7) * 12; if (!hInCountry(x, y, 24) || hClaimGap(x, y) < 200 || hKindAt(x, y) !== HK.wood) continue; const d = hypot(x - f.x, y - f.y); if (d < bd) { bd = d; gx = x; gy = y; } }
    gx = clamp(gx, C.x0 + 24, C.x0 + C.W - 24); gy = clamp(gy, C.y0 + 24, C.y0 + C.H - 24);
  }
  A.gx = gx; A.gy = gy; hGo(f, gx, gy);
}
function hGoneTick() {
  const H = HHEART, B = HHK().leave;
  for (let i = H.gone.length - 1; i >= 0; i--) {
    const f = H.gone[i], A = f.away; f.px = f.x; f.py = f.y; f.t++; A.t++; f.mv = 0;
    if (A.k === 'dead') { if (A.t > B.lie) A.a -= 1 / B.fade; }
    else {
      const far = hClaimGap(f.x, f.y) > B.far, seen = f.seenT >= TOWN.t - 3 || hCoLeast(f.x, f.y) < B.seen;
      if (far && !seen) A.a = 0; else if (far && HC.k && hKindAt(f.x, f.y) === HK.wood) A.fade = 1;
      if (A.fade) A.a -= 1 / B.fade;
      if (hStep(f, B.pace)) { const x0 = A.gx, y0 = A.gy; hAwayAim(f); if (hypot(A.gx - x0, A.gy - y0) < 30) A.fade = 1; }
    }
    if (A.a <= 0 || A.t > 36000) H.gone.splice(i, 1);
  }
}
// what a friend's game is told of them, and what it makes of it (99-alive.js hCoLifeOut, hCoLifeIn)
function hGoneOut() { return HHEART.gone.slice(0, 8).map(f => [f.gid, round(f.x), round(f.y), f.sk | 0, (f.face > 0 ? 1 : 0) | ((f.mv & 3) << 1) | (f.away.k === 'dead' ? 8 : 0), round(clamp(f.away.a, 0, 1) * 10)]); }
function hGoneIn(v) {
  const H = HHEART, C = HC, ids = new Set();
  for (const q of Array.isArray(v) ? v.slice(0, 8) : []) {
    if (!Array.isArray(q)) continue; const id = q[0] | 0, x = hCoLand(q[1], C.x0, C.W), y = hCoLand(q[2], C.y0, C.H), b = q[4] | 0, dead = !!(b & 8); ids.add(id);
    let f = H.gone.find(o => o.gid === id);
    if (!f) { f = { gid: id, n: '', sk: SK[q[3] | 0] ? q[3] | 0 : 20, x, y, px: x, py: y, face: 1, ph: 0, mv: 0, mvN: 0, t: 0, seed: (id * 37) % 1000, act: '', carry: null, tool: null, job: null, out: 0, in: 0, away: { k: 'leave', t: 0, a: 1 } }; H.gone.push(f); }
    f.nx = x; f.ny = y; f.face = b & 1 ? 1 : -1; f.mvN = (b >> 1) & 3; f.away.k = dead ? 'dead' : 'leave'; f.carry = dead ? null : 'bundle'; f.act = dead ? 'fall' : ''; f.away.a = clamp(num(q[5], 10), 0, 10) / 10;
  }
  H.gone = H.gone.filter(f => ids.has(f.gid));
}
function hGoneEase() {
  for (const f of HHEART.gone) {
    f.px = f.x; f.py = f.y; f.t++; if (f.nx === undefined) continue; const dx = f.nx - f.x, dy = f.ny - f.y, d = hypot(dx, dy); if (d > 90) { f.x = f.px = f.nx; f.y = f.py = f.ny; f.mv = 0; continue; }
    if (d > .4) { const s = min(d, max(.9, d * .2)); f.x += dx / d * s; f.y += dy / d * s; f.mv = f.mvN || 1; f.ph += .3; } else f.mv = 0;
  }
}
// drawn among everything else that stands (14-view.js); and that this game can see them is noted (hGoneTick)
function hGoneList(list, x0, x1, y0, y1, al) {
  for (const f of HHEART.gone) {
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue; f.seenT = TOWN.t; const fx = lerp(f.px, f.x, al), fy = lerp(f.py, f.y, al), a = clamp(f.away.a, 0, 1);
    list.push([f.y - (f.away.k === 'dead' ? 6 : 0), 2, () => { const c = wctx, a0 = c.globalAlpha; c.globalAlpha = a0 * a; hFolkDraw(f, fx, fy, true); c.globalAlpha = a0; }]);
  }
}

// ---------------- what takes someone from their day ----------------
// asked for each of the town each tick, after the tornado and the bell (5-folk.js hFolkTick, by way of hShelter): true
// while they are reeling from a blow, at a deed, on their way to be mended, or up in arms
{ const f0 = hShelter; hShelter = function (f) { return f0.apply(this, arguments) || hHeartFolk(f); }; }
function hHeartFolk(f) {
  const H = HHEART;
  if (f.reel > 0) { f.reel--; f.act = 'reel'; return true; }
  if (f.ev) return hEvilStep(f);
  if ((f.hgo || (f.hurt > 0 && f.hurt > H.now)) && hHealStep(f)) return true;
  if (H.riot) { if (hRiotStep(f)) return true; } else if (f.riot) hHeartFree(f);
  return false;
}
// taken from what they were at (as the bell takes them: 43-defence.js), and given back to it
function hHeartTake(f) {
  f.in = 0; f.pub = null; f.tool = null; f.wave = 0; f.cheer = 0; f.sat = ''; f.seat = null; f.shop = 0; f.late = 0;
  if (f.chore) hChoreEnd(f);
  if (f.chat) { if (f.chat.chat === f) f.chat.chat = null; f.chat = null; }
}
function hHeartFree(f) {
  f.hgo = 0; f.riot = 0; f.ev = null; f.heal = 0; f.in = 0; f.act = '';
  if (f.st === 'haul' || f.st === 'back' || f.st === 'come') return;
  f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 20 + f.seed % 60; f.ws = null; f.tool = null;
}
// hurt, by day: to whichever is nearer, the healer's door (and in, until it is mended) or a medic's side (and down
// beside them). f.hgo: 1 to the healer's, 2 to a medic. Should the one they chose be gone, to the other
function hHealStep(f) {
  const B = HHK().hurt;
  if (!hHurt(f)) { if (f.hgo) hHeartFree(f); return false; }
  const hut = hHealHut(), m = hHealMedic(f, f.hgo === 2);
  if (!f.hgo) {
    if (G.dn <= .3 || HS.raid || hRevolt() || f.carry || f.fetch || f.st === 'come' || f.st === 'haul' || f.st === 'back') return false;
    if (!hut && !m) return false;
    hHeartTake(f); f.heal = 0;
    if (hut && m) { const p = hLotStand(hut, f.seed, true); f.hgo = hypot(m.x - f.x, m.y - f.y) < hypot(p[0] - f.x, p[1] - f.y) ? 2 : 1; } else f.hgo = hut ? 1 : 2;
  }
  if (hRaidOn()) { hHeartFree(f); return false; }
  if (f.hgo === 1 && !hut) { if (!m) { hHeartFree(f); return false; } f.hgo = 2; f.in = 0; f.heal = 0; }   // (the roof is gone, or alight)
  if (f.hgo === 2 && !m) { if (!hut) { hHeartFree(f); return false; } f.hgo = 1; f.heal = 0; }   // (no medic within the walls any more)
  if (f.hgo === 1) {
    if (f.in) { if (++f.heal >= B.hut) hHealed(f); return true; }
    const p = hLotStand(hut, f.seed, true); hGo(f, p[0], p[1]); if (hStep(f, .42)) f.in = 1; return true;
  }
  f.in = 0; { const T = m.tend || (m.tend = {}); if (!(T.t > HU.t) || T.n === f.n) { T.t = HU.t + 3; T.n = f.n; T.x = f.x; T.y = f.y; } }   // (the medic is theirs for now, and comes to them: hMedicBrain below. Kept as one thing: 98-together.js hCoCold tells a friend's game every plain number on a unit)
  const sd = f.x >= m.x ? 1 : -1; hGo(f, m.x + sd * 9, m.y + 1);
  if (hypot(f.x - m.x, f.y - m.y) <= B.medicR || hStep(f, .42)) { f.act = 'sit'; f.face = -sd; if (++f.heal >= B.medic) hHealed(f); }
  return true;
}
// a medic goes to one of the town who is on their way to them as they go to one of their own (6-army.js hMedicBrain),
// and keeps beside them, turned to them, until they are mended: a squad on its beat would else walk its medic off from
// under whoever had sat down by them. One of the army who needs them comes first, and so do an enemy at hand, a raid,
// the bell, and an order to follow, to charge or to fall back
{ const f0 = hMedicBrain; hMedicBrain = function (u) {
  const q = u.sq, T = u.tend;
  if (!T || !(T.t > HU.t) || !q || u.rest || q.ord === 'follow' || q.ord === 'charge' || q.ord === 'flank' || q.ord === 'back' || HS.raid || HDEF.on || hFoeNear(u, 60)) return f0.apply(this, arguments);
  if ((HU.t + u.id) % 15 === 0) u.care = hCareFor(u);
  if (u.care) return f0.apply(this, arguments);
  if (u.healCd > 0) u.healCd--;
  const d = hypot(T.x - u.x, T.y - u.y); u.atSlot = false; u.tgt = null;
  if (d > 10) { hWalkTo(u, T.x - (T.x > u.x ? 7 : -7), T.y, d > 40 ? 1.25 : 1); return; }
  u.ang = atan2(T.y - u.y, T.x - u.x); u.face = T.x >= u.x ? 1 : -1; u.brace = 1;
}; }
// up in arms: about the street at a run, this way and that
function hRiotStep(f) {
  if (f.carry || f.st === 'come') return false;
  if (!f.riot) { hHeartTake(f); f.riot = 1; f.rT = 0; }
  if (--f.rT <= 0 || (abs(f.tx - f.x) < 2.5 && abs(f.ty - f.y) < 2)) { f.rT = 60 + ((Math.random() * 100) | 0); hGo(f, hMid() + frand(-1, 1) * max(40, hTownHalf() - 16), frand(HPLAN.fire - 8, HPLAN.walk + 22)); }
  hStep(f, .8); f.act = 'riot'; return true;
}

// ---------------- the town rises ----------------
const hRevolt = () => !!(HS && HS.hearts && HS.hearts.rev > 0 && HS.hearts.rev > hHeartNow());
// asked each morning: the lower the town's mean morale, and the longer since anything new, the likelier
function hRevoltAsk() {
  const S = HS, H = hHeartsOf(S), B = HHK().revolt, d = hTownDay(); if (hRevolt() || S.raid || S.folk.length < B.folk || d - (H.revD | 0) < B.rest) return;
  const p = min(B.most, B.lowK * max(0, B.low - hMorMean()) + min(B.stale[2], B.stale[1] * max(0, d - H.newD - B.stale[0])));
  if (Math.random() < p * HHK().dice) hRevoltStart();
}
function hRevoltStart() {
  const S = HS, H = hHeartsOf(S); H.rev = r2(hHeartNow() + HHK().revolt.days);
  hArmyStandDown(); sfx('drum', 0);
  hSay('The town has risen against you: nobody will work, and the soldiers will not hear you.', '#ff6b6b', { imp: 1 }); hDirty();
}
function hRevoltEnd() {
  const S = HS, H = hHeartsOf(S); if (!(H.rev > 0)) return; H.rev = 0; H.revD = hTownDay(); H.newD = hTownDay(); hMorAll(HHK().mor.after);
  for (const f of S.folk) if (f.riot) hHeartFree(f);
  hSay('The town is quiet again, and back at its work.', '#7ddc6f', { imp: 1 }); hDirty();
}
// every squad to its post (as the order does: 6-army.js hOrder)
function hArmyStandDown() { const A = HARMY; for (let i = 0; i < 4; i++) { const q = A.q[i], Q = HS.sq[i]; if (!q || !Q || !q.n) continue; Q.o = 'post'; const P = hPostFor(i); hSquadGo(q, P[0], P[1], P[2]); } }
// (an order given all the same is answered, to whoever gave it: 99-members.js hSqNo)
function hRevoltNo() { sfx('deny'); hSqNo('The town has risen: the soldiers will not hear you.'); return false; }
{ const f0 = hOrder; hOrder = function () { return hRevolt() ? hRevoltNo() : f0.apply(this, arguments); }; }
{ const f0 = hRally; hRally = function () { return hRevolt() ? hRevoltNo() : f0.apply(this, arguments); }; }

// ---------------- the one who means harm ----------------
// asked for each of the town, a few times a day, while nobody has turned
function hEvilAsk() {
  const S = HS, B = HHK().evil, dice = HHK().dice; if (!(dice > 0) || S.folk.length < B.folk || S.folk.some(f => f.evil)) return;
  for (const f of S.folk) if (Math.random() < B.p * dice) { f.evil = 1; f.evD = r2(hHeartNow() + frand(B.deed[0], B.deed[1]) / 36000); hDirty(); return; }
}
// is anyone near enough to see what is done at a place: a warden, one of the army, the watch, anyone awake out of doors
function hEvilSeenAt(x, y, f) {
  const B = HHK().evil.seen; if (hCoLeast(x, y) < B.warden) return true; let hit = false;
  hNear(x, y, B.army, o => { if (!hit && o.team === 0 && hAlive(o) && hypot(o.x - x, o.y - y) < B.army) hit = true; }); if (hit) return true;
  for (const e of HVIL.ppl) if (e.k === 'watch' && hypot(e.x - x, e.y - y) < B.army) return true;
  for (const o of HS.folk) if (o !== f && !o.out && !o.in && o.act !== 'sleep' && hypot(o.x - x, o.y - y) < B.folk * hSoulK(o, 'sharp')) return true;   // (the sharp from further: 96-souls.js)
  return false;
}
// the nearest home that is not their own, to set alight
function hEvilHouse(f) { const S = HS; let best = null, bd = 1e9; for (const k in S.lots) { const L = S.lots[k]; if (L.k !== 'house' || L.lv < 1 || L.fire || k === f.home) continue; const p = hLotAt(k), d = hypot(p[0] - f.x, p[1] - f.y); if (d < bd) { bd = d; best = k; } } return best; }
// now and then: when raiders are out in the street, over to them; else, when it is time and nobody is at the place, a deed
function hEvilTick(f) {
  const S = HS, B = HHK().evil, R = S.raid;
  if (R) { if (f.ev) hHeartFree(f); if (R.st === 'on' && !f.out) hEvilTurns(f, R); return; }
  if (f.ev || f.out || f.shel || f.hgo || f.riot || f.reel > 0 || f.carry || f.fetch || HDEF.on || hHurt(f) || hHeartNow() < (f.evD || 0) || f.st === 'come' || f.st === 'haul' || f.st === 'back') return;
  const night = G.dn <= .3, opts = [], res = HRES.filter(r => hStockN(r) >= B.steal[1] * 2);
  const site = S.queue.find(k => S.lots[k] && S.lots[k].up && S.lots[k].b > .1), field = Object.keys(S.lots).find(k => S.lots[k].k === 'farm' && S.lots[k].lv > 0), house = night ? hEvilHouse(f) : null;
  if (res.length && B.w.steal > 0) opts.push(['steal', B.w.steal]); if ((site || field) && B.w.wreck > 0) opts.push(['wreck', B.w.wreck]); if (house && B.w.torch > 0) opts.push(['torch', B.w.torch]);
  if (!opts.length) { f.evD = r2(hHeartNow() + .05); return; }
  let w = Math.random() * opts.reduce((a, o) => a + o[1], 0), k = opts[0][0]; for (const o of opts) { if ((w -= o[1]) < 0) { k = o[0]; break; } }
  let at, key = null, r = null;
  if (k === 'steal') { r = fpick(res); const d = hStoreDoor(f.x); at = [d[0] + (f.seed % 7) - 3, d[1] + 1]; }
  else if (k === 'wreck') { key = site || field; at = hLotStand(key, f.seed, false); }
  else { key = house; at = hBurnSpot(key); }
  if (hEvilSeenAt(at[0], at[1], f)) { f.evD = r2(hHeartNow() + .02); return; }   // (somebody is there: later)
  hHeartTake(f); f.ev = { k, key, r, x: at[0], y: at[1], t: 0, st: 'go' };
}
// at it: to the place, then the deed itself, which takes a while and is done only at its end; seen at it, they are sent away
function hEvilStep(f) {
  const B = HHK().evil, E = f.ev;
  if (HS.raid) { hHeartFree(f); return false; }
  if (E.st === 'go') { hGo(f, E.x, E.y); if (hStep(f, .5)) { E.st = 'do'; E.t = 0; } else if (++E.t > 2400) { hHeartFree(f); f.evD = r2(hHeartNow() + .05); return false; } return true; }
  E.t++; f.act = E.k; if (E.key && HS.lots[E.key]) { const p = hLotAt(E.key); if (abs(p[0] - f.x) > 3) f.face = p[0] > f.x ? 1 : -1; }
  if (E.t % 10 === 0 && hEvilSeenAt(f.x, f.y, f)) { hBanish(f); return true; }
  if (E.t >= B.take) { hEvilDone(f, E); f.evD = r2(hHeartNow() + frand(B.deed[0], B.deed[1]) / 36000); hHeartFree(f); }
  return true;
}
function hEvilDone(f, E) {
  const S = HS, B = HHK().evil, L = E.key ? S.lots[E.key] : null;
  if (E.k === 'steal') { const have = hStockN(E.r), n = min(have, clamp(round(have * B.steal[0]), B.steal[1], B.steal[2])); if (n > 0) { S.stock[E.r] = max(0, S.stock[E.r] - n); hOvnNote(E.r, -n, 'gone missing'); f.loot = f.loot || {}; f.loot[E.r] = (f.loot[E.r] | 0) + n; } }
  else if (E.k === 'wreck') { if (L && L.up) { L.b = max(0, L.b - B.wreck); hFolkSound(f, 'brk'); } else if (L && L.k === 'farm') L.acc = max(0, (L.acc || 0) - B.crop); }
  else if (L && L.lv > 0 && !L.fire) hSetFire(E.key);
  hDirty();
}
// seen at it: what they took goes back to the store, and they walk out for good
function hBanish(f) {
  const E = f.ev, what = !E ? 'doing the town harm' : E.k === 'steal' ? 'stealing from the store' : E.k === 'torch' ? 'setting a house alight' : 'breaking what the town has made';
  if (f.loot) { for (const r of HRES) if (f.loot[r] > 0) hAdd(r, f.loot[r]); f.loot = null; }
  f.ev = null; f.evil = 0; if (!hFolkLeaves(f, 'ban')) return;
  hSay(f.n + ' was caught ' + what + ', and is sent away for good.', '#ff9a8a', { imp: 1 });
}
// the raiders are in the street: one of theirs now, in their colours, with whichever band of them still stands
function hEvilTurns(f, R) {
  const S = HS, rv = S.rivals[R.ri], q = (R.sq || []).find(s => s.units.some(hAlive)); if (!rv || !q) return;
  const x = f.x, y = f.y, nm = f.n; if (!hFolkGone(f)) return;
  const u = hRaider('brute', x, y, 3 + R.ri, rv.col, rv.str, R.tier, { raid: R, onDie: hRaiderDie, name: nm });
  hJoin(q, u); R.units.push(u); R.n0++;
  hSay(nm + ' has gone over to the raiders!', '#ff6b6b', { imp: 1 });
}
// a field being trampled, a building being broken at: what flies, what is heard, and the crop lying flat after (in every game)
function hWreckShow() {
  const S = HS, c = HU.cmd;
  for (const f of S.folk) {
    if (f.act !== 'wreck' || f.out || f.in) continue; let farm = null;
    for (const k in S.lots) { const L = S.lots[k]; if (L.k !== 'farm' || L.lv < 1) continue; const r = hLotRect(k); if (r && f.x > r[0] - 4 && f.x < r[0] + r[2] + 4 && f.y > r[1] - 4 && f.y < r[1] + r[3] + 6) { farm = k; break; } }
    if (farm) { HGAME.tramp[farm] = TOWN.t + BALANCE_CONFIG.wildlife.fox.marks; HGAME.trod.add(S.lots[farm].seed | 0); }
    if (!fxPlain()) hFx('fleck', f.x + f.face * 4, f.y - 4, { life: 20 + ((Math.random() * 12) | 0), col: farm ? hFoxCrop(S.lots[farm]) : '#8a6644', vx: frand(-.7, .7), vy: -.6 - Math.random() * .8 });
    if (c && TOWN.t % 24 === 0 && abs(c.x - f.x) < 320 && abs(c.y - f.y) < 220) sfx(farm ? 'rustle' : 'chop', 120);
  }
}

// ---------------- each tick ----------------
// the host's: those walking away, enemies among the folk, work that hurts, the rising running out, who has turned, the morning
function hHeartTick() {
  const S = HS, H = HHEART, A = hHeartsOf(S), B = HHK(), d = hTownDay(), t = TOWN.t;
  if (H.w !== S) { H.w = S; H.gone.length = 0; H.askN = undefined; }
  if (!A.newD) A.newD = d;
  hGoneTick();
  if (t % 6 === 0) hWreckShow();
  if (t % 20 === 0) hFoesAtFolk();
  if (t % 60 === 0) hHurtYards();
  if (t % B.hurt.every === 0) hHurtAtWork();
  if (A.rev > 0 && !hRevolt()) hRevoltEnd();
  if (t % 30 === 0) {
    for (const f of S.folk) { if (f.day0 === undefined) f.day0 = d; if (f.hurt > 0 && !hHurt(f)) hHealed(f); }
    const e = S.folk.find(f => f.evil); if (e) hEvilTick(e);
  }
  { const n = floor(hHeartNow() * B.evil.asks); if (H.askN === undefined) H.askN = n; else if (n !== H.askN) { H.askN = n; hEvilAsk(); } }
  if (A.dawn !== d && G.dn > .5) { A.dawn = d; hHeartMorning(); }
}
// a friend's game: those walking away go as they are told, and what a deed throws up is seen
function hHeartGuestTick() { hGoneEase(); if (TOWN.t % 6 === 0) hWreckShow(); }
{ const f0 = hLifeTick; hLifeTick = function () { f0.apply(this, arguments); if (!HS) return; if (hCoGuest()) hHeartGuestTick(); else hHeartTick(); }; }
// the folk's own tick: the hour is read once for all of them; and after it whoever is hurt and walking with empty hands limps
{ const f0 = hFolkTick; hFolkTick = function () {
  const H = HHEART; H.now = hHeartNow(); H.riot = hRevolt() && G.dn > .3 && !hRaidOn();
  const r = f0.apply(this, arguments);
  for (const f of HS.folk) if (f.hurt > H.now && f.mv && !f.act && !f.carry && !f.tool && !f.out && !f.in) f.act = 'limp';
  return r;
}; }

// ---------------- what else moves morale, and what ends a rising ----------------
{ const f0 = hBuilt; hBuilt = function (key) { const r = f0.apply(this, arguments), L = HS.lots[key]; hHeartNew(L && HB[L.k].row !== 'x' ? HHK().mor.built : 0); return r; }; }
{ const f0 = hGateDone; hGateDone = function () { const r = f0.apply(this, arguments); hHeartNew(HHK().mor.built); return r; }; }
{ const f0 = hRaiseFire; hRaiseFire = function () { const r = f0.apply(this, arguments); if (r === true) hHeartNew(0); return r; }; }
{ const f0 = hVilFest; hVilFest = function () { const was = HVIL.fest | 0, r = f0.apply(this, arguments); if (HS && HVIL.fest > was && !hCoGuest() && HHEART.festD !== hTownDay()) { HHEART.festD = hTownDay(); hMorAll(HHK().mor.fest); if (hHeartsOf(HS).rev > 0) hRevoltEnd(); } return r; }; }
{ const f0 = hRaidEnd; hRaidEnd = function (R) { const S = HS, n0 = S.raids, w0 = S.won, r = f0.apply(this, arguments); if (HS === S && S.raids > n0) hHeartRaid(R, S.won > w0); return r; }; }

// ---------------- what is said of them, and how they look ----------------
{ const f0 = hFolkNow; hFolkNow = function (f) { return f.reel > 0 ? 'reeling from a blow' : f.hgo === 2 ? (f.act === 'sit' ? 'with the medic' : 'going to the medic') : f.hgo ? (f.in ? 'with the healer' : 'going to the healer') : f.riot ? 'will not work' : f0.apply(this, arguments); }; }
{ const f0 = hFolkDoing; hFolkDoing = function (f) { const r = f0.apply(this, arguments); if (!hCoGuest() && !f.hgo && hHurt(f)) r[1] = 'hurt: ' + r[1]; return r; }; }
Object.assign(HACT, {
  // hurt, and walking: the bad leg is set down short and stiff, the body dips over it, a hand goes to the thigh
  limp: { pose(P, t, f) { const s = max(0, sin(f.ph)); P.l2a *= .3; P.l2b = P.l2a - .12; P.lean = .14 + s * .12; P.bob -= s * 1.5; P.armB = .7; P.armBext = .55; P.armA = 1.2 + sin(f.ph) * .2; return null; } },
  // struck: back on their heels, an arm up
  reel: { pose(P, t) { P.lean = -.22; P.head = -.25; P.crouch = 2.5; P.armA = -1.5 + sin(t * .5) * .15; P.armExt = .6; P.armB = -1.1; P.armBext = .5; return null; } },
  // up in arms: both fists over their head
  riot: { pose(P, t) { const s = sin(t * .45); P.armA = -2.5 + s * .45; P.armB = -2.4 - s * .45; P.armExt = 1; P.armBext = 1; P.lean = .1; return null; } },
  // down, and still
  fall: { pose(P) { P.crouch = 9; P.lean = 1.45; P.head = .4; P.armA = 1.9; P.armB = 1.2; P.armExt = 1; P.armBext = .9; P.l1a = -1.35; P.l1b = -1.35; P.l2a = -1.2; P.l2b = -1.25; P.bob = 0; return null; } },
  // bent at the store's door with both hands in it, and a look over the shoulder now and then
  steal: { pose(P, t) { P.crouch = 4; P.lean = .32; P.head = sin(t * .06) > .55 ? -.5 : .15; P.armA = .9 + sin(t * .3) * .3; P.armB = 1.1 - sin(t * .3) * .25; P.armExt = .85; P.armBext = .8; return null; } },
  // laying about them with a hammer, twice as fast as anyone builds
  wreck: { pose(P, t) { const u = (t % 22) / 22; P.wAng = lerp(-2.7, 1.1, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .2; return IT.stone_hammer; } },
  // a brand held up to the eaves
  torch: { pose(P, t) { P.armA = -1.25 + sin(t * .2) * .12; P.armExt = 1; P.wAng = -1.7; P.lean = -.05; return IT.torch || null; } }
});
HSTILL.add('fall'); HLANTERN_ACT.push('limp');
// a bundle on the back of whoever walks away (99-boot.js)
function hHeartLooks() { HCARRY.bundle = { icon: spr(['........', '..kkkk..', '.kBBBBk.', 'kBbBBBBk', 'kBBBbBBk', 'kBBBBBBk', '.kBBBBk.', '..kkkk..'], { k: '#3d2a1e', B: '#b9966a', b: '#8a6644' }) }; }
