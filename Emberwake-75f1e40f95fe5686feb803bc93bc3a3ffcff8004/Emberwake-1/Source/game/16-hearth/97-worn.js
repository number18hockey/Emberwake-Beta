// ============================================================
//  THE HEARTH: worn words. What the old things of the country still say.
//  Somebody kept this road before you. The cold hearthstone, the ruins along the old street, the brazier past the
//  field, the watchtower, the fallen forge, the woodsman's block, the unlit waystones, a wagon left on the verge and
//  the milestones of the old road each carry a few words of them: cut in a stone, scratched on a wall, or only the way
//  a thing was left lying. (The boards of the waymarks are read in the same way, where a trail leads: 79-trails.js; and
//  the markers in the burial ground, whose each is: 67-fallen.js.)
//  They are never told. No banner, no toast, no line of news, no page, no key and nothing kept: a warden who stops by
//  an old thing for a moment, with nothing else going on, sees its words come up faintly over it, and go again. Walk
//  past and there is nothing; walk away and come back, and they are there once more. Never two in a breath, never over
//  a fight, a raid, a building in hand, a card or a banner. Their numbers: BALANCE_CONFIG.worn.
//  This is the one thing written over the world, which is otherwise kept plain (63-calm.js): it says what is there to be
//  read, never what to do, and only to somebody who has stopped to look. The other words here are an answer: someone you
//  speak to (E) says their piece over their own head, since with QUEST POPUPS off there is no plate for it.
//    HWORN_W      the words, by the kind of thing             hWornWords   which of them a thing carries (the same
//                                                                           thing says the same words, in a world)
//    hWornMiles   the milestones of the old road, worked out once for a country from its roads (nothing is laid out
//                 or kept for them: an old world has them too, and nothing else in it moves)
//    hWornNear    the old things within reach of the warden   hWornTick    a tick: whose words are up, and how far
//    HDRAW.mile   a milestone's picture                       hWornList    the milestones, among what stands (14-view.js)
//    hWornSpeak   somebody you have spoken to answers          hWornDraw    the words, over the world
//  And a press that comes to nothing (E at a cold hearth with no wood, at ore with no pickaxe) says why in the same
//  quiet way, over the thing itself, for a moment, and never before it has been tried:
//    hWhyTry      a press carried out, and what came of it     hWhyNo       it was refused (01-core/1-core.js sfx)
//    hWhyHeard    what the town said of it (hSay, hNarrate)    hWhyShow     the words put up
// ============================================================
const HWORN = { key: null, miles: [], cur: null, a: 0, t: 0, read: '', still: 0, lx: 0, ly: 0, gapT: -1e9, ear: null };
const HWORN_W = {
  hearth: ['cut in the hearthstone: keep it lit'],
  ruin: [
    'a doorstep, worn hollow in the middle',
    "a child's height, notched on the doorpost. four notches",
    'soot on the inside of this wall. none on the outside',
    'pegs for nine cloaks. no cloaks',
    'a flame cut over the door, and under it a name, scraped off',
    'the table was laid when they left',
    'a ring of small stones on the floor: a hearth for dolls',
    'two rooms. one bed, still made'
  ],
  oldfire: ['cut under the bowl: fed by whoever passes. it was the law'],
  watch: ['by the stair, a count of nights. it stops at forty-one'],
  watchUp: ['the count of nights on the wall was left as it was'],
  smithy: ['the anvil is gone. the mark where it stood is not'],
  smithyUp: ['a new anvil, on the old mark. it fits'],
  camp: ['an axe-handle, grey with weather, still in the block'],
  outcrop: ['old wedge-holes in the rock. somebody cut here by hand'],
  stone: [
    'wardens lit these. the bowl is swept clean: someone still comes',
    'cut in the rim: from here you can see the next one',
    'a flame, and a hand held over it, cut in the base'
  ],
  wagon: [
    'loaded for leaving. nobody left',
    'the harness was cut, not unbuckled',
    "a child's shoe under the seat"
  ],
  scratch: [
    'scratched under it: turn back',
    'a flame cut over the number, and cut through',
    'under the number, a tally of days. it is long',
    'a pebble has been left on top. and another'
  ]
};
const HWORN_ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
// a number from the world's seed and a thing's own name: the same thing carries the same words, in a world
function hWornHash(id) { let h = (SEED ^ 0x574f524e) | 0; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return h >>> 0; }
// which of a kind's words a thing carries. n: its place in a row of its kind (the ruins along the street, by their lot:
// neighbours never share a line, the words go round only after all of them have been used)
function hWornWords(kind, id, n) { const P = HWORN_W[kind]; if (!P || !P.length) return ''; return n === undefined ? P[hWornHash(id) % P.length] : P[((n * 3 + (hWornHash(kind) % P.length)) % P.length + P.length) % P.length]; }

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
    // (this side's road, a point at a time, from the hearth outward)
    const P = [[mid, HPLAN.walk]]; for (const r of C.roads) if (r.hw === hw) for (const p of r.pts) if ((p[0] - mid) * sg > 0) P.push(p);
    P.sort((a, b) => (a[0] - b[0]) * sg); let run = 0, n = 0;
    for (let i = 1; i < P.length && n < HWORN_ROMAN.length - 1; i++) {
      const a = P[i - 1], b = P[i], d = hypot(b[0] - a[0], b[1] - a[1]); if (d > 400) continue;   // (a gap between two pieces of the road is not walked)
      run += d; if (run < B.mile) continue; run -= B.mile; n++;
      // (the verge to the north of the road, or to the south where the north is water, rock or a place's own ground)
      const ux = (b[0] - a[0]) / (d || 1), uy = (b[1] - a[1]) / (d || 1); let at = null;
      for (const side of [-1, 1]) { const x = round(b[0] + uy * side * sg * (hw + B.verge)), y = round(b[1] - ux * side * sg * (hw + B.verge) + (side < 0 ? 0 : 2)); if (hWornOpen(x, y)) { at = [x, y]; break; } }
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
// every old thing within its reach of the warden: { id, x, y (its foot), h (how tall it stands), d, words }
function hWornNear(u) {
  const S = HS, C = HC, B = BALANCE_CONFIG.worn, out = [], mid = hMid();
  const put = (id, x, y, h, r, words) => { if (!words) return; const d = hypot(x - u.x, y - u.y); if (d < r) out.push({ id, x, y, h, d, words }); };
  if (abs(u.x - mid) < HPLAN.half + 60 && abs(u.y - HPLAN.walk) < 120) {
    if (!S.fire) put('hearth', mid, HPLAN.fire + 2, 30, B.reach + 8, HWORN_W.hearth[0]);
    for (const k in S.ruins || {}) { if (S.lots[k]) continue; const p = hLotAt(k); if (abs(p[0] - u.x) < 60) put('ruin:' + k, p[0], p[1], 26, B.reach + 4, hWornWords('ruin', k, parseInt(k, 10) | 0)); }
  }
  if (C.sanct) for (const p of C.sanct.list) {
    if (abs(p.x - u.x) > 90 || abs(p.y - u.y) > 90) continue; const Q = S.sanct || {};
    const kind = p.k === 'oldfire' ? (Q.lit || hSanctBuried(p) ? '' : 'oldfire') : p.k === 'watch' ? (Q.watch ? 'watchUp' : 'watch') : p.k === 'smithy' ? (Q.smithy ? 'smithyUp' : 'smithy') : p.k === 'camp' || p.k === 'outcrop' ? p.k : '';
    if (kind) put('sanct:' + p.k, p.x, p.y + 8, 30, B.reach + 12, HWORN_W[kind][0]);
  }
  if (C.way && S.way) {
    for (const s of C.way.stones) if (!S.way.lit[s.reg] && abs(s.x - u.x) < 90 && abs(s.y - u.y) < 90) put('stone:' + s.reg, s.x, s.y + 4, 40, B.reach + 10, hWornWords('stone', 'stone:' + s.reg));
    for (const p of C.way.spots) if (abs(p.x - u.x) < 90 && abs(p.y - u.y) < 90 && hWayKind(p) === 'wagon') put('wagon:' + p.id, p.x, p.y + 4, 24, B.reach + 10, hWornWords('wagon', 'wagon:' + p.id));
  }
  for (const m of hWornMiles()) if (abs(m.x - u.x) < 60 && abs(m.y - u.y) < 60 && !hUnderLot(m.x, m.y)) {
    const sc = hWornHash(m.id) % B.scratch === 0 ? '. ' + hWornWords('scratch', m.id) : '';
    put(m.id, m.x, m.y, 12, B.reach, 'mile ' + HWORN_ROMAN[m.n] + ', counted from the hearth' + sc);
  }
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
