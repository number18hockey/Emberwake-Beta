// ============================================================
//  THE HEARTH: the forest behind the home page.
//  Behind the title (and every menu off it) a great wood goes by at dusk: three depths of trees, each nearer one quicker,
//  mist lying between them, and every so often among the nearest a tree unlike the rest: an ancient oak, a blossom tree,
//  one in its autumn colours, a dead one, a giant redwood whose top is out of sight, a pale spirit tree with lights about
//  it. Each tree is painted once, by code, into a small canvas (a few a frame, so nothing stalls), and kept.
//  hTitleForest is drawn instead of the old world whenever no world is being played (14-main/1-main.js render).
// ============================================================
const HTF = { spr: new Map(), sky: null, skyK: '', made: 0 };
const HTF_C = {
  pine: ['#10261a', '#173322', '#20422b', '#2b5436', '#3b6a44'], leaf: ['#16301a', '#20441f', '#2d5a28', '#3d7232', '#548c3e', '#70a64c'], bark: ['#1e140e', '#2f2016', '#45301f', '#5d4229'],
  birch: ['#8f877a', '#bdb5a5', '#e2dccd', '#f3efe4'], bleaf: ['#3f6a26', '#56842f', '#74a03c', '#98bc52'], bloom: ['#7a2f50', '#b0507a', '#d87aa4', '#f0aecb', '#fde4ef'],
  fall: ['#5e2410', '#963816', '#c8561a', '#e8862a', '#f6bc4a'], dead: ['#2e292d', '#4a434a', '#665d66', '#8c828a'], red: ['#2e140e', '#4a2014', '#6a301c', '#8a4426'], spirit: ['#123040', '#1d4e5a', '#2a7a78', '#4fb8a8', '#9ef0dc']
};
// the three depths: how fast each goes by, how far apart its trees stand, where its ground is (of the screen's height),
// how tall its trees are, and how far the dusk has taken its colours
const HTF_L = [
  { sp: 9, gap: 22, base: .66, h: [40, 62], tint: [50, 44, 76], k: .74, ground: '#2a263f' },
  { sp: 26, gap: 36, base: .77, h: [66, 104], tint: [34, 30, 50], k: .46, ground: '#1f1d2e' },
  { sp: 64, gap: 58, base: .91, h: [124, 196], tint: [0, 0, 0], k: 0, ground: '#121a11' }
];
// 0 pine, 1 broadleaf, 2 birch, 3 fir; and only among the nearest: 10 ancient oak, 11 blossom, 12 autumn, 13 dead, 14 redwood, 15 spirit tree
function hTfKind(li, i) {
  const r = hh(i, li, 42); if (li === 0) return r < .7 ? 0 : 3;
  if (li === 2 && hh(i, 7, 44) < .11) return 10 + ((hh(i, 8, 45) * 6) | 0);
  return r < .38 ? 0 : r < .66 ? 1 : r < .82 ? 2 : 3;
}
// a canopy's blob, lit from the upper left
function hTfBlob(P, bx, by, r, pal, R) {
  const n = pal.length; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y * 1.15 > r * r * (.82 + R() * .3)) continue; const sh = (-x - y) / r; P(bx + x, by + y, pal[clamp(round(n / 2 - .5 + sh * 1.5 + (R() - .5) * .9), 0, n - 1)]); }
}
function hTfLine(P, x0, y0, x1, y1, wd, pal) {
  const n = ceil(max(abs(x1 - x0), abs(y1 - y0))) + 1; for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (let d = -(wd >> 1); d <= (wd - 1) >> 1; d++) P(x + d, y, pal[d < 0 ? 3 : d > 0 ? 1 : 2]); }
}
function hTfBranch(P, x, y, a, len, wd, depth, R, pal) {
  const ex = x + cos(a) * len, ey = y + sin(a) * len; hTfLine(P, x, y, ex, ey, wd, pal);
  if (depth > 0) { hTfBranch(P, ex, ey, a - .28 - R() * .42, len * (.62 + R() * .16), max(1, wd - 1), depth - 1, R, pal); hTfBranch(P, ex, ey, a + .28 + R() * .42, len * (.62 + R() * .16), max(1, wd - 1), depth - 1, R, pal); }
}
// one tree, painted: [canvas]. In the far depths its colours go over to the dusk's
function hTfPaint(li, kind, sd) {
  const L = HTF_L[li], R = mulberry32(li * 7919 + kind * 613 + sd * 97 + 5), C = HTF_C; let h = round(L.h[0] + (L.h[1] - L.h[0]) * hh(sd, kind, 46));
  if (kind === 14) h = round(h * 1.55); if (kind === 10) h = round(h * .92);
  const wk = { 0: .42, 1: .66, 2: .44, 3: .3, 10: 1.2, 11: .7, 12: .68, 13: .72, 14: .4, 15: .7 }[kind], w = max(8, round(h * wk));
  const m = mk(w, h), g = m[1], img = g.createImageData(w, h), a = img.data, memo = {};
  const P = (x, y, col) => { x = x | 0; y = y | 0; if (x < 0 || y < 0 || x >= w || y >= h) return; let c = memo[col]; if (!c) { const q = hRgb(col); c = memo[col] = L.k ? [q[0] + (L.tint[0] - q[0]) * L.k, q[1] + (L.tint[1] - q[1]) * L.k, q[2] + (L.tint[2] - q[2]) * L.k] : q; } const o = (y * w + x) * 4; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255; };
  const cx = w >> 1;
  const trunk = (th, tw, pal, flare) => { for (let y = h - th; y < h; y++) { const fl = flare && y > h - 6 ? round((y - h + 6) * flare / 6) : 0; for (let x = -tw - fl; x <= tw + fl; x++) P(cx + x, y, pal[x < -tw / 3 ? 3 : x > tw / 3 ? 1 : 2]); } };
  if (kind === 0 || kind === 3 || kind === 14) {
    // a conifer: tier under tier, each wider at its foot, lit on its left. The redwood: a great red trunk, green only high up
    const red = kind === 14, th = round(h * (red ? .5 : .14)), ch = h - th + (red ? 4 : 0), tiers = red ? 6 : 4 + ((R() * 3) | 0), tw = max(1, round(w * (red ? .13 : .07)));
    trunk(th + 2, tw, red ? C.red : C.bark, red ? 4 : 1);
    if (red) for (let y = h - th; y < h; y += 2) P(cx - tw + 1 + ((R() * tw * 2) | 0), y, C.red[0]);
    for (let y = 0; y < ch; y++) { const f = (y + 2) / ch, tt = (y * tiers / ch) % 1, hw = max(.5, f * (w / 2 - 1) * (red ? .7 + .3 * tt : .58 + .42 * tt)); for (let x = -ceil(hw); x <= ceil(hw); x++) { if (abs(x) > hw + (R() < .3 ? 1 : 0)) continue; const s = x / (hw + 1); P(cx + x, y, C.pine[clamp(round(2.6 - s * 1.6 + (tt < .22 ? -.9 : 0) + (R() - .5) * 1.1), 0, 4)]); } }
  } else if (kind === 13) {
    trunk(round(h * .3), max(1, round(w * .05)), C.dead, 2); hTfBranch(P, cx, h - round(h * .28), -PI / 2 + (R() - .5) * .2, h * .3, 3, 5, R, C.dead);
  } else {
    // a broadleaf: a trunk, its limbs, and a crown of blobs (the ancient oak low and very wide, its roots out over the ground)
    const oak = kind === 10, birch = kind === 2, pal = birch ? C.bleaf : kind === 11 ? C.bloom : kind === 12 ? C.fall : kind === 15 ? C.spirit : C.leaf, bk = birch ? C.birch : C.bark;
    const th = round(h * (oak ? .42 : .44)), tw = max(1, round(w * (oak ? .07 : birch ? .035 : .055))), cy0 = round(h * (oak ? .34 : .36)), n = oak ? 13 : 6 + ((R() * 4) | 0), sx = oak ? .4 : .27, rr = w * (oak ? .17 : .26);
    trunk(th, tw, bk, oak ? 7 : 1);
    if (birch) for (let y = h - th; y < h; y += 3 + ((R() * 3) | 0)) { const x0 = cx - tw + ((R() * 2) | 0); for (let x = 0; x < 2; x++) P(x0 + x, y, '#2a2420'); }
    const blobs = []; for (let i = 0; i < n; i++) { const an = R() * TAU, d = sqrt(R()); blobs.push([cx + cos(an) * w * sx * d, cy0 + sin(an) * h * (oak ? .13 : .17) * d, rr * (.55 + R() * .45)]); }
    for (const b of blobs) hTfLine(P, cx, h - th + 2, b[0], b[1] + b[2] * .3, max(1, tw - 1), bk);
    blobs.sort((p, q) => p[1] - q[1]); for (const b of blobs) hTfBlob(P, b[0], b[1], b[2], pal, R);
    if (kind === 11) for (let k = 0; k < 14; k++) P(cx - w * .45 + R() * w * .9, h - 1 - R() * 3, C.bloom[3 + (k & 1)]);   // (petals fallen under it)
    if (oak) for (let k = 0; k < 10; k++) P(cx - tw + ((R() * tw * 2) | 0), h - th + ((R() * th) | 0), '#3d5a2a');   // (moss)
  }
  g.putImageData(img, 0, 0); return m[0];
}
function hTfSpr(li, kind, sd) {
  const key = li * 1000 + kind * 10 + sd; let s = HTF.spr.get(key); if (s) return s; if (HTF.made++ >= 6) return null;
  s = hTfPaint(li, kind, sd); HTF.spr.set(key, s); return s;
}
// the sky at dusk, its stars and the moon (made once for a size of screen)
function hTfSky(w, h) {
  const k = w + 'x' + h; if (HTF.sky && HTF.skyK === k) return HTF.sky; HTF.skyK = k;
  const m = mk(w, h), g = m[1], gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f0b1d'); gr.addColorStop(.38, '#241b3a'); gr.addColorStop(.56, '#4a2e4c'); gr.addColorStop(.67, '#8a4636'); gr.addColorStop(.75, '#b8663a'); gr.addColorStop(1, '#3a2230');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 260; i++) { const x = (hh(i, 1, 51) * w) | 0, y = (hh(i, 2, 51) * h * .45) | 0; g.globalAlpha = .25 + hh(i, 3, 51) * .6 * (1 - y / (h * .45)); g.fillStyle = hh(i, 4, 51) < .15 ? '#ffe9c4' : '#dfe4ff'; g.fillRect(x, y, 1, 1); }
  g.globalAlpha = 1; const mx = round(w * .78), my = round(h * .17), mr = max(5, round(h * .04)), rg = g.createRadialGradient(mx, my, mr, mx, my, mr * 5); rg.addColorStop(0, 'rgba(255,236,210,.22)'); rg.addColorStop(1, 'rgba(255,236,210,0)'); g.fillStyle = rg; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) { const d = x * x + y * y; if (d > mr * mr) continue; g.fillStyle = (x + 2) * (x + 2) + (y - 1) * (y - 1) > mr * mr * .9 ? '#e8dcc4' : hh(x, y, 52) < .08 ? '#d8ccb4' : '#f6ecd8'; g.fillRect(mx + x, my + y, 1, 1); }
  HTF.sky = m[0]; return HTF.sky;
}
// the screens that are menus (the title, and those reached from it: 10-interface drawUI). Everything else (playing, a
// world's opening, a death) shows the world itself
function hTfMenu(st) { return st === 'title' || st === 'settings' || st === 'shop' || st === 'accounts' || st === 'howto' || st === 'worlds' || st === 'create' || st === 'ring' || st === 'brform' || st === 'bropen' || st === 'brlobby' || st === 'join' || st === 'wcopy' || st === 'wpaste' || st === 'loading'; }
function hTitleForest() {
  const W = VS.W, H = VS.H, Z = max(2, round(H / 230)), w = ceil(W / Z), h = ceil(H / Z), t = performance.now() / 1000, c = ctx;
  c.setTransform(Z, 0, 0, Z, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
  c.drawImage(hTfSky(w, h), 0, 0);
  // shafts of the last light, leaning in from the left, breathing
  for (let k = 0; k < 4; k++) { const x = w * (.08 + k * .17) + sin(t * .2 + k) * 6, a = .035 + .02 * sin(t * .5 + k * 1.7); c.fillStyle = `rgba(255,196,140,${a.toFixed(3)})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 18 + k * 4, 0); c.lineTo(x + 70 + k * 10, h * .8); c.lineTo(x + 40 + k * 8, h * .8); c.closePath(); c.fill(); }
  HTF.made = 0; const spirits = [];
  for (let li = 0; li < 3; li++) {
    const L = HTF_L[li], off = t * L.sp, by = round(h * L.base), i0 = floor((off - 170) / L.gap), i1 = floor((off + w + 170) / L.gap);
    c.fillStyle = L.ground; c.fillRect(0, by - 2, w, h - by + 2);
    for (let i = i0; i <= i1; i++) {
      const r1 = hh(i, li, 41), x = round(i * L.gap + (r1 - .5) * L.gap * .7 - off), kind = hTfKind(li, i), s = hTfSpr(li, kind, (hh(i, li, 43) * 6) | 0); if (!s) continue;
      c.drawImage(s, x - (s.width >> 1), by + round(r1 * 3) - s.height); if (kind === 15) spirits.push([x, by - s.height * .55, s.width]);
    }
    // (mist lying at the foot of the far trees, and of the middle ones)
    if (li < 2) { const fg = c.createLinearGradient(0, by - 34, 0, by + 4); fg.addColorStop(0, 'rgba(70,58,96,0)'); fg.addColorStop(1, li ? 'rgba(46,38,66,.5)' : 'rgba(74,62,100,.6)'); c.fillStyle = fg; c.fillRect(0, by - 34, w, 38); }
  }
  // the near ground's grass, going by with the nearest trees
  { const L = HTF_L[2], by = round(h * L.base), off = t * L.sp * 1.15; for (let i = floor(off / 5) - 1; i < (off + w) / 5 + 1; i++) { const x = round(i * 5 - off + hh(i, 1, 47) * 4), hgt = 2 + ((hh(i, 2, 47) * 5) | 0); c.fillStyle = hh(i, 3, 47) < .5 ? '#2a4422' : '#3a5a2a'; c.fillRect(x, by - hgt + 1, 1, hgt); if (hh(i, 4, 47) < .06) { c.fillStyle = '#c9b8e8'; c.fillRect(x, by - hgt, 1, 1); } } }
  for (const s of spirits) for (let k = 0; k < 9; k++) { const a = t * (.6 + k * .07) + k * 2.1, r = s[2] * (.25 + .2 * sin(t + k)), x = s[0] + cos(a) * r, y = s[1] + sin(a * 1.3) * r * .6; c.globalAlpha = .5 + .5 * sin(t * 2 + k); c.fillStyle = k & 1 ? '#9ef0dc' : '#e0fff6'; c.fillRect(round(x), round(y), 1, 1); }
  c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
  menuUi(); c.setTransform(VS.ui, 0, 0, VS.ui, 0, 0); mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui;
  drawUI(c);
}
