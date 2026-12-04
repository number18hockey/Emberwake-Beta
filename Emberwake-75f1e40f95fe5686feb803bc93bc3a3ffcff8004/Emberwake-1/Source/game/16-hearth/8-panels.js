// ============================================================
//  THE HEARTH: what is written over the town.
//    drawTownHud      over the plan: the top bar (fire, stock, people, the day, how fast it runs), what to do next,
//                     the news, and the card of whatever lot is chosen (build, raise, staff, take down)
//    hearthHud        over the street: the same stock and the same next step, small, and the way home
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
  let cx = center ? round(x - w / 2) : x; for (const [r, n] of parts) { c.drawImage(HICON[r], cx, y); drawText(c, String(n), cx + 10, y, HS.stock[r] + (pack ? hCarried(r) : 0) >= n ? '#fff' : '#ff9a8a'); cx += 10 + textW(String(n)) + 5; }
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
function hFeedDraw(c, x, y, w) { TOWN.feed.forEach((f, i) => { c.globalAlpha = clamp((420 - f.t) / 60, 0, 1) * (1 - i * .12); wrapText(f.text, w).slice(0, 3).forEach(l => { textS(c, l, x, y, f.col); y += 9; }); y += 2; }); c.globalAlpha = 1; }

// the telling of a raid, once it is over: it stays a while, or until it is closed
function hReportDraw(c, y, box) {
  const Rp = TOWN.report; if (!Rp || Rp.t < 0 || UI.open) return; const uw = VS.uw, w = min(uw - 12, 224), x = round((uw - w) / 2), rows = [];
  for (const [t, col] of Rp.lines) for (const l of wrapText(t, w - 16)) rows.push([l, col]);
  const h = 19 + rows.length * 9 + 3; c.globalAlpha = clamp(min(Rp.t / 20, (1300 - Rp.t) / 60), 0, 1);
  hBox(c, x, y, w, h, Rp.col); textS(c, Rp.title, x + 8, y + 5, Rp.col); rows.forEach((r, i) => drawText(c, r[0], x + 8, y + 18 + i * 9, r[1])); c.globalAlpha = 1;
  if (box) box(x, y, w, h); button(c, x + w - 15, y + 3, 12, 11, 'x', () => { TOWN.report = null; sfx('ui'); });
}

// ---------------- over the street ----------------
function hearthHud(c) {
  const S = HS; if (!S || DIM || G.cine) return; const uw = VS.uw, uh = VS.uh, p = G.p; TOWN.tip = null; if (UI.open) return;
  if (!G.boss && !G.duel) {
    const wd = hStockRow(c, 0, 0, true), mid = uw - 230 >= wd + 12, x = mid ? round(118 + (uw - 230 - wd) / 2) : 4, y = mid ? 5 : 47;
    c.fillStyle = 'rgba(18,13,31,.6)'; c.fillRect(x - 5, y - 3, wd + 10, 13); hStockRow(c, x, y, false);
  }
  const gw = min(170, uw - 220), gx = uw - gw - 4, gy = 8 + (G.miniH || 0), gh = gw > 90 ? hGoalCard(c, gx, gy, gw) : 0;
  hFeedDraw(c, gx + 2, gy + gh + 5, gw - 4);
  if (!G.boss && !G.duel) hRaidHud(c, uw - 230 >= hStockRow(c, 0, 0, true) + 12 ? 21 : 63);
  // (on a phone the pills stand down the left edge and thumbs lie over both lower corners: the squads, TOWN and ORDERS move in beside the pills)
  // (a narrow window keeps its stock at the left, so the squads stand under it; and where a phone's pills are in the way, beside them, with ORDERS and TOWN where no thumb lies)
  const mob = mobileDevice, sy = uw - 230 >= hStockRow(c, 0, 0, true) + 12 ? 52 : 80, sx = mob && S.army.length && !touchClear(4, sy, hStripW(), 66) ? touchBarRight() + 4 : mob && !touchClear(4, sy, 104, 22) ? touchBarRight() + 4 : 4;
  const ah = hArmyHud(c, sx, sy), my = ah ? sy + ah + 2 : sy, ord = mob && S.army.some(a => a.f && hFit(a)), mx = sx + (ord ? 60 : 0);
  if (ord && !HARMY.wheel) button(c, sx, my, 56, 20, 'ORDERS', () => hWheelOpen(true));
  if (hAtHome(p.x + 3)) { if (mob) button(c, mx, my, 44, 20, 'TOWN', () => hearthView('over')); else button(c, uw - 70, uh - 18, 66, 13, 'TOWN [TAB]', () => hearthView('over')); }
  else { const d = hMid() - (p.x + 3), s = (d < 0 ? '< ' : '') + 'HEARTH ' + round(abs(d) / T) + (d > 0 ? ' >' : ''); if (mob) textS(c, s, mx + 2, my + 6, '#ff8a3d'); else textS(c, s, uw - 5 - textW(s), uh - 14, '#ff8a3d'); }
  if (TOWN.scav) { const s = hSite(TOWN.scav.k); if (s) { const kk = VS.s / VS.ui, ux = round((p.x + 3 - G.rcx) * kk), uy = round((p.y - 9 - G.rcy) * kk), n = hSiteLeft(s); bar(c, ux - 16, uy, 32, 3, TOWN.scav.t / 42, '#ffd35a', '#b8860b'); for (let i = 0; i < HSITE[s.kind].of; i++) { c.fillStyle = i < n ? '#fff1a8' : '#4a4460'; c.fillRect(ux - 16 + i * 5, uy + 6, 3, 2); } } }
  if (HARMY.wheel) hWheelDraw(c); if (!G.boss && !G.duel && !HARMY.wheel) hReportDraw(c, 40);
  if (TOWN.tip) drawTip(c, TOWN.tip);
}

// ---------------- over the plan ----------------
function drawTownHud(c) {
  const S = HS; if (!S) return; const uw = VS.uw, uh = VS.uh, open = !!UI.open, k = (TOWN.z || 2) / VS.ui; TOWN.tip = null; let over = false;
  const box = (x, y, w, h) => { if (inR(x, y, w, h)) over = true; if (!open) hit(x, y, w, h, () => { }); };
  if (!open) hit(0, 0, uw, uh, hPlanClick);
  // what the yards have just brought in, rising off the store
  for (const q of TOWN.pops) { c.globalAlpha = clamp((70 - q.t) / 20, 0, 1); textC(c, q.text, (q.x - TOWN.vl) * k, ((q.y || HPLAN.n - 44) - q.t * .3 - TOWN.vt) * k, q.col, 1, textO); } c.globalAlpha = 1;
  // the top bar
  const wd = hStockRow(c, 0, 0, true), nm = HFIRE[S.fire].n, lw = 14 + textW(nm) + (S.fire ? 40 : 4), rw = 52 + 4 + 45 + 6 + textW('DAY 000  AFTERNOON') + 6, two = lw + wd + rw + 20 > uw, three = two && lw + 52 + 4 + 45 + 14 > uw, bh = three ? 45 : two ? 31 : 17, ry = three ? 30 : 2, gap = wd + 12 > uw ? 3 : 7;   // (a narrow window: the bar takes two rows, or three)
  c.fillStyle = 'rgba(18,13,31,.88)'; c.fillRect(0, 0, uw, bh); c.fillStyle = '#4a4460'; c.fillRect(0, bh, uw, 1); box(0, 0, uw, bh + 1);
  let x = 6; c.fillStyle = S.fire ? '#ff7a2a' : '#4a4460'; c.fillRect(x + 1, 7, 5, 5); c.fillRect(x + 2, 5, 3, 2); c.fillStyle = S.fire ? '#ffd35a' : '#6a6485'; c.fillRect(x + 2, 8, 3, 3); c.fillRect(x + 3, 6, 1, 2);
  textS(c, nm, x + 10, 5, !S.fire ? '#8b8fa3' : S.low ? '#ff9a8a' : '#ffd35a'); x += 14 + textW(nm);
  if (S.fire) { bar(c, x, 7, 30, 4, S.fuel, S.low ? '#ff9a8a' : '#ff8a3d', '#b85a1e'); if (inR(x - 2, 2, 34, 13)) TOWN.tip = [['THE FIRE', '#ff8a3d'], [S.low ? 'burning low: no wood in the store' : 'fed from the store by itself', S.low ? '#ff9a8a' : '#b9bdd0']]; x += 40; }
  if (two) hStockRow(c, gap < 7 ? 3 : 6, 20, false, gap); else hStockRow(c, x + 4, 5, false);
  let rx = uw - 5; rx -= 52; button(c, rx, ry, 52, 13, 'STREET', () => hearthView('walk')); rx -= 4;
  for (let s = 3; s >= 1; s--) { rx -= 15; button(c, rx, ry, 14, 13, s + 'x', () => { TOWN.speed = s; sfx('ui'); }, { on: TOWN.speed === s }); }
  { const s = 'DAY ' + hTownDay() + '  ' + hHourWord(); rx -= 6 + textW(s); if (rx > (three ? 4 : two ? lw : lw + wd + 12)) textS(c, s, rx, ry + 3, G.dn < .3 ? '#8fb4d8' : '#b9bdd0'); }
  // what to do next, and the news
  const gw = min(176, uw - 12), gh = hGoalCard(c, 4, bh + 5, gw); if (gh) box(4, bh + 5, gw, gh);
  hFeedDraw(c, 6, bh + 9 + gh, gw);
  hRaidHud(c, bh + 5); if (uw > 380) { hRoadStrip(c, uw - 146, bh + 12, 138); box(uw - 150, bh + 5, 146, 15); }
  if (!open) { const ah = hArmyStrip(c, 4, uh - 26 - 13 * [0, 1, 2].filter(i => S.army.some(a => a.sq === i)).length - (TOWN.sel || HARMY.psel >= 0 ? 102 : 0), true); if (ah) box(4, uh - 26 - ah - (TOWN.sel || HARMY.psel >= 0 ? 102 : 0), hStripW(), ah); }
  if (HARMY.place >= 0 && !open) textC(c, 'click the road where squad ' + HSQ[HARMY.place].n + ' is to hold', uw / 2, bh + 8, '#ffd35a', 1, textO);
  if (!TOWN.sel && HARMY.psel < 0 && !open) textS(c, mobileDevice ? (uw > 420 ? 'tap a plot or the hearth   slide: look around   STREET: walk it' : 'tap a plot   slide: look around') : uw > 420 ? 'click a plot or the hearth   drag: look around   wheel: closer   TAB: walk the street' : 'click a plot   TAB: the street', 6, uh - 12, '#6a6485');
  // (no wheel under a finger: closer and further are two buttons)
  if (mobileDevice && !open && !TOWN.sel && HARMY.psel < 0) { button(c, uw - 28, uh - 26, 24, 20, '+', () => { hPlanWheel(-1); sfx('ui'); }); button(c, uw - 56, uh - 26, 24, 20, '-', () => { hPlanWheel(1); sfx('ui'); }); }
  if (!open) { hCard(c, box); hReportDraw(c, bh + 24, box); }
  // under the mouse: a person, or a lot not yet chosen
  if (!TOWN.tip && !over && !open) {
    const f = TOWN.hoverFolk, hk = TOWN.hoverKey;
    if (f) { const d = hFolkDoing(f); TOWN.tip = [[f.n, '#ffd35a'], [d[0], '#fff'], [d[1], '#b9bdd0']]; }
    else if (hk === 'gw' || hk === 'ge') { if (hk !== TOWN.sel) { const g = hGateOf(hk === 'gw' ? -1 : 1); TOWN.tip = [['THE ' + (hk === 'gw' ? 'WEST' : 'EAST') + ' ROAD', '#ffd35a'], [g.lv ? HGATE[g.lv].n.toLowerCase() + (g.hp <= 0 ? ', broken through' : '') : 'open: click to close it with a gate', '#b9bdd0']]; } }
    else if (hk && hk !== TOWN.sel) { const L = S.lots[hk], i = hKeyI(hk); TOWN.tip = hk === '0p' ? [['THE HEARTH', '#ff8a3d'], [HFIRE[S.fire].n.toLowerCase(), '#b9bdd0']] : abs(i) > hReach() ? [['BEYOND THE LIGHT', '#8b8fa3']] : L ? [[(L.lv ? hDef(L) : HB[L.k].lv[0]).n, '#ffd35a'], ...(L.up ? [['going up: ' + round(L.b * 100) + '%', '#b9bdd0']] : HB[L.k].res ? [[hWorkers(hk) + ' at work', '#b9bdd0']] : [])] : [[hKeyRow(hk) === 's' ? 'OPEN GROUND' : S.ruins[hk] ? 'OLD WALLS' : 'EMPTY PLOT', '#fff1a8'], ['click to build', '#8b8fa3']]; }
  }
  TOWN.overUi = over; if (TOWN.tip && !open) drawTip(c, TOWN.tip);
}
// the card of the chosen lot
function hCard(c, box) {
  const S = HS, key = TOWN.sel, sq = !key && HARMY.psel >= 0; if (!key && !sq) return; const uw = VS.uw, uh = VS.uh, w = min(uw - 12, 344), h = 98, x = round((uw - w) / 2), y = uh - h - 6;
  hBox(c, x, y, w, h, sq ? HSQ[HARMY.psel].col : '#ff8a3d'); box(x, y, w, h);
  if (sq) { hCardSquad(c, x, y, w, h); button(c, x + w - 15, y + 3, 12, 11, 'x', () => { HARMY.psel = -1; HARMY.place = -1; sfx('ui'); }); return; }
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
  if (pages > 1) { button(c, x + w - 62, y + 3, 14, 11, '<', () => { TOWN.bpage = (pg + pages - 1) % pages; sfx('ui'); }); drawText(c, (pg + 1) + '/' + pages, x + w - 45, y + 5, '#b9bdd0'); button(c, x + w - 31, y + 3, 14, 11, '>', () => { TOWN.bpage = (pg + 1) % pages; sfx('ui'); }); }
  const cw = min(84, floor((w - 12) / max(4, shown.length))), x0 = x + round((w - cw * shown.length) / 2);
  shown.forEach((kind, j) => {
    const D = HB[kind], d0 = D.lv[0], why = hWhyNot(key, kind), bx = x0 + j * cw, by = y + 19, bw = cw - 3, bh = h - 24, hv = inR(bx, by, bw, bh);
    c.fillStyle = why ? '#2b2740' : hv ? '#ffd35a' : '#4a4460'; c.fillRect(bx, by, bw, bh); c.fillStyle = hv && !why ? '#3a3350' : '#231f31'; c.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    if (why) c.globalAlpha = .45; hThumb(c, hearthSprite(kind, 1, 3), bx + 3, by + 3, bw - 6, 36); c.globalAlpha = 1;
    textC(c, D.n, bx + bw / 2, by + 44, why ? '#6a6485' : '#fff', 1, drawText); hCostRow(c, d0.c, round(bx + bw / 2), by + 56, true);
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
    if (L.k !== 'barracks') wrapText(D.d, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, '#b9bdd0'); ly += 9; }); ly += 3;
    if (L.k === 'barracks') hCardBarracks(c, tx, ly - 2, tw, key, L);
    else if (d.range) drawText(c, 'shoots ' + round(d.range / T) + ' paces each way', tx, ly, '#fff');
    else if (D.res) {
      const n = hWorkers(key), want = hWant(L), s1 = 'workers ' + n + ' of ' + d.slots, bx = tx + textW(s1) + 6;
      drawText(c, s1, tx, ly + 2, n ? '#fff' : '#ff9a8a');
      button(c, bx, ly - 1, 13, 12, '-', () => { L.w = max(0, want - 1); hAssign(); hDirty(); sfx('ui'); }, { off: want <= 0 });
      button(c, bx + 15, ly - 1, 13, 12, '+', () => { L.w = min(d.slots, want + 1); hAssign(); hDirty(); sfx('ui'); }, { off: want >= d.slots });
      drawText(c, '~' + round(d.rate * n) + ' ' + D.res + ' a day', bx + 34, ly + 2, HRES_COL[D.res]);
    } else if (d.beds) drawText(c, 'beds for ' + d.beds, tx, ly, '#fff'); else if (d.cap) drawText(c, 'the town can keep ' + d.cap + ' more of each', tx, ly, '#fff');
  }
  const by = y + h - 19;
  if (L.fire) {   // alight: nothing else matters until it is out
    const idle = hIdle(), lab = L.bucket ? 'BUCKETS ON THE WAY' : 'BUCKET LINE', bw = textW(lab) + 14;
    button(c, tx, by, bw, 14, lab, () => { L.bucket = 1; sfx('ui'); hSay('Hands to the ' + d.n.toLowerCase() + ', with buckets.'); }, { off: !!L.bucket || idle < 1 });
    drawText(c, idle < 1 && !L.bucket ? 'nobody is free to carry water' : hRaidOn() && !L.bucket ? 'or go yourself: F beats it out' : 'it will be out soon', tx + bw + 6, by + 3, '#ff9a8a'); return;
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
    const first = !S.fire, can = first ? S.stock.wood + hCarried('wood') >= N.c[0] : !hFireWhy(), lab = first ? 'STRIKE THE SPARK' : 'RAISE: ' + N.n, bw = textW(lab) + 14;
    button(c, tx, by, bw, 14, lab, hRaiseFire, { off: !can }); hCostRow(c, N.c, tx + bw + 6, by + 3, false, first);
    if (inR(tx, by, bw, 14)) TOWN.tip = [[N.n, '#ffd35a'], [first ? 'the wood in your pack counts' : 'the light takes in one more lot each way', '#b9bdd0'], ...(can ? [] : [[first ? 'not enough wood' : hFireWhy(), '#ff9a8a']])];
  } else drawText(c, 'It will never go out now.', tx, by + 3, '#ffd35a');
  if (S.fire && HCOST.some(r => hCarried(r) > 0)) button(c, x + w - 78, by, 70, 14, 'STOW PACK', () => hearthStow(false));
}

// ---------------- the people of the town (L) ----------------
function drawHearthPanel(c) {
  const S = HS; if (!S) { closeUI(); return; } const uw = VS.uw, uh = VS.uh, w = min(uw - 16, 336), h = min(uh - 28, 226), x = round((uw - w) / 2), y = round((uh - h) / 2);
  const tab = HARMY.tab | 0; panel(c, x, y, w, h, ['THE PEOPLE OF HEARTHHOLD', 'UNDER ARMS', 'THE FALLEN'][tab]); button(c, x + w - 14, y + 1, 12, 10, 'x', () => { closeUI(); sfx('ui'); });
  ['PEOPLE', 'SOLDIERS', 'FALLEN'].forEach((t, i) => button(c, x + 6 + i * 58, y + h - 16, 55, 13, t, () => { HARMY.tab = i; UI.scroll = 0; sfx('ui'); }, { on: tab === i }));
  if (tab) { const s = tab === 1 ? S.army.length + ' of ' + hArmyCap() : S.fallen.length + ' names'; drawText(c, s, x + w - 22 - textW(s), y + 3, '#b9bdd0'); (tab === 1 ? hArmyRoll : hFallenRoll)(c, x, y + 18, w, h - 38); return; }
  { const s = S.folk.length + ' here' + (S.army.length ? ', ' + S.army.length + ' under arms' : '') + ', beds for ' + hBeds(); drawText(c, s, x + w - 22 - textW(s), y + 3, '#b9bdd0'); }
  const rows = max(1, floor((h - 58) / 11)), top = clamp(UI.scroll | 0, 0, max(0, S.folk.length - rows)); UI.scroll = top;
  if (!S.folk.length) wrapText('Nobody yet. Light the fire, raise a roof, keep a little food by: someone on the road will see it.', w - 20).forEach((l, i) => drawText(c, l, x + 10, y + 22 + i * 10, '#b9bdd0'));
  S.folk.slice(top, top + rows).forEach((f, i) => { const d = hFolkDoing(f), yy = y + 18 + i * 11; if (i & 1) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x + 4, yy - 2, w - 8, 11); } drawText(c, f.n, x + 9, yy, '#ffd35a'); drawText(c, d[0], x + 70, yy, f.job ? '#fff' : '#8b8fa3'); drawText(c, d[1], x + 150, yy, '#b9bdd0'); });
  if (S.folk.length > rows) drawText(c, (top + 1) + ' to ' + min(S.folk.length, top + rows) + ' of ' + S.folk.length + '  (wheel)', x + 9, y + h - 38, '#6a6485');
  let fx = x + 9; for (const r of ['wood', 'stone', 'food', 'iron']) { const d = round(hRate(r)), s = (d > 0 ? '+' : '') + d + ' a day'; c.drawImage(HICON[r], fx, y + h - 28); drawText(c, s, fx + 10, y + h - 28, d < 0 ? '#ff9a8a' : HRES_COL[r]); fx += 20 + textW(s); }
}
