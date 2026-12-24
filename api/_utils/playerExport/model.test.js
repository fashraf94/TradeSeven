// api/_utils/playerExport/model.test.js
//
// What goes in the copy of one player's work, and what stays out (model.js), on a made-up player whose documents have
// the shapes their writers store (__fixtures__/copySeed.js), read through the copy's own reads (firestore.js) on the
// removal's database double. The two lists of stores held equal; each store in or out, by name; each field that stays
// out, by its path; every text that must be in the file and none that must not; nothing of a second player; the order;
// a document that cannot be read; the page. Every sentence below is made up.

import { describe, it, expect } from 'vitest';
import {
  REMOVAL_STORES, COPY_STORES, COPY_PARTS, COPY_KIND, COPY_VERSION, storeListProblemsOf, copyStoreOf, copyOf, pageOf, copyStemOf, stampOf,
} from './model.js';
import { readPlayerStores } from './firestore.js';
import { copySeed, makeCopyDb } from './__fixtures__/copySeed.js';
import { PLAYER_ANSWER } from '../invitedPlayers/playerView.js';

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
  it('five kinds of work and two of the player\'s own acts go in; our bookkeeping stays out whole', () => {
    expect(Object.fromEntries(COPY_STORES.map((s) => [s.key, s.part]))).toEqual({
      notice: 'notice',
      refusals: null, ops: null, ledger: null, quota: null,
      wakes: null,
      checkRequests: 'checkRequests',
      checks: null,
      updates: 'planUpdates',
      plans: 'plans',
      planIndex: null,
      records: 'research',
      events: 'history',
      sessions: 'forms',
    });
  });
  it('every store says why, a store that goes in has its shape and its order, and one that stays out has neither', () => {
    for (const s of COPY_STORES) {
      expect(typeof s.why === 'string' && s.why.length > 0, s.key).toBe(true);
      expect([typeof s.shape, typeof s.order], s.key).toEqual(s.part === null ? ['undefined', 'undefined'] : ['function', 'function']);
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
    expect(Object.keys(file.parts)).toEqual(['forms', 'research', 'plans', 'planUpdates', 'checkRequests', 'history', 'notice']);
    expect(Object.fromEntries(Object.entries(file.parts).map(([k, v]) => [k, Array.isArray(v) ? v.length : v === null ? 0 : 1]))).toEqual({
      forms: 2, research: 2, plans: 1, planUpdates: 1, checkRequests: 1, history: 3, notice: 1,
    });
    expect(rows.map((r) => [r.key, r.found, r.copied, r.part])).toEqual([
      ['notice', 1, 1, 'notice'], ['refusals', 1, 0, null], ['ops', 1, 0, null], ['ledger', 1, 0, null], ['quota', 1, 0, null], ['wakes', 1, 0, null],
      ['checkRequests', 1, 1, 'checkRequests'], ['checks', 1, 0, null], ['updates', 1, 1, 'planUpdates'], ['plans', 1, 1, 'plans'], ['planIndex', 1, 0, null],
      ['records', 2, 2, 'research'], ['events', 3, 3, 'history'], ['sessions', 2, 2, 'forms'],
    ]);
    expect([unshaped, copied]).toEqual([[], 11]);
  });

  it('holds every text the player made or was shown, and none we hold back', async () => {
    const text = JSON.stringify((await copyFor(A)).file);
    expect(seedA.kept.length).toBeGreaterThan(60);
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

  it.each([
    ['notice', ['userId']],
    ['forms[0].session', ['userId', 'shape', 'requestId', 'itemKey', 'entry', 'researchWorkId', 'adoption', 'retrieval', 'provenance', 'form', 'exchanges[0].exchangeId', 'exchanges[1].lines', 'lastStep.requestKey', 'question.proposedAt']],
    ['forms[0].form', ['cost', 'route.line', 'route.said', 'premise.findingId', 'candidates[0].findingIds', 'fields.fact.findingId', 'fields.peers.items[0].findingId', 'fields.nextCheck.earningsSymbol', 'steps[0].costUsd', 'steps[0].model', 'steps[0].searches', 'notes[0].code']],
    ['research[0]', ['researchWorkId', 'userId', 'origin', 'sessionId', 'telemetry', 'summaryRevisions', 'superseded', 'lines', 'age', 'summary.rev', 'summary.basedOn', 'findings[0].findingId', 'findings[0].statusReason', 'findings[0].supersedes', 'findings[0].source.recordKind', 'findings[0].source.recordId']],
    ['plans[0]', ['schema', 'userId', 'source', 'wordsVersion', 'lastCheck', 'reviewDate', 'marketFacts', 'marks', 'sizing', 'bookIdeaId', 'health.strainedChecks', 'health.calmChecks', 'nextCheck.earningsSymbol', 'nextCheck.setOn', 'known[0].source.findingId', 'research.cost', 'research.route.line']],
    ['planUpdates[0]', ['schema', 'updateId', 'checkId', 'userId', 'wokenBy', 'figures', 'priceTest', 'wordsVersion', 'wokenMoves', 'line.by', 'line.code', 'items[0].id', 'items[1].id', 'items[1].figures', 'items[2].id', 'moves.stock.fromCloseRestated', 'moves.market.fromSymbol', 'moves.market.reason']],
    ['checkRequests[0]', ['schema', 'userId', 'updatedAt', 'open.requestId', 'recent[0].requestId', 'recent[0].wakeId', 'recent[0].ruleVersion']],
    ['history[0]', ['schema', 'entryId', 'userId', 'seq', 'sessionId', 'researchWorkId', 'stepId', 'run', 'work', 'removed[0].text', 'removed[0].length', 'removed[0].hash']],
    ['history[1]', ['detail.extra']],
  ])('%s: each field that stays out is absent', async (part, paths) => {
    const { file } = await copyFor(A);
    expect(holds(file.parts, part), part).toBe(true);
    for (const p of paths) expect(holds(file.parts, `${part}.${p}`), `${part}.${p}`).toBe(false);
  });

  it('the fixture plants each of those fields: the row above would pass on nothing otherwise', () => {
    const stored = (path) => seedA.docs[path];
    expect(stored(`playerNotices/${A}`)).toHaveProperty('userId');
    expect(holds(stored('sharedResearchSessions/s_a_1'), 'exchanges[0].exchangeId') && holds(stored('sharedResearchSessions/s_a_1'), 'form.route.line') && holds(stored('sharedResearchSessions/s_a_1'), 'form.steps[0].costUsd')).toBe(true);
    expect(holds(stored('researchWork/rw_a_1'), 'telemetry.costUsd') && holds(stored('researchWork/rw_a_1'), 'findings[1].source.recordId')).toBe(true);
    expect(holds(stored('ideaPlans/s_a_1'), 'lastCheck.checkId') && holds(stored('ideaPlans/s_a_1'), 'source.researchWorkId')).toBe(true);
    expect(holds(stored('ideaUpdates/update_a_1'), 'priceTest.why') && holds(stored('ideaUpdates/update_a_1'), 'items[0].id')).toBe(true);
    expect(holds(stored('ideaCheckRequests/s_a_1'), 'recent[0].wakeId')).toBe(true);
  });

  it('the parts whose lists are this module\'s own, field for field: the notice, the requests, an update', async () => {
    const { parts } = (await copyFor(A)).file;
    expect(parts.notice).toEqual({ version: 2, acceptedAt: '2026-12-19T09:00:00.000Z' });
    expect(parts.checkRequests).toEqual([{
      planId: 's_a_1',
      open: { at: '2026-12-19T15:00:00.000Z', session: '2026-12-19' },
      recent: [{ at: '2026-12-10T15:00:00.000Z', session: '2026-12-10', outcome: 'woken', night: '2026-12-10' }],
    }]);
    expect(parts.planUpdates).toEqual([{
      planId: 's_a_1', symbol: 'MUCH', night: '2026-12-19', at: '2026-12-19T11:00:00.000Z', result: 'read_through',
      health: { before: 'holding', after: 'holding' },
      line: { text: 'kept-a-update-line' },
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
      knownAdded: true, planEnded: false, nextCheckDate: '2026-12-29',
    }]);
  });

  it('the parts cut by the app\'s own lists hold no key those lists do not name', async () => {
    const { parts } = (await copyFor(A)).file;
    const named = (shape) => Object.keys(shape).sort();
    for (const f of parts.forms) {
      expect(Object.keys(f)).toEqual(['session', 'form']);
      expect(named(PLAYER_ANSWER.session)).toEqual(expect.arrayContaining(Object.keys(f.session)));
      expect(named(PLAYER_ANSWER.form)).toEqual(expect.arrayContaining(Object.keys(f.form)));
    }
    for (const p of parts.plans) expect(named(PLAYER_ANSWER.plan)).toEqual(expect.arrayContaining(Object.keys(p)));
    for (const r of parts.research) expect(named(PLAYER_ANSWER.record).filter((key) => key !== 'age')).toEqual(expect.arrayContaining(Object.keys(r)));
    // and each holds what a reader looks for first
    expect(parts.forms[0].form.input.text).toBe('kept-a-typed-1');
    expect(parts.forms[0].session).toMatchObject({ sessionId: 's_a_1', createdAt: '2026-12-19T09:30:00.000Z' });
    expect(parts.plans[0]).toMatchObject({ planId: 's_a_1', status: 'following', createdAt: '2026-12-19T10:00:00.000Z' });
    expect(parts.research[0].findings).toEqual([{ kind: 'fact', symbol: 'MUCH', fact: 'kept-a-finding-1-1', source: { label: 'kept-a-finding-source-1-1', url: 'https://example.test/source' }, at: '2026-12-19T09:35:00.000Z', asOf: '2026-12-19', status: 'verified' }]);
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

  it('the history: oldest first by the entry\'s own order, whatever order the store answers in; the player\'s view of each', async () => {
    const { history } = (await copyFor(A)).file.parts;
    expect(history.map((e) => e.kind)).toEqual(['step_ran', 'plan_followed', 'later_stage_kind']);
    expect(history[0]).toEqual({
      kind: 'step_ran', by: 'research', at: '2026-12-19T10:01:00.000Z', summary: 'kept-a-event-step-summary',
      detail: { kind: 'find', searched: true, failed: null, blocked: null },
      removed: [{ kind: 'sentence', field: 'plain', code: 'forbidden' }],
    });
    expect(history[1]).toEqual({ kind: 'plan_followed', by: 'player', at: '2026-12-19T10:02:00.000Z', summary: 'kept-a-event-followed-summary', detail: { planId: 's_a_1' }, removed: null });
  });

  it('an entry of a kind this build does not know keeps its line and its time, and no detail', async () => {
    const { history } = (await copyFor(A)).file.parts;
    expect(history[2]).toEqual({ kind: 'later_stage_kind', by: 'code', at: '2026-12-19T10:03:00.000Z', summary: 'kept-a-event-unknown-summary', detail: null, removed: null });
  });

  it('a known kind\'s detail keeps plain values only: a field that holds a record, or a list of records, is left out', async () => {
    // the event record's view hands a known kind's named fields back as stored, whatever they hold
    const followed = Object.keys(seedA.docs).find((p) => p.endsWith('/ev_a_2'));
    const step = Object.keys(seedA.docs).find((p) => p.endsWith('/ev_a_1'));
    const docs = {
      ...seedA.docs,
      [followed]: { ...seedA.docs[followed], detail: { planId: { nested: 'held-a-nested-record' } } },
      [step]: { ...seedA.docs[step], detail: { ...seedA.docs[step].detail, kind: [{ nested: 'held-a-nested-list' }], searched: [true, 'plain', 3, null] } },
    };
    const out = await copyFor(A, docs);
    expect(out.unshaped).toEqual([]);
    expect(out.file.parts.history[1].detail).toEqual({});
    expect(out.file.parts.history[0].detail).toEqual({ searched: [true, 'plain', 3, null], failed: null, blocked: null });
    expect(JSON.stringify(out.file)).not.toContain('held-a-nested');
  });

  it('each list is oldest first: the forms, the research, the plans', async () => {
    const two = { ...seedA.docs, 'ideaPlans/s_a_0': { ...seedA.docs['ideaPlans/s_a_1'], planId: 's_a_0', createdAt: '2026-12-01T10:00:00.000Z' } };
    const { parts } = (await copyFor(A, two)).file;
    expect(parts.forms.map((f) => f.session.sessionId)).toEqual(['s_a_1', 's_a_2']);
    expect(parts.research.map((r) => r.createdAt)).toEqual(['2026-12-19T09:30:00.000Z', '2026-12-19T14:00:00.000Z']);
    expect(parts.plans.map((p) => p.planId)).toEqual(['s_a_0', 's_a_1']);
  });

  it('a player with no notice on file has `notice: null`, and every list part is a list', async () => {
    const { parts } = (await copyFor(A, without(seedA.docs, `playerNotices/${A}`))).file;
    expect(parts.notice).toBeNull();
    for (const [name, value] of Object.entries(parts)) if (name !== 'notice') expect(Array.isArray(value), name).toBe(true);
  });
});

describe('a document that cannot be read as what its store holds: named by its path, and not in the file', () => {
  it.each([
    ['a research record whose findings hold what is no finding', 'researchWork/rw_a_1', (d) => ({ ...d, findings: [null] }), 'researchWork'],
    ['a history entry with no kind', null, null, null],
    ['a plan that holds no field a player reads', 'ideaPlans/s_a_1', (d) => ({ userId: d.userId, wordsVersion: 'x' }), 'ideaPlans'],
    ['an update that holds no field a player reads', 'ideaUpdates/update_a_1', (d) => ({ userId: d.userId, schema: 'x' }), 'ideaUpdates'],
  ])('%s', async (_, path, change, store) => {
    const eventPath = Object.keys(seedA.docs).find((p) => p.endsWith('/ev_a_2'));
    const target = path ?? eventPath;
    const docs = { ...seedA.docs, [target]: change ? change(seedA.docs[target]) : { ...seedA.docs[target], kind: null } };
    const out = await copyFor(A, docs);
    expect(out.unshaped).toEqual([{ store: store ?? eventPath.split('/')[0], path: target }]);
    expect(JSON.stringify(out.unshaped)).not.toMatch(/kept-|held-/);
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
    for (const [part, count] of [['forms', 2], ['research', 2], ['plans', 1], ['planUpdates', 1], ['checkRequests', 1], ['history', 3], ['notice', 1]]) expect(page).toContain(`\n${part} (${count})\n  `);
    for (const p of COPY_PARTS) expect(page).toContain(`  ${p.words}`);
    expect(page).not.toContain(A);
    expect(page).not.toMatch(/kept-|held-/);
    // plain text: no control character but the line break, and no line a player cannot read on a narrow screen as markup
    expect(/^[\x20-\x7E\n]+$/.test(page)).toBe(true);
  });
  it('an empty part reads (0)', async () => {
    const { file } = await copyFor(A, without(seedA.docs, `playerNotices/${A}`));
    expect(pageOf({ file, fileName: 'x.json' })).toContain('\nnotice (0)\n');
  });
  it('the files\' name: the time, then whose copy it is', () => {
    expect(stampOf(MADE_AT)).toBe('2026-12-24T21-02-00-000Z');
    expect(copyStemOf({ uid: A, madeAt: MADE_AT })).toBe(`2026-12-24T21-02-00-000Z-player-copy-${A}`);
  });
});
