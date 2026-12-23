// ================================================================
//  PLANS (phase U: "make the game unlockable"). A town can lay a building out only once it knows how one is built:
//  its plan. A new town knows the common craft (a tent, a stockpile, a woodcutters' camp, a field, a lantern, a
//  wayfire, the clearing of trees). Every other plan is learned:
//    by doing     a plain craft comes of a deed of your own hands or your town's, counted where you can see it
//                 (break stone: the stonecutters' yard; scout the palisade: the drill yard; and so on)
//    by a find    a LOST BLUEPRINT (60-explore.js: out of a ruin, a barrow, an old mine or a stronghold's vault)
//                 teaches any plan BUILD names, at once
//    by the fire  with neither, the town works a plan out by the fire, one at a time, over a day or two
//  The last two work for every plan, so no country can dead-end. A town from before plans knows them all.
//    HS.craft            { known: { plan: 1 }, did: { deed: n }, prog: { plan: 0..1 }, study: plan | '', at }
//    hCraftKnown(kind)   whether a kind can be laid out as far as its plan goes (47-freeform.js hKindWhy asks)
//    hCraftGoal(kind)    the goal that asks to learn it (69-first-hour.js hGoalBuild, 93-goals.js hGoalGate)
//    hCraftShown(first)  the plans BUILD names now (35-ledger.js hLedBuild), drawn by hCraftRow
//    hCraftDid(id, n)    a deed done by hand (15-warden.js, 12-units.js, 17-sites.js, 8-panels.js tell of theirs)
//  Every number is in BALANCE_CONFIG.craft
// ================================================================
const HCRAFTS = { all: false };   // (all: every plan counts as known. For the tests of other things: tests/helpers/hearth.py sets it. Never saved)
const HCC = () => BALANCE_CONFIG.craft;
// the plan a kind is built from: the village's trimmings (paving, fences, benches, flowers and the rest) share one
const hCraftKey = kind => kind === 'pave' || (HB[kind] && HB[kind].decor) ? 'village' : kind;
// every plan that has to be learned, in the order BUILD names them. deed: the deeds that teach it (any one of them).
// lost: no deed teaches it: a lost blueprint, or the town working it out. a: how a line names it, where its own name
// will not do. What is not here is the common craft, known from the first day
const HCRAFT = {
  mason: { deed: ['stone'] }, brazier: { deed: ['rekindle', 'fire3'] }, barracks: { deed: ['scout', 'foe'] }, forge: { deed: ['iron'] }, keep: { deed: ['folk'] }, well: { deed: ['fields'] },
  tower: { deed: ['raid'] }, gate: { deed: ['scout', 'raid'] }, healer: { deed: ['salve'] }, kennel: { deed: ['den'] }, mine: { deed: ['ore'] }, sawmill: { lost: 1 }, lodge: { deed: ['builds'] },
  council: { lost: 1 }, village: { deed: ['hamlet'], n: 'PAVING AND FENCES', a: 'paving, fences, benches and flowerbeds', d: 'Setts for the ground, fences and low walls, benches, flowerbeds, a banner: what makes a town a place to live in.' },
  stoneworks: { lost: 1 }, market: { lost: 1 }, tavern: { lost: 1 }, mill: { lost: 1 }, range: { lost: 1 }, apothecary: { lost: 1 }, stables: { lost: 1 }, spire: { deed: ['spells'] }, shrine: { deed: ['runes'] }
};
// (the witch's tower and the runic shrine are not built now, 28-witch.js HSPELL_ON, 35-ledger.js HLED_GRP: there is no plan
// for either to ask for, work out or spend a lost blueprint on)
if (!HSPELL_ON) { delete HCRAFT.spire; delete HCRAFT.shrine; }
const hCraftName = key => HCRAFT[key] && HCRAFT[key].n ? HCRAFT[key].n : key === 'gate' ? HGATE[1].n : hNm(key);
const hCraftA = key => HCRAFT[key] && HCRAFT[key].a ? HCRAFT[key].a : hNmA(hCraftName(key).toLowerCase());
const hCraftFire = key => key === 'gate' ? 2 : key === 'village' ? 1 : HB[key] ? HB[key].fire : 1;
const hCraftPic = key => key === 'gate' ? hearthSprite('gate', 1, 0) : key === 'village' ? hearthSprite('setts', 1, 0) : hearthSprite(key, 1, 0);
// one line of what the thing is for (never its price: nobody here knows how one is built yet)
const hCraftFor = key => { const d = HCRAFT[key] && HCRAFT[key].d ? HCRAFT[key].d : key === 'gate' ? 'Shuts a road into the town: whoever comes down it must break the gate first.' : HB[key] ? HB[key].d : ''; const i = d.search(/[.:] /); return i > 0 ? d.slice(0, i) + '.' : d; };

// ---------------- the deeds ----------------
const hCraftCount = kind => { let n = 0; for (const k in HS.lots) if (HS.lots[k].k === kind && HS.lots[k].lv > 0) n++; return n; };
// buildings standing: what has a yard or a door (not a lantern, a fire, or the village's trimmings)
const hCraftBuilt = () => { let n = 0; for (const k in HS.lots) { const L = HS.lots[k], D = HB[L.k]; if (L.lv > 0 && D && D.row !== 'x') n++; } return n; };
const hCraftNode = k => { const n = typeof hNodeNearest === 'function' ? hNodeNearest(k) : null; return n ? [n.x, n.y] : null; };
// each: n how much of it is done (none: counted by hCraftDid); say(of) the deed in words; done: what is said when it
// teaches; at: where it is done, for a goal's pointer; ok: whether it can be done in this country at all
const HCDEED = {
  stone: { say: of => 'break ' + of + ' stone with your own hands', done: 'You have broken enough stone to know how a yard of it is worked.', at: () => hCraftNode('stone') },
  ore: { say: of => 'dig ' + of + ' ore with your own hands', done: 'You have dug enough ore to know where a pit should go.', at: () => hCraftNode('ore') },
  iron: { n: () => max(HS.craft.did.iron || 0, floor(hHave('iron'))), say: of => 'have ' + of + ' iron at once (a wreck on the road holds some)', done: "Iron enough to work, and among it a smith's tongs: you can see how they were used.", at: () => { const w = hIronWreck(); return w ? [w.x, w.y] : null; } },
  foe: { say: of => 'fell ' + of + ' foes with your own hand', done: 'You have fought enough to know what a yard should drill.' },
  scout: { n: () => HS.sanct && HS.sanct.scout ? 1 : 0, say: () => 'scout the bandit palisade', done: 'You watched them behind their stakes: how they drill, and how the stakes are set.', ok: () => !!hSanctCamp(), at: () => { const o = hSanctAt('overlook'), cm = hSanctCamp(); return o ? [o.x, o.y] : cm ? [cm.x, cm.y] : null; } },
  raid: { n: () => min(1, HS.raids | 0), say: () => 'see a raid off', done: 'You have seen how they come, and from where.' },
  den: { say: () => 'make a den of beasts quiet', done: 'You have seen how a den is kept, and what its young want.', at: () => { const den = HC.sites.find(q => q.kind === 'den' && HC.regs[q.reg].home && !hLandOf(q).c); return den ? [den.x, den.y] : null; } },
  rekindle: { n: () => HS.sanct && HS.sanct.lit ? 1 : 0, say: () => 'rekindle the old border brazier', done: 'You have lit one: you know how one is made.', ok: () => !!hSanctAt('oldfire'), at: () => { const p = hSanctAt('oldfire'); return p ? [p.x, p.y] : null; } },
  fire3: { n: () => HS.fire >= 3 ? 1 : 0, say: () => 'raise the hearth to ' + hNmA(HFIRE[3].n.toLowerCase()), done: 'A fire that size wants its light carried further.' },
  folk: { n: () => HS.folk.length + HS.army.length, say: of => 'a town of ' + of + ' people', done: 'So many under hide want a hall.' },
  fields: { n: () => hCraftCount('farm'), say: of => 'have ' + of + ' fields standing', done: 'Fields want water nearer than the river.' },
  salve: { say: of => 'boil ' + of + ' salves at the hearth', done: 'You have boiled enough salves to know what a healer wants to hand.' },
  builds: { n: () => hCraftBuilt(), say: of => 'have ' + of + ' buildings standing', done: 'Your builders have raised enough to want a hut of their own.' },
  hamlet: { n: () => hTierLv() >= 2 ? 1 : 0, say: () => 'when the town is ' + hNmA(HTIER[2].n.toLowerCase()), done: 'A hamlet has time for more than roofs.' },
  spells: { n: () => HS.witch ? HS.witch.known.length : 0, say: of => 'know ' + of + ' spells', done: 'You know enough of the craft to want a tower for it.' },
  runes: { n: () => HS.witch ? HS.witch.runes.length : 0, say: () => 'learn a rune', done: 'A rune learned can be cut in a stone of your own.' }
};
// a deed done by hand, counted (the hooks call this); what it teaches is learned at once
function hCraftDid(id, n) { const C = HS && HS.craft; if (!C || !HCDEED[id] || !(n > 0)) return; C.did[id] = (C.did[id] || 0) + n; G.dirty = true; hCraftWatch(true); }
// a foe felled: by the warden's own hand, and one that could hurt (not a deer, nor one of your own)
function hCraftFell(u, by) { if (by && by.cmd && u && u.team !== 0 && !u.cmd && !(HBST[u.kind] && HBST[u.kind].prey)) hCraftDid('foe', 1); }
// the deeds that could teach a plan here, each as far as it has got: [{ id, say, n, of, at, done }]
function hCraftWays(key) {
  const P = HCRAFT[key], out = []; if (!P || !HS) return out;
  for (const id of P.deed || []) { const D = HCDEED[id]; if (D.ok && !D.ok()) continue; const of = HCC().deed[id] || 1, n = min(of, max(0, floor(D.n ? D.n() : HS.craft.did[id] || 0))); out.push({ id, say: D.say(of), n, of, at: D.at || null, done: D.done }); }
  return out;
}
const hCraftCountWord = w => w.of > 1 ? w.n + '/' + w.of : '';

// ---------------- known, learned, worked out ----------------
const hCraftKnown = kind => { const key = hCraftKey(kind); return HCRAFTS.all || !HCRAFT[key] || !HS || !HS.craft || !!HS.craft.known[key]; };
// why a kind cannot be laid out, as far as its plan goes ('' if it is known)
function hCraftWhy(kind) { if (hCraftKnown(kind)) return ''; const w = hCraftWays(hCraftKey(kind))[0]; return 'no plan yet: ' + (w ? w.say + (w.of > 1 ? ' (' + hCraftCountWord(w) + ')' : '') : 'a lost blueprint teaches it, or the town works it out'); }
const hCraftDays = key => { const D = HCC().days; return D[clamp(hCraftFire(key), 0, D.length - 1)]; };
const hCraftDaysWord = d => d >= 1.75 ? 'about ' + round(d) + ' days' : d >= 1.25 ? 'about a day and a half' : d >= .75 ? 'about a day' : d >= .35 ? 'about half a day' : 'a few hours';
const hCraftLeft = key => max(0, (1 - (HS.craft.prog[key] || 0)) * hCraftDays(key));
// a plan learned, or two that one deed (w) teaches at once: told in one line
function hCraftLearn(keys, how, w) {
  const S = HS, C = S.craft, K = [].concat(keys).filter(k => HCRAFT[k] && !C.known[k]); if (!K.length) return; for (const k of K) { C.known[k] = 1; delete C.prog[k]; if (C.study === k) C.study = ''; } G.dirty = true; sfx('quest', 0);
  const nm = K.map(hCraftName).join(', '), a = K.map(hCraftA).join(', and '), where = 'It is in BUILD' + hKeyAfter('build') + ' now.', T = hDockTabs(); if (T.build) T.build = 0;   // (BUILD wears its pip again: something new is in it)
  if (how === 'study') { G.banner = { text: nm + ', WORKED OUT', sub: 'the town knows how to build ' + a + ' now', t: 0 }; hChron('By the fire, night after night, they have worked out how ' + a + ' is built. ' + where, '#ffd35a', { imp: 1 }); }
  else if (how === 'plan') hTold('The lost blueprint is the plan of ' + a + ', every joint drawn. ' + where, '#e8dcc0', 'A PLAN LEARNED', nm + ': from a lost blueprint', '#e8dcc0', HUI_IC.hammer, { keep: 1 });
  else hTold((w ? w.done + ' ' : '') + 'You know how to build ' + a + ' now: look in BUILD' + hKeyAfter('build') + '.', '#ffd35a', 'A PLAN LEARNED', nm + ': it is in BUILD' + hKeyAfter('build') + ' now', '#ffd35a', HUI_IC.hammer, { keep: 1 });
}
// every so often (and when a deed is counted): a deed done teaches its plan; the plan being worked out gets on by the clock
function hCraftWatch(deedsOnly) {
  const S = HS; if (!S || !S.craft || HCRAFTS.all) return; const C = S.craft;
  { const ir = floor(hHave('iron')); if (ir > (C.did.iron || 0)) C.did.iron = ir; }   // (the most iron ever had at once)
  const got = {}; for (const key in HCRAFT) { if (C.known[key]) continue; const w = hCraftWays(key).find(q => q.n >= q.of); if (w) (got[w.id] = got[w.id] || { w, keys: [] }).keys.push(key); }
  for (const id in got) hCraftLearn(got[id].keys, 'deed', got[id].w);
  if (deedsOnly) return;
  const now = worldDays(); if (!(C.at > 0) || C.at > now) C.at = now; const dd = now - C.at; C.at = now;
  if (C.study && (C.known[C.study] || !HCRAFT[C.study])) C.study = '';
  if (C.study && S.fire >= 1 && dd > 0) { const k = C.study, p = min(1, (C.prog[k] || 0) + dd / hCraftDays(k)); C.prog[k] = p; if (p >= 1) hCraftLearn(k, 'study'); }
}
// set the town to working a plan out (again: it stops). One at a time; what was got so far on another is kept
// (on: worked out from now on, or not; left out: the other way about. A friend's game says which it means: 98-together.js)
function hCraftStudy(key, on) {
  const S = HS, C = S.craft; if (!HCRAFT[key] || C.known[key]) return false; if (S.fire < 1) { sfx('deny'); return false; }
  if (on === undefined) on = C.study !== key; hCraftWatch(); C.study = on ? key : C.study === key ? '' : C.study; C.at = worldDays(); G.dirty = true; sfx('ui');
  if (on) hSay('By the fire they turn it over: how ' + hCraftA(key) + ' is built. ' + hCraftDaysWord(hCraftLeft(key)) + (C.prog[key] ? ' more.' : '.'), '#ffd35a'); return true;
}
// a lost blueprint out of the satchel: the plan, at once
function hCraftUse(key) { const S = HS, C = S.craft; if (!HCRAFT[key] || C.known[key] || hMatHave('blueprint') < 1) { sfx('deny'); return false; } S.witch.bag.blueprint = max(0, (S.witch.bag.blueprint | 0) - 1); hCraftLearn(key, 'plan'); return true; }
// the plans BUILD names now: the goal's first, the one being worked out, then the next few in order whose building the
// fire will soon allow
function hCraftShown(first, narrow) {
  const S = HS, out = []; if (!S || !S.craft || HCRAFTS.all) return out; const C = S.craft, most = narrow ? HCC().showNarrow : HCC().show;   // (narrow: a phone held upright, where the list is one column)
  if (first && HCRAFT[first] && !C.known[first]) out.push(first);
  if (C.study && !C.known[C.study] && !out.includes(C.study)) out.push(C.study);
  for (const key in HCRAFT) { if (out.length >= most) break; if (C.known[key] || out.includes(key) || hCraftFire(key) > S.fire + HCC().ahead) continue; out.push(key); }
  return out;
}
// how many plans are still to learn (the PLANS head says so)
const hCraftLeftN = () => { let n = 0; for (const key in HCRAFT) if (!HS.craft.known[key]) n++; return n; };

// ---------------- the goal that asks for a plan (U.5) ----------------
// the nearest old place not yet made quiet, in country you have seen: where a lost blueprint might lie
function hCraftOld() {
  const u = HU.cmd; if (!u) return null; let b = null, bd = 1e9;
  for (const s of HC.sites) { if ((s.kind !== 'ruin' && s.kind !== 'barrow' && s.kind !== 'mine') || hLandOf(s).c || !HS.seen[s.reg]) continue; const d = hypot(s.x - u.x, s.y - u.y); if (d < bd) { bd = d; b = s; } }
  return b ? [b.x, b.y] : null;
}
function hCraftGoal(kind) {
  const S = HS, C = S.craft, key = hCraftKey(kind), W = hCraftWays(key), w = W[0], bp = hMatHave('blueprint'), p = C.prog[key] || 0, on = C.study === key, B = 'BUILD' + hKeyAfter('build') + ', PLANS';
  const t = 'LEARN TO BUILD ' + hCraftA(key).toUpperCase(), left = hCraftDaysWord(hCraftLeft(key));
  const also = bp ? 'or use the lost blueprint you carry: ' + B : on ? 'the town is working it out too: ' + left + ' more' : 'or the town works it out, in ' + left + ': ' + B;
  if (w) return { t, s: w.say + '. ' + also, n: w.n, of: w.of, at: w.at ? w.at() : null, hint: w.say + (w.of > 1 ? ': ' + hCraftCountWord(w) : ''), cl: 'done', craft: key, sub: 'plan' };
  return { t, s: 'a lost craft. ' + (bp ? 'you carry a lost blueprint: ' + B + ', USE' : (on ? 'the town is working it out by the fire: ' + left + ' more' : B + ': the town works it out, in ' + left) + '. a lost blueprint from a ruin teaches it at once'),
    n: round(p * 100), of: 100, at: bp ? null : hCraftOld(), hint: bp ? 'you carry a lost blueprint: ' + B + ', USE' : on ? 'being worked out by the fire: ' + left + ' more' : B + ': STUDY, and the town works it out', cl: 'learned', craft: key, sub: 'plan' };
}

// ---------------- a plan's row in BUILD (U.4) ----------------
// what the row says under the name: the deed and how far it has got; a lost craft; or how the working-out goes
function hCraftRowWords(key) {
  const C = HS.craft, W = hCraftWays(key), w = W[0], on = C.study === key;
  if (on) return 'the town is working it out: ' + round((C.prog[key] || 0) * 100) + '%, ' + hCraftDaysWord(hCraftLeft(key)) + ' more';
  if (w) return w.say + (w.of > 1 ? ': ' + hCraftCountWord(w) : '') + (W[1] ? ', or ' + W[1].say : '');
  return 'a lost craft: a lost blueprint teaches it';
}
// its buttons: [label, what a press does, tag, tip]. USE where a blueprint is carried; STUDY (or STOP)
function hCraftRowBtns(key) {
  const C = HS.craft, on = C.study === key, bp = hMatHave('blueprint'), out = [], nm = hCraftName(key);
  if (bp > 0) out.push(['USE', () => hCraftUse(key), 'btn:plan use ' + key, [['USE A LOST BLUEPRINT', '#e8dcc0', HUI_IC.hammer], ['you carry ' + bp + ': one of them is the plan of this. it is learned at once', HUI.paper]]]);
  out.push([on ? 'STOP' : 'STUDY', () => hCraftStudy(key), 'btn:plan study ' + key, [[on ? 'STOP WORKING IT OUT' : 'WORK IT OUT', HUI.gold, HUI_IC.hammer], ...(on ? ['what they have worked out so far is kept'] : wrapText('the town works out how ' + hCraftA(key) + ' is built, by the fire: ' + hCraftDaysWord(hCraftLeft(key)) + (C.prog[key] ? ' more' : '') + '. one plan at a time' + (C.study && C.study !== key ? ': they put ' + hCraftA(C.study) + ' by for it' : ''), 200)).map(l => [l, HUI.paper]), ...(HS.fire < 1 ? [['the fire is not lit', HUI.bad]] : [])]]);
  return out;
}
function hCraftRowLay(key, w) {
  const nm = hCraftName(key), B = hCraftRowBtns(key), bw = B.reduce((a, b) => a + textW(b[0]) + 12 + 2, 0), side = textW(nm) + bw + 38 <= w, lines = wrapText(hCraftRowWords(key), w - 36), top = side && textW(lines[0]) > w - bw - 40 ? 16 : 13;   // (top: where the words start: under the buttons beside the name, where the first line runs as far as they do)
  return { nm, B, bw, side, lines, top, h: top - 1 + lines.length * 9 + (side ? 0 : 14) + 3 + (HS.craft.study === key ? 3 : 0) };   // (the one being worked out: room for its bar under the words)
}
const hCraftRowH = (key, w) => hCraftRowLay(key, w).h;
function hCraftRow(c, x, y, w, h, key) {
  const C = HS.craft, L = hCraftRowLay(key, w), on = C.study === key, W = hCraftWays(key), tip0 = TOWN.tip;
  hRow(c, x, y, w, h, on ? 2 : 0);
  c.globalAlpha = .28; hThumb(c, hCraftPic(key), x + 2, y + 1, 26, min(h - 2, 21)); c.globalAlpha = 1; c.drawImage(HUI_IC.lock, x + 11, y + 6);
  textS(c, L.nm, x + 32, y + 3, on ? HUI.gold : HUI.text);
  let ly = y + L.top; for (const l of L.lines) { drawText(c, l, x + 32, ly, on ? HUI.gold : HUI.paper); ly += 9; }
  if (on) hBar(c, x + 32, y + h - 3, w - 38, 2, C.prog[key] || 0, HUI.gold);
  const tip = [[L.nm, HUI.gold, HUI_IC.lock], ...wrapText(hCraftFor(key), 200).map(l => [l, HUI.paper]), ['how its plan is learned:', HUI.dim], ...W.flatMap(q => wrapText('· ' + q.say + (q.of > 1 ? ' (' + hCraftCountWord(q) + ')' : ''), 200).map(l => [l, HUI.text])),
    ...wrapText('· a lost blueprint teaches it at once: out of a ruin, a barrow, an old mine or a stronghold' + (hMatHave('blueprint') ? ' (you carry ' + hMatHave('blueprint') + ')' : ''), 200).map(l => [l, HUI.text]), ...wrapText('· or the town works it out by the fire: ' + hCraftDaysWord(hCraftDays(key)), 200).map(l => [l, HUI.text])];
  if (inR(x, y, w, h) && hLedTipOk() && TOWN.tip === tip0) TOWN.tip = tip;
  let bx = x + w - 3 - L.bw + 2; const by = L.side ? y + 2 : y + h - 16;
  for (const [lab, fn, tag, bt] of L.B) { const bw = textW(lab) + 12; hBtn(c, bx, by, bw, 12, lab, fn, { tag, tip: bt, on: lab === 'STOP', off: lab !== 'USE' && HS.fire < 1 }); bx += bw + 2; }
}

// ---------------- kept with the town ----------------
function hCraftBlank() { return { craft: { known: {}, did: {}, prog: {}, study: '', at: 0 } }; }
function hCraftLoad(S, d) {
  const C = S.craft, q = d && d.craft;
  if (!q || typeof q !== 'object') { for (const k in HCRAFT) C.known[k] = 1; return; }   // (a town from before plans knows them all: nothing it had is taken away)
  if (q.known && typeof q.known === 'object') for (const k in HCRAFT) if (q.known[k]) C.known[k] = 1;
  if (q.did && typeof q.did === 'object') for (const k in HCDEED) if (q.did[k] > 0) C.did[k] = min(1e6, +q.did[k]);
  if (q.prog && typeof q.prog === 'object') for (const k in HCRAFT) if (q.prog[k] > 0 && !C.known[k]) C.prog[k] = clamp(+q.prog[k], 0, 1);
  if (typeof q.study === 'string' && HCRAFT[q.study] && !C.known[q.study]) C.study = q.study;
  // (whatever stands, the town knows how to build)
  for (const k in S.lots) { const key = hCraftKey(S.lots[k].k); if (HCRAFT[key]) C.known[key] = 1; }
  if (S.gate && (S.gate.w.lv || S.gate.e.lv)) C.known.gate = 1;
  if (S.life && S.life.pave && S.life.pave.length) C.known.village = 1;
  if (C.study && C.known[C.study]) C.study = ''; for (const k in C.prog) if (C.known[k]) delete C.prog[k];
}
function hCraftSave() { const C = HS.craft, prog = {}; for (const k in C.prog) prog[k] = r2(C.prog[k]); return { craft: { known: C.known, did: C.did, prog, study: C.study } }; }
