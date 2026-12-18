// ================================================================
//  THE FIRST HOUR (brief, phase 2). The dock shown a piece at a time; goals that count what they ask for, complete
//  when the thing stands, and point at where they are; room to build, counted; the hearth's own prompt; the first
//  night; rest until dawn; and a word about the tools the warden already has, at the moment each would help.
//  Every number is in BALANCE_CONFIG.night, .msg.hint and .build.place
// ================================================================
const HFH = { dockN: -1, room: {}, roomQ: [], hintT: -1e9, hint: null, n1: null };
const hKeyE = () => hKey('use');   // (6.5: from the key table, 35-ledger.js)

// ---------------- the dock, a piece at a time (2.3) ----------------
// A tab is shown from the moment it has something in it; once seen (opened) it stays. S.told.tabs remembers which
const HDOCK_IDS = ['build', 'town', 'army', 'forge', 'upgrades', 'quests', 'map', 'realm'];
const hDockTabs = () => HS.told.tabs || (HS.told.tabs = {});
function hDockShow(id) {
  const S = HS; if (!S) return true; if (hDockTabs()[id]) return true;
  switch (id) {
    case 'build': return S.fire >= 1;
    case 'town': return S.folk.length > 0;
    case 'army': return S.army.length > 0 || S.kin.length > 0 || S.beasts.length > 0 || !!hKindOn('barracks');
    case 'forge': return hForgeLv() > 0 || hGrimAny() || !!(S.sanct && S.sanct.smithy);
    case 'upgrades': return hHallLv() > 0;
    case 'map': return hTownDay() >= 2 || Object.keys(S.seen).length > 1 || !!S.told.table || !!(S.sanct && (S.sanct.scout || S.sanct.sign));
    case 'realm': return hRealmOn();
  }
  return true;
}
// shown, and not yet opened: it wears a pip
const hDockNew = id => !!HS && hDockShow(id) && !hDockTabs()[id];
function hDockSeen(id) { if (!HS) return; const T = hDockTabs(); if (!T[id]) { T[id] = 1; G.dirty = true; } }
// (the COMMAND button stands only once there is someone to command; TAB works regardless)
const hCmdShow = () => !!HS && (HS.army.length > 0 || HS.kin.length > 0 || HS.beasts.length > 0 || TOWN.cmdv);
// every so often: a town from before the dock grew has seen every tab it had; and when the dock gains a button the
// names stay on it a while even where they are cramped (68-messages.js)
function hDockWatch() {
  const S = HS; if (!S) return;
  if (!S.told.tabs) { const T = hDockTabs(); if (S.fire > 0 || hTownDay() > 1) for (const id of HDOCK_IDS) if (hDockShow(id)) T[id] = 1; }
  let n = 0; for (const id of HDOCK_IDS) if (hDockShow(id)) n++;
  if (HFH.dockN >= 0 && n > HFH.dockN) hMsgDockChanged(); HFH.dockN = n;
}

// ---------------- what a goal counts (2.4, 2.6) ----------------
// what you have of a thing, in the store and on your back: a goal counts both, everywhere
const hHave = r => (HS.stock[r] || 0) + (HS.pack[r] || 0);
// a price as parts: [what, how much you have of it (never more than it wants), how much it wants]
function hGoalCost(c) { const out = []; if (c) HCOST.forEach((r, k) => { const n = c[k] | 0; if (n) out.push([r, min(n, floor(hHave(r))), n]); }); return out; }
const hGoalParts = parts => parts.map(p => p[0] + ' ' + p[1] + '/' + p[2]).join(' · ');
const hGoalSum = parts => { let n = 0, of = 0; for (const p of parts) { n += p[1]; of += p[2]; } return [n, of]; };
const hGoalReady = parts => parts.every(p => p[1] >= p[2]);
// the nearest thing of a kind out in the country with anything left to take
// the kind of thing out in the country that gives a resource (wood: a fallen log), or null for one nothing out there gives
const hNodeFor = r => { for (const k in HNODE) if (HNODE[k].res === r) return k; return null; };
function hNodeNearest(k) { const u = HU.cmd; if (!u) return null; let b = null, bd = 1e9; for (const n of HC.nodes) { if (n.k !== k || n.cz || hNodeLeft(n) <= 0) continue; const d = hypot(n.x - u.x, n.y - u.y); if (d < bd) { bd = d; b = n; } } return b; }
// a goal that asks for a kind of building. null once one stands. While one goes up: how far along it is, and where.
// Else its price in parts, and whether there is room for it anywhere (8.5: known before the goal is shown, never a tick
// late); where there is none and the fire can be raised, the raise is the goal instead, saying so (the chain never
// waits on a building that fits nowhere). One the town can do without is passed only where nothing would make room
function hGoalBuild(kind, t, s, o = {}) {
  const S = HS, D = HB[kind]; let key = null; for (const k in S.lots) if (S.lots[k].k === kind) { key = k; if (S.lots[k].lv > 0) return null; }
  if (key) { const L = S.lots[key], night = G.dn <= .3, fell = hFellWait(key) ? S.fell.filter(e => e[1] === key).length : 0;   // (its trees come down first: 47-freeform.js)
    if (fell) return { t, s: 'its ground is being cleared: ' + fell + (fell > 1 ? ' trees' : ' tree') + ' to fell, about ' + hSecsWord(fell * BALANCE_CONFIG.build.clear.ticks / 60) + '. then it goes up', n: round(L.b * 100), of: 100, at: hLotAt(key), key, build: kind, up: 1, hint: fell + (fell > 1 ? ' trees' : ' tree') + ' to fell first: the axes are at it' };
    return { t, s: 'going up: ' + round(L.b * 100) + '%. ' + (night ? 'builders rest at night: work starts at dawn' : 'stand by it and hold ' + hKeyE() + ' to lend a hand'), n: round(L.b * 100), of: 100, at: hLotAt(key), key, build: kind, up: 1, hint: night ? 'builders rest at night' : 'hold ' + hKeyE() + ' at it: it goes up faster with you' }; }
  if (!hCraftKnown(kind)) return o.opt ? null : hCraftGoal(kind);   // (U.5: first the plan, then the building. One the town can do without is not asked for till its plan is known: 98-craft.js)
  const parts = hGoalCost(D.lv[0].c), [n, of] = hGoalSum(parts), why = hKindWhy(kind, false), R = hKindRoomNow(kind), g = { t, s, parts, n, of, build: kind, hint: hGoalReady(parts) ? 'ready: open BUILD' + hKeyAfter('build') : hGoalParts(parts) };
  // (short of something: the pointer is the nearest thing out there that gives the first of what is short)
  if (!hGoalReady(parts)) { const lack = parts.find(p => p[1] < p[2]), nk = lack && hNodeFor(lack[0]), nd = nk && hNodeNearest(nk); g.at = nd ? [nd.x, nd.y] : null; } else g.at = [hMid(), HPLAN.fire + 2];
  if (why) { g.hint = why; g.lock = why; return g; }
  if (R && !R.n && R.tried) {
    const N = HFIRE[S.fire + 1], can = N && !(N.hall && hHallLv() < N.hall) && !(N.tech && !hTech(N.tech));
    if (can) return hGoalFireFirst(kind, N);
    if (o.opt) return null;
    const [fw, fd] = hFoot(kind, 1, 0); g.hint = 'no room for a ' + fw + ' by ' + fd + ' yet: ' + R.fix; g.noroom = 1;
  }
  return g;
}
// (8.5) the land too small for a kind: the fire's goal, saying what comes first and why ('the land is too small for a
// kennel: raise the GREAT FIRE first'), and the border brazier as the other way where one can be lit
function hGoalFireFirst(kind, N) {
  const nm = hNmA(hNm(kind).toLowerCase()), w = 'the land is too small for ' + nm + ': raise the ' + N.n + ' first', bw = hKindWhy('brazier', false), bc = hGoalCost(HB.brazier.lv[0].c).map(p => p[2] + ' ' + p[0]).join(', ');
  const braz = HS.fire >= HB.brazier.fire && !bw ? ', or light ' + hNmA(HB.brazier.lv[0].n) + ' just past the land (' + bc + ')' : '';
  const g = hGoalFire('RAISE THE HEARTH TO A ' + N.n, w + braz + '. ' + (mobileDevice ? 'tap' : 'click') + ' the hearth'); if (!g) return null;
  if (!g.lock && g.hint === hGoalParts(g.parts)) g.hint = w;   // (short of its price: the reason stands in the card's hint, its bars count the rest)
  g.noroom = 1; return g;
}
// the next level of the fire as a goal: its price in parts, what else it waits for, and where
function hGoalFire(t, s) {
  const S = HS, N = HFIRE[S.fire + 1]; if (!N) return null; const parts = hGoalCost(N.c), [n, of] = hGoalSum(parts), why = hFireWhy();
  const lock = N.hall && hHallLv() < N.hall ? why : N.tech && !hTech(N.tech) ? why : '';
  let at = [hMid(), HPLAN.fire + 2]; if (!lock && !hGoalReady(parts)) { const lack = parts.find(p => p[1] < p[2]), nk = lack && hNodeFor(lack[0]), nd = nk && hNodeNearest(nk); if (nd) at = [nd.x, nd.y]; }   // (short: where the first of what is short lies)
  return { t, s, parts, n, of, at, hint: lock || (!why ? 'ready: ' + (S.fire ? 'RAISE' : 'LIGHT') + ' at the hearth' : hGoalParts(parts)), fire: S.fire + 1 };
}

// ---------------- room to build (2.7): where a kind could go now ----------------
// Every square of the land (and of each brazier's ring) is tried for it, its price aside, one kind a tick; the answer
// is kept until the town changes. { n: how many places, spots: [[x, y] feet], fix: what would make room, why: the
// reasons counted, tried: how many squares }
const hRoomKey = () => TOWN.bkey + ':' + HS.fire + ':' + (HS.tier | 0) + ':' + Object.keys(HS.lots).length;   // (the count of lots: one put down or taken away counts at once, not when the blocks are next read)
// (8.5) the room a kind has as the town stands now: worked out at once where it is not yet known, so that a goal is
// never shown, or passed, on room that was counted for another town
function hKindRoomNow(kind) { const R = HFH.room[kind], key = hRoomKey(); return R && R.key === key ? R : hKindRoomCalc(kind, key); }
function hKindRoom(kind, now) {
  const R = HFH.room[kind], key = hRoomKey();
  if (R && R.key === key && !(now && TOWN.t - R.t >= BALANCE_CONFIG.build.place.every)) return R;
  if (now) return hKindRoomCalc(kind, key);
  if (!HFH.roomQ.includes(kind)) HFH.roomQ.push(kind); return R || null;
}
function hKindRoomCalc(kind, key) {
  const S = HS, A = hClaim(), c = BALANCE_CONFIG.build.cell, seen = new Set(), spots = [], why = {}; let tried = 0;
  if (S.fire > 0 && HB[kind] && !HB[kind].decor && kind !== 'brazier' && kind !== 'campfire') {
    const boxes = [[A.cx - A.rx, A.cy - A.ry, A.cx + A.rx, A.cy + A.ry]]; for (const r of A.rings) boxes.push([r[0] - r[2], r[1] - r[2], r[0] + r[2], r[1] + r[2]]);
    const [fw, fd] = hFoot(kind, 1, 0);
    for (const b of boxes) for (let y = b[1]; y <= b[3] + fd * c; y += c) for (let x = b[0]; x <= b[2]; x += c) {
      const [gx, gy] = hGridAt(kind, x, y, 0, 1), id = gx + ',' + gy; if (seen.has(id)) continue; seen.add(id); tried++;
      HFREE.chk = { fell: [], ruin: [], bad: [], box: null }; const box = HFREE.chk.box = [gx - fw * c / 2, gy - fd * c, gx + fw * c / 2, gy];
      const w = hSpotWhy(kind, box, null, false); if (!w) spots.push([gx, gy]); else { const k = w.startsWith('too close') ? 'close' : w.startsWith('outside') ? 'outside' : w.endsWith('kept clear') ? 'kept' : 'ground'; why[k] = (why[k] | 0) + 1; }
    }
    HFREE.chk = { fell: [], ruin: [], bad: [], box: null };
  }
  const top = Object.keys(why).sort((a, b) => why[b] - why[a])[0], N = HFIRE[S.fire + 1], braz = S.fire >= BALANCE_CONFIG.sanctuary.brazier.fire ? ', or light a border brazier' : '';
  const fix = !tried ? 'the fire is not lit' : top === 'outside' || top === 'kept' ? (N ? 'the land grows at the ' + N.n.toLowerCase() + braz : 'light a border brazier') : top === 'close' ? 'the land is full: raise the fire' + braz + ', or take something down' : 'the ground: it wants grass, not water, rock or bog';
  return HFH.room[kind] = { key, t: TOWN.t, n: spots.length, spots, fix, why, tried };
}
function hKindRoomTick() { const q = HFH.roomQ; if (!q.length || !HS) return; const kind = q.shift(), R = HFH.room[kind]; if (!R || R.key !== hRoomKey()) hKindRoomCalc(kind, hRoomKey()); }
// while a building is in hand: every place it could go, as soft plots (2.7)
function hRoomDraw(c, kind, k) {
  const R = hKindRoom(kind, true); if (!R || !R.spots.length) return; const cell = BALANCE_CONFIG.build.cell, [fw, fd] = hFoot(kind, 1, 0), w = fw * cell, d = fd * cell, l = TOWN.vl - w, r = TOWN.vl + TOWN.vw + w, t = TOWN.vt - d, b = TOWN.vt + TOWN.vh + d;
  c.fillStyle = 'rgba(127,201,127,' + (.07 + .05 * k).toFixed(3) + ')';
  for (const [x, y] of R.spots) { if (x < l || x > r || y < t || y > b) continue; c.fillRect(round(x - w / 2) + 2, round(y - d) + 2, w - 4, d - 4); }
}
// the ghost snaps to the nearest place it could go, within so many squares (2.7)
function hRoomSnap(kind, x, y) {
  const R = hKindRoom(kind, true), c = BALANCE_CONFIG.build.cell, s = BALANCE_CONFIG.build.place.snap * c; if (!R) return null; let b = null, bd = s + .01;
  for (const p of R.spots) { const d = max(abs(p[0] - x), abs(p[1] - y)); if (d < bd) { bd = d; b = p; } }
  return b;
}

// ---------------- pointing at the goal (2.4) ----------------
// where the goal is, out in the world (null: nowhere in particular)
const hGoalAt = g => { g = g || hGoal(); return g && g.at ? g.at : null; };
// the minimap: a gold mark that blinks
function hGoalMini(dot, P) { const at = hGoalAt(); if (!at) return; dot(P(at[0], at[1]), (G.time >> 3) & 1 ? '#fff1a8' : '#ffd35a', 3); }
// the world: a faint light on the goal's object, when it is in view and not under your feet
function hGoalMark(c) {
  hTwistMarks(c);   // (4.9, 4.10: the ring round each rival's hall, and round a holding a band is going for: 78-twists.js)
  const at = hGoalAt(), u = HU.cmd; if (!at || !u || TOWN.cmdv) return; if (hypot(at[0] - u.x, at[1] - u.y) < 40) return;
  if (at[0] < TOWN.vl - 20 || at[0] > TOWN.vl + TOWN.vw + 20 || at[1] < TOWN.vt - 20 || at[1] > TOWN.vt + TOWN.vh + 20) return;
  const k = .5 + .5 * sin(performance.now() / 300), r = 16 + 3 * k, g = c.createRadialGradient(at[0], at[1] - 6, 2, at[0], at[1] - 6, r);
  g.addColorStop(0, 'rgba(255,241,168,' + (.26 + .14 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,211,90,0)'); c.fillStyle = g; c.fillRect(at[0] - r, at[1] - 6 - r, r * 2, r * 2);
  c.fillStyle = 'rgba(255,241,168,' + (.5 + .3 * k).toFixed(2) + ')'; c.fillRect(round(at[0]) - 1, round(at[1] - 24 - 3 * k), 3, 3);
}
// the screen's edge: an arrow toward a goal out of view, with its name and how far (in the ui's own pixels)
function hGoalArrow(c, uw, uh) {
  const tw = hTwistAt(), g = tw || hGoal(), at = tw ? tw.at : hGoalAt(g), u = HU.cmd, gc = tw ? '#ff6b6b' : '#ffd35a'; if (!at || !u || TOWN.cmdv || UI.open || HWD.in) return;   /* (4.9: a raid's twist, the thing to act on, comes before the goal: 78-twists.js) */ const Z = TOWN.z || 2, k = Z / VS.ui, sx = (at[0] - TOWN.vl) * k, sy = (at[1] - TOWN.vt) * k;
  if (sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10) return;
  const cx = uw / 2, cy = uh / 2, a = atan2(sy - cy, sx - cx), m = 24, b = .5 + .5 * sin(performance.now() / 260); let tx = clamp(sx, m, uw - m), ty = clamp(sy, m + 24, uh - m - 44);
  // (8.14: an arrow that would stand on a card or a plate (the task's card in the corner, the map) moves along the edge
  // of the screen to the nearest place clear of them, still pointing the same way)
  const onHud = (x, y) => (TOWN.hudR || []).some(r => x > r[0] - 10 && x < r[0] + r[2] + 10 && y > r[1] - 10 && y < r[1] + r[3] + 10);
  if (onHud(tx, ty)) { let at = null; for (let d = 8; d < uw + uh && !at; d += 8) for (const [x, y] of [[tx + d, ty], [tx - d, ty], [tx, ty + d], [tx, ty - d]]) if (!at && x >= m && x <= uw - m && y >= m + 24 && y <= uh - m - 44 && !onHud(x, y)) at = [x, y]; if (at) [tx, ty] = at; }
  const d = hypot(at[0] - u.x, at[1] - u.y), far = d < 300 ? 'close by' : d < 900 ? 'a short walk' : 'a long walk', L = wrapText(g.t + ' · ' + far, BALANCE_CONFIG.readable.arrowW);   // (6.3: the goal's name whole, on two lines if it must)
  c.save(); c.translate(tx, ty); c.rotate(a); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(10 + 2 * b, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.fillStyle = gc; c.beginPath(); c.moveTo(8 + 2 * b, 0); c.lineTo(-4, -6); c.lineTo(-1, 0); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore();
  const w = max(...L.map(l => textW(l))) + 8, bh = L.length * 9 + 2; let lx = clamp(round(tx - w / 2), 2, uw - w - 2), ly = round(ty + (sy > cy ? -13 - bh : 13));
  // (6.3: on a touch screen, the words clear of the stick and the buttons: along the edge, or to the arrow's other side.
  // 8.14: and clear of every card and plate on the screen (the task, a building's card, a question); with no room clear of
  // them, the arrow points alone)
  const clear = (x, y, ww, hh) => touchClear(x, y, ww, hh) && !(TOWN.hudR || []).some(r => x < r[0] + r[2] && x + ww > r[0] && y < r[1] + r[3] && y + hh > r[1]);
  if (!clear(lx, ly, w, bh)) { let at = null; for (const yy of [ly, round(ty - 13 - bh), round(ty + 13)]) for (let d = 0; d <= uw && !at; d += 8) for (const xx of [lx + d, lx - d]) if (!at && xx >= 2 && xx <= uw - w - 2 && yy >= 2 && yy <= uh - bh - 2 && clear(xx, yy, w, bh)) at = [xx, yy]; if (!at) return; [lx, ly] = at; }
  c.fillStyle = 'rgba(13,10,20,.72)'; c.fillRect(lx, ly, w, bh); L.forEach((l, i) => drawText(c, l, lx + 4, ly + 2 + i * 9, gc)); TOWN.goalLab = [lx, ly, w, bh]; TOWN.goalTip = [tx, ty];   // (where its words and its point stood, for the tests: clearof.py)
}

// ---------------- the hearth itself (2.12) ----------------
// E at the lit hearth opens its card; held at night, it rests you until dawn. It outranks a villager standing in the
// flame. (8.12: one key, one job. E at the hearth never takes the road: THE ROAD is on its card, and on the war table)
function hHearthNear(put) {
  const S = HS, u = HU.cmd; if (!S.fire || !u) return;
  if (S.doused > 0) { const K = BALANCE_CONFIG.raid.sack; put(hMid(), HPLAN.fire + 2, 30, { label: 'the hearth · doused · hold: relight it (' + K.relight + ' wood)', ref: 'hearth', h: 30, hold: K.relightT, press: hHearthCard, act: hRelight }, -10); return; }   // (4.12)
  // (6.7: just after the pack went into the store (prompt.banked), no hold at all: a hold meant to put it down never rests
  // the night)
  const P = BALANCE_CONFIG.prompt, put0 = HU.t - HWD.putT < P.banked, rest = !put0 && G.dn <= .3 && !HWD.danger;
  // (6.7, 8.12: with something on your back, E at the hearth is for that alone, and says where it goes: into the store.
  // With no room for it there, it stays on your back, the prompt says so and what would make room, E says it again, and
  // nothing opens. At night a hold still rests you: the load could not go in anyway)
  if (hPackN()) {
    if (hPackBankable()) { put(hMid(), HPLAN.fire + 2, 30, { label: 'the hearth · put your load in the store', ref: 'hearth:pack', h: 30, act: () => { if (hBank(false)) HWD.putT = HU.t; } }, -10); return; }
    put(hMid(), HPLAN.fire + 2, 30, { label: 'the hearth · the store is full' + (rest ? ' · hold: rest until dawn' : ''), ref: 'hearth:full', h: 30, hold: rest ? 45 : 0, press: hHearthFull, act: rest ? hRestStart : hHearthFull, off: rest ? '' : hCapNext() }, -10); return;
  }
  put(hMid(), HPLAN.fire + 2, 30, { label: 'the hearth' + (rest ? ' · hold: rest until dawn' : ''), ref: 'hearth', h: 30, hold: rest ? 45 : 0, press: hHearthCard, act: rest ? hRestStart : hHearthCard }, -10);
}
// (8.12) E at the hearth with a load the store has no room for: it stays on your back, and it is said why (said every
// press: the store-full line of hBank waits a while between, for the pack emptying itself at the door)
function hHearthFull() { sfx('deny'); HEC.fullT = HU.t; hSay('The store is full (' + hCap() + ' of each): ' + hCapNext() + '. Your load stays on your back.', '#ff9a8a'); }
function hHearthCard() { if (TOWN.sel === '0p') { TOWN.sel = null; sfx('ui'); return; } if (hPlaceHome()) { closeUI(); TOWN.place = null; TOWN.sel = '0p'; sfx('ui'); } }
// the fire, put out by raiders: how long until it can be coaxed back (4.12)
const hDousedWhen = () => hWhenWord(HS.doused / 36000);   // (a town day is 36000 ticks. 5.10: said as the day says it, 'before dawn', never in hours: 90-flow.js)
const hDousedLine = () => HS && HS.doused > 0 ? 'doused: it catches again ' + hDousedWhen() + ', or hold ' + hKeyE() + ' at it with ' + BALANCE_CONFIG.raid.sack.relight + ' wood' : '';
// (4.12) the warden coaxes a doused fire back early: raid.sack.relight wood, from the pack or the store, E held at it
function hRelight() {
  const S = HS, K = BALANCE_CONFIG.raid.sack; if (!(S.doused > 0)) return false;
  if (hRaidOn()) { hSay('Not with them still in the town.', '#ff9a8a'); sfx('deny'); return false; }
  hBank(true); if (hStockN('wood') < K.relight) { hSay('It wants ' + K.relight + ' wood to coax it back, and there is ' + hStockN('wood') + '.', '#ff9a8a'); sfx('deny'); return false; }
  S.stock.wood = max(0, S.stock.wood - K.relight); S.doused = 0; S.fuel = max(S.fuel, .5); S.low = 0; sfx('quest', 0); G.flash = .25; G.flashCol = '255,170,80';
  if (S.rebuild && S.rebuild.want && S.rebuild.want.wood) S.rebuild.want.wood = max(0, S.rebuild.want.wood - K.relight);   // (the wood the fire took back is not asked for again: the goal stays a day's work)
  G.banner = { text: 'THE HEARTH BURNS AGAIN', sub: 'coaxed back with ' + K.relight + ' wood. ' + (S.rest > 0 ? 'no raid comes before tomorrow: win back the store' : 'the town is lit'), t: 0 };
  hChron('The fire takes. The town is lit again.', '#7ddc6f'); G.dirty = true; return true;
}

// ---------------- rest until dawn (2.10) ----------------
// The night goes by at many ticks a frame (BALANCE_CONFIG.night.rest): the work, the wounds, the raids and the fire's
// wood all move with the clock. Anything at the light, or a step, ends it
const HREST = { on: 0, t0: 0 };
const hResting = () => !!HREST.on;
const hRestMost = () => HREST.on ? BALANCE_CONFIG.night.rest.most : 6;
const hRestSpeed = () => HREST.on ? BALANCE_CONFIG.night.rest.k : 0;
function hRestStart() {
  const u = HU.cmd; if (!u || HREST.on) return false;
  if (HWD.danger || hRaidOn()) { sfx('deny'); hSay('Not with foes this near.', '#ff9a8a'); return false; }
  if (HS.raid && HS.raid.seen) { sfx('deny'); hSay('Not with a raid on the road.', '#ff9a8a'); return false; }   // (4.1)
  if (G.dn > .3) { sfx('deny'); hSay('It is day: there is no dawn to wait for.', '#ffd35a'); return false; }
  HREST.on = 1; HREST.t0 = TOWN.t; u.mx = null; TOWN.sel = null; TOWN.place = null; closeUI(); sfx('ui'); hNarrate('You sit by the fire, and the night goes by.'); return true;
}
function hRestEnd(why, col) { if (!HREST.on) return; HREST.on = 0; if (why) hSay(why, col || '#ffd35a'); }
function hRestTick() {
  if (!HREST.on) return; const u = HU.cmd; if (!u || u.st === 'down' || HWD.fall) { hRestEnd(''); return; }
  if (HWD.danger || hRaidOn()) { hRestEnd('Something is at the light. You are on your feet.', '#ff9a8a'); return; }
  if (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || mobileStickOn()) { hRestEnd(''); return; }
  if (G.dn > .3 && TOWN.t - HREST.t0 > 30) hRestEnd('Dawn. Day ' + hTownDay() + ' of Hearthhold.');
}
function hRestHud(c, uw, uh) {
  if (!HREST.on) return; const s = 'RESTING UNTIL DAWN', sub = 'the night goes by. a step wakes you', w = max(textW(s), textW(sub)) + 24, x = round((uw - w) / 2), y = round(uh * .3), k = .5 + .5 * sin(performance.now() / 500);
  hPlate(c, x, y, w, 26, 'glass'); c.globalAlpha = .7 + .3 * k; c.drawImage(HUI_IC.fire, x + 6, y + 5); textS(c, s, x + 18, y + 5, '#ffd35a'); c.globalAlpha = 1; drawText(c, sub, x + round((w - textW(sub)) / 2), y + 15, HUI.dim);
}

// ---------------- the first night (2.10): something tests the light ----------------
// The first dark with the fire lit, while you are home: wolves come to the light's edge and must be driven off. When
// they are dead or gone the light has held, and rest is offered
function hNightOneTick() {
  const S = HS, N = BALANCE_CONFIG.night.first, u = HU.cmd; if (!u || !S.fire) return;
  if (!S.told.night1) {
    if (G.dn > .3 || hTownDay() > N.byDay || hRaidOn() || u.st === 'down' || HWD.fall || !hAtHome(u.x) || abs(u.y - 184) > 160) return;
    const side = HC.sanct && HC.sanct.side ? -HC.sanct.side : 1, x = hMid() + side * (hTownHalf() + N.edge), y = 184 + 14, pack = [];
    const q = hWildBand('wolf', N.wolves, x, y, 2, { st: 'hunt', wake: 400, leash: 900, post: [x, y], night1: 1 }, pack);
    for (const w of pack) { w.calm = 0; w.night1 = 1; hWalkTo(w, hMid() + side * 50, 184 + 12); } q.cx = x; q.cy = y;
    HFH.n1 = pack; S.told.night1 = 1; G.dirty = true; sfx('howl', 0);
    G.bannerQ.length = 0; G.banner = null; G.banner = { text: 'EYES AT THE EDGE OF THE LIGHT', sub: N.wolves + ' wolves come to the fire. strike, and they run: the light is yours to keep', t: 0, now: 1 };   // (now: whatever else was waiting to be said can wait)
    hNarrate('Wolves, drawn by the light. Stand in it and strike them: a wolf is braver than it is strong.', () => !!HFH.n1);   // (6.15: only while they are still about)
    return;
  }
  if (S.told.night1 === 1) {
    if (!HFH.n1) { S.told.night1 = 2; return; }   // (a town read back in the middle of it: the night is counted as held)
    if (G.dn > .3) for (const w of HFH.n1) if (!w.dead && !w.gone && w.sq && w.sq.wb) { w.sq.wb.st = 'gone'; w.sq.wb.t0 = HU.t; w.flee = 400; }   // (dawn: the pack slinks off, and the night was held)
    if (HFH.n1.every(w => w.dead || w.gone || (w.sq && w.sq.wb && (w.sq.wb.st === 'flee' || w.sq.wb.st === 'gone')) || hypot(w.x - hMid(), w.y - 184) > hTownHalf() + 420)) {
      S.told.night1 = 2; HFH.n1 = null; G.dirty = true; sfx('quest', 0);
      hToast('THE LIGHT HELD', 'the first night is yours. rest by the fire until dawn: hold ' + hKeyE() + ' at the hearth', HUI.gold, HUI_IC.fire, { keep: 1 });   // (6.1: a lesson, said once: it waits its turn and is never dropped as old news)
    }
  }
}

// ---------------- the tools you already have (2.15) ----------------
// A short line with its key, at the moment the tool would help; so many times a town, never more (BALANCE_CONFIG.msg.hint)
function hHint(key, text, o = {}) {
  const S = HS, H = S.told.hints || (S.told.hints = {}), n = H[key] | 0; if (n >= BALANCE_CONFIG.msg.hint) return false; if (HFH.hint && TOWN.t - HFH.hintT < 900) return false;
  H[key] = n + 1; HFH.hintT = TOWN.t; HFH.hint = { key, text, t: 0, ic: o.ic || HUI_IC.star, col: o.col || '#ffd35a' }; G.dirty = true; sfx('ui'); hLog(text, HFH.hint.col); return true;
}
function hHintsTick() {
  const S = HS, u = HU.cmd; if (!u || u.st === 'down') return; const mob = mobileDevice, R = S.raid, kinC = HKIN_COST[HCOST.indexOf('ember')] | 0;
  if (S.fire && u.hp < u.maxhp * .4 && !S.gear.salve) hHint('salve', 'No salves. The hearth makes them: ' + (HGEAR_SALVE.c[0] | 0) + ' wood, ' + hSalveFood() + ' food. ' + hKey('salve') + ' uses one.', { ic: HUI_IC.flask, col: '#7ddc6f' });
  if (R && (R.st === 'march' || R.st === 'on') && S.fire >= 2 && hStockN('ember') >= kinC && S.kin.length < hKinCap() && !hKinWhy()) hHint('kin', 'Wake an emberkin at the hearth (' + kinC + ' ember): it fights for you.', { ic: HUI_IC.fire, col: '#ffb04a' });
  hSpellHints(u);   // (PRESS Z in the first hard fight; how an ignition, a shatter is made, the first time one could be: 75-spells.js)
  hKnowHints(u);   // (RABBLE, the first time a raw squad's soldier leaves the line in a raid: 76-know.js)
  if (S.folk.length >= 3 && hRate('food') < 0 && S.stock.food < hFoodDay()) hHint('field', 'Build another field (' + (HB.farm.lv[0].c[0] | 0) + ' wood)' + (hRealmOn() ? ', or buy food in the realm (' + hKey('realm') + ')' : '') + '.', { ic: HICON.food, col: '#9bcc68' });
  if (hRealmOn() && S.realm && S.realm.me && S.realm.me.h < 0 && (S.army.length >= 1 || (S.fallen && S.fallen.length))) hHint('house', 'A House can halve your training time: ' + hKey('realm') + ' > HOUSES.', { ic: HUI_IC.crown });
}
// a day's meals for everyone who eats
const hFoodDay = () => { const E = BALANCE_CONFIG.econ; return (HS.folk.length + HS.army.length) * (E.eat || 1); };
// the fire's warmth is mending you: shown by the health bar
const hWarmth = () => { const u = HU.cmd, S = HS; return !!u && !!S.fire && u.hp < u.maxhp && !HWD.danger && HU.t - (u.hurtT | 0) > 240 && hAtHome(u.x) && abs(u.y - 184) < 120; };
const hHintH = w => HFH.hint ? 8 + wrapText(HFH.hint.text, w - 30).length * 9 : 0;
function hHintDraw(c, x, y, w, box) {
  const H = HFH.hint; if (!H) return 0; const a = clamp(min(H.t / 12, (540 - H.t) / 40), 0, 1), ls = wrapText(H.text, w - 30), h = 8 + ls.length * 9;
  c.globalAlpha = a; hPlate(c, x, y, w, h, 'card', H.col); c.drawImage(H.ic, x + 5, y + 4); ls.forEach((l, i) => drawText(c, l, x + 17, y + 4 + i * 9, i ? HUI.paper : H.col)); c.globalAlpha = 1;
  if (box) box(x, y, w, h); return h;
}

// ---------------- each tick ----------------
function hFirstHourTick() {
  const S = HS; if (!S) return;
  if (TOWN.t % 30 === 0) hDockWatch();
  if (TOWN.t % 30 === 22) hCraftWatch();   // (U: a deed done teaches its plan; the plan being worked out gets on: 98-craft.js)
  hKindRoomTick(); hRestTick();
  if (TOWN.t % 20 === 7) hNightOneTick();
  if (TOWN.t % 30 === 15) hHintsTick();
  if (HFH.hint && ++HFH.hint.t > 540) HFH.hint = null;
}

// ---------------- the hearth card's picture: the land the light claims, and what the next fire adds (2.9) ----------------
function hFirePreview(c, x, y, w, h) {
  const S = HS, C = HC, m = hCountryMap(), K = 16, cx = hMid(), cy = 184, sx = clamp(round((cx - C.x0) / K - w / 2), 0, C.tw - w), sy = clamp(round((cy - C.y0) / K - h / 2), 0, C.th - h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(m, sx, sy, w, h, x, y, w, h);
  const P = (wx, wy) => [x + (wx - C.x0) / K - sx, y + (wy - C.y0) / K - sy];
  const oval = (A, col, dash, fill) => { const p = P(A.cx, A.cy); c.beginPath(); c.ellipse(p[0], p[1], max(1, A.rx / K), max(1, A.ry / K), 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } c.setLineDash(dash ? [2, 2] : []); c.strokeStyle = col; c.lineWidth = 1; c.stroke(); c.setLineDash([]); };
  const f0 = S.fire; let next = null; try { S.fire = f0 + 1; next = Object.assign({}, hClaim()); } finally { S.fire = f0; } const now = hClaim();   // (the claim is cached by the fire's level: asked for the next, then for this one again)
  if (next && HFIRE[f0 + 1]) oval(next, '#ffd35a', 1, 'rgba(255,211,90,.14)');
  oval(now, '#ff8a3d', 0);
  c.fillStyle = '#e9dcc0'; for (const k in S.lots) { const L = S.lots[k]; if (L.lv <= 0 && !L.up) continue; const r = hLotRect(k), p = P(r[0], r[1]); c.fillRect(round(p[0]), round(p[1]), max(1, round(r[2] / K)), max(1, round(r[3] / K))); }
  const p = P(cx, cy); c.fillStyle = (G.time >> 3) & 1 ? '#fff1a8' : '#ff8a3d'; c.fillRect(round(p[0]) - 1, round(p[1]) - 1, 3, 3);
  c.restore();
  if (inR(x, y, w, h)) TOWN.tip = [['THE LIGHT', HUI.gold, HUI_IC.fire], ['orange: the land the fire claims now. gold: what the next fire adds', HUI.paper], ['buildings stand within it', HUI.mute]];
}
