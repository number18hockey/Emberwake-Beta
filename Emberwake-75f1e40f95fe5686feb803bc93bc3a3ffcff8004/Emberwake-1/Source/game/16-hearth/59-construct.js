// ============================================================
//  THE HEARTH: raising a building stage by stage, turning it, moving it, and taking it down.
//    stages       a new building is pegged out first, cord and stakes on bare earth, with what it is made of piled beside
//                 it; then its footings go in, a course of stone along its foot; then its frame goes up and its walls rise
//                 inside it, poles and ladders about it. Finished, it settles onto its footings in a puff of dust. How far
//                 along each stage begins: BALANCE_CONFIG.construct.stages. The builders fetch what it is made of from the
//                 store and carry it to the site before they hammer (42-townlife.js hBuilder), and the ground about a site
//                 is trodden bare and strewn with offcuts while it goes up
//    turning      R (or TURN) while a building is in hand turns it about: it faces the other way, its door, its lights and
//                 its smoke with it; a length of fence or wall runs north and south instead of east and west. Kept in the
//                 lot's seed (HFLIP: 2-art.js), so everything that draws the lot draws it turned
//    moving       MOVE on a finished building's card takes it up in hand again, to be put down anywhere else on the land
//                 (turned, if you like) for a share of all that went into it (construct.move.fee); the movers fell what
//                 trees stand in the way, and the wood goes to the store
//    taking down  TAKE DOWN gives back a share of all that went into it (construct.refund), and leaves rubble a while.
//                 With the old masters' plans made (a rare work: 60-explore.js) moving is free and more comes back
// ============================================================
const HCON = { settle: new WeakMap(), rubble: [], hs: null };
const hConCfg = () => BALANCE_CONFIG.construct;
const hConRefund = () => hMatOn('plans') ? hConCfg().plans.refund : hConCfg().refund;
const hConMoveK = () => hMatOn('plans') ? hConCfg().plans.fee : hConCfg().move.fee;
// all that has gone into a lot: every level it stands at, and the one going up
function hLotSpent(L) { const D = HB[L.k], out = HCOST.map(() => 0); for (let l = 0; l < L.lv + (L.up ? 1 : 0) && l < D.lv.length; l++) D.lv[l].c.forEach((n, k) => { out[k] += n | 0; }); return out; }
const hConMoveFee = L => { const k = hConMoveK(); return hLotSpent(L).map(n => k > 0 && n > 0 ? ceil(n * k) : 0); };
const hCostWords = c => HCOST.map((r, k) => (c[k] | 0) ? c[k] + ' ' + r : '').filter(Boolean).join(', ') || 'nothing';

// ---------------- turned about ----------------
// the picture of a lot whose seed carries HFLIP: the same building facing the other way (and everything on it that is
// lit, smokes or flies, with it); a length of fence or wall drawn running north and south, the depth of its square
function hFlipDraw(kind, lv, seed) {
  if (HB[kind].run) return hRunTurned(kind);
  const b = hearthSprite(kind, lv, seed), W = b.w, [cv, x] = mk(W, b.h); x.translate(W, 0); x.scale(-1, 1); x.drawImage(b.cv, 0, 0);
  const at = (L, f) => (L || []).map(q => [f(q), ...q.slice(1)]), o = Object.assign({}, b, { cv, ax: W - b.ax, door: W - b.door,
    win: (b.win || []).map(q => [W - q[0] - q[2], q[1], q[2], q[3]]), smoke: at(b.smoke, q => W - q[0]), glow: at(b.glow, q => W - q[0]), fire: at(b.fire, q => W - q[0]), sail: at(b.sail, q => W - q[0]), flag: at(b.flag, q => W - 1 - q[0]) });
  if (b.man) o.man = [W - b.man[0], ...b.man.slice(1)]; if (b.bell) o.bell = [W - b.bell[0], b.bell[1]];
  return o;
}
// a length running north and south: back to front, so the nearer pickets (or stones) stand over the further
function hRunTurned(kind) {
  const W = 24, H = kind === 'paling' ? 35 : 33, [cv, x] = mk(W, H), by = H - 1, cx = 11, Wd = HPAL.wood, S = HPAL.stone, c = BALANCE_CONFIG.build.cell;
  const r = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  if (kind === 'paling') {
    for (const hy of [8, 4]) { r(cx - 1, by - c - hy, 1, c + 1, Wd[1]); r(cx + 2, by - c - hy, 1, c + 1, Wd[3]); }   // (the rails, seen end on as they run away)
    for (let g = c - 1; g >= 0; g -= 3) { const y = by - g; r(cx, y - 9, 2, 10, Wd[2]); r(cx, y - 9, 1, 10, Wd[4]); r(cx, y - 10, 1, 1, Wd[4]); }
  } else for (let g = c - 1; g >= 0; g -= 2) { const y = by - g, i = (g >> 1) % 3; r(cx - 2, y - 7, 6, 8, S[1 + i]); r(cx - 2, y - 8, 6, 1, S[4]); r(cx - 2, y - 8, 6, 1, i ? S[3] : S[5]); r(cx + 3, y - 7, 1, 8, S[0]); }
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(cx + 4, by - c, 2, c + 1);
  return { win: [], smoke: [], glow: [], flag: [], fire: [], sail: [], door: 12, cv, w: W, h: H, ax: 12 };
}
// R (or TURN) with a building in hand
function hConTurn() {
  const P = TOWN.place; if (!P || P.k === 'gate' || P.k === 'clear' || P.k === 'pave' || !HB[P.k]) return false;
  P.seed = (P.seed | 0) ^ HFLIP; P.g = null; sfx('ui'); return true;
}
const hConTurnable = P => !!P && !!HB[P.k] && P.k !== 'gate' && P.k !== 'clear' && P.k !== 'pave';

// ---------------- going up ----------------
// a new building's picture as far as it has got: pegged out (its cord and stakes are on the ground, 52-works.js), then
// its footings, then its frame with its walls rising inside. Small things (the village's decorations) simply rise
function hConStageDraw(c, L, s, mx, by) {
  const [s0, s1] = hConCfg().stages, b = L.b, x0 = round(mx - s.ax), w = s.w, Wd = HPAL.wood, St = HPAL.stone;
  const rise = k => { const hg = clamp(round(s.h * k), 2, s.h); c.drawImage(s.cv, 0, s.h - hg, w, hg, x0, by - hg, w, hg); };
  if (HB[L.k].decor || s.h < 18) { rise(.1 + .9 * b); hScaffold(c, x0, by, w, s.h, b); return; }
  hConPiles(c, L, x0, w, by, b);
  if (b < s0) return;
  // the footings: a course of squared stones along its foot, rising as they are laid
  const fk = clamp((b - s0) / max(.01, s1 - s0), 0, 1), fh = 1 + round(3 * fk), fx = x0 + 2, fw = max(4, w - 4), laid = b >= s1 ? fw : max(3, round(fw * min(1, fk * 1.4)));
  c.fillStyle = St[1]; c.fillRect(fx, by - fh, laid, fh); c.fillStyle = St[3]; c.fillRect(fx, by - fh, laid, 1); c.fillStyle = St[0];
  for (let q = fx + 5; q < fx + laid - 1; q += 6) c.fillRect(q, by - fh + 1, 1, fh - 1);
  if (b < s1) return;
  // the frame: posts at the corners and between, a sill and a plate, a brace in each bay; the walls rise inside it
  const k = clamp((b - s1) / max(.01, 1 - s1), 0, 1), top = by - fh - round((s.h - fh) * min(1, .4 + .8 * k)), posts = [fx, fx + fw - 2]; for (let q = fx + 10; q < fx + fw - 8; q += 10) posts.push(q);
  c.fillStyle = Wd[1]; for (const q of posts) c.fillRect(q, top, 2, by - fh - top); c.fillStyle = Wd[4]; for (const q of posts) c.fillRect(q, top, 1, by - fh - top);
  c.fillStyle = Wd[3]; c.fillRect(fx, top, fw, 2); c.fillRect(fx, by - fh - 2, fw, 1); c.fillStyle = Wd[5]; c.fillRect(fx, top, fw, 1);
  c.fillStyle = Wd[2]; for (let i = 0; i + 1 < posts.length; i++) { const a = posts[i] + 2, e = posts[i + 1], hh2 = by - fh - top; for (let j = 0; j < e - a; j++) c.fillRect(a + j, top + 2 + round((hh2 - 3) * j / max(1, e - a)), 1, 1); }
  rise(k);
  hScaffold(c, x0, by, w, s.h, b);
}
// what it is made of, piled beside its foot until the builders have used it up: timber to the west, stone to the east
function hConPiles(c, L, x0, w, by, b) {
  const lv = HB[L.k].lv[L.lv], cost = lv && lv.c, left = 1 - b / .85; if (!cost || left <= 0) return; const Wd = HPAL.wood, St = HPAL.stone;
  const wood = (cost[0] | 0) + (cost[4] | 0), stone = (cost[1] | 0) + (cost[5] | 0);
  if (wood) { const n = clamp(round((1 + wood / 10) * left), 1, 4), px = x0 - 10; for (let i = 0; i < n; i++) { const y = by - 2 - i * 2, o = i & 1; c.fillStyle = Wd[2]; c.fillRect(px + o, y, 8, 2); c.fillStyle = Wd[4]; c.fillRect(px + o, y, 8, 1); c.fillStyle = Wd[5]; c.fillRect(px + o + 7, y, 1, 2); } }
  if (stone) { const n = clamp(round((1 + stone / 8) * left), 1, 6), px = x0 + w + 2; let i = 0; for (let row = 0; i < n && row < 3; row++) for (let j = 0; j < 3 - row && i < n; j++, i++) { const sx = px + j * 3 + row, sy = by - 2 - row * 2; c.fillStyle = St[2]; c.fillRect(sx, sy, 3, 2); c.fillStyle = St[4]; c.fillRect(sx, sy, 3, 1); } }
}
// finished: a little squash and spring as it settles onto its footings (true if it drew the lot so)
function hConSettleDraw(c, L, s, mx, by) {
  const t0 = HCON.settle.get(L); if (t0 === undefined) return false; const n = hConCfg().settle, t = TOWN.t - t0; if (t < 0 || t >= n) { HCON.settle.delete(L); return false; }
  const k = t / n, a = (1 - k) * .08 * cos(k * PI * 3), h = max(1, round(s.h * (1 - a))), w = max(1, round(s.w * (1 + a * .6))), x = round(mx - s.ax * w / s.w);
  c.drawImage(s.cv, x, by - h, w, h); return true;
}
// a building is finished (1-hearth.js hBuilt): it settles, and dust puffs out at its corners
function hConBuilt(key) {
  const L = HS.lots[key]; if (!L) return; HCON.settle.set(L, TOWN.t); const r = hLotRect(key); if (!r) return;
  for (const px of [r[0] + 3, r[0] + r[2] - 3]) hFx('puff', px, r[1] + r[3] - 2, { life: 22, r: 9 });
}
// rubble where something stood (taken down, or carried off to stand elsewhere)
function hConRubble(key) {
  const L = HS.lots[key]; if (!L) return; let b; if (L.x !== undefined) b = hLotBox(key); else { const r = hLotRect(key); b = [r[0], r[1] + r[3] - 22, r[0] + r[2], r[1] + r[3]]; }
  HCON.rubble.push({ b, n: hLotNum(key) + TOWN.t, t: TOWN.t }); if (HCON.rubble.length > 12) HCON.rubble.shift();
  for (let i = 0; i < 6; i++) hFx('dust', b[0] + (b[2] - b[0]) * (i + .5) / 6, b[3] - 2, { life: 18 });
}
// on the ground, under everyone: the bare earth and offcuts about every site, and rubble where something was taken down
function hConGround(c) {
  const S = HS; if (!S) return; if (HCON.hs !== S) { HCON.hs = S; HCON.rubble = []; } const l = TOWN.vl - 40, r = TOWN.vl + TOWN.vw + 40, t = TOWN.vt - 40, bt = TOWN.vt + TOWN.vh + 40, R = hConCfg().rubble;
  const seen = b => b[2] > l && b[0] < r && b[3] > t && b[1] < bt;
  for (const key of S.queue) { const L = S.lots[key]; if (!L || !L.up || L.x === undefined || HB[L.k].decor) continue; const b = hLotBox(key); if (seen(b)) hConDirt(c, b, hLotNum(key), L.lv > 0 ? .55 : 1, 0); }
  for (let i = HCON.rubble.length - 1; i >= 0; i--) { const q = HCON.rubble[i], age = TOWN.t - q.t; if (age < 0 || age > R) { HCON.rubble.splice(i, 1); continue; } if (seen(q.b)) hConDirt(c, q.b, q.n, 1 - age / R, 1); }
}
function hConDirt(c, b, n, a, rubble) {
  const x0 = round(b[0]) + 1, y0 = round(b[1]) + 2, w = round(b[2] - b[0]) - 2, h = round(b[3] - b[1]) - 2; if (w < 4 || h < 4 || a <= .02) return; const D = HPAL.dirt;
  c.globalAlpha = .42 * a; c.fillStyle = D[1]; c.fillRect(x0 + 1, y0, w - 2, h); c.fillRect(x0, y0 + 1, w, h - 2); c.globalAlpha = .5 * a; c.fillStyle = D[2]; c.fillRect(x0 + 2, y0 + 1, w - 4, 1);
  c.globalAlpha = .9 * a; for (let i = 0; i < (rubble ? 16 : 10); i++) { const px = x0 + 1 + ((hh(n, i, 7) * (w - 2)) | 0), py = y0 + 1 + ((hh(n, i, 11) * (h - 2)) | 0); c.fillStyle = rubble ? HPAL.stone[1 + (i % 3)] : i & 1 ? HPAL.wood[4] : HPAL.stone[3]; c.fillRect(px, py, rubble && i % 4 === 0 ? 2 : i % 3 ? 1 : 2, 1); }
  c.globalAlpha = 1;
}

// ---------------- moving a building ----------------
// a finished building put down where you liked (not the keep, nor the sanctuary's old brazier) can be taken up and moved
const hConCanMove = (key, L) => !!L && L.x !== undefined && L.lv > 0 && !L.up && !L.fire && key !== HKEEP && !(L.k === 'brazier' && hSanctOld(L)) && onlineCanBuild();
function hConMoveStart(key) {
  const L = HS.lots[key]; if (!hConCanMove(key, L) || !hPlaceCan(L.k)) { sfx('deny'); return false; }
  TOWN.place = { k: L.k, move: key, lv: L.lv, drag: 0, x0: mouse.x, y0: mouse.y, moved: 0, seed: L.seed, g: null, pin: null, paint: 0 }; TOWN.sel = null; TOWN.razeAsk = null; closeUI(); sfx('ui'); return true;
}
// why it cannot be moved to (x, y) ('' if it can): the ground as for anything new (not counting where it stands now), and
// the movers' price
function hConMoveWhy(P, x, y) {
  const L = HS.lots[P.move]; if (!hConCanMove(P.move, L)) return 'it cannot be moved now';
  if (x === L.x && y === L.y && P.seed === L.seed) return 'it stands here already';
  const why = hFreeWhy(P.k, x, y, { seed: P.seed, lv: P.lv, move: P.move }); if (why) return why;
  const lack = hLack(hConMoveFee(L)); return lack ? 'not enough ' + lack + ' to move it' : '';
}
// put it down where its ghost stands: paid for, the trees in the way felled at once, any ruin under it cleared
function hConMovePut(P, g) {
  const key = P.move, L = HS.lots[key]; if (!L || g.why) { sfx('deny'); return false; } const chk = g.chk;
  hPay(hConMoveFee(L)); hConRubble(key);
  for (const o of chk.fell) hCutTile(o, true);
  if (chk.ruin.length) { for (const r of chk.ruin) delete HS.ruins[r]; if (hAdd('stone', BALANCE_CONFIG.build.ruin.stone * chk.ruin.length, g.x)) hSay('Old stone, pulled out of the ruin. It will serve again.'); }
  L.x = round(g.x); L.y = round(g.y); L.seed = P.seed; TOWN.bkey = ''; HCON.settle.set(L, TOWN.t); hFeelBuilt(key);
  hFx('ring', g.x, g.y - 10, { life: 20, r: 26, col: '#ffd35a' }); hSay('The ' + hDef(L).n.toLowerCase() + ' is taken down, carried, and put up again where you marked.', '#ffd35a');
  sfx('place', 0); hDirty(); hAssign(); TOWN.place = null; return true;
}
// the card's MOVE button (8-panels.js hCardLot)
function hConMoveBtn(c, bx, by, key, L) {
  const fee = hConMoveFee(L), lack = hLack(fee);
  hBtn(c, bx, by, 44, 15, 'MOVE', () => hConMoveStart(key), { tag: 'btn:move', off: !!lack, why: lack ? 'not enough ' + lack : '', tip: [['MOVE IT', HUI.gold, HUI_IC.hammer], ['take it up and put it down elsewhere on the land' + (mobileDevice ? '' : ' (R turns it)'), HUI.dim], ['the movers want ' + hCostWords(fee), lack ? HUI.bad : HUI.mute]] });
}
