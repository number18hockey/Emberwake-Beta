// ============================================================
//  THE HEARTH, FROM THE STREET
//  The town as you walk it: the same lots, the same people, the same fire as on the plan (3-overhead.js), drawn
//  behind you along the old road. Here too is what lies past the last lamp: the things the dark left by the
//  roadside, which you go out and pick over for the first wood and iron a town needs.
//    buildHearthground   the ground the town stands on (called by the land as it forms)
//    hearthBack / hearthLights / hearthGlow   the town's pictures, its light, and what burns (called by the renderer)
//    hearthInteract      what F does in town and at a scavenge site
//    hSite...            the scavenge sites: where they are, what is left in them, and taking a handful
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
  if (cur) c.drawImage(cur.cv, mx - cur.ax, by - cur.h);
  if (nx) {
    if (!cur) { const hg = clamp(round(nx.h * (.1 + .9 * L.b)), 2, nx.h); c.drawImage(nx.cv, 0, nx.h - hg, nx.w, hg, mx - nx.ax, by - hg, nx.w, hg); }
    hScaffold(c, mx - nx.ax, by, nx.w, nx.h, L.b);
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
// a banner on its pole, in the town's colours
function hFlag(c, x, y) {
  for (let k = 0; k < 7; k++) { const dy = round(sin(TOWN.t * .12 - k * .8 + x) * (k * .22)); c.fillStyle = k % 3 === 2 ? '#a93a2a' : '#d9532f'; c.fillRect(x + 1 + k, y + dy + (k > 4 ? 1 : 0), 1, k > 4 ? 2 : 4); }
  c.fillStyle = '#ffd35a'; c.fillRect(x + 2, y + 1 + round(sin(TOWN.t * .12 - 1.6 + x) * .4), 2, 1);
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
  for (const q of s.flag) hFlag(c, x + q[0], y + q[1]);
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

// ---------------- the town behind the walkers ----------------
function hearthBack(w, cx, cy) {
  const S = HS; if (!S || DIM) return; const by = hGround(), x0 = cx - 90, x1 = cx + VS.vw + 90, mid = hMid();
  if (mid + 640 > x0 && mid - 640 < x1) {
    // the far side of the street: old walls, and what you have raised
    for (const i of HLOTS) {
      const mx = hLotPx(i); if (mx < x0 || mx > x1) continue; const key = i + 'n', L = S.lots[key];
      if (L) { const s = hLotDraw(w, L, mx, by); if (s && L.lv > 0) hLive(w, s, mx - s.ax, by - s.h); }
      else if (S.ruins[key]) { const s = hearthSprite('ruin', 0, S.ruins[key] % 7); w.drawImage(s.cv, mx - s.ax, by - s.h); }
    }
    // the hearth, the pile beside it, and the lamps at the edge of the light
    { const s = hHearthSpr(); w.drawImage(s.cv, mid - s.ax, by - s.h); if (S.fire && !S.low) hSmoke(w, mid, by - s.h - 3, 3); }
    if (S.fire) { const s = hearthSprite('pile', hPileLv(), 0); w.drawImage(s.cv, mid - 30 - s.ax, by - s.h); }
    if (S.fire) for (const sg of [-1, 1]) { const s = hearthSprite('lamp', S.low ? 0 : 1, 0), lx = round(mid + sg * hTownHalf()); w.drawImage(s.cv, lx - s.ax, by - s.h); hGateDraw(w, sg, by, false); }
    // the near side: fields and yards
    for (const i of HLOTS) { const L = S.lots[i + 's']; if (!L) continue; const mx = hLotPx(i); if (mx < x0 || mx > x1) continue; hLotDraw(w, L, mx, by + 1); }
  }
  hSitesIn(x0, x1, s => { const sp = hearthSprite('site', HSITE[s.kind].lv, s.tx % 4), X = s.tx * T + 4, Y = s.gy * T; if (hSiteLeft(s) <= 0) w.globalAlpha = .4; w.drawImage(sp.cv, X - sp.ax, Y - sp.h); w.globalAlpha = 1; });
  hCampsBack(w, x0, x1);
}
function hearthLights(cx, cy) {
  const S = HS; if (!S || DIM) return; const by = hGround(), mid = hMid(), x0 = cx - 170, x1 = cx + VS.vw + 170; hCampsLight(x0, x1);
  for (const k of S.kin) if (k.f && !k.f.dead) addLight(k.f.x + 3, k.f.y + 8, .8, .46, .16);
  if (S.raid) for (const f of G.fighters) if (f.raider && !f.dead && (f.torch || f.lamp) && f.x > x0 && f.x < x1) addLight(f.x + 3, f.y + 4, .8, .46, .18);
  if (!S.fire || mid + 700 < x0 || mid - 700 > x1) return;
  for (const key in S.lots) if (S.lots[key].fire) { const mx = hLotPx(hKeyI(key)); if (mx > x0 && mx < x1) addLight(mx, by - 22, 1, .5, .18); }
  const k = (S.low ? .42 : .85 + .1 * S.fire) * (.94 + .06 * sin(G.time * .19)); addLight(mid, by - 10, k, .62 * k, .3 * k);
  if (S.low) return;
  if (S.fire >= 3) { addLight(mid - 26, by - 14, .75, .46, .2); addLight(mid + 26, by - 14, .75, .46, .2); }
  for (const sg of [-1, 1]) { const lx = mid + sg * hTownHalf(); if (lx > x0 && lx < x1) addLight(lx, by - 32, .9, .62, .3); }
  const nk = hNightK(); if (nk < .05) return;
  for (const key in S.lots) {
    const L = S.lots[key]; if (L.lv < 1) continue; const mx = hLotPx(hKeyI(key)); if (mx < x0 || mx > x1) continue; const s = hearthSprite(L.k, L.lv, L.seed);
    if (s.win.length) addLight(mx - s.ax + s.door, by - 12, .62 * nk, .42 * nk, .2 * nk);
    for (const g of s.glow) addLight(mx - s.ax + g[0], by - s.h + g[1], .8, .5, .22);
  }
}
function hearthGlow(f, cx, cy) {
  const S = HS; if (!S || DIM) return; const by = hGround(), mid = hMid(), nk = S.fire && !S.low ? hNightK() : 0, x0 = cx - 90, x1 = cx + VS.vw + 90;
  // a glint on anything not yet picked over, so it can be found in the dark
  hCampsGlow(f, x0, x1);
  hSitesIn(x0, x1, s => { if (hSiteLeft(s) <= 0) return; const u = (TOWN.t + s.tx * 13) % 64; if (u > 5) return; const r = floor(TOWN.t / 64) + s.tx; f.globalAlpha = .8; f.fillStyle = '#fff6d8'; f.fillRect(s.tx * T + 4 + round((hh(r, 3, 7) - .5) * 22), s.gy * T - 4 - round(hh(r, 5, 9) * 12), u < 3 ? 2 : 1, u < 3 ? 2 : 1); f.globalAlpha = 1; });
  if (mid + 640 < x0 || mid - 640 > x1) return;
  if (S.fire) {
    const s = hHearthSpr(), k = hFlameK(); for (const q of s.fire) hFlame(f, mid - s.ax + q[0], by - s.h + q[1], q[2], k);
    if (!S.low) for (const sg of [-1, 1]) { const s2 = hearthSprite('lamp', 1, 0), lx = round(mid + sg * hTownHalf()); hGlowOf(f, s2, lx - s2.ax, by - s2.h, 1); }
  }
  for (const key in S.lots) { const L = S.lots[key]; if (L.lv < 1) continue; const mx = hLotPx(hKeyI(key)); if (mx < x0 || mx > x1) continue; const s = hearthSprite(L.k, L.lv, L.seed); hGlowOf(f, s, mx - s.ax, by + (hKeyRow(key) === 's' ? 1 : 0) - s.h, nk); if (L.fire) hBurnDraw(f, s, mx - s.ax, by - s.h); }
  f.globalAlpha = 1;
}

// ---------------- F, in town and out on the road ----------------
function hearthRest() {
  G.respawn = { x: SPOTS.camp.x - 2, y: SPOTS.camp.y };
  if (canSleep()) sleepAt(SPOTS.camp.x - 2, SPOTS.camp.y); else { sfx('ui'); say('The fire will wake you here if you fall.'); }
  saveWorld(true);
}
// in the Hearth the street is the stage: the camera sits higher over open ground, so the road is low on the screen
// and the roofs and the sky fill it (underground it is where it always was)
function hearthCamLift() { const p = G.p; if (!WORLD.hearth || DIM || !p) return 0; const tx = clamp(floor((p.x + 3) / T), 2, WW - 3); return (p.y + p.h) / T - groundAt(tx) > 6 ? 0 : round(VS.vh * .14); }
function hearthInteract(L) {
  const S = HS; if (!S || DIM) return; const by = hGround(), mid = hMid(), px = G.p.x + 3;
  if (abs(px - mid) < 700) {
    L.push({ x: mid, y: by, r: 13, label: !S.fire ? 'strike a spark (6 wood)' : canSleep() ? 'sleep by the fire' : 'rest by the fire', act: () => { if (S.fire) hearthRest(); else hRaiseFire(); } });
    if (S.fire) L.push({ x: mid - 30, y: by, r: 11, label: 'stow your pack', act: () => hearthStow(false) });
    if (S.fire >= 2 && S.kin.length < hKinCap()) L.push({ x: mid + 30, y: by, r: 10, label: 'kindle an emberkin (6 ember)', act: hKindle });
    for (const key in S.lots) { const q = S.lots[key]; if (q.k !== 'store' || q.lv < 1) continue; const s = hearthSprite('store', q.lv, q.seed); L.push({ x: hLotPx(hKeyI(key)) - s.ax + s.door, y: by, r: 12, label: 'stow your pack', act: () => hearthStow(false) }); }
    for (const f of S.folk) if (!f.out && !f.in && abs(f.x - px) < 14) L.push({ x: f.x, y: by, r: 9, label: 'talk to ' + f.n, act: () => hFolkTalk(f) });
    for (const key in S.lots) if (S.lots[key].fire) L.push({ x: hLotPx(hKeyI(key)), y: by, r: 26, label: 'beat out the fire', act: () => hPutOut(key, 'You') });
  }
  // your soldiers: one lying where they fell can be carried out; one hurt and out of the press can be bound up
  for (const a of S.army) {
    if (a.dn) { if (abs(a.dn.x - px) < 60) L.push({ x: a.dn.x, y: a.dn.y, r: 16, pri: 100, label: 'carry ' + a.n + ' out of the fight', act: () => hCarry(a) }); }
    else if (hBindable(a) && abs(a.f.x + 3 - px) < 40 && !a.f.atk) L.push({ x: a.f.x + 3, y: a.f.y + a.f.h, r: 10, label: 'bind ' + a.n + "'s wounds", act: () => hBind(a) });
  }
  for (const r of S.rivals) if (r.open && !r.out) { const tx = hCampTx(r); if (chunkReadyAt(tx)) L.push({ x: tx * T + 4, y: groundAt(tx) * T, r: 18, label: 'put out their fire and light your own', act: () => hCampTake(r) }); }
  hSitesIn(px - 40, px + 40, s => { const left = hSiteLeft(s); L.push({ x: s.tx * T + 4, y: s.gy * T, r: 20, label: left > 0 ? 'scavenge the ' + HSITE[s.kind].n + ' (hold)' : 'picked clean', act: () => hScavStart(s) }); });
}

// ---------------- what the dark left along the road: scavenge sites ----------------
// n: its name. lv: its picture. of: the handfuls in it. loot: what a handful may be [item, least, most, how likely]
const HSITE = [
  { n: 'wrecked cart', lv: 0, of: 6, loot: [['stick', 2, 4, 1], ['plank', 1, 2, .7], ['log', 1, 1, .5], ['rope', 1, 1, .3], ['berries', 1, 2, .35]] },
  { n: 'fallen camp', lv: 1, of: 5, loot: [['stick', 2, 3, 1], ['log', 1, 2, .6], ['rock', 1, 2, .55], ['twine', 1, 2, .45], ['jerky', 1, 1, .4], ['flint', 1, 2, .4]] },
  { n: 'old arms stack', lv: 2, of: 4, loot: [['fittings', 1, 2, .8], ['rust_plate', 1, 1, .6], ['iron_ore', 1, 2, .5], ['chain', 1, 1, .4], ['stick', 1, 2, .5]] },
  { n: 'ore seam', lv: 3, of: 6, loot: [['rock', 2, 4, 1], ['flint', 1, 2, .6], ['coal', 1, 2, .5], ['copper_ore', 1, 2, .45], ['iron_ore', 1, 1, .3]] },
  { n: 'ruined cellar', lv: 4, of: 5, loot: [['cobble', 2, 3, .9], ['brick', 1, 2, .5], ['potato', 1, 3, .6], ['cinder', 1, 1, .35], ['ration', 1, 1, .2]] }
];
const HSC = new Map();
function hSiteClear() { HSC.clear(); }
// the site of one stretch of road (56 tiles), if it has one. 'a' and 'b' are the two just past the town's edge: a cart
// to the east, a camp to the west, so the first walk out always finds something.
function hSite(k) {
  let s = HSC.get(k); if (s !== undefined) return s; s = null;
  if (k === 'a' || k === 'b') s = { k, tx: SPAWN_X + (k === 'a' ? 68 : -67), kind: k === 'a' ? 0 : 1, rich: 1 };
  else if (hh(k, 5150, SEED) < .66) {
    const tx = k * 56 + 8 + floor(hh(k, 5151, SEED) * 40), far = abs(tx - SPAWN_X);
    if (far > VIL_W + 30 && tx > 40 && tx < WW - 40 && !inWindow(tx, 6) && !lakeAt(tx) && abs(surf(tx - 3) - surf(tx + 3)) <= 2) {
      const r = hh(k, 5152, SEED), kind = far < 260 ? (r < .45 ? 0 : r < .75 ? 1 : 3) : r < .2 ? 0 : r < .38 ? 1 : r < .6 ? 2 : r < .82 ? 3 : 4;
      s = { k, tx, kind, rich: 1 + min(1.5, far / 1200) };
    }
  }
  HSC.set(k, s); return s;
}
// every site whose ground has formed between two points along the road (pixels)
function hSitesIn(x0, x1, fn) {
  if (!HS || DIM) return;
  const one = k => { const s = hSite(k); if (!s) return; const X = s.tx * T + 4; if (X < x0 || X > x1 || !chunkReadyAt(s.tx)) return; s.gy = groundAt(s.tx); fn(s); };
  one('a'); one('b'); for (let k = floor(x0 / T / 56); k <= floor(x1 / T / 56); k++) one(k);
}
// handfuls left in a site (the road leaves more, two days after it was picked clean)
function hSiteLeft(s) {
  const st = HS.sites[s.k], D = HSITE[s.kind]; if (!st) return D.of;
  if (st[0] >= D.of && worldDays() - st[1] >= 2) { delete HS.sites[s.k]; return D.of; }
  return D.of - st[0];
}
function hScavStart(s) {
  if (hSiteLeft(s) <= 0) { say('Picked clean. The road leaves more, given a day or two.'); sfx('deny'); return; }
  TOWN.scav = { k: s.k, t: 0 };
}
// held F at a site: you kneel and go through it, a handful at a time. Moving, a blow, or letting go ends it.
function hScavTick() {
  const sc = TOWN.scav, p = G.p; if (!sc) return; const s = hSite(sc.k);
  if (!s || !p || p.dead || p.hurtT > 0 || !keys.KeyF || hSiteLeft(s) <= 0 || abs(p.x + 3 - (s.tx * T + 4)) > 26 || keys.KeyA || keys.KeyD || keys.ArrowLeft || keys.ArrowRight || UI.open || hearthOver()) { TOWN.scav = null; if (p) p.kneel = false; return; }
  p.kneel = true; p.vx = 0; p.face = s.tx * T + 4 >= p.x + 3 ? 1 : -1; sc.t++;
  if (sc.t % 13 === 0) { dust(s.tx * T + 4 + frand(-8, 8), s.gy * T - 2, 2, '#93805e', .6); sfx('thud', 10); }
  if (sc.t >= 42) { sc.t = 0; hScavTake(s); }
}
function hScavTake(s) {
  const D = HSITE[s.kind], st = HS.sites[s.k] || (HS.sites[s.k] = [0, 0]), X = s.tx * T + 4, Y = (s.gy || groundAt(s.tx)) * T - 9; let n = 0;
  const toss = (id, q) => { spawnDrop(id, q, X + frand(-6, 6), Y, frand(-1.1, 1.1), frand(-2.6, -1.6)); n++; };
  // (the first things a town needs are in the first two sites: something to cut with, something to break stone with)
  if (s.k === 'b' && st[0] === 0 && !hasItem('flint_axe')) toss('flint_axe', 1);
  if (s.k === 'a' && st[0] === 2 && !hasItem('flint_pick')) toss('flint_pick', 1);
  for (const [id, a, b, ch] of D.loot) { if (n >= 3 || Math.random() > ch) continue; toss(id, max(1, round((a + floor(Math.random() * (b - a + 1))) * (IT[id].type === 'food' ? 1 : s.rich)))); }
  if (!n) toss(D.loot[0][0], D.loot[0][1]);
  st[0]++; if (st[0] >= D.of) { st[1] = worldDays(); hSay('The ' + D.n + ' is picked clean.'); }
  sfx('pickup', 0); dust(X, Y + 7, 5, '#93805e'); G.dirty = true;
}
