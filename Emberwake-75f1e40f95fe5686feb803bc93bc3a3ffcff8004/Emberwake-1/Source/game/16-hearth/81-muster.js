// ============================================================================
//  THE MUSTER (brief 4.5 and 4.6): which squad a recruit joins, the yard where they drill, and squads put together.
//  A recruit joins the squad chosen for them on the barracks card (RECRUITS JOIN), else the one squad chosen for
//  orders, else the first squad that has soldiers in it and room (BALANCE_CONFIG.army.squad.room, more with a bigger
//  barracks), else the first empty one. So the first soldiers stand together, squads fill I, II, III in order, and a
//  squad of one is only ever made on purpose. While they train (by day, with no raid on) the recruits drill in front of
//  the barracks, each at a straw man of their own; done, they step out from there to their squad. Two squads are put
//  together on the army's page (JOIN I); SHIFT or CTRL with a squad's row, its key or one of its soldiers adds it to
//  the squads chosen. A squad at its post goes out to any fight near its post and comes back after it.
//  Numbers: BALANCE_CONFIG.army (00-balance/1-balance.js).
// ============================================================================
const hSqCount = i => { let n = 0; for (const a of HS.army) if (a.sq === i) n++; return n; };
// how many a squad takes before recruits go to the next: more as the barracks holds more
const hSqRoom = () => max(HARMYK().squad.room, ceil(hArmyCap() / 3));
// the squad the next recruit joins (see above)
function hJoinSq() {
  const A = HARMY; if (A.to >= 0 && A.to < 3) return A.to;
  const sel = [0, 1, 2].filter(i => A.sel >> i & 1); if (sel.length === 1 && hSqCount(sel[0])) return sel[0];
  return hJoinAuto();
}
function hJoinAuto() {
  const room = hSqRoom(), n = [0, 1, 2].map(hSqCount);
  for (let i = 0; i < 3; i++) if (n[i] && n[i] < room) return i;
  for (let i = 0; i < 3; i++) if (!n[i]) return i;
  return n.indexOf(min(...n));
}
// the card's choice: this squad for the next recruits, or (chosen again) the yard chooses
function hJoinPick(i, to = HARMY.to === i ? -1 : i) { const A = HARMY; A.to = to; sfx('ui'); hSay(A.to < 0 ? 'Recruits join the first squad with room.' : 'Recruits join Squad ' + HSQ[i].n + '.', '#8ff5e6'); }
// ---------------- choosing more than one squad ----------------
const hShiftOn = () => !!(keys.ShiftLeft || keys.ShiftRight || keys.ControlLeft || keys.ControlRight || keys.MetaLeft || keys.MetaRight);
// (a squad's row, its key or one of its soldiers, with SHIFT or CTRL: it is added to those chosen, or taken out; with
// none of them left chosen, all are)
function hSelAdd(i) { const A = HARMY; let m = A.sel ^ (1 << i); if (![0, 1, 2, 3].some(k => m >> k & 1 && A.q[k] && A.q[k].n)) m = 15; A.sel = m; sfx('ui'); }
// where a squad at its post stands, as the strip says it
function hPostWord(i) { return i > 1 ? 'BY THE FIRE' : hPostFor(i)[0] < hMid() ? 'AT THE WEST GATE' : 'AT THE EAST GATE'; }
// out of a raid or in one: the nearest thing that means harm within reach of a squad's post, wherever it is (in the
// walls or out on the road). Out on the road, the squad goes no further from its post than the leash (foe: what it is after
// now. With nobody near them and somebody at their post they are on the way home to it, and nothing calls them back)
function hPostFoe(q, i) {
  const K = HARMYK().post, P = hPostFor(i), u0 = q.units.find(hAlive); if (!u0) return null; let foe = null, fd = q.ord === 'charge' && q.sally === 2 ? K.leash : K.r;   // (once out at them, as far as the leash: one knocked or run a step past the reach is not let be half way through)
  for (const o of HU.list) { if (!hAlive(o) || o.team === 0 || o.calm || o.flee > 0 || o.prey || o.onlineRemote) continue; const d = hypot(o.x - P[0], o.y - P[1]); if (d < fd && hHostile(u0, o, d)) { fd = d; foe = o; } }
  return foe;
}
function hPostLeash(q, i, foe) {
  const K = HARMYK().post, P = hPostFor(i); if (q.ord !== 'charge' || q.sally !== 2 || hypot(q.cx - P[0], q.cy - P[1]) < K.leash || hInWalls({ x: q.cx, y: q.cy }) || (foe && !q.fn)) return false;
  if (foe && hypot(foe.x - P[0], foe.y - P[1]) < K.r) { q.tgt = foe; if (q.mind) q.mind.go = null; return false; }   // (it is at the post itself: that one first, and home to it at a run)
  q.ord = 'hold'; q.tgt = null; q.sally = 0; q.goal = null; q.ax = q.cx; q.ay = q.cy; q.form = HS.sq[i].form; q.key = ''; hBark(q.units.find(hAlive), 'Back to our post.'); return true;
}
// ---------------- squads put together ----------------
// everyone of one squad goes to the other, and fights by its drill (hArmyTick moves each one's figure over: hJoin)
function hSquadMerge(from, to) {
  const S = HS, A = HARMY, L = S.army.filter(a => a.sq === from); if (from === to || from > 2 || to > 2 || !L.length || !hSqCount(to)) { sfx('deny'); return false; } if (!hSqOk(from) || !hSqOk(to)) return false;
  if (L.some(a => a.aw)) { sfx('deny'); hSay('Some of Squad ' + HSQ[from].n + ' are away on an errand: put the squads together when they are home.', '#ff9a8a'); return false; }
  for (const a of L) a.sq = to; if (A.to === from) A.to = -1; if (A.sel >> from & 1) A.sel = (A.sel & ~(1 << from)) | (1 << to);
  hSay('Squad ' + HSQ[from].n + ' joins Squad ' + HSQ[to].n + ': ' + hSqCount(to) + ' under arms, drill ' + HDRILL_RN[hDrillOf(to)] + '.', '#8ff5e6'); sfx('drum', 0); hDirty(); return true;
}
// (the army's page: a JOIN button for each other squad with anyone in it. Returns the width it took, from the right)
function hJoinBtns(c, xr, y, i) {
  if (i > 2 || !hSqCount(i)) return 0; let x = xr;
  for (let j = 2; j >= 0; j--) {
    if (j === i || !hSqCount(j)) continue; const lab = 'JOIN ' + HSQ[j].n, bw = textW(lab) + 10; x -= bw;
    hBtn(c, x, y, bw, 12, lab, () => hSquadMerge(i, j), { col: HSQ[j].col, tag: 'btn:join ' + HSQ[i].n + ' to ' + HSQ[j].n, tip: [['SQUAD ' + HSQ[i].n + ' JOINS SQUAD ' + HSQ[j].n, HSQ[j].col, HUI_IC.sword], ['all ' + hSqCount(i) + ' of Squad ' + HSQ[i].n + ' go to Squad ' + HSQ[j].n + ', and fight by its drill (' + HDRILL_RN[hDrillOf(j)] + ', ' + HDRILL[hDrillOf(j)].n.toLowerCase() + ')', HUI.paper], ['Squad ' + HSQ[i].n + ' stands empty after', HUI.dim]] });
    x -= 3;
  }
  return xr - x;
}
// ---------------- the yard: recruits at their drill ----------------
// (figures drawn in front of the barracks, not soldiers of the field: nothing fights them or bumps into them. f, by the
// soldier's id: { a, u the figure, k its place, t the next stroke, hit when the straw man was last struck, seen })
const HYARD = { f: {}, hov: null, drawn: -1, n: 0, hits: 0 };
const hYardOn = () => hTrainK() > 0 && !hRaidOn() && !!hKindOn('barracks');   // (by day, and after dark by torchlight while the hearth burns: 91-builders.js)
// the k-th place at the yard: in front of the barracks, three to a row, two rows (each with its straw man a step to the right)
function hYardSpot(k) { const [mx, by] = hLotAt(hKindOn('barracks')), col = k % 3, row = floor(k / 3) % 2; return [round(mx - 38 + col * 28 + row * 14), by + 9 + row * 10]; }
function hYardTick() {
  const F = HYARD.f, D = HARMYK().drill, on = hYardOn(), bar = hKindOn('barracks'); let k = 0;
  for (const a of HS.army) {
    if (!(a.tr > 0) || a.aw || a.w > 0 || !bar) continue; let f = F[a.id];   // (no yard standing, as when it is taken down with recruits at it: nowhere to drill, and no place to stand them)
    if (!f || f.a !== a) { const u = { id: a.id, team: 0, r: 4, face: 1, ang: 0, st: 'idle', stT: 0, struck: -99, moving: 0, walk: 0, flash: 0, drill: a }; hSoldierStats(a, u); u.ins = 0; f = F[a.id] = { a, u, t: 20 + (a.id * 23) % D.every, hit: -99 }; }
    f.k = k++; f.seen = HU.t; const [x, y] = hYardSpot(f.k), u = f.u; if (a.wk && on && hTrainWalk(a, f, x, y)) continue; a.wk = null;   // (8.2: on the way from where they were taken, their training begun; with the yard not at its drill, they are simply there: 6-army.js)
    u.x = u.px = x; u.y = u.py = y; if (!on) continue;
    if (u.st === 'wind') { if (--u.stT <= 0) { u.st = 'rec'; u.struck = HU.t; f.hit = HU.t; HYARD.hits++; if (u.onScreen) hFx('dust', x + 9, y - 7, { life: 8 }); } continue; }   // (the stroke lands: the straw man jolts)
    if (u.st === 'rec' && HU.t - u.struck >= 12) u.st = 'idle';
    if (--f.t <= 0) { f.t = D.every + floor(Math.random() * D.spread) - (D.spread >> 1); u.st = 'wind'; u.windT = u.stT = max(8, round((HKIT[u.kit] && HKIT[u.kit].wind) || 12)); }
  }
  for (const id in F) if (HU.t - (F[id].seen | 0) > 120) delete F[id];   // (gone from the yard a while: forgotten)
}
// what is drawn: each recruit and their straw man (14-view.js asks, through hArmyList)
function hYardList(list, x0, x1, y0, y1) {
  HYARD.hov = null; if (!hYardOn()) return; let n = 0;
  for (const id in HYARD.f) {
    const f = HYARD.f[id], u = f.u, [sx, sy] = f.a.wk ? hYardSpot(f.k) : [u.x, u.y]; if (HU.t - f.seen > 2) { u.onScreen = false; continue; }   // (8.2: the straw man waits at the place while its recruit is on the way)
    if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) list.push([sy - .5, 2, () => hDummyDraw(ctx, sx + 13, sy, HU.t - f.hit)]);
    if (u.x < x0 || u.x > x1 || u.y < y0 || u.y > y1) { u.onScreen = false; continue; } u.onScreen = true; n++; list.push([u.y, 1, u]);
    if (abs(TOWN.mx - u.x) < 7 && TOWN.my > u.y - 24 && TOWN.my < u.y + 3 && !TOWN.overUi) HYARD.hov = u;
  }
  if (n) { HYARD.drawn = G.time; HYARD.n = n; }
}
// a straw man on a post, with a cross-bar for arms (as the yard's own, 2-art.js, a head taller): struck a moment ago, it leans away
function hDummyDraw(c, x, y, since) {
  const P = HPAL, j = since < 6 ? 1 : 0; x = round(x); y = round(y);
  c.fillStyle = 'rgba(10,7,20,.26)'; c.fillRect(x - 3, y - 1, 7, 2);
  c.fillStyle = '#1d131b'; c.fillRect(x - 4 + j, y - 16, 9, 10); c.fillRect(x - 3 + j * 2, y - 21, 7, 6);   // (an outline, as the figures have)
  c.fillStyle = P.wood[3]; c.fillRect(x, y - 16, 1, 16); c.fillRect(x - 5 + j, y - 13, 11, 1);
  c.fillStyle = P.hay[2]; c.fillRect(x - 3 + j, y - 15, 7, 8); c.fillStyle = P.hay[3]; c.fillRect(x - 3 + j, y - 15, 1, 8); c.fillStyle = P.hay[1]; c.fillRect(x - 2 + j * 2, y - 20, 5, 4); c.fillStyle = P.cloth[1]; c.fillRect(x - 3 + j, y - 11, 7, 1);
  if (since < 8) { c.fillStyle = P.hay[1]; c.fillRect(x + 4 + since, y - 13 - (since >> 1), 1, 1); c.fillRect(x + 3 + (since >> 1), y - 17 + since, 1, 1); }   // (bits of straw fly off)
}
// done training: the new soldier steps out from where they drilled, not out of the air at their squad
function hYardOut(a, u) { const f = HYARD.f[a.id]; if (!f || f.a !== a || HU.t - (f.seen | 0) > 120) return; delete HYARD.f[a.id]; const x = f.u.x, y = f.u.y; if (hFree(x, y, 4, 0)) return; u.x = u.px = x; u.y = u.py = y; }
// the tip over a recruit at the yard (8-panels.js hUnitTip asks)
function hYardTip(a) { return [[a.n + ', ' + HCLS[a.c].n.toLowerCase() + ' in training', HSQ[a.sq].col, HUI_IC.sword], [a.wk ? 'on the way to the yard, to drill there' : (k => k ? 'at the yard: ' + ceil(a.tr / 60 / k) + 's of drill to go' + (k < 1 ? ', by torchlight at ' + hSatPace(k) : '') : hRevolt() ? 'at the yard: nobody drills while the town is risen' : 'at the yard: the drill waits for daylight')(hTrainK()), HUI.paper], ['then to Squad ' + HSQ[a.sq].n + ' (' + hSqCount(a.sq) + ' under arms)', HUI.dim]]; }
// how tall a lot's card is: the barracks' is taller, for its six arms with their roles and prices (8-panels.js asks)
const hCardHh = key => abs(hKeyI(key)) > hReach() ? 56 : HS.lots[key] && HS.lots[key].k === 'barracks' && HS.lots[key].lv > 0 ? HCARD.h + 30 + (hLotRaiseOver(key) ? 10 : 0) : 0;   // (8.2: and with the yards to take one from under the arms; raised, the yard trains on, and its row stays. 8.3: a line more when RAISE's price goes over its button: 8-panels.js hLotRaiseOver)
