// src/components/Flagship/model/reasonModel.test.js
//
// WHY A PLAN IS THE WAY IT IS, sentence by sentence. Which line of a chart a
// price leans on is the rules' answer, and it is tested there
// (src/flagship/lines.test.js). Here every kind of that answer stands as the
// player reads it, on a small chart whose numbers are made up.

import { describe, expect, it } from 'vitest';
import { reasonsOf } from './reasonModel';

const FRIDAY = '2027-01-15', THURSDAY = '2027-01-14', MONDAY = '2027-01-11';
/** Of the last 20 days two went up 4% and fell 3%, three went up and down 2%, and the others 0.5% each way. */
const SWINGS = Array.from({ length: 20 }, (_, k) => (k < 2 ? { up: 4, down: -3 } : k < 5 ? { up: 2, down: -2 } : { up: 0.5, down: -0.5 }));
const fund = (symbol, closes) => ({ symbol, days: closes.map((close, k) => ({ date: `2027-01-${String(k + 1).padStart(2, '0')}`, close })) });
const check = (id, a, b, day = FRIDAY) => ({ id, holds: true, day, a, b });
/** A chart with two patterns on it, a dip on Thursday, and both funds. */
const CHART = {
  facts: { last: FRIDAY, low3: { price: 195, date: THURSDAY }, swings: SWINGS }, there: ['pullback', 'newHigh'], spy: fund('SPY', [600, 612, 606]), fund: fund('XLI', [100, 100, 100]),
  patterns: { pullback: { checks: [] }, climb: { checks: [] }, newHigh: { checks: [check('oldHigh', 198, 8), check('brokeOut', 201, 198), check('busier', 1.4, 1), check('stillAbove', 200, 198)] } },
};
const WATCHED = [{ symbol: 'SPY', name: 'The whole market', lastClose: 606, turnsAt: 594, pct: null }, { symbol: 'XLI', name: 'Industrials', lastClose: 100, turnsAt: 99.3, pct: null }];
const LABELS = { safe: 'Safe', balanced: 'Balanced', bold: 'Bold' }, USUAL = { safe: [1, 0.5], balanced: [1.5, 0.9], bold: [2, 1.4] };

/** The reasons of a plan: how it leans on its chart, and what else is true. A normal day of the stock is 2%. */
function reasons({ style = 'balanced', bank = null, out = null, bankDays = USUAL[style][0], outDays = USUAL[style][1], chart = CHART, rests = 'pullback', changed = false, page = {}, plan = {}, ...more } = {}) {
  const facts = {
    chartOn: () => chart, patternOn: () => rests, leans: () => ({ bank: { days: bankDays, why: bank }, out: { days: outDays, why: out } }), stock: () => ({ normalDayPct: 2 }), state: { styles: {} }, cameAs: () => style, signed: null,
    loadout: { push: 'standard' }, watched: () => WATCHED, turned: () => null, ...more,
  };
  return reasonsOf(facts, { symbol: 'GEV', free: false, planDay: 2, live: null, start: 200, ...page, plan: { style, label: LABELS[style], out: '$196.40', bank: '$206.00', bankName: 'Double Bagger', ...plan } }, changed);
}
const line = (id, price, date = null) => ({ id, price, date });
const LOW = line('low5', 194, MONDAY), HIGH = line('high20', 204.5, MONDAY);

describe('where a plan gets out', () => {
  const says = (o) => { const { out } = reasons(o); return [out.line, out.short]; };

  it('just under a line, which it names with its price and its day', () => {
    const under = (one, more) => says({ rests: 'climb', out: { is: 'line', line: one }, ...more });
    expect([line('low1', 197, FRIDAY), line('low3', 195, THURSDAY), LOW, line('low20', 190, MONDAY), line('oldLow', 196, MONDAY), line('oldHigh', 198, MONDAY), line('average20', 196.5), line('average50', 192.25)].map((one) => under(one))).toEqual([
      ["Just under Friday's low ($197.00).", "just under Friday's low"],
      ['Just under the low of the last three days ($195.00, Jan 14).', 'just under its three-day low'],
      ['Just under the low of the last five days ($194.00, Jan 11).', 'just under its five-day low'],
      ['Just under its lowest price in 20 days ($190.00, Jan 11).', 'just under its 20-day low'],
      ['Just under the old low it took back ($196.00, Jan 11).', 'just under the old low'],
      ['Just under the old high it broke through ($198.00, Jan 11).', 'just under the old high'],
      ['Just under its 20-day average ($196.50).', 'just under its 20-day average'],
      ['Just under its 50-day average ($192.25).', 'just under its 50-day average'],
    ]);
  });

  it('the low of the dip is the one a pullback turned up from, whichever low it is by name', () => {
    const under = (one, rests) => says({ rests, out: { is: 'line', line: one } });
    for (const id of ['low1', 'low3', 'low5', 'low20']) expect(under(line(id, 195, THURSDAY), 'pullback')).toEqual(['Just under the low of the dip ($195.00, Jan 14).', 'just under the low of the dip']);
    // another low, another pattern, and another line of the same day
    expect(under(LOW, 'pullback')[0]).toBe('Just under the low of the last five days ($194.00, Jan 11).');
    expect(under(line('low3', 195, THURSDAY), 'climb')[0]).toBe('Just under the low of the last three days ($195.00, Jan 14).');
    expect(under(line('oldHigh', 195, THURSDAY), 'pullback')).toEqual(['Just under the old high it broke through ($195.00, Jan 14).', 'just under the old high']);
  });

  it('a dip of the newest day goes by its weekday', () => {
    const chart = { ...CHART, facts: { ...CHART.facts, low3: { price: 195, date: FRIDAY } } };
    expect(says({ chart, out: { is: 'line', line: line('low1', 195, FRIDAY) } })).toEqual(['Just under the low of the dip ($195.00, Friday).', 'just under the low of the dip']);
  });

  it('at its usual distance when the next line is too far down or too close', () => {
    const at = (style, is) => says({ style, out: { is, line: LOW } }), low = 'The low of the last five days ($194.00, Jan 11)';
    expect(['safe', 'balanced', 'bold'].map((style) => at(style, 'far'))).toEqual([
      [`${low} is too far down for a safe plan, so it gets out after half a normal day.`, 'after half a normal day'],
      [`${low} is too far down, so it gets out just before a Bust.`, 'before a Bust'],
      [`${low} is too far down, so it gets out just before a Crash.`, 'before a Crash'],
    ]);
    expect(['safe', 'balanced', 'bold'].map((style) => at(style, 'close'))).toEqual([
      [`${low} is so close that a normal wiggle would hit it, so it gets half a normal day.`, 'after half a normal day'],
      [`${low} is so close that a normal wiggle would hit it, so it gets its usual room, just short of a Bust.`, 'before a Bust'],
      [`${low} is too close for a bold plan, so it gets more room, almost down to a Crash.`, 'before a Crash'],
    ]);
    expect(says({ out: { is: 'far', line: line('low1', 190, FRIDAY) } })[0]).toBe("Friday's low ($190.00) is too far down, so it gets out just before a Bust.");
  });

  it('with no line near it, and when nobody can read the chart, it gets its usual room', () => {
    expect(says({ out: { is: 'usual' } })).toEqual(['No line of its chart is near, so it gets its usual room.', 'before a Bust']);
    expect(says({ chart: null, rests: null })).toEqual(['It gets its usual room.', 'before a Bust']);
  });

  it('says when that is much closer or much wider than usual', () => {
    const width = (style, outDays) => reasons({ style, outDays }).out.width;
    expect([width('balanced', 0.9), width('balanced', 0.81), width('balanced', 0.79), width('balanced', 0.65)]).toEqual(['', '', 'closer than usual', 'closer than usual']);
    expect([width('safe', 0.5), width('safe', 0.59), width('safe', 0.61), width('safe', 0.39)]).toEqual(['', '', 'wider than usual', 'closer than usual']);
    expect([width('bold', 1.4), width('bold', 1.45), width('bold', 1.1)]).toEqual(['', '', 'closer than usual']);
  });

  it('has the price as the plan shows it', () => expect(reasons({ plan: { out: '$190.10', bank: null } })).toMatchObject({ out: { price: '$190.10' }, bank: { price: null } }));
});

describe('where a plan banks', () => {
  const says = (o) => reasons(o).bank.line;

  it('goes for the bomb of its kind when nothing is in its way, or once it is past a line', () => {
    expect(['safe', 'balanced', 'bold'].map((style) => says({ style, bank: { is: 'clear' } }))).toEqual([
      'Nothing is in its way, so it goes for the first bomb, which is enough for a safe plan.', 'Nothing is in its way, so it goes for the second bomb, the Double Bagger.', 'Nothing is in its way, so it goes for the biggest bomb, the TenBagger.',
    ]);
    expect(says({ bank: { is: 'past', line: line('average50', 201.5) } })).toBe('It goes for the second bomb, the Double Bagger. First it has to get past its 50-day average ($201.50).');
    expect(says({ chart: null, rests: null, style: 'bold' })).toBe('It goes for the biggest bomb, the TenBagger.');
  });

  it('banks before a line that is in its way, sooner than usual', () => {
    const { bank } = reasons({ bank: { is: 'before', line: HIGH }, bankDays: 1, plan: { bankName: 'BaggerBomb' } });
    expect([bank.line, bank.width]).toEqual(['Its 20-day high ($204.50, Jan 11) is in its way, so it banks before that, at the BaggerBomb.', 'sooner than usual']);
    expect([{ is: 'clear' }, { is: 'past', line: HIGH }, null].map((why) => reasons({ bank: why }).bank.width)).toEqual(['', '', '']);
  });

  it('a plan that the player raised goes on to the next bomb, or runs to the close', () => {
    const raised = (bank) => reasons({ bank: { is: 'before', line: HIGH }, bankDays: 1, page: { live: { aims: { bank, out: 0.9, raised: true } } } }).bank;
    expect([raised(2).line, raised(2).width, raised(2).seen]).toEqual(['We raised it, so it goes on to the TenBagger.', '', 'It rose this far on 2 of its last 20 days.']); // 2 normal days are 4%, and the one it came with was 2%, on 5 days
    expect([raised(null).line, raised(null).width, raised(null).seen]).toEqual(['We raised it, so it runs to the close.', '', null]);
    expect(reasons({ bank: { is: 'clear' }, page: { live: { aims: { bank: 1.5, out: 0.9, raised: false } } } }).bank.line).toMatch(/^Nothing is in its way/);
  });
});

describe('how often the stock went that far', () => {
  it('counts the last 20 days that rose to the bank price, and those that fell to the get-out price', () => {
    const seen = (bankDays, outDays, more) => { const { bank, out } = reasons({ bankDays, outDays, ...more }); return [bank.seen, out.seen]; };
    expect(seen(1.5, 0.9)).toEqual(['It rose this far on 2 of its last 20 days.', 'It fell this far on 5 of its last 20 days.']); // up 3%, down 1.8%
    expect(seen(1, 1)).toEqual(['It rose this far on 5 of its last 20 days.', 'It fell this far on 5 of its last 20 days.']); // a day that went exactly that far counts
    expect(seen(1.01, 1.01)).toEqual(['It rose this far on 2 of its last 20 days.', 'It fell this far on 2 of its last 20 days.']);
    expect(seen(2.5, 1.6)).toEqual(['It rose this far on none of its last 20 days.', 'It fell this far on none of its last 20 days.']);
    expect(seen(1, 1, { stock: () => ({ normalDayPct: 3 }) })).toEqual(['It rose this far on 2 of its last 20 days.', 'It fell this far on 2 of its last 20 days.']);
  });

  it('says nothing about a chart that nobody can read', () => { const { bank, out } = reasons({ chart: null, rests: null }); expect([bank.seen, out.seen]).toEqual([null, null]); });
});

describe('the pattern behind the plan', () => {
  it('has its name, what it saw, why it is that bold, and who picked it', () => {
    expect(reasons({ style: 'bold', rests: 'newHigh' })).toMatchObject({
      pattern: { id: 'newHigh', name: 'New High', by: "Coach's pick", saw: 'It closed over its old high ($198.00) on Friday.', why: 'Bold, because a new high can fall back to the old one before it runs on.' }, none: null, also: 'Its chart also shows Pullback and Resume.',
    });
    expect(reasons({ chart: { ...CHART, there: ['pullback', 'newHigh', 'threeUp'] } }).also).toBe('Its chart also shows New High and All Three Up.');
    expect(reasons({ chart: { ...CHART, there: ['pullback'] } }).also).toBe('');
  });

  it('is the player\'s pick, or asked for, or signed, else the coach\'s', () => {
    const by = (o) => reasons(o).pattern.by, free = { free: true }, signed = { symbol: 'GEV' };
    expect([by({}), by({ changed: true }), by({ signed }), by({ signed, changed: true }), by({ signed: { symbol: 'NRG' } })]).toEqual(["Coach's pick", 'your pick', 'as you signed it', 'your pick', "Coach's pick"]);
    expect([by({ page: free }), by({ page: free, cameAs: () => 'safe' }), by({ page: free, cameAs: () => 'safe', state: { styles: { GEV: [] } } }), by({ page: free, cameAs: () => 'safe', state: { styles: { GEV: [{ style: 'balanced' }] } } })]).toEqual(["Coach's pick", 'for your question', 'for your question', "Coach's pick"]);
    expect(by({ cameAs: () => 'safe' })).toBe("Coach's pick"); // a stock of ours is changed by a word, never by a question
  });

  it('a chart without one of its kind says so, why it plays that way all the same, and what is there instead', () => {
    const none = (o) => { const { pattern, none: n, also } = reasons({ rests: null, style: 'safe', ...o }); return [pattern, n, also]; };
    expect(none({})).toEqual([null, { title: 'No safe pattern on its chart today', line: "It plays Safe because Coach's push is Standard.", others: 'Its chart does show Pullback and Resume and New High.' }, '']);
    expect(none({ chart: { ...CHART, there: [] } })[1].others).toBe('');
    expect([none({ loadout: { push: 'measured' } }), none({ changed: true }), none({ signed: { symbol: 'GEV' } }), none({ page: { free: true }, cameAs: () => 'bold' })].map(([, n]) => n.line)).toEqual([
      "It plays Safe because Coach's push is Measured.", 'It plays Safe because you said so.', 'It plays Safe because you signed it that way.', 'It plays Safe because you asked for that.',
    ]);
  });

  it('a chart that nobody can read has none, and the plan says that nobody has read it', () => {
    expect(reasons({ chart: null, rests: 'pullback' })).toMatchObject({ pattern: null, also: '', none: { title: 'Nobody has read its chart yet', line: "It plays Balanced because Coach's push is Standard.", others: '' } });
  });
});

describe('what a safe plan watches', () => {
  const watch = (o) => reasons({ style: 'safe', ...o }).watch;

  it('only a safe one watches anything', () => expect(['balanced', 'bold'].map((style) => reasons({ style }).watch)).toEqual([null, null]));

  it('SPY and the fund of its sector, each with the price at which the plan leaves and the way it has come', () => {
    expect(watch()).toEqual({
      line: 'It leaves as soon as one of them falls 0.7 of a normal day.',
      funds: [
        // from 600 over 612 to 606, and the plan leaves at 594: the box is 18 dollars high
        { symbol: 'SPY', name: 'The whole market', leaves: 'leaves at $594.00', now: '', way: 0, turned: false, line: { path: 'M0 66.7L50 0L100 33.3', at: 100 } },
        { symbol: 'XLI', name: 'Industrials', leaves: 'leaves at $99.30', now: '', way: 0, turned: false, line: { path: 'M0 0L50 0L100 0', at: 100 } },
      ],
    });
  });

  it('while the day is on, its move today is the last piece of the way', () => {
    const [spy, xli] = watch({ watched: () => [{ ...WATCHED[0], pct: -2 }, { ...WATCHED[1], pct: 0.04 }] }).funds; // 606 less 2% is 593.88, a hair under the price it leaves at
    expect([spy.now, spy.way, spy.line]).toEqual(['\u22122.0%', -1, { path: 'M0 66.2L33.3 0L66.7 33.1L100 100', at: 99.3 }]);
    expect([xli.now, xli.way, xli.line.path]).toEqual(['0.0%', 0, 'M0 5.4L33.3 5.4L66.7 5.4L100 0']);
  });

  it('says which of them has turned, also once the plan has left for it', () => {
    expect(watch({ turned: () => 'XLI' }).funds.map((f) => [f.turned, f.leaves])).toEqual([[false, 'leaves at $594.00'], [true, 'left at $99.30']]);
    const live = { aims: { bank: 1, out: 0.5, raised: false }, end: { why: 'watch', by: 'SPY', seen: Date.parse('2027-01-20T16:30:00Z') } }, left = watch({ page: { live } });
    expect([left.line, left.funds.map((f) => [f.turned, f.leaves])]).toEqual(['SPY turned down, so the plan left at 11:30 AM.', [[true, 'left at $594.00'], [false, 'leaves at $99.30']]]);
    expect(watch({ page: { live: { ...live, end: { why: 'out', seen: live.end.seen } } } }).line).toBe('It leaves as soon as one of them falls 0.7 of a normal day.');
  });

  it('only the last 20 closes are drawn', () => {
    const long = fund('SPY', [1000, ...Array(20).fill(600)]);
    expect(watch({ chart: { ...CHART, spy: long } }).funds[0].line.path).toBe(`M0 0${Array.from({ length: 19 }, (_, k) => `L${Math.round(((k + 1) / 19) * 1000) / 10} 0`).join('')}`);
  });

  it('a fund without prices has no way to draw, and a day whose close nobody knows yet no price to leave at', () => {
    const unknown = watch({ chart: { ...CHART, spy: null, fund: fund('XLI', [100]) }, watched: () => WATCHED.map((f) => ({ ...f, turnsAt: null, lastClose: null })) }).funds;
    expect(unknown.map((f) => [f.leaves, f.line])).toEqual([['', null], ['', null]]);
    expect(watch({ watched: () => [{ ...WATCHED[0], turnsAt: null }, WATCHED[1]] }).funds[0]).toMatchObject({ leaves: '', line: { path: 'M0 100L50 0L100 50', at: null } });
    expect(watch({ chart: { ...CHART, spy: fund('SPY', [612, 594]) } }).funds[0].line.path).toBe('M0 0L100 100'); // two closes are a way already
    expect(watch({ chart: null, rests: null }).funds.map((f) => [f.leaves, f.line])).toEqual([['leaves at $594.00', null], ['leaves at $99.30', null]]);
  });
});

it('a stock without a plan, and a plan without a price, have no reasons', () => {
  const facts = { chartOn: () => CHART };
  expect([reasonsOf(facts, { symbol: 'GEV', plan: null }, false), reasonsOf(facts, { symbol: 'GEV', plan: { style: 'bold', unpriced: true } }, false)]).toEqual([null, null]);
});

it('asks about the plan\'s own stock, style, start and day', () => {
  const asked = [], note = (name, answer) => (...args) => { asked.push([name, ...args]); return answer; };
  reasons({ style: 'safe', page: { planDay: 3, start: 210 }, chartOn: note('chart', CHART), patternOn: note('pattern', null), leans: note('leans', { bank: { days: 1, why: null }, out: { days: 0.5, why: null } }), watched: note('watched', WATCHED), turned: note('turned', null) });
  expect(asked).toEqual([['chart', 'GEV', 3], ['pattern', 'GEV', 'safe', 3], ['leans', 'GEV', { style: 'safe', start: 210, day: 3 }], ['watched', 'GEV', 3], ['turned', 'GEV', 3], ['turned', 'GEV', 3]]);
});
