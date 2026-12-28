# What the tests of the sky and the ground share (hearth/weather.py, hearth/whirlwind.py, hearth/mud.py): a quiet town, and
# a few things to ask the page for. Use: t.js(QUIET); t.js(TOOLS)
# a quiet town on a fair morning, in a land with no traits of its own; nobody comes, nothing prowls, no tree comes down of
# itself and no leaf falls (16-hearth/68-treelife.js: HBOLE.airT = HBOLE.wildT = 0 lets them again).
# go(x, y): the warden stands there, whole and with more life than anything can take, and the view with them.
# SKY(k, amt): the sky is that, as heavy as that, and stays so. OPEN(): a wide stretch of plain grass outside the town with
# no tree near it. TREES(): the trees lightning may burn, nearest that place first. STILL(fn): the clock and the dice held,
# for pictures that can be told apart; BOX(A, B, x, y): how much two pictures differ where someone stands at (x, y).
# STEP(dx, dy): how far the warden gets in one tick, walking that way. BEAST(kind, x, y): one of those, set down there
# (HS.lit: the others' scouts have seen the town's light already. The first time they do, the game sets the hour of the
# first raid itself, over whatever stood in HS.nextRaid: in a town grown by hand that is its first tick, and a raid was
# then on the road some 5,000 to 11,000 ticks into any test that ran so long, wildlife.py for one)
QUIET = """(() => { HS.lit = 1; HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.told.night1 = 2; HS.life.next = 1e9; HVIL.fest = 0; HS.fuel = 1; G.clock = .3; updateSun();
  WT = {}; WT_KEYS = []; WT_ON = true; window.hWayTick = () => {}; window.hSitesTick = () => {}; G.banner = null; TOWN.feed.length = 0;
  if (typeof HBOLE !== 'undefined') HBOLE.airT = HBOLE.wildT = 1e15; return 1; })()"""
TOOLS = """(() => {
  window.heard = []; const s0 = sfx; sfx = function (n) { heard.push(n); return s0.apply(this, arguments); };
  window.go = (x, y) => { const u = HU.cmd; u.x = u.px = x; u.y = u.py = y; u.kx = u.ky = 0; u.mx = null; u.dash = null; u.maxhp = u.hp = 1e6; u.inv = 0; u.st = 'idle'; u.stT = 0; u.ws = null; u.stam = 100; TOWN.snap = 1; hFogReveal(x, y, 700); };
  window.SKY = (k, amt) => { const W = HWX; W.s = HS; W.k = k; W.nk = ''; W.amt = amt; W.most = amt || 1; W.t = 1; W.end = 1e9; W.boltT = 1e9; W.torAsk = false; W.tor = null; W.hits.length = 0; W.flash = 0; W.rumble = 0;
    W.drops.length = W.flakes.length = W.stones.length = W.bits.length = W.spl.length = 0; hWeatherTick(); W.t = 1; };
  window.OPEN = () => { if (window.__open) return window.__open; const C = HC, m = hMid(), P = [];
    for (let y = C.y0 + 340; y < C.y0 + C.H - 340; y += 40) for (let x = C.x0 + 340; x < C.x0 + C.W - 340; x += 40) if (!hInTown(x - m, y) && Math.hypot(x - m, y - 184) > 300 && hKindAt(x, y) === HK.grass && hColdAt(x, y) <= .1) P.push([x, y, Math.hypot(x - m, (y - 184) / .7)]);
    P.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of P) { let ok = true;
      for (let dx = -260; dx <= 260 && ok; dx += 20) for (let dy = -60; dy <= 60 && ok; dy += 20) { const X = x + dx, Y = y + dy; if (hKindAt(X, Y) !== HK.grass || hDepthAt(X, Y) > 0 || hSlowAt(X, Y, 1) !== 1) ok = false; }
      if (!ok || hWxTallAt(x, y, 90) || HC.sites.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 300) || hFree(x, y, 6, 0)) continue;
      for (const dx of [-250, -60, -16, 16, 60, 250]) if (hFree(x + dx, y, 6, 0) || hWxTreeBy({ x: x + dx, y })) ok = false; if (ok) return window.__open = [x, y]; }
    return null; };
  window.TREES = () => { const C = HC, [x, y] = OPEN(), L = [];
    for (const far of [900, 2000, 4500]) { if (L.length) break;
      for (let cy = 0; cy < (C.H >> 8); cy++) for (let cx = 0; cx < (C.W >> 8); cx++) { if (Math.hypot(C.x0 + cx * 256 + 128 - x, C.y0 + cy * 256 + 128 - y) > far) continue;
        for (const q of hThings(cx, cy)) { const K = HWX_TREES[q[2]]; if (!K || !K[q[3]]) continue; const o = hWxTileOf(q); if (o < 0 || HFREE.burnt.has(o) || hInTown(q[1] - hMid(), q[0]) || !hInCountry(q[1], q[0], 100) || C.sites.some(s => Math.hypot(s.x - q[1], s.y - q[0]) < s.r + 120)) continue; L.push({ x: q[1], y: q[0], o, kind: q[2], lv: q[3], d: Math.hypot(q[1] - x, q[0] - y) }); } } }
    return L.sort((a, b) => a.d - b.d); };
  window.STILL = fn => { const now = performance.now, t0 = now.call(performance), rnd = Math.random; let seed = 7; performance.now = () => t0; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const shot = () => { for (let i = 0; i < 6; i++) render(1); seed = 7; render(1); return ctx.getImageData(0, 0, cv.width, cv.height).data; };
    try { return fn(shot); } finally { performance.now = now; Math.random = rnd; } };
  window.BOX = (A, B, wx, wy) => { const Z = TOWN.z, W = cv.width, x0 = Math.max(0, Math.round((wx - 9 - TOWN.vl) * Z)), x1 = Math.min(W, Math.round((wx + 9 - TOWN.vl) * Z)), y0 = Math.max(0, Math.round((wy - 26 - TOWN.vt) * Z)), y1 = Math.min(cv.height, Math.round((wy + 3 - TOWN.vt) * Z)); let s = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); } return s; };
  window.STEP = (dx, dy) => { const u = HU.cmd, x0 = u.x, y0 = u.y; u.st = 'idle'; u.kx = u.ky = 0; u.dash = null; u.mx = u.x + dx * 100; u.my = u.y + dy * 100; hMove(u); const d = Math.hypot(u.x - x0, u.y - y0); u.x = u.px = x0; u.y = u.py = y0; u.mx = null; return d; };
  window.BEAST = (kind, x, y) => { const q = hBeastUnit(kind, x, y, 1, { onDie: hWildDie }); q.x = q.px = x; q.y = q.py = y; q.maxhp = q.hp = 1e6; return q; };
  for (let i = 0; i < 30; i++) tick(); render(1); return 1; })()"""
