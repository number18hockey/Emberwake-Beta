// ============================================================
//  THE HEARTH: what is written over the world (the look of it all is 20-ui.js).
//    drawTownHud      the top bar (the fire and its level, the stores by kind, people, renown, the day, how fast it
//                     runs), the task at hand, the news, the map of what lies around, your own wounds and pack, the
//                     squads, word of things done, the dock along the foot (35-ledger.js) and the card of whatever lot is
//                     chosen, over the dock
//    hCard...         the cards: build, raise, staff, set to work, take down; the hearth; the forge's arms and tools
//  The ledger (B T K F U J), the dock, laying a building out and the chronicle are in 35-ledger.js.
// ============================================================
// (the older names, kept for the files that still draw with them: they draw in the new look now)
function hBox(c, x, y, w, h, col) { hPlate(c, x, y, w, h, 'card', col && col !== '#4a4460' ? col : null); }
function hPanel(c, x, y, w, h, title) { hPlate(c, x, y, w, h, 'panel'); if (title) hPlaque(c, x + w / 2, max(1, y - 4), title); }
function hBarD(c, x, y, w, h, f, col, dark) { hBar(c, x, y, w, h, f, col, { dark }); }
const hHourWord = () => { const c = ((G.clock % 1) + 1) % 1; return c < .06 ? 'DAWN' : c < .2 ? 'MORNING' : c < .4 ? 'MIDDAY' : c < .54 ? 'AFTERNOON' : c < .66 ? 'DUSK' : c < .94 ? 'NIGHT' : 'DAWN'; };
const HROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
// a price in pictures; what the town lacks is red (pack: what you carry counts too). have: what you have of each after it, in
// brackets (8.3: '40 (12)'). gap: how far apart they stand. Returns its width
function hCostRow(c, cost, x, y, center, pack, have, gap = 5) {
  const parts = []; let w = 0; HCOST.forEach((r, k) => { const n = (cost && cost[k]) | 0; if (n) { const h = hStockN(r) + (pack ? floor(HS.pack[r] + 1e-6) : 0), hs = have ? ' (' + h + ')' : ''; parts.push([r, n, h, hs]); w += 10 + textW(String(n)) + hHaveW(hs, h >= n) + gap; } }); w = max(0, w - gap);
  if (!parts.length) { const s = 'free'; drawText(c, s, center ? round(x - textW(s) / 2) : x, y, HUI.good); return textW(s); }
  let cx = center ? round(x - w / 2) : x; for (const [r, n, h, hs] of parts) {
    const ok = h >= n, short = ok && r === 'wood' && HS.fire && n > hWoodSpareNow(); c.drawImage(HICON[r], cx, y); drawText(c, String(n), cx + 10, y, !ok ? HUI.bad : short ? HUI.ember : HUI.text);
    if (hs) drawText(c, hs, cx + 10 + textW(String(n)) + 1, y, ok ? HUI.mute : HUI.bad);
    // (5.16: before a spend leaves the fire short for the night, the price says so)
    if (short && inR(cx - 1, y - 2, 12 + textW(String(n)), 12)) TOWN.tip = [['leaves ' + floor(HS.stock.wood - n) + ' wood: the fire needs ' + hFireNeed(hToMorning()) + ' by morning', HUI.ember, HICON.wood, 1], ['and the yards bring in nothing after dusk', HUI.dim]];
    cx += 10 + textW(String(n)) + hHaveW(hs, ok) + gap;
  }
  return w;
}
// (what ' (104)' after a number takes: as far on as it would stand in one line with it; and nothing where it goes unsaid,
// which it does in the plain style wherever there is enough: ok)
const hHaveW = (hs, ok) => hs && !textHushed(hs, ok ? HUI.mute : HUI.bad) ? textW(hs) + 1 : 0;
// (8.3: a price of finds out of the satchel (their gems) and goods (their pictures), have: with what you have of each in
// brackets; red where short. Returns its width; hPriceRowW, the width it would take)
function hPriceRow(c, cost, rg, x, y, have) {
  let cx = x; for (const p of hPriceParts(null, rg)) { hReagGem(c, cx, y, p.r, !p.ok); const s = String(p.n), hs = have ? ' (' + p.h + ')' : ''; drawText(c, s, cx + 8, y, p.ok ? HUI.text : HUI.bad); if (hs) drawText(c, hs, cx + 8 + textW(s) + 1, y, p.ok ? HUI.mute : HUI.bad); cx += 8 + textW(s) + hHaveW(hs, p.ok) + 5; }
  return cost && cost.some(n => n) ? cx - x + hCostRow(c, cost, cx, y, false, false, have) : max(0, cx - x - 5);
}
function hPriceRowW(cost, rg, have) { let w = 0; for (const p of hPriceParts(null, rg)) w += 8 + textW(String(p.n)) + hHaveW(have ? ' (' + p.h + ')' : '', p.ok) + 5; return cost && cost.some(n => n) ? w + hCostW(cost, have) : max(0, w - 5); }
// (8.3, 8.4: a price in words, what you have of each in brackets and red where short, laid out in lines of a width, broken
// at its commas: [[[words, colour], ...], ...]. hPriceDraw draws them)
function hPriceLines(cost, rg, w) {
  const out = [], P = hPriceParts(cost, rg); let line = [], all = '';
  P.forEach((p, i) => { const s = p.s + ' (' + p.h + ')' + (i < P.length - 1 ? ',' : '');
    if (line.length && textW(all + ' ' + s) > w) { out.push(line); line = []; all = ''; }
    line.push([(line.length ? ' ' : '') + s, p.ok ? HUI.text : HUI.bad]); all += (all ? ' ' : '') + s; });
  if (line.length) out.push(line); return out;
}
// (each piece as far on as it would stand in one line of words: drawText's own step, a letter's gap after the last)
function hPriceDraw(c, L, x, y, lh = 9) { L.forEach((line, i) => { let cx = x; for (const [s, col] of line) { drawText(c, s, cx, y + i * lh, col); cx += textW(s) + 1; } }); }
// (8.3: what something waits on, whole (wrapped at its words), and pressable: go opens the card of the building it names.
// tip: what a press does. Returns the height it took)
function hNeedLines(c, L, x, y, w, go, tag, tip) {
  const h = L.length * 9, hv = inR(x - 1, y - 1, w + 2, h + 1);
  L.forEach((l, i) => drawText(c, l, x, y + i * 9, hv ? '#ffb4a4' : HUI.bad));
  if (hv) { c.fillStyle = 'rgba(255,107,107,.5)'; c.fillRect(x, y + h - 1, min(w, textW(L[L.length - 1])), 1); if (tip) TOWN.tip = [[tip, HUI.dim]]; }
  hit(x - 1, y - 1, w + 2, h + 1, go, false, tag); return h;
}
// (8.3: the card of the building a 'needs' names, at the face with its RAISE ('fire': the hearth's); with none standing, BUILD,
// where it is put up)
function hNeedGo(kind) {
  let key = kind === 'fire' ? '0p' : null, lv = -1; if (!key) for (const k in HS.lots) { const L = HS.lots[k]; if (L.k === kind && L.lv > lv) { key = k; lv = L.lv; } }
  if (!key) { hLedger('build'); return; }
  if (!hPlaceHome()) { sfx('deny'); hSay('That is done at home: go back to the fire first.', HUI.dim); return; }
  hJobCard(key); HCARD.ftab = 0; HCARD.stab = 0;
}
// what a press on a 'needs' line opens, said in its tip
const hNeedTip = kind => kind === 'fire' ? "press: the hearth's card, where RAISE is" : hKindOn(kind) ? 'press: the ' + hNm(kind, hNmLv(kind)).toLowerCase() + "'s card, where RAISE is" : 'press: BUILD, where it is put up';
// (8.3: things that wait on the same building, said once for them all: 'IRON SWORD and MAIL need the bloomery raised to a
// BLACKSMITH'S FORGE (RAISE: ...)', a line for each thing waited on, pressable. items: { n: a name, s: its 'needs ...', kind:
// the building it names ('fire': the hearth) }. o.go, o.tip: a press does something else. Returns the height it took.
// short (o.short): without the price in brackets at its end, where a page has no room for all of it: 6-army.js hBookArmy)
function hNeedFoldLines(items, w, short) {
  const by = new Map(); for (const q of items) { if (!q.s || !q.s.startsWith('needs ')) continue; if (!by.has(q.s)) by.set(q.s, { names: [], kind: q.kind }); const N = by.get(q.s).names; if (!N.includes(q.n)) N.push(q.n); }   // (each name once: three squads' DRILL III is one DRILL III)
  return [...by].map(([s, q]) => ({ kind: q.kind, L: wrapText(hNameList(q.names) + (q.names.length > 1 ? ' need ' : ' needs ') + (short ? s.slice(6).replace(/ \([^()]*\)$/, '') : s.slice(6)), w) }));
}
const hNeedFoldH = (items, w, short) => hNeedFoldLines(items, w, short).reduce((a, q) => a + q.L.length * 9 + 3, 0);
function hNeedFold(c, items, x, y, w, o = {}) {
  let h = 0; for (const q of hNeedFoldLines(items, w, o.short)) h += hNeedLines(c, q.L, x, y + h, w, o.go || (() => hNeedGo(q.kind)), 'btn:need ' + q.kind, o.tip || hNeedTip(q.kind)) + 3;
  return h;
}
// a picture fitted into a box, standing on its floor
function hThumb(c, s, x, y, w, h) { const k = min(1, w / s.w, h / s.h), dw = max(1, round(s.w * k)), dh = max(1, round(s.h * k)); c.drawImage(s.cv, x + ((w - dw) >> 1), y + h - dh, dw, dh); }
// a key to press, drawn as a little cap. Returns its width
function hKeyCap(c, x, y, k) { const w = textW(k) + 6; c.fillStyle = HUI.ink; c.fillRect(x - 1, y - 1, w + 2, 11); c.fillStyle = HUI.ir[4]; c.fillRect(x, y, w, 9); c.fillStyle = HUI.ir[2]; c.fillRect(x, y + 7, w, 2); c.fillStyle = 'rgba(255,236,200,.16)'; c.fillRect(x, y, w, 1); drawText(c, k, x + 3, y, HUI.paper); return w; }

// ---------------- the top bar ----------------
// the fire's medallion: a bronze ring, and in it what burns (or the cold ash)
function hMedal(c, x, y, lit) {
  c.drawImage(hUiCache('medal|' + (lit ? 1 : 0), () => { const [cv, g] = mk(22, 22); for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) { const d = hypot(i - 10.5, j - 10.5); if (d > 10.7) continue; g.fillStyle = d > 9.7 ? HUI.ink : d > 8.5 ? (i + j < 20 ? HUI.br[5] : i + j < 24 ? HUI.br[3] : HUI.br[1]) : d > 7.7 ? HUI.br[0] : lit ? (d < 4.5 ? '#5a2814' : d < 6.5 ? '#3a1c12' : '#24140f') : '#17131d'; g.fillRect(i, j, 1, 1); } return cv; }), x, y);
  if (lit) { const k = .5 + .5 * sin(performance.now() / 260); c.fillStyle = 'rgba(255,150,60,' + (.08 + .1 * k).toFixed(3) + ')'; c.fillRect(x + 6, y + 6, 10, 10); }
  c.drawImage(lit ? HUI_IC.fire : HUI_IC.fireOut, x + 7, y + 6);
}
// the bar across the top: one beam of oak. Returns its height. Three ways it is laid out, by the room there is:
//   in one line (21 high)   the fire, every store, the day: while they all fit side by side
//   the crest (29 high)     the fire's name, its bar and its marks in one line with the day, and under them every store
//                           in one row, from the two medallions on: nothing is left out and no press-box is made smaller
//                           (and more rows where one is not enough, 13 each. Where the stores alone fit one row but not
//                           with the people, renown and silver after them, those three stand on the fire's own line,
//                           between its marks and the day: a town that keeps every kind of store had a bar of three
//                           lines on a phone held sideways, which has the least height of any screen)
//   stacked (34 and up)     on a narrow window, as it always was: the stores under the fire and the day, in as many
//                           rows as they need
function hTopBar(c, uw, box) {
  const S = HS, cap = hCap(), known = HRES.filter(hKnown), nm = HFIRE[S.fire].n, all = S.folk.length + S.army.length, beds = hBeds(), mob = mobileDevice;
  // what goes along it: a chip for each thing the town keeps (raw, made, rare: each kind on a tray of its own), the people, renown
  const items = [], folkS = (S.army.length ? S.folk.length + '+' + S.army.length : all) + '/' + beds, stockS = r => String(hStockN(r));   // (6.10: the townsfolk and those under arms apart, '7+3/10'. 6.4: the number every price counts with. Kept plain, 63-calm.js: a number and its picture, no words)
  const upS = '', foodW = 0;
  for (let g = 0; g < 3; g++) { const L = known.filter(r => HRES_INFO[r].g === g); L.forEach((r, i) => items.push({ r, g, w: HICON[r].width + 8 + max(textW(stockS(r)), r === 'food' ? foodW : 0) + (r === 'wood' && upS ? textW(upS) + 4 : 0), end: i === L.length - 1 })); }
  items.push({ folk: 1, g: 3, w: HICON.folk.width + 8 + textW(folkS) }); if (S.renown) items.push({ rn: 1, g: 3, w: HUI_IC.crown.width + 8 + textW(String(S.renown)) });
  if (hRealmOn()) items.push({ ag: 1, g: 3, w: HUI_IC.coin.width + 8 + textW(String(S.realm.ag)) });   // (silver: the realm's coin, once there is a realm)
  let cw = 0; for (const it of items) cw += it.w + 3 + (it.end ? 8 : 0);
  const clw = mob && UI.open ? max(45, uw - touchCloseLeft(0, 14)) : 0;   // (a phone's CLOSE, over the right end of it)
  const fw = 48 + max(textW(nm), 66), dayS = 'DAY ' + hTownDay(), hourS = hHourWord(), rw = 14 + 10 + textW(dayS) + 4 + textW(hourS) + clw, one = fw + cw + rw + 10 <= uw;   // (no speed buttons: the day runs at its own pace. 63-calm.js)
  // (the fire's own words start at fx, after its medallion and the town's seal. In the crest its bar and marks stand after its
  // name, to fe; the crest is taken where that and the day, without the hour's word if it must be, fit in one line)
  const fx = 46, fbx = fx + textW(nm) + 6, fe = fbx + (S.fire ? 39 : 0) + 29, crest = !one && fe + rw - 4 - textW(hourS) + 10 <= uw; let lim = one ? fw + cw : crest ? fe : fw;
  const hourOff = false;
  // where each goes
  // (on a phone with a panel open, a row that CLOSE would lie over ends short of it)
  const x0 = one ? fw + 4 : crest ? fx : 4, ry = r => (one ? 5 : crest ? 15 : 22) + r * 13;
  const x1 = uw - 4, xe = r => mob && UI.open ? min(x1, touchCloseLeft(ry(r) - 2, ry(r) + 12) - 4) : x1;
  const lay = L => { let x = x0, row = 0; for (const it of L) { if (!one && x + it.w > xe(row) && x > (row ? 4 : x0)) { row++; x = 4; } it.x = x; it.row = row; it.y = ry(row); x += it.w + 3 + (it.end ? 8 : 0); } return row; };
  let row = lay(items);
  // (the crest with more rows than one: the town's standing on the fire's own line, where the three fit between its marks
  // and the day, the hour's word giving way to them if it must, and where the stores then take a row less. Where that
  // saves no row they stay after the stores, as they were)
  if (crest && row > 0) { const st = items.filter(it => it.g === 3), sw = st.reduce((n, it) => n + it.w + 3, -3), sx = fe + 6;
    if (sx + sw + 8 <= uw - (rw - 4 - textW(hourS))) { if (lay(items.filter(it => it.g !== 3)) < row) { row = items.reduce((m, it) => it.g !== 3 ? max(m, it.row) : m, 0); let x = sx; for (const it of st) { it.x = x; it.row = 0; it.y = 1; x += it.w + 3; } lim = sx + sw; } else lay(items); } }
  const bh = TOWN.barH = one ? 21 : (crest ? 29 : 34) + row * 13;   // (barH: how far down it comes, for what stands under it)
  // (a beam of dark oak, its boards running the width of the screen, on a rule of bronze)
  c.drawImage(hUiCache('tbar|' + uw + '|' + bh + (crest ? 'c' : ''), () => { const [cv, g] = mk(uw, bh + 4); hWoodPaint(g, 0, 0, uw, bh - 2, 3); g.fillStyle = 'rgba(13,10,20,.1)'; g.fillRect(0, 0, uw, bh - 2);
    g.fillStyle = 'rgba(255,236,200,.07)'; g.fillRect(0, 0, uw, 1); g.fillStyle = HUI.br[4]; g.fillRect(0, bh - 2, uw, 1); g.fillStyle = HUI.br[1]; g.fillRect(0, bh - 1, uw, 1); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, bh, uw, 2); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, bh + 2, uw, 2);
    if (bh > 21 && !crest) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 20, uw - 8, 1); g.fillStyle = 'rgba(255,236,200,.05)'; g.fillRect(4, 21, uw - 8, 1); }
    return cv; }), 0, 0);
  box(0, 0, uw, bh);
  // the fire: its medallion, and beside it the seal of what the town is (45-tiers.js); then its name, how well it is fed,
  // and its level in eight marks (plain ones: the ember is the bar's, the fire's own)
  hMedal(c, 2, crest ? 3 : 0, S.fire > 0); hTierHud(c, 34, crest ? 14 : 10);
  textS(c, nm, fx, 3, !S.fire ? '#9d98b3' : S.low ? HUI.bad : HUI.paper);   // (cold: a grey of its own, since the quiet greys go unsaid. 63-calm.js)
  { const bx = crest ? fbx : fx, by = crest ? 6 : 13; if (S.fire) hBar(c, bx, by, 34, 3, S.fuel, S.low ? HUI.bad : HUI.ember, { shine: !S.low }); hPips(c, bx + (S.fire ? 39 : 0), by, 8, S.fire, HUI.paper, { s: 2, gap: 1 }); }
  if (inR(0, 0, 25, min(bh, 28) - 2) || inR(fx - 2, 0, (crest ? fe : fw) - fx + 2, crest ? 13 : 20)) TOWN.tip = [[hFireLad() + (nm !== HFIRE[S.fire].n ? ': ' + nm : ''), HUI.ember, S.fire ? HUI_IC.fire : HUI_IC.fireOut], [!S.fire ? 'cold: wood would wake it' : S.doused > 0 ? hDousedLine() : S.low ? 'burning low: no wood in the store' : 'fed from the store by itself, about ' + round(hFireDayHere()) + ' wood a day', S.low || S.doused > 0 ? HUI.bad : HUI.paper, null, S.fire && (S.low || S.doused > 0) ? 1 : 0], ['its light claims the land ' + hLandSquares() + ' squares across, about the road', HUI.dim], ...hTraitTip(), [(mob ? 'touch' : 'click') + ' the hearth to raise it', HUI.mute]];
  // the chips. (6.6: what a store just gained or lost shows under the bar, a row's own line down; never while a price under the
  // pointer is marked there, whose -n would stand in the same place: hNeedDraw)
  const und = it => TOWN.need ? null : bh + it.row * 9;
  // (each kind's tray, a dark channel in the oak under its chips; a gap between trays says where one kind ends)
  for (let k = 0; k < items.length; k++) { const a = items[k]; if (k && items[k - 1].g === a.g && items[k - 1].row === a.row) continue; let b = a; for (let j = k + 1; j < items.length && items[j].g === a.g && items[j].row === a.row; j++) b = items[j]; hTray(c, a.x, a.y, b.x + b.w - a.x, 11); }
  // (a number is plain white: the picture says what it is. Grey where there is none of it; red only where it warns, and
  // then the one line of its tip is why)
  for (let k = 0; k < items.length; k++) {
    const it = items[k], x = it.x, y = it.y;
    if (it.r) {
      const r = it.r, n = hStockN(r), RO = HEC.warn && HEC.warn[r], w0 = hChip(c, x, y, HICON[r], stockS(r), n ? HUI.text : HUI.mute, { bare: 1, warn: n >= cap || !!RO || stockS(r) === 'NO FOOD' }); hFeelChip(c, 'r' + r, n, x, y, w0, und(it));   // (RO: it runs out within a day or so: 90-flow.js)
      let w = w0; if (r === 'wood' && upS) { drawText(c, upS, x + w0 + 1, y + 3, S.low || S.doused > 0 || (HEC.warn && HEC.warn.fire) ? HUI.bad : HUI.dim); w += textW(upS) + 4; }   // (the fire's share of it, after the number and plainly the lesser of the two)
      if (inR(x - 1, y - 2, w + 3, 15)) TOWN.tip = hStockTip(r, n, cap, RO);
      hit(x - 1, y - 2, w + 3, 15, () => hTopOpen(() => hLedger('town', 'stores')), false, 'btn:stock ' + r);
    } else if (it.folk) {
      const w = hChip(c, x, y, HICON.folk, folkS, all >= beds && S.fire ? HUI.bad : HUI.text, { bare: 1 }); hFeelChip(c, 'folk', all, x, y, w, und(it), 1);
      if (inR(x - 1, y - 2, w + 3, 15)) TOWN.tip = [['PEOPLE  ' + all + ', beds for ' + beds, HUI.paper, HICON.folk], ...(S.army.length ? [[S.folk.length + ' townsfolk + ' + S.army.length + ' under arms', HUI.dim]] : []), [hIdle() + ' without work (they build with you)', HUI.dim], [S.fire && all >= beds ? 'every bed is taken: nobody new will come' : (mob ? 'touch' : 'click, or ' + hKeyLetter('people')) + ': all of them, and what each is doing', S.fire && all >= beds ? HUI.bad : HUI.mute, null, S.fire && all >= beds ? 1 : 0]];
      hit(x - 1, y - 2, w + 3, 15, () => hTopOpen(() => hLedger('town', 'people')), false, 'btn:stock people');
    } else if (it.ag) {
      const w = hChip(c, x, y, HUI_IC.coin, S.realm.ag, HUI.text, { bare: 1 }); hFeelChip(c, 'ag', S.realm.ag, x, y, w, und(it), 1); if (inR(x - 1, y - 2, w + 3, 15)) TOWN.tip = hSilverTip();
      hit(x - 1, y - 2, w + 3, 15, () => hTopOpen(() => hRealmOpen(3)), false, 'btn:stock silver');
    } else {
      const w = hChip(c, x, y, HUI_IC.crown, S.renown, HUI.text, { bare: 1 }); hFeelChip(c, 'rn', S.renown, x, y, w, und(it), 1);
      if (inR(x - 1, y - 2, w + 3, 15)) { const D = hNextDeed(); TOWN.tip = [['RENOWN ' + S.renown, HUI.gold, HUI_IC.crown], ['what the town is known for: its deeds', HUI.paper], ...(D ? [['next: ' + D.n.toLowerCase() + ' (' + D.d + ')', HUI.dim]] : []), [(mob ? 'touch' : 'click') + ': the deeds', HUI.mute]]; }
      hit(x - 1, y - 2, w + 3, 15, () => hTopOpen(() => hLedger('quests', 'deeds')), false, 'btn:stock renown');
    }
  }
  hNeedDraw(c, items, one, bh);   // (what the price under the pointer would take from each)
  // the day (it runs at its own pace: there is no hurrying it, 63-calm.js)
  // (on a touch screen with a panel open, CLOSE stands at the right)
  const sy = crest ? 1 : 4;   // (in the crest the day stands in the upper line)
  const rx = uw - 4 - clw;
  // (the hour's word gives way first where there is no room for it; the day's number only where there is none for that either.
  // From the evening before a blood moon until it sets, a red moon stands in the sun's place, and says which when it is
  // pointed at: 85-moon.js hMoonHudLine)
  { const night = G.dn < .3, RM = hMoonHudLine(), ic = RM ? HUI_IC.moonRed : night ? HUI_IC.moon : HUI_IC.sun, short = hourOff || rx - 15 - textW(dayS) - textW(hourS) - ic.width <= lim, tw = textW(dayS) + (short ? 0 : 4 + textW(hourS)), dx = rx - 8 - tw - ic.width - 3;
    if (dx > lim) { c.drawImage(ic, dx, sy + 1); textS(c, dayS, dx + ic.width + 3, sy + 2, HUI.paper); if (!short) drawText(c, hourS, dx + ic.width + 7 + textW(dayS), sy + 2, night ? HUI.sky : HUI.paper); if (RM && inR(dx - 2, sy - 1, tw + ic.width + 8, 13)) TOWN.tip = [[RM[0], '#ff6b6b', HUI_IC.moonRed]]; } }
  return bh;
}

// ---------------- the left column ----------------
// the news, newest first, each on its own plate, as wide as the column and as solid as the rest of it (a line is shown on
// its plate or it is not shown: none stands there half faded). The three newest, each whole (6.3: never cut), on as many lines as
// it takes, up to newsMost: the column's width, or newsWide where that is what it takes to fit. One longer, or with no room
// left above lim (what stands at the foot of the column) or clear of a phone's stick and buttons, is not shown here: it is
// in the chronicle (QUESTS) with all that went before. A line the banner stands across gives way to it while it is up.
// (6.6: any number in it written raw is rounded here, as the chronicle rounds it: hLog)
function hFeedDraw(c, x, y, w, Bs, lim) {
  const R = BALANCE_CONFIG.readable;
  TOWN.feed.slice(0, 3).forEach((f, i) => {
    const a = clamp((hFeedLife(f) - f.t) / 50, 0, 1); if (a <= 0) return; let L = null, lw = 0, h = 0;
    // (8.14: a line that would stand under the banner, the placing hint or the telling of a raid starts below it instead)
    // (as wide as the column; where that would put it under one of them and its words alone would stand clear, as wide as its words)
    // (the wider way no wider than the screen has room for from here: on the narrowest phone it ran off the right edge)
    for (const ww of [w, max(w, min(R.newsWide, VS.uw - x - 8))]) { const q = wrapText(hNumTidy(f.text), ww), tw = max(...q.map(l => textW(l))), qh = q.length * 9 + 3; let got = null;
      for (const qw of mobileDevice || tw >= w - 2 ? [tw] : [w - 2, tw]) { let yy = y;
        for (let p = 0; p < 2; p++) for (const B of Bs) if (B && B[4] > .05 && yy + qh - 3 > B[1] && yy - 2 < B[3] && x + qw + 5 > B[0] && x - 3 < B[2]) yy = B[3] + 4;
        if (q.length <= R.newsMost && yy + qh <= lim && touchClear(x - 3, yy - 2, qw + 8, qh) && (!got || yy < got[1])) got = [qw, yy]; if (got && got[1] === y) break; }
      if (got) { L = q; lw = got[0]; h = qh; y = got[1]; break; } }
    if (!L) return;
    c.globalAlpha = a;
    hPlate(c, x - 3, y - 2, lw + 8, h, 'hud'); c.fillStyle = f.col; c.fillRect(x - 3, y - 1, 2, h - 1); L.forEach((l, j) => textS(c, l, x + 2, y + 1 + j * 9, f.col)); if (TOWN.hudR) TOWN.hudR.push([x - 3, y - 2, lw + 8, h]); y += h + HUD_GAP;   // (8.14: the arrow toward the task keeps clear of the news too: 69-first-hour.js)
  });
  c.globalAlpha = 1;
}
// where the banner stands when one is up, and how solid it is: [left, top, right, bottom, 0 to 1]
function hBannerBox(uw, uh, any) {
  const B = G.banner; if (!B || (B.t < 0 && !any)) return null;   // (any: one still waiting too, where it would stand: hBannerShut)
  const L = hBannerLay(uw, uh), subs = L.subs, more = (B.red ? 10 : 0) + (B.deed ? 10 : 0); let w = L.sw + 6; for (const l of subs) w = max(w, textW(l)); if (B.red) w = max(w, textW(B.red)); if (B.deed) w = max(w, textW(B.deed));   // (6: out to the scroll's rolled ends, which stand 8 beyond it on each side and 6 over it. The news lay 5 into them on a phone)
  return [L.cx - w / 2 - 6, L.sy - 7, L.cx + w / 2 + 6, L.sy + L.sh + (L.sc > 1 ? 16 : 11) + 4 + subs.length * 10 + more + 2, clamp(min(B.t / 25, (230 - B.t) / 30), 0, 1)];   // (7.3: the scroll, its seal and every line under it, on their plate. At a desk as on a phone: it was the words alone there, and the news ran under the scroll's ends)
}
// the big words would lie over an open card, and there is nowhere else for them on this screen: they wait until it is
// closed, as they wait for a building in hand (68-messages.js hMsgBannerHold)
function hBannerShut(B) {
  if (!hCardUp() || TOWN.cmdv || UI.open || B !== G.banner) return false; if (!mobileDevice) return !hBannerAt(VS.uw, VS.uh)[3];
  const X = hBannerBox(VS.uw, VS.uh, 1), r = hCardOpen(); return X[0] < r[0] + r[2] && X[2] > r[0] && X[1] < r[1] + r[3] && X[3] > r[1] - 5;
}
// where the big words stand: [their middle, their top, the room across]. (7.3) On a phone they keep clear of the two
// columns of cards, whose measures drawTownHud leaves in TOWN.bnr: between the columns where the words fit there, else
// under them both, and no lower than BALANCE_CONFIG.touch.bannerLow of the way down (the warden stands at the middle)
function hBannerAt(uw, uh) {
  const R = mobileDevice ? TOWN.bnr : null, B = G.banner, y0 = R && hCardUp() ? 0 : round(uh * .24);   // (on a phone with a card open: at the top, clear of the card)
  // (at a desk: in the middle, but a scroll wide enough to lie over the task at hand stands clear of it, to its right.
  // Where something is in its way even so (a narrow window, a long name, a raid's count under the top bar), straight down
  // to the first place clear of it all; and where there is none, in the room beside the stack at the bottom left)
  if (B && !mobileDevice) { const xl = HUD_M + HUD_COLW + HUD_GAP, mid = sw => TOWN.midP ? round(uw / 2) : hTopMid(sw) + round(sw / 2);
    for (const hard of [0, 1]) for (const [x0, x1] of [[0, uw], [xl, uw - HUD_M]]) { const room = x0 ? x1 - x0 - 4 : uw; if (x0 && textW(B.text, 1) + 52 > room) continue; const Z = hBannerSize(B, room), cx = x0 ? round((x0 + x1) / 2) : mid(Z.sw), at = hHudSpot(round(cx - Z.w / 2), y0 - Z.up, Z.w, Z.h, 0, Z.parts, hard); if (at) return [cx, at[1] + Z.up, room, 1]; }   // (hard: no place clear of everything. Then one clear of what cannot give way, and the lesser things under it wait: hGivesWay)
    return [mid(hBannerSize(B, uw).sw), y0, uw, 0]; }   // (the fourth: it stands clear. Where it cannot, and a card is open, it waits: hBannerShut)
  if (!R || !B) return [round(uw / 2), y0, uw];
  const low = round(uh * BALANCE_CONFIG.touch.bannerLow), E = R.r - R.l >= textW(B.text, 1) + 52 ? [round((R.l + R.r) / 2), max(y0, R.top + 12), R.r - R.l + 8] : [round((R.x0 + uw - 6) / 2), clamp(max(R.lb, R.rb) + (hBannerBig(B, uw - 6 - R.x0 + 8) ? 14 : 12), y0, low), uw - 6 - R.x0 + 8];   // (14, 12: the knobs of the rolled ends stand 13 over the big letters and 11 over the small. They begin a line under the foot of the columns: in the big letters they began in its last line)
    // (8: the scroll is 24 less than its room, and its rolled ends 8 beyond it on each side. A title that filled the room had them off the screen, and on a thumb's button)
  // (where that stands them on what cannot give way, a thumb's own button on a small phone: the first place down from a
  // quarter of the way that is clear of all such, the lesser things under it waiting (hGivesWay). And where the lines
  // under the scroll would even so reach down among the thumbs' buttons, on a small phone held sideways: with those lines
  // no wider than the room between the thumbs. The fifth, lw: how wide the lines may be)
  // (and where there is no such place either, on a small phone held sideways with a raid's count under the squads: one
  // clear of your wounds, the map and the thumbs, and the squads and the count wait under it, whole: hHudSpot's `hard` 2)
  if (hCardUp()) return E;
  const spot = (cx, y, lw, hard, room) => { const Z = hBannerSize(B, room || E[2], lw), at = hHudSpot(round(cx - Z.w / 2), y - Z.up, Z.w, Z.h, 0, Z.parts, hard || 1); return at ? at[1] + Z.up : null; };
  if (spot(E[0], E[1], null) === E[1]) return E;
  const T = touchRects(), tl = T.reduce((m, q) => q[0] + q[2] / 2 < uw / 2 ? max(m, q[0] + q[2]) : m, R.x0), tr = T.reduce((m, q) => q[0] + q[2] / 2 >= uw / 2 ? min(m, q[0]) : m, uw - 6);
  const C = [[E[0], null, E[2]], [round((tl + tr) / 2), tr - tl - 16, E[2]]], go = (q, hard) => { if (q[1] !== null && q[1] < 150) return null; const y = spot(q[0], round(uh * .24), q[1], hard, q[2]); return y !== null && y <= low ? [q[0], y, q[2], 1, q[1]] : null; };   // (each: its middle, how wide its lines may be, its room across)
  for (const hard of [1, 2]) for (const q of C) { const at = go(q, hard); if (at) return at; }
  // (and where every such place is lower than they may stand, on a phone held sideways in a town far along, whose four
  // rows of squads and one row of four under the map leave no line clear across above the middle: in the room beside the
  // map's own column, under your wounds, in the smaller letters where the bigger do not go in there. The scroll lay
  // across the three buttons under the map)
  if (R.mx0 - R.x0 >= textW(B.text, 1) + 52) { C.push([round((R.x0 + R.mx0) / 2), null, R.mx0 - R.x0 + 8]); for (const hard of [1, 2]) { const at = go(C[2], hard); if (at) return at; } }
  // (and where the fire is speaking in the only room they have: there all the same, and the fire's words wait under them, to
  // be said from their start when they have gone. hHudSpot's `hard` 2.5, which is what the fire's words are marked on a
  // phone: drawTownHud. First where they would stand anyway, then each of the other places)
  if (spot(E[0], E[1], null, 2.5) === E[1]) return E;
  for (const q of C) { const at = go(q, 2.5); if (at) return at; }
  return E;
}
// how big they are with that much room across: the scroll's width (sw), and the box of all of it, the scroll between its
// rolls, the seal and the lines under it: w by h, its top `up` over the words
// (hBannerBig: the big letters, where the title in them leaves the scroll its margins. A phone's room is told 16 less than
// it was, to keep the rolled ends in it (hBannerAt), and the letters there are as big as they were: the margins give)
const hBannerBig = (B, room) => textW(B.text, 2) <= room - (mobileDevice ? 48 : 64);
function hBannerSize(B, room, lw) {
  const sc = hBannerBig(B, room) ? 2 : 1, sw = min(room - 24, textW(B.text, sc) + (sc > 1 ? 48 : 28)), subs = B.sub ? wrapText(B.sub, min(room - (mobileDevice ? 28 : 12), 340, lw || 340)) : [], n = subs.length + (B.red ? 1 : 0) + (B.deed ? 1 : 0);
  let wl = 0; for (const l of [...subs, B.red, B.deed]) if (l) wl = max(wl, textW(l) + 8); const w = max(sw + 16, wl), hA = 8 * sc + (sc > 1 ? 37 : 28), hB = n ? n * 10 + 3 : 0;
  return { sw, w, up: sc > 1 ? 13 : 11, h: hA + hB, parts: hB ? [[round((w - sw - 16) / 2), 0, sw + 16, hA], [round((w - wl) / 2), hA, wl, hB]] : null };   // (parts: the scroll, and the lines under it: hHudSpot)
}
// how they are laid out: where, how big, the scroll they are written on, and the lines under it
function hBannerLay(uw, uh) {
  const B = G.banner, [cx, y, room, , lw] = hBannerAt(uw, uh), sc = hBannerBig(B, room) ? 2 : 1, tw = textW(B.text, sc), subW = min(room - (mobileDevice ? 28 : 12), 340, lw || 340);   // (lw: hBannerAt)
  return { cx, y, sc, tw, subW, sw: min(room - 24, tw + (sc > 1 ? 48 : 28)), sh: 8 * sc + (sc > 1 ? 14 : 10), sy: y - (sc > 1 ? 7 : 5), subs: B.sub ? wrapText(B.sub, subW) : [] };
}
// the telling of a raid, once it is over: it stays a while, or until it is closed
function hReportDraw(c, y, box) {
  const Rp = TOWN.report; if (!Rp || Rp.t < 0 || UI.open || hMsgStage() !== 'card') return null; const uw = VS.uw, w = min(uw - 12, 232), rows = []; let x = round((uw - w) / 2);   // (4.8: only when it has the screen: 68-messages.js)
  // (4.8: a line may carry a picture before it, and a button under it: 68-messages.js hTell. A row: words, colour, picture, indent, button)
  for (const [t, col, ic, bt] of Rp.lines) { wrapText(t, w - (ic ? 30 : 18)).forEach((l, i) => rows.push([l, col, i ? null : ic || null, ic ? 1 : 0, null])); if (bt) rows.push([null, col, null, ic ? 1 : 0, bt]); }
  const rh = r => r[4] ? 16 : 9, h = 21 + rows.reduce((n, r) => n + rh(r), 0) + 4, a = clamp(min(Rp.t / 20, (1300 - Rp.t) / 60), 0, 1); c.globalAlpha = a;
  // (in the middle under the top bar where that is clear; else beside or under what stands there: the task, the map. With
  // a building's card open and no place clear of it, it waits for that card to be closed: 68-messages.js hMsgTick)
  { const at = hHudSpot(x, y, w, h, 1) || hHudSpot(x, y, w, h, 1, null, 1); if (at) [x, y] = at; else if (hCardUp() && !TOWN.cmdv) { TOWN.repShut = 1; c.globalAlpha = 1; return null; } }   // (the second: a place clear of what cannot give way, the lesser things under it waiting: hGivesWay)
  hGroundTake(x, y, w, h);
  hPlate(c, x, y, w, h, 'card', Rp.col); c.drawImage(Rp.ic || HUI_IC.sword, x + 6, y + 5); textS(c, Rp.title, x + 17, y + 6, Rp.col);
  if (box && !Rp.world) box(x, y, w, h);   // (the card's own ground first, under its buttons: a click on one of them is theirs. THIS WORLD takes none but on its x: a press on it is the land's, 83-holds.js)
  let ry = y + 20;
  for (const r of rows) {
    const tx = x + 9 + (r[3] ? 12 : 0); if (r[2]) c.drawImage(r[2], x + 8, ry - 1);
    if (r[4]) { const B = r[4], bw = textW(B.lab) + (B.ic ? 26 : 16); hBtn(c, tx, ry + 1, bw, 13, B.lab, () => { TOWN.report = null; sfx('ui'); B.fn(); }, { main: 1, icon: B.ic, tag: B.tag }); }
    else drawText(c, r[0], tx, ry, r[1]); ry += rh(r);
  }
  c.globalAlpha = 1;
  hBtn(c, x + w - 15, y + 4, 11, 11, 'x', () => { TOWN.report = null; sfx('ui'); }, { tag: 'btn:close card' });
  return [x, y, x + w, y + h, a];
}

// ---------------- the warden's own ----------------
// wounds, breath, salves and fire pots, and what is on your back
function hVitals(c, x, y, box) {
  const S = HS, u = HU.cmd, g = S.gear, w = HUD_COLW, h = 43, hk = clamp(u.hp / u.maxhp, 0, 1), mob = mobileDevice, low = hk < .3 && (G.time >> 3) & 1;
  hPlate(c, x, y, w, h, 'hud', hk < .3 ? '#e2483b' : null); box(x, y, w, h);
  c.drawImage(HUI_IC.heart, x + 5, y + 4); hBar(c, x + 15, y + 5, 86, 5, hk, low ? '#ff9a8a' : '#e2483b', { dark: '#8f2f36', shine: hk < .3 }); hFeelLife(c, x + 15, y + 5, 86, 5, hk); drawText(c, String(max(0, ceil(u.hp))), x + 105, y + 4, HUI.text); if (hWarmth()) { c.globalAlpha = .6 + .4 * sin(G.time / 9); c.drawImage(HUI_IC.fire, x + 102 + textW(String(max(0, ceil(u.hp)))) + 6, y + 3); c.globalAlpha = 1; }   // (the fire's warmth mends you: 69-first-hour.js)
  c.drawImage(HUI_IC.bolt, x + 7, y + 13); hBar(c, x + 15, y + 14, 86, 3, u.stam / 100, u.stam < 20 ? '#ff9a8a' : '#ffd35a', { dark: '#b8860b' }); hFeelBreath(c, x + 15, y + 14, 86, 3);
  if (inR(x, y, 120, 19)) TOWN.tip = [['YOU', HUI.gold, HUI_IC.heart], [HGEAR_W[g.w].n.toLowerCase() + ', ' + HGEAR_A[g.a].n.toLowerCase() + (g.sh ? ', and a shield' : ''), HUI.paper], [hToolOf().n.toLowerCase(), HUI.dim], ['a forge makes better', HUI.mute], ...(hWarmth() ? [['the fire warms you: your wounds mend while you stay by it', HUI.good]] : [])];
  // the salve and the pot: little slots on the right
  const slot = (sx, n, col, top, lab, lines) => { c.fillStyle = HUI.ink; c.fillRect(sx - 1, y + 3, 9, 11); c.fillStyle = '#14101a'; c.fillRect(sx, y + 4, 7, 9); c.fillStyle = n ? col : HUI.ir[4]; c.fillRect(sx + 1, y + 7, 5, 5); c.fillStyle = n ? top : HUI.ir[5]; c.fillRect(sx + 2, y + 5, 3, 2); drawText(c, String(n), sx + 10, y + 5, n ? HUI.text : HUI.mute); if (inR(sx - 2, y + 2, 18, 13)) TOWN.tip = [[lab, col], ...lines]; };
  slot(x + w - 40, g.salve, '#7ddc6f', '#e9dcc0', 'SALVE', [[hKey('salve') + ': ' + hSatMend() + ', at once', HUI.paper], ['made at the hearth, from food and a little wood', HUI.mute]]);
  slot(x + w - 20, g.pots, '#ff8a3d', '#ffd35a', 'FIRE POT', [[hKey('pot') + ': thrown where you look. it burns whoever stands there, and a stronghold\'s tents', HUI.paper], [hPotWhere(), HUI.mute]]);   // (4.7: the forge that makes them, by name)
  // how you mend, and why (or that a fight has started with no salve left), and the stone to hand (3.2, 3.3: 72-breath.js)
  { const L = hMendLine(); if (L && !(L.blink && (G.time >> 3) & 1)) drawText(c, fitText(L.s, w - 30), x + 6, y + 20, L.col);
    if (L && inR(x, y + 18, w - 26, 10)) TOWN.tip = [['MENDING', HUI.gold, HUI_IC.heart], ['by the fire at home, quickly; out of a fight, slowly, all the way to full', HUI.paper], ['a lit waystone, or a wayfire, mends you as you rest by it', HUI.paper], ['not in a fight, nor for a while after a blow', HUI.mute]];
    const cd = hStoneCd(), Sc = BALANCE_CONFIG.combat.stone, sx = x + w - 21, sw = mob ? 9 : 16; c.fillStyle = HUI.ink; c.fillRect(sx - 1, y + 18, sw + 2, 10); c.fillStyle = '#14101a'; c.fillRect(sx, y + 19, sw, 8);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(sx + 2, y + 25, 5, 1); c.fillStyle = cd ? '#5c5a66' : '#b9b3a6'; c.fillRect(sx + 2, y + 21, 5, 4); c.fillStyle = cd ? '#77757f' : '#e6e0d2'; c.fillRect(sx + 3, y + 21, 2, 1);
    if (cd) { c.fillStyle = 'rgba(14,11,20,.62)'; c.fillRect(sx, y + 19, round(sw * cd / Sc.cd), 8); }
    if (!mob) drawText(c, '5', sx + 10, y + 20, cd ? HUI.mute : HUI.text);   // (a phone has its STONE pill: 14-main/3-touch.js)
    if (inR(sx - 2, y + 17, sw + 4, 12)) TOWN.tip = [['A STONE', HUI.gold], [(mob ? 'STONE' : '5') + ': thrown at whatever stands nearest where you look, out to ' + Sc.range + ' paces', HUI.paper], ['it does little, but a bowman drawing on you is put off his shot', HUI.paper], ['one every ' + r1(Sc.cd / 60) + 's', HUI.mute]]; }
  // the pack, under a thin rule (its numbers plain: the pictures say what is carried)
  const packLit = hFeelPackLit(); c.fillStyle = packLit ? 'rgba(226,72,59,.32)' : 'rgba(233,220,192,.14)'; c.fillRect(x + 4, y + 29, w - 8, packLit ? 11 : 1); c.drawImage(HUI_IC.pack, x + 5, y + 31);
  const n = floor(hPackN() + 1e-6), cap = hPackCap(), s = n + '/' + cap; let px = x + 15; drawText(c, s, px, y + 31, packLit ? '#ff9a8a' : n >= cap ? HUI.bad : HUI.dim); px += textW(s) + 5;   // (6.6: whole units, whatever an old save carried)
  for (const r of HRES) if (S.pack[r] >= 1) { const t = String(floor(S.pack[r] + 1e-6)); if (px + 10 + textW(t) > x + w - 4 - hWearyW()) break; c.drawImage(HICON[r], px, y + 30); drawText(c, t, px + 10, y + 31, HUI.text); px += 13 + textW(t); }
  if (inR(x, y + 28, w, 15)) TOWN.tip = [['YOUR PACK  ' + n + ' of ' + cap, HUI.gold, HUI_IC.pack], ["what you gather is the town's once it is carried home:", HUI.paper], ["walk by the fire, or past a store's door", HUI.paper]];
  hWearyTag(c, x + w - 5, y + 31);   // (weary after a fall: the mark at the end of this row, and what is carried listed short of it. 64-waking.js)
  return h;
}

// ---------------- the right column: what lies around ----------------
// where a place stands on it: [x, y, 1], or, further off than it shows, at its edge on the line from the warden to there: [x, y, 0]
function hMiniAt(P, wx, wy, x, y, w, h) {
  const p = P(wx, wy); if (p[0] > x + 2 && p[0] < x + w - 3 && p[1] > y + 2 && p[1] < y + h - 3) return [p[0], p[1], 1];
  const o = P(HU.cmd.x, HU.cmd.y), dx = p[0] - o[0], dy = p[1] - o[1]; let s = 1;
  if (dx) s = min(s, ((dx > 0 ? x + w - 4 : x + 3) - o[0]) / dx); if (dy) s = min(s, ((dy > 0 ? y + h - 4 : y + 3) - o[1]) / dy); s = max(0, s);
  return [round(o[0] + dx * s), round(o[1] + dy * s), 0];
}
// (what a mark on it is, for the pointer: each that calls for the warden puts itself in TOWN.miniM, [x, y, words, colour])
function hMiniDraw(c, x, y, w, h) {
  TOWN.miniM = [];
  const C = HC, S = HS, u = HU.cmd, m = hCountryMap(), sx = clamp(round((u.x - C.x0) / 16 - w / 2), 0, C.tw - w), sy = clamp(round((u.y - C.y0) / 16 - h / 2), 0, C.th - h), b = (G.time >> 3) & 1;
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.drawImage(m, sx, sy, w, h, x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); hGloomMap(c, x - sx, y - sy, 1, true); c.restore();   // (the darker the land, the darker it is drawn: 33-gloom.js)
  const P = (wx, wy) => [round(x + (wx - C.x0) / 16 - sx), round(y + (wy - C.y0) / 16 - sy)], inb = p => p[0] > x && p[0] < x + w - 2 && p[1] > y && p[1] < y + h - 2;
  const dot = (p, col, n = 3) => { if (!inb(p)) return; c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, n, n); c.fillStyle = col; c.fillRect(p[0] - 1 + (n > 2 ? 1 : 0), p[1] - 1 + (n > 2 ? 1 : 0), n > 2 ? n - 2 : n, n > 2 ? n - 2 : n); };
  // ground not yet walked lies in the dark
  for (const R of C.regs) if (!S.seen[R.id]) { const p0 = P(R.x, R.y), p1 = P(R.x + HREG.w, R.y + HREG.h), x0 = max(x, p0[0]), y0 = max(y, p0[1]), x1 = min(x + w, p1[0]), y1 = min(y + h, p1[1]); if (x1 > x0 && y1 > y0) { c.fillStyle = 'rgba(14,11,20,.74)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); } }
  hFogMini(c, x, y, w, h, sx, sy);   // (and what of a region known nobody of yours has seen yet: 32-fog.js)
  hMapWallsMini(c, P, x, y, w, h);   // (6.8: the walls and their gates, blinking a while when they move out: 97-map.js)
  for (const st of C.sites) { if (!S.seen[st.reg]) continue; const L = S.land[st.id], rv = st.kind === 'hold' ? hRivalOf(st) : null; dot(P(st.x, st.y), L && L.own ? '#7ddc6f' : rv && !rv.out ? HRCOL[rv.col][0] : L && L.c ? '#8b8fa3' : st.kind === 'grove' ? '#8ff5e6' : '#ff9a8a'); }
  hWildMini(dot, P);   // (the old places found: 31-wild-places.js)
  hSanctMini(dot, P);   // (and the sanctuary about the hearth: 48-sanctuary.js)
  hWayMini(dot, P);   // (the waystones, and what is by the roads: 49-wayside.js)
  hEvMini(dot, P);   // (8.9: whoever has come up the road, while they wait: 57-visitors.js)
  if (hQuestOn()) hGoalMini(dot, P);   // (where the task at hand is, with QUEST POPUPS on: 69-first-hour.js)
  { const p = P(hMid(), 184); if (inb(p)) { c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = S.fire ? (S.low ? '#b85a1e' : '#ff8a3d') : '#8b8fa3'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); if (S.fire) { c.fillStyle = '#ffd35a'; c.fillRect(p[0], p[1], 1, 1); } } }
  hRaidMini(c, P, inb, b);   // (4.1: a raid on its road, as a red arrow along it: 7-raids.js)
  hSightMini(c, P, inb, dot);   // (a fight of yours out of view pulses; the raiders who are about: 74-sight.js)
  hRiftMini(c, P, x, y, w, h);   // (9.1: an open rift, or a pip at the edge toward it: 84-rifts.js)
  if (S.drop) dot(P(S.drop.x, S.drop.y), '#ffd35a');
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n) dot(P(q.cx, q.cy), HSQ[i].col, 2); }
  hDownMini(c, P, x, y, w, h);   // (and whoever of them is down, or which way they lie: 80-wounds.js)
  hTroubleMini(c, P, x, y, w, h);   // (and what wants the warden now: 78-twists.js)
  { const p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); c.fillStyle = '#fff'; c.fillRect(p[0], p[1], 1, 1); if (b) { c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); } }
  // the vignette at its edges, and a needle pointing north
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, y + 1, w, 1); c.fillRect(x + 1, y, 1, h);
  { const nx = x + w - 7, ny = y + 3; c.fillStyle = 'rgba(13,10,20,.7)'; c.fillRect(nx - 2, ny - 1, 7, 9); c.fillStyle = '#e2483b'; c.fillRect(nx + 1, ny, 1, 3); c.fillStyle = '#e9dcc0'; c.fillRect(nx + 1, ny + 3, 1, 3); c.fillStyle = HUI.br[5]; c.fillRect(nx + 1, ny + 3, 1, 1); }
  if (inR(x, y, w, h)) { const Rg = hRegAt(u.x, u.y), q = TOWN.miniM.reverse().find(q => abs(mouse.ux - q[0]) < 5 && abs(mouse.uy - q[1]) < 6); TOWN.tip = [...(q ? [[q[2], q[3]]] : []), [Rg.name.toUpperCase(), HUI.gold, HUI_IC.map], [Rg.home ? 'the vale your fire stands in' : HBIO_N[Rg.bio], HUI.paper], ...(TOWN.t - HMAP.wt < HMAPC().walls ? [['the walls are wider: the gates moved out with them', HUI.gold]] : []), [(mobileDevice ? 'touch' : 'click, or ' + hKeyLetter('map')) + ': the map. the war table is one tab over', HUI.mute]]; }
}
// a rider's offer, a choice to be made: it waits until it is answered
// (8.10) one way of laying a question out, w wide: its lines, its buttons, its two columns (a choice of two)
function hAskRows(A, w) {
  const rows = []; for (const t of A.lines) { const [s, col] = Array.isArray(t) ? t : [t, HUI.paper]; for (const l of wrapText(String(s), w - 20)) rows.push([l, col || HUI.paper]); }   // (4.8: a horn's banner goes over it a moment: 68-messages.js. A line may come with its colour, [text, colour])
  // the answers, in as many lines of buttons as they need (a peddler has more wares than one line holds: 57-visitors.js)
  const bl = []; { let bx = 0, ln = 0; for (const o of A.opts) { const bw = textW(o[0]) + 16; if (bx && bx + bw > w - 20) { bx = 0; ln++; } bl.push([bx, ln, bw]); bx += bw + 5; } }
  // (8.10: two choices side by side, each with its name, its words and its own button under them)
  const cw = A.cols ? floor((w - 26) / 2) : 0, cl = A.cols ? A.cols.map(q => wrapText(q.text, cw)) : [], cn = cl.length ? max(...cl.map(l => l.length)) : 0, ch = A.cols ? cn * 9 + 33 : 0;
  const nl = bl.length ? bl[bl.length - 1][1] + 1 : 1; return { w, rows, bl, cw, cl, cn, nl, h: 16 + rows.length * 9 + ch + 9 + nl * 19 };
}
// (8.10) how a question is laid out, and where it stands. On a wide screen that is the middle between the task and the map,
// where it fits there, so it lies over neither. In a window too low for it there is no such place, nor one clear of what
// cannot give way: then it is laid wider, a step at a time, and so lower, until there is one; and failing that it takes a
// place on the squads and a raid's count, at the narrowest width that has one, and then one on your wounds too, clear of
// the map and a phone's own buttons alone. What it stands on waits for it, whole, as the task does (hHudSpot's `hard` 2,
// then 3: the day is held while it stands)
// (top: no higher than a little under the top bar, however tall that is. It was 34, under a bar of two lines: in a town
// that keeps every kind of store the bar is three lines in a thin window, and a question's title lay across the third)
function hAskLay(uw, uh) {
  const A = TOWN.ask, M = TOWN.midX, w0 = min(uw - 12, A.cols ? 320 : 264), top = max(34, (TOWN.barH || 0) + 5);
  const want = L => [M && M[1] - M[0] >= L.w ? round((M[0] + M[1] - L.w) / 2) : round((uw - L.w) / 2), max(top + 6, round(uh * .36 - L.h / 2)) - 6], spot = (L, hard) => { const p = want(L), q = hHudSpot(p[0], p[1], L.w, L.h + 20, 1, null, hard); return q && q[1] + L.h + 20 <= uh - 1 ? q : null; };   // (a place is one on the screen whole: where it would stand, with nothing in its way, may still run off the foot of a low window)
  let L = hAskRows(A, w0), at = spot(L, 0) || spot(L, 1);   // (where it always stood, if that is clear of the task, the map and the rest; else the nearest place that is: hHudSpot)
  // (one of the widths is all the room beside the map's column: under a top bar of three lines a long question is low
  // enough only laid wider than it was, and a step of 24 went from too high to wider than that room, and so across the map)
  if (!at) { const Ws = [L], beside = (TOWN.colRN || []).reduce((m, r) => min(m, r[0]), uw) - HUD_GAP - HUD_M, steps = []; for (let w = w0 + 24; w - 24 < uw - 12; w += 24) steps.push(min(w, uw - 12)); if (beside > w0 && beside < uw - 12) steps.push(beside);
    for (const w of steps.sort((a, b) => a - b)) { const N = hAskRows(A, w); if (N.h < Ws[Ws.length - 1].h) Ws.push(N); }   // (each width that makes it lower)
    for (const N of Ws.slice(1)) { const q = spot(N, 0) || spot(N, 1); if (q) { L = N; at = q; break; } }
    for (const hard of [2, 3]) if (!at) for (const N of Ws) { const q = spot(N, hard); if (q) { L = N; at = q; break; } }   // (on the squads and a raid's count; and where that is no place, on your wounds too)
    // (no place at all by that measure. A question may end 2 from the foot of the screen, where the rest of what stands over
    // the world keeps HUD_M from it, hHudSpot: one whose foot came between the two was on the screen whole and was told it
    // had no place, and so was laid in the middle of the window, across the map, with the room beside the map empty. What
    // a rider says is as long as the names and the numbers in it, and one country in some dozens asks it at that length.
    // So once more, each width that is on the screen whole, the foot's margin given up, on anything that can wait)
    if (!at) { const fit = Ws.filter(N => top + N.h + 20 <= uh - 2);
      for (const N of fit) { const p = want(N), q = hHudSpot(p[0], max(top, min(p[1], uh - 2 - N.h - 20)), N.w, N.h + 20 - (HUD_M - 2), 1, [[0, 0, N.w, N.h + 20]], 3); if (q) { L = N; at = q; break; } }
      if (!at) { L = fit[0] || Ws[Ws.length - 1]; const p = want(L); at = [p[0], max(top, min(p[1], uh - 2 - L.h - 20))]; } } }   // (and failing that: the narrowest that is on the screen whole, where it would stand)
  const x = at[0], y = at[1] + 6;
  return { w: L.w, rows: L.rows, bl: L.bl, cw: L.cw, cl: L.cl, cn: L.cn, nl: L.nl, h: L.h, x, y, box: [x, y - 6, x + L.w, y + L.h + 14, 1] };   // (box: with its plaque over it and the line under it that says the day waits)
}
function hAskDraw(c, box) {
  const A = TOWN.ask; if (!A || hMsgStage() !== 'ask') return;
  // (8.14: a banner standing when the question came up steps aside, to come again from its start once it is answered.
  // Nothing ticks while a question holds the day, so it is put aside here, as the question takes the screen, and not by
  // the next tick of the messages (68-messages.js hMsgTick), which would come only after the answer)
  { const B = G.banner; if (B && B.t > 0 && !B.now) B.t = -BALANCE_CONFIG.msg.gap - 1; }
  const { w, rows, bl, cw, cl, cn, nl, h, x, y } = hAskLay(VS.uw, VS.uh); c.globalAlpha = clamp(A.t / 12, 0, 1); hGroundTake(x - 2, y - 6, w + 4, h + 20);   // (its ground: the lesser things under it give way, hGivesWay. The 2 at each side: a friend's plate, wider than the map over it, gives way to one that reaches over it by a hair too)
  hPlate(c, x, y, w, h, 'panel', A.col); box(x, y, w, h); hPlaque(c, x + w / 2, y - 5, A.title, { col: '#fff1c8' }); rows.forEach((l, i) => drawText(c, l[0], x + 10, y + 13 + i * 9, l[1]));
  if (A.cols) { const cy = y + 13 + rows.length * 9 + 4; c.fillStyle = 'rgba(233,220,192,.12)'; c.fillRect(x + 12 + cw, cy, 1, cn * 9 + 28);
    A.cols.forEach((q, j) => { const cx = x + 10 + j * (cw + 6); drawText(c, q.title, cx, cy, q.col); cl[j].forEach((l, i) => drawText(c, l, cx, cy + 11 + i * 9, HUI.paper));
      hBtn(c, cx, cy + 13 + cn * 9, cw, 15, q.btn, () => { TOWN.ask = null; q.go(); G.dirty = true; }, { main: 1, tag: q.tag }); }); }
  A.opts.forEach((o, i) => { const [ox, ln, bw] = bl[i]; hBtn(c, x + 10 + ox, y + h - 21 - (nl - 1 - ln) * 19, bw, 15, o[0], () => { TOWN.ask = null; o[1](); G.dirty = true; }, { off: !!o[2], why: o[3], main: i === 0 && !o[2], tag: o[4] }); });
  if (A.hold) hWaitSay(c, x, y, w, h, 'choose');   // (6.12: and it says so, as the road's board does: 83-holds.js)
  c.globalAlpha = 1;
}
// what is under the mouse, if it is somebody
function hUnitTip(q) {
  if (q.ram) return hRamTip(q);   // (your ram: what it is about. 86-siege-tools.js)
  const k = q.hp / q.maxhp, hw = q.st === 'down' ? 'down' : k > .85 ? 'unhurt' : k > .5 ? 'hurt' : k > .25 ? 'badly hurt' : 'nearly done';
  if (q.drill) return hYardTip(q.drill);   // (a recruit drilling at the yard: 81-muster.js)
  if (q.a && q.a.c) { const sd = q.team === 0 && q.sq ? hSquadDoing(q.sq) : null; return [[q.a.n + ', ' + HCLS[q.a.c].n.toLowerCase(), HSQ[q.a.sq].col, HUI_IC.sword], [HRANK[hRankOf(q.a)].toLowerCase() + ' of Squad ' + HSQ[q.a.sq].n + ': ' + hw, HUI.paper], ...(sd ? [[sd[0], HUI.dim, hMarkIc(sd[1])]] : [])]; }   // (and what a posted squad is about: 44-marks.js)
  if (q.b) return [...hBeastTip(q.b).slice(0, 2), [(q.role === 'pack' ? 'runs with the pack' : q.role === 'heel' ? 'at your heel' : q.b.tr > 0 ? 'training' : 'in its pen') + ': ' + hw, HUI.dim]];
  const mine = q.team === 0, wild = q.team === 1;
  return [[(q.name || 'someone').toUpperCase(), mine ? '#9bcc68' : wild ? '#d9a066' : '#ff9a8a', mine ? null : HUI_IC.skull], [q.prey ? 'it will run' : q.calm ? 'it has not seen you' : mine ? hw : q.flee > 0 ? 'running' : hw, HUI.paper]];
}
// a patch of the picture that takes presses meant for nothing: laid under the buttons drawn since index n
function hUnder(n, x, y, w, h) { HITS_NEXT.splice(n, 0, { x, y, w, h, fn: () => { }, slot: false }); if (HTIP.f === HITS_NEXT) for (const q of HTIP.off) if (q.n >= n) q.n++; }
// a clear place over the world for something w wide and h high that would stand at (x, y): there, if nothing of TOWN.off
// (what stands over the world this frame: drawTownHud) is in its way; else the nearest place lower down that is clear,
// under one of them, or (side) beside one of them. null: there is none on this screen. (parts: it is not one box but
// several, each [dx, dy, w, h] from that corner, and only they are in anything's way: the big words' scroll and the lines
// under it, which are narrower or wider than it. Without that the scroll moved for a task its lines only passed under)
function hHudSpot(x, y, w, h, side, parts, hard) {
  const O = hard ? (TOWN.off || []).filter(r => !r[4] || r[4] > hard) : TOWN.off || [], g = HUD_GAP, uw = VS.uw, uh = VS.uh, P = parts || [[0, 0, w, h]], on = (a, b) => O.some(r => P.some(p => a + p[0] < r[0] + r[2] && a + p[0] + p[2] > r[0] && b + p[1] < r[1] + r[3] && b + p[1] + p[3] > r[1]));
  if (!on(x, y)) return [x, y];
  const ys = [y, ...O.flatMap(r => P.map(p => r[1] + r[3] + g - p[1]))].filter(b => b >= y && b + h <= uh - HUD_M).sort((a, b) => a - b);
  const xs = [x, ...(side ? O.flatMap(r => [r[0] + r[2] + g, r[0] - g - w]) : [])].filter(a => (hard && a === x) || (a >= HUD_M && a + w <= uw - HUD_M)).sort((a, b) => abs(a - x) - abs(b - x));
  for (const b of ys) for (const a of xs) if (!on(a, b)) return [round(a), round(b)];
  return null;
}
// What has the screen for its moment: the big words, a MORNING card, a question. Where there is no place clear of
// everything for one of them, it takes the nearest place clear of what cannot give way (hHudSpot's `hard`: your wounds
// and the squads, the map and the buttons under it, a raid's count, a phone's own buttons, an open card), and the lesser
// things it then stands on give way until it has gone: the task at hand and the lines under it, a phone's dock, the code
// a friend joins with, a friend's plate. Those are marked in TOWN.off with a fifth value, and keep their ground in it
// while they wait, so that nothing moves into it and nothing jumps. (hGroundTake: ground taken this frame. hGivesWay: was this
// ground taken a frame ago? A frame late, while what took it is still fading in)
// The fifth value says how far a thing is from giving way, and hHudSpot's `hard` how far the one looking for a place may
// go: it passes by whatever is marked `hard` or less. 1: the lesser things above. 2: the squads and the plates of the top
// middle (a raid's count, a boss's bar, a siege, a rift, the work ordered): they wait, whole, for the big words on a phone
// that has no other place for them, and for a question. 3: your wounds, word of a thing done, the fire's words: for a
// question alone, since the day is held while it stands (hAskLay). Unmarked: the map and the buttons under it, a phone's
// own buttons, an open card, which wait for nothing
function hGroundTake(x, y, w, h) { (TOWN.claimN || (TOWN.claimN = [])).push([x, y, w, h]); }
function hGivesWay(x, y, w, h) { return (TOWN.claim || []).some(r => x + 2 < r[0] + r[2] && x + w > r[0] + 2 && y + 2 < r[1] + r[3] && y + h > r[1] + 2); }   // (2: the ground a thing is given is a hair wider than what is drawn on it. Two that only touch by that hair lie on nothing, and neither waits)
// where something w wide stands along the top of the screen: in the middle of it, or, where that would put it over the
// column on the left (the task, the news), as far right as clears that (TOWN.midX: the room between the column and the map)
function hTopMid(w) { const x = round((VS.uw - w) / 2), M = TOWN.midX, P = TOWN.midP; if (P) return round(clamp(x, P[0], max(P[0], P[1] - w))); return M && x < M[0] ? min(M[0], max(x, M[1] - w)) : x; }
// a line of words on a strip of glass, centred at cx
function hStrip(c, cx, y, s, col) { const w = textW(s) + 12, x = round(cx - w / 2); hPlate(c, x, y - 2, w, 12, 'glass'); textC(c, s, cx, y, col || HUI.dim, 1, textS); }
// the big words across the middle: a cast title between two rules of bronze
// (the words proclaimed on a scroll that unrolls from the middle, in ink with a red first letter; under it a seal of wax
// on its two ribbons; what more there is to say, below that)
function hBigWords(c, uw, uh) {
  const B = G.banner, t = B.t, a = clamp(min(t / 25, (230 - t) / 30), 0, 1), { cx, y, sc, tw, sw, sh, sy, subW } = hBannerLay(uw, uh); c.globalAlpha = a;   // (7.3: on a phone, clear of the cards: hBannerAt)
  const g = clamp(t / 24, 0, 1);
  const [sx, , cw] = hScroll(c, cx, sy, sw, sh, 1 - (1 - g) * (1 - g));
  if (cw > 4) { const tx = round(cx - tw / 2), f = B.text[0]; c.save(); c.beginPath(); c.rect(sx, sy, cw, sh); c.clip(); drawText(c, f, tx, y, HUI.inkR, sc); drawText(c, B.text.slice(1), tx + textW(f, sc) + sc, y, HUI.inkP, sc); c.restore(); }
  // (the ribbons first, out from under the seal: crimson, the light down the outer edge of each, their ends cut in a V)
  const by = sy + sh, sr = sc > 1 ? 7 : 5, L = sr + (sc > 1 ? 9 : 6);
  for (const s of [-1, 1]) for (let i = 0; i <= L; i++) {
    const rx = cx + s * (1 + round(i / 3)) - (s < 0 ? 4 : 0); c.fillStyle = HUI.ink; c.fillRect(rx - 1, by + i, 6, 1); if (i === L) continue;
    c.fillStyle = i & 1 ? '#7d1d22' : '#8c2228'; c.fillRect(rx, by + i, 4, 1); c.fillStyle = '#b5444a'; c.fillRect(s < 0 ? rx : rx + 3, by + i, 1, 1);
    if (i === L - 1) { c.fillStyle = HUI.ink; c.fillRect(rx + 1, by + i, 2, 1); }
  }
  hSeal(c, cx, by + 1, sr);
  if (B.live) B.live(B);   // (a banner with a time in it says the time it is now, as the words over the thing do)
  const subs = B.sub ? wrapText(B.sub, subW) : [];   // (4.8: not across the whole screen)
  // (what is said under the scroll stands on a plate of its own: no words straight on the grass)
  { const n = subs.length + (B.red ? 1 : 0) + (B.deed ? 1 : 0); if (n) { let pw = max(0, ...subs.map(l => textW(l))); if (B.red) pw = max(pw, textW(B.red)); if (B.deed) pw = max(pw, textW(B.deed)); hPlate(c, round(cx - pw / 2) - 4, by + L + 1, pw + 8, n * 10 + 3, 'hud'); } }
  subs.forEach((l, i) => textC(c, l, cx, by + L + 4 + i * 10, '#fff', 1, textO));
  if (B.red) textC(c, B.red, cx, by + L + 4 + subs.length * 10, '#ff6b6b', 1, textO);   // (1.6: who fell, in red, on a line of its own)
  if (B.deed) textC(c, B.deed, cx, by + L + 4 + subs.length * 10 + (B.red ? 10 : 0), HUI.gold, 1, textO);   // (a deed won with it, in gold: 68-messages.js)
  c.globalAlpha = 1;
}
// what can be done here, said over the thing itself: a key and the words
// what E would do here; held, its underline fills as the work goes (so nothing hangs over the work itself)
// (6.7) sub: a second line under it, [words, grey]: what a tap or a hold does instead, or why the key's other use is shut
function hPrompt(c, x, y, label, prog, grey, hold, sub) {
  label = hPromptWords(label, hold);   // (5.11: a thing that is held says so: 95-dens.js)
  const k = mobileDevice ? '' : hKeyLetter('use'), kw = k ? textW(k) + 9 : 0, w = textW(label) + 10 + kw, bx = round(x - w / 2), by = round(y);
  hPlate(c, bx, by, w, 13, 'glass'); c.fillStyle = HUI.br[3]; c.fillRect(bx, by + 12, w, 1); if (k) { if (grey) c.globalAlpha = .45; hKeyCap(c, bx + 3, by + 2, k); c.globalAlpha = 1; } textS(c, label, bx + 5 + kw, by + 3, grey ? '#a79c8e' : '#fff1a8');   // (2.11: grey, it says what is wanted first; nothing happens on the key)
  if (prog !== undefined) { const f = round((w - 2) * clamp(prog, 0, 1)); c.fillStyle = HUI.ir[0]; c.fillRect(bx + 1, by + 11, w - 2, 3); c.fillStyle = HUI.gold; c.fillRect(bx + 1, by + 11, f, 3); c.fillStyle = '#fff6d8'; c.fillRect(bx + 1, by + 11, f, 1); }
  if (sub) { const sw = textW(sub[0]) + 8, sx = round(x - sw / 2), sy = by + 15; hPlate(c, sx, sy, sw, 11, 'glass'); drawText(c, sub[0], sx + 4, sy + 2, sub[1] ? '#a79c8e' : '#e9dcc0'); }
}
// (6.7) the second line of the prompt over the thing at hand (15-warden.js hNearPick): a tap, a hold, why not, or what else is here
const hPromptSub = N => N.tap ? ['tap: ' + N.tap, 0] : N.held ? ['hold: ' + N.holdW, 0] : N.off ? [N.off, 1] : N.also ? [N.alsoGrey ? N.also : 'also here: ' + N.also, N.alsoGrey ? 1 : 0] : null;

// (9.10) while the town is open to friends (PLAY TOGETHER, and a message board has answered): its code, under the map by the
// clock, for hosting goes on after the panel is shut. Green while a board answers, grey while none does (nobody new can
// find the town then). A press opens PLAY TOGETHER, where STOP HOSTING is. Returns the height it took of the map's column
// (on a short phone the column ends among the thumbs' own buttons, and in a narrow window the code is wider than the
// column and would reach into the task: there it stands in the nearest place clear of them and of everything else,
// hHudSpot, and takes none of the column)
function hOpenMark(c, uw, y, box) {
  TOWN.codeAt = null; if (!(SIG.role === 'host' && SIG.code && SIG.mode === 'world' && COOP.gcode && (SIG.everOk || SIG.room))) return 0;
  const on = sigReady(), s = 'OPEN TO FRIENDS: ' + COOP.gcode, w = textW(s) + 10, y0 = y; let x = uw - 6 - w;
  { const r = !TOWN.cmdv ? hCardOpen() : null; if (r && x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + 13 > r[1] - 5) return 17; }   // (an open card would cover it: it waits, its place in the column kept)
  { const at = hHudSpot(x, y, w, 13) || hHudSpot(x, y, w, 13, 1); if (at) [x, y] = at; }   // (straight down before to one side)
  if (TOWN.off) TOWN.off.push([x, y, w, 13, 1]); TOWN.codeAt = [x, y, x + w, y + 13, 1];   // (codeAt: the news starts under it. In TOWN.off as one that gives way)
  if (hGivesWay(x, y, w, 13)) return x === uw - 6 - w && y === y0 ? 17 : 0;   // (to the big words, a MORNING card or a question that has no other place: its ground kept)
  hPlate(c, x, y, w, 13, 'hud'); textS(c, s, x + 5, y + 3, on ? HUI.good : HUI.mute); box(x, y, w, 13);
  hit(x, y, w, 13, () => { UI.open = 'coop'; COOP.err = ''; sfx('ui'); }, false, 'btn:open to friends');
  if (inR(x, y, w, 13)) TOWN.tip = [['OPEN TO FRIENDS', HUI.gold], [on ? 'anyone with the code ' + COOP.gcode + ' can join your town' : 'no message board answers just now: nobody new can find your town', on ? HUI.paper : HUI.bad], [(mobileDevice ? 'touch' : 'click') + ': PLAY TOGETHER, where hosting stops', HUI.mute]];
  return x === uw - 6 - w && y === y0 ? 17 : 0;
}

// ---------------- everything written over the world ----------------
// (kept plain, 63-calm.js: no words of advice, no keys, no marks at the edges of the screen pointing the way, no plates
// over foes. What the game needs saying is in the manual, behind the scroll by the map, and how the keys go is on the home
// page, under CONTROLS. The telling comes only with QUEST POPUPS on (SETTINGS.hQuest): the task at hand, word of things
// done, the news, what the fire says, the telling of a raid and the big words; so do the questions nobody asked for,
// 7-raids.js hEnvoy)
function drawTownHud(c) {
  hWaitWatch();   // (6.12: something shut by a press: a stray Escape after it opens no menu. 83-holds.js)
  const S = HS, u = HU.cmd; if (!S || !u) return; const uw = VS.uw, uh = VS.uh, open = !!UI.open, cmd = TOWN.cmdv, mob = mobileDevice, quests = hQuestOn(), asking = !!TOWN.ask && hMsgStage() === 'ask'; TOWN.tip = null; TOWN.tipBox = TOWN.tipFix = TOWN.placeAt = null; TOWN.tipAt = null; TOWN.chatRow = null; let over = false;   // (tipBox: the panel a tip belongs to; tipFix: where a tip must stand. 20-ui.js hTipPlace)
  TEXT_HUSH = HCALM_HUSH;   // (the quiet, explaining lines go unsaid, here and in every panel over it: 63-calm.js)
  const told = f => { TEXT_HUSH = null; try { return f(); } finally { TEXT_HUSH = HCALM_HUSH; } };   // (with QUEST POPUPS on, what is told is told whole: the task, a toast, the news, the telling of a raid, a question, the big words)
  TOWN.need = TOWN.needN; TOWN.needN = null;   // (the price the pointer was over a frame ago: the top bar marks it)
  TOWN.bnr = null;   // (on a phone: the room the cards leave for the big words, measured below)
  TOWN.claim = TOWN.claimN || []; TOWN.claimN = []; TOWN.colR = TOWN.colRN || null;   // (what had the screen for its moment a frame ago, hGivesWay; and what stood in the map's column, hCardRect)
  TOWN.hudR = []; TOWN.goalLab = TOWN.goalTip = null;   // (8.14: every card and plate of this frame)
  if (!hCardUp()) TOWN.repShut = 0;   // (a card told may come up again: it had no room beside an open card, hReportDraw)
  // (an open card stands clear of the rest where the screen has room for that: hCardRect. Where it has not, what the card
  // would lie across waits until it is closed, whole, and is not left half covered: the squads, the task, the town by
  // night, and at a desk your wounds)
  const cardR = !cmd && !open ? hCardOpen() : null, under = (x, y, w, h) => !!cardR && x < cardR[0] + cardR[2] && x + w > cardR[0] && y < cardR[1] + cardR[3] && y + h > cardR[1] - 5;
  const box = (x, y, w, h) => { if (inR(x, y, w, h)) over = true; if (!open) hit(x, y, w, h, () => { }); TOWN.hudR.push([x, y, w, h]); };
  if (UI.open === 'wartable' || UI.open === 'travel') { TOWN.overUi = true; return; }
  hPlaceTick(); hBoxTick();   // (a building carried out of the ledger is put down where the button is let go; from above, a box round squads)
  if (hCalmOpen()) { hCalmPanel(c); TOWN.overUi = true; return; }   // (the settings, the manual, the end of a life: 63-calm.js)
  if (!open) hit(0, 0, uw, uh, hWorldClick);   // (the lowest of all: a press nothing else takes is a press on the world)
  const bh = hTopBar(c, uw, box);
  if (open) { TOWN.overUi = true; return; }   // (a panel stands open over all this: the rest waits, and the panel shows the tip)
  // right: the map of what lies around, in its frame (a press on it: the map), unless it has been put away; by it the
  // settings and the manual. On a phone, the ways to see more under them
  // (the map is square. At a desk its column is as wide as it is; on a phone as wide as the buttons under it need, the map
  // at its right. mh: the map's side)
  const big = uw > 330, side = big ? clamp(uh - bh - (uw < 437 ? 190 : 167), 44, 84) : 60, mw = mob ? (big ? 104 : 70) : side, mx = uw - mw - HUD_M - 2, my = bh + HUD_M + 2, mapOn = hMapOn();
  const lx = mob ? max(HUD_M, touchBarRight() + 4) : HUD_M, dockL = lx + HUD_COLW + HUD_GAP;   // (on a touch screen the pills stand down the left edge: the column on the left starts after them. dockL: where that column's own plates end, which a phone's dock in one row keeps clear of: 35-ledger.js)
  let mh = mob ? (big ? 64 : 52) : side; if (mob && mapOn) { const over = hDockPhoneOver(mx - 2, my + mh + 26, mw + 4, dockL); if (over > 0 && over <= 24) mh -= over; }   // (26: the row of three under the map, 63-calm.js. On a very low phone the map is that much lower, so that the row under it ends over the thumb's buttons: 35-ledger.js)
  // (at a desk, in a low window, the map gives up what a building's card opened under it needs, down to 44: the card then
  // steps aside of the buttons there and lies across nothing: hCardRect. 167: the tallest card, its plaque, and the margins.
  // 190: and those buttons, in a window too narrow for the card to stand beside them)
  const mq = mx + mw - mh;
  const r0 = TOWN.hudR.length;   // (the map's column begins here: what a banner, a card or a question keeps clear of, TOWN.off below)
  if (mapOn) { hPlate(c, mq - 2, my - 2, mh + 4, mh + 4, 'hud'); box(mq - 3, my - 3, mh + 6, mh + 6); hit(mq, my, mh, mh, hMapToggle, false, 'btn:minimap'); hMiniDraw(c, mq, my, mh, mh); }
  const cy = hCalmCorner(c, mx, my, mw, mh, mapOn, box), dockB = mob ? hDockPhone(c, mx - 2, cy, mw + 4, box, dockL) : 0, rx = TOWN.hudR.slice(r0).reduce((m, r) => min(m, r[0]), mx - 3); TOWN.colRN = TOWN.hudR.slice(r0);   // (rx: where that column begins across. A phone's dock may be wider than the map)
  // left: (on a phone, yourself first: your wounds, the squads) and the task at hand, with QUEST POPUPS on
  const gw = min(184, uw - mw - 18 - lx, max(HUD_COLW, rx - HUD_GAP - lx));   // (how wide the wider things of this column are: word of a thing done, the fire's words, the lesser things. No wider than up to a phone's dock where that stands out to the left of the map)
  // (the line you type to a friend, on a phone: under the top bar, where the keyboard leaves it in sight. In the middle,
  // between this column and the map, where a phone held sideways has one: what stands there begins under it, and this
  // column, which has no room to spare there, stays as it is. Where there is no middle, on a phone held upright, at the
  // head of this column, which begins under it while it is open. TOWN.chatRow: where, 98-voices.js hCoChatAt; known
  // before the line is opened, as the box is laid in the very touch that opens it)
  const top0 = max(bh + HUD_M, TOWN.place ? (TOWN.needB || 0) + 3 : 0), midW = mx - 8 - (lx + gw + 4), chatMid = midW >= 90, chat = mob && !!COOP.chatOpen && hCoOn(), chatH = chat ? 13 + HUD_GAP : 0;   // (a building in hand: under the marks of its price, 35-ledger.js)
  if (mob) TOWN.chatRow = chatMid ? [lx + gw + 4, top0, min(200, midW)] : [lx, top0, gw];
  const ly0 = top0 + (chatMid ? 0 : chatH), mTop = chatMid && chat ? top0 + chatH : bh + HUD_M; let ly = ly0;
  if (chat) TOWN.hudR.push([TOWN.chatRow[0], TOWN.chatRow[1], TOWN.chatRow[2], 13, 9]);   // (9: it waits for nothing)
  TOWN.midX = mob ? null : [lx + gw + 4, mx - 8];   // (8.10: the room between the task and the map, where a question stands when it fits: hAskLay)
  // (on a phone your wounds wait, whole, for a question that has no other place, and keep their ground meanwhile: hAskLay.
  // The squads, and the wounded called to arms under them, wait for whatever has their ground: a question, or the big
  // words on a phone too small to have another place for them. stripH: how high they stood when last drawn. vitN: where
  // your wounds are among this frame's plates)
  let vitN = -1;
  if (mob) { vitN = TOWN.hudR.length; if (asking && hGivesWay(lx, ly, HUD_COLW, 43)) TOWN.hudR.push([lx, ly, HUD_COLW, 43]); else hVitals(c, lx, ly, box); ly += 43 + HUD_GAP;
    const rows = hStripRows(), sh = TOWN.stripH;
    if (rows && sh && hGivesWay(lx, ly, hStripW(), sh - 4)) { TOWN.hudR.push([lx, ly, hStripW(), sh - 4]); ly += sh; }
    else if (rows && !under(lx, ly, hStripW(), 13 * rows)) { const y0 = ly; box(lx, ly, hStripW(), 13 * rows); ly += hArmyStrip(c, lx, ly) + 4; ly += hCallDraw(c, lx, ly, false, box); TOWN.stripH = ly - y0; }   // (4.4: under the squads, the wounded called to arms: 80-wounds.js)
    else TOWN.stripH = 0; }
  // (the plates of the top middle: a raid's count, a boss, a siege, a rift, the work ordered. On a phone held upright there is
  // no middle between your wounds and the map: they stand under the squads, as wide as the column is. Nor is there one in a
  // narrow window at a desk, between the task and the map: there they stand at the head of the column, over the task)
  // (they wait too, whole, for whatever has their ground, and keep it: a question that has no other place, hAskLay, or the
  // big words on a phone that has none, hBannerAt. midsH: how high they stood when last drawn)
  const mids = (y, x0, x1) => { const mh = TOWN.midsH; if (mh && hGivesWay(x0, y, x1 - x0, mh - 4)) return mh; let q = y; q += hRaidHud(c, q); q += hBossBar(c, q, x0, x1); q += hSiegeHud(c, q, x0, x1) || hRiftHud(c, q); const h = q + hOrdersHud(c, q, x0, x1) - y; TOWN.midsH = h; return h; };
  const nar = mx - 8 - (lx + gw + 4) < 150, mR = mob ? min(mx - 8, rx - HUD_GAP) : mx - 8;   // (mR: on a phone held sideways the dock may stand in one row, out to the left of the map: they end short of it)
  TOWN.midP = nar ? [lx, mR] : mob ? [lx + gw + 4, mx - 8] : null; if (nar) { const h = mids(ly, lx, mR); if (h) TOWN.hudR.push([lx, ly, mR - lx, h]); ly += h; }
  // (the task at hand and the lines under it are the lesser things of this column. They give way, whole, to the big
  // words, a MORNING card or a question that has no other place, and keep their ground meanwhile (hGivesWay); and on a
  // phone, one that would lie under a thumb's own button, at the foot of a column that a raid's count has pushed down,
  // is left out until there is room again. So is one at a desk that would reach down to the squads at the bottom left,
  // in a low window where a boss's bar and a siege stand at the head of the column: stackU)
  // (more: what comes to stand under them this frame, word of a thing done, and on a phone the fire's words. Where they
  // and it have not the room together, over the squads at a desk, or over a thumb's own button on a phone with no
  // middle to tell it in (midT), the lesser thing is left out while it stands. sayU: at a desk the fire's words stand
  // over the squads in a narrow window, where they stood a frame ago (sayR): a lesser thing that would reach down to
  // them is left out too. toastFull: word of a thing done that has no room even so, with them out, is not drawn, and
  // waits until it has: 68-messages.js reads it at its next tick)
  const midT = mx - 8 - (lx + gw + 4) >= 120, tell0 = quests && HUI.toasts.length ? hToastH0(HUI.toasts[0], gw) : 0;
  TOWN.toastFull = !!tell0 && (mob ? !midT && touchRects().some(q => q[0] < lx + gw && q[0] + q[2] > lx && q[1] < ly + tell0 && q[1] + q[3] > ly) : !!TOWN.leftTop && ly + tell0 > TOWN.leftTop - HUD_GAP);
  const tellH = quests && !(mob && midT) && !TOWN.toastFull ? hToastH(gw) : 0, more = (tellH ? tellH + HUD_GAP : 0) + (quests && mob && !midT && G.sayCur && !G.dialog && !cardR ? wrapText(G.sayCur.text, min(304, gw) - 26).length * 9 + 14 : 0);
  const stackU = h => !mob && !!TOWN.leftTop && ly + h + more > TOWN.leftTop - HUD_GAP, sayU = h => !mob && !!TOWN.sayR && TOWN.sayR[0] < lx + gw + HUD_GAP && ly + h > TOWN.sayR[1] - HUD_GAP;
  const softY = ly, softN = TOWN.hudR.length, thumbU = h => mob && touchRects().some(q => q[0] < lx + gw && q[0] + q[2] > lx && q[1] < ly + h + more && q[1] + q[3] > ly);
  const lesser = (h, draw) => { if (thumbU(h) || stackU(h) || sayU(h)) return 0; if (hGivesWay(lx, ly, gw, h)) TOWN.hudR.push([lx, ly, gw, h]); else draw(); return h; };
  if (quests && !TOWN.place && gw > 90) { const chk = cardR || mob || TOWN.claim.length || stackU(160) || !!TOWN.sayR, gh0 = chk ? hQuestTrack(c, lx, ly, gw, box, 1) : 1;
    if (gh0 && !(cardR && under(lx, ly, gw, gh0))) { const gh = chk ? lesser(gh0, () => told(() => hQuestTrack(c, lx, ly, gw, box))) : told(() => hQuestTrack(c, lx, ly, gw, box)); if (gh) ly += gh + HUD_GAP; } }
  if (quests) {   // (with QUEST POPUPS on, under the task: what the town does by night, a road open through the palisade. 91-builders.js, 7-raids.js)
    const N = !cmd && !TOWN.place && gw > 90 && !under(lx, ly, gw, 12) ? hNightWords() : null; if (N && lesser(12, () => { const s = fitText(N[0], gw - 8), w = gw; hPlate(c, lx, ly, w, 12, 'hud'); drawText(c, s, lx + 4, ly + 3, '#b9c4f0'); box(lx, ly, w, 12); if (inR(lx, ly, w, 12)) TOWN.tip = [['THE TOWN BY NIGHT', HUI.gold, HUI_IC.moon], ...N[1].flatMap(l => wrapText(l, 200).map(q => [q, HUI.paper]))]; })) ly += 12 + HUD_GAP;
    const R = !cmd && !TOWN.place && gw > 90 && !under(lx, ly, gw, 12) ? hRoadOpenLine() : null; if (R) { const L = wrapText(R[0], gw - 8), w = gw, h = L.length * 9 + 3; if (lesser(h, () => { hPlate(c, lx, ly, w, h, 'hud', '#e2483b'); L.forEach((l, i) => drawText(c, l, lx + 4, ly + 3 + i * 9, '#ffb0a6')); box(lx, ly, w, h); if (inR(lx, ly, w, h)) TOWN.tip = R[1].flatMap(([l, col], i) => i ? wrapText(l, 200).map(q => [q, col]) : [[l, col]]); })) ly += h + 4; }
  }
  for (let i = softN; i < TOWN.hudR.length; i++) TOWN.hudR[i][4] = 1;   // (marked as ones that give way: hHudSpot's `hard` passes them by)
  const lyS = ly, hardN = TOWN.hudR.length;   // (the foot of what stays in the column: word of something done and the fire's words come and go under it)
  // (on a phone held sideways the foot of the column is down among the thumbs' own buttons: word of something done, and
  // the fire's words, stand in the middle then, under the plates there, where the middle is wide enough to read them in.
  // thumbs: something so high at the column's foot would be under one. 60 is as tall as a toast gets)
  const mroom = mx - 8 - (lx + gw + 4), thumbs = h => mob && mroom >= 120 && touchRects().some(q => q[0] < lx + gw && q[0] + q[2] > lx && q[1] < ly + h && q[1] + q[3] > ly), sayH = w => wrapText(G.sayCur.text, w - 26).length * 9 + 10, tMid = thumbs(60);
  let tb = quests && !tMid && !TOWN.toastFull ? told(() => hToastDraw(c, lx, ly, gw)) : null; if (tb) { box(tb[0], tb[1], tb[2] - tb[0], tb[3] - tb[1]); ly += tb[3] - tb[1] + HUD_GAP; }   // (word of something done, one at a time: 68-messages.js)
  let sayAt = null, sMid = false; if (quests && mob && G.sayCur && !G.dialog && !cardR) { const sw = min(304, gw), sh = sayH(sw); sMid = thumbs(sh); if (!sMid) { sayAt = [lx, ly, sw]; ly += sh + 4; } }   // (on a phone the fire's words stand in the column)
  // (what stands over the world this frame, for whatever comes after to keep clear of (hHudSpot): the map's column, the
  // column on the left, the stack at the bottom left as it was last drawn, an open card, a phone's own buttons; then the
  // plates of the top middle, and the code a friend joins with)
  const off = TOWN.off = TOWN.hudR.slice(r0), cw0 = max(gw, mob ? HUD_COLW : 0);   // (the column in three: what stands over the task; the task and its lines, which give way; what comes and goes under them)
  // (how far each is from giving way, over hGroundTake. 2: the squads, the wounded called to arms, the plates of the top
  // middle. 3: your wounds, word of a thing done, the stack at the bottom left. The map's column and a phone's own
  // buttons are not marked, and wait for nothing: hHudSpot)
  for (let i = TOWN.colRN.length; i < off.length; i++) if (!off[i][4]) off[i] = [off[i][0], off[i][1], off[i][2], off[i][3], i === vitN - r0 || i >= hardN - r0 ? 3 : 2];
  const vB = mob ? min(ly0 + 43 + HUD_GAP, softY) : ly0;   // (on a phone the head of the column is your wounds, and under them the squads)
  if (vB > ly0) off.push([lx, ly0, cw0, vB - HUD_GAP - ly0, 3]); if (softY - HUD_GAP > vB) off.push([lx, vB, cw0, softY - HUD_GAP - vB, 2]); if (lyS - HUD_GAP > softY) off.push([lx, softY, cw0, lyS - HUD_GAP - softY, 1]); { const sT = sayAt ? sayAt[1] : ly; if (sT - HUD_GAP > lyS) off.push([lx, lyS, cw0, sT - HUD_GAP - lyS, 3]); if (sayAt) off.push([lx, sT, sayAt[2], ly - 4 - sT, 2.5]); }   // (the fire's words on a phone are marked 2.5: the big words keep clear of them where they can, and where they cannot the fire's words wait under them: hBannerAt)
  if (!mob && TOWN.leftTop) off.push([HUD_M, TOWN.leftTop, HUD_COLW, uh - TOWN.leftTop, 3]); if (cardR) off.push([cardR[0], cardR[1] - 5, cardR[2], cardR[3] + 5]); for (const q of touchRects()) off.push(q);
  TOWN.colB = [lyS - HUD_GAP, lx + max(gw, mob ? HUD_COLW : 0), max(cy - 5, dockB), rx];   // (the foot of each column and where it ends across: an open card stands under them where it can, hCardRect)
  const o0 = off.length; hOpenMark(c, uw, mob ? dockB + HUD_GAP : cy, box);   // (hosting: the code a friend joins with. Under it, a friend's card: 98-together.js)
  const coR = off.slice(o0), coB = coR.reduce((m, r) => r[0] + r[2] > rx ? max(m, r[1] + r[3]) : m, 0);
  // (at a desk the fire's words stand at the foot of the screen, and are placed after all this: where they stood a frame ago
  // is marked here as a lesser thing, 1. The big words, a MORNING card and a question keep clear of them where there is a
  // place clear of everything, and where there is none the fire's words wait under them, whole: sayG, hGivesWay. They
  // were not marked at all, and the big words came to stand across them in a low window. Marked only once they have
  // stood: where the fire begins to speak under big words already up, its words wait from the first and those do not move)
  if (!mob && quests && G.sayCur && !G.dialog && TOWN.sayG) off.push([TOWN.sayG[0], TOWN.sayG[1], TOWN.sayG[2], TOWN.sayG[3], 1]);   // (coR: the code and each friend's plate. coB: the foot of those, where they stand in the map's column: the big words on a phone go under it)
  // middle: a raid on its way, and whatever great thing is near (34-grimoire.js); with QUEST POPUPS on, the telling of the
  // last raid and the news. While a building is in hand, the buttons it needs (35-ledger.js hPlaceBtns)
  { const rh = nar ? 0 : mids(mTop, lx + gw + 4, mx - 8);
    const rb = quests ? told(() => hReportDraw(c, mTop + HUD_GAP + rh, box)) : null;   // (the telling of the last raid)
    TOWN.midBot = rh ? mTop + rh : 0;
    if (rh) TOWN.hudR.push([lx + gw + 4, mTop, mx - 8 - (lx + gw + 4), rh]);   // (on a phone held sideways too: an arrow at the screen's edge toward a friend wrote their name across the work that is ordered, 84-rifts.js hEdgeSign)
    if (rh) off.push([lx + gw + 4, mTop, mx - 8 - (lx + gw + 4), rh - 4, 2]);
    if (quests && tMid) { const tw = min(gw, mx - 8 - (lx + gw + 4)), th = HUI.toasts.length ? hToastH0(HUI.toasts[0], tw) : 60, at = hHudSpot(lx + gw + 4, mTop, tw, th, 1) || [lx, lyS];   // (th: as high as this one is, laid that wide. It was 60, taken for the tallest there is, and one of six lines is 78 in a middle 130 wide: its foot lay across a phone's dock)
    tb = told(() => hToastDraw(c, at[0], at[1], at[0] === lx ? gw : tw)); if (tb) { box(tb[0], tb[1], tb[2] - tb[0], tb[3] - tb[1]); off.push([tb[0], tb[1], tb[2] - tb[0], tb[3] - tb[1]]); } }
    if (sMid) { const sw = min(304, gw, mroom), at = hHudSpot(lx + gw + 4, mTop, sw, sayH(sw), 1); sayAt = at ? [at[0], at[1], sw] : [lx, ly, min(304, gw)]; if (at) off.push([at[0], at[1], sw, sayH(sw), 2.5]); }   // (and known to what is placed after them, as they are in the column: the big words' lines lay across them)
    const ph = TOWN.place ? hPlaceBtns(c, uw, nar ? ly : max(mTop + rh, (TOWN.needB || 0) + 3), box) : null;
    if (mob) TOWN.bnr = { l: lx + gw + 4, r: mx - 8, x0: lx, mx0: mx - 3 - HUD_GAP, lb: ly, rb: max(dockB, coB), top: mTop + rh };   // (7.3: the big words keep clear of the two columns: hBannerAt. mx0: where the map's own column begins)
    if (quests) { const room = !hMsgEarly() || (hMsgBannerUp() ? 1 : 0) + (G.sayCur ? 1 : 0) + (tb ? 1 : 0) < BALANCE_CONFIG.msg.layers, ab = TOWN.ask && hMsgStage() === 'ask' ? hAskLay(uw, uh).box : null; HMSG.feedOn = room && TOWN.feed.some(f => f.t < hFeedLife(f)) ? 1 : 0;
      if (room) told(() => hFeedDraw(c, lx + 3, ly + 2, max(gw - 6, 120), [hBannerBox(uw, uh), rb, ph, ab, TOWN.codeAt, TOWN.sayR, cardR ? [cardR[0], cardR[1] - 5, cardR[0] + cardR[2], cardR[1] + cardR[3], 1] : null, ...[...TOWN.colRN, ...coR].map(r => [r[0] - 2, r[1], r[0] + r[2], r[1] + r[3], 1])], (mob ? uh : TOWN.leftTop || uh) - 4)); }   // (the news, below a question and the rest, never under them, nor under the fire's words where those stood a frame ago: sayR. Nor on the map's column, where a line laid wider than this column would reach it: colRN; nor on a friend's plate under it, coR, which a line as wide as its words lay across on a phone. leftTop: the top of what stands at the bottom left, as last drawn)
    else HMSG.feedOn = 0; }
  // bottom left: yourself, and over your wounds the squads
  if (!mob) { const vy = uh - HUD_M - 43, rows = hStripRows(), sy = rows ? vy - 13 * rows - HUD_GAP : vy; let ty = sy;
    if (asking && hGivesWay(HUD_M, sy, HUD_COLW, uh - sy)) TOWN.vitHid = 0;   // (they wait, whole, for a question that has no other place, as they do for a card: hAskLay. The day is held while it stands, so no blow lands meanwhile)
    else if (!under(HUD_M, sy, HUD_COLW, uh - sy)) { TOWN.vitHid = 0; hVitals(c, HUD_M, vy, box); if (rows) { box(HUD_M, sy, hStripW(), 13 * rows); hArmyStrip(c, HUD_M, sy); ty = sy - (hCallDraw(c, HUD_M, sy - 2, true, box) ? 17 : 0); } }
    // (they wait for a card that has their place: but not through a fight. A blow that lands while they wait shuts the
    // card, and they are back. vitHid: the tick from which a blow counts)
    else if (!TOWN.vitHid) TOWN.vitHid = HU.t + 1;
    else if (HU.cmd && (HU.cmd.hurtT | 0) >= TOWN.vitHid) { hCardShut(); TOWN.vitHid = 0; }
    TOWN.leftTop = ty; }
  // bottom middle: the orders (in the view from above), or the card of what is chosen. (foot: the lowest line clear of them)
  let foot = uh - HUD_M;
  if (cmd) { const n = HITS_NEXT.length, r = hCmdBar(c); hUnder(n, r[0], r[1], r[2], r[3]); TOWN.hudR.push([r[0], r[1], r[2], r[3]]); if (inR(r[0], r[1], r[2], r[3])) over = true; foot = r[1] - 10; hBoxDraw(c); }
  else if (TOWN.sel) { hCard(c, box); const r = hCardRect(hCardHh(TOWN.sel)); if (!mob) foot = min(foot, r[1] - 9); }
  else if (cardR) { box(cardR[0], cardR[1], cardR[2], cardR[3]); if (!mob) foot = min(foot, cardR[1] - 9); }   // (the card you give a friend from: drawn with their plates, 98-together.js, and its ground known already to what is drawn before it)
  if (quests) told(() => hAskDraw(c, box)); else hAskDraw(c, box);   // (a question: one you asked for, or with QUEST POPUPS on, one that came. 7-raids.js hAsk)
  // with QUEST POPUPS on, what the fire says: a plate under a line of ember, the words coming as they are spoken
  if (quests && G.sayCur && !G.dialog && !(mob && cardR)) {
    const s = G.sayCur, sayY = x => (x < HUD_M + HUD_COLW + HUD_GAP ? min(foot, (TOWN.leftTop || uh) - HUD_GAP) : foot); let w = sayAt ? sayAt[2] : min(304, uw - 30), lines = wrapText(s.text, w - 26), h = lines.length * 9 + 10, sx = sayAt ? sayAt[0] : max(round((uw - w) / 2), min(HUD_M + HUD_COLW + HUD_GAP, uw - w - HUD_M)), sy = sayAt ? sayAt[1] : sayY(sx) - h, left = floor(s.t / 1.4);   // (on a phone: in the column under the task, not over it. In a window too narrow for them to stand beside your wounds and the squads: over those)
    // (at a desk they keep clear of the map's column too, and of what stands under it, the code a friend joins with and each
    // friend's plate: in a low window that column comes down to where they stand. Where they would reach into it they stand
    // to the left of it, and where the window is too narrow for that, in shorter lines)
    if (!sayAt) for (let n = 0; n < 4; n++) { const hitR = [...TOWN.colRN, ...coR].filter(r => sx < r[0] + r[2] + HUD_GAP && sx + w > r[0] - HUD_GAP && sy < r[1] + r[3] + HUD_GAP && sy + h > r[1] - HUD_GAP); if (!hitR.length) break;
      const xr = min(...hitR.map(r => r[0])) - HUD_GAP; if (xr - w < HUD_M) { w = max(96, xr - HUD_M); lines = wrapText(s.text, w - 26); h = lines.length * 9 + 10; } sx = max(HUD_M, xr - w); sy = sayY(sx) - h; }
    // (where they would lie on a question they wait for it, whole, and are said from their start once it is answered. Their
    // clock is put back here, as the question takes the screen, and not by the next tick of the messages: nothing ticks
    // while a question holds the day, and the frame after the answer may be drawn before its tick. sayR: where they stand,
    // for the news to keep clear of a frame on)
    const ab = asking ? hAskLay(uw, uh).box : null, shut = !!ab && sx < ab[2] + 2 && sx + w > ab[0] - 2 && sy < ab[3] + 2 && sy + h > ab[1] - 2;
    // (and so they wait for the big words or a MORNING card that has their ground, on a screen with no room for both: whole,
    // their own ground kept, sayG, so that nothing moves into it and what has the screen does not jump)
    const under = !shut && hGivesWay(sx, sy, w, h); if (shut || under) s.t = 0; TOWN.sayR = shut || under ? null : [sx, sy, sx + w, sy + h, 1];
    // (at a desk, a lesser thing of the column drawn this frame where they would stand: they are drawn from the next, when
    // it has stepped back for them: sayU)
    const wait = !sayAt && lyS > softY && sx < lx + gw + HUD_GAP && sy < lyS && sy + h > softY;
    if (!shut && !wait && !under) { TOWN.sayK = s; if (sayAt) box(sx, sy, w, h); else TOWN.hudR.push([sx, sy, w, h]);
      c.globalAlpha = clamp((s.text.length * 1.4 + 190 - s.t) / 30, 0, 1); hPlate(c, sx, sy, w, h, 'hud', HUI.ember); c.drawImage(HUI_IC.fire, sx + 5, sy + 5);
      lines.forEach((l, i) => { if (left <= 0) return; drawText(c, l.slice(0, left), sx + 17, sy + 6 + i * 9, '#fff1a8'); left -= l.length + 1; }); c.globalAlpha = 1; }
    TOWN.sayG = !shut && TOWN.sayK === s ? [sx, sy, w, h] : null;   // (sayK: these words have stood, and so keep their ground while they wait)
  } else TOWN.sayR = TOWN.sayG = TOWN.sayK = null;
  if (quests && G.banner && G.banner.t >= 0 && hMsgStage() === 'banner') { told(() => hBigWords(c, uw, uh)); const [bx, by, room, , lw] = hBannerAt(uw, uh), Z = hBannerSize(G.banner, room, lw), x0 = round(bx - Z.w / 2); for (const p of Z.parts || [[0, 0, Z.w, Z.h]]) hGroundTake(x0 + p[0] - 1, by - Z.up + p[1] - 1, p[2] + 2, p[3] + 2); }   // (4.8: one thing at a time: 68-messages.js. The ground they take: the lesser things under them give way, hGivesWay. A hair wider than the scroll and its lines are drawn, as hGivesWay takes ground to be: it was their own size, and a friend's plate or the code two dots under a corner of them did not step back)
  if (HARMY.wheel) hWheelDraw(c);   // (4.6: the wheel of orders over everything but the tip, while Q is held)
  // under the mouse: a lot not yet chosen, or where a building in hand would go (its name, and no more: 20-ui.js hTipDraw)
  if (!TOWN.tip && !over && !HARMY.wheel && !(TOWN.ask && TOWN.place)) {
    const hk = TOWN.hoverKey;
    if (TOWN.place && (hk || TOWN.place.k !== 'gate')) { TOWN.tip = hPlaceTip(hk); TOWN.tipFix = TOWN.placeAt; }
    else if (hk === 'gw' || hk === 'ge') { if (hk !== TOWN.sel) { const g = hGateOf(hk === 'gw' ? -1 : 1); TOWN.tip = [[g.lv ? HGATE[g.lv].n : 'THE ' + (hk === 'gw' ? 'WEST' : 'EAST') + ' ROAD', HUI.gold]]; } }
    else if (hk && hk !== TOWN.sel) { const L = S.lots[hk], i = hKeyI(hk); TOWN.tip = hk === '0p' ? [[HFIRE[S.fire].n, HUI.ember, HUI_IC.fire]] : abs(i) > hReach() ? null : L ? hLotTip(hk, L) : [[hKeyRow(hk) === 's' ? 'OPEN GROUND' : S.ruins[hk] ? 'OLD WALLS' : 'EMPTY PLOT', '#fff1a8', HUI_IC.hammer]]; }
  }
  TOWN.overUi = over; if (TOWN.tip && !HARMY.wheel && (!mob || mouse.held)) hTipDraw(c, TOWN.tip);   // (on a touch screen: only while a finger is down)
}
// what a lot is, said in a few lines
function hLotTip(key, L) {
  const D = HB[L.k], d = L.lv ? hDef(L) : D.lv[0], out = [[d.n, HUI.gold], ['level ' + max(L.lv, 0) + ' of ' + D.lv.length, HUI.dim]];
  if (L.up) { out.push(['going up: ' + round(L.b * 100) + '%', HUI.paper], hSiteWord(key)); if (G.dn <= .3 && !hBldLit(key)) out.push(['your own hands count at any hour', HUI.mute]); }   // (who is at it, or why nobody is: 91-builders.js)
  else if (hJob(D) && L.lv > 0) { const n = hWorkers(key), r = hLotRes(L); out.push([n + ' at work: ~' + round(hLotDay(L, n)) + ' ' + r + ' a day', n ? HRES_COL[r] : HUI.bad, HICON[r]]); if (L.short && n) out.push(['idle: nothing to work with', HUI.bad]); }
  return out;
}

// ---------------- the card of the chosen lot ----------------
const HCARD = { h: 116, ftab: 0, stab: 0 };
// the card that is open, where it stands: a building's, or the one you give a friend from (98-together.js hCoGiveRect).
// That is a card like a building's: one at a time, in a card's place, and whatever waits for a card waits for it (your
// squads and wounds in a narrow window, the code, a friend's plate, the big words, a phone's own buttons). It stood by
// the friend's plate instead, across a building's card, the squads and the code, and on a small phone under the thumbs'
// own buttons, where its buttons could not be pressed
function hCardOpen() { return TOWN.sel ? hCardRect(hCardHh(TOWN.sel)) : hCoGiveRect(); }
function hCardUp() { return !!TOWN.sel || hCoGiveOn(); }
function hCardShut() { TOWN.sel = null; TOWN.razeAsk = null; HCO.give = null; }
// (ww: a card narrower than a building's)
function hCardRect(hh, ww) {
  const uw = VS.uw, uh = VS.uh, w = min(uw - 12, ww || 368), h = hh || HCARD.h, mob = mobileDevice, left = mob ? 0 : 172, x = uw - left - 8 >= w ? round(left + (uw - left - w) / 2) : round((uw - w) / 2);
  // (on a computer: at the foot of the screen. In a window too narrow for it to stand beside your wounds and the squads
  // there, over them, where that leaves it clear of the task and the map: TOWN.colB, drawTownHud)
  // (and a tall one in a low window, whose head would stand in the foot of the map's column: as much lower as clears it)
  const C = TOWN.colB || [0, 0, 0, uw], top = max(x < C[1] ? C[0] : 0, x + w > C[3] ? C[2] : 0) + HUD_GAP + 5, low0 = min(uh - 27, TOWN.dockTop || uh) - h - 9, low = max(low0, min(top, uh - HUD_M - h)), up = (TOWN.leftTop || uh) - HUD_GAP - h;
  const r = [x, mob ? max(44, min(max(round(uh * .5 - h / 2), top), uh - HUD_M - h)) : x < HUD_M + HUD_COLW + HUD_GAP && up < low && up >= top ? up : low, w, h];   // (on a phone: in the middle, or as much lower as clears your squads, the task and the map's column)
  // (and where even so it would stand on a button under the map, or on a phone's dock: those are for the hand, and do
  // not wait for a card. It stands aside from them, as far as clears them, where that keeps it on the screen and off a
  // phone's own buttons. TOWN.colR: the map's column as it was drawn a frame ago)
  const M = TOWN.colR; if (M) { const on = (a, q, up) => a < q[0] + q[2] && a + w > q[0] && r[1] - up < q[1] + q[3] && r[1] + h > q[1], hitQ = M.filter(q => on(x, q, 0)); if (hitQ.length) { const nx = hitQ.reduce((m, q) => min(m, q[0]), uw) - HUD_GAP - w; if (nx >= HUD_M && !M.some(q => on(nx, q, 0)) && !touchRects().some(q => on(nx, q, 5))) r[0] = nx; } }   // (up: the plaque of its name stands 5 over the card, in its middle, far from that column once the card has stepped aside)
  return r;
}
function hCard(c, box) {
  const S = HS, key = TOWN.sel; if (!key) return; const i = hKeyI(key), far = abs(i) > hReach(), [x, y, w, h] = hCardRect(hCardHh(key)), L = S.lots[key];   // (the barracks' is taller: 81-muster.js)
  const title = key === 'gw' || key === 'ge' ? 'THE ' + (key === 'gw' ? 'WEST' : 'EAST') + ' ROAD' : key === '0p' ? 'THE HEARTH' : abs(i) > hReach() ? 'BEYOND THE LIGHT' : !L ? (key === HKEEP ? hKeepNm().toUpperCase() + "'S GROUND" : hKeyRow(key) === 's' ? 'OPEN GROUND' : S.ruins[key] ? 'OLD WALLS' : 'EMPTY PLOT') : L.up ? HB[L.k].lv[L.lv].n : hDef(L).n;
  hPlate(c, x, y, w, h, 'panel', L && L.fire ? '#ff6b6b' : key === '0p' ? HUI.ember : null); box(x, y - 5, w, h + 5); TOWN.tipBox = { x, y: y - 5, w, h: h + 5 }; hPlaque(c, x + w / 2, y - 5, title, { col: L && L.fire ? '#ffd0c8' : undefined });
  if (key === 'gw' || key === 'ge') hCardGate(c, x, y, w, h, key === 'gw' ? -1 : 1);
  else if (key === '0p') hCardFire(c, x, y, w, h);
  else if (far) {   // (a short card: when this ground is lit, and the way to the fire)
    const lv = min(HFIRE.length - 1, abs(i)); c.drawImage(HUI_IC.lock, x + 12, y + 11);
    drawText(c, 'The fire does not reach this far.', x + 22, y + 10, HUI.dim);
    hTextFit(c, 'It is lit when the fire is ' + hFireStep(lv).toLowerCase() + '.', x + 22, y + 20, w - 50, HUI.text);
    const lab = 'TO THE HEARTH'; hBtn(c, x + 12, y + h - 20, textW(lab) + 26, 14, lab, () => { TOWN.sel = '0p'; TOWN.razeAsk = null; sfx('ui'); }, { icon: HUI_IC.fire, main: 1, tag: 'btn:to hearth', tip: [['THE HEARTH', HUI.ember, HUI_IC.fire], ['its card: what raising it costs, and what it needs', HUI.dim]] });
  }
  else if (!L) hCardBuild(c, x, y, w, h, key);
  else hCardLot(c, x, y, w, h, key, L);
  hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); });
}
// what could be raised here: a tile for each kind, the ones not yet in reach dimmed and locked. The keep's ground takes
// the keep alone, and no lot of the street takes it; the craft's buildings are not offered until some of the craft is known
function hCardBuild(c, x, y, w, h, key) {
  const row = hKeyRow(key), keep = key === HKEEP, ruin = HS.ruins[key];
  const kinds = keep ? ['keep'] : Object.keys(HB).filter(q => HB[q].row === row && q !== 'keep' && !hWitWhy(q)).sort((a, b) => HB[a].fire - HB[b].fire);
  drawText(c, keep ? 'the ground behind the fire, kept for a hall of your own' : ruin ? 'build here and its stone is yours' : 'what will stand here?', x + 10, y + 8, HUI.dim);
  const per = 5, pages = ceil(kinds.length / per), pg = TOWN.bpage = clamp(TOWN.bpage | 0, 0, pages - 1), shown = kinds.slice(pg * per, pg * per + per);
  if (pages > 1) { const px = x + w - 72; hBtn(c, px, y + 6, 13, 11, '<', () => { TOWN.bpage = (pg + pages - 1) % pages; sfx('ui'); }); hPips(c, px + 17, y + 10, pages, pg + 1, HUI.gold, { s: 3, gap: 2 }); hBtn(c, px + 19 + pages * 5, y + 6, 13, 11, '>', () => { TOWN.bpage = (pg + 1) % pages; sfx('ui'); }); }
  const cw = min(70, floor((w - 16) / per)), x0 = x + round((w - cw * shown.length) / 2);
  shown.forEach((kind, j) => {
    const D = HB[kind], d0 = D.lv[0], why = hWhyNot(key, kind), lock = HS.fire < D.fire, bx = x0 + j * cw + 1, by = y + 21, bw = cw - 4, bh = h - 28, hv = inR(bx, by, bw, bh);
    hPlate(c, bx, by, bw, bh, 'inset'); if (hv && !why) { c.fillStyle = 'rgba(255,211,90,.09)'; c.fillRect(bx, by, bw, bh); c.fillStyle = HUI.gold; c.fillRect(bx, by, bw, 1); }
    c.globalAlpha = lock ? .3 : why ? .55 : 1; hThumb(c, hearthSprite(kind, 1, 3), bx + 3, by + 4, bw - 6, 40); c.globalAlpha = 1;
    if (lock) { c.drawImage(HUI_IC.lock, bx + bw / 2 - 2, by + 20); }
    const nm = d0.n; textC(c, nm, bx + bw / 2, by + 48, lock ? HUI.mute : why ? HUI.dim : HUI.text, min(1, (bw - 4) / textW(nm)), drawText);
    if (lock) textC(c, 'fire ' + D.fire + '/' + (HFIRE.length - 1), bx + bw / 2, by + 60, HUI.mute, 1, drawText); else hCostRow(c, d0.c, round(bx + bw / 2), by + 60, true);
    if (D.one && Object.values(HS.lots).some(q => q.k === kind)) { c.drawImage(HUI_IC.tick, bx + bw - 9, by + 3); }
    if (hv) hNeedOn(d0.c);
    if (hv) TOWN.tip = [[d0.n, HUI.gold, HUI_IC.hammer], ...wrapText(D.d, 200).map(l => [l, HUI.paper]), ...(hJob(D) ? [[D.res ? 'brings in ' + D.res : 'makes ' + D.make.map(m => m.out).join(', '), D.res ? HRES_COL[D.res] : HRES_COL[D.make[0].out]]] : []), [why || 'takes ' + d0.t + 's alone, less with idle hands. ' + D.lv.length + ' levels', why ? HUI.bad : HUI.mute]];
    hit(bx, by, bw, bh, () => { hBuild(key, kind); }, false, 'btn:build ' + kind);
  });
}
// a building: its picture and level, then what it does (and the hands it takes), then raise it, or take it down
function hCardLot(c, x, y, w, h, key, L) {
  const S = HS, D = HB[L.k], d = L.lv > 0 ? hDef(L) : D.lv[0], N = L.lv > 0 && !L.up ? hNext(L) : null, s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed);
  // the picture, in its frame, and the levels under it
  const pw = 74; hPlate(c, x + 8, y + 9, pw, h - 30, 'inset'); hCardPic(c, s, x + 11, y + 12, pw - 6, h - 37);   // (on its ground, under the sky: 92-people.js)
  { const n = D.lv.length, pw2 = n * 6 - 2; hPips(c, x + 8 + round((pw - pw2) / 2), y + h - 16, n, L.lv, HUI.gold, { next: L.up }); }
  const tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21; let ly = y + 9;
  { const st = L.fire ? 'ON FIRE' : L.up ? 'GOING UP' : D.lv.length > 1 ? 'LEVEL ' + L.lv + ' OF ' + D.lv.length : '', col = L.fire ? '#ff6b6b' : L.up ? HUI.sky : HUI.dim; drawText(c, st, tx, ly, col); const nx = L.lv < D.lv.length ? 'next: ' + D.lv[L.lv].n.toLowerCase() : 'the last of its line', room = ((L.k === 'forge' || L.k === 'sawmill') && L.lv > 0 && !L.up ? x + w - 111 : tx + tw) - tx - textW(st) - 6; if (!L.up && !L.fire && textW(nx) <= room) drawText(c, nx, tx + textW(st) + 6, ly, HUI.mute); ly += 12; }   // (5.7: never the name of its line, which the BUILD list does not use. 8.3: nor under the WORK and ARMS a forge has at its top right)
  // a forge has two faces: its work, and what it makes for your own hands
  const arms = (L.k === 'forge' || L.k === 'sawmill') && !L.up && !L.fire && L.lv > 0, saw = L.k === 'sawmill', tab = arms ? (saw ? HCARD.stab : HCARD.ftab) | 0 : 0;
  if (arms && saw) hCardSawTabs(c, x, y, w, tab);   // (4.7: the saw pit's two faces, its work and the siege toolkit: 86-siege-tools.js)
  else if (arms) { const ready = hArmsList().some(o => !o.why); ['WORK', 'ARMS'].forEach((t, i) => { const bx = x + w - 21 - (2 - i) * 43; hBtn(c, bx, y + 6, 41, 11, t, () => { HCARD.ftab = i; sfx('ui'); }, { on: tab === i, tag: 'btn:forge ' + t, tip: i ? [['ARMS', HUI.gold, HUI_IC.sword], ['blades, coats, a shield, fire pots and tools for your own hands', HUI.dim]] : [['WORK', HUI.gold, HUI_IC.hammer], ['the smiths: their hands and what they make', HUI.dim]] }); if (i && ready && tab !== 1 && (G.time >> 4) & 1) { c.fillStyle = HUI.gold; c.fillRect(bx + 36, y + 8, 2, 2); } }); }
  if (L.up) {
    hBar(c, tx, ly, tw - 8, 5, L.b, HUI.gold, { shine: 1, ticks: 4 }); ly += 11; const [ws, wc] = hSiteWord(key), left = hWorkLeft(key), on = hSiteOn(key);   // (52-works.js, 91-builders.js)
    drawText(c, fitText(ws, tw), tx, ly, wc); ly += 10;
    drawText(c, fitText(left > 0 ? hBuildLeftWords(key, left) : !on ? 'a full crew raises it in ' + hSecsWord(hWorkFull(L.k, L.lv)) : G.dn <= .3 ? (hBldLit(key) ? 'the builders come by lamplight. stand by it to build' : 'a lamp by it would light it. stand by it to build') : 'stand by it to build, or free hands from a trade', tw), tx, ly, HUI.mute);
    if (L.k === 'barracks') hCardYardUp(c, tx, ly + 11, tw, L);   // (8.2: raised, the yard trains on, and its row stays; the first time up, when it will: 6-army.js)
    hQueueBtns(c, tx, by, x + w - 80 - tx, key);   // (SOONER, and the whole line in TOWN: 91-builders.js)
  } else if (tab === 1) { if (saw) hCardSiege(c, tx, ly - 1, tw, by - 2); else hCardArms(c, tx, ly - 1, tw, y + h - 6); }   // (8.3: ARMS has no RAISE row at its foot: its prices with what you have may go down to the card's edge)
  else {
    const bare = L.k === 'barracks' || L.k === 'kennel' || L.k === 'council' || hJob(D);   // (these have too much of their own to say)
    const give = hGiveLines(L, d), dumb = !give.length && !d.range && !d.beds && !d.cap && !d.boost;   // (dumb: nothing under it says what it gives)
    if (!bare && !textHushed(D.d, dumb ? HUI.paper : HUI.dim)) { wrapText(D.d, tw).slice(0, dumb ? max(3, floor((by - 2 - ly) / 9)) : 2).forEach(l => { drawText(c, l, tx, ly, dumb ? HUI.paper : HUI.dim); ly += 9; }); ly += 3; }   // (unsaid, it takes no room)
      // (the keep, and the buildings that change the town's rules: 36-buildings.js)
    if (L.k === 'barracks') hCardBarracks(c, tx, ly - 2, tw, key, L);
    else if (L.k === 'kennel') hCardKennel(c, tx, ly - 2, tw, key, L);
    else if (L.k === 'council') hCardCouncil(c, tx, ly, tw);
    else if (give.length) {   // (each over two lines where one will not hold it, if the card has the room; else a little smaller)
      const G = give.slice(0, 3).map(([ic, s, col]) => [ic, wrapText(s, tw - 12), col, s]), roomy = G.reduce((a, g) => a + g[1].length * 9 + 1, ly) <= by - 2;
      for (const [ic, l, col, s] of G) { c.drawImage(ic, tx, ly); if (roomy) l.forEach((q, i) => drawText(c, q, tx + 11, ly + i * 9, col)); else hTextFit(c, s, tx + 11, ly, tw - 12, col); ly += roomy ? l.length * 9 + 1 : 10; }
    }
    else if (d.range) { c.drawImage(HUI_IC.sword, tx, ly); drawText(c, 'shoots ' + round(d.range / T) + ' paces each way', tx + 11, ly, HUI.text); }
    else if (hJob(D)) ly = hCardWork(c, tx, ly, tw, key, L, d);
    else if (d.beds) { c.drawImage(HUI_IC.bed, tx, ly); drawText(c, 'beds for ' + (d.beds + (hTech('charter') ? 2 : 0)), tx + 11, ly, HUI.text); }
    else if (d.cap) { c.drawImage(HICON.wood, tx, ly); drawText(c, 'the town can keep ' + round(d.cap * (hTech('granary') ? 1.25 : 1)) + ' more of each', tx + 11, ly, HUI.text); }
    else if (d.boost) { c.drawImage(HICON.food, tx, ly); drawText(c, 'every field gives ' + round(d.boost * 100) + '% more', tx + 11, ly, HRES_COL.food); }
  }
  if (L.fire) {   // alight: nothing else matters until it is out
    const idle = hIdle(), lab = L.bucket ? 'BUCKETS ON THE WAY' : 'BUCKET LINE', bw = textW(lab) + 16;
    hBtn(c, tx, by, bw, 15, lab, () => hBucketLine(key), { off: !!L.bucket || idle < 1, why: L.bucket ? 'they are on their way' : 'nobody stands idle to send', main: 1 });
    drawText(c, idle < 1 && !L.bucket ? 'nobody is free to carry water' : hRaidOn() && !L.bucket ? 'or go yourself, and beat it out' : 'it will be out soon', tx + bw + 6, by + 4, HUI.bad); return;
  }
  const mv = tab !== 1 && hConCanMove(key, L); if (mv) hConMoveBtn(c, x + w - 118, by, key, L);   // (taken up and put down elsewhere: 59-construct.js)
  if (N && tab !== 1) {
    const why = hUpgradeWhy(key);
    hRaiseRow(c, tx, by, hLotRaiseRoom(key, L, w), hLotRaiseLab(L, N), 'RAISE', N.c, () => hUpgrade(key), { off: !!why, main: !why, icon: HUI_IC.up, why, have: 1, tag: 'btn:raise', tip: [[N.n, HUI.gold, HUI_IC.up], ...hNextLines(L, N), [why || 'takes ' + N.t + 's alone, less with idle hands', why ? HUI.bad : HUI.mute]] });
  } else if (!L.up && tab !== 1 && D.lv.length > 1) drawText(c, 'as good as it gets', tx, by + 4, HUI.gold);   // (a lantern or a bench has no levels to speak of)
  const ask = TOWN.razeAsk === key;
  if (tab !== 1) hBtn(c, x + w - 72, by, 62, 15, ask ? 'SURE?' : L.up && !L.lv ? 'CANCEL' : 'TAKE DOWN', () => { if (ask) { hRaze(key); TOWN.razeAsk = null; TOWN.sel = null; } else { TOWN.razeAsk = key; sfx('ui'); } }, { danger: 1, tag: 'btn:raze' });
}
// a council hall's card: what its people are learning and how long it has to go, or that they sit idle; the way to the council's page
function hCardCouncil(c, tx, ly, tw) {
  const S = HS, R = S.res, T = R && hTechOf(R.id), teal = '#8ff5e6';
  // (the way to its page, at the top right, where a forge has its two faces)
  { const lab = 'THE COUNCIL', bw = textW(lab) + (mobileDevice ? 30 : 42); hBtn(c, tx + tw - 11 - bw, ly - 15, bw, 11, lab, () => hLedger('upgrades'), { icon: HUI_IC.book, key: hKeyLetter('upgrades'), main: !T, tag: 'btn:council', tip: [['THE COUNCIL', HUI.gold, HUI_IC.book], ['UPGRADES in the ledger: all it could learn, and what each would do', HUI.dim]] }); }
  c.drawImage(HUI_IC.flask, tx, ly);
  if (T) {
    hTextFit(c, 'LEARNING: ' + T.n, tx + 11, ly, tw - 12, teal); ly += 11;
    hBar(c, tx, ly, tw - 8, 5, R.p, teal, { shine: 1, ticks: 4 }); ly += 9;
    hTextFit(c, T.d, tx, ly, tw, HUI.dim); ly += 10;
    drawText(c, hDoneWord((1 - R.p) * hResearchDays(T)), tx, ly, HUI.mute);   // (5.10: as the day says it, never in hours: 92-people.js)
  } else {
    drawText(c, 'THE COUNCIL SITS IDLE', tx + 11, ly, HUI.dim); ly += 12;
    const [say, col] = hCouncilIdle();   // (5.10: the same words as UPGRADES, with the true reason: 92-people.js)
    wrapText(say, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, col); ly += 9; }); ly += 1;
    drawText(c, 'known: ' + Object.keys(S.tech).length + ' of ' + HTECH.length, tx, ly, HUI.mute);
  }
}
// the width a price takes when it is written out
function hCostW(cost, have, pack) { let w = 0; HCOST.forEach((r, k) => { const n = (cost && cost[k]) | 0; if (n) { const h = hStockN(r) + (pack ? floor(HS.pack[r] + 1e-6) : 0); w += 10 + textW(String(n)) + hHaveW(have ? ' (' + h + ')' : '', h >= n) + 5; } }); return w ? w - 5 : textW('free'); }
// a button to raise something, its price after it: in the room there is, its words shorten first, then the price goes over it
// (o.have: the price says what you have of each, 8.3)
function hRaiseRow(c, tx, by, room, lab, short, cost, fn, o, pack) {
  const hv = !!(o && o.have), { l, bw, beside } = hRaiseFit(room, lab, short, cost, hv, pack);
  hBtn(c, tx, by, bw, 15, l, fn, Object.assign({ cost }, o));
  if (beside) hCostRow(c, cost, tx + bw + 6, by + 4, false, pack, hv); else hCostRow(c, cost, tx, by - 11, false, pack, hv);
}
function hRaiseFit(room, lab, short, cost, hv, pack) { const cw = hCostW(cost, hv, pack), l = textW(lab) + 32 + cw <= room ? lab : short, bw = textW(l) + 26; return { l, bw, beside: bw + 6 + cw <= room }; }
// a building's card: RAISE's words, and the room beside it (from the text column, 90 in, to 80 short of the card's edge, and MOVE's)
const hLotRaiseLab = (L, N) => (L.k === 'barracks' ? 'TO ' : 'RAISE: ') + N.n;
const hLotRaiseRoom = (key, L, w) => w - 170 - (hConCanMove(key, L) ? 46 : 0);
// (8.3: whether its price, with what you have of each, goes over the button: the drill yard's card, whose own lines come
// down to that line, is a line taller then. 81-muster.js hCardHh)
function hLotRaiseOver(key) { const L = HS.lots[key], N = L && L.lv > 0 && !L.up && !L.fire ? hNext(L) : null; return !!N && !hRaiseFit(hLotRaiseRoom(key, L, hCardRect(HCARD.h)[2]), hLotRaiseLab(L, N), 'RAISE', N.c, true).beside; }
// what the next level brings, in a line or two
// (p: said as a share. range is said in paces)
const HNEXT = [['beds', 'beds'], ['slots', 'pairs of hands'], ['rate', 'a day for each'], ['troops', 'soldiers'], ['pens', 'pens'], ['cap', 'kept of each'], ['range', 'reach in paces'], ['dmg', 'arrow strength'],
  ['boost', 'fields give more', 1], ['thrift', 'the town eats less', 1], ['bowk', 'archers hit harder', 1], ['ess', 'more essence'], ['spell', 'spells cost less', 1], ['rune', 'runes do more', 1], ['ride', 'parties are quicker', 1]];
function hNextLines(L, N) {
  const d = hDef(L), out = [], say = (k, p, v) => p ? round((v || 0) * 100) + '%' : k === 'range' ? round((v || 0) / T) : k === 'rate' && d.rate ? round(hLotDay(L, 1) * (v || 0) / d.rate) : v | 0;   // (5.13: a yard's rate is said a day for each pair of hands, as the card says it)
  for (const [k, word, p] of HNEXT) if (N[k] !== undefined && N[k] !== d[k]) out.push([word + ': ' + say(k, p, d[k]) + ' > ' + say(k, p, N[k]), HUI.good]);
  if (N.salve !== undefined && N.salve !== d.salve) out.push(['salves you carry: ' + (HSALVE_MAX + (d.salve | 0)) + ' > ' + (HSALVE_MAX + N.salve) + (N.salve >= 2 && (d.salve | 0) < 2 ? ', and one made each morning' : ''), HUI.good]);
  for (const m of HB[L.k].make || []) if (m.lv === L.lv + 1) out.push(['can now ' + m.n.toLowerCase() + (m.tech && !hTech(m.tech) ? ' (once the council knows ' + hTechOf(m.tech).n.toLowerCase() + ')' : ''), HUI.sky]);
  return out;
}
// the hands at a yard or a workshop, and what they make of what
function hCardWork(c, tx, ly, tw, key, L, d) {
  const D = HB[L.k], n = hWorkers(key), want = hWant(L), hands = hHands(L), m = hRecipe(L), out = hLotRes(L), rate = hLotDay(L, max(1, n));   // (in a day of the clock, as the store's flow tells it: 90-flow.js)
  // the hands: a mark for each place, the ones taken lit
  drawText(c, 'HANDS', tx, ly + 2, n ? HUI.dim : HUI.bad); const px = tx + 34; hPips(c, px, ly + 2, hands, n, HUI.sky, { s: 5, gap: 2 }); let bx = px + hands * 7 + 4;
  // (5.21: - frees one, who stands free and stays free; + brings one at once, from the least needed trade if nobody is idle. 92-people.js)
  const more = hJobMoreFrom(key); hBtn(c, bx, ly - 1, 13, 12, '-', () => hJobFewer(key), { off: !n && want <= 0, why: 'nobody here to free', tag: 'btn:-', tip: [['FEWER HANDS', HUI.gold], [n ? 'one stands free, and stays free until you move them' : 'the town leaves its places empty', HUI.dim]] });
  hBtn(c, bx + 15, ly - 1, 13, 12, '+', () => hJobMore(key), { off: !more.f, why: more.why, tag: 'btn:+', tip: [['MORE HANDS', HUI.gold], ...hJobMoreTip(key)] });
  // (every card at its cap says so; else what it wants and why its places stand empty (8.1): beside the marks when it fits,
  // else whole on the lines under them)
  let why = 0; { const s = n >= hands ? hJobCapWord(L) : n < hands && n < want ? 'wants ' + want + ': ' + hJobOpenWhy(key) : '', col = n >= hands ? HUI.dim : n ? HUI.mute : HUI.want;   // (nobody at all: that is said even in the plain game)
    if (s && textW(s) <= tx + tw - bx - 32) drawText(c, s, bx + 32, ly + 2, col); else if (s) { const ls = wrapText(s, tw); ls.forEach((l, i) => drawText(c, l, tx, ly + 15 + i * 9, col)); why = ls.length * 9 + 1; } }
  ly += 15 + why;
  // what goes in, and what comes out
  { let fx = tx; if (m) { for (const r in m.in) { c.drawImage(HICON[r], fx, ly); drawText(c, String(m.in[r]), fx + 10, ly + 1, hStockN(r) >= m.in[r] ? HUI.text : HUI.bad); fx += 16 + textW(String(m.in[r])); } c.drawImage(HUI_IC.arrow, fx, ly + 1); fx += 9; }
    c.drawImage(HICON[out], fx, ly); const s = '~' + round(rate * (n ? 1 : 0)) + ' ' + out + ' a day'; drawText(c, s, fx + 10, ly + 1, n ? HRES_COL[out] : HUI.want); fx += 14 + textW(s);
    if (inR(tx, ly - 1, fx - tx, 10)) TOWN.tip = [[(m ? m.n : 'BRINGS IN ' + out.toUpperCase()), HRES_COL[out], HICON[out]], [m ? Object.keys(m.in).map(r => hResN(m.in[r], r)).join(' and ') + ' from the store make one ' + out : 'carried in from past the lamps', HUI.paper], ['each pair of hands: ~' + round(hLotDay(L, 1)) + ' a day, as things stand', HUI.dim], ...(HS.hungry > 6 && out !== 'food' ? [['hungry folk work at half pace', HUI.bad]] : [])]; }
  ly += 11;
  if (L.short && n) { drawText(c, 'idle: nothing in the store to work with', tx, ly, HUI.bad); ly += 10; }
  // a workshop with more than one work: choose it
  if (D.make && D.make.length > 1) {
    let rx = tx; for (let i = 0; i < D.make.length; i++) { const M = D.make[i], ok = hRecipeOk(L, M), lab = M.n, bw = textW(lab) + 14 + 9, why = ok ? '' : M.lv && L.lv < M.lv ? hNmNeed(L.k, M.lv) : 'the council must learn ' + hTechOf(M.tech).n.toLowerCase();   /* (8.3: named and priced) */
      if (rx > tx && rx + bw > tx + tw + 2) { rx = tx; ly += 14; }   // (a market's four: on as many rows as they take)
      hBtn(c, rx, ly - 1, bw, 12, lab, () => hRecipeSet(key, i), { on: (L.rx | 0) === i || (!hRecipeOk(L, D.make[L.rx | 0] || M) && i === 0), off: !ok, why, icon: HICON[M.out], tag: 'btn:make ' + M.out }); rx += bw + 3; }
    ly += 14;
  }
  return ly;
}
// the hearth: what it is, how far its light goes, what the next fire wants
function hCardFire(c, x, y, w, h) {
  const S = HS, s = hHearthSpr(), N = HFIRE[S.fire + 1], pw = 74, tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21;
  hPlate(c, x + 8, y + 9, pw, h - 30, 'inset');
  if (S.fire && N) hFirePreview(c, x + 11, y + 12, pw - 6, h - 40);   // (2.9: the land the light claims now, and what the next fire adds. 69-first-hour.js)
  else { hThumb(c, s, x + 11, y + 12, pw - 6, h - 40); if (S.fire) { const q = s.fire[0], kx = min(1, (pw - 6) / s.w, (h - 40) / s.h); if (q) hFlame(c, x + 11 + round((pw - 6) / 2) + round((q[0] - s.ax) * kx), y + h - 28 - round((s.h - q[1]) * kx), max(2, q[2] * kx), hFlameK()); } }
  hPips(c, x + 8 + round((pw - 46) / 2), y + h - 16, 8, S.fire, HUI.ember, { s: 4, gap: 2 });
  let ly = y + 9; { const a = hFireLad(), b = hTownLad(); drawText(c, a, tx, ly, HUI.ember); if (textW(a + '  ·  ' + b) <= tw) drawText(c, '·  ' + b, tx + textW(a + '  '), ly, HUI.gold); } ly += 11;   // (5.8: the two ladders, each named: the town's needs are in QUESTS)
  const txt = !S.fire ? 'A ring of cold stones. Wood would wake it, and a fire can be seen from the road.' : hDousedLine() ? hDousedLine()[0].toUpperCase() + hDousedLine().slice(1) + '.' : S.low ? 'It burns low. There is no wood in the store to feed it, and nobody comes to a dying light.' : 'It feeds itself from the store: about ' + round(hFireDayHere()) + ' wood a day.';
  const tcol = !S.fire ? HUI.text : S.low || hDousedLine() ? HUI.bad : HUI.dim; if (!textHushed(txt, tcol)) wrapText(txt, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, tcol); ly += 9; }); ly += 2;   // (a fire that is out, or going out, says so)
  // the light: how far it reaches, of the seven steps it can
  if (S.fire) { drawText(c, 'LIGHT', tx, ly, HUI.mute); hPips(c, tx + 32, ly + 1, 7, hReach(), '#ffd98a', { s: 5, gap: 2 });
    // (the road from here, once there is anywhere to take it to)
    if (hTravelDests({ k: 'home', x: hMid(), y: 184 }).length) { const lab = 'TAKE THE ROAD', bw = textW(lab) + 26; hBtn(c, x + w - 10 - bw, ly - 3, bw, 13, lab, () => hTravelOpen({ k: 'home', x: hMid(), y: 184 }), { icon: HUI_IC.boots, tag: 'btn:road', tip: [['TAKE THE ROAD', HUI.gold, HUI_IC.boots], ['to a lit waystone or a place you hold: hours pass on the way', HUI.dim]] }); }
    ly += 11; }
  // what the next fire wants beyond goods: a hall, something learned
  if (N && (N.hall || N.tech)) { let rx = tx; const need = (ok, s) => { c.drawImage(ok ? HUI_IC.tick : HUI_IC.lock, rx, ly + 1); drawText(c, s, rx + 8, ly, ok ? HUI.good : HUI.bad); rx += 14 + textW(s); };
    if (N.hall) need(hHallLv() >= N.hall, HB.council.lv[N.hall - 1].n.toLowerCase()); if (N.tech) need(hTech(N.tech), hTechOf(N.tech).n.toLowerCase()); ly += 11; }
  // (where the price of the next fire will not fit beside its button it goes over it, and the row above moves up)
  const fits = !N || textW(!S.fire ? 'LIGHT' : 'RAISE') + 32 + hCostW(N.c) <= x + w - 10 - tx, ky = by - (fits ? 18 : 30);
  // (5.17: the world's own traits, by name, and what any of them does here, where there is room: over them, the lot. 90-flow.js)
  { const T = hTraitLines(), lw = x + w - 10 - tx; const N = T ? hTraitRows(lw - 32) : []; if (S.fire && T && ly + 9 * N.length <= ky - 1) { drawText(c, 'LAND', tx, ly, HUI.mute); let on = null; N.forEach((l, i) => { drawText(c, l.s, tx + 32, ly + i * 9, '#8ff5e6'); for (const [k, dx, kw] of l.at) if (inR(tx + 32 + dx, ly + i * 9 - 1, kw, 9)) on = k; }); if (inR(tx, ly - 1, lw, 9 * N.length + 1)) TOWN.tip = hTraitTip(on); ly += 9 * N.length + 1;   // (a name pointed at: what that one does here)
    if (T.here.length && !textHushed(T.here[0].toLowerCase(), HUI.dim)) { const L = wrapText(T.here[0].toLowerCase(), lw); if (ly + 9 * L.length <= ky - 12) { L.forEach(l => { drawText(c, l, tx, ly, HUI.dim); ly += 9; }); ly += 1; } } } }   // (6.3: whole where there is room, else not at all: LAND's tip has it)
  if (S.fire >= 2) {   // a companion, out of the fire itself
    // (the button opens their page, where they are woken and where what they can become is learned: 46-kin-page.js)
    const lab = 'EMBERKIN', bw = textW(lab) + 26; hBtn(c, tx, ky, bw, 14, lab, () => hLedger('forge', 'kin'), { icon: HUI_IC.fire, tip: [['THE FIRE\'S KIN', '#ffb04a', HUI_IC.fire], ['a little of your fire on two legs: it goes where you go and fights what you fight', HUI.dim], ['wake them here, and see what the fire can teach them from the beasts', HUI.dim]] });
    drawText(c, S.kin.length + ' of ' + hKinCap(), tx + bw + 6, ky + 4, '#ffb04a');
  }
  // (2.9: what each thing here is for, in a line, where there is room for one)
  // (6.3: on one line where it fits, else a line to each thing, whole; a thing with no room left is not said: its button's tip says it)
  if (S.fire) { const P = S.fire >= 2 ? ['salve: heals you where you stand', 'emberkin: a little fire that fights beside you'] : ['salve: heals you where you stand. costs are beside each button'], lw = x + w - 10 - tx, one = P.join(' · ');
    const L = []; for (const q of textW(one) <= lw ? [[one]] : P.map(p => wrapText(p, lw))) if (ly + 9 * (L.length + q.length) <= ky - 1) L.push(...q);
    L.forEach((l, i) => drawText(c, l, tx, ky - 10 - (L.length - 1 - i) * 9, HUI.mute)); }
  if (N) {
    const first = !S.fire, can = first ? S.stock.wood + S.pack.wood >= N.c[0] : !hFireWhy();
    hRaiseRow(c, tx, by, x + w - 10 - tx, first ? 'STRIKE THE SPARK' : 'RAISE: ' + N.n, first ? 'LIGHT' : 'RAISE', N.c, hRaiseFire, { off: !can, main: can, icon: HUI_IC.up, why: first ? 'not enough wood' : hFireWhy(), tag: 'btn:raise fire', tip: [[hFireLad(S.fire + 1), HUI.gold, HUI_IC.fire], [first ? 'the wood in your pack counts' : S.fire + 1 <= 7 ? 'its light claims more land to build on' : 'the light reaches as far as it ever will: this is for what it means', HUI.dim], ...(first ? [] : hFireNeedTip())] }, first);   // (5.8: have/need for every thing it wants, greyed or not)
  } else drawText(c, 'It will never go out now.', tx, by + 4, HUI.gold);
  if (S.fire) { const why = hSalveWhy(), bx = x + w - 80, sc = HGEAR_SALVE.c.slice(); while (sc.length < HCOST.length) sc.push(0); sc[HCOST.indexOf('food')] = hSalveFood(); const scw = hCostW(sc); if (bx - scw - 6 > tx + (S.fire >= 2 ? textW('EMBERKIN') + 26 + textW(S.kin.length + ' of ' + hKinCap()) + 12 : 0)) hCostRow(c, sc, bx - scw - 6, ky + 4, false); hBtn(c, bx, ky, 70, 14, 'SALVE', hMakeSalve, { off: !!why, icon: HUI_IC.flask, why, tip: [['MAKE A SALVE', '#7ddc6f', HUI_IC.flask], [hSalveFood() + ' food and ' + HGEAR_SALVE.c[0] + ' wood, boiled down over the fire', HUI.paper], ['you carry ' + S.gear.salve + ' of ' + hSalveMax(), HUI.mute]] }); }
}
// what a forge can put in your own hands: the next blade, the next coat, a shield, a pot of fire, better tools
// (8.3: what the forge cannot make yet waits on the forge raised to the level it wants (lv), named and priced, and what the
// store is short of is said with numbers: 'needs 18 iron, you have 3')
function hArmsList() {
  const g = HS.gear, fl = hForgeArms(), out = [], W = HGEAR_W[g.w + 1], A = HGEAR_A[g.a + 1], Tl = HTOOL[(g.t | 0) + 1], lack = c => hLackSay(c), SC = BALANCE_CONFIG.work.secs, at = (a, i) => a[min(max(0, i), a.length - 1)];
  const fw = n => fl < n ? max(1, n - hSpoilMetal()) : 0, why = (n, c, o) => fw(n) ? hNmNeed('forge', fw(n)) : o || lack(c), K0 = HKIT[HGEAR_W[g.w].kit];   // (the smiths of a stronghold taken teach a metal past the forge's own: 53-conquest.js)
  if (W) { const K1 = HKIT[W.kit]; out.push({ n: W.n, now: HGEAR_W[g.w].n, ic: HUI_IC.sword, c: W.c, lv: fw(W.forge), why: why(W.forge, W.c), d: 'a blow ' + round(K0.dmg * HGEAR_W[g.w].dm) + ' → ' + round(K1.dmg * W.dm) + '; a swing ' + (K0.wind + K0.rec) + ' → ' + (K1.wind + K1.rec) + ' ticks', secs: at(SC.gear, g.w), go: () => { g.w++; } }); }
  if (A) out.push({ n: A.n, now: HGEAR_A[g.a].n, ic: HUI_IC.heart, c: A.c, lv: fw(A.forge), why: why(A.forge, A.c), d: 'stops ' + round(A.arm * 100) + '% of every blow (now ' + round(HGEAR_A[g.a].arm * 100) + '%)', secs: at(SC.gear, g.a), go: () => { g.a++; } });
  if (!g.sh) out.push({ n: HGEAR_S.n, ic: HUI_IC.heart, c: HGEAR_S.c, lv: fw(HGEAR_S.forge), why: why(HGEAR_S.forge, HGEAR_S.c), d: 'your guard holds longer, and stops arrows', secs: SC.shield, go: () => { g.sh = 1; } });
  out.push({ n: HGEAR_POT.n, ic: HUI_IC.fire, c: HGEAR_POT.c, lv: fw(HGEAR_POT.forge), why: why(HGEAR_POT.forge, HGEAR_POT.c, g.pots >= hPotMax() ? 'you carry all you can' : ''), d: 'thrown where you look: it burns whoever stands there. you carry ' + g.pots + ' of ' + hPotMax(), secs: SC.pot, go: () => { g.pots = min(hPotMax(), g.pots + hTreePotN()); } });
  if (Tl) out.push({ n: Tl.n, now: hToolOf().n, ic: HUI_IC.pick, c: Tl.c, lv: fw(Tl.forge), why: why(Tl.forge, Tl.c), d: Tl.d, secs: at(SC.tool, g.t | 0), go: () => { g.t = (g.t | 0) + 1; } });
  hWitchArms(out, fw);   // (the masterworks: 29-runes.js)
  return out;
}
// (8.3: a row for each thing the forge can make now, with its price and what you have of each (where that does not fit
// beside its name, its tip says it); what waits on a bigger forge, a line for each level of it, said once: a press on one
// turns the card to its WORK, where RAISE is)
function hCardArms(c, tx, ly, tw, by) {
  const all = hArmsList(), list = all.filter(o => !o.lv), waits = all.filter(o => o.lv).map(o => ({ n: o.n, s: o.why, kind: 'forge' })), wh = hNeedFoldH(waits, tw - 4), bw = 40, room = by - ly - wh;
  // (8.3: each price with what you have of each: beside its name where there is room, else under it while the card has room
  // for that; past that, plain, with the haves in its tip)
  const L = list.map(o => { const cw1 = hPriceRowW(o.c, o.rg, 1); return { o, cw1, one: 11 + textW(o.n) + 8 + cw1 + 6 + bw <= tw, fit: true, h2: cw1 <= tw - bw - 17 ? 20 : 22 }; });   // (h2: under its name, clear of FORGE)
  let r1 = 14; const need = () => L.reduce((a, q) => a + (q.one ? r1 : q.h2), 0); if (need() > room) r1 = 13;
  for (const q of L) if (need() > room && !q.one) { q.one = true; q.fit = false; }
  const tight = need() > room, rh0 = L.length ? min(r1, floor(room / L.length)) : 0; let ry = ly;
  L.forEach((q, i) => {
    const o = q.o, two = !q.one, rh = two ? q.h2 : tight ? rh0 : r1, fit = q.fit, cw = fit ? q.cw1 : hPriceRowW(o.c, o.rg), nw = two ? tw - bw - 18 : tw - bw - cw - 24, px = two ? tx + 11 : tx + tw - bw - 6 - cw, py = two ? ry + q.h2 - 9 : ry + 3;
    if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(tx - 3, ry - 1, tw + 2, rh); }
    c.globalAlpha = o.why ? .55 : 1; c.drawImage(o.ic, tx, ry + 2); c.globalAlpha = 1; hTextFit(c, o.n, tx + 11, ry + 3, nw, o.why ? HUI.dim : HUI.gold);
    hPriceRow(c, o.c, o.rg, px, py, fit);
    const q2 = hOrderOf(o.n); if (q2) { c.fillStyle = 'rgba(10,7,20,.6)'; c.fillRect(px, py - 1, cw, 8); hBar(c, px, py + 1, cw, 4, q2.b, '#ff9a3d', { shine: 1 }); }   // (at the forge now: how far along. 52-works.js)
    const tip = [[o.n, HUI.gold, o.ic], ...wrapText(o.d, 190).map(l => [l, HUI.paper]), ...(o.now ? [['you have: ' + o.now.toLowerCase(), HUI.dim]] : []), ...(fit ? [] : wrapText('costs ' + hPriceWords(o.c, o.rg), 190).map(l => [l, HUI.dim]))];
    hBtn(c, tx + tw - bw, ry, bw, two ? 12 : rh - 2, q2 ? 'STOP' : 'FORGE', () => hOrderGear(o), { off: !!o.why && !q2, main: !o.why && !q2, why: q2 ? '' : o.why, tag: 'btn:make ' + o.n, cost: o.c, tip });
    if (inR(tx - 3, ry - 1, tw - bw - 4, rh)) { TOWN.tip = o.why ? [...tip, [o.why, HUI.bad]] : tip; hNeedOn(o.c); }
    ry += rh;
  });
  hNeedFold(c, waits, tx, ry + 2, tw - 4, { go: () => { HCARD.ftab = 0; sfx('ui'); }, tip: "press: this card's WORK, where RAISE is" });
}
// a label cut to fit its button
// (a label too long for its room is cut at a whole word where it can be, and ends '..' so that it reads as cut; one of
// three letters or fewer, like the x that closes a panel, is left whole, and nothing is cut to less than three letters)
function touchFitLabel(s, w) { if (s.length <= 3 || textW(s) <= w) return s; const t = fitText(s, w); return t.length >= 5 ? t : s.slice(0, 3); }
const HSALVE_MAX = 5, HPOT_MAX = 4;
const hPotMax = () => HPOT_MAX * hTreePotN();   // (two to a firing: 46-trees.js)
// (an apothecary lets you carry more, for half the food: 36-buildings.js)
// (8.3: what it is short of, with numbers: 'needs 4 food, you have 3')
const hSalveCost = () => { const c = HGEAR_SALVE.c.slice(); while (c.length < HCOST.length) c.push(0); c[HCOST.indexOf('food')] = hSalveFood(); return c; };
function hSalveWhy() { const S = HS; return S.gear.salve >= hSalveMax() ? 'you carry all you can' : hLackSay(hSalveCost()); }
function hMakeSalve() { const S = HS; if (hSalveWhy()) { sfx('deny'); return; } hPay(HGEAR_SALVE.c, 'a salve'); S.stock.food = max(0, S.stock.food - hSalveFood()); hGoalSpent(hC({ food: hSalveFood() }), 'a salve'); S.gear.salve++; S.told.salve1 = 1; hCraftDid('salve', 1); sfx('boil', 0); hTinySteam(); hSay('A salve, boiled down over the fire. You carry ' + S.gear.salve + '.', '#7ddc6f'); G.dirty = true; }   // (5.15, 5.18: BOIL A SALVE is done, and the food it took is told of: 93-goals.js)

