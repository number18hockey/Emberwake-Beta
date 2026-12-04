// ============================================================
//  THE HEARTH: what is written over the world.
//    drawTownHud      the top bar (fire, stock, people, the day, how fast it runs), what to do next, the news, the map of
//                     what lies around, your own wounds and pack, the squads, and the card of whatever lot is chosen
//    hCard...         the cards: build, raise, staff, take down; the hearth; the forge's arms
//    drawHearthPanel  the people of the town and what each is doing (L)
// ============================================================
function hBox(c, x, y, w, h, col) { c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = 'rgba(24,19,36,.95)'; c.fillRect(x, y, w, h); c.fillStyle = col || '#4a4460'; c.fillRect(x, y, w, 1); }
// what a day brings in and takes out of one kind of stock, as things stand
function hRate(res) {
  const S = HS, well = hKindOn('well') ? 1.25 : 1, eff = S.hungry > 6 ? .5 : 1; let r = 0;
  for (const k in S.lots) { const L = S.lots[k], D = HB[L.k]; if (D.res !== res || L.lv < 1) continue; r += hDef(L).rate * hWorkers(k) * eff * (res === 'food' ? well : 1); }
  if (res === 'food') r -= max(0, S.folk.length + S.army.length - 3) * 8;
  if (res === 'wood' && S.fire) r -= (1 + .5 * S.fire) * hFeedCost();
  return r;
}
const hHourWord = () => { const c = ((G.clock % 1) + 1) % 1; return c < .06 ? 'DAWN' : c < .2 ? 'MORNING' : c < .4 ? 'MIDDAY' : c < .54 ? 'AFTERNOON' : c < .66 ? 'DUSK' : c < .94 ? 'NIGHT' : 'DAWN'; };
// the town's stock in a row, then its people: a picture and a number each. Returns the row's width (dry: only measures)
function hStockRow(c, x, y, dry, gap = 7) {
  const S = HS, cap = hCap(); let cx = x;
  for (const r of HRES) {
    if ((r === 'iron' || r === 'ember') && S.stock[r] < 1 && S.fire < 2) continue;   // (not shown until they matter)
    const n = floor(S.stock[r]), s = String(n), w = 10 + textW(s);
    if (!dry) {
      c.drawImage(HICON[r], cx, y); textS(c, s, cx + 10, y, n >= cap ? '#ff9a8a' : HRES_COL[r]);
      if (inR(cx - 3, y - 4, w + 7, 15)) { const d = round(hRate(r)); TOWN.tip = [[r.toUpperCase() + '  ' + n + ' of ' + cap, HRES_COL[r]], [(d > 0 ? '+' : '') + d + ' a day, as things stand', d < 0 ? '#ff9a8a' : '#b9bdd0'], [n >= cap ? 'the store is full: build a bigger one' : r === 'food' ? 'the first three mouths find their own' : r === 'wood' ? 'the fire eats some of it' : 'kept in the store', '#8b8fa3']]; }
    }
    cx += w + gap;
  }
  { const all = S.folk.length + S.army.length, beds = hBeds(), s = all + '/' + beds, w = 10 + textW(s);   // (a soldier needs a bed as much as a woodcutter does)
    if (!dry) { c.drawImage(HICON.folk, cx, y); textS(c, s, cx + 10, y, '#e9dcc0'); if (inR(cx - 3, y - 4, w + 7, 15)) { TOWN.tip = [['PEOPLE  ' + all + ', beds for ' + beds, '#e9dcc0'], ...(S.army.length ? [[S.army.length + ' of them under arms', '#b9bdd0']] : []), [hIdle() + ' without work (they build with you)', '#b9bdd0'], [S.fire && all >= beds ? 'every bed is taken: nobody new will come' : 'L lists them all', S.fire && all >= beds ? '#ff9a8a' : '#8b8fa3']]; hit(cx - 3, y - 4, w + 7, 15, () => { toggleUI('hearth'); sfx('ui'); }); } }
    cx += w; }
  return cx - x;
}
// a price in pictures; what the town lacks is red (pack: what you carry counts too). Returns its width
function hCostRow(c, cost, x, y, center, pack) {
  const parts = []; let w = 0; HCOST.forEach((r, k) => { const n = (cost && cost[k]) | 0; if (n) { parts.push([r, n]); w += 10 + textW(String(n)) + 5; } }); w = max(0, w - 5);
  if (!parts.length) { const s = 'free'; drawText(c, s, center ? round(x - textW(s) / 2) : x, y, '#7ddc6f'); return textW(s); }
  let cx = center ? round(x - w / 2) : x; for (const [r, n] of parts) { c.drawImage(HICON[r], cx, y); drawText(c, String(n), cx + 10, y, HS.stock[r] + (pack ? HS.pack[r] : 0) >= n ? '#fff' : '#ff9a8a'); cx += 10 + textW(String(n)) + 5; }
  return w;
}
// a picture fitted into a box, standing on its floor
function hThumb(c, s, x, y, w, h) { const k = min(1, w / s.w, h / s.h), dw = max(1, round(s.w * k)), dh = max(1, round(s.h * k)); c.drawImage(s.cv, x + ((w - dw) >> 1), y + h - dh, dw, dh); }
// what to do next, while the town is young. Returns the card's height
function hGoalCard(c, x, y, w) {
  const g = hGoal(); if (!g) return 0; const tl = wrapText(g.t, w - 12), lines = wrapText(g.s, w - 12), h = 6 + tl.length * 9 + lines.length * 9 + (g.of ? 8 : 2);
  c.fillStyle = 'rgba(18,13,31,.7)'; c.fillRect(x, y, w, h); c.fillStyle = '#ff8a3d'; c.fillRect(x, y, 2, h);
  tl.forEach((l, i) => textS(c, l, x + 7, y + 4 + i * 9, '#ffd35a')); lines.forEach((l, i) => textS(c, l, x + 7, y + 4 + (tl.length + i) * 9, '#e9dcc0'));
  if (g.of) bar(c, x + 7, y + h - 6, w - 14, 3, g.n / g.of, '#ff8a3d', '#b85a1e');
  return h;
}
// (on a phone the stick is under it: the three newest, and two lines of each. A line the banner stands across gives way to it while it is up)
function hFeedDraw(c, x, y, w, B) {
  const n = mobileDevice ? 3 : 5, m = mobileDevice ? 2 : 3;
  TOWN.feed.slice(0, n).forEach((f, i) => { const a = clamp((420 - f.t) / 60, 0, 1) * (1 - i * .12); wrapText(f.text, w).slice(0, m).forEach(l => { c.globalAlpha = B && y + 9 > B[1] && y < B[3] && x + textW(l) > B[0] && x < B[2] ? a * (1 - B[4]) : a; textS(c, l, x, y, f.col); y += 9; }); y += 2; });
  c.globalAlpha = 1;
}
// where the banner stands when one is up, and how solid it is: [left, top, right, bottom, 0 to 1]
function hBannerBox(uw, uh) {
  const B = G.banner; if (!B || B.t < 0) return null;
  const sc = textW(B.text, 2) > uw - 8 ? 1 : 2, subs = B.sub ? wrapText(B.sub, uw - 12) : [], y = round(uh * .24); let w = textW(B.text, sc); for (const l of subs) w = max(w, textW(l));
  return [uw / 2 - w / 2 - 3, y - 3, uw / 2 + w / 2 + 3, y + (subs.length ? 22 + subs.length * 10 : sc * 9) + 2, clamp(min(B.t / 25, (230 - B.t) / 30), 0, 1)];
}

// the telling of a raid, once it is over: it stays a while, or until it is closed
function hReportDraw(c, y, box) {
  const Rp = TOWN.report; if (!Rp || Rp.t < 0 || UI.open) return; const uw = VS.uw, w = min(uw - 12, 224), x = round((uw - w) / 2), rows = [];
  for (const [t, col] of Rp.lines) for (const l of wrapText(t, w - 16)) rows.push([l, col]);
  const h = 19 + rows.length * 9 + 3; c.globalAlpha = clamp(min(Rp.t / 20, (1300 - Rp.t) / 60), 0, 1);
  hBox(c, x, y, w, h, Rp.col); textS(c, Rp.title, x + 8, y + 5, Rp.col); rows.forEach((r, i) => drawText(c, r[0], x + 8, y + 18 + i * 9, r[1])); c.globalAlpha = 1;
  if (box) box(x, y, w, h); button(c, x + w - 15, y + 3, 12, 11, 'x', () => { TOWN.report = null; sfx('ui'); });
}

// ---------------- the warden's own, written small ----------------
// wounds, breath, salves and fire pots, and what is on your back
function hVitals(c, x, y, box) {
  const S = HS, u = HU.cmd, g = S.gear, w = 150, h = 31, hk = clamp(u.hp / u.maxhp, 0, 1), mob = mobileDevice;
  c.fillStyle = 'rgba(18,13,31,.8)'; c.fillRect(x, y, w, h); c.fillStyle = '#4a4460'; c.fillRect(x, y, w, 1); box(x, y, w, h);
  bar(c, x + 4, y + 4, 84, 5, hk, hk < .3 && (G.time >> 3) & 1 ? '#ff9a8a' : '#e2483b', '#8f2f36'); drawText(c, String(max(0, ceil(u.hp))), x + 92, y + 3, '#ffd9c0');
  bar(c, x + 4, y + 12, 84, 3, u.stam / 100, u.stam < 20 ? '#ff9a8a' : '#ffd35a', '#b8860b');
  if (inR(x, y, 110, 17)) TOWN.tip = [['YOU', '#ffd35a'], [HGEAR_W[g.w].n.toLowerCase() + ', ' + HGEAR_A[g.a].n.toLowerCase() + (g.sh ? ', and a shield' : ''), '#e9dcc0'], ['a forge makes better', '#8b8fa3']];
  let sx = x + 113;
  c.fillStyle = INK; c.fillRect(sx - 1, y + 3, 7, 9); c.fillStyle = g.salve ? '#7ddc6f' : '#4a4460'; c.fillRect(sx, y + 6, 5, 5); c.fillStyle = g.salve ? '#e9dcc0' : '#6a6485'; c.fillRect(sx + 1, y + 4, 3, 2); drawText(c, String(g.salve), sx + 8, y + 4, g.salve ? '#fff' : '#6a6485');
  if (inR(sx - 2, y + 2, 17, 11)) TOWN.tip = [['SALVE', '#7ddc6f'], [(mob ? 'HEAL' : 'H') + ': nearly half your wounds, at once', '#e9dcc0'], ['made at the hearth, from food and a little wood', '#8b8fa3']];
  sx += 18;
  c.fillStyle = INK; c.fillRect(sx - 1, y + 3, 7, 9); c.fillStyle = g.pots ? '#ff8a3d' : '#4a4460'; c.fillRect(sx, y + 6, 5, 5); c.fillStyle = g.pots ? '#ffd35a' : '#6a6485'; c.fillRect(sx + 2, y + 4, 1, 2); drawText(c, String(g.pots), sx + 8, y + 4, g.pots ? '#fff' : '#6a6485');
  if (inR(sx - 2, y + 2, 17, 11)) TOWN.tip = [['FIRE POT', '#ff8a3d'], [(mob ? 'POT' : 'G') + ': thrown where you look. it burns whoever stands there', '#e9dcc0'], ['made at a forge', '#8b8fa3']];
  const n = hPackN(), cap = hPackCap(), s = 'PACK ' + n + '/' + cap; let px = x + 4; drawText(c, s, px, y + 21, n >= cap ? '#ff9a8a' : '#b9bdd0'); px += textW(s) + 6;
  for (const r of HRES) if (S.pack[r]) { const t = String(S.pack[r]); if (px + 10 + textW(t) > x + w - 2) break; c.drawImage(HICON[r], px, y + 20); drawText(c, t, px + 10, y + 21, HRES_COL[r]); px += 14 + textW(t); }
  if (inR(x, y + 18, w, 13)) TOWN.tip = [['YOUR PACK', '#ffd35a'], ['what you gather is the town\'s once it is carried home:', '#e9dcc0'], ['walk by the fire, or past a store\'s door', '#e9dcc0']];
  return h;
}
// ---------------- what lies around: a piece of the country's map ----------------
function hMiniDraw(c, x, y, w, h) {
  const C = HC, S = HS, u = HU.cmd, m = hCountryMap(), sx = clamp(round((u.x - C.x0) / 16 - w / 2), 0, C.tw - w), sy = clamp(round((u.y - C.y0) / 16 - h / 2), 0, C.th - h), b = (G.time >> 3) & 1;
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.drawImage(m, sx, sy, w, h, x, y, w, h);
  const P = (wx, wy) => [round(x + (wx - C.x0) / 16 - sx), round(y + (wy - C.y0) / 16 - sy)], inb = p => p[0] > x && p[0] < x + w - 2 && p[1] > y && p[1] < y + h - 2;
  const dot = (p, col, n = 3) => { if (!inb(p)) return; c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, n, n); c.fillStyle = col; c.fillRect(p[0] - 1 + (n > 2 ? 1 : 0), p[1] - 1 + (n > 2 ? 1 : 0), n > 2 ? n - 2 : n, n > 2 ? n - 2 : n); };
  // ground not yet walked lies in the dark
  for (const R of C.regs) if (!S.seen[R.id]) { const p0 = P(R.x, R.y), p1 = P(R.x + HREG.w, R.y + HREG.h), x0 = max(x, p0[0]), y0 = max(y, p0[1]), x1 = min(x + w, p1[0]), y1 = min(y + h, p1[1]); if (x1 > x0 && y1 > y0) { c.fillStyle = 'rgba(14,11,20,.74)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); } }
  for (const st of C.sites) { if (!S.seen[st.reg]) continue; const L = S.land[st.id], rv = st.kind === 'hold' ? hRivalOf(st) : null; dot(P(st.x, st.y), L && L.own ? '#7ddc6f' : rv && !rv.out ? HRCOL[rv.col][0] : L && L.c ? '#8b8fa3' : st.kind === 'grove' ? '#8ff5e6' : '#ff9a8a'); }
  { const p = P(hMid(), 184); if (inb(p)) { c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = S.fire ? (S.low ? '#b85a1e' : '#ff8a3d') : '#8b8fa3'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); if (S.fire) { c.fillStyle = '#ffd35a'; c.fillRect(p[0], p[1], 1, 1); } } }
  const R = S.raid; if (R && (R.seen || R.st === 'on') && b) for (const g of R.groups) if (g.st === 'march') dot(P(g.x, g.y), '#ff6b6b');
  if (S.drop) dot(P(S.drop.x, S.drop.y), '#ffd35a');
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n) dot(P(q.cx, q.cy), HSQ[i].col, 2); }
  { const p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); c.fillStyle = '#fff'; c.fillRect(p[0], p[1], 1, 1); if (b) { c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); } }
  if (inR(x, y, w, h)) { const Rg = hRegAt(u.x, u.y); TOWN.tip = [[Rg.name.toUpperCase(), '#ffd35a'], [Rg.home ? 'the vale your fire stands in' : HBIO_N[Rg.bio], '#e9dcc0'], [(mobileDevice ? 'touch' : 'click, or M') + ': the war table', '#8b8fa3']]; }
}
// a rider's offer, a choice to be made: it waits until it is answered
function hAskDraw(c, box) {
  const A = TOWN.ask; if (!A) return; const uw = VS.uw, uh = VS.uh, w = min(uw - 12, 256), rows = []; for (const t of A.lines) for (const l of wrapText(t, w - 16)) rows.push(l);
  const h = 19 + rows.length * 9 + 24, x = round((uw - w) / 2), y = max(36, round(uh * .36 - h / 2)); c.globalAlpha = clamp(A.t / 12, 0, 1);
  hBox(c, x, y, w, h, A.col); box(x, y, w, h); textS(c, A.title, x + 8, y + 5, A.col); rows.forEach((l, i) => drawText(c, l, x + 8, y + 18 + i * 9, '#e9dcc0'));
  let bx = x + 8; for (const o of A.opts) { const bw = textW(o[0]) + 14; button(c, bx, y + h - 19, bw, 14, o[0], () => { TOWN.ask = null; o[1](); G.dirty = true; }, { off: !!o[2] }); if (o[2] && o[3] && inR(bx, y + h - 19, bw, 14)) TOWN.tip = [[o[3], '#ff9a8a']]; bx += bw + 5; }
  c.globalAlpha = 1;
}
// what is under the mouse, if it is somebody
function hUnitTip(q) {
  const k = q.hp / q.maxhp, hw = q.st === 'down' ? 'down' : k > .85 ? 'unhurt' : k > .5 ? 'hurt' : k > .25 ? 'badly hurt' : 'nearly done';
  if (q.a && q.a.c) return [[q.a.n + ', ' + HCLS[q.a.c].n.toLowerCase(), HSQ[q.a.sq].col], [HRANK[hRankOf(q.a)].toLowerCase() + ' of squad ' + HSQ[q.a.sq].n + ': ' + hw, '#e9dcc0']];
  if (q.b) return [...hBeastTip(q.b).slice(0, 2), [(q.role === 'pack' ? 'runs with the pack' : q.role === 'heel' ? 'at your heel' : q.b.tr > 0 ? 'training' : 'in its pen') + ': ' + hw, '#b9bdd0']];
  const mine = q.team === 0, wild = q.team === 1;
  return [[(q.name || 'someone').toUpperCase(), mine ? '#9bcc68' : wild ? '#d9a066' : '#ff9a8a'], [q.prey ? 'it will run' : q.calm ? 'it has not seen you' : mine ? hw : q.flee > 0 ? 'running' : hw, '#e9dcc0']];
}
// a patch of the picture that takes presses meant for nothing: laid under the buttons drawn since index n
function hUnder(n, x, y, w, h) { HITS_NEXT.splice(n, 0, { x, y, w, h, fn: () => { }, slot: false }); }

// ---------------- everything written over the world ----------------
function drawTownHud(c) {
  const S = HS, u = HU.cmd; if (!S || !u) return; const uw = VS.uw, uh = VS.uh, open = !!UI.open, cmd = TOWN.cmdv, mob = mobileDevice; TOWN.tip = null; let over = false;
  const box = (x, y, w, h) => { if (inR(x, y, w, h)) over = true; if (!open) hit(x, y, w, h, () => { }); };
  if (UI.open === 'wartable') { TOWN.overUi = true; return; }
  if (!open) hit(0, 0, uw, uh, hWorldClick);   // (the lowest of all: a press nothing else takes is a press on the world)
  // the top bar
  const wd = hStockRow(c, 0, 0, true), nm = HFIRE[S.fire].n, lw = 14 + textW(nm) + (S.fire ? 40 : 4), rw = 45 + 6 + textW('DAY 000  AFTERNOON') + 6, two = lw + wd + rw + 20 > uw, bh = two ? 31 : 17, gap = wd + 12 > uw ? 3 : 7;   // (a narrow window: the bar takes two rows)
  c.fillStyle = 'rgba(18,13,31,.88)'; c.fillRect(0, 0, uw, bh); c.fillStyle = '#4a4460'; c.fillRect(0, bh, uw, 1); box(0, 0, uw, bh + 1);
  let x = 6; c.fillStyle = S.fire ? '#ff7a2a' : '#4a4460'; c.fillRect(x + 1, 7, 5, 5); c.fillRect(x + 2, 5, 3, 2); c.fillStyle = S.fire ? '#ffd35a' : '#6a6485'; c.fillRect(x + 2, 8, 3, 3); c.fillRect(x + 3, 6, 1, 2);
  textS(c, nm, x + 10, 5, !S.fire ? '#8b8fa3' : S.low ? '#ff9a8a' : '#ffd35a'); x += 14 + textW(nm);
  if (S.fire) { bar(c, x, 7, 30, 4, S.fuel, S.low ? '#ff9a8a' : '#ff8a3d', '#b85a1e'); if (inR(x - 2, 2, 34, 13)) TOWN.tip = [['THE FIRE', '#ff8a3d'], [S.low ? 'burning low: no wood in the store' : 'fed from the store by itself', S.low ? '#ff9a8a' : '#b9bdd0']]; x += 40; }
  if (two) hStockRow(c, gap < 7 ? 3 : 6, 20, false, gap); else hStockRow(c, x + 4, 5, false);
  let rx = uw - 5; for (let sp = 3; sp >= 1; sp--) { rx -= 15; button(c, rx, 2, 14, 13, sp + 'x', () => { TOWN.speed = sp; sfx('ui'); }, { on: TOWN.speed === sp }); }
  if (inR(rx, 2, 45, 13)) TOWN.tip = [['HOW FAST THE DAY RUNS', '#ffd35a'], ['never faster than 1x while something is at you', '#b9bdd0']];
  { const t = 'DAY ' + hTownDay() + '  ' + hHourWord(); rx -= 6 + textW(t); if (rx > (two ? lw : lw + wd + 12)) textS(c, t, rx, 5, G.dn < .3 ? '#8fb4d8' : '#b9bdd0'); }
  if (open) { TOWN.overUi = true; return; }   // (a panel stands open over all this: the rest waits)
  // right: the map of what lies around, and three ways to see more
  const big = uw > 330, mw = big ? 100 : 68, mh = big ? 64 : 44, mx = uw - mw - 4, my = bh + 5;
  box(mx - 1, my - 1, mw + 2, mh + 2); hit(mx, my, mw, mh, hTableToggle, false, 'btn:minimap'); hMiniDraw(c, mx, my, mw, mh);
  { let ry = my + mh + 4; const bw = mob ? mw : 86, B = [[cmd ? 'ON FOOT' : 'COMMAND', () => hCmdView(!TOWN.cmdv), 'TAB', 'look down on the field: choose squads, send them, set how they stand. the day slows to a crawl'], ['WAR TABLE', hTableToggle, 'M', 'the whole country: who holds what, and where a squad could be sent without you'], ['PEOPLE', () => toggleUI('hearth'), 'L', 'everyone in the town, and what each is doing']];
    for (const q of B) { const lab = mob || !big ? q[0] : q[0] + ' [' + q[2] + ']', bht = mob ? 17 : 12; button(c, uw - 4 - bw, ry, bw, bht, lab, q[1], { on: q[2] === 'TAB' && cmd }); if (inR(uw - 4 - bw, ry, bw, bht)) { over = true; TOWN.tip = [[q[0], '#ffd35a'], ...wrapText(q[3], 190).map(l => [l, '#b9bdd0'])]; } ry += bht + 2; } }
  // left: (on a phone, yourself first) what to do next, then the news
  let ly = bh + 5; const lx = mob ? max(4, touchBarRight() + 3) : 4, gw = min(176, uw - mw - 12 - lx);   // (on a touch screen the pills stand down the left edge: this column starts after them)
  if (mob) { ly += hVitals(c, lx, ly, box) + 3; const rows = hStripRows(); if (rows) { box(lx, ly, hStripW(), 13 * rows); ly += hArmyStrip(c, lx, ly) + 3; } }
  if (!cmd) { const gh = gw > 90 ? hGoalCard(c, lx, ly, gw) : 0; if (gh) { box(lx, ly, gw, gh); ly += gh + 4; } }
  hFeedDraw(c, lx + 2, ly, max(gw, 120), hBannerBox(uw, uh));
  // middle: a raid on its way, and the telling of the last one
  { const rh = hRaidHud(c, bh + 5); hReportDraw(c, bh + 9 + rh, box); }
  // bottom left: the squads, and yourself
  if (!mob) { const vy = uh - 35; hVitals(c, 4, vy, box); const rows = hStripRows(); if (rows) { const sy = vy - 13 * rows - 3; box(4, sy, hStripW(), 13 * rows); hArmyStrip(c, 4, sy); } }
  // bottom middle: the orders (in the view from above), or the card of what is chosen
  if (cmd) { const n = HITS_NEXT.length, r = hCmdBar(c); hUnder(n, r[0], r[1], r[2], r[3]); if (inR(r[0], r[1], r[2], r[3])) over = true;
    const ls = wrapText(mob ? 'touch the ground: the chosen squads go there. touch a foe: at them' : 'click the ground: the chosen squads go there. click a foe: at them. right-drag or W A S D: look around', max(150, min(r[2] - 8, uw - 300)));
    ls.forEach((l, i) => { const w = textW(l) + 10, y = r[1] - 4 - (ls.length - i) * 10; c.fillStyle = 'rgba(18,13,31,.7)'; c.fillRect(round((uw - w) / 2), y - 2, w, 11); textC(c, l, uw / 2, y, '#b9bdd0', 1, textS); }); }
  else hCard(c, box);
  hAskDraw(c, box);
  if (HARMY.wheel) hWheelDraw(c);
  // what the fire says
  if (G.sayCur && !G.dialog) {
    const s = G.sayCur, w = min(300, uw - 30), lines = wrapText(s.text, w - 16), h = lines.length * 9 + 8, sx = round((uw - w) / 2), sy = mob ? bh + 40 : uh - (TOWN.sel ? 112 : cmd ? 62 : 22) - h; let left = floor(s.t / 1.4);
    c.globalAlpha = clamp((s.text.length * 1.4 + 190 - s.t) / 30, 0, 1); c.fillStyle = INK; c.fillRect(sx - 1, sy - 1, w + 2, h + 3); c.fillStyle = 'rgba(22,17,34,.9)'; c.fillRect(sx, sy, w, h + 1); c.fillStyle = '#ff8a3d'; c.fillRect(sx, sy, w, 2);
    lines.forEach((l, i) => { if (left <= 0) return; drawText(c, l.slice(0, left), sx + 8, sy + 6 + i * 9, '#fff1a8'); left -= l.length + 1; }); c.globalAlpha = 1;
  }
  if (G.banner && G.banner.t >= 0) { const t = G.banner.t, a = clamp(min(t / 25, (230 - t) / 30), 0, 1); c.globalAlpha = a; textC(c, G.banner.text, uw / 2, round(uh * .24), '#ffd35a', textW(G.banner.text, 2) > uw - 8 ? 1 : 2, textO); if (G.banner.sub) wrapText(G.banner.sub, uw - 12).forEach((l, i) => textC(c, l, uw / 2, round(uh * .24) + 22 + i * 10, '#fff', 1, textO)); c.globalAlpha = 1; }
  if (HWD.fall > 0) textC(c, 'YOU ARE DOWN', uw / 2, round(uh * .42), '#e2483b', 2, textO);
  if (G.savedNote) { c.globalAlpha = clamp((120 - G.savedNote.t) / 30, 0, 1); textS(c, G.savedNote.ok ? 'saved' : 'could not save', uw - 4 - textW(G.savedNote.ok ? 'saved' : 'could not save'), uh - 12, '#7ddc6f'); c.globalAlpha = 1; }
  // the keys, while they are new
  if (!mob && !cmd && !TOWN.sel && !TOWN.ask && hTownDay() < 3 && uw > 420) { const s = uw > 600 ? 'W A S D walk   SHIFT run   CLICK strike   RIGHT guard   SPACE roll   E use   Q orders   M war table' : 'W A S D walk   CLICK strike   RIGHT guard   SPACE roll   E use', w = textW(s) + 12, cx = max(uw / 2, 162 + w / 2); if (cx + w / 2 < uw - 2) { c.fillStyle = 'rgba(18,13,31,.7)'; c.fillRect(round(cx - w / 2), uh - 15, w, 12); textC(c, s, cx, uh - 13, '#b9bdd0', 1, textS); } }
  // under the mouse: someone, or a lot not yet chosen
  if (!TOWN.tip && !over) {
    const f = TOWN.hoverFolk, hk = TOWN.hoverKey, q = TOWN.hoverUnit;
    if (q && (cmd || !HWD.danger)) TOWN.tip = hUnitTip(q);
    else if (f) { const d = hFolkDoing(f); TOWN.tip = [[f.n, '#ffd35a'], [d[0], '#fff'], [d[1], '#b9bdd0']]; }
    else if (hk === 'gw' || hk === 'ge') { if (hk !== TOWN.sel) { const g = hGateOf(hk === 'gw' ? -1 : 1); TOWN.tip = [['THE ' + (hk === 'gw' ? 'WEST' : 'EAST') + ' ROAD', '#ffd35a'], [g.lv ? HGATE[g.lv].n.toLowerCase() + (g.hp <= 0 ? ', broken through' : '') : 'open: click to close it with a gate', '#b9bdd0']]; } }
    else if (hk && hk !== TOWN.sel) { const L = S.lots[hk], i = hKeyI(hk); TOWN.tip = hk === '0p' ? [['THE HEARTH', '#ff8a3d'], [HFIRE[S.fire].n.toLowerCase(), '#b9bdd0']] : abs(i) > hReach() ? [['BEYOND THE LIGHT', '#8b8fa3']] : L ? [[(L.lv ? hDef(L) : HB[L.k].lv[0]).n, '#ffd35a'], ...(L.up ? [['going up: ' + round(L.b * 100) + '%', '#b9bdd0']] : HB[L.k].res ? [[hWorkers(hk) + ' at work', '#b9bdd0']] : [])] : [[hKeyRow(hk) === 's' ? 'OPEN GROUND' : S.ruins[hk] ? 'OLD WALLS' : 'EMPTY PLOT', '#fff1a8'], ['click to build', '#8b8fa3']]; }
  }
  TOWN.overUi = over; if (TOWN.tip) drawTip(c, TOWN.tip);
}
// the card of the chosen lot
function hCard(c, box) {
  const S = HS, key = TOWN.sel; if (!key) return; const uw = VS.uw, uh = VS.uh, w = min(uw - 12, 344), h = 98, x = round((uw - w) / 2), y = mobileDevice ? max(40, round(uh * .5 - h / 2)) : uh - h - 6;
  hBox(c, x, y, w, h, '#ff8a3d'); box(x, y, w, h);
  const i = hKeyI(key), L = S.lots[key];
  if (key === 'gw' || key === 'ge') hCardGate(c, x, y, w, h, key === 'gw' ? -1 : 1);
  else if (key === '0p') hCardFire(c, x, y, w, h);
  else if (abs(i) > hReach()) { textS(c, 'BEYOND THE LIGHT', x + 8, y + 6, '#8b8fa3'); wrapText('The fire does not reach this far. Raise it, and the dark gives up another lot on each side of the road.', w - 16).forEach((l, n) => drawText(c, l, x + 8, y + 22 + n * 10, '#b9bdd0')); }
  else if (!L) hCardBuild(c, x, y, w, h, key);
  else hCardLot(c, x, y, w, h, key, L);
  button(c, x + w - 15, y + 3, 12, 11, 'x', () => { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); });
}
function hCardBuild(c, x, y, w, h, key) {
  const row = hKeyRow(key), kinds = Object.keys(HB).filter(q => HB[q].row === row), ruin = HS.ruins[key], title = row === 'n' ? (ruin ? 'OLD WALLS' : 'EMPTY PLOT') : 'OPEN GROUND';
  textS(c, title, x + 8, y + 6, '#ffd35a'); drawText(c, ruin ? 'build here and its stone is yours' : 'what will stand here?', x + 16 + textW(title), y + 6, '#8b8fa3');
  const per = 5, pages = ceil(kinds.length / per), pg = TOWN.bpage = clamp(TOWN.bpage | 0, 0, pages - 1), shown = kinds.slice(pg * per, pg * per + per);
  if (pages > 1) { button(c, x + w - 72, y + 3, 14, 11, '<', () => { TOWN.bpage = (pg + pages - 1) % pages; sfx('ui'); }); drawText(c, (pg + 1) + '/' + pages, x + w - 54, y + 5, '#b9bdd0'); button(c, x + w - 33, y + 3, 14, 11, '>', () => { TOWN.bpage = (pg + 1) % pages; sfx('ui'); }); }
  const cw = min(84, floor((w - 12) / max(4, shown.length))), x0 = x + round((w - cw * shown.length) / 2);
  shown.forEach((kind, j) => {
    const D = HB[kind], d0 = D.lv[0], why = hWhyNot(key, kind), bx = x0 + j * cw, by = y + 19, bw = cw - 3, bh = h - 24, hv = inR(bx, by, bw, bh);
    c.fillStyle = why ? '#2b2740' : hv ? '#ffd35a' : '#4a4460'; c.fillRect(bx, by, bw, bh); c.fillStyle = hv && !why ? '#3a3350' : '#231f31'; c.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    if (why) c.globalAlpha = .45; hThumb(c, hearthSprite(kind, 1, 3), bx + 3, by + 3, bw - 6, 36); c.globalAlpha = 1;
    textC(c, D.n, bx + bw / 2, by + 44, why ? '#6a6485' : '#fff', min(1, (bw - 4) / textW(D.n)), drawText); hCostRow(c, d0.c, round(bx + bw / 2), by + 56, true);
    if (hv) TOWN.tip = [[d0.n, '#ffd35a'], ...wrapText(D.d, 190).map(l => [l, '#e9dcc0']), [why || 'takes ' + d0.t + 's alone, less with idle hands', why ? '#ff9a8a' : '#8b8fa3']];
    hit(bx, by, bw, bh, () => { hBuild(key, kind); }, false, 'btn:build ' + kind);
  });
}
function hCardLot(c, x, y, w, h, key, L) {
  const S = HS, D = HB[L.k], d = L.lv > 0 ? hDef(L) : D.lv[0], N = L.lv > 0 && !L.up ? hNext(L) : null, s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed);
  c.fillStyle = '#231f31'; c.fillRect(x + 6, y + 6, 62, h - 12); hThumb(c, s, x + 8, y + 8, 58, h - 18);
  const tx = x + 76, tw = w - 76 - 10; textS(c, (L.up ? D.lv[L.lv].n : d.n) + (L.fire ? ': ON FIRE' : L.up ? ': GOING UP' : ''), tx, y + 6, L.fire ? '#ff6b6b' : '#ffd35a'); let ly = y + 19;
  if (L.up) {
    bar(c, tx, ly, tw - 8, 5, L.b, '#ffd35a', '#b8860b'); ly += 11; const idle = min(4, hIdle()), at = S.queue.indexOf(key);
    drawText(c, 'builders: you' + (idle ? ' and ' + idle + ' more' : ''), tx, ly, '#b9bdd0'); ly += 10;
    drawText(c, at > 0 ? 'waiting its turn: ' + at + ' ahead of it' : idle < 4 ? 'idle hands build with you: it goes faster' : 'four pairs of hands: as fast as it goes', tx, ly, '#8b8fa3');
  } else {
    const bare = L.k === 'barracks' || L.k === 'forge' || L.k === 'kennel';   // (these have too much of their own to say)
    if (!bare) wrapText(D.d, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, '#b9bdd0'); ly += 9; }); ly += 3;
    if (L.k === 'barracks') hCardBarracks(c, tx, ly - 2, tw, key, L);
    else if (L.k === 'kennel') hCardKennel(c, tx, ly - 2, tw, key, L);
    else if (d.range) drawText(c, 'shoots ' + round(d.range / T) + ' paces each way', tx, ly, '#fff');
    else if (D.res) {
      const n = hWorkers(key), want = hWant(L), s1 = 'workers ' + n + ' of ' + d.slots, bx = tx + textW(s1) + 6;
      drawText(c, s1, tx, ly + 2, n ? '#fff' : '#ff9a8a');
      button(c, bx, ly - 1, 13, 12, '-', () => { L.w = max(0, want - 1); hAssign(); hDirty(); sfx('ui'); }, { off: want <= 0 });
      button(c, bx + 15, ly - 1, 13, 12, '+', () => { L.w = min(d.slots, want + 1); hAssign(); hDirty(); sfx('ui'); }, { off: want >= d.slots });
      drawText(c, '~' + round(d.rate * n) + ' ' + D.res + ' a day', bx + 34, ly + 2, HRES_COL[D.res]);
      if (L.k === 'forge') hCardArms(c, tx, ly + 16, tw, L);
    } else if (d.beds) drawText(c, 'beds for ' + d.beds, tx, ly, '#fff'); else if (d.cap) drawText(c, 'the town can keep ' + d.cap + ' more of each', tx, ly, '#fff');
  }
  const by = y + h - 19;
  if (L.fire) {   // alight: nothing else matters until it is out
    const idle = hIdle(), lab = L.bucket ? 'BUCKETS ON THE WAY' : 'BUCKET LINE', bw = textW(lab) + 14;
    button(c, tx, by, bw, 14, lab, () => { L.bucket = 1; sfx('ui'); hSay('Hands to the ' + d.n.toLowerCase() + ', with buckets.'); }, { off: !!L.bucket || idle < 1 });
    drawText(c, idle < 1 && !L.bucket ? 'nobody is free to carry water' : hRaidOn() && !L.bucket ? 'or go yourself, and beat it out' : 'it will be out soon', tx + bw + 6, by + 3, '#ff9a8a'); return;
  }
  if (N) {
    const why = hUpgradeWhy(key), lab = (L.k === 'barracks' ? 'TO ' : 'RAISE: ') + N.n, bw = min(tw - 130, textW(lab) + 14);
    button(c, tx, by, bw, 14, lab, () => hUpgrade(key), { off: !!why }); hCostRow(c, N.c, tx + bw + 6, by + 3, false);
    if (inR(tx, by, bw, 14)) TOWN.tip = [[N.n, '#ffd35a'], [why || 'takes ' + N.t + 's alone, less with idle hands', why ? '#ff9a8a' : '#8b8fa3']];
  }
  const ask = TOWN.razeAsk === key;
  button(c, x + w - 66, by, 58, 14, ask ? 'SURE?' : L.up && !L.lv ? 'CANCEL' : 'TAKE DOWN', () => { if (ask) { hRaze(key); TOWN.razeAsk = null; TOWN.sel = null; } else { TOWN.razeAsk = key; sfx('ui'); } }, { col: ask ? '#ff9a8a' : '#b9bdd0' });
}
function hCardFire(c, x, y, w, h) {
  const S = HS, s = hHearthSpr(), N = HFIRE[S.fire + 1], tx = x + 76, tw = w - 76 - 10, by = y + h - 19;
  c.fillStyle = '#231f31'; c.fillRect(x + 6, y + 6, 62, h - 12); hThumb(c, s, x + 8, y + 8, 58, h - 22);
  if (S.fire) { const q = s.fire[0], kx = min(1, 58 / s.w); if (q) hFlame(c, x + 8 + 29 + round((q[0] - s.ax) * kx), y + h - 14 - round((s.h - q[1]) * kx), q[2], hFlameK()); }
  textS(c, 'THE HEARTH: ' + HFIRE[S.fire].n, tx, y + 6, '#ffd35a'); let ly = y + 19;
  const txt = !S.fire ? 'A ring of cold stones. Wood would wake it, and a fire can be seen from the road.' : S.low ? 'It burns low. There is no wood in the store to feed it, and nobody comes to a dying light.' : 'Its light holds ' + hReach() + (hReach() === 1 ? ' lot' : ' lots') + ' on each side of the road. It feeds itself from the store: about ' + round((1 + .5 * S.fire) * hFeedCost()) + ' wood a day.';
  wrapText(txt, tw).slice(0, S.fire >= 2 ? 3 : 4).forEach(l => { drawText(c, l, tx, ly, '#b9bdd0'); ly += 9; });
  if (S.fire >= 2) {   // a companion, out of the fire itself
    const why = hKinWhy(), lab = 'KINDLE AN EMBERKIN', bw = textW(lab) + 14, ky = by - 18; button(c, tx, ky, bw, 14, lab, hKindle, { off: !!why }); hCostRow(c, HKIN_COST, tx + bw + 6, ky + 3, false); drawText(c, S.kin.length + ' of ' + hKinCap(), tx + bw + 42, ky + 3, '#ffb04a');
    if (inR(tx, ky, bw, 14)) TOWN.tip = [['EMBERKIN', '#ffb04a'], ['a little of your fire on two legs: it goes where you go and fights what you fight', '#b9bdd0'], ...(why ? [[why, '#ff9a8a']] : [])];
  }
  if (N) {
    const first = !S.fire, can = first ? S.stock.wood + S.pack.wood >= N.c[0] : !hFireWhy(), lab = first ? 'STRIKE THE SPARK' : 'RAISE: ' + N.n, bw = textW(lab) + 14;
    button(c, tx, by, bw, 14, lab, hRaiseFire, { off: !can }); hCostRow(c, N.c, tx + bw + 6, by + 3, false, first);
    if (inR(tx, by, bw, 14)) TOWN.tip = [[N.n, '#ffd35a'], [first ? 'the wood in your pack counts' : 'the light takes in one more lot each way', '#b9bdd0'], ...(can ? [] : [[first ? 'not enough wood' : hFireWhy(), '#ff9a8a']])];
  } else drawText(c, 'It will never go out now.', tx, by + 3, '#ffd35a');
  if (S.fire) { const why = hSalveWhy(), bx = x + w - 84; button(c, bx, by, 76, 14, 'MAKE A SALVE', hMakeSalve, { off: !!why }); if (inR(bx, by, 76, 14)) TOWN.tip = [['SALVE', '#7ddc6f'], [HGEAR_SALVE.food + ' food and ' + HGEAR_SALVE.c[0] + ' wood, boiled down over the fire', '#e9dcc0'], [why || 'you carry ' + S.gear.salve + ' of ' + HSALVE_MAX, why ? '#ff9a8a' : '#8b8fa3']]; }
}
// what a forge can put in your own hands: the next blade, the next coat, a shield, a pot of fire
function hArmsList() {
  const g = HS.gear, fl = hForgeLv(), out = [], W = HGEAR_W[g.w + 1], A = HGEAR_A[g.a + 1];
  if (W) out.push({ n: W.n, c: W.c, why: fl < W.forge ? 'needs a better forge' : hLack(W.c) ? 'not enough ' + hLack(W.c) : '', d: 'your blows land harder', go: () => { g.w++; } });
  if (A) out.push({ n: A.n, c: A.c, why: fl < A.forge ? 'needs a better forge' : hLack(A.c) ? 'not enough ' + hLack(A.c) : '', d: 'less of every blow gets through', go: () => { g.a++; } });
  if (!g.sh) out.push({ n: HGEAR_S.n, c: HGEAR_S.c, why: hLack(HGEAR_S.c) ? 'not enough ' + hLack(HGEAR_S.c) : '', d: 'your guard holds longer, and stops arrows', go: () => { g.sh = 1; } });
  out.push({ n: HGEAR_POT.n, c: HGEAR_POT.c, why: fl < HGEAR_POT.forge ? 'needs a better forge' : g.pots >= HPOT_MAX ? 'you carry all you can' : hLack(HGEAR_POT.c) ? 'not enough ' + hLack(HGEAR_POT.c) : '', d: 'thrown where you look: it burns whoever stands there. you carry ' + g.pots + ' of ' + HPOT_MAX, go: () => { g.pots++; } });
  return out;
}
function hCardArms(c, tx, ly, tw, L) {
  const list = hArmsList(); let bx = tx; const bw = min(64, floor((tw - 2) / list.length) - 2);
  for (const o of list) {
    button(c, bx, ly, bw, 14, touchFitLabel(o.n, bw - 6), () => { if (o.why) { sfx('deny'); return; } hPay(o.c); o.go(); HWD.gkey = ''; sfx('craft', 0); hSay('From the forge: ' + o.n.toLowerCase() + '.', '#ffd35a'); G.dirty = true; }, { off: !!o.why }); hCostRow(c, o.c, bx + 1, ly + 17, false);
    if (inR(bx, ly, bw, 14)) TOWN.tip = [[o.n, '#ffd35a'], [o.d, '#e9dcc0'], ...(o.why ? [[o.why, '#ff9a8a']] : [])]; bx += bw + 2;
  }
}
// a label cut to fit its button
function touchFitLabel(s, w) { while (s.length > 3 && textW(s) > w) s = s.slice(0, -1); return s; }
const HSALVE_MAX = 5, HPOT_MAX = 4;
function hSalveWhy() { const S = HS; return S.gear.salve >= HSALVE_MAX ? 'you carry all you can' : S.stock.food < HGEAR_SALVE.food ? 'not enough food' : hLack(HGEAR_SALVE.c) ? 'not enough ' + hLack(HGEAR_SALVE.c) : ''; }
function hMakeSalve() { const S = HS; if (hSalveWhy()) { sfx('deny'); return; } hPay(HGEAR_SALVE.c); S.stock.food -= HGEAR_SALVE.food; S.gear.salve++; sfx('craft', 0); hSay('A salve, boiled down over the fire. You carry ' + S.gear.salve + '.', '#7ddc6f'); G.dirty = true; }

// ---------------- the people of the town (L) ----------------
function drawHearthPanel(c) {
  const S = HS; if (!S) { closeUI(); return; } const uw = VS.uw, uh = VS.uh, w = min(uw - 16, 336), h = min(uh - 28, 226), x = round((uw - w) / 2), y = round((uh - h) / 2);
  const tab = HARMY.tab | 0; panel(c, x, y, w, h, ['THE PEOPLE OF HEARTHHOLD', 'UNDER ARMS', 'THE BEASTS', 'THE FALLEN'][tab]); button(c, x + w - 14, y + 1, 12, 10, 'x', () => { closeUI(); sfx('ui'); });
  ['PEOPLE', 'SOLDIERS', 'BEASTS', 'FALLEN'].forEach((t, i) => button(c, x + 6 + i * 58, y + h - 16, 55, 13, t, () => { HARMY.tab = i; UI.scroll = 0; sfx('ui'); }, { on: tab === i }));
  if (tab) { const s = tab === 1 ? S.army.length + ' of ' + hArmyCap() : tab === 2 ? S.beasts.length + ' of ' + hPens() + ' pens' : S.fallen.length + ' names'; drawText(c, s, x + w - 22 - textW(s), y + 3, '#b9bdd0'); (tab === 1 ? hArmyRoll : tab === 2 ? hBeastRoll : hFallenRoll)(c, x, y + 18, w, h - 38); return; }
  { const s = S.folk.length + ' here' + (S.army.length ? ', ' + S.army.length + ' under arms' : '') + ', beds for ' + hBeds(); drawText(c, s, x + w - 22 - textW(s), y + 3, '#b9bdd0'); }
  const rows = max(1, floor((h - 58) / 11)), top = clamp(UI.scroll | 0, 0, max(0, S.folk.length - rows)); UI.scroll = top;
  if (!S.folk.length) wrapText('Nobody yet. Light the fire, raise a roof, keep a little food by: someone on the road will see it.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 22 + i * 10, '#b9bdd0'));
  S.folk.slice(top, top + rows).forEach((f, i) => { const d = hFolkDoing(f), yy = y + 18 + i * 11; if (i & 1) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x + 4, yy - 2, w - 8, 11); } drawText(c, f.n, x + 9, yy, '#ffd35a'); drawText(c, d[0], x + 70, yy, f.job ? '#fff' : '#8b8fa3'); drawText(c, d[1], x + 150, yy, '#b9bdd0'); });
  if (S.folk.length > rows) drawText(c, (top + 1) + ' to ' + min(S.folk.length, top + rows) + ' of ' + S.folk.length + '  (wheel)', x + 9, y + h - 38, '#6a6485');
  let fx = x + 9; for (const r of ['wood', 'stone', 'food', 'iron']) { const d = round(hRate(r)), s = (d > 0 ? '+' : '') + d + ' a day'; c.drawImage(HICON[r], fx, y + h - 28); drawText(c, s, fx + 10, y + h - 28, d < 0 ? '#ff9a8a' : HRES_COL[r]); fx += 20 + textW(s); }
}
