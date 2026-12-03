#!/usr/bin/env python3
# Takes the Hearth chapter's pictures straight from the game, so they always match it:
#   python3 tools/hearth_pictures.py      (from Source; then python3 build.py)
# Needs what the tests need (Playwright and Pillow). Saves to Source/guide/pictures/.
import io, os, sys
SOURCE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(SOURCE, 'tests', 'helpers'))
from hearth import Town
from PIL import Image

OUT = os.path.join(SOURCE, 'guide', 'pictures')

# a town well along: a beacon, both sides of the street built, gates on both roads, people and two squads
TOWN = """(() => {
  HS.fire = 6; HS.fuel = 1; HS.born = worldDays() - 11; Object.assign(HS.stock, { wood: 640, stone: 512, food: 388, iron: 127, ember: 34 }); HS.raids = 6; HS.won = 5;
  const L = (k, kind, lv) => { HS.lots[k] = { k: kind, lv, up: 0, b: 0, seed: (k.length * 7 + kind.length * 3) % 90, acc: 0 }; delete HS.ruins[k]; };
  // (the homes and the yard first, so there are hands with no trade to arm: once a workplace stands, it takes them)
  L('-3n', 'house', 3); L('-1n', 'house', 3); L('5n', 'house', 3); L('2n', 'barracks', 3);
  for (let i = 0; i < 20; i++) hFolkCome();
  for (const c of ['blade', 'blade', 'blade', 'pike', 'pike', 'bow', 'bow', 'bow']) hTrain(c);
  HS.army.forEach((a, i) => { a.tr = 0; a.xp = [12, 4, 0, 5, 1, 11, 3, 0][i]; a.k = Math.round(a.xp); if (a.c === 'bow') a.sq = 1; });
  L('-6n', 'tower', 3); L('-5n', 'lumber', 2); L('-4n', 'mason', 2); L('-2n', 'tavern', 1);
  L('1n', 'store', 3); L('3n', 'forge', 3); L('4n', 'healer', 1); L('6n', 'tower', 2);
  L('-3s', 'farm', 1); L('-2s', 'farm', 1); L('-1s', 'well', 1); L('1s', 'farm', 1); L('2s', 'farm', 1); hAssign();
  HS.gate.w = { lv: 1, hp: 480 }; HS.gate.e = { lv: 2, hp: 1400 }; HS.nextRaid = 1e9; HS.told = { z: 1, raid: 1, kin: 1, down: 1, gate: 1 };
  HS.stock.ember += 12; hKindle(); hKindle(); TOWN.feed = []; G.says = []; G.sayCur = null; G.banner = null; G.bannerQ.length = 0; return [HS.folk.length, HS.army.length];
})()"""
CLEAR = "(() => { TOWN.feed = []; G.says = []; G.sayCur = null; G.banner = null; G.bannerQ.length = 0; G.nums.length = 0; })()"


def save(t, name):
    t.js("render(1)"); png = t.pg.screenshot(); os.makedirs(OUT, exist_ok=True)
    Image.open(io.BytesIO(png)).convert('RGB').save(os.path.join(OUT, name), 'JPEG', quality=86, optimize=True, progressive=True); print('saved', name)


def main():
    t = Town((1120, 630))
    # the first minute: a cold hearth, seen from above
    t.step(30); t.js(CLEAR); t.step(2); save(t, 'hearth_cold.jpg')
    t.js(TOWN); t.js("(() => { while (G.dn < .9 || ((G.clock % 1) + 1) % 1 > .3) tick(); })()"); t.step(600); t.js(CLEAR)
    t.js("(() => { TOWN.camX = hMid() - 40; TOWN.sel = null; })()"); t.step(3); save(t, 'hearth_town.jpg')
    t.js("TOWN.sel = '2n'"); t.step(3); save(t, 'hearth_plan.jpg')
    # the street, with the squads at their posts
    t.js("TOWN.sel = null"); t.key('Tab'); t.step(30)
    t.js("(() => { G.p.x = hMid() + 150; G.p.px = G.p.x; G.p.face = -1; snapCam(); })()"); t.step(200); t.js(CLEAR); t.step(2); save(t, 'hearth_street.jpg')
    # orders
    t.js("(() => { G.p.x = hMid() + hTownHalf() - 120; G.p.px = G.p.x; G.p.face = 1; snapCam(); HARMY.sel = 7; hOrder('follow', 0); })()"); t.step(240); t.js(CLEAR)
    t.pg.mouse.move(520, 250); t.pg.keyboard.down('KeyZ'); t.step(10); t.pg.mouse.move(610, 300); t.step(3); save(t, 'hearth_orders.jpg'); t.pg.keyboard.up('KeyZ'); t.step(3)
    # a raid at the east gate, by night
    t.js("(() => { HARMY.sel = 7; hOrder('post', 0); while (G.dn > .12) tick(); HS.rivals.find(q => q.side === 1).str = 6; hRaidTick(); const R = HS.raid = hRaidPlan('assault', 1); hRaidHorn(R); R.warn = 20; })()")
    t.until("HS.raid && HS.raid.st === 'on' && !HS.raid.wave.length", 900, 10); t.step(300); t.js(CLEAR); t.js("TOWN.report = null"); t.step(2); save(t, 'hearth_raid.jpg')
    t.js("hGateHurt(1, 1e5)"); t.step(260); t.js(CLEAR); t.step(2); save(t, 'hearth_battle.jpg')
    t.js("(() => { for (const f of G.fighters) if (f.raider && !f.dead) killFighter(f, G.p); })()"); t.until("!HS.raid", 600, 10); t.step(170); t.js(CLEAR); t.step(2); save(t, 'hearth_report.jpg')
    t.done()


if __name__ == '__main__':
    main()
