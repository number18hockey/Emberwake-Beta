# Terms you can ask for (brief 4, phase 1: item 1.10). A queue for envoys checked every tick; SUE FOR PEACE and ASK FOR
# TERMS on the war table for every rival, with the price and the odds of a yes; a cruel rival with a grudge refuses with
# a counter-offer; BURN is a small night party against the watch; a rider's card pauses the game; after a sack the rest
# is read on the HUD; after a second sack a House you are sworn to sends help. Reached as a player would: the war table
# by its key, TERMS by its button.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

RAID = """((k, ri) => { const S = HS; S.raid = null; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.out = 0; r.cowed = 0; } for (let i = 3; i < 9; i++) delete HU.truce[i]; const R = hRaidStart(k, ri || 0); if (!R) return null;
  for (const g of R.groups) { g.wait = 0; g.x = hGateX(g.side) + g.side * 300; g.y = 184; g.pi = g.pts.length; } for (let i = 0; i < 40 && R.st !== 'on'; i++) tick(); return [R.k, R.n0, R.st, R.units.length, R.ri]; })"""
KILLALL = "(() => { const R = HS.raid; if (!R) return 0; let n = 0; for (const u of R.units) if (hAlive(u)) { u.hp = 0; hFell(u, HU.cmd); n++; } for (let i = 0; i < 40; i++) tick(); return n; })()"

t = Town()
t.grow(); t.step(200)
t.js("HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; for (const a of HS.army) a.tr = 0; HS.lit = 1; HS.raids = 1; HS.day = Math.max(HS.day, 3); for (let i = 0; i < 60; i++) tick(); TOWN.report = null; TOWN.repq = []; TOWN.ask = null; Object.assign(HS.stock, { food: 200, wood: 300, iron: 60 })")
T = t.js("BALANCE_CONFIG.raid.terms")
t.check('the terms have their numbers in BALANCE_CONFIG.raid.terms', all(k in T for k in ('days', 'base', 'perStr', 'yes', 'answer', 'burn', 'help', 'cruelK', 'refuseGrudge')), T)

# ---------------- a strong rival and a defeated army: there is still a way that is not folly ----------------
setup = t.js("(() => { const rv = HS.rivals[0]; rv.str = 6; rv.grudge = 0; const s = HC.sites[rv.site]; HS.seen[s.reg] = 1; HS.army.forEach((a, i) => { a.w = i < 4 ? 20000 : 0; a.c = i >= 4 ? 'scout' : a.c; if (a.u && i >= 4) { hSoldierStats(a, a.u); } }); hAssign(); for (let i = 0; i < 10; i++) tick(); const W = hMissionWho(15), type = hSiteType(s, 'burn'), foe = hMissionFoe('burn', s), us = hMissionPow(W[0], W[1], type), p = hOdds(us / foe); const W6 = HS.army.map(a => Object.assign({}, a, { c: 'blade', w: 0 })), us6 = hMissionPow(W6, [], type), p6 = hOdds(us6 / foe); const take = hOdds(hMissionPow(W[0], W[1], hSiteType(s, 'take')) / hMissionFoe('take', s)); return [rv.n, type, Math.round(p * 100), hOddsTag(p), Math.round(p6 * 100), Math.round(take * 100), W[0].map(a => a.c)]; })()")
t.check("BURN is weighed as a small party against the watch: two scouts by stealth have a fair chance where TAKE is folly", setup[1] == 'stealth' and setup[2] >= 45 and setup[5] < 30, setup)
t.check('a host of six blades does worse at it than two scouts', setup[4] < setup[2], setup)
t.key('m'); t.step(2); t.key('Tab'); t.step(1); t.js("render(1); render(1)")   # (M opens the map; the war table is one tab over: 97-map.js)
opened = t.js("[UI.open, HWT.tab]")
t.check('the war table opens with its keys (M, then TAB)', opened == ['wartable', 'table'], opened)
tags = [q[0] for q in t.tags()]
t.check('each rival has a TERMS button on the war table', any(q.startswith('btn:TERMS ') for q in tags), [q for q in tags if 'TERMS' in q or 'warden' in q][:6])
def press(name):
    at = [q for q in t.tags() if q[0] == 'btn:' + name]
    if at: t.click(at[-1][1], at[-1][2])
    return bool(at)
hit = press('TERMS ' + setup[0]); t.step(1); t.js("render(1)")
ask = t.js("TOWN.ask ? { title: TOWN.ask.title, lines: TOWN.ask.lines, opts: TOWN.ask.opts.map(o => [o[0], !!o[2], o[3] || '']), hold: !!TOWN.ask.hold, speed: hearthSpeed(), open: UI.open } : null")
t.check('TERMS opens a card for that rival: SUE FOR PEACE at a price, ASK FOR TERMS at half with the odds of a yes, and the game waits', hit and ask and ask['title'].startswith('TERMS WITH') and ask['opts'][0][0].startswith('SUE FOR PEACE: ') and ask['opts'][1][0].startswith('ASK FOR TERMS: ') and not ask['opts'][0][1] and not ask['opts'][1][1] and ask['hold'] and ask['speed'] == 0 and ask['open'] != 'wartable' and any('in a hundred' in l for l in ask['lines']), ask)
t.shot('hearth_terms_card.png')
# ask for terms: answered within the same day, by a rider whose card waits for nothing and pauses the game
d0 = t.js("hTownDay()")
f0 = t.js("HS.stock.food")
t.js("TOWN.ask.opts[1][1](); TOWN.ask = null; for (let i = 0; i < 5; i++) tick()")
onroad = t.js("[HS.rivals[0].termsT > HU.t, HS.rivals[0].termsT - HU.t, HS.stock.food]")
# (nothing taken out of the store: a hauler may have carried a little food in meanwhile)
t.check('ASK FOR TERMS sends a rider, and pays nothing yet', onroad[0] and 0 < onroad[1] <= T['answer'] * 36000 + 1 and onroad[2] >= f0, [onroad, f0])
t.key('m'); t.step(1); t.key('Tab'); t.step(1); t.js('render(1); render(1)'); press('TERMS ' + setup[0]); t.step(1)
again = t.js("TOWN.ask ? [TOWN.ask.opts[1][1 + 1], TOWN.ask.opts[1][3]] : null")
t.check('while the rider is on the road the card says so, and a second cannot be sent', again and again[0] and 'already on the road' in again[1], again)
t.js("TOWN.ask = null")
came = t.until("TOWN.ask && TOWN.ask.title.indexOf('A RIDER FROM') === 0", 14000, 50)
ans = t.js("TOWN.ask ? { title: TOWN.ask.title, lines: TOWN.ask.lines, opts: TOWN.ask.opts.map(o => o[0]), hold: !!TOWN.ask.hold, day: hTownDay() } : null")
t.check('the answer comes by a rider within the same day, and the game waits while the card stands', came and ans and ans['day'] == d0 and ans['hold'] and (ans['opts'][0].startswith('SEAL IT') or ans['opts'][0].startswith('SUE FOR PEACE')), ans)
truce = t.js("(() => { const f0 = HS.stock.food; TOWN.ask.opts[0][1](); TOWN.ask = null; for (let i = 0; i < 5; i++) tick(); return [HS.rivals[0].truce, HS.stock.food < f0, hTownDay()]; })()")
t.check('sealed or bought at the full price, there is peace for days, paid for', truce[0] >= truce[2] + T['days'] and truce[1], truce)
t.js("HS.rivals[0].truce = 0; delete HU.truce[3]; for (const a of HS.army) { a.w = 0; }")

# ---------------- a cruel rival with a grudge refuses, with a counter-offer ----------------
cruel = t.js("(() => { const rv = HS.rivals.find(r => r.trait === 'cruel') || HS.rivals[1]; const tr = rv.trait; rv.trait = 'cruel'; rv.grudge = 3; rv.truce = 0; hTermsAsk(rv); const A = TOWN.ask; const out = A ? [A.lines.some(l => l.indexOf('will not sell you peace') >= 0 && l.indexOf('counter') >= 0), A.opts[0][0]] : null; TOWN.ask = null; rv.trait = tr; rv.grudge = 0; return out; })()")
t.check('a cruel rival who means to pay you back sells no peace: the card gives the reason and a counter-offer', cruel and cruel[0] and cruel[1].startswith('SUE FOR PEACE: '), cruel)

# ---------------- the envoy queue: a peace earned is delivered within a day, raids or no raids ----------------
q = t.js("(() => { const rv = HS.rivals[2]; rv.beat = 1; rv.owe = null; rv.truce = 0; rv.cowed = 0; const R = (%s)('probe', 2); if (!R) return null; for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; } let n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } rv.cowed = 0; const owe = rv.owe === 'cowed' ? 'peace' : rv.owe; rv.owe = owe; const R2 = (%s)('probe', 1); const during = TOWN.ask ? TOWN.ask.title : null; TOWN.report = null; TOWN.repq = []; for (const u of HS.raid.units) if (hAlive(u)) { u.hp = 0; u.dead = true; u.deadT = 0; } n = 0; while (n < 3000 && HS.raid && HS.raid.st !== 'end') { tick(); n++; } TOWN.report = null; TOWN.repq = []; let m = 0; while (m < 600 && !TOWN.ask) { tick(); m++; } return [owe, during, TOWN.ask ? [TOWN.ask.title, !!TOWN.ask.hold, hearthSpeed()] : null, m, rv.hold]; })()" % (RAID, RAID))
t.check('a second beating earns a peace rider, owed in a queue', q is not None and q[0] == 'peace', q)
t.check('no rider comes while a raid is on; the moment the raid is told and closed, the rider is there, and the game waits', q is not None and q[1] is None and q[2] and q[2][0] == 'A RIDER FROM ' + q[4].upper() and q[2][1] and q[2][2] == 0 and q[3] < 600, q)
t.js("TOWN.ask = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0")

# ---------------- a sack: a real rest, read on the HUD; after the second, the House takes note ----------------
sack = t.js("(() => { HS.sacks = 1; HS.realm.on = 1; HS.realm.me.h = 0; const n0 = HS.army.length, f0 = HS.stock.food; const R = (%s)('assault', 1); if (!R) return null; HS.raid.sacked = 1; for (const u of HS.raid.units) u.gone = true; for (const g of HS.raid.groups) g.st = 'out'; hRaidEnd(HS.raid); const help = TOWN.feed.map(f => f.text).find(s => s.indexOf('sacked twice') >= 0); return [HS.rest, hRaidWhy(), HS.sacks, help, HS.army.length - n0, HS.stock.food - f0]; })()" % RAID)
t.check('after a sack the rest is a full day, and no raid comes in it', sack is not None and sack[0] == 36000 and sack[1] == 'rest', sack)
t.check('after the second sack the House you are sworn to sends soldiers or a cart, with a line saying why', sack is not None and sack[2] == 2 and sack[3] and (sack[4] > 0 or sack[5] > 0), sack)
t.done()
