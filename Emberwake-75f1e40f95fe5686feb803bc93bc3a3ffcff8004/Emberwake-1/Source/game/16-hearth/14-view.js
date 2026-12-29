// ============================================================
//  THE HEARTH: the world on the screen.
//  Everything is seen from above and a little to the south: the ground lies flat, and whatever stands on it
//  (buildings, trees, people, beasts) is drawn upright, the further things first, so the nearer cover them.
//    hearthRenderOver   a frame: the ground, what stands, what flies, the night and its lights, the marks over heads
//    hCamStep           where the view is drawn: between its last two ticks' places (it follows the warden on the
//                       game's clock: 82-camera.js); in the command view (TAB) it is free, moved by hand
//    hTownList          the town's part of what stands        hThingsList   the country's: trees, crags, what can be gathered
// ============================================================
function hCamStep(vw, vh, free, al) {
  const Tn = TOWN, C = HC, u = HU.cmd, Z = Tn.z || 2, now = performance.now(), f = clamp((now - (Tn.camT || now)) * .06, 0, BALANCE_CONFIG.cam.panMost); Tn.camT = now;   // (f: the 60ths of a second since the last frame drawn)
  if (Tn.cmdv) {
    // (from above: the keys move the view 13 pixels of the screen a 60th of a second, whatever the frames; the right button drags it)
    if (free) { const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); Tn.camX += kx * 13 / Z * f; Tn.camY += ky * 13 / Z * f; }
    const D = Tn.drag; if (D) { if (mouse.r && free) { Tn.camX = D.cx - (mouse.x - D.x) / Z; Tn.camY = D.cy - (mouse.y - D.y) / Z; } else Tn.drag = null; }
    if (u) { Tn.camX = clamp(Tn.camX, u.x - 520, u.x + 520); Tn.camY = clamp(Tn.camY, u.y - 300, u.y + 300); }   // (a commander sees the field they stand on, not the whole country)
    Tn.camX = clamp(Tn.camX, C.x0 + vw / 2, C.x0 + C.W - vw / 2); Tn.camY = clamp(Tn.camY, C.y0 + vh / 2, C.y0 + C.H - vh / 2); Tn.cpx = Tn.camX; Tn.cpy = Tn.camY;
  } else if (Tn.snap && u) hCamTick();   // (set down somewhere new, and no tick yet since: it is put there now)
  if (Z < (Tn.camZ || Z)) hCamWarm(Tn.camX, Tn.camY, vw, vh, Infinity);   // (6.9: wider than the last frame, the command view or the window grown: its ground first)
  Tn.camZ = Z;
  const x = isFinite(Tn.cpx) ? lerp(Tn.cpx, Tn.camX, al) : Tn.camX, y = isFinite(Tn.cpy) ? lerp(Tn.cpy, Tn.camY, al) : Tn.camY;
  return [clamp(x, C.x0 + vw / 2, C.x0 + C.W - vw / 2), clamp(y, C.y0 + vh / 2, C.y0 + C.H - vh / 2)];
}
// how far the fire's light reaches (less while it burns low), and whether somebody stands in it: the wolves of the first
// night never come into it (69-first-hour.js)
const hFireGlow = () => !HS || !HS.fire ? 0 : HS.low ? 50 : 84 + 24 * HS.fire;
const hInGlow = o => hypot(o.x - hMid(), o.y - HPLAN.fire) < hFireGlow();
// the town's part of what stands: [y, 2, fn] for each thing, and its lights
function hTownList(list, lights, shine, x0, x1) {
  const S = HS, mid = hMid(), reach = hReach();
  for (const key in S.ruins) if (!S.lots[key]) { const i = hKeyI(key), mx = hLotPx(i); if (mx >= x0 && mx <= x1 && !(hWallLv() && hWallOn(hRuinBox(key), BALANCE_CONFIG.build.wall.small).length)) hLotList(list, lights, shine, key, abs(i) <= reach); }   // (the old walls where the street's plots were: not one the town's own wall stands on now)
  if (mid > x0 && mid < x1) { const s = hHearthSpr(); list.push([HPLAN.fire, 2, () => { ctx.drawImage(s.cv, mid - s.ax, HPLAN.fire - s.h); if (S.fire && !S.low) hSmoke(ctx, mid, HPLAN.fire - s.h - 3, 3); }]); }
  if (S.fire) {
    lights.push([mid, HPLAN.fire - 6, hFireGlow() * hHearthBreath(), 0]);
    list.push([HPLAN.fire + 5, 2, () => { const s = hearthSprite('pile', hPileLv(), 0); ctx.drawImage(s.cv, mid - 30 - s.ax, HPLAN.fire + 5 - s.h); }]);
    hTierStdList(list, lights, x0, x1);   // (the town's standard, by what it is: 45-tiers.js)
    for (const sg of [-1, 1]) { const lx = round(hGateX(sg) - sg * 8), s = hearthSprite('lamp', S.low ? 0 : 1, 0); if (lx < x0 || lx > x1) continue; list.push([HPLAN.n + 2, 2, () => ctx.drawImage(s.cv, lx - s.ax, HPLAN.n + 2 - s.h)]); if (!S.low) { lights.push([lx, HPLAN.n - 30, 40]); shine.push([s, lx - s.ax, HPLAN.n + 2 - s.h]); } }
    if (typeof hWallList === 'function') hWallList(list, lights, x0, x1);
    hNightList(list, lights, x0, x1);   // (torches at the drill yard while recruits drill after dark: 91-builders.js)
  }
  hVilList(list, lights, shine, x0, x1);
}
// one lot's part: what stands on it and its lights, or pegs where something could (lot: the light reaches it), or a ruin
function hLotList(list, lights, shine, key, lot) {
  const S = HS, L = S.lots[key], row = hKeyRow(key), [mx, by] = hLotAt(key);
  if (L) {
    list.push([by, 2, () => { const s = hLotDraw(ctx, L, mx, by); if (s && L.lv > 0) { if (s.man && !L.fire && !L.up && hDef(L).range) hManOn(ctx, s, mx - s.ax, by - s.h, L.wu); hLive(ctx, s, mx - s.ax, by - s.h); } }]);   // (a bowman up on it: 43-defence.js)
    if (L.lv > 0) { const s = hearthSprite(L.k, L.lv, L.seed); shine.push([s, mx - s.ax, by - s.h, L.fire, undefined, key]); if (L.fire) lights.push([mx, by - 18, 54]); if (S.fire && !S.low) { if (s.win.length) lights.push([mx - s.ax + s.door, by - 10, 30]); for (const q of s.glow) lights.push([mx - s.ax + q[0], by - s.h + q[1], q[2] * 1.2]); } }
  } else if (row === 'n' && S.ruins[key]) list.push([by, 2, () => { const s = hearthSprite('ruin', 0, S.ruins[key] % 7); if (!lot) ctx.globalAlpha = .62; ctx.drawImage(s.cv, mx - s.ax, by - s.h); ctx.globalAlpha = 1; }]);
}
const HNODE_LV = { log: 0, stone: 1, berry: 2, wreck: 3, ore: 4, shard: 5, bundle: 6, crystal: 7 };
// the country's part: whatever stands in the squares of ground the view takes in
function hThingsList(list, lights, x0, x1, y0, y1) {
  const C = HC, u = HU.cmd, i0 = max(0, floor((x0 - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((x1 - C.x0) / 256)), j0 = max(0, floor((y0 - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((y1 - C.y0) / 256));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const t of hThings(i, j)) if (t[1] > x0 && t[1] < x1 && t[0] > y0 && t[0] < y1) { list.push([t[0], 0, t, 1]);   /* (the 1: of the country itself, and so kept in strips: 98-strips.js) */ if (t[2] === 'bpost' && (t[3] & 1)) lights.push(t[3] === 1 ? [t[1], t[0] - 23, 34, BALANCE_CONFIG.firelight.lamp] : [t[1] + 3, t[0] - 15, 30, BALANCE_CONFIG.firelight.lamp]); }
  for (const n of C.nodes) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1 && !n.cz && (hNodeLeft(n) > 0 || n.k === 'berry' && !hNodeTown(n))) { list.push([n.y, 3, n]); if (n.k === 'shard') lights.push([n.x, n.y - 6, 26, BALANCE_CONFIG.firelight.lamp]); }   // (a bush picked bare is still a bush: 67-nature.js)
  if (HS.drop) { const d = HS.drop; if (d.x > x0 && d.x < x1) list.push([d.y, 3, d]); }
}
// what is under the pointer, at home and at peace: a plot, a building, the hearth, a gate. The view asks each frame; a
// press asks again for itself (press: 15-warden.js hWorldClick), of where it is now: a finger points at nothing until it
// comes down, and is on the town itself, whatever plate it last was over. (5.13: anywhere on the town's ground, a far
// field too; and just off a building's edge still finds it: 92-people.js. 8.8: or by its land's edge, a border
// brazier's too. 4.6: no building is lit while the wheel of orders is open)
function hPointAt(press) {
  const Z = TOWN.z || 2; TOWN.mx = TOWN.vl + mouse.x / Z; TOWN.my = TOWN.vt + mouse.y / Z;
  const at = !UI.open && !G.dialog && hJobOnLand(HU.cmd) && !HWD.danger && !TOWN.cmdv && (press || !TOWN.overUi) && !HARMY.wheel && !mobileStickOn();
  TOWN.hoverKey = at ? hJobPlanAt(TOWN.mx, TOWN.my) : null;
  if (press && mobileDevice) { TOWN.hoverFolk = hPointBody(HS.folk.filter(f => !f.out && !f.in)); TOWN.hoverUnit = hPointBody(HU.list.filter(q => q !== HU.cmd && !q.dead && !q.hid)); }
}
// of these bodies the one a finger is on, or the nearest in its reach (a body stands about 22 high over its feet)
function hPointBody(L) {
  const r = touchReach() * VS.ui / (TOWN.z || 2); let best = null, bd = r;
  for (const q of L) { const d = hypot(max(0, abs(TOWN.mx - q.x) - 6), max(0, q.y - 22 - TOWN.my, TOWN.my - q.y)); if (d < bd) { bd = d; best = q; } }
  return best;
}
function hearthRenderOver(al) {
  if (HS && HC.k) hCamZoom();   // (6.9: the wheel out, once the ground it would show is painted: 82-camera.js)
  const S = HS, C = HC, u = HU.cmd, Z = hPlanZoom(), W = VS.W, H = VS.H, vw = W / Z, vh = H / Z, mid = hMid(), free = !UI.open && !G.dialog; if (!S || !C.k) return;
  TOWN.z = Z; TOWN.al = al; const [cx, cy] = hCamStep(vw, vh, free, al);
  const left = round((cx - vw / 2) * Z) / Z, top = round((cy - vh / 2) * Z) / Z, nk = hDarkK() * BALANCE_CONFIG.view.night.deep * hConqNight() * hNightMul();   // (how dark the night is, the same all over the country, and how slowly it comes and goes: 65-weather.js hDarkK; lighter over a region you have taken: 53-conquest.js; and for the rare lanterns, darker under a blood moon: 60-explore.js, 62-endgame.js)
  TOWN.vl = left; TOWN.vt = top; TOWN.vw = vw; TOWN.vh = vh; if (!HWD.danger) TOWN.pickSaid = 0;   // (8.8, pickSaid: 15-warden.js hWorldClick)
  hPointAt(); TOWN.hoverFolk = null;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0e0b14'; ctx.fillRect(0, 0, W, H);
  const shk = G.shake * (calmOn() ? .4 : 1), plain = fxPlain();   // (7.4: SCREEN MOTION: CALM shakes less; EFFECTS: PLAIN and FPS MODE leave the air and the glow out. 10-interface/8-settings.js)
  const shx = shk > .3 ? round((Math.random() - .5) * shk) / Z : 0, shy = shk > .3 ? round((Math.random() - .5) * shk) / Z : 0;
  ctx.setTransform(Z, 0, 0, Z, -(left + shx) * Z, -(top + shy) * Z); wctx = ctx;
  hGroundDraw(ctx, left, top, vw, vh); hVilGround(ctx, left, top, vw, vh); hWearDraw(ctx); hConGround(ctx);   // (and the paths worn by feet: 47-freeform.js; the bare earth of building sites, and rubble: 59-construct.js)
  hMarksDraw(ctx, al); hTinyGround(ctx);   // (small birds on the ground, butterflies, rings on the water: 97-small.js)
  // everything that stands, back to front
  const list = [], lights = [], shine = [], x0 = left - 70, x1 = left + vw + 70, y0 = top - 12, y1 = top + vh + 76;
  const F = BALANCE_CONFIG.firelight, flames = n => { for (let i = n; i < lights.length; i++) if (lights[i][3] === undefined) lights[i][3] = F.lamp; };   // (the town's lights are all of them fire, and so are those of a camp or a hall: 33-firelight.js hLightWarm. The hearth's own is hHearthGlow's; an obelisk's or a rune's is no fire, and stays cold)
  // (what may stand outside the town's own ground, each by where it is: the buildings (a wayfire burns anywhere in the
  // country, a border brazier's ring goes out past the walls); the hens, the pigs, the horses at the stables and the dogs,
  // 56-livestock.js; the bedrolls by the fire, and the hearth's dog, which goes out with you: 56-fireside.js)
  for (const key in S.lots) { const [mx, by] = hLotAt(key); if (mx >= x0 - 64 && mx <= x1 + 64 && by > top - 130 && by < top + vh + 230) hLotList(list, lights, shine, key, true); }
  hAnimList(list, lights, x0, x1, y0, y1); hSideList(list, x0, x1, y0, y1);
  { const [tn, ts] = hTownSpan(); if (x1 > mid - 900 && x0 < mid + 900 && y1 > min(tn - 20, HWALL.n - 60) && y0 < max(ts + 20, HWALL.s + 60) || hClaim().rings.some(r => r[0] + r[2] > x0 && r[0] - r[2] < x1 && r[1] + r[2] > y0 && r[1] - r[2] < y1)) hTownList(list, lights, shine, x0, x1); } flames(0);   // (hTownSpan: from where to where down the country its ground may lie, 47-land.js. Or wherever a border brazier's ring is in view: children at a door there, a drill yard's torches)
  hThingsList(list, lights, x0, x1, y0, y1); hMtnList(list, x0, x1, y0, y1); hNatList(list, x0, x1, y0, y1);   // (the mountains: 66-mountains.js; the grass, the flowers and the leaves: 67-nature.js)
  { const n = lights.length; hSitesList(list, lights, shine, x0, x1, y0, y1); flames(n); } hWildList(list, lights, shine, x0, x1, y0, y1); hSanctList(list, lights, shine, x0, x1, y0, y1); hWayList(list, lights, shine, x0, x1, y0, y1); hArmyList(list, x0, x1, y0, y1);
  hExploreList(list, lights, x0, x1, y0, y1); hChestList(list, x0, x1, y0, y1);   // (the mule, the outposts and their carts: 60-explore.js; the camp: 61-modes.js; the old chests: 95-loot.js)
  hTwistList(list, lights);   // (4.9: a ram at the gate: 78-twists.js)
  hWornList(list, x0, x1, y0, y1);   // (the milestones of the old road: 97-worn.js)
  for (const f of S.folk) {
    if (f.out || f.in || f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue; const fx = lerp(f.px, f.x, al), fy = lerp(f.py, f.y, al); list.push([f.y, 2, () => hFolkDraw(f, fx, fy, true)]);
    if (hLanternOn(f)) lights.push([fx + f.face * 4, fy - 12, BALANCE_CONFIG.village.lantern.r, F.lamp]);   // (a lantern in hand after dark: 55-homes.js)
    if (abs(TOWN.mx - fx) < 6 && TOWN.my > fy - 22 && TOWN.my < fy + 2 && !TOWN.overUi) TOWN.hoverFolk = f;
  }
  hGoneList(list, x0, x1, y0, y1, al);   // (whoever is walking away from the town, or lies where they fell: 96-hearts.js)
  hCourtList(list, lights, x0, x1, y0, y1, al);   // (a king and his two guards: 96-throne.js)
  TOWN.hoverUnit = null;
  for (const q of HU.list) {
    const on = q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1; q.onScreen = on; if (!on || q.hid) continue;   // (hid: the warden, in the keep. 64-waking.js)
    list.push([q.dead || q.st === 'down' ? q.y - 6 : q.y, 1, q]);
    if (!q.dead) { const lr = hSightLight(q, nk); if (lr) lights.push([q.x, q.y - 8, lr, q === u ? F.own : F.lamp]); if (abs(TOWN.mx - q.x) < 7 && TOWN.my > q.y - 24 && TOWN.my < q.y + 3 && q !== u) TOWN.hoverUnit = q; }
  }
  hSightFocus();   // (who the leaves are cut away about: 74-sight.js)
  hWitchLights(lights, x0, x1, y0, y1);   // (fire on the ground, spells in the air, lanterns carried: 28-witch.js)
  list.sort((a, b) => a[0] - b[0]);
  hStripsMark(list, x0, x1, y0, y1);   // (7.7: a quiet band of the country's trees and stones is one picture, not a hundred: 98-strips.js)
  HSWAY.cur = undefined;
  for (let li = 0, pi = 0, P = HSTRIP.plans[0]; li < list.length; li++) {
    if (P && li === P.i) { hStripOpen(ctx, P); HSWAY.cur = P.S.sw; }   // (a band drawn in part: the strip either side, and a clip about the middle; what is drawn there one by one leans as the strip was painted: 67-sway.js)
    const e = list[li], k = e[1];
    if (k === 5) { } else if (k === 4) hStripDraw(ctx, e[2]);
    else if (k === 0) { const t = e[2], s = hearthSprite(t[2], t[3], t[4]); if (s.h > 18) hSightTall(ctx, t, s); else hSwayPut(ctx, s.cv, t[1] - s.ax, t[0] - s.h, hSwayNow(t)); }   // (a tree's top fades about the warden, a fight and the pointer: 74-sight.js)
    else if (k === 1) { const q = e[2]; hUnitDraw(ctx, q, lerp(q.px, q.x, al), lerp(q.py, q.y, al)); }
    else if (k === 3) { const n = e[2], s = hearthSprite('node', hNodeLook(n), n.seed | 0); hSwayPut(ctx, s.cv, n.x - s.ax, n.y - s.h, n.k === 'berry' ? hSwayAt(n.x, n.y, .42) : 0); }   // (no glint over what can be gathered: it is seen for what it is. A bush picked bare: 67-nature.js)
    else if (k === 6) hNatDraw(ctx, e[2]);   // (a tuft of grass: 67-nature.js)
    else if (k === 7) hMtnDraw(ctx, e[2]);   // (sixteen pixels' width of a mountain: 66-mountains.js)
    else e[2]();
    if (P && li === P.j - 1) { hStripShut(ctx); HSWAY.cur = undefined; P = HSTRIP.plans[++pi]; }
  }
  // whoever stands behind a tree or a wall is still seen through it, faintly, in their own colours (74-sight.js)
  hSightThrough(ctx, list, al);
  hTeleOver(ctx, al);   // (a captain's great blow, over the bodies: 50-combat.js)
  hFxDraw(ctx, al); if (!plain) hAirUnder(ctx, al);   // (the mist, the ash on the wind: 33-witch-air.js)
  // night, the lights, and everything that burns
  if (nk > .02) { hPlanNight(left, top, vw, vh, lights, nk); hLightWarm(ctx, lights, nk); hSightNight(ctx, al, nk); }   // (what the lamps light turned to the colour of fire: 33-firelight.js; the warden's warm light, the raiders' torches: 74-sight.js)
  if (mid > x0 - 200 && mid < x1 + 200) hHearthGlow(ctx, nk);   // (the fire's own light on all about it: 33-firelight.js)
  hEndTint(left, top, vw, vh);   // (a blood moon reddens the night: 62-endgame.js)
  if (S.fire && mid > x0 && mid < x1) { const s = hHearthSpr(), k = hFlameK(); for (const q of s.fire) hFlame(ctx, mid - s.ax + q[0], HPLAN.fire - s.h + q[1], q[2], k); }
  { const wk = S.fire && !S.low ? clamp(nk * 1.5, 0, 1) : 0; for (const q of shine) { if (!plain) hGlowOf(ctx, q[0], q[1], q[2], q[4] !== undefined ? q[4] * clamp(nk * 1.5, 0, 1) : wk, q[5]); if (q[3]) { ctx.globalAlpha = 1; hBurnDraw(ctx, q[0], q[1], q[2]); } } ctx.globalAlpha = 1; }
  hVilOver(ctx); hFeelLit(ctx, al); hWitchOver(ctx, al); hComboOver(ctx, al); if (!plain) hAirOver(ctx, al);
  // what nobody of yours has seen yet lies under the fog; what glows in the old places shows through it (32, 31)
  hFogDraw(ctx, left, top, vw, vh); hWildGlow(ctx, al); hWayGlow(ctx, al);
  // over all of it, to be read and not lit: the trees marked for felling, and a building in hand with the land's edge (47-freeform.js)
  hFreeMarks(ctx); if (TOWN.place) hPlaceDraw(ctx);
  // what is marked over heads: wounds, the fallen, who is whose
  hOverDraw(ctx, al, x0, x1, y0, y1);
  // the frame around what is under the mouse, and what is chosen
  if (TOWN.hoverKey && TOWN.hoverKey !== TOWN.sel) { const r = hLotRect(TOWN.hoverKey); hFrame(ctx, r[0], r[1], r[2], r[3], 'rgba(255,241,168,.75)', 5); }
  if (TOWN.sel) { const r = hLotRect(TOWN.sel), b = (performance.now() / 300 | 0) & 1; hFrame(ctx, r[0] - b, r[1] - b, r[2] + b * 2, r[3] + b * 2, '#ffd35a', 7); hInsideMark(ctx, TOWN.sel, r); }   // (how many are inside it: 44-windows.js)
  // (no words rise off things: what was taken and what was struck are seen, not written. The weather comes down over it
  // all: 65-weather.js)
  hWeatherDraw(ctx, left, top, vw, vh, al);
  // the interface
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (u && u.hp > 0) hFeelEdge(ctx, W, H, u.hp / u.maxhp);
  if (G.flash > .01) { ctx.fillStyle = `rgba(${G.flashCol},${min(.4, G.flash * .65)})`; ctx.fillRect(0, 0, W, H); }
  if (HWD.fade > 0) { ctx.fillStyle = 'rgba(8,6,14,' + min(1, HWD.fade).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  menuUi(); ctx.setTransform(VS.ui, 0, 0, VS.ui, 0, 0); mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui;
  drawUI(ctx);
}
// what lies on the ground under everyone: where the squads are bound (only seen from above, while they are commanded),
// and where something is about to land. Nothing marks what could be done, what can be gathered, where a goal is, or who is
// a foe: that is for the eye to see (63-calm.js)
function hMarksDraw(c, al) {
  if (TOWN.cmdv && typeof hSquadMarks === 'function') hSquadMarks(c, al);
  if (typeof hGravesDraw === 'function') hGravesDraw(c, al);   // (1.6 the burial ground)
  hWitchMarks(c, al);   // (what is about to land, and what lingers: 28-witch.js)
  hTeleMarks(c, al);   // (a set piece about to land: 50-combat.js)
  hBlueprints(c);   // (the cord and stakes a new building was laid out with: 52-works.js)
}
// over heads, after the night has been laid on: these are yours to read, not the world's to light
function hOverDraw(c, al, x0, x1, y0, y1) {
  const u = HU.cmd;
  for (const q of HU.list) {
    if (!q.onScreen || q.dead) continue; const x = round(lerp(q.px, q.x, al)), y = round(lerp(q.py, q.y, al)), top = y - (q.look && q.look.man ? 27 * (q.look.k || 1) : (q.look && q.look.ht ? q.look.ht + 4 : 16) * (q.look ? q.look.k || 1 : 1)) - (q.fly ? 18 : 0);
    if (q.st === 'down') continue;   // (a warden: a friend who is down has their own mark, 98-together.js)
    if (q.onlineName && hSightCover(x, y) > .5) continue;   // (9.2: another player under leaves that hide them: neither their bar nor their name is read through the leaves. 74-sight.js)
    if (q.hp < q.maxhp - .5 && !q.calm && (q !== u || hOwnBarOn())) { const w = q.mass > 1.5 ? 13 : 9, k = clamp(q.hp / q.maxhp, 0, 1); c.fillStyle = '#120d1f'; c.fillRect(x - (w >> 1) - 1, top - 1, w + 2, 3); c.fillStyle = q.team === 0 ? (k > .5 ? '#7fc97f' : k > .25 ? '#ffd35a' : '#ff6b6b') : '#e2483b'; c.fillRect(x - (w >> 1), top, max(1, round(w * k)), 1); }   // (9.2: your own only while MY HEALTH BAR is on: 63-calm.js)
    // (no flags, squad colours or marks over heads: who is running, and from whom, is seen in how they move. 63-calm.js)
    if (q.onlineName) { c.save(); c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(q.onlineName, x, top - 2); c.fillStyle = '#fff1a8'; c.fillText(q.onlineName, x, top - 3); c.restore(); }
  }
  hSiteBars(c, al, x0, x1, y0, y1);   // (what is going up, how far along, and the hands at it: 52-works.js)
  hGateMendDraw(c, x0, x1);   // (a gate being mended: how much of it stands, or what holds it: 91-builders.js)
  hOrderBars(c, x0, x1, y0, y1);   // (what the forge is making, what is being cut and brewed)
  hConqDraw(c, x0, x1, y0, y1);   // (a banner going up over a place taken, the hearthfire leaping: 53-conquest.js)
  hRaidOverDraw(c);   // (4.12: the hold at the fire: 7-raids.js)
  // (no UNWORKED over idle yards, no odds over a band, no words saying what could be done here: 63-calm.js. A piece of
  // work held at (E) shows how far along it is, as a thin bar and no words; a building going up and a gate being mended
  // have a bar of their own already)
  const N = HWD.near, A = HWD.act; if (N && !N.prog && A && A.n === N.ref && u && !TOWN.cmdv && !UI.open) { const w = 16, bx = round(N.x - w / 2), by = round(N.y - (N.h || 22) - 6), f = round(w * clamp(A.t / A.of, 0, 1)); c.fillStyle = '#120d1f'; c.fillRect(bx - 1, by - 1, w + 2, 3); c.fillStyle = '#ffd35a'; c.fillRect(bx, by, f, 1); }
  hFolkMarks(c, al, x0, x1, y0, y1);   // (what your people are at, over their heads: only for whoever has asked for it, TOWN MARKS in the settings: 44-marks.js)
  hWornDraw(c);   // (what an old thing still says, faintly, to a warden who stands by it: 97-worn.js)
  // where the prompt stands: over the thing, or under it while the banner's words would lie across it (68-messages.js)
function hPromptY(N) {
  const over = N.y - (N.h || 22) - 13 - (hPromptSub(N) ? 13 : 0), B = hBannerBox(VS.uw, VS.uh); if (!B || B[4] <= 0) return over;   // (6.7: room for the second line)
  const Z = TOWN.z || 2, k = Z / VS.ui, sy = (over - TOWN.vt) * k, sx = (N.x - TOWN.vl) * k, hw = (textW(N.label) + 24) / 2 * k;
  return sy + 13 * k > B[1] - 4 && sy < B[3] + 4 && sx + hw > B[0] && sx - hw < B[2] ? N.y + 8 : over;
}
// (3.8) while a foe presses the warden, what could be done here waits: its words would lie across the fight. What has
// been begun (a held E) is still shown. BALANCE_CONFIG.view.hush
function hPromptHush(u, N) {
  const r = BALANCE_CONFIG.view.hush.r; if (HWD.act && HWD.act.n === N.ref) return false;
  for (const q of HU.list) if (q.tgt === u && !q.calm && abs(q.x - u.x) < r && abs(q.y - u.y) < r && hAlive(q) && hFoeSide(q)) return true;
  return false;
}
// the warden's own mark, when the eye is elsewhere
  if (u && TOWN.cmdv && !u.dead) { const x = round(lerp(u.px, u.x, al)), y = round(lerp(u.py, u.y, al)), b = round(sin(performance.now() / 260) * 1.5); c.fillStyle = '#120d1f'; c.fillRect(x - 3, y - 33 + b, 7, 3); c.fillRect(x - 2, y - 30 + b, 5, 1); c.fillRect(x - 1, y - 29 + b, 3, 1); c.fillStyle = '#ff8a3d'; c.fillRect(x - 2, y - 32 + b, 5, 1); c.fillRect(x - 1, y - 31 + b, 3, 1); c.fillRect(x, y - 30 + b, 1, 1); }
}

// ---------------- what can be gathered, marked (2.5) ----------------
// Within gather.mark of the warden, each thing with anything left to take shows a glint and its key, so that what looks
// like wood and is not (a stump) is told from what is
function hGatherMarks(c) {
  const u = HU.cmd, S = HS; if (!u || TOWN.cmdv || HWD.in) return; const M = BALANCE_CONFIG.gather.mark, b = (performance.now() / 300 | 0) & 1, key = hKey('use');
  for (const n of HC.nodes) {
    if (n.cz || abs(n.x - u.x) > M || abs(n.y - u.y) > M || hNodeLeft(n) <= 0) continue; const near = HWD.near && HWD.near.ref === n, s = hearthSprite('node', HNODE_LV[n.k], n.seed | 0), top = n.y - s.h;
    // the glint: a cross of light that turns
    c.fillStyle = b ? 'rgba(255,241,168,.85)' : 'rgba(255,211,90,.55)'; c.fillRect(n.x - 3, top - 5, 7, 1); c.fillRect(n.x, top - 8, 1, 7); if (!b) { c.fillRect(n.x - 2, top - 7, 1, 1); c.fillRect(n.x + 2, top - 3, 1, 1); c.fillRect(n.x + 2, top - 7, 1, 1); c.fillRect(n.x - 2, top - 3, 1, 1); }
    if (near) continue;   // (the prompt itself stands over this one)
    const kw = textW(key) + 4; c.fillStyle = 'rgba(13,10,20,.75)'; c.fillRect(n.x - kw / 2 - 1, top - 20, kw + 2, 10); c.fillStyle = HUI.paper; c.fillRect(n.x - kw / 2, top - 19, kw, 8); drawText(c, key, n.x - kw / 2 + 2, top - 19, '#2b2236');
  }
  // (2.5: the ring at the fire where a pack empties itself, shown while the pack holds anything and you are home)
  if (hPackN() && S.fire && hAtHome(u.x) && abs(u.y - 184) < 160) { const r = BALANCE_CONFIG.gather.drop, k = .5 + .5 * sin(performance.now() / 400); c.fillStyle = 'rgba(255,211,90,' + (.25 + .2 * k).toFixed(2) + ')'; const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU; c.fillRect(round(hMid() + cos(a) * r), round(HPLAN.fire + 4 + sin(a) * r * .6), 2, 1); } }
}
