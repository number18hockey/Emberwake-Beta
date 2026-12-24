// ============================================================
//  THE HEARTH: the realm's book (R, or REALM on the dock), and what of the realm shows on the town's own screen: your
//  silver along the top, and REALM on the dock (35-ledger.js), marked with how much has been said that you have not read.
//    TALK      what is said in the realm, by channel, newest at the foot; and four things you can call out yourself
//    ROLL      every hearth and yours: renown, the season, might, raids won. The season's best three are paid
//    HOUSES    the four houses: their creeds and wars, swearing to one, its chest, your rank in it
//    MARKET    the wardens' offers, offers of your own, the auction block
//    HEARTHS   each hearth, nearest first: what is known of it, an envoy, its wares, a raid
//  The foot of every page says it: every other warden of the realm is played by the game.
// ============================================================
const HRIC = {}, HR_AG = '#d8dce8', HR_TEAL = '#8ff5e6', HR_CH = { realm: '#8ff5e6', trade: '#ffd35a' };
function hRealmIcons() {
  HRIC.talk = spr(['.oooooo.', 'oTTTTTTo', 'oTdTdTdo', 'oTTTTTTo', '.oToooo.', '.oo.....', '........'], { o: '#2f7c76', T: '#c8faf3', d: '#2f7c76' });
  HRIC.banner = spr(['O.......', 'pRRRRRr.', 'pRRRRRr.', 'pRRRRr..', 'pRRr....', 'p.......', 'p.......', 'd.......'], { O: '#fff1c8', p: '#dcb57a', R: '#e0574f', r: '#9c3530', d: '#5e4126' });
}
const hRIc = k => HRIC[k] || (hRealmIcons(), HRIC[k]);
const HR_TABS = ['TALK', 'ROLL', 'HOUSES', 'MARKET', 'HEARTHS'];
// (6.14) the order the tabs stand in: the market first. The book opens at it, or at the talk when there is news that
// touches you unread (hRealmOpen)
const HR_ORDER = [3, 0, 1, 2, 4];
// open the book (at a page), or shut it
function hRealmOpen(tab) { hDockSeen('realm');
  if (!onlineCanBuild()) return;
  if (!hRealmOn()) { sfx('deny'); return; }
  if (tab === undefined && UI.open === 'realm') { closeUI(); sfx('ui'); return; }
  if (UI.open !== 'realm') { toggleUI('realm'); if (tab === undefined) { HRUI.tab = HS.realm.un ? 0 : 3; HRUI.mk = 0; UI.scroll = 0; } } else sfx('ui');
  if (tab !== undefined) { HRUI.tab = tab; UI.scroll = 0; }
  if (HRUI.tab === 0) { HS.realm.un = 0; HRUI.back = 0; }
}
// who said it: a warden (in their house's colour), you, or news of the realm
function hRealmWho(w, nm) {
  if (w === -1) return ['you', HUI.gold]; if (w === -2) return ['news', HR_TEAL];
  const W = HS.realm.w[w]; return [nm || (W ? W.n : 'someone'), W && W.h >= 0 ? HHOUSE[W.h].col : '#c9c4d8'];
}
function hWardenTip(i) {
  const R = HS.realm, W = R.w[i]; if (!W) return null; const H = W.h >= 0 ? HHOUSE[W.h] : null, war = R.me.h >= 0 && hRealmWarOf(R.me.h, W.h);
  return [[W.n.toUpperCase() + ' OF ' + W.hn.toUpperCase(), H ? H.col : HUI.paper, HUI_IC.fire], [(H ? 'sworn to ' + hHouseN(H) : 'sworn to no house') + (W.vis ? ', a ' + W.tr + ' warden' : ''), HUI.paper],
    [hFireA(W.lv) + ', renown ' + W.rn + ', raids won ' + W.rw, HUI.dim], ['they are ' + hOpWord(W.op) + (war ? ': their house is at war with yours' : ''), hOpCol(W.op)], ['(played by the game)', HUI.mute]];
}
// the hearths nearest first; and going to one's page from wherever its name is
const hRealmOrder = () => { const R = HS.realm; return R.w.map((W, i) => i).sort((a, b) => R.w[a].d - R.w[b].d); };
function hRealmSee(i) { HRUI.tab = 4; HRUI.sel = i; HRUI.rv = -1; UI.scroll = max(0, HS.rivals.length + hRealmOrder().indexOf(i) - 3); sfx('ui'); }   // (the rivals stand first in the list: hRealmHearths)
// how long ago in the realm's hours, and how long something still has
const hRealmAgo = t => { const h = (HS.realm.t - t) * 24; return h < 1 ? 'now' : h < 24 ? floor(h) + 'h' : floor(h / 24) + 'd'; };
const hRealmLeft = e => { const h = (e - HS.realm.t) * 24; return h < 1 ? 'under an hour' : h < 24 ? round(h) + 'h' : floor(h / 24) + 'd ' + round(h % 24) + 'h'; };
const hRealmRowBg = (c, x, y, w, k, on) => { if (on) { c.fillStyle = 'rgba(255,211,90,.12)'; c.fillRect(x, y, w, 10); } else if (inR(x, y, w, 10)) { c.fillStyle = 'rgba(255,236,200,.07)'; c.fillRect(x, y, w, 10); } else if (k & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(x, y, w, 10); } };

// ---------------- the book ----------------
function drawRealmBook(c) {
  const S = HS; if (!S || !hRealmOn()) { closeUI(); return; } const R = S.realm, uw = VS.uw, uh = VS.uh, w0 = min(uw - 12, 452), [x, y, w, h] = hPanelAt(w0, min(uh - 22, w0 < 400 ? 330 : 262), 4);
  hPlate(c, x, y, w, h, 'panel'); hit(x, y, w, h, () => { });
  hPlaque(c, x + w / 2, y - 5, 'THE REALM');
  hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { closeUI(); sfx('ui'); });
  const ics = [hRIc('talk'), HUI_IC.crown, hRIc('banner'), HUI_IC.coin, HUI_IC.fire], tw = min(68, floor((w - (w < 400 ? 46 : 100)) / HR_TABS.length)); let tx = x + 8;
  HR_ORDER.forEach(i => { const t = HR_TABS[i]; hBtn(c, tx, y + 9, tw, 13, t, () => { HRUI.tab = i; UI.scroll = 0; if (!i) { R.un = 0; HRUI.back = 0; } sfx('ui'); }, { flat: 1, on: HRUI.tab === i, icon: ics[i], tag: 'btn:realm ' + t.toLowerCase() }); tx += tw + 4; });
  if (R.un && HRUI.tab) hRealmBadge(c, x + 8 + HR_ORDER.indexOf(0) * (tw + 4), y + 9, tw, 13);   // (on TALK, wherever it stands: it is the talk that is unread)
  { const s = String(R.ag), rx = x + w - 24 - textW(s) - 12; if (rx > tx + 2) { c.drawImage(HUI_IC.coin, rx, y + 12); textS(c, s, rx + 11, y + 12, HR_AG); if (inR(rx, y + 10, textW(s) + 12, 11)) TOWN.tip = hSilverTip(); } }
  const bx = x + 8, by = y + 28, bw = w - 16, bh = h - 44;
  [hRealmTalk, hRealmRoll, hRealmHouses, hRealmMarket, hRealmHearths][HRUI.tab](c, bx, by, bw, bh);
  // the foot of every page: what the realm is
  { const a = 'every other warden of the realm is played by the game, for your town alone', s = textW(a) <= w - 24 ? a : 'every other warden here is played by the game'; textC(c, s, x + w / 2, y + h - 12, HUI.mute, 1, drawText); }
  if (hearthSpeed() < 1) hWaitSay(c, x, y, w, h, 'read');   // (6.12: the day waits while it is open, and it says so: 83-holds.js)
  if (TOWN.tip) hTipDraw(c, TOWN.tip);
}
const hSilverTip = () => [['SILVER ' + HS.realm.ag, HR_AG, HUI_IC.coin], ['the realm\'s coin: from trade, raids, the houses and the season', HUI.paper], ['spent at the market and the auction block, and on envoys', HUI.dim], [hKey('realm') + ': the realm', HUI.mute]];

// ---------------- the talk ----------------
// (6.14) what in the realm touches you now, ahead of the talk: a hearth whose gate broke lately (weaker for a few days:
// see it on HEARTHS, where it can be raided or sent an envoy), or a warden who wants what your store has, at the realm's
// price or better (the market). [words, button, what it does, its tag], or null
function hRealmLead() {
  const R = HS.realm, C = BALANCE_CONFIG.realmLead, ago = t => { const hr = (R.t - t) * 24; return hr < 1 ? 'within the hour' : hr < 2 ? 'an hour ago' : hr < 24 ? floor(hr) + ' hours ago' : 'yesterday'; };
  for (let i = 0; i < R.w.length; i++) { const W = R.w[i]; if (W.hit !== undefined && R.t - W.hit < C.hit && R.t >= W.hit && hRealmRaidWhy(i) === 'choose who goes') return [W.hn + '\'s gate was broken ' + ago(W.hit) + ': ' + W.n + ' is weaker for a few days.', 'SEE IT', () => hRealmSee(i), 'btn:realm lead see ' + i, i]; }
  const q = R.mk.l.find(o => o.k === 'b' && !hRealmSellWhy(o) && o.p >= hRealmPrice(o.g) && R.w[o.w]);
  if (q) return [R.w[q.w].hn + ' wants ' + q.n + ' ' + q.g + ' at ' + q.p + ' silver each, and your store has it.', 'MARKET', () => { HRUI.tab = 3; HRUI.mk = 0; UI.scroll = 0; sfx('ui'); }, 'btn:realm lead market', -1];
  return null;
}
function hRealmTalk(c, x, y, w, h) {
  const R = HS.realm, chs = [['ALL', 'all', 'everything said in the realm'], ['REALM', 'realm', 'news, boasts, wars, and what they make of you'], ['TRADE', 'trade', 'offers to sell and to buy, and the auction block']];
  if (R.me.h >= 0) chs.push(['HOUSE', 'house', 'the wardens of ' + HHOUSE[R.me.h].n.toLowerCase() + ', among themselves']); else if (HRUI.ch === 'house') HRUI.ch = 'all';
  let cx = x; for (const [n, k, d] of chs) { hBtn(c, cx, y, 44, 12, n, () => { HRUI.ch = k; HRUI.back = 0; sfx('ui'); }, { flat: 1, on: HRUI.ch === k, col: k === 'house' ? HHOUSE[R.me.h].col : HR_CH[k], tag: 'btn:realm ch ' + k, tip: [[n, HUI.gold], [d, HUI.dim]] }); cx += 47; }
  { const s = 'day ' + hTownDay() + ', ' + hHourWord().toLowerCase();   // (the town's own day and hour, as the bar at the top has them: one calendar)
    if (cx + textW(s) + 6 < x + w) drawText(c, s, x + w - textW(s), y + 3, HUI.mute); }
  // (6.14) what touches you, first: one line over the talk, with its button
  const Ld = hRealmLead(), LL = Ld ? wrapText(Ld[0], w - textW(Ld[1]) - 32) : [], lh0 = 4 + LL.length * 9, lt = Ld ? lh0 + 2 : 0;   // (whole, on as many lines as it takes)
  if (Ld) { const bw = textW(Ld[1]) + 14; hPlate(c, x, y + 15, w, lh0, 'inset'); c.fillStyle = HUI.gold; c.fillRect(x + 3, y + 18, 2, lh0 - 6); LL.forEach((l, j) => drawText(c, l, x + 8, y + 18 + j * 9, HUI.paper));
    hBtn(c, x + w - bw - 2, y + 16, bw, 11, Ld[1], Ld[2], { main: 1, tag: Ld[3] }); }
  // the log: newest at the foot. The wheel (or a finger) goes back through what was said
  const ly = y + 16 + lt, lh = h - 47 - lt, L = R.talk.filter(q => HRUI.ch === 'all' || q[2] === HRUI.ch), most = max(0, L.length - 1), tw = w - 36;
  hPlate(c, x, ly, w, lh, 'inset'); HRUI.back = clamp(HRUI.back | 0, 0, most);
  if (most) KIT.scrollers.push({ x, y: ly, w, h: lh, by: d => { HRUI.back = clamp(HRUI.back - d, 0, most); } });
  if (!L.length) textC(c, 'quiet on the roads, for now', x + w / 2, ly + round(lh / 2) - 4, HUI.mute, 1, drawText);
  let yy = ly + lh - 12;
  for (let k = L.length - 1 - HRUI.back; k >= 0 && yy >= ly + 3; k--) {
    const q = L[k], [nm, col] = hRealmWho(q[1], q[4]), ls = wrapText(nm + ': ' + q[3], tw), cc = q[2] === 'house' ? (R.me.h >= 0 ? HHOUSE[R.me.h].col : HUI.dim) : HR_CH[q[2]] || HUI.dim, top = yy - (ls.length - 1) * 9, nw = textW(nm);
    ls.forEach((l, j) => {
      const ty = top + j * 9; if (ty < ly + 3) return;
      if (j) { drawText(c, l, x + 32, ty, HUI.paper); return; }
      c.fillStyle = cc; c.fillRect(x + 4, ty, 2, 7); drawText(c, hRealmAgo(q[0]), x + 9, ty, HUI.mute);
      textS(c, nm, x + 32, ty, col); drawText(c, l.slice(nm.length), x + 32 + nw, ty, q[1] === -2 ? '#cfeee9' : q[1] === -1 ? '#fff1c8' : HUI.paper);
      if (q[1] >= 0 && R.w[q[1]]) { if (inR(x + 32, ty - 1, nw, 9)) TOWN.tip = hWardenTip(q[1]); hit(x + 32, ty - 1, nw, 9, () => hRealmSee(q[1]), false, 'btn:realm who ' + q[1], R.w[q[1]].n.toUpperCase()); }
    });
    yy = top - 11;
  }
  if (HRUI.back) hBtn(c, x + w - 56, ly + lh - 15, 52, 12, 'NEWEST', () => { HRUI.back = 0; sfx('ui'); }, { tag: 'btn:realm newest' });
  // calling out: SELLING and BUYING are about the goods at the right
  const cy = y + h - 27, why = hRealmCallWhy(), G0 = HRP_K.filter(hKnown); if (!G0.includes(HRUI.g)) HRUI.g = G0.includes('planks') ? 'planks' : G0[0];
  drawText(c, 'call out', x, cy + 3, HUI.dim); let bx = x + (textHushed('call out', HUI.dim) ? 0 : textW('call out') + 6); const cw = max(w < 400 ? 46 : 54, ...HRCALL.map(([n]) => textW(n) + 10)), g = HRUI.g;   // (wide enough for the longest word)
  const D = { hail: 'a greeting to the realm: somebody answers, warmly or not, by what they make of you', sell: 'that you have ' + g + ' to sell: somebody may ask for it, and their offer goes up at the market', buy: 'that you want ' + g + ': somebody may offer it, at the market', boast: 'a boast of ' + HTOWN_N + ': the proud and the cruel take it badly' };
  for (const [n, k] of HRCALL) { hBtn(c, bx, cy, cw, 12, n, () => hRealmCall(k), { off: !!why, why, tag: 'btn:realm call ' + k, say: 'CALL OUT: ' + n, tip: [['CALL OUT: ' + n, HUI.gold], ...wrapText(D[k], 180).map(l => [l, HUI.dim])] }); bx += cw + 3; }
  bx += 4; const step = d => { HRUI.g = G0[(G0.indexOf(HRUI.g) + G0.length + d) % G0.length]; sfx('ui'); };
  hBtn(c, bx, cy, 14, 12, '<', () => step(-1), { tag: 'btn:realm g <' }); c.drawImage(HICON[g], bx + 17, cy + 2); drawText(c, g, bx + 28, cy + 3, HRES_COL[g]); hBtn(c, bx + 62, cy, 14, 12, '>', () => step(1), { tag: 'btn:realm g >' });
  hTextFit(c, 'SELLING and BUYING are about the goods at the right', x, y + h - 10, w, HUI.mute);
}

// ---------------- the roll ----------------
function hRealmRoll(c, x, y, w, h) {
  const S = HS, R = S.realm, left = max(0, R.se - R.t), narrow = w < 430; if (narrow && HRUI.roll === 'rw') HRUI.roll = 'rn'; const k = HRUI.roll;
  const rows = R.w.map((W, i) => ({ i, n: W.n, hn: W.hn, h: W.h, lv: W.lv, rn: W.rn, g: W.rn - W.r0, mt: round(hRealmFoe(W) * 10), rw: W.rw }))
    .concat([{ i: -1, n: 'you', hn: HTOWN_N, h: R.me.h, lv: S.fire, rn: S.renown | 0, g: (S.renown | 0) - R.me.r0, mt: round(hRealmMight()), rw: R.me.won }]);
  const byG = rows.slice().sort((a, b) => b.g - a.g || b.rn - a.rn), place = byG.findIndex(q => q.i === -1) + 1; rows.sort((a, b) => b[k] - a[k] || b.rn - a.rn);
  hHead(c, x, y, w, 'SEASON ' + R.sn, HUI.gold, left < 1 ? 'it ends today' : 'it ends in ' + ceil(left) + (ceil(left) === 1 ? ' day' : ' days'));
  let ly = y + 11; ly += hQuiet(c, 'The three who gain the most renown in a season are paid: the first 3 relics and 150 silver, the second 2 and 90, the third 1 and 50.', x, ly, w, HUI.dim);
  drawText(c, 'This season you stand ' + place + hNth(place) + ' of ' + rows.length + ', +' + max(0, (S.renown | 0) - R.me.r0) + ' renown.', x, ly, place <= 3 ? HUI.good : HUI.paper); ly += 12;
  // the table: the numbers sort it
  const P = narrow ? { nm: 20, hn: floor(w * .36), hs: -1, lv: -1, rn: w - 80, g: w - 40, mt: w - 2, rw: -1 } : { nm: 20, hn: 122, hs: 186, lv: 252, rn: 314, g: 353, mt: 385, rw: 418 };
  const head = (s, px, key, right) => { const tx = right ? x + px - textW(s) : x + px, on = key === k; drawText(c, s, tx, ly, on ? HUI.gold : key ? HUI.dim : HUI.mute); if (key) { if (inR(tx - 2, ly - 2, textW(s) + 4, 11)) TOWN.tip = [['SORT BY ' + s, HUI.gold]]; hit(tx - 2, ly - 2, textW(s) + 4, 11, () => { HRUI.roll = key; UI.scroll = 0; sfx('ui'); }, false, 'btn:realm sort ' + key); if (on) { c.fillStyle = HUI.gold; c.fillRect(tx, ly + 8, textW(s), 1); } } };
  head('#', 2); head('WARDEN', P.nm); head('HEARTH', P.hn); if (P.hs > 0) head('HOUSE', P.hs); if (P.lv > 0) head('FIRE', P.lv); head('RENOWN', P.rn, 'rn', 1); head('SEASON', P.g, 'g', 1); head('MIGHT', P.mt, 'mt', 1); if (P.rw > 0) head('RAIDS', P.rw, 'rw', 1);
  ly += 11; const vis = max(2, floor((y + h - ly) / 10)), me = rows.findIndex(q => q.i === -1); pscroller({ x, y: ly, w, h: vis * 10 }, rows.length, vis); const top = UI.scroll;
  // (you are always on it: when the rows shown would leave you out, you take the last of them)
  const shown = rows.slice(top, top + vis).map((q, j) => [q, top + j]); if (me < top || me >= top + vis) shown[shown.length - 1] = [rows[me], me];
  shown.forEach(([q, r], j) => {
    const ry = ly + j * 10, mine = q.i === -1, hc = q.h >= 0 ? HHOUSE[q.h].col : '#5f5a72', rt = (s, px, col) => drawText(c, s, x + px - textW(s), ry, col);
    if (mine) { c.fillStyle = 'rgba(255,211,90,.13)'; c.fillRect(x, ry - 1, w, 10); if (r !== top + j) { c.fillStyle = HUI.br[3]; c.fillRect(x, ry - 2, w, 1); } } else hRealmRowBg(c, x, ry - 1, w, j, false);
    drawText(c, String(r + 1), x + 2, ry, r < 3 ? HUI.gold : HUI.mute); c.fillStyle = hc; c.fillRect(x + 14, ry + 1, 3, 6);
    hTextFit(c, q.n, x + P.nm, ry, P.hn - P.nm - 4, mine ? HUI.gold : HUI.text); hTextFit(c, q.hn, x + P.hn, ry, (P.hs > 0 ? P.hs : P.rn - 34) - P.hn - 4, mine ? HUI.gold : HUI.paper);
    if (P.hs > 0) drawText(c, q.h >= 0 ? HHOUSE[q.h].s : '-', x + P.hs, ry, q.h >= 0 ? hc : HUI.mute);
    if (P.lv > 0) drawText(c, (q.lv | 0) + '/' + (HFIRE.length - 1), x + P.lv, ry, HUI.ember); rt(String(q.rn), P.rn, HUI.gold); rt((q.g > 0 ? '+' : '') + q.g, P.g, q.g > 0 ? HUI.good : HUI.mute); rt(String(q.mt), P.mt, HUI.text); if (P.rw > 0) rt(String(q.rw), P.rw, HUI.dim);
    if (inR(x, ry - 1, w, 10)) TOWN.tip = mine ? [['YOU, AT ' + HTOWN_N.toUpperCase(), HUI.gold, HUI_IC.fire], [(R.me.h >= 0 ? 'sworn to ' + hHouseN(HHOUSE[R.me.h]) : 'sworn to no house') + ', renown ' + (S.renown | 0), HUI.paper], [HFIRE[S.fire].n.toLowerCase() + ', raids won in the realm ' + R.me.won, HUI.dim], ['might: everyone fit to fight, weighed as the war table weighs them', HUI.dim]] : hWardenTip(q.i);
    if (!mine) hit(x, ry - 1, w, 10, () => hRealmSee(q.i), false, 'btn:realm row ' + q.i);
  });
}

// ---------------- the houses ----------------
function hRealmHouses(c, x, y, w, h) {
  const R = HS.realm, me = R.me.h;
  const s = me >= 0 ? 'You are sworn to ' + HHOUSE[me].n + ': ' + HHRANK[hHouseRank()][0].toLowerCase() + ', standing ' + R.me.st + '.' : HS.fire < 3 ? 'Sworn to no house. Swearing to one ' + hNeedFire(3) + '.' : R.t < R.me.left ? 'Sworn to no house. No house will take you so soon after leaving one.' : 'Sworn to no house. Swear to one: its creed helps you, and its wars are yours.';
  hTextFit(c, s, x, y + 1, w, me >= 0 ? HHOUSE[me].col : HUI.dim);
  const cw = floor((w - 4) / 2), ch = floor((h - 13) / 2) - 2;
  for (let i = 0; i < 4; i++) hHouseCard(c, i, x + (i % 2) * (cw + 4), y + 12 + floor(i / 2) * (ch + 4), cw, ch);
}
const hHouseN = H => H.n.toLowerCase().replace(/ [a-z]/g, q => q.toUpperCase());   // ('the Ashen Crown', in a line)
function hHouseCard(c, i, x, y, w, h) {
  const R = HS.realm, H = HHOUSE[i], mine = R.me.h === i, war = R.war.find(q => q.a === i || q.b === i), n = R.w.filter(W => W.h === i).length;
  const cnt = textW(H.n + n + ' hearths') + 24 <= w ? n + ' hearths' : String(n);
  hPlate(c, x, y, w, h, 'card', H.col); textS(c, touchFitLabel(H.n, w - 18 - textW(cnt)), x + 6, y + 5, H.col); drawText(c, cnt, x + w - 6 - textW(cnt), y + 5, HUI.dim);
  if (inR(x + w - 8 - textW(cnt), y + 3, textW(cnt) + 4, 11)) TOWN.tip = [[H.n, H.col], [n + ' of the realm\'s hearths are sworn to it', HUI.dim]];
  // (what stands between its name and its foot, by the room the card has: its creed, whole; its war; who it rides with, in
  // full or by their names alone; that it is at peace. What has no room is left out whole, never run under the button:
  // the button's tip has the creed, and the roll and the talk have the rest. A motto that is not shown keeps no line
  // where the card is short of them)
  const by = y + h - 17, said = !textHushed('"' + H.motto + '"', HUI.dim), rr = hHouseRivals(i), tw = w - 12;
  const cl = wrapText(hStop(hSentence(H.cd)), tw), fL = mine || R.me.h < 0 ? null : hRealmWarOf(R.me.h, i) ? wrapText('AT WAR WITH YOUR HOUSE: raids on its hearths count for yours', tw).slice(0, 2) : ['not your house'];
  const lim = mine ? by - 11 : fL ? by + 5 - (fL.length - 1) * 9 : by - 1, peaceOn = !war && !textHushed('at peace', HUI.mute);
  const foe = war ? (war.a === i ? war.b : war.a) : -1, us = war ? (war.a === i ? war.sa : war.sb) : 0, them = war ? (war.a === i ? war.sb : war.sa) : 0, d = war ? max(1, ceil(war.end - R.t)) : 0;
  const wF = war ? ['AT WAR with ' + HHOUSE[foe].s + ': ' + us + (us === 1 ? ' raid' : ' raids') + ' to ' + them + ', ' + d + (d === 1 ? ' day' : ' days') + ' left', 'AT WAR with ' + HHOUSE[foe].s] : [];
  const rF = rr.length ? ['Rides with ' + rr.map(r => r.n + ' of ' + r.hold).join(', '), 'Rides with ' + rr.map(r => r.n).join(', ')] : [];
  const lay = top => { let left = floor((lim - top) / 9) - cl.length; const pick = F => { for (const f of F) { const n = hWordWrap(f, tw).length; if (n <= min(2, left)) { left -= n; return f; } } return ''; }; const ws = pick(wF), rs = pick(rF), pc = peaceOn && left > 0; return { top, ws, rs, pc, all: (!war || ws === wF[0]) && (!rr.length || rs === rF[0]) && (pc || !peaceOn) }; };
  let P = lay(y + 26); if (!P.all && !said) P = lay(y + 16);
  if (said) hTextFit(c, '"' + H.motto + '"', x + 6, y + 15, tw, HUI.dim);
  const wl = P.ws ? wrapText(P.ws, tw) : [], rl = P.rs ? wrapText(P.rs, tw) : [], gap = (cl.length + wl.length + rl.length + (P.pc ? 1 : 0)) * 9 + 4 <= lim - P.top ? 2 : 0;
  let ly = P.top; for (const l of cl) { drawText(c, l, x + 6, ly, HUI.paper); ly += 9; }
  ly += gap;
  for (const l of wl) { drawText(c, l, x + 6, ly, '#ff9a8a'); ly += 9; }
  if (P.pc) { drawText(c, 'at peace', x + 6, ly, HUI.mute); ly += 9; }
  if (rl.length) {   // (4.10: the Houses take sides in the country's quarrels)
    rl.forEach((l, j) => drawText(c, l, x + 6, ly + j * 9, '#ff9a8a'));
    if (inR(x, ly - 1, w, 1 + rl.length * 9)) TOWN.tip = [[H.n + ' RIDES WITH ' + rr.map(r => r.n.toUpperCase()).join(' AND '), H.col], ['its word goes with ' + (rr.length > 1 ? 'them' : rr[0].n) + ', who raid your town', HUI.paper], ['sworn to it, peace with ' + (rr.length > 1 ? 'them' : rr[0].n) + ' costs you less', HUI.dim]];
    ly += rl.length * 9; }
  ly += gap;
  if (mine) {
    // your rank in it, how far to the next, and the house's chest
    const r = hHouseRank(), nx = HHRANK[r + 1]; drawText(c, HHRANK[r][0] + (nx ? '' : ', the highest'), x + 6, ly, HUI.gold);
    if (nx) { const s = R.me.st + ' / ' + nx[1]; drawText(c, s, x + w - 6 - textW(s), ly, HUI.dim); if (ly + 13 < by) hBar(c, x + 6, ly + 10, w - 12, 3, (R.me.st - HHRANK[r][1]) / (nx[1] - HHRANK[r][1]), H.col); }
    if (inR(x, ly - 1, w, 15)) TOWN.tip = [['YOUR RANK: ' + HHRANK[r][0], H.col, HUI_IC.star], ...(nx ? [['next: ' + nx[0].toLowerCase() + ', at standing ' + nx[1], HUI.paper], ['the house gives ' + HHRANK_GIFT[r + 1], HUI.good]] : []), ['standing: from the chest, raids in the house\'s wars, and wars won', HUI.dim]];
    const bw = floor((w - 18) / 3), g = hTitheG(), gn = hTitheN(g), ic = bw > 60, sure = HRUI.leave && G.time - HRUI.leave < 240, wa = hTitheWhy('ag'), wg = hTitheWhy('g');
    hBtn(c, x + 6, by, bw, 13, '25 SILVER', () => hTithe('ag'), { off: !!wa, why: wa, icon: ic ? HUI_IC.coin : null, tag: 'btn:realm tithe ag', tip: [['GIVE 25 SILVER TO THE CHEST', H.col, HUI_IC.coin], ['standing +12', HUI.dim]] });
    hBtn(c, x + 9 + bw, by, bw, 13, gn + ' ' + g.toUpperCase(), () => hTithe('g'), { off: !!wg, why: wg, icon: ic ? HICON[g] : null, tag: 'btn:realm tithe g', tip: [['GIVE ' + gn + ' ' + g.toUpperCase() + ' TO THE CHEST', H.col, HICON[g]], ['what the house wants most: standing +15', HUI.dim]] });
    hBtn(c, x + 12 + 2 * bw, by, bw, 13, sure ? 'SURE?' : 'LEAVE', () => { if (sure) { HRUI.leave = 0; hLeaveHouse(); } else { HRUI.leave = G.time; sfx('ui'); } }, { danger: 1, tag: 'btn:realm leave', tip: [['LEAVE ' + H.n, HUI.bad], ['its wardens will think worse of you, and no house will take you for 3 days', HUI.dim], ...(sure ? [] : [['(press twice)', HUI.mute]])] });
  } else if (R.me.h < 0) {
    const why = hSwearWhy(i), nb = 'SWEAR TO ' + H.s.toUpperCase();
    hBtn(c, x + 6, by, w - 12, 13, nb, () => hSwear(i), { off: !!why, why, main: !why, icon: hRIc('banner'), tag: 'btn:realm swear ' + i, tip: [['SWEAR TO ' + H.n, H.col], ...wrapText('its creed: ' + H.cd, 190).map(l => [l, HUI.paper]), ['its own wardens think better of you; those at war with it, worse', HUI.dim]] });
  } else { const L = fL; L.forEach((l, j) => drawText(c, l, x + 6, by + 6 - (L.length - 1 - j) * 9, L.length > 1 || hRealmWarOf(R.me.h, i) ? '#ff9a8a' : HUI.mute)); }
}

// ---------------- the market ----------------
const HR_F = [.7, .8, .9, 1, 1.1, 1.25, 1.4];
const hRealmAmts = g => HRP[g] <= 1.2 ? [10, 20, 50, 100, 200] : HRP[g] <= 5 ? [5, 10, 20, 40, 80] : HRP[g] <= 14 ? [1, 2, 5, 10, 20] : [1, 2, 3, 5];
const hPriceWord = (k, f) => k === 's' ? (f < .85 ? 'cheap' : f < .97 ? 'a little cheap' : f < 1.03 ? 'fair' : f < 1.2 ? 'a little dear' : 'dear') : (f < .85 ? 'mean' : f < .97 ? 'a little low' : f < 1.03 ? 'fair' : f < 1.2 ? 'a little high' : 'generous');
function hRealmMarket(c, x, y, w, h) {
  const R = HS.realm, tabs = [['OFFERS', 'what the wardens are selling, and what they want'], ['YOUR OFFERS', 'the realm\'s prices, and offers of your own'], ['THE BLOCK', 'the auction block']];
  let bx = x; tabs.forEach(([n, d], i) => { const bw = textW(n) + 14; hBtn(c, bx, y, bw, 12, n, () => { HRUI.mk = i; UI.scroll = 0; sfx('ui'); }, { flat: 1, on: HRUI.mk === i, tag: 'btn:realm mk ' + i, tip: [[n, HUI.gold], [d, HUI.dim]] }); bx += bw + 3; });
  { const s = R.ag + ' silver', sx = x + w - textW(s); if (sx - 11 > bx) { c.drawImage(HUI_IC.coin, sx - 11, y + 2); textS(c, s, sx, y + 2, HR_AG); if (inR(sx - 12, y, textW(s) + 12, 11)) TOWN.tip = hSilverTip(); } }
  const by = y + 17, bh = h - 17;
  if (HRUI.mk === 0) hMarketOffers(c, x, by, w, bh); else if (HRUI.mk === 1) hMarketMine(c, x, by, w, bh); else hMarketBlock(c, x, by, w, bh);
}
// the wardens' offers: sells first, by kind
function hMarketOffers(c, x, y, w, h) {
  const R = HS.realm, L = R.mk.l.slice().sort((a, b) => (a.k === b.k ? 0 : a.k === 's' ? -1 : 1) || HRP_K.indexOf(a.g) - HRP_K.indexOf(b.g) || a.p - b.p), narrow = w < 400, rh = 14, vis = max(1, floor((h - 12) / rh));
  if (!L.length) { textC(c, 'no offers on the roads today', x + w / 2, y + 30, HUI.mute, 1, drawText); return; }
  pscroller({ x, y, w, h: vis * rh }, L.length, vis); const top = UI.scroll;
  L.slice(top, top + vis).forEach((q, k) => {
    const ry = y + k * rh, W = R.w[q.w], sell = q.k === 's', fair = hRealmPrice(q.g), tot = sell ? hRealmCost(q.n, q.p) : hRealmGet(q.n, q.p), why = sell ? hRealmBuyWhy(q) : hRealmSellWhy(q), good = sell ? q.p < fair : q.p > fair, bad = sell ? q.p > fair : q.p < fair, bw = 66;
    if (k & 1) { c.fillStyle = 'rgba(255,236,200,.035)'; c.fillRect(x, ry, w, rh); }
    drawText(c, sell ? 'SELLS' : 'BUYS', x + 3, ry + 3, sell ? HUI.good : HUI.gold); c.drawImage(HICON[q.g], x + 37, ry + 2); drawText(c, q.n + ' ' + q.g, x + 48, ry + 3, HRES_COL[q.g]);
    drawText(c, q.p + ' each', x + 109, ry + 3, good ? HUI.good : bad ? HUI.bad : HUI.text); hTextFit(c, W.hn, x + 152, ry + 3, narrow ? w - bw - 158 : 62, W.h >= 0 ? HHOUSE[W.h].col : HUI.dim);
    if (!narrow) drawText(c, 'for ' + hRealmLeft(q.e), x + 218, ry + 3, HUI.mute);
    hBtn(c, x + w - bw - 2, ry + 1, bw, 12, (sell ? 'BUY ' : 'SELL ') + tot, () => sell ? hRealmBuy(q) : hRealmSell(q), { off: !!why, why, icon: HUI_IC.coin, tag: 'btn:realm take ' + q.id, say: (sell ? 'BUY ' : 'SELL ') + q.n + ' ' + q.g.toUpperCase(),
      tip: [[(sell ? 'BUY ' : 'SELL ') + q.n + ' ' + q.g.toUpperCase(), HUI.gold, HICON[q.g]], [sell ? 'you pay ' + tot + ' silver now; carts bring it in about ' + max(1, round((.03 + W.d * .25) * 24)) + ' hours' : 'out of your store now, and ' + tot + ' silver to you', HUI.paper], ...(hCreed('trade') ? [['a tenth better: you are of the Compact', '#4fc0c8']] : [])] });
    if (inR(x, ry, w - bw - 4, rh)) TOWN.tip = [[W.hn.toUpperCase() + (sell ? ' SELLS ' : ' WANTS ') + q.n + ' ' + q.g.toUpperCase(), W.h >= 0 ? HHOUSE[W.h].col : HUI.paper, HICON[q.g]], [q.p + ' silver each; the realm\'s price is ' + fair, good ? HUI.good : bad ? HUI.bad : HUI.paper], ['offered by ' + W.n + ', for ' + hRealmLeft(q.e) + ' more', HUI.dim], ...(why ? [[why, HUI.bad]] : [])];
  });
  hTextFit(c, 'green: better than the realm\'s price. What you buy comes by cart', x, y + h - 9, w, HUI.mute);
}
// the realm's prices, and an offer of your own (three at most, each standing three days)
function hMarketMine(c, x, y, w, h) {
  const R = HS.realm, M = R.mk, G0 = HRP_K.filter(hKnown), lw = w < 400 ? 146 : 186; if (!G0.includes(HRUI.g)) HRUI.g = G0[0]; const g = HRUI.g;
  hHead(c, x, y, lw - 6, 'THE REALM\'S PRICES');
  G0.forEach((r, k) => {
    const ry = y + 12 + k * 11, p = hRealmPrice(r), tr = M.tr[r] | 0, n = floor(HS.stock[r]);
    hRealmRowBg(c, x, ry - 1, lw - 6, k, r === g); c.drawImage(HICON[r], x + 2, ry); drawText(c, r, x + 14, ry + 1, HRES_COL[r]);
    const ps = String(p); textS(c, ps, x + 80 - textW(ps), ry + 1, HUI.gold);
    if (tr) { c.fillStyle = tr > 0 ? '#ffb04a' : '#8fd0ff'; for (let j = 0; j < 3; j++) c.fillRect(tr > 0 ? x + 87 - j : x + 85 + j, ry + 2 + j, tr > 0 ? 1 + 2 * j : 5 - 2 * j, 1); }   // (a little mark: going up, or down)
    const ns = String(n); drawText(c, ns, x + lw - 10 - textW(ns), ry + 1, HUI.dim);
    if (inR(x, ry - 1, lw - 6, 11)) TOWN.tip = [[r.toUpperCase() + ': ' + p + ' SILVER', HRES_COL[r], HICON[r]], [tr > 0 ? 'the price is going up: it is short' : tr < 0 ? 'the price is going down: there is plenty' : 'the price is steady', HUI.paper], ['you have ' + n, HUI.dim]];
    hit(x, ry - 1, lw - 6, 11, () => { HRUI.g = r; sfx('ui'); }, false, 'btn:realm good ' + r);
  });
  drawText(c, 'you have', x + lw - 10 - textW('you have'), y + 14 + G0.length * 11, HUI.mute);
  // a new offer
  const rx = x + lw + 2, rw = w - lw - 2, A = hRealmAmts(g); HRUI.ai = clamp(HRUI.ai | 0, 0, A.length - 1); HRUI.fi = clamp(HRUI.fi | 0, 0, HR_F.length - 1);
  const k = HRUI.pk, n = A[HRUI.ai], f = HR_F[HRUI.fi], p = max(1, round(hRealmPrice(g) * f)), why = hRealmPostWhy(k, g, n, f), fair = hRealmPrice(g), hrs = .4 / hFillP(k === 's' ? fair / p : p / fair);
  hHead(c, rx, y, rw, 'AN OFFER OF YOURS', HUI.gold, M.my.length + ' of 3'); let ry = y + 13;
  hBtn(c, rx, ry, 40, 12, 'SELL', () => { HRUI.pk = 's'; sfx('ui'); }, { flat: 1, on: k === 's', tag: 'btn:realm pk s' }); hBtn(c, rx + 43, ry, 40, 12, 'BUY', () => { HRUI.pk = 'b'; sfx('ui'); }, { flat: 1, on: k === 'b', tag: 'btn:realm pk b' });
  c.drawImage(HICON[g], rx + 90, ry + 2); drawText(c, g, rx + 101, ry + 3, HRES_COL[g]); ry += 17;
  const stepper = (lab, val, dn, up, offDn, offUp, tag, col) => { drawText(c, lab, rx, ry + 3, HUI.dim); hBtn(c, rx + 44, ry, 12, 12, '-', dn, { off: offDn, tag: 'btn:realm ' + tag + ' -' }); textC(c, val, rx + 82, ry + 3, col || HUI.text, 1, drawText); hBtn(c, rx + 108, ry, 12, 12, '+', up, { off: offUp, tag: 'btn:realm ' + tag + ' +' }); };
  stepper('amount', String(n), () => { HRUI.ai--; sfx('ui'); }, () => { HRUI.ai++; sfx('ui'); }, HRUI.ai <= 0, HRUI.ai >= A.length - 1, 'n'); ry += 15;
  stepper('price', p + ' each', () => { HRUI.fi--; sfx('ui'); }, () => { HRUI.fi++; sfx('ui'); }, HRUI.fi <= 0, HRUI.fi >= HR_F.length - 1, 'p', f < .97 || f > 1.03 ? '#ffb04a' : HUI.text);
  drawText(c, hPriceWord(k, f), rx + 126, ry + 3, f < .97 || f > 1.03 ? '#ffb04a' : HUI.good); ry += 16;
  for (const l of wrapText(k === 's' ? n + ' ' + g + ' leave the store till somebody takes them: ' + hRealmGet(n, p) + ' silver then.' : n * p + ' silver now, put by till somebody sells.', rw)) { drawText(c, l, rx, ry, HUI.paper); ry += 9; }
  hTextFit(c, hrs < 1.5 ? 'Likely taken within the hour or two.' : hrs < 20 ? 'Likely taken in about ' + round(hrs) + ' hours.' : hrs < 60 ? 'Likely taken in a day or two.' : 'It may lapse before anyone takes it.', rx, ry, rw, hrs < 20 ? HUI.dim : '#ffb04a'); ry += 12;
  hBtn(c, rx, ry, 74, 13, 'POST IT', () => hRealmPost(k, g, n, f), { off: !!why, why, main: !why, tag: 'btn:realm post', tip: [['POST AN OFFER TO ' + (k === 's' ? 'SELL ' : 'BUY ') + n + ' ' + g.toUpperCase(), HUI.gold, HICON[g]], ['at ' + p + ' each. It stands three days; take it back when you like', HUI.dim]] });
  ry += 20;
  // yours, standing
  hHead(c, rx, ry, rw, 'STANDING'); ry += 12;
  if (!M.my.length) drawText(c, 'none', rx + 8, ry, HUI.mute);
  for (const o of M.my) {
    hTextFit(c, (o.k === 's' ? 'SELLING ' : 'BUYING ') + o.n + ' ' + o.g + ' at ' + o.p, rx, ry + 2, rw - 74, o.k === 's' ? HUI.good : HUI.gold);
    if (inR(rx, ry, rw - 70, 12)) TOWN.tip = [[(o.k === 's' ? 'SELLING ' : 'BUYING ') + o.n + ' ' + o.g.toUpperCase(), HUI.gold, HICON[o.g]], ['at ' + o.p + ' each, for ' + hRealmLeft(o.e) + ' more', HUI.dim], ['if nobody takes it, it comes back to you', HUI.mute]];
    hBtn(c, rx + rw - 66, ry, 64, 12, 'TAKE BACK', () => { hRealmTakeBack(o); sfx('ui'); }, { tag: 'btn:realm back ' + o.id }); ry += 15;
  }
}
// the auction block
function hMarketBlock(c, x, y, w, h) {
  const R = HS.realm, A = R.mk.a;
  if (!A.length) { textC(c, 'nothing on the block today: more comes up tomorrow', x + w / 2, y + 30, HUI.mute, 1, drawText); return; }
  const ch = min(62, floor((h - 12) / max(2, A.length)) - 4);
  A.forEach((a, k) => {
    const Q = HAUC_K[a.k], cy = y + k * (ch + 4), why = hRealmBidWhy(a), need = hAucNeed(a), mine = a.by === -1, left = (a.end - R.t) * 24, Wb = a.by >= 0 ? R.w[a.by] : null;
    hPlate(c, x, cy, w, ch, 'card', mine ? HUI.good : HUI.gold); textS(c, Q.n, x + 6, cy + 5, HUI.gold);
    { const s = left < 1 ? 'closes within the hour' : 'closes in ' + round(left) + 'h'; drawText(c, s, x + w - 6 - textW(s), cy + 5, left < 1 ? '#ffb04a' : HUI.dim); }
    wrapText(cap1(Q.d) + '.', w - 92).slice(0, 2).forEach((l, i) => drawText(c, l, x + 6, cy + 16 + i * 9, HUI.paper));
    hTextFit(c, a.by === -9 ? 'no bids yet: it opens at ' + a.cur : mine ? 'the top bid is yours: ' + a.cur : 'top bid ' + a.cur + ', ' + (Wb ? Wb.n + ' of ' + Wb.hn : 'somebody'), x + 6, cy + ch - 12, w - 92, mine ? HUI.good : a.by === -9 ? HUI.dim : '#ffb04a');
    hBtn(c, x + w - 80, cy + ch - 18, 74, 13, mine ? 'YOURS' : 'BID ' + need, () => hRealmBid(a), { off: !!why, why, main: !why, icon: HUI_IC.coin, tag: 'btn:realm bid ' + a.id, tip: [['BID ' + need + ' ON ' + Q.n, HUI.gold, HUI_IC.coin], ['paid now; if somebody bids over you, it comes back', HUI.dim]] });
  });
  hTextFit(c, 'A beaten bid comes back to you. A late bid holds the block open a little.', x, y + h - 9, w, HUI.mute);
}

// ---------------- the hearths ----------------
function hRealmHearths(c, x, y, w, h) {
  // (narrow, the list stands over the hearth chosen from it, and gives up rows, down to three, so that the hearth has its room)
  // (4.10: first, the three who raid you, your neighbours in the country: a rival's row is -1 - its index)
  const S = HS, R = S.realm, O = [...S.rivals.map((r, ri) => -1 - ri), ...hRealmOrder()], narrow = w < 400, lw = narrow ? w : 192, rows = narrow ? clamp(floor((h - 4 - 168 - 12) / 10), 3, 8) : max(1, floor((h - 12) / 10)), lh = rows * 10 + 12;
  if (HRUI.sel < 0 || !R.w[HRUI.sel]) HRUI.sel = hRealmOrder()[0]; if (!S.rivals[HRUI.rv]) HRUI.rv = -1;
  hHead(c, x, y, lw - 4, 'NEAREST FIRST', HUI.gold, 'road');
  pscroller({ x, y: y + 11, w: lw, h: rows * 10 }, O.length, rows); const top = UI.scroll;
  O.slice(top, top + rows).forEach((i, k) => {
    if (i < 0) { hRivalRow(c, -1 - i, x, y + 12 + k * 10, lw, k); return; }
    const W = R.w[i], ry = y + 12 + k * 10, hc = W.h >= 0 ? HHOUSE[W.h].col : '#5f5a72', out = S.missions.some(M => M.rw === i), env = R.env.some(e => e.w === i);
    const on = i === HRUI.sel && HRUI.rv < 0; hRealmRowBg(c, x, ry - 1, lw - 4, k, on); c.fillStyle = hc; c.fillRect(x + 2, ry + 1, 3, 6);
    hTextFit(c, W.hn, x + 8, ry, 65, on ? HUI.gold : HUI.text); drawText(c, W.lv + '/' + (HFIRE.length - 1), x + 78, ry, HUI.ember); drawText(c, hOpWord(W.op).replace(' of you', ''), x + 98, ry, hOpCol(W.op));
    if (narrow) hTextFit(c, W.n, x + 160, ry, lw - 210, HUI.dim);
    if (out) c.drawImage(HUI_IC.sword, x + lw - 38, ry); else if (env) c.drawImage(HUI_IC.boots, x + lw - 38, ry); else if (W.vis) c.drawImage(HUI_IC.eye, x + lw - 38, ry);
    const s = max(1, round(W.d * 24 * (hTech('roads') ? .67 : 1))) + 'h'; drawText(c, s, x + lw - 6 - textW(s), ry, HUI.dim);
    if (inR(x, ry - 1, lw - 4, 10)) TOWN.tip = [...hWardenTip(i).slice(0, 4), ...(out ? [['your people are on the road to them', '#ff9a8a']] : env ? [['your envoy is on the road to them', HR_TEAL]] : W.vis ? [['your envoy has been there', HUI.dim]] : [])];
    hit(x, ry - 1, lw - 4, 10, () => { HRUI.sel = i; HRUI.rv = -1; sfx('ui'); }, false, 'btn:realm hearth ' + i);
  });
  (HRUI.rv >= 0 ? hRivalCard : hRealmHearth)(c, HRUI.rv >= 0 ? HRUI.rv : HRUI.sel, narrow ? x : x + lw + 4, narrow ? y + lh + 4 : y, narrow ? w : w - lw - 4, narrow ? h - lh - 4 : h);
}
// a rival in the list: their hall, how strong, how they feel about you, and which way it lies (4.10; the road column
// is narrow, so the way is a compass point: the whole line is in the row's tip)
const HWAY_SHORT = { east: 'E', 'south-east': 'SE', south: 'S', 'south-west': 'SW', west: 'W', 'north-west': 'NW', north: 'N', 'north-east': 'NE' };
function hRivalRow(c, ri, x, ry, lw, k) {
  const S = HS, r = S.rivals[ri], col = HRCOL[r.col][0], st = HC.sites[r.site], on = HRUI.rv === ri, m = hRivalMood(r), wy = st ? HWAY_SHORT[hWay(st.x, st.y).replace('a short way ', '').replace('far ', '')] || '' : '';
  hRealmRowBg(c, x, ry - 1, lw - 4, k, on); c.fillStyle = col; c.fillRect(x + 2, ry + 1, 3, 6);
  hTextFit(c, cap1(r.hold), x + 8, ry, 86, on ? HUI.gold : col); drawText(c, m[0], x + 98, ry, m[1]);   // (no number here: beside the fires of the others, their strength would be taken for one. Their card says it)
  if (hTies().env.some(e => e.ri === ri)) c.drawImage(HUI_IC.boots, x + lw - 38, ry); drawText(c, wy, x + lw - 6 - textW(wy), ry, HUI.dim);
  if (inR(x, ry - 1, lw - 4, 10)) TOWN.tip = [[r.n + ' of ' + r.hold, col], ['your neighbour in the country: they raid your town', HUI.dim], ...wrapText(hRivalLine(r), 210).map(l => [l, HUI.paper])];
  hit(x, ry - 1, lw - 4, 10, () => { HRUI.rv = ri; sfx('ui'); }, false, 'btn:realm rival ' + ri);
}
// one rival: the House that rides with them, where and how strong they are and why they feel as they do, an envoy, and
// peace at their price (the same card as TERMS on the war table, 63-director.js hTermsAsk)
function hRivalCard(c, ri, x, y, w, h) {
  const S = HS, r = S.rivals[ri], col = HRCOL[r.col][0], hi = hRivalHouse(ri), H = hi >= 0 ? HHOUSE[hi] : null, E = hTies().env.find(e => e.ri === ri), N = HENV().rival;
  hPlate(c, x, y, w, h, 'card', col); textS(c, r.hold.toUpperCase(), x + 6, y + 5, col); { const s = 'kept by ' + r.n; drawText(c, s, x + w - 6 - textW(s), y + 5, HUI.dim); }
  let ly = y + 17; const line = (s, cl) => { if (textHushed(s, cl)) return; for (const l of wrapText(s, w - 12)) { drawText(c, l, x + 6, ly, cl); ly += 9; } };   // (a line that is not shown keeps no room)
  line('Your neighbour in the country, not a hearth of the realm: ' + r.n + "'s people are the ones who raid your town.", HUI.dim);
  if (H && !r.out) line(H.n + ' rides with ' + r.n + '.' + (S.realm.me.h === hi ? ' You are sworn to it: its word makes their peace cheaper.' : ''), H.col);
  line(hRivalLine(r), HUI.paper);
  if (!r.out) { line(cap1(HRT[r.trait].d) + '.', HUI.dim); const rel = hRivalRest(r); line(cap1(rel[0]) + '.', rel[1]); }
  ly += 3; const ew = hRivalEnvoyWhy(ri), pw = r.out ? 'their hall is yours' : r.truce ? 'there is peace between you' : '', bw = floor((w - 15) / 2);
  hBtn(c, x + 6, ly, bw, 13, E ? 'ENVOY OUT' : 'SEND AN ENVOY', () => hRivalEnvoy(ri), { off: !!ew, why: ew, icon: HUI_IC.boots, tag: 'btn:rival envoy ' + ri, tip: [['AN ENVOY TO ' + r.hold.toUpperCase(), HR_TEAL, HUI_IC.boots], [N.cost + ' silver. They speak with ' + r.n + ', and come back with what was said:', HUI.paper], ['it eases a grudge a little, and puts their hall on your war table', HUI.dim], ...(E ? [['back in about ' + max(1, round(E.left / 60)) + ' s', HR_TEAL]] : [])] });
  hBtn(c, x + 9 + bw, ly, bw, 13, 'SUE FOR PEACE', () => hTermsAsk(r), { off: !!pw, why: pw, main: !pw && r.grudge >= 2, tag: 'btn:rival peace ' + ri, tip: [['SUE FOR PEACE WITH ' + r.hold.toUpperCase(), col], ['their price for days with no raids, or a rider to ask for terms at half', HUI.paper], ['the game waits while you answer', HUI.dim]] });
  ly += 19; if (E) line('Your envoy is on the road to ' + r.hold + ': back in about ' + max(1, round(E.left / 60)) + ' s.', HR_TEAL);
}
// one hearth: what is known of it, an envoy and its wares, and a raid
function hRealmHearth(c, i, x, y, w, h) {
  const S = HS, R = S.realm, W = R.w[i], H = W.h >= 0 ? HHOUSE[W.h] : null, war = R.me.h >= 0 && hRealmWarOf(R.me.h, W.h), mine = W.h >= 0 && W.h === R.me.h;
  hPlate(c, x, y, w, h, 'card', H ? H.col : null); textS(c, W.hn.toUpperCase(), x + 6, y + 5, H ? H.col : HUI.paper); { const s = 'kept by ' + W.n; drawText(c, s, x + w - 6 - textW(s), y + 5, HUI.dim); }
  // (a line that is not shown keeps no room. The last of them stand clear of the button at the card's foot: over it at the
  // card's width, or beside it, narrower; with room for neither, not at all, and the button's tip says what a raid brings)
  const rw = min(w - 12, 96); let ly = y + 17; const line = (s, col) => { if (textHushed(s, col)) return; for (const l of wrapText(s, w - 12)) { drawText(c, l, x + 6, ly, col); ly += 9; } };
  const tail = (s, col) => { if (textHushed(s, col)) return; for (const tw of [w - 12, w - 18 - rw]) if (tw >= 70 && ly + hWordWrap(s, tw).length * 9 <= (tw === w - 12 ? y + h - 20 : y + h - 3)) { for (const l of wrapText(s, tw)) { drawText(c, l, x + 6, ly, col); ly += 9; } return; } };
  line((H ? 'Sworn to ' + hHouseN(H) : 'Sworn to no house') + (W.vis ? '; a ' + W.tr + ' warden' : ''), H ? H.col : HUI.dim);
  line(cap1(hFireA(W.lv)) + '; renown ' + W.rn + ', raids won ' + W.rw + ', might ' + round(hRealmFoe(W) * 10), HUI.paper);
  line(W.vis ? 'They make ' + W.sp + ', and have ' + W.ag + ' silver put by.' : 'Send an envoy to learn what they make, and what they have.', W.vis ? HUI.paper : HUI.mute);
  line('They are ' + hOpWord(W.op) + '.' + (war ? ' Their house is at war with yours.' : mine ? ' They are of your house.' : ''), hOpCol(W.op));
  line('The road: ' + hRoadWord(W) + ' each way.', HUI.dim); ly += 3;
  // an envoy, and their wares
  const ew = hRealmEnvoyWhy(i), ww = hWaresWhy(i), bw = floor((w - 15) / 2), wn = hWaresN(i), wc = hRealmCost(wn, hWaresP(i)), env = R.env.find(e => e.w === i);
  hBtn(c, x + 6, ly, bw, 13, env ? 'ENVOY OUT' : W.vis ? 'ENVOY AGAIN' : 'SEND AN ENVOY', () => hRealmEnvoy(i), { off: !!ew, why: ew, icon: HUI_IC.boots, tag: 'btn:realm envoy ' + i, tip: [['AN ENVOY TO ' + W.hn.toUpperCase(), HR_TEAL, HUI_IC.boots], ['10 silver. They see the hearth and come back with what they learned:', HUI.paper], ['after that its wares are yours to buy, and they think better of you', HUI.dim], ...(env ? [['back in about ' + max(1, round((env.t - R.t) * 24)) + ' hours', HR_TEAL]] : [])] });
  hBtn(c, x + 9 + bw, ly, bw, 13, W.vis ? 'BUY ' + wn + ' ' + W.sp.toUpperCase() + ', ' + wc : 'THEIR WARES', () => hWares(i), { off: !!ww, why: ww, icon: W.vis ? HICON[W.sp] : null, tag: 'btn:realm wares ' + i, tip: [['THEIR WARES', HUI.gold], [W.vis ? wn + ' ' + W.sp + ' at ' + hWaresP(i) + ' each (the realm\'s price is ' + hRealmPrice(W.sp) + '): ' + wc + ' silver' : 'what they make, a little under the realm\'s price', HUI.paper], ['three loads a day at most; the friendly sell cheaper', HUI.dim]] });
  ly += 19;
  // a raid
  hHead(c, x + 6, ly, w - 12, 'A RAID', '#ff9a8a'); ly += 12;
  const M = S.missions.find(M => M.rw === i);
  if (M) { const t = M.st === 'out' ? M.t0 - M.t : M.t0 + M.tw + M.tb - M.t; line(M.st === 'out' && M.t < M.t0 ? hMissionSqName(M.sq) + (hManyOf(M.sq) ? ' are' : ' is') + ' on the road to them: about ' + max(1, round(t / 1500)) + ' hours yet' : M.st === 'out' ? 'They are at the gate of ' + W.hn + ' now.' : 'Your people are on their way home.', '#ff9a8a'); return; }
  if (mine) { line('They are of your own house.', HUI.mute); return; }
  drawText(c, 'who goes', x + 6, ly + 3, HUI.dim); let bx = x + 10 + textW('who goes');
  for (let s = 0; s < 4; s++) {
    const n = hSquadFitN(s), lab = HSQ[s].n + ' ' + n, b2 = textW(lab) + 10; if (!n) HRUI.sq &= ~(1 << s);
    hBtn(c, bx, ly, b2, 12, lab, () => { if (!hSquadFitN(s)) { sfx('deny'); return; } HRUI.sq ^= 1 << s; sfx('ui'); }, { on: !!(HRUI.sq >> s & 1), off: !n, why: n ? '' : 'nobody in it is fit to go', col: HSQ[s].col, tag: 'btn:realm sq ' + s, tip: [[s < 3 ? 'SQUAD ' + HSQ[s].n : 'THE PACK', HSQ[s].col], [n ? n + ' fit to go' : 'nobody in it is fit to go', HUI.dim]] }); bx += b2 + 3;
  }
  ly += 16; const Wh = hMissionWho(HRUI.sq), any = Wh[0].length + Wh[1].length > 0, us = hMissionPow(Wh[0], Wh[1], 'men'), foe = hRealmFoe(W), p = hOdds(us / foe);
  tail(!any ? 'Choose who goes.' : 'Theirs ' + round(foe * 10) + ', yours ' + round(us * 10) + ': ' + hPctWord(p) + '.', !any ? HUI.mute : p >= .55 ? HUI.good : p >= .45 ? HUI.gold : HUI.bad);
  { const k = hCreed('war') ? 1.25 : 1; tail('If it goes well: about ' + round(min(W.ag * .4, 30 + W.ag * .25) * k) + ' silver, their ' + (W.sp === 'food' ? 'food' : W.sp + ' and food') + ', and ' + (8 + W.lv * 3) + ' renown.', HUI.paper); }
  if (ly + 9 <= y + h - 20) line('Nobody watches the fight: it is weighed, as at the war table.', HUI.mute);   // (where there is room for it over the button)
  const why = hRealmRaidWhy(i, HRUI.sq);
  hBtn(c, x + w - 6 - rw, y + h - 18, rw, 13, 'RIDE ON THEM', () => hRealmRaid(i, HRUI.sq), { off: !!why, why, main: !why, icon: HUI_IC.sword, tag: 'btn:realm raid ' + i,
    tip: [['RAID ' + W.hn.toUpperCase(), '#ff9a8a', HUI_IC.sword], ['if it goes well: a share of their silver, what they make, food, and renown', HUI.paper], ['they will think worse of you, and may pay riders to come at you', HUI.dim], ...(war ? [['it counts in your house\'s war', H ? H.col : HUI.gold]] : [])] });
}

// ---------------- on the town's own screen ----------------
// the side button's mark: how much has been said that touches you since you last read the talk
function hRealmBadge(c, x, y, w, h, key) {
  const n = HS.realm.un | 0; if (!n) return; const s = n > 9 ? '9+' : String(n), bw = textW(s) + 5, kw = key && !mobileDevice ? textW(key) + 8 : 0, bx = round(x + w - kw - bw - 3), by = round(y + (h - 8) / 2);
  c.fillStyle = HUI.ink; c.fillRect(bx - 1, by - 1, bw + 2, 10); c.fillStyle = '#1f7a72'; c.fillRect(bx, by, bw, 8); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(bx, by, bw, 1); drawText(c, s, bx + 3, by, '#eafffb');
}
