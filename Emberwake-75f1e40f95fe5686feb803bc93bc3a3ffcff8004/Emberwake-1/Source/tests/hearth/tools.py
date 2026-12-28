# The right tool in every hand (game/16-hearth/44-tools.js; how someone is drawn: 5-folk.js hFolkDraw; the work itself:
# 42-townlife.js). A farmer swung a stone spade over the head, a sawyer sawed with an axe, and the smith, the mason and
# the builders shared one stone maul. Checked here, a part at a time (each named on the command line runs alone):
#   held    each trade's work puts its own tool in the hand: a hoe, a handsaw, the smith's hammer, the mason's mallet, a
#           carpenter's hammer for the builders and the menders; the woodcutter's axe and the picks are as they were
#   looks   each is a picture of its own, and none is the old spade or the old maul: the hoe a long handle with a blade
#           set across its far end, the saw a blade with teeth; the mason has the block and a chisel, the smith the anvil
#   town    in a town at work, what is seen in the hands of the farmers, the sawyers, the masons, the smiths and the
#           builders is their own tool: nobody holds the spade or the maul any more
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town
from sky import QUIET, TOOLS
PARTS = ['held', 'looks', 'town']
want = [a for a in sys.argv[1:] if a in PARTS] or PARTS

t = Town()
t.step(30); t.grow()
t.js(QUIET); t.js(TOOLS)
# NAME(w): what a thing held is called: one of the trades' own (HHELD), or one of the game's items
t.js("window.NAME = w => !w ? '' : Object.keys(HHELD).find(k => HHELD[k] === w) || Object.keys(IT).find(k => IT[k] === w) || '?'; 0")

# ---------------------------------------------------------------- held
if 'held' in want:
    o = t.js("""(() => { const f = HS.folk[0], out = {}; for (const a of ['hoe', 'saw', 'smith', 'chisel', 'build', 'mend', 'chop', 'pick', 'dig']) out[a] = NAME(HACT[a].pose(basePose(), 7, f)); return out; })()""")
    t.check('the farmer has a hoe, the sawyer a saw, the smith a hammer of iron, the mason a mallet, the builders and the menders a hammer', o['hoe'] == 'hoe' and o['saw'] == 'saw' and o['smith'] == 'sledge' and o['chisel'] == 'mallet' and o['build'] == 'hammer' and o['mend'] == 'hammer', o)
    t.check('the woodcutter keeps the axe, and the quarryman and the miner the pick', o['chop'] == 'flint_axe' and o['pick'] == 'flint_pick' and o['dig'] == 'flint_pick', o)
    # (each work moves: the tool is not held still. The angle it is held at, and how far the arm is out, over one swing)
    o = t.js("""(() => { const f = HS.folk[0], out = {}; for (const a of ['hoe', 'saw', 'smith', 'chisel', 'build']) { const s = new Set(); for (let k = 0; k < 60; k += 3) { const P = basePose(); HACT[a].pose(P, k, f); s.add(Math.round(P.wAng * 10) + ':' + Math.round(P.armExt * 10) + ':' + Math.round((P.wOff || 0) * 2)); } out[a] = s.size; } return out; })()""")
    t.check('and each is swung, pushed or brought down: none is held still', all(v >= 4 for v in o.values()), o)

# ---------------------------------------------------------------- looks
if 'looks' in want:
    # (each picture as rows of dots: # where something is drawn. And as a whole, to tell one from another)
    o = t.js("""(() => { const rows = cv => { const g = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, R = []; for (let y = 0; y < cv.height; y++) { let s = ''; for (let x = 0; x < cv.width; x++) s += g[(y * cv.width + x) * 4 + 3] > 100 ? '#' : '.'; R.push(s); } return R; };
      const out = { rows: {}, grip: {}, url: {} }; for (const k in HHELD) { out.rows[k] = rows(HHELD[k].held); out.grip[k] = HHELD[k].grip; out.url[k] = HHELD[k].held.toDataURL(); }
      out.old = [IT.stone_shovel.held.toDataURL(), IT.stone_hammer.held.toDataURL(), IT.flint_axe.held.toDataURL(), IT.flint_pick.held.toDataURL()]; return out; })()""")
    names = sorted(o['rows'].keys())
    t.check('five tools of the trades: a hoe, a saw, the smith\'s hammer, a mallet, a hammer', names == ['hammer', 'hoe', 'mallet', 'saw', 'sledge'], names)
    urls = [o['url'][k] for k in names]
    t.check('each is a picture of its own, and none is the old spade, the old maul, the axe or the pick', len(set(urls)) == 5 and not (set(urls) & set(o['old'])), [len(set(urls)), len(set(urls) & set(o['old']))])
    t.check('each is held by its handle: the grip is on the picture, at its near end', all(0 <= o['grip'][k][0] <= 2 and 0 <= o['grip'][k][1] < len(o['rows'][k]) and o['rows'][k][o['grip'][k][1]][o['grip'][k][0]] == '#' for k in names), o['grip'])
    hoe = o['rows']['hoe']; w = len(hoe[0])
    t.check('the hoe: a handle the whole length of it, nothing under the handle, and a blade set across its far end',
            hoe[0] == '#' * w and w >= 12 and all(r[:w - 4].strip('.') == '' for r in hoe[1:]) and sum(r[w - 3:].count('#') for r in hoe[1:]) >= 7 and len(hoe) >= 5, hoe)
    saw = o['rows']['saw']
    t.check('the saw: a long blade, and teeth along its edge with gaps between them', len(saw[0]) >= 11 and saw[-1].count('#') >= 5 and saw[-1].count('.#') >= 4 and saw[1].count('#') >= 10, saw)
    sl, ml = o['rows']['sledge'], o['rows']['mallet']
    t.check('the smith\'s hammer and the mallet: a short handle and a head across it', all(max(r.count('#') for r in q) >= 8 and sum(1 for r in q if r.rstrip('.').endswith('###')) >= 4 for q in (sl, ml)), [sl, ml])
    # (what stands by them: drawn on a canvas of its own, and counted)
    o = t.js("""(() => { const dots = fn => { const [c, g] = mk(40, 30); g.translate(10, 24); fn(g); const d = g.getImageData(0, 0, 40, 30).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++; return n; };
      const f = HS.folk[0], P = basePose(), key = Object.keys(HS.lots)[0], was = HS.lots[key].k, job0 = f.job; HACT.chisel.pose(P, 7, f);
      const blockOnly = dots(g => hPropBlock(g)), mason = dots(g => HACT.chisel.prop(g, P, 7, f)); f.job = key; HS.lots[key].k = 'forge'; const smith = dots(g => HACT.smith.prop(g, P, 7, f)); HS.lots[key].k = was; const away = dots(g => HACT.smith.prop(g, P, 7, f)); f.job = job0;
      return { blockOnly, mason, smith, away, saw: !!HACT.saw.prop }; })()""")
    t.check('the mason has the block before them and a chisel held to it; the smith an anvil at the forge (and none away from it)', o['mason'] > o['blockOnly'] > 10 and o['smith'] > 20 and o['away'] == 0, o)

# ---------------------------------------------------------------- town
if 'town' in want:
    # (a town with a field, a sawmill, a stoneworks and a forge, with hands for each and what they work in the store;
    # and a house being raised. What each of the folk holds when drawn is written down, by what they are at)
    o = t.js("""(() => { const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins[k]; };
      HS.fire = 5; L('1s', 'farm', 2); L('2s', 'sawmill', 1); L('-2s', 'stoneworks', 1); L('-1s', 'forge', 1); L('-4n', 'house', 2);
      Object.assign(HS.stock, { wood: 400, stone: 400, food: 300, iron: 200, ore: 200, planks: 100, blocks: 100, ember: 50 });
      for (let i = 0; i < 12; i++) hFolkCome(); hAssign(); HVIL.fest = 0;
      window.__held = {}; window.__who = null;
      const d0 = drawRig; drawRig = function (c, P, S, wp) { const f = window.__who; if (f && f.act && !f.carry) { const m = window.__held[f.act] = window.__held[f.act] || {}; m[NAME(wp)] = 1; } return d0.apply(this, arguments); };
      const f0 = hFolkDraw; hFolkDraw = function (f) { window.__who = f; try { return f0.apply(this, arguments); } finally { window.__who = null; } };
      return { n: HS.folk.length, jobs: HS.folk.map(f => f.job || '-').join(' ') }; })()""")
    print('    the town:', json.dumps(o), flush=True)
    # (a day's work watched from the fire: the whole street is in the view. A house is laid out part of the way through, so
    # that the idle build it)
    o = t.js("""(() => { go(hMid(), 190); let built = null;
      for (let i = 0; i < 4200; i++) { tick(); HVIL.fest = 0; if (G.clock > .45) { G.clock = .25; updateSun(); } if (i === 600) built = hBuild('-5n', 'house'); if (i % 3 === 0) render(1); }
      const acts = {}; for (const a in window.__held) acts[a] = Object.keys(window.__held[a]).sort(); return { acts, built, site: !!HS.lots['-5n'] }; })()""")
    acts = o['acts']
    print('    seen in the hands:', json.dumps(acts), flush=True)
    t.check('the farmers are seen at the hoe, and it is a hoe they hold', acts.get('hoe') == ['hoe'], acts.get('hoe'))
    t.check('the sawyers saw with a saw, the masons strike with a mallet', acts.get('saw') == ['saw'] and acts.get('chisel') == ['mallet'], [acts.get('saw'), acts.get('chisel')])
    t.check('the smiths are at the anvil with the smith\'s hammer', acts.get('smith') == ['sledge'], acts.get('smith'))
    t.check('whoever builds, builds with a hammer', acts.get('build') in (None, ['hammer']) and (acts.get('build') == ['hammer'] or not o['site']), [acts.get('build'), o['built'], o['site']])
    seen = sorted({k for a in acts.values() for k in a})
    t.check('and nobody in the town holds the old spade or the old maul', 'stone_shovel' not in seen and 'stone_hammer' not in seen, seen)
t.done()
