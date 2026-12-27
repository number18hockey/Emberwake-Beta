// ============================================================
//  THE HEARTH: an eye you can trust (brief 6.9, and the camera's half of 6.2).
//  The view follows the warden on the game's own clock: a step each tick (hCamTick, from hearthStep), drawn between
//  where it stood the tick before and where it stands now (14-view.js hCamStep), so it eases the same at 30, 60 or 120
//  frames a second, and keeps up at 3x as the warden does. When the warden stops, the lead ahead of them comes back
//  quickly and the view settles at once (within half a pixel of the screen it stops dead), so a click lands on what was
//  under the pointer. A known threat near (the great foe whose bar is up, a stronghold whose horn has gone) draws the
//  view toward it and up past the bars across the top of the screen, the warden always kept well inside it.
//  On foot the wheel goes out to one pixel of the screen for each of the world; the command view keeps its own rule.
//  No square of ground is ever seen bare: a wider view waits until its ground is painted, a view set down somewhere
//  new has its ground painted first, and a square painted again (the fire's light grew) keeps its old picture until the
//  new one is whole (10-country.js hChunk).
//    hCamTick    a tick of the view            hCamAim    where it wants to be       hCamThreat  the lean toward a threat
//    hCamZoom    the wheel out, once its ground is painted                            hCamWarm    the ground of a view, painted
//  The numbers: BALANCE_CONFIG.cam
// ============================================================
const hCamK = () => BALANCE_CONFIG.cam;
// the step the zoom goes in: whole on a computer, so that its pixels stay crisp; cam.zoom.fine on a phone (7.1)
const hZoomStep = () => mobileDevice ? hCamK().zoom.fine : 1;
// the zoom the screen asks for: about cam.zoom.px pixels of the world from top to bottom, and never less than 2; but
// (7.1) never so close that the screen's width shows less than cam.zoom.across of the world: a phone held upright showed
// 180 pixels of country across, the warden filling a third of it
const hPlanBase = () => {
  const Z = hCamK().zoom, st = hZoomStep(), byH = max(2, round(VS.H / Z.px)), byW = max(Z.min, mobileDevice ? floor(VS.W / Z.across / st) * st : round(VS.W / Z.across));
  return min(byH, byW);
};
// how much of the world a view at zoom Z takes in
const hCamView = Z => [VS.W / Z, VS.H / Z];

// ---------------- a tick of the view ----------------
// On foot it eases toward where it wants to be. From above (TAB) it is moved by hand, a frame at a time (14-view.js).
// TOWN.cpx, cpy: where it stood the tick before, so that a frame is drawn between the two
function hCamTick() {
  const Tn = TOWN, u = HU.cmd, K = hCamK(); Tn.cpx = Tn.camX; Tn.cpy = Tn.camY; if (!u || !HS || Tn.cmdv) return;
  const Z = hPlanZoom(), [vw, vh] = hCamView(Z), free = !UI.open && !G.dialog; let jump = !isFinite(Tn.cpx);
  if (hFollowCam()) Tn.snap = 0;   // (5.3: the eye on one of the town, from TOWN > PEOPLE: 92-people.js)
  else {
    const pov = hPovOf(); if (Tn.snap || pov === 'centre') HFEEL.lx = HFEEL.ly = 0;   // (and the lead ahead of the way you go: 27-feel.js)
    const [tx, ty] = hCamAim(u, vw, vh, Z, free);
    if (Tn.snap) { Tn.camX = tx; Tn.camY = ty; Tn.snap = 0; jump = true; hCamWarm(tx, ty, vw, vh, Infinity); }   // (set down somewhere new: the ground there is painted before it is seen)
    else if (pov === 'centre') { Tn.camX = tx; Tn.camY = ty; }   // (CENTRED, the first point of view: the view goes where the warden goes, step for step, and never drifts after them. 63-calm.js)
    else {
      const k = hypot(u.x - u.px, u.y - u.py) < K.stillV ? K.still : K.ease; Tn.camX += (tx - Tn.camX) * k; Tn.camY += (ty - Tn.camY) * k;
      if (abs(tx - Tn.camX) * Z < K.settle && abs(ty - Tn.camY) * Z < K.settle) { Tn.camX = tx; Tn.camY = ty; }   // (there: no creeping on by less than a pixel)
    }
  }
  const C = HC; Tn.camX = clamp(Tn.camX, C.x0 + vw / 2, C.x0 + C.W - vw / 2); Tn.camY = clamp(Tn.camY, C.y0 + vh / 2, C.y0 + C.H - vh / 2);
  if (jump || hypot(Tn.camX - Tn.cpx, Tn.camY - Tn.cpy) > vw) { Tn.cpx = Tn.camX; Tn.cpy = Tn.camY; }   // (a jump, not a step: it is not drawn sliding there)
}
// where the view wants to be: on the warden, a little above their feet; ahead of the way they go (27-feel.js); leaning
// toward the pointer (held while it is on a building: 92-people.js hLeanPt); and toward a threat near. With a building
// in hand (2.7: build.place.camStill) it holds still: where it stood when the building was taken up (TOWN.stillAt, from
// the warden), moving only as the warden does (6.9: it slid back from its lean for half a second, and a spot that read
// PUT IT HERE turned red under a mouse that had not moved)
function hCamAim(u, vw, vh, Z, free) {
  const Tn = TOWN, still = Tn.place && BALANCE_CONFIG.build.place.camStill;
  if (!still) Tn.stillAt = null; else { if (!Tn.stillAt || Tn.snap) Tn.stillAt = Tn.snap ? [0, -12] : [Tn.camX - u.x, Tn.camY - u.y]; return [u.x + Tn.stillAt[0], u.y + Tn.stillAt[1]]; }
  // (the point of view, 63-calm.js: CENTRED keeps the warden in the middle, wherever they go, and nothing pulls the view
  // off them; AHEAD looks a little ahead of the way they go, and toward a threat near; FREE leans toward the pointer too)
  const pov = hPovOf(); if (pov === 'centre') return [u.x, u.y - 12];
  const [lx, ly] = Tn.snap ? [0, 0] : hFeelLead(u, vw, vh, free), lean = mobileDevice || !free || pov !== 'free' ? 0 : 1, P = hLeanPt();
  const bx = lx + clamp((P[0] / VS.W - .5) * 2, -1, 1) * vw * .1 * lean, by = ly - 12 + clamp((P[1] / VS.H - .5) * 2, -1, 1) * vh * .1 * lean;
  const [ox, oy] = Tn.snap || !free ? [bx, by] : hCamThreat(u, vw, vh, Z, bx, by);
  return [u.x + ox, u.y + oy];
}
// (6.9) a known threat near, and where it stands: the great foe whose bar is up (28-witch.js hBossLook), or else the
// middle of a stronghold whose horn has gone, with the warden at its walls (51-siege.js hSiegeAt: from the horn, before the
// siege's plate is up). null: none
function hCamThreatAt() {
  const b = HWITCH.boss; if (b && hAlive(b)) return [b.x, b.y];
  const N = hSiegeAt(false); return N ? [N[1].x, N[1].y] : null;
}
// (6.9) how far from the warden the view stands, leaning toward a threat (bx, by: how far it stands without one). It
// goes `k` of the way toward the threat, aimed so that the threat stands in the middle of what the bars across the top
// of the screen leave; but never so far that the warden comes nearer the sides than `side` of the width, lower than
// `low` of the height from the bottom, or up under the bars
function hCamThreat(u, vw, vh, Z, bx, by) {
  const K = hCamK().threat, p = hCamThreatAt(); if (!p) return [bx, by];
  const ui = VS.ui || 1, cover = K.top * ui / Z, hx = vw * (.5 - K.side), lo = -vh * (.5 - K.low), hi = max(lo, (VS.H / 2 - (K.top + K.pad) * ui) / Z);
  return [clamp(lerp(bx, p[0] - u.x, K.k), -hx, hx), clamp(lerp(by, p[1] - u.y - cover / 2, K.k), lo, hi)];
}

// ---------------- the wheel ----------------
// (6.9) in, at once: what a closer view takes in is painted already. Out, once the ground the wider view takes in is
// painted (TOWN.zoomW: the step it waits to take, and the frames it has waited)
function hPlanWheel(d) {
  const Tn = TOWN, Z = hCamK().zoom, base = hPlanBase(), from = Tn.zoomW ? Tn.zoomW.d : Tn.zoomD; hPlanZoomTo(clamp(from - sign(d) * hZoomStep(), Z.min - base, Z.up));
}
// the zoom set `to` steps from its base: nearer at once, further once its ground is painted
function hPlanZoomTo(to) { const Tn = TOWN; if (to >= Tn.zoomD) { Tn.zoomD = to; Tn.zoomW = null; } else if (!Tn.zoomW || Tn.zoomW.d !== to) Tn.zoomW = { d: to, n: 0 }; }
// (7.1) two fingers on the country: spread apart they bring it nearer, brought together they show more of it. k: how far
// apart they are now, as a share of where they came down; d0: the zoom's step when they did. A step of the zoom for each
// cam.zoom.pinch of spread (14-main/3-touch.js follows the fingers)
function hPlanPinch(k, d0) {
  const Z = hCamK().zoom, st = hZoomStep(), base = hPlanBase(), per = Math.log(1 + Z.pinch), n = k >= 1 ? floor(Math.log(k) / per) : -floor(Math.log(1 / max(k, .01)) / per);
  hPlanZoomTo(clamp(round((d0 + n * st) / st) * st, Z.min - base, Z.up));
}
// a frame of the wheel's wait (14-view.js, before the frame's zoom is read)
function hCamZoom() {
  const Tn = TOWN, W = Tn.zoomW, K = hCamK(), want = hFovK();
  // (9.2) the FIELD OF VIEW in effect, TOWN.fovK, follows the setting in the same way: nearer at once, further once the
  // ground the wider view takes in is painted (a bar drawn along asks for a wider view many times a second; and a view
  // that wide takes in a hundred squares, so it waits three times as long as a step of the wheel may)
  if (!Tn.fovK || want >= Tn.fovK || Tn.snap) { Tn.fovK = want; Tn.fovN = 0; }
  else { const was = Tn.fovK; Tn.fovK = want; const [vw, vh] = hCamView(hPlanZoom()); Tn.fovK = was; if (hCamWarm(Tn.camX, Tn.camY, vw + K.pad, vh + K.pad, K.warm) || (Tn.fovN = (Tn.fovN | 0) + 1) > K.wait * 3) { Tn.fovK = want; Tn.fovN = 0; } }
  if (!W) return;
  const was = Tn.zoomD; Tn.zoomD = W.d; const [vw, vh] = hCamView(hPlanZoom()); Tn.zoomD = was;
  if (hCamWarm(Tn.camX, Tn.camY, vw + K.pad, vh + K.pad, K.warm) || ++W.n > K.wait) { Tn.zoomD = W.d; Tn.zoomW = null; }
}
// (6.9) the squares of ground under a view of vw by vh about (x, y), painted now if they are not, `most` of them at
// most. Says whether all of them are ready (none missing, none waiting to be painted again)
function hCamWarm(x, y, vw, vh, most) {
  const C = HC; if (!C.k) return true; let left = most, ok = true;
  const i0 = max(0, floor((x - vw / 2 - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((x + vw / 2 - C.x0) / 256)), j0 = max(0, floor((y - vh / 2 - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((y + vh / 2 - C.y0) / 256));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const ch = C.chunks.get(j * 64 + i); if (ch && ch.row >= 256 && !ch.stale) continue;
    if (left <= 0) { ok = false; continue; } left--; const n = hChunk(i, j, 2); if (!n || n.row < 256 || n.stale) ok = false;
  }
  return ok;
}
