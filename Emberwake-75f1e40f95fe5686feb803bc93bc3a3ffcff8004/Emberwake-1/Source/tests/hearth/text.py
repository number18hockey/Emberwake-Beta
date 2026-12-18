# Teaching text is never cut (brief 6.3), at 1280x720 and on a phone. Checked on each:
# - every goal the chain can ask, made by the chain's own steps (in a cold town, once the spark is struck, with the
#   palisade seen from afar, at dusk and at night, after a sack, in a grown town with raids behind it, with its soldiers
#   lost, further on; each step of the town, and every deed), is put on the task card under the top bar and then on
#   QUESTS > NOW, one after another: its name, its hint, each counter, its note and what waits behind it (and on NOW what
#   it is for) are drawn whole, and nothing of them is cut with '..';
# - the lines the playtests saw cut, said as the game says them: the spark struck and the fire's first words, a spell and
#   a rune learned and the grimoire's key, what a den, a barrow, a ruin or a camp is as you come near it, a fall and the
#   way home, nowhere yet to take the road, a salve boiled at the hearth from its card, the palisade counted, what was
#   brought home, a raid on the road: each reads whole in the news down the left (a banner's words whole, the fire's words
#   whole once spoken), and a hint and a toast come whole;
# - J > KEYS, the forge's BREWS and RUNES, the town's FINDS and LEGACY, QUESTS > TIERS, the army's SQUADS and the pause
#   menu's CRAFTING help, each opened by its keys and buttons, are drawn whole (what a brew does, on its row, or where its
#   row has no room for it, in the row's tip under the pointer or a finger);
# - and on every screen seen, nothing is cut at all but a label on a narrow button, and the pointer on it shows it whole.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

# (what is drawn and what is cut, as the screen is drawn: fitText is where words are cut to a width with '..')
HOOK = r"""(() => { if (window._ink) return 1; window._ink = []; window._cut = []; window._all = []; window._at = [];
  const f0 = fitText, skip = /^(Error|window|fitText|touchFitLabel|hTextIn|hTextWhole|forEach|map|filter|reduce|some|find|anonymous)$/;
  window.fitText = function (s, w) { const r = f0.apply(this, arguments);
    if (r !== String(s)) { const by = (new Error().stack || '').split('\n').map(l => ((l.trim().match(/^at (?:new )?([\w$.]+)/) || [])[1] || '').split('.').pop()).filter(n => n && !skip.test(n))[0] || '?'; _cut.push([String(s), r, by]); }
    return r; };
  for (const f of ['textS', 'textO', 'drawText']) { const k = window[f]; window[f] = function (c, s, x, y) { if (s !== undefined && s !== null) { const v = String(s); _ink.push(v); _at.push([v, x, y]); } return k.apply(this, arguments); }; }
  window.SQ = s => String(s || '').replace(/\s+/g, '');
  window.PAGE = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; };
  // (the screen drawn afresh: what is written on it, run together, so a line wrapped over two still reads as one)
  window.LOOK = () => { _ink.length = 0; _cut.length = 0; _at.length = 0; render(1); render(1); _all.push(..._cut); return 1; };
  window.MISS = L => { const ink = SQ(_ink.join('')); return L.filter(s => s && !ink.includes(SQ(s))); };
  window.CUTOF = L => [...new Set(_cut.filter(q => L.some(s => s && (SQ(q[0]).includes(SQ(s)) || (q[0].length >= 12 && SQ(s).includes(SQ(q[0])))))).map(q => q[1]))];
  // (each cut on the screen just drawn: the whole, the cut, who cut it, and where it stands)
  window.CUTAT = () => { const seen = new Set(), out = []; for (const q of _cut) { if (seen.has(q[0])) continue; seen.add(q[0]); const a = _at.find(p => p[0] === q[1]); out.push([q[0], q[1], q[2], a ? a[1] : null, a ? a[2] : null]); } return out; };
  window.TIPHAS = s => !!TOWN.tip && SQ(TOWN.tip.map(l => l && l[0]).join('')).includes(SQ(s));
  // (the goals: each made by the chain's own step, as the town stands, filled as the card fills it)
  window.GL = []; window.GK = new Set();
  window.GADD = (g, id) => { if (!g) return 0; hGoalShow(g, id); const k = [g.t, g.s, hGoalHint(g), g.note].join('|'); if (GK.has(k)) return 0; GK.add(k); GL.push(g); return 1; };
  window.GALL = () => { for (const q of HGOAL) { let g = null; try { g = q[1](); } catch (e) { g = null; } if (g) GADD(g, q[0] + (g.sub ? ':' + g.sub : g.fire ? ':' + g.fire : g.build ? ':' + g.build : '')); } return GL.length; };
  // (every deed, as the deed step asks it when the ones before it are done; every step of the town, with each of its needs the one still wanting)
  window.DEEDS = () => { const keep = HS.deeds, step = HGOAL.find(q => q[0] === 'deed')[1]; let n = 0; try { for (const D of HDEED) { HS.deeds = {}; for (const E of HDEED) { if (E === D) break; HS.deeds[E.id] = 1; } n += GADD(step(), 'deed:' + D.id); } } finally { HS.deeds = keep; } return n; };
  window.TIERS = () => { const keep = window.hTierOk, tier = HS.tier; let n = 0; HS.tier = 0; try { for (let t = 1; t < HTIER.length; t++) for (const q of HTIER[t].need) { window.hTierOk = x => x !== q; n += GADD(hGoalTier(), 'tier:' + t + q[0]); } } finally { window.hTierOk = keep; HS.tier = tier; } return n; };
  // (each goal in turn where the task at hand is shown: what of it is not drawn whole, and what of it was cut)
  window.SHOW = now => { const keep = window.hGoal, bad = []; try { for (const g of GL) { window.hGoal = () => g; LOOK();
      const L = [g.t, hGoalHint(g), ...(g.bars || []).map(hGoalSay), g.note, g.wait ? 'waiting: ' + g.wait.toLowerCase() : '', now ? g.s : ''].filter(Boolean), m = MISS(L), c = CUTOF(L);
      if (m.length || c.length) bad.push([g.id, m, c]); } } finally { window.hGoal = keep; } render(1); return [GL.length, bad]; };
  return 1; })()"""
QUIET = """(() => { HBESTS.t = 1e12; HS.nextRaid = 1e12; HS.come = 1e12; HSITE.ambT = 1e15; HU.cmd.maxhp = HU.cmd.hp = 99999; G.played = 4000; G.clock = .3;
  window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; return 1; })()"""
CLEAR = "(() => { TOWN.feed.length = 0; G.banner = null; G.bannerQ.length = 0; G.says.length = 0; G.sayCur = null; HUI.toasts.length = 0; TOWN.report = null; TOWN.repq = []; return 1; })()"
HOME = "(() => { const u = HU.cmd; u.x = u.px = hMid() + 10; u.y = u.py = HPLAN.fire + 8; u.st = 'idle'; TOWN.snap = 1; hNearScan(); return 1; })()"
KEY = dict(build='KeyB', town='KeyT', army='KeyK', forge='KeyF', upgrades='KeyU', quests='KeyJ')


def run(t, phone, labels):
    sz = 'on a phone' if phone else 'at 1280x720'
    t.js(HOOK); t.js(QUIET)

    def press(tag):
        """a press on the button of that name: a finger on a phone, the pointer and a click at a desk"""
        t.look(); at = [q for q in t.tags() if q[0] == tag]
        if not at: return False
        if phone: t.finger(at[-1][1], at[-1][2], tag)   # (7.2: with close-set things in a finger's reach, the game asks WHICH?)
        else: t.pg.mouse.move(at[-1][1], at[-1][2]); t.pg.mouse.click(at[-1][1], at[-1][2])
        t.look(); return True

    def use():
        """E (USE on a phone): what is in front of you"""
        if phone:
            b = t.pg.locator('#mobileUse').bounding_box()
            if b: t.pg.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        else: t.key('KeyE')
        t.step(3)

    def ledger(tab, sec=None):
        """the ledger open at that tab (and that page of it), as a player opens it"""
        if t.js("UI.open") != 'town':
            if phone: press('btn:LEDGER')
            else: t.key(KEY[tab]); t.step(2)
        if t.js("HLED.tab") != tab: press('btn:tab ' + tab)
        if sec and t.js("HLED.sec[HLED.tab]") != sec: press('btn:sec ' + sec)
        if not phone: t.pg.mouse.move(3, 3)
        t.look(); return t.js("[UI.open, HLED.tab, HLED.sec[HLED.tab] || '']")

    def shut():
        if t.js("UI.open"):
            if phone: press('btn:close ledger')
            else: t.key('Escape')
        t.step(2)

    def tips_of_cuts(where):
        """every cut on the screen just drawn: a label whose tip, under the pointer, shows it whole (at a desk, where there
        is a pointer); on a phone, one of the labels already seen so at the desk"""
        cuts, bad = t.js("CUTAT()"), []
        for full, cut, by, x, y in cuts:
            if full in labels: continue
            if phone or x is None: bad.append([full, cut, by]); continue
            p = t.pg.evaluate("([x, y]) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return [r.left + x * VS.ui * k, r.top + y * VS.ui * k]; }", [x + 3, y + 3])
            t.pg.mouse.move(p[0], p[1]); t.js("render(1); render(1)")
            if t.pg.evaluate("s => TIPHAS(s)", full): labels.add(full)
            else: bad.append([full, cut, by])
        if not phone: t.pg.mouse.move(3, 3)
        t.check(sz + ', ' + where + ': nothing cut but a label whose tip shows it whole', not bad, bad)

    def news(what, js, more=(), wait='', most=600):
        """a thing happens as the game has it happen, and is told once (6.1): by its line in the news down the left, which
        reads whole as it comes; or by its banner, whole, with its line kept in the chronicle. Nothing of it is cut"""
        t.js(CLEAR); log0 = t.js("TOWN.log.map(e => e.text)")
        err = t.js("(() => { try { %s; } catch (e) { return String(e); } return ''; })()" % js)
        if wait: t.until(wait, most=most, by=1)
        said, B = t.js("TOWN.feed.map(f => f.text)"), t.js("G.banner && [G.banner.text, G.banner.sub || '']")
        kept = [s for s in t.js("TOWN.log.map(e => e.text)") if s not in log0]
        t.step(1); t.js("LOOK()")
        pick = lambda S: [s for s in S if any(m in s for m in more)] if more else S
        L, K = pick(said), pick(kept)
        if L or not B:
            m, c = t.js("MISS(%s)" % json.dumps(L)), t.js("CUTOF(%s)" % json.dumps(L))
            t.check(sz + ', ' + what + ': ' + ' / '.join(s[:60] for s in L) + ' ... reads whole in the news, nothing cut', not err and bool(L) and not m and not c, [err, L, m, c])
        else:
            t.check(sz + ', ' + what + ': told once, by its banner (' + B[0] + '), and its line is kept in the chronicle: ' + ' / '.join(s[:60] for s in K), not err and bool(K), [err, B, K, said])
        if B:
            t.step(40); t.js("LOOK()"); mb = t.js("MISS(%s)" % json.dumps(B))
            t.check(sz + ', ' + what + ': the banner is whole', not mb and not t.js("CUTOF(%s)" % json.dumps(B)), mb)
            t.js("G.banner = null; G.bannerQ.length = 0")
        return said

    def spoken(text):
        """the fire's words: when their turn comes and they have been spoken to the end, all of them are on the screen"""
        ok = t.until("G.sayCur && G.sayCur.text === %s && G.sayCur.t >= G.sayCur.text.length * 1.4 + 4" % json.dumps(text), most=3000, by=5)
        t.js("LOOK()"); m = t.js("MISS(%s)" % json.dumps([text]))
        t.check(sz + ", the fire's words, spoken to the end, are whole: " + text[:70], ok and not m and not t.js("CUTOF(%s)" % json.dumps([text])), [ok, m])

    # ---------------- a cold town; the spark struck by the stones, and the fire's first words ----------------
    t.js("GALL()")
    t.js(HOME); t.js("HS.pack.wood = 6; G.says.length = 0; G.sayCur = null"); use()
    t.check(sz + ': E (USE) at the cold stones with six wood strikes the spark', t.js("HS.fire") == 1, t.js("[HS.fire, HS.pack.wood, HS.stock.wood]"))
    for s in t.js("(G.sayCur ? [G.sayCur.text] : []).concat(G.says.filter(s => !s.ok || s.ok()).map(s => s.text))"): spoken(s)

    # ---------------- the goals of a young town ----------------
    t.js("GALL()")
    t.js("(() => { const u = HU.cmd, x = u.x; HS.sanct.scout = 1; HS.told.scoutHome = 0; u.x = u.px = hMid() + 1500; GALL(); u.x = u.px = x; HS.sanct.scout = 0; return 1; })()")
    t.js("""(() => { const u = HU.cmd, x = u.x, c0 = G.clock, d0 = HS.day; HS.told.night1 = 0; HS.day = 1; G.clock = Math.floor(G.clock) + .52; u.x = u.px = hMid() + 1500; GALL();
      u.x = u.px = x; HS.told.night1 = 1; HFH.n1 = [{ x: hMid() + 200, y: 184 }, { x: hMid() - 200, y: 184 }, { x: hMid() + 260, y: 200 }]; GALL();
      HS.told.night1 = 2; HFH.n1 = null; G.clock = c0; HS.day = d0; return 1; })()""")
    t.js("(() => { HS.rebuild = { day: hTownDay(), want: { wood: 30, food: 20, stone: 12 } }; HS.doused = 900; GALL(); HS.doused = 0; HS.rest = 900; GALL(); HS.rebuild = null; HS.rest = 0; return 1; })()")

    # ---------------- the lines the playtests saw cut, said as the game says them ----------------
    t.js(HOME)
    gk = t.js("hGrimKey()")
    news('the first spell, told once the fire is lit (and the grimoire with it)', "HS.witch.boltAt = G.time - BALANCE_CONFIG.msg.spellWait - 2", wait="TOWN.feed.some(f => f.text.startsWith('A spell learned'))", more=['A spell learned'])
    news('a spell learned', "hLearn(Object.keys(HSPELL).find(k => !HS.witch.known.includes(k) && HSPELL[k].p === HSPELL.bolt.p) || Object.keys(HSPELL).find(k => !HS.witch.known.includes(k)))", more=['A spell learned'])
    news('a rune learned', "hRuneLearn('isa')")
    for k in ['den', 'barrow', 'ruin', 'camp']:
        if t.js("!!HC.sites.find(q => q.kind === '%s')" % k):
            news('coming near a ' + k, "const s = HC.sites.find(q => q.kind === '%s'); hSay(hSiteTell(s, 3) + hApproachOdds(s), '#b9bdd0')" % k)
    news('the palisade counted from close by', "hSanctScouted(hSanctCamp(), 'near')", more=['Stakes'])
    news('nowhere yet to take the road', "hTravelOpen({ k: 'home', x: hMid() + 16, y: HPLAN.fire + 30 })", more=['nowhere'])
    t.js("HS.pack.wood = 26.82305555555658; HS.stock.wood = 3")
    news('a fall, and the way home', "hCmdWake({ home: 1 })", more=['You were', 'What you had'])
    t.step(100); t.js(HOME); t.js("HS.drop = null; HS.pack.wood = 4.0589814814814046; HS.stock.wood = 10; HWD.bankT = -1e9; TOWN.feed.length = 0")
    t.step(30)
    got = t.js("TOWN.feed.map(f => f.text).filter(s => s.startsWith('You brought home'))")
    t.js("LOOK()")
    t.check(sz + ': what was brought home reads whole: ' + json.dumps(got), len(got) == 1 and not t.js("MISS(%s)" % json.dumps(got)), [got, t.js("MISS(%s)" % json.dumps(got))])
    # (a salve, boiled at the hearth: E at it for its card, and SALVE on the card)
    t.js(CLEAR); t.js("Object.assign(HS.stock, { wood: 20, food: 30 }); HS.gear.salve = 0"); t.js(HOME); use()
    card = t.js("TOWN.sel")
    hit = press('btn:SALVE'); said = t.js("TOWN.feed.map(f => f.text).filter(s => s.startsWith('A salve'))")
    t.js("LOOK()")
    t.check(sz + ': E at the hearth opens its card, SALVE on it boils one, and what it says reads whole: ' + json.dumps(said), card == '0p' and hit and len(said) == 1 and not t.js("MISS(%s)" % json.dumps(said)), [card, hit, said, t.js("MISS(%s)" % json.dumps(said))])
    if not phone: t.key('Escape')
    t.js("TOWN.sel = null"); t.step(2)
    # (a hint, at a desk: where the HUD keeps them, at the bottom left)
    if not phone:
        t.js(CLEAR); t.js("HU.cmd.hp = HU.cmd.maxhp * .3; HS.gear.salve = 0; HFH.hint = null; HFH.hintT = -1e9")
        ok = t.until("HFH.hint && HFH.hint.key === 'salve'", most=300, by=5)
        hint = t.js("HFH.hint && HFH.hint.text"); t.step(15); t.js("LOOK()")
        t.check(sz + ': a hint (no salves, hurt) is whole: ' + str(hint), ok and not t.js("MISS(%s)" % json.dumps([hint])) and not t.js("CUTOF(%s)" % json.dumps([hint])), [ok, hint])
        t.js("HU.cmd.hp = HU.cmd.maxhp; HFH.hint = null")
    # (a raid on the road: what the watch calls, the banner, and the fire's word of it)
    # (the horn goes when they are raid.warn seconds off: on a map whose rival sits far out that is a minute or more of road)
    t.js(CLEAR); t.js("(() => { HS.told.raid = 0; HS.raid = null; for (const r of HS.rivals) { r.cd = 0; r.truce = 0; r.cowed = 0; r.owe = null; } return 1; })()")
    said = news('a raid on the road, its horn', "const R = hRaidStart('assault', 0, 3); window._R = R", wait="TOWN.feed.some(f => /horn|watch calls/i.test(f.text))", most=12000, more=['horn', 'watch calls'])
    raid = t.js("G.says.map(s => s.text).concat(G.sayCur ? [G.sayCur.text] : []).filter(s => s.startsWith('They have seen your light'))")
    t.check(sz + ': the raid has the fire say how to meet it', len(raid) == 1, raid)
    for s in raid: spoken(s)
    t.js("(() => { const R = _R; if (R) { for (const u of R.units) { u.hp = 0; u.dead = true; } hRaidEnd(R); } HS.raid = null; return 1; })()"); t.js(CLEAR); t.step(5); t.js(CLEAR)
    tips_of_cuts('the town and its news')

    # ---------------- a grown town, its goals, and the deeds and steps of the town ----------------
    t.grow(); t.js(QUIET); t.js("HS.raids = 1; GALL()")
    t.js("(() => { const A = HS.army.splice(0); HS.told.trained = 1; GALL(); HS.army.push(...A); return 1; })()")
    t.js("(() => { const f = HS.fire; HS.fire = 4; GALL(); HS.fire = 5; GALL(); HS.tech.steel = 1; GALL(); delete HS.tech.steel; HS.fire = f; return 1; })()")
    t.js("DEEDS(); TIERS()")
    # (an urgent goal names what it pushed aside: the longest name there is)
    t.js("(() => { const H = GL.find(g => g.t === 'HOLD THE LIGHT') || GL[0]; H.wait = GL.reduce((a, g) => g.t.length > a.length ? g.t : a, ''); return 1; })()")
    t.js(CLEAR); t.js(HOME); t.step(5)
    if not phone: t.pg.mouse.move(640, 300)
    n, bad = t.js("SHOW(0)")
    ids = t.js("GL.map(g => g.id)")
    t.check(sz + ': the goals made: %d, of every step of the chain, the town and the deeds' % n, n >= 60 and len(set(i.split(':')[0] for i in ids)) >= 30, ids)
    t.check(sz + ': each on the task card under the top bar: its name, hint, counters, note and what waits, whole, nothing cut', not bad, bad[:6])
    t.shot('hearth_text_card%s.png' % ('_phone' if phone else ''))
    # (QUESTS > NOW: J, or a touch on the task card)
    if phone: press('btn:quest')
    else: t.key('KeyJ'); t.step(2)
    if t.js("HLED.sec.quests") != 'now': press('btn:sec now')
    if not phone: t.pg.mouse.move(3, 3)
    on = t.js("[UI.open, HLED.tab, HLED.sec.quests]")
    n, bad = t.js("SHOW(1)")
    t.check(sz + ': QUESTS > NOW, opened from the card (or J): each goal there whole, what it is for too, nothing cut', on == ['town', 'quests', 'now'] and not bad, [on, bad[:6]])
    t.shot('hearth_text_now%s.png' % ('_phone' if phone else ''))

    # ---------------- the pages that teach ----------------
    on = ledger('quests', 'keys'); t.js("LOOK()")
    K = t.js("hLedKeyRows().flatMap(g => g[1].map(r => r[1]))")
    m = t.js("MISS(%s)" % json.dumps(K))
    t.check(sz + ': J > KEYS: what every key does is whole (%d of them), "strike: the third in a row is heavy" among them' % len(K), on[2] == 'keys' and len(K) >= 20 and not m and 'strike: the third in a row is heavy' in K, [on, m])
    tips_of_cuts('J > KEYS')
    on = ledger('quests', 'tiers'); tips_of_cuts('QUESTS > TIERS')
    t.js("HS.witch.known.push('hex', 'chant'); HS.witch.runes.push('kaun', 'ehwaz', 'uruz'); HS.witch.lore.push(...HLORE_K.slice(0, 3)); HS.witch.seen.wolf = [1, 2]; HS.witch.bag.fang = 2")
    on = ledger('forge', 'brews'); t.js("LOOK()")
    B = t.js("HBREW_K.map(k => [HBREW[k].n, HBREW[k].ink && HS.witch.known.includes(HBREW[k].ink) ? 'in the grimoire' : HBREW[k].d])")
    m = t.js("MISS(%s)" % json.dumps([b[1] for b in B]))
    # (what a brew does, whole on its row; or, where the row has no room for it, whole in the row's tip: the pointer on the
    # row, a finger held on it on a phone, where a tip shows only while a finger is down)
    finger = t.pg.context.new_cdp_session(t.pg) if phone else None
    left = []
    for name, d in B:
        if d not in m: continue
        a = t.js("(n => { const p = _at.find(q => q[0] === n); return p && PAGE(p[1] + 2, p[2] + 3); })(%s)" % json.dumps(name)); has = False
        if a:
            if phone: finger.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': a[0], 'y': a[1]}]})   # (a finger put down and kept there)
            else: t.pg.mouse.move(a[0], a[1])
            t.js("render(1); render(1)"); has = t.js("TIPHAS(%s)" % json.dumps(d))
            if phone: finger.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); t.js("render(1)")
            else: t.pg.mouse.move(3, 3)
        if not has: left.append(name)
    t.check(sz + ': F > BREWS: what each brew does is whole, on its row or in its tip (%d, %d of them on the page)' % (len(B), len(B) - len(m)), on[2] == 'brews' and len(B) >= 5 and not left, [on, m, left])
    t.js("LOOK()")
    t.shot('hearth_text_brews%s.png' % ('_phone' if phone else ''))
    tips_of_cuts('F > BREWS')
    on = ledger('forge', 'runes')
    R = t.js("HRUNE_K.map(k => HS.witch.runes.includes(k) ? HRUNE[k].d : 'found: ' + HRUNE_HOW[k])")
    m = t.js("MISS(%s)" % json.dumps(R))
    t.check(sz + ': F > RUNES: what each rune does, or where it is found, is whole (%d)' % len(R), on[2] == 'runes' and len(R) >= 6 and not m, [on, m])
    tips_of_cuts('F > RUNES')
    for sec in ['finds', 'legacy']:
        on = ledger('town', sec); tips_of_cuts('T > ' + sec.upper())
    on = ledger('army', 'squads'); tips_of_cuts('K > SQUADS')
    shut()
    # (the pause menu's SETTINGS, the help of the longest of them (EFFECTS) under the pointer, at a desk. 7.4: CRAFTING,
    # which this used to read, is the old game's own and is not shown in a town)
    if not phone:
        t.pg.wait_for_timeout(t.js("BALANCE_CONFIG.hold.esc") + 150)   # (an Escape right after something was shut opens no menu: hold.esc)
        t.key('Escape'); t.step(2); t.look()
        if not [q for q in t.tags() if q[0].startswith('btn:EFFECTS')]:
            s = [q for q in t.tags() if q[0] == 'btn:SETTINGS']
            if s: t.pg.mouse.click(s[-1][1], s[-1][2]); t.look()
        at = [q for q in t.tags() if q[0].startswith('btn:EFFECTS')]
        hint = t.js("settingRows(false).find(q => q.l.startsWith('EFFECTS')).hint")
        if at: t.pg.mouse.move(at[0][1], at[0][2])
        t.js("LOOK()"); m = t.js("MISS(%s)" % json.dumps([hint]))
        t.check(sz + ': the pause menu, the pointer on EFFECTS: its help is whole: ' + hint, bool(at) and not m, [bool(at), t.js("UI.open"), m])
        t.shot('hearth_text_effects.png')
        t.key('Escape'); t.step(2); t.pg.mouse.move(3, 3)
    # (a toast: the realm, once the fire is high enough to be seen from it)
    t.js(CLEAR); t.js("HS.realm.on = 0; HS.fire = Math.max(HS.fire, 2)")
    ok = t.until("HUI.toasts.some(q => q.title === 'THE REALM')", most=600, by=10)
    q = t.js("(() => { const q = HUI.toasts.find(q => q.title === 'THE REALM'); return q ? { title: q.title, sub: q.sub } : {}; })()")
    W = json.dumps([q.get('title', ''), q.get('sub', '')])
    shown = t.until("(LOOK(), MISS(%s).length === 0)" % W, most=1500, by=5)
    t.check(sz + ': a toast (the realm, from a fire seen afar) comes whole: ' + q.get('sub', '')[:80], ok and shown and not t.js("CUTOF(%s)" % W), [ok, shown, q])
    # ---------------- everything seen ----------------
    allc = t.js("[...new Set(_all.map(q => q[0] + '  <-  ' + q[2]))]")
    print(sz + ': cut, and shown whole by its tip:', allc)
    # (the pause menu's own heading, which teaches nothing, may give way to the year beside it)
    left = [c for c in allc if not any(c.startswith(l + '  <-') for l in labels) and not c.endswith('<-  drawPause')]
    t.check(sz + ': all that was cut anywhere was a label shown whole by its tip (or the pause menu\'s heading)', not left, left)


labels = set()
t = Town()
run(t, False, labels)
bad = t.bad + len(t.errs)
for e in t.errs[:10]: print(e[:400])
print('at 1280x720: errors on the page: %d   checks that failed: %d' % (len(t.errs), t.bad))
t.b.close(); t.pw.stop()
t = Town(size=(844, 390), phone=True)
run(t, True, labels)
t.bad += bad
t.done()
