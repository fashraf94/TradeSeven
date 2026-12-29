// src/components/CommandCenter/hub/monitorCalendarModel.test.js
//
// Monitoring in tabs — what the Calendar says of its months and days (monitorCalendarModel.js), on the server's own answers as an invited player
// is sent them. The sentences are typed out here from the approved pages, never taken from the words file.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { calendarOf, calendarSlidesOf, chosenDay, chosenEvent, KINDS, monthSlideOf, shownAt, SHOWN, switched } from './monitorCalendarModel';
import { agentOf } from './monitorCopy';
import { mindOf } from './monitorModel';

const { worlds: W, answers: A } = await readWorlds(service, net);
const NAMES = Object.keys(W);
const STOCK = 'Quanta Services';
const SHADOW = agentOf('Shadow');
const of = (world, agent = SHADOW) => calendarOf({ ...world, agent });
/** The same example with other facts: for a rule none of the examples meets. */
const changed = (name, over, more = {}) => ({ ...W[name], ...more, panel: { ...W[name].panel, ...over } });
/** The same example with one day of its calendar changed, found by its code and its company, or taken away. */
const withDay = (name, code, over, symbol = null) => {
  const { calendar } = W[name].panel;
  const days = calendar.days.flatMap((d) => (d.code !== code || d.symbol !== symbol ? [d] : over === null ? [] : [{ ...d, ...over }]));
  return changed(name, { calendar: { ...calendar, days } });
};
/** The same example with its days put another way: moved, taken away or added to. */
const withDays = (name, change) => { const { calendar } = W[name].panel; return changed(name, { calendar: { ...calendar, days: change(calendar.days).toSorted((a, b) => a.day.localeCompare(b.day)) } }); };
const slideOf = (world, month, shown = SHOWN) => monthSlideOf(of(world), month, shown);
/** What the box says once a day is pressed: its date line, and each of its things as it reads. */
const read = ({ lead, text }) => [lead, text].filter(Boolean).join(' ');
const reads = ({ title, lines, read: what }) => [title, ...lines.map(read), ...(what ? [read(what)] : [])].join(' ');
const says = (world, day) => { const { told } = slideOf(world, day.slice(0, 7), chosenDay(SHOWN, day)); return told.day === day ? told.events.map(reads) : null; };
const footsOf = (world, month, shown) => slideOf(world, month, shown).foot.map(read);

describe('the months', () => {
  it('one a slide, from the first day that was sent to the last, by whole names, and on a phone the short ones', () => {
    const calendar = of(W.weeks);
    expect(calendar.months).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04']);
    expect(calendarSlidesOf(calendar, { isPhone: false }).map((one) => [one.id, one.name, one.shown])).toEqual([['2026-12', 'December', 'December'], ['2027-01', 'January', 'January'], ['2027-02', 'February', 'February'], ['2027-03', 'March', 'March'], ['2027-04', 'April', 'April']]);
    expect(calendarSlidesOf(calendar, { isPhone: true }).map((one) => [one.name, one.shown])).toEqual([['December', 'Dec'], ['January', 'Jan'], ['February', 'Feb'], ['March', 'Mar'], ['April', 'Apr']]);
  });
  it('it opens on today\'s, or on the next one in the last seven days of it, as long as there is one', () => {
    const at = (today, to) => { const { calendar } = W.quiet.panel; return of(changed('quiet', { calendar: { ...calendar, to: to ?? calendar.to } }, { today })).home; };
    expect([at('2026-12-22'), at('2026-12-24'), at('2026-12-25'), at('2026-12-31'), at('2027-01-01'), at('2027-02-21'), at('2027-02-22')]).toEqual(['2026-12', '2026-12', '2027-01', '2027-01', '2027-01', '2027-02', '2027-03']);
    expect(at('2026-12-31', '2026-12-31')).toBe('2026-12');
    // a page that stood open past the last day it was sent
    expect(at('2027-06-02')).toBe('2027-03');
  });
  it('a month\'s days stand on their own weekdays, in weeks that begin on a Sunday', () => {
    for (let n = 0; n < 48; n += 1) {
      const first = new Date(Date.UTC(2026, n, 1));
      const month = first.toISOString().slice(0, 7);
      const { calendar } = W.quiet.panel;
      const slide = monthSlideOf({ ...of(W.quiet), to: calendar.to }, month, SHOWN);
      const count = new Date(Date.UTC(2026, n + 1, 0)).getUTCDate();
      expect([month, slide.lead, slide.days.length, slide.rows]).toEqual([month, first.getUTCDay(), count, Math.ceil((first.getUTCDay() + count) / 7)]);
      expect(slide.days.map((d) => d.isWeekend)).toEqual(Array.from({ length: count }, (_, i) => [0, 6].includes((first.getUTCDay() + i) % 7)));
      expect(slide.weekdays).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
      expect(slide.title).toBe(`${first.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${first.getUTCFullYear()}`);
    }
  });
  it('a day before today, today, and a day past the last one sent', () => {
    const { days } = slideOf(W.quiet, '2026-12');
    expect(days.filter((d) => d.isToday).map((d) => d.day)).toEqual(['2026-12-31']);
    expect(days.filter((d) => d.isPast)).toHaveLength(30);
    expect(slideOf(changed('quiet', { calendar: { ...W.quiet.panel.calendar, to: '2027-03-28' } }), '2027-03').days.filter((d) => d.isOut).map((d) => d.day)).toEqual(['2027-03-29', '2027-03-30', '2027-03-31']);
  });
  it('a calendar that could not be read is none, never an empty one', () => {
    expect(of(W.not_read)).toBeNull();
  });
  it('a day\'s marks are its kinds, one of each; two companies around it, alone on a day, are two; and the stock\'s own report day is the one that is lit', () => {
    const both = (day) => withDays('quiet', (days) => days.map((d) => (['ETN', 'DUK'].includes(d.symbol) ? { ...d, day } : d)));
    const marks = (day) => slideOf(both(day), '2027-01').days.find((d) => d.day === day).marks;
    expect([marks('2027-01-08'), marks('2027-01-12')]).toEqual([['economy', 'around'], ['around', 'around']]);
    expect(['2027-01', '2027-02'].map((month) => slideOf(W.quiet, month).days.filter((d) => d.isReport).map((d) => d.day))).toEqual([[], ['2027-02-19']]);
    // How many it has with every kind on is known whatever is switched off.
    const at8 = (shown) => { const { marks: drawn, most } = slideOf(both('2027-01-08'), '2027-01', shown).days[7]; return [drawn, most]; };
    expect([at8(SHOWN), at8(switched(SHOWN, 'around')), at8(switched(switched(SHOWN, 'around'), 'economy'))]).toEqual([[['economy', 'around'], 2], [['economy'], 2], [[], 2]]);
  });
  it('a kind or a code this build does not know, of a newer server, is left out: no day of it, and nothing else moves', () => {
    const NEW = [['plan', 'a_new_one'], ['economy', 'retail_sales'], ['company', 'dividend'], ['around', 'split'], ['a_new_kind', 'report']].map(([kind, code]) => ({ ...W.quiet.panel.calendar.days[0], day: '2027-01-12', kind, code }));
    const newer = withDays('quiet', (days) => [...days, ...NEW]);
    expect([of(newer).events, slideOf(newer, '2027-01').days.find((d) => d.day === '2027-01-12').label]).toEqual([of(W.quiet).events, null]);
  });
});

describe('what a day says', () => {
  it('the plan\'s own: the follow, the first check to come, a later one, and what a check found', () => {
    expect(says(W.quiet, '2026-12-22')).toEqual(['You followed this plan. The price line starts here.']);
    expect(says(W.before_on, '2026-12-30')).toEqual(['Shadow\'s first check It reads the headlines, the prices and the report calendar.']);
    expect(says(W.quiet, '2027-01-07')).toEqual(['Shadow checks your plan. It reads the headlines, the prices and the report calendar.']);
    expect(says(W.quiet, '2026-12-30')).toEqual(['Shadow\'s first check Nothing is going wrong. What it read 6 headlines · 5 nights of prices · the report calendar']);
    expect(says(W.read_through, '2026-12-30')).toEqual(['Shadow\'s first check There is news that touches the idea. Nothing is going wrong. What it read 6 headlines · 5 nights of prices · the report calendar']);
    expect(says(W.strained, '2026-12-30')[0]).toContain('Something counts against the idea. It is your call.');
    expect(says(W.gap, '2026-12-30')).toEqual(['Shadow\'s first check This check could not read everything. Nothing has changed. What it read no headlines · 5 nights of prices · the report calendar']);
  });
  it('the price line starts on the day of the follow only when its first close is that day\'s', () => {
    for (const price of [{ ...W.quiet.panel.price, from: '2026-12-21' }, { state: 'withheld', why: 'split_since' }, { state: 'withheld', why: 'starts_later' }, null]) expect(says(changed('quiet', { price }), '2026-12-22')).toEqual(['You followed this plan.']);
  });
  it('without a name the agent has the hub\'s own words', () => {
    const { told } = monthSlideOf(of(W.quiet, agentOf(null)), '2027-01', chosenDay(SHOWN, '2027-01-07'));
    expect(told.events.map(reads)).toEqual(['Your agent checks your plan. It reads the headlines, the prices and the report calendar.']);
  });
  it('five weeks of checks: the first by its name only when no older one was left out, and what was read on the newest alone', () => {
    expect(['2026-12-30', '2027-01-07', '2027-01-19', '2027-01-25'].map((day) => says(W.weeks, day)[0])).toEqual([
      'Shadow\'s first check Nothing is going wrong.', `Shadow checked ${STOCK} There is news that touches the idea. Nothing is going wrong.`,
      // a quiet check after one that had something against the idea: whether the plan was still strained that day is not known here
      `Shadow checked ${STOCK} Nothing touched the idea.`, `Shadow checked ${STOCK} Nothing is going wrong. What it read 9 headlines · 4 nights of prices · the report calendar`,
    ]);
    const older = { ...W.weeks.panel.earlier, more: true };
    expect(says(changed('weeks', { earlier: older }), '2026-12-30')).toEqual([`Shadow checked ${STOCK} Nothing is going wrong.`]);
    expect(says(changed('weeks', { earlier: null }), '2026-12-30')).toEqual([`Shadow checked ${STOCK} Nothing is going wrong.`]);
  });
  it('without the day of the follow no check is called the first, and an older one says no more than what it found', () => {
    expect(says(withDay('quiet', 'followed', null), '2026-12-30')).toEqual([`Shadow checked ${STOCK} Nothing is going wrong. What it read 6 headlines · 5 nights of prices · the report calendar`]);
    // Whether the plan was strained before the calendar's first day is not known.
    expect(says(withDay('weeks', 'followed', null), '2026-12-30')).toEqual([`Shadow checked ${STOCK} Nothing touched the idea.`]);
  });
  it('what a check read is said in its own counts: a list that was cut by "more than", and a part it did not read not at all', () => {
    const readWith = (over) => says(changed('quiet', { update: { ...W.quiet.panel.update, read: { ...W.quiet.panel.update.read, ...over } } }), '2026-12-30')[0].split('What it read ')[1];
    expect([{ headlines: 20, headlinesCut: true }, { priceNights: 0 }, { reportCalendar: false }, { priceNights: 1 }].map(readWith)).toEqual([
      'more than 20 headlines · 5 nights of prices · the report calendar', '6 headlines · the report calendar', '6 headlines · 5 nights of prices', '6 headlines · 1 night of prices · the report calendar',
    ]);
  });
  it('a plan that ended after its last check: that day keeps what the check found, not what the plan was then', () => {
    const over = { ended: { by: 'player', reason: 'player_stopped', day: '2027-01-04', words: 'Jan 4' } };
    // Also when the check's day in the panel is the day it ended.
    for (const check of [W.strained_calm.panel.check, { ...W.strained_calm.panel.check, day: '2027-01-04' }]) {
      const [said] = says(changed('strained_calm', { ...over, check }), '2026-12-31');
      expect([said.includes('Nothing touched the idea.'), /strained/i.test(said)]).toEqual([true, false]);
    }
  });
  it('a plan that is strained now: its newest quiet check says so, and no older one says that nothing goes wrong', () => {
    expect(says(W.strained_calm, '2026-12-31')[0]).toContain('Checked Thu Dec 31. Nothing new. Still strained.');
    const { days } = W.notes_older.panel.calendar;
    const checks = days.filter((d) => d.code.startsWith('check_')).map((d) => says(W.notes_older, d.day)[0]);
    expect(checks).toHaveLength(14);
    expect(checks[0]).toContain('Something counts against the idea. It is your call.');
    expect(checks.slice(1, -1).every((line) => line.includes('Nothing touched the idea.'))).toBe(true);
    expect(checks.at(-1)).toContain('Nothing new. Still strained.');
    // news that touches the idea, on a plan that is strained: the head's own words, now; before that, the row's
    const news = (over) => withDay('strained_calm', 'check_quiet', { code: 'check_read_through', ...over });
    expect(says(news(), '2026-12-31')[0]).toContain('Something counts against the idea. It is your call.');
    const passed = withDay('weeks', 'check_quiet', { code: 'check_read_through' });
    expect(says(passed, '2027-01-19')[0]).toBe(`Shadow checked ${STOCK} Checked Jan 19 · something to read`);
    for (const line of [...checks, ...says(news(), '2026-12-31')]) expect(line).not.toContain('Nothing is going wrong');
  });
  it('a newest check of another day than the plan\'s last one, which no answer of the server has, says only what it found', () => {
    const { check } = W.strained_calm.panel;
    const at = (day) => says(changed('strained_calm', { check: { ...check, day } }), '2026-12-31')[0];
    expect([at(check.day), at('2027-01-04')].map((line) => ['Still strained.', 'Nothing touched the idea.'].filter((words) => line.includes(words)))).toEqual([['Still strained.'], ['Nothing touched the idea.']]);
  });
  it('the newest check is the plan\'s last one: a check that left no update does not lend its state to an older day', () => {
    // the plan's last check was on Jan 4, and what is stored is only the one of Dec 30
    expect(W.silent.panel.check.day).toBe('2027-01-04');
    expect(says(W.silent, '2027-01-04')).toEqual([`Shadow checked ${STOCK} Nothing is going wrong.`]);
    expect(says(W.silent, '2026-12-30')[0]).toContain('Nothing is going wrong.');
  });
  it('how a plan ended, once on its day, with what the check that ended it read', () => {
    expect(says(W.ended_test, '2026-12-30')).toEqual(['The plan ended. What would prove the idea wrong has happened. What it read 6 headlines · 5 nights of prices · the report calendar']);
    expect(says(W.ended_player, '2026-12-31')).toEqual([`You stopped following ${STOCK}.`]);
    expect(of(W.ended_test).events.filter((e) => e.word === 'Plan ended')).toHaveLength(1);
  });
  it('the plan\'s own test: its answer today, before that day when it will be, and after it when it was due', () => {
    const at = (today) => says({ ...W.test_date, today }, '2027-01-29').find((line) => line.startsWith('The plan\'s test'));
    expect([at('2027-01-28'), at('2027-01-29'), at('2027-01-30')]).toEqual(['The plan\'s test Answer by Fri Jan 29', 'The plan\'s test The plan\'s own test has its answer today.', 'The plan\'s test Its answer was due Fri Jan 29.']);
  });
  it('the stock\'s own report: a check after it is said only when one is set, and nothing takes its place', () => {
    expect(says(W.quiet, '2027-02-19')).toEqual([`${STOCK} reports Shadow is set to check your plan after it.`]);
    expect(says(withDay('quiet', 'report', { afterCheck: false }, 'PWR'), '2027-02-19')).toEqual([`${STOCK} reports`]);
    // a report due today counts too
    expect(says({ ...W.quiet, today: '2027-02-19' }, '2027-02-19')).toEqual([`${STOCK} reports Shadow is set to check your plan after it.`]);
  });
  it('a company around it: what to listen for, by how it is linked, and never a word of a check after it', () => {
    expect([says(W.quiet, '2027-01-29'), says(W.quiet, '2027-02-09')]).toEqual([
      [`Eaton reports It is a supplier of ${STOCK}. Listen for: whether its orders are growing or slowing.`], [`Duke Energy reports It is a customer of ${STOCK}. Listen for: whether it plans to spend more or less.`],
    ]);
    expect(W.quiet.panel.calendar.days.find((d) => d.symbol === 'ETN').afterCheck).toBe(true);
    expect(says(W.reports_timed, '2027-02-19')[1]).toBe(`MasTec reports It competes with ${STOCK}. Listen for: whether it is winning more business.`);
    // a link the server has not said, or a new one: the company alone
    for (const relation of [null, 'partner']) expect(says(withDay('quiet', 'report', { relation }, 'ETN'), '2027-01-29')).toEqual(['Eaton reports']);
  });
  it('a known time of day stands in the report\'s own title, before the open or after the close', () => {
    expect([says(W.reports_timed, '2027-02-19')[0], says(W.reports_timed, '2027-01-29')[0]]).toEqual([
      `${STOCK} reports before the market opens. Shadow is set to check your plan after it.`, `Eaton reports after the market closes. It is a supplier of ${STOCK}. Listen for: whether its orders are growing or slowing.`,
    ]);
  });
  it('the economy\'s days, and a day without a market by its holiday\'s name', () => {
    expect(['2027-01-08', '2027-01-13', '2027-01-27', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2026-12-25'].map((day) => says(W.quiet, day)[0])).toEqual([
      'Jobs report How many jobs were added last month. It can move the whole market.', 'Price report (CPI) How fast prices are rising. It can move the whole market.', 'The Fed decides on rates What it costs to borrow money. It can move the whole market.',
      'Market closed New Year\'s Day', 'Market closed Martin Luther King Jr. Day', 'Market closed Presidents\' Day', 'Market closed Good Friday', 'Market closed Christmas',
    ]);
    // a holiday this build has no name for is a closed day all the same
    expect(says(withDay('quiet', 'christmas', { code: 'a_new_one' }), '2026-12-25')).toEqual(['Market closed']);
  });
  it('how far a day is: today, ahead, and behind', () => {
    const when = (today) => slideOf({ ...W.quiet, today }, '2027-01', chosenDay(SHOWN, '2027-01-07')).told.when;
    expect([when('2027-01-07'), when('2027-01-06'), when('2026-12-31'), when('2027-01-08'), when('2027-01-20')]).toEqual(['today', 'in 1 day', 'in 7 days', '1 day ago', '13 days ago']);
  });
  it('an expected date is said of the reports the server says it of, and of no other day', () => {
    expect(of(W.quiet).events.filter((e) => e.isExpected).map((e) => e.day)).toEqual(W.quiet.panel.calendar.days.filter((d) => d.expected).map((d) => d.day));
    expect(of(W.quiet).events.filter((e) => e.isExpected).map((e) => e.word)).toEqual(['Eaton', 'Duke Energy', 'Report day']);
    expect(of(withDay('quiet', 'report', { expected: false }, 'PWR')).events.filter((e) => e.isExpected)).toHaveLength(2);
  });
});

describe('which day is chosen', () => {
  const told = (world, month, shown) => { const slide = slideOf(world, month, shown); return slide.told && [slide.told.day, slide.told.events[slide.told.at].word]; };
  it('the stock\'s report to come, else the next thing, else the last one that was; a closed day only alone', () => {
    expect([told(W.quiet, '2026-12'), told(W.quiet, '2027-01'), told(W.quiet, '2027-02'), told(W.weeks, '2026-12')]).toEqual([['2026-12-30', 'First check'], ['2027-01-07', 'Check'], ['2027-02-19', 'Report day'], ['2026-12-30', 'First check']]);
    const alone = changed('quiet', { calendar: { ...W.quiet.panel.calendar, days: W.quiet.panel.calendar.days.filter((d) => d.kind === 'closed') } });
    expect(told(alone, '2027-01')).toEqual(['2027-01-01', 'Closed']);
    // What falls on today is still to come.
    expect(told({ ...W.quiet, today: '2027-01-07' }, '2027-01')).toEqual(['2027-01-07', 'Check']);
  });
  it('a press keeps the day of its month, and a kind that is switched off takes its days away', () => {
    const at8 = chosenDay(chosenDay(SHOWN, '2027-01-08'), '2027-02-05');
    expect([told(W.quiet, '2027-01', at8), told(W.quiet, '2027-02', at8)]).toEqual([['2027-01-08', 'Jobs report'], ['2027-02-05', 'Jobs report']]);
    const off = switched(at8, 'economy');
    expect([told(W.quiet, '2027-01', off), told(W.quiet, '2027-02', off)]).toEqual([['2027-01-07', 'Check'], ['2027-02-19', 'Report day']]);
    expect(slideOf(W.quiet, '2027-01', off).days.flatMap((d) => d.marks)).toEqual(['closed', 'plan', 'closed', 'around']);
    // on again: the day the player had chosen is there
    expect(told(W.quiet, '2027-01', switched(off, 'economy'))).toEqual(['2027-01-08', 'Jobs report']);
  });
  it('of two things on a day the one that matters most is said first, and the player can ask for the other', () => {
    const day = '2027-01-08';
    const at = (shown) => { const slide = slideOf(W.weeks, '2027-01', shown); return [slide.told.events.map((e) => e.word), slide.told.at]; };
    expect(at(chosenDay(SHOWN, day))).toEqual([['Check', 'Jobs report'], 0]);
    const other = of(W.weeks).events.find((e) => e.day === day && e.kind === 'economy');
    expect(at(chosenEvent(chosenDay(SHOWN, day), other))).toEqual([['Check', 'Jobs report'], 1]);
    // the company's own report before one around it
    expect(slideOf(W.reports_timed, '2027-02').told.events.map((e) => e.word)).toEqual(['Report day', 'MasTec']);
    // and before the check of that day; the day's name read aloud has every one of its things
    expect(slideOf(withDay('quiet', 'next_check', { day: '2027-02-19' }), '2027-02').told.events.map((e) => e.word)).toEqual(['Report day', 'Check']);
    expect(slideOf(withDay('quiet', 'next_check', { day }), '2027-01').days.find((d) => d.day === day).label).toBe('Fri Jan 8: Shadow checks your plan, Jobs report');
  });
  it('a word beside the agent leads to its own report, whatever was switched off', () => {
    const word = (id) => mindOf(W.reports_timed).find((one) => one.id === id).to;
    const off = switched(switched(chosenDay(SHOWN, '2027-01-08'), 'around'), 'company');
    expect([told(W.reports_timed, '2027-02', shownAt(off, word('report'))), told(W.reports_timed, '2027-01', shownAt(off, word('around')))]).toEqual([['2027-02-19', 'Report day'], ['2027-01-29', 'Eaton']]);
    expect(shownAt(off, word('report')).off).toEqual([]);
    // the other company of that day, once a word leads to it
    expect(told(W.reports_timed, '2027-02', shownAt(SHOWN, { day: '2027-02-19', key: '2027-02-19 report MTZ' }))).toEqual(['2027-02-19', 'MasTec']);
  });
});

describe('a month with nothing on it', () => {
  const EMPTY = `Nothing on the calendar for ${STOCK} this month. Quiet months are normal.`;
  const none = (calendar = {}) => changed('quiet', { calendar: { ...W.quiet.panel.calendar, days: [], ...calendar } });
  it('says so when its reports were read, and only then', () => {
    expect([slideOf(none(), '2027-01').empty, slideOf(none(), '2027-01').told]).toEqual([EMPTY, null]);
    // the nightly read reaches to Mar 23, and the months to Mar 31
    expect(W.quiet.panel.calendar.reports.through).toBe('2027-03-23');
    expect(slideOf(none(), '2027-03').empty).toBeNull();
    // up to the last day that was sent is enough
    expect(slideOf(none({ to: '2027-03-23' }), '2027-03').empty).toBe(EMPTY);
    expect(slideOf(none({ reports: { by: null, readOn: null, through: null } }), '2027-01').empty).toBeNull();
  });
  it('a month is not quiet for a day about the stock that has no words here; one of the economy changes nothing', () => {
    const [day] = W.quiet.panel.calendar.days;
    const at = (kind, code) => ['2027-01', '2027-02'].map((month) => slideOf(none({ days: [{ ...day, day: '2027-01-12', kind, code }] }), month).empty);
    for (const [kind, code] of [['company', 'dividend'], ['around', 'split'], ['plan', 'a_new_one'], ['a_new_kind', 'report']]) expect(at(kind, code), `${kind} ${code}`).toEqual([null, EMPTY]);
    expect(at('economy', 'retail_sales')).toEqual([EMPTY, EMPTY]);
  });
  it('a kind that is switched off empties no month: then the box has the month\'s name alone', () => {
    const off = KINDS.reduce(switched, SHOWN);
    const world = changed('quiet', { calendar: { ...W.quiet.panel.calendar, days: W.quiet.panel.calendar.days.filter((d) => d.kind !== 'closed') } });
    expect([slideOf(world, '2027-01', off).told, slideOf(world, '2027-01', off).empty]).toEqual([null, null]);
    // of a month that holds the economy's days alone, nothing of the plan or the stock is hidden
    const quiet = changed('quiet', { calendar: { ...W.quiet.panel.calendar, days: W.quiet.panel.calendar.days.filter((d) => d.kind === 'economy') } });
    expect(slideOf(quiet, '2027-01', switched(SHOWN, 'economy')).empty).toBe(EMPTY);
  });
  it('the room under a month is the same whichever kinds are on: nothing moves when one is pressed', () => {
    for (const kind of KINDS) expect(slideOf(W.quiet, '2027-01', switched(SHOWN, kind)).room, kind).toEqual(slideOf(W.quiet, '2027-01').room);
  });
});

describe('the companies whose next report has no day', () => {
  it('from this month on, whichever day is chosen, with their names joined; a company no calendar lists says that instead', () => {
    expect(['2026-12', '2027-01', '2027-03'].map((month) => footsOf(W.quiet, month))).toEqual([['MasTec No report date published yet'], ['MasTec No report date published yet'], ['MasTec No report date published yet']]);
    expect(footsOf({ ...W.quiet, today: '2027-01-02' }, '2026-12')).toEqual([]);
    expect(footsOf(W.reports_missing, '2027-01')).toEqual(['Eaton, MasTec No report date published yet', 'No report calendar lists Prysmian.']);
    expect(footsOf(W.reports_missing, '2027-01', chosenDay(SHOWN, '2027-01-08'))).toHaveLength(2);
    expect(footsOf(W.reports_timed, '2027-01')).toEqual([]);
    // One name is told from several: only several may be cut where the row is narrow.
    expect([W.reports_missing, W.quiet].map((world) => slideOf(world, '2027-01').foot[0].isSeveral)).toEqual([true, false]);
  });
  it('while the research alone, or the research with the nightly read, knows the dates, nothing is said of what was published: only that it was not read so far', () => {
    for (const name of ['before_off', 'reports_unread', 'no_report_known']) expect(footsOf(W[name], '2027-01'), name).toEqual(['Report dates further ahead are not read yet.']);
    expect(['before_off', 'reports_unread', 'no_report_known'].map((name) => W[name].panel.calendar.reports.by)).toEqual(['research', 'both', 'both']);
  });
  it('of one without a day for a reason, or by a reader, that has no words here, nothing is said; the others keep their line', () => {
    const { calendar } = W.reports_missing.panel;
    const foot = (over, by = calendar.reports.by) => footsOf(changed('reports_missing', { calendar: { ...calendar, reports: { ...calendar.reports, by }, noDate: calendar.noDate.map((one) => (one.symbol === over.symbol ? { ...one, ...over } : one)) } }), '2027-01');
    expect([calendar.reports.by, foot({})]).toEqual(['nightly', ['Eaton, MasTec No report date published yet', 'No report calendar lists Prysmian.']]);
    expect(foot({ symbol: 'ETN', why: 'a_new_one' })).toEqual(['MasTec No report date published yet', 'No report calendar lists Prysmian.']);
    expect(foot({}, 'a_new_one')).toEqual(['No report calendar lists Prysmian.']);
  });
  it('they go with their own kind: the stock\'s with the stock, the others with the companies around it', () => {
    expect(W.no_report_date.panel.calendar.noDate.map((d) => d.symbol)).toEqual(['PWR', 'MTZ']);
    const at = (...kinds) => footsOf(W.no_report_date, '2027-01', kinds.reduce(switched, SHOWN));
    expect([at(), at('around'), at('company'), at('around', 'company'), at('economy', 'plan')]).toEqual([
      [`${STOCK}, MasTec No report date published yet`], [`${STOCK} No report date published yet`], ['MasTec No report date published yet'], [], [`${STOCK}, MasTec No report date published yet`],
    ]);
    // the box keeps the room of all of them
    expect(slideOf(W.no_report_date, '2027-01', switched(switched(SHOWN, 'around'), 'company')).room.foot).toHaveLength(1);
  });
});

describe('every example, every month, every day', () => {
  it.each(NAMES.filter((name) => W[name].panel.calendar !== null))('%s: every day that was sent is there once, says something whole, and is read aloud with its date', (name) => {
    const calendar = of(W[name]);
    const shown = calendar.months.map((month) => monthSlideOf(calendar, month, SHOWN));
    const events = shown.flatMap((slide) => slide.days.flatMap((d) => d.events));
    const sent = W[name].panel.calendar.days;
    // the end of a plan and the check that ended it are one thing
    const ends = sent.filter((d) => d.code === 'ended' && sent.some((c) => c.code === 'check_wrong_if' && c.day === d.day)).length;
    expect(events).toHaveLength(sent.length - ends);
    expect(new Set(events.map((e) => e.key)).size).toBe(events.length);
    for (const slide of shown) {
      expect(slide.room.told.map((one) => one.events[one.at].key).sort()).toEqual(slide.days.flatMap((d) => d.events.map((e) => e.key)).sort());
      for (const d of slide.days) {
        expect(d.label === null).toBe(d.events.length === 0);
        if (d.label) expect(d.label).toMatch(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) [A-Z][a-z]{2} \d{1,2}: [^.]+(?:\.[^.]+)*$/);
        expect(d.marks.length).toBeLessThanOrEqual(Math.max(2, new Set(d.events.map((e) => e.kind)).size));
      }
    }
    for (const e of events) for (const text of [e.word, e.title, ...e.lines.map(read), ...(e.read ? [read(e.read)] : [])]) expect(text, e.key).not.toMatch(/undefined|null|NaN|\[object|^\s|\s$|\s{2}|\.\.|^$/);
  });
  it('after a press the calendar is the same but for what the press changed', () => {
    for (const { panel } of [A.asked, A.marked, A.kept]) expect(calendarOf({ ...W.quiet, panel, agent: SHADOW }).events.length).toBe(of(W.quiet).events.length);
    expect(calendarOf({ ...W.quiet, panel: A.stopped.panel, agent: SHADOW }).events.find((e) => e.word === 'Plan ended').title).toBe(`You stopped following ${STOCK}.`);
  });
});
