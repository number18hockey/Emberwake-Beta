// ============================================================
//  THE HEARTH: its people.
//  Everyone who comes to the fire is one of these: a name, a look, a place along the street (x, in world pixels)
//  and across it (y, on the town plan), and what they are doing. Both views draw the same people in the same
//  places: from the street you see x, from above you see both.
//    st      'come' walking in from the road    'idle' no work: wanders, or goes to whatever is being built
//            'start' to the yard                'leave' off past the lamps, tool on the shoulder (then out: away)
//            'back' home with a load            'haul' carrying what the yard has made to the store
//            'field' working the rows           'home' night: to a door (in: inside), or the fire if there is no roof
//    The yard makes its goods by itself while it has workers (hearthTick); these walks are what carries them in.
// ============================================================
const HNAMES = ['Maren', 'Tobin', 'Isolde', 'Garrick', 'Wren', 'Odo', 'Sabine', 'Corvin', 'Hale', 'Linnet', 'Bryn', 'Edda', 'Fenn', 'Rosa', 'Aldous', 'Mirel', 'Jory', 'Thessa', 'Brannoc', 'Ysolt', 'Kester', 'Nell', 'Osric', 'Pia', 'Rurik', 'Senna', 'Tamsin', 'Ulf', 'Vesna', 'Wystan', 'Anwen', 'Calder', 'Dara', 'Emrys', 'Faye', 'Gwil', 'Hesper', 'Ivo', 'Lorne', 'Moss'];
const HTALK = {
  idle: ['No work for me yet. Give me a yard and I will fill your store.', 'I can swing a hammer. Mark out a plot and watch.', 'I saw your light from the ridge. First light I had seen in nine days.'],
  build: ['Hold that beam. No, higher.', 'It goes up faster with more of us on it.', 'Good timber, this. It will stand.'],
  lumber: ['The trees past the east lamp are thick as a wall. We take the edge of them.', 'Wood for the fire, wood for the walls. It never stops.', 'Things move in the trees at dusk. We come in before then.'],
  mason: ['There is good stone in the hill, under all that ash.', 'A wall of this will still be here when we are not.', 'Stone is slow. Stone is always slow.'],
  farm: ['The ground here was a field once. It remembers.', 'Rain would help. Rain always helps.', 'Feed them and they stay. That is the whole of it.'],
  night: ['Keep the fire fed. I sleep better.', 'Quiet tonight. I do not trust it.', 'Sit a while. The dark is on the other side of the lamps.']
};
const HCARRY = {};
function hFolkNew(name, sk, job) {
  const i = HS ? HS.folk.length : 0, x = hMid() + ((i * 37) % 90) - 45, lane = HPLAN.r0 + 4 + (i * 5) % 17;
  return { n: name, sk: SK[sk] && sk >= 20 ? sk : 20 + (i % 8), job: job || null, x, px: x, y: lane, py: lane, lane, tx: x, ty: lane, face: i & 1 ? 1 : -1, ph: 0, st: job ? 'start' : 'idle', t: 0, wait: 40, carry: null, n8: 0, out: 0, in: 0, mv: 0, act: '', tool: null, hk: null, seed: (Math.random() * 1000) | 0 };
}
function hFolkFree(f) { f.job = null; f.carry = null; f.n8 = 0; f.tool = null; f.t = 0; f.wait = 30; if (f.out) { f.out = 0; f.st = 'come'; hGo(f, hMid() + (f.x < hMid() ? -1 : 1) * 30, f.lane); } else if (f.st !== 'home' && f.st !== 'come') f.st = 'idle'; }
// someone new walks in from the dark
function hFolkCome() {
  const used = new Set(HS.folk.map(f => f.n)), free = HNAMES.filter(n => !used.has(n)), name = free.length ? free[(Math.random() * free.length) | 0] : HNAMES[(Math.random() * HNAMES.length) | 0];
  const f = hFolkNew(name, 20 + ((Math.random() * 8) | 0), null), sg = Math.random() < .5 ? -1 : 1;
  f.x = f.px = hMid() + sg * (hTownHalf() + 150); f.st = 'come'; hGo(f, hMid() + sg * frand(16, 40), HPLAN.fire + 6);
  HS.folk.push(f); hSay(name + ' has come in from the road.', '#8ff5e6'); sfx('quest', 0); hAssign(); G.dirty = true;
  if (HS.folk.length === 1) say('Someone has come to your light. Idle hands build with you; give them a yard and they work it.');
}
const hGo = (f, x, y) => { f.tx = x; f.ty = y; };
// to a lot: a building's door on the far side of the street, or into a yard on the near side
function hGoLot(f, key) {
  const L = HS.lots[key], mx = hLotPx(hKeyI(key)); if (!L) return;
  if (hKeyRow(key) === 's') hGo(f, mx + ((f.seed * 7) % 40) - 20, HPLAN.s - 5 - (f.seed % 9));
  else { const s = hearthSprite(L.k, max(1, L.lv), L.seed); hGo(f, mx - s.ax + s.door + (f.seed % 5) - 2, HPLAN.n + 1); }
}
// the nearest place that takes goods in: a store's door, or the pile by the fire
function hStoreDoor(x) {
  let best = [hMid() - 30, HPLAN.fire + 5], bd = abs(x - best[0]);
  for (const key in HS.lots) { const L = HS.lots[key]; if (L.k !== 'store' || L.lv < 1) continue; const s = hearthSprite('store', L.lv, L.seed), dx = hLotPx(hKeyI(key)) - s.ax + s.door, d = abs(x - dx); if (d < bd) { bd = d; best = [dx, HPLAN.n + 1]; } }
  return best;
}
// one step toward where they are going: out to the road, along it, then across to the door. True once there.
function hStep(f, sp) {
  const dx = f.tx - f.x;
  if (abs(dx) > 1.5) {
    if (abs(f.y - f.lane) > 1.2 && abs(dx) > 12) { f.y += clamp(f.lane - f.y, -sp * 1.3, sp * 1.3); f.mv = 2; f.ph += sp * .42; }
    else { f.x += clamp(dx, -sp, sp); f.face = dx > 0 ? 1 : -1; f.mv = 1; f.ph += sp * .42; }
    return false;
  }
  if (abs(f.ty - f.y) > 1) { f.y += clamp(f.ty - f.y, -sp * 1.3, sp * 1.3); f.mv = 2; f.ph += sp * .42; return false; }
  return true;
}
// take up what the yard has made and set off for the store with it
function hFolkLoad(f, L, D) {
  const n = min(12, floor(L.acc || 0)); if (n < 1) { f.carry = null; f.st = 'start'; f.t = 0; return; }
  L.acc -= n; f.n8 = n; f.carry = D.res; f.st = 'haul'; const d = hStoreDoor(f.x); hGo(f, d[0], d[1]);
}
// ---------------- parties: hands with no trade, sent down the road ----------------
// Up to three people with nothing to do go out along one road and come back, a few minutes later, with what they
// could carry. The road is not safe: now and then one of them does not come back, unless a squad walks with them
// (and a squad out on the road is a squad not at its post).
const HPARTY_T = 7200, HPARTY_LOOT = [['wood', 9, 15, .34], ['stone', 6, 11, .24], ['food', 5, 9, .2], ['iron', 2, 4, .16], ['ember', 1, 2, .06]];
function hPartyWhy(side) {
  const S = HS; if (!S.fire) return 'light the fire first'; if (S.party.some(q => q.side === side)) return 'a party is out that way already';
  if (S.raid) return 'not with raiders about'; if (G.dn < .3) return 'not in the dark'; if (!S.folk.some(f => !f.job && !f.out && !f.party)) return 'nobody is free: it takes hands with no trade'; return '';
}
function hPartySend(side, sq) {
  const S = HS; if (hPartyWhy(side)) { sfx('deny'); return false; } const who = S.folk.filter(f => !f.job && !f.out && !f.party).slice(0, 3), id = ++S.pid, esc = sq >= 0 ? S.army.filter(a => a.sq === sq && hFit(a)) : [];
  for (const f of who) { f.party = id; f.st = 'party'; f.in = 0; f.tool = null; hGo(f, hMid() + side * (hTownHalf() + 90), f.lane); }
  for (const a of esc) a.aw = HPARTY_T + 500;
  S.party.push({ id, side, n: who.length, esc: esc.length ? sq : -1, t: HPARTY_T });
  hSay(who.map(f => f.n).join(', ') + (who.length > 1 ? ' set' : ' sets') + ' out along the ' + hSideW(side) + ' road' + (esc.length ? ', with squad ' + HSQ[sq].n + ' beside them.' : '.'), '#8ff5e6'); sfx('ui'); hDirty(); return true;
}
// one of a party, back at the lamp (or not)
function hPartyHome(f) {
  const S = HS, P = S.party.find(q => q.id === f.party), side = P ? P.side : 1, esc = P && P.esc >= 0; f.party = 0;
  if (P && --P.n <= 0) S.party.splice(S.party.indexOf(P), 1);
  if (!esc && Math.random() < .1 && S.folk.length > 2) { S.folk.splice(S.folk.indexOf(f), 1); hSay(f.n + ' did not come back from the ' + hSideW(side) + ' road.', '#ff6b6b'); hAssign(); G.dirty = true; return; }
  let r = Math.random(), L = HPARTY_LOOT[0]; for (const q of HPARTY_LOOT) { if (r < q[3]) { L = q; break; } r -= q[3]; }
  f.carry = L[0]; f.n8 = round((L[1] + Math.random() * (L[2] - L[1])) * (esc ? 1.3 : 1) * (1 + .15 * hLand()));
  f.x = f.px = hMid() + side * (hTownHalf() + 90); f.y = f.py = f.lane; f.st = 'haul'; const d = hStoreDoor(hMid()); hGo(f, d[0], d[1]);
}
function hFolkSound(f, name) { if (hearthOver() ? Math.random() < .4 : G.p && abs(f.x - G.p.x) < 200) sfx(name, 14); }
function hFolkTick(day) {
  const S = HS, mid = hMid(), half = hTownHalf(), site = S.queue.length && S.lots[S.queue[0]] ? S.queue[0] : null; let bN = 0;
  const houses = Object.keys(S.lots).filter(k => S.lots[k].k === 'house' && S.lots[k].lv > 0);
  for (let i = 0; i < S.folk.length; i++) {
    const f = S.folk[i]; f.px = f.x; f.py = f.y; f.t++; f.mv = 0; f.act = '';
    const L = f.job ? S.lots[f.job] : null, D = L ? HB[L.k] : null;
    if (f.job && !L) { hFolkFree(f); continue; }
    if (f.out) {   // away past the last lamp; back when the load is cut
      if (--f.out > 0) continue; f.out = 0; if (f.party) { const n0 = S.folk.length; hPartyHome(f); if (S.folk.length < n0) i--; continue; } if (!D) { f.st = 'idle'; continue; } f.carry = D.res; f.st = 'back'; hGoLot(f, f.job); continue;
    }
    // night: whoever has a load in hand brings it in, then everyone goes home
    if (!day && f.st !== 'home' && f.st !== 'back' && f.st !== 'haul' && f.st !== 'come' && f.st !== 'party') {
      f.st = 'home'; f.in = 0; f.tool = null;
      if (houses.length) { f.hk = houses[i % houses.length]; hGoLot(f, f.hk); } else { f.hk = null; hGo(f, mid + (i % 2 ? 1 : -1) * (15 + ((i * 7) % 5) * 6), HPLAN.fire + 3 + (i * 3) % 8); }
    }
    switch (f.st) {
      case 'come': if (hStep(f, .5)) { f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 60; } break;
      case 'home':
        if (day) { f.in = 0; f.st = f.job ? 'start' : 'idle'; f.t = 0; f.wait = 20 + (i * 23) % 110; break; }
        if (f.hk && !(S.lots[f.hk] && S.lots[f.hk].lv > 0)) { f.hk = null; f.in = 0; hGo(f, mid + (i % 2 ? 1 : -1) * 22, HPLAN.fire + 5); }
        if (!f.in && hStep(f, .5)) { if (f.hk) f.in = 1; else { f.act = 'warm'; f.face = mid >= f.x ? 1 : -1; } }
        break;
      case 'idle':
        if (site && bN < 4) {   // (the first four idle pairs of hands are the ones that count: hBuildK)
          const sx = hLotPx(hKeyI(site)) + ((i * 29) % 44) - 22, sy = hKeyRow(site) === 's' ? HPLAN.s - 12 + (i * 7) % 10 : HPLAN.n + 2 + (i * 5) % 4; bN++; hGo(f, sx, sy);
          if (hStep(f, .6)) { f.act = 'build'; f.face = hLotPx(hKeyI(site)) >= f.x ? 1 : -1; if ((TOWN.t + f.seed) % 40 === 26) hFolkSound(f, (i & 1) ? 'thud' : 'saw'); }
          break;
        }
        if (f.t > f.wait) { f.t = 0; f.wait = 140 + ((Math.random() * 300) | 0); const near = Math.random() < .55; hGo(f, mid + (near ? frand(-70, 70) : frand(-half + 10, half - 10)), near && Math.random() < .5 ? frand(HPLAN.fire - 4, HPLAN.n + 2) : f.lane); }
        hStep(f, .42); break;
      case 'start':
        hGoLot(f, f.job); f.tool = null;
        if (hStep(f, .55)) { f.t = 0; if (D.res === 'food') f.st = 'field'; else { f.st = 'leave'; f.tool = D.tool; hGo(f, mid + (hKeyI(f.job) < 0 ? -1 : 1) * (half + 90), f.lane); } }
        break;
      case 'leave': if (hStep(f, .6)) f.out = 420 + ((Math.random() * 420) | 0); break;
      case 'party': if (!f.party) { f.st = 'idle'; break; } if (hStep(f, .6)) f.out = HPARTY_T; break;
      case 'back': f.tool = null; hGoLot(f, f.job); if (hStep(f, .5)) hFolkLoad(f, L, D); break;
      case 'haul':
        if (hStep(f, .5)) { const k = hAdd(f.carry, f.n8, f.x); if (L && k < f.n8) L.acc = min(60, (L.acc || 0) + f.n8 - k); f.carry = null; f.n8 = 0; f.st = f.job ? 'start' : 'idle'; f.t = 0; }
        break;
      case 'field':
        if (f.t > 560 && (L.acc || 0) >= 3) { hFolkLoad(f, L, D); break; }
        if (f.t % 170 === 1) hGo(f, hLotPx(hKeyI(f.job)) + frand(-26, 26), HPLAN.s - frand(3, 14));
        if (hStep(f, .4)) f.act = ((f.t / 85) | 0) % 2 ? 'hoe' : 'tend';
        break;
      default: f.st = 'idle';
    }
  }
}
function hFolkTalk(f) {
  const L = f.job && HS.lots[f.job], k = G.dn < .3 ? 'night' : L ? L.k : f.act === 'build' ? 'build' : 'idle', lines = HTALK[k] || HTALK.idle;
  say(f.n + ': ' + lines[(f.seed + floor(worldDays() * 3)) % lines.length], 'wick'); sfx('ui');
}
// what someone is doing, in a few words (for the plan's tooltip and the ledger)
function hFolkDoing(f) {
  const L = f.job && HS.lots[f.job], trade = L ? (L.k === 'lumber' ? 'woodcutter' : L.k === 'mason' ? 'stonecutter' : L.k === 'farm' ? 'farmer' : L.k === 'forge' ? 'smith' : 'worker') : 'no trade yet';
  const now = f.party ? (f.out ? 'out with a party' : 'setting out with a party') : f.out ? 'out past the lamps' : f.in ? 'asleep' : f.st === 'home' ? (f.act === 'warm' ? 'by the fire' : 'going home') : f.st === 'haul' ? 'carrying ' + f.n8 + ' ' + f.carry + ' to the store' : f.st === 'back' ? 'coming in with a load' : f.st === 'leave' ? 'setting out' : f.st === 'field' ? 'in the field' : f.st === 'come' ? 'walking in' : f.act === 'build' ? 'building' : f.st === 'start' ? 'going to work' : 'idle';
  return [trade, now];
}
// one person, feet at (x, y). plan: seen on the town plan (lit evenly); else in the street (lit by the world)
function hFolkDraw(f, x, y, plan) {
  const S = SK[f.sk] || SK[9], t = TOWN.t + f.seed, moving = f.mv === 1 || (plan && f.mv === 2);
  drawEnt(48, 24, 40, c => {
    const P = basePose(); let wp = null, off = null; P.bob = sin(t * .05) * .4; P.armA = 1.25; P.armB = 1.7;
    if (moving) { const ph = f.ph, A = .7; P.l1a = sin(ph) * .8 * A; P.l1b = P.l1a - (.2 + .8 * max(0, cos(ph))) * A; P.l2a = sin(ph + PI) * .8 * A; P.l2b = P.l2a - (.2 + .8 * max(0, cos(ph + PI))) * A; P.bob = -abs(sin(ph)) * .9; P.armB = 1.6 - sin(ph) * .6; P.armA = 1.3 + sin(ph) * .3; }
    if (f.carry) { off = HCARRY[f.carry] || null; P.armB = .35; P.armBext = .9; P.armA = .55; P.armExt = .75; P.lean = .06; }
    else if (f.tool && IT[f.tool] && IT[f.tool].held) { wp = IT[f.tool]; P.armA = -.45; P.armExt = .7; P.wAng = -2.25; }
    else if (f.act === 'build') { wp = IT.stone_hammer; const u = (t % 40) / 40; P.wAng = lerp(-2.6, .9, ease.out3(u)); P.armA = P.wAng; P.armExt = 1; P.lean = .12; }
    else if (f.act === 'hoe') { wp = IT.stone_shovel; const u = (t % 56) / 56; P.wAng = lerp(-1.9, 1.25, ease.out3(u)); P.armA = P.wAng * .8; P.armExt = 1; P.lean = .25; }
    else if (f.act === 'tend') { P.crouch = 4; P.lean = .35; P.head = .3; P.armA = 1.4 + sin(t * .2) * .2; P.armB = 1.3; }
    else if (f.act === 'warm') { P.armA = .25 + sin(t * .04) * .06; P.armB = .45; P.armExt = .85; P.armBext = .85; P.lean = .06; }
    c.save(); c.scale(f.face, 1); drawRig(c, P, S, wp && wp.held ? wp : null, null, off); c.restore();
  }, x, y, plan ? { unlit: 1 } : { ly: -10 });
}
// the people in the street (called by the renderer, between the creatures and the fighters)
function hearthActors(al, cx, cy) {
  const S = HS; if (!S || DIM) return; const by = hGround();
  for (const f of S.folk) { if (f.out || f.in) continue; const x = lerp(f.px, f.x, al); if (x < cx - 40 || x > cx + VS.vw + 40) continue; hFolkDraw(f, x, by, false); }
  hArmyActors(al, cx, cy);
}
