// api/_utils/directionPlans/runEnding.test.js
//
// HOW A RUN ENDED, BY ONE SHORT CODE (run.js RUN_ENDINGS). The plan thread's go of 24 Dec 2026, Part 4, item 3: "One short
// code for how a run ended, from a closed list built on the reasons in `directionPlans/lines.js`. Named in the allowlist.
// No new words."
//
// WHAT A SCREEN MAY LEAN ON, and what this file holds: `no_company` and `nothing_verified` say the research looked and
// nothing held up. Neither is ever given to a run whose research failed, was given up, was closed or was stopped. The
// run's lines cannot be read that way: two of them are also said when no other reason is known.
// Every sentence here is made up.

import { describe, it, expect, vi } from 'vitest';
import { FORM_FIELDS, FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { awaitingReadOf, openingFormOf } from '../sharedResearch/form.js';
import { FORM_NO_AREA_SELLER, FORM_NO_LISTED_PAID } from '../sharedResearch/formWords.js';
import { RUN_ENDINGS, RUN_IDLE_MS, RUN_STOPS, RUN_STUCK_TRIES, newRunOf, runFormBlockOf, runFormIdOf, runViewOf } from './run.js';
import { agentChoiceOf } from './fanOut.js';
import * as L from './lines.js';

vi.mock('../../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));

const NOW = '2026-12-17T15:00:00.000Z';
const NOW_MS = Date.parse(NOW);
const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
const CANDIDATES = ['NVDA', 'AVGO', 'MSFT'].map((symbol, i) => ({ symbol, name: symbol, role: 'Supplier', sells: `${symbol} sells chips.`, ifRight: 'gains', findingId: `f_${i + 1}` }));
const parts = (state) => Object.fromEntries(FORM_FIELDS.map((k) => [k, { state }]));

const unread = () => awaitingReadOf(openingFormOf({ text: 'I like AI stocks.', input: { read: 'sentence' }, nowIso: NOW }));
const looking = (kind = 'direction') => ({ ...unread(), route: { state: 'read', kind }, next: 'step' });
const atChoice = (n = 3, kind = 'direction') => ({ ...unread(), route: { state: 'read', kind }, candidates: CANDIDATES.slice(0, n), next: 'choose' });
/** A first look that ended with no plan to open: the form's own end state, `over` saying why. */
const firstLookOver = (over) => ({ ...unread(), state: 'incomplete', next: 'done', ...over });
const note = (code) => [{ code, field: 'form' }];

const session = (form, id, run, over = {}) => ({ sessionId: id, userId: 'u1', shape: FORM_SHAPE, status: 'open', updatedAt: NOW, stepsUsed: 0, stepBudget: 6, lastStep: null, entry: { observation: 'I like AI stocks.' }, form, run, ...over });
const view = ({ origin, siblings = [] }, over = {}) => runViewOf({ origin, siblings, nowMs: NOW_MS, ...over });
/** A run still at its first look, or ended there. */
const early = (form, { run = {}, status = 'open' } = {}) => ({ origin: session(form, RUN_ID, { ...newRunOf({ id: RUN_ID, nowIso: NOW }), ...run }, { status }) });
/** Given up: its step could not be run three times in a row. */
const givenUp = (id) => ({ [id]: { n: RUN_STUCK_TRIES, seen: NOW } });

// ── one plan, each way it can stand ──
const PLAN = {
  running: (i) => ({ form: agentChoiceOf(atChoice(3), i).form }),
  finished: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'complete', next: 'done', fields: parts('filled') } }),
  // it ended by itself, with a part that could not be verified
  partMissing: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'incomplete', next: 'done' } }),
  stepsFailed: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'incomplete', next: 'done', notes: note('steps_failed') } }),
  searchesSpent: (i) => ({ form: { ...agentChoiceOf(atChoice(3), i).form, state: 'incomplete', next: 'done', notes: note('searches_spent') } }),
  closed: (i) => ({ form: agentChoiceOf(atChoice(3), i).form, status: 'completed' }),
  givenUp: (i) => ({ form: agentChoiceOf(atChoice(3), i).form, givenUp: true }),
};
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
  ['one plan whose steps failed', withPlans(['stepsFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan whose failed steps used up the searches', withPlans(['searchesSpent']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan given up', withPlans(['givenUp']), 'none_finished', L.RUN_NONE_FINISHED],
  ['one plan the player closed', withPlans(['closed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['a part missing in one, the other failed', withPlans(['partMissing', 'stepsFailed']), 'none_finished', L.RUN_NONE_FINISHED],
  ['a part missing in two, the third closed', withPlans(['partMissing', 'closed', 'partMissing']), 'none_finished', L.RUN_NONE_FINISHED],
  // no reason of its own is known for this one, and its line is the one for a missing part
  ['a run closed over a plan that could still move', withPlans(['running'], { open: false }), 'none_finished', L.RUN_NONE_FINISHED],
  ['a direction no company sells into', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'direction' } })), 'no_company', FORM_NO_AREA_SELLER],
  ['an idea no listed company is paid in', early(firstLookOver({ blocked: 'no_listed_company', route: { state: 'read', kind: 'idea' } })), 'no_company', FORM_NO_LISTED_PAID],
  ['a first look that came to its choice with no company', early(atChoice(0)), 'no_company', L.RUN_NOTHING_FOUND],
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
  ['the month ran out with a part missing in the one plan that ended', withPlans(['partMissing', 'running'], MONTH), 'month', L.RUN_STOPPED_MONTH_NO_PLAN],
  ['the month ran out with one plan finished', withPlans(['finished', 'running'], MONTH), 'month', L.RUN_STOPPED_MONTH],
  ['left for a week at its first look', early(looking(), { run: WEEK }), 'week', L.RUN_STOPPED_WEEK],
  ['left for a week with one plan finished', withPlans(['finished', 'running'], WEEK), 'week', L.RUN_STOPPED_WEEK],
];
const GOING = [
  ['reading', early(unread())], ['finding', early(looking())], ['finding', early(atChoice(3))],
  ['filling', withPlans(['running'])], ['filling', withPlans(['finished', 'running', 'partMissing'])], ['filling', withPlans(['givenUp', 'running'])],
];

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

  it('every code of the list is given by one of the rows above', () => {
    expect(new Set(ENDED.map(([, , ending]) => ending))).toEqual(new Set(RUN_ENDINGS));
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

  // every run of one, two or three plans, each standing in each way, as it goes on, closed, and stopped for either reason
  it('in every case there is: a code exactly when the run is over, from the list; and "nothing held up" only when nothing else went wrong', () => {
    const names = Object.keys(PLAN);
    const each = [1, 2, 3].flatMap((n) => Array.from({ length: names.length ** n }, (_, k) => Array.from({ length: n }, (__, i) => names[Math.floor(k / names.length ** i) % names.length])));
    expect(each).toHaveLength(7 + 49 + 343);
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
            : plans.every((p) => p === 'partMissing') ? 'nothing_verified' : 'none_finished';
        expect(v.ending, at).toBe(expected);
      }
    }
    expect([...seen].sort()).toEqual(['all_finished', 'month', 'none_finished', 'nothing_verified', 'some_finished', 'week']);
  });
});
