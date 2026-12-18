// ============================================================
//  16-hearth/74-sight.js: fights you can see (brief 3.8)
//  The tree tops fade about the warden, about anyone in a fight and about whoever is under the pointer. Whoever is
//  under the leaves (or behind a wall) is outlined through them by side: the warden warm, yours cool, foes red; and every
//  foe has a red ring underfoot (no raider wears the warden's teal). After dark the warden carries a warm light, and
//  every raider a torch. Damage numbers spread about the one struck, the same number on the same one is merged and
//  counted ('12 ×3'), only so many show at once, and the warden's own wounds stand to its own side. A fight of yours out
//  of view pulses on the corner map and has an arrow at the edge of the screen; a blow on the warden from a foe near or
//  past the edge of the screen flashes a marker there, pointing at who struck. Every number: BALANCE_CONFIG.view.
// ============================================================
const HSIGHT = { focus: [], tall: [], lots: [], fights: [], edge: [], rings: new Map(), alpha: new Map() };   // (lots: 8.8, hCanopyLot)
const HSIL_OFF = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function hSightBegin() { HSIGHT.fights.length = 0; HSIGHT.edge.length = 0; HSIGHT.alpha.clear(); hSightGlyphs(); }
// three small glyphs for the font: the times sign of a merged number, and the full and the empty mark of a foe's threat
function hSightGlyphs() {
  if (Font.g['×']) return; const b = Font.base, ex = b.width, [c, x] = mk(ex + 18, b.height); x.drawImage(b, 0, 0); x.fillStyle = '#fff';
  const put = (ch, ox, rows) => { rows.forEach((r, y) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') x.fillRect(ex + ox + k, y, 1, 1); }); Font.g[ch] = { sx: ex + ox, w: rows[0].length }; };
  put('×', 0, ['...', '...', '#.#', '.#.', '#.#', '...', '...']);
  put('●', 4, ['.....', '.###.', '#####', '#####', '#####', '.###.', '.....']);
  put('○', 10, ['.....', '.###.', '#...#', '#...#', '#...#', '.###.', '.....']);
  Font.base = c; Font.tint.clear(); TC.clear();
}

// ---------------- the canopy ----------------
// who the leaves are cut away about: the warden, whoever is in a fight (struck or striking lately, or winding up a blow),
// and whoever is under the pointer. Gathered once a frame, before anything is drawn (14-view.js)
function hSightFocus() {
  const F = HSIGHT.focus, u = HU.cmd, C = BALANCE_CONFIG.view.canopy, t = HU.t; F.length = 0; HSIGHT.tall.length = 0;
  if (u && !u.hid && !u.dead) F.push(u.x, u.y - 8);
  for (const q of HU.list) if (q.onScreen && q !== u && !q.dead && !q.hid && (q.st === 'wind' || t - (q.hurtT === undefined ? -1e9 : q.hurtT) < C.fight || t - (q.hitT === undefined ? -1e9 : q.hitT) < C.fight)) F.push(q.x, q.y - 8);
  const h = TOWN.hoverUnit; if (h && !h.dead) F.push(h.x, h.y - 8);
  // (8.8) and every building in sight, whose picture the leaves in front of it are cut away from: [left, right, foot]
  // each, pad pixels wider each way (view.lots). Leaves never hide a building, chosen, under the pointer or not
  const Lt = HSIGHT.lots, P = BALANCE_CONFIG.view.lots.pad, vl = TOWN.vl, vt = TOWN.vt; Lt.length = 0;
  if (HS && HS.lots && TOWN.vw) for (const k in HS.lots) { const r = hLotRect(k), b = r[1] + r[3] - 3; if (r[0] + r[2] < vl - 80 || r[0] > vl + TOWN.vw + 80 || b < vt - 12 || r[1] > vt + TOWN.vh + 80) continue; Lt.push(r[0] - P, r[0] + r[2] + P, b); }
}
// (8.8) a tall thing (its picture x0..x1 across, y0 at its top, y1 at its foot) stands in front of a building in sight and
// over its picture: its foot lower on the ground than the building's, its top above that foot, and the two side by side
const hCanopyLot = (x0, x1, y0, y1) => { const L = HSIGHT.lots; for (let i = 0; i < L.length; i += 3) if (y1 > L[i + 2] - 1 && y0 < L[i + 2] && x1 > L[i] && x0 < L[i + 1]) return true; return false; };
// how much of a tall thing of the country is drawn: canopy.alpha while it stands over any of those (within canopy.r of
// its picture, and not behind them), or in front of a building (8.8), eased there and back over canopy.ease ticks. Kept
// by where it stands (some lists make a new entry each frame): only while it is faded, and one not drawn for a while
// starts where it should be
function hCanopyA(t, s) {
  const C = BALANCE_CONFIG.view.canopy, F = HSIGHT.focus, x0 = t[1] - s.ax, x1 = x0 + s.cv.width, y0 = t[0] - s.h, y1 = t[0], r2 = C.r * C.r;
  let near = false;
  for (let i = 0; i < F.length; i += 2) { const fx = F[i], fy = F[i + 1]; if (fy > y1 + 6) continue; const dx = fx < x0 ? x0 - fx : fx > x1 ? fx - x1 : 0, dy = fy < y0 ? y0 - fy : 0; if (dx * dx + dy * dy < r2) { near = true; break; } }
  if (!near && HSIGHT.lots.length) near = hCanopyLot(x0, x1, y0, y1);   // (8.8: or in front of a building)
  const goal = near ? C.alpha : 1, M = HSIGHT.alpha, key = (round(t[1]) + 32768) * 65536 + round(t[0]) + 32768, m = M.get(key);
  if (!m && goal === 1) return 1;
  let a = m ? goal : 1;   // (a tree first seen over someone fades from whole)
  if (m && HU.t - m[1] < 90) a = m[0]; const st = max(.25, 1 - C.alpha) / C.ease * max(0, m ? HU.t - m[1] : 1);
  a = a < goal ? min(goal, a + st) : max(goal, a - st);
  if (a >= 1) { M.delete(key); return 1; }
  if (m) { m[0] = a; m[1] = HU.t; } else { if (M.size > 600) for (const [k, v] of M) if (HU.t - v[1] > 90) M.delete(k); M.set(key, [a, HU.t]); }
  return a;
}
// a tall thing as it is drawn: faded where it should be, and noted, so that whoever it stands in front of is outlined
function hSightTall(c, t, s) {
  const a = hCanopyA(t, s), X = t[1] - s.ax, Y = t[0] - s.h;
  if (a < .995) { c.globalAlpha = a; c.drawImage(s.cv, X, Y); c.globalAlpha = 1; } else c.drawImage(s.cv, X, Y);
  HSIGHT.tall.push([X, Y, s.cv.width, s.h, t[0], a]);
}

// ---------------- by side ----------------
// a foe of yours: of another side, not at peace with you, and not the small beasts of the field
const hFoeSide = q => q.team !== 0 && !q.prey && !HU.truce[q.team] && !(q.safeT > HU.t);
// the colour a figure is outlined in: the warden warm, yours cool, foes red (none for the rest)
function hSightSide(q) { const V = BALANCE_CONFIG.view.side; return q === HU.cmd ? V.me : q.team === 0 ? V.ours : hFoeSide(q) ? V.foe : null; }
// a figure's picture as one flat colour (made once for each picture and colour)
function hSilOf(s, col) {
  const m = s.sil || (s.sil = {}); let cv = m[col];
  if (!cv) { const [c, x] = mk(s.cv.width, s.cv.height); x.drawImage(s.cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); cv = m[col] = c; }
  return cv;
}
// a figure's outline in its side's colour: the flat picture a pixel out each way (the body is drawn over it after)
function hUnitSil(c, u, x, y, col, a) {
  const L = u.look; if (!L) return; const fr = hFrameOf(u), s = hFigure(L, fr[0], fr[1], false), sv = hSilOf(s, col), up = u.fly ? 18 + sin((HU.t + u.id * 9) * .05) * 2 : 0, cr = u.crouch && !u.dead ? hCrouchK(u) : 0;
  c.globalAlpha = a; c.save(); c.translate(round(x), round(y - up));
  if (u.fly) c.rotate(u.ang); else if (u.face < 0 || cr) c.scale((u.face < 0 ? -1 : 1) * (1 + cr * .12), 1 - cr * .26);
  for (const o of HSIL_OFF) c.drawImage(sv, -s.ox + o[0], -s.oy + o[1]);
  c.restore(); c.globalAlpha = 1;
}
// how much of a body (12 wide, its feet at x, y) the tall things drawn in front of it still hide: the most opaque of them
// (0: none in front of it)
function hSightCover(x, y) { let a = 0; for (const T of HSIGHT.tall) if (T[5] > a && T[4] > y + 1 && x + 6 > T[0] && x - 6 < T[0] + T[2] && y > T[1]) a = T[5]; return a; }
// whoever stands behind a tree or a wall is still seen through it, faintly (14-view.js). Under leaves that have faded about
// them (the warden, a fight, the pointer), whole over them: several faded tops one over another would hide them still.
// Under leaves that have not faded, outlined by side, the body faint within
function hSightThrough(c, list, al) {
  const u = HU.cmd;
  for (const e of list) {
    if (e[1] !== 1) continue; const q = e[2]; if (q.dead) continue; const x = lerp(q.px, q.x, al), y = lerp(q.py, q.y, al), cov = hSightCover(x, y), gh = q === u || q.team === 0 ? .5 : .4;
    if (cov > .5) { const col = hSightSide(q); if (col) hUnitSil(c, q, x, y, col, .9); hUnitDraw(c, q, x, y, gh); }
    else hUnitDraw(c, q, x, y, cov > 0 ? 1 : gh);
  }
}
// a red ring underfoot for every foe (fainter while it lies calm): drawn with the figure, under it (13-figures.js)
function hFoeRim(c, u, X, y) {
  if (u.dead || u.st === 'down' || u.fly || !hFoeSide(u)) return; const V = BALANCE_CONFIG.view.side, w = max(5, round(u.r * (u.look && u.look.man ? 1.5 : 2))), ry = max(2, round(w * .42));
  let cv = HSIGHT.rings.get(w);
  if (!cv) { const [k, x] = mk(w * 2 + 3, ry * 2 + 3); x.fillStyle = V.foe; for (let i = 0; i < 56; i++) { const a = i / 56 * TAU; x.fillRect(round(w + 1 + cos(a) * w), round(ry + 1 + sin(a) * ry), 1, 1); } cv = k; HSIGHT.rings.set(w, cv); }
  const a0 = c.globalAlpha; c.globalAlpha = a0 * V.rim * (u.calm ? .5 : 1); c.drawImage(cv, X - w - 1, round(y) - ry - 1); c.globalAlpha = a0;
}

// ---------------- the night ----------------
// how far a unit's own light reaches in the dark (0: none): the warden's, a torch, and after dark a raider's torch
function hSightLight(q, nk) {
  const V = BALANCE_CONFIG.view.night; if (q === HU.cmd) return V.me;
  q.nightTorch = !q.torch && q.raid && nk > V.dark && q.st !== 'down' ? 1 : 0; return q.torch || (q.nightTorch ? V.raider : 0);
}
// a warm glow about the warden, and the torches the raiders carry, over the dark (14-view.js, after the night)
function hSightNight(c, al, nk) {
  if (nk < .05) return; const V = BALANCE_CONFIG.view.night, u = HU.cmd, k = min(1, nk * 1.6);
  c.save(); c.globalCompositeOperation = 'lighter';
  if (u && !u.hid && !u.dead) hWarmGlow(c, lerp(u.px, u.x, al), lerp(u.py, u.y, al) - 8, V.me, .15 * k);
  for (const q of HU.list) if (q.nightTorch && q.onScreen && !q.dead) hWarmGlow(c, lerp(q.px, q.x, al) + (q.face < 0 ? -5 : 5), lerp(q.py, q.y, al) - 16, V.raider, .16 * k);
  c.restore();
  for (const q of HU.list) {
    if (!q.nightTorch || !q.onScreen || q.dead || q.st === 'down') continue; const x = round(lerp(q.px, q.x, al)) + (q.face < 0 ? -5 : 5), y = round(lerp(q.py, q.y, al)) - 17, f = ((HU.t + q.id * 5) >> 2) & 1;
    c.fillStyle = '#5a3a22'; c.fillRect(x, y + 2, 1, 5); c.fillStyle = '#ff8a3d'; c.fillRect(x - 1, y - 1 - f, 3, 3); c.fillStyle = '#ffd35a'; c.fillRect(x, y - f, 1, 2);
  }
}
function hWarmGlow(c, x, y, r, a) { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(255,170,80,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

// ---------------- damage numbers ----------------
// a number for a wound: about the one struck, in the next place of the ring about it; the same number on the same one,
// while it still rises, is that number counted ('12 ×3'); never more than pops.most of them at once (the oldest goes);
// the warden's own wounds to its own side, in their own colour
function hDmgPop(v, n, col, o) {
  const P = BALANCE_CONFIG.view.pops, L = TOWN.pops, me = v === HU.cmd, txt = hNumTidy(String(n)) + (o && o.rear ? '!' : ''); hSightGlyphs();
  const m = L.find(p => p.on === v && p.amt === txt && p.col === col && p.t < P.merge);
  if (m) { m.n = (m.n || 1) + 1; m.text = txt + ' ×' + m.n; m.t = min(m.t, 6); if (o && o.big) m.big = 1; return m; }
  const k = v.popK = ((v.popK | 0) + 1) % P.ring.length, sl = P.ring[k];
  const x = me ? v.x - P.side - (k & 1) * 5 : v.x + sl[0], y = v.y - 24 + (me ? (k % 3) * 6 - 6 : sl[1]);
  const D = L.filter(p => p.dmg); if (D.length >= P.most) L.splice(L.indexOf(D[0]), 1); if (L.length >= 28) L.shift();
  const q = Object.assign({ x, y, text: txt, col, t: 0, vx: me ? -.06 : sl[0] * .008, dmg: 1, on: v, amt: txt, mine: me ? 1 : 0 }, o); L.push(q); return q;
}

// ---------------- fights out of view ----------------
// every blow, from hHit (12-units.js): who struck last, a fight of yours noted where it is, and a blow on the warden
// from a foe near or past the edge of the screen marked at the edge
function hSightHit(a, v) {
  if (!a || a === v) return; a.hitT = HU.t; const E = BALANCE_CONFIG.view.edge; hKnowHit(a, v);   // (the foe you are locked with: 76-know.js)
  if ((a.team === 0 || v.team === 0) && a.team !== v.team && !a.prey && !v.prey) { const F = HSIGHT.fights, x = v.x, y = v.y; let f = F.find(f => abs(f[0] - x) < 90 && abs(f[1] - y) < 90); if (f) { f[0] = (f[0] + x) / 2; f[1] = (f[1] + y) / 2; f[2] = HU.t; } else { if (F.length >= 8) F.shift(); F.push([x, y, HU.t]); } }
  if (v !== HU.cmd || !TOWN.vw) return; const fx = (a.x - TOWN.vl) / TOWN.vw, fy = (a.y - 10 - TOWN.vt) / TOWN.vh, m = (1 - E.inner) / 2;
  if (fx > m && fx < 1 - m && fy > m && fy < 1 - m) return;
  const L = HSIGHT.edge, e = L.find(e => e.a === a); if (e) { e.t = HU.t; e.x = a.x; e.y = a.y; } else { if (L.length >= 4) L.shift(); L.push({ a, x: a.x, y: a.y, t: HU.t }); }
}
// is a point out of the view?
const hOutOfView = (x, y) => !TOWN.vw || x < TOWN.vl || x > TOWN.vl + TOWN.vw || y < TOWN.vt || y > TOWN.vt + TOWN.vh;
// at the edge of the screen (8-panels.js): a blow from out of view (big, blinking, at who struck, edge.t ticks), and an
// arrow toward each fight of yours out of view while it goes on
function hSightHud(c, uw, uh) {
  const E = BALANCE_CONFIG.view.edge, u = HU.cmd; if (!u || !TOWN.vw || hMsgDown()) return; const cx = TOWN.vl + TOWN.vw / 2, cy = TOWN.vt + TOWN.vh / 2;
  let n = 0; for (let i = HSIGHT.edge.length - 1; i >= 0; i--) if (HU.t - HSIGHT.edge[i].t >= E.t) HSIGHT.edge.splice(i, 1);
  for (const f of HSIGHT.fights) if (HU.t - f[2] < E.fight && hOutOfView(f[0], f[1])) { hEdgeMark(c, uw, uh, atan2(f[1] - cy, f[0] - cx), '#ff6b6b', .85, 0); n++; }
  for (const e of HSIGHT.edge) { const x = hAlive(e.a) ? e.a.x : e.x, y = hAlive(e.a) ? e.a.y : e.y; hEdgeMark(c, uw, uh, atan2(y - 10 - cy, x - cx), '#ff4a3d', 1 - (HU.t - e.t) / E.t, 1); n++; }
  return n;
}
function hEdgeMark(c, uw, uh, a, col, k, big) {
  const rx = uw / 2 - 14, ry = uh / 2 - 22, d = 1 / max(abs(cos(a)) / rx, abs(sin(a)) / ry), x = round(uw / 2 + cos(a) * d), y = round(uh / 2 + sin(a) * d), b = (G.time >> 3) & 1, s = big ? 1.3 : 1;
  c.save(); c.globalAlpha = clamp(k * 1.5, 0, 1); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = '#120d1f'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, -8); c.lineTo(-2, 0); c.lineTo(-5, 8); c.closePath(); c.fill();
  c.fillStyle = big && b ? '#ffd0c4' : col; c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, -5); c.lineTo(-1, 0); c.lineTo(-3, 5); c.closePath(); c.fill(); c.restore();
}
// on the corner map (8-panels.js): a red pulse at each fight of yours out of view, and the raiders who are about
function hSightMini(c, P, inb, dot) {
  const E = BALANCE_CONFIG.view.edge, ph = (G.time % 40) / 40, R = HS.raid;
  if (R && R.st === 'on' && (G.time >> 3) & 1) for (const q of HU.list) if (q.raid === R && hAlive(q)) dot(P(q.x, q.y), '#ff6b6b', 2);
  let n = 0;
  for (const f of HSIGHT.fights) {
    if (HU.t - f[2] > E.fight || !hOutOfView(f[0], f[1])) continue; const p = P(f[0], f[1]); if (!inb(p)) continue; const r = 2 + round(ph * 4); n++;
    c.globalAlpha = 1 - ph * .8; c.fillStyle = '#ff4a3d'; c.fillRect(p[0] - r, p[1] - r, r * 2 + 1, 1); c.fillRect(p[0] - r, p[1] + r, r * 2 + 1, 1); c.fillRect(p[0] - r, p[1] - r, 1, r * 2 + 1); c.fillRect(p[0] + r, p[1] - r, 1, r * 2 + 1);
    c.globalAlpha = 1; c.fillRect(p[0] - 1, p[1] - 1, 3, 3);
  }
  return n;
}
