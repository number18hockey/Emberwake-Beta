"""Nothing lies on anything else in a narrow window, on foot, in a town far along. tests/hearth/narrow.py walks the moments
that put something more on the screen in the town the tests grow (a great fire, five kinds of store, six soldiers), where
the top bar is one line on a phone and two in a thin desk window. A town far along has more of everything, and each of it
takes room from the rest:

  every kind of store known and full (eleven chips of four figures, and renown and the realm's silver after them): the
  top bar is three lines in a thin window, and four on the smallest phone, and all that stands under it stands lower;
  three squads at their full number and a pack of beasts in a fourth row under them;
  the most salves and pots (a phone has a POT pill then, and with friends in the town five pills down its left edge);
  three friends in the town, as many as a town lets in, with names as long as a name may be, of its widest letters.

The same moments at the same sizes, alone and then with the three friends, and at each of them no plate may lie across
another, no words under or over a plate that is not theirs or cut short with dots, nothing off the screen or under a thumb's
button (tests/helpers/tidy.js). The town is set from here, not played up to: what is looked at is where each thing stands.

What was seen first, in this town: a question's title across the top bar's lower lines, the fire's words across the
buttons under the map and across a friend's plate, a building's card across the map in a 900x520 window, the big words'
scroll across the buttons under the map on a phone held sideways, word of a thing done across a phone's dock, a boss's name
wider than its plate and its plate under a thumb's button, a friend's plate off the foot of the smallest phone and a name
cut short on it, the buttons of a building in hand across your wounds, and a phone's dock across the squads.

A phone held sideways has the least height of any screen, and there the top bar gave three lines of it to a town far
along: bar(), below.

    python3 tests/hearth/narrowlate.py [bar] [desks] [phones] [900x520] ...   (the top bar, the desk windows, the phones, or some sizes; with none named, all of it)"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'helpers')); sys.path.insert(0, HERE)
import narrow as N   # (its moments, its way of looking and the town it grows: nothing of it runs when it is taken in like this)

# (the town far along, over the grown one: every building at its top, the greatest fire, an army at its full number in
# three squads, six beasts of the pack, every store known and full, the warden's pack full, the most salves and pots,
# every emberkin kindled. It says what it came to)
LATE = """(() => { const S = HS;
  S.fire = HFIRE.length - 1; S.fuel = 1; S.day = 211;
  for (const k in S.lots) { const L = S.lots[k]; L.lv = HB[L.k].lv.length; }
  for (const r of HRES) S.stock[r] = 9999;
  for (let i = 0; i < 20; i++) hFolkCome(); hAssign();
  let n = 0; while (S.army.length < hArmyCap() && n++ < 90) { if (!hTrain(['blade', 'pike', 'bow'][n % 3])) break; }
  S.army.forEach((a, i) => { a.tr = 1; a.sq = i % 3; });
  const cap = hCap(), pc = hPackCap(); for (const r of HRES) { S.stock[r] = cap; S.ever[r] = cap; S.pack[r] = 0; }
  ['wood', 'stone', 'food', 'iron', 'ember', 'ore'].forEach(r => { S.pack[r] = Math.floor(pc / 6); });
  S.renown = 4850; if (S.realm) S.realm.ag = 12850;
  S.gear.salve = hSalveMax(); S.gear.pots = hPotMax();
  S.beasts.length = 0; for (const k of ['hound', 'boar', 'bear', 'hound', 'boar', 'bear']) S.beasts.push({ id: ++S.bid, n: fpick(HBN), k, xp: 8, hp: 1, role: 'pack', tr: 0, w: 0, kl: 0, u: null, aw: 0 });
  let kn = 0; while ((S.kin || []).length < hKinCap() && kn++ < 9) hKindle();
  return { known: HRES.filter(hKnown).length, of: HRES.length, cap, army: [S.army.length, hArmyCap()], pots: S.gear.pots, salves: S.gear.salve, beasts: S.beasts.length, realm: hRealmOn() }; })()"""
# (three friends, as many as a town lets in: 12-playing-together/1-co-op.js MAXG. A name is twelve letters at most,
# 11-arena-and-royale/1-arena.js cleanName, and W and M are the widest there are)
NAMES = "window.__names = [['g1', 'WWWWWWWWWWWW'], ['g2', 'MMMMMMMMMMMM'], ['g3', 'OAKENSHIELD9']]; 0"
SEEN = "({ rows: hStripRows(), bar: TOWN.barH, wood: hStockN('wood'), cap: hCap() })"


def town(size, phone):
    t = N.town(size, phone); o = t.js(LATE); t.step(60)
    t.js("HEC.quiet = 1; hDeedsTick(); HUI.toasts.length = 0; HMSG.toastOn = 0; 0"); t.js(NAMES); t.look(); s = t.js(SEEN)
    t.check('a town far along%s: every kind of store is known and full, the army is at its full number in three squads with the pack in a fourth row, and the top bar is more than one line' % (' on a phone' if phone else ''),
            o['known'] == o['of'] and o['army'][0] == o['army'][1] and o['beasts'] == 6 and o['pots'] > 0 and s['rows'] == 4 and s['wood'] == s['cap'] and s['wood'] >= 1000 and s['bar'] > 21, [o, s])
    return t


# (the chips of the top bar that are pressed for a page: each kind of store, the people, renown, silver. [name, x, y, w, h])
CHIPS = "({ bar: TOWN.barH, chips: HITS.filter(h => h.tag && h.tag.indexOf('btn:stock ') === 0).map(h => [h.tag.slice(10), h.x, h.y, h.w, h.h]) })"
STANDING = ('people', 'renown', 'silver')


def bar():
    """The top bar of a town far along. In a window wide enough for every kind of store in one row, but not for the people,
    renown and silver after them, those three stand on the fire's own line, between its marks and the day: the bar is two
    lines and not three. That is a phone held sideways, where a line of the bar is a twenty-fifth of the screen's height.
    Where it would save no line, a thin desk window with two rows of stores either way, they stay after the stores."""
    t = town((568, 320), True)
    for size in ((568, 320), (667, 375)):
        t.resize(*size); t.js(N.CLEAR); t.step(3); t.look(); o = t.js(CHIPS); C = {q[0]: q[1:] for q in o['chips']}; st = [C[k] for k in STANDING if k in C]; rest = [C[k] for k in C if k not in STANDING]
        lap = [(a, b) for i, a in enumerate(o['chips']) for b in o['chips'][i + 1:] if a[1] + 2 < b[1] + b[3] and b[1] + 2 < a[1] + a[3] and a[2] + 2 < b[2] + b[4] and b[2] + 2 < a[2] + a[4]]   # (2: a chip's press-box is a line of the bar and a hair, by design)
        t.check('%dx%d phone, a town far along: the top bar is two lines, with the people, renown and silver on the fire\'s own line and every kind of store in one row under it' % size,
                o['bar'] == 29 and len(st) == 3 and len(rest) == 11 and all(q[1] + q[3] <= 15 for q in st) and len(set(q[1] for q in rest)) == 1 and all(q[1] >= 12 for q in rest) and not lap, [o['bar'], st, sorted(set(q[1] for q in rest)), lap[:2]])
        found = t.js('__tidyOver()') + t.js('__tidy()')
        t.check('%dx%d phone, a town far along: nothing on that bar lies on anything else, and no number on it is cut short' % size, not found, found[:3])
    N.done(t)   # (and not the page shut by hand: what failed is counted there)
    t = town((900, 520), False); t.js(N.CLEAR); t.step(3); t.look(); o = t.js(CHIPS); C = {q[0]: q[1:] for q in o['chips']}; st = [C[k] for k in STANDING if k in C]
    t.check('900x520, a town far along: where it would save no line the people, renown and silver stay after the stores, and the bar is three lines', o['bar'] == 42 and len(st) == 3 and all(q[1] >= 12 for q in st), [o['bar'], st])
    N.done(t)


def waits():
    """The fire speaks as the big words come up, on a screen that has not the room for both: its words wait under them,
    whole, and are said from their start once the big words have gone. (They lay across each other.)"""
    for size, phone in (((800, 600), False), ((360, 640), True)):
        t = town(size, phone); t.resize(*size); t.js(N.CLEAR); t.step(3); what = '%dx%d%s, a town far along' % (size + (' phone' if phone else '',))
        o = N.moment(t, [N.BANNER, N.SAY]); a = t.js("[!!G.banner, G.sayCur ? G.sayCur.t : -1, !!TOWN.sayR, hMsgStage()]")
        t.check('%s: the fire speaks as the big words come up, and there is not the room for both: its words wait, whole, and nothing lies on anything else' % what, not o and a[0] and 0 <= a[1] <= 5 and not a[2] and a[3] == 'banner', [a] + o[:3])
        t.js("G.banner = null; G.bannerQ.length = 0; 0"); t.step(12); t.look(); t.step(1); t.look(); o = t.js('__tidyOver()') + t.js('__tidy()'); b = t.js("[G.sayCur ? G.sayCur.t : -1, !!TOWN.sayR]")
        t.check('%s: the big words gone, the fire says its words from their start, and they stand clear of all else' % what, not o and 0 < b[0] <= 60 and b[1], [b] + o[:3])
        N.done(t)
    # the other way about, at a desk: the big words are up, and then the fire speaks where they stand. They do not move for
    # it: its words wait. (900x520: a window where the big words have another place, and went to it, a frame late)
    t = town((900, 520), False); t.resize(900, 520); t.js(N.CLEAR); t.step(3); N.moment(t, [N.BANNER]); t.step(3); t.look(); p = t.js('hBannerAt(VS.uw, VS.uh)')
    t.js(N.SAY); t.step(2); t.look(); t.step(2); t.look(); o = t.js('__tidyOver()') + t.js('__tidy()'); q = t.js('hBannerAt(VS.uw, VS.uh)'); a = t.js("[!!G.banner, G.sayCur ? G.sayCur.t : -1, !!TOWN.sayR, hMsgStage()]")
    t.check('900x520, a town far along: the big words are up and the fire then speaks: they stay where they are, and nothing lies on anything else', not o and p == q and a[0] and a[3] == 'banner', [p, q, a] + o[:3])
    N.done(t)


if __name__ == '__main__':
    if not N.want or 'bar' in N.want: bar()
    if not N.want or 'waits' in N.want: waits()
    if not N.want or 'asks' in N.want: N.longer(town, 'a town far along, ')   # (a question of any length: narrow.py)
    N.sizes(N.DESKS, False, make=town, most=3, tag='a town far along, ')
    N.sizes(N.PHONES, True, make=town, most=3, tag='a town far along, ')
    for e in N.errs[:10]: print(e[:400])
    print('errors on the page: %d   checks that failed: %d' % (len(N.errs), N.bad))
