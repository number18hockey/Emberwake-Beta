// ================= WHAT THE OTHERS SAY =================
// The game itself keeps quiet (63-calm.js: QUEST POPUPS off, nothing is told over the world). But a friend who speaks to
// you is not the game talking: what they say, who has come and who has gone, a hand held out to you, a call, a fall, what
// your role here lets you do. That has a few lines of its own at the left, over your life and your squads (on a phone,
// under them), for some seconds. While you type, the last of them are up again, however old. Over an open book or map
// only the newest shows, on a plate of its own. With QUEST POPUPS on, the news tells all of it, and nothing is drawn here
// (hSay0, 98-together.js, is where every one of them goes in any case: the chronicle keeps them).
// They lie on nothing. Where their own place is taken (a building's card in a narrow window, the work that is ordered, the
// code, a friend's plate) they stand in the nearest place clear of everything, in shorter lines if that keeps them where
// they belong; and where a card or a question leaves no such place, they wait unread, their time not running, and are
// said when that is put away. They stood where they always stand, across whatever was there, and on a phone with no room
// left under the column nothing of them was drawn at all, and the nine seconds ran out unseen.
const HCOV = { L: [], w: '', box: null, held: false, pg: null };   // (the lines, the world they were said in, where they stood when last drawn, whether they wait for a place, and where an open page stands)
function hCoWord(text, col, o) {
  hSay0(text, col, o); if (HWORN.ear && HWORN.ear.no) return;   // (why a press came to nothing is already said over the thing itself: 97-worn.js)
  if (HCOV.w !== WORLD.id) { HCOV.w = WORLD.id; HCOV.L.length = 0; }
  const n = o && o.n || '', s = String(text).slice(n ? n.length + 2 : 0).slice(0, 240), Q = HCOV.L[HCOV.L.length - 1];
  if (Q && Q.s === s && Q.n === n && !n) { Q.t = 0; return; }   // (the same word again: it only stays a little longer)
  HCOV.L.push({ n, s, col: n ? HUI.paper : col || HUI.paper, t: 0 }); if (HCOV.L.length > 12) HCOV.L.shift();
}
function hCoVoiceTick() { if (HCOV.held && !hQuestOn()) return; for (const q of HCOV.L) q.t++; }   // (held: nothing of them could be drawn. They are not lost unread)

// ---------------- where ----------------
// what stands over the world in this frame, each as a box: every plate and card (TOWN.hudR), the columns and whatever
// keeps its ground while it waits (TOWN.off), a phone's own buttons, the arrows at the screen's edge with their words,
// the marks of its price under the top bar while a building is in hand (TOWN.needB: their foot), and the tip under the pointer
function hCoStands() {
  const R = [...(TOWN.hudR || []), ...(TOWN.off || []), ...touchRects()];
  for (const q of HCO.signs || []) { R.push([q.tip[0] - 8, q.tip[1] - 8, 16, 16]); if (q.lab) R.push(q.lab); }
  if (TOWN.place && TOWN.needB) R.push([0, 0, VS.uw, TOWN.needB]); if (TOWN.tipAt) R.push(TOWN.tipAt); return R;
}
// is a box clear of every one of R, by two dots, and on the screen
const hCoClear = (R, x, y, w, h) => x >= 0 && y >= 0 && x + w <= VS.uw && y + h <= VS.uh - 4 && !R.some(r => x < r[0] + r[2] + 2 && x + w + 2 > r[0] && y < r[1] + r[3] + 2 && y + h + 2 > r[1]);
// the nearest place to (x, y) for something w wide and h high that is clear of every box of R; null: there is none on
// this screen. up: it would sooner go higher than lower (at a desk, where it stands over what is at the bottom left);
// else lower (on a phone, under the column). A step sideways counts for two up or down
function hCoSpot(x, y, w, h, R, up) {
  if (hCoClear(R, x, y, w, h)) return [x, y];
  const xs = new Set([x]), ys = new Set([y]); for (const r of R) { xs.add(r[0] + r[2] + 2); xs.add(r[0] - 2 - w); ys.add(r[1] + r[3] + 2); ys.add(r[1] - 2 - h); }
  let best = null, bd = 1e9;
  for (const a of xs) { if (a < HUD_M || a + w > VS.uw - HUD_M) continue; for (const b of ys) { const d = abs(a - x) * 2 + abs(b - y) * ((b < y) === !!up ? 1 : 2.5); if (d < bd && hCoClear(R, a, b, w, h)) { bd = d; best = [round(a), round(b)]; } } }
  return best;
}
// the line you type: [x, y, width]. At a desk over what stands at the bottom left, or, where a card has that, in the nearest
// place clear of everything. On a phone at the head of the column on the left, under the top bar, where its keyboard
// leaves it in sight: the column begins under it while it is open (8-panels.js, TOWN.chatRow). It stood at the foot of
// that column, or a third of the way down the screen where the column was longer: across your squads and the work ordered
function hCoChatAt() {
  if (mobileDevice && TOWN.chatRow) return TOWN.chatRow.slice();
  const w = min(240, VS.uw - HUD_M * 2), x = HUD_M, y = (TOWN.leftTop || VS.uh - 60) - 13 - HUD_GAP; if (!WORLD.hearth || !HS || UI.open) return [x, y, w];
  const at = hCoSpot(x, y, w, 13, hCoStands(), true); return at ? [at[0], at[1], w] : [x, y, w];
}
// a line in its own letters. The game's own type has only plain English in it: a line with anything else in it is drawn
// in the browser's, so that a friend can say it as they write it
const HCOV_FONT = '8px sans-serif';
const hCoOwnType = s => { for (const ch of s) if (ch !== ' ' && !Font.g[ch]) return false; return true; };
// broken into lines no wider than w, the first of them no wider than `first` (the speaker's name stands before it); a word
// too long for any line, or a language that puts no spaces between its words, is broken where the room ends
function hCoWrap(s, w, first, meas) {
  const out = []; let line = '', room = first;
  for (const word of s.split(' ')) {
    const t = line ? line + ' ' + word : word; if (meas(t) <= room) { line = t; continue; }
    let q = Array.from(word); if (line) { out.push(line); line = ''; room = w; } else if (room < w && meas(word) <= w) { out.push(''); room = w; }
    while (q.length > 1 && meas(q.join('')) > room) { let k = q.length - 1; while (k > 1 && meas(q.slice(0, k).join('')) > room) k--; out.push(q.slice(0, k).join('')); q = q.slice(k); room = w; }
    line = q.join('');
  }
  out.push(line); return out;
}
function hCoLay(c, q, w) {
  if (q.w === w) return q; q.w = w; q.own = hCoOwnType(q.s); const nw = q.n ? textW(q.n + ':') + 4 : 0; let meas = textW;
  if (!q.own) { c.save(); c.font = HCOV_FONT; meas = s => ceil(c.measureText(s).width); }
  q.L = hCoWrap(q.s, w, w - nw, meas); q.nw = nw; q.wide = max(...q.L.map((l, i) => meas(l) + (i ? 0 : nw))); if (!q.own) c.restore(); return q;
}
// one of them, on a strip of dark glass
function hCoVoice(c, q, x, y, a) {
  const h = q.L.length * 9 + 3; c.globalAlpha = a; c.fillStyle = 'rgba(18,13,31,.74)'; c.fillRect(x, y, q.wide + 8, h); c.fillStyle = q.n ? HUI.gold : q.col; c.fillRect(x, y, 1, h);
  if (q.n) textS(c, q.n + ':', x + 4, y + 2, HUI.gold);
  q.L.forEach((l, i) => {
    const lx = x + 4 + (i ? 0 : q.nw), ly = y + 2 + i * 9; if (q.own) { textS(c, l, lx, ly, q.col); return; }
    c.save(); c.font = HCOV_FONT; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#0e0b14'; c.fillText(l, lx + .5, ly + 7.5); c.fillStyle = q.col; c.fillText(l, lx, ly + 7); c.restore();
  });
  c.globalAlpha = 1; return h;
}
function hCoVoices(c) {
  HCOV.box = null; HCOV.held = false; if (!WORLD.hearth || !HS || G.state !== 'play' || hQuestOn() || HCOV.w !== WORLD.id || !HCOV.L.length) return;
  const B = HCOK().words, uw = VS.uw, uh = VS.uh, mob = mobileDevice, typing = !!COOP.chatOpen, open = !!UI.open, gap = 2;
  const L = HCOV.L.filter(q => typing || q.t < B[1]).slice(open ? -1 : -B[0]); if (!L.length) return; if (G.dialog) { HCOV.held = true; return; }
  const hOf = q => q.L.length * 9 + 3, fade = q => typing ? 1 : clamp((B[1] - q.t) / 60, 0, 1);
  // over an open page: the newest alone, on a plate of its own that nothing shows through. Under the page where the screen
  // has that much room under it; else at the foot of the screen, over the page's foot, clear of a phone's own buttons. A
  // press on it puts it away, and is not a press on what is under it. (It was written across the page's last lines)
  // (the foot of the screen: four dots clear of it, as hCoClear asks. A dot lower, that place never counted as clear, and
  // on a phone the line went up under the CLOSE button instead, across the page's tabs)
  if (open) {
    const q = hCoLay(c, L[0], min(300, uw - 40)), h = hOf(q), w = q.wide + 8, pg = HCOV.pg, under = !!pg && uh - (pg[1] + pg[3]) >= h + 5; let x = round((uw - w) / 2), y = under ? round(pg[1] + pg[3] + 2) : uh - h - 4;
    // (along the foot: in the middle, or at whichever end of it less of the page's buttons and tabs is under it. In the
    // middle it lay across half of TAKE THE ROAD on the road's board, and across SEND THEM on the war table. Measured as
    // the plate is drawn, a dot wider all round: by the words' box alone two ends could count the same where one was freer.
    // A button it touches counts whole: with four dots of the line on it the top of a button's words is cut, and that is
    // the button spoiled, however little of it is under the line)
    if (!under) { const on = (a, b) => { let s = 0; for (const r of HITS_NEXT) if (r.fn && /^(btn|tab):/.test(r.tag || '') && a - 1 < r.x + r.w && a + w + 1 > r.x && b - 1 < r.y + r.h && b + h + 1 > r.y) s += r.w * r.h; return s; };
      // (the foot of the screen is a bar of the page's buttons, TAKE THE ROAD from end to end on an upright screen, which a
      // long line hid whole: then a little higher, as far as coop.lift, in the lowest row where the least of them is under it.
      // For a line of one or two rows that is a row with none; three rows fit no such row over a list, and stand just over
      // the button, on the foot of the list's last row)
      const X = [x, HUD_M, uw - w - HUD_M], y0 = y; let least = on(x, y);
      for (let k = 0; least > 0 && k <= HCOK().lift; k++) for (const a of X) { const s = on(a, y0 - k); if (s < least) { least = s; x = a; y = y0 - k; } } }
    { const at = hCoSpot(x, y, w, h, touchRects().map(r => [r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4]), true); if (at) [x, y] = at; }
    hPlate(c, x - 1, y - 1, w + 2, h + 2, 'tip'); hCoVoice(c, q, x, y, 1); hit(x - 1, y - 1, w + 2, h + 2, () => { q.t = 1e9; sfx('ui'); }, false, 'btn:what was said'); HCOV.box = [x, y, w, h]; return;
  }
  // on foot. Where they would stand: at a desk over what is at the bottom left (over the line you type), the newest
  // lowest; on a phone under the column on the left, the newest lowest too
  const R = hCoStands(), at = typing ? hCoChatAt() : null, P = TOWN.bnr, N = L[L.length - 1]; if (at) R.push([at[0], at[1], at[2], 13]);
  const x0 = mob ? (P ? P.x0 : HUD_M) : at ? at[0] : HUD_M, wMax = mob ? max(90, min(200, (P ? P.r : uw) - x0 - 8)) : 220, y0 = mob ? (P ? P.lb : 60) + 2 : (at ? at[1] : TOWN.leftTop || uh - 60) - HUD_GAP;
  const home = h => mob ? [x0, y0] : [x0, y0 - h]; let w = wMax, q = hCoLay(c, N, w), spot = hCoClear(R, ...home(hOf(q)), q.wide + 8, hOf(q)) ? home(hOf(q)) : null;
  // (the newest first. In its own place; else there in shorter lines, where it is only something beside it that is in the
  // way; else the nearest place clear of everything, and in shorter lines if only those will go in: on the smallest phone
  // held sideways, with three friends' plates up, the one gap left is 124 wide, and a long line waited for ever)
  if (!spot) for (const w2 of [150, 110, 90]) if (!spot && w2 < wMax) { const q2 = hCoLay(c, N, w2), p = home(hOf(q2)); if (hCoClear(R, p[0], p[1], q2.wide + 8, hOf(q2))) { w = w2; spot = p; } }
  if (!spot) { w = wMax; q = hCoLay(c, N, w); spot = hCoSpot(...home(hOf(q)), q.wide + 8, hOf(q), R, !mob); }
  for (const w2 of [120, 110, 90]) if (!spot && w2 < wMax) { w = w2; q = hCoLay(c, N, w); spot = hCoSpot(...home(hOf(q)), q.wide + 8, hOf(q), R, !mob); }
  if (!spot) { HCOV.held = true; return; }   // (no place on this screen: they wait, unread: hCoVoiceTick)
  q = hCoLay(c, N, w); let [x, y] = spot, W = q.wide + 8, H = hOf(q); const S = [q];
  // (and as many of the older ones as go in with it, over it or pushing it down: a desk's lines climb no higher than they did)
  for (let i = L.length - 2; i >= 0; i--) {
    const o = hCoLay(c, L[i], w), oh = hOf(o), W2 = max(W, o.wide + 8), H2 = H + oh + gap, over = hCoClear(R, x, y - oh - gap, W2, H2) && (mob || y - oh - gap >= uh * .3), under = hCoClear(R, x, y, W2, H2);
    if (mob ? !under && !over : !over && !under) break; if (mob ? !under : over) y -= oh + gap; W = W2; H = H2; S.unshift(o);
  }
  let yy = y; for (const o of S) yy += hCoVoice(c, o, x, yy, fade(o)) + gap;
  HCOV.box = [x, y, W, H];
}
// drawn last, with the box that is typed in (10-interface/1-menus-and-hud.js: after the panels, so over an open book too)
const drawChatBox0 = drawChatBox;
drawChatBox = function (c) { hCoVoices(c); drawChatBox0(c); HCOV.pg = null; };
// (where an open page stands: the largest panel of the frame, in the screen's own measure)
const hPlate1 = hPlate;
hPlate = function (c, x, y, w, h, style, acc) {
  if (style === 'panel' && UI.open) { const m = c.getTransform(), k = VS.ui || 1, r = [(m.a * x + m.e) / k, (m.d * y + m.f) / k, w * m.a / k, h * m.d / k]; if (!HCOV.pg || r[2] * r[3] > HCOV.pg[2] * HCOV.pg[3]) HCOV.pg = r; }
  return hPlate1(c, x, y, w, h, style, acc);
};
