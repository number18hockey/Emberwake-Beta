// =====================================================================
//  THE SHADOW RIFT, SHOWN, HELD AND READ (brief 9.1-9.3): what the rift of 62-endgame.js shows of itself, what it keeps
//  of a try that failed, and what is left where it was
//
//  SHOWN   an arrow at the screen's edge toward an open rift ("THE RIFT: 1,400 paces north-west"), kept clear of every
//          card and plate and of the task's own arrow, which comes first; a pip at the corner map's edge toward it; the
//          task's card says it ("A RIFT IS OPEN: Kettle Fell, depth 1 (M shows where)"). Every rift opens within
//          rift.near of its own region's waystone, so THE ROAD comes close once that is lit (hRiftSpot)
//  HELD    a fall in the rift, or a walk out of it, loses only the wave you were in (rift.keep): "THE RIFT: 1 OF 3 HELD",
//          "wave 2 of 3 waits for you". Between waves a breath (rift.breath), its countdown on the HUD ("WAVE 2 IN 5")
//          and a swirl at the heart. A fall inside the ring leaves your pack at its edge
//  READ    stepping into the ring asks first, and the day waits: the depth, the waves and their size, each mutator in
//          numbers, what sealing it gives, STEP IN or NOT YET
//  CAIRNS  where each rift was sealed, a cairn with its depth: on the land, on the war table and on the map
//
//  Its numbers in BALANCE_CONFIG.rift (keep, breath, near, edge, cairns, mut); kept in HS.endg (the rift's held waves,
//  and the cairns), which 62-endgame.js saves.
// =====================================================================
const HRIFT_COL = '#c58cf2';
const HRIFTS = { mini: null, hud: '' };   // (what was last drawn, for the tests: the corner map's mark of the rift, the HUD's line)

// ---------------- the screen's edge (9.1) ----------------
// an arrow at the screen's edge toward a point off it (sx, sy, in the ui's pixels), with its words L in colour col (the
// task's arrow and the rift's draw the same: 69-first-hour.js hGoalArrow). Gives where its point and its words stood,
// { tip, lab, a }: lab null where the words found no room (8.14: kept off the cards, the plates and `off`)
function hEdgeSign(c, uw, uh, sx, sy, col, L, off) {
  const R = (TOWN.hudR || []).concat(off || []), cx = uw / 2, cy = uh / 2, a = atan2(sy - cy, sx - cx), m = 24, b = .5 + .5 * sin(performance.now() / 260); let tx = clamp(sx, m, uw - m), ty = clamp(sy, m + 24, uh - m - 44);
  // (8.14: an arrow that would stand on a card or a plate (the task's card in the corner, the map) moves along the edge
  // of the screen to the nearest place clear of them, still pointing the same way)
  const T = touchRects(), onHud = (x, y) => R.some(r => x > r[0] - 10 && x < r[0] + r[2] + 10 && y > r[1] - 10 && y < r[1] + r[3] + 10) || T.some(r => x > r[0] - 8 && x < r[0] + r[2] + 8 && y > r[1] - 8 && y < r[1] + r[3] + 8);   // (T: a touch screen's own buttons)
  if (onHud(tx, ty)) { let at = null; for (let d = 8; d < uw + uh && !at; d += 8) for (const [x, y] of [[tx + d, ty], [tx - d, ty], [tx, ty + d], [tx, ty - d]]) if (!at && x >= m && x <= uw - m && y >= m + 24 && y <= uh - m - 44 && !onHud(x, y)) at = [x, y]; if (at) [tx, ty] = at; }
  c.save(); c.translate(tx, ty); c.rotate(a); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(10 + 2 * b, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(8 + 2 * b, 0); c.lineTo(-4, -6); c.lineTo(-1, 0); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore();
  const w = max(...L.map(l => textW(l))) + 8, bh = L.length * 9 + 2; let lx = clamp(round(tx - w / 2), 2, uw - w - 2), ly = round(ty + (sy > cy ? -13 - bh : 13));
  // (6.3: on a touch screen, the words clear of the stick and the buttons: along the edge, or to the arrow's other side.
  // 8.14: and clear of every card and plate on the screen (the task, a building's card, a question); with no room clear of
  // them, the arrow points alone)
  const clear = (x, y, ww, hh) => touchClear(x, y, ww, hh) && !R.some(r => x < r[0] + r[2] && x + ww > r[0] && y < r[1] + r[3] && y + hh > r[1]);
  if (!clear(lx, ly, w, bh)) { let at = null; for (const yy of [ly, round(ty - 13 - bh), round(ty + 13)]) for (let d = 0; d <= uw && !at; d += 8) for (const xx of [lx + d, lx - d]) if (!at && xx >= 2 && xx <= uw - w - 2 && yy >= 2 && yy <= uh - bh - 2 && clear(xx, yy, w, bh)) at = [xx, yy]; if (!at) return { tip: [tx, ty], lab: null, a }; [lx, ly] = at; }
  c.fillStyle = 'rgba(13,10,20,.72)'; c.fillRect(lx, ly, w, bh); L.forEach((l, i) => drawText(c, l, lx + 4, ly + 2 + i * 9, col)); return { tip: [tx, ty], lab: [lx, ly, w, bh], a };
}
// an open rift out of view: an arrow toward it, how far and which way, in its own purple. Drawn after the task's arrow
// (8-panels.js) and clear of its point and its words: the task's comes first. Not with a building in hand (a gate in hand
// has the gateways' arrows), nor from above, nor in the keep
function hRiftArrow(c, uw, uh) {
  TOWN.riftArrow = null; const R = HS && HS.endg && HS.endg.rift, u = HU.cmd; if (!R || !u || TOWN.cmdv || UI.open || HWD.in || TOWN.place) return;
  const k = (TOWN.z || 2) / VS.ui, sx = (R.x - TOWN.vl) * k, sy = (R.y - 16 - TOWN.vt) * k; if (sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10) return;
  const off = TOWN.goalLab ? [TOWN.goalLab] : []; if (TOWN.goalTip) off.push([TOWN.goalTip[0] - 8, TOWN.goalTip[1] - 8, 16, 16]);
  const L = wrapText('THE RIFT: ' + hPaces(hypot(R.x - u.x, R.y - u.y)) + ' paces ' + hDirWord(R.x - u.x, R.y - u.y), BALANCE_CONFIG.readable.arrowW);
  TOWN.riftArrow = Object.assign(hEdgeSign(c, uw, uh, sx, sy, HRIFT_COL, L, off), { at: [round(sx), round(sy)], words: L.join(' ') });   // (where it stood, and what it pointed at: rifts.py)
}
// the corner map: the rift's tear where it is in view; else a pip at the map's edge on the line from you toward it
function hRiftMini(c, P, inb, x, y, w, h) {
  HRIFTS.mini = null; const R = HS.endg && HS.endg.rift, u = HU.cmd; if (!R || !u) return; const p = P(R.x, R.y), b = (G.time >> 3) & 1;
  if (inb(p)) { hRiftIcon(c, p[0], p[1], b); HRIFTS.mini = [p[0], p[1], 1]; return; }
  const o = P(u.x, u.y), dx = p[0] - o[0], dy = p[1] - o[1]; let s = 1;
  if (dx) s = min(s, ((dx > 0 ? x + w - 4 : x + 3) - o[0]) / dx); if (dy) s = min(s, ((dy > 0 ? y + h - 4 : y + 3) - o[1]) / dy); s = max(0, s);
  const q = [round(o[0] + dx * s), round(o[1] + dy * s)]; c.fillStyle = INK; c.fillRect(q[0] - 2, q[1] - 2, 5, 5); c.fillStyle = b ? '#f3e0ff' : HRIFT_COL; c.fillRect(q[0] - 1, q[1] - 1, 3, 3); HRIFTS.mini = [q[0], q[1], 0];
}
// the task's card, its last line, while a rift waits out there: where, how deep, and where to look (35-ledger.js
// hQuestTrack: in the place of its "also:" line). Not while its waves are up: the HUD says those
function hRiftCardLine() {
  const R = HS && HS.endg && HS.endg.rift; if (!R || R.st === 'on') return ''; const G2 = HC.regs[R.reg], nm = G2 ? G2.name : 'the far country', h = R.held | 0, n = BALANCE_CONFIG.rift.waves;
  return (R.st === 'seal' ? 'A RIFT TO SEAL: ' : 'A RIFT IS OPEN: ') + nm + ', depth ' + R.depth + (h && R.st !== 'seal' ? ', ' + h + ' of ' + n + ' held' : '') + ' (' + hKey('map') + ' shows where)';
}
// the waystone by a rift, within rift.near (and a little): the nearest that is lit, THE ROAD's way there, else the nearest
// to light. Its tip says how far, and whether THE ROAD goes there yet; THE ROAD's list says the rift is near it (49-wayside.js)
function hRiftWay(R) {
  const lim = BALANCE_CONFIG.rift.near + 60, lit = (HS.way && HS.way.lit) || {}; let b = null, bd = lim, l = null, ld = lim;
  for (const s of HC.way ? HC.way.stones : []) { const d = hypot(s.x - R.x, s.y - R.y); if (d < bd) { bd = d; b = s; } if (lit[s.reg] && d < ld) { ld = d; l = s; } }
  return l ? { s: l, d: ld } : b ? { s: b, d: bd } : null;
}
const hRiftByStone = s => { const R = HS.endg && HS.endg.rift, W = R && hRiftWay(R); return W && W.s === s ? 'a shadow rift near' : ''; };
// (97-map.js hRiftTip) what more its tip says: the waves held, and its waystone
function hRiftTipMore(R) {
  const out = [], h = R.held | 0, W = hRiftWay(R), lit = W && HS.way && HS.way.lit[W.s.reg]; if (h) out.push([h + ' of ' + BALANCE_CONFIG.rift.waves + (R.st === 'seal' ? ' held: seal its heart' : ' held: wave ' + (h + 1) + ' waits'), '#7ddc6f']);
  if (W) out.push(['its waystone, ' + hPaces(W.d) + ' paces off: ' + (lit ? 'THE ROAD goes there' : 'light it, and THE ROAD goes there'), lit ? '#ffb347' : '#8b8fa3']);
  return out;
}
// (9.1) a place for a rift in region g, by its waystone: at least r + 90 from it (r + 80 is kept clear of every waystone)
// and at most rift.near (62-endgame.js hRiftSpot, R its own seeded roll). [] where g has no waystone
function hRiftNearWay(g, R) { const Q = BALANCE_CONFIG.rift, s = HC.way && HC.way.stones.find(q => q.reg === g.id); if (!s) return []; const a = R() * TAU, d = Q.r + 90 + R() * (Q.near - Q.r - 100); return [round(s.x + cos(a) * d), round(s.y + sin(a) * d)]; }

// ---------------- its waves, held (9.2) ----------------
// how many come in each of its waves (62-endgame.js hRiftWave; the card says it)
function hRiftWaveN(R) { const Q = BALANCE_CONFIG.rift, k = R.mut.includes('swarm') ? Q.mut.swarm.n : 1; return min(round(Q.n[2] * k), round((Q.n[0] + Q.n[1] * (R.depth - 1)) * k)); }
// STEP IN: it wakes, from the first wave not yet held
function hRiftWake(R) {
  const Q = BALANCE_CONFIG.rift; if (!HS || HS.endg.rift !== R || R.st !== 'open') return; const h = R.held | 0;
  R.st = 'on'; R.wave = h; R.no = R.tell = 0; HEND.wave.length = 0; HEND.pause = 30;
  G.banner = { text: 'THE RIFT WAKES', sub: 'depth ' + R.depth + ': ' + R.mut.map(k => HRIFT_MUT[k].n.toLowerCase()).join(', ') + (h ? '. ' + h + ' of ' + Q.waves + ' held: wave ' + (h + 1) + ' comes first' : ''), t: 0 }; sfx('roar', 0); G.dirty = true;
}
// a fall in the rift, or a walk out of it (62-endgame.js hRiftClear): the chronicle has it at once; the banner says what
// is held and what waits once you are up (hRiftDoor: raised while you are down, the waking's own banner would take its
// place) and there is room for it behind the others. It waits its turn however long (keep), and goes if no longer so (re)
function hRiftLeft(R, note) {
  if (!R) return; const Q = BALANCE_CONFIG.rift, h = R.held | 0; R.tell = 1;
  hLog(note + (h ? ' It holds ' + h + ' of ' + Q.waves + ' cleared: wave ' + (h + 1) + ' of ' + Q.waves + ' waits for you.' : ' It is still open.'), HRIFT_COL); hRiftTell(R);
}
function hRiftTell(R) {
  if (hMsgDown()) return; const Q = BALANCE_CONFIG.rift, h = R.held | 0;
  const B = { keep: 1, re: () => HS.endg.rift === R && R.st === 'open' && (R.held | 0) === h, text: h ? 'THE RIFT: ' + h + ' OF ' + Q.waves + ' HELD' : 'THE RIFT CLOSES ITS MOUTH', sub: 'wave ' + (h + 1) + ' of ' + Q.waves + ' waits for you', t: 0 };
  G.banner = B; if (G.banner === B || G.bannerQ.includes(B)) R.tell = 0;   // (a queue already full of three takes no more: said on a later tick)
}
// the HUD's middle while its waves are up (8-panels.js, in the siege's place: never both at once): which wave and how
// many are left of it; in the breath between, what is held and the countdown to the next
function hRiftHud(c, y) {
  HRIFTS.hud = ''; const R = HS && HS.endg && HS.endg.rift, Q = BALANCE_CONFIG.rift; if (!R || R.st !== 'on') return 0;
  const n = HEND.wave.filter(hAlive).length, h = R.held | 0, s = n ? 'THE RIFT: WAVE ' + R.wave + ' OF ' + Q.waves + ' · ' + n + ' LEFT' : 'THE RIFT: ' + (h ? h + ' OF ' + Q.waves + ' HELD · ' : '') + 'WAVE ' + (R.wave + 1) + ' IN ' + max(1, ceil(HEND.pause / 60));
  const P = TOWN.midP, sh = P && textW(s) + 24 > P[1] - P[0] ? s.replace('THE RIFT: ', '') : s, w = textW(sh) + 16, x = hTopMid(w + 8) + 4; hPlate(c, x - 4, y, w + 8, 13, 'hud', HRIFT_COL); textC(c, sh, x + w / 2, y + 3, '#e2c8ff', 1, textS); HRIFTS.hud = s;
  if (inR(x, y, w, 13)) TOWN.tip = [['THE RIFT, DEPTH ' + R.depth, HRIFT_COL], ...R.mut.map(k => [HRIFT_MUT[k].n + ': ' + hRiftMutWords(k), HRIFT_MUT[k].col]), [Q.keep ? 'fall, or walk out of it, and the waves cleared stay cleared' : 'fall, or walk out of it, and all of it comes again', HUI.dim]];
  return 16;
}
// the breath between waves: the dark gathers at the heart, tighter and faster as the next wave comes (hRiftHeart)
function hRiftSwirl(c, R) {
  if (R.st !== 'on' || HEND.wave.length || HEND.pause <= 0) return; const k = 1 - clamp(HEND.pause / BALANCE_CONFIG.rift.breath, 0, 1), t = TOWN.t * (.04 + .1 * k);
  for (let i = 0; i < 14; i++) { const a = t + i / 14 * TAU, rr = 48 - 32 * k + (i % 3) * 5, q = 2 + (i & 1); c.fillStyle = i & 1 ? '#c79bff' : '#6a3aa8'; c.fillRect(round(R.x + cos(a) * rr) - 1, round(R.y - 12 + sin(a) * rr * .6) - 1, q, q); }
}
// a fall inside a rift's ring: your pack is left at its edge, just past its broken walls on the side you fell, where it
// can be fetched without stepping in again (64-waking.js hCmdWake). Null where the fall was not in a ring
function hRiftDropAt(fx, fy) {
  const R = HS.endg && HS.endg.rift, Q = BALANCE_CONFIG.rift; if (!R || hypot(fx - R.x, (fy - R.y) / .8) > Q.r + Q.edge) return null;
  const a0 = atan2((fy - R.y) / .8, fx - R.x), d = Q.r + Q.edge;
  for (let i = 0; i < 16; i++) { const a = a0 + (i & 1 ? 1 : -1) * ceil(i / 2) * TAU / 16, x = round(R.x + cos(a) * d), y = round(R.y + sin(a) * d * .8); if (!hFree(x, y, 6, 0)) return [x, y]; }
  return null;
}
// where your pack lies, in words: at a rift's edge, or where you fell
const hDropWhere = () => { const D = HS.drop, R = HS.endg && HS.endg.rift, Q = BALANCE_CONFIG.rift; return D && R && hypot(D.x - R.x, (D.y - R.y) / .8) < Q.r + Q.edge + 20 ? "at the rift's edge" : 'where you fell'; };

// ---------------- the card before you step in (9.3) ----------------
const hPct = k => round(k * 100) + '%';
// what a mutator does, in numbers (BALANCE_CONFIG.rift.mut, as hRiftWave and hRiftTick do it)
function hRiftMutWords(k) {
  const M = BALANCE_CONFIG.rift.mut[k];
  return k === 'frenzy' ? 'they strike ' + hPct(M.dm - 1) + ' harder and move ' + hPct(M.spd - 1) + ' faster'
    : k === 'iron' ? 'they are ' + hPct(M.hp - 1) + ' tougher, and their armour turns ' + hPct(M.arm) + ' more of each blow'
    : k === 'swarm' ? hPct(M.n - 1) + ' more of them, each ' + hPct(1 - M.hp) + ' frailer'
    : k === 'gloom' ? 'it is ' + hPct(M.dark) + ' darker in the ring, and ' + M.out + ' paces out from it'
    : k === 'blight' ? 'standing in the ring eats ' + M.hp + ' health every ' + +(M.every / 60).toFixed(2) + ' s' : HRIFT_MUT[k].d;
}
// what sealing a rift of that depth gives (62-endgame.js hRiftSeal gives it; the card says it)
function hRiftGives(depth) { const W = BALANCE_CONFIG.rift.reward, k = depth - 1; return { ember: round(W.ember[0] + W.ember[1] * k), relics: round(W.relics[0] + W.relics[1] * k), blacksteel: round(W.blacksteel[0] + W.blacksteel[1] * k), heart: depth % W.emberheart === 0 ? 1 : 0 }; }
// in the ring (inside its broken walls, which stand on an ellipse), by so much
const hRiftIn = (R, u, m) => hypot(u.x - R.x, (u.y - R.y) / .8) < BALANCE_CONFIG.rift.r + m;
// the open rift, each tick (62-endgame.js hRiftTick): a step into its ring asks first; NOT YET leaves it be until you are
// out of the ring again (or ask at its heart, with E). Nothing wakes while any question is up
function hRiftDoor(R, down) {
  const u = HU.cmd; if (R.tell && !down) hRiftTell(R);   // (a fall's word, now that you are up)
  if (!hRiftIn(R, u, 12)) { R.no = 0; return; }
  if (down || R.no || TOWN.ask || !hRiftIn(R, u, -12)) return; hRiftAsk(R);
}
// the card: the depth, its waves and their size, each mutator in numbers, what is held, what sealing it gives. It holds
// the day (7-raids.js hAsk); Esc is NOT YET; it goes if you are no longer in the ring when the day moves (63-director.js)
function hRiftAsk(R) {
  const Q = BALANCE_CONFIG.rift, dp = R.depth - 1, h = R.held | 0, W = hRiftGives(R.depth), n = hRiftWaveN(R);
  const L = [[Q.waves + ' waves of ' + n + ' of the dark, with a breath between them.' + (dp ? ' At this depth they are ' + hPct(Q.hp * dp) + ' tougher and strike ' + hPct(Q.dm * dp) + ' harder.' : ''), HUI.paper]];
  for (const k of R.mut) L.push([HRIFT_MUT[k].n + ': ' + hRiftMutWords(k), HRIFT_MUT[k].col]);
  if (h) L.push([h + ' of ' + Q.waves + ' held: wave ' + (h + 1) + ' comes first.', '#7ddc6f']);
  L.push(['Sealed, it gives ' + [W.ember + ' ember', hResN(W.relics, 'relics'), W.blacksteel ? W.blacksteel + ' blacksteel' : '', W.heart ? 'an ember-heart crystal' : ''].filter(Boolean).join(', ') + '.', HUI.gold]);
  if (Q.keep && !h) L.push(['Fall, or walk out of it, and the waves you cleared stay cleared.', HUI.dim]);
  hAsk('THE RIFT, DEPTH ' + R.depth, HRIFT_COL, L, [['STEP IN', () => hRiftWake(R), false, '', 'btn:rift step in'], ['NOT YET', () => { R.no = 1; }, false, '', 'btn:rift not yet']]);
  const A = TOWN.ask; A.rift = R; A.esc = () => { R.no = 1; }; A.ok = () => { const N = HS.endg.rift; return !!N && N.x === R.x && N.y === R.y && N.st === 'open' && !!HU.cmd && HU.cmd.st !== 'down' && hRiftIn(R, HU.cmd, -12); };   // (the same rift, by where it stands: in a friend's game the town is read in anew now and then)
}
// what is next, once one is sealed (the banner and the chronicle say it)
const hRiftNextWords = depth => 'the next rift opens tomorrow, at depth ' + depth + ', somewhere in the far country (' + hKey('map') + ' will show it)';

// ---------------- the cairns (9.3) ----------------
const hCairns = () => (HS && HS.endg && HS.endg.cairns) || [];
// a rift sealed: a cairn where it stood, with its depth and the day (62-endgame.js hRiftSeal). The oldest go past rift.cairns
function hCairnRaise(R) { const E = HS.endg, L = E.cairns || (E.cairns = []); L.push({ x: R.x, y: R.y, depth: R.depth, d: hTownDay() }); while (L.length > BALANCE_CONFIG.rift.cairns) L.shift(); }
// (62-endgame.js hEndLoad) from a save: an old one has none
const hCairnLoad = L => Array.isArray(L) ? L.filter(q => q && isFinite(q.x) && isFinite(q.y)).slice(-BALANCE_CONFIG.rift.cairns).map(q => ({ x: round(+q.x), y: round(+q.y), depth: max(1, q.depth | 0), d: max(0, q.d | 0) })) : [];
const hCairnTip = q => [['A CAIRN', '#c3b7d8'], ['a rift of depth ' + q.depth + ' was sealed here, on day ' + q.d, '#e9dcc0'], ['in ' + hRegAt(q.x, q.y).name, '#b9bdd0']];
// its mark on the war table and the map: three stones one on another, a glint of the rift's purple in the top one
function hCairnIcon(c, x, y) { const r = (a, q, w, h, cl) => { c.fillStyle = cl; c.fillRect(x + a, y + q, w, h); }; r(-4, -1, 9, 4, INK); r(-3, -3, 7, 3, INK); r(-2, -6, 5, 4, INK); r(-3, 0, 7, 2, '#7d7590'); r(-2, -2, 5, 2, '#9a92ab'); r(-1, -5, 3, 3, '#c3b7d8'); r(0, -5, 1, 1, HRIFT_COL); }
// the war table (18-wartable.js hTableMap): each cairn, its depth beside it, and its tip under the pointer
function hCairnTable(c, P, bx) {
  for (const q of hCairns()) { const p = P(q.x, q.y), s = String(q.depth); hCairnIcon(c, p[0], p[1]); textO(c, s, p[0] + 5, p[1] - 6, '#c3b7d8'); bx(p[0] - 4, p[1] - 6, 10 + textW(s), 9); if (inR(p[0] - 5, p[1] - 7, 11, 11)) TOWN.tip = hCairnTip(q); }
}
// the map (97-map.js hMapView): each cairn in view, a mark with its tip
function hCairnMap(c, P, inV, mk) { for (const q of hCairns()) { const p = P(q.x, q.y); if (!inV(p, 6)) continue; hCairnIcon(c, p[0], p[1]); mk('cairn', p, 'a cairn', hCairnTip(q)); } }
// (97-map.js hMapSide) the room its row of ON THE MAP takes: none until there is a cairn
const hCairnRow = () => hCairns().length ? 10 : 0;
// the land (62-endgame.js hEndList): a low cairn of the rift's black stone where its ring stood
function hCairnList(list, x0, x1, y0, y1) { for (const q of hCairns()) if (q.x > x0 - 20 && q.x < x1 + 20 && q.y > y0 && q.y < y1 + 30) list.push([q.y, 2, () => hCairnDraw(q)]); }
function hCairnDraw(q) {
  const c = ctx, x = q.x, y = q.y; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 11, y - 1, 22, 3);
  for (const [a, b, w, h] of [[-9, -4, 8, 4], [0, -4, 9, 4], [-6, -8, 11, 4], [-4, -12, 7, 4], [-2, -15, 4, 3]]) { c.fillStyle = '#16121e'; c.fillRect(x + a, y + b, w, h); c.fillStyle = '#2a2236'; c.fillRect(x + a + 1, y + b, w - 2, 1); }
  if ((TOWN.t + q.x) % 120 < 60) { c.fillStyle = '#c79bff'; c.fillRect(x - 1, y - 14, 1, 1); }
}
