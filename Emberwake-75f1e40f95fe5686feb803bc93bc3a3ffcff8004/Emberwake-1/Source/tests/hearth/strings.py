# Stale strings and keys (brief 6.5). Every key a line names is read from the key table (35-ledger.js: HKEY, and
# HLED_KEY for the ledger's tabs), so no line can name the wrong key again. Checked two ways. No string in the town's
# code names a key itself ("(B)", "press E", "hold Q", "R: turn it"), nor a side of the street (building is freeform),
# nor EMB, nor the bottled wisp. And with the keys moved (use to Y, BUILD to N, THE FORGE to I), everything follows:
# QUESTS > KEYS, a goal's hint, a find's line (the prompt's keycap, the dock and the first day's strip of keys are gone:
# kept plain, 63-calm.js), and the keys
# themselves. Then the rest of the list, as the player meets it: '1 relic' (not '1 relics'), TRAIN AN AXE, WRAITH
# ESSENCE, a squad's numeral kept in a folded report ('squad II'), a rival abed whose men come on without him, a hall's
# garrison never called "a few spears" (that is what its raids come with), and BLOOMERY in BUILD, never BLACKSMITH.
# And no sentence in the town's code begins with a stronghold's bare name: two of the ten begin 'the' ('the Narrows'),
# so a sentence that begins with one takes cap1(rv.hold).
import os, sys, json, re, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town, WALK

GAME = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'game')

# ---------------- the town's code: its strings, comments and regular expressions left out ----------------
def literals(src):
    out, i, n, line, prev = [], 0, len(src), 1, ''
    while i < n:
        ch = src[i]
        if ch == '\n':
            line += 1; i += 1; continue
        if src.startswith('//', i):
            j = src.find('\n', i); i = n if j < 0 else j; continue
        if src.startswith('/*', i):
            j = src.find('*/', i + 2); line += src[i:j].count('\n'); i = j + 2; continue
        if ch in '\'"`':
            q, j, buf = ch, i + 1, []
            while j < n and src[j] != q:
                if src[j] == '\\':
                    buf.append(src[j:j + 2]); j += 2; continue
                if q == '`' and src.startswith('${', j):
                    d = 1; j += 2
                    while j < n and d:
                        d += {'{': 1, '}': -1}.get(src[j], 0); j += 1
                    buf.append('\x00'); continue
                buf.append(src[j]); j += 1
            out.append((line, ''.join(buf))); line += src[i:j].count('\n'); i = j + 1; prev = 'x'; continue
        if ch == '/' and (prev in '(,=:[!&|?{};+-*%<>~^' or prev == ''):   # (a regular expression, not a division)
            j, cls = i + 1, False
            while j < n and src[j] != '\n':
                if src[j] == '\\':
                    j += 2; continue
                if src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                elif src[j] == '/' and not cls: break
                j += 1
            i = j + 1; prev = 'x'; continue
        if ch.isalpha() or ch in '_$':
            w = re.match(r'[A-Za-z_$][\w$]*', src[i:]).group(0); prev = '' if w in ('return', 'typeof', 'case', 'in', 'of', 'else', 'do') else 'x'; i += len(w); continue
        if not ch.isspace():
            prev = 'x' if ch.isdigit() or ch in '.)]' else ch
        i += 1
    return out

K = r'(?:B|T|K|F|U|J|M|R|Q|E|H|G|L|I|N|Y|TAB|Tab)'
BAD = [(re.compile(r'\(' + K + r'\)'), 'a key in brackets'), (re.compile(r'\b(?:[Pp]ress|[Hh]old|[Tt]ap|[Uu]se) ' + K + r'\b(?! ?\w)'), 'a key named in a hint'),
       (re.compile(r'(?:^|[.:;!?]\s+)' + K + r': '), 'a key as a heading'), (re.compile(r'side of the street'), 'a side of the street'),
       (re.compile(r'\bEMB\b'), 'EMB'), (re.compile(r'bottled wisp', re.I), 'the bottled wisp')]
# (the first tent's narration, 1-hearth.js: its line is the owner's, changed on main beside this work. hKeyAfter('build')
# goes in there at the merge, and then this matches nothing)
OWNER = "'Open BUILD' + (mobileDevice ? '' : ' (B)')"
hits, owner = [], 0
for p in sorted(glob.glob(os.path.join(GAME, '16-hearth', '*.js'))):
    src = open(p, encoding='utf-8').read()
    if os.path.basename(p) == '1-hearth.js' and OWNER in src:
        owner = 1; src = src.replace(OWNER, "'Open BUILD'")
    for ln, s in literals(src):
        for rx, why in BAD:
            if rx.search(s): hits.append('%s:%d %s: %s' % (os.path.basename(p), ln, why, s[:80]))
n_lit = sum(len(literals(open(p, encoding='utf-8').read())) for p in glob.glob(os.path.join(GAME, '16-hearth', '*.js')))

# (a stronghold's name where a sentence begins: first in what is said or returned, or after a full stop. A list that is
# joined and given its capital afterwards, .push(, is not one)
HOLD = r"((?:[A-Za-z_$][\w$]*\.)+hold) \+ ['\"`][ :]"
BEGIN = re.compile(r"(?:(?<!\.push)\(|\? |: |= |=> |return |\[|, )(?:' ' \+ )?" + HOLD + r"|[.!?] ['\"`] \+ " + HOLD)
bare, capped = [], 0
for p in sorted(glob.glob(os.path.join(GAME, '16-hearth', '*.js'))):
    for ln, line in enumerate(open(p, encoding='utf-8').read().split('\n'), 1):
        if line.lstrip().startswith('//'): continue
        capped += len(re.findall(r"cap1\((?:[A-Za-z_$][\w$]*\.)+hold\)", line))
        for m in BEGIN.finditer(line): bare.append('%s:%d %s' % (os.path.basename(p), ln, line[max(0, m.start() - 30):m.end() + 30]))

t = Town()
t.check('no string in the town names a key of its own, a side of the street, EMB or the bottled wisp (%d strings read)' % n_lit, not hits and n_lit > 5000, hits[:8])
t.check("no sentence in the town's code begins with a stronghold's bare name: each takes cap1(rv.hold) (%d do)" % capped, not bare and capped >= 10, bare[:14])
t.check("(the first tent's narration is the owner's line: put right at the merge)" if owner else '(the first tent\'s narration reads its key from the table)', True)

CAP = """(() => { if (!window.__cap) { const D = window.drawText, T = window.textS, O = window.textO; window.__said = [];
  window.drawText = function (c, s, ...a) { if (__said.length < 6000) __said.push(String(s)); return D(c, s, ...a); };
  window.textS = function (c, s, ...a) { if (__said.length < 6000) __said.push(String(s)); return T(c, s, ...a); };
  window.textO = function (c, s, ...a) { if (__said.length < 6000) __said.push(String(s)); return O(c, s, ...a); }; window.__cap = 1; }
  __said.length = 0; render(1); render(1); return __said.slice(); })()"""
def said():
    return t.js(CAP)
def after(L, s):
    """what was drawn just before s (a keycap is drawn, then the words after it), each once"""
    return sorted(set(L[i - 1] for i in range(1, len(L)) if L[i] == s))
def run_of(L, seq):
    return any(L[i:i + len(seq)] == seq for i in range(len(L)))
def press_tag(name, hover=False):
    t.js("render(1); render(1)")
    at = [q for q in t.tags() if q[0] == name]
    if at:
        t.pg.mouse.move(at[-1][1], at[-1][2])
        if not hover: t.click(at[-1][1], at[-1][2])
    return bool(at)
def tap_e(code='KeyE'):
    t.pg.keyboard.down(code); t.step(3); t.pg.keyboard.up(code); t.step(3)

t.step(60); t.grow()
QUIET = "window.hSitesTick = () => {}; window.hWayTick = () => {}; window.hWildTick = () => {}; HS.nextRaid = 1e9; G.clock = .3; HUI.toasts.length = 0; G.banner = null; G.bannerQ.length = 0; TOWN.report = null; TOWN.repq = []; for (const u of HU.list) if (u.team !== 0) u.gone = true; 0"
t.js(QUIET); t.step(30); t.pg.mouse.move(640, 300)

# ---------------- the rest of the list ----------------
r = t.js("[hResN(1, 'relics'), hResN(3, 'relics'), hResN(1, 'planks'), hResN(2, 'blocks'), hResN(1, 'wood'), hResN(4, 'iron')]")
t.check("a count said right: '1 relic', '3 relics', '1 plank', '2 blocks', '1 wood'", r == ['1 relic', '3 relics', '1 plank', '2 blocks', '1 wood', '4 iron'], r)
r = t.js("[hTitleLow('SQUAD II'), hTitleLow('SQUADS II AND III'), hTitleLow('THE WEST GATE'), hTitleLow('WORD FROM SQUAD I')]")
t.check("a report folded into the one before keeps a squad's numeral: 'squad II', 'squads II and III'", r == ['squad II', 'squads II and III', 'the west gate', 'word from squad I'], r)
r = t.js("(() => { TOWN.feed.length = 0; delete HS.witch.told.rgwisp; hReagAdd('wisp', 1, HU.cmd.x, HU.cmd.y); return [HREAG.wisp.n, TOWN.feed[0] && TOWN.feed[0].text]; })()")
t.check('the light off a bog wraith is WRAITH ESSENCE wherever it is named, the satchel as FINDS', r[0] == 'WRAITH ESSENCE' and r[1].startswith('Into your satchel: wraith essence,'), r)
# (the drill yard's card, by its prompt; the pointer on the axe)
yard = t.js("(() => { const key = hKindOn('barracks'); const [mx, by] = hLotAt(key); return [key, mx, by + 4]; })()")
t.pg.evaluate(WALK, [yard[1], yard[2] + 6, 900]); t.step(8); tap_e()
ok = t.js("TOWN.sel") == yard[0] and press_tag('btn:train axe', hover=True)
t.js("render(1); render(1)"); tip = t.js("TOWN.tip && TOWN.tip[0] && TOWN.tip[0][0]")
t.check('the axe on the drill yard\'s card: TRAIN AN AXE', ok and (tip or '').startswith('TRAIN AN AXE'), [ok, tip])
t.shot('hearth_strings_train.png')
tap_e(); t.pg.mouse.move(640, 300)
# (a rival carried home abed: his men come on without him, and the watch says so)
r = t.js("""(() => { const rv = HS.rivals[0], s = HC.sites.find(q => q.id === rv.site); rv.down = hTownDay() + 2; const who = hRaidWho(rv); rv.down = 0;
  const w = hTableWords(s, hRegAt(s.x, s.y), true).map(l => l[0]).join(' | '); return [rv.n, rv.hold, who, hRaidWho(rv), w]; })()""")
t.check("a rival abed: on the road it is his men, \"%s's men from %s\"; up again, it is %s himself" % (r[0], r[1], r[0]), r[2] == r[0] + "'s men from " + r[1] and r[3] == r[0] + ' of ' + r[1], r[:4])
t.check("a hall's garrison is not called \"a few spears\": that is what its raids come with, said apart", 'Held by ' in r[4] and not re.search(r'Held by [^.|]*: (a few spears|a warband|a host|an army)', r[4]) and re.search(r'Their raids come [0-9-]+ strong[^.|]*: (a few spears|a warband|a host|an army)', r[4]), r[4])
r = t.js("(i => { const r = HS.rivals[i]; r.cd = 0; r.truce = 0; delete HU.truce[3 + i]; r.down = hTownDay() + 2; HS.raid = null; TOWN.feed.length = 0; return !!hRaidStart('probe', i, 3); })(0)")
t.until("HS.raid && HS.raid.seen", 20000, 20)
horn = t.js("(() => { const L = TOWN.log.find(e => e.text.startsWith('The watch calls it')); return L ? L.text : ''; })()")
nm = t.js("[HS.rivals[0].n, HS.rivals[0].hold]")
t.check('and the watch calls it so: "%s\'s men from %s are on ..."' % tuple(nm), r and horn.startswith("The watch calls it: %s's men from %s are on " % tuple(nm)), horn)
t.until("!HS.raid || HS.raid.st === 'on'", 20000, 10)
t.js("(() => { for (const u of HU.list) if (u.team !== 0) u.gone = true; return 1; })()"); t.until("!HS.raid", 3000, 10)
# (the rival set abed above is up again: abed, with their hall's strength spent, their steward would ride in to offer it,
# a question that holds the day and hides the hearth's prompt read below: brief 9.6, 89-peace.js)
t.js("(() => { const rv = HS.rivals[0]; rv.down = 0; if (rv.owe === 'yield') rv.owe = null; return 1; })()"); t.step(5)
t.js(QUIET); t.step(5)

# ---------------- the keys moved: use to Y, BUILD to N, THE FORGE to I ----------------
t.js("(() => { HKEY.use = 'KeyY'; delete HLED_KEY.KeyB; HLED_KEY.KeyN = 'build'; delete HLED_KEY.KeyF; HLED_KEY.KeyI = 'forge'; HLED.tabs = null; return 1; })()")
r = t.js("[hKeyE(), hKeyAfter('build'), hGrimKey(), hKey('quests')]")
t.check('the words for the keys follow the table: Y, (N), I', r == ['Y', ' (N)', 'I', 'J'], r)
g = t.js("(() => { const D = HB.kennel; return hGoalBuild('kennel', 'BUILD A KENNEL', 'a test').hint; })()")
t.check("a goal ready to build says the key BUILD is on now: 'ready: open BUILD (N)'", g == 'ready: open BUILD (N)', g)
r = t.js("(() => { TOWN.feed.length = 0; const W = HS.witch; delete W.told.rgeye; delete W.told.rgfang; const e = hReagAdd('eye', 1); hReagAdd('fang', 1); return [e, TOWN.feed.map(f => f.text)]; })()")
t.check("a find names where it goes, on the key its tab is on: (T); a hag's eye, which went only into brews, is found no more", r[0] == 0 and len(r[1]) == 1 and r[1][0].endswith(': THE TOWN, FINDS (T).'), r)   # (9.11: what it goes into and where, 88-satchel.js; no brews now: hReagDead)
# (by the hearth: the prompt's keycap, the dock's, and the first day's strip of keys. The strip stands only where it fits
# whole: a wide window, 800 across as the HUD counts)
t.pg.evaluate(WALK, [t.js("hMid()"), t.js("HPLAN.fire + 14"), 900]); t.step(10)
t.resize(1600, 720); t.step(3)
L = said(); lab = t.js("HWD.near && HWD.near.label")
t.check('the prompt at the hearth: nothing written, no keycap (kept plain: 63-calm.js)', bool(lab) and lab not in L and after(L, lab) == [] and 'Y' not in [s for s in L if len(s) == 1], [lab, after(L, lab)])
caps = [s for s in L if len(s) == 1]
t.check("no dock along the bottom, and no row of keys", not run_of(caps, ['N', 'T', 'K', 'I', 'J']) and not run_of(caps, ['B', 'T', 'K']), caps[:24])
day = t.js("[hTownDay(), VS.uw]")
t.check("no strip of keys on the first day (kept plain: the keys are on the title's CONTROLS)", day[0] == 1 and after(L, 'use') == [] and after(L, 'build') == [] and after(L, 'quests') == [], [day, after(L, 'use'), after(L, 'build'), after(L, 'quests')])
t.shot('hearth_strings_keys.png')
t.resize(1280, 720); t.step(3)
# (the keys themselves)
t.key('KeyB'); t.step(3)
t.check('B opens nothing now', not t.js("UI.open"), t.js("UI.open"))
t.key('KeyN'); t.step(3)
L = said()
t.check('N opens BUILD', t.js("[UI.open, HLED.tab]") == ['town', 'build'], t.js("[UI.open, HLED.tab]"))
blo = [s for s in L if 'BLOOMERY' in s]; smith = [s for s in L if re.search(r"BLACKSMITH(?!'S FORGE)", s)]
t.check('BUILD calls the forge by its first name, BLOOMERY, as the feed and the forge do: never BLACKSMITH', blo and not smith, [blo[:2], smith[:2]])
t.shot('hearth_strings_build.png')
t.key('KeyJ'); t.step(3); press_tag('btn:sec keys'); t.step(3)
L = said()
t.check('QUESTS > KEYS: Y use, N build, I the forge', t.js("[HLED.tab, HLED.sec.quests]") == ['quests', 'keys'] and after(L, 'use; hold it to work') == ['Y'] and after(L, 'build') == ['N'] and after(L, 'the forge') == ['I'] and after(L, 'the order wheel') == ['Q (hold)'],
        [t.js("[HLED.tab, HLED.sec.quests]"), after(L, 'use; hold it to work'), after(L, 'build'), after(L, 'the forge')])
t.shot('hearth_strings_keylist.png')
t.key('KeyI'); t.step(3)
t.check('I opens THE FORGE', t.js("[UI.open, HLED.tab]") == ['town', 'forge'], t.js("[UI.open, HLED.tab]"))
t.key('Escape'); t.step(3)
t.done()
