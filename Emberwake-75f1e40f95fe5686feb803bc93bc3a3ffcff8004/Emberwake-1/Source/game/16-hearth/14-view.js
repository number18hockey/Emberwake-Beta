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
// the town's part of what stands: [y, 2, fn] for each thing, and its lights
function hTownList(list, lights, shine, x0, x1) {
  const S = HS, mid = hMid(), reach = hReach();
  for (const key in S.lots) { const mx = hLotAt(key)[0]; if (mx >= x0 - 64 && mx <= x1 + 64) hLotList(list, lights, shine, key, true); }
  for (const key in S.ruins) if (!S.lots[key]) { const i = hKeyI(key), mx = hLotPx(i); if (mx >= x0 && mx <= x1) hLotList(list, lights, shine, key, abs(i) <= reach); }   // (the old walls where the street's plots were)
  if (mid > x0 && mid < x1) { const s = hHearthSpr(); list.push([HPLAN.fire, 2, () => { ctx.drawImage(s.cv, mid - s.ax, HPLAN.fire - s.h); if (S.fire && !S.low) hSmoke(ctx, mid, HPLAN.fire - s.h - 3, 3); }]); }
  if (S.fire) {
    lights.push([mid, HPLAN.fire - 6, S.low ? 50 : 84 + 24 * S.fire]);
    list.push([HPLAN.fire + 5, 2, () => { const s = hearthSprite('pile', hPileLv(), 0); ctx.drawImage(s.cv, mid - 30 - s.ax, HPLAN.fire + 5 - s.h); }]);
    hTierStdList(list, lights, x0, x1);   // (the town's standard, by what it is: 45-tiers.js)
    for (const sg of [-1, 1]) { const lx = round(mid + sg * hTownHalf()), s = hearthSprite('lamp', S.low ? 0 : 1, 0); if (lx < x0 || lx > x1) continue; list.push([HPLAN.n + 2, 2, () => ctx.drawImage(s.cv, lx - s.ax, HPLAN.n + 2 - s.h)]); if (!S.low) { lights.push([lx, HPLAN.n - 30, 40]); shine.push([s, lx - s.ax, HPLAN.n + 2 - s.h]); } }
    if (typeof hWallList === 'function') hWallList(list, lights, x0, x1);
    hNightList(list, lights, x0, x1);   // (torches at the drill yard while recruits drill after dark: 91-builders.js)
  }
  hVilList(list, lights, shine, x0, x1);
  hAnimList(list, lights, x0, x1);   // (the hens, the pigs, the horses at the stables, the dogs: 56-livestock.js)
}
// one lot's part: what stands on it and its lights, or pegs where something could (lot: the light reaches it), or a ruin
function hLotList(list, lights, shine, key, lot) {
  const S = HS, L = S.lots[key], row = hKeyRow(key), [mx, by] = hLotAt(key);
  if (L) {
    list.push([by, 2, () => { const s = hLotDraw(ctx, L, mx, by); if (s && L.lv > 0) { if (s.man && !L.fire && !L.up && hDef(L).range) hManOn(ctx, s, mx - s.ax, by - s.h, L.wu); hLive(ctx, s, mx - s.ax, by - s.h); } }]);   // (a bowman up on it: 43-defence.js)
    if (L.lv > 0) { const s = hearthSprite(L.k, L.lv, L.seed); shine.push([s, mx - s.ax, by - s.h, L.fire]); if (L.fire) lights.push([mx, by - 18, 54]); if (S.fire && !S.low) { if (s.win.length) lights.push([mx - s.ax + s.door, by - 10, 30]); for (const q of s.glow) lights.push([mx - s.ax + q[0], by - s.h + q[1], q[2] * 1.2]); } }
  } else if (row === 'n' && S.ruins[key]) list.push([by, 2, () => { const s = hearthSprite('ruin', 0, S.ruins[key] % 7); if (!lot) ctx.globalAlpha = .62; ctx.drawImage(s.cv, mx - s.ax, by - s.h); ctx.globalAlpha = 1; }]);
}
const HNODE_LV = { log: 0, stone: 1, berry: 2, wreck: 3, ore: 4, shard: 5, bundle: 6, crystal: 7 };
// the country's part: whatever stands in the squares of ground the view takes in
function hThingsList(list, lights, x0, x1, y0, y1) {
  const C = HC, u = HU.cmd, i0 = max(0, floor((x0 - C.x0) / 256)), i1 = min((C.W >> 8) - 1, floor((x1 - C.x0) / 256)), j0 = max(0, floor((y0 - C.y0) / 256)), j1 = min((C.H >> 8) - 1, floor((y1 - C.y0) / 256));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const t of hThings(i, j)) if (t[1] > x0 && t[1] < x1 && t[0] > y0 && t[0] < y1) { list.push([t[0], 0, t, 1]);   /* (the 1: of the country itself, and so kept in strips: 98-strips.js) */ if (t[2] === 'bpost' && (t[3] & 1)) lights.push(t[3] === 1 ? [t[1], t[0] - 23, 34] : [t[1] + 3, t[0] - 15, 30]); }
  for (const n of C.nodes) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1 && !n.cz && hNodeLeft(n) > 0) { list.push([n.y, 3, n]); if (n.k === 'shard') lights.push([n.x, n.y - 6, 26]); }
  if (HS.drop) { const d = HS.drop; if (d.x > x0 && d.x < x1) list.push([d.y, 3, d]); }
}
function hearthRenderOver(al) {
  if (HS && HC.k) hCamZoom();   // (6.9: the wheel out, once the ground it would show is painted: 82-camera.js)
  const S = HS, C = HC, u = HU.cmd, Z = hPlanZoom(), W = VS.W, H = VS.H, vw = W / Z, vh = H / Z, mid = hMid(), free = !UI.open && !G.dialog; if (!S || !C.k) return;
  TOWN.z = Z; TOWN.al = al; const [cx, cy] = hCamStep(vw, vh, free, al);
  const left = round((cx - vw / 2) * Z) / Z, top = round((cy - vh / 2) * Z) / Z, nk = clamp(1.2 - G.dn * 1.35, 0, .7) * hConqNight() * hNightMul();   // (lighter over a region you have taken: 53-conquest.js; and for the rare lanterns, darker under a blood moon: 60-explore.js, 62-endgame.js)
  TOWN.vl = left; TOWN.vt = top; TOWN.vw = vw; TOWN.vh = vh; TOWN.mx = left + mouse.x / Z; TOWN.my = top + mouse.y / Z;
  // what is under the mouse, at home and at peace: a plot, a building, the hearth, a gate
  const home = hJobOnLand(u), calm = !HWD.danger && !TOWN.cmdv; if (!HWD.danger) TOWN.pickSaid = 0;   // (5.13: anywhere on the town's ground, a far field too; and a press just off a building's edge still finds it: 92-people.js. 8.8: or by its land's edge, a border brazier's too; pickSaid: 15-warden.js hWorldClick)
  TOWN.hoverKey = free && home && calm && !TOWN.overUi && !HARMY.wheel && !mobileStickOn() ? hJobPlanAt(TOWN.mx, TOWN.my) : null; TOWN.hoverFolk = null;   // (4.6: no building lit under the pointer while the wheel of orders is open)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0e0b14'; ctx.fillRect(0, 0, W, H);
  const shk = G.shake * (calmOn() ? .4 : 1), plain = fxPlain();   // (7.4: SCREEN MOTION: CALM shakes less; EFFECTS: PLAIN and FPS MODE leave the air and the glow out. 10-interface/8-settings.js)
  const shx = shk > .3 ? round((Math.random() - .5) * shk) / Z : 0, shy = shk > .3 ? round((Math.random() - .5) * shk) / Z : 0;
  ctx.setTransform(Z, 0, 0, Z, -(left + shx) * Z, -(top + shy) * Z); wctx = ctx;
  hGroundDraw(ctx, left, top, vw, vh); hVilGround(ctx, left, top, vw, vh); hWearDraw(ctx); hConGround(ctx);   // (and the paths worn by feet: 47-freeform.js; the bare earth of building sites, and rubble: 59-construct.js)
  hMarksDraw(ctx, al);
  // everything that stands, back to front
  const list = [], lights = [], shine = [], x0 = left - 70, x1 = left + vw + 70, y0 = top - 12, y1 = top + vh + 76;
  if (x1 > mid - 900 && x0 < mid + 900 && y1 > -60 && y0 < 380) hTownList(list, lights, shine, x0, x1);
  hThingsList(list, lights, x0, x1, y0, y1);
  hSitesList(list, lights, shine, x0, x1, y0, y1); hWildList(list, lights, shine, x0, x1, y0, y1); hSanctList(list, lights, shine, x0, x1, y0, y1); hWayList(list, lights, shine, x0, x1, y0, y1); hArmyList(list, x0, x1, y0, y1);
  hExploreList(list, lights, x0, x1, y0, y1); hEndList(list, lights, x0, x1, y0, y1);   // (the mule, the outposts and their carts: 60-explore.js; the camp: 61-modes.js; a rift: 62-endgame.js)
  hTwistList(list, lights);   // (4.9: a ram at the gate: 78-twists.js)
  hWornList(list, x0, x1, y0, y1);   // (the milestones of the old road: 97-worn.js)
  for (const f of S.folk) {
    if (f.out || f.in || f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue; const fx = lerp(f.px, f.x, al), fy = lerp(f.py, f.y, al); list.push([f.y, 2, () => hFolkDraw(f, fx, fy, true)]);
    if (hLanternOn(f)) lights.push([fx + f.face * 4, fy - 12, BALANCE_CONFIG.village.lantern.r]);   // (a lantern in hand after dark: 55-homes.js)
    if (abs(TOWN.mx - fx) < 6 && TOWN.my > fy - 22 && TOWN.my < fy + 2 && !TOWN.overUi) TOWN.hoverFolk = f;
  }
  TOWN.hoverUnit = null;
  for (const q of HU.list) {
    const on = q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1; q.onScreen = on; if (!on || q.hid) continue;   // (hid: the warden, in the keep. 64-waking.js)
    list.push([q.dead || q.st === 'down' ? q.y - 6 : q.y, 1, q]);
    if (!q.dead) { const lr = hSightLight(q, nk); if (lr) lights.push([q.x, q.y - 8, lr]); if (abs(TOWN.mx - q.x) < 7 && TOWN.my > q.y - 24 && TOWN.my < q.y + 3 && q !== u) TOWN.hoverUnit = q; }
  }
  hSightFocus();   // (who the leaves are cut away about: 74-sight.js)
  hWitchLights(lights, x0, x1, y0, y1);   // (fire on the ground, spells in the air, lanterns carried: 28-witch.js)
  list.sort((a, b) => a[0] - b[0]);
  hStripsMark(list, x0, x1, y0, y1);   // (7.7: a quiet band of the country's trees and stones is one picture, not a hundred: 98-strips.js)
  for (let li = 0, pi = 0, P = HSTRIP.plans[0]; li < list.length; li++) {
    if (P && li === P.i) hStripOpen(ctx, P);   // (a band drawn in part: the strip either side, and a clip about the middle)
    const e = list[li], k = e[1];
    if (k === 5) { } else if (k === 4) hStripDraw(ctx, e[2]);
    else if (k === 0) { const t = e[2], s = hearthSprite(t[2], t[3], t[4]); if (s.h > 18) hSightTall(ctx, t, s); else ctx.drawImage(s.cv, t[1] - s.ax, t[0] - s.h); }   // (a tree's top fades about the warden, a fight and the pointer: 74-sight.js)
    else if (k === 1) { const q = e[2]; hUnitDraw(ctx, q, lerp(q.px, q.x, al), lerp(q.py, q.y, al)); }
    else if (k === 3) { const n = e[2], s = hearthSprite('node', HNODE_LV[n.k], n.seed | 0); ctx.drawImage(s.cv, n.x - s.ax, n.y - s.h); if (n.k && HWD.near && HWD.near.ref !== n && HU.cmd && abs(n.x - HU.cmd.x) + abs(n.y - HU.cmd.y) < BALANCE_CONFIG.gather.mark * 2) { const b = (G.time >> 3) & 1; ctx.fillStyle = b ? 'rgba(255,241,168,.9)' : 'rgba(255,211,90,.6)'; ctx.fillRect(n.x - 1, n.y - s.h - 4, 2, 2); } }
    else e[2]();
    if (P && li === P.j - 1) { hStripShut(ctx); P = HSTRIP.plans[++pi]; }
  }
  // whoever stands behind a tree or a wall is still seen through it, faintly; and under the leaves, outlined by side (74-sight.js)
  hSightThrough(ctx, list, al);
  hTeleOver(ctx, al);   // (a captain's great blow, over the bodies: 50-combat.js)
  hFxDraw(ctx, al); if (!plain) hAirUnder(ctx, al);   // (the mist, the ash on the wind: 33-witch-air.js)
  // night, the lights, and everything that burns
  if (nk > .02) { hPlanNight(left, top, vw, vh, lights, nk); hSightNight(ctx, al, nk); hBeastEyes(ctx, al, nk); }   // (the warden's warm light, the raiders' torches: 74-sight.js)   // (and eyes in the dark: 71-danger.js)
  hEndTint(left, top, vw, vh);   // (a blood moon reddens the night: 62-endgame.js)
  if (S.fire && mid > x0 && mid < x1) { const s = hHearthSpr(), k = hFlameK(); for (const q of s.fire) hFlame(ctx, mid - s.ax + q[0], HPLAN.fire - s.h + q[1], q[2], k); }
  { const wk = S.fire && !S.low ? clamp(nk * 1.5, 0, 1) : 0; for (const q of shine) { if (!plain) hGlowOf(ctx, q[0], q[1], q[2], q[4] !== undefined ? q[4] * clamp(nk * 1.5, 0, 1) : wk); if (q[3]) { ctx.globalAlpha = 1; hBurnDraw(ctx, q[0], q[1], q[2]); } } ctx.globalAlpha = 1; }
  hVilOver(ctx); hFeelLit(ctx, al); hWitchOver(ctx, al); hComboOver(ctx, al); if (!plain) hAirOver(ctx, al);
  // what nobody of yours has seen yet lies under the fog; what glows in the old places shows through it (32, 31)
  hFogDraw(ctx, left, top, vw, vh); hWildGlow(ctx, al); hWayGlow(ctx, al);
  // over all of it, to be read and not lit: the trees marked for felling, and a building in hand with the land's edge (47-freeform.js)
  hFreeMarks(ctx); if (TOWN.place) hPlaceDraw(ctx);
  // what is marked over heads: wounds, the fallen, who is whose
  hOverDraw(ctx, al, x0, x1, y0, y1);
  // the frame around what is under the mouse, and what is chosen
  if (TOWN.hoverKey && TOWN.hoverKey !== TOWN.sel) { const r = hLotRect(TOWN.hoverKey); hFrame(ctx, r[0], r[1], r[2], r[3], 'rgba(255,241,168,.75)', 5); }
  if (TOWN.sel) { const r = hLotRect(TOWN.sel), b = (performance.now() / 300 | 0) & 1; hFrame(ctx, r[0] - b, r[1] - b, r[2] + b * 2, r[3] + b * 2, '#ffd35a', 7); }
  // words that rise off things
  hFeelPops(ctx, al);
  // the interface
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (u && u.hp > 0) hFeelEdge(ctx, W, H, u.hp / u.maxhp);
  if (G.flash > .01) { ctx.fillStyle = `rgba(${G.flashCol},${min(.4, G.flash * .65)})`; ctx.fillRect(0, 0, W, H); }
  if (HWD.fade > 0) { ctx.fillStyle = 'rgba(8,6,14,' + min(1, HWD.fade).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  menuUi(); ctx.setTransform(VS.ui, 0, 0, VS.ui, 0, 0); mouse.ux = mouse.x / VS.ui; mouse.uy = mouse.y / VS.ui;
  drawUI(ctx);
}
// what lies on the ground under everyone: where the squads are bound, who is chosen, what you could do here
function hMarksDraw(c, al) {
  const u = HU.cmd, N = HWD.near;
  if (typeof hSquadMarks === 'function') hSquadMarks(c, al);
  if (typeof hGravesDraw === 'function') hGravesDraw(c, al);   // (1.6 the burial ground)
  hWitchMarks(c, al);   // (what is about to land, and what lingers: 28-witch.js)
  hAimDraw(c, al);   // (while a spell's key is held: the ring of its reach, and the line to the pointer. 75-spells.js)
  hTeleMarks(c, al);   // (a foe's blow as it winds up, a charge, a set piece: 50-combat.js)
  hBlueprints(c);   // (the cord and stakes a new building was laid out with: 52-works.js)
  hGoalMark(c); hGatherMarks(c);   // (a light on the goal's object; a glint and the key on what can be gathered near you: 69-first-hour.js, below)
  if (N && u && !TOWN.cmdv) { const b = (performance.now() / 260 | 0) & 1; c.fillStyle = 'rgba(255,241,168,' + (b ? .5 : .32) + ')'; const w = N.w || 9; c.fillRect(round(N.x - w), round(N.y) + 1, w * 2, 1); c.fillRect(round(N.x - w + 2), round(N.y) + 2, w * 2 - 4, 1); }
}
// over heads, after the night has been laid on: these are yours to read, not the world's to light
function hOverDraw(c, al, x0, x1, y0, y1) {
  const u = HU.cmd;
  for (const q of HU.list) {
    if (!q.onScreen || q.dead) continue; const x = round(lerp(q.px, q.x, al)), y = round(lerp(q.py, q.y, al)), top = y - (q.look && q.look.man ? 27 * (q.look.k || 1) : (q.look && q.look.ht ? q.look.ht + 4 : 16) * (q.look ? q.look.k || 1 : 1)) - (q.fly ? 18 : 0);
    if (q.st === 'down') { if (typeof hDownMark === 'function' && q.a) hDownMark(c, x, y - 14, q.a.dn ? q.a.dn.t / hDownT() : 1); continue; }   // (the time: BALANCE_CONFIG.army.down, 80-wounds.js)
    if (q.hp < q.maxhp - .5 && !q.calm) { const w = q.mass > 1.5 ? 13 : 9, k = clamp(q.hp / q.maxhp, 0, 1); c.fillStyle = '#120d1f'; c.fillRect(x - (w >> 1) - 1, top - 1, w + 2, 3); c.fillStyle = q.team === 0 ? (k > .5 ? '#7fc97f' : k > .25 ? '#ffd35a' : '#ff6b6b') : '#e2483b'; c.fillRect(x - (w >> 1), top, max(1, round(w * k)), 1); }
    if (q.flee > 0 || (q.team !== 0 && q.sq && q.sq.wb && q.sq.wb.st === 'retreat')) { const f = q.team !== 0; c.fillStyle = INK; c.fillRect(x + 2, top - (f ? 9 : 6), f ? 7 : 1, f ? 5 : 0); c.fillStyle = '#f4efe6'; c.fillRect(x + 3, top - (f ? 8 : 6), 1, f ? 7 : 5); c.fillRect(x + 4, top - (f ? 8 : 6), f ? 4 : 3, f ? 3 : 2); }   // (running: a white flag over them. A foe's is bigger, so a raider who gives it up, or a band that has broken, is plain to see: 3.2)
    if (q.sq && q.sq.col && q.team === 0 && q !== u && (TOWN.cmdv || HARMY.wheel)) { c.fillStyle = q.sq.col; c.fillRect(x - 1, top - 4, 3, 2); c.fillRect(x, top - 2, 1, 1); }
    if (q.mark > HU.t) { const b = (HU.t >> 3) & 1; c.fillStyle = '#ff6b6b'; c.fillRect(x - 4 - b, top - 5, 2, 1); c.fillRect(x + 3 + b, top - 5, 2, 1); c.fillRect(x - 4 - b, top - 5, 1, 2); c.fillRect(x + 4 + b, top - 5, 1, 2); }
    if (q.onlineName) { c.save(); c.font = '6px monospace'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#120d1f'; c.fillText(q.onlineName, x, top - 2); c.fillStyle = '#fff1a8'; c.fillText(q.onlineName, x, top - 3); c.restore(); }
  }
  hFolkMarks(c, al, x0, x1, y0, y1);   // (what each of your people is doing: 44-marks.js)
  hSiteBars(c, al, x0, x1, y0, y1);   // (what is going up, how far along, and the hands at it: 52-works.js)
  hGateMendDraw(c, x0, x1);   // (a gate being mended: how much of it stands, or what holds it: 91-builders.js)
  hJobMarks(c);   // (5.4: UNWORKED over every yard and workshop with nobody at it: 92-people.js)
  hOrderBars(c, x0, x1, y0, y1);   // (what the forge is making, what is being cut and brewed)
  hConqDraw(c, x0, x1, y0, y1);   // (a banner going up over a place taken, the hearthfire leaping: 53-conquest.js)
  hRaidOverDraw(c);   // (4.2, 4.12: what a raid makes for, and the hold at the fire: 7-raids.js)
  hOddsMarks(c, al);   // (1.5 the odds over a band near you: up here, over the trees, the grass, the stones and the night, so nothing that stands covers its words. 66-odds.js)
  // what you could do here
  const N = HWD.near; if (N && u && !TOWN.cmdv && !UI.open && !HARMY.wheel && !(TOWN.ask && TOWN.ask.hold) && !hPromptHush(u, N)) {   /* (6.1: a question that holds the day has the screen: no prompt under its words) */ hPrompt(c, N.x, hPromptY(N), N.label, N.prog ? N.prog() : HWD.act && HWD.act.n === N.ref ? HWD.act.t / HWD.act.of : undefined, N.grey, N.held ? 0 : N.hold, hPromptSub(N)); }   // (6.7: a hold of another thing is said on the second line)
  hWornDraw(c);   // (what an old thing still says, faintly, to a warden who stands by it: 97-worn.js)
// the warden's own mark, when the eye is elsewhere
  if (u && TOWN.cmdv && !u.dead) { const x = round(lerp(u.px, u.x, al)), y = round(lerp(u.py, u.y, al)), b = round(sin(performance.now() / 260) * 1.5); c.fillStyle = '#120d1f'; c.fillRect(x - 3, y - 33 + b, 7, 3); c.fillRect(x - 2, y - 30 + b, 5, 1); c.fillRect(x - 1, y - 29 + b, 3, 1); c.fillStyle = '#ff8a3d'; c.fillRect(x - 2, y - 32 + b, 5, 1); c.fillRect(x - 1, y - 31 + b, 3, 1); c.fillRect(x, y - 30 + b, 1, 1); }
}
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
