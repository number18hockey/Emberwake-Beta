// How much of a figure can be seen on the picture (tests/hearth/sight.py): the frame is drawn with it and again without
// it (nothing else changed, not a tick between), and of the pixels its own picture covers on the screen, the share where
// the two frames differ is how much of it shows. Under a tree that is not faded, or behind another, that share falls.
// The world alone: the screen's own panels lie over it, and one who stands behind the task's scroll is hidden by no leaf.
// __vis(unit, threshold) -> [share seen, pixels of its picture on the screen]
(() => {
  if (window.__vis) return 1;
  const _d = hUnitDraw;
  window.__hide = null;
  window.hUnitDraw = function (c, u, ...a) { if (u === window.__hide) return; return _d(c, u, ...a); };
  const grab = () => ctx.getImageData(0, 0, cv.width, cv.height).data;
  window.__vis = (q, thr) => {
    const hud = drawTownHud; drawTownHud = () => {}; G.shake = 0; render(1); const A = grab(); window.__hide = q; render(1); const B = grab(); window.__hide = null; drawTownHud = hud; render(1);
    const L = q.look; if (!L) return [0, 0]; const fr = hFrameOf(q), s = hFigure(L, fr[0], fr[1], false), m = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data;
    const Z = TOWN.z, al = TOWN.al, X = Math.round(lerp(q.px, q.x, al)), Y = Math.round(lerp(q.py, q.y, al) - (q.fly ? 18 : 0)), W = cv.width, H = cv.height; let n = 0, seen = 0;
    for (let sy = 0; sy < s.cv.height; sy++) for (let sx = 0; sx < s.cv.width; sx++) {
      if (m[(sy * s.cv.width + sx) * 4 + 3] < 128) continue; const wx = X + (q.face < 0 ? s.ox - sx - 1 : sx - s.ox), wy = Y + sy - s.oy;
      const px = Math.floor((wx + .5 - TOWN.vl) * Z), py = Math.floor((wy + .5 - TOWN.vt) * Z); if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const i = (py * W + px) * 4; n++; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > thr) seen++;
    }
    return [n ? +(seen / n).toFixed(3) : 0, n];
  };
  // __own(unit, threshold) -> [share, pixels]: of the pixels its own picture covers on the screen, the share drawn in its
  // own colours (within the threshold): by day, in the open, all of them; under a tree that covers it, few
  window.__own = (q, thr) => {
    G.shake = 0; render(1); const A = grab(), L = q.look; if (!L) return [0, 0]; const fr = hFrameOf(q), s = hFigure(L, fr[0], fr[1], q.flash > 2 && !q.dead), m = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data;
    const Z = TOWN.z, al = TOWN.al, X = Math.round(lerp(q.px, q.x, al)), Y = Math.round(lerp(q.py, q.y, al) - (q.fly ? 18 : 0)), W = cv.width, H = cv.height; let n = 0, own = 0;
    for (let sy = 0; sy < s.cv.height; sy++) for (let sx = 0; sx < s.cv.width; sx++) {
      const j = (sy * s.cv.width + sx) * 4; if (m[j + 3] < 250) continue; const wx = X + (q.face < 0 ? s.ox - sx - 1 : sx - s.ox), wy = Y + sy - s.oy;
      const px = Math.floor((wx + .5 - TOWN.vl) * Z), py = Math.floor((wy + .5 - TOWN.vt) * Z); if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const i = (py * W + px) * 4; n++; if (Math.abs(A[i] - m[j]) + Math.abs(A[i + 1] - m[j + 1]) + Math.abs(A[i + 2] - m[j + 2]) <= thr) own++;
    }
    return [n ? +(own / n).toFixed(3) : 0, n];
  };
  return 1;
})()
