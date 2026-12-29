// ============================================================
//  THE HEARTH: the beasts about the town, and the sparks off the forge.
//  Hens, pigs and sheep in the yards of the fields (more of them as a field is raised), horses at the stables, and a dog
//  for every two homes (BALANCE_CONFIG.village.beasts). They wander their yard by day, pecking and grazing, and stand still
//  in the dark; hens scatter from someone running (97-small.js); a dog keeps to the street before its home and lies down at the door at night, trots over to the warden,
//  takes a pat, and barks at whatever of the raiders' or the wild's comes near. None of it is kept: it is worked out again
//  from what stands.
// ============================================================
const HANIM = { key: '', list: [], spr: {}, barkT: 0 };
const HANIM_OF = { hens: 'hen', pigs: 'pig', sheep: 'sheep', horses: 'horse' };
// each beast's pictures (facing right): standing, at the ground (pecking, rooting, grazing) and, for a dog, lying down;
// and its colours
const HANIM_ART = {
  hen: { sp: .28, f: [['....r..', '...wwo.', 'w..ww..', 'wwwww..', '.www...', '..y.y..'], ['.......', 'w......', 'ww.....', 'wwwwr..', '.wwwwwo', '..y.y..']],
    pal: [{ w: '#f4efe6', r: '#d9532f', o: '#e8a23c', y: '#e8a23c' }, { w: '#c98a4a', r: '#d9532f', o: '#e8a23c', y: '#e8a23c' }, { w: '#8a5a34', r: '#c94a4e', o: '#e8a23c', y: '#c98a3a' }] },
  pig: { sp: .22, f: [['.......p..', '.pppppppp.', 'tppppppkpn', '.ppppppppn', '.pppppppp.', '.d.d..d.d.'], ['..........', '.pppppppp.', 'tpppppppp.', '.ppppppkp.', '.ppppppppn', '.d.d..d.dn']],
    pal: [{ p: '#e8a8a0', k: '#120d1f', n: '#c97f78', t: '#c97f78', d: '#7a4a44' }, { p: '#d9b09a', k: '#120d1f', n: '#b8806a', t: '#b8806a', d: '#6e4d33' }, { p: '#4a4048', k: '#d9a682', n: '#7a6a70', t: '#4a4048', d: '#2a2228' }] },
  sheep: { sp: .2, f: [['..........', '.wwwwww...', 'wwwwwwwwkk', 'wwwwwwwwkk', '.wwwwwww..', '.k.k..k.k.', '.k.k..k.k.'], ['..........', '.wwwwww...', 'wwwwwwww..', 'wwwwwwwwk.', '.wwwwwwwkk', '.k.k..k.kk', '.k.k..k.k.']],
    pal: [{ w: '#e8e2d4', k: '#3a3238' }, { w: '#d4ccbc', k: '#5a4a40' }, { w: '#4a4048', k: '#2a2228' }] },
  horse: { sp: .3, f: [['...........m..', '..........mhh.', '.........mhhhk', '.........mhh..', '.hhhhhhhhhhh..', 'mhhhhhhhhhhh..', 'mhhhhhhhhhh...', 'm.hhhhhhhhh...', '..h.h...h.h...', '..h.h...h.h...', '..d.d...d.d...'],
    ['..............', '..............', '..............', '..............', '.hhhhhhhhhm...', 'mhhhhhhhhhhm..', 'mhhhhhhhhhhhh.', 'm.hhhhhhhh.hh.', '..h.h...h.hhk.', '..h.h...h.h...', '..d.d...d.d...']],
    pal: [{ h: '#8a5a34', m: '#3a2618', k: '#2a1e18', d: '#1d131b' }, { h: '#5a3a24', m: '#1d131b', k: '#1d131b', d: '#120d1f' }, { h: '#c9b998', m: '#f4efe6', k: '#6e604b', d: '#3a3238' }, { h: '#3a3238', m: '#1d1820', k: '#120d1f', d: '#120d1f' }] },
  dog: { sp: .45, f: [['......e..', '......bbk', 't....bbb.', '.bbbbbb..', '.b.b.b.b.', '.d.d.d.d.'], ['......e..', '......bbk', 't....bbb.', '.bbbbbb..', '..b.b.b.b', '..d.d.d.d'], ['.........', '.........', '.........', '......ebk', 'tbbbbbbb.', '.bbbbbbb.']],
    pal: [{ b: '#8a6a4a', e: '#5a4028', k: '#120d1f', t: '#8a6a4a', d: '#5a4028' }, { b: '#c9a06a', e: '#8a6a4a', k: '#120d1f', t: '#c9a06a', d: '#8a6a4a' }, { b: '#3a3238', e: '#1d1820', k: '#120d1f', t: '#3a3238', d: '#1d1820' }, { b: '#e0d4b8', e: '#8a6a4a', k: '#120d1f', t: '#e0d4b8', d: '#8a6a4a' }] }
};
function hAnimSpr(k, v, fr) { const id = k + v + ':' + fr, A = HANIM_ART[k]; return HANIM.spr[id] || (HANIM.spr[id] = outlined(spr(A.f[fr], A.pal[v % A.pal.length]))); }
// what the beasts are worked out from: the fields and the stables and their levels, and the homes
function hAnimKey() { let s = HS.fire > 0 ? '1' : '0'; for (const k of Object.keys(HS.lots).sort()) { const L = HS.lots[k]; if (L.lv > 0 && (L.k === 'farm' || L.k === 'stables' || L.k === 'house')) s += k + L.k[0] + L.lv + (L.x !== undefined ? '@' + L.x + ',' + L.y : ''); } return s; }
function hAnimBuild() {
  const S = HS, B = BALANCE_CONFIG.village.beasts, old = new Map(HANIM.list.map(a => [a.id, a])), out = [];
  const put = (id, k, home, box, v) => {
    const o = old.get(id); if (o) { o.box = box; out.push(o); return; }
    const x = frand(box[0], box[2]), y = frand(box[1], box[3]); out.push({ id, k, home, box, v, x, y, px: x, py: y, tx: x, ty: y, face: Math.random() < .5 ? -1 : 1, t: (Math.random() * 200) | 0, wait: 40, mv: 0, ph: 0, seed: (Math.random() * 999) | 0, pat: 0, bark: 0, lie: 0 });
  };
  if (S.fire > 0) for (const key of Object.keys(S.lots).sort()) {
    const L = S.lots[key]; if (L.lv < 1) continue; const [mx, by] = hLotAt(key), lv = L.lv - 1, n = q => { const a = B[q]; return a[min(lv, a.length - 1)] | 0; };
    // (in the strip of open ground before the yard, where they are not lost among the crops)
    if (L.k === 'farm') { const box = [mx - 26, by + 4, mx + 26, by + 10]; for (const q of ['hens', 'pigs', 'sheep']) for (let i = 0; i < n(q); i++) put(key + q + i, HANIM_OF[q], key, box, (hh(i, hLotNum(key), L.seed | 0) * 4) | 0); }
    if (L.k === 'stables') { const box = [mx - 26, by + 4, mx + 26, by + 11]; for (let i = 0; i < n('horses'); i++) put(key + 'h' + i, 'horse', key, box, (hh(i, hLotNum(key), (L.seed | 0) + 3) * 4) | 0); }
  }
  const homes = S.fire > 0 ? Object.keys(S.lots).filter(k => S.lots[k].k === 'house' && S.lots[k].lv > 0).sort() : [];
  for (let i = 0; i < min(B.dogs, floor(homes.length / B.dogPer)); i++) { const key = homes[i * B.dogPer], d = hHomeDoor(key); put('dog' + key, 'dog', key, [d[0] - 34, d[1] + 3, d[0] + 34, d[1] + 14], (hh(i, hLotNum(key), 7) * 4) | 0); }
  HANIM.list = out;
}
// a tick of each: by day about its yard (a dog to the warden if they are near, and calm); at night still, a dog lying
// down at its door; a dog barks at a raider near
function hAnimTick() {
  if (TOWN.t % 30 === 3) { const k = hAnimKey(); if (k !== HANIM.key) { HANIM.key = k; hAnimBuild(); } }
  const day = G.dn > .3, B = BALANCE_CONFIG.village.beasts, u = HU.cmd, calm = !hRaidOn() && !HWD.danger;
  for (const a of HANIM.list) {
    a.px = a.x; a.py = a.y; a.mv = 0; a.t++; if (a.pat > 0) a.pat--; if (a.bark > 0) a.bark--;
    const A = HANIM_ART[a.k], b = a.box;
    if (a.k === 'dog' && (a.t + a.seed) % 40 === 0) { const foe = hFoeNear({ team: 0, x: a.x, y: a.y }, B.bark); if (foe) { a.bark = 34; a.face = foe.x >= a.x ? 1 : -1; if (HANIM.barkT <= TOWN.t && u && abs(a.x - u.x) < 320 && abs(a.y - u.y) < 220) { HANIM.barkT = TOWN.t + 70; sfx('bark', 14); hPopAt(a.x + a.face * 5, a.y - 14, 'WOOF', '#ffb347'); } } }
    if (a.bark > 0 || a.pat > 0) continue;
    if (a.run > 0) a.run--; if (a.k === 'hen' && u && !(a.run > 8)) hTinyScatter(a, u);
    if (!day) { a.lie = a.k === 'dog' ? 1 : 0; if (a.k === 'dog') { const d = hHomeDoor(a.home); a.tx = d[0] + 7; a.ty = d[1] + 4; } else if (!a.run) continue; }
    else { a.lie = 0; if (a.k === 'dog' && u && !u.dead && calm && hypot(u.x - a.x, u.y - a.y) < 70 && u.y > b[1] - 30 && u.y < b[3] + 30) { a.tx = u.x - (u.x >= a.x ? 12 : -12); a.ty = clamp(u.y + 2, b[1], b[3]); } else if (a.t > a.wait) { a.t = 0; a.wait = 120 + ((Math.random() * 260) | 0); a.tx = frand(b[0], b[2]); a.ty = frand(b[1], b[3]); } }
    const dx = a.tx - a.x, dy = a.ty - a.y, d = hypot(dx, dy); if (d < 1) continue;
    const sp = min(d, a.run > 0 ? 1.5 : A.sp * (a.lie || !day ? .6 : 1)); a.x += dx / d * sp; a.y += dy / d * sp; a.mv = 1; a.ph += sp; if (abs(dx) > .2) a.face = dx > 0 ? 1 : -1;
  }
  // the forge's chimney throws sparks while the smiths are at it
  if (day && TOWN.t % 23 === 5) for (const key in HS.lots) {
    const L = HS.lots[key]; if (L.k !== 'forge' || L.lv < 1 || L.short || L.fire || !hWorkers(key) || HS.low) continue; const [mx, by] = hLotAt(key); if (abs(mx - TOWN.camX) > 420) continue;
    const s = hearthSprite('forge', L.lv, L.seed), q = s.smoke.length ? s.smoke[(TOWN.t / 23 | 0) % s.smoke.length] : [s.door, 8]; hFx('spark', mx - s.ax + q[0] + frand(-1, 1), by - s.h + q[1] - 2, { life: 12 + ((Math.random() * 8) | 0) });
  }
}
// the beasts as things that stand
function hAnimList(list, lights, x0, x1, y0, y1) {
  const al = TOWN.al || 1;
  for (const a of HANIM.list) { if (a.x < x0 || a.x > x1 || a.y < y0 || a.y > y1) continue; const x = lerp(a.px, a.x, al), y = lerp(a.py, a.y, al); list.push([a.y, 2, () => hAnimDraw(a, x, y)]); }
}
function hAnimDraw(a, x, y) {
  const t = TOWN.t + a.seed, hop = a.pat > 0 ? -abs(sin(t * .3)) * 2 : a.bark > 0 ? -abs(sin(t * .5)) * 1.5 : a.mv ? -abs(sin(a.ph * .9)) * .8 : 0;
  const fr = a.k === 'dog' ? (a.lie && !a.mv ? 2 : a.mv ? ((a.ph * .35) | 0) & 1 : 0) : a.mv || G.dn <= .3 ? 0 : (t % 150) < 60 ? 1 : 0, s = hAnimSpr(a.k, a.v, fr);
  ctx.save(); ctx.translate(round(x), round(y + hop)); ctx.scale(a.face, 1); ctx.drawImage(s, -(s.width >> 1), -s.height + 1);
  if (a.k === 'dog' && a.pat > 0 && (t >> 2) & 1) { ctx.fillStyle = INK; ctx.fillRect(-(s.width >> 1), -5, 1, 2); }   // (the tail going)
  ctx.restore();
}
// what the warden can do among them: give a dog a pat
function hAnimNear(put) {
  for (const a of HANIM.list) if (a.k === 'dog' && !a.bark) put(a.x, a.y, 16, { label: 'pat the dog', ref: 'dog' + a.id, h: 12, act: () => { a.pat = 90; a.face = HU.cmd && HU.cmd.x >= a.x ? 1 : -1; sfx('ui'); hPopAt(a.x, a.y - 14, 'good dog', '#ffd35a'); } }, 6);
}
// (a dog barks twice, a voice and never a note: 71-danger.js HCRY_OF)
