// ============================================================
//  THE HEARTH: the few words that stand over the world.
//  (9.2) The old things of the country say nothing now. The cold hearthstone, the ruins along the old street, the
//  brazier past the field, the watchtower, the fallen forge, the woodsman's block, the unlit waystones, a wagon left on
//  the verge and the milestones of the old road each carried a line about whoever kept this road before you, come up
//  faintly over a warden who stood by them. Nobody had asked for them, and they are gone; the milestones still stand.
//  What is left is what was written to be read, and an answer to something you did:
//    a waymark's board, where its trail leads (79-trails.js), and a marker in the burial ground, whose it is
//    (67-fallen.js). They are never told: a warden who stops by one for a moment, with nothing else going on, sees its
//    words come up faintly over it, and go again. Never two in a breath, never over a fight, a raid, a building in
//    hand, a card or a banner. Their numbers: BALANCE_CONFIG.worn.
//    someone you speak to (E) says their piece over their own head, since with QUEST POPUPS off there is no plate for it.
//    hWornMiles   the milestones of the old road, worked out once for a country from its roads (nothing is laid out
//                 or kept for them: an old world has them too, and nothing else in it moves)
//    hWornNear    the boards and markers within reach of the warden   hWornTick    a tick: whose words are up, and how far
//    HDRAW.mile   a milestone's picture                       hWornList    the milestones, among what stands (14-view.js)
//    hWornSpeak   somebody you have spoken to answers          hWornDraw    the words, over the world
//  And a press that comes to nothing (E at a cold hearth with no wood, at ore with no pickaxe) says why in the same
//  quiet way, over the thing itself, for a moment, and never before it has been tried:
//    hWhyTry      a press carried out, and what came of it     hWhyNo       it was refused (01-core/1-core.js sfx)
//    hWhyHeard    what the town said of it (hSay, hNarrate)    hWhyShow     the words put up
// ============================================================
const HWORN = { key: null, miles: [], cur: null, a: 0, t: 0, read: '', still: 0, lx: 0, ly: 0, gapT: -1e9, ear: null };
const HWORN_MOST = 16;   // (the most milestones either way from the hearth: as many as there were numerals to cut in them, so that an old world's stones stand where they stood)

// ---------------- the milestones of the old road ----------------
// The old road is the widest of the country's roads: the one that runs through the town. A stone every worn.mile of it,
// counted out from the hearth both ways (I, II, III...), on the verge, where the ground is open. Worked out from the
// roads as they are; nothing of it is kept, and it changes nothing else
function hWornMiles() {
  const C = HC, W = HWORN; if (W.key === C.key && W.key !== null) return W.miles;
  if (C.lay || !C.k || !C.roads || !C.roads.length) return [];   // (a country still being laid out: nothing is worked out from half of it, nor kept)
  W.key = C.key; const M = W.miles = [];
  const B = BALANCE_CONFIG.worn, mid = hMid(), hw = max(...C.roads.map(r => r.hw));
  for (const sg of [-1, 1]) {
    // (this side's road, a point at a time, from the hearth outward: a road that wanders point by point as it runs, the
    // straighter ones of the older countries by how far out each point lies)
    const P = [[mid, HPLAN.walk]], own = C.cv > 3; let run = 0, n = 0;
    for (const r of C.roads) if (r.hw === hw) { const Q = r.pts.filter(p => (p[0] - mid) * sg > 0); if (own && Q.length && (Q[0][0] - Q[Q.length - 1][0]) * sg > 0) Q.reverse(); for (const p of Q) P.push(p); }
    if (!own) P.sort((a, b) => (a[0] - b[0]) * sg);
    for (let i = 1; i < P.length && n < HWORN_MOST; i++) {
      const a = P[i - 1], b = P[i], d = hypot(b[0] - a[0], b[1] - a[1]); if (d > 400) continue;   // (a gap between two pieces of the road is not walked)
      run += d; if (run < B.mile) continue; run -= B.mile; n++;
      // (the verge to the north of the road, or to the south where the north is water, rock or a place's own ground)
      const ux = (b[0] - a[0]) / (d || 1), uy = (b[1] - a[1]) / (d || 1); let at = null;
      for (const side of [-1, 1]) { const x = round(b[0] + uy * side * sg * (hw + B.verge)), y = round(b[1] - ux * side * sg * (hw + B.verge) + (side < 0 ? 0 : 2)); if (hWornOpen(x, y) && !(own && hMapAt(C.rd, x - C.x0, y - C.y0) < 150)) { at = [x, y]; break; } }   // (where the road wanders, not on the next bend of it either)
      if (at) M.push({ x: at[0], y: at[1], n, sg, id: 'mile:' + (sg < 0 ? 'w' : 'e') + n });
    }
  }
  return M;
}
// whether a stone can stand there: open ground, not in the water, on a bridge, in the rock or where a track comes in,
// and not on the ground of a place of the country, a wayside place or a waystone
function hWornOpen(x, y) {
  const C = HC; if (!hInCountry(x, y, 24)) return false; const k = hKindAt(x, y); if (k === HK.water || k === HK.bridge || k === HK.rock || k === HK.road) return false;
  for (const s of C.sites) if (hypot(s.x - x, s.y - y) < s.r + 12) return false;
  if (C.way) for (const p of C.way.stones.concat(C.way.spots)) if (hypot(p.x - x, p.y - y) < (p.r || 30) + 12) return false;
  if (C.sanct) for (const p of C.sanct.list) if (hypot(p.x - x, p.y - y) < p.r + 12) return false;
  return true;
}
// a milestone: a small grey post with a rounded head, lit from the west, two cuts in its face, moss at the foot of every
// other one (lv 1). A thing that stands, like a waymark: painted once, rimmed and shadowed as every sprite is (2-art.js)
HDRAW.mile = function (K, lv, o) {
  const { rc, px } = K, S = HPAL.stone, Lf = HPAL.leaf; K.begin(9, 12);
  rc(2, 2, 5, 10, S[3]); rc(3, 1, 3, 1, S[3]); rc(2, 2, 2, 9, S[5]); px(3, 1, S[5]); rc(5, 3, 2, 9, S[2]);
  rc(3, 4, 3, 1, S[1]); rc(3, 6, 2, 1, S[1]);
  if (lv) { rc(2, 9, 2, 2, Lf[2]); px(5, 10, Lf[3]); px(6, 11, Lf[2]); }
};
// the milestones in view, among what stands (14-view.js: drawn back to front with everything else, as the wayside's
// things are; one that a building was put down over makes way for it)
function hWornList(list, x0, x1, y0, y1) {
  if (!HC.k) return; for (const m of hWornMiles()) if (m.x > x0 && m.x < x1 && m.y > y0 && m.y < y1 && hFogSeen(m.x, m.y) && !hUnderLot(m.x, m.y)) list.push([m.y, 0, [m.y, m.x, 'mile', m.n & 1, 0]]);
}

// ---------------- what is in reach ----------------
// every board and marker within its reach of the warden: { id, x, y (its foot), h (how tall it stands), d, words }
function hWornNear(u) {
  const S = HS, C = HC, B = BALANCE_CONFIG.worn, out = [];
  const put = (id, x, y, h, r, words) => { if (!words) return; const d = hypot(x - u.x, y - u.y); if (d < r) out.push({ id, x, y, h, d, words }); };
  if (S.fallen && S.fallen.length) S.fallen.slice(0, 30).forEach((f, i) => { const g = hGraveAt(i); if (abs(g[0] - u.x) < 40 && abs(g[1] - u.y) < 40) put('grave:' + i, g[0], g[1], 8, B.reach, hGraveWords(f)); });
  (C.wmarks || []).forEach((b, i) => { if (abs(b[1] - u.x) < 60 && abs(b[0] - u.y) < 60 && !hUnderLot(b[1], b[0])) put('wmark:' + i, b[1], b[0], 14, B.reach, 'to ' + hNameList(hTrailTo(i))); });
  return out;
}
// nothing else is going on: no fight, no raid, nothing in hand, no book, card, banner or question, E not held on anything
const hWornQuiet = () => hMsgCalm() && !hMsgDown() && !TOWN.place && !UI.open && !G.dialog && !TOWN.cmdv && !TOWN.ask && !hCardUp() && !TOWN.report && !G.banner && !HWD.act && !HWD.in && !HARMY.wheel && !hRaidOn();

// somebody the warden has spoken to (5-folk.js hFolkTalk): what they say, over their own head and going with them as they
// walk, in place of whatever else was up. With QUEST POPUPS on their words have the plate at the foot of the screen
function hWornSpeak(f, words) { if (hQuestOn()) return; const W = HWORN; W.cur = { id: 'says', who: f, x: f.x, y: f.y, h: 26, d: 0, words }; W.t = W.a = 0; }

// ---------------- a press that comes to nothing ----------------
// fn: the press, carried out here (E at a thing, a key). N: the thing it was for (HWD.near), or nothing: then the words
// stand over the warden's own head. It was refused if the knock of a refusal was asked for meanwhile (sfx 'deny'); why:
// the thing's own label where that says it (no, grey: 15-warden.js hNearScan), else what the town said of it. With QUEST
// POPUPS on the town's own line is told in the news already, so only a label is put up here
function hWhyTry(fn, N) {
  const W = HWORN; if (W.ear) return fn(); const ear = W.ear = { no: 0, words: '' }; let r; try { r = fn(); } finally { W.ear = null; }
  if (ear.no) { const lab = N && (N.no || N.grey) ? N.label : ''; if (lab || !hQuestOn()) hWhyShow(lab || hWhyShort(ear.words), N); } return r;
}
function hWhyNo() { if (HWORN.ear) HWORN.ear.no = 1; }
function hWhyHeard(text) { if (HWORN.ear && !HWORN.ear.words) HWORN.ear.words = String(text); }
// the first sentence of what was said, and the next one too where the first is only a word or two
function hWhyShort(s) { const L = s.match(/[^.!?]+[.!?]*\s*/g) || []; let o = ''; for (const q of L) { o += q; if (o.length >= BALANCE_CONFIG.worn.whyLen) break; } return o.trim(); }
function hWhyShow(words, N) {
  const u = HU.cmd, W = HWORN, Q = W.cur; if (!words || !u || !HS) return; if (Q && Q.id !== 'why' && Q.id !== 'says' && !Q.gone) W.read = Q.id;   // (an old thing's words give way to it, and do not start again under it)
  const at = N ? { x: N.x, y: N.y, h: N.h || 22, far: N.far } : { x: u.x, y: u.y, h: 27, me: 1 }; if (!Q || Q.id !== 'why' || Q.words !== words) W.a = 0;   // (pressed again: the same words simply stay)
  W.cur = Object.assign(at, { id: 'why', d: 0, words }); W.t = 0;
}

// ---------------- a tick (15-warden.js) ----------------
function hWornTick() {
  const u = HU.cmd, W = HWORN, B = BALANCE_CONFIG.worn; if (!HS || !u || !HC.k) return;
  const P = W.cur && W.cur.who, no = !!W.cur && W.cur.id === 'why'; if (no) {   // (why a press came to nothing: a moment, or until the warden has left it)
    if (W.cur.me) { W.cur.x = u.x; W.cur.y = u.y; } if (W.t > B.why || !W.cur.far && hypot(W.cur.x - u.x, W.cur.y - u.y) > B.whyAway) W.cur.gone = 1;   // (far: a building pressed on from across the street)
  } else if (P) {   // (someone speaking: until they have said it, or are out of hearing, or a fight comes)
    W.cur.x = P.x; W.cur.y = P.y; if (W.t > B.say || P.out || P.in || HWD.danger || hypot(P.x - u.x, P.y - u.y) > B.hear) W.cur.gone = 1;
  } else if (HU.t % 6 === 0) {
    W.still = hypot(u.x - W.lx, u.y - W.ly) <= B.still ? W.still + 6 : 0; W.lx = u.x; W.ly = u.y;
    let best = null; if (hWornQuiet()) for (const q of hWornNear(u)) if (!best || q.d < best.d) best = q;
    if (W.cur && (!best || best.id !== W.cur.id)) W.cur.gone = 1;   // (walked away, or something else began: they go)
    if (W.read && (!best || best.id !== W.read)) W.read = '';       // (away from the thing whose words were read: it may speak again)
    if (best && !W.cur && best.id !== W.read && W.still >= B.dwell && HU.t - W.gapT > B.gap) { W.cur = best; W.t = 0; W.a = 0; }
  }
  const Q = W.cur; if (!Q) return;
  if (++W.t > B.stay && !Q.gone && !P && !no) { Q.gone = 1; W.read = Q.id; }
  W.a = clamp(W.a + (Q.gone ? -1 : 1) / (no ? B.whyFade : B.fade), 0, 1); if (Q.gone && W.a <= 0) { W.cur = null; W.gapT = HU.t; }
}

// ---------------- drawn (14-view.js hOverDraw: over the world, once the night has been laid on it) ----------------
// faint, in the colour of old paper, over the thing; under it where there is no room over it. From far up (the view
// wheeled out) they are set larger over the ground (k), and stand as large on the screen as they would from near by
function hWornDraw(c) {
  const W = HWORN, Q = W.cur, B = BALANCE_CONFIG.worn; HWORN.at = null; if (!Q || W.a <= .01 || TOWN.cmdv || UI.open) return;
  const z = TOWN.z || 2, k = z < B.zoom ? ceil(B.zoom / z) : 1, L = wrapText(Q.words, B.wrap), h = L.length * 9 * k, w = max(...L.map(l => textW(l))) * k, u = HU.cmd;
  let y = Q.y - Q.h - 6 - h; if (u && abs(u.x - Q.x) < w / 2 + 8 && u.y - 30 < y + h && u.y > y) y = u.y - 33 - h;   // (never across the warden's own head: over it)
  const top = TOWN.vt + 34 * VS.ui / z; if (y < top) y = Q.y + 6;   // (no room over it, under the top bar: under the thing)
  const x = clamp(Q.x, TOWN.vl + w / 2 + 6, TOWN.vl + TOWN.vw - w / 2 - 6);
  c.save(); c.globalAlpha = W.a * .88; if (k > 1) { c.translate(round(x), round(y)); c.scale(k, k); } L.forEach((l, i) => textC(c, l, k > 1 ? 0 : round(x), k > 1 ? i * 9 : round(y + i * 9), '#cfc4a4', 1, textO)); c.restore();
  HWORN.at = [round(x - w / 2), round(y), w, h];
}
