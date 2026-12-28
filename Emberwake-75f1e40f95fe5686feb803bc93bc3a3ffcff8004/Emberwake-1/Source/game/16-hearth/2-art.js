// ============================================================
//  THE HEARTH: the town's pictures.
//  Every building is drawn once, by code, into a small canvas and kept (HART). One picture serves both views: from
//  the street, behind the people, and from above, on the town plan. Each comes with what moves on it at run time:
//    win    window panes [x, y, w, h] that glow at night          smoke  chimney tops [x, y]
//    glow   coals and lanterns [x, y, r, kind]                    flag   banner poles [x, y, colours?] (the cloth is drawn live)
//    door   where folk go in (x from the picture's left)          fire   an open flame [x, y, size]
//    sail   a windmill's hub [x, y, reach]: its sails are drawn live, turning (4-street.js hSails)
//  A picture stands on its bottom row; ax is its middle. Light comes from the upper left.
// ============================================================
const HPAL = {
  wood: ['#2b1d16', '#3d2a1e', '#553a27', '#6e4d33', '#8a6644', '#a8845c'],
  beam: ['#1a1310', '#2a1e18', '#3b2b21', '#4d392b', '#5f4836'],
  plaster: ['#7d745f', '#a39a80', '#c4ba9c', '#ddd4b6', '#eee7cf'],
  stone: ['#262530', '#3a3945', '#52515e', '#6d6c7a', '#8c8b97', '#a9a8b3'],
  thatch: ['#4a3618', '#6b5024', '#8c6c30', '#ad8c42', '#c9aa5c', '#dcc47c'],
  slate: ['#1d2333', '#283246', '#35435c', '#475875', '#5e7190', '#7a8dab'],
  tile: ['#4c1e15', '#6b2b1d', '#8c3c27', '#aa5133', '#c46c45', '#d98c5f'],
  brick: ['#3f1f1b', '#5c2c24', '#7a3d30', '#96523f', '#ad6a52', '#c28468'],
  iron: ['#15151c', '#25262f', '#3c3e4a', '#5c5f70', '#8b8fa5', '#bfc3d6'],
  cloth: ['#4e4435', '#6e604b', '#8e7d62', '#ad9b7c', '#c9b998', '#e0d4b8'],
  leaf: ['#16301c', '#234a26', '#34682f', '#4f8c3c', '#74b04e', '#9bcc68'],
  dirt: ['#2a2018', '#3b2e22', '#4f3e2d', '#66523b', '#7d6749', '#93805e'],
  hay: ['#7a6222', '#a08430', '#c4a544', '#e0c865', '#f0dc8a'],
  ash: ['#1b1820', '#2a2630', '#3d3844', '#544e5c', '#6f6878']
};
const HART = new Map();
// (a building turned about when it was laid out carries HFLIP in its seed: the same picture, facing the other way, or a
// length of fence or wall running north and south. 59-construct.js)
const HFLIP = 1024;
// (9.1) The country's own pictures (kind 'wild' and 'tree': each tree, rock and bush has one of a thousand looks) were
// kept for ever: a long walk left some thousands of small canvases behind it, more than a browser has room for, and in
// the end its graphics gave out (the ground dark, nothing standing on it). They are counted now, and past perf.art.most
// the ones longest unused are let go. One wanted again is drawn again, the same: its look comes from its seed alone
const HART_OLD = { n: 0, t: 0 };
function hearthSprite(kind, lv, seed) {
  const key = kind + '|' + (lv | 0) + '|' + (seed | 0); let s = HART.get(key);
  if (!s) {
    s = kind === 'wild' && seed >= HSNOWY ? hSnowyOf(hearthSprite(kind, lv, seed - HSNOWY)) : HB[kind] && seed >= HFLIP && seed < HFLIP + 128 ? hFlipDraw(kind, lv | 0, seed - HFLIP) : hearthDraw(kind, lv | 0, seed | 0); HART.set(key, s);   // (HSNOWY: the same, under snow: 66-lands.js)
    if (kind === 'wild' || kind === 'tree') { s.old = 1; if (++HART_OLD.n > BALANCE_CONFIG.perf.art.most * (mobileDevice ? .5 : 1)) hArtTrim(); }
  }
  if (s.old) s.old = ++HART_OLD.t;
  return s;
}
function hArtTrim() {
  const L = []; for (const [key, s] of HART) if (s.old) L.push([s.old, key]);
  L.sort((a, b) => a[0] - b[0]); const drop = max(0, L.length - round(BALANCE_CONFIG.perf.art.keep * (mobileDevice ? .5 : 1)));
  for (let i = 0; i < drop; i++) HART.delete(L[i][1]); HART_OLD.n = L.length - drop;
}
function hearthDraw(kind, lv, seed) {
  const o = { win: [], smoke: [], glow: [], flag: [], fire: [], sail: [], door: 0 }, R = mulberry32((seed + 3) * 7919 + lv * 131 + kind.length * 1013 + kind.charCodeAt(0) * 17);
  const K = hearthKit(R, o), hi = !!(HHIGH[kind] && HHIGH[kind](K, lv, o));   // (the upper levels' own pictures: 26-high-art.js)
  if (!hi) (HDRAW[kind] || HDRAW.house)(K, lv, o);
  if (!hi && HTOP[kind] && lv > HTOP[kind]) hGrow(K, o, lv - HTOP[kind]);   // (raised past its last picture: 22-works-art.js)
  K.atop(() => { K.sh(0, K.H - 2, K.W, 2, .28); K.sh(0, K.H - 4, K.W, 2, .1); });
  if (kind !== 'wall' && kind !== 'farm') hearthRim(K);
  o.cv = K.cv; o.w = K.W; o.h = K.H; o.ax = K.W >> 1; if (!o.door) o.door = o.ax; return o;
}
// a dark rim wherever the picture meets the air, so it stands clear of the hills and the sky behind it
function hearthRim(K) {
  const w = K.W, h = K.H, d = K.g.getImageData(0, 0, w, h), a = d.data, out = [];
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 40;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y + 1) || op(x, y - 1))) out.push(x, y);
  K.g.fillStyle = 'rgba(18,13,31,.82)'; for (let i = 0; i < out.length; i += 2) K.g.fillRect(out[i], out[i + 1], 1, 1);
}
// the drawing kit: small, sure strokes that make walls, roofs and the things that lean against them
function hearthKit(R, o) {
  let g = null;
  const ri = (a, b) => a + floor(R() * (b - a + 1));
  const K = {
    R, ri, cv: null, g: null, W: 0, H: 0,
    begin(w, h) { const m = mk(w, h); K.cv = m[0]; g = K.g = m[1]; K.W = w; K.H = h; },
    px(x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); },
    rc(x, y, w, h, c) { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } },
    sh(x, y, w, h, a) { K.rc(x, y, w, h, 'rgba(10,7,20,' + a + ')'); },
    li(x, y, w, h, a) { K.rc(x, y, w, h, 'rgba(255,238,196,' + a + ')'); },
    atop(fn) { g.globalCompositeOperation = 'source-atop'; try { fn(); } finally { g.globalCompositeOperation = 'source-over'; } },
    line(x0, y0, x1, y1, c, th = 1) { const n = max(abs(x1 - x0), abs(y1 - y0), 1); for (let i = 0; i <= n; i++) K.rc(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), th, th, c); },
    // light from the upper left over a whole wall or roof: the left a little brighter, the right in shade
    lit(x, y, w, h) { K.atop(() => { K.li(x, y, round(w * .3), h, .07); K.sh(x + round(w * .68), y, w - round(w * .68), h, .13); }); },
    // coursed rubble: stones in rows, each with a lit top edge, set in dark mortar
    stone(x, y, w, h, P = HPAL.stone, big) {
      K.rc(x, y, w, h, P[0]); let yy = y;
      while (yy < y + h) {
        const rh = min(y + h - yy, (big ? 4 : 3) + (R() < .3 ? 1 : 0)); let xx = x - ri(0, 3);
        while (xx < x + w) {
          const sw = (big ? 5 : 3) + ri(0, 3), x0 = max(x, xx), x1 = min(x + w, xx + sw) - 1;
          if (x1 > x0 && rh > 1) { const t = 2 + (R() < .3 ? 1 : 0) - (R() < .22 ? 1 : 0); K.rc(x0, yy, x1 - x0, rh - 1, P[t]); K.rc(x0, yy, x1 - x0, 1, P[t + 1]); if (R() < .3) K.px(x0 + ri(0, max(0, x1 - x0 - 1)), yy + 1, P[t - 1]); }
          xx += sw;
        }
        yy += rh;
      }
    },
    // bricks, 4 by 2, laid in bond
    brick(x, y, w, h, P = HPAL.brick) {
      K.rc(x, y, w, h, P[0]);
      for (let r = 0, yy = y; yy < y + h; yy += 2, r++) for (let xx = x - (r & 1 ? 2 : 0); xx < x + w; xx += 4) { const x0 = max(x, xx), x1 = min(x + w, xx + 3); if (x1 > x0) K.rc(x0, yy, x1 - x0, 1, P[2 + (R() < .3 ? 1 : 0) + (R() < .12 ? 1 : 0)]); }
    },
    // upright planks with seams, a few knots, a lit top edge
    plank(x, y, w, h, P = HPAL.wood) {
      let xx = x; while (xx < x + w) { const pw = min(x + w - xx, 3 + (R() < .4 ? 1 : 0)), t = 2 + ri(0, 1); K.rc(xx, y, pw, h, P[t]); K.rc(xx, y, 1, h, P[t + 1]); K.rc(xx + pw - 1, y, 1, h, P[1]); if (R() < .35 && h > 5) K.px(xx + 1, y + ri(2, h - 3), P[1]); xx += pw; }
      K.rc(x, y, w, 1, P[4]);
    },
    // planks laid flat (a door, a gate, a platform's edge)
    board(x, y, w, h, P = HPAL.wood) { for (let yy = y; yy < y + h; yy += 3) { const bh = min(3, y + h - yy), t = 2 + ri(0, 1); K.rc(x, yy, w, bh, P[t]); K.rc(x, yy, w, 1, P[t + 1]); if (bh > 2) K.rc(x, yy + 2, w, 1, P[1]); } },
    // logs laid flat, 4 tall: round on top, dark below, their sawn ends showing at each side
    logs(x, y, w, h, P = HPAL.wood) {
      for (let yy = y; yy < y + h; yy += 4) {
        const lh = min(4, y + h - yy); K.rc(x, yy, w, lh, P[2]); K.rc(x, yy, w, 1, P[4]); if (lh > 1) K.rc(x, yy + 1, w, 1, P[3]); if (lh > 3) K.rc(x, yy + 3, w, 1, P[0]);
        for (let k = 0; k < w / 10; k++) K.px(x + ri(1, w - 2), yy + 2, P[1]);
        if (lh > 3) for (const ex of [x, x + w - 2]) { K.rc(ex, yy, 2, 3, P[4]); K.px(ex + (ex === x ? 1 : 0), yy + 1, P[2]); }
      }
    },
    // daub: pale plaster, flecked, stained where the rain runs down to the ground
    daub(x, y, w, h, P = HPAL.plaster) {
      K.rc(x, y, w, h, P[3]); for (let k = 0; k < w * h / 12; k++) K.px(x + ri(0, w - 1), y + ri(0, h - 1), P[R() < .55 ? 2 : 4]);
      for (let xx = x; xx < x + w; xx++) { const d = ri(0, 3); if (d) K.rc(xx, y + h - d, 1, d, P[R() < .5 ? 2 : 1]); }
    },
    // a timber frame over a wall: a plate above and a sill below, a post every bay, braces in the end bays
    frame(x, y, w, h, bays, B = HPAL.beam) {
      K.rc(x, y, w, 2, B[2]); K.rc(x, y, w, 1, B[4]); K.rc(x, y + h - 2, w, 2, B[1]); K.rc(x, y + h - 2, w, 1, B[3]);
      const xs = []; for (let i = 0; i <= bays; i++) { const bx = round(x + (w - 2) * i / bays); xs.push(bx); K.rc(bx, y, 2, h, B[2]); K.rc(bx, y, 1, h, B[3]); }
      if (bays >= 2 && h > 9) { K.line(xs[0] + 2, y + h - 3, xs[1] - 1, y + 2, B[2]); K.line(xs[bays] - 1, y + h - 3, xs[bays - 1] + 2, y + 2, B[2]); }
      return xs;
    },
    // a roof with its eave to the street: thatch, shingles (slate, tile or wood), wider at the eave, capped at the ridge
    roof(x, y, w, h, kind, hip = 3) {
      const P = HPAL[kind] || HPAL.slate, th = kind === 'thatch';
      for (let r = 0; r < h; r++) {
        const ins = round(hip * (1 - r / max(1, h - 1))), x0 = x + ins, rw = w - ins * 2, yy = y + r;
        for (let xx = x0; xx < x0 + rw; xx++) {
          let t;
          if (th) t = r % 6 === 5 ? 1 : 2 + ((hh(xx, r >> 1, 77) * 2.6) | 0);
          else { const off = ((r / 3) | 0) % 2 ? 2 : 0, cx = (xx - x + off) >> 2, cy = (r / 3) | 0; t = r % 3 === 2 ? 1 : (xx - x + off) % 4 === 0 ? 2 : 3 + (hh(cx, cy, 31) < .22 ? 1 : 0) - (hh(cx, cy, 57) < .2 ? 1 : 0); }
          K.px(xx, yy, P[t]);
        }
        K.px(x0, yy, P[th ? 4 : 3]); K.px(x0 + rw - 1, yy, P[0]);
      }
      K.rc(x + hip, y, w - hip * 2, 1, P[5]); K.rc(x + hip, y + 1, w - hip * 2, 1, P[4]);
      if (th) for (let xx = x; xx < x + w; xx++) { if (R() < .6) K.px(xx, y + h, P[1]); if (R() < .25) K.px(xx, y + h + 1, P[0]); } else K.rc(x, y + h - 1, w, 1, P[0]);
      K.lit(x, y, w, h); K.atop(() => { K.sh(x + 2, y + h + (th ? 1 : 0), w - 4, 2, .34); K.sh(x + 2, y + h + 2 + (th ? 1 : 0), w - 4, 1, .15); });
    },
    // a gable end to the street: the wall climbs to a point between two barge boards; fill(x, y, w) paints one row of it
    gable(cx, y, w, h, fill, kind) {
      const P = HPAL[kind] || HPAL.slate;
      for (let r = 0; r < h; r++) { const hw = max(1, round((r + 1) * (w / 2) / h)); fill(cx - hw, y + r, hw * 2, r); }
      for (let r = -2; r < h + 1; r++) { const hw = max(0, round((r + 1) * (w / 2) / h)); K.rc(cx - hw - 3, y + r, 3, 2, P[4]); K.rc(cx + hw, y + r, 3, 2, P[2]); K.px(cx - hw - 3, y + r + 2, P[1]); K.px(cx + hw + 2, y + r + 2, P[0]); }
      K.rc(cx - 2, y - 3, 4, 2, P[5]); K.atop(() => { for (let r = 0; r < h; r++) { const hw = max(1, round((r + 1) * (w / 2) / h)); K.sh(cx - hw, y + r, 2, 1, .3); K.sh(cx + hw - 3, y + r, 3, 1, .22); } });
    },
    // a window: a dark frame, panes that take the evening light, a sill; shutters and a flower box if asked
    win(x, y, w = 5, h = 6, q = {}) {
      const B = HPAL.beam; K.rc(x - 1, y - 1, w + 2, h + 2, B[1]); K.rc(x, y, w, h, '#1b2231'); K.rc(x, y, w, 1, '#2b364a'); K.px(x + 1, y + 1, '#627896'); if (w > 3) K.px(x + 2, y + 1, '#3f4f69');
      if (w >= 5) K.rc(x + (w >> 1), y, 1, h, B[2]); if (h >= 6) K.rc(x, y + (h >> 1), w, 1, B[2]);
      K.rc(x - 1, y + h, w + 2, 1, B[4]);
      if (q.shut) for (const s of [-1, 1]) { const sx = s < 0 ? x - 4 : x + w + 1; K.rc(sx, y - 1, 3, h + 2, q.shut); K.rc(sx, y - 1, 1, h + 2, 'rgba(255,255,255,.2)'); K.rc(sx, y + (h >> 1), 3, 1, 'rgba(0,0,0,.3)'); K.rc(sx + 2, y - 1, 1, h + 2, 'rgba(0,0,0,.25)'); }
      if (q.box) { K.rc(x - 1, y + h + 1, w + 2, 2, HPAL.wood[2]); for (let i = 0; i < w + 2; i++) K.px(x - 1 + i, y + h, i % 2 ? HPAL.leaf[3] : ['#d9534f', '#ffd35a', '#e88bd0'][ri(0, 2)]); }
      o.win.push([x, y, w, h]);
    },
    // a door of planks with iron straps, a stone step
    door(x, y, w = 7, h = 12, q = {}) {
      const B = HPAL.beam, Wd = q.pal || HPAL.wood; K.rc(x - 1, y - 1, w + 2, h + 1, B[1]); K.rc(x - 1, y - 1, w + 2, 1, B[3]);
      for (let i = 0; i < w; i++) K.rc(x + i, y, 1, h, Wd[i % 3 === 2 ? 1 : 2 + (i & 1)]);
      K.rc(x, y + 2, w, 1, HPAL.iron[2]); K.rc(x, y + h - 3, w, 1, HPAL.iron[2]); K.px(x + w - 2, y + (h >> 1), HPAL.iron[5]);
      if (q.two) { K.rc(x + (w >> 1), y, 1, h, B[0]); K.px(x + (w >> 1) - 1, y + (h >> 1), HPAL.iron[5]); }
      if (q.dark) { K.rc(x, y, w, h, '#0e0b14'); K.rc(x, y, 1, h, '#1f1a28'); }
      K.rc(x - 2, y + h, w + 4, 1, HPAL.stone[4]); if (!q.keep) o.door = x + (w >> 1);
    },
    chim(x, y, w, h, P = HPAL.stone, bricks) { if (bricks) K.brick(x, y, w, h, P); else K.stone(x, y, w, h, P); K.rc(x - 1, y, w + 2, 2, P[3]); K.rc(x - 1, y, w + 2, 1, P[4]); K.rc(x, y + 2, w, 1, P[0]); K.atop(() => K.sh(x + w - 2, y, 2, h, .25)); o.smoke.push([x + (w >> 1), y - 1]); },
    barrel(x, y) { const Wd = HPAL.wood, I = HPAL.iron; K.rc(x + 1, y - 7, 4, 8, Wd[3]); K.rc(x, y - 6, 6, 6, Wd[3]); K.rc(x, y - 6, 1, 6, Wd[4]); K.rc(x + 5, y - 6, 1, 6, Wd[1]); K.rc(x + 2, y - 6, 1, 6, Wd[2]); K.rc(x, y - 5, 6, 1, I[3]); K.rc(x, y - 2, 6, 1, I[3]); K.rc(x + 1, y - 7, 4, 1, Wd[5]); },
    crate(x, y, s = 6) { const Wd = HPAL.wood; K.rc(x, y - s + 1, s, s, Wd[3]); K.rc(x, y - s + 1, s, 1, Wd[5]); K.rc(x, y, s, 1, Wd[1]); K.rc(x, y - s + 1, 1, s, Wd[4]); K.rc(x + s - 1, y - s + 1, 1, s, Wd[1]); K.line(x + 1, y - s + 2, x + s - 2, y - 1, Wd[2]); },
    sack(x, y, c = HPAL.cloth) { K.rc(x, y - 3, 5, 4, c[3]); K.rc(x + 1, y - 4, 3, 1, c[3]); K.px(x + 2, y - 5, c[1]); K.rc(x, y - 3, 1, 4, c[4]); K.rc(x + 4, y - 2, 1, 3, c[1]); K.px(x + 2, y - 1, c[2]); },
    logpile(x, y, n = 4, rows = 3) { const Wd = HPAL.wood; for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) { const lx = x + i * 4 + r * 2, ly = y - 3 - r * 3; K.rc(lx, ly + 1, 4, 2, Wd[2]); K.rc(lx + 1, ly, 2, 4, Wd[2]); K.rc(lx + 1, ly + 1, 2, 2, Wd[4]); K.px(lx + 1, ly + 1, Wd[5]); K.px(lx + 2, ly + 2, Wd[3]); } },
    post(x, y, h, P = HPAL.wood, w = 2) { K.rc(x, y - h + 1, w, h, P[2]); K.rc(x, y - h + 1, 1, h, P[4]); if (w > 2) K.rc(x + w - 1, y - h + 1, 1, h, P[1]); },
    lantern(x, y) { const I = HPAL.iron; K.rc(x, y, 3, 4, I[1]); K.rc(x + 1, y + 1, 1, 2, '#ffd98a'); K.px(x + 1, y - 1, I[3]); o.glow.push([x + 1, y + 2, 9, 'lamp']); },
    sign(x, y, icon) { const Wd = HPAL.wood, I = HPAL.iron; K.rc(x, y, 1, 3, I[3]); K.rc(x + 6, y, 1, 3, I[3]); K.rc(x - 1, y + 3, 9, 7, Wd[1]); K.rc(x, y + 4, 7, 5, Wd[4]); for (const [dx, dy, c] of icon) K.px(x + dx, y + 4 + dy, c); },
    tuft(x, y) { const L = HPAL.leaf; K.px(x, y, L[2]); K.px(x + 1, y - 1, L[3]); K.px(x + 2, y, L[2]); if (R() < .5) K.px(x + 1, y - 2, L[4]); },
    ivy(x, y, w, h) { const L = HPAL.leaf; for (let k = 0; k < w * h / 3; k++) { const ix = x + ri(0, w - 1), iy = y + ri(0, h - 1); if ((iy - y) / h + R() * .5 > .45) continue; K.px(ix, iy, L[1 + ri(0, 2)]); } },
    shield(x, y, c1, c2) { K.rc(x + 1, y, 4, 6, c1); K.rc(x, y + 1, 6, 4, c1); K.rc(x + 1, y + 1, 1, 4, 'rgba(255,255,255,.25)'); K.rc(x + 2, y + 2, 2, 2, c2); K.px(x + 4, y + 4, 'rgba(0,0,0,.3)'); },
    spear(x, y, h) { K.rc(x, y - h + 3, 1, h - 3, HPAL.wood[4]); K.px(x, y - h + 1, HPAL.iron[5]); K.px(x, y - h + 2, HPAL.iron[4]); K.px(x, y - h, HPAL.iron[5]); },
    // cloth hung between points: an awning, a tent's side. cols: dark to light
    awning(x, y, w, h, c1, c2) { for (let i = 0; i < w; i++) { const sag = round(sin(i / (w - 1) * PI) * 1.2), st = ((i / 4) | 0) % 2; K.rc(x + i, y + sag, 1, h, st ? c1 : c2); K.px(x + i, y + sag, 'rgba(255,255,255,.22)'); K.px(x + i, y + sag + h - 1, 'rgba(0,0,0,.28)'); if (i % 4 === 1) K.px(x + i, y + sag + h, st ? c1 : c2); } }
  };
  return K;
}
const HDRAW = {
  // ---- homes: a hide tent, a thatched cottage, a townhouse of stone and timber ----
  house(K, lv, o) {
    const { rc, px, ri, R } = K;
    if (lv <= 1) {
      K.begin(38, 26); const C = HPAL.cloth, by = 25, cx = 17;
      for (let r = 0; r < 20; r++) { const hw = round((r + 1) * .8); for (let xx = cx - hw; xx <= cx + hw; xx++) { const d = (xx - cx) / (hw + .01); px(xx, by - 19 + r, C[d < -.4 ? 4 : d > .45 ? 1 : (xx + r) % 7 === 0 ? 2 : 3]); } }
      for (let r = 6; r < 20; r++) { const hw = round((r - 5) * .28); rc(cx - hw, by - 19 + r, hw * 2 + 1, 1, r < 9 ? '#241d16' : '#15101a'); }
      K.line(cx - 1, by - 13, cx - 5, by, C[1]); K.line(cx - 2, by - 22, cx + 1, by - 17, HPAL.wood[3]); K.line(cx + 2, by - 22, cx - 1, by - 17, HPAL.wood[4]);
      K.line(cx - 16, by - 1, cx - 21, by, HPAL.cloth[1]); K.line(cx + 16, by - 1, cx + 20, by, HPAL.cloth[0]); px(cx - 17, by, HPAL.wood[4]); px(cx + 20, by, HPAL.wood[4]);
      rc(cx + 5, by - 2, 7, 2, '#7a3d30'); rc(cx + 5, by - 2, 7, 1, '#96523f'); rc(cx + 11, by - 3, 2, 3, C[4]);
      K.tuft(1, by); K.tuft(33, by); o.door = cx; return;
    }
    if (lv === 2) {
      K.begin(50, 46); const by = 45, x0 = 4, w = 40, wallH = 19, wy = by - wallH - 3, th = R() < .5;
      K.stone(x0, by - 3, w, 4); K.daub(x0, wy, w, wallH); const xs = K.frame(x0, wy, w, wallH, 4);
      const dx = xs[1] + 3 + ri(0, 1); K.door(dx, by - 15, 7, 12); K.win(xs[2] + 4, wy + 6, 5, 6, { shut: th ? '#47714a' : '#7a3d30', box: true }); K.win(xs[3] + 3, wy + 6, 5, 6, { shut: th ? '#47714a' : '#7a3d30' }); if (xs[1] - xs[0] > 8) K.win(xs[0] + 3, wy + 7, 3, 4);
      K.lit(x0, wy, w, wallH + 3); K.chim(x0 + w - 9, wy - 22, 5, 14); K.roof(x0 - 3, wy - 15, w + 6, 16, th ? 'thatch' : 'wood', 4);
      K.barrel(x0 + w - 5, by); if (R() < .6) K.sack(x0 + 1, by); K.lantern(dx - 4, by - 13); K.tuft(0, by); K.tuft(46, by); return;
    }
    K.begin(54, 66); const by = 65, x0 = 4, w = 44, gH = 20, uH = 17, gy = by - gH, uy = gy - uH, tl = R() < .5;
    K.stone(x0 + 1, gy, w - 2, gH + 1, HPAL.stone, true); K.lit(x0 + 1, gy, w - 2, gH);
    K.door(x0 + 7, by - 14, 8, 14, { two: true }); rc(x0 + 6, by - 16, 10, 1, HPAL.stone[5]); px(x0 + 6, by - 15, HPAL.stone[5]); px(x0 + 15, by - 15, HPAL.stone[4]);
    K.win(x0 + 22, gy + 6, 5, 7); K.win(x0 + 33, gy + 6, 5, 7);
    K.daub(x0 - 1, uy, w + 2, uH); const xs = K.frame(x0 - 1, uy, w + 2, uH, 5); for (const i of [0, 2, 4]) K.win(xs[i] + 3, uy + 5, 4, 6, { shut: tl ? '#35435c' : '#6b2b1d', box: i === 2 });
    K.lit(x0 - 1, uy, w + 2, uH); K.atop(() => K.sh(x0 + 1, gy, w - 2, 2, .35)); for (let i = 0; i < 6; i++) rc(x0 + 2 + i * 8, gy - 1, 2, 2, HPAL.beam[1]);
    K.chim(x0 + 5, uy - 26, 6, 16, HPAL.brick, true); K.roof(x0 - 4, uy - 18, w + 8, 19, tl ? 'tile' : 'slate', 5);
    { const dx = x0 + 28, dy = uy - 12; rc(dx - 1, dy + 3, 9, 7, HPAL.plaster[2]); K.win(dx + 1, dy + 4, 5, 5); for (let r = 0; r < 4; r++) rc(dx + 3 - r - 1, dy + r, r * 2 + 3, 1, HPAL[tl ? 'tile' : 'slate'][r === 3 ? 1 : 3]); }
    K.lantern(x0 + 17, by - 13); K.ivy(x0 + w - 9, gy - 4, 9, 22); K.barrel(x0 + w - 6, by); K.crate(x0 + w - 13, by, 5); K.tuft(0, by);
  },
  // ---- the store: a stockpile under a tarp, a barn, a stone granary ----
  store(K, lv, o) {
    const { rc, px, ri, R } = K;
    if (lv <= 1) {
      K.begin(48, 26); const by = 25; K.post(4, by, 18); K.post(42, by, 14); K.post(23, by, 17);
      K.awning(2, by - 20, 44, 5, '#6e604b', '#8e7d62'); K.line(2, by - 19, 0, by - 12, HPAL.cloth[1]);
      K.logpile(6, by, 4, 3); K.crate(25, by, 7); K.crate(27, by - 7, 5); K.barrel(34, by); K.sack(40, by); K.sack(18, by, HPAL.hay); px(21, by - 5, HPAL.hay[3]);
      K.tuft(0, by); K.tuft(44, by); o.door = 24; return;
    }
    if (lv === 2) {
      K.begin(60, 52); const by = 51, x0 = 5, w = 50, wallH = 20, wy = by - wallH, cx = x0 + (w >> 1);
      K.plank(x0, wy, w, wallH, HPAL.wood); K.stone(x0, by - 2, w, 3); K.lit(x0, wy, w, wallH);
      K.gable(cx, wy - 22, w + 2, 22, (x, y, ww) => { for (let i = 0; i < ww; i++) px(x + i, y, HPAL.wood[(x + i) % 4 === 0 ? 1 : 2 + ((x + i) % 3 === 1 ? 1 : 0)]); }, 'wood');
      // the great doors, their braces, the loft door and the hoist beam
      K.door(cx - 9, by - 17, 18, 17, { two: true }); K.line(cx - 8, by - 16, cx - 2, by - 2, HPAL.beam[1]); K.line(cx + 7, by - 16, cx + 1, by - 2, HPAL.beam[1]);
      rc(cx - 4, wy - 13, 8, 9, HPAL.beam[1]); rc(cx - 3, wy - 12, 6, 8, '#15101a'); rc(cx - 3, wy - 12, 3, 8, HPAL.wood[2]); rc(cx - 6, wy - 16, 14, 2, HPAL.beam[2]); px(cx + 7, wy - 14, HPAL.iron[4]); rc(cx + 7, wy - 13, 1, 6, HPAL.cloth[2]); rc(cx + 6, wy - 7, 3, 3, HPAL.hay[2]);
      K.win(x0 + 4, wy + 6, 4, 5); K.win(x0 + w - 8, wy + 6, 4, 5);
      K.crate(x0 + w - 2, by, 6); K.sack(x0 - 4, by); K.barrel(x0 + w + 3 - 6, by - 6 + 6 - 6 + 6); K.tuft(1, by); return;
    }
    K.begin(64, 62); const by = 61, x0 = 5, w = 54, gH = 22, gy = by - gH, cx = x0 + (w >> 1);
    K.stone(x0, gy, w, gH + 1, HPAL.stone, true); K.lit(x0, gy, w, gH); for (let i = 0; i < 3; i++) { const bx = x0 + 4 + i * 20; K.stone(bx, gy + 3, 5, gH - 2, HPAL.stone, true); K.atop(() => K.li(bx, gy + 3, 1, gH - 2, .12)); }
    K.door(cx - 7, by - 16, 14, 16, { two: true }); rc(cx - 8, by - 18, 16, 2, HPAL.stone[5]);
    K.daub(x0 - 1, gy - 13, w + 2, 13); K.frame(x0 - 1, gy - 13, w + 2, 13, 6); K.win(x0 + 6, gy - 9, 4, 5); K.win(x0 + w - 11, gy - 9, 4, 5);
    rc(cx - 4, gy - 11, 8, 9, HPAL.beam[1]); rc(cx - 3, gy - 10, 6, 8, HPAL.wood[2]); rc(cx, gy - 10, 1, 8, HPAL.beam[0]);
    K.roof(x0 - 4, gy - 31, w + 8, 19, 'slate', 6); rc(cx - 1, gy - 20, 12, 2, HPAL.beam[2]); rc(cx + 10, gy - 18, 1, 9, HPAL.cloth[2]); rc(cx + 8, gy - 9, 5, 4, HPAL.wood[3]); rc(cx + 8, gy - 9, 5, 1, HPAL.wood[5]);
    K.barrel(x0 + w - 4, by); K.barrel(x0 + w - 10, by); K.crate(x0 - 3, by, 7); K.sack(x0 + 5, by); K.tuft(60, by);
  },
  // ---- the woodcutters' yard ----
  lumber(K, lv, o) {
    const { rc, px } = K; K.begin(54, lv >= 2 ? 40 : 28); const by = K.H - 1;
    if (lv >= 2) { K.post(6, by, 26, HPAL.wood, 3); K.post(44, by, 26, HPAL.wood, 3); K.post(25, by, 28, HPAL.wood, 3); K.roof(1, by - 38, 51, 12, 'wood', 3); K.logs(8, by - 24, 14, 12); rc(28, by - 9, 14, 2, HPAL.wood[3]); K.line(29, by - 7, 27, by, HPAL.wood[2]); K.line(40, by - 7, 42, by, HPAL.wood[2]); rc(26, by - 11, 18, 2, HPAL.wood[4]); rc(33, by - 17, 1, 8, HPAL.iron[4]); rc(31, by - 18, 5, 1, HPAL.wood[2]); }
    else { K.post(4, by, 16); K.post(22, by, 13); K.awning(2, by - 18, 23, 4, '#553a27', '#6e4d33'); }
    K.logpile(lv >= 2 ? 8 : 5, by, 5, 3); K.logpile(lv >= 2 ? 30 : 28, by, 4, 2);
    { const sx = lv >= 2 ? 46 : 46; rc(sx, by - 4, 6, 5, HPAL.wood[3]); rc(sx, by - 4, 6, 1, HPAL.wood[5]); rc(sx + 1, by - 3, 4, 1, HPAL.wood[4]); K.line(sx + 3, by - 5, sx + 6, by - 11, HPAL.wood[4]); rc(sx + 5, by - 12, 3, 2, HPAL.iron[4]); px(sx + 5, by - 12, HPAL.iron[5]); }
    for (let i = 0; i < 6; i++) px(40 + i * 2 - (i & 1), by, HPAL.wood[5]); K.tuft(0, by); o.door = 26;
  },
  // ---- the forge: a field forge under an awning, a stone smithy with its great chimney ----
  forge(K, lv, o) {
    const { rc, px } = K, I = HPAL.iron;
    const anvil = (x, y) => { rc(x + 1, y - 3, 4, 3, HPAL.wood[2]); rc(x, y - 6, 7, 2, I[3]); rc(x, y - 6, 7, 1, I[5]); rc(x + 2, y - 4, 3, 1, I[2]); px(x - 1, y - 6, I[4]); };
    if (lv <= 1) {
      K.begin(52, 34); const by = 33; K.post(3, by, 26, HPAL.wood, 2); K.post(46, by, 24, HPAL.wood, 2); K.awning(1, by - 28, 50, 5, '#5c2c24', '#7a3d30');
      K.stone(8, by - 12, 14, 13); rc(10, by - 9, 10, 5, '#1a0f0c'); rc(11, by - 6, 8, 2, '#ff7a2a'); rc(12, by - 7, 5, 1, '#ffd35a'); o.glow.push([15, by - 6, 16, 'coal']); K.stone(11, by - 22, 6, 10); o.smoke.push([14, by - 23]);
      rc(23, by - 8, 7, 5, HPAL.cloth[1]); rc(23, by - 8, 7, 1, HPAL.cloth[3]); K.line(22, by - 6, 20, by - 6, HPAL.wood[4]); rc(24, by - 3, 5, 3, HPAL.wood[2]);
      anvil(33, by); rc(41, by - 4, 6, 4, HPAL.wood[2]); rc(42, by - 4, 4, 1, '#3d6a8a'); rc(41, by - 4, 6, 1, HPAL.wood[4]);
      rc(30, by - 22, 10, 1, HPAL.wood[3]); for (let i = 0; i < 3; i++) { rc(31 + i * 3, by - 21, 1, 5, I[3]); px(31 + i * 3, by - 16, I[5]); } o.door = 30; return;
    }
    K.begin(62, 58); const by = 57, x0 = 5, w = 44, wallH = 24, wy = by - wallH;
    K.stone(x0, wy, w, wallH + 1, HPAL.stone, true); K.lit(x0, wy, w, wallH);
    // the open front: an arch with the fire inside it
    rc(x0 + 5, by - 18, 18, 18, '#140c0c'); rc(x0 + 4, by - 19, 20, 2, HPAL.stone[4]); px(x0 + 4, by - 19, HPAL.stone[1]); px(x0 + 23, by - 19, HPAL.stone[1]); rc(x0 + 4, by - 17, 1, 17, HPAL.stone[4]); rc(x0 + 23, by - 17, 1, 17, HPAL.stone[2]);
    K.stone(x0 + 8, by - 8, 11, 8); rc(x0 + 9, by - 10, 9, 3, '#ff7a2a'); rc(x0 + 11, by - 11, 5, 2, '#ffd35a'); o.glow.push([x0 + 13, by - 9, 22, 'coal']);
    K.door(x0 + 30, by - 14, 7, 14); K.win(x0 + 29, wy + 3, 5, 4);
    K.chim(x0 + 6, wy - 30, 10, 24, HPAL.stone); K.roof(x0 - 3, wy - 15, w + 6, 16, 'slate', 4);
    K.sign(x0 + 39, wy + 2, [[1, 1, I[5]], [2, 1, I[5]], [3, 1, I[5]], [4, 1, I[5]], [5, 1, I[5]], [3, 2, HPAL.wood[1]], [3, 3, HPAL.wood[1]], [3, 4, HPAL.wood[1]]]);
    anvil(x0 + w + 3, by); rc(x0 + w + 2, by - 16, 9, 1, HPAL.wood[3]); for (let i = 0; i < 3; i++) { rc(x0 + w + 3 + i * 3, by - 15, 1, 5, I[3]); px(x0 + w + 3 + i * 3, by - 10, I[5]); }
    K.barrel(x0 - 4, by); rc(x0 + w - 4, by - 4, 6, 4, HPAL.wood[2]); rc(x0 + w - 3, by - 4, 4, 1, '#3d6a8a'); if (lv >= 3) { K.chim(x0 + 30, wy - 24, 7, 14, HPAL.brick, true); K.ivy(x0 + w - 6, wy + 2, 6, 14); }
  },
  // ---- the barracks: a muster yard, a long hall hung with shields, a stone hall with a turret ----
  barracks(K, lv, o) {
    const { rc, px, ri } = K, cols = [['#8c3c27', '#e0d4b8'], ['#35435c', '#c9aa5c'], ['#34682f', '#e0d4b8'], ['#5c2c24', '#c9aa5c']];
    if (lv <= 1) {
      K.begin(56, 34); const by = 33, C = HPAL.cloth;
      for (let r = 0; r < 15; r++) { const hw = round((r + 1) * .9); for (let xx = 40 - hw; xx <= 40 + hw; xx++) px(xx, by - 14 + r, C[xx < 38 - hw * .3 ? 4 : xx > 44 ? 1 : (xx + r) % 6 === 0 ? 2 : 3]); } for (let r = 6; r < 15; r++) { const hw = round((r - 5) * .3); rc(40 - hw, by - 14 + r, hw * 2 + 1, 1, '#15101a'); }
      rc(6, by - 14, 1, 14, HPAL.wood[3]); rc(22, by - 14, 1, 14, HPAL.wood[3]); rc(5, by - 12, 19, 1, HPAL.wood[4]); rc(5, by - 5, 19, 1, HPAL.wood[2]); for (let i = 0; i < 5; i++) K.spear(8 + i * 3, by - 1, 19 + (i & 1));
      K.shield(25, by - 6, cols[0][0], cols[0][1]); K.shield(30, by - 5, cols[1][0], cols[1][1]);
      K.post(51, by, 30, HPAL.wood, 1); o.flag.push([51, by - 29]);
      rc(1, by - 9, 1, 9, HPAL.wood[3]); rc(-1 + 1, by - 7, 3, 1, HPAL.wood[3]); rc(0, by - 12, 3, 4, HPAL.hay[2]); px(1, by - 13, HPAL.hay[1]); o.door = 40; return;
    }
    K.begin(68, lv >= 3 ? 70 : 50); const by = K.H - 1, x0 = 4, w = 56, wallH = 20, wy = by - wallH;
    if (lv >= 3) { K.stone(x0, wy, w, wallH + 1, HPAL.stone, true); } else { K.logs(x0, wy, w, wallH - 2); K.stone(x0, by - 3, w, 4); }
    K.lit(x0, wy, w, wallH); K.door(x0 + 24, by - 15, 10, 15, { two: true }); rc(x0 + 22, by - 17, 14, 2, lv >= 3 ? HPAL.stone[5] : HPAL.beam[3]);
    for (let i = 0; i < 4; i++) { const c = cols[i % 4], sx = x0 + 4 + i * 5 + (i >= 2 ? 30 : 0); K.shield(sx, wy + 6, c[0], c[1]); }
    K.win(x0 + 15, wy + 5, 3, 5); K.win(x0 + 39, wy + 5, 3, 5);
    K.roof(x0 - 3, wy - 15, w + 6, 16, lv >= 3 ? 'slate' : 'wood', 4); K.chim(x0 + w - 12, wy - 22, 5, 12);
    rc(x0 + 26, wy - 19, 6, 5, HPAL.beam[2]); px(x0 + 28, wy - 20, HPAL.beam[3]); px(x0 + 29, wy - 20, HPAL.beam[3]);
    K.post(x0 - 2, by, wallH + 20, HPAL.wood, 1); o.flag.push([x0 - 2, by - wallH - 19]);
    if (lv >= 3) { const tx = x0 + w - 6, tw = 14, tyy = wy - 32; K.stone(tx, tyy, tw, by - tyy, HPAL.stone, true); K.lit(tx, tyy, tw, by - tyy); for (let i = 0; i < 4; i++) rc(tx - 1 + i * 4, tyy - 3, 3, 4, HPAL.stone[i === 0 ? 4 : 3]); rc(tx - 1, tyy, tw + 2, 1, HPAL.stone[5]); K.win(tx + 5, tyy + 8, 3, 6); K.win(tx + 5, tyy + 26, 3, 6); o.flag.push([tx + tw - 2, tyy - 14]); rc(tx + tw - 2, tyy - 14, 1, 12, HPAL.wood[4]); }
    else { K.post(x0 + w + 4, by, wallH + 14, HPAL.wood, 1); o.flag.push([x0 + w + 4, by - wallH - 13]); }
    rc(x0 + w + 1 - (lv >= 3 ? 20 : 0) - 2, by - 5, 1, 5, HPAL.wood[3]); K.barrel(x0 + 6, by); K.tuft(0, by);
  },
  // ---- the watchtower: timber, then timber on stone, then stone with a beacon ----
  tower(K, lv, o) {
    const { rc, px } = K, Wd = HPAL.wood;
    if (lv <= 2) {
      const H = lv === 1 ? 82 : 98; K.begin(30, H); const by = H - 1, top = by - (lv === 1 ? 44 : 58), bH = lv === 2 ? 18 : 0;
      if (bH) { K.stone(5, by - bH, 20, bH + 1, HPAL.stone, true); K.lit(5, by - bH, 20, bH); K.door(11, by - 11, 7, 11); }
      for (const lx of [6, 22]) { rc(lx, top, 2, by - bH - top, Wd[2]); rc(lx, top, 1, by - bH - top, Wd[4]); }
      for (let yy = top + 4; yy < by - bH - 8; yy += 12) { K.line(7, yy, 22, yy + 11, Wd[2]); K.line(22, yy, 7, yy + 11, Wd[3]); rc(6, yy + 11, 18, 1, Wd[3]); }
      for (let yy = top + 2; yy < by - bH; yy += 3) rc(13, yy, 4, 1, Wd[4]); rc(13, top, 1, by - bH - top, Wd[3]); rc(16, top, 1, by - bH - top, Wd[1]);
      rc(2, top - 2, 26, 3, Wd[2]); rc(2, top - 2, 26, 1, Wd[5]); rc(2, top + 1, 26, 1, Wd[0]);
      for (let i = 0; i < 6; i++) rc(3 + i * 5, top - 9, 1, 7, Wd[3]); rc(2, top - 10, 26, 1, Wd[4]); rc(2, top - 6, 26, 1, Wd[2]);
      for (const lx of [3, 26]) rc(lx, top - 20, 1, 11, Wd[3]); K.roof(0, top - 27, 30, 8, lv === 1 ? 'thatch' : 'wood', 6);
      rc(19, top - 6, 4, 4, HPAL.iron[1]); rc(20, top - 7, 2, 1, '#ffb347'); o.fire.push([21, top - 7, 3]); o.glow.push([21, top - 8, 14, 'lamp']); o.door = 15; o.man = [10, top - 1, top - 10, top]; return;
    }
    K.begin(34, 92); const by = 91, x0 = 6, w = 22, top = by - 70;
    K.stone(x0, top, w, by - top + 1, HPAL.stone, true); K.lit(x0, top, w, by - top); K.door(x0 + 7, by - 12, 8, 12); rc(x0 + 6, by - 14, 10, 2, HPAL.stone[5]);
    for (const wy of [by - 30, by - 48]) K.win(x0 + 9, wy, 3, 7);
    K.stone(x0 - 3, top - 6, w + 6, 8, HPAL.stone, true); rc(x0 - 3, top + 2, w + 6, 1, HPAL.stone[0]); for (let i = 0; i < 5; i++) { rc(x0 - 3 + i * 6, top - 11, 4, 5, HPAL.stone[3]); rc(x0 - 3 + i * 6, top - 11, 4, 1, HPAL.stone[5]); rc(x0 - 3 + i * 6 + 3, top - 10, 1, 4, HPAL.stone[1]); }
    rc(x0 + 9, top - 12, 5, 6, HPAL.iron[1]); rc(x0 + 10, top - 13, 3, 1, '#ffb347'); o.fire.push([x0 + 11, top - 13, 5]); o.glow.push([x0 + 11, top - 14, 20, 'lamp']);
    rc(x0 + w + 1, top - 26, 1, 16, HPAL.wood[4]); o.flag.push([x0 + w + 1, top - 26]); K.ivy(x0, by - 26, 6, 26); o.door = x0 + 11; o.man = [x0 + 4, top - 4, top - 11, top + 1];
  },
  // ---- the well ----
  well(K, lv, o) { const { rc, px } = K; K.begin(24, 30); const by = 29; K.stone(4, by - 8, 16, 9); rc(3, by - 9, 18, 2, HPAL.stone[4]); rc(3, by - 9, 18, 1, HPAL.stone[5]); K.post(5, by - 9, 14, HPAL.wood, 2); K.post(17, by - 9, 14, HPAL.wood, 2); K.roof(1, by - 29, 22, 7, 'wood', 5); rc(6, by - 19, 12, 1, HPAL.wood[4]); rc(12, by - 18, 1, 6, HPAL.cloth[2]); rc(10, by - 12, 5, 3, HPAL.wood[3]); rc(10, by - 12, 5, 1, HPAL.iron[3]); px(19, by - 18, HPAL.iron[4]); px(20, by - 17, HPAL.iron[4]); K.tuft(0, by); K.tuft(20, by); o.door = 12; },
  // ---- the healer's round hut, herbs drying at the door ----
  healer(K, lv, o) {
    const { rc, px, ri } = K; K.begin(44, 46); const by = 45, x0 = 7, w = 30, wy = by - 17;
    K.daub(x0, wy, w, 15); K.stone(x0, by - 3, w, 4); for (let i = 0; i <= 6; i++) rc(x0 + i * 5 - (i === 6 ? 1 : 0), wy, 1, 15, HPAL.beam[2]); K.lit(x0, wy, w, 17);
    K.door(x0 + 11, by - 13, 7, 13); K.win(x0 + 22, wy + 4, 4, 5);
    for (let r = 0; r < 24; r++) { const hw = round(3 + r * .72), yy = wy - 21 + r; for (let xx = 22 - hw; xx <= 22 + hw; xx++) { const P = HPAL.thatch, t = r % 6 === 5 ? 1 : 2 + ((hh(xx, r >> 1, 91) * 2.6) | 0); px(xx, yy, P[xx < 22 - hw * .5 ? min(5, t + 1) : xx > 22 + hw * .55 ? t - 1 : t]); } }
    rc(21, wy - 24, 2, 4, HPAL.wood[3]); K.atop(() => K.sh(x0 + 1, wy + 3, w - 2, 2, .3));
    rc(x0 + 2, wy + 4, 8, 1, HPAL.cloth[2]); for (let i = 0; i < 4; i++) { rc(x0 + 2 + i * 2, wy + 5, 1, 3 + (i & 1), HPAL.leaf[2 + (i & 1)]); px(x0 + 2 + i * 2, wy + 8 + (i & 1), ['#e88bd0', '#ffd35a'][i & 1]); }
    rc(x0 + w + 1, by - 5, 6, 5, HPAL.iron[1]); rc(x0 + w + 1, by - 5, 6, 1, HPAL.iron[3]); rc(x0 + w + 2, by - 6, 4, 1, '#74b04e'); o.smoke.push([x0 + w + 4, by - 8]); for (let i = 0; i < 5; i++) K.tuft(ri(0, 5), by); px(3, by - 3, '#e88bd0'); px(5, by - 2, '#ffd35a');
  },
  // ---- the tavern: wide, warm, a mug on its sign ----
  tavern(K, lv, o) {
    const { rc, px } = K; K.begin(66, 60); const by = 59, x0 = 4, w = 56, gH = 18, uH = 14, gy = by - gH, uy = gy - uH;
    K.stone(x0, by - 3, w, 4); K.daub(x0, gy, w, gH - 3); const xs = K.frame(x0, gy, w, gH - 2, 6); K.door(xs[2] + 3, by - 15, 8, 14, { two: true });
    for (const i of [0, 1, 4, 5]) K.win(xs[i] + 3, gy + 5, 4, 6, { box: i === 4 });
    K.daub(x0 - 1, uy, w + 2, uH); const us = K.frame(x0 - 1, uy, w + 2, uH, 6); for (const i of [0, 2, 3, 5]) K.win(us[i] + 3, uy + 4, 4, 5, { shut: '#8c3c27' });
    K.lit(x0 - 1, uy, w + 2, gH + uH); K.atop(() => K.sh(x0, gy, w, 2, .3));
    K.chim(x0 + w - 12, uy - 24, 6, 14, HPAL.brick, true); K.chim(x0 + 8, uy - 22, 5, 12); K.roof(x0 - 4, uy - 17, w + 8, 18, 'tile', 5);
    rc(xs[3] + 6, gy + 1, 6, 1, HPAL.iron[3]); K.sign(xs[3] + 9, gy + 1, [[1, 1, '#e0d4b8'], [2, 1, '#e0d4b8'], [3, 1, '#e0d4b8'], [1, 2, '#c9aa5c'], [2, 2, '#c9aa5c'], [3, 2, '#c9aa5c'], [1, 3, '#c9aa5c'], [2, 3, '#c9aa5c'], [3, 3, '#c9aa5c'], [4, 2, '#e0d4b8'], [5, 2, '#e0d4b8'], [4, 3, '#e0d4b8']]);
    K.lantern(xs[2] - 1, by - 13); K.barrel(x0 + w - 3, by); K.barrel(x0 + w + 2 - 6 + 4, by - 0); rc(x0 + 2, by - 4, 12, 1, HPAL.wood[4]); rc(x0 + 3, by - 3, 1, 3, HPAL.wood[2]); rc(x0 + 12, by - 3, 1, 3, HPAL.wood[2]);
  },
  // ---- a lamp of the road: an iron cage on a tall post ----
  lamp(K, lv, o) { const { rc, px } = K, I = HPAL.iron; K.begin(12, 38); const by = 37; K.stone(3, by - 3, 6, 4); rc(5, by - 30, 2, 27, I[2]); rc(5, by - 30, 1, 27, I[4]); rc(3, by - 31, 6, 1, I[3]); rc(3, by - 37, 6, 6, I[1]); rc(4, by - 36, 4, 4, lv > 0 ? '#ffd98a' : '#1b2231'); rc(5, by - 35, 2, 2, lv > 0 ? '#fff6d8' : '#2b364a'); rc(2, by - 38 + 1, 8, 1, I[3]); px(5, by - 38 + 0, I[4]); if (lv > 0) o.glow.push([6, by - 34, 26, 'lamp']); o.door = 6; },
  // ---- what was here before: the stubs and char of old Hearthhold ----
  ruin(K, lv, o) {
    const { rc, px, ri, R } = K; K.begin(56, 30); const by = 29;
    K.stone(4, by - 4, 46, 5, HPAL.stone, true); for (let i = 0; i < 4; i++) { const sx = 4 + i * 13 + ri(0, 3), sh = ri(5, 16); K.stone(sx, by - sh, ri(4, 7), sh, HPAL.stone, true); }
    K.line(12, by - 4, 26, by - 18, HPAL.ash[1], 2); K.line(30, by - 3, 44, by - 12, HPAL.ash[2], 2); rc(18, by - 2, 16, 2, HPAL.ash[1]); for (let k = 0; k < 16; k++) px(ri(4, 50), by - ri(0, 2), HPAL.ash[ri(1, 3)]);
    K.ivy(4, by - 16, 48, 16); for (let i = 0; i < 6; i++) K.tuft(ri(0, 52), by); o.door = 28;
  },
  // ---- the hearth itself: a cold ring of stones, a campfire, a great fire-bowl. The flame is drawn live ----
  hearth(K, lv, o) {
    const { rc, px, ri } = K; const big = lv >= 3; K.begin(big ? 44 : 34, big ? 30 : lv >= 2 ? 24 : 18); const by = K.H - 1, cx = K.W >> 1, S = HPAL.stone;
    if (big) { K.stone(cx - 18, by - 5, 36, 6, S, true); K.stone(cx - 14, by - 10, 28, 6, S, true); rc(cx - 14, by - 10, 28, 1, S[5]); rc(cx - 9, by - 17, 18, 7, HPAL.iron[1]); rc(cx - 10, by - 18, 20, 2, HPAL.iron[3]); rc(cx - 10, by - 18, 20, 1, HPAL.iron[4]); for (let i = 0; i < 5; i++) rc(cx - 8 + i * 4, by - 16, 1, 6, HPAL.iron[3]); rc(cx - 8, by - 16, 16, 5, '#2a1410'); o.fire.push([cx, by - 17, lv >= 4 ? 13 : 10]); o.glow.push([cx, by - 20, 60, 'fire']); }
    else {
      // (seen a little from above, like everything here: a ring of stones, the ash inside it, and what burns)
      const ring = back => { for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * TAU, far = sin(a) < 0; if (far !== back) continue; const sx = round(cx + cos(a) * 13), sy = by - 5 + round(sin(a) * 4); rc(sx - 2, sy - 2, 4, 4, S[far ? 2 : 3]); rc(sx - 2, sy - 2, 4, 1, S[far ? 4 : 5]); px(sx - 2, sy - 1, S[far ? 3 : 4]); px(sx + 1, sy + 1, S[1]); } };
      ring(true);
      for (let y = -4; y <= 4; y++) { const hw = round(sqrt(1 - (y / 5) * (y / 5)) * 10); rc(cx - hw, by - 5 + y, hw * 2, 1, HPAL.ash[lv ? 2 : 1]); }
      for (let k = 0; k < 16; k++) px(cx - 8 + ri(0, 15), by - 7 + ri(0, 4), HPAL.ash[ri(lv ? 2 : 1, lv ? 4 : 3)]);
      K.line(cx - 7, by - 4, cx + 4, by - 9, HPAL.wood[lv ? 2 : 0], 2); K.line(cx + 6, by - 4, cx - 4, by - 9, HPAL.wood[lv ? 3 : 1], 2); K.line(cx - 2, by - 3, cx + 2, by - 10, HPAL.wood[lv ? 2 : 1], 2);
      if (lv) { px(cx - 1, by - 6, '#ff7a2a'); px(cx + 1, by - 5, '#ffb347'); px(cx - 3, by - 5, '#e2542b'); o.fire.push([cx, by - 6, lv >= 2 ? 7 : 5]); o.glow.push([cx, by - 8, lv >= 2 ? 46 : 34, 'fire']); }
      ring(false);
      if (lv === 1) { const kx = cx + 8, I = HPAL.iron; rc(kx, by - 8, 7, 5, I[1]); rc(kx, by - 8, 7, 1, I[3]); px(kx + 1, by - 7, I[4]); px(kx + 1, by - 6, I[3]); rc(kx + 1, by - 9, 5, 1, I[2]); px(kx + 3, by - 10, I[4]); px(kx + 7, by - 7, I[2]); px(kx + 8, by - 8, I[3]); px(kx - 1, by - 9, I[2]); px(kx, by - 11, I[2]); rc(kx + 1, by - 12, 5, 1, I[2]); px(kx + 6, by - 11, I[2]); rc(kx, by - 3, 7, 1, S[1]); }   // (a kettle, stood on the stones at its edge: 56-fireside.js)
      if (lv >= 2) { K.line(cx - 13, by - 1, cx - 1, by - 20, HPAL.wood[3]); K.line(cx + 13, by - 1, cx + 1, by - 20, HPAL.wood[2]); rc(cx - 2, by - 21, 5, 2, HPAL.wood[4]); rc(cx, by - 19, 1, 6, HPAL.iron[3]); rc(cx - 3, by - 13, 7, 4, HPAL.iron[1]); rc(cx - 3, by - 13, 7, 1, HPAL.iron[3]); px(cx - 3, by - 12, HPAL.iron[4]); }
    }
    o.door = cx;
  },
  // ---- the hall that rises behind the fire when the camp becomes a town: two lots wide ----
  hall(K, lv, o) {
    const { rc, px } = K, keep = lv >= 2; K.begin(126, keep ? 104 : 82); const by = K.H - 1, x0 = 10, w = 106, cx = x0 + (w >> 1), wallH = keep ? 34 : 26, wy = by - wallH;
    if (keep) { K.stone(x0, wy, w, wallH + 1, HPAL.stone, true); } else { K.stone(x0, by - 5, w, 6, HPAL.stone, true); K.logs(x0, wy, w, wallH - 4); }
    K.lit(x0, wy, w, wallH);
    K.gable(cx, wy - 38, w + 4, 38, (x, y, ww, r) => { for (let i = 0; i < ww; i++) { const X = x + i; if (keep) { const cy = y >> 2, off = cy & 1 ? 3 : 0, cxx = (X + off) / 6 | 0; px(X, y, y % 4 === 3 || (X + off) % 6 === 5 ? HPAL.stone[1] : y % 4 === 0 ? HPAL.stone[4] : HPAL.stone[2 + (hh(cxx, cy, 5) < .3 ? 1 : 0)]); } else px(X, y, HPAL.plaster[(hh(X, y, 9) < .12) ? 2 : 3]); } }, keep ? 'slate' : 'wood');
    if (!keep) { for (let i = -3; i <= 3; i++) { const bx = cx + i * 13; const top = wy - 38 + round(abs(i * 13) * 38 / ((w + 4) / 2)) + 2; if (top < wy) rc(bx, top, 2, wy - top, HPAL.beam[2]); } rc(cx - 40, wy - 13, 80, 2, HPAL.beam[2]); rc(cx - 22, wy - 25, 44, 2, HPAL.beam[2]); }
    // the great doors under a carved lintel, tall windows either side, a round window in the gable
    K.door(cx - 9, by - 22, 18, 22, { two: true }); rc(cx - 12, by - 26, 24, 4, HPAL.beam[2]); rc(cx - 12, by - 26, 24, 1, HPAL.beam[4]); for (let i = 0; i < 5; i++) px(cx - 8 + i * 4, by - 24, '#c9aa5c');
    for (const s of [-1, 1]) for (const k of [22, 38]) K.win(cx + s * k - 2, wy + (keep ? 10 : 6), 5, keep ? 12 : 9);
    rc(cx - 4, wy - 24, 8, 8, HPAL.beam[1]); rc(cx - 3, wy - 23, 6, 6, '#1b2231'); px(cx - 2, wy - 22, '#627896'); rc(cx, wy - 23, 1, 6, HPAL.beam[2]); rc(cx - 3, wy - 20, 6, 1, HPAL.beam[2]); o.win.push([cx - 3, wy - 23, 6, 6]);
    for (const s of [-1, 1]) { K.lantern(cx + s * 13 - 1, by - 18); const bx = cx + s * 30; rc(bx, wy - 6, 1, 3, HPAL.iron[3]); }
    o.flag.push([cx, wy - 56]); rc(cx, wy - 56, 1, 16, HPAL.wood[4]);
    if (keep) { for (const s of [-1, 1]) { const tx = s < 0 ? x0 - 8 : x0 + w - 8, tw = 16, ty = wy - 30; K.stone(tx, ty, tw, by - ty + 1, HPAL.stone, true); K.lit(tx, ty, tw, by - ty); for (let i = 0; i < 4; i++) { rc(tx - 1 + i * 5, ty - 4, 3, 5, HPAL.stone[3]); rc(tx - 1 + i * 5, ty - 4, 3, 1, HPAL.stone[5]); } rc(tx - 1, ty, tw + 2, 1, HPAL.stone[5]); K.win(tx + 6, ty + 10, 3, 7); K.win(tx + 6, ty + 34, 3, 7); o.flag.push([tx + (tw >> 1), ty - 18]); rc(tx + (tw >> 1), ty - 18, 1, 14, HPAL.wood[4]); } }
    else { K.chim(x0 + 14, wy - 30, 7, 18); K.chim(x0 + w - 21, wy - 30, 7, 18); }
    K.barrel(x0 + 6, by); K.crate(x0 + w - 12, by, 7); K.tuft(2, by); K.tuft(120, by); o.door = cx;
  },
  // ---- the wall: sharpened logs lashed together, later dressed stone. One picture is one tile wide and repeats ----
  wall(K, lv, o) {
    const { rc, px, R } = K; K.begin(8, 52); const by = 51;
    if (lv >= 2) { K.stone(0, by - 40, 8, 41, HPAL.stone, true); rc(0, by - 40, 8, 1, HPAL.stone[5]); rc(0, by - 46, 5, 6, HPAL.stone[3]); rc(0, by - 46, 5, 1, HPAL.stone[5]); rc(4, by - 45, 1, 5, HPAL.stone[1]); return; }
    for (const [lx, top] of [[0, 46], [4, 43]]) { const Wd = HPAL.wood; rc(lx, by - top + 3, 4, top - 2, Wd[2]); rc(lx, by - top + 3, 1, top - 2, Wd[4]); rc(lx + 3, by - top + 3, 1, top - 2, Wd[0]); rc(lx + 1, by - top + 1, 2, 2, Wd[3]); px(lx + 1, by - top, Wd[4]); px(lx + 1, by - top + 1, Wd[5]); for (let k = 0; k < 4; k++) px(lx + 1 + (R() < .5 ? 1 : 0), by - K.ri(2, top - 6), Wd[1]); }
    rc(0, by - 34, 8, 2, HPAL.cloth[2]); rc(0, by - 34, 8, 1, HPAL.cloth[4]); rc(0, by - 14, 8, 2, HPAL.cloth[1]); rc(0, by - 14, 8, 1, HPAL.cloth[3]);
  },
  // ---- the gate: two great posts, a walk above, and the doors (drawn live, so they can swing) ----
  gate(K, lv, o) {
    const { rc, px } = K; K.begin(40, 64); const by = 63, S = lv >= 2;
    for (const gx of [0, 31]) { if (S) { K.stone(gx, by - 48, 9, 49, HPAL.stone, true); K.lit(gx, by - 48, 9, 48); } else { K.logs(gx, by - 46, 9, 44); rc(gx, by - 46, 9, 46, 'rgba(0,0,0,0)'); for (let i = 0; i < 3; i++) { const lx = gx + i * 3; rc(lx, by - 50, 3, 50, HPAL.wood[2]); rc(lx, by - 50, 1, 50, HPAL.wood[4]); rc(lx + 2, by - 50, 1, 50, HPAL.wood[0]); px(lx + 1, by - 52, HPAL.wood[4]); rc(lx + 1, by - 51, 1, 1, HPAL.wood[5]); } rc(gx, by - 30, 9, 2, HPAL.cloth[2]); rc(gx, by - 12, 9, 2, HPAL.cloth[1]); } }
    rc(-0, by - 40, 40, 4, HPAL.wood[2]); rc(0, by - 40, 40, 1, HPAL.wood[5]); rc(0, by - 37, 40, 1, HPAL.wood[0]); for (let i = 0; i < 8; i++) rc(1 + i * 5, by - 48, 1, 8, HPAL.wood[3]); rc(0, by - 49, 40, 1, HPAL.wood[4]);
    K.roof(-0, by - 63, 40, 9, S ? 'slate' : 'wood', 5); for (const lx of [2, 37]) rc(lx, by - 55, 1, 7, HPAL.wood[3]);
    K.lantern(10, by - 34); K.lantern(27, by - 34); o.gate = [9, by - 36, 22, 36]; o.flag.push([20, by - 63 - 8 + 9]); o.door = 20;
  },
  // ---- the training yard and the fields: low things on the near side of the street (the range and the market: 39-trade-art.js) ----
  yard(K, lv, o) {
    const { rc, px } = K; K.begin(60, 26); const by = 25;
    const dummy = (x) => { rc(x, by - 13, 1, 13, HPAL.wood[3]); rc(x - 3, by - 10, 7, 1, HPAL.wood[3]); rc(x - 2, by - 12, 5, 6, HPAL.hay[2]); rc(x - 2, by - 12, 1, 6, HPAL.hay[3]); rc(x - 1, by - 15, 3, 3, HPAL.hay[1]); rc(x - 2, by - 9, 5, 1, HPAL.cloth[1]); };
    dummy(10); dummy(30); rc(44, by - 12, 1, 12, HPAL.wood[3]); rc(52, by - 12, 1, 12, HPAL.wood[3]); rc(43, by - 11, 11, 1, HPAL.wood[4]); for (let i = 0; i < 3; i++) { rc(45 + i * 3, by - 10, 1, 9, HPAL.wood[4]); rc(45 + i * 3 - 1, by - 7 - (i & 1), 1, 3, HPAL.iron[4]); }
    for (let i = 0; i < 16; i++) px(2 + i * 4 - (i & 1), by, HPAL.dirt[4]); o.door = 20;
  },
  farm(K, lv, o) {
    const { rc, px, ri } = K, wet = lv >= 3; K.begin(64, wet ? 23 : 20); const by = 19, crop = lv % 3;
    // a fenced field (2 on): posts and rails along its back, behind the crop
    if (lv >= 2) { for (let x = 1; x < 64; x += 7) { rc(x, by - 12, 2, 12, HPAL.wood[2]); rc(x, by - 12, 1, 12, HPAL.wood[4]); px(x, by - 13, HPAL.wood[5]); } rc(0, by - 10, 64, 1, HPAL.wood[4]); rc(0, by - 9, 64, 1, HPAL.wood[1]); rc(0, by - 6, 64, 1, HPAL.wood[3]); }
    // (HGAME.draw: the field as a fox has left it, some of the crop lying flat: 68-wildlife.js)
    for (let i = 0; i < 15; i++) { const x = 2 + i * 4; rc(x, by - 1, 3, 2, HPAL.dirt[1 + (i & 1)]); const h = 3 + ri(0, 2) + (crop === 2 ? 3 : 0); if (HGAME.draw && hh(i, 17, 91) < .6) { const c = crop === 1 ? HPAL.hay : HPAL.leaf; rc(x - (i & 1), by - 2, 4, 1, c[crop === 1 ? 1 : 3]); px(x + 3 - (i & 1) * 4, by - 3, c[crop === 1 ? 3 : 4]); px(x + 1, by - 1, c[2]); } else if (crop === 0) { rc(x + 1, by - 1 - h, 1, h, HPAL.leaf[3]); px(x, by - h, HPAL.leaf[4]); px(x + 2, by - h + 1, HPAL.leaf[2]); } else if (crop === 1) { rc(x + 1, by - 1 - h, 1, h, HPAL.hay[1]); rc(x + 1, by - 2 - h, 1, 2, HPAL.hay[3]); px(x, by - 1 - h, HPAL.hay[2]); } else { rc(x + 1, by - 1 - h, 1, h, HPAL.leaf[2]); px(x, by - h + 1, HPAL.leaf[4]); px(x + 2, by - h + 3, HPAL.leaf[3]); px(x + 1, by - 2 - h, '#d9534f'); } }
    rc(60, by - 12, 1, 12, HPAL.wood[3]); rc(57, by - 9, 7, 1, HPAL.wood[3]); rc(58, by - 11, 5, 5, HPAL.cloth[2]); rc(59, by - 14, 3, 3, HPAL.hay[2]); rc(58, by - 15, 5, 1, HPAL.hay[0]); o.door = 30;
    // a watered field (3): a ditch along its front with a sluice board, a bucket left by it
    if (wet) { rc(0, by + 1, 64, 3, HPAL.dirt[1]); rc(0, by + 2, 64, 1, '#3d6a8a'); for (let x = 2; x < 64; x += 5) px(x, by + 2, '#8fc3e0'); rc(0, by + 1, 64, 1, HPAL.dirt[3]); rc(21, by, 2, 4, HPAL.wood[3]); rc(21, by, 2, 1, HPAL.wood[5]); rc(42, by - 3, 4, 4, HPAL.wood[3]); rc(42, by - 3, 4, 1, HPAL.iron[3]); px(43, by - 4, HPAL.iron[4]); }
  },
  // ---- things left out in the wild to be carried home: a broken cart, a fallen camp, an old stack of arms, a seam of ore ----
  site(K, lv, o) {
    const { rc, px, ri } = K, Wd = HPAL.wood, I = HPAL.iron;
    if (lv === 0) { K.begin(40, 22); const by = 21; K.line(2, by - 14, 20, by - 5, Wd[3], 2); rc(10, by - 9, 24, 5, Wd[2]); rc(10, by - 9, 24, 1, Wd[4]); for (let i = 0; i < 6; i++) rc(11 + i * 4, by - 13, 1, 4, Wd[3]); rc(10, by - 14, 22, 1, Wd[4]); for (const wx of [14]) { rc(wx - 4, by - 8, 9, 9, 'rgba(0,0,0,0)'); for (let a = 0; a < 16; a++) { const an = a / 16 * TAU; px(round(wx + cos(an) * 4.4), round(by - 4 + sin(an) * 4.4), Wd[1]); } K.line(wx - 4, by - 4, wx + 4, by - 4, Wd[3]); K.line(wx, by - 8, wx, by, Wd[3]); px(wx, by - 4, I[4]); } K.line(30, by - 4, 37, by, Wd[1], 2); K.sack(22, by - 9); K.crate(27, by - 9, 5); K.barrel(34, by); K.tuft(0, by); K.tuft(5, by); return; }
    if (lv === 1) { K.begin(38, 20); const by = 19, C = HPAL.cloth; for (let r = 0; r < 9; r++) { const hw = round((r + 1) * 1.3); rc(12 - hw, by - 8 + r, hw * 2, 1, C[r < 3 ? 3 : 2]); } K.line(12, by - 12, 4, by, Wd[2]); K.line(3, by - 10, 22, by - 2, Wd[3]); rc(24, by - 1, 8, 2, HPAL.ash[1]); for (let i = 0; i < 5; i++) px(24 + ri(0, 7), by - 2, HPAL.ash[3]); rc(26, by - 3, 4, 2, I[1]); K.sack(33, by); K.crate(16, by, 5); K.tuft(35, by); return; }
    if (lv === 2) { K.begin(34, 24); const by = 23; rc(4, by - 14, 1, 14, Wd[2]); rc(24, by - 14, 1, 14, Wd[2]); rc(3, by - 12, 23, 1, Wd[3]); K.spear(8, by - 1, 20); K.spear(12, by, 14); K.line(15, by - 12, 21, by, I[4]); px(15, by - 13, I[5]); K.shield(26, by - 6, '#5c2c24', '#8b8fa5'); rc(6, by - 3, 6, 3, I[2]); rc(6, by - 3, 6, 1, I[4]); for (let i = 0; i < 4; i++) px(14 + i * 3, by, I[3]); K.ivy(3, by - 13, 24, 12); K.tuft(30, by); return; }
    if (lv === 3) { K.begin(34, 22); const by = 21, S = HPAL.stone; for (const [x, w, h] of [[2, 12, 11], [11, 14, 16], [22, 10, 9]]) { for (let r = 0; r < h; r++) { const ins = round((1 - r / h) * w * .3); rc(x + ins, by - h + r + 1, w - ins * 2, 1, S[r < 2 ? 4 : 2 + ((r + x) % 3 === 0 ? 1 : 0)]); px(x + ins, by - h + r + 1, S[4]); px(x + w - ins - 1, by - h + r + 1, S[1]); } } for (let k = 0; k < 10; k++) { const x = ri(4, 28), y = by - ri(1, 12); rc(x, y, 2, 1, '#c46c45'); px(x, y, '#ffb38a'); } return; }
    K.begin(40, 26); const by = 25; K.stone(2, by - 9, 36, 10, HPAL.stone, true); K.stone(6, by - 18, 9, 10, HPAL.stone, true); K.stone(26, by - 14, 8, 6, HPAL.stone, true); rc(16, by - 12, 9, 12, '#120d1f'); rc(15, by - 13, 11, 1, HPAL.stone[4]); K.ivy(2, by - 18, 36, 14); K.crate(18, by, 5); K.tuft(0, by); K.tuft(36, by);
  }
};
// ---------------- more pictures: the stonecutters' yard, and what grows and lies about on the town plan ----------------
Object.assign(HDRAW, {
  // ---- the stonecutters: a lifting frame over cut blocks; later a lodge of their own stone ----
  mason(K, lv, o) {
    const { rc, px } = K, S = HPAL.stone, Wd = HPAL.wood, block = (x, y, w, h) => { rc(x, y - h + 1, w, h, S[3]); rc(x, y - h + 1, w, 1, S[5]); rc(x, y - h + 1, 1, h, S[4]); rc(x + w - 1, y - h + 2, 1, h - 1, S[1]); rc(x + 1, y, w - 1, 1, S[1]); };
    K.begin(58, lv >= 2 ? 46 : 34); const by = K.H - 1;
    if (lv >= 2) { K.stone(4, by - 20, 28, 21, S, true); K.lit(4, by - 20, 28, 20); K.door(9, by - 13, 7, 13); K.win(21, by - 14, 5, 6); K.roof(1, by - 33, 34, 14, 'slate', 4); K.chim(24, by - 40, 5, 12); }
    else { K.post(5, by, 20); K.post(26, by, 17); K.awning(3, by - 22, 26, 4, '#52515e', '#6d6c7a'); rc(9, by - 6, 12, 2, Wd[3]); rc(10, by - 4, 1, 4, Wd[2]); rc(19, by - 4, 1, 4, Wd[2]); rc(11, by - 9, 6, 3, S[4]); rc(11, by - 9, 6, 1, S[5]); }
    // the shear legs and their rope, a block hanging from them
    K.line(36, by, 44, by - 28, Wd[3], 2); K.line(54, by, 46, by - 28, Wd[2], 2); rc(43, by - 30, 5, 3, Wd[4]); rc(45, by - 27, 1, 11, HPAL.cloth[3]); block(42, by - 10, 8, 6);
    block(34, by, 9, 6); block(44, by, 10, 7); block(38, by - 6, 8, 5); block(lv >= 2 ? 48 : 22, by - (lv >= 2 ? 7 : 0), 7, 5);
    for (let i = 0; i < 9; i++) px(30 + K.ri(0, 26), by, S[K.ri(3, 5)]); K.tuft(0, by); o.door = lv >= 2 ? 12 : 16;
  },
  // ---- trees of the plan, seen a little from above: 0 a round oak, 1 a pine, 2 a bush, 3 a stump, 4 a boulder ----
  tree(K, lv, o) {
    const { rc, px, ri, R } = K, L = HPAL.leaf, Wd = HPAL.wood;
    if (lv === 3) { K.begin(10, 7); rc(2, 2, 6, 4, Wd[2]); rc(2, 1, 6, 2, Wd[4]); rc(3, 1, 4, 1, Wd[5]); px(4, 2, Wd[3]); rc(1, 5, 2, 1, Wd[1]); rc(7, 5, 2, 1, Wd[1]); return; }
    if (lv === 4) { const w = 9 + ri(0, 5), h = 6 + ri(0, 2), S = HPAL.stone; K.begin(w, h); for (let y = 0; y < h; y++) { const ins = round((1 - sin((y + 1) / (h + 1) * PI)) * w * .32); rc(ins, y, w - ins * 2, 1, S[y < 2 ? 4 : y > h - 3 ? 2 : 3]); px(ins, y, S[y < h - 2 ? 5 : 2]); px(w - ins - 1, y, S[1]); } px(2 + ri(0, 3), 2, S[5]); return; }
    if (lv === 2) {   // a bush: as it always was; a small round one; a broad thicket; a tall one; or a dry, thorny one. Many in flower
      const v = ri(0, 9), P = ['', L[1], L[2], L[3], L[4]];
      if (v < 4) { const w = 12 + ri(0, 4); K.begin(w, 9); for (let k = 0; k < 3; k++) { const cx = 3 + k * (w - 6) / 2, r = 3 + (k === 1 ? 1 : 0); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y * 1.5 <= r * r) px(round(cx + x), 5 + y - (k === 1 ? 1 : 0), L[(x + y < -1 ? 3 : x + y > 2 ? 1 : 2)]); } }
      else if (v < 6) { const w = 8 + ri(0, 2); K.begin(w, 7); hBlob(K, w >> 1, 4, 3, P, 1.2); hBlob(K, (w >> 1) - 1, 3, 2, P, 1.2); }
      else if (v < 8) { const w = 19 + ri(0, 5), m = w >> 1; K.begin(w, 13); hBlob(K, 5, 8, 5, P, 1.4); hBlob(K, w - 6, 8, 5, P, 1.4); hBlob(K, m, 6, 6, P, 1.3); hBlob(K, m - 4, 4, 3, P, 1.3); hBlob(K, m + 4, 5, 3, P, 1.3); for (let k = 0; k < w; k++) { const X = ri(1, w - 2), Y = ri(1, 10), c = L[R() < .5 ? 1 : 3]; K.atop(() => px(X, Y, c)); } }
      else if (v === 8) { const h = 13 + ri(0, 3); K.begin(11, h); rc(5, h - 4, 1, 4, Wd[2]); hBlob(K, 5, h - 6, 4, P, 1); hBlob(K, 5, 5, 4, P, 1); hBlob(K, 4, 3, 3, P, 1.1); }
      else { const w = 12 + ri(0, 3); K.begin(w, 9); for (let k = 0; k < 6; k++) { const a = -2.7 + k * .46 + (R() - .5) * .2, n = 4 + ri(0, 3); for (let s = 0; s <= n; s++) px(round(w / 2 + cos(a) * s * 1.2), round(8 + sin(a) * s * .95), Wd[s > n - 2 ? 3 : 2]); } for (let k = 0; k < 7; k++) px(ri(1, w - 2), ri(1, 6), L[ri(2, 3)]); }
      if (v !== 9 && R() < .45) { const F = ['#ffd35a', '#f4efe6', '#e88bd0', '#b98cf0', '#8fc0ff', '#ff9a3c', '#d9534f'][ri(0, 6)], n = v >= 6 && v < 8 ? 6 : 3; for (let k = 0; k < n; k++) { const X = ri(2, K.W - 3), Y = ri(2, K.H - 4); K.atop(() => px(X, Y, F)); } }
      return;
    }
    if (lv === 1) { K.begin(18, 34); const cx = 9; rc(cx - 1, 27, 3, 7, Wd[2]); rc(cx - 1, 27, 1, 7, Wd[4]); for (let t = 0; t < 4; t++) { const y0 = 2 + t * 6, hw0 = 3 + t * 1.6; for (let r = 0; r < 9; r++) { const hw = round(1 + (hw0 - 1) * r / 8); for (let x = -hw; x <= hw; x++) px(cx + x, y0 + r, L[x < -hw * .3 ? 2 : x > hw * .45 ? 0 : 1]); if (r === 8) for (let x = -hw; x <= hw; x += 2) px(cx + x, y0 + 9, L[0]); } } px(cx, 1, L[2]); return; }
    const w = 24 + ri(0, 6), h = 30 + ri(0, 4), cx = w >> 1, cr = (w >> 1) - 1; K.begin(w, h);
    rc(cx - 2, h - 10, 4, 10, Wd[2]); rc(cx - 2, h - 10, 1, 10, Wd[4]); rc(cx + 1, h - 10, 1, 10, Wd[0]); px(cx - 3, h - 1, Wd[2]); px(cx + 2, h - 1, Wd[1]);
    for (const [ox, oy, r] of [[0, 0, cr], [-cr * .45, cr * .35, cr * .7], [cr * .5, cr * .3, cr * .68], [0, -cr * .3, cr * .75]]) { const ccx = cx + ox, ccy = cr + 1 + oy; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y * 1.25 > r * r) continue; const X = round(ccx + x), Y = round(ccy + y), d = (x + y) / r; px(X, Y, L[d < -.75 ? 4 : d < -.2 ? 3 : d > .7 ? 1 : 2]); } }
    for (let k = 0; k < w * 1.2; k++) { const X = ri(2, w - 3), Y = ri(2, cr * 2 - 2); K.atop(() => px(X, Y, L[R() < .5 ? 1 : 3])); } K.atop(() => K.sh(0, cr * 2 - 2, w, 3, .25));
  }
});
// ---- the pile by the fire, before there is a store: a marker stake, then logs, then stone and sacks ----
HDRAW.pile = function (K, lv, o) {
  const { rc, px } = K, Wd = HPAL.wood, S = HPAL.stone; K.begin(26, 14); const by = 13;
  rc(2, by - 8, 1, 9, Wd[3]); rc(3, by - 8, 4, 3, '#d9532f'); px(3, by - 8, '#ffd35a');
  for (let i = 0; i < 7; i++) px(5 + K.ri(0, 18), by, HPAL.dirt[K.ri(2, 4)]);
  if (lv >= 1) K.logpile(8, by, 3, lv >= 2 ? 3 : 2);
  if (lv >= 2) { for (const [x, w, h] of [[17, 5, 3], [20, 5, 4], [18, 4, 2]]) { rc(x, by - h + 1, w, h, S[3]); rc(x, by - h + 1, w, 1, S[5]); px(x + w - 1, by, S[1]); } }
  if (lv >= 3) { K.sack(21, by - 4); K.crate(9, by - 7, 5); }
  o.door = 12;
};
// ---------------- little pictures for the top bar: what the town keeps ----------------
const HICON = {};
function hearthIcons() {
  HICON.wood = spr(['........', '.wWWWWw.', 'wWooooWd', 'wWoWWoWd', 'wWooooWd', '.dddddd.', '........'], { w: '#a8845c', W: '#8a6644', o: '#553a27', d: '#3d2a1e' });
  // (6.6: stone a rough-hewn block, warm and sandy with a crack through it; iron a bar of blue metal. They used to be two
  // small grey mounds, read for each other in every price)
  HICON.stone = spr(['........', '.TTTTT..', 'TTTTTTs.', 'FFFcFFFs', 'FFFFcFFs', 'FFcFFFFs', '.ssssss.'], { T: '#e2d6bd', F: '#b09f82', c: '#6b5c46', s: '#5c4f3d' });
  HICON.food = spr(['...g....', '..rRg...', '.rRRRr..', '.rRRRRr.', '.rRRRdr.', '..rrdd..', '........'], { g: '#74b04e', r: '#e2684f', R: '#c9423a', d: '#8f2f36' });
  HICON.iron = spr(['........', '........', '..hhhh..', '.hHHHHd.', 'IiIIIIdd', 'dddddddd', '........'], { h: '#b9d4f4', H: '#7fa6d8', I: '#4f78b0', i: '#9cc0ec', d: '#253756' });
  HICON.ember = spr(['...y....', '..yYy...', '..yYYy..', '.yYoYy..', '.yoooy..', '..yoy...', '........'], { y: '#ff8a3d', Y: '#ffd35a', o: '#fff1a8' });
  // what is carried in the arms, on the way to the store
  HCARRY.wood = { icon: spr(['........', '.wWWWWw.', 'wWoooWWd', '.wWWWWd.', 'wWWooWWd', '.dWWWWd.', '..dddd..', '........'], { w: '#a8845c', W: '#8a6644', o: '#553a27', d: '#3d2a1e' }) };
  HCARRY.stone = { icon: spr(['........', '..sSSs..', '.sSSSSd.', '.sSsSSd.', '.sSSSSd.', '.sddddd.', '........', '........'], { s: '#a9a8b3', S: '#8c8b97', d: '#52515e' }) };
  HCARRY.food = { icon: spr(['..r.g...', '.rRgGg..', '.bbbbbb.', 'bBbBbBbb', 'bbBbBbbd', '.bBbBbd.', '..bbbd..', '........'], { r: '#e2684f', R: '#c9423a', g: '#74b04e', G: '#9bcc68', b: '#a8845c', B: '#8a6644', d: '#553a27' }) };
  HICON.folk = spr(['..hhh...', '..sss...', '.ccccc..', '.ccccc..', '..c.c...', '..b.b...', '........'], { h: '#6b4a2f', s: '#e9b999', c: '#c9b998', b: '#3d2a1e' });
  // the people of the town: eight looks (SK 20 to 27), plain working clothes in the colours of earth and dye
  const heads = [
    [['..hhh..', '.hhhhh.', 'hhssshh', 'hhsssys', '.hsssss', '..sss..'], '#6b4a2f'], [['.hhhhh.', 'hhhhhhh', 'hsssssh', '.ssssys', '.ssssss', '..sss..'], '#2a2019'],
    [['..ccc..', '.ccccc.', 'ccccccc', '.ssssys', '.ssssss', '..sss..'], '#8c3c27'], [['.hhhh..', 'hhhhhh.', 'hhsssh.', 'hsssys.', 'hssssss', 'h.sss..'], '#c9a44a'],
    [['..hhh..', '.hhhhh.', '.sssss.', '.sssys.', '.sbbbs.', '..bbb..'], '#514c62'], [['.ccccc.', 'ccccccc', 'cssssc.', '.sssys.', '.sssss.', '..sss..'], '#35435c'],
    [['...h...', '.hhhhh.', 'hhsssh.', '.sssys.', '.sssss.', '..sss..'], '#3d2a1e'], [['.hhhhh.', 'hhhhhhh', 'hhssshh', 'hssssys', 'hhsssss', 'hh.ss..'], '#8a6644']
  ];
  const cloth = [['#8e7d62', '#ad9b7c', '#6e604b', '#c9aa5c'], ['#5f7a52', '#78966a', '#465c3d', '#e0d4b8'], ['#7a5a3a', '#96724c', '#5a4028', '#c9aa5c'], ['#6d6c7a', '#8c8b97', '#52515e', '#e0d4b8'], ['#8c5a4a', '#a8725f', '#6b4236', '#e0d4b8'], ['#4f6a7a', '#688596', '#3a5060', '#c9aa5c'], ['#96824a', '#b09c62', '#746436', '#5c2c24'], ['#6a5270', '#846a8a', '#503c56', '#e0d4b8']];
  const skinT = ['#e9b999', '#c98a64', '#d9a682', '#a87050'];
  heads.forEach(([rows, hair], i) => {
    const c = cloth[i], sk = skinT[i % 4];
    SK[20 + i] = folk(rows, { h: hair, c: hair, s: sk, y: '#1d131b', b: hair }, -3, -6, { C: c[0], c: c[1], d: c[2], e: c[3], b: '#4a3220' }, LIMBS('#4a4234', '#352f25', '#231c16', c[1], c[2], sk, '#a87050'));
  });
  hWorksIcons(); hUiIcons();
}
