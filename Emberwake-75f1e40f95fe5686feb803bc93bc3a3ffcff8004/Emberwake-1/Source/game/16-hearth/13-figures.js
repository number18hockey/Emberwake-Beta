// ============================================================
//  THE HEARTH: how everyone is drawn.
//  People are the same jointed figures the rest of the game draws (drawRig), posed here for a world seen from
//  above: they stand in profile, facing left or right, whichever way they go. Beasts are drawn by code from a
//  few measures each (HBEAST): a body, four legs that trot, a head, a tail, and whatever marks the kind.
//  Every pose of every look is drawn once into a small picture and kept (HU.spr), so a battle of a hundred
//  costs a hundred small pictures a frame and no more.
//    hLookMan / hLookBeast   what someone looks like        hFigure      the picture of a look in a pose
//    hFrameOf                which pose a unit is in now     hUnitDraw    a unit, its shadow, and what it carries
//  Poses: i idle, w walk (6), a winding up (3), s the blow (2), g guard or a set pike, h staggered, d down, r a roll (4),
//  q sat by the fire, z asleep beside it (56-fireside.js)
// ============================================================
// draw into the figure canvas, make it pixels with a dark outline, and cut the picture to what was drawn
function hSnap(n, ox, oy, fn, flash) {
  rigX.setTransform(1, 0, 0, 1, 0, 0); rigX.clearRect(0, 0, n, n); rigX.translate(ox, oy); fn(rigX); rigX.setTransform(1, 0, 0, 1, 0, 0);
  LIT[0] = LIT[1] = LIT[2] = 1; pixelize(n, flash ? { flash: 1 } : null);
  const d = outImg.data; let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * RB + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
  const m = mk(x1 - x0 + 1, y1 - y0 + 1); m[1].drawImage(outCv, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, x1 - x0 + 1, y1 - y0 + 1);
  return { cv: m[0], ox: ox - x0, oy: oy - y0 };
}
// ---------------- (9.1) a picture kept between frames ----------------
// The townsfolk are drawn from their joints as they are at the moment (5-folk.js, 25-village.js), not from a set of kept
// poses as the soldiers and the beasts are: and drawing one so (the jointed figure, its pixels read back, outlined and
// laid down) is the dearest thing a frame does, some three quarters of a millisecond each. A town of thirty did it
// thirty times a frame, and that was most of the frame. So the picture is kept: someone moving their arms is drawn
// again every perf.kept.fast ticks, someone standing every perf.kept.slow, and at once when what they are doing
// changes; someone only walking goes through the twelve pictures of a stride, which are kept for everyone dressed and
// laden alike. Each is the same picture as before, held a few ticks.
//   id      whose picture (for a stride: the look it is the stride of)      slots, slot   how many are kept under it, and which
//   key     what it was drawn for: drawn again when this is another          fn(c)         draws the rig; returns what it holds, if anything
// Returns what fn returned for the picture drawn.
// (HPIC.live: how many were drawn afresh, HPIC.kept: how many were laid down as kept; HPIC.slots: the pictures held now)
const HPIC = { m: new Map(), ids: new WeakMap(), n: 0, live: 0, kept: 0, slots: 0, t: 0 };
const hPicId = o => { let i = HPIC.ids.get(o); if (!i) { i = ++HPIC.n; HPIC.ids.set(o, i); } return i; };
function hPicKept(id, slots, slot, key, fn, x, y) {
  const K = HPIC, M = K.m, on = ENT_K === 1; let Q = M.get(id);
  if (!Q) { const m = mk(48 * slots, 48); Q = { cv: m[0], x: m[1], n: slots, key: new Array(slots).fill(null), held: new Array(slots).fill(null), used: 0 }; M.set(id, Q); K.slots += slots; if (K.slots > BALANCE_CONFIG.perf.kept.most * (mobileDevice ? .5 : 1)) hPicTrim(Q); }
  Q.used = ++K.t;
  if (on && Q.key[slot] === key) { const S = VS.s; wctx.drawImage(Q.cv, slot * 48, 0, 48, 48, round((x - 24) * S) / S, round((y - 40) * S) / S, 48, 48); K.kept++; return Q.held[slot]; }
  let held = null; drawEnt(48, 24, 40, c => { held = fn(c) || null; }, x, y, { unlit: 1 }); K.live++;
  if (on) { const g = Q.x; g.clearRect(slot * 48, 0, 48, 48); g.drawImage(outCv, 0, 0, 48, 48, slot * 48, 0, 48, 48); Q.key[slot] = key; Q.held[slot] = held; }
  return held;
}
// too many are held: the ones longest unused are let go (but: the one just made)
function hPicTrim(but) {
  const K = HPIC, M = K.m, keep = BALANCE_CONFIG.perf.kept.keep * (mobileDevice ? .5 : 1), L = [...M].filter(q => q[1] !== but).sort((a, b) => a[1].used - b[1].used);
  for (const [id, Q] of L) { if (K.slots <= keep) break; M.delete(id); K.slots -= Q.n; }
}
// what someone does standing still: their picture is held the longer
const HSTILL = new Set(['warm', 'sit', 'rest', 'read', 'host', 'keepwatch', 'fill', 'look', 'count', 'light', 'push']);
// ---------------- people ----------------
// kit: how the weapon is held (sword, spear, bow, axe, claw, none). S: the look's limbs and clothes. w: the weapon. off: a shield
function hLookMan(S, w, off, o) { const L = Object.assign({ man: 1, S, w: w || null, off: off || null, kit: 'sword', k: 1, hat: 0 }, o); L.key = 'm' + (S.id || (S.id = ++HU.id)) + ':' + (w ? w.id || (w.id = 'w' + ++HU.id) : 0) + ':' + (off ? 1 : 0) + ':' + L.kit + ':' + L.k + ':' + L.hat + '|'; return L; }
function hManPose(kit, f, k) {
  const P = basePose(), two = kit === 'axe';
  if (kit === 'spear') { P.armA = 1.1; P.armExt = .62; P.wAng = -1.32; } else if (kit === 'bow') { P.armA = 1.2; P.armExt = .75; P.wAng = -.25; } else if (kit === 'claw') { P.armA = .35; P.armExt = .85; P.armB = .7; P.armBext = .8; P.lean = .22; P.head = .15; P.wAng = .2; } else if (two) { P.armA = .9; P.wAng = -1.25; P.armB = 1.0; P.armBext = .7; } else P.wAng = -.95;
  if (f === 'i') { P.bob = k ? .6 : 0; if (kit === 'claw') P.armA += k * .12; }
  else if (f === 'w') {
    const ph = k / 6 * 6.283, s = sin(ph), c = cos(ph); P.l1a = s * .62; P.l1b = P.l1a - max(0, c) * .55; P.l2a = -s * .62; P.l2b = P.l2a - max(0, -c) * .55; P.bob = -abs(s) * .9; P.lean += .07;
    if (kit !== 'claw') P.armB = 1.75 + s * .5; if (kit === 'sword' || kit === 'none') P.armA = 1.15 - s * .22;
  } else if (f === 'a') {
    const t = k / 2;
    if (kit === 'spear') { P.armA = lerp(1.5, 2.25, t); P.armExt = lerp(.55, .42, t); P.wAng = lerp(-.12, 0, t); P.lean = -.1 * t; P.stance = .4 * t; }
    else if (kit === 'bow') { P.armA = .08; P.armExt = 1; P.wAng = 0; P.draw = lerp(.25, 1, t); P.armB = lerp(.5, 2.7, t); P.armBext = lerp(.9, .5, t); P.lean = -.06; P.stance = .3; }
    else if (kit === 'claw') { P.armA = lerp(.2, -1.1, t); P.armExt = 1; P.armB = lerp(.6, -.6, t); P.lean = lerp(.2, -.05, t); }
    else { P.armA = lerp(.4, two ? -2.0 : -1.75, t); P.armExt = lerp(.7, .95, t); P.wAng = lerp(-1.3, two ? -2.9 : -2.5, t); P.lean = -.14 * t; P.stance = .3 * t; if (two) { P.armB = lerp(.8, -1.2, t); P.armBext = .8; } }
  } else if (f === 's') {
    if (kit === 'spear') { P.armA = k ? .5 : .04; P.armExt = k ? .8 : 1; P.wAng = k ? -.1 : .02; P.lean = k ? .14 : .3; P.stance = k ? .4 : .7; }
    else if (kit === 'bow') { P.armA = k ? .5 : .08; P.armExt = 1; P.wAng = k ? -.1 : 0; P.draw = 0; P.armB = 2.3; P.armBext = .7; P.lean = -.03; }
    else if (kit === 'claw') { P.armA = k ? .7 : .25; P.armExt = 1; P.armB = k ? .9 : .45; P.armBext = 1; P.lean = k ? .25 : .38; P.stance = .4; }
    else { P.armA = k ? 1.0 : .18; P.armExt = 1; P.wAng = k ? 1.0 : .3; P.lean = k ? .14 : .27; P.stance = k ? .3 : .6; if (two) { P.armB = k ? .9 : .3; P.armBext = .9; } }
  } else if (f === 'g') { P.stance = .55; P.lean = .08; if (kit === 'spear') { P.armA = .75; P.armExt = .75; P.wAng = -.08; } else { P.armB = .25; P.armBext = .95; P.armA = 1.3; P.wAng = -1.25; } }
  else if (f === 'h') { P.lean = -.28; P.head = .3; P.armA = 1.7; P.armB = 2.3; P.l1a = -.3; P.l2a = .25; }
  else if (f === 'd') { P.rot = -1.5; P.armA = 2.4; P.armB = 2.0; P.head = .2; }
  else if (f === 'r') { P.tuck = 1; P.crouch = 3; P.rot = k * 1.571; P.armA = 1.6; P.armB = 1.4; }
  else if (f === 'q') { P.crouch = 6.2; P.bob = k ? .5 : 0; P.lean = -.05; P.head = .05; P.armA = .5; P.armExt = .82; P.armB = .72; P.armBext = .8; }
  return P;
}
// ---------------- beasts ----------------
// len, ht: the body. leg. hx, hy: where the head sits from the shoulder; hr: its size; sn: snout. col: dark, mid, light, pale
const HBEAST = {
  wolf: { len: 17, ht: 7, leg: 6, hx: 4, hy: -3, hr: 3.3, sn: 4, ear: 2, tail: [7, 3, 2], col: ['#2f3138', '#565a66', '#8b8fa0', '#c9cdd8'], eye: '#1d131b', ruff: 1 },
  hound: { len: 15, ht: 6, leg: 6, hx: 4, hy: -3, hr: 3, sn: 4, ear: 1, flop: 1, tail: [6, -3, 1], col: ['#3d2a1e', '#7a5a3a', '#a8845c', '#e0d4b8'], eye: '#1d131b', collar: 1 },
  boar: { len: 16, ht: 9, leg: 4, hx: 3, hy: 1, hr: 4, sn: 4, ear: 1, tail: [2, -2, 1], col: ['#241a14', '#4a3628', '#6b4e36', '#8a6a4a'], eye: '#1d131b', tusk: 1, mane: 1 },
  bear: { len: 22, ht: 12, leg: 6, hx: 4, hy: 0, hr: 5, sn: 3, ear: 3, tail: null, col: ['#2b1d16', '#4a3323', '#6b4a2f', '#8a6644'], eye: '#1d131b', hump: 1 },
  stag: { len: 17, ht: 7, leg: 9, hx: 4, hy: -8, hr: 2.8, sn: 3, ear: 1, tail: [2, 0, 1], col: ['#553a27', '#8a6644', '#a8845c', '#e0d4b8'], eye: '#1d131b', antler: 1, neck: 1 },
  doe: { len: 15, ht: 6, leg: 8, hx: 4, hy: -7, hr: 2.6, sn: 3, ear: 2, tail: [2, 0, 1], col: ['#553a27', '#96724c', '#b8946c', '#e0d4b8'], eye: '#1d131b', neck: 1 },
  hare: { len: 7, ht: 4, leg: 2, hx: 2, hy: -1, hr: 2, sn: 1, ear: 4, tail: [1, -1, 2], col: ['#5a4a3a', '#96826a', '#b8a488', '#e8e3d2'], eye: '#1d131b' },
  fox: { len: 13, ht: 5, leg: 4, hx: 3, hy: -2, hr: 2.6, sn: 4, ear: 2, tail: [9, 1, 3], col: ['#5c2c14', '#c2601d', '#e8853a', '#f4efe6'], eye: '#1d131b', tip: 1 },
  gaunt: { len: 19, ht: 6, leg: 8, hx: 5, hy: -1, hr: 3.2, sn: 5, ear: 0, tail: [8, 4, 1], col: ['#0e0b14', '#231c2e', '#3a3048', '#5a4a6a'], eye: '#1d131b', mane: 1, spine: 1 }
};
function hBeastRig(c, B, f, k, tint) {
  const C = B.col, by = -(B.leg + B.ht / 2), top = -(B.leg + B.ht); let ph = 0, amp = 0, sx = 0, low = 0, rear = 0;
  if (f === 'w') { ph = k / 4 * 6.283; amp = .55; } else if (f === 'a') { sx = -1 - k; low = 1 + k; amp = 0; } else if (f === 's') { sx = k ? 1 : 3; low = k ? 0 : 1; ph = .9; amp = .7; } else if (f === 'h') { sx = -2; low = -1; } else if (f === 'i') low = k ? .5 : 0;
  c.save();
  if (f === 'd') { c.translate(0, B.leg - 1); low = B.neck ? 6 : 2; }
  if (B.hump && f === 'a') { c.translate(-2, 0); c.rotate(-.32 * (k + 1)); rear = 1; }
  c.translate(sx, 0);
  const fx = B.len / 2 - 2.5, hx0 = -B.len / 2 + 2.5, leg = (x, o, far) => { const a = f === 'd' ? 1.25 + (far ? .2 : 0) : f === 'w' || f === 's' ? sin(ph + o) * amp : 0, l = B.leg + 1; seg(c, x, -B.leg - 1, x + sin(a) * l, -B.leg - 1 + cos(a) * l - (f === 'w' && cos(ph + o) > .3 ? 1 : 0), B.leg > 7 ? 1.6 : 2.2, far ? C[0] : C[1]); };
  leg(fx - 1, 3.14, 1); leg(hx0 + 1, 0, 1);
  if (B.tail) { const [tl, td, tw] = B.tail, tx = -B.len / 2 + 1, ty = top + 2.5; seg(c, tx, ty, tx - tl, ty + td + (f === 'w' ? sin(ph) : 0), tw, B.tip ? C[2] : C[1]); if (B.tip) { c.fillStyle = C[3]; c.fillRect(tx - tl - 1, ty + td - 1, 3, 3); } }
  // the body: dark below, lit along the back
  c.fillStyle = C[1]; c.beginPath(); c.ellipse(0, by, B.len / 2, B.ht / 2, 0, 0, 6.283); c.fill();
  if (B.hump) { c.beginPath(); c.ellipse(B.len * .2, by - B.ht * .3, B.len * .26, B.ht * .4, 0, 0, 6.283); c.fill(); }
  c.fillStyle = C[2]; c.beginPath(); c.ellipse(0, by - B.ht * .2, B.len / 2 - 1.5, B.ht * .26, 0, 0, 6.283); c.fill();
  c.fillStyle = C[0]; c.beginPath(); c.ellipse(-1, by + B.ht * .34, B.len / 2 - 2.5, B.ht * .17, 0, 0, 6.283); c.fill();
  if (B.mane) { c.fillStyle = C[0]; for (let x = -B.len / 2 + 3; x < B.len / 2 - 1; x += 2) c.fillRect(x, top - 1 - ((x | 0) & 1), 1.4, 2.5); }
  if (B.spine) { c.fillStyle = C[3]; for (let x = -B.len / 2 + 4; x < B.len / 2 - 2; x += 3) c.fillRect(x, top + 1, 1, 1); }
  leg(fx, 0, 0); leg(hx0, 3.14, 0);
  // the neck and the head
  const nx = B.len / 2 - 2, ny = top + 3, hx = nx + B.hx + (f === 's' && !k ? 2 : 0), hy = ny + B.hy + low + (rear ? -1 : 0);
  if (B.neck) seg(c, nx - 1, ny + 1, hx - 1, hy + 1, 3.2, C[1]);
  if (B.ruff) { c.fillStyle = C[3]; c.beginPath(); c.ellipse(nx + 1, ny + 1.5, 2.6, 3, 0, 0, 6.283); c.fill(); }
  if (B.collar && tint) { c.fillStyle = tint; c.fillRect(nx, ny - 1, 2, 5); }
  c.fillStyle = C[1]; c.beginPath(); c.ellipse(hx, hy, B.hr, B.hr * .9, 0, 0, 6.283); c.fill();
  c.fillStyle = C[2]; c.fillRect(hx, hy - B.hr * .2, B.sn + B.hr * .6, B.hr * .95); c.fillStyle = C[0]; c.fillRect(hx + B.sn + B.hr * .6 - 1, hy - B.hr * .2, 1.4, 1.6);
  if (f === 's' && !k) { c.fillStyle = '#7a1f1f'; c.fillRect(hx + B.hr * .5, hy + B.hr * .55, B.sn, 1.2); c.fillStyle = '#f4efe6'; c.fillRect(hx + B.hr * .5 + 1, hy + B.hr * .45, 1, 1); c.fillRect(hx + B.hr * .5 + 3, hy + B.hr * .45, 1, 1); }
  if (B.tusk) { c.fillStyle = '#f4efe6'; c.fillRect(hx + B.sn, hy + B.hr * .5, 1.2, -2.6); }
  c.fillStyle = f === 'd' ? C[0] : B.eye; c.fillRect(hx + B.hr * .25, hy - B.hr * .45, 1.3, f === 'd' ? .8 : 1.3);
  c.fillStyle = B.flop ? C[0] : C[1];
  if (B.ear === 4) { c.fillRect(hx - 1.5, hy - B.hr - 4, 1.6, 5); c.fillRect(hx + .2, hy - B.hr - 3.5, 1.4, 4.5); }
  else if (B.flop) c.fillRect(hx - B.hr * .8, hy - B.hr * .5, 2, B.hr + 1.5);
  else if (B.ear === 3) { c.beginPath(); c.ellipse(hx - B.hr * .5, hy - B.hr * .9, 1.7, 1.7, 0, 0, 6.283); c.fill(); }
  else if (B.ear) { c.beginPath(); c.moveTo(hx - B.hr * .9, hy - B.hr * .5); c.lineTo(hx - B.hr * .5, hy - B.hr - B.ear - 1); c.lineTo(hx + .3, hy - B.hr * .7); c.fill(); }
  if (B.antler) { const ax = hx - 1, ay = hy - B.hr; seg(c, ax, ay, ax - 2, ay - 7, 1.2, C[3]); seg(c, ax - 1, ay - 4, ax + 3, ay - 7, 1.2, C[3]); seg(c, ax - 2, ay - 6, ax - 5, ay - 8, 1.1, C[3]); seg(c, ax + 1, ay - 2, ax + 4, ay - 3, 1.1, C[3]); }
  // (68-wildlife.js: a moose's broad antlers; a goat's horns, swept back, and its beard; a badger's striped face; a hen in a fox's mouth, in its own colour)
  if (B.palm) { const ax = hx - 1, ay = hy - B.hr; c.fillStyle = C[3]; c.beginPath(); c.moveTo(ax, ay + 1); c.lineTo(ax - 5, ay - 2); c.lineTo(ax - 7, ay - 6); c.lineTo(ax - 4, ay - 4.5); c.lineTo(ax - 3, ay - 8); c.lineTo(ax - 1, ay - 4.5); c.lineTo(ax + 1, ay - 8); c.lineTo(ax + 2.5, ay - 4); c.lineTo(ax + 5, ay - 6.5); c.lineTo(ax + 4.5, ay - 1.5); c.fill(); }
  if (B.horn) { const ax = hx - .5, ay = hy - B.hr + .5; seg(c, ax, ay, ax - 2.5, ay - 4.5, 1.3, C[3]); seg(c, ax - 2.5, ay - 4.5, ax - 5.5, ay - 4, 1.2, C[3]); }
  if (B.beard) { c.fillStyle = C[3]; c.fillRect(hx + B.hr * .5, hy + B.hr * .7, 1.2, 2.4); }
  if (B.stripe) { c.fillStyle = C[3]; c.fillRect(hx - B.hr * .6, hy - B.hr * .85, B.sn + B.hr * 1.2, 1); c.fillRect(hx + B.hr * .1, hy + B.hr * .35, B.sn + B.hr * .4, .9); }
  if (B.hold) { const mx = hx + B.sn + B.hr * .6, my = hy + B.hr * .5; c.fillStyle = tint || '#f4efe6'; c.beginPath(); c.ellipse(mx + .5, my + 1.8, 2.8, 2.2, 0, 0, 6.283); c.fill(); c.fillRect(mx + 2, my + 3, 1.4, 2.6); c.fillStyle = '#d9532f'; c.fillRect(mx + 2, my + 5.4, 1.4, 1.1); c.fillStyle = '#e8a23c'; c.fillRect(mx - 1.6, my + 3.6, 1, 2.2); c.fillRect(mx, my + 3.8, 1, 1.8); }
  c.restore();
}
// a bird, seen from above with its wings out
function hBirdRig(c, col, f, k) {
  const sp = f === 's' ? 2 : f === 'w' ? [9, 7, 4, 7][k] : 8, bk = f === 's' ? 1 : 0;
  c.fillStyle = col[1]; c.beginPath(); c.moveTo(-1, -1); c.lineTo(-4 - bk, -sp); c.lineTo(2, -2); c.fill(); c.beginPath(); c.moveTo(-1, 1); c.lineTo(-4 - bk, sp); c.lineTo(2, 2); c.fill();
  c.fillStyle = col[0]; c.fillRect(-5 - bk, -sp, 2, 1.5); c.fillRect(-5 - bk, sp - 1.5, 2, 1.5);
  c.fillStyle = col[2]; c.beginPath(); c.ellipse(0, 0, 4.5, 2.2, 0, 0, 6.283); c.fill(); c.fillStyle = col[1]; c.fillRect(-7, -1.5, 3, 3); c.fillStyle = col[3]; c.fillRect(3, -1, 2, 2); c.fillStyle = '#ffd35a'; c.fillRect(5, -.6, 1.6, 1.2);
}
const HBIRD = { hawk: ['#3d2a1e', '#7a5a3a', '#a8845c', '#e0d4b8'], crow: ['#0e0b14', '#231c2e', '#3a3048', '#231c2e'] };
function hLookBeast(kind, o) { const L = Object.assign({ beast: kind, k: 1, tint: '' }, o); L.key = 'b' + kind + ':' + L.k + ':' + L.tint + '|'; return L; }
// the picture of a look in a pose
function hFigure(L, f, k, flash) {
  const key = L.key + f + k + (flash ? 'F' : ''); let s = HU.spr.get(key); if (s) return s;
  if (HU.spr.size > 2600) HU.spr.clear();
  if (L.man && f === 'z') s = hSnap(96, 44, 66, c => { if (L.k !== 1) c.scale(L.k, L.k); hSleepRig(c, L.S, HBLANKET[4], k); }, flash);
  else if (L.man) { const P = hManPose(L.kit, f, k), down = f === 'q'; if (L.hat) P.hat = L.hat; s = hSnap(96, 44, 66, c => { if (L.k !== 1) c.scale(L.k, L.k); if (down && L.w && L.w.held) { const w = L.w.held; c.save(); c.translate(-10, -1); c.rotate(-.12); c.drawImage(w, -(w.width >> 1), -(w.height >> 1)); c.restore(); } drawRig(c, P, L.S, down ? null : L.w, null, down ? null : L.off); }, flash); }   // (sat down: what they carry lies beside them)
  else if (L.rig && HRIG[L.rig]) s = hSnap(96, 44, 76, c => { if (L.k !== 1) c.scale(L.k, L.k); HRIG[L.rig](c, f, k, L); }, flash);   // (the shapeless: wraiths, spirits, golems, 30-bestiary.js)
  else if (HBIRD[L.beast]) s = hSnap(40, 20, 20, c => { if (L.k !== 1) c.scale(L.k, L.k); hBirdRig(c, HBIRD[L.beast], f, k); }, flash);
  else s = hSnap(96, 44, 70, c => { if (L.k !== 1) c.scale(L.k, L.k); hBeastRig(c, HBEAST[L.beast], f, k, L.tint); }, flash);
  HU.spr.set(key, s); return s;
}
// which pose a unit is in at this moment: [pose, step]
function hFrameOf(u) {
  const man = u.look && u.look.man;
  if (u.dead || u.st === 'down') return ['d', 0];
  if (u.st === 'stun') return ['h', 0];
  if (u.st === 'roll') return man ? ['r', min(3, floor((1 - u.stT / 16) * 4))] : ['w', (HU.t >> 2) & 3];
  if (u.st === 'wind') { const w = u.windT || max(3, round(HKIT[u.kit].wind * (u.fast || 1))), k = 1 - u.stT / w; return ['a', man ? min(2, floor(k * 3)) : min(1, floor(k * 2))]; }
  if (u.st === 'rec' && HU.t - u.struck < 9) return ['s', HU.t - u.struck < 4 ? 0 : 1];
  if (u.fly) return ['w', (HU.t >> 3) & 3];
  if (HSWIM.dr === 2 && man) return ['w', (HU.t >> 3) % 6];   // (treading water: arms and legs going. 66-lands.js)
  const go = u.moving / (u === HU.cmd ? hWeightK() : u.coW ? BALANCE_CONFIG.arms.load.least : 1);   // (a load slows a warden, but whoever goes slowly under one still walks: 96-arms.js)
  if (man && (u.guard || u.brace) && go < .3) return ['g', 0];
  if (go > .22) return ['w', floor(u.walk) % (man ? 6 : 4)];
  if (man && u.sitT > 0) { if (u === HU.cmd && hResting()) return ['z', sin(performance.now() / 700) > .1 ? 1 : 0]; if (hSatDown(u)) return ['q', ((HU.t + u.id * 7) >> 6) & 1]; }   // (a warden by the fire: 56-fireside.js)
  return ['i', ((HU.t + u.id * 7) >> 5) & 1];
}
function hUnitDraw(c, u, x, y, ghost) {
  { const W = HSWIM.dr ? null : hSwimOf(u); if (W) { hSwimDraw(c, u, x, y, ghost, W); return; } }   // (in the water: only what is above it is seen. 66-lands.js)
  const L = u.look; if (!L) return;
  if (u.fly && !ghost) { const d = atan2(sin(u.ang - (u.dang === undefined ? u.ang : u.dang)), cos(u.ang - (u.dang === undefined ? u.ang : u.dang))); u.dang = (u.dang === undefined ? u.ang : u.dang) + d * .12; }   // (a bird turns smoothly, whatever its mind does from one tick to the next)
  const fr = hFrameOf(u), s = hFigure(L, fr[0], fr[1], u.flash > 2 && !u.dead), X = round(x), up = u.fly ? 18 + sin((HU.t + u.id * 9) * .05) * 2 : 0, Y = round(y - up);
  const veil = (u.lurk || u.ghost) && !u.dead ? hVeil(u) : 1;   // (a pack lying up in the trees, a wraith: 30-bestiary.js)
  if (ghost) c.globalAlpha = ghost * veil; else if (u.dead && u.deadT > 1300) c.globalAlpha = max(0, 1 - (u.deadT - 1300) / 200); else if (veil < 1) c.globalAlpha = veil;
  // the shadow
  if (!u.dead && !ghost) { c.fillStyle = 'rgba(10,7,20,.26)'; const w = u.fly ? 4 : round(u.r * 1.2 * (L.man ? 1 : 1.5)); c.fillRect(X - w, round(y) - 1, w * 2 + 1, 2); c.fillRect(X - w + 1, round(y) - 2, w * 2 - 1, 4); }
  if (u.slung && !u.dead && !ghost) hSlungDraw(c, u, X, Y);   // (one of yours, carried off: 78-twists.js)
  const cr = u.crouch && !u.dead ? hCrouchK(u) : 0;   // (a beast about to dart: low and wide, 71-danger.js)
  const tp = u.trip && !u.dead && !u.fly ? hTripTilt(u) : 0;   // (a foot caught on a rock: pitched forward, and coming upright again. 67-sway.js)
  if (u.fly) { c.save(); c.translate(X, Y); c.rotate(u.dang === undefined ? u.ang : u.dang); c.drawImage(s.cv, -s.ox, -s.oy); c.restore(); }
  else if (tp) { c.save(); c.translate(X, Y); c.rotate(tp); if (u.face < 0) c.scale(-1, 1); c.drawImage(s.cv, -s.ox, -s.oy); c.restore(); }
  else if (u.face < 0 || cr) { c.save(); c.translate(X, Y); c.scale((u.face < 0 ? -1 : 1) * (1 + cr * .12), 1 - cr * .26); c.drawImage(s.cv, -s.ox, -s.oy); c.restore(); }
  else c.drawImage(s.cv, X - s.ox, Y - s.oy);
  if (u === HU.cmd && !ghost && !u.dead && fr[0] !== 'q' && fr[0] !== 'z') { if (tp) { c.save(); c.translate(X, Y); c.rotate(tp); c.translate(-X, -Y); hPackFrameDraw(c, u, X, Y); c.restore(); } else hPackFrameDraw(c, u, X, Y); }   // (5.9: PACK FRAMES, on your back: 96-seen.js)
  // over a veteran a silver chevron, over a champion two of gold (a soldier's rank, seen from across the field)
  if (u.ins && !u.dead && u.st !== 'down' && !ghost) {
    const ty = Y - s.oy - 3, col = u.ins > 1 ? '#ffd35a' : '#d8dce8', n = u.ins > 1 ? 2 : 1; c.fillStyle = 'rgba(14,11,20,.55)'; c.fillRect(X - 3, ty - 2 - (n - 1) * 3, 7, 4 + (n - 1) * 3);
    c.fillStyle = col; for (let k = 0; k < n; k++) { const yy = ty - k * 3; c.fillRect(X - 2, yy - 1, 1, 1); c.fillRect(X + 2, yy - 1, 1, 1); c.fillRect(X - 1, yy, 1, 1); c.fillRect(X + 1, yy, 1, 1); c.fillRect(X, yy + 1, 1, 1); }
  }
  c.globalAlpha = 1;
}
