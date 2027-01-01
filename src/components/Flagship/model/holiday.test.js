// src/components/Flagship/model/holiday.test.js
//
// A WEEK WITH A DAY MISSING. The sample's week has five days. A live one can
// have four, and then it starts on a Tuesday or ends on a Thursday. The whole
// game is loaded again with the real calendar of such a week
// (src/flagship/week.js), played by dice, and held against the same truths.

import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });
/** The game with the week of this Monday. */
async function gameOf(monday) {
  vi.resetModules();
  vi.doMock('../../../flagship/week.js', async (original) => { const real = await original(); return { ...real, weekSessions: () => real.weekSessions(monday) }; });
  const from = [
    '../__fixtures__/truths.js', '../uiState', '../../../flagship/sample/sampleGame.js', './analysisModel', './huddleLine', './huddleModel', './lineupModel', './matchModel', './pageModel', './recordModel', './sevenModel', './teamLog',
  ];
  return Object.assign({}, ...(await Promise.all(from.map((path) => import(path)))));
}

describe.each([
  ["Presidents' Day, a Monday", '2027-02-15', ['Tue', 'Wed', 'Thu', 'Fri'], ['Tuesday', 'Wednesday', 'Thursday', 'Friday']],
  ['Good Friday', '2027-03-22', ['Mon', 'Tue', 'Wed', 'Thu'], ['Monday', 'Tuesday', 'Wednesday', 'Thursday']],
])('%s', (_, monday, short, names) => {
  let g;
  const week = (startAt, ...moves) => { const game = g.createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return game.snapshot(); };
  const answer = (act) => act.answer('coach'), play = (act) => act.play();
  beforeAll(async () => { g = await gameOf(monday); }, 60_000);

  it('goes by the names of its own days, from the first bell to the last', () => {
    const [first, , third, last] = names, morning = week('monday'), evening = week('check', answer), over = week('wednesday', play, answer);
    expect(g.matchModel(morning).days.map((d) => d.name)).toEqual(short);
    expect(g.sevenModel(morning).needs.map((n) => n.when)).toEqual([`${short[0]} 2:00`, `${short[2]} 8:30`, `${short[3]} 2:00`]);
    expect([g.huddleModel(morning, g.START).title, g.sevenModel(morning).title, g.lineupModel(morning, g.START).title]).toEqual([`Ready for ${first}`, `${first}'s seven plans`, `${first}'s lineup`]);
    expect([g.huddleLine(evening, 'match').text, g.huddleModel(evening, g.START).title, g.sevenModel(evening).title]).toEqual([`Good ${first}. ${names[1]} is next.`, `${first} is yours`, `${names[1]}'s seven plans`]);
    expect(g.huddleModel(week('wednesday', (act) => act.passOnSigning()), g.START).title).toBe(`Ready for ${third}`);
    expect([g.sevenModel(over).title, g.recordModel(over).splits.rows[0].when, g.teamLog(over, 99).map((x) => x.when.slice(0, 3)).filter((day) => !short.includes(day))]).toEqual([`How ${last}'s plans ended`, short[3], []]);
    const page = g.pageModel(over, 'GEV', g.START);
    expect(g.analysisModel(over, page).asks.find((a) => a.id === 'week').week.map((d) => d.name)).toEqual(short);
  });

  it('says nothing that is not true, whoever plays it', () => {
    const found = g.holdUp([211, 236]);
    expect(Object.entries(found).filter(([, { lies }]) => lies.length)).toEqual([]);
    expect(found['after the last bell nobody talks about a tomorrow'].met).toBeGreaterThan(20);
  });
});
