// ============================================================
//  THE HEARTH: the war table (M). The whole country on one board, and the day stopped while you look at it.
//  What your people have walked is drawn; the rest lies dark until someone goes and looks. From here a squad
//  (or the pack) can be sent somewhere without you:
//    SCOUT   a stretch of ground: it is put on the map, and who holds each place in it is known
//    FORAGE  ground you know: they work it and carry home what it gives (wood from a wood, stone from crags...)
//    HUNT    ground you know, for meat; or a den, to clear it
//    RAID    a place somebody holds: fall on them and carry off what they kept (a warden's hall: their carts)
//    BURN    an outlaws' camp, or a warden's stores: they are weaker, and slower to come again
//    TAKE    a mine, to hold it; or a warden's hall, to put out their fire and light yours
//  Nobody watches such a fight. It is weighed: what goes against what is there, each arm worth more against what
//  it is good at (blades against men, pikes against beasts, bows and axes against the dead, axes against walls,
//  scouts and beasts at the quiet work), and the dice do the rest. Whoever is out is not at your gate.
//  HS.missions [{ id, k, site (or -1), reg, sq (bits: which squads; 16: one of your folk), who [soldiers], pk [beasts], fk (one
//              of your folk, out to SCOUT: 4.11), p (the chance shown as they set out), st (out, back), t, t0 out, tw at it, tb home, res }]
//  The telling (4.14): each party's word home is two lines or more, of who really went and what was really there, and the
//  chance they went in at; a party thrown back still wears the place down; a fight won gets a banner and its loot at home.
//  HS.news     [[day, text, colour]]: word on the road, newest first
//  HS.imp      [{ d, h, text, col, n }]: the chronicle's lines that matter most (6.11: 35-ledger.js hLog), newest first
// ============================================================
const HMIS = {
  scout: { n: 'SCOUT', v: 'scouting', work: 200, d: 'A few go quietly, look, and come home: the ground is put on your map, and what holds each place in it is known.' },
  forage: { n: 'FORAGE', v: 'foraging in', work: 1500, d: 'They work the land a while and carry home what it gives: wood from a wood, stone and ore from crags, old iron from the ash.' },
  hunt: { n: 'HUNT', v: 'hunting', work: 1200, d: 'For meat. A den is cleared by it; open ground gives game.' },
  raid: { n: 'RAID', v: 'raiding', work: 500, d: 'Fall on whoever holds it, and carry off what they kept.' },
  burn: { n: 'BURN', v: 'burning', work: 500, d: 'Fire in their stores. They are weaker for it and slower to come again, and it will be remembered.' },
  take: { n: 'TAKE', v: 'storming', work: 700, d: 'Break in, and hold it: a mine sends ore home each morning, a camp behind stakes flies your banner and sends a cart, and a hall sends carts.' }
};
// who is worth most at it, by what is met there
const HMHINT = { men: 'blades stand best against men', beast: 'pikes stop beasts; bows and hounds bring them down', dead: 'bows and axes do best against the dead', walls: 'axes are worth half as much again against walls', scout: 'scouts, hounds and hawks see most, and are seen least', forage: 'scouts and boars carry most', hunt: 'bows, hounds and hawks bring in most', stealth: 'a few scouts by night slip past the watch; a host is seen' };
const HTSHORT = { hold: 'hall', camp: 'outlaws', den: 'den', barrow: 'barrow', ruin: 'ruin', mine: 'mine', grove: 'spring' };   // (2.4: the legend names the outlaws' palisades for what they are)
const HFORAGE = { vale: { food: 5, wood: 3 }, wood: { wood: 7, food: 2 }, moor: { food: 3, stone: 3 }, fen: { food: 6, wood: 1 }, crag: { stone: 6, ore: 3 }, ash: { iron: 2.5, stone: 2, ember: .4 } };
const HMPOW = { hound: 1.1, boar: 1.7, bear: 4, hawk: .9 };
// what each arm is worth against what it meets (men, beasts, the dead, walls) and at the quiet work; anything not named is worth 1
const HMATCH = {
  blade: { men: 1.2, stealth: .7 }, pike: { beast: 1.4, stealth: .6 }, bow: { dead: 1.3, beast: 1.2, hunt: 1.5, stealth: 1.1 }, axe: { walls: 1.5, dead: 1.2, stealth: .5 }, scout: { men: .6, beast: .6, dead: .6, walls: .6, scout: 2, forage: 1.5, hunt: 1.3, stealth: 1.6 },
  medic: { men: .5, beast: .5, dead: .5, walls: .3, scout: .6, hunt: .6, stealth: .5 },   // (stealth: BURN by night, a small party against the watch: brief 1.10)   // (no great fighter: what a medic brings is fewer left behind)
  hound: { beast: 1.25, hunt: 1.4, scout: 1.6, stealth: 1.2 }, boar: { forage: 1.5, hunt: 1.2, stealth: .5 }, bear: { men: 1.2, walls: .8, scout: .4, stealth: .3 }, hawk: { scout: 2, hunt: 1.4, walls: .5, stealth: 1.4 }
};
const HTCOL = { den: '#d9a066', barrow: '#b9a8d8', ruin: '#c3c7d8', camp: '#ff6b6b', mine: '#8fb4d8', hold: '#ff9a8a', grove: '#8ff5e6' };
// the table itself (never saved): what is chosen on it, which squads are to go (a bit each), and for what
const HWT = { sel: null, sq: 0, k: '', t: 0, tab: 'map' };   // (tab: the board's page, the map or the war table: 97-map.js)

// ---------------- kept with the town ----------------
function hMissionBlank() { return { missions: [], mid: 0, news: [], imp: [] }; }
function hMissionLoad(S, d) {
  S.imp = [];   // (6.11: a town saved before IMPORTANT has none of its lines)
  S.missions = []; S.mid = 0; S.news = []; HWT.sel = null; HWT.sq = 0; HWT.k = ''; hTiesLoad(S, d && d.ties); if (!d) return;   // (what the town remembers of its dealings with the others: 63-director.js)
  if (Array.isArray(d.news)) for (const q of d.news.slice(0, BALANCE_CONFIG.log.news)) if (Array.isArray(q) && typeof q[1] === 'string') { const at = Array.isArray(q[3]) && isFinite(q[3][0]) && isFinite(q[3][1]) ? [q[3][0] | 0, q[3][1] | 0] : null; S.news.push([q[0] | 0, q[1].slice(0, 220), typeof q[2] === 'string' ? q[2].slice(0, 9) : '', ...(at ? [at] : [])]); }   // (a fourth: where it happened, for its pin on the board)
  if (Array.isArray(d.imp)) for (const q of d.imp.slice(0, BALANCE_CONFIG.log.keep)) if (Array.isArray(q) && typeof q[2] === 'string') S.imp.push({ d: max(1, q[0] | 0), h: String(q[1] || '').slice(0, 12), text: q[2].slice(0, 220), col: typeof q[3] === 'string' ? q[3].slice(0, 9) : '', n: max(1, q[4] | 0) });
  if (Array.isArray(d.missions)) for (const q of d.missions.slice(0, 4)) {
    if (!q || !HMIS[q.k]) continue; const who = (Array.isArray(q.who) ? q.who : []).map(i => S.army[i]).filter(a => a && !a.aw), pk = (Array.isArray(q.pk) ? q.pk : []).map(i => S.beasts[i]).filter(b => b && !b.aw), fk = q.k === 'scout' && Array.isArray(q.fk) && typeof q.fk[0] === 'string' ? hFolkNew(q.fk[0].slice(0, 12), q.fk[1] | 0, null) : null; if (!who.length && !pk.length && !fk) continue;
    const M = { id: ++S.mid, k: q.k, rw: isFinite(q.rw) && q.rw >= 0 ? q.rw | 0 : -1, site: isFinite(q.site) ? q.site | 0 : -1, reg: clamp(q.reg | 0, 0, HREG.cols * HREG.rows - 1), sq: (q.sq | 0) & (fk ? 16 : 15), who, pk, fk, p: isFinite(q.p) && q.p >= 0 && q.p <= 1 ? +q.p : -1, st: q.st === 'back' ? 'back' : 'out', t: max(0, q.t | 0), t0: max(60, q.t0 | 0), tw: max(0, q.tw | 0), tb: max(60, q.tb | 0), x0: num(q.x0, 0), y0: num(q.y0, 0), x1: num(q.x1, 0), y1: num(q.y1, 0), res: q.res && typeof q.res === 'object' ? q.res : null };
    if (M.st === 'back' && !M.res) M.res = { win: 0, lines: [], loot: {}, lost: [], recalled: 1 };
    for (const a of who) a.aw = M.id; for (const b of pk) b.aw = M.id; S.missions.push(M);
  }
}
function hMissionSave() {
  const S = HS; return { news: S.news, imp: S.imp.map(e => [e.d, e.h, e.text, e.col, e.n | 0]), missions: S.missions.map(M => ({ k: M.k, rw: M.rw >= 0 ? M.rw : -1, site: M.site, reg: M.reg, sq: M.sq, who: M.who.map(a => S.army.indexOf(a)).filter(i => i >= 0), pk: M.pk.map(b => S.beasts.indexOf(b)).filter(i => i >= 0), st: M.st, t: M.t | 0, t0: M.t0, tw: M.tw, tb: M.tb, x0: round(M.x0), y0: round(M.y0), x1: round(M.x1), y1: round(M.y1), res: M.res, fk: M.fk ? [M.fk.n, M.fk.sk] : 0, p: M.p >= 0 ? r2(M.p) : -1 })), ties: hTiesSave() };
}
function hMissionBegin() { HWT.sel = null; HWT.sq = 0; HWT.k = ''; hTwistBegin(); hMapBegin(); }   // (and a raid's twist with it: raids are not kept, 78-twists.js; and the map: 97-map.js)
// word on the road, under the town's own day. (at: where it happened, [x, y], if a place: one in fog gets a pin on the
// board where it is. 6.11: was, a line put up before about the same thing, is put right where it still stands instead of
// told twice: a raid's line goes up when the horn blows and says how it ended once it has, 7-raids.js. Returns the line)
function hNews(text, col, at, was) {
  const S = HS; if (!S || !S.news) return null; if (was && S.news.includes(was)) { was[1] = text; was[2] = col || ''; return was; }
  const q = [hTownDay(), text, col || '', ...(at ? [[round(at[0]), round(at[1])]] : [])]; S.news.unshift(q); if (S.news.length > BALANCE_CONFIG.log.news) S.news.pop(); return q;
}

// ---------------- who can go, what can be done where, and what it weighs ----------------
const hHpOf = r => r.u && hAlive(r.u) ? r.u.hp / r.u.maxhp : r.hp;
// are you, or any of yours, close enough to a place to see what happens at it? (then nobody is sent: it is yours to lead)
function hSiteWatched(s) { if (!HSITE.live[s.id]) return false; const c = HU.cmd, W = BALANCE_CONFIG.orders.watch; if (hypot(c.x - s.x, c.y - s.y) < s.r + W.warden) return true; for (const u of HU.list) if (u.team === 0 && !u.dead && !u.gone && u !== c && hypot(u.x - s.x, u.y - s.y) < s.r + W.ours) return true; return false; }
const hManyOf = bits => (bits & 8 ? 1 : 0) + (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1) > 1;
// those of the chosen squads who could leave now: [soldiers, beasts]
function hMissionWho(bits) {
  const S = HS, who = [], pk = [];
  for (const a of S.army) if (bits >> a.sq & 1 && hFit(a) && (!a.u || hAlive(a.u))) who.push(a);
  if (bits & 8) for (const b of S.beasts) if (b.role === 'pack' && !(b.w > 0) && !(b.tr > 0) && !b.aw && (!b.u || hAlive(b.u))) pk.push(b);
  return [who, pk];
}
const hSquadFitN = i => { const W = hMissionWho(1 << i); return W[0].length + W[1].length; };
// ---------------- one of your folk, sent to look (brief 4.11) ----------------
// the early goal (1-hearth.js hGoal, after the first soldier): so many regions on the board, or one scouting party home.
// Opening the table to do it is done with too (LOOK AT THE WAR TABLE, later, is then passed over)
function hScoutGoal() {
  const S = HS, n = Object.keys(S.seen).length, of = HWARC().scoutGoal, M = hTableWay(), out = S.missions.find(q => q.k === 'scout'); if (S.told.scouted || n >= of) return null;
  return { t: 'SCOUT THE COUNTRY', s: M + ': the whole country, dark where nobody of yours has walked. choose dark ground, and send a squad, or one of your folk (FOLK), to look at it', n, of, hint: out ? hMissionSqName(out.sq, out) + (out.st === 'out' ? ' is out scouting' : ' is on the way home') : M + ': dark ground, then FOLK or a squad, then SEND THEM' };
}
// a town whose soldiers are on guard or abed can still learn its country: one of its folk goes, alone and quietly (FOLK on
// the table, or 5). Never the town's last pair of hands; never someone indoors, out past the lamps, or only now walking in
const HWARC = () => BALANCE_CONFIG.war;
function hFolkScouts() { const S = HS; return S.folk.length < 2 ? [] : S.folk.filter(f => !f.out && !f.in && !f.shel && f.st !== 'come'); }
// who goes: someone with no trade first, else one from the yard with the most hands
function hFolkScout() {
  const F = hFolkScouts(); if (!F.length) return null; const idle = F.find(f => !f.job); if (idle) return idle;
  const n = {}; for (const f of HS.folk) if (f.job) n[f.job] = (n[f.job] | 0) + 1; return F.slice().sort((a, b) => (n[b.job] | 0) - (n[a.job] | 0))[0];
}
// out of the town a while: out of its work, its talk and its bell (home again: hMissionHome)
function hFolkAway(f) {
  const S = HS, i = S.folk.indexOf(f); if (i < 0) return; if (f.chore) hChoreEnd(f); if (f.post) hPostFree(f); S.folk.splice(i, 1);
  for (const o of S.folk) if (o.chat === f) o.chat = null; if (HDEF.ringer === f) HDEF.ringer = null; if (TOWN.hoverFolk === f) TOWN.hoverFolk = null;
  f.job = null; f.carry = null; f.n8 = 0; f.tool = null; f.chat = null; f.act = ''; f.fetch = 0; f.shel = 0; f.in = 0; f.out = 0; hAssign(); G.dirty = true;
}
function hMissionKinds(s, R) {
  const seen = !!HS.seen[R.id]; if (!s) return seen ? ['scout', 'forage', 'hunt'] : ['scout'];
  const L = HS.land[s.id], held = hSiteHeld(s).length > 0, rv = s.kind === 'hold' ? hRivalOf(s) : null;
  if (s.kind === 'den') return held ? ['hunt'] : []; if (s.kind === 'hold') return rv && !rv.out ? ['raid', 'burn', 'take'] : [];
  if (s.kind === 'mine') return L && L.own ? [] : held ? ['raid', 'take'] : ['take']; if (s.kind === 'camp') return held ? ['raid', 'burn'] : hCastleOf(s) && L && L.c && !L.own ? ['take'] : [];   // (a fallen camp behind stakes: your banner on it)
  return s.kind === 'grove' ? [] : held ? ['raid'] : [];
}
// what they would meet there: the kind of fight it is, and how much of one
function hSiteType(s, k) { if (k === 'burn') return 'stealth'; const K = s.kind !== 'grove' && hCastleOf(s); if ((s.kind === 'hold' || K && K.tier !== 'stockade') && k !== 'raid') return 'walls'; const H = hSiteComp(s); let b = 0, d = 0; for (const q of H) { if (q === 'wolf' || q === 'boar' || q === 'bear') b++; else if (q === 'husk' || q === 'gaunt' || q === 'wight') d++; } return b * 2 > H.length ? 'beast' : d * 2 > H.length ? 'dead' : 'men'; }
// (1.10: BURN is weighed against the watch, not the garrison: BALANCE_CONFIG.raid.terms.burn)
function hMissionFoe(k, s) { if (k === 'burn') { const B = BALANCE_CONFIG.raid.terms.burn, rv = s.kind === 'hold' ? hRivalOf(s) : null; return (B.watch + B.perStr * (rv ? rv.str : 2 + s.lv)) * (G.dn < .3 ? B.night : 1); } const K = s.kind !== 'grove' && hCastleOf(s); return hSiteStr(s) * (s.kind === 'hold' ? (k === 'raid' ? .6 : k === 'burn' ? .8 : 1.3) : 1) * (K && k !== 'raid' ? 1 + .08 * HCT_RANK[K.tier] : 1); }   // (and its walls stand with them, unless all you are after is the carts on the road)
function hMissionPow(who, pk, type) {
  const fl = hForgeLv(); let p = 0;
  for (const a of who) p += 1.25 * (1 + .28 * hRankOf(a)) * (1 + .1 * fl) * (.5 + .5 * hHpOf(a)) * (HMATCH[a.c][type] || 1);
  for (const b of pk) p += HMPOW[b.k] * (1 + .15 * (hBeastLv(b) - 1)) * (.5 + .5 * hHpOf(b)) * (HMATCH[b.k][type] || 1);
  if (type === 'stealth') { const B = BALANCE_CONFIG.raid.terms.burn, n = who.length + pk.length; p *= n <= 3 ? B.few : n >= 6 ? B.many : 1; }   // (a few slip past the watch; a host is seen)
  if (who.length > 1 && who.some(a => a.ld)) p *= HLEAD().errand;   // (somebody at their head: 96-leaders.js)
  return p;
}
// pairs of hands for the quiet work: everyone counts one, and more if it is their trade
function hMissionHands(who, pk, type) { let n = 0; for (const a of who) n += HMATCH[a.c][type] || 1; for (const b of pk) n += HMATCH[b.k][type] || .5; return n; }
const hOdds = r => clamp(Math.pow(r, 1.7) / (1 + Math.pow(r, 1.7)), .03, .97);
// (hOddsWord: the six words, from BALANCE_CONFIG.siege.odds, in 66-odds.js)
// where those who would go are now, as one point; and how long the road out is from there
function hMissionFrom(bits) { let x = 0, y = 0, n = 0; for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (bits >> i & 1 && q && q.n) { x += q.cx; y += q.cy; n++; } } return n ? [x / n, y / n] : [hMid(), 184]; }
const hRoadT = (x0, y0, x1, y1) => { const k = (hTech('roads') ? .67 : 1) * hRideK(); return clamp(round(hypot(x1 - x0, y1 - y0) / 1.05 * k), round(420 * k), 7200); };   // (pathfinders: a third faster. Horses from the stables: 36-buildings.js)
// ("Squads II and III", "Squads I, II and III", "Squads I, II and the pack": 4.14)
function hMissionSqName(bits, M) { if (bits & 16) return M && M.fk ? M.fk.n : 'One of your folk'; const n = []; for (let i = 0; i < 3; i++) if (bits >> i & 1) n.push(HSQ[i].n); const s = n.length ? (n.length > 1 ? 'Squads ' : 'Squad ') + (bits & 8 || n.length < 3 ? n.join(bits & 8 ? ', ' : ' and ') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]) : ''; return s + (bits & 8 ? (s ? ' and the pack' : 'The pack') : ''); }
function hMissionAt(M) { if (M.rw >= 0 && HS.realm && HS.realm.w[M.rw]) return HS.realm.w[M.rw].hn + ', in the realm'; const s = HC.sites[M.site], R = HC.regs[M.reg] || HC.regs[0]; return s ? hSiteName(s) : HS.seen[R.id] ? R.name : 'the dark ' + hWay(R.cx, R.cy).replace('a short way ', ''); }
function hMissionWhy(k, s, R, bits) {
  const S = HS; if (!HMIS[k] || !hMissionKinds(s, R).includes(k)) return 'there is nothing to be done there';
  if (bits & 16) { if (k !== 'scout') return 'one of your folk goes only to look'; if (S.folk.length < 2) return 'the town cannot spare its last pair of hands'; if (!hFolkScout()) return 'nobody in the town is free to go'; }   // (4.11)
  else { if (!bits) return k === 'scout' ? 'choose who goes: a squad, the pack, or one of your folk' : 'choose who goes: a squad, or the pack'; const lead = hSqBitsWhy(bits); if (lead) return lead; const W = hMissionWho(bits); if (!W[0].length && !W[1].length) return 'nobody in it is fit to go'; }
  if (S.missions.length >= 3) return 'three parties are out already'; if (s && hSiteWatched(s)) return 'your own people stand there now: lead them';
  return HWD.fall ? 'not now' : '';
}

// ---------------- sending them, and calling them home ----------------
function hMissionSend(k, s, R, bits) {
  const S = HS; if (hMissionWhy(k, s, R, bits)) { sfx('deny'); return false; } const fk = bits & 16 ? hFolkScout() : null, W = fk ? [[], []] : hMissionWho(bits), who = W[0], pk = W[1], from = fk ? [hMid(), 184] : hMissionFrom(bits), tx = s ? s.x : R.cx, ty = s ? s.y : R.cy;
  let sq = fk ? 16 : 0; for (const a of who) sq |= 1 << a.sq; if (pk.length) sq |= 8;
  const foe = s ? hMissionFoe(k, s) : 0, p = foe > 0 ? hOdds(hMissionPow(who, pk, hSiteType(s, k)) / foe) : -1;   // (4.14: the chance the table showed, said as they go and kept for the road)
  const M = { id: ++S.mid, k, site: s ? s.id : -1, reg: R.id, sq, who, pk, fk, p, st: 'out', t: 0, t0: hRoadT(from[0], from[1], tx, ty), tw: round(HMIS[k].work * (fk ? HWARC().folk.work : 1)), tb: hRoadT(tx, ty, hMid(), 184), x0: from[0], y0: from[1], x1: tx, y1: ty, res: null };
  if (fk) hFolkAway(fk);
  for (const a of who) { a.aw = M.id; const u = a.u; if (u) { a.hp = clamp(u.hp / u.maxhp, .05, 1); u.gone = true; a.u = null; } }
  for (const b of pk) { b.aw = M.id; const u = b.u; if (u) { b.hp = clamp(u.hp / u.maxhp, .05, 1); u.gone = true; b.u = null; } }
  S.missions.push(M); sfx('horn', 0); hSay(hMissionSqName(sq, M) + (hManyOf(sq) ? ' go out: ' : ' goes out: ') + HMIS[k].v + ' ' + hMissionAt(M) + (p >= 0 ? '. Weighed: ' + hPctWord(p) : '') + '.', '#8ff5e6'); G.dirty = true; return true;
}
// they turn round where they are: the way home is as long as the way they have come
function hMissionRecall(M) {
  if (M.st !== 'out' || M.t >= M.t0) { sfx('deny'); return false; } { const lead = hSqBitsWhy(M.sq); if (lead) { sfx('deny'); hSqNo(lead + '.'); return false; } } const f = M.t / max(1, M.t0); M.st = 'back'; M.tb = max(60, M.t); M.t = 0;
  M.res = { win: 0, lines: [['Called home before they got there.', '#b9bdd0'], ['They had come ' + (f < .34 ? 'a little' : f < .67 ? 'half' : 'most') + ' of the way to ' + hMissionAt(M) + ', and walked it back.', '#8b8fa3']], loot: {}, lost: [], recalled: 1 };
  sfx('drum', 0); hSay(hMissionSqName(M.sq, M) + ': called home.', '#8ff5e6'); G.dirty = true; return true;
}
// the same two, asked by numbers alone (what is to be done, the place or -1, the stretch of ground, who goes; a party's
// number): what the war table's buttons press, and what a friend's game asks of the host (98-together.js). A friend's own
// party went out in their game alone, and was gone again a moment later
function hPartySend(k, si, ri, bits) { const s = si >= 0 ? HC.sites[si] : null; return hMissionSend(k, s, HC.regs[s ? s.reg : ri], bits); }
function hPartyHome(id) { const M = HS.missions.find(q => q.id === id); if (!M) { sfx('deny'); return false; } return hMissionRecall(M); }
function hMissionTick() {
  hMapTick();   // (the walls watched, for the corner map: 97-map.js)
  const S = HS; if (!S.missions.length) return;
  for (const M of S.missions.slice()) { M.t++; if (M.st === 'out') { if (M.t >= M.t0 + M.tw) { const s = HC.sites[M.site]; if (s && hSiteWatched(s)) { M.res = { win: 1, lines: [['Your own people stood at ' + hSiteName(s) + ' when they came up: they turned for home.', '#b9bdd0'], ['Nothing was fought for there, and nothing carried.', '#8b8fa3']], loot: {}, lost: [] }; hSay(hMissionSqName(M.sq, M) + ': you were there before them. They turn for home.', '#8ff5e6'); } else hMissionResolve(M); M.st = 'back'; M.t = 0; } } else if (M.t >= M.tb) hMissionHome(M); }
}

// ---------------- what happened out there ----------------
// the fight nobody saw: who was hurt and who did not come away, by how the two sides weighed. light: a brush, not a
// battle. (4.14: weighed as the table weighs it, hTableOddsLine, so that what was shown is what is thrown)
function hMissionFight(M, foe, type, res, light) {
  const S = HS, us = hMissionPow(M.who, M.pk, type), ratio = us / max(.1, foe), p = hOdds(ratio), win = Math.random() < p, heal = (hKindOn('healer') ? .7 : 1) * (M.who.some(a => HCLS[a.c].heal) ? .6 : 1);
  res.win = win ? 1 : 0; res.fought = 1; res.ratio = ratio; if (!light) res.p = p; if (!res.hn) res.hn = [];
  const hurtP = (win ? clamp(.5 / ratio, .05, .6) : clamp(.45 + .25 / max(.3, ratio), 0, .9)) * (light ? .6 : 1), dieP = (win ? clamp(.22 / ratio, .02, .3) : .38) * heal;
  for (const a of M.who.slice()) {
    if (Math.random() > hurtP) { a.xp += win ? .9 : .3; if (win && Math.random() < .6) a.k++; continue; }
    if (Math.random() < dieP) { S.army.splice(S.army.indexOf(a), 1); M.who.splice(M.who.indexOf(a), 1); S.fallen.push([a.n, a.c, hTownDay(), res.where]); if (S.fallen.length > 40) S.fallen.shift(); res.lost.push(a.n); continue; }
    a.hp = .2 + Math.random() * .25; a.xp += win ? .6 : .2; res.hurt++; res.hn.push(a.n); if (Math.random() < .35) a.mw = 1;
  }
  for (const b of M.pk.slice()) {
    if (Math.random() > hurtP) { hBeastXp(b, win ? .9 : .3); continue; }
    if (Math.random() < dieP * .6) { S.beasts.splice(S.beasts.indexOf(b), 1); M.pk.splice(M.pk.indexOf(b), 1); res.lost.push(b.n); continue; }
    b.hp = .2 + Math.random() * .25; res.hurt++; res.hn.push(b.n); if (Math.random() < .35) b.mw = 1;
  }
}
// ---------------- the telling (brief 4.14) ----------------
// Lines of what happened, from who really went and what was really there: who held the first of them, who was caught,
// and the chance they went in at. Yours by name and arm ("Ivo's pike"), beasts by kind and name ("the hound Grip")
const HTALE_ARM = { blade: 'blade', pike: 'pike', bow: 'bow', axe: 'axe', scout: 'knife', medic: 'cudgel' };
const hTaleArm = a => HCLS[a.c] ? a.n + "'s " + HTALE_ARM[a.c] : 'the ' + a.k + ' ' + a.n;
const hTaleWho = a => HCLS[a.c] ? a.n : 'the ' + a.k + ' ' + a.n;
const hTaleList = L => L.length < 2 ? L.join('') : L.length > 3 ? L.slice(0, 2).join(', ') + ' and ' + (L.length - 2) + ' more' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
const hTaleFoe = (k, s) => HRK[k] ? (k === 'captain' ? 'captain' : s.kind === 'hold' ? 'soldier' : 'outlaw') : k;
const hTalePl = (w, n) => n === 1 ? w : w === 'wolf' ? 'wolves' : w + 's';
// what held a place, in words: ["4 wolves" or "5 outlaws and their captain", the word for most of them, a captain among them, the one word if all are one kind]
function hTaleThem(H0, s) {
  const c = {}; for (const q of H0) { const w = hTaleFoe(q, s); c[w] = (c[w] | 0) + 1; } const ws = Object.keys(c).filter(w => w !== 'captain').sort((a, b) => c[b] - c[a]);
  return [hTaleList(ws.map(w => c[w] + ' ' + hTalePl(w, c[w]))) + (c.captain ? (ws.length ? ' and their captain' : 'their captain') : ''), ws[0] || 'captain', !!c.captain, ws.length === 1 && !c.captain ? ws[0] : ''];
}
const hPctWord = p => hOddsWord(p) + (HWARC().showPct ? ' (' + hOddsPct(p) + '%)' : '');
// went: those who went in, before the fight; H0: what held the place
function hMissionTale(M, res, s, type, H0, went, say) {
  if (!went.length) return;
  const T = hTaleThem(H0, s), them = T[0], fw = T[1], cap = T[2], n = H0.length, gone = new Set(res.lost), hurt = new Set(res.hn || []);
  const up = went.filter(a => !gone.has(a.n) && !hurt.has(a.n)), hit = went.filter(a => gone.has(a.n) || hurt.has(a.n)), A = up[0] || went[0], B = up.find(a => a !== A), H = hit.find(a => a !== A) || hit[0];
  const K = s.kind !== 'grove' && hCastleOf(s), wall = K ? (K.tier === 'stockade' ? 'the stockade' : K.tier === 'fort' ? 'the stakes of the fort' : 'the walls of the ' + K.tier) : s.kind === 'hold' ? 'the walls' : 'the stakes';
  const names = cap1(hTaleList(went.map(hTaleWho))), af = hTaleArm(A), ord = n >= 3 ? 'third' : 'second', behind = H && H !== A ? ' behind ' + hTaleWho(H) : ' behind';
  if (type === 'stealth') say(names + ' went in by dark, past the watch.', '#e9dcc0');
  else if (type === 'walls') say(names + ' went at ' + wall + ', and ' + them + ' behind ' + (K ? 'it' : 'them') + '.', '#e9dcc0');
  else say(names + ' went in against ' + them + '.', '#e9dcc0');
  let t;
  if (res.win) t = type === 'stealth' ? cap1(hTaleWho(A)) + ' got over ' + wall + ' unseen, and the stores were alight before anyone woke.'
    : type === 'walls' ? cap1(hTaleWho(A)) + ' was first over ' + wall + (B ? ', with ' + hTaleArm(B) + ' behind.' : ', and the rest broke.')
    : cap && type === 'men' ? 'Their captain went down to ' + af + (B ? ', and ' + hTaleArm(B) + ' did the rest.' : ', and the rest broke.')
    : n < 2 ? cap1(af) + ' held the ' + fw + ', and it went down.'
    : cap1(af) + ' held the first ' + fw + (B ? '; ' + hTaleArm(B) + ' finished the last.' : ', and the rest broke and ran.');
  else t = type === 'stealth' ? 'The watch saw them at ' + wall + (H ? '; ' + hTaleWho(H) + ' was cut before they got away.' : ', and they got away with nothing done.')
    : type === 'walls' ? 'The gate held against ' + af + (H ? ', and the bows on ' + wall + ' found ' + hTaleWho(H) + '.' : ', and they fell back out of bowshot.')
    : !H ? cap1(af) + ' held the first, but there were too many of them, and they fell back in good order.'
    : n < 2 ? (H === A ? cap1(af) + ' held a while, but the ' + fw + ' was too much for it.' : cap1(af) + ' held, but the ' + fw + ' turned on ' + hTaleWho(H) + '.')
    : cap1(af) + ' held the first, but the ' + ord + ' ' + fw + ' came round' + behind + '.';
  say(t, res.win ? '#b9bdd0' : '#ff9a8a');
}
// a party thrown back still wears the place down (4.14): some of those who held it are dead for it (at least one, where
// there was more than one), a stronghold's gate is the worse for it (mended by half each morning), a rival is the weaker.
// What it did is kept a few days (hTies().worn) for the table's card and the goal the place serves
function hMissionWear(s, rv, H0, res, say) {
  const W = HWARC().wear, L = hLandOf(s), K = s.kind !== 'grove' && hCastleOf(s), held = H0.length, T = hTies(), d = hTownDay();
  if (rv) { const was = rv.str; rv.str = max(1, r1(rv.str - W.str)); say(rv.str < was ? cap1(rv.hold) + ' is the weaker for it: strength ' + r1(was) + ' to ' + r1(rv.str) + '.' : cap1(rv.hold) + ' lost people too, but it has them to lose.', rv.str < was ? '#ffd35a' : '#b9bdd0'); return; }
  if (K) L.g = max(.05, r2(hCastleGateHp(s, K, false) - W.gate));
  if (held < 2) { say(K ? 'Its gate is the worse for it, until it is mended.' : 'What holds it is alone there, and no fewer for the asking.', '#b9bdd0'); return; }
  const n = max(1, min(held - 1, round(held * (1 - clamp(res.ratio * W.k, .1, W.most))))), dead = held - n, one = hTaleThem(H0, s)[3], o = T.worn[s.id];
  L.n = n; T.worn[s.id] = [(o && d - o[1] <= 3 ? o[0] : 0) + dead, d];
  say(dead + ' of the ' + held + (one ? ' ' + hTalePl(one, held) : '') + (dead === 1 ? ' is' : ' are') + ' dead for it: ' + n + ' left' + (K ? ', and its gate is the worse for it.' : '.'), '#ffd35a');
}
const hHandOf = (a, k) => HCLS[a.c] ? HMATCH[a.c][k] || 1 : HMATCH[a.k][k] || .5;
function hMissionResolve(M) {
  const S = HS, RW = M.rw >= 0 && S.realm ? S.realm.w[M.rw] : null, s = RW ? null : HC.sites[M.site] || null, R = HC.regs[M.reg] || HC.regs[0], k = M.k, res = M.res = { win: 1, lines: [], loot: {}, lost: [], hurt: 0, hn: [], prom: [], where: RW ? 'at ' + RW.hn : s ? 'at ' + hSiteName(s) : 'in ' + R.name };
  const add = (r, n) => { n = round(n); if (n > 0) res.loot[r] = (res.loot[r] | 0) + n; }, say = (t, col) => res.lines.push([t, col || '#e9dcc0']);
  M.who = M.who.filter(a => S.army.includes(a)); M.pk = M.pk.filter(b => S.beasts.includes(b));
  if (!M.who.length && !M.pk.length && !M.fk) { res.win = 0; say('Nobody of that party was still on the roll when it got there.', '#ff9a8a'); say('Nothing was done ' + res.where + '.', '#b9bdd0'); return; }
  const ring = R.ring | 0, r0 = new Map(M.who.map(a => [a, hRankOf(a)])), went = [...M.who, ...M.pk];
  let news = '';
  if (RW) news = hRealmSack(M, RW, res, add, say);
  else if (k === 'scout') {
    // (4.11: one of your folk is likelier to be seen; seen, they run for it, never cut down, and fewer places are looked at)
    const folk = !went.length, Rs = HC.sites.filter(q => q.reg === R.id), spotted = Math.random() < (.05 + .07 * ring) * (folk ? HWARC().folk.seen : hMissionPow(M.who, M.pk, 'scout') > 2.4 ? .35 : 1);
    S.seen[R.id] = 1; if (typeof hFogRegion === 'function') hFogRegion(R); say(R.name + ' is on your map: ' + HBIO_N[R.bio] + (ring > 1 ? ', and dangerous ground.' : '.'));
    for (const q of Rs.slice(0, spotted && folk ? 2 : 4)) { const rv = q.kind === 'hold' ? hRivalOf(q) : null; say(cap1(hSiteName(q)) + (rv ? ', the hall of ' + rv.n : '') + ': ' + (q.kind === 'grove' ? 'good water' : hSiteWho(q)) + '.', '#b9bdd0'); }
    if (!Rs.length) say('Nobody holds anything there: open ground, and ' + ['a quiet road', 'a road that is not safe', 'dangerous ground', 'deadly ground'][min(3, ring)] + ' through it.', '#b9bdd0');
    if (spotted && folk) say(M.fk.n + ' was seen, and ran for home before anyone could follow' + (Rs.length > 2 ? ': fewer places were looked at.' : '.'), '#ff9a8a');
    else if (spotted) { say('They were seen, and had to cut their way out.', '#ff9a8a'); hMissionFight(M, 1 + ring * 1.2, 'men', res, 1); res.win = 1; }
  } else if (!s) {
    const n = hMissionHands(M.who, M.pk, k), best = went.slice().sort((a, b) => hHandOf(b, k) - hHandOf(a, k)).slice(0, 2);
    if (k === 'forage') { const F = HFORAGE[R.bio] || HFORAGE.vale; for (const r in F) add(r, F[r] * n); say('They worked ' + R.name + ', and carry home what it gave.'); } else { add('food', 5 * n); say('The hunt in ' + R.name + ' went well.'); }
    say(cap1(hTaleList(best.map(hTaleWho))) + (k === 'forage' ? ' did the most of the carrying.' : ' brought down the most of it.'), '#b9bdd0');
    if (Math.random() < (k === 'forage' ? .08 + .1 * ring : .05 + .06 * ring)) {
      say(k === 'forage' ? 'Outlaws came on them at their work.' : 'Something in the brush turned on them.', '#ff9a8a'); hMissionFight(M, (k === 'forage' ? 1.2 : 1.7) + 1.3 * ring, k === 'forage' ? 'men' : 'beast', res, 1);
      if (!res.win) { for (const r in res.loot) res.loot[r] = round(res.loot[r] * .3); say('Most of what they had was left on the ground.', '#ff9a8a'); res.win = 1; }
    }
  } else {
    const L = hLandOf(s), rv = s.kind === 'hold' ? hRivalOf(s) : null, type = hSiteType(s, k), foe = hMissionFoe(k, s), H0 = hSiteHeld(s), held = H0.length, nm = hSiteName(s);
    const stale = !hMissionKinds(s, R).includes(k); if (HSITE.live[s.id]) hSiteDespawn(s); if (!stale && rv && rv.truce) hTruceBreak(rv);
    if (foe > 0 && !stale) hMissionFight(M, foe, type, res, 0);
    if (stale) { say('There was nothing left for them to do at ' + nm + ': somebody had been there before them.', '#b9bdd0'); say('They turned for home with nothing done, and nothing lost.', '#8b8fa3'); }
    else if (!M.who.length && !M.pk.length) { res.win = 0; say('Nobody came away from ' + nm + '.', '#ff6b6b'); news = 'Nobody you sent against ' + nm + ' came home.'; if (rv) { rv.grudge += 1; hRelWhy(rv, 'your people came against their hall'); } }
    else if (res.win && rv) {
      if (k === 'raid') { add('wood', 20 + 4 * rv.str); add('food', 12 + 3 * rv.str); add('iron', 4 + 2 * rv.str); rv.str = max(1, rv.str - .8); rv.grudge += 2; hRelWhy(rv, 'your people raided their carts'); say('They fell on the carts of ' + rv.hold + ', and drove them off.', '#7ddc6f'); news = 'Your people raided the carts of ' + rv.hold + '. ' + rv.n + ' will remember it.'; res.bn = 'THE CARTS OF ' + rv.hold.toUpperCase() + ' ARE TAKEN'; }
      else if (k === 'burn') { rv.str = max(1, rv.str - 2); rv.cd = max(rv.cd, 72000); rv.grudge += 3; hRelWhy(rv, 'your people burned their stores'); say('The stores of ' + rv.hold + ' are burning. ' + rv.n + ' will be a while coming again.', '#7ddc6f'); news = 'The stores of ' + rv.hold + ' burned, and it was your people who lit them.'; res.bn = 'THE STORES OF ' + rv.hold.toUpperCase() + ' BURN'; }
      else { L.c = max(.01, r2(worldDays())); L.n = 0; L.left = null; L.own = 1; say(cap1(rv.hold) + ' is stormed: its fire is put out, and yours lit.', '#ffd35a'); hHoldTake(rv); }   // (a hall taken has its own telling: 7-raids.js hHoldTake)
    } else if (res.win) {
      // (a stronghold: all that was kept in it comes away, or burns, whoever still held it)
      const K = hCastleOf(s), loot = k === 'burn' ? null : held || K ? hSiteLoot(s) : L.left; if (held) { L.bu = k === 'burn' ? 1 : 0; L.c = max(.01, r2(worldDays())) + (L.bu ? HSITE_BACK[s.kind] : 0); L.n = 0; hGoalMine(s); } if (K) L.lt = hCastleLtAll(K); L.left = null; if (loot) for (const r in loot) add(r, loot[r]);
      if (k === 'take' && K && s.kind === 'camp') { L.own = 1; say('Your banner flies over the ' + K.tier + ' now: a cart will come home from it each morning.', '#7ddc6f'); news = "An outlaws' " + K.tier + ' in ' + R.name + ' flies the banner of Hearthhold now.'; hConquer(s, K, K.fire[0] + 14, K.fire[1] + 4); }   // (taken by a party: the same as by your own hand. 53-conquest.js)
      else if (k === 'take' && s.kind === 'mine') { L.own = 1; say('The old mine is ' + (held ? 'cleared and ' : '') + 'claimed: a cart of ore will come home from it each morning.', '#7ddc6f'); news = 'The old mine in ' + R.name + ' is worked for Hearthhold now.'; if (held) res.bn = 'THE OLD MINE IS YOURS'; }
      else { say(k === 'burn' ? 'The camp is burned to the ground. Nobody will winter there.' : cap1(nm) + ' is cleared, and what was in it is on its way home.', '#7ddc6f'); news = cap1(nm) + ' in ' + R.name + (k === 'burn' ? ' was burned out by your people.' : ' was cleared by your people.'); res.bn = nm.toUpperCase() + (k === 'burn' ? ' IS BURNED' : ' IS CLEARED'); }
    } else { say('They were thrown back from ' + nm + '.', '#ff9a8a'); news = 'Your people were thrown back from ' + nm + '.'; if (rv) { rv.grudge += 1; hRelWhy(rv, 'your people came against their hall'); } }
    if (!stale && res.fought) hMissionTale(M, res, s, type, H0, went, say);
    else if (!stale && went.length) say(cap1(hTaleList(went.map(hTaleWho))) + ' found nobody there to stand in their way.', '#b9bdd0');
    if (!stale && res.fought && !res.win) hMissionWear(s, rv, H0, res, say);
    if (!stale && res.fought) say('Weighed as they went in: ' + hPctWord(res.p) + '.', '#8b8fa3');
  }
  for (const a of M.who) if (hRankOf(a) > r0.get(a)) res.prom.push(a.n);
  const first = res.lines[0]; hSay('Word from ' + hMissionSqName(M.sq, M) + ': ' + (first ? first[0] : 'they are on their way home.'), res.win && !res.lost.length ? '#7ddc6f' : '#ff9a8a'); sfx(res.win ? 'quest' : 'deny', 0);
  if (news) hNews(news, res.win ? '#7ddc6f' : '#ff9a8a', s ? [s.x, s.y] : null); G.dirty = true;
}
// in at the gate: the hurt to their beds, what they carried into the store, and the telling of it (4.14: a fight won, a
// banner with what they brought, as for a raid broken at home)
function hMissionHome(M) {
  const S = HS, res = M.res || { win: 0, lines: [], loot: {}, lost: [] }, i = S.missions.indexOf(M), nm = hMissionSqName(M.sq, M); if (i >= 0) S.missions.splice(i, 1);
  const sd = M.x1 < hMid() ? -1 : 1, gx = hGateX(sd) + sd * 22, heal = !!hKindOn('healer'); let n = 0, abed = 0;
  for (const a of M.who) {
    if (!S.army.includes(a)) continue; a.aw = 0; if (a.mw) { a.mw = 0; a.w = hWoundT(!res.win); a.hp = .1; abed++; continue; }   // (4.4: the wounds of a fight, won or lost: 80-wounds.js)
    if (HARMY.q[a.sq]) { const u = hSoldierUnit(a); u.x = u.px = gx + sd * ((n * 9) % 28); u.y = u.py = HPLAN.walk - 5 + (n * 5) % 11; } n++;
  }
  for (const b of M.pk) { if (!S.beasts.includes(b)) continue; b.aw = 0; if (b.mw) { b.mw = 0; b.w = hDiffWound(9000); abed++; } else n++; }
  if (M.fk) { const f = M.fk; M.fk = null; f.x = f.px = f.tx = gx; f.y = f.py = f.ty = HPLAN.walk - 5; f.st = 'come'; f.t = 0; f.wait = 30; f.out = 0; f.in = 0; hGo(f, hMid() + sd * frand(16, 40), HPLAN.fire + 6); S.folk.push(f); n++; }   // (4.11: one of your folk walks back in at the gate)
  if (M.k === 'scout' && !res.recalled && !S.told.scouted) S.told.scouted = 1;   // (the early goal SCOUT THE COUNTRY: 1-hearth.js)
  for (const i of new Set(M.who.map(a => a.sq))) if (i >= 0 && i < 4) hSquadHome(i);   // (home from the war table, they go to their posts, not to FOLLOW: 65-orders.js)
  const got = []; for (const r of HRES) if (res.loot && res.loot[r]) { const k = hAdd(r, res.loot[r]); if (k) got.push(hResN(k, r)); }
  const none = !n && !abed, lines = (res.lines || []).slice(0, 7).map(l => Array.isArray(l) ? l : [String(l), '#e9dcc0']);
  if (res.recalled && !lines.length) lines.push(['Called home before they got there.', '#b9bdd0'], ['Nothing was done, and nothing lost.', '#8b8fa3']);
  if (res.ag && S.realm) { S.realm.ag += res.ag; lines.push(['silver: ' + res.ag, '#ffd35a']); }
  if (got.length) lines.push(['into the store: ' + got.join(', '), '#7ddc6f']); else if (res.loot && Object.keys(res.loot).length) lines.push(['the store is full: what they carried was left at the door', '#ff9a8a']);
  if (res.lost && res.lost.length) lines.push(['did not come home: ' + res.lost.join(', '), '#ff6b6b']);
  if (res.hurt) lines.push([res.hurt + ' hurt' + (abed ? ', ' + abed + ' of them carried to bed' : ''), '#ff9a8a']); else if (res.fought && !none) lines.push(['every one of them is on their feet', '#7ddc6f']);
  if (res.prom && res.prom.length) lines.push(['earned a rank: ' + res.prom.join(', '), '#ffd35a']);
  // (a fight won: its banner first, with what came home; the telling comes once the banners standing and waiting are done)
  const bn = res.bn && res.win && res.fought && !none; if (bn) { const loot = got.concat(res.ag ? [res.ag + ' silver'] : []); G.banner = { text: res.bn, sub: nm + (hManyOf(M.sq) ? ' are' : ' is') + ' home' + (loot.length ? ' with ' + loot.join(', ') : '') + (res.lost && res.lost.length ? '. ' + res.lost.length + ' did not come back' : ''), t: 0 }; }
  hReport(none ? 'NOBODY CAME HOME' : nm.toUpperCase() + (hManyOf(M.sq) ? ' ARE HOME' : ' IS HOME'), none || !res.win && !res.recalled ? '#ff9a8a' : '#7ddc6f', lines, 20 + (bn ? hBannersLeft() : 0));
  // (6.1: the card tells it, and a banner before it where a fight was won: the line is the chronicle's. It keeps the whole
  // telling, for whoever plays with no cards coming up: who went, how it went, and who did not come home)
  const tale = (res.lines || []).slice(1).map(l => String(Array.isArray(l) ? l[0] : l)).filter(s => !s.startsWith('Weighed ')), lost = res.lost && res.lost.length ? hNameList(res.lost) + ' did not come home.' : '', hurt = res.hurt ? res.hurt + ' hurt' + (abed ? ', ' + abed + ' of them carried to bed' : '') + '.' : '';
  hLog([none ? 'Nobody came home from ' + hMissionAt(M) + '.' : nm + (hManyOf(M.sq) ? ' are' : ' is') + ' home from ' + hMissionAt(M) + (got.length ? ', with ' + got.join(', ') + '.' : '.'), ...tale, lost, hurt].filter(Boolean).join(' '), none ? '#ff6b6b' : '#8ff5e6', !!lost); sfx(none ? 'deny' : 'horn', 0); hAssign(); G.dirty = true;
}

// (how long the banner standing and those queued behind it have left, in ticks, so that a card can wait them out: each
// stands until 230 (1-hearth.js), and the next starts 40 before its words show (05-physics/1-bodies.js))
const hBannersLeft = () => { const B = G.banner; return (B ? max(0, 230 - B.t) + 40 : 0) + G.bannerQ.length * 270; };

// ---------------- the table: opening it, its keys, choosing on it ----------------
function hTableOpen() { const S = HS, T = HWT; if (!S.told.table) { S.told.table = 1; G.dirty = true; } hDockSeen('map'); T.sq = 0; T.t = 0; if (T.sel && T.sel.site >= 0 && !HC.sites[T.sel.site]) T.sel = null; }
function hTableSq(i) {
  if (i === 4) { if (HWT.k !== 'scout' || !hFolkScouts().length) { sfx('deny'); return; } HWT.sq = HWT.sq & 16 ? 0 : 16; sfx('ui'); return; }   // (4.11: one of your folk goes alone, or a squad goes: not both)
  if (!hSquadFitN(i)) { sfx('deny'); return; } HWT.sq = (HWT.sq & 15) ^ 1 << i; sfx('ui');
}
function hTableSend() { const T = HWT, sel = T.sel; if (!sel) { sfx('deny'); return; } if (hPartySend(T.k, sel.site, sel.reg, T.sq)) T.sq = 0; }
function hTableKey(k) { if (k.startsWith('Digit')) { const n = +k[5]; if (n >= 1 && n <= 5) hTableSq(n - 1); } else if (k === 'Enter' || k === 'Space') hTableSend(); }
// the place under a point of the board: a known place if one is near, else the stretch of ground itself
function hTablePick(ux, uy, mx, my, k) {
  const C = HC, S = HS; let best = null, bd = 8;
  for (const s of C.sites) { if (!S.seen[s.reg]) continue; const d = hypot(ux - (mx + (s.x - C.x0) / 16 * k), uy - (my + (s.y - C.y0) / 16 * k)); if (d < bd) { bd = d; best = s; } }
  if (best) return { site: best.id, reg: best.reg };
  const R = hRegAt(C.x0 + (ux - mx) / k * 16, C.y0 + (uy - my) / k * 16); return R ? { site: -1, reg: R.id } : null;
}
// a place's mark on the board, 7 across
function hTableIcon(c, x, y, kind, col) {
  const r = (a, b, w, h, cl) => { c.fillStyle = cl; c.fillRect(x + a, y + b, w, h); };
  if (kind === 'hold') { r(-3, -7, 9, 11, INK); r(-2, -6, 1, 9, '#e9dcc0'); r(-1, -6, 5, 4, col); r(3, -5, 1, 2, INK); }
  else if (kind === 'camp') { r(-4, -4, 9, 6, INK); r(0, -3, 1, 1, col); r(-1, -2, 3, 1, col); r(-2, -1, 5, 1, col); r(-3, 0, 7, 1, col); r(0, -1, 1, 2, INK); }
  else if (kind === 'den') { r(-3, -4, 7, 7, INK); r(-2, -2, 5, 4, col); r(-2, -3, 1, 1, col); r(2, -3, 1, 1, col); r(-1, 0, 1, 1, INK); r(1, 0, 1, 1, INK); }
  else if (kind === 'barrow') { r(-4, -3, 9, 5, INK); r(-1, -2, 3, 1, col); r(-2, -1, 5, 1, col); r(-3, 0, 7, 1, col); r(0, 0, 1, 1, INK); }
  else if (kind === 'ruin') { r(-3, -4, 7, 7, INK); r(-2, -3, 2, 5, col); r(1, -1, 2, 3, col); r(-2, 1, 5, 1, col); }
  else if (kind === 'mine') { r(-4, -3, 9, 7, INK); r(-3, -2, 7, 5, col); r(-1, -1, 3, 4, INK); r(0, 1, 1, 1, '#ffd35a'); }
  else { r(-3, -4, 7, 8, INK); r(0, -3, 1, 1, col); r(-1, -2, 3, 2, col); r(-2, 0, 5, 2, col); r(-1, 2, 3, 1, col); }
}
// the board: the country, the dark over what nobody has walked, what stands where, and who is on the roads
// (8.7) the ring round the town once it stands, and its two gateways: gold with a gate in them, red where the road runs
// open, pale while one goes up; before the first gate, while one is wanted, the gateways alone. Their words under the pointer
function hTableWalls(c, P, bx) {
  const lv = hWallLv(); if (!HS.fire || !lv && !hGateAsk()) return;
  if (lv) { const half = hTownHalf(), a = P(hMid() - half, HWALL.n), z = P(hMid() + half, HWALL.s); c.fillStyle = lv > 1 ? 'rgba(195,199,216,.85)' : 'rgba(192,154,102,.9)'; c.fillRect(a[0], a[1], z[0] - a[0], 1); c.fillRect(a[0], z[1], z[0] - a[0] + 1, 1); c.fillRect(a[0], a[1], 1, z[1] - a[1]); c.fillRect(z[0], a[1], 1, z[1] - a[1]); }
  for (const sd of [-1, 1]) {
    const g = hGateOf(sd), p = P(hGateX(sd), 184), col = g.lv ? (g.down ? '#ff6b6b' : '#ffd35a') : g.up ? '#e9dcc0' : lv ? '#ff6b6b' : (G.time >> 3) & 1 ? '#ffd35a' : '#fff1a8';
    c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = col; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); bx(p[0] - 2, p[1] - 2, 5, 5);
    if (inR(p[0] - 3, p[1] - 3, 7, 7)) TOWN.tip = [[(sd < 0 ? 'WEST' : 'EAST') + ' GATEWAY', col], [g.lv ? HGATE[g.lv].n.toLowerCase() + (g.down ? ': broken through' : '') : g.up ? 'its gate is going up: ' + floor(g.b * 100) + '%' : 'no gate: the road runs straight in', HUI.paper]];
  }
}
function hTableMap(c, mx, my, k) {
  const C = HC, S = HS, T = HWT, mw = round(C.tw * k), mh = round(C.th * k), b = (G.time >> 3) & 1, sel = T.sel, rw = HREG.w / 16 * k, rh = HREG.h / 16 * k;
  const P = (wx, wy) => [round(mx + (wx - C.x0) / 16 * k), round(my + (wy - C.y0) / 16 * k)], over = inR(mx, my, mw, mh), hv = over ? hTablePick(mouse.ux, mouse.uy, mx, my, k) : null;
  c.fillStyle = INK; c.fillRect(mx - 1, my - 1, mw + 2, mh + 2); c.drawImage(hCountryMap(), mx, my, mw, mh);
  // (B: the box of every mark drawn, so that a region's name crosses as few of them as it can: hTableNames, after them all)
  const B = [], bx = (x, y, w, h) => B.push([x, y, w, h]), lift = HMAPC().bright;
  for (const R of C.regs) {
    const x = round(mx + R.i * rw), y = round(my + R.j * rh), w = round(mx + (R.i + 1) * rw) - x, h = round(my + (R.j + 1) * rh) - y, seen = S.seen[R.id];
    if (!seen) { c.fillStyle = 'rgba(12,9,20,.82)'; c.fillRect(x, y, w, h); if (touchClear(x + w / 2 - 4, y + h / 2 - 5, 8, 9)) textC(c, '?', x + w / 2, y + h / 2 - 4, '#4a4460', 1, drawText); }
    else if (lift > 0) { c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,244,220,' + lift + ')'; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'source-over'; }   // (6.8: the land you know, lit up enough to be read)
    c.fillStyle = 'rgba(255,255,255,.08)'; if (R.i) c.fillRect(x, y, 1, h); if (R.j) c.fillRect(x, y, w, 1);
    if (sel && sel.site < 0 && sel.reg === R.id) hFrame(c, x + 2, y + 2, w - 4, h - 4, '#ffd35a', 7); else if (hv && hv.site < 0 && hv.reg === R.id) hFrame(c, x + 2, y + 2, w - 4, h - 4, 'rgba(255,255,255,.5)', 5);
  }
  for (const s of C.sites) {
    if (!S.seen[s.reg]) continue; const p = P(s.x, s.y), L = S.land[s.id], rv = s.kind === 'hold' ? hRivalOf(s) : null, mine = (L && L.own) || (rv && rv.out), quiet = !mine && s.kind !== 'grove' && !hSiteHeld(s).length;
    hTableIcon(c, p[0], p[1], s.kind, mine ? '#7ddc6f' : quiet ? '#8b8fa3' : rv ? HRCOL[rv.col][0] : HTCOL[s.kind]); bx(p[0] - 5, p[1] - 8, 11, 13);
    if (sel && sel.site === s.id) hFrame(c, p[0] - 6, p[1] - 8, 13, 14, '#ffd35a', 3);
    else if (hv && hv.site === s.id) { hFrame(c, p[0] - 6, p[1] - 8, 13, 14, '#fff', 3); const AO = mine || quiet || s.kind === 'grove' ? null : hArmyOddsLine(s); TOWN.tip = [[hSiteName(s).toUpperCase(), mine ? '#7ddc6f' : rv ? HRCOL[rv.col][0] : HTCOL[s.kind]], [mine ? 'yours' : quiet ? 'quiet: nobody holds it' : s.kind === 'grove' ? 'good water' : hSiteWho(s) + (rv && !rv.out ? ': ' + hRivalComes(rv) : ''), '#e9dcc0']]; if (AO) TOWN.tip.push([AO[0], AO[1]]); }   // (1.5: the odds for your whole army, and how many a rival comes with)
  }
  if (typeof hWayTable === 'function') hWayTable(c, P);   // (the waystones: 49-wayside.js)
  if (C.way && S.way) for (const ws of C.way.stones) if (S.seen[ws.reg]) { const p = P(ws.x, ws.y); bx(p[0] - 2, p[1] - 3, 5, 6); }
  // (2.4: the goal's place, marked; the outlaws' palisade wears its own mark even before anyone has walked there)
  { const cm = hSanctCamp(); if (cm && !S.seen[cm.reg] && S.sanct && S.sanct.sign) { const p = P(cm.x, cm.y); hTableIcon(c, p[0], p[1], 'camp', HTCOL.camp); bx(p[0] - 5, p[1] - 5, 11, 8); } const at = hGoalAt(); if (at) { const p = P(at[0], at[1]), bb = (G.time >> 3) & 1; c.fillStyle = INK; c.fillRect(p[0] - 4, p[1] - 4, 9, 9); c.fillStyle = bb ? '#fff1a8' : '#ffd35a'; c.fillRect(p[0] - 3, p[1] - 3, 7, 7); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); bx(p[0] - 4, p[1] - 4, 9, 9); } }
  hCairnTable(c, P, bx);   // (9.3: a cairn where each rift was sealed, its depth beside it, under an open rift's mark: 84-rifts.js)
  // (6.8: a shadow rift, wherever it is, even in the dark: its banner says the board shows where. 62-endgame.js)
  { const R = S.endg && S.endg.rift; if (R) { const p = P(R.x, R.y); hRiftIcon(c, p[0], p[1], b); bx(p[0] - 4, p[1] - 6, 9, 12); if (inR(p[0] - 5, p[1] - 7, 11, 14)) TOWN.tip = hRiftTip(R); } }
  // (6.8: a place WORD ON THE ROAD names, where nobody of yours has been: a pin where it is, the word under the pointer)
  { let n = 0; const R0 = S.endg && S.endg.rift; for (const q of S.news) { const a = q[3]; if (n >= HMAPC().news) break; if (!a || S.seen[hRegAt(a[0], a[1]).id] || (R0 && hypot(R0.x - a[0], R0.y - a[1]) < HMAPC().riftNear)) continue; n++; const p = P(a[0], a[1]); hMapPin(c, p[0], p[1], '#e9dcc0', '!'); bx(p[0] - 5, p[1] - 15, 11, 16); if (inR(p[0] - 5, p[1] - 15, 11, 16)) TOWN.tip = [['WORD ON THE ROAD', '#e9dcc0'], ['day ' + q[0] + ': ' + q[1], q[2] || '#b9bdd0', null, 1], ['nobody of yours has been there', '#8b8fa3']]; } }
  // the roads your people are on: a dotted line to where they are bound, and where they are along it
  for (const M of S.missions) {
    const out = M.st === 'out', a = out ? P(M.x0, M.y0) : P(M.x1, M.y1), z = out ? P(M.x1, M.y1) : P(hMid(), 184), f = min(1, M.t / (out ? M.t0 : M.tb)), col = M.sq & 15 ? HSQ[M.sq & 1 ? 0 : M.sq & 2 ? 1 : M.sq & 4 ? 2 : 3].col : '#e9dcc0', n = max(1, floor(hypot(z[0] - a[0], z[1] - a[1]) / 4));
    c.fillStyle = col; c.globalAlpha = .75; for (let i = 0; i <= n; i++) c.fillRect(round(a[0] + (z[0] - a[0]) * i / n), round(a[1] + (z[1] - a[1]) * i / n), 1, 1); c.globalAlpha = 1;
    const x = round(a[0] + (z[0] - a[0]) * f), y = round(a[1] + (z[1] - a[1]) * f); c.fillStyle = INK; c.fillRect(x - 2, y - 2, 5, 5); c.fillStyle = col; c.fillRect(x - 1, y - 1, 3, 3); if (b) { c.fillStyle = '#fff'; c.fillRect(x, y, 1, 1); }
  }
  { const p = P(hMid(), 184); c.fillStyle = INK; c.fillRect(p[0] - 3, p[1] - 3, 7, 7); c.fillStyle = S.fire ? (S.low ? '#b85a1e' : '#ff8a3d') : '#8b8fa3'; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); if (S.fire) { c.fillStyle = '#ffd35a'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); } bx(p[0] - 3, p[1] - 3, 7, 7); }
  hTableWalls(c, P, bx);   // (8.7: the ring and its two gateways)
  const Rd = S.raid; if (Rd && (Rd.seen || Rd.st === 'on')) for (const g of Rd.groups) if (g.st === 'march') { const p = P(g.x, g.y); c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = b ? '#ff6b6b' : '#8f2f36'; c.fillRect(p[0] - 1, p[1] - 1, 3, 3); }
  for (let i = 0; i < 4; i++) { const q = HARMY.q[i]; if (q && q.n) { const p = P(q.cx, q.cy); c.fillStyle = INK; c.fillRect(p[0] - 1, p[1] - 1, 4, 4); c.fillStyle = HSQ[i].col; c.fillRect(p[0], p[1], 2, 2); } }
  { const u = HU.cmd, p = P(u.x, u.y); c.fillStyle = INK; c.fillRect(p[0] - 2, p[1] - 2, 5, 5); c.fillStyle = '#fff'; c.fillRect(p[0] - 1, p[1], 3, 1); c.fillRect(p[0], p[1] - 1, 1, 3); if (b) { c.fillRect(p[0] - 2, p[1], 5, 1); c.fillRect(p[0], p[1] - 2, 1, 5); } bx(p[0] - 2, p[1] - 2, 5, 5); }
  hTableNames(c, mx, my, rw, rh, B);
  hit(mx, my, mw, mh, () => { const p = hTablePick(mouse.ux, mouse.uy, mx, my, k); if (p) { if (!T.sel || T.sel.site !== p.site || T.sel.reg !== p.reg) sfx('ui'); T.sel = p; } }, false, 'btn:board');
  return [mw, mh];
}
// (6.8: each known region's name, outlined and drawn over the marks, and inside its own square, so that no two run into each
// other: two words wider than that stand one over the other. One long word is drawn a hair smaller (down to
// readable.mapName: outlined letters drawn smaller soon run together, and a name was drawn at six tenths of its size in a
// thin window), and under that it is broken at its join, 'Bracken-' over 'mere'; without the mark where the mark is what
// would not fit (the small letter the second line begins with says that the word goes on). A line that still will not fit is
// drawn smaller, though never smaller than is read (readable.shrink): a name that could not be read in its square is not
// written on the map at all (the card of a place there names its land). Along the top of its
// square where it crosses no mark, else at either end of the top, else a little lower, and so on down; where every spot
// crosses one, the spot that hides the least of them; never under a phone's CLOSE. The region of an open shadow rift is named
// too, in the dark, as WORD ON THE ROAD names it. On a board so small that its squares are under 31 wide none is named: they
// would lie over all the marks)
// (a land's one-word name at its join: 'Brackenmere' is Bracken and mere, by the endings the lands are named with: 10-country.js)
const HREG_ENDS = Object.values(HREG_SUF).flat().filter(s => s[0] !== ' ').sort((a, b) => b.length - a.length);
function hRegSplit(n) { const e = n.includes(' ') ? null : HREG_ENDS.find(q => n.length > q.length + 1 && n.endsWith(q)); return e ? [n.slice(0, -e.length) + '-', e] : null; }
function hTableNames(c, mx, my, rw, rh, B) {
  const rf = HS.endg && HS.endg.rift; if (rw < 31) return;
  for (const R of HC.regs) {
    const dark = !HS.seen[R.id]; if (dark && !(rf && rf.reg === R.id)) continue; const x = round(mx + R.i * rw), y = round(my + R.j * rh), w = round(mx + (R.i + 1) * rw) - x, h = round(my + (R.j + 1) * rh) - y;
    const i = R.name.lastIndexOf(' '), lo = BALANCE_CONFIG.readable.shrink, J0 = h >= 24 && (w - 2) / textW(R.name) < BALANCE_CONFIG.readable.mapName ? hRegSplit(R.name) : null, J = J0 && textW(J0[0]) > w - 2 ? [J0[0].slice(0, -1), J0[1]] : J0, L = i > 0 && h >= 24 && textW(R.name) > w - 2 ? [R.name.slice(0, i), R.name.slice(i + 1)] : J || [R.name], W = max(...L.map(l => textW(l))), sc = min(1, (w - 2) / W), tw = ceil(W * sc), th = ceil(8 * sc) * L.length, shut = touchCloseLeft(y, y + h) < x + w; let at = null, least = 1e9;
    if (sc < lo) continue;
    for (let d = 0; d <= h - th - 4 && least > 0; d++) for (const X of [x + floor((w - tw) / 2), x + 1, x + w - tw - 1]) { const Y = y + 3 + d; if (shut && X + tw + 1 > touchCloseLeft(Y - 1, Y + th + 1)) continue; const o = hBoxOver(B, X - 1, Y - 1, tw + 2, th + 2); if (o < least) { least = o; at = [X, Y]; if (!o) break; } }
    if (!at) continue; B.push([at[0] - 1, at[1] - 1, tw + 2, th + 2]); L.forEach((l, n) => textO(c, l, round(at[0] + (tw - textW(l) * sc) / 2), at[1] + n * ceil(8 * sc), dark ? '#e2c8ff' : R.home ? '#ffd35a' : '#e9dcc0', sc));
  }
}
// what is known of the chosen place, a telling at a time, what matters most first (the card leaves out the last ones where it
// has no room for them)
function hTableWords(s, R, seen) {
  const S = HS, out = [];
  if (!s) { if (!seen) return [['Nobody of yours has been there. Scouts would put it on the map, and say who holds what.', '#b9bdd0']]; const n = HC.sites.filter(q => q.reg === R.id).length; return [['It gives ' + Object.keys(HFORAGE[R.bio] || HFORAGE.vale).join(', ') + ' to those who work it. ' + (R.home ? 'Your own vale.' : ['Quiet ground.', 'Not safe ground.', 'Dangerous ground.', 'Deadly ground: the far borderlands.'][min(3, R.ring | 0)]) + ' ' + n + (n === 1 ? ' place' : ' places') + ' known in it.', '#b9bdd0']]; }
  const L = S.land[s.id], rv = s.kind === 'hold' ? hRivalOf(s) : null, held = hSiteHeld(s);
  const K = s.kind !== 'grove' && hCastleOf(s), behind = K ? ', behind ' + (K.tier === 'stockade' ? 'a stockade' : K.tier === 'fort' ? 'the stakes of a fort' : 'the walls of a ' + K.tier) : '';
  if (rv) { if (rv.out) return [['Yours. Its carts come in each morning, and its bows are yours.', '#7ddc6f']]; out.push(['Held by ' + hSiteWho(s) + behind + '.' + (rv.truce ? ' There is peace between you: this would break it.' : ''), rv.truce ? '#ff9a8a' : '#e9dcc0']); const AO = hArmyOddsLine(s); if (AO) out.push([cap1(AO[0]), AO[1]]); out.push(['Their raids ' + hRivalComes(rv).replace('comes', 'come') + ': ' + hStrWord(rv) + '.', '#e9dcc0'], [cap1(hTakeWords(s)), '#8b8fa3'], [rv.n + ': ' + HRT[rv.trait].d + '.', HRCOL[rv.col][0]]); return out; }   // (1.5: how many they come with, the odds for your whole army, what taking it gives)
  if (s.kind === 'grove') return [['A spring. Its water mends whoever drinks, once a day. Nothing to send anyone for: go yourself.', '#b9bdd0']];
  if (L && L.own) return [[K ? 'Yours: your banner is on its wall and your bows on its towers. A cart comes home from it each morning.' : 'Yours. A cart of ore comes home from it each morning.', '#7ddc6f']];
  if (held.length) { const AO = hArmyOddsLine(s); return [['Held by ' + hSiteWho(s) + behind + '.', '#e9dcc0'], AO ? [cap1(AO[0]), AO[1]] : null, [cap1(hTakeWords(s)), '#8b8fa3'], hWornLine(s)].filter(Boolean); }   // (1.5: the odds for your whole army, and what taking it gives and does not)
  const d = L && L.c ? ceil(L.c + HSITE_BACK[s.kind] - worldDays()) : 0; return [['Quiet: nobody holds it' + (d > 0 ? ', for ' + d + (d === 1 ? ' more day.' : ' more days.') : '.') + (s.kind === 'mine' ? ' It could be claimed.' : K ? ' Raise your banner by its fire, and it stays yours.' : ''), '#b9bdd0']];
}
// (4.14: a party thrown back from it lately, and what that cost it; in a word, for the goal the place serves)
const hWornWord = s => { const w = hTies().worn[s.id]; return w && w[0] > 0 ? ' (your hunt killed ' + w[0] + ')' : ''; };
function hWornLine(s) { const w = hTies().worn[s.id]; return w && w[0] > 0 ? [w[0] + (w[0] === 1 ? ' of them is' : ' of them are') + ' dead for your last party there, on day ' + w[1] + '.', '#ffd35a'] : null; }
// the card's measures at a width: what could be done there, whether that and who goes stand in one row (or, in a thin card,
// whether the words 'who goes' stand at the end of the first row, so that the second has room for everybody: up), what is
// known (each telling wrapped), how high its foot is, and how high it would like to be to say all of it
const hTableSqLab = i => HSQ[i].n + ' ' + hSquadFitN(i), hTableFolkLab = () => 'FOLK ' + hFolkScouts().length;
function hTableLay(w) {
  const sel = HWT.sel, s = sel.site >= 0 ? HC.sites[sel.site] : null, R = HC.regs[s ? s.reg : sel.reg], seen = !!HS.seen[R.id], kinds = hMissionKinds(s, R);
  let sq = 0; for (let i = 0; i < 4; i++) sq += textW(hTableSqLab(i)) + 13; if (kinds.includes('scout')) sq += textW(hTableFolkLab()) + 13;
  let rw = textW('who goes') + 12 + sq; for (const k of kinds) rw += textW(HMIS[k].n) + 15;
  const one = rw <= w - 13, up = !one && textW('who goes') + sq > w - 16, foot = !kinds.length ? 4 : one ? 54 : 71, L = hTableWords(s, R, seen).map(l => [wrapText(l[0], w - 16), l[1]]);
  return { s, R, seen, kinds, one, up, foot, L, h: 27 + L.reduce((a, l) => a + l[0].length * 9, 0) + foot };
}
// the chosen place: what is known, what could be done there, who is to go, and how it weighs
function hTableCard(c, x, y, w, h, small) {
  const S = HS, C = HC, T = HWT, sel = T.sel; hBox(c, x, y, w, h, '#ffd35a');
  if (!sel) {
    textS(c, 'CHOOSE A PLACE', x + 8, y + 5, '#ffd35a'); let ly = y + 19;
    for (const l of wrapText((mobileDevice ? 'Touch a place on the board, or open ground,' : 'Point at a place on the board, or at open ground,') + ' and choose who goes there without you: to scout it, work it, hunt it or raid it. Whoever is out is not at your gate.', w - 16)) { drawText(c, l, x + 8, ly, '#b9bdd0'); ly += 9; }
    // (what the marks are, along the foot: a second row where one will not hold them all)
    const rows = [[]]; let bx = x + 12; for (const kd of ['hold', 'camp', 'den', 'barrow', 'ruin', 'mine', 'grove', 'rift'].concat(hCairns().length ? ['cairn'] : [])) { const t = HTSHORT[kd] || kd, tw = textW(t); if (bx + tw + 8 > x + w && rows[rows.length - 1].length) { rows.push([]); bx = x + 12; } rows[rows.length - 1].push([kd, t, bx]); bx += tw + 17; }
    rows.forEach((r, i) => { const by = y + h - 13 - (rows.length - 1 - i) * 11; for (const [kd, t, qx] of r) { if (kd === 'rift') hRiftIcon(c, qx, by + 4, 0); else if (kd === 'cairn') hCairnIcon(c, qx, by + 4); else hTableIcon(c, qx, by + 4, kd, HTCOL[kd]); drawText(c, t, qx + 7, by, '#8b8fa3'); } });
    return;
  }
  const Y = hTableLay(w), { s, R, seen, kinds, one, up } = Y; if (!kinds.includes(T.k)) T.k = kinds[0] || ''; if (T.k !== 'scout') T.sq &= 15;
  const tx = s ? s.x : R.cx, ty = s ? s.y : R.cy, title = s ? hSiteName(s).toUpperCase() : seen ? R.name.toUpperCase() : 'GROUND NOBODY OF YOURS HAS WALKED';
  // (8.12: a place THE ROAD goes from where you stand, a lit waystone's ground or a place cleared or yours: TRAVEL HERE
  // opens THE ROAD with it chosen, by the title. 49-wayside.js hTravelFrom)
  const go = hTableTravel(s, R), gw = go ? textW('TRAVEL HERE') + 12 : 0, gx = x + w - (small ? 20 : 6) - gw;
  textS(c, title, x + 8, y + 5, '#ffd35a', min(1, ((go ? gx - x - 12 : w - 30)) / textW(title))); if (small) hBtn(c, x + w - 16, y + 4, 12, 11, 'x', () => { T.sel = null; sfx('ui'); }); let ly = y + 17;
  if (go) { const why = hTravelBar(go.d); hTableBtn(c, gx, y + 3, gw, 13, 'TRAVEL HERE', () => { hBoardClose(); hTravelOpen(go.F, go.d); }, { off: !!why, why, tag: 'btn:travel here', tip: [['TRAVEL HERE', '#ffd35a', HUI_IC.boots], ['THE ROAD, to ' + hTravelShow(go.d) + ': ' + hTravelHours(go.d.dc), '#e9dcc0']] }); }
  drawText(c, (s ? 'in ' + R.name + ', ' : '') + hWay(tx, ty) + ' of the fire' + (seen && !s ? ': ' + HBIO_N[R.bio] : ''), x + 8, ly, '#8b8fa3'); ly += 10;
  // (the words give way before the buttons under them: a telling there is no room for is left out, never cut off half way)
  for (const [L, col] of Y.L) if (ly + L.length * 9 <= y + h - Y.foot) for (const q of L) { drawText(c, q, x + 8, ly, col); ly += 9; }
  if (!kinds.length) return; ly = max(ly + 3, y + h - Y.foot + 3);
  // what for
  let bx = x + 8; for (const k of kinds) { const D = HMIS[k], bw = textW(D.n) + 12; hTableBtn(c, bx, ly, bw, 13, D.n, () => { T.k = k; sfx('ui'); }, { on: T.k === k }); if (inR(bx, ly, bw, 13)) TOWN.tip = [[D.n, '#ffd35a'], [k === 'take' && s ? cap1(hTakeWords(s)) : D.d, '#e9dcc0', null, 1]]; bx += bw + 3; }   // (what it does, or what the place would give: its name is on it)
  // who
  if (one || up) bx += 6; else { ly += 17; bx = x + 8; } drawText(c, 'who goes', bx, ly + 3, '#b9bdd0'); if (up) { ly += 17; bx = x + 8; } else bx += 6 + textW('who goes');
  for (let i = 0; i < 4; i++) {
    const n = hSquadFitN(i), lab = hTableSqLab(i), bw = textW(lab) + 10; if (!n) T.sq &= ~(1 << i); const on = !!(T.sq >> i & 1);
    hTableBtn(c, bx, ly, bw, 13, lab, () => hTableSq(i), { on, off: !n, why: n ? '' : 'nobody in it is fit to go', col: HSQ[i].col });
    if (inR(bx, ly, bw, 13)) { const W = hMissionWho(1 << i), cnt = {}; for (const a of W[0]) cnt[HCLS[a.c].n.toLowerCase()] = (cnt[HCLS[a.c].n.toLowerCase()] | 0) + 1; for (const q of W[1]) cnt[q.k] = (cnt[q.k] | 0) + 1; TOWN.tip = [[i < 3 ? 'SQUAD ' + HSQ[i].n : 'THE PACK', HSQ[i].col], [n ? Object.keys(cnt).map(q => cnt[q] + ' ' + q).join(', ') : 'nobody in it is fit to go', '#e9dcc0'], [mobileDevice ? 'touch: they go, or stay' : 'click (or ' + (i + 1) + '): they go, or stay', '#8b8fa3']]; }
    bx += bw + 3;
  }
  if (T.k === 'scout') {   // (4.11: one of your folk, alone)
    const fn = hFolkScouts().length, f0 = hFolkScout(), lab = hTableFolkLab(), bw = textW(lab) + 10; if (!fn) T.sq &= 15;
    hTableBtn(c, bx, ly, bw, 13, lab, () => hTableSq(4), { on: !!(T.sq & 16), off: !fn, why: fn ? '' : 'none of your folk can be spared', col: '#e9dcc0' });
    if (inR(bx, ly, bw, 13)) TOWN.tip = [['ONE OF YOUR FOLK', '#e9dcc0'], [f0 ? f0.n + (f0.job ? ' leaves their work, and goes alone' : ', who has no trade, goes alone') : S.folk.length < 2 ? 'the town cannot spare its last pair of hands' : 'nobody in the town is free to go', '#e9dcc0'], ['slower at the looking than scouts, and likelier to be seen:', '#b9bdd0'], ['seen, they run for it, and fewer places are looked at', '#b9bdd0'], [mobileDevice ? 'touch: they go, or stay' : 'click (or 5): they go, or stay', '#8b8fa3']];
  }
  // how it weighs
  ly += 17; const fk = !!(T.sq & 16), W = fk ? [[], []] : hMissionWho(T.sq), any = fk ? !!hFolkScout() : W[0].length + W[1].length > 0, D = HMIS[T.k], foe = s ? hMissionFoe(T.k, s) : 0, type = s ? hSiteType(s, T.k) : T.k, us = hMissionPow(W[0], W[1], type), from = fk ? [hMid(), 184] : hMissionFrom(T.sq), secs = round((hRoadT(from[0], from[1], tx, ty) + D.work * (fk ? HWARC().folk.work : 1) + hRoadT(tx, ty, hMid(), 184)) / 60), p = foe > 0 ? hOdds(us / foe) : 1;
  const l1 = !any ? 'nobody is chosen to go' : fk ? 'one of your folk, alone: seen, they run for it' : foe > 0 ? hTableOddsLine(foe, us)[0] : s ? 'nobody holds it: no fight is looked for' : ['the road there is safe enough', 'the road there is not safe', 'it is dangerous ground', 'it is deadly ground'][min(3, R.ring | 0)];
  const W1 = wrapText(l1, w - 16);   // (in a thin card this may take two lines: the hint under it gives way)
  W1.slice(0, 2).forEach((l, i) => drawText(c, l, x + 8, ly + i * 9, !any ? '#8b8fa3' : foe > 0 ? (p >= HODDS().even ? '#7ddc6f' : p >= HODDS().fair ? '#ffd35a' : '#ff9a8a') : '#b9bdd0'));
  if (W1.length < 2 && (w > 290 || textW(HMHINT[type] || '') <= w - 16)) drawText(c, touchFitLabel(HMHINT[type] || '', w - 16), x + 8, ly + 9, '#6a6485'); drawText(c, 'out and home in about ' + (secs < 100 ? secs + ' s' : r1(secs / 60) + ' min'), x + 8, ly + 19, '#8b8fa3');
  const why = hMissionWhy(T.k, s, R, T.sq); hTableBtn(c, x + w - 74, y + h - 17, 66, 13, 'SEND THEM', hTableSend, { off: !!why, why }); if (inR(x + w - 74, y + h - 17, 66, 13)) TOWN.tip = [[D.n + ': ' + (s ? hSiteName(s) : seen ? R.name : 'unknown ground'), '#ffd35a'], [why || (mobileDevice ? 'they leave at once' : 'they leave at once (ENTER)'), why ? '#ff9a8a' : '#8b8fa3', null, 1]];
}
// (8.12) the chosen place, if THE ROAD goes there from where you stand: { F: where from, d: the road's place }, or null.
// s: the place chosen, or R: the ground, where its lit waystone is what the road goes to
function hTableTravel(s, R) {
  const F = hTravelFrom(), to = s ? { k: 'site', id: s.id } : R && HS.way.lit[R.id] ? { k: 'stone', id: R.id } : null; if (!F || !to) return null;
  const d = hTravelDests(F).find(q => q.k === to.k && q.id === to.id); return d ? { F, d } : null;
}
// a button on the table: under a finger, what takes the touch is a little bigger than what is drawn
function hTableBtn(c, x, y, w, h, label, fn, o) { const n = HITS_NEXT.length; hBtn(c, x, y, w, h, label, fn, o); if (mobileDevice && HITS_NEXT.length > n) { const H = HITS_NEXT[HITS_NEXT.length - 1]; H.x -= 1; H.w += 2; H.y -= 2; H.h += 4; } }
// who is out, and how far along
function hTableOut(c, x, y, w, h) {
  const S = HS; hBox(c, x, y, w, h, '#8ff5e6'); textS(c, 'OUT ON THE ROADS', x + 8, y + 5, '#8ff5e6'); let ly = y + 19;
  if (!S.missions.length) drawText(c, 'Nobody is out.', x + 8, ly, '#8b8fa3');
  for (const M of S.missions) {
    if (ly + 10 > y + h) break; const D = HMIS[M.k], out = M.st === 'out', f = out ? M.t / (M.t0 + M.tw) : M.t / M.tb; let bx = x + 8;
    for (let i = 0; i < 4; i++) if (M.sq >> i & 1) { const tw = textW(HSQ[i].n) + 4; c.fillStyle = HSQ[i].col; c.fillRect(bx, ly - 1, tw, 9); drawText(c, HSQ[i].n, bx + 2, ly, '#120d1f'); bx += tw + 2; }
    if (M.fk) { const t = M.fk.n.toUpperCase(), tw = textW(t) + 4; c.fillStyle = '#e9dcc0'; c.fillRect(bx, ly - 1, tw, 9); drawText(c, t, bx + 2, ly, '#120d1f'); bx += tw + 2; }
    if (inR(x, ly - 2, w, 12)) {   // (4.14: who went, the chance they went at, and when they are home. The row has their errand and the place: the pointer reads the other two)
      const left = out ? M.t0 + M.tw - M.t + M.tb : M.tb - M.t, who = [...M.who.map(a => a.n + ' (' + HCLS[a.c].n.toLowerCase() + ')'), ...M.pk.map(b => b.n + ' (' + b.k + ')'), ...(M.fk ? [M.fk.n + ' (one of your folk)'] : [])];
      TOWN.tip = [[D.n + ': ' + hMissionAt(M), '#8ff5e6'], ...wrapText(hTaleList(who), 210).map(l => [l, '#e9dcc0']), [(M.p >= 0 ? 'weighed as they went: ' + hPctWord(M.p) + '. ' : '') + 'home in about ' + max(1, round(left / 60)) + ' s', M.p >= HODDS().even ? '#7ddc6f' : M.p >= HODDS().fair ? '#ffd35a' : M.p >= 0 ? '#ff9a8a' : '#e9dcc0', null, 1]];
    }
    drawText(c, touchFitLabel(D.v + ' ' + hMissionAt(M), x + w - 104 - bx), bx + 3, ly, '#e9dcc0'); hBar(c, x + w - 98, ly + 2, 40, 3, f, out ? '#ffd35a' : '#7ddc6f', { dark: out ? '#b8860b' : '#3a6a35', shine: 1 });
    if (out && M.t < M.t0) hTableBtn(c, x + w - 52, ly - 2, 44, 11, 'RECALL', () => hPartyHome(M.id)); else drawText(c, out ? 'at it' : 'coming home', x + w - 52, ly, '#8b8fa3');
    ly += 13;
  }
}
// how wide that must be for its longest row to stand in it whole (the rows' own measures, above)
const hTableOutW = () => max(112, ...HS.missions.map(M => 118 + HSQ.reduce((w, q, i) => w + (M.sq >> i & 1 ? textW(q.n) + 6 : 0), 0) + (M.fk ? textW(M.fk.n.toUpperCase()) + 6 : 0) + textW(HMIS[M.k].v + ' ' + hMissionAt(M))));
// the other wardens: who they are, how strong, and how things stand between you
function hTableWardens(c, x, y, w, h) {
  const S = HS, cut = h < 41 + S.rivals.length * 30, roomy = !cut && h >= 62 + S.rivals.length * 39, rh = cut ? 20 : roomy ? 39 : 30; hBox(c, x, y, w, h, '#ff9a8a'); textS(c, 'THE OTHER WARDENS', x + 6, y + 5, '#ff9a8a', min(1, (w - 12) / textW('THE OTHER WARDENS'))); let ly = y + 19;   // (cut short, two lines each: where each one's hall is, is under the pointer)
  for (const r of S.rivals) {
    if (ly + rh - 3 > y + h) break; const st = HC.sites[r.site], seen = st && S.seen[st.reg], col = HRCOL[r.col][0];
    c.fillStyle = INK; c.fillRect(x + 5, ly - 1, 7, 9); c.fillStyle = r.out ? '#7ddc6f' : col; c.fillRect(x + 6, ly, 5, 7); drawText(c, r.n, x + 15, ly, r.out ? '#8b8fa3' : col); const sw = r.out ? 'gone' : hStrWord(r); drawText(c, sw, x + w - 6 - textW(sw) - (cut && !r.out && !r.truce ? 44 : 0), ly, '#b9bdd0');
    if (!cut) { const wh = st ? (seen ? HC.regs[st.reg].name : hWay(st.x, st.y)) : '', full = 'of ' + r.hold + (wh ? ', ' + wh : ''); drawText(c, textW(full) <= w - 12 ? full : touchFitLabel('of ' + r.hold, w - 12), x + 6, ly + 9, '#8b8fa3'); }
    if (seen && !r.out) hit(x, ly - 2, w, rh - 1, () => { HWT.sel = { site: st.id, reg: st.reg }; sfx('ui'); }, false, 'btn:warden ' + r.n);
    const rel = hRivalRest(r), rw = r.out || r.truce ? 0 : 42;   // (1.7: when they could come, in words; 1.10: TERMS, for every rival, at any time)
    const room = w - 12 - rw, n = roomy ? 2 : 1, s = [rel[0], rel[2], rel[3]].find(q => q && wrapText(q, room).length <= n) || rel[3] || rel[0], L = roomy ? wrapText(s, room).slice(0, 2) : [s], my = roomy ? ly + 18 : ly + rh - 12;   // (said whole: over two lines beside TERMS where the board has the room, else one; a telling too long for that drops the name the row starts with ('about 9: could come any time'), then who leads them, and only then is cut)
    L.forEach((l, i) => drawText(c, touchFitLabel(l, room), x + 6, my + i * 9, rel[1])); if (rw) hTableBtn(c, x + w - 46, roomy ? my + (L.length - 1) * 9 - 2 : ly + rh - (cut ? 13 : 14), 40, cut ? 9 : 11, 'TERMS', () => hTermsAsk(r), { tag: 'btn:TERMS ' + r.n, tip: [['TERMS WITH ' + r.hold.toUpperCase(), HRCOL[r.col][0]], ['sue for peace at their price, or send a rider to ask for terms at half', HUI.paper]] }); if (inR(x, ly - 2, w, rh - 1)) TOWN.tip = [[r.n + ' of ' + r.hold, col], [st ? (seen ? 'in ' + HC.regs[st.reg].name + ', ' : 'somewhere ') + hWay(st.x, st.y) + ' of your fire' : '', '#b9bdd0'], [r.out ? 'their hall burns your fire now' : HRT[r.trait].d, '#e9dcc0'], ...(r.out ? [] : [[r.beat ? 'beaten back from your gate ' + r.beat + (r.beat === 1 ? ' time' : ' times') : 'has not yet been beaten at your gate', '#8b8fa3'], [r.grudge >= 2 ? 'means to pay you back' : r.grudge > 0 ? 'holds it against you' : r.beat ? 'wary of you' : 'watching you', r.grudge >= 2 ? '#ff6b6b' : r.grudge > 0 ? '#ff9a8a' : '#8b8fa3'], [hRivalComes(r), '#8b8fa3'], ...wrapText(hRivalLine(r), 210).map(l => [l, '#b9bdd0'])])];   // (4.10: where they lie, how strong, and why they feel as they do)
    ly += rh;
  }
  if (ly + 20 <= y + h) { const fit = S.army.filter(hFit).length, bs = S.beasts.filter(b => b.role === 'pack').length; drawText(c, 'yours: ' + S.army.length + ' under arms', x + 6, y + h - 21, '#e9dcc0'); drawText(c, fit + ' fit' + (bs ? ', ' + bs + ' in the pack' : ''), x + 6, y + h - 12, '#8b8fa3'); }
}
function hTableNews(c, x, y, w, h) {
  const S = HS; hBox(c, x, y, w, h, '#4a4460'); textS(c, 'WORD ON THE ROAD', x + 8, y + 5, '#b9bdd0'); let ly = y + 19;
  if (!S.news.length) drawText(c, 'Nothing yet. News travels with carts.', x + 8, ly, '#6a6485');
  // (each of them whole, or not at all: the last one stopped half way through its sentence at the foot of the list)
  for (const q of S.news) { const L = wrapText('day ' + q[0] + ': ' + hNumTidy(q[1]), w - 16); if (ly + L.length * 9 - 1 > y + h) return; for (const l of L) { drawText(c, l, x + 8, ly, q[2] || '#b9bdd0'); ly += 9; } }   // (6.6: a number in it written raw is rounded)
}
// A square country's board stands at the left, as tall as the page, with all the rest in one column beside it: the place
// chosen, who is out, the other wardens, the news, each of them whole or left out. Where the page is too narrow for a board
// as tall as that, the news lies under the board; where the column is wide but short (a phone held sideways), beside who is
// out, each of the two as wide as it needs. False where it will not do at all, and everything stands where it always
// has: the wide country of an older world, an upright screen, a window with no room for the column (col: how wide it must be)
function hTableBeside(c, uw, uh, y0, small) {
  const S = HS, C = HC, col = 248, x = small ? 6 : 10, e = small ? 6 : 8, kw = (uw - x - 7 - col - e) / C.tw; if (C.tw > C.th * 1.3 || uh > uw * 1.15 || kw * HREG.w / 16 < 31) return false;
  const fit = y => { const k = min(1, kw, (uh - e - y) / C.th); return [x, round(C.tw * k), round(C.th * k), k]; }, my = hTableTop(y0, fit), M = hTableMap(c, x, my, fit(my)[3]);
  const rx = x + M[0] + 7, rw = uw - rx - e, end = uh - e + 1, n = S.rivals.length, full = 41 + n * 30, cut = 21 + n * 20, low = end - (my + M[1] + 6), under = low >= 56; let y = hTableTop(my - 1, q => [rx, rw, end - q]);
  const oh = 21 + max(1, S.missions.length) * 13; let ch = clamp(HWT.sel ? hTableLay(rw).h : 0, 118, end - y); { const l = end - y - ch; if (l < 38) ch += l; else if (l - oh - 8 < 40) ch += max(0, l - oh - 4); }   // (the card has what room would be left over)
  hTableCard(c, rx, y, rw, ch, false); y += ch + 4;
  const row = end - y - cut - 4, ow = min(hTableOutW(), rw - 130);
  if (!under && rw >= 340 && row >= max(40, oh) && row - oh - 4 < 40) { hTableOut(c, rx, y, ow, row); hTableNews(c, rx + ow + 4, y, rw - ow - 4, row); y += row + 4; }   // (the news would find no room under the wardens)
  else if (end - y >= 34) { const h = min(oh, end - y); hTableOut(c, rx, y, rw, h); y += h + 4; }
  if (end - y >= cut) { const l = end - y, h = under ? l : l - full - 4 >= 40 ? full : l - cut - 4 >= 40 ? cut : l; hTableWardens(c, rx, y, rw, h); y += h + 4; }
  if (under) hTableNews(c, x - 1, my + M[1] + 6, M[0] + 2, low); else if (end - y >= 40) hTableNews(c, rx, y, rw, end - y);
  return true;
}
// where the board starts down the screen: under a phone's CLOSE, where it would reach behind it. (CLOSE stands in the top
// right corner of the screen, and on an upright phone the board is as wide as the screen, so CLOSE lay on the board's
// corner. The land under it had no name on the map, for a name is never written under CLOSE; a land half under it had none
// either; and the places under it could not be chosen at all: a finger on one shut the page.) fit(y) says where a board
// that starts at y would stand: [x, width, height]. (It is CLOSE alone the board minds, the one button that stands while a
// page is open: the thumbs' buttons are put away then, and a page drawn before they are must not be moved for them.)
function hTableTop(y, fit) { const [x, w, h] = fit(y), r = touchCloseBox(); return r && r[0] < x + w + 1 && r[0] + r[2] > x - 1 && r[1] < y + h + 1 && r[1] + r[3] > y - 1 ? max(y, ceil(r[1] + r[3]) + 3) : y; }
function drawWarTable(c) {
  const S = HS, C = HC; if (!S || !C.k || !HU.cmd) { closeUI(); return; } const uw = VS.uw, uh = VS.uh, T = HWT; T.t++; TOWN.tip = null;
  c.fillStyle = 'rgba(8,6,14,.82)'; c.fillRect(0, 0, uw, uh); hPlate(c, 3, 3, uw - 6, uh - 6, 'panel'); const tx = hBoardTabs(c); if (!mobileDevice) hBtn(c, uw - 19, 5, 12, 10, 'x', hBoardClose, { tag: 'btn:close board' });   // (the map and the war table, one tab each: 97-map.js. A touch screen has its own CLOSE in that corner)
  // (kept plain, 63-calm.js: no PAUSED mark by the tabs and no line saying the day waits. It does wait: 83-holds.js)
  if (T.tab !== 'table') { hMapPage(c, uw, uh); if (TOWN.tip) hTipDraw(c, TOWN.tip); return; }
  const small = uw < 600 || uh < 320, nh = hNextDraw(c, 9, 18, uw);   // (9.9: the next raid, the next blood moon, the rift, under the tabs: 85-moon.js)
  if (hTableBeside(c, uw, uh, (small ? 17 : 18) + nh, small)) { }   // (a square country, on a screen that is not upright)
  else if (small) {   // a small screen: the board alone; the chosen place lies over the foot of it
    // (the board ends over the one line at the foot of the screen: where it was as tall as the screen, that line was
    // written across the names of its last lands. A board that tall has the screen to itself, so nothing else moves)
    // (a square board on an upright screen leaves the place's card its room under it, 168)
    const fit = y => { let k = min((uw - 12) / C.tw, (uh - 19 - y) / C.th); if (uh > uw * 1.15 && C.tw <= C.th * 1.3) k = min(k, max((uh - y - 168) / C.th, 32 * 16 / HREG.w)); const mw = round(C.tw * k); return [round((uw - mw) / 2), mw, round(C.th * k), k]; };
    const my = hTableTop(17 + nh, fit), [mx, , , k] = fit(my), M = hTableMap(c, mx, my, k), by = my + M[1] + 5;
    if (uh - by >= 160 && uw >= 440) {   // a tall screen wide enough for two columns under the board
      // (on the left the place, and the news under it where there is room for both; on the right who is out, and the other
      // wardens, cut short where room is short, with the news under them if it is not on the left and there is room)
      const x = 6, bh = uh - 5 - by, cw = round((uw - 18) / 2), rx = x + cw + 6, rw = uw - rx - 6, oh = min(bh - 40, 21 + max(1, S.missions.length) * 13), ch = bh >= 200 ? clamp(T.sel ? hTableLay(cw).h : 0, 140, bh - 60) : bh, left = ch < bh;
      hTableCard(c, x, by, cw, ch, false); if (left) hTableNews(c, x, by + ch + 4, cw, bh - ch - 4);
      hTableOut(c, rx, by, rw, oh); let y = by + oh + 4; const room = uh - 5 - y, full = 41 + S.rivals.length * 30, cut = 21 + S.rivals.length * 20;
      const wh = !left && room - cut - 4 >= 40 ? (room - full - 4 >= 40 ? full : cut) : room;
      if (wh >= cut) { hTableWardens(c, rx, y, rw, wh); y += wh + 4; } if (!left && uh - 5 - y >= 40) hTableNews(c, rx, y, rw, uh - 5 - y);
    } else if (uh - by >= 160) {   // a tall, narrow screen: everything else stands under the board, one thing below the next
      const x = 6, w = uw - 12, ch = clamp(T.sel ? hTableLay(w).h : 0, 118, uh - 5 - by); let y = by; hTableCard(c, x, y, w, ch, false); y += ch + 4;
      const oh = 21 + max(1, S.missions.length) * 13; if (y + oh <= uh - 5) { hTableOut(c, x, y, w, oh); y += oh + 4; }
      const wh = 41 + S.rivals.length * 30; if (y + wh <= uh - 5) { hTableWardens(c, x, y, w, wh); y += wh + 4; }
      if (uh - 5 - y >= 40) hTableNews(c, x, y, w, uh - 5 - y);
    } else if (T.sel) { const w = min(uw - 8, 330), h = clamp(hTableLay(w).h, 118, uh - 24), x = round((uw - w) / 2), y = uh - h - 5; hit(x, y, w, h, () => { }); hTableCard(c, x, y, w, h, true); }
    else if (S.missions.length) { const M = S.missions[0], s = hMissionSqName(M.sq, M) + ': ' + HMIS[M.k].v + ' ' + hMissionAt(M) + (M.st === 'back' ? ', coming home' : ''); textC(c, touchFitLabel(s, uw - 20), uw / 2, uh - 16, '#8ff5e6', 1, textS); }
    else textC(c, (mobileDevice ? 'touch' : 'click') + ' a place, or open ground', uw / 2, uh - 16, '#8b8fa3', 1, textS);
  } else {
    // (the board is drawn as large as leaves the place's card room under it: the whole of a five-by-three country, a seven-by-five a little smaller)
    const mx = 10, fit = y => { const k0 = clamp((uh - 144 - y) / C.th, .3, 1), side = uw - (mx + round(C.tw * k0) + 6) - 8, k = side >= 110 ? k0 : min(k0, (uw - 20) / C.tw); return [mx, round(C.tw * k), round(C.th * k), k, side]; };
    const my = hTableTop(18 + nh, fit), [, , , k, side] = fit(my), M = hTableMap(c, mx, my, k), by = my + M[1] + 6, bh = uh - by - 8, cw = min(322, round((uw - 26) * .52));
    if (side >= 110) hTableWardens(c, mx + M[0] + 6, my, side, M[1]);
    hTableCard(c, mx, by, cw, bh, false); const rx = mx + cw + 6, rw = uw - rx - 8, oh = min(bh - 40, 19 + max(1, S.missions.length) * 13 + 2);
    hTableOut(c, rx, by, rw, oh); hTableNews(c, rx, by + oh + 5, rw, bh - oh - 5);
  }
  if (TOWN.tip) hTipDraw(c, TOWN.tip);
}
