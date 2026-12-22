# The four ways to play, from the title (9.7). From a fresh browser, by clicks alone: each of HEARTHKEEPER, REALM BUILDER,
# NOMAD COVEN and LAST HEARTH is begun from the title's NEW TOWN, on FORGE A NEW WORLD's four cards, and FORGE WORLD; the
# pause menu's THIS WORLD says how the town is played (PLAYED AS, and what that changes), and its QUIT TO TITLE goes back
# to the title, the town saved first. Then YOUR TOWNS lists every town, each with its way and its day, LOAD and DELETE:
# LOAD opens the town it says, and DELETE asks first, then takes the town off the list.
import os, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'helpers'))
from hearth import Town, HEARTH_URL, ON_TITLE, IN_PLAY
from where import shot

t = Town()   # (the checks are counted here; the four ways are begun in a browser of their own, below, that has never kept a town)
pg = t.b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
pg.on('pageerror', lambda e: t.errs.append('PAGEERROR ' + str(e)))
pg.on('console', lambda m: t.errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
pg.goto(HEARTH_URL)
pg.wait_for_function(ON_TITLE, timeout=60000)
TAGS = "(() => { render(1); render(1); const r = cv.getBoundingClientRect(), k = r.width / cv.width; return HITS.filter(h => h.tag).map(h => [h.tag, Math.round(r.left + (h.x + h.w / 2) * VS.ui * k), Math.round(r.top + (h.y + h.h / 2) * VS.ui * k)]); })()"
DRAWN = """(() => { const _d = drawText, out = []; window.drawText = function (c, s, x, y, col) { out.push(String(s)); return _d.apply(this, arguments); }; try { render(1); } finally { window.drawText = _d; } return out; })()"""
def ptags(name):
    return sorted([q for q in pg.evaluate(TAGS) if q[0] == name], key=lambda q: (q[2], q[1]))
def pclick(name, i=-1):
    at = ptags(name)
    if not at:
        return False
    q = at[i]; pg.mouse.click(q[1], q[2]); pg.evaluate("render(1); render(1)")
    return True
def to_pause():
    pg.keyboard.press('Escape'); pg.wait_for_function("UI.open === 'pause'", timeout=10000); pg.evaluate("render(1); render(1)")

WAYS = [('classic', 'HEARTHKEEPER'), ('realm', 'REALM BUILDER'), ('nomad', 'NOMAD COVEN'), ('last', 'LAST HEARTH')]
t.check('a fresh browser: the title offers NEW TOWN, and nothing is kept yet', bool(ptags('btn:NEW TOWN')) and not ptags('btn:YOUR TOWNS') and pg.evaluate("SAVE.list.length") == 0, [q[0] for q in pg.evaluate(TAGS)])
for i, (k, N) in enumerate(WAYS):
    steps = [pclick('btn:NEW TOWN'), pg.evaluate("G.state") == 'create']
    if i == 0:
        cards = pg.evaluate(DRAWN); joined = ' '.join(cards)
        said = pg.evaluate("HMODE_K.map(k => [HMODE_LINE[k], hModeChanges(k)])")
        t.check('FORGE A NEW WORLD shows the four ways, each with its one line, and not what it changes in numbers (left to finding out: 7-places.js; the Last Hearth\'s, as the game keeps it: raids 1.4x as often, the fire eats 1.6x, a blood moon every fourth night, a cold day ends it)',
                all(n in cards for _, n in WAYS) and all(a in joined for a, b in said) and not any(b in joined for a, b in said) and 'a blood moon every fourth night' in said[3][1] and said[3][1].endswith('a cold day ends it'), [said, [s for s in cards if s.isupper()][:20]])
        pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_forge.png'))
    steps += [pclick('btn:way ' + k), pg.evaluate("FORM.hmode") == i, pclick('btn:FORGE WORLD')]
    pg.wait_for_function(IN_PLAY, timeout=60000)
    m = pg.evaluate("[HS.mode, WORLD.name, HS.day]")
    t.check(N + ': begun from the title by clicks alone (NEW TOWN, its card, FORGE WORLD)', all(steps) and m[0] == k, [steps, m])
    to_pause()
    steps = [pclick('tab:THIS WORLD'), pg.evaluate("PANEL.tab") == 'THIS WORLD']
    said = pg.evaluate(DRAWN)
    t.check('...the pause menu\'s THIS WORLD says it is played as ' + N + ', and what that changes', all(steps) and 'PLAYED AS' in said and N in said and any(pg.evaluate("wrapC(hModeChanges('%s'), 9999)[0]" % k)[:12] in s for s in said), [steps, said[:30]])
    if i == 3:
        pg.screenshot(path=shot('hearth_pause_played_as.png'))
    steps = [pclick('btn:QUIT TO TITLE')]
    pg.wait_for_function(ON_TITLE, timeout=60000)
    kept = pg.evaluate("(() => { render(1); render(1); return [SAVE.list.filter(m => m.hearth).length, SAVE.list[0].way, TITLE_HOV.kept]; })()")
    t.check('...and QUIT TO TITLE goes back to the title, the town saved first' + (', its way named on the title' if k != 'classic' else ''),
            all(steps) and kept[0] == i + 1 and kept[1] == k and (k == 'classic' or N.lower() in kept[2]), [steps, kept])

# ---------------- YOUR TOWNS: every town, its way and day, LOAD and DELETE ----------------
steps = [pclick('btn:YOUR TOWNS'), pg.evaluate("G.state") == 'worlds']
said = pg.evaluate(DRAWN)
t.check('YOUR TOWNS opens from the title, and lists the four towns, each with its way, LOAD and DELETE',
        all(steps) and all(n in said for _, n in WAYS) and len(ptags('btn:LOAD')) == 4 and len(ptags('btn:DELETE')) == 4, [steps, [s for s in said if s.isupper()][:30]])
pg.mouse.move(5, 5); pg.evaluate("render(1)"); pg.screenshot(path=shot('hearth_your_towns.png'))
order = pg.evaluate("SAVE.list.map(m => m.way)")
steps = [pclick('btn:LOAD', order.index('nomad'))]
pg.wait_for_function(IN_PLAY, timeout=60000)
t.check('LOAD opens the town it says: the nomad coven\'s', all(steps) and pg.evaluate("HS.mode") == 'nomad', [steps, order, pg.evaluate("HS.mode")])
to_pause(); pclick('btn:QUIT TO TITLE'); pg.wait_for_function(ON_TITLE, timeout=60000)
pclick('btn:YOUR TOWNS')
order = pg.evaluate("SAVE.list.map(m => m.way)")
steps = [pclick('btn:DELETE', order.index('realm')), bool(pg.evaluate("UI.confirm")), len(ptags('btn:YES')) == 1, pg.evaluate("SAVE.list.length") == 4]
steps += [pclick('btn:YES')]
order2 = pg.evaluate("SAVE.list.map(m => m.way)")
t.check('DELETE asks first; YES takes that town off the list, and the rest stay', all(steps) and sorted(order2) == ['classic', 'last', 'nomad'], [steps, order, order2])
steps = [pclick('btn:BACK'), pg.evaluate("G.state") == 'title']
t.check('and BACK goes back to the title', all(steps), steps)
pg.close()
t.done()
