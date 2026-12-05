// ============================================================
//  THE HEARTH: what is written over the world (the look of it all is 20-ui.js).
//    drawTownHud      the top bar (the fire and its level, the stores by kind, people, renown, the day, how fast it
//                     runs), what to do next, the news, the map of what lies around and the ways to see more, your own
//                     wounds and pack, the squads, word of things done, and the card of whatever lot is chosen
//    hCard...         the cards: build, raise, staff, set to work, take down; the hearth; the forge's arms and tools
//    drawHearthPanel  the people of the town and what each is doing (L)
// ============================================================
// (the older names, kept for the files that still draw with them: they draw in the new look now)
function hBox(c, x, y, w, h, col) { hPlate(c, x, y, w, h, 'card', col && col !== '#4a4460' ? col : null); }
function hPanel(c, x, y, w, h, title) { hPlate(c, x, y, w, h, 'panel'); if (title) hPlaque(c, x + w / 2, max(1, y - 4), title); }
function hBarD(c, x, y, w, h, f, col, dark) { hBar(c, x, y, w, h, f, col, { dark }); }
const hHourWord = () => { const c = ((G.clock % 1) + 1) % 1; return c < .06 ? 'DAWN' : c < .2 ? 'MORNING' : c < .4 ? 'MIDDAY' : c < .54 ? 'AFTERNOON' : c < .66 ? 'DUSK' : c < .94 ? 'NIGHT' : 'DAWN'; };
const HROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
// a price in pictures; what the town lacks is red (pack: what you carry counts too). Returns its width
function hCostRow(c, cost, x, y, center, pack) {
  const parts = []; let w = 0; HCOST.forEach((r, k) => { const n = (cost && cost[k]) | 0; if (n) { parts.push([r, n]); w += 10 + textW(String(n)) + 5; } }); w = max(0, w - 5);
  if (!parts.length) { const s = 'free'; drawText(c, s, center ? round(x - textW(s) / 2) : x, y, HUI.good); return textW(s); }
  let cx = center ? round(x - w / 2) : x; for (const [r, n] of parts) { const ok = HS.stock[r] + (pack ? HS.pack[r] : 0) >= n; c.drawImage(HICON[r], cx, y); drawText(c, String(n), cx + 10, y, ok ? HUI.text : HUI.bad); cx += 10 + textW(String(n)) + 5; }
  return w;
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
// the bar across the top. Returns its height. (Where the window is narrow the stores go under the fire and the day, in as
// many rows as they need)
function hTopBar(c, uw, box) {
  const S = HS, cap = hCap(), known = HRES.filter(hKnown), nm = HFIRE[S.fire].n, all = S.folk.length + S.army.length, beds = hBeds(), mob = mobileDevice;
  // what goes along it: a chip for each thing the town keeps (raw, made, rare: a mark between kinds), the people, renown
  const items = [], folkS = all + '/' + beds;
  for (let g = 0; g < 3; g++) { const L = known.filter(r => HRES_INFO[r].g === g); L.forEach((r, i) => items.push({ r, w: HICON[r].width + 8 + textW(String(floor(S.stock[r]))), end: i === L.length - 1 })); }
  items.push({ folk: 1, w: HICON.folk.width + 8 + textW(folkS) }); if (S.renown) items.push({ rn: 1, w: HUI_IC.crown.width + 8 + textW(String(S.renown)) });
  if (hRealmOn()) items.push({ ag: 1, w: HUI_IC.coin.width + 8 + textW(String(S.realm.ag)) });   // (silver: the realm's coin, once there is a realm)
  let cw = 0; for (const it of items) cw += it.w + 3 + (it.end ? 8 : 0);
  const fw = 30 + max(textW(nm), 66), dayS = 'DAY ' + hTownDay(), hourS = hHourWord(), rw = 3 * 15 + 14 + 10 + textW(dayS) + 4 + textW(hourS), one = fw + cw + rw + 10 <= uw;
  // where each goes
  // (on a phone with a panel open, a row that CLOSE would lie over ends short of it)
  let x = one ? fw + 4 : 4, row = 0; const x1 = uw - 4, xe = r => mob && UI.open ? min(x1, touchCloseLeft(20 + r * 13, 34 + r * 13) - 4) : x1;
  for (const it of items) { if (!one && x + it.w > xe(row) && x > 4) { row++; x = 4; } it.x = x; it.row = row; x += it.w + 3 + (it.end ? 8 : 0); }
  const bh = one ? 21 : 34 + row * 13;
  c.drawImage(hUiCache('tbar|' + uw + '|' + bh, () => { const [cv, g] = mk(uw, bh + 4), gr = g.createLinearGradient(0, 0, 0, bh); gr.addColorStop(0, '#2b2435'); gr.addColorStop(.6, '#1d1826'); gr.addColorStop(1, '#15111b'); g.fillStyle = gr; g.fillRect(0, 0, uw, bh);
    for (let k = 0; k < uw * bh / 40; k++) { g.fillStyle = hh(k, 3, 1) < .5 ? 'rgba(255,236,200,.03)' : 'rgba(0,0,0,.2)'; g.fillRect((hh(k, 7, 2) * uw) | 0, 1 + ((hh(k, 9, 4) * (bh - 3)) | 0), 1, 1); }
    g.fillStyle = 'rgba(255,236,200,.07)'; g.fillRect(0, 0, uw, 1); g.fillStyle = HUI.br[4]; g.fillRect(0, bh - 2, uw, 1); g.fillStyle = HUI.br[1]; g.fillRect(0, bh - 1, uw, 1); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, bh, uw, 2); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, bh + 2, uw, 2);
    if (bh > 21) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 20, uw - 8, 1); g.fillStyle = 'rgba(255,236,200,.05)'; g.fillRect(4, 21, uw - 8, 1); }
    for (let x = 40; x < uw - 20; x += 120) { g.fillStyle = HUI.br[5]; g.fillRect(x, bh - 2, 2, 1); } return cv; }), 0, 0);
  box(0, 0, uw, bh);
  // the fire: its medallion, its name, how well it is fed, and the town's level in eight marks
  hMedal(c, 2, 0, S.fire > 0); const fx = 27;
  textS(c, nm, fx, 3, !S.fire ? HUI.mute : S.low ? HUI.bad : HUI.gold);
  if (S.fire) hBar(c, fx, 13, 34, 3, S.fuel, S.low ? HUI.bad : HUI.ember, { shine: !S.low }); hPips(c, fx + (S.fire ? 39 : 0), 13, 8, S.fire, HUI.gold, { s: 2, gap: 1 });
  if (inR(0, 0, fw, 20)) TOWN.tip = [['TOWN LEVEL ' + HROMAN[S.fire] + ' OF VIII: ' + nm, HUI.ember, S.fire ? HUI_IC.fire : HUI_IC.fireOut], [!S.fire ? 'cold: wood would wake it' : S.low ? 'burning low: no wood in the store' : 'fed from the store by itself, about ' + round((1 + .5 * S.fire) * hFeedCost()) + ' wood a day', S.low ? HUI.bad : HUI.paper], ['its light holds ' + hReach() + ' of 7 lots each way', HUI.dim], [(mob ? 'touch' : 'click') + ' the hearth to raise it', HUI.mute]];
  // the chips
  for (let k = 0; k < items.length; k++) {
    const it = items[k], x = it.x, y = one ? 5 : 22 + it.row * 13, nx = items[k + 1];
    if (it.r) {
      const r = it.r, n = floor(S.stock[r]), w = hChip(c, x, y, HICON[r], n, HRES_COL[r], { warn: n >= cap }); hFeelChip(c, 'r' + r, n, x, y, w, bh);
      if (inR(x - 1, y - 2, w + 3, 15)) { const d = round(hRate(r)); TOWN.tip = [[r.toUpperCase() + '  ' + n + ' of ' + cap, HRES_COL[r], HICON[r]], [d ? (d > 0 ? '+' : '') + d + ' a day, as things stand' : 'nothing comes in by itself yet', d < 0 ? HUI.bad : HUI.dim], ['from: ' + HRES_INFO[r].from, HUI.paper], [n >= cap ? 'the store is full: build a bigger one' : 'for: ' + HRES_INFO[r].use, n >= cap ? HUI.bad : HUI.mute]]; }
      hit(x - 1, y - 2, w + 3, 15, () => { HBOOK.tab = 0; if (UI.open !== 'town') toggleUI('town'); sfx('ui'); }, false, 'btn:stock ' + r);
      if (it.end && nx && nx.row === it.row) { const sx = x + w + 4; c.fillStyle = HUI.br[3]; c.fillRect(sx, y + 4, 2, 2); c.fillStyle = HUI.br[1]; c.fillRect(sx + 1, y + 5, 1, 1); }
    } else if (it.folk) {
      const w = hChip(c, x, y, HICON.folk, folkS, all >= beds && S.fire ? HUI.bad : HUI.paper); hFeelChip(c, 'folk', all, x, y, w, bh, 1);
      if (inR(x - 1, y - 2, w + 3, 15)) TOWN.tip = [['PEOPLE  ' + all + ', beds for ' + beds, HUI.paper, HICON.folk], ...(S.army.length ? [[S.army.length + ' of them under arms', HUI.dim]] : []), [hIdle() + ' without work (they build with you)', HUI.dim], [S.fire && all >= beds ? 'every bed is taken: nobody new will come' : (mob ? 'PEOPLE' : 'L') + ' lists them all', S.fire && all >= beds ? HUI.bad : HUI.mute]];
      hit(x - 1, y - 2, w + 3, 15, () => { if (UI.open !== 'hearth') toggleUI('hearth'); sfx('ui'); }, false, 'btn:stock people');
    } else if (it.ag) {
      const w = hChip(c, x, y, HUI_IC.coin, S.realm.ag, HR_AG); hFeelChip(c, 'ag', S.realm.ag, x, y, w, bh, 1); if (inR(x - 1, y - 2, w + 3, 15)) TOWN.tip = hSilverTip();
      hit(x - 1, y - 2, w + 3, 15, () => hRealmOpen(3), false, 'btn:stock silver');
    } else {
      const w = hChip(c, x, y, HUI_IC.crown, S.renown, HUI.gold, { lit: 1 }); hFeelChip(c, 'rn', S.renown, x, y, w, bh, 1);
      if (inR(x - 1, y - 2, w + 3, 15)) { const D = hNextDeed(); TOWN.tip = [['RENOWN ' + S.renown, HUI.gold, HUI_IC.crown], ['what the town is known for: its deeds', HUI.paper], ...(D ? [['next: ' + D.n.toLowerCase() + ' (' + D.d + ')', HUI.dim]] : []), [(mob ? 'TOWN' : 'T') + ': the town book', HUI.mute]]; }
      hit(x - 1, y - 2, w + 3, 15, () => { HBOOK.tab = 2; if (UI.open !== 'town') toggleUI('town'); sfx('ui'); }, false, 'btn:stock renown');
    }
  }
  // the day, and how fast it runs
  // (on a touch screen with a panel open, CLOSE stands where these would be: and the day runs at 1x under a panel anyway)
  let rx = uw - 4; for (let sp = 3; sp >= 1; sp--) { rx -= 15; if (!(mobileDevice && UI.open)) hBtn(c, rx, 4, 14, 12, sp + 'x', () => { TOWN.speed = sp; sfx('ui'); }, { on: TOWN.speed === sp, tip: [['HOW FAST THE DAY RUNS', HUI.gold, HUI_IC.speed], ['never faster than 1x while something is at you', HUI.dim]] }); }
  { const night = G.dn < .3, ic = night ? HUI_IC.moon : HUI_IC.sun, short = rx - 8 - textW(dayS) - ic.width - 3 < fw, tw = textW(dayS) + (short ? 0 : 4 + textW(hourS)), dx = rx - 8 - tw - ic.width - 3;
    if (dx > (one ? fw + cw : fw)) { c.drawImage(ic, dx, 5); textS(c, dayS, dx + ic.width + 3, 6, HUI.paper); if (!short) drawText(c, hourS, dx + ic.width + 7 + textW(dayS), 6, night ? HUI.sky : HUI.dim); } }
  return bh;
}

// ---------------- the left column ----------------
// what to do next. Returns the card's height
function hGoalCard(c, x, y, w) {
  const g = hGoal(); if (!g) return 0; const tl = wrapText(g.t, w - 26), lines = wrapText(g.s, w - 14), bar = g.of && isFinite(g.n), h = 8 + tl.length * 9 + 2 + lines.length * 9 + (bar ? 10 : 2);
  hPlate(c, x, y, w, h, 'card', HUI.ember); c.drawImage(HUI_IC.star, x + 5, y + 5);
  tl.forEach((l, i) => textS(c, l, x + 16, y + 5 + i * 9, HUI.gold)); lines.forEach((l, i) => drawText(c, l, x + 7, y + 7 + (tl.length + i) * 9, HUI.paper));
  if (bar) { const s = min(g.n, g.of) + '/' + g.of, bw = w - 20 - textW(s); hBar(c, x + 7, y + h - 8, bw, 3, g.n / g.of, HUI.ember, { ticks: min(10, g.of), shine: 1 }); drawText(c, s, x + w - 6 - textW(s), y + h - 10, HUI.dim); }
  return h;
}
// the news, newest first, each on its own strip of glass. (On a phone: the three newest, two lines of each. A line the
// banner stands across gives way to it while it is up)
function hFeedDraw(c, x, y, w, Bs) {
  const n = mobileDevice ? 3 : 5, m = mobileDevice ? 2 : 3;
  TOWN.feed.slice(0, n).forEach((f, i) => {
    const a = clamp((420 - f.t) / 60, 0, 1) * (1 - i * .12), ls = wrapText(f.text, w).slice(0, m); if (a <= 0) return; let lw = 0; for (const l of ls) lw = max(lw, textW(l));
    let k = 0; for (const B of Bs) if (B && y + ls.length * 9 > B[1] && y - 2 < B[3] && x + lw + 5 > B[0] && x - 3 < B[2]) k = max(k, B[4]); c.globalAlpha = a * (1 - k);   // (under the banner, word of something done or the telling of a raid: it gives way)
    hPlate(c, x - 3, y - 2, lw + 8, ls.length * 9 + 3, 'glass'); c.fillStyle = f.col; c.fillRect(x - 3, y - 2, 1, ls.length * 9 + 3);
    ls.forEach(l => { textS(c, l, x + 1, y, f.col); y += 9; }); y += 4;
  });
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
  const Rp = TOWN.report; if (!Rp || Rp.t < 0 || UI.open) return null; const uw = VS.uw, w = min(uw - 12, 232), x = round((uw - w) / 2), rows = [];
  for (const [t, col] of Rp.lines) for (const l of wrapText(t, w - 18)) rows.push([l, col]);
  const h = 21 + rows.length * 9 + 4; c.globalAlpha = clamp(min(Rp.t / 20, (1300 - Rp.t) / 60), 0, 1);
  hPlate(c, x, y, w, h, 'card', Rp.col); c.drawImage(HUI_IC.sword, x + 6, y + 5); textS(c, Rp.title, x + 17, y + 6, Rp.col); rows.forEach((r, i) => drawText(c, r[0], x + 9, y + 20 + i * 9, r[1])); c.globalAlpha = 1;
  if (box) box(x, y, w, h); hBtn(c, x + w - 15, y + 4, 11, 11, 'x', () => { TOWN.report = null; sfx('ui'); });
  return [x, y, x + w, y + h, clamp(min(Rp.t / 20, (1300 - Rp.t) / 60), 0, 1)];
}

// ---------------- the warden's own ----------------
// wounds, breath, salves and fire pots, and what is on your back
function hVitals(c, x, y, box) {
  const S = HS, u = HU.cmd, g = S.gear, w = 162, h = 35, hk = clamp(u.hp / u.maxhp, 0, 1), mob = mobileDevice, low = hk < .3 && (G.time >> 3) & 1;
  hPlate(c, x, y, w, h, 'card', hk < .3 ? '#e2483b' : null); box(x, y, w, h);
  c.drawImage(HUI_IC.heart, x + 5, y + 4); hBar(c, x + 15, y + 5, 86, 5, hk, low ? '#ff9a8a' : '#e2483b', { dark: '#8f2f36', shine: hk < .3 }); hFeelLife(c, x + 15, y + 5, 86, 5, hk); drawText(c, String(max(0, ceil(u.hp))), x + 105, y + 4, '#ffd9c0');
  c.drawImage(HUI_IC.bolt, x + 7, y + 13); hBar(c, x + 15, y + 14, 86, 3, u.stam / 100, u.stam < 20 ? '#ff9a8a' : '#ffd35a', { dark: '#b8860b' }); hFeelBreath(c, x + 15, y + 14, 86, 3);
  if (inR(x, y, 120, 19)) TOWN.tip = [['YOU', HUI.gold, HUI_IC.heart], [HGEAR_W[g.w].n.toLowerCase() + ', ' + HGEAR_A[g.a].n.toLowerCase() + (g.sh ? ', and a shield' : ''), HUI.paper], [hToolOf().n.toLowerCase(), HUI.dim], ['a forge makes better', HUI.mute]];
  // the salve and the pot: little slots on the right
  const slot = (sx, n, col, top, lab, lines) => { c.fillStyle = HUI.ink; c.fillRect(sx - 1, y + 3, 9, 11); c.fillStyle = '#14101a'; c.fillRect(sx, y + 4, 7, 9); c.fillStyle = n ? col : HUI.ir[4]; c.fillRect(sx + 1, y + 7, 5, 5); c.fillStyle = n ? top : HUI.ir[5]; c.fillRect(sx + 2, y + 5, 3, 2); drawText(c, String(n), sx + 10, y + 5, n ? HUI.text : HUI.mute); if (inR(sx - 2, y + 2, 18, 13)) TOWN.tip = [[lab, col], ...lines]; };
  slot(x + 122, g.salve, '#7ddc6f', '#e9dcc0', 'SALVE', [[(mob ? 'HEAL' : 'H') + ': nearly half your wounds, at once', HUI.paper], ['made at the hearth, from food and a little wood', HUI.mute]]);
  slot(x + 142, g.pots, '#ff8a3d', '#ffd35a', 'FIRE POT', [[(mob ? 'POT' : 'G') + ': thrown where you look. it burns whoever stands there', HUI.paper], ['made at a forge', HUI.mute]]);
  // the pack
  const packLit = hFeelPackLit(); c.fillStyle = packLit ? 'rgba(226,72,59,.32)' : 'rgba(0,0,0,.3)'; c.fillRect(x + 4, y + 21, w - 8, 11); c.drawImage(HUI_IC.pack, x + 5, y + 23);
  const n = hPackN(), cap = hPackCap(), s = n + '/' + cap; let px = x + 15; drawText(c, s, px, y + 23, packLit ? '#ff9a8a' : n >= cap ? HUI.bad : HUI.dim); px += textW(s) + 5;
  for (const r of HRES) if (S.pack[r]) { const t = String(S.pack[r]); if (px + 10 + textW(t) > x + w - 4) break; c.drawImage(HICON[r], px, y + 22); drawText(c, t, px + 10, y + 23, HRES_COL[r]); px += 13 + textW(t); }
  if (inR(x, y + 20, w, 15)) TOWN.tip = [['YOUR PACK  ' + n + ' of ' + cap, HUI.gold, HUI_IC.pack], ["what you gather is the town's once it is carried home:", HUI.paper], ["walk by the fire, or past a store's door", HUI.paper]];
  return h;
}

// ---------------- the right column: what lies around ----------------
function hMiniDraw(c, x, y, w, h) {
  const C = HC, S = HS, u = HU.cmd, m = hCountryMap(), sx = clamp(round((u.x - C.x0) / 16 - w / 2), 0, C.tw - w), sy = clamp(round((u.y - C.y0) / 16 - h / 2), 0, C.th - h), b = (G.time >> 3) & 1;
  c.fillStyle = INK; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.drawImage(m, sx, sy, w, h, x, y, w, h);
  const P = (wx, wy) => [round(x + (wx - C.x0) / 16 - sx), round(y + (wy - C.y0) / 16 - sy)], inb = p => p[0] > x && p[0] < x + w - 2 && p[1] > y && p[1] < y + h - 2;
  const dot = (p, col, n = 3) => { if (!inb(p)) return; c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, n, n); c.fillStyle = col; c.fillRect(p[0] - 1 + (n > 2 ? 1 : 0), p[1] - 1 + (n > 2 ? 1 : 0), n > 2 ? n - 2 : n, n > 2 ? n - 2 : n); };
  // ground not yet walked lies in the dark
  for (const R of C.regs) if (!S.seen[R.id]) { const p0 = P(R.x, R.y), p1 = P(R.x + HREG.w, R.y + HREG.h), x0 = max(x, p0[0]), y0 = max(y, p0[1]), x1 = min(x + w, p1[0]), y1 = min(y + h, p1[1]); if (x1 > x0 && y1 > y0) { c.fillStyle = 'rgba(14,11,20,.74)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); } }
  hFogMini(c, x, y, w, h, sx, sy);   // (and what of a region known nobody of yours has seen yet: 32-fog.js)
  for (const st of C.sites) { if (!S.seen[st.reg]) continue; const L = S.land[st.id], rv = st.kind === 'hold' ? hRivalOf(st) : null; dot(P(st.x, st.y), L && L.own ? '#7ddc6f' : rv && !rv.out ? HRCOL[rv.col][0] : L && L.c ? '#8b8fa3' : st.kind === 'grove' ? '#8ff5e6' : '#ff9a8a'); }
  hWildMini(dot, P);   // (the old places found: 31-wild-places.js)
  { const p = P(hMid(), 184); if (inb(p)) { c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = S.fire ? (S.low ? '#b85a1e' : '#ff8a3d') : '#8b8fa3'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); if (S.fire) { c.fillStyle = '#ffd35a'; c.fillRect(p[0], p[1], 1, 1); } } }
  const R = S.raid; if (R && (R.seen || R.st === 'on') && b) for (const g of R.groups) if (g.st === 'march') dot(P(g.x, g.y), '#ff6b6b');
  if (S.drop) dot(P(S.drop.x, S.drop.y), '#ffd35a');
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n) dot(P(q.cx, q.cy), HSQ[i].col, 2); }
  { const p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); c.fillStyle = '#fff'; c.fillRect(p[0], p[1], 1, 1); if (b) { c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); } }
  // the vignette at its edges, and a needle pointing north
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, y + 1, w, 1); c.fillRect(x + 1, y, 1, h);
  { const nx = x + w - 7, ny = y + 3; c.fillStyle = 'rgba(13,10,20,.7)'; c.fillRect(nx - 2, ny - 1, 7, 9); c.fillStyle = '#e2483b'; c.fillRect(nx + 1, ny, 1, 3); c.fillStyle = '#e9dcc0'; c.fillRect(nx + 1, ny + 3, 1, 3); c.fillStyle = HUI.br[5]; c.fillRect(nx + 1, ny + 3, 1, 1); }
  if (inR(x, y, w, h)) { const Rg = hRegAt(u.x, u.y); TOWN.tip = [[Rg.name.toUpperCase(), HUI.gold, HUI_IC.map], [Rg.home ? 'the vale your fire stands in' : HBIO_N[Rg.bio], HUI.paper], [(mobileDevice ? 'touch' : 'click, or M') + ': the war table', HUI.mute]]; }
}
// a rider's offer, a choice to be made: it waits until it is answered
function hAskDraw(c, box) {
  const A = TOWN.ask; if (!A) return; const uw = VS.uw, uh = VS.uh, w = min(uw - 12, 264), rows = []; for (const t of A.lines) for (const l of wrapText(t, w - 20)) rows.push(l);
  const h = 16 + rows.length * 9 + 28, x = round((uw - w) / 2), y = max(40, round(uh * .36 - h / 2)); c.globalAlpha = clamp(A.t / 12, 0, 1);
  hPlate(c, x, y, w, h, 'panel', A.col); box(x, y, w, h); hPlaque(c, x + w / 2, y - 5, A.title, { col: '#fff1c8' }); rows.forEach((l, i) => drawText(c, l, x + 10, y + 13 + i * 9, HUI.paper));
  let bx = x + 10; for (const o of A.opts) { const bw = textW(o[0]) + 16; hBtn(c, bx, y + h - 21, bw, 15, o[0], () => { TOWN.ask = null; o[1](); G.dirty = true; }, { off: !!o[2], why: o[3], main: bx === x + 10 && !o[2] }); bx += bw + 5; }
  c.globalAlpha = 1;
}
// what is under the mouse, if it is somebody
function hUnitTip(q) {
  const k = q.hp / q.maxhp, hw = q.st === 'down' ? 'down' : k > .85 ? 'unhurt' : k > .5 ? 'hurt' : k > .25 ? 'badly hurt' : 'nearly done';
  if (q.a && q.a.c) return [[q.a.n + ', ' + HCLS[q.a.c].n.toLowerCase(), HSQ[q.a.sq].col, HUI_IC.sword], [HRANK[hRankOf(q.a)].toLowerCase() + ' of squad ' + HSQ[q.a.sq].n + ': ' + hw, HUI.paper]];
  if (q.b) return [...hBeastTip(q.b).slice(0, 2), [(q.role === 'pack' ? 'runs with the pack' : q.role === 'heel' ? 'at your heel' : q.b.tr > 0 ? 'training' : 'in its pen') + ': ' + hw, HUI.dim]];
  const mine = q.team === 0, wild = q.team === 1;
  return [[(q.name || 'someone').toUpperCase(), mine ? '#9bcc68' : wild ? '#d9a066' : '#ff9a8a', mine ? null : HUI_IC.skull], [q.prey ? 'it will run' : q.calm ? 'it has not seen you' : mine ? hw : q.flee > 0 ? 'running' : hw, HUI.paper]];
}
// a patch of the picture that takes presses meant for nothing: laid under the buttons drawn since index n
function hUnder(n, x, y, w, h) { HITS_NEXT.splice(n, 0, { x, y, w, h, fn: () => { }, slot: false }); }
// a line of words on a strip of glass, centred at cx
function hStrip(c, cx, y, s, col) { const w = textW(s) + 12, x = round(cx - w / 2); hPlate(c, x, y - 2, w, 12, 'glass'); textC(c, s, cx, y, col || HUI.dim, 1, textS); }
// the big words across the middle: a cast title between two rules of bronze
function hBigWords(c, uw, uh) {
  const B = G.banner, t = B.t, a = clamp(min(t / 25, (230 - t) / 30), 0, 1), sc = textW(B.text, 2) > uw - 8 ? 1 : 2, y = round(uh * .24), tw = textW(B.text, sc); c.globalAlpha = a;
  const rw = min(uw - 20, tw + 60), rx = round(uw / 2 - rw / 2), ry = y + sc * 9 + 3, grow = clamp(t / 30, 0, 1), cw = round(rw * grow);
  c.fillStyle = 'rgba(13,10,20,.5)'; c.fillRect(round(uw / 2 - cw / 2), ry, cw, 3); c.fillStyle = HUI.br[4]; c.fillRect(round(uw / 2 - cw / 2), ry, cw, 1); c.fillStyle = HUI.br[1]; c.fillRect(round(uw / 2 - cw / 2), ry + 1, cw, 1);
  for (const s of [-1, 1]) { const dx = round(uw / 2 + s * (cw / 2 + 3)); c.fillStyle = HUI.ink; c.fillRect(dx - 2, ry - 2, 5, 5); c.fillStyle = HUI.br[5]; c.fillRect(dx - 1, ry - 1, 3, 3); c.fillStyle = HUI.br[2]; c.fillRect(dx, ry, 1, 1); }
  textC(c, B.text, uw / 2, y, HUI.gold, sc, textO);
  if (B.sub) wrapText(B.sub, uw - 12).forEach((l, i) => textC(c, l, uw / 2, y + 22 + i * 10, '#fff', 1, textO)); c.globalAlpha = 1;
}
// what can be done here, said over the thing itself: a key and the words
// what E would do here; held, its underline fills as the work goes (so nothing hangs over the work itself)
function hPrompt(c, x, y, label, prog) {
  const k = mobileDevice ? '' : 'E', kw = k ? textW(k) + 9 : 0, w = textW(label) + 10 + kw, bx = round(x - w / 2), by = round(y);
  hPlate(c, bx, by, w, 13, 'glass'); c.fillStyle = HUI.br[3]; c.fillRect(bx, by + 12, w, 1); if (k) hKeyCap(c, bx + 3, by + 2, k); textS(c, label, bx + 5 + kw, by + 3, '#fff1a8');
  if (prog !== undefined) { const f = round((w - 2) * clamp(prog, 0, 1)); c.fillStyle = HUI.ir[0]; c.fillRect(bx + 1, by + 11, w - 2, 3); c.fillStyle = HUI.gold; c.fillRect(bx + 1, by + 11, f, 3); c.fillStyle = '#fff6d8'; c.fillRect(bx + 1, by + 11, f, 1); }
}

// ---------------- everything written over the world ----------------
function drawTownHud(c) {
  const S = HS, u = HU.cmd; if (!S || !u) return; const uw = VS.uw, uh = VS.uh, open = !!UI.open, cmd = TOWN.cmdv, mob = mobileDevice; TOWN.tip = null; let over = false;
  const box = (x, y, w, h) => { if (inR(x, y, w, h)) over = true; if (!open) hit(x, y, w, h, () => { }); };
  if (UI.open === 'wartable') { TOWN.overUi = true; return; }
  if (!open) hit(0, 0, uw, uh, hWorldClick);   // (the lowest of all: a press nothing else takes is a press on the world)
  const bh = hTopBar(c, uw, box);
  if (open) { TOWN.overUi = true; return; }   // (a panel stands open over all this: the rest waits, and the panel shows the tip)
  // right: the map of what lies around, in its frame, and four ways to see more
  const big = uw > 330, mw = big ? 104 : 70, mh = big ? 64 : 44, mx = uw - mw - 6, my = bh + 7;
  hPlate(c, mx - 3, my - 3, mw + 6, mh + 6, 'card'); box(mx - 3, my - 3, mw + 6, mh + 6); hit(mx, my, mw, mh, hTableToggle, false, 'btn:minimap'); hMiniDraw(c, mx, my, mw, mh);
  { let ry = my + mh + 6; const bw = mob ? mw + 2 : 98, bht = mob ? 17 : 14, bx = uw - 5 - bw;
    const B = [[cmd ? 'ON FOOT' : 'COMMAND', () => hCmdView(!TOWN.cmdv), 'TAB', cmd ? HUI_IC.boots : HUI_IC.eye, 'look down on the field: choose squads, send them, set how they stand. the day slows to a crawl'], ['WAR TABLE', hTableToggle, 'M', HUI_IC.map, 'the whole country: who holds what, and where a squad could be sent without you'], ['TOWN', () => toggleUI('town'), 'T', HUI_IC.book, 'the town book: what is in the stores and how it is made, what the council is learning, the deeds'], ['PEOPLE', () => toggleUI('hearth'), 'L', HICON.folk, 'everyone in the town, and what each is doing'],
      ...(hRealmOn() ? [['REALM', () => hRealmOpen(), 'R', hRIc('banner'), 'the realm beyond the hills: its talk, its roll, the four houses, the market and the other hearths. Every warden in it is played by the game', (c, x, y, w, h) => hRealmBadge(c, x, y, w, h, 'R')]] : []),
      ...(hGrimAny() ? [['GRIMOIRE', () => hGrimOpen(), 'B', HWIC.book, 'your spells and which four are to hand, the runes and the brews, the pages found in the old places, and the bestiary']] : [])];
    for (const q of B) { if (hBtn(c, bx, ry, bw, bht, q[0], q[1], { on: q[2] === 'TAB' && cmd, icon: q[3], key: q[2], left: 1, tip: [[q[0], HUI.gold, q[3]], ...wrapText(q[4], 190).map(l => [l, HUI.dim])] }) || inR(bx, ry, bw, bht)) over = true; if (q[5]) q[5](c, bx, ry, bw, bht); ry += bht + (uh < 340 && !mob ? 2 : 3); } }   // (closer together on a short screen: five of them, and a card under them)
  // left: (on a phone, yourself first) what to do next, then the news
  let ly = bh + 7; const lx = mob ? max(5, touchBarRight() + 4) : 6, gw = min(184, uw - mw - 18 - lx);   // (on a touch screen the pills stand down the left edge: this column starts after them)
  if (mob) { const sh = hSpellStrip(c, lx, ly, box); if (sh) ly += sh + 3; ly += hVitals(c, lx, ly, box) + 4; const rows = hStripRows(); if (rows) { box(lx, ly, hStripW(), 13 * rows); ly += hArmyStrip(c, lx, ly) + 4; } }
  if (!cmd) { const gh = gw > 90 ? hGoalCard(c, lx, ly, gw) : 0; if (gh) { box(lx, ly, gw, gh); ly += gh + 6; } }
  // middle: a raid on its way, word of what was done (kept clear of the column on the left where there is room for it),
  // and the telling of the last raid; then the news down the left, giving way to them where there is not
  { const rh0 = hRaidHud(c, bh + 5), rh = rh0 + hBossBar(c, bh + 5 + rh0), tb = hToastDraw(c, bh + 5 + rh, lx + gw + 4, mx - 8), rb = hReportDraw(c, bh + 9 + rh + (tb ? tb[3] - tb[1] + 6 : 0), box);
    hFeedDraw(c, lx + 3, ly, max(gw - 6, 120), [hBannerBox(uw, uh), tb, rb]); }
  // bottom left: the squads, and yourself
  // (and over your wounds, the spells to hand: 34-grimoire.js)
  if (!mob) { const vy = uh - 40; hVitals(c, 5, vy, box); const sh = hSpellStrip(c, 5, vy - 26, box), rows = hStripRows(); if (rows) { const sy = vy - (sh ? 26 : 0) - 13 * rows - 4; box(5, sy, hStripW(), 13 * rows); hArmyStrip(c, 5, sy); } }
  // bottom middle: the orders (in the view from above), or the card of what is chosen
  if (cmd) { const n = HITS_NEXT.length, r = hCmdBar(c); hUnder(n, r[0], r[1], r[2], r[3]); if (inR(r[0], r[1], r[2], r[3])) over = true;
    const ls = wrapText(mob ? 'touch the ground: the chosen squads go there. touch a foe: at them' : 'click the ground: the chosen squads go there. click a foe: at them. right-drag or W A S D: look around', max(150, r[2] - 8));
    ls.forEach((l, i) => hStrip(c, round(r[0] + r[2] / 2), r[1] - 6 - (ls.length - i) * 13, l)); }   // (over the bar, and as wide: clear of the squads, bottom left)
  else hCard(c, box);
  hAskDraw(c, box); hRealmCorner(c, uw, uh, box);
  if (HARMY.wheel) hWheelDraw(c);
  // what the fire says: a strip of warm glass, the words coming as they are spoken
  if (G.sayCur && !G.dialog) {
    const s = G.sayCur, w = min(304, uw - 30), lines = wrapText(s.text, w - 26), h = lines.length * 9 + 10, sx = round((uw - w) / 2), sy = mob ? bh + 40 : uh - (TOWN.sel ? 126 : cmd ? 66 : 26) - h; let left = floor(s.t / 1.4);
    c.globalAlpha = clamp((s.text.length * 1.4 + 190 - s.t) / 30, 0, 1); hPlate(c, sx, sy, w, h, 'card', HUI.ember); c.drawImage(HUI_IC.fire, sx + 5, sy + 5);
    lines.forEach((l, i) => { if (left <= 0) return; drawText(c, l.slice(0, left), sx + 17, sy + 6 + i * 9, '#fff1a8'); left -= l.length + 1; }); c.globalAlpha = 1;
  }
  if (G.banner && G.banner.t >= 0) hBigWords(c, uw, uh);
  if (HWD.fall > 0) textC(c, 'YOU ARE DOWN', uw / 2, round(uh * .42), '#e2483b', 2, textO);
  if (G.savedNote) { const s = G.savedNote.ok ? 'saved' : 'could not save'; c.globalAlpha = clamp((120 - G.savedNote.t) / 30, 0, 1); c.drawImage(G.savedNote.ok ? HUI_IC.tick : HUI_IC.skull, uw - 12 - textW(s), uh - 11); textS(c, s, uw - 4 - textW(s), uh - 12, G.savedNote.ok ? HUI.good : HUI.bad); c.globalAlpha = 1; }
  // the keys, while they are new
  if (!mob && !cmd && !TOWN.sel && !TOWN.ask && hTownDay() < 3 && uw > 420) {
    const keys = uw > 600 ? [['WASD', 'walk'], ['SHIFT', 'run'], ['CLICK', 'strike'], ['RIGHT', 'guard'], ['SPACE', 'roll'], ['E', 'use'], ['Q', 'orders'], ['T', 'town']] : [['WASD', 'walk'], ['CLICK', 'strike'], ['RIGHT', 'guard'], ['SPACE', 'roll'], ['E', 'use']];
    let w = 8; for (const [k, s] of keys) w += textW(k) + 6 + 3 + textW(s) + 9; const cx = max(uw / 2, 172 + w / 2);
    if (cx + w / 2 < uw - 2) { let kx = round(cx - w / 2); hPlate(c, kx, uh - 17, w, 14, 'glass'); kx += 5; for (const [k, s] of keys) { kx += hKeyCap(c, kx, uh - 15, k) + 3; drawText(c, s, kx, uh - 14, HUI.dim); kx += textW(s) + 9; } }
  }
  // under the mouse: someone, or a lot not yet chosen
  if (!TOWN.tip && !over) {
    const f = TOWN.hoverFolk, hk = TOWN.hoverKey, q = TOWN.hoverUnit;
    if (q && (cmd || !HWD.danger)) TOWN.tip = hUnitTip(q);
    else if (f) { const d = hFolkDoing(f); TOWN.tip = [[f.n, HUI.gold, HICON.folk], [d[0], HUI.text], [d[1], HUI.dim]]; }
    else if (hk === 'gw' || hk === 'ge') { if (hk !== TOWN.sel) { const g = hGateOf(hk === 'gw' ? -1 : 1); TOWN.tip = [['THE ' + (hk === 'gw' ? 'WEST' : 'EAST') + ' ROAD', HUI.gold], [g.lv ? HGATE[g.lv].n.toLowerCase() + (g.hp <= 0 ? ', broken through' : '') : 'open: click to close it with a gate', HUI.dim]]; } }
    else if (hk && hk !== TOWN.sel) { const L = S.lots[hk], i = hKeyI(hk); TOWN.tip = hk === '0p' ? [['THE HEARTH', HUI.ember, HUI_IC.fire], ['town level ' + HROMAN[S.fire] + ': ' + HFIRE[S.fire].n.toLowerCase(), HUI.dim]] : abs(i) > hReach() ? [['BEYOND THE LIGHT', HUI.mute]] : L ? hLotTip(hk, L) : [[hKeyRow(hk) === 's' ? 'OPEN GROUND' : S.ruins[hk] ? 'OLD WALLS' : 'EMPTY PLOT', '#fff1a8', HUI_IC.hammer], ['click to build', HUI.mute]]; }
  }
  TOWN.overUi = over; if (TOWN.tip && (!mob || mouse.held)) hTipDraw(c, TOWN.tip);   // (on a touch screen: only while a finger is down)
}
// what a lot is, said in a few lines
function hLotTip(key, L) {
  const D = HB[L.k], d = L.lv ? hDef(L) : D.lv[0], out = [[d.n, HUI.gold], ['level ' + max(L.lv, 0) + ' of ' + D.lv.length, HUI.dim]];
  if (L.up) out.push(['going up: ' + round(L.b * 100) + '%', HUI.paper]);
  else if (hJob(D) && L.lv > 0) { const n = hWorkers(key), r = hLotRes(L); out.push([n + ' at work: ~' + round(hLotRate(L, n)) + ' ' + r + ' a day', n ? HRES_COL[r] : HUI.bad, HICON[r]]); if (L.short && n) out.push(['idle: nothing to work with', HUI.bad]); }
  return out;
}

// ---------------- the card of the chosen lot ----------------
const HCARD = { h: 116, ftab: 0 };
function hCardRect(hh) {
  const uw = VS.uw, uh = VS.uh, w = min(uw - 12, 368), h = hh || HCARD.h, mob = mobileDevice, left = mob ? 0 : 172, x = uw - left - 8 >= w ? round(left + (uw - left - w) / 2) : round((uw - w) / 2);
  return [x, mob ? max(44, round(uh * .5 - h / 2)) : uh - h - 7, w, h];
}
function hCard(c, box) {
  const S = HS, key = TOWN.sel; if (!key) return; const i = hKeyI(key), far = abs(i) > hReach(), [x, y, w, h] = hCardRect(far ? 56 : 0), L = S.lots[key];
  const title = key === 'gw' || key === 'ge' ? 'THE ' + (key === 'gw' ? 'WEST' : 'EAST') + ' ROAD' : key === '0p' ? 'THE HEARTH' : abs(i) > hReach() ? 'BEYOND THE LIGHT' : !L ? (hKeyRow(key) === 's' ? 'OPEN GROUND' : S.ruins[key] ? 'OLD WALLS' : 'EMPTY PLOT') : L.up ? HB[L.k].lv[L.lv].n : hDef(L).n;
  hPlate(c, x, y, w, h, 'panel', L && L.fire ? '#ff6b6b' : key === '0p' ? HUI.ember : null); box(x, y - 5, w, h + 5); hPlaque(c, x + w / 2, y - 5, title, { col: L && L.fire ? '#ffd0c8' : undefined });
  if (key === 'gw' || key === 'ge') hCardGate(c, x, y, w, h, key === 'gw' ? -1 : 1);
  else if (key === '0p') hCardFire(c, x, y, w, h);
  else if (far) {   // (a short card: when this ground is lit, and the way to the fire)
    const lv = min(HFIRE.length - 1, abs(i)); c.drawImage(HUI_IC.lock, x + 12, y + 11);
    drawText(c, 'The fire does not reach this far.', x + 22, y + 10, HUI.dim);
    drawText(c, touchFitLabel('It is lit at town level ' + HROMAN[lv] + ': ' + HFIRE[lv].n.toLowerCase() + '.', w - 50), x + 22, y + 20, HUI.text);
    const lab = 'TO THE HEARTH'; hBtn(c, x + 12, y + h - 20, textW(lab) + 26, 14, lab, () => { TOWN.sel = '0p'; TOWN.razeAsk = null; sfx('ui'); }, { icon: HUI_IC.fire, main: 1, tag: 'btn:to hearth', tip: [['THE HEARTH', HUI.ember, HUI_IC.fire], ['its card: what raising it costs, and what it needs', HUI.dim]] });
  }
  else if (!L) hCardBuild(c, x, y, w, h, key);
  else hCardLot(c, x, y, w, h, key, L);
  hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { TOWN.sel = null; TOWN.razeAsk = null; sfx('ui'); });
}
// what could be raised here: a tile for each kind, the ones not yet in reach dimmed and locked
function hCardBuild(c, x, y, w, h, key) {
  const row = hKeyRow(key), kinds = Object.keys(HB).filter(q => HB[q].row === row).sort((a, b) => HB[a].fire - HB[b].fire), ruin = HS.ruins[key];
  drawText(c, ruin ? 'build here and its stone is yours' : 'what will stand here?', x + 10, y + 8, HUI.dim);
  const per = 5, pages = ceil(kinds.length / per), pg = TOWN.bpage = clamp(TOWN.bpage | 0, 0, pages - 1), shown = kinds.slice(pg * per, pg * per + per);
  if (pages > 1) { const px = x + w - 72; hBtn(c, px, y + 6, 13, 11, '<', () => { TOWN.bpage = (pg + pages - 1) % pages; sfx('ui'); }); hPips(c, px + 17, y + 10, pages, pg + 1, HUI.gold, { s: 3, gap: 2 }); hBtn(c, px + 19 + pages * 5, y + 6, 13, 11, '>', () => { TOWN.bpage = (pg + 1) % pages; sfx('ui'); }); }
  const cw = min(70, floor((w - 16) / per)), x0 = x + round((w - cw * shown.length) / 2);
  shown.forEach((kind, j) => {
    const D = HB[kind], d0 = D.lv[0], why = hWhyNot(key, kind), lock = HS.fire < D.fire, bx = x0 + j * cw + 1, by = y + 21, bw = cw - 4, bh = h - 28, hv = inR(bx, by, bw, bh);
    hPlate(c, bx, by, bw, bh, 'inset'); if (hv && !why) { c.fillStyle = 'rgba(255,211,90,.09)'; c.fillRect(bx, by, bw, bh); c.fillStyle = HUI.gold; c.fillRect(bx, by, bw, 1); }
    c.globalAlpha = lock ? .3 : why ? .55 : 1; hThumb(c, hearthSprite(kind, 1, 3), bx + 3, by + 4, bw - 6, 40); c.globalAlpha = 1;
    if (lock) { c.drawImage(HUI_IC.lock, bx + bw / 2 - 2, by + 20); }
    const nm = D.n; textC(c, nm, bx + bw / 2, by + 48, lock ? HUI.mute : why ? HUI.dim : HUI.text, min(1, (bw - 4) / textW(nm)), drawText);
    if (lock) textC(c, 'level ' + HROMAN[D.fire], bx + bw / 2, by + 60, HUI.mute, 1, drawText); else hCostRow(c, d0.c, round(bx + bw / 2), by + 60, true);
    if (D.one && Object.values(HS.lots).some(q => q.k === kind)) { c.drawImage(HUI_IC.tick, bx + bw - 9, by + 3); }
    if (hv) TOWN.tip = [[d0.n, HUI.gold, HUI_IC.hammer], ...wrapText(D.d, 200).map(l => [l, HUI.paper]), ...(hJob(D) ? [[D.res ? 'brings in ' + D.res : 'makes ' + D.make.map(m => m.out).join(', '), D.res ? HRES_COL[D.res] : HRES_COL[D.make[0].out]]] : []), [why || 'takes ' + d0.t + 's alone, less with idle hands. ' + D.lv.length + ' levels', why ? HUI.bad : HUI.mute]];
    hit(bx, by, bw, bh, () => { hBuild(key, kind); }, false, 'btn:build ' + kind);
  });
}
// a building: its picture and level, then what it does (and the hands it takes), then raise it, or take it down
function hCardLot(c, x, y, w, h, key, L) {
  const S = HS, D = HB[L.k], d = L.lv > 0 ? hDef(L) : D.lv[0], N = L.lv > 0 && !L.up ? hNext(L) : null, s = hearthSprite(L.k, max(1, L.lv + (L.up ? 1 : 0)), L.seed);
  // the picture, in its frame, and the levels under it
  const pw = 74; hPlate(c, x + 8, y + 9, pw, h - 30, 'inset'); hThumb(c, s, x + 11, y + 12, pw - 6, h - 37);
  { const n = D.lv.length, pw2 = n * 6 - 2; hPips(c, x + 8 + round((pw - pw2) / 2), y + h - 16, n, L.lv, HUI.gold, { next: L.up }); }
  const tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21; let ly = y + 9;
  { const st = L.fire ? 'ON FIRE' : L.up ? 'GOING UP' : 'LEVEL ' + L.lv + ' OF ' + D.lv.length, col = L.fire ? '#ff6b6b' : L.up ? HUI.sky : HUI.dim; drawText(c, st, tx, ly, col); if (!L.up && !L.fire && tw > 150) drawText(c, D.n.toLowerCase(), tx + textW(st) + 6, ly, HUI.mute); ly += 12; }
  // a forge has two faces: its work, and what it makes for your own hands
  const arms = L.k === 'forge' && !L.up && !L.fire && L.lv > 0, tab = arms ? HCARD.ftab | 0 : 0;
  if (arms) { const ready = hArmsList().some(o => !o.why); ['WORK', 'ARMS'].forEach((t, i) => { const bx = x + w - 21 - (2 - i) * 43; hBtn(c, bx, y + 6, 41, 11, t, () => { HCARD.ftab = i; sfx('ui'); }, { on: tab === i, tag: 'btn:forge ' + t, tip: i ? [['ARMS', HUI.gold, HUI_IC.sword], ['blades, coats, a shield, fire pots and tools for your own hands', HUI.dim]] : [['WORK', HUI.gold, HUI_IC.hammer], ['the smiths: their hands and what they make', HUI.dim]] }); if (i && ready && tab !== 1 && (G.time >> 4) & 1) { c.fillStyle = HUI.gold; c.fillRect(bx + 36, y + 8, 2, 2); } }); }
  if (L.up) {
    hBar(c, tx, ly, tw - 8, 5, L.b, HUI.gold, { shine: 1, ticks: 4 }); ly += 11; const idle = min(4, hIdle()), at = S.queue.indexOf(key);
    drawText(c, 'builders: you' + (idle ? ' and ' + idle + ' more' : ''), tx, ly, HUI.paper); ly += 10;
    drawText(c, at > 0 ? 'waiting its turn: ' + at + ' ahead of it' : idle < 4 ? 'idle hands build with you: it goes faster' : 'four pairs of hands: as fast as it goes', tx, ly, HUI.mute);
  } else if (tab === 1) hCardArms(c, tx, ly - 1, tw, by - 2);
  else {
    const bare = L.k === 'barracks' || L.k === 'kennel' || L.k === 'council' || hJob(D);   // (these have too much of their own to say)
    if (!bare) { wrapText(D.d, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, HUI.dim); ly += 9; }); ly += 3; }
    if (L.k === 'barracks') hCardBarracks(c, tx, ly - 2, tw, key, L);
    else if (L.k === 'kennel') hCardKennel(c, tx, ly - 2, tw, key, L);
    else if (L.k === 'council') hCardCouncil(c, tx, ly, tw);
    else if (d.range) { c.drawImage(HUI_IC.sword, tx, ly); drawText(c, 'shoots ' + round(d.range / T) + ' paces each way', tx + 11, ly, HUI.text); }
    else if (hJob(D)) ly = hCardWork(c, tx, ly, tw, key, L, d);
    else if (d.beds) { c.drawImage(HUI_IC.bed, tx, ly); drawText(c, 'beds for ' + (d.beds + (hTech('charter') ? 2 : 0)), tx + 11, ly, HUI.text); }
    else if (d.cap) { c.drawImage(HICON.wood, tx, ly); drawText(c, 'the town can keep ' + round(d.cap * (hTech('granary') ? 1.25 : 1)) + ' more of each', tx + 11, ly, HUI.text); }
    else if (d.boost) { c.drawImage(HICON.food, tx, ly); drawText(c, 'every field gives ' + round(d.boost * 100) + '% more', tx + 11, ly, HRES_COL.food); }
  }
  if (L.fire) {   // alight: nothing else matters until it is out
    const idle = hIdle(), lab = L.bucket ? 'BUCKETS ON THE WAY' : 'BUCKET LINE', bw = textW(lab) + 16;
    hBtn(c, tx, by, bw, 15, lab, () => { L.bucket = 1; sfx('ui'); hSay('Hands to the ' + d.n.toLowerCase() + ', with buckets.'); }, { off: !!L.bucket || idle < 1, main: 1 });
    drawText(c, idle < 1 && !L.bucket ? 'nobody is free to carry water' : hRaidOn() && !L.bucket ? 'or go yourself, and beat it out' : 'it will be out soon', tx + bw + 6, by + 4, HUI.bad); return;
  }
  if (N && tab !== 1) {
    const why = hUpgradeWhy(key);
    hRaiseRow(c, tx, by, x + w - 80 - tx, (L.k === 'barracks' ? 'TO ' : 'RAISE: ') + N.n, 'RAISE', N.c, () => hUpgrade(key), { off: !!why, main: !why, icon: HUI_IC.up, why, tag: 'btn:raise', tip: [[N.n, HUI.gold, HUI_IC.up], ...hNextLines(L, N), [why || 'takes ' + N.t + 's alone, less with idle hands', why ? HUI.bad : HUI.mute]] });
  } else if (!L.up && tab !== 1) drawText(c, 'as good as it gets', tx, by + 4, HUI.gold);
  const ask = TOWN.razeAsk === key;
  if (tab !== 1) hBtn(c, x + w - 72, by, 62, 15, ask ? 'SURE?' : L.up && !L.lv ? 'CANCEL' : 'TAKE DOWN', () => { if (ask) { hRaze(key); TOWN.razeAsk = null; TOWN.sel = null; } else { TOWN.razeAsk = key; sfx('ui'); } }, { danger: 1, tag: 'btn:raze' });
}
// a council hall's card: what its people are learning and how long it has to go, or that they sit idle; the way to the council's page
function hCardCouncil(c, tx, ly, tw) {
  const S = HS, R = S.res, T = R && hTechOf(R.id), teal = '#8ff5e6';
  // (the way to its page, at the top right, where a forge has its two faces)
  { const lab = 'THE COUNCIL', bw = textW(lab) + (mobileDevice ? 30 : 42); hBtn(c, tx + tw - 11 - bw, ly - 15, bw, 11, lab, () => { HBOOK.tab = 1; if (UI.open !== 'town') toggleUI('town'); sfx('ui'); }, { icon: HUI_IC.book, key: 'T', main: !T, tag: 'btn:council', tip: [['THE COUNCIL', HUI.gold, HUI_IC.book], ['its page of the town book: all it could learn, and what each would do', HUI.dim]] }); }
  c.drawImage(HUI_IC.flask, tx, ly);
  if (T) {
    drawText(c, touchFitLabel('LEARNING: ' + T.n, tw - 12), tx + 11, ly, teal); ly += 11;
    hBar(c, tx, ly, tw - 8, 5, R.p, teal, { shine: 1, ticks: 4 }); ly += 9;
    drawText(c, touchFitLabel(T.d, tw), tx, ly, HUI.dim); ly += 10;
    const hrs = max(1, ceil((1 - R.p) * hResearchDays(T) * 24)); drawText(c, 'about ' + hrs + (hrs === 1 ? ' hour' : ' hours') + ' to go', tx, ly, HUI.mute);
  } else {
    drawText(c, 'THE COUNCIL SITS IDLE', tx + 11, ly, HUI.dim); ly += 12;
    const can = HTECH.filter(q => !hResearchWhy(q)).length;
    wrapText(can ? can + (can === 1 ? ' thing it could' : ' things it could') + ' set itself to now' : 'nothing it could learn yet: more in the store, or a bigger hall', tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, can ? HUI.good : HUI.mute); ly += 9; }); ly += 1;
    drawText(c, 'known: ' + Object.keys(S.tech).length + ' of ' + HTECH.length, tx, ly, HUI.mute);
  }
}
// the width a price takes when it is written out
function hCostW(cost) { let w = 0; HCOST.forEach((r, k) => { const n = (cost && cost[k]) | 0; if (n) w += 10 + textW(String(n)) + 5; }); return w ? w - 5 : textW('free'); }
// a button to raise something, its price after it: in the room there is, its words shorten first, then the price goes over it
function hRaiseRow(c, tx, by, room, lab, short, cost, fn, o, pack) {
  const cw = hCostW(cost), l = textW(lab) + 32 + cw <= room ? lab : short, bw = textW(l) + 26;
  hBtn(c, tx, by, bw, 15, l, fn, o);
  if (bw + 6 + cw <= room) hCostRow(c, cost, tx + bw + 6, by + 4, false, pack); else hCostRow(c, cost, tx, by - 11, false, pack);
}
// what the next level brings, in a line or two
function hNextLines(L, N) {
  const d = hDef(L), out = [];
  for (const [k, word] of [['beds', 'beds'], ['slots', 'pairs of hands'], ['rate', 'a day for each'], ['troops', 'soldiers'], ['pens', 'pens'], ['cap', 'kept of each'], ['range', 'reach'], ['dmg', 'arrow strength'], ['boost', 'boost']]) if (N[k] !== undefined && N[k] !== d[k]) out.push([word + ': ' + (k === 'boost' ? round(d[k] * 100) + '%' : d[k] | 0) + ' > ' + (k === 'boost' ? round(N[k] * 100) + '%' : N[k]), HUI.good]);
  for (const m of HB[L.k].make || []) if (m.lv === L.lv + 1) out.push(['can now ' + m.n.toLowerCase() + (m.tech && !hTech(m.tech) ? ' (once the council knows ' + hTechOf(m.tech).n.toLowerCase() + ')' : ''), HUI.sky]);
  return out;
}
// the hands at a yard or a workshop, and what they make of what
function hCardWork(c, tx, ly, tw, key, L, d) {
  const D = HB[L.k], n = hWorkers(key), want = hWant(L), hands = hHands(L), m = hRecipe(L), out = hLotRes(L), rate = hLotRate(L, max(1, n));
  // the hands: a mark for each place, the ones taken lit
  drawText(c, 'HANDS', tx, ly + 2, n ? HUI.dim : HUI.bad); const px = tx + 34; hPips(c, px, ly + 2, hands, n, HUI.sky, { s: 5, gap: 2 }); let bx = px + hands * 7 + 4;
  hBtn(c, bx, ly - 1, 13, 12, '-', () => { L.w = max(0, want - 1); hAssign(); hDirty(); sfx('ui'); }, { off: want <= 0, tip: [['FEWER HANDS', HUI.gold], ['they go back to building, or to another yard', HUI.dim]] });
  hBtn(c, bx + 15, ly - 1, 13, 12, '+', () => { L.w = min(hands, want + 1); hAssign(); hDirty(); sfx('ui'); }, { off: want >= hands, tip: [['MORE HANDS', HUI.gold], [hIdle() ? hIdle() + ' idle in the town' : 'nobody is idle: someone will be taken from another yard', HUI.dim]] });
  if (want > n) drawText(c, 'wants ' + want, bx + 32, ly + 2, HUI.mute);
  ly += 15;
  // what goes in, and what comes out
  { let fx = tx; if (m) { for (const r in m.in) { c.drawImage(HICON[r], fx, ly); drawText(c, String(m.in[r]), fx + 10, ly + 1, HS.stock[r] >= m.in[r] ? HUI.text : HUI.bad); fx += 16 + textW(String(m.in[r])); } c.drawImage(HUI_IC.arrow, fx, ly + 1); fx += 9; }
    c.drawImage(HICON[out], fx, ly); const s = '~' + round(rate * (n ? 1 : 0)) + ' ' + out + ' a day'; drawText(c, s, fx + 10, ly + 1, n ? HRES_COL[out] : HUI.mute); fx += 14 + textW(s);
    if (inR(tx, ly - 1, fx - tx, 10)) TOWN.tip = [[(m ? m.n : 'BRINGS IN ' + out.toUpperCase()), HRES_COL[out], HICON[out]], [m ? Object.keys(m.in).map(r => m.in[r] + ' ' + r).join(' and ') + ' from the store make one ' + out : 'carried in from past the lamps', HUI.paper], ['each pair of hands: ~' + round(hLotRate(L, 1)) + ' a day, as things stand', HUI.dim], ...(HS.hungry > 6 ? [['hungry folk work at half pace', HUI.bad]] : [])]; }
  ly += 11;
  if (L.short && n) { drawText(c, 'idle: nothing in the store to work with', tx, ly, HUI.bad); ly += 10; }
  // a workshop with more than one work: choose it
  if (D.make && D.make.length > 1) {
    let rx = tx; for (let i = 0; i < D.make.length; i++) { const M = D.make[i], ok = hRecipeOk(L, M), lab = M.n, bw = textW(lab) + 14 + 9, why = ok ? '' : M.lv && L.lv < M.lv ? 'needs a ' + D.lv[M.lv - 1].n.toLowerCase() : 'the council must learn ' + hTechOf(M.tech).n.toLowerCase();
      hBtn(c, rx, ly - 1, bw, 12, lab, () => hRecipeSet(key, i), { on: (L.rx | 0) === i || (!hRecipeOk(L, D.make[L.rx | 0] || M) && i === 0), off: !ok, why, icon: HICON[M.out], tag: 'btn:make ' + M.out }); rx += bw + 3; }
    ly += 14;
  }
  return ly;
}
// the hearth: what it is, how far its light goes, what the next fire wants
function hCardFire(c, x, y, w, h) {
  const S = HS, s = hHearthSpr(), N = HFIRE[S.fire + 1], pw = 74, tx = x + pw + 16, tw = w - pw - 28, by = y + h - 21;
  hPlate(c, x + 8, y + 9, pw, h - 30, 'inset'); hThumb(c, s, x + 11, y + 12, pw - 6, h - 40);
  if (S.fire) { const q = s.fire[0], kx = min(1, (pw - 6) / s.w, (h - 40) / s.h); if (q) hFlame(c, x + 11 + round((pw - 6) / 2) + round((q[0] - s.ax) * kx), y + h - 28 - round((s.h - q[1]) * kx), max(2, q[2] * kx), hFlameK()); }
  hPips(c, x + 8 + round((pw - 46) / 2), y + h - 16, 8, S.fire, HUI.ember, { s: 4, gap: 2 });
  let ly = y + 9; drawText(c, 'TOWN LEVEL ' + HROMAN[S.fire] + ' OF VIII', tx, ly, HUI.ember); ly += 11;
  const txt = !S.fire ? 'A ring of cold stones. Wood would wake it, and a fire can be seen from the road.' : S.low ? 'It burns low. There is no wood in the store to feed it, and nobody comes to a dying light.' : 'It feeds itself from the store: about ' + round((1 + .5 * S.fire) * hFeedCost()) + ' wood a day.';
  wrapText(txt, tw).slice(0, 2).forEach(l => { drawText(c, l, tx, ly, HUI.dim); ly += 9; }); ly += 2;
  // the light: seven lots each way, the ones it holds lit
  if (S.fire) { drawText(c, 'LIGHT', tx, ly, HUI.mute); hPips(c, tx + 32, ly + 1, 7, hReach(), '#ffd98a', { s: 5, gap: 2 }); ly += 11; }
  // what the next fire wants beyond goods: a hall, something learned
  if (N && (N.hall || N.tech)) { let rx = tx; const need = (ok, s) => { c.drawImage(ok ? HUI_IC.tick : HUI_IC.lock, rx, ly + 1); drawText(c, s, rx + 8, ly, ok ? HUI.good : HUI.bad); rx += 14 + textW(s); };
    if (N.hall) need(hHallLv() >= N.hall, HB.council.lv[N.hall - 1].n.toLowerCase()); if (N.tech) need(hTech(N.tech), hTechOf(N.tech).n.toLowerCase()); ly += 11; }
  // (where the price of the next fire will not fit beside its button it goes over it, and the row above moves up)
  const fits = !N || textW(!S.fire ? 'LIGHT' : 'RAISE') + 32 + hCostW(N.c) <= x + w - 10 - tx, ky = by - (fits ? 18 : 30);
  if (S.fire >= 2) {   // a companion, out of the fire itself
    const why = hKinWhy(), lab = 'EMBERKIN', bw = textW(lab) + 26; hBtn(c, tx, ky, bw, 14, lab, hKindle, { off: !!why, icon: HUI_IC.fire, why, tip: [['KINDLE AN EMBERKIN', '#ffb04a', HUI_IC.fire], ['a little of your fire on two legs: it goes where you go and fights what you fight', HUI.dim]] });
    const cw2 = hCostRow(c, HKIN_COST, tx + bw + 6, ky + 4, false); drawText(c, S.kin.length + ' of ' + hKinCap(), tx + bw + 14 + cw2, ky + 4, '#ffb04a');
  }
  if (N) {
    const first = !S.fire, can = first ? S.stock.wood + S.pack.wood >= N.c[0] : !hFireWhy();
    hRaiseRow(c, tx, by, x + w - 10 - tx, first ? 'STRIKE THE SPARK' : 'RAISE: ' + N.n, first ? 'LIGHT' : 'RAISE', N.c, hRaiseFire, { off: !can, main: can, icon: HUI_IC.up, why: first ? 'not enough wood' : hFireWhy(), tag: 'btn:raise fire', tip: [['TOWN LEVEL ' + HROMAN[S.fire + 1] + ': ' + N.n, HUI.gold, HUI_IC.fire], [first ? 'the wood in your pack counts' : S.fire + 1 <= 7 ? 'the light takes in one more lot each way' : 'the light reaches as far as it ever will: this is for what it means', HUI.dim]] }, first);
  } else drawText(c, 'It will never go out now.', tx, by + 4, HUI.gold);
  if (S.fire) { const why = hSalveWhy(), bx = x + w - 80; hBtn(c, bx, ky, 70, 14, 'SALVE', hMakeSalve, { off: !!why, icon: HUI_IC.flask, why, tip: [['MAKE A SALVE', '#7ddc6f', HUI_IC.flask], [HGEAR_SALVE.food + ' food and ' + HGEAR_SALVE.c[0] + ' wood, boiled down over the fire', HUI.paper], ['you carry ' + S.gear.salve + ' of ' + HSALVE_MAX, HUI.mute]] }); }
}
// what a forge can put in your own hands: the next blade, the next coat, a shield, a pot of fire, better tools
function hArmsList() {
  const g = HS.gear, fl = hForgeLv(), out = [], W = HGEAR_W[g.w + 1], A = HGEAR_A[g.a + 1], Tl = HTOOL[(g.t | 0) + 1], lack = c => hLack(c) ? 'not enough ' + hLack(c) : '';
  if (W) out.push({ n: W.n, now: HGEAR_W[g.w].n, ic: HUI_IC.sword, c: W.c, why: fl < W.forge ? 'needs a better forge' : lack(W.c), d: 'your blows land harder', go: () => { g.w++; } });
  if (A) out.push({ n: A.n, now: HGEAR_A[g.a].n, ic: HUI_IC.heart, c: A.c, why: fl < A.forge ? 'needs a better forge' : lack(A.c), d: 'less of every blow gets through', go: () => { g.a++; } });
  if (!g.sh) out.push({ n: HGEAR_S.n, ic: HUI_IC.heart, c: HGEAR_S.c, why: lack(HGEAR_S.c), d: 'your guard holds longer, and stops arrows', go: () => { g.sh = 1; } });
  out.push({ n: HGEAR_POT.n, ic: HUI_IC.fire, c: HGEAR_POT.c, why: fl < HGEAR_POT.forge ? 'needs a better forge' : g.pots >= HPOT_MAX ? 'you carry all you can' : lack(HGEAR_POT.c), d: 'thrown where you look: it burns whoever stands there. you carry ' + g.pots + ' of ' + HPOT_MAX, go: () => { g.pots++; } });
  if (Tl) out.push({ n: Tl.n, now: hToolOf().n, ic: HUI_IC.pick, c: Tl.c, why: fl < Tl.forge ? 'needs a ' + HB.forge.lv[Tl.forge - 1].n.toLowerCase() : lack(Tl.c), d: Tl.d, go: () => { g.t = (g.t | 0) + 1; } });
  hWitchArms(out, fl, lack);   // (the masterworks: 29-runes.js)
  return out;
}
function hCardArms(c, tx, ly, tw, by) {
  const list = hArmsList(), rh = min(14, floor((by - ly) / list.length)), bw = 40;
  list.forEach((o, i) => {
    const ry = ly + i * rh, cw = hCostW(o.c), nw = tw - bw - cw - 24;
    if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(tx - 3, ry - 1, tw + 2, rh); }
    c.globalAlpha = o.why ? .55 : 1; c.drawImage(o.ic, tx, ry + 2); c.globalAlpha = 1; drawText(c, touchFitLabel(o.n, nw), tx + 11, ry + 3, o.why ? HUI.dim : HUI.gold);
    hCostRow(c, o.c, tx + tw - bw - 6 - cw, ry + 3, false);
    hBtn(c, tx + tw - bw, ry, bw, rh - 2, 'MAKE', () => { if (o.why) { sfx('deny'); return; } hPay(o.c); o.go(); HWD.gkey = ''; sfx('craft', 0); hSay('From the forge: ' + o.n.toLowerCase() + '.', '#ffd35a'); hToast(o.n, 'from the forge', HUI.gold, o.ic); G.dirty = true; }, { off: !!o.why, main: !o.why, why: o.why, tag: 'btn:make ' + o.n, tip: [[o.n, HUI.gold, o.ic], ...wrapText(o.d, 190).map(l => [l, HUI.paper]), ...(o.now ? [['you have: ' + o.now.toLowerCase(), HUI.dim]] : [])] });
    if (inR(tx - 3, ry - 1, tw - bw - 4, rh)) TOWN.tip = [[o.n, HUI.gold, o.ic], ...wrapText(o.d, 190).map(l => [l, HUI.paper]), ...(o.now ? [['you have: ' + o.now.toLowerCase(), HUI.dim]] : []), ...(o.why ? [[o.why, HUI.bad]] : [])];
  });
}
// a label cut to fit its button
// (a label too long for its room is cut at a whole word where it can be, and ends '..' so that it reads as cut; one of
// three letters or fewer, like the x that closes a panel, is left whole, and nothing is cut to less than three letters)
function touchFitLabel(s, w) { if (s.length <= 3 || textW(s) <= w) return s; const t = fitText(s, w); return t.length >= 5 ? t : s.slice(0, 3); }
const HSALVE_MAX = 5, HPOT_MAX = 4;
function hSalveWhy() { const S = HS; return S.gear.salve >= HSALVE_MAX ? 'you carry all you can' : S.stock.food < HGEAR_SALVE.food ? 'not enough food' : hLack(HGEAR_SALVE.c) ? 'not enough ' + hLack(HGEAR_SALVE.c) : ''; }
function hMakeSalve() { const S = HS; if (hSalveWhy()) { sfx('deny'); return; } hPay(HGEAR_SALVE.c); S.stock.food -= HGEAR_SALVE.food; S.gear.salve++; sfx('craft', 0); hSay('A salve, boiled down over the fire. You carry ' + S.gear.salve + '.', '#7ddc6f'); G.dirty = true; }

// ---------------- the people of the town (L) ----------------
function drawHearthPanel(c) {
  const S = HS; if (!S) { closeUI(); return; } const uw = VS.uw, uh = VS.uh, w = min(uw - 16, 356), h = min(uh - 30, 236), x = round((uw - w) / 2), y = round((uh - h) / 2) + 4;
  const tab = HARMY.tab | 0; hPanel(c, x, y, w, h, ['THE PEOPLE OF HEARTHHOLD', 'UNDER ARMS', 'THE BEASTS', 'THE FALLEN'][tab]); hit(x, y, w, h, () => { }); hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { closeUI(); sfx('ui'); });
  const tabs = [['PEOPLE', HICON.folk], ['SOLDIERS', HUI_IC.sword], ['BEASTS', HUI_IC.heart], ['FALLEN', HUI_IC.skull]], tw = min(72, floor((w - 20) / 4) - 3);
  tabs.forEach(([t, ic], i) => hBtn(c, x + 8 + i * (tw + 3), y + h - 21, tw, 14, t, () => { HARMY.tab = i; UI.scroll = 0; sfx('ui'); }, { on: tab === i, icon: ic }));
  const inner = [x + 8, y + 18, w - 16, h - 44];
  if (tab) { const s = tab === 1 ? S.army.length + ' of ' + hArmyCap() : tab === 2 ? S.beasts.length + ' of ' + hPens() + ' pens' : S.fallen.length + ' names'; drawText(c, s, x + w - 24 - textW(s), y + 9, HUI.dim); (tab === 1 ? hArmyRoll : tab === 2 ? hBeastRoll : hFallenRoll)(c, x, y + 20, w, h - 46); if (TOWN.tip) hTipDraw(c, TOWN.tip); return; }
  { const s = S.folk.length + ' here' + (S.army.length ? ', ' + S.army.length + ' under arms' : '') + ', beds for ' + hBeds(); drawText(c, s, x + 10, y + 9, HUI.dim); }
  hPlate(c, inner[0], inner[1], inner[2], inner[3], 'inset');
  const rh = 12, rows = max(1, floor((inner[3] - 16) / rh)), top = clamp(UI.scroll | 0, 0, max(0, S.folk.length - rows)); UI.scroll = top;
  if (!S.folk.length) wrapText('Nobody yet. Light the fire, raise a roof, keep a little food by: someone on the road will see it.', w - 32).forEach((l, i) => drawText(c, l, x + 16, y + 26 + i * 10, HUI.dim));
  const dx = inner[0] + 89 + textW('no trade yet');   // (what they are doing: clear of the longest trade)
  S.folk.slice(top, top + rows).forEach((f, i) => {
    const d = hFolkDoing(f), yy = inner[1] + 4 + i * rh, L = f.job && S.lots[f.job], r = L && hJob(HB[L.k]) ? hLotRes(L) : null;
    if (i & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(inner[0] + 1, yy - 2, inner[2] - 2, rh); }
    c.drawImage(HICON.folk, inner[0] + 4, yy - 1); drawText(c, f.n, inner[0] + 15, yy, HUI.gold);
    if (r) c.drawImage(HICON[r], inner[0] + 70, yy - 1); drawText(c, d[0], inner[0] + 81, yy, f.job ? HUI.text : HUI.mute); drawText(c, d[1], dx, yy, HUI.dim);
  });
  if (S.folk.length > rows) drawText(c, (top + 1) + ' to ' + min(S.folk.length, top + rows) + ' of ' + S.folk.length + '  (' + pwheel() + ')', inner[0] + 4, inner[1] + inner[3] - 11, HUI.mute);
  // a day's coming and going of each thing the town keeps
  let fx = x + w - 24; for (const r of ['iron', 'food', 'stone', 'wood']) { const d = round(hRate(r)), s = (d > 0 ? '+' : '') + d; fx -= textW(s) + 14; if (fx < x + 12 + textW(S.folk.length + ' here, ' + S.army.length + ' under arms, beds for ' + hBeds())) break; c.drawImage(HICON[r], fx, y + 8); drawText(c, s, fx + 10, y + 9, d < 0 ? HUI.bad : HRES_COL[r]); if (inR(fx - 1, y + 6, textW(s) + 12, 12)) TOWN.tip = [[r.toUpperCase() + ': ' + s + ' A DAY', HRES_COL[r], HICON[r]], ['as things stand: what comes in, less what is eaten, burned or worked up', HUI.dim]]; }
  if (TOWN.tip) hTipDraw(c, TOWN.tip);
}
