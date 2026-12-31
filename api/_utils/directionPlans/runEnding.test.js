// api/_utils/directionPlans/runEnding.test.js
//
// HOW A RUN ENDED, BY ONE SHORT CODE (run.js RUN_ENDINGS). The plan thread's go of 24 Dec 2026, Part 4, item 3: "One short
// code for how a run ended, from a closed list built on the reasons in `directionPlans/lines.js`. Named in the allowlist.
// No new words."
//
// WHAT A SCREEN MAY LEAN ON, and what this file holds: `no_company` and `nothing_verified` say the research looked and
// nothing held up. Neither is ever given to a run whose research failed, wholly or in a part that could have cost it a
// company or a part of a plan and that the form's own end does not name (the read of the words, a search, the last close,
// the market calendar; the first look's part of it too), was given up, was closed or was stopped. The run's lines cannot be
// read that way: two of them are also said when no other reason is known.
// Every sentence here is made up.

import { describe, it, expect, vi } from 'vitest';
import { FORM_FIELDS, FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { awaitingReadOf, failedFormStep, formReadOf, formStepKindOf, openingFormOf, settleFormStep } from '../sharedResearch/form.js';
import { formRouteOf } from '../sharedResearch/formRoute.js';
import { FORM_NO_AREA_SELLER, FORM_NO_LISTED_PAID } from '../sharedResearch/formWords.js';
import { RUN_ENDINGS, RUN_IDLE_MS, RUN_STOPS, RUN_STUCK_TRIES, mayName, newRunOf, runFormBlockOf, runFormIdOf, runStandingOf, runViewOf } from './run.js';
import { agentChoiceOf } from './fanOut.js';
import * as L from './lines.js';

vi.mock('../../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));

const NOW = '2026-12-17T15:00:00.000Z';
const NOW_MS = Date.parse(NOW);
const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
const CANDIDATES = ['NVDA', 'AVGO', 'MSFT'].map((symbol, i) => ({ symbol, name: symbol, role: 'Supplier', sells: `${symbol} sells chips.`, ifRight: 'gains', findingId: `f_${i + 1}` }));
const parts = (state) => Object.fromEntries(FORM_FIELDS.map((k) => [k, { state }]));

/** A step's record as the route keeps it (shared-research.js): `searchFailed` and `closeFailed` are on it only when that read failed. */
const stepOf = (pass, more = {}) => ({ stepId: `s-${pass}`, pass, kind: pass === 1 ? 'area' : 'fill', searched: true, calls: 1, costUsd: 0.03, elapsedMs: 900, at: NOW, ...more });
const [FIND, LINK, FILL, RETRY] = [stepOf(1), stepOf(1, { kind: 'link' }), stepOf(2), stepOf(2, { kind: 'retry', searched: false })];
const blind = (step) => ({ ...step, searchFailed: true });
const lost = (step) => ({ ...step, failed: 'timeout' });
const atMinute = (n) => new Date(NOW_MS + n * 60_000).toISOString();
/** What a form keeps of these steps, which ended one after another: the ones that failed stand apart (form.js failedFormStep). */
const after = (...made) => {
  const timed = made.map((step, i) => ({ ...step, stepId: `s-${i + 1}`, at: atMinute(i) }));
  return { steps: timed.filter((step) => !step.failed), failedSteps: timed.filter((step) => step.failed) };
};

const READ_FAILED = { state: 'read', kind: 'idea', overrode: 'read_failed', failed: 'timeout' };
const unread = () => awaitingReadOf(openingFormOf({ text: 'I like AI stocks.', input: { read: 'sentence' }, nowIso: NOW }));
const looking = (kind = 'direction') => ({ ...unread(), route: { state: 'read', kind }, next: 'step' });
const atChoice = (n = 3, kind = 'direction') => ({ ...unread(), ...after(FIND), route: { state: 'read', kind }, candidates: CANDIDATES.slice(0, n), next: 'choose' });
/** A first look that ended with no plan to open: the form's own end state, `over` saying why. */
const firstLookOver = (over) => ({ ...unread(), ...after(FIND), state: 'incomplete', next: 'done', ...over });
const note = (code) => [{ code, field: 'form' }];

const session = (form, id, run, over = {}) => ({ sessionId: id, userId: 'u1', shape: FORM_SHAPE, status: 'open', updatedAt: NOW, stepsUsed: 0, stepBudget: 6, lastStep: null, entry: { observation: 'I like AI stocks.' }, form, run, ...over });
const view = ({ origin, siblings = [] }, over = {}) => runViewOf({ origin, siblings, nowMs: NOW_MS, ...over });
/** A run still at its first look, or ended there. */
const early = (form, { run = {}, status = 'open' } = {}) => ({ origin: session(form, RUN_ID, { ...newRunOf({ id: RUN_ID, nowIso: NOW }), ...run }, { status }) });
/** Given up: its step could not be run three times in a row. */
const givenUp = (id) => ({ [id]: { n: RUN_STUCK_TRIES, seen: NOW } });

/** A plan that ended by itself after these steps, with a part that could not be verified. */
const endedAfter = (i, ...made) => ({ ...agentChoiceOf(atChoice(3), i).form, ...after(...made), state: 'incomplete', next: 'done' });
const withField = (form, key, value) => ({ ...form, fields: { ...form.fields, [key]: { ...form.fields[key], ...value } } });
const unreadClose = { ...FILL, closeFailed: true };

// ── one plan, each way it can stand ──
const PLAN = {
  running: (i) => ({ form: agentChoiceOf(atChoice(3), i).form }),
  underway: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, ...after(FIND, FILL), stepsUsed: 2 } }),
  finished: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'complete', next: 'done', fields: parts('filled') } }),
  // it ended by itself, with a part that could not be verified, and its research went through: five ways that are the same to a reader
  partMissing: (i) => ({ form: endedAfter(i, FIND, FILL, RETRY) }),
  runAgain: (i) => ({ form: endedAfter(i, FIND, lost(FILL), FILL, RETRY) }),
  firstLookRunAgain: (i) => ({ form: endedAfter(i, lost(FIND), FIND, FILL, RETRY) }),
  retryRunAgain: (i) => ({ form: endedAfter(i, FIND, FILL, lost(RETRY), RETRY) }),
  closeReadLater: (i) => ({ form: withField(endedAfter(i, FIND, unreadClose, FILL), 'wrongIf', { state: 'filled' }) }),
  // and eleven that read the same, where a part of it failed on the way. A form has three searches, and a plan starts with what the first look left
  searchFailed: (i) => ({ form: endedAfter(i, FIND, blind(FILL), FILL, RETRY) }),
  laterSearchFailed: (i) => ({ form: endedAfter(i, FIND, FILL, blind(FILL), RETRY) }),
  firstLookBlind: (i) => ({ form: endedAfter(i, blind(FIND), FILL, FILL, RETRY) }),
  linkBlind: (i) => ({ form: endedAfter(i, FIND, blind(LINK), FILL, RETRY) }),
  linkLost: (i) => ({ form: endedAfter(i, FIND, lost(LINK), FILL, RETRY) }),
  itsSearchLost: (i) => ({ form: endedAfter(i, FIND, LINK, lost(FILL), RETRY) }),
  laterSearchLost: (i) => ({ form: endedAfter(i, FIND, FILL, lost(FILL), RETRY) }),
  noSearchLeft: (i) => ({ form: endedAfter(i, lost(FIND), FIND, LINK, RETRY) }),
  readFailed: (i) => ({ form: { ...endedAfter(i, FIND, FILL, RETRY), route: READ_FAILED } }),
  // a later step wrote another wrong-if, and it did not pass: the reason kept is that one's
  closeUnread: (i) => ({ form: withField(endedAfter(i, FIND, unreadClose, FILL, RETRY), 'wrongIf', { state: 'not_verified', reason: 'A date wrong-if needs a real date after today.' }) }),
  noCalendar: (i) => ({ form: withField(endedAfter(i, FIND, FILL, RETRY), 'nextCheck', { state: 'not_verified', what: 'Whether orders are still rising.', date: null }) }),
  stepsFailed: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'incomplete', next: 'done', notes: note('steps_failed') } }),
  searchesSpent: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'incomplete', next: 'done', notes: note('searches_spent') } }),
  closed: (i) => ({ form: agentChoiceOf(atChoice(3), i).form, status: 'completed' }),
  givenUp: (i) => ({ form: agentChoiceOf(atChoice(3), i).form, givenUp: true }),
};
/** The ways a plan can stand that say its research looked, to its end, and a part of it did not hold up. */
const LOOKED = ['partMissing', 'runAgain', 'firstLookRunAgain', 'retryRunAgain', 'closeReadLater'];
/** A run whose plans are open, each standing as named. */
const withPlans = (names, run = {}) => {
  const ids = names.map((_, i) => (i === 0 ? RUN_ID : runFormIdOf(RUN_ID, i)));
  const made = names.map((name, i) => PLAN[name](i));
  const tries = Object.assign({}, ...made.map((m, i) => (m.givenUp ? givenUp(ids[i]) : {})));
  return {
    origin: session(made[0].form, RUN_ID, { ...newRunOf({ id: RUN_ID, nowIso: NOW }), forms: ids, found: names.length, tries, ...run }, { status: made[0].status ?? 'open' }),
    siblings: made.slice(1).map((m, i) => session(m.form, ids[i + 1], runFormBlockOf({ id: RUN_ID, index: i + 1 }), { status: m.status ?? 'open' })),
  };
};

const MONTH = { stop: { code: 'month', at: NOW }, open: false };
const WEEK = { stop: { code: 'week', at: NOW }, open: false };

const ENDED = [
  ['one plan, finished', withPlans(['finished']), 'all_finished', null],
  ['three plans, all finished', withPlans(['finished', 'finished', 'finished']), 'all_finished', null],
  ['two of three finished', withPlans(['finished', 'partMissing', 'finished']), 'some_finished', L.runSomeFinishedLineOf({ finished: 2, of: 3 })],
  ['one finished, the other given up', withPlans(['givenUp', 'finished']), 'some_finished', L.runSomeFinishedLineOf({ finished: 1, of: 2 })],
  ['one plan, a part of it could not be verified', withPlans(['partMissing']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['three plans, a part of each could not be verified', withPlans(['partMissing', 'partMissing', 'partMissing']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['the same, one of them after a step that failed and was run again', withPlans(['partMissing', 'runAgain']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['the same, after a first look that failed once and was run again', withPlans(['firstLookRunAgain', 'firstLookRunAgain']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['the same, one of them after a last step that failed and was run again: that step never searches', withPlans(['retryRunAgain', 'partMissing']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, for which a later step read the close', withPlans(['closeReadLater']), 'nothing_verified', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, whose first search of its own failed and its second did not', withPlans(['searchFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, whose second search failed', withPlans(['laterSearchFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['three plans with a part missing, the search of one of them failed', withPlans(['partMissing', 'searchFailed', 'partMissing']), 'none_finished', L.RUN_NONE_FINISHED],
  ['two plans with a part missing, after a first look whose search failed', withPlans(['firstLookBlind', 'firstLookBlind']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, after a first look whose second search failed: another company\'s link was not looked for', withPlans(['linkBlind']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, after a first look whose second search went with a step that failed: the plan\'s own search did not make it good', withPlans(['linkLost']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, whose one search went with a step that failed', withPlans(['itsSearchLost']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, whose second search went with a step that failed', withPlans(['laterSearchLost']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, for which a first look that failed once had left no search', withPlans(['noSearchLeft']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, for words whose read failed: they were researched as an idea', withPlans(['readFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, for which the last close could not be read', withPlans(['closeUnread']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan with a part missing, for which the market calendar had no day', withPlans(['noCalendar']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan whose steps failed', withPlans(['stepsFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan whose failed steps used up the searches', withPlans(['searchesSpent']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan given up', withPlans(['givenUp']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan the player closed', withPlans(['closed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['a part missing in one, the other failed', withPlans(['partMissing', 'stepsFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['a part missing in two, the third closed', withPlans(['partMissing', 'closed', 'partMissing']), 'none_finished', L.RUN_NONE_FINISHED],
  // no reason of its own is known for this one, and its line is the one for a missing part
  ['a run closed over a plan that could still move', withPlans(['running'], { open: false }), 'none_finished', L.RUN_NONE_FINISHED],
  ['a run closed over a plan whose first step went through: it never came to its end', withPlans(['underway'], { open: false }), 'none_finished', L.RUN_NONE_FINISHED],
  ['a direction no company sells into', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' } })), 'no_company', FORM_NO_AREA_SELLER],
  ['an idea no listed company is paid in', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' } })), 'no_company', L.RUN_NO_LISTED_COMPANY],
  ['a first look that came to its choice with no company', early(atChoice(0)), 'no_company', L.RUN_NOTHING_FOUND],
  ['a direction no company sells into, after a step that failed and was run again', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' }, ...after(lost(FIND), FIND) })), 'no_company', FORM_NO_AREA_SELLER],
  // a part of the first look failed: the line says that no company was found, and the code says why
  ['a direction no company was found for, the first look\'s search failed', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' }, ...after(blind(FIND)) })), 'first_look_failed', FORM_NO_AREA_SELLER],
  ['an idea no company was found for, the first look\'s search failed', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' }, ...after(blind(FIND)) })), 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
  ['an idea no company was found for, the search for a company\'s link failed', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' }, ...after(FIND, blind(LINK)) })), 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
  ['an idea no company was found for, the search for a company\'s link went with a step that failed', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' }, ...after(FIND, lost(LINK)) })), 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
  ['words whose read failed, and no company was found for them as an idea', early(firstLookOver({ blocked: 'no_listed_company', route: READ_FAILED })), 'first_look_failed', L.RUN_NO_LISTED_COMPANY],
  ...['steps_failed', 'searches_spent'].map((code) => [`an idea no company was found for, and the form says that its steps ended it (${code})`, early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' }, notes: note(code) })), 'first_look_failed', L.RUN_NO_LISTED_COMPANY]),
  ['a direction no company was found for, and nothing says that a search was made', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' }, ...after() })), 'first_look_failed', FORM_NO_AREA_SELLER],
  ['a first look that came to its choice with no company, its search failed', early({ ...atChoice(0), ...after(blind(FIND)) }), 'first_look_failed', L.RUN_NOTHING_FOUND],
  ...Object.keys(L.RUN_NONE_LINES).map((noneKind) => [`words nothing can be researched for (${noneKind})`, early(firstLookOver({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', noneKind } })), 'not_researchable', L.RUN_NONE_LINES[noneKind]]),
  // the run has no line of its own for the kind, so it says it found no company; the code still says what it was
  ['words nothing can be researched for, of a kind the run does not know', early(firstLookOver({ blocked: 'not_researchable', route: { state: 'read', kind: 'none', noneKind: 'toString' } })), 'not_researchable', L.RUN_NOTHING_FOUND],
  ['a first look whose steps failed', early(firstLookOver({ route: { state: 'read', kind: 'direction' }, notes: note('steps_failed') })), 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ['a first look whose failed steps used up the searches', early(firstLookOver({ route: { state: 'read', kind: 'direction' }, notes: note('searches_spent') })), 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ['the read itself given up', early(unread(), { run: { tries: givenUp(RUN_ID) } }), 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ['the first look given up', early(looking(), { run: { tries: givenUp(RUN_ID) } }), 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ['closed by the player before the read', early(unread(), { status: 'completed' }), 'closed', L.RUN_CLOSED],
  ['closed by the player in the first look', early(looking(), { status: 'completed' }), 'closed', L.RUN_CLOSED],
  ['closed by the player with companies found', early(atChoice(2), { status: 'completed' }), 'closed', L.RUN_CLOSED],
  // the lines have none for these two: they say that no company was found, which nobody knows
  ['a first look that ended and says no reason', early(firstLookOver({ route: { state: 'read', kind: 'direction' } })), 'no_plan', L.RUN_NOTHING_FOUND],
  ['a run closed with companies found and no plan opened', early(atChoice(2), { run: { open: false } }), 'no_plan', L.RUN_NOTHING_FOUND],
  ['the month ran out at the read', early(unread(), { run: MONTH }), 'month', L.RUN_STOPPED_MONTH_NO_PLAN],
  ['the month ran out as the first look came to its choice with no company', early(atChoice(0), { run: MONTH }), 'month', L.RUN_STOPPED_MONTH_NO_PLAN],
  ['the month ran out with a part missing in the one plan that ended', withPlans(['partMissing', 'running'], MONTH), 'month', L.RUN_STOPPED_MONTH_NO_PLAN],
  ['the month ran out with one plan finished', withPlans(['finished', 'running'], MONTH), 'month', L.RUN_STOPPED_MONTH],
  ['left for a week at its first look', early(looking(), { run: WEEK }), 'week', L.RUN_STOPPED_WEEK],
  ['left for a week with one plan finished', withPlans(['finished', 'running'], WEEK), 'week', L.RUN_STOPPED_WEEK],
];
const GOING = [
  ['reading', early(unread())], ['finding', early(looking())], ['finding', early(atChoice(3))],
  ['filling', withPlans(['running'])], ['filling', withPlans(['finished', 'running', 'partMissing'])], ['filling', withPlans(['givenUp', 'running'])],
];

// The go of 29 Dec 2026: a direction that came to no plan can have found companies of its area (named.js), kept on the run by the
// write that closes it. ONE ending may name them, the one that says the research found no company to make a plan for, and its
// line then speaks of them. Every other ending answers as if nothing were kept there, letter for letter.
describe('how a run ended, with the companies it found kept on it', () => {
  const FOUND = [
    { symbol: 'DAL', name: 'Delta Air Lines Inc', write: 'Delta Air Lines Inc' }, { symbol: 'KO', name: 'The Coca-Cola Company', write: 'KO' }, { symbol: 'LUV', name: 'Southwest Airlines Company', write: 'Southwest Airlines Company' },
  ];
  const keptOn = (run, n) => ({ ...run, origin: { ...run.origin, run: { ...run.origin.run, named: FOUND.slice(0, n).map(({ symbol, name }) => ({ symbol, name })) } } });
  const MAY_NAME = ['a first look that came to its choice with no company', 'a first look that came to its choice with no company, its search failed'];
  const SEVERAL = 'The research found companies in this direction, but did not make a plan for any of them.';
  const ONE = 'The research found a company in this direction, but did not make a plan for it.';

  it('the two rows are there, and today they say the same line', () => {
    expect(ENDED.filter(([what]) => MAY_NAME.includes(what)).map(([, , ending, line]) => [ending, line])).toEqual([['no_company', L.RUN_NOTHING_FOUND], ['first_look_failed', L.RUN_NOTHING_FOUND]]);
  });
  it.each(ENDED)('%s', (what, run, ending, message) => {
    const without = view(run);
    expect(Object.hasOwn(without, 'named')).toBe(false);
    expect(view(keptOn(run, 0))).toEqual(without);
    expect(mayName({ origin: run.origin, at: runStandingOf({ ...run, siblings: run.siblings ?? [], nowMs: NOW_MS }) })).toBe(MAY_NAME.includes(what));
    for (const n of [1, 2, 3]) {
      const v = view(keptOn(run, n));
      if (!MAY_NAME.includes(what)) expect(v, `${n} kept`).toEqual(without);
      else expect(v, `${n} kept`).toEqual({ ...without, ending, message: n === 1 ? ONE : SEVERAL, named: FOUND.slice(0, n) });
    }
    // a line said for this one answer takes the line's place and no company's
    expect(view(keptOn(run, 2), { note: 'A line for this answer.' })).toEqual({ ...view(keptOn(run, 2)), message: 'A line for this answer.' });
    expect(message).not.toBe(ONE);
  });
  it('the line counts the companies the answer holds: one the list no longer reads back is not among them, and with none left the line is today\'s', () => {
    const run = ENDED.find(([what]) => what === MAY_NAME[0])[1];
    const GONE = { symbol: 'ZZZZ', name: 'A company no list has any more' };
    const keeps = (...named) => view({ ...run, origin: { ...run.origin, run: { ...run.origin.run, named } } });
    const [DAL] = FOUND.map(({ symbol, name }) => ({ symbol, name }));
    expect(keeps(GONE, DAL)).toEqual({ ...view(run), message: ONE, named: FOUND.slice(0, 1) });
    expect(keeps(GONE)).toEqual(view(run));
  });
  it.each(GOING)('a run that goes on names none, and neither does it once it is left for a week (%s)', (_state, run) => {
    for (const at of [{}, { nowMs: NOW_MS + RUN_IDLE_MS }]) expect(view(keptOn(run, 3), at)).toEqual(view(run, at));
  });
});

describe('how a run ended', () => {
  it('the closed list, pinned; the two ways it is stopped are the run\'s own', () => {
    expect(RUN_ENDINGS).toEqual(['all_finished', 'some_finished', 'nothing_verified', 'none_finished', 'no_company', 'not_researchable', 'first_look_failed', 'closed', 'no_plan', 'month', 'week']);
    expect(RUN_ENDINGS.slice(-RUN_STOPS.length)).toEqual([...RUN_STOPS]);
    expect(new Set(RUN_ENDINGS).size).toBe(RUN_ENDINGS.length);
    expect(Object.isFrozen(RUN_ENDINGS)).toBe(true);
  });

  it.each(ENDED)('%s', (_what, run, ending, message) => {
    const v = view(run);
    expect([v.ending, v.message]).toEqual([ending, message]);
    expect(['done', 'stopped']).toContain(v.state);
  });

  // The build page of 30 Dec 2026, section 4 (the founder approved it as written): "A run on an idea that found no company",
  // today "No company on the list is paid in this idea's money flow.", after: the line below. "The run says its own line,
  // beside RUN_NONE_LINES in lines.js. formWords.js is an examined file and does not change, and the form's own line stays
  // there. "None of this area's companies was found on the list." stays."
  it('an idea that found no company: the run says its own line, letter for letter, and the form keeps its own', () => {
    expect(L.RUN_NO_LISTED_COMPANY).toBe('Your agents found no company on the stock list that fits this direction. Next time, try naming the area or the product behind it.');
    expect(FORM_NO_LISTED_PAID).toBe("No company on the list is paid in this idea's money flow.");
    expect(FORM_NO_AREA_SELLER).toBe("None of this area's companies was found on the list.");
    const of = (kind) => ENDED.filter(([, run]) => run.origin.form.blocked === 'no_listed_company' && (run.origin.form.route.kind === 'direction') === (kind === 'area'));
    // every row of an idea says the run's line, whatever its code; every row of an area the form's, as before
    expect(of('idea').length).toBeGreaterThanOrEqual(7);
    for (const [what, run, , message] of of('idea')) {
      expect(message, what).toBe(L.RUN_NO_LISTED_COMPANY);
      expect(view(run).message, what).not.toBe(FORM_NO_LISTED_PAID);
    }
    expect(of('area').length).toBeGreaterThanOrEqual(4);
    for (const [what, , , message] of of('area')) expect(message, what).toBe(FORM_NO_AREA_SELLER);
    // no other row of the table holds either the new line or the old one
    const others = ENDED.filter(([, run]) => run.origin.form.blocked !== 'no_listed_company');
    for (const [what, , , message] of others) expect([L.RUN_NO_LISTED_COMPANY, FORM_NO_LISTED_PAID], what).not.toContain(message);
    // the form itself still holds its own line: nothing of the form's words moved
    expect(view(ENDED.find(([what]) => what === 'an idea no listed company is paid in')[1]).forms).toEqual([]);
  });

  it('every code of the list is given by one of the rows above', () => {
    expect(new Set(ENDED.map(([, , ending]) => ending))).toEqual(new Set(RUN_ENDINGS));
  });

  // the ends below are made by the form's own functions, so what the code looks for is what a form keeps
  it('a company was found, and failed steps used up the searches its link needed: not a run that found none', () => {
    const company = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'It sells switchgear.', ifRight: 'gains', reason: 'link_missing', nullLink: true };
    let form = { ...unread(), route: { state: 'read', kind: 'idea' }, steps: [FIND], stepsUsed: 1, searches: 1, pending: [company], next: 'step' };
    for (const stepId of ['link-1', 'link-2']) form = failedFormStep(form, { step: stepOf(1, { stepId, kind: 'link', failed: 'timeout' }), nowIso: NOW });
    expect([form.state, form.blocked, form.context.map((c) => c.detail)]).toEqual(['incomplete', 'no_listed_company', ['searches_spent']]);
    expect(view(early(form))).toMatchObject({ ending: 'first_look_failed', message: L.RUN_NO_LISTED_COMPANY });
  });
  // through the reader's own answers (formRoute.js): with no reading, any words are researched as an idea; an idea by a rule of the reader's is one that was read
  it.each([
    ['it failed', { ok: false, reason: 'timeout' }, 'read_failed', 'first_look_failed'],
    ['it was never made', null, 'read_failed', 'first_look_failed'],
    ['its answer names no kind that there is', { ok: true, output: { reading: 'a poem' } }, 'unrecognised', 'first_look_failed'],
    ['its answer is a direction with no area', { ok: true, output: { reading: 'direction', area: null } }, 'unrecognised', 'first_look_failed'],
    ['its answer is nothing to research, and does not say why', { ok: true, output: { reading: 'none', noneKind: null } }, 'unrecognised', 'first_look_failed'],
    ['its answer is an idea', { ok: true, output: { reading: 'idea' } }, null, 'no_company'],
    ['its answer is a direction, and the words hold a figure', { ok: true, output: { reading: 'direction', area: 'Power' } }, 'figure', 'no_company'],
  ])('the read of the words, and no company found for them as an idea: %s', (_what, turn, overrode, ending) => {
    const text = overrode === 'figure' ? 'Power prices rise 20% next year.' : 'Power for data centers';
    const opened = awaitingReadOf(openingFormOf({ text, input: { read: 'sentence' }, nowIso: NOW }));
    const read = formReadOf(opened, formRouteOf({ sentence: text, turn }), { nowIso: NOW });
    expect([read.route.kind, read.route.overrode]).toEqual(['idea', overrode]);
    expect(view(early({ ...read, ...after(FIND), blocked: 'no_listed_company', state: 'incomplete', next: 'done' }))).toMatchObject({ ending, message: L.RUN_NO_LISTED_COMPANY });
  });
  const SETTLE = { close: { ok: true, close: 100, date: '2026-12-16' }, earnings: { ok: true, dates: {} }, todayEt: '2026-12-17', findingsById: new Map(), nowIso: NOW };
  const endingOfPlan = (form) => {
    expect(form.state).toBe('incomplete');
    const run = withPlans(['partMissing']);
    return view({ ...run, origin: { ...run.origin, form } }).ending;
  };
  it('a plan whose last step could not read the close, or had no market day to set: not a plan whose parts did not hold up', () => {
    const open = PLAN.running(0).form;
    const last = {
      ...open, ...after(FIND, FILL), next: 'done', stepsUsed: 2,
      fields: { ...open.fields, wrongIf: { ...open.fields.wrongIf, text: 'The price falls 8% from the last close.', check: 'price', value: { percent: 8, direction: 'falls' }, awaitingClose: true }, nextCheck: { ...open.fields.nextCheck, what: 'Whether orders are still rising.' } },
    };
    const endOf = (more) => endingOfPlan(settleFormStep(last, { ...SETTLE, step: RETRY, ...more }));
    expect([endOf({}), endOf({ close: { ok: false, reason: 'timeout' }, step: { ...RETRY, closeFailed: true } }), endOf({ todayEt: '2099-01-02' })]).toEqual(['nothing_verified', 'none_finished', 'none_finished']);
    // without the earnings dates the check day is set all the same, so no part is missing for that
    const noDates = { earnings: { ok: false, reason: 'timeout' } };
    const { nextCheck } = settleFormStep(last, { ...SETTLE, step: RETRY, ...noDates }).fields;
    expect([nextCheck.earningsRead, nextCheck.state, nextCheck.date, endOf(noDates)]).toEqual(['failed', 'filled', settleFormStep(last, { ...SETTLE, step: RETRY }).fields.nextCheck.date, 'nothing_verified']);
  });
  // a step that failed is run again with a search only while one is left: the form says which step comes next, and the record is what it keeps
  it.each([
    ['its one search', { ...after(FIND, LINK), searches: 2 }, [['fill', true], ['retry']], 'none_finished'],
    ['the first of two, and it was made again', { ...after(FIND), searches: 1 }, [['fill', true], ['fill'], ['retry']], 'nothing_verified'],
    ['the second of two', { ...after(FIND), searches: 1 }, [['fill'], ['fill', true], ['retry']], 'none_finished'],
    ['none: the last step failed once, which never searches', { ...after(FIND, LINK), searches: 2 }, [['fill'], ['retry', true], ['retry']], 'nothing_verified'],
    ['one of the first look\'s, which then left it none', { ...after(lost(FIND), FIND, LINK), searches: 3 }, [['retry']], 'none_finished'],
  ])('the search a plan lost with a step that failed: %s', (_what, begun, steps, ending) => {
    const first = { ...PLAN.running(0).form, ...begun, stepsUsed: begun.steps.length };
    const form = steps.reduce((f, [kind, failed = false], i) => {
      expect(formStepKindOf(f)).toBe(kind);
      const step = stepOf(2, { stepId: `own-${i}`, kind, searched: kind === 'fill', at: atMinute(10 + i), ...(failed ? { failed: 'timeout' } : {}) });
      return failed ? failedFormStep(f, { step, nowIso: NOW }) : settleFormStep({ ...f, next: kind === 'retry' ? 'done' : 'step' }, { ...SETTLE, step });
    }, first);
    expect([form.notes, form.steps.length, form.failedSteps.length]).toEqual([[], begun.steps.length + steps.filter(([, failed]) => !failed).length, begun.failedSteps.length + steps.filter(([, failed]) => failed).length]);
    expect(endingOfPlan(form)).toBe(ending);
  });

  it.each(GOING)('a run that goes on has none (%s)', (state, run) => {
    const v = view(run);
    expect([v.state, v.ending]).toEqual([state, null]);
    // the same run after a week with nobody there: stopped, whether or not anything wrote that down
    const later = view(run, { nowMs: NOW_MS + RUN_IDLE_MS });
    expect([later.state, later.ending]).toEqual(['stopped', 'week']);
  });

  it('a line said for this one answer, and a direction given back, change the words and never the code', () => {
    for (const [what, run, ending] of ENDED) {
      expect(view(run, { givenBack: true }).ending, what).toBe(ending);
      expect(view(run, { note: 'A line for this answer.' }), what).toMatchObject({ ending, message: 'A line for this answer.' });
    }
    expect(view(withPlans(['partMissing']), { givenBack: true })).toMatchObject({ ending: 'nothing_verified', message: L.RUN_NONE_FINISHED_GIVEN_BACK });
  });

  // every run of one or two plans, each standing in each way, and every run of three in the ways that are not alike to the
  // code; as it goes on, closed, and stopped for either reason
  it('in every case there is: a code exactly when the run is over, from the list; and "nothing held up" only when nothing else went wrong', () => {
    const names = Object.keys(PLAN);
    const unlike = ['running', 'finished', 'partMissing', 'runAgain', 'laterSearchLost', 'readFailed', 'stepsFailed', 'closed', 'givenUp'];
    const combined = (of, n) => Array.from({ length: of.length ** n }, (_, k) => Array.from({ length: n }, (__, i) => of[Math.floor(k / of.length ** i) % of.length]));
    const each = [...combined(names, 1), ...combined(names, 2), ...combined(unlike, 3)];
    expect(each).toHaveLength(23 + 529 + 729);
    const seen = new Set();
    for (const plans of each) {
      for (const [how, run] of [['going', {}], ['closed over', { open: false }], ['month', MONTH], ['week', WEEK]]) {
        const v = view(withPlans(plans, run));
        const over = v.state === 'done' || v.state === 'stopped';
        const at = `${how}: ${plans.join(', ')}`;
        expect(v.ending === null, at).toBe(!over);
        if (!over) continue;
        seen.add(v.ending);
        expect(RUN_ENDINGS, at).toContain(v.ending);
        const finished = plans.filter((p) => p === 'finished').length;
        const expected = v.state === 'stopped' ? how
          : finished === plans.length ? 'all_finished' : finished > 0 ? 'some_finished'
            : plans.every((p) => LOOKED.includes(p)) ? 'nothing_verified' : 'none_finished';
        expect(v.ending, at).toBe(expected);
      }
    }
    expect([...seen].sort()).toEqual(['all_finished', 'month', 'none_finished', 'nothing_verified', 'some_finished', 'week']);
  });
});
