"""What the town tells you is so, and it reads as a sentence. On the first day no warden 'could come any time' (none rides
before the fire is a campfire, and none at all in a REALM BUILDER's country); the scouts who see your light first are those of
the warden who then rides first, and the 'next raid' line names the one who comes; a road with no gate across it is not
called a gate; the store's warnings, the advice under the task, BUILD's foot line, the drill's button and the words at a
stronghold's door read as sentences; a stronghold whose name begins 'the' ('the Narrows') has a capital where it begins a
sentence or stands alone, and none in the middle of one; a hearth that held one day held '1 day'; and the war table's card
tells each thing of a place whole, or not at all. A town still
young says what opens each page that has nothing in it yet: what soldiers want, what brings the first of the folk, how a plan
is learned, what the elders can teach.

    python3 tests/hearth/saidright.py [raids] [words] [cards] [young]   (some of the parts; with none named, all of them)"""
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, GROWN
H = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers')
LATE = open(os.path.join(H, 'latetown.js')).read().strip().rstrip(';')
PARTS = [a for a in sys.argv[1:] if a in ('raids', 'words', 'cards', 'young')] or ['raids', 'words', 'cards', 'young']
bad, errs = 0, []
QUIET = "HS.nextRaid = 1e12; HS.come = 1e12; HBESTS.t = 1e12; HSITE.ambT = 1e15; HS.witch.told.bolt = 1; 0"
# every line of words of the frame drawn now, and every line said while js runs
DRAWN = """(() => { const got = [], was = {}; for (const n of ['drawText', 'textS', 'textO']) { was[n] = window[n]; window[n] = function (c, s, x, y, col, ...a) { if (!textHushed(String(s), col)) got.push(String(s)); return was[n].call(this, c, s, x, y, col, ...a); }; } try { render(1); } finally { for (const n in was) window[n] = was[n]; } return got; })()"""
SAID = "(js => { const L = [], f0 = hSay; window.hSay = function (s, ...a) { L.push(String(s)); return f0.call(this, s, ...a); }; try { js(); } finally { window.hSay = f0; } return L; })"


def end(t):
    global bad, errs
    bad += t.bad; errs += t.errs; t.b.close(); t.pw.stop()


if 'raids' in PARTS:
    # ---------------- the first day: when a warden could come ----------------
    t = Town(); t.js(QUIET)
    r = t.js("[HS.fire, HS.rivals.map(r => hRivalRest(r)[0]), HS.rivals.map(r => hRivalRest(r)[2])]")
    t.check("before the campfire no warden 'could come any time': not before your fire is a campfire", r[0] < 2 and len(r[1]) == 3 and all('not before your fire is a campfire' in s for s in r[1] + r[2]), r)
    r = t.js("(() => { const m = HS.mode; HS.mode = 'realm'; HS.fire = 3; const a = HS.rivals.map(r => hRivalRest(r)[0]); HS.mode = m; return a; })()")
    t.check("in a REALM BUILDER's country, where no warden rides against you, their lines say so", all('they never ride here' in s for s in r), r)
    end(t)

    # ---------------- whose scouts, and who comes ----------------
    t = Town(); t.grow(); t.step(200); t.js(QUIET); t.js("for (const a of HS.army) { a.tr = 0; a.w = 0; } HS.day = 4; 0")
    FIRST = """(() => { const out = []; for (let i = 0; i < 9; i++) { const S = HS; S.raid = null; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; for (const r of S.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; r.grudge = 0; } S.rest = 0; S.nightN = 0; S.lit = 0; S.raids = 0; S.lastRi = -1; S.lastN = 0;
      const said = (%s)(() => hDirectorTick()), who = said.map(s => (s.match(/^(.*)'s scouts have seen your light/) || [])[1]).find(Boolean) || '', line = hNextLine()[0] || ''; S.nextRaid = 1; let n = 0; while (!S.raid && n++ < 5) hDirectorTick(); out.push([who, line, S.raid ? S.rivals[S.raid.ri].n : '']); S.raid = null; }
      HS.nextRaid = 1e12; HS.raids = 1; return out; })()""" % SAID
    r = t.js(FIRST)
    t.check("the warden whose scouts have seen your light is the one who rides first (nine beginnings)", len(r) == 9 and all(a and a == c for a, b, c in r), r)
    t.check("and the war table's 'next raid' line has that name meanwhile", all(('(' + a + ')') in b for a, b, c in r if a), r)
    LATER = """(() => { const out = [], S = HS; S.lit = 1; for (let i = 0; i < 24; i++) { S.raid = null; TOWN.ask = null; TOWN.report = null; TOWN.repq = []; G.banner = null; G.bannerQ.length = 0; S.rest = 0; S.nightN = 0; S.raids = 1 + i; S.lastRi = i % 3; S.lastN = 1 + (i % 2); S.rivals.forEach((r, j) => { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; r.grudge = i % 4 === 0 && j === 1 ? 2 : 0; });
      S.nextRaid = 1; const N = hNextRaid(); let n = 0; while (!S.raid && n++ < 5) hDirectorTick(); out.push([N && N.r.n, S.raid ? S.rivals[S.raid.ri].n : '', S.rivals[i % 3].n]); S.raid = null; } S.nextRaid = 1e12; return out; })()"""
    r = t.js(LATER)
    t.check('the raids after it are by the warden the line names too, and not always by the same one', len(r) == 24 and all(a and a == b for a, b, c in r) and len(set(b for a, b, c in r)) == 3, r)
    t.check('... never by the one who came last', all(b != c for a, b, c in r), r)

    # ---------------- a road with no gate ----------------
    HORN = """((w, e, side, two) => { const S = HS; S.raid = null; S.gate.w.lv = w; S.gate.e.lv = e; const R = hRaidStart('assault', 0); if (!R) return null; R.side = side; R.two = two; G.banner = null; G.bannerQ.length = 0; const said = (%s)(() => hRaidHorn(R)); const b = G.banner ? G.banner.sub : ''; S.raid = null; G.banner = null; return [b, said.find(s => /making for/.test(s)) || '']; })""" % SAID
    gw = t.js("[HS.gate.w.lv, HS.gate.e.lv]")
    r = [t.js(HORN + "(0, 0, -1, 0)"), t.js(HORN + "(0, 0, 1, 1)"), t.js(HORN + "(2, 0, -1, 0)"), t.js(HORN + "(2, 0, 1, 0)"), t.js(HORN + "(2, 2, 1, 1)")]
    t.js("HS.gate.w.lv = %d; HS.gate.e.lv = %d; 0" % tuple(gw))
    t.check("with no gate across that road the horn does not call it one: 'making for the west side of the town'", all('making for the west side of the town' in s for s in r[0]) and all('making for both sides of the town' in s for s in r[1]) and all('making for the east side of the town' in s for s in r[3]) and not any('gate' in s for q in (r[0], r[1], r[3]) for s in q), r)
    t.check("and with a gate there it is named, as before", all('making for the west gate' in s for s in r[2]) and all('making for both gates' in s for s in r[4]), r)
    end(t)

if 'words' in PARTS:
    t = Town(plans=False)
    # ---------------- BUILD's foot line before the spark ----------------
    t.js(QUIET); t.key('KeyB'); t.step(2); d = ' '.join(t.js(DRAWN))
    t.check('BUILD by a cold hearth says what is wanted first, not that you are far from home', t.js("[UI.open, HS.fire]") == ['town', 0] and 'You are out in the country' not in d and 'Light the hearth first' in d, d[-400:])
    t.js("closeUI(); 0")
    t.grow(); t.step(200); t.js(QUIET)

    # ---------------- the store's warnings, and the advice ----------------
    W = """((wood, food, lumber) => { const S = HS, keep = JSON.stringify([S.stock, S.fuel, S.fire]), L0 = S.lots; S.lots = Object.assign({}, L0); for (const k in S.lots) if (/^(lumber|farm)$/.test(S.lots[k].k) && !lumber) delete S.lots[k]; S.stock.wood = wood; S.stock.food = food; HEC.said = {}; HEC.saidW = {}; HEC.warn = {};
      const t0 = TOWN.t; TOWN.t = BALANCE_CONFIG.flow.warn.look * 1000; const said = (%s)(() => hStoreWatch()); TOWN.t = t0; const adv = hAdviceAll().filter(a => a.id === 'wood' || a.id === 'food').map(a => a.t); S.lots = L0; const k = JSON.parse(keep); Object.assign(S.stock, k[0]); HEC.warn = {}; HEC.said = {}; HEC.saidW = {}; return [said, adv]; })""" % SAID
    r = t.js(W + "(0, 0, 0)"); r2 = t.js(W + "(24, 12, 0)"); A = r[0] + r2[0]
    t.check('the store out of wood, and out of food: a whole sentence each, with who takes how much', any(re.search(r'^The store has too little wood: the fire takes \d+ a day', s) for s in r[0]) and any(re.search(r'^The store is out of food: \d+ mouths take \d+ a day', s) for s in r[0]), r[0])
    t.check('about to run out: when, and who takes how much', any(re.search(r'^(Wood|Food) runs out [a-z0-9 ]+: (the fire takes|\d+ mouths take) \d+ a day', s) for s in r2[0]), r2[0])
    t.check("what would mend it is said as that ('What would help: a WOODCUTTERS' CAMP')", any(s.startswith('What would help: ') for s in A) and not any(s.startswith('Help:') for s in A) and all('Help: ' not in s or 'What would help: ' in s for s in r[1] + r2[1]) and any('What would help: ' in s for s in r[1] + r2[1]), [A, r[1], r2[1]])

    # ---------------- 'also:' under the task ----------------
    r = t.js("""(() => { const out = [], S = HS, f = S.fire, w0 = hFireWhy; window.hFireWhy = () => ''; for (let n = 1; n < HFIRE.length - 1; n++) { S.fire = n; const a = hAdviceAll().find(q => q.id === 'raise'); if (a) out.push([HFIRE[n + 1].n, a.t]); } S.fire = f; window.hFireWhy = w0; return out; })()""")
    t.check("the fire's next level reads as one: 'to a great fire', 'to the undying fire', 'to a crown of embers'", len(r) >= 6 and all(re.search(r' can be raised to (the|an?) [a-z ]+\.$', s) and not re.search(r'\b(a|an) the\b', s) for n, s in r) and any(s.endswith('to the undying fire.') for n, s in r) and any(s.endswith('to a great fire.') for n, s in r), r)
    r = t.js("""(() => { const out = [], f0 = hAdvice, w0 = wrapText, e0 = G.played; G.played = 1e9; for (const s of ['The fire can be raised to a beacon.', 'Hearthhold could be a village: it wants only 2 more houses.', 'Every bed is taken: nobody new will stay. Raise a home.']) { window.hAdvice = () => [{ id: 'x', t: s }]; window.wrapText = function (q, w) { if (/^also: /.test(q)) out.push(q); return w0(q, w); }; hQuestTrack(document.createElement('canvas').getContext('2d'), 0, 0, 200, () => { }); window.wrapText = w0; } window.hAdvice = f0; G.played = e0; return out; })()""")
    t.check("under the task, 'also: the fire can be raised ...' goes on in small letters, and a name keeps its capital", r == ['also: the fire can be raised to a beacon.', 'also: Hearthhold could be a village: it wants only 2 more houses.', 'also: every bed is taken: nobody new will stay. Raise a home.'], r)

    # ---------------- the drill, and the way to a stronghold ----------------
    t.js("hLedger('army', 'squads'); 0"); r = [t.js("(() => { const L = hBtn, got = []; window.hBtn = function (c, x, y, w, h, s, f, o) { if (o && /^btn:drill /.test(o.tag || '')) got.push(s); return L.call(this, c, x, y, w, h, s, f, o); }; try { render(1); } finally { window.hBtn = L; } return got; })()"), t.js("HS.sq.map(q => q.dl || 1)")]
    t.js("""(() => { const c = document.createElement('canvas').getContext('2d'), L = hBtn; window.__dr = []; window.hBtn = function (c, x, y, w, h, s, f, o) { if (o && /^btn:drill /.test(o.tag || '')) __dr.push(s); return L.call(this, c, x, y, w, h, s, f, o); }; try { hArmySquadRow(c, 0, 0, 260, 44, 0); hArmySquadRow(c, 0, 0, 200, 44, 0); hArmySquadRow(c, 0, 0, 200, 60, 0); } finally { window.hBtn = L; } })(); 0"""); d = t.js("__dr")
    # (on a row too narrow for the name and the price, the name gives way and the number stays: 6-army.js hArmySquadRow)
    t.check("the drill's button names the drill and its number, never 'DRILL: DRILLED'", len(d) == 3 and re.match(r'^DRILL I[IV]*: [A-Z-]+$', d[0]) and re.match(r'^DRILL I[IV]*(: [A-Z-]+)?$', d[1]) and d[2] == 'DRILL' and not any(s.startswith('DRILL: ') for s in r[0] + d), [r, d])
    t.js("closeUI(); 0")
    r = t.js("""(() => { const f0 = hFieldOdds, s = HC.sites.find(q => q.kind === 'hold'); const at = n => { window.hFieldOdds = function (...a) { const O = f0.apply(this, a); O.n = n; return O; }; try { return hApproachOdds(s); } finally { window.hFieldOdds = f0; } }; return [at(0), at(1), at(5)]; })()""")
    t.check("at a stronghold's door alone you are said to come alone, not to 'bring 0'", r[0].startswith(' You come alone: ') and r[1].startswith(' You bring 1: ') and r[2].startswith(' You bring 5: '), r)

    # ---------------- REKINDLE's line ----------------
    r = t.js("""(() => { const S = HS, f = S.fire, w = JSON.stringify(S.stock), out = []; for (const n of [2, 3, 4, 5]) { S.fire = n; out.push(hEmberStep()); } S.fire = f; return out; })()""")
    t.check("REKINDLE's next step reads as one at every fire", all(isinstance(s, str) for s in r) and not any(re.search(r'\b(the THE|a THE|a the|undefined|NaN)\b', s) for s in r), r)
    print('   REKINDLE', json.dumps(r))

    # ---------------- a stronghold named 'the Narrows' (two names of the ten begin so: 7-raids.js HRH) ----------------
    r = t.js("""(() => { const rv = HS.rivals[0], keep = [rv.hold, rv.out, rv.scar], s = HC.sites[rv.site], o = { rows: [] }, ask = f => { TOWN.ask = null; f(); const L = TOWN.ask ? TOWN.ask.lines.slice() : []; TOWN.ask = null; return L; };
      rv.hold = 'the Narrows';
      try { o.line = hRivalLine(rv); rv.out = 1; o.yours = hRivalLine(rv); rv.out = keep[1]; o.tell = hSiteTell(s, 3); o.hall = hHallWord(rv);
        rv.scar = 4; o.heart = ask(() => hRiderHeart(rv, null)); o.yld = ask(() => hRiderYield(rv));
        UI.open = 'realm'; for (let i = 0; i < HR_TABS.length; i++) { HRUI.tab = i; o.rows.push(...(%s).filter(q => /^the narrows$/i.test(q))); } closeUI();
      } finally { rv.hold = keep[0]; rv.out = keep[1]; rv.scar = keep[2]; TOWN.ask = null; if (UI.open) closeUI(); } return o; })()""" % DRAWN)
    A = [r['line'], r['yours'], r['tell']] + r['heart'] + r['yld'] + ([r['hall']] if r['hall'].strip() else [])
    t.check("a stronghold named 'the Narrows' begins its own line with a capital: where it lies, that it is yours, what stands at its door", r['line'].startswith('The Narrows lies ') and r['yours'].startswith('The Narrows is yours') and r['tell'].startswith('The Narrows: the hall of '), [r['line'], r['yours'], r['tell']])
    t.check("and a sentence in the middle of a rider's words: '... lost the heart for it. The Narrows offers you a long peace'", any('. The Narrows offers you ' in s for s in r['heart']), r['heart'])
    t.check("but none in the middle of a sentence: '... lies abed, and the Narrows has no strength left'", any(', and the Narrows has no strength left' in s for s in r['yld']), r['yld'])
    t.check("no sentence of any of them begins 'the Narrows'", len(A) >= 7 and not any(re.search(r"(^|[.!?] )the Narrows\b", s.strip()) for s in A), [s for s in A if re.search(r"(^|[.!?] )the Narrows\b", s.strip())])
    t.check("in the realm's list of your neighbours it stands alone, as The Narrows", 'The Narrows' in r['rows'] and 'the Narrows' not in r['rows'], r['rows'])

    # ---------------- the last hearth's days ----------------
    r = t.js("""(() => { const S = HS, keep = [S.day, S.endg.moons], o = []; try { for (const [d, m] of [[1, 0], [1.6, 1], [2, 1], [14, 3]]) { S.day = d; S.endg.moons = m; TOWN.ask = null; hLastAsk(); o.push(TOWN.ask.lines[1]); } } finally { S.day = keep[0]; S.endg.moons = keep[1]; TOWN.ask = null; } return o; })()""")
    t.check("a hearth that held one day held '1 day'; two, '2 days'", r == ['It held 1 day and weathered 0 blood moons.', 'It held 1 day and weathered 1 blood moon.', 'It held 2 days and weathered 1 blood moon.', 'It held 14 days and weathered 3 blood moons.'], r)
    end(t)

if 'cards' in PARTS:
    # ---------------- the war table's card, for a place of every kind ----------------
    PICK = """(k => { const s = k === 'way' ? null : HC.sites.find(q => q.kind === k && hSiteHeld(q).length && !(HS.land[q.id] || {}).own) || HC.sites.find(q => q.kind === k); const R = s ? HC.regs[s.reg] : HC.regs.find(q => !q.home); HS.seen[R.id] = 1; HWT.sel = { site: s ? s.id : -1, reg: R.id }; HWT.sq = 1; return hTableWords(s, R, true).map(l => l[0]); })"""
    for size, phone in (((1280, 720), False), ((390, 844), True), ((844, 390), True)):
        P = '%dx%d: ' % size
        t = Town(size=size, phone=phone, plans=False, quests=False)
        t.js(GROWN); t.wake(); t.js(LATE); t.js(QUIET); t.step(30); t.js("UI.open = 'wartable'; HWT.tab = 'table'; 0")
        t.js("HWT.sel = null; 0"); txt = ' '.join(t.js(DRAWN))
        t.check(P + 'with nothing chosen, the card says how to choose, in the words of ' + ('a finger' if phone else 'a mouse'), ('Touch a place on the board' if phone else 'Point at a place on the board') in txt, txt[-400:])
        cut, gone, seen = [], [], 0
        for k in ('hold', 'camp', 'den', 'barrow', 'ruin', 'mine', 'grove', 'way'):
            W = t.js(PICK + "('%s')" % k); got = t.js(DRAWN); txt = ' '.join(got); seen += len(W)
            for w in W:
                if w in txt: continue
                (cut if ' '.join(w.split()[:3]) in txt else gone).append([k, w])
            if k in ('hold', 'camp'): t.shot('hearth_saidright_%s_%dx%d.png' % (k, size[0], size[1]))
        rel = t.js("HS.rivals.map(r => { const q = hRivalRest(r); return [q[0], q[2] || q[0], q[3] || q[0]]; })"); txt = ' '.join(t.js(DRAWN))   # (whole in one of its three lengths: a thin column has the shortest)
        t.check(P + 'each other warden\'s line, when they could come and how many, is said whole', len(rel) == 3 and all(any(s in txt for s in q) for q in rel), [rel, [s for s in txt.split('  ') if 'about' in s][:3]])
        t.check(P + "the war table's card tells each thing of a place whole, or not at all (eight kinds of place)", seen >= 14 and not cut, [len(cut)] + cut[:4])
        if size[1] > size[0]: t.check(P + 'and where there is room under the board, every one of them', not gone, gone[:4])
        else: t.check(P + 'who holds it is always one of them', not [q for q in gone if q[1].startswith('Held by')], gone[:6])
        # (what a choice does is on its button's tip: the name can be read on the button already)
        if not phone:
            t.js(PICK + "('hold')"); t.js("render(1); render(1)"); tips = {}
            for q in t.tags():
                if q[0] in ('btn:RAID', 'btn:BURN', 'btn:TAKE'):
                    t.pg.mouse.move(q[1], q[2]); t.js("render(1); render(1)"); tips[q[0][4:]] = t.js("(TOWN.tip || []).filter(l => l && l[3]).map(l => l[0]).join(' ')")
            t.check(P + 'pointed at, RAID, BURN and TAKE each say what they do, and TAKE what this place would give', len(tips) == 3 and 'carry off' in tips['RAID'] and 'Fire in their stores' in tips['BURN'] and tips['TAKE'].startswith('Taking it: '), tips)
        end(t)

if 'young' in PARTS:
    t = Town(plans=True, quests=False); t.js(QUIET); t.js("HS.fire = 1; HS.fuel = 1; HS.stock.wood = 20; HS.stock.stone = 6; hDirty(); 0"); t.step(60)
    page = lambda a, b='': (t.js("(() => { if (UI.open) closeUI(); hLedger('%s', '%s' || undefined); if (UI.open !== 'town') hLedger('%s', '%s' || undefined); mouse.x = mouse.y = mouse.ux = mouse.uy = -99; render(1); })()" % (a, b, a, b)), ' '.join(t.js(DRAWN)))[1]

    # ---------------- what opens a page with nothing in it yet ----------------
    d = page('army', 'squads')
    t.check('ARMY with no yard says what soldiers want first, and nothing of drills and arms yet', 'Soldiers are trained at a DRILL YARD, built once the hearth is a CAMPFIRE.' in d and 'DRILL I' not in d and 'STUDY' not in d and 'NEED' not in d.upper().split('CAMPFIRE.')[-1], d[-260:])
    d = page('town', 'people')
    t.check('PEOPLE with nobody there says what brings the first of them', 'Nobody yet. Light the fire, raise a roof, keep a little food by: someone on the road will see it.' in d, d[-260:])
    t.shot('hearth_saidright_people.png')
    d = page('build'); r = t.js("hCraftShown(null, false).map(k => hCraftRowWords(k))")
    t.check('each plan that can be learned now says how (%d of them)' % len(r), len(r) >= 2 and all(s in d for s in r), [r, d[-400:]])
    # (the buttons beside a plan's name: its words start under them where they run as far)
    r = t.js("(() => { const T = [], B = [], c0 = drawText, b0 = hBtn; window.drawText = function (c, s, x, y, ...a) { T.push([String(s), x, y, textW(String(s))]); return c0.call(this, c, s, x, y, ...a); }; window.hBtn = function (c, x, y, w, h, s, ...a) { if (s === 'STUDY') B.push([x, y, w, h]); return b0.call(this, c, x, y, w, h, s, ...a); }; try { render(1); } finally { window.drawText = c0; window.hBtn = b0; } return [B.length, T.filter(t => t[0] !== 'STUDY' && B.some(b => t[1] < b[0] + b[2] && t[1] + t[3] > b[0] && t[2] < b[1] + b[3] && t[2] + 7 > b[1]))]; })()")
    t.check("and none of it lies under its STUDY button", r[0] >= 2 and not r[1], r)
    d = page('upgrades', 'town')
    t.check('UPGRADES before the campfire: what the elders can teach, and from when', 'Raise the fire to a CAMPFIRE: then they can learn LAMPLIGHTERS and PACK FRAMES.' in d, d[-300:])
    t.js("HS.fire = 2; 0"); d = page('upgrades', 'town')
    t.check('... and from the campfire on, that they can', 'They can learn LAMPLIGHTERS and PACK FRAMES.' in d, d[-300:]); t.js("HS.fire = 1; 0")
    d = page('quests', 'now'); r = t.js("[hGoal() && hGoal().s, hGoal() && hGoalHint(hGoal())]")
    t.check('the task at hand is told in sentences', bool(r[0]) and all(not s or (s[0].upper() + s[1:])[:24] in d for s in r) and not re.search(r'[.!?] [a-z]', r[0][0].upper() + ''), [r, d[:300]])
    r = t.js("['no roof yet. build one', 'open BUILD (B) and put one down', 'WOOD: 4. then stone! then food? yes'].map(hSentence)")
    t.check("(a sentence's first letter is a large one, after each full stop too)", r == ['No roof yet. Build one', 'Open BUILD (B) and put one down', 'WOOD: 4. Then stone! Then food? Yes'], r)

    # ---------------- BUILD: one group lit ----------------
    LIT = "(() => { const L = [], b0 = hBtn; window.hBtn = function (c, x, y, w, h, s, f, o) { if (o && /^btn:group /.test(o.tag || '')) L.push([s, !!o.on]); return b0.call(this, c, x, y, w, h, s, f, o); }; try { render(1); } finally { window.hBtn = b0; } return L; })()"
    page('build'); r = [t.js(LIT)]; names = [q[0] for q in r[0]]
    for n in names: t.js("HITS.find(h => h.tag === 'btn:group %s').fn(); 0" % n); r.append(t.js(LIT))
    t.check('BUILD: one group of the list is lit, the one pressed', len(names) >= 3 and [[q[0] for q in L if q[1]] for L in r] == [[names[0]]] + [[n] for n in names], r)

    # ---------------- the store, and the light ----------------
    r = t.js("(() => { const w = HS.stock.wood, at = L => (L.find(a => a.id === 'full') || {}).t || ''; HS.stock.wood = hCap(); const a = at(hAdviceAll()); HS.lots['1n'] = { k: 'store', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; HS.stock.wood = hCap(); const b = at(hAdviceAll()); delete HS.lots['1n']; HS.stock.wood = w; return [a, b]; })()")
    t.check('a full store with no storehouse is told to build one; with one, to raise it or build another', r == ['The store is full of wood: build a store, and more of it can be kept.', 'The store is full of wood: raise a store, or build another.'], r)
    # (what the forge can make, in the word of advice: a sword, an edge and a fire pot are one thing each and take 'a' or 'an', a club and a shield carry theirs, and leather, mail, plate and tools take none)
    r = t.js("""(() => { const l0 = hArmsList, L0 = HS.lots['3s'], out = []; HS.lots['3s'] = { k: 'forge', lv: 1, up: 0, b: 0, seed: 5, acc: 0 };
      for (const n of ['A CLUB', 'COPPER SWORD', 'IRON SWORD', 'STEEL SWORD', 'IRON EDGE', 'A SHIELD', 'FIRE POT', 'LEATHER', 'MAIL', 'PLATE', 'IRON TOOLS']) { window.hArmsList = () => [{ n, ic: null }]; out.push((hAdviceAll().find(a => a.id === 'arms') || {}).t || ''); }
      window.hArmsList = l0; if (L0) HS.lots['3s'] = L0; else delete HS.lots['3s']; hDirty(); return out.map(s => s.replace('The forge can make you ', '')); })()""")
    t.check('the word that the forge can make a thing names it as one would say it', r == ['a club.', 'a copper sword.', 'an iron sword.', 'a steel sword.', 'an iron edge.', 'a shield.', 'a fire pot.', 'leather.', 'mail.', 'plate.', 'iron tools.'], r)
    r = t.js(SAID + "(() => { HWD.grown = [['log', 12, 'wood'], ['wreck', 4, 'iron'], ['log', 12, 'wood'], ['berry', 6, 'food']]; hNodeGrownSay(); HWD.grown = [['stone', 9, 'stone']]; hNodeGrownSay(); })")
    t.check('what the light has reached is counted, like things together', r == ['Your light reaches two fallen logs, a wrecked cart and a berry bush: cleared for the store. +24 wood, +4 iron, +6 food.', 'Your light reaches a stone: cleared for the store. +9 stone.'], r)

    # ---------------- a quiet line leaves no gap ----------------
    r = t.js("(() => { const c = document.createElement('canvas').getContext('2d'), s = 'a quiet line of words about the thing over it', was = TEXT_HUSH; TEXT_HUSH = HCALM_HUSH; const a = hQuiet(c, s, 0, 0, 400, HUI.dim, 12), b = hQuiet(c, s, 0, 0, 400, HUI.paper, 12); TEXT_HUSH = was; return [a, b]; })()")
    t.check('a line the plain style leaves unsaid takes no room on its page', r == [0, 12], r)

    # ---------------- a yard as far on as it goes, full; and a building with one level ----------------
    t.grow(); t.step(200); t.js(QUIET)
    r = t.js("(() => { const L = Object.values(HS.lots).find(q => q.k === 'barracks'), was = L.lv; const a = hArmyFull(); L.lv = HB.barracks.lv.length; const b = hArmyFull(), n = hArmyCap(); L.lv = was; return [a, b, n]; })()")
    t.check("no room for another soldier: raising the yard makes some, and at its last level the places are simply taken", r[0].startswith('no room: the ') and r[0].endswith(', raised, holds more') and r[1] == 'no room: all %d places are taken' % r[2], r)
    ones = t.js("Object.keys(HB).filter(k => HB[k].lv.length === 1 && HB[k].row).slice(0, 40)"); out = []
    for k in ones:
        d = t.js("(k => { const key = (HB[k].row === 's' ? '5s' : HB[k].row === 'p' ? '6p' : '6n'), was = HS.lots[key], ru = HS.ruins[key]; HS.lots[key] = { k, lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[key]; if (UI.open) closeUI(); TOWN.sel = key; const f = %s, d = f.join(' '); TOWN.sel = null; if (was) HS.lots[key] = was; else delete HS.lots[key]; if (ru) HS.ruins[key] = ru; return d; })('%s')" % (DRAWN, k))
        if 'LEVEL 1 OF 1' in d or 'as good as it gets' in d: out.append([k, d[:200]])
    t.check('a building with a single level is not called "level 1 of 1", nor as good as it gets (%d kinds)' % len(ones), len(ones) >= 3 and not out, [ones, out[:3]])
    end(t)

for e in errs[:10]: print(e[:400])
print('errors on the page: %d   checks that failed: %d' % (len(errs), bad))
sys.exit(1 if bad or errs else 0)
