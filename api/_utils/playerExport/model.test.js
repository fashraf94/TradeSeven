// api/_utils/playerExport/model.test.js
//
// What goes in the copy of one player's work, and what stays out (model.js), on a made-up player whose documents have
// the shapes their writers store (__fixtures__/copySeed.js), read through the copy's own reads (firestore.js) on the
// removal's database double. The two lists of stores held equal; each store in or out, by name; each field that stays
// out, by its path, and planted in the stored document; every text that must be in the file and none that must not;
// nothing of a second player; the order; a document that cannot be read; the page. Every sentence below is made up.

import { describe, it, expect } from 'vitest';
import {
  REMOVAL_STORES, COPY_STORES, COPY_PARTS, COPY_KIND, COPY_VERSION, CAME_FROM_KINDS, storeListProblemsOf, copyStoreOf, copyOf, pageOf, copyStemOf, stampOf,
} from './model.js';
import { CAME_FROM_KINDS as ROW_CAME_FROM_KINDS } from '../directionPlans/row.js';
import { readPlayerStores } from './firestore.js';
import { copySeed, makeCopyDb } from './__fixtures__/copySeed.js';
import { PLAYER_ANSWER, pick } from '../invitedPlayers/playerView.js';
import { panelOf } from '../planUpdates/panel.js';

const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const MADE_AT = '2026-12-24T21:02:00.000Z';
const seedA = copySeed(A, 'a');
const seedB = copySeed(B, 'b', { day: '2026-12-10' });
const BOTH = { ...seedA.docs, ...seedB.docs };

const copyFor = async (uid, docs = BOTH) => copyOf({ stores: (await readPlayerStores(makeCopyDb(docs), uid)).stores, madeAt: MADE_AT });
/** Does `obj` hold the key at `path` ("a.b[0].c")? */
function holds(obj, path) {
  let at = obj;
  for (const key of path.replace(/\[(\d+)\]/g, '.$1').split('.')) {
    if (at === null || typeof at !== 'object' || !Object.hasOwn(at, key)) return false;
    at = at[key];
  }
  return true;
}
const without = (docs, path) => Object.fromEntries(Object.entries(docs).filter(([p]) => p !== path));

describe('the two lists of stores are one list: a store cannot be deletable and not copyable', () => {
  it('the copy names every store the removal deletes, and no other, in the removal\'s order', () => {
    expect(REMOVAL_STORES.length).toBe(14);
    expect(COPY_STORES.map((s) => s.key)).toEqual(REMOVAL_STORES.map((s) => s.key));
    expect(storeListProblemsOf()).toEqual([]);
  });
  it('a store added to the removal\'s list alone, to the copy\'s alone, named twice, or in another order, is said', () => {
    const later = { key: 'laterStore' };
    expect(storeListProblemsOf([...REMOVAL_STORES, later])).toEqual(['laterStore: the removal deletes it and this copy has no entry for it']);
    expect(storeListProblemsOf(REMOVAL_STORES, [...COPY_STORES, later])).toEqual(['laterStore: this copy has an entry for it and the removal\'s list does not']);
    expect(storeListProblemsOf(REMOVAL_STORES.slice(1))).toEqual(['notice: this copy has an entry for it and the removal\'s list does not']);
    expect(storeListProblemsOf(REMOVAL_STORES, [...COPY_STORES, COPY_STORES[0]])).toEqual(['notice: named twice']);
    expect(storeListProblemsOf([...REMOVAL_STORES].reverse())).toEqual(['the two lists hold the same stores in another order']);
  });
  it('a store this copy does not know is never skipped: it throws', () => {
    expect(() => copyStoreOf('laterStore')).toThrow(/does not know/);
    expect(() => copyOf({ stores: [{ key: 'laterStore', label: 'laterStore', docs: [] }], madeAt: MADE_AT })).toThrow(/does not know/);
  });
});

describe('each store, in or out, by name', () => {
  // The build prompt lists what goes in: what the player typed or dropped in, the research done for them, the plans
  // they follow or followed, and the checks' updates. Four stores hold that. Putting another store in the file is the
  // founder's decision: three of the ten that stay out hold something of the player's the list does not name (the
  // notice's acceptance, the "check now" requests, the dated history), and this row is where that decision would show.
  it('the four stores the build prompt\'s list names go in; the other ten stay out whole', () => {
    expect(Object.fromEntries(COPY_STORES.map((s) => [s.key, s.part]))).toEqual({
      notice: null,
      refusals: null, ops: null, ledger: null, quota: null,
      wakes: null,
      checkRequests: null,
      checks: null,
      updates: 'planUpdates',
      plans: 'plans',
      planIndex: null,
      records: 'research',
      events: null,
      sessions: 'forms',
    });
  });
  it('every store says why; a store that goes in has its shape, its check and its order, and one that stays out has none', () => {
    for (const s of COPY_STORES) {
      expect(typeof s.why === 'string' && s.why.length > 0, s.key).toBe(true);
      expect([typeof s.shape, typeof s.whole, typeof s.order], s.key).toEqual(s.part === null ? ['undefined', 'undefined', 'undefined'] : ['function', 'function', 'function']);
    }
  });
  it('the file\'s parts are exactly the parts the stores fill, each once', () => {
    expect(COPY_PARTS.map((p) => p.part).sort()).toEqual(COPY_STORES.map((s) => s.part).filter(Boolean).sort());
    expect(new Set(COPY_PARTS.map((p) => p.part)).size).toBe(COPY_PARTS.length);
  });
});

describe('the file of one player\'s work', () => {
  it('its head, its parts and their counts; one row per store', async () => {
    const { file, rows, unshaped, copied } = await copyFor(A);
    expect([file.kind, file.version, file.madeAt]).toEqual([COPY_KIND, COPY_VERSION, MADE_AT]);
    expect(Object.keys(file)).toEqual(['kind', 'version', 'madeAt', 'parts']);
    expect(Object.keys(file.parts)).toEqual(['forms', 'research', 'plans', 'planUpdates']);
    expect(Object.fromEntries(Object.entries(file.parts).map(([k, v]) => [k, v.length]))).toEqual({ forms: 2, research: 2, plans: 1, planUpdates: 1 });
    expect(rows.map((r) => [r.key, r.found, r.copied, r.part])).toEqual([
      ['notice', 1, 0, null], ['refusals', 1, 0, null], ['ops', 1, 0, null], ['ledger', 1, 0, null], ['quota', 1, 0, null], ['wakes', 1, 0, null],
      ['checkRequests', 1, 0, null], ['checks', 1, 0, null], ['updates', 1, 1, 'planUpdates'], ['plans', 1, 1, 'plans'], ['planIndex', 1, 0, null],
      ['records', 2, 2, 'research'], ['events', 4, 0, null], ['sessions', 2, 2, 'forms'],
    ]);
    expect([unshaped, copied]).toEqual([[], 6]);
  });

  it('holds every text the player made or was shown, and none we hold back', async () => {
    const text = JSON.stringify((await copyFor(A)).file);
    expect(seedA.kept.length).toBeGreaterThan(50);
    expect(seedA.held.length).toBeGreaterThan(60);
    for (const marker of seedA.kept) expect(text.includes(marker), marker).toBe(true);
    for (const marker of seedA.held) expect(text.includes(marker), marker).toBe(false);
    expect(text).not.toContain('held-');
  });

  it('never the player\'s own account id, and nothing of a second player: no text, no id, no document of theirs', async () => {
    const a = JSON.stringify((await copyFor(A)).file);
    const b = JSON.stringify((await copyFor(B)).file);
    expect(a).not.toContain(A);
    for (const other of [B, 'kept-b-', 'held-b-', '_b_']) expect(a.includes(other), other).toBe(false);
    for (const other of [A, 'kept-a-', 'held-a-', '_a_']) expect(b.includes(other), other).toBe(false);
    // and B's own file is whole: the same copy, of B's documents
    for (const marker of seedB.kept) expect(b.includes(marker), marker).toBe(true);
    // with B's documents gone from the database, A's file is the same file
    expect(JSON.stringify((await copyFor(A, seedA.docs)).file)).toBe(a);
  });

  it('is plain data: it reads back from its own JSON unchanged', async () => {
    const { file } = await copyFor(A);
    expect(JSON.parse(JSON.stringify(file))).toEqual(file);
  });

  it('the three stores of the player\'s that the build prompt\'s list does not name stay out whole: no acceptance, no request, no line of the history', async () => {
    const { file, rows } = await copyFor(A);
    const text = JSON.stringify(file);
    // each is there to be found, and none of it is in the file: the notice's time, the requests' times, the history's
    expect(seedA.docs[`playerNotices/${A}`].acceptedAt).toBe('2026-12-19T09:00:00.000Z');
    expect(seedA.docs['ideaCheckRequests/s_a_1'].open.at).toBe('2026-12-19T15:00:00.000Z');
    for (const time of ['T09:00:00.000Z', 'T15:00:00.000Z', 'T10:01:00.000Z', 'T10:02:00.000Z', 'T10:03:00.000Z', 'T10:04:00.000Z']) expect(text.includes(time), time).toBe(false);
    for (const word of ['acceptedAt', 'requestId', 'check_ran', 'step_ran', 'plan_followed', 'checkId', '"woke"', 'wokenBy']) expect(text.includes(word), word).toBe(false);
    expect(rows.filter((r) => ['notice', 'checkRequests', 'events'].includes(r.key)).map((r) => [r.key, r.found, r.copied])).toEqual([['notice', 1, 0], ['checkRequests', 1, 0], ['events', 4, 0]]);
  });

  // [the part in the file, the stored document, where in it the part's fields are stored, the fields that stay out]
  const STAYS_OUT = [
    ['forms[0].session', 'sharedResearchSessions/s_a_1', '', ['userId', 'shape', 'requestId', 'itemKey', 'entry', 'researchWorkId', 'adoption', 'retrieval', 'provenance', 'form', 'exchanges[0].exchangeId', 'exchanges[1].lines', 'lastStep.requestKey', 'question.proposedAt', 'offerId', 'planRow', 'planRow.cameFrom.offerId', 'planRow.sells', 'planRow.idea']],
    ['forms[0].form', 'sharedResearchSessions/s_a_1', 'form.', ['cost', 'route.line', 'route.said', 'premise.findingId', 'candidates[0].findingIds', 'fields.fact.findingId', 'fields.peers.items[0].findingId', 'fields.nextCheck.earningsSymbol', 'steps[0].costUsd', 'steps[0].model', 'steps[0].searches', 'notes[0].code']],
    ['research[0]', 'researchWork/rw_a_1', '', ['researchWorkId', 'userId', 'origin', 'sessionId', 'telemetry', 'summaryRevisions', 'superseded', 'lines', 'age', 'summary.rev', 'summary.basedOn', 'findings[0].findingId', 'findings[0].statusReason', 'findings[0].supersedes', 'findings[0].source.recordKind', 'findings[0].source.recordId']],
    ['plans[0]', 'ideaPlans/s_a_1', '', ['schema', 'userId', 'source', 'archetype', 'wordsVersion', 'lastCheck', 'reviewDate', 'marketFacts', 'marks', 'sizing', 'bookIdeaId', 'health.strainedChecks', 'health.calmChecks', 'nextCheck.earningsSymbol', 'nextCheck.setOn', 'known[0].source.findingId', 'research.cost', 'research.route.line']],
    ['planUpdates[0]', 'ideaUpdates/update_a_1', '', ['schema', 'updateId', 'checkId', 'userId', 'wokenBy', 'figures', 'priceTest.why', 'wordsVersion', 'wokenMoves[0].id', 'line.code', 'items[0].id', 'items[1].id', 'items[1].figures', 'items[2].id', 'moves.stock.fromCloseRestated', 'moves.market.fromSymbol', 'moves.market.reason']],
  ];
  // made by the route's view at the moment of a read and never stored, so the fixture cannot plant them: the view of a
  // record answers with them, and the copy's list for a record leaves them out
  const VIEW_MADE = ['research[0].superseded', 'research[0].lines', 'research[0].age'];

  it.each(STAYS_OUT)('%s: each field that stays out is absent', async (part, _doc, _prefix, paths) => {
    const { file } = await copyFor(A);
    expect(holds(file.parts, part), part).toBe(true);
    for (const p of paths) expect(holds(file.parts, `${part}.${p}`), `${part}.${p}`).toBe(false);
  });

  it.each(STAYS_OUT)('%s: the fixture plants every one of those fields in the stored document (the row above would pass on nothing otherwise)', (part, doc, prefix, paths) => {
    const stored = seedA.docs[doc];
    expect(stored, doc).toBeTruthy();
    const planted = paths.filter((p) => !VIEW_MADE.includes(`${part}.${p}`));
    expect(planted.length).toBeGreaterThan(10);
    for (const p of planted) expect(holds(stored, `${prefix}${p}`), `${doc} ${prefix}${p}`).toBe(true);
  });

  it('the part whose list is this module\'s own, field for field: an update', async () => {
    const { parts } = (await copyFor(A)).file;
    expect(parts.planUpdates).toEqual([{
      planId: 's_a_1', symbol: 'MUCH', night: '2026-12-19', at: '2026-12-19T11:00:00.000Z', result: 'read_through',
      health: { before: 'holding', after: 'holding' },
      line: { text: 'kept-a-update-line', by: 'kept-a-update-line-by' },
      items: [
        { kind: 'headline', title: 'kept-a-update-item-title', url: 'https://example.test/news', source: 'example.test', publication: 'Example Wire', publishedDate: '2026-12-19', quote: 'kept-a-update-item-quote' },
        { kind: 'report', symbol: 'MUCH', date: '2026-12-19', period: '2026-09-30', epsActual: 1.21, epsEstimate: 1.1 },
        { kind: 'move', symbol: 'MUCH', day: '2026-12-19', move: 0.051, fundSymbol: 'SMH', fundMove: 0.011, marketSymbol: 'SPY', marketMove: 0.002 },
      ],
      moves: {
        from: '2026-12-17', to: '2026-12-19',
        stock: { symbol: 'MUCH', fromClose: 100, toClose: 105.1, move: 0.051 },
        fund: { symbol: 'SMH', fromClose: 200, toClose: 202.2, move: 0.011 },
        market: { symbol: 'SPY', fromClose: null, toClose: 600, move: null },
      },
      wokenMoves: [{ kind: 'move', symbol: 'MUCH', day: '2026-12-19', move: 0.051, fundSymbol: 'SMH', fundMove: 0.011, marketSymbol: 'SPY', marketMove: 0.002 }],
      priceTest: { running: false, since: '2026-12-19' },
      read: { headlines: 41, headlinesCut: false, priceNights: 63, reportCalendar: true },
      knownAdded: true, planEnded: false, nextCheckDate: '2026-12-29',
    }]);
  });

  it('an update with no price test, and one of an earlier check that says nothing of what it read: the first says none, the second has no such field', async () => {
    const { read: _read, wokenMoves: _woken, ...older } = seedA.docs['ideaUpdates/update_a_1'];
    const { file, unshaped } = await copyFor(A, { ...seedA.docs, 'ideaUpdates/update_a_1': { ...older, priceTest: null } });
    const [update] = file.parts.planUpdates;
    expect([update.priceTest, Object.hasOwn(update, 'read'), Object.hasOwn(update, 'wokenMoves'), unshaped]).toEqual([null, false, false, []]);
  });

  it('the parts cut by the app\'s own lists hold no key those lists do not name', async () => {
    const { parts } = (await copyFor(A)).file;
    const named = (shape) => Object.keys(shape).sort();
    for (const { session, form, startedFrom = {}, cameFrom = {}, sells = '', ...rest } of parts.forms) {
      expect(Object.keys(rest)).toEqual([]);
      expect(named(PLAYER_ANSWER.session)).toEqual(expect.arrayContaining(Object.keys(session)));
      expect(named(PLAYER_ANSWER.form)).toEqual(expect.arrayContaining(Object.keys(form)));
      expect(named(PLAYER_ANSWER.run.startedFrom)).toEqual(expect.arrayContaining(Object.keys(startedFrom)));
      // of where the plan came from, the kind alone: the tab's list names the offered direction's id too, and a copy never holds it
      expect(['kind']).toEqual(expect.arrayContaining(Object.keys(cameFrom)));
      expect(typeof sells).toBe('string');
    }
    expect([PLAYER_ANSWER.rows[0].cameFrom, PLAYER_ANSWER.rows[0].sells]).toEqual([{ kind: true, offerId: true }, true]);
    for (const p of parts.plans) expect(named(PLAYER_ANSWER.plan)).toEqual(expect.arrayContaining(Object.keys(p)));
    for (const r of parts.research) expect(named(PLAYER_ANSWER.record).filter((key) => key !== 'age')).toEqual(expect.arrayContaining(Object.keys(r)));
    // and each holds what a reader looks for first
    expect(parts.forms[0].form.input.text).toBe('kept-a-typed-1');
    expect(parts.forms[0].session).toMatchObject({ sessionId: 's_a_1', createdAt: '2026-12-19T09:30:00.000Z' });
    expect(parts.plans[0]).toMatchObject({ planId: 's_a_1', status: 'following', createdAt: '2026-12-19T10:00:00.000Z' });
    expect(parts.research[0].findings).toEqual([{ kind: 'fact', symbol: 'MUCH', fact: 'kept-a-finding-1-1', source: { label: 'kept-a-finding-source-1-1', url: 'https://example.test/source' }, at: '2026-12-19T09:35:00.000Z', asOf: '2026-12-19', status: 'verified' }]);
  });

  it('where a direction started: the place and the player\'s own words, on the form that has them; on one that began without, no word of it', async () => {
    const { parts } = (await copyFor(A)).file;
    expect(parts.forms.map((f) => Object.keys(f))).toEqual([['session', 'form', 'startedFrom', 'cameFrom', 'sells'], ['session', 'form']]);
    expect(parts.forms[0].startedFrom).toEqual({ place: 'x', thought: 'kept-a-started-from-1' });
    // the plan followed is matched to its form by their one id, so the thought it began with is in the file once
    expect(parts.plans[0].planId).toBe(parts.forms[0].session.sessionId);
    // each of a run's companies has a form, and the run's thought goes with it to each (directionPlans/fanOut.js): so in the copy
    const [one, two] = ['s_a_1', 's_a_2'].map((id) => seedA.docs[`sharedResearchSessions/${id}`]);
    const others = Object.fromEntries(['s_a_2', 's_a_3'].map((id) => [`sharedResearchSessions/${id}`, { ...two, sessionId: id, startedFrom: one.startedFrom }]));
    const each = (await copyFor(A, { ...seedA.docs, ...others })).file.parts.forms;
    expect(each.map((f) => [f.session.sessionId, f.startedFrom])).toEqual(['s_a_1', 's_a_2', 's_a_3'].map((id) => [id, parts.forms[0].startedFrom]));
    // what is stored and is not one is left out whole, as on the run and the plan's page, and refuses nothing
    for (const broken of [{ place: 'elsewhere', thought: 'words' }, { place: 'x' }, { place: 'x', thought: ' ' }, 'words', null]) {
      const stored = seedA.docs['sharedResearchSessions/s_a_1'];
      const { file, unshaped } = await copyFor(A, { ...seedA.docs, 'sharedResearchSessions/s_a_1': { ...stored, startedFrom: broken } });
      expect([Object.keys(file.parts.forms[0]), unshaped], JSON.stringify(broken)).toEqual([['session', 'form', 'cameFrom', 'sells'], []]);
    }
  });

  // Plain plan ideas, Part A. The build prompt, section 4: "the player's copy and removal cover what is newly stored" (rule 12: "A new
  // stored field of a player's plan joins the player's copy and the removal, with their tests"). The plan thread's ruling of
  // 27 Dec 2026, D11: "The offered id stays out of a player's copy of their data." Newly stored: the offered direction's id, at the top
  // of the session and on the board's row, and that row's `cameFrom.kind` and `sells`.
  const SESSION_1 = 'sharedResearchSessions/s_a_1';
  const withRow = (planRow, more = {}) => ({ ...seedA.docs, [SESSION_1]: { ...seedA.docs[SESSION_1], planRow, ...more } });
  it('where a plan came from and what its company sells: the row\'s kind and its "sells" line go in, beside the form they belong to', async () => {
    const stored = seedA.docs[SESSION_1];
    expect([stored.offerId, stored.planRow]).toEqual(['held-a-offer-id-1', {
      cameFrom: { kind: 'offered', offerId: 'held-a-row-offer-id-1' }, sells: 'kept-a-row-sells-1', idea: 'held-a-row-idea-1',
      direction: 'held-a-row-direction-1', name: 'held-a-row-name-1', question: 'held-a-row-question-1', test: { line: 'held-a-row-test-1' },
    }]);
    const { file, unshaped } = await copyFor(A);
    expect([file.parts.forms[0].cameFrom, file.parts.forms[0].sells, unshaped]).toEqual([{ kind: 'offered' }, 'kept-a-row-sells-1', []]);
    // each kind the row can keep, as kept
    for (const kind of CAME_FROM_KINDS) {
      const [form] = (await copyFor(A, withRow({ cameFrom: { kind, offerId: null }, sells: 'A made-up line.' }))).file.parts.forms;
      expect([form.cameFrom, form.sells], kind).toEqual([{ kind }, 'A made-up line.']);
    }
    // a form that has no row (the second form: it never finished), or a row from before this build, has neither, and no line says so
    expect(Object.keys(file.parts.forms[1])).toEqual(['session', 'form']);
    const { planRow: _row, ...rowless } = stored;
    expect(Object.keys((await copyFor(A, { ...seedA.docs, [SESSION_1]: rowless })).file.parts.forms[0])).toEqual(['session', 'form', 'startedFrom']);
    expect(Object.keys((await copyFor(A, withRow({ idea: 'An older row.' }))).file.parts.forms[0])).toEqual(['session', 'form', 'startedFrom']);
  });

  it('the copy\'s list of kinds is the row\'s own list', () => {
    expect(CAME_FROM_KINDS).toEqual(ROW_CAME_FROM_KINDS);
    expect(Object.isFrozen(CAME_FROM_KINDS)).toBe(true);
  });

  // Plain plan ideas, Part B (the build prompt's rule 12: "A new stored field of a player's plan joins the player's
  // copy and the removal, with their tests."). The stored field is `plainLines`: beside the form at the top of its
  // session, and, once the plan is followed, on the plan. Every value below is made up.
  it('a plan\'s plain lines: the two lines a screen may show go in, on the form and on the followed plan; how they were written stays out', async () => {
    const onSession = {
      schema: 'plain-lines/1', wordsVersion: 1, state: 'done', startedAt: 'held-a-plain-started', at: 'held-a-plain-at', route: 'held-a-plain-route',
      call: { made: true, why: 'held-a-plain-why', failed: 'held-a-plain-failed', timedOut: false, model: 'held-a-plain-model', inputTokens: 987654, outputTokens: 876543, costUsd: 0.765432, elapsedMs: 654321, budgetMs: 543210 },
      test: { by: 'held-a-plain-by', written: 'held-a-plain-test-written', trimmed: 'held-a-plain-trimmed', refused: null, shown: 'kept-a-plain-test-shown', hash: 'held-a-plain-test-hash' },
      question: { by: 'held-a-plain-by', written: 'held-a-plain-question-written', trimmed: null, refused: { reason: 'held-a-plain-reason', category: 'held-a-plain-category' }, shown: null, hash: 'held-a-plain-question-hash' },
    };
    const onPlan = {
      schema: 'plain-lines/1', wordsVersion: 1,
      test: { shown: 'kept-a-plan-test-shown', hash: 'held-a-plan-test-hash' }, question: { shown: 'kept-a-plan-question-shown', hash: 'held-a-plan-question-hash' },
    };
    const PLAN_1 = 'ideaPlans/s_a_1';
    const { file, unshaped } = await copyFor(A, { ...seedA.docs, [SESSION_1]: { ...seedA.docs[SESSION_1], plainLines: onSession }, [PLAN_1]: { ...seedA.docs[PLAN_1], plainLines: onPlan } });
    expect(unshaped).toEqual([]);
    // the line a screen may show, and null where the line was refused or never came
    expect(file.parts.forms[0].plainLines).toEqual({ test: { shown: 'kept-a-plain-test-shown' }, question: { shown: null } });
    expect(file.parts.plans[0].plainLines).toEqual({ test: { shown: 'kept-a-plan-test-shown' }, question: { shown: 'kept-a-plan-question-shown' } });
    // the line as the model wrote it, a refusal's reason, the hashes, the route word, the call's cost and time: none of it
    expect(JSON.stringify(file)).not.toMatch(/held-a-plain|held-a-plan-|987654|876543|765432|654321|543210/);
    // it is beside the form, never inside it
    expect(Object.hasOwn(file.parts.forms[0].form, 'plainLines')).toBe(false);
    // a form and a plan with no plain lines (every one before this build, and every one while the switch is off): no
    // such key, and everything else in the file is the same
    const bare = await copyFor(A);
    expect(Object.hasOwn(bare.file.parts.forms[0], 'plainLines')).toBe(false);
    expect(Object.hasOwn(bare.file.parts.plans[0], 'plainLines')).toBe(false);
    const { plainLines: _onForm, ...formRest } = file.parts.forms[0];
    const { plainLines: _onPlan, ...planRest } = file.parts.plans[0];
    expect(formRest).toEqual(bare.file.parts.forms[0]);
    expect(planRest).toEqual(bare.file.parts.plans[0]);
    expect({ ...file.parts, forms: [formRest, ...file.parts.forms.slice(1)], plans: [planRest, ...file.parts.plans.slice(1)] }).toEqual(bare.file.parts);
    // a field that is no record goes nowhere, and costs the form and the plan nothing else
    for (const odd of ['a string', 7, null, [1], true]) {
      const { file: f } = await copyFor(A, { ...seedA.docs, [SESSION_1]: { ...seedA.docs[SESSION_1], plainLines: odd }, [PLAN_1]: { ...seedA.docs[PLAN_1], plainLines: odd } });
      expect(f.parts.forms[0], JSON.stringify(odd)).toEqual(bare.file.parts.forms[0]);
      expect(f.parts.plans[0], JSON.stringify(odd)).toEqual(bare.file.parts.plans[0]);
    }
    // a record with neither line: nothing of it is kept
    const { file: empty } = await copyFor(A, { ...seedA.docs, [SESSION_1]: { ...seedA.docs[SESSION_1], plainLines: { schema: 'plain-lines/1', call: onSession.call } } });
    expect(empty.parts.forms[0]).toEqual(bare.file.parts.forms[0]);
  });

  // What a plan keeps from the moment it was followed (the plan thread's page of 31 Dec 2026, part 2: the copy of a player's
  // data shows the new field). The stored field is `atFollow`, on the plan. Every value below is made up.
  it('what a plan keeps from its follow: the whole field goes in, under its own name, leaf by leaf; a plan without it has no such key', async () => {
    const PLAN_1 = 'ideaPlans/s_a_1';
    const kept = { family: 'kept-a-family', sectorFund: { fund: 'kept-a-fund', listVersion: 'kept-a-list' }, until: { day: 'kept-a-day', from: 'kept-a-from' } };
    const withIt = (atFollow) => copyFor(A, { ...seedA.docs, [PLAN_1]: { ...seedA.docs[PLAN_1], atFollow } });
    const { file, unshaped } = await withIt({ ...kept, later: 'held-a-later-field', sectorFund: { ...kept.sectorFund, extra: 'held-a-fund-extra' }, until: { ...kept.until, group: 'held-a-group' } });
    expect(unshaped).toEqual([]);
    expect(file.parts.plans[0].atFollow).toEqual(kept);
    // a field this list does not name stays out until it is named here
    expect(JSON.stringify(file)).not.toMatch(/held-a-later|held-a-fund-extra|held-a-group/);
    // each fact null where the plan holds null; the whole field null where the rule that makes it failed at the follow
    const nulls = { family: null, sectorFund: { fund: null, listVersion: 'kept-a-list' }, until: null };
    expect((await withIt(nulls)).file.parts.plans[0].atFollow).toEqual(nulls);
    expect((await withIt(null)).file.parts.plans[0].atFollow).toBeNull();
    // a field that is no record is read as null: nothing of it is copied
    for (const odd of ['a string', 7, [1], true]) expect((await withIt(odd)).file.parts.plans[0].atFollow, JSON.stringify(odd)).toBeNull();
    // a plan made before this build: no such key, and everything else in the file is the same
    const bare = await copyFor(A);
    expect(Object.hasOwn(bare.file.parts.plans[0], 'atFollow')).toBe(false);
    const { atFollow: _kept, ...planRest } = file.parts.plans[0];
    expect(planRest).toEqual(bare.file.parts.plans[0]);
    expect({ ...file.parts, plans: [planRest, ...file.parts.plans.slice(1)] }).toEqual(bare.file.parts);
    // with the plan's plain lines beside it, both go in
    const lines = { test: { shown: 'kept-a-plan-test-shown' }, question: { shown: null } };
    const both = await copyFor(A, { ...seedA.docs, [PLAN_1]: { ...seedA.docs[PLAN_1], atFollow: kept, plainLines: lines } });
    expect([both.file.parts.plans[0].atFollow, both.file.parts.plans[0].plainLines]).toEqual([kept, lines]);
  });

  it('the offered direction a plan came from: its id is in no part of the copy, from the top of the session or from the row; nor is the rest of the row', async () => {
    const { file } = await copyFor(A);
    const text = JSON.stringify(file);
    for (const word of ['offerId', 'planRow', 'held-a-offer-id-1', 'held-a-row-offer-id-1', 'held-a-row-idea-1', 'held-a-row-direction-1', 'held-a-row-name-1', 'held-a-row-question-1', 'held-a-row-test-1']) expect(text.includes(word), word).toBe(false);
    expect(JSON.stringify(file.parts.forms[0].cameFrom)).toBe('{"kind":"offered"}');
    // with the id gone from the stored session, at the top and on the row, the file is the same file: nothing of the copy is made from it
    const { offerId: _id, ...top } = seedA.docs[SESSION_1];
    const idless = { ...top, planRow: { ...top.planRow, cameFrom: { kind: 'offered' } } };
    expect((await copyFor(A, { ...seedA.docs, [SESSION_1]: idless })).file.parts).toEqual(file.parts);
  });

  it('a row that keeps something else in their place: that fact is left out, the other stays, and nothing is refused', async () => {
    const keysOf = async (planRow) => { const { file, unshaped } = await copyFor(A, withRow(planRow)); return [Object.keys(file.parts.forms[0]).slice(3), unshaped]; };
    for (const cameFrom of [null, undefined, 'offered', 7, [], {}, { kind: 'somewhere' }, { kind: 7 }, { offerId: 'held-a-row-offer-id-1' }]) {
      expect(await keysOf({ cameFrom, sells: 'A made-up line.' }), JSON.stringify(cameFrom)).toEqual([['sells'], []]);
    }
    for (const sells of [null, undefined, '', 7, {}, ['A made-up line.']]) {
      expect(await keysOf({ cameFrom: { kind: 'thought', offerId: null }, sells }), JSON.stringify(sells)).toEqual([['cameFrom'], []]);
    }
    for (const planRow of [null, 'a row', 7, []]) expect(await keysOf(planRow), JSON.stringify(planRow)).toEqual([[], []]);
    // a key beside the kind is never copied, whatever it is called
    const { file } = await copyFor(A, withRow({ cameFrom: { kind: 'area', offerId: 'held-a-row-offer-id-1', text: 'held-a-row-idea-1' }, sells: 'A made-up line.' }));
    expect(file.parts.forms[0].cameFrom).toEqual({ kind: 'area' });
  });

  it('a finding that a later finding replaced is not in the copy; the record\'s age (days from a read) is not either', async () => {
    const { parts } = (await copyFor(A)).file;
    expect(parts.research.map((r) => r.findings.length)).toEqual([1, 1]);
    expect(JSON.stringify(parts.research)).not.toContain('finding-replaced');
    expect(parts.research.every((r) => !Object.hasOwn(r, 'age'))).toBe(true);
    // the same file whatever the moment it is made at: nothing in it is counted from now
    const later = copyOf({ stores: (await readPlayerStores(makeCopyDb(BOTH), A)).stores, madeAt: '2027-03-01T00:00:00.000Z' });
    expect(later.file.parts).toEqual((await copyFor(A)).file.parts);
  });

  it('a plan its own price test ended carries the day of the close that ended it; one the player stopped has none to carry', async () => {
    const endedAs = async (ended) => (await copyFor(A, { ...seedA.docs, 'ideaPlans/s_a_1': { ...seedA.docs['ideaPlans/s_a_1'], status: 'ended', ended } })).file.parts.plans[0].ended;
    const byCode = { at: '2026-12-22T12:30:00.000Z', by: 'code', reason: 'wrong_if_price', day: '2026-12-21' };
    expect(await endedAs({ ...byCode, checkId: 'held-back' })).toEqual(byCode);
    const byPlayer = { at: '2026-12-22T12:30:00.000Z', by: 'player', reason: 'player_stopped' };
    expect(await endedAs(byPlayer)).toEqual(byPlayer);
  });

  it('each list is oldest first, whatever order the store answers in: the forms, the research, the plans, the updates', async () => {
    const more = {
      ...seedA.docs,
      'ideaPlans/s_a_0': { ...seedA.docs['ideaPlans/s_a_1'], planId: 's_a_0', createdAt: '2026-12-01T10:00:00.000Z' },
      'ideaUpdates/update_a_0': { ...seedA.docs['ideaUpdates/update_a_1'], night: '2026-12-02', at: '2026-12-02T11:00:00.000Z' },
      'ideaUpdates/update_a_2': { ...seedA.docs['ideaUpdates/update_a_1'], night: '2026-12-19', at: '2026-12-19T10:59:00.000Z' },
    };
    const { parts } = (await copyFor(A, more)).file;
    expect(parts.forms.map((f) => f.session.sessionId)).toEqual(['s_a_1', 's_a_2']);
    expect(parts.research.map((r) => r.createdAt)).toEqual(['2026-12-19T09:30:00.000Z', '2026-12-19T14:00:00.000Z']);
    expect(parts.plans.map((p) => p.planId)).toEqual(['s_a_0', 's_a_1']);
    expect(parts.planUpdates.map((u) => u.at)).toEqual(['2026-12-02T11:00:00.000Z', '2026-12-19T10:59:00.000Z', '2026-12-19T11:00:00.000Z']);
  });

  it('every part is a list, and a player with no notice on file gets the same file', async () => {
    const whole = (await copyFor(A)).file;
    const { file } = await copyFor(A, without(seedA.docs, `playerNotices/${A}`));
    for (const [name, value] of Object.entries(file.parts)) expect(Array.isArray(value), name).toBe(true);
    expect(file).toEqual(whole);
  });
});

// Monitoring in tabs, the screens: ruling 12 of 27 Dec 2026, "the player's copy gains who wrote the line, the price test's state and what the check
// read". The panel itself says which stored fields it shows: the ones whose change, or whose absence, changes what the route sends a player. What a
// player pressed on an update (its mark and its answers) comes from the dated history, not from the update.
describe('the update panel and the copy: every stored field of an update that the panel shows is in the file', () => {
  const plan = seedA.docs['ideaPlans/s_a_1'];
  const seeded = seedA.docs['ideaUpdates/update_a_1'];
  /** The made-up update with codes the panel can read: a price move woke its check, its health moved, and its price test stopped. */
  const STORED = {
    ...seeded, checkId: plan.lastCheck.checkId, health: { before: 'holding', after: 'strained' }, wokenBy: ['unusual_move'], line: { text: 'A line.', by: 'model', code: 'some_line' },
    figures: 'earnings_per_share_only', priceTest: { running: false, why: 'price_split_no_ratio', since: '2026-12-10' },
  };
  // the check that met the cause says the price test's line itself, and the panel then does not say it twice
  const TOLD = { ...STORED, line: { ...STORED.line, code: 'price_test_stopped' } };
  /** What the route sends a player of a stored update, as the newest one and as an earlier one. */
  const sentOf = (update) => JSON.stringify([[update], [{ ...STORED, updateId: 'a-newer-one', night: '2026-12-22' }, update]].map((updates) => pick(
    panelOf({ plan, updates: { updates, more: false }, price: null, scan: null, todayEt: '2026-12-23', checksOn: true, requestsOn: true, pictureOn: false }), PLAYER_ANSWER.panel,
  )));
  const leavesOf = (value, at = '') => (value !== null && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, held]) => leavesOf(held, Array.isArray(value) ? `${at}[${key}]` : [at, key].filter(Boolean).join('.'))) : [at]);
  const keysOf = (path) => path.replace(/\[(\d+)\]/g, '.$1').split('.');
  const valueAt = (value, path) => keysOf(path).reduce((at, key) => at?.[key], value);
  const otherThan = (v) => (typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : /^\d{4}-\d{2}-\d{2}/.test(v) ? v.replace(/^\d{4}-\d{2}-\d{2}/, '2026-12-01') : `${v}, another`);
  /** The update with one field another, or gone. */
  const withField = (update, path, isGone) => {
    const next = structuredClone(update);
    const keys = keysOf(path);
    const key = keys.pop();
    const holder = keys.reduce((at, one) => at[one], next);
    if (!isGone) holder[key] = otherThan(holder[key]); else if (Array.isArray(holder)) holder.splice(Number(key), 1); else delete holder[key];
    return next;
  };
  const SHOWN = [...new Set([STORED, TOLD].flatMap((update) => leavesOf(update).filter((path) => [true, false].some((isGone) => sentOf(withField(update, path, isGone)) !== sentOf(update)))))];
  const inFile = copyStoreOf('updates').shape(STORED);
  const missingIn = (file) => SHOWN.filter((path) => !holds(file, path) || valueAt(file, path) !== valueAt(STORED, path)).sort();

  it('the fields it shows, found by changing one at a time: who wrote the line, the price test, what the check read and the move that woke it are among them', () => {
    expect(SHOWN.length).toBeGreaterThan(40);
    expect(SHOWN).toEqual(expect.arrayContaining([
      'night', 'result', 'health.before', 'line.text', 'line.by', 'priceTest.running', 'priceTest.since', 'read.headlines', 'read.headlinesCut', 'read.priceNights', 'read.reportCalendar',
      'items[0].title', 'items[1].epsActual', 'items[2].move', 'wokenMoves[0].symbol', 'wokenMoves[0].day', 'wokenMoves[0].move', 'planEnded',
    ]));
    // and what it does not send at all is not found
    for (const quiet of ['userId', 'schema', 'wordsVersion', 'items[0].id', 'wokenMoves[0].id', 'nextCheckDate']) expect(SHOWN, quiet).not.toContain(quiet);
  });
  it('each is in the file as it is stored, but two ids and our codes, which the panel turns into words or into a yes or no', () => {
    expect(missingIn(inFile)).toEqual(['checkId', 'figures', 'line.code', 'priceTest.why', 'updateId', 'wokenBy[0]']);
  });
  it('planted: a file without one of them is seen', () => {
    const { read: _read, ...noRead } = inFile;
    expect(missingIn(noRead)).toEqual(expect.arrayContaining(['read.headlines', 'read.headlinesCut', 'read.priceNights', 'read.reportCalendar']));
    expect(missingIn({ ...inFile, line: { text: inFile.line.text } })).toContain('line.by');
    expect(missingIn({ ...inFile, wokenMoves: [{ ...inFile.wokenMoves[0], move: 0 }] })).toContain('wokenMoves[0].move');
  });
});

describe('a document that cannot be read as what its store holds: named by its path, and not in the file', () => {
  it.each([
    ['a research record whose findings hold what is no finding', 'researchWork/rw_a_1', (d) => ({ ...d, findings: [null] })],
    ['a plan that holds no field a player reads', 'ideaPlans/s_a_1', (d) => ({ userId: d.userId, wordsVersion: 'x' })],
    ['an update that holds no field a player reads', 'ideaUpdates/update_a_1', (d) => ({ userId: d.userId, schema: 'x' })],
    // the review's NC-4: a document with the owner's fields and little else is no document of its store
    ['a session with no form', 'sharedResearchSessions/s_a_1', (d) => ({ userId: d.userId, shape: 'form', sessionId: d.sessionId, createdAt: d.createdAt, updatedAt: d.updatedAt })],
    ['a session with a form and no id', 'sharedResearchSessions/s_a_1', ({ sessionId, ...rest }) => (sessionId ? rest : rest)],
    ['a session with a form and no time', 'sharedResearchSessions/s_a_1', ({ createdAt, ...rest }) => (createdAt ? rest : rest)],
    ['a research record with the owner\'s fields alone', 'researchWork/rw_a_1', (d) => ({ userId: d.userId, origin: d.origin })],
    ['a research record with no state', 'researchWork/rw_a_1', ({ state, ...rest }) => (state ? rest : rest)],
    ['a research record with no time', 'researchWork/rw_a_1', ({ createdAt, ...rest }) => (createdAt ? rest : rest)],
    ['a plan with no id', 'ideaPlans/s_a_1', ({ planId, ...rest }) => (planId ? rest : rest)],
    ['a plan with no time', 'ideaPlans/s_a_1', ({ createdAt, ...rest }) => (createdAt ? rest : rest)],
    ['an update with no plan', 'ideaUpdates/update_a_1', ({ planId, ...rest }) => (planId ? rest : rest)],
    ['an update with no time', 'ideaUpdates/update_a_1', ({ at, ...rest }) => (at ? rest : rest)],
  ])('%s', async (_, path, change) => {
    const docs = { ...seedA.docs, [path]: change(seedA.docs[path]) };
    const out = await copyFor(A, docs);
    expect(out.unshaped).toEqual([{ store: path.split('/')[0], path }]);
    expect(JSON.stringify(out.unshaped)).not.toMatch(/kept-|held-/);
    // it is not in the file, and the store's row counts it as found and not copied
    const row = out.rows.find((r) => r.label === path.split('/')[0]);
    expect(row.found - row.copied).toBe(1);
  });
  it('the fixture\'s own documents all pass: nothing is refused on a whole player', async () => {
    expect((await copyFor(A)).unshaped).toEqual([]);
    expect((await copyFor(B)).unshaped).toEqual([]);
  });
  it('the copy\'s time must be one', () => {
    for (const bad of [undefined, null, '', 'soon', 42]) expect(() => copyOf({ stores: [], madeAt: bad }), String(bad)).toThrow(TypeError);
  });
});

describe('the page that goes with the file', () => {
  it('names the file, says what each part is with its count, and holds no player\'s id and no text of theirs', async () => {
    const { file } = await copyFor(A);
    const page = pageOf({ file, fileName: 'the-file.json' });
    expect(page.split('\n')[0]).toBe('FantasyTrades: a copy of your work');
    expect(page).toContain(`Made ${MADE_AT} (UTC).`);
    expect(page).toContain('This page comes with one file: the-file.json');
    for (const [part, count] of [['forms', 2], ['research', 2], ['plans', 1], ['planUpdates', 1]]) expect(page).toContain(`\n${part} (${count})\n  `);
    expect(COPY_PARTS).toHaveLength(4);
    for (const p of COPY_PARTS) expect(page).toContain(`  ${p.words}`);
    for (const gone of ['checkRequests', 'history', 'notice (']) expect(page.includes(gone), gone).toBe(false);
    expect(page).not.toContain(A);
    expect(page).not.toMatch(/kept-|held-/);
    // plain text: no control character but the line break
    expect(/^[\x20-\x7E\n]+$/.test(page)).toBe(true);
  });
  it('an empty part reads (0)', async () => {
    const { file } = await copyFor(A, without(seedA.docs, 'ideaUpdates/update_a_1'));
    expect(pageOf({ file, fileName: 'x.json' })).toContain('\nplanUpdates (0)\n');
  });
  it('the files\' name: the time, then whose copy it is', () => {
    expect(stampOf(MADE_AT)).toBe('2026-12-24T21-02-00-000Z');
    expect(copyStemOf({ uid: A, madeAt: MADE_AT })).toBe(`2026-12-24T21-02-00-000Z-player-copy-${A}`);
  });
});
