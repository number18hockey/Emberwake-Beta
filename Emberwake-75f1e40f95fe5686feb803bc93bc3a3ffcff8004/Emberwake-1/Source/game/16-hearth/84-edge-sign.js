// ============================================================
//  THE HEARTH: an arrow at the screen's edge
//  Toward something that is off the screen, kept clear of every card and plate: the task's (69-first-hour.js hGoalArrow),
//  a raid's twist and a friend's (98-together.js) draw the same.
// ============================================================
// (sx, sy: where the thing is, in the ui's pixels; L its words, in colour col). Gives where its point and its words stood,
// { tip, lab, a }: lab null where the words found no room (8.14: kept off the cards, the plates and `off`)
function hEdgeSign(c, uw, uh, sx, sy, col, L, off) {
  const R = (TOWN.hudR || []).concat(off || []), cx = uw / 2, cy = uh / 2, a = atan2(sy - cy, sx - cx), m = 24, b = .5 + .5 * sin(performance.now() / 260); let tx = clamp(sx, m, uw - m), ty = clamp(sy, m + 24, uh - m - 44);
  // (8.14: an arrow that would stand on a card or a plate (the task's card in the corner, the map) moves along the edge
  // of the screen to the nearest place clear of them, still pointing the same way)
  const T = touchRects(), onHud = (x, y) => R.some(r => x > r[0] - 10 && x < r[0] + r[2] + 10 && y > r[1] - 10 && y < r[1] + r[3] + 10) || T.some(r => x > r[0] - 8 && x < r[0] + r[2] + 8 && y > r[1] - 8 && y < r[1] + r[3] + 8);   // (T: a touch screen's own buttons)
  if (onHud(tx, ty)) { let at = null; for (let d = 8; d < uw + uh && !at; d += 8) for (const [x, y] of [[tx + d, ty], [tx - d, ty], [tx, ty + d], [tx, ty - d]]) if (!at && x >= m && x <= uw - m && y >= m + 24 && y <= uh - m - 44 && !onHud(x, y)) at = [x, y]; if (at) [tx, ty] = at; }
  c.save(); c.translate(tx, ty); c.rotate(a); c.fillStyle = HUI.ink; c.beginPath(); c.moveTo(10 + 2 * b, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(8 + 2 * b, 0); c.lineTo(-4, -6); c.lineTo(-1, 0); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore();
  const w = max(...L.map(l => textW(l))) + 8, bh = L.length * 9 + 2; let lx = clamp(round(tx - w / 2), 2, uw - w - 2), ly = round(ty + (sy > cy ? -13 - bh : 13));
  // (6.3: on a touch screen, the words clear of the stick and the buttons: along the edge, or to the arrow's other side.
  // 8.14: and clear of every card and plate on the screen (the task, a building's card, a question); with no room clear of
  // them, the arrow points alone)
  const clear = (x, y, ww, hh) => touchClear(x, y, ww, hh) && !R.some(r => x < r[0] + r[2] && x + ww > r[0] && y < r[1] + r[3] && y + hh > r[1]);
  if (!clear(lx, ly, w, bh)) { let at = null; for (const yy of [ly, round(ty - 13 - bh), round(ty + 13)]) for (let d = 0; d <= uw && !at; d += 8) for (const xx of [lx + d, lx - d]) if (!at && xx >= 2 && xx <= uw - w - 2 && yy >= 2 && yy <= uh - bh - 2 && clear(xx, yy, w, bh)) at = [xx, yy]; if (!at) return { tip: [tx, ty], lab: null, a }; [lx, ly] = at; }
  c.fillStyle = 'rgba(13,10,20,.72)'; c.fillRect(lx, ly, w, bh); L.forEach((l, i) => drawText(c, l, lx + 4, ly + 2 + i * 9, col)); return { tip: [tx, ty], lab: [lx, ly, w, bh], a };
}
