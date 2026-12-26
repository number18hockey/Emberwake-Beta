// ============================================================
//  THE HEARTH: the map (M), and the war table one tab over (brief 6.8, 6.13).
//  The board (UI.open 'wartable') has two pages. M opens it on THE MAP; TAB turns to THE WAR TABLE (18-wartable.js)
//  and back; a click on either tab at its top does the same; M again, or Esc, shuts it. The day waits while either page
//  is open (1-hearth.js hearthSpeed), and a card coming shuts it (63-director.js).
//    the map     the country close about you, at a scale the wheel (or + and -) chooses: the land, its rivers and roads,
//                the fog over what nobody of yours has seen, the places you know, the waystones (lit and cold), the walls
//                and their gateways, the fire, a shadow rift, the goal's place (a gold flag), and a pin for each of the
//                nearest places folk say a spell or a rune is found (the "found:" hints of SPELLS and RUNES, 34-grimoire.js)
//    HMAP        what the map looks at (never saved): its scale, its middle, a drag, what was drawn where (the marks)
//  Here too: the walls and their gates on the corner map, "the walls are wider" when they move out (hMapTick), and while
//  a gate is in hand, an arrow at the screen's edge naming each gateway that is off it (hGateArrows).
//  The numbers: BALANCE_CONFIG.map.
// ============================================================
const HMAP = { z: -1, cx: 0, cy: 0, drag: null, marks: [], drawn: null, view: null, pick: null, wk: -1, wt: -1e9 };
const HMAPC = () => BALANCE_CONFIG.map;
// (a hint that sends you to the war table: on a keyboard M is the map now, and the table is one tab over)
const hTableWay = () => mobileDevice ? 'WAR TABLE' : hKeyLetter('map') + ', then ' + hKeyLetter('board');   // (6.5: the letters from the key table, 35-ledger.js)
// which places a spell or rune not yet known is said to be found at (the wild places' kinds, a lair by its keeper;
// 31-wild-places.js gives them). The bolt comes with the fire; the two inks are brewed: neither is a place
const HMAP_SAY = { hex: 'cross', thurs: 'cross', dread: 'baron', ehwaz: 'baron', leech: 'crypt', bane: 'king', uruz: 'king', frost: 'stones', storm: 'tower', familiar: 'hut', raise: 'gristle', ward: 'clearing', sowilo: 'shrine' };

// ---------------- the board's two pages ----------------
function hBoardTab(tab) { HWT.tab = tab === 'table' ? 'table' : 'map'; HMAP.drag = null; HMAP.pick = null; if (HWT.tab === 'table') hTableOpen(); else hMapOpen(); sfx('ui'); }
function hBoardClose() { if (UI.open !== 'wartable') return; closeUI(); for (const k in pressed) pressed[k] = false; mouse.lp = mouse.rp = mouse.hp = false; mouse.l = mouse.r = false; HMAP.drag = null; HMAP.pick = null; sfx('ui'); }
// a world opened: the map starts again at its first scale, and the walls are looked at afresh (18-wartable.js asks)
function hMapBegin() { HWT.tab = 'map'; HMAP.z = -1; HMAP.drag = null; HMAP.pick = null; HMAP.view = null; HMAP.marks = []; HMAP.wk = -1; HMAP.wt = -1e9; }
// (it opens on where you stand)
function hMapOpen() { const M = HMAP, u = HU.cmd; hDockSeen('map'); if (M.z < 0) M.z = clamp(HMAPC().at, 0, HMAPC().zoom.length - 1); if (u) { M.cx = u.x; M.cy = u.y; } }
// the tabs along the top of the board: returns where they end
function hBoardTabs(c) {
  const mob = mobileDevice, T = HWT, x0 = 8, mw = mob ? 40 : 58, tw = mob ? 72 : 104;   // (wide enough, off a phone, for each tab to show its key)
  hBtn(c, x0, 4, mw, 12, 'MAP', () => { if (T.tab === 'table') hBoardTab('map'); }, { flat: 1, on: T.tab !== 'table', icon: HUI_IC.map, key: hKeyLetter('map'), tag: 'btn:page map', tip: [['THE MAP', HUI.gold, HUI_IC.map], ['the country about you: its roads and rivers, the places you know, the task at hand, and what folk say is out there', HUI.dim], ...(mob ? [] : [['key: M (and again, or Esc: shut it)', HUI.mute]])] });
  hBtn(c, x0 + mw + 3, 4, tw, 12, 'WAR TABLE', () => { if (T.tab !== 'table') hBoardTab('table'); }, { flat: 1, on: T.tab === 'table', icon: HUI_IC.sword, key: hKeyLetter('board'), tag: 'btn:page table', tip: [['THE WAR TABLE', HUI.gold, HUI_IC.sword], ['the whole country: who holds what, and where a squad could be sent without you', HUI.dim], ...(mob ? [] : [['key: TAB, on the map', HUI.mute]])] });
  return x0 + mw + tw + 6;
}

// ---------------- moving about it ----------------
// (how large a tile is drawn at a scale. The furthest shows the whole country, as large as goes in the view)
const hMapK = (z = HMAP.z) => { const Z = HMAPC().zoom, q = clamp(z, 0, Z.length - 1), V = HMAP.view; return q || !V || !HC.tw ? Z[q] : min(V[2] / HC.tw, V[3] / HC.th); };
// (the middle kept so the country fills the view where it can, and stands in the middle of it where it cannot)
function hMapClamp(w, h, k) {
  const C = HC, M = HMAP, hw = w / 2 * 16 / k, hv = h / 2 * 16 / k, W = C.tw * 16, H = C.th * 16;
  M.cx = W <= 2 * hw ? C.x0 + W / 2 : clamp(M.cx, C.x0 + hw, C.x0 + W - hw); M.cy = H <= 2 * hv ? C.y0 + H / 2 : clamp(M.cy, C.y0 + hv, C.y0 + H - hv);
}
// nearer (d 1) or further (d -1); about a point of the view, which stays where it is under the pointer
function hMapZoom(d, ax, ay) {
  const M = HMAP, Z = HMAPC().zoom, z0 = clamp(M.z, 0, Z.length - 1), z = clamp(z0 + d, 0, Z.length - 1); if (z === z0) return false;
  const V = M.view; if (V && ax !== undefined) { const mx = V[0] + V[2] / 2, my = V[1] + V[3] / 2, k0 = hMapK(z0), k1 = hMapK(z), wx = M.cx + (ax - mx) * 16 / k0, wy = M.cy + (ay - my) * 16 / k0; M.cx = wx - (ax - mx) * 16 / k1; M.cy = wy - (ay - my) * 16 / k1; }
  M.z = z; sfx('ui'); return true;
}
const hMapLook = (x, y) => { HMAP.cx = x; HMAP.cy = y; HMAP.drag = null; sfx('ui'); };
// (14-main asks, for the wheel over the board: true when the map took it)
function hMapWheel(d) { const V = HMAP.view; if (HWT.tab === 'table' || !V) return false; if (inR(V[0], V[1], V[2], V[3])) hMapZoom(-d, mouse.ux, mouse.uy); else hMapZoom(-d); return true; }
// + and - for the scale, the arrows (or W A S D) to look about, SPACE back to where you stand
function hMapKey(k) {
  const M = HMAP, V = M.view, step = (V ? V[2] / 4 : 120) * 16 / hMapK(), u = HU.cmd;
  if (k === 'Equal' || k === 'NumpadAdd') hMapZoom(1); else if (k === 'Minus' || k === 'NumpadSubtract') hMapZoom(-1);
  else if (k === 'Space' && u) hMapLook(u.x, u.y);
  else if (k === 'ArrowLeft' || k === 'KeyA') M.cx -= step; else if (k === 'ArrowRight' || k === 'KeyD') M.cx += step;
  else if (k === 'ArrowUp' || k === 'KeyW') M.cy -= step; else if (k === 'ArrowDown' || k === 'KeyS') M.cy += step;
}

// ---------------- what folk say ----------------
// for each spell and rune not yet known, the nearest place its "found:" hint names that is not yet done, gathered by
// place and the nearest first: [{ p, x, y, n, says: [[what, where it is found, colour]], d }]. What it is stays unsaid
// (SPELLS keeps its "? ? ?"): only of which path, or for a blade or a coat
function hRumours(most) {
  const S = HS, W = S && S.witch, C = HC, u = HU.cmd; if (!HSPELL_ON || !W || !C.wild || !u) return [];   // (no spells or runes are found now: 28-witch.js HSPELL_ON)
  const want = []; for (const k in HMAP_SAY) { const sp = !!HSPELL[k]; if (sp ? !W.known.includes(k) : !W.runes.includes(k)) want.push([HMAP_SAY[k], k, !sp]); }
  const ob = HWILD_RUNES.find(r => !W.runes.includes(r)); if (ob) want.push(['obelisk', ob, true]);   // (the obelisks teach the next of their four)
  const by = new Map();
  for (const [pk, k, rune] of want) {
    let best = null, bd = 1e9;
    for (const p of C.wild) { if ((p.k === 'lair' ? p.boss : p.k) !== pk || (W.wild[p.id] | 0) >= 2) continue; const d = hypot(p.x - u.x, p.y - u.y); if (d < bd) { bd = d; best = p; } }
    if (k === ob && S.sanct && !S.sanct.runes) { const q = hSanctAt('runes'); if (q && hypot(q.x - u.x, q.y - u.y) < bd) { best = q; bd = hypot(q.x - u.x, q.y - u.y); } }   // (the runic shrine in the hearth's glade teaches it too: 48-sanctuary.js)
    if (!best) continue; let R = by.get(best);
    if (!R) by.set(best, R = { p: best, x: best.x, y: best.y, n: best.k === 'runes' ? HSANCT_N.runes : hWildName(best), says: [], d: bd });
    R.says.push(rune ? ['a rune for a ' + (HRUNE[k].on === 'w' ? 'blade' : 'coat'), best.k === 'runes' ? "cut into the shrine's stone, in a glade near the hearth: kneel there" : HRUNE_HOW[k], HRUNE[k].col] : ['a spell of ' + HPATH[HSPELL[k].p].n.toLowerCase(), HSPELL[k].how, HPATH[HSPELL[k].p].col]);
  }
  return [...by.values()].sort((a, b) => a.d - b.d).slice(0, most);
}
function hRumourTip(r) {
  const out = [[r.n.toUpperCase(), '#c58cf2']]; for (const s of r.says) for (const l of wrapText(s[0] + ': ' + s[1], 200)) out.push([l, s[2]]);
  out.push([cap1(hWayFrom(HU.cmd.x, HU.cmd.y, r.x, r.y)) + ' of you', HUI.dim]); out.push(['SPELLS and RUNES, in FORGE & MAGIC (' + hGrimKey() + ')', HUI.mute]); return out;
}
// which way, and how far, from one point to another (in the words hWay uses from the fire: 1-hearth.js)
function hWayFrom(x0, y0, x, y) { const dx = x - x0, dy = y - y0, d = hypot(dx, dy), k = ((round(atan2(dy, dx) / (PI / 4)) % 8) + 8) % 8; return d < HMAPC().here ? 'here' : (d < 700 ? 'a short way ' : d < 1500 ? '' : 'far ') + ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][k]; }
// (how far, in the words of the goal's own arrow: 69-first-hour.js hGoalArrow)
const hFarWord = d => d < 300 ? 'close by' : d < 900 ? 'a short walk' : 'a long walk';

// ---------------- small pictures (the war table draws some of them too) ----------------
// a pin standing on its place: a head with a letter in it, a stem to the point
function hMapPin(c, x, y, col, ch) { c.fillStyle = INK; c.fillRect(x - 5, y - 15, 11, 11); c.fillRect(x - 1, y - 5, 3, 6); c.fillStyle = col; c.fillRect(x - 4, y - 14, 9, 9); c.fillRect(x, y - 5, 1, 5); drawText(c, ch, x - (textW(ch) >> 1), y - 13, INK); }
// the goal's flag
function hMapFlag(c, x, y, b) { c.fillStyle = INK; c.fillRect(x - 1, y - 15, 3, 16); c.fillRect(x + 1, y - 15, 9, 7); c.fillStyle = '#e9dcc0'; c.fillRect(x, y - 14, 1, 14); c.fillStyle = b ? '#fff1a8' : '#ffd35a'; c.fillRect(x + 1, y - 14, 8, 5); }
// a shadow rift: a tear of dark, bright down its middle
function hRiftIcon(c, x, y, b) { const r = (a, q, w, h, cl) => { c.fillStyle = cl; c.fillRect(x + a, y + q, w, h); }; r(-4, -6, 9, 12, INK); r(-3, -5, 7, 10, b ? '#5a2a7a' : '#3d1f57'); r(-1, -5, 3, 10, '#c58cf2'); r(0, -4, 1, 8, '#f3e0ff'); r(-2, -2, 1, 3, '#c58cf2'); r(2, 0, 1, 3, '#c58cf2'); }
function hRiftTip(R) { const G2 = HC.regs[R.reg]; return [['A SHADOW RIFT', '#c58cf2'], ['depth ' + R.depth + ((R.mut || []).length ? ': ' + R.mut.map(k => HRIFT_MUT[k] ? HRIFT_MUT[k].n.toLowerCase() : k).join(', ') : ''), '#e9dcc0'], ['in ' + (G2 ? G2.name : 'the far country') + ', ' + hWay(R.x, R.y) + ' of the fire', '#b9bdd0'], ...hRiftTipMore(R)]; }   // (9.1: the waves held, and its waystone: 84-rifts.js)
// a place found out in the wild: a small stone
function hMapGem(c, x, y, col) { c.fillStyle = INK; c.fillRect(x - 3, y - 2, 7, 5); c.fillRect(x - 2, y - 3, 5, 7); c.fillStyle = col; c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5); }
function hMapDot(c, p, col, n) { c.fillStyle = INK; c.fillRect(p[0] - (n >> 1) - 1, p[1] - (n >> 1) - 1, n + 2, n + 2); c.fillStyle = col; c.fillRect(p[0] - (n >> 1), p[1] - (n >> 1), n, n); }
// a place's colour, and what is known of who holds it, on the map and the board alike
function hSiteMapCol(s) {
  const L = HS.land[s.id], rv = s.kind === 'hold' ? hRivalOf(s) : null, mine = (L && L.own) || (rv && rv.out), quiet = !mine && s.kind !== 'grove' && !hSiteHeld(s).length;
  return [mine ? '#7ddc6f' : quiet ? '#8b8fa3' : rv ? HRCOL[rv.col][0] : HTCOL[s.kind], mine ? 'yours' : quiet ? 'quiet: nobody holds it' : s.kind === 'grove' ? 'good water' : hSiteWho(s)];
}
// is a box clear of every box in a list?
const hBoxFree = (B, x, y, w, h) => !B.some(q => x < q[0] + q[2] && x + w > q[0] && y < q[1] + q[3] && y + h > q[1]);
// (how much of the boxes in B a box would cover, in square pixels: the war table's names take the spot that hides least)
const hBoxOver = (B, x, y, w, h) => B.reduce((a, q) => a + max(0, min(x + w, q[0] + q[2]) - max(x, q[0])) * max(0, min(y + h, q[1] + q[3]) - max(y, q[1])), 0);

// ---------------- the map page ----------------
function hMapPage(c, uw, uh) {
  // (beside the column of what the marks are, a square country has a square view, the two of them in the middle of the page)
  const small = uw < 600 || uh < 320, side = small ? 0 : min(176, round(uw * .3)), y = 19, h = uh - y - 8, w0 = uw - 16 - (side ? side + 6 : 0), w = side && HC.tw <= HC.th * 1.3 ? min(w0, h) : w0, x = 8 + ((w0 - w) >> 1);
  HMAP.keep = small ? [[x + w - 70, (mobileDevice ? y + h - 17 : y + 4) - 2, 68, 17]] : [];   // (where its own buttons will stand: no name is written there)
  hMapView(c, x, y, w, h);
  if (side) hMapSide(c, x + w + 6, y, side, h);
  else hMapZoomBtns(c, x + w - 68, mobileDevice ? y + h - 17 : y + 4);   // (a small screen: the scale's buttons stand in the map's corner. On a phone the lower one: CLOSE has the other)
}
// the buttons for the scale, and back to where you stand
function hMapZoomBtns(c, x, y) {
  const Z = HMAPC().zoom, z = clamp(HMAP.z, 0, Z.length - 1), u = HU.cmd;
  hBtn(c, x, y, 16, 13, '-', () => hMapZoom(-1), { off: z <= 0, tag: 'btn:zoom out', tip: [['FURTHER', HUI.gold], [mobileDevice ? 'more of the country, smaller' : 'more of the country, smaller: the wheel, or -', HUI.dim]] });
  hBtn(c, x + 19, y, 16, 13, '+', () => hMapZoom(1), { off: z >= Z.length - 1, tag: 'btn:zoom in', tip: [['NEARER', HUI.gold], [mobileDevice ? 'less of the country, larger' : 'less of the country, larger: the wheel, or +', HUI.dim]] });
  hBtn(c, x + 38, y, 26, 13, 'YOU', () => { if (u) hMapLook(u.x, u.y); }, { tag: 'btn:map you', tip: [['WHERE YOU STAND', HUI.gold], [mobileDevice ? 'the map comes back to you' : 'the map comes back to you (SPACE). drag the map to look about', HUI.dim]] });
}
// the map itself, in the box x, y, w, h. Each thing drawn is kept in HMAP.marks: where it is, what it is called, its tip
function hMapView(c, vx, vy, w, h) {
  const C = HC, S = HS, W = S.witch, M = HMAP; M.view = [vx, vy, w, h, 1]; const k = hMapK(), b = (G.time >> 3) & 1, u = HU.cmd, mob = mobileDevice;
  if (M.drag) { if (mouse.held && !mob) { M.cx = M.drag[2] - (mouse.ux - M.drag[0]) * 16 / k; M.cy = M.drag[3] - (mouse.uy - M.drag[1]) * 16 / k; } else M.drag = null; }   // (a drag looks about)
  hMapClamp(w, h, k);
  const ox = vx + w / 2 - (M.cx - C.x0) / 16 * k, oy = vy + h / 2 - (M.cy - C.y0) / 16 * k, P = (wx, wy) => [round(ox + (wx - C.x0) / 16 * k), round(oy + (wy - C.y0) / 16 * k)];
  const inV = (p, m = 0) => p[0] >= vx - m && p[0] < vx + w + m && p[1] >= vy - m && p[1] < vy + h + m, marks = [], mk = (kd, p, n, tip, dy = 0) => marks.push({ k: kd, x: p[0], y: p[1], hy: p[1] + dy, n, tip });
  M.view = [vx, vy, w, h, k]; M.marks = marks;
  c.fillStyle = INK; c.fillRect(vx - 1, vy - 1, w + 2, h + 2); c.save(); c.beginPath(); c.rect(vx, vy, w, h); c.clip(); c.fillStyle = '#0d0a14'; c.fillRect(vx, vy, w, h);
  { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(hCountryMap(), round(ox), round(oy), round(C.tw * k), round(C.th * k)); c.imageSmoothingEnabled = sm; }
  hGloomMap(c, round(ox), round(oy), k);   // (the darker the land, the darker it is drawn: 33-gloom.js)
  // the rivers and the roads drawn over the land, so that they read at any scale (the fog dims them where nobody has been)
  { const line = (pts, col, lw) => { c.beginPath(); pts.forEach((q, i) => { const X = ox + (q[0] - C.x0) / 16 * k, Y = oy + (q[1] - C.y0) / 16 * k; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
    c.lineJoin = 'round'; c.lineCap = 'round'; for (const pts of C.rivers || []) line(pts, 'rgba(110,178,226,.8)', max(1, k * 1.6)); for (const r of C.roads || []) line(r.pts, 'rgba(232,206,150,.75)', max(1, k * (r.hw >= 10 ? 1.1 : .7)));
    // (and the trails of the home vale, thinner and broken, so that they are not taken for roads: 79-trails.js)
    if (k >= 2 && C.trails && C.trails.length) { c.setLineDash([max(2, k), max(2, k)]); for (const t of C.trails) line(t.pts, 'rgba(244,226,178,.8)', max(1, k * .45)); c.setLineDash([]); }
    M.drawn = { roads: (C.roads || []).length, rivers: (C.rivers || []).length, trails: k >= 2 ? (C.trails || []).length : 0, k }; }
  // the regions' bounds, faint; the fog over what nobody of yours has seen (thinner once the council knows cartography)
  for (const R of C.regs) { const a = P(R.x, R.y); c.fillStyle = 'rgba(255,255,255,.2)'; if (R.i && !R.j) c.fillRect(a[0], vy, 1, h); if (R.j && !R.i) c.fillRect(vx, a[1], w, 1); }
  if (hFogOn()) { hFogFresh(); const F = HFOG, q = F.cell / 16 * k; c.globalAlpha = hTech('maps') ? .45 : .92; c.drawImage(F.cv, round(ox), round(oy), round(F.cw * q), round(F.ch * q)); c.globalAlpha = 1; }
  else for (const R of C.regs) if (!S.seen[R.id]) { const a = P(R.x, R.y), z = P(R.x + HREG.w, R.y + HREG.h); c.fillStyle = 'rgba(14,11,20,.74)'; c.fillRect(a[0], a[1], z[0] - a[0], z[1] - a[1]); }
  // the places known: the country's own (where scouts or you have been), the old places found, those about the hearth
  for (const s of C.sites) { if (!S.seen[s.reg]) continue; const p = P(s.x, s.y); if (!inV(p, 8)) continue; const q = hSiteMapCol(s); hTableIcon(c, p[0], p[1], s.kind, q[0]); mk('site', p, hSiteName(s), [[hSiteName(s).toUpperCase(), q[0]], [q[1], '#e9dcc0']], -2); }
  if (W && C.wild) for (const p of C.wild) { const st = W.wild[p.id] | 0; if (!st) continue; const q = P(p.x, p.y); if (!inV(q, 6)) continue; const col = st >= 2 ? '#8b8fa3' : p.k === 'lair' ? '#e2483b' : '#c58cf2'; hMapGem(c, q[0], q[1], col); mk('wild', q, hWildName(p), [[hWildName(p).toUpperCase(), col], [st >= 2 ? 'done: nothing more is to be had there' : 'found: go and see what it keeps', '#e9dcc0']]); }
  if (C.sanct && S.sanct) for (const p of C.sanct.list) { if ((p.k === 'oldfire' && (S.sanct.lit || hSanctBuried(p))) || !hFogSeen(p.x, p.y)) continue; const q = P(p.x, p.y); if (!inV(q, 6)) continue; const col = p.k === 'runes' ? '#8fd8ff' : p.k === 'oldfire' ? '#ff9a3d' : '#d8c8a0'; hMapDot(c, q, col, 3); mk('sanct', q, HSANCT_N[p.k] || 'a place', [[(HSANCT_N[p.k] || 'a place').toUpperCase(), col]]); }
  // the waystones (lit, or cold where the region is known), and what is by the roads once seen (49-wayside.js)
  if (C.way && S.way) {
    for (const s of C.way.stones) { const lit = S.way.lit[s.reg]; if (!lit && !S.seen[s.reg]) continue; const p = P(s.x, s.y); if (!inV(p, 6)) continue; c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 4, 5, 7); c.fillStyle = lit ? '#ffb347' : '#5a5468'; c.fillRect(p[0] - 1, p[1] - 3, 3, 5); if (lit) { c.fillStyle = '#fff1a8'; c.fillRect(p[0], p[1] - 3, 1, 1); } mk(lit ? 'stone lit' : 'stone', p, 'a waystone', [['A WAYSTONE, ' + (lit ? 'LIT' : 'COLD'), lit ? '#ffb347' : '#8b8fa3'], [lit ? 'safe ground about it, and the road can bring you here' : 'light it, and the road can bring you here', '#e9dcc0']]); }
    for (const p of C.way.spots.concat(HWAY.tmp)) { if (hWaySt(p) >= 2 || !hFogSeen(p.x, p.y)) continue; const q = P(p.x, p.y); if (!inV(q, 4)) continue; const kd = hWayKind(p), bad = kd === 'ambush' || kd === 'patrol' || kd === 'shrine', n = HWAY_N[kd] || 'something by the road'; hMapDot(c, q, bad ? '#ff9a8a' : '#e9dcc0', 3); mk('spot', q, n, [[n.toUpperCase(), bad ? '#ff9a8a' : '#e9dcc0']]); }
  }
  // the town: its walls (once raised) and a gateway on each road, and the fire
  if (S.fire) {
    const lv = hWallLv(), half = hTownHalf(), lit = TOWN.t - M.wt < HMAPC().walls && b;
    if (lv > 0) { const a = P(hMid() - half, HWALL.n), z = P(hMid() + half, HWALL.s), lw = k >= 2 ? 2 : 1; c.fillStyle = lit ? '#ffd35a' : lv > 1 ? '#c3c7d8' : '#c09a66'; c.fillRect(a[0], a[1], z[0] - a[0], lw); c.fillRect(a[0], z[1] - lw, z[0] - a[0], lw); c.fillRect(a[0], a[1], lw, z[1] - a[1]); c.fillRect(z[0] - lw, a[1], lw, z[1] - a[1]); mk('wall', [round((a[0] + z[0]) / 2), a[1]], 'the walls', [['THE WALLS', '#c3c7d8'], [HGATE[lv].n.toLowerCase(), '#e9dcc0']]); }
    for (const sd of [-1, 1]) { const g = hGateOf(sd), p = P(hGateX(sd), 184), wd = hSideW(sd); c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 3, 5, 7); c.fillStyle = g.lv ? (g.lv > 1 ? '#c3c7d8' : '#d9a066') : lv ? '#ff9a8a' : '#6a6485'; c.fillRect(p[0] - 1, p[1] - 2, 3, 5); mk('gate', p, wd + ' gate', [[(g.lv ? 'THE ' + wd + ' GATE' : 'THE ' + wd + ' GATEWAY').toUpperCase(), '#ffd35a'], [g.lv ? HGATE[g.lv].n.toLowerCase() : lv ? 'open: no gate across the road here' : 'the road at the lamp: a gate goes here', '#e9dcc0']]); }
  }
  { const p = P(hMid(), 184); c.fillStyle = INK; c.fillRect(p[0] - 3, p[1] - 3, 7, 7); c.fillStyle = S.fire ? (S.low ? '#b85a1e' : '#ff8a3d') : '#8b8fa3'; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); if (S.fire) { c.fillStyle = '#ffd35a'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); } mk('fire', p, 'the fire', [['YOUR FIRE', '#ff8a3d'], [S.fire ? 'the heart of the town' : 'cold', '#e9dcc0']]); }
  const E = S.endg, RF = E && E.rift; if (RF) { const p = P(RF.x, RF.y); hRiftIcon(c, p[0], p[1], b); mk('rift', p, 'a shadow rift', hRiftTip(RF)); }
  hCairnMap(c, P, inV, mk);   // (9.3: where rifts were sealed: 84-rifts.js)
  // who is about: a raid on its road, your squads, yourself
  const Rd = S.raid; if (Rd && (Rd.seen || Rd.st === 'on')) for (const g of Rd.groups) if (g.st === 'march') { const p = P(g.x, g.y); c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = b ? '#ff6b6b' : '#8f2f36'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); mk('raid', p, 'a raid', [['A RAID', '#ff6b6b'], ['on the road to your gate', '#e9dcc0']]); }
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n) { const p = P(q.cx, q.cy); hMapDot(c, p, HSQ[i].col, 2); } }
  // what wants you now (78-twists.js), what folk say, and the task at hand
  { const q = hTroubleAt(); if (q) { const p = P(q.at[0], q.at[1]); if (inV(p, 2)) hMapPin(c, p[0], p[1], '#ffb02e', '!'); mk('trouble', p, q.t, [[q.t, '#ffb02e']], -10); } }
  for (const r of hRumours(HMAPC().rumours)) { const p = P(r.x, r.y); if (inV(p, 2)) hMapPin(c, p[0], p[1], '#c58cf2', '?'); mk('rumour', p, r.n, hRumourTip(r), -10); }
  const g = hQuestOn() ? hGoal() : null, at = g ? hGoalAt(g) : null; if (at) { const p = P(at[0], at[1]); if (inV(p, 2)) hMapFlag(c, p[0], p[1], b); mk('goal', p, g.t, [[g.t, '#ffd35a'], ...wrapText(hSentence(g.s || ''), 200).slice(0, 3).map(l => [l, '#e9dcc0'])], -8); }   // (the task's flag: with QUEST POPUPS on, 63-calm.js)
  if (u) { const p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 3, p[1] - 1, 7, 3); c.fillRect(p[0] - 1, p[1] - 3, 3, 7); c.fillStyle = '#fff'; c.fillRect(p[0] - 2, p[1], 5, 1); c.fillRect(p[0], p[1] - 2, 1, 5); mk('you', p, 'you', [['YOU', '#fff'], [hRegAt(u.x, u.y).name, '#e9dcc0']]); }
  // what is off the view and matters: an arrow at its edge (what wants you now, the task at hand, a rift, what folk say)
  // (never under the map's own buttons or a phone's CLOSE: it slides along to the nearest clear spot)
  { const off = (M.keep || []).concat(touchRects()), in6 = (p, r) => p[0] > r[0] - 6 && p[0] < r[0] + r[2] + 6 && p[1] > r[1] - 6 && p[1] < r[1] + r[3] + 6;
    const clear = p => { const r = off.find(r => in6(p, r)); if (!r) return p; const L = [[r[0] - 7, p[1]], [r[0] + r[2] + 7, p[1]], [p[0], r[1] - 7], [p[0], r[1] + r[3] + 7]].filter(q => inV(q, -6) && !off.some(o => in6(q, o))), d = q => hypot(q[0] - p[0], q[1] - p[1]); return L.length ? L.reduce((a, q) => d(q) < d(a) ? q : a).map(round) : p; };
    const edge = (q, col, ch) => { const p = clear([clamp(q.x, vx + 7, vx + w - 8), clamp(q.hy, vy + 7, vy + h - 8)]); c.fillStyle = INK; c.fillRect(p[0] - 5, p[1] - 5, 11, 11); c.fillStyle = col; c.fillRect(p[0] - 4, p[1] - 4, 9, 9); drawText(c, ch, p[0] - (textW(ch) >> 1), p[1] - 3, INK); marks.push({ k: 'edge ' + q.k, x: p[0], y: p[1], hy: p[1], n: q.n, tip: q.tip }); };
    for (const q of marks.slice()) if (!inV([q.x, q.hy]) && (q.k === 'trouble' || q.k === 'goal' || q.k === 'rift' || q.k === 'rumour')) edge(q, q.k === 'trouble' ? '#ffb02e' : q.k === 'goal' ? '#ffd35a' : '#c58cf2', q.k === 'trouble' || q.k === 'goal' ? '!' : q.k === 'rift' ? '*' : '?'); }
  // the words: the goal's and what folk say over their pins, then each region's name where it lies across no mark
  { const B = marks.map(q => q.k === 'goal' || q.k === 'rumour' ? [q.x - 5, q.y - 16, 15, 17] : [q.x - 5, q.y - 6, 11, 11]).concat(M.keep || [], touchRects());   // (nor under a phone's CLOSE)
    const put = (s, cands, col, a) => { const tw = textW(s); for (const [x, y] of cands) { const lx = round(x - tw / 2); if (lx < vx || lx + tw > vx + w || y < vy || y + 8 > vy + h || !hBoxFree(B, lx - 1, y - 1, tw + 2, 10)) continue; B.push([lx - 1, y - 1, tw + 2, 10]); c.globalAlpha = a || 1; textO(c, s, lx, y, col); c.globalAlpha = 1; return true; } return false; };
    // (over its pin, else under it, else to its right, else to its left)
    // (6.3: whole, never cut. One that finds no room by its pin is left out: the side of the map has it, and the pin's tip)
    for (const q of marks) if (q.k === 'goal') { const s = q.n, hw = textW(s) / 2; put(s, [[q.x, q.y - 26], [q.x, q.y + 5], [q.x + 12 + hw, q.y - 14], [q.x - 8 - hw, q.y - 14]], '#ffd35a'); }
    for (const q of marks) if (q.k === 'rumour') { const s = q.n, hw = textW(s) / 2; put(s, [[q.x, q.y - 26], [q.x, q.y + 5], [q.x + 9 + hw, q.y - 14], [q.x - 8 - hw, q.y - 14]], '#e2c8ff'); }
    // (a region's name in the part of it the view shows, from its top down: those you know, and an open rift's in the dark)
    for (const R of C.regs) {
      const dark = !S.seen[R.id]; if (dark && !(RF && RF.reg === R.id)) continue; const a = P(R.x, R.y), z = P(R.x + HREG.w, R.y + HREG.h), tw = textW(R.name), x0 = max(a[0], vx), x1 = min(z[0], vx + w), y0 = max(a[1], vy) + 4, y1 = min(z[1], vy + h) - 12; if (x1 - x0 < tw + 8 || y1 < y0) continue;
      const mx = clamp((a[0] + z[0]) / 2, x0 + tw / 2 + 3, x1 - tw / 2 - 3), cands = []; for (let d = y0; d <= min(y1, y0 + (z[1] - a[1]) * .45); d += 5) { cands.push([mx, d]); cands.push([x0 + tw / 2 + 4, d]); cands.push([x1 - tw / 2 - 4, d]); }
      put(R.name, cands, dark ? '#e2c8ff' : R.home ? '#ffd35a' : '#e9dcc0', .85);
    }
  }
  c.restore();
  // a press: on a phone, the mark under the finger (or the map comes to where it touched); with a mouse, a drag
  hit(vx, vy, w, h, () => { if (mob) { const q = hMapNear(mouse.ux, mouse.uy, 14); M.pick = q; if (q) { sfx('ui'); return; } const Q = M.view; hMapLook(M.cx + (mouse.ux - Q[0] - Q[2] / 2) * 16 / k, M.cy + (mouse.uy - Q[1] - Q[3] / 2) * 16 / k); return; } M.drag = [mouse.ux, mouse.uy, M.cx, M.cy]; }, false, 'btn:map');
  if (!M.drag && inR(vx, vy, w, h)) { const q = hMapNear(mouse.ux, mouse.uy, 7); if (q && q.tip) TOWN.tip = q.tip; }
  if (mob && M.pick && M.pick.tip) {   // (a phone has no pointer to hover: what was touched is told at the foot of the map)
    const L = M.pick.tip, bw = min(w - 8, 230), bh = L.length * 9 + 8, bx = vx + 4, by = vy + h - bh - 4; hBox(c, bx, by, bw, bh, L[0][1]);
    L.forEach((l, i) => drawText(c, touchFitLabel(l[0], bw - 12), bx + 6, by + 4 + i * 9, l[1] || HUI.paper));
  }
}
// the mark nearest a point of the screen, within r
function hMapNear(x, y, r) { let best = null, bd = r; for (const q of HMAP.marks) { const d = hypot(q.x - x, q.hy - y); if (d <= bd) { bd = d; best = q; } } return best; }
// the column beside the map: the task at hand, what folk say, what the marks are, and the scale
function hMapSide(c, x, y, w, h) {
  const u = HU.cmd; hBox(c, x, y, w, h, '#4a4460'); let ly = y + 6;
  const g = hQuestOn() ? hGoal() : null, at = g ? hGoalAt(g) : null;   // (the task at hand: with QUEST POPUPS on, 63-calm.js)
  if (g) {
    hHead(c, x + 6, ly, w - 12, 'THE TASK AT HAND'); ly += 12;
    // (6.3: the task and where it is, whole, on as many lines as they take)
    const T = wrapText(g.t, w - 16), Wl = wrapText(at ? cap1(hWayFrom(u.x, u.y, at[0], at[1])) + (hWayFrom(u.x, u.y, at[0], at[1]) === 'here' ? '' : ' of you') + ': the gold flag' : 'it is not out in the country', w - 16), bh = T.length * 10 + Wl.length * 9 + 2;
    const hv = !!at && inR(x + 3, ly - 2, w - 6, bh); if (hv) { c.fillStyle = 'rgba(255,236,200,.07)'; c.fillRect(x + 3, ly - 2, w - 6, bh); }
    T.forEach((l, j) => textS(c, l, x + 8, ly + j * 10, HUI.gold)); Wl.forEach((l, j) => drawText(c, l, x + 8, ly + T.length * 10 + j * 9, HUI.dim));
    if (at) { hit(x + 3, ly - 2, w - 6, bh, () => hMapLook(at[0], at[1]), false, 'btn:map goal'); if (hv) TOWN.tip = [[g.t, HUI.gold], ...wrapText(hSentence(g.s || ''), 200).slice(0, 3).map(l => [l, HUI.paper]), [mobileDevice ? 'touch: the map goes to it' : 'click: the map goes to it', HUI.mute]]; }
    ly += bh + 3;
  }
  const RU = hRumours(HMAPC().rumours), foot = y + h - 22 - (h >= 250 ? 84 + hCairnRow() : 0);
  if (RU.length) { hHead(c, x + 6, ly, w - 12, 'WHAT FOLK SAY', '#c58cf2'); ly += 12; }   // (nothing is written when nothing is said)
  RU.forEach((r, i) => {
    // (6.3: its name, what is said to be there and which way it lies, each whole)
    const N = wrapText(cap1(r.n), w - 30), Sy = wrapText(r.says[0][0] + (r.says.length > 1 ? ', and more' : ''), w - 30), Wy = wrapText(cap1(hWayFrom(u.x, u.y, r.x, r.y)), w - 30), bh = (N.length + Sy.length + Wy.length) * 9 + 2;
    if (ly + bh - 1 > foot) return; const hv = inR(x + 3, ly - 2, w - 6, bh); if (hv) { c.fillStyle = 'rgba(255,236,200,.07)'; c.fillRect(x + 3, ly - 2, w - 6, bh); }
    hMapPin(c, x + 11, ly + 17, '#c58cf2', '?'); let ty = ly; for (const [L, col] of [[N, '#e2c8ff'], [Sy, r.says[0][2]], [Wy, HUI.mute]]) for (const l of L) { drawText(c, l, x + 21, ty, col); ty += 9; }
    hit(x + 3, ly - 2, w - 6, bh, () => hMapLook(r.x, r.y), false, 'btn:rumour ' + i); if (hv) TOWN.tip = [...hRumourTip(r), [mobileDevice ? 'touch: the map goes to it' : 'click: the map goes to it', HUI.mute]];
    ly += bh + 2;
  });
  // what the marks are
  if (h >= 250) {   // (a mark's picture, then its words: the flag and the pin by their heads alone, to fit a row)
    let lx = y + h - 22 - 82 - hCairnRow() + (g ? 0 : 10) + (RU.length ? 0 : 10); hHead(c, x + 6, lx, w - 12, 'ON THE MAP', HUI.dim); lx += 15; const ix = x + 12, tx = x + 22, row = (s, col) => { drawText(c, fitText(s, w - 30), tx, lx - 3, col || HUI.text); lx += 10; }, r = (a, q, w2, h2, cl) => { c.fillStyle = cl; c.fillRect(ix + a, lx + q, w2, h2); };
    r(-3, -1, 7, 3, INK); r(-1, -3, 3, 7, INK); r(-2, 0, 5, 1, '#fff'); r(0, -2, 1, 5, '#fff'); row('you');
    if (g) { r(-2, -4, 3, 9, INK); r(0, -4, 7, 6, INK); r(-1, -3, 1, 7, '#e9dcc0'); r(0, -3, 6, 4, HUI.gold); row('the task at hand', HUI.gold); }
    if (RU.length) { r(-4, -4, 9, 9, INK); r(-3, -3, 7, 7, '#c58cf2'); drawText(c, '?', ix - 1, lx - 3, INK); row('what folk say is found there', '#e2c8ff'); }
    r(-2, -4, 5, 7, INK); r(-1, -3, 3, 5, '#ffb347'); row('a waystone, lit', '#ffb347');
    hMapGem(c, ix, lx, '#c58cf2'); row('an old place you have found');
    r(-2, -3, 5, 7, INK); r(-1, -2, 3, 5, '#d9a066'); row('a gate, on a road');
    hRiftIcon(c, ix, lx, 0); row('a shadow rift', '#c58cf2');
    if (hCairnRow()) { hCairnIcon(c, ix, lx); row('where a rift was sealed', '#c3b7d8'); }   // (9.3: once there is a cairn: 84-rifts.js)
  }
  hMapZoomBtns(c, x + 6, y + h - 18);
  { const Z = HMAPC().zoom, s = 'scale ' + (clamp(HMAP.z, 0, Z.length - 1) + 1) + ' of ' + Z.length; if (textW(s) < w - 82) drawText(c, s, x + w - 6 - textW(s), y + h - 15, HUI.mute); }
}

// ---------------- the walls on the corner map, and when they move out ----------------
// (each half second of the day: the walls' width now. The first look only remembers it; wider than it was, the walls
// have moved out with the town (the fire grown, a new tier: 47-freeform.js hClaim, 45-tiers.js), and the gates with them)
function hMapTick() {
  if (!HS || TOWN.t % HMAPC().look) return; const k = hWallLv() > 0 ? round(hTownHalf()) : 0, M = HMAP;
  if (M.wk > 0 && k > M.wk) { M.wt = TOWN.t; hSay('The walls are wider now: the gates stand further out on the roads. ' + (mobileDevice ? 'The corner map shows them.' : 'The map' + hKeyAfter('map') + ' shows them.'), '#ffd35a'); }
  M.wk = k;
}
// the ring and its gates, under the marks of the corner map (8-panels.js asks)
function hMapWallsMini(c, P, x, y, w, h) {
  if (!HS || !HS.fire) return; const lv = hWallLv(), ask = !lv && hGateAsk(); if (!lv && !ask) return; const half = hTownHalf(), on = TOWN.t - HMAP.wt < HMAPC().walls && (G.time >> 4) & 1;
  const a = P(hMid() - half, HWALL.n), z = P(hMid() + half, HWALL.s); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (lv) { c.fillStyle = on ? '#ffd35a' : lv > 1 ? 'rgba(195,199,216,.85)' : 'rgba(192,154,102,.9)'; c.fillRect(a[0], a[1], z[0] - a[0], 1); c.fillRect(a[0], z[1], z[0] - a[0] + 1, 1); c.fillRect(a[0], a[1], 1, z[1] - a[1]); c.fillRect(z[0], a[1], 1, z[1] - a[1]); }
  for (const sd of [-1, 1]) { const g = hGateOf(sd), p = P(hGateX(sd), 184); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); c.fillStyle = on ? '#fff1a8' : g.lv ? (g.lv > 1 ? '#e9e6f2' : '#d9a066') : ask || g.up ? ((G.time >> 4) & 1 || g.up ? '#ffd35a' : '#fff1a8') : '#ff6b6b'; c.fillRect(p[0], p[1] - 1, 1, 3); }   // (a gateway with no gate in it, red. 8.7: before the first gate, while one is wanted, both gateways glow gold)
  c.restore();
}
// (8.7) a gate is wanted now: one in hand to lay out, one going up, or the task at hand is a gate
const hGateAsk = () => !!HS && !!((TOWN.place && TOWN.place.k === 'gate') || hGateGoing() || (hGoal() || {}).build === 'gate');
// (and after everything else on it: the line under it while they blink)
function hMapWallsNote(c, x, y, w, h) {
  if (!HS || TOWN.t - HMAP.wt >= HMAPC().walls) return; const s = fitText('the walls are wider', w - 4);
  c.fillStyle = 'rgba(13,10,20,.82)'; c.fillRect(x, y + h - 10, w, 10); drawText(c, s, x + round((w - textW(s)) / 2), y + h - 9, '#ffd35a');
}

// ---------------- the gateways, while a gate is in hand ----------------
// (the goal says "click a glowing gateway": one off the screen has an arrow at the edge toward it, with its name. Drawn
// in the goal's arrow's place: 8-panels.js draws that one only when these are not drawn)
function hGateArrows(c, uw, uh) {
  const P = TOWN.place, u = HU.cmd; if (!P || P.k !== 'gate' || !u || UI.open || HWD.in || !HS.fire) return false;
  const k = (TOWN.z || 2) / VS.ui; let n = 0, last = 0;
  for (const sd of [-1, 1]) {
    if (hGateWhy(sd) === 'as strong as it gets') continue; const gx = hGateX(sd), sx = (gx - TOWN.vl) * k, sy = (184 - TOWN.vt) * k;
    if (sx > 10 && sx < uw - 10 && sy > 10 && sy < uh - 10) continue; const side = sx < uw / 2 ? -1 : 1;
    hEdgeArrow(c, uw, uh, sx, sy, '#ffd35a', (sd < 0 ? 'WEST' : 'EAST') + ' GATEWAY · ' + hFarWord(hypot(gx - u.x, 184 - u.y)), n && side === last ? 14 : 0); last = side; n++;
  }
  return n > 0;
}
// an arrow at the screen's edge toward a point off it, and its words (the goal's arrow draws the same: 69-first-hour.js)
function hEdgeArrow(c, uw, uh, sx, sy, col, lab, dy) {
  const cx = uw / 2, cy = uh / 2, a = atan2(sy - cy, sx - cx), m = 24, tx = clamp(sx, m, uw - m), ty = clamp(sy, m + 24, uh - m - 44) + dy, b = .5 + .5 * sin(performance.now() / 260);
  c.save(); c.translate(tx, ty); c.rotate(a); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(10 + 2 * b, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(8 + 2 * b, 0); c.lineTo(-4, -6); c.lineTo(-1, 0); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore();
  const w = textW(lab) + 8, lx = clamp(round(tx - w / 2), 2, uw - w - 2), ly = round(ty + (sy > cy ? -24 : 13)); c.fillStyle = 'rgba(13,10,20,.72)'; c.fillRect(lx, ly, w, 11); drawText(c, lab, lx + 4, ly + 2, col);
}
