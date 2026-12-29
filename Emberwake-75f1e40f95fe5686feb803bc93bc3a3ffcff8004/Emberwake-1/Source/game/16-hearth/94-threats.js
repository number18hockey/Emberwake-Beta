// ============================================================
//  THE HEARTH: what is a threat to the town, and what is not (brief 5.12, 5.19)
//    the bell        rung for a raid (43-defence.js), for anything inside the walls that goes for people on sight (the
//                    dark, outlaws, a lord's men), and for a pack of beasts, bell.min of them roused at once. A lone beast
//                    is the watch's work: the squads at their posts and the bows on the towers see to it, and a quiet
//                    line says how it went (hLoneTick). Nothing starts the bell twice inside bell.again (hBellWant), so the
//                    bell and the all clear can no longer take turns all night over one wolf at the gate
//    a calm beast    one standing in the street a while is walked out of the nearer gate by the watch (a squad at its
//                    post goes with it to the gate), or it turns and is fought (hShooTick)
//    the first ring  out to sanctuary.ring from the fire the holders of a place keep to its ground, a band on the road
//                    lets yours by, and yours leave them be (the gate squads do not go out to them, nor do the towers
//                    shoot): until one of them is struck, one of yours walks onto a place's own ground, or one of them
//                    comes into the town (hRingSpare: asked for every pair that is near, through 49-wayside.js
//                    hWayQuietSpare). Raids, the first night's wolves, the night roads' bands and the dark's other
//                    hunters, a band on its way to the town itself, a lone thing of no place and no band, and the beasts
//                    (whose growl warns first) are not bound by it
//  Numbers: BALANCE_CONFIG.bell; BALANCE_CONFIG.sanctuary (ring, ground, wall). None of it is saved.
// ============================================================
const HTHR = { w: null, lone: [], shoo: [] };

// ---------------- inside the walls ----------------
// (what the squads at their posts keep, 6-army.js hSquadKeep: all that lies within the line the walls stand on, or would
// stand on, 47-land.js; and with m over 4, so much more round it)
function hInWalls(o, m = 4) { return hInRing(o.x, o.y, 8 - m); }
// a beast of the wild (a wolf, a boar, a bear, a dire wolf: not game): one alone is the watch's, not the bell's
const hBellBeast = o => o.team === 1 && !o.prey;
// everything inside the walls that means harm now (a calm beast is walked out instead: hShooTick)
function hBellFoes() { const out = []; for (const o of HU.list) if (o.team !== 0 && hAlive(o) && !o.calm && !(o.flee > 0) && !o.prey && !o.onlineRemote && !HU.truce[o.team] && hInWalls(o)) out.push(o); return out; }
// (5.19) whether the bell is wanted (or, ringing, still wanted): what goes for people on sight, or a pack. Out of a raid
// (43-defence.js hDefTick asks every bell.every ticks). Whatever it is rung for is marked, and once the all clear has
// gone it cannot start the bell again inside bell.again: what was rung for, and went, and came back, is the watch's
function hBellWant(on) {
  const B = BALANCE_CONFIG.bell, t = HU.t, F = hBellFoes().filter(o => on || o.bellT === undefined || t - o.bellT >= B.again), n = F.filter(hBellBeast).length;
  if (F.length === n && n < B.min) return false;
  for (const o of F) o.bellT = t; return true;
}
// whether the town has a watch: a squad at its post, a bowman on a tower or a wall (25-village.js hVilWatchOn)
function hWatchOn() { if (hVilWatchOn()) return true; for (let i = 0; i < HARMY.q.length; i++) { const q = HARMY.q[i]; if (q && q.n && HS.sq[i] && HS.sq[i].o === 'post') return true; } return false; }
const hAWord = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
// where along the street: by a gate (or the end of the street, while there is no gate), or in the middle of it; and out
// of which end (sg: -1 west, 1 east)
function hGateWord(x) { const mid = hMid(), sg = x < mid ? -1 : 1; return abs(x - mid) < hTownHalf() * .4 ? 'in the street' : 'at the ' + (sg < 0 ? 'west' : 'east') + (hGateOf(sg).lv ? ' gate' : ' end of the street'); }
function hOutWord(sg) { const side = sg < 0 ? 'west' : 'east'; return hGateOf(sg).lv ? 'out of the ' + side + ' gate' : 'out along the ' + side + ' road'; }

// ---------------- a lone beast: the watch's, and a quiet line ----------------
function hLoneTick() {
  const T = HTHR;
  for (const o of HU.list) if (hBellBeast(o) && hAlive(o) && !o.calm && !(o.flee > 0) && !o.onlineRemote && hInWalls(o) && !T.lone.includes(o)) T.lone.push(o);
  T.lone = T.lone.filter(o => {
    if (o.gone && !o.dead && !(o.flee > 0) && !(o.sq && o.sq.wb && o.sq.wb.st === 'gone')) return false;   // (let go out of sight, not run off: nothing to tell)
    if (!o.dead && o.calm) return false;   // (it has calmed: walked out, if it stays: hShooTick)
    if (!o.dead && !o.gone && hInWalls(o, 40)) return true;   // (still about the street; one that ran and faded has gone)
    if (!HDEF.on) hLoneSay(o); return false;   // (the bell rang for it after all: the all clear says the rest)
  });
}
function hLoneSay(o) {
  const by = o.hurtBy, w = hKindWord(o, 1), col = '#b9bdd0';
  if (o.dead) { if (!by || by.team !== 0 || by === HU.cmd) return; hSay((hWatchOn() ? 'The watch brought down ' + hAWord(w) : hAWord(w)[0].toUpperCase() + hAWord(w).slice(1) + ' was brought down') + ' ' + hGateWord(o.x) + '.', col); return; }
  hSay(hWatchOn() ? 'The watch drove off ' + hAWord(w) + ' ' + hGateWord(o.x) + '.' : hAWord(w)[0].toUpperCase() + hAWord(w).slice(1) + ' got into the street, and went ' + hOutWord(o.x < hMid() ? -1 : 1) + ' again.', col);
}

// ---------------- a calm beast in the street: walked out, or it turns ----------------
function hShooTick() {
  const B = BALANCE_CONFIG.bell, t = HU.t;
  for (const q of HQ.list) {
    if (q.team !== 1 || !q.wb || q.shoo || q.gone) continue; const U = q.units.filter(hAlive);
    if (!U.length || U.some(u => !u.calm || u.prey) || !U.some(u => hInWalls(u))) { q.inT = 0; continue; }
    if (!q.inT) { q.inT = t; continue; } if (t - q.inT < B.calm) continue; q.inT = 0;
    if (Math.random() < B.turn) hShooTurn(q, U); else hShooOut(q, U);
  }
  HTHR.shoo = HTHR.shoo.filter(q => {
    const U = q.units.filter(hAlive), S = q.shoo; if (!S) return false; if (!U.length) { q.shoo = null; return false; }
    if (U.some(u => hInWalls(u, 30))) { if (q.goal) return true; hSquadGo(q, S.tx, S.ty); return true; }   // (still in the street: on, toward the road)
    if (!S.said) { S.said = 1; const n = U.length, w = hKindWord(U[0], n), who = n > 1 ? n + ' ' + w : hAWord(w); hSay(S.watch ? 'The watch walked ' + who + ' ' + hOutWord(S.sg) + '.' : who[0].toUpperCase() + who.slice(1) + ' in the street ' + (n > 1 ? 'were' : 'was') + ' shooed ' + hOutWord(S.sg) + '.', '#b9bdd0'); }
    if (q.goal && HU.t - S.t < BALANCE_CONFIG.bell.again) return true; q.shoo = null; return false;   // (out on the road where it was walked to, or held up a minute on the way: the wild's own again)
  });
}
// walked out: the band goes out of the nearer gate and well down the road, minding nobody on the way (17-sites.js
// hIntruder lets it be while q.shoo stands); a squad at its post near by goes with it to the gate, and comes back
function hShooOut(q, U) {
  const B = BALANCE_CONFIG.bell, mid = hMid(), sg = q.cx < mid ? -1 : 1, gx = hGateX(sg), tx = gx + sg * B.out, ty = 184 + (hh(q.id, HU.t, 4) - .5) * 40;
  const W = q.wb; W.stalk = 0; if (W.post && hInWalls({ x: W.post[0], y: W.post[1] }, 60)) W.post = null;   // (it does not come back to see what you are; a haunt inside the walls is given up)
  let esc = null, ed = B.escort; HARMY.q.forEach((s, i) => { if (!s || !s.n || !HS.sq[i] || HS.sq[i].o !== 'post' || s.ord === 'charge') return; const d = hypot(s.cx - q.cx, s.cy - q.cy); if (d < ed) { ed = d; esc = s; } });
  q.shoo = { t: HU.t, sg, tx, ty, watch: !!esc || hWatchOn(), said: 0 }; hSquadGo(q, tx, ty); HTHR.shoo.push(q);
  if (esc) { hSquadGo(esc, gx - sg * 16, 184); hBark(esc.units.find(hAlive), 'Out you go. Out!', '#d8d4e6'); }
}
// it will not be walked out: it turns on whoever is near, and is fought (a lone one rings no bell: hBellWant)
function hShooTurn(q, U) {
  for (const u of U) u.calm = 0; const n = U.length, w = hKindWord(U[0], n);
  hSay((n > 1 ? n + ' ' + w + ' in the street turn' : hAWord(w)[0].toUpperCase() + hAWord(w).slice(1) + ' in the street turns') + ' on whoever comes to walk ' + (n > 1 ? 'them' : 'it') + ' out.', '#ffb347');
}

// ---------------- the first ring about the town (5.12) ----------------
// one of yours standing in it: inside the ring, and not on any place's own ground. Asked once a tick for each
function hRingOurs(o) { if (o.rgT !== HU.t) { o.rgT = HU.t; o.rgA = hypot(o.x - hMid(), o.y - 184) <= BALANCE_CONFIG.sanctuary.ring && !hRingGround(o.x, o.y); } return o.rgA; }
// one of theirs: inside the ring, and not come into the town
function hRingThem(o) { if (o.rgT !== HU.t) { o.rgT = HU.t; o.rgA = hypot(o.x - hMid(), o.y - 184) <= BALANCE_CONFIG.sanctuary.ring && !hInWalls(o, 40) && !hOnClaim(o.x, o.y, 0); } return o.rgA; }
// a place's own ground: its clearing and a little more (a stronghold's, as far as its bows reach past its stakes), and the
// old places that are kept by somebody (31-wild-places.js)
function hRingGround(x, y) {
  const Z = BALANCE_CONFIG.sanctuary, m = Z.ground;
  for (const s of HC.sites) { if (s.kind === 'grove') continue; const K = hCastleOf(s); if (K ? x > K.x0 - Z.wall && x < K.x1 + Z.wall && y > K.yN - Z.wall && y < K.yS + Z.wall : abs(s.x - x) < s.r + m && hypot(s.x - x, s.y - y) < s.r + m) return true; }
  for (const p of HC.wild || []) if (HWILD_KEEP[p.k] && hypot(p.x - x, p.y - y) < (HWILD_R[p.k] || 60) + m) return true;
  return false;
}
// u looks at o (either way round): whether the first ring keeps them apart
function hRingSpare(u, o) {
  const ours = u.team === 0 ? u : o, them = ours === u ? o : u; if (ours.team !== 0 || them.team < 2 || them.onlineRemote || ours.onlineRemote || !HS || !HC.k) return false;
  const q = them.sq, P = BALANCE_CONFIG.travel.quiet.provoked, t = HU.t, mine = v => v.hurtT && t - v.hurtT < P && v.hurtBy && v.hurtBy.team === 0;
  if (them.raid || them.night1 || (q && (q.raid || q.night1 || q.night))) return false;
  if (them.site === undefined && !(q && q.wb)) return false;   // (one of no place and no band, come up to the gate on its own: met as it always was)
  if (q && q.wb && (q.wb.dark || (q.wb.goal && hInWalls({ x: q.wb.goal[0], y: q.wb.goal[1] }, 60)))) return false;   // (the dark's own hunters, that come for the light; and a band on its way to the town itself)
  if (mine(them) || (q && q.hurtT && t - q.hurtT < P && q.units.some(mine))) return false;   // (struck lately by one of yours: roused. A castle's bows at an outlaw band are not your quarrel)
  return hRingThem(them) && hRingOurs(ours);
}

// ---------------- each tick (1-hearth.js) ----------------
function hThreatTick() {
  if (!HS) return; if (HTHR.w !== HS) { HTHR.w = HS; HTHR.lone = []; HTHR.shoo = []; }
  if (TOWN.t % BALANCE_CONFIG.bell.every === 3) { hLoneTick(); hShooTick(); }
}
