// ============================================================
//  The raid director: how often raids come, who sends them, and what
//  a raid leaves behind it. 7-raids.js runs the raid itself; this
//  decides when the next one may start, which warden it is, and what
//  the last one did to them. Its numbers: BALANCE_CONFIG.raid.pace.
// ============================================================
// between one raid and the next, in ticks
const hRaidGap = () => { const g = BALANCE_CONFIG.raid.pace.gap; return round((g[0] + Math.random() * (g[1] - g[0])) * (hTierHas(4) ? 1.2 : 1)); };
// a raid is over (hRaidEnd, 7-raids.js): the rival's rest, what it learned, and when the next may come.
// R.called: it was called home by a peace made while it was on the road
function hRaidAfter(R, rv, won) {
  const S = HS, E = BALANCE_CONFIG.econ.rival;
  if (R.called) { S.nextRaid = hRaidGap(); return; }
  if (won) { rv.beat++; rv.cd = 2400; if (R.cap && R.cap.dead) rv.str = max(1, rv.str - 1); }
  rv.str = min(E.most, rv.str + (won ? E.beaten : E.won)); rv.grudge = max(0, rv.grudge - 1); S.nextRaid = hRaidGap();
}
