// ---------------- THE FORGE, EMBERKIN: the fire's kin, and the tree of what they can become ----------------
// The page of 19-emberkin.js. Who burns now and what each has done; WAKE; what an emberkin is now, in numbers; then the
// tree: a column to each beast with the beast at its head and what the fire has seen of it, three steps down each, the
// crown across the foot. A card's left edge is its beast's colour; a line between two cards is lit once the upper is
// learned. A press on a card that can be learned learns it. Where the page is tall (a phone held upright) the last of
// it says how the whole thing works; on a desk that is in the tip of the heading.
const HKINPG = { page: [0, 0, 0, 0], cards: {}, wake: null, price: null, count: null };   // (where it was last drawn, and each card by its id: tests/hearth/emberkin.py)
const HKIN_QUIET = '#9c927c';   // (what a step still shut would do: said, but quietly)
const HKIN_HOW = 'The fire can only shape what it has seen. Make a den quiet, keep a beast of that kind at the kennel, raise it till it knows its trick: each lets the fire\'s kin learn one more step from that beast. Every emberkin has what the fire has learned.';
function hLedKin(c, x, y, w, h) {
  const S = HS, cap = hKinCap(), N = hKinNumbers(S.fire), narrow = w < 400, gap = narrow ? 4 : 8, cw = floor((w - 3 * gap) / 4);
  HKINPG.page = [x, y, w, h]; HKINPG.cards = {};
  // (by the room there is. A card wants 30 for its three lines: where three rows of those do not fit under everything,
  // first the line of numbers goes, then the heading; and on the shortest page a card has two lines, its name and its foot)
  const rowsH = top => floor((h - top - 35) / 3), nums = rowsH(68) >= 36, head = nums || rowsH(58) >= 36, three = head || rowsH(45) >= 36, crH = three ? 31 : 22;
  // ---- who burns now, and WAKE ----
  const how = [['THE FIRE\'S KIN', '#ffb04a', HUI_IC.fire], [HKIN_HOW, HUI.paper, null, 1], ['this fire keeps ' + cap + ' alive: more as it grows', HUI.paper]];
  if (head) { hHead(c, x, y, w, 'THE FIRE\'S KIN', HUI.ember); if (inR(x, y, w, 12)) TOWN.tip = how; }
  const ty = y + (head ? 13 : 0), sh = 24; hPlate(c, x, ty, w, sh, 'row');
  const why = hKinWhy(), bw = textW('WAKE') + 24, bx = x + w - bw - 4, pw = hCostW(HKIN_COST, true);   // (with what you have of it, where that is said: short of ember the price is followed by your own count)
  hBtn(c, bx, ty + 5, bw, 14, 'WAKE', hKindle, { off: !!why, why, main: !why, icon: HUI_IC.fire, tag: 'btn:kin wake', say: 'WAKE AN EMBERKIN', cost: HKIN_COST, tip: [['WAKE AN EMBERKIN', '#ffb04a', HUI_IC.fire], ['a little of your own fire on two legs: it goes where you go, fights what you fight, and needs no bed and no bread', HUI.paper, null, 1], ['costs ' + hTreeCostWords(HKIN_COST), HUI.dim]] });
  const pd = hCostRow(c, HKIN_COST, bx - pw - 5, ty + 9, false, false, true);
  const cs = S.kin.length + ' of ' + cap, csw = textW(cs); drawText(c, cs, bx - pw - 12 - csw, ty + 9, '#ffb04a');   // (how many burn, of how many this fire keeps)
  HKINPG.wake = [bx, ty + 5, bw, 14]; HKINPG.price = [bx - pw - 5, pd]; HKINPG.count = [bx - pw - 12 - csw, csw];
  if (inR(x, ty, 24, sh) || inR(bx - pw - 14 - csw, ty, csw + 6, sh)) TOWN.tip = how;
  hFigAt(c, hFigure(hLookMan(SK[HKSK + hKinForm()] || SK[HKSK], hItem('flint_daggers'), null, { kit: 'sword', k: .86 }), 'i', (TOWN.t >> 5) & 1), x + 12, ty + sh - 3, 1);
  // (each who burns, by name, with its life under it. A name is never cut short: where the row has not the room for all of
  // them at one width, each has the width of its own name, as many as go in whole, and the rest are counted, '+2', with a
  // short bar for each of them and their names in the tip. They were all given a share of the row, 34 across at the
  // least, and with five in a narrow page that left 'Cind..' and 'Smou..')
  const x0 = x + 26, room = bx - pw - 18 - csw - x0, n = S.kin.length, lifeOf = k => k.u && hAlive(k.u) ? k.u.hp / k.u.maxhp : k.hp;
  const need = S.kin.map(k => max(34, textW(k.n) + 8, k.zz ? textW('asleep') + 6 : 0)), eq = n ? clamp(floor(room / n), 34, 72) : 0, KW = n && eq * n <= room && need.every(q => q <= eq) ? need.map(() => eq) : need;
  const restW = r => r ? max(textW('+' + r), r * 7) + 6 : 0; let m = 0, used = 0; while (m < n && used + KW[m] + restW(n - m - 1) <= room) used += KW[m++];   // (m: how many go in whole, with room left to count the rest)
  if (!n) drawText(c, fitText('none burn yet', room), x0, ty + 8, HUI.paper);
  let kx = x0;
  for (let i = 0; i < m; i++) {
    const k = S.kin[i], kw = KW[i], life = lifeOf(k);
    drawText(c, k.n, kx, ty + 4, k.zz ? HUI.mute : '#ffcf8a');
    if (k.zz) drawText(c, 'asleep', kx, ty + 13, HUI.mute); else hBar(c, kx, ty + 15, kw - 8, 3, clamp(life, 0, 1), '#ff8a3d');
    if (inR(kx, ty + 1, kw, sh - 2)) TOWN.tip = [[k.n.toUpperCase(), '#ffb04a', HUI_IC.fire], [k.zz ? 'asleep in the coals: it steps out again at dawn' : 'life ' + round(life * N.hp) + ' of ' + N.hp + '. it mends by itself, fastest by the hearth', HUI.paper, null, 1], [(k.d ? 'woken on day ' + k.d : 'woken long ago') + (k.kl ? '. it has put down ' + k.kl : ''), HUI.paper]];
    kx += kw;
  }
  if (m < n) {
    const R = S.kin.slice(m), s = '+' + R.length; if (m) drawText(c, s, kx, ty + 4, '#ffcf8a');
    R.forEach((k, j) => { if (kx + j * 7 + 5 <= x0 + room) hBar(c, kx + j * 7, ty + 15, 5, 3, k.zz ? 0 : clamp(lifeOf(k), 0, 1), '#ff8a3d'); });
    if (inR(kx, ty + 1, restW(R.length), sh - 2)) TOWN.tip = [[R.length + ' MORE BURN', '#ffb04a', HUI_IC.fire], ...R.map(k => [k.n + ': ' + (k.zz ? 'asleep in the coals' : 'life ' + round(lifeOf(k) * N.hp) + ' of ' + N.hp), HUI.paper])];
  }
  // ---- what one of them is now ----
  const ny = ty + sh + 2, blow = round(HKIT.knife.dmg * N.dm), up = k => hKinHas(k) ? HUI.good : HUI.text;
  if (nums) {
  const P = [[HUI_IC.heart, N.hp + ' life', up('bulk')], [HUI_IC.sword, blow + ' a blow', HUI.text], [HUI_IC.boots, round(N.spd / 1.56 * 100) + '% pace', up('pace')], [HUI_IC.star, round(N.see / 130 * 100) + '% sight', up('eye')]];
  if (N.arm) P.push([HUI_IC.shield, 'turns ' + hKinPart(N.arm), HUI.good]); if (N.dodge) P.push([HUI_IC.up, hKinPart(N.dodge) + ' miss it', HUI.good]);
  let px = x + 2; for (const [ic, s, col] of P) { const sw = 11 + textW(s); if (px + sw > x + w) break; c.drawImage(ic, px, ny); drawText(c, s, px + 10, ny + 1, col); px += sw + (narrow ? 5 : 9); }
  if (inR(x, ny - 1, w, 10)) TOWN.tip = [['AN EMBERKIN NOW', '#ffb04a', HUI_IC.fire], ['life ' + N.hp + ', and ' + blow + ' a blow with its knives of flame: both grow with the fire', HUI.paper, null, 1], ...HKINT.filter(q => hKinHas(q.id)).map(q => [q.n.toLowerCase() + ': ' + q.ds, HUI.good]), ...(Object.keys(S.kinT).length ? [] : [['the fire has taught it nothing yet', HUI.paper]])];
  }
  // ---- the tree: a column to each beast ----
  const hy = nums ? ny + 10 : ny, hh = 16, gy = hy + hh + 3, rh = min(66, floor((y + h - crH - 4 - gy) / 3)), ch = rh - 6, cy = gy + 3 * rh - 2;
  const at = q => [x + q.ln * (cw + gap), gy + (q.st - 1) * rh];
  HKIN_LINES.forEach((L, i) => {
    const cx = x + i * (cw + gap), saw = hKinSaw(L.k), a = L.k === 'hound' ? 'a hound' : 'a ' + L.k;
    c.fillStyle = saw ? 'rgba(255,211,90,.07)' : 'rgba(0,0,0,.18)'; c.fillRect(cx, hy, cw, hh); c.fillStyle = saw ? L.col : HUI.ir[4]; c.fillRect(cx, hy + hh - 1, cw, 1);
    c.save(); c.beginPath(); c.rect(cx, hy, 24, hh - 1); c.clip(); c.globalAlpha = saw ? 1 : .45; hFigAt(c, hFigure(hLookBeast(L.k, { k: .5 }), 'i', 0), cx + 12, hy + hh - (L.k === 'hawk' ? 7 : 4), 1); c.restore();   // (the beast itself, in the corner of its column's head)
    hTextFit(c, L.n, cx + 26, hy + 2, cw - 28, saw ? HUI.gold : HUI.mute);
    for (let j = 0; j < 3; j++) { c.fillStyle = HUI.ink; c.fillRect(cx + 26 + j * 8, hy + 10, 6, 4); c.fillStyle = saw > j ? L.col : HUI.ir[3]; c.fillRect(cx + 27 + j * 8, hy + 11, 4, 2); }   // (three pips: what the fire has seen of it)
    if (inR(cx, hy, cw, hh)) TOWN.tip = [['FROM ' + L.n, L.col], ['what the fire has seen of them:', HUI.paper],
      [(L.den ? 'one in the wild: a ' + L.den + ' den made quiet' : 'one in the wild: a hawk circling over a spring'), saw >= 1 ? HUI.good : HUI.bad, saw >= 1 ? HUI_IC.tick : HUI_IC.lock],
      ['one that is yours: ' + a + ' in your pens', saw >= 2 ? HUI.good : HUI.bad, saw >= 2 ? HUI_IC.tick : HUI_IC.lock],
      ['one that knows its trick: ' + a + ' of level 3, that ' + L.does, saw >= 3 ? HUI.good : HUI.bad, saw >= 3 ? HUI_IC.tick : HUI_IC.lock]];
  });
  // the lines down each column, and from the last of each into the crown, behind the cards
  for (const q of HKINT) {
    if (q.ln < 0) continue; const [qx, qy] = at(q), lx = qx + (cw >> 1) - 1, y0 = qy + ch, y1 = q.st < 3 ? qy + rh : cy, lit = hKinHas(q.id);
    c.fillStyle = lit ? HUI.br[2] : HUI.ir[2]; c.fillRect(lx, y0, 3, y1 - y0); c.fillStyle = lit ? HKIN_LINES[q.ln].col : HUI.ir[5]; c.fillRect(lx + 1, y0, 1, y1 - y0);
  }
  for (const q of HKINT) { if (q.ln < 0) hKinCard(c, x, cy, w, crH, q, '#ffb04a'); else { const [qx, qy] = at(q); hKinCard(c, qx, qy, cw, ch, q, HKIN_LINES[q.ln].col); } }
  // how it works, where there is room under it: as many whole sentences of it as go in, never half of one
  { const top = cy + crH + 6, fit = floor((y + h - top) / 9), P = HKIN_HOW.match(/[^.]+\.\s*/g) || [HKIN_HOW]; let L = [];
    for (let n = P.length; n > 0 && !L.length; n--) { const s = P.slice(0, n).join('').trim(); if (hWordWrap(s, w - 4).length <= fit) L = wrapText(s, w - 4); }
    if (L.length <= fit) L.forEach((l, i) => drawText(c, l, x + 2, top + i * 9, HUI.paper)); }
}
// one step of the tree
function hKinCard(c, x, y, w, h, q, col) {
  const done = hKinHas(q.id), why = hKinNodeWhy(q), can = !why, hv = inR(x, y, w, h), cost = hKinCost(q), poor = !done && !can && / you have /.test(why), shut = !done && !can && !poor;
  HKINPG.cards[q.id] = [x, y, w, h];
  hPlate(c, x, y, w, h, 'inset');
  c.fillStyle = done ? 'rgba(255,176,74,.15)' : can && hv ? 'rgba(255,236,200,.1)' : 'rgba(0,0,0,0)'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = done ? '#ffb04a' : can ? col : HUI.ir[4]; c.fillRect(x, y, 2, h);
  const nc = done ? HUI.gold : shut ? HUI.dim : HUI.text, room = w - 18, k = min(1, room / textW(q.n));
  if (k >= hShrinkCard()) drawText(c, q.n, x + 5, y + 3 + (k < 1 ? 1 : 0), nc, k); else hTextFit(c, q.n, x + 5, y + 3, room, nc);
  c.drawImage(done ? HUI_IC.tick : shut ? HUI_IC.lock : HUI_IC.fire, x + w - (done ? 9 : shut ? 9 : 10), y + (done ? 4 : 3));
  // (lines: the name; what it does; its foot, which is its price, or why not yet, or 'learned'. A card too short for three
  // has its name and its foot. Why not yet may want two lines: then what it does gives way, where there is no fourth line)
  const lines = floor((h - 3) / 9), ly = y + h - 10; let s = shut ? why : '', two = false;
  if (shut) { if (!hTreeHolds(s, w - 8, false)) { const t = s.replace(/^needs /, ''); if (hTreeHolds(t, w - 8, false) || !hTreeHolds(s, w - 8, true)) s = t; } two = lines >= 3 && !hTreeHolds(s, w - 8, false) && hTreeTwo(s, w - 8); if (!hTreeHolds(s, w - 8, two)) { s = 'not yet'; two = false; } }   // (not yet: where even that will not go on the card. The tip says why)
  if (lines >= (two ? 4 : 3)) {
    // (what it does: whole on its line, or on two where the card has a line to spare; else said shorter; else not at all,
    // and the tip has it. Never cut short)
    const d2 = lines >= (two ? 5 : 4) && hTreeTwo(q.ds, w - 8), ds = hTreeHolds(q.ds, w - 8, d2) ? q.ds : q.sh && hTreeHolds(q.sh, w - 8, false) ? q.sh : '';
    if (ds) hTreeText(c, ds, x + 5, y + 12, w - 8, done ? HUI.good : shut ? HKIN_QUIET : HUI.paper, d2 && ds === q.ds);
  }
  if (done) hTreeText(c, 'learned', x + 5, ly, w - 8, HUI.gold, false);
  else if (shut) hTreeText(c, s, x + 5, two ? ly - 9 : ly, w - 8, HUI.bad, two);
  else hCostRow(c, cost, x + 5, ly, false, false, true);
  if (hv) {
    const p = hKinPrev(q), tip = [[q.n, done ? HUI.gold : '#ffb04a', HUI_IC.fire], [q.d, HUI.paper, null, 1]];
    if (p) tip.push(['after ' + p.n.toLowerCase(), hKinHas(p.id) ? HUI.good : HUI.bad]);
    if (q.ln < 0) tip.push(['after the last step of any two lines (' + min(2, hKinLinesDone()) + ' of 2)', hKinLinesDone() >= 2 ? HUI.good : HUI.bad]);
    else tip.push([hKinNeedSay(q, true), hKinSaw(q.need[0]) >= q.need[1] ? HUI.good : HUI.bad, null, 1]);
    if (done) tip.push(['learned: every emberkin has it', HUI.good]);
    else { tip.push(['costs ' + hTreeCostWords(cost) + ', and is learned at once', HUI.paper]); if (poor) tip.push([why, HUI.bad]); else tip.push([(mobileDevice ? 'touch' : 'click') + ': the fire learns it', HUI.good]); }
    TOWN.tip = tip; if (!done) hNeedOn(cost);
  }
  if (can) hit(x, y, w, h, () => hKinLearn(q.id), false, 'btn:kin ' + q.id, 'LEARN ' + q.n); else if (!done) hTipOff(x, y, w, h, why);
}
// the forge's parts: ARMS, and from a campfire on EMBERKIN (and the grimoire's, where there are spells: 35-ledger.js)
const hKinPartOn = () => !!HS && HS.fire >= 2;
