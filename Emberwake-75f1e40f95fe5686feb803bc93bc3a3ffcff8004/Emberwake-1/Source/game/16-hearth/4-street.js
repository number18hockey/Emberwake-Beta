// ============================================================
//  THE HEARTH: pictures the town is made of, as they stand on the ground.
//    buildHearthground   the ground the old game's land keeps for the town (called by the land as it forms)
//    hLotDraw            one lot: what is built, and what is going up        hScaffold   the poles around it
//    hSmoke / hFlag / hFlame / hLive / hGlowOf   what moves and what shines on a picture
// ============================================================
function buildHearthground() {
  const c = SPAWN_X, gy = VIL_Y;
  // what is left of the old square: worn paving around the ring of stones
  for (let x = c - 8; x <= c + 8; x++) if (hh(x, 61, SEED) < .72) tiles[gy * WW + x] = BRICK;
  SPOTS.camp = { x: c, y: gy };
  mark('village', 'HEARTHHOLD', 'your fire on the old road', c, gy - 6, VIL_W);
}

// ---------------- pictures shared by both views ----------------
// one lot's picture, its middle at mx, standing on the line by: what is built, and what is going up
function hLotDraw(c, L, mx, by) {
  const cur = L.lv > 0 ? hearthSprite(L.k, L.lv, L.seed) : null, nx = L.up ? hearthSprite(L.k, L.lv + 1, L.seed) : null;
  if (cur && !hConSettleDraw(c, L, cur, mx, by)) c.drawImage(cur.cv, mx - cur.ax, by - cur.h);   // (just finished, it settles onto its footings: 59-construct.js)
  if (nx) {
    if (!cur) hConStageDraw(c, L, nx, mx, by);   // (a new one goes up stage by stage: pegged out, footings, frame, walls)
    else hScaffold(c, mx - nx.ax, by, nx.w, nx.h, L.b);
  }
  return cur || nx;
}
// poles, ledgers and a ladder around whatever is being raised
function hScaffold(c, x, by, w, h, b) {
  const Wd = HPAL.wood, top = by - min(h + 4, round(h * b) + 13), hg = by - top;
  c.fillStyle = Wd[1]; c.fillRect(x - 2, top, 1, hg); c.fillRect(x + w + 1, top, 1, hg); c.fillRect(x + (w >> 1), top + 3, 1, hg - 3);
  c.fillStyle = Wd[3]; c.fillRect(x - 1, top, 1, hg); c.fillRect(x + w, top, 1, hg);
  for (let y = by - 9; y > top; y -= 11) { c.fillStyle = Wd[4]; c.fillRect(x - 3, y, w + 6, 1); c.fillStyle = Wd[1]; c.fillRect(x - 3, y + 1, w + 6, 1); }
  c.fillStyle = Wd[2]; c.fillRect(x + 3, top + 4, 1, hg - 4); c.fillRect(x + 7, top + 4, 1, hg - 4); c.fillStyle = Wd[4]; for (let y = by - 3; y > top + 4; y -= 4) c.fillRect(x + 4, y, 3, 1);
}
// smoke from a chimney or the hearth: slow puffs that drift and thin
function hSmoke(c, x, y, big = 2) {
  for (let k = 0; k < 5; k++) {
    const t = (TOWN.t * .45 + k * 19 + x * .37) % 95, a = (1 - t / 95) * .34; if (a <= .02) continue;
    const sx = x + sin(t * .06 + k * 1.7 + x) * (2 + t * .05) + t * .1, sy = y - t * .42, r = big + (t > 30 ? 1 : 0) + (t > 60 ? 1 : 0);
    c.fillStyle = 'rgba(176,170,190,' + a.toFixed(2) + ')'; c.fillRect(round(sx - r / 2), round(sy - r / 2), r, r);
  }
}
// a banner on its pole, in the town's colours (or its own: [dark, light, device])
const HFLAG_TOWN = ['#a93a2a', '#d9532f', '#ffd35a'];
function hFlag(c, x, y, col) {
  const [dk, lt, dv] = col || HFLAG_TOWN;
  for (let k = 0; k < 7; k++) { const dy = round(sin(TOWN.t * .12 - k * .8 + x) * (k * .22)); c.fillStyle = k % 3 === 2 ? dk : lt; c.fillRect(x + 1 + k, y + dy + (k > 4 ? 1 : 0), 1, k > 4 ? 2 : 4); }
  c.fillStyle = dv; c.fillRect(x + 2, y + 1 + round(sin(TOWN.t * .12 - 1.6 + x) * .4), 2, 1);
}
// an open flame: flickering columns, hot at the heart (k: how well it is fed)
function hFlame(c, x, y, size, k) {
  const n = 3 + ((size * 1.2) | 0);
  for (let i = 0; i < n; i++) { const hg = round((2 + hh(i, x | 0, TOWN.t >> 2) * (2 + size * 1.5) - abs(i - (n - 1) / 2) * 1.2) * k); if (hg <= 0) continue; c.fillStyle = i % 2 ? '#ffd35a' : '#ff7a2a'; c.fillRect(round(x - n / 2 + i), y - hg, 1, hg); }
  c.fillStyle = '#fff1a8'; c.fillRect(round(x - 1), y - round(2 * k) - 1, 2, round(2 * k) + 1);
}
// what moves on a picture and is lit like it: chimney smoke (when the fire is fed) and banners
function hLive(c, s, x, y) {
  if (HS.fire && !HS.low) for (const q of s.smoke) hSmoke(c, x + q[0], y + q[1]);
  for (const q of s.flag) hFlag(c, x + q[0], y + q[1], q[2]);
  for (const q of s.sail) hSails(c, x + q[0], y + q[1], q[2], hSailTurn(x));
}
// how far round a windmill's sails have come: they turn by day and stand still in the dark, or while there is fighting
const HSAIL = { t: -1, a: 0 };
function hSailTurn(x) { if (HSAIL.t !== TOWN.t) { HSAIL.t = TOWN.t; HSAIL.a = (HSAIL.a + (G.dn > .3 && !hRaidOn() ? .021 : 0)) % TAU; } return HSAIL.a + x * .37; }
// a windmill's sails about its hub (r: their reach): four stocks, each with a latticed sail of cloth along it.
// k: how many pixels of the canvas one of the picture's is (a thumbnail draws them small)
function hSails(c, x, y, r, a, k = 1) {
  const W = HPAL.wood, Cl = HPAL.cloth, P = (px, py, col) => { c.fillStyle = col; c.fillRect(round(x + px * k), round(y + py * k), max(1, round(k)), max(1, round(k))); };
  for (let i = 0; i < 4; i++) {
    const t = a + i * PI / 2, ca = cos(t), sa = sin(t);
    for (let d = round(r * .28); d <= r; d++) for (let s = 1; s <= 4; s++) P(ca * d - sa * s, sa * d + ca * s, s === 4 || d % 4 === 0 ? W[2] : (d + i) % 2 ? Cl[4] : Cl[5]);
    for (let d = 1; d <= r + 1; d++) P(ca * d, sa * d, d > r ? W[4] : W[1]);
  }
  P(-1, -1, HPAL.iron[2]); P(0, -1, HPAL.iron[3]); P(-1, 0, HPAL.iron[3]); P(0, 0, HPAL.iron[4]);
}
// what shines on a picture: its windows after dark (nk: 0 by day to 1 at night), coals, lanterns and flames
function hGlowOf(c, s, x, y, nk) {
  if (nk > .02) { c.fillStyle = '#ffb04a'; for (const q of s.win) { c.globalAlpha = nk * (.5 + .1 * sin(TOWN.t * .05 + (x + q[0]) * 3)); c.fillRect(x + q[0], y + q[1], q[2], q[3]); } }
  for (const q of s.glow) { if (q[3] === 'fire') continue; const coal = q[3] === 'coal'; c.globalAlpha = (coal ? .5 : .3 + .6 * nk) * (.85 + .15 * sin(TOWN.t * .11 + q[0])); c.fillStyle = coal ? '#ff7a2a' : '#ffd98a'; c.fillRect(x + q[0] - 1, y + q[1] - 1, coal ? 4 : 3, coal ? 2 : 3); }
  c.globalAlpha = 1; for (const q of s.fire) hFlame(c, x + q[0], y + q[1], q[2], 1);
}
// the pile by the fire: bare, then logs, then stone and sacks as the store fills
function hPileLv() { const S = HS.stock, n = S.wood + S.stone + S.food + S.iron + S.ember; return n < 1 ? 0 : n < 30 ? 1 : n < 90 ? 2 : 3; }
// the hearth as it stands now, and how high it burns
const hHearthSpr = () => hearthSprite('hearth', HS.fire, 0), hFlameK = () => HS.low ? .35 : .7 + .3 * HS.fuel;
const hNightK = () => clamp(1.3 - G.dn * 1.5, 0, 1);
