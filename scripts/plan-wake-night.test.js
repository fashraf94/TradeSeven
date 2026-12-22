// scripts/plan-wake-night.test.js
//
// The night's summary (scripts/plan-wake-night.mjs), run with doubles only: the script itself is never executed here. It
// reads one night's document and writes nothing; its lines say the night's state, the counts, and what to look at.

import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true }));

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runNight, linesOf, centralOf, EXIT } from './plan-wake-night.mjs';
import { runPlanWake } from '../api/_utils/planWakes/run.js';
import { makeWakeDb } from '../api/_utils/planWakes/__fixtures__/wakeDb.js';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';

const NIGHT = '2026-12-15';
const MORNING = Date.parse('2026-12-16T11:45:00.000Z');
const plan = (planId, userId) => ({
  planId, userId, rev: 1, createdAt: '2026-11-13T15:00:00.000Z', status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: NIGHT, rule: 'first_check' }, health: { state: 'not_checked' }, known: [], research: { fields: { peers: { items: [], dropped: [] } } },
});
/** A night as the job really stores it. */
async function decided({ status = 200 } = {}) {
  const db = makeWakeDb({ 'ideaPlans/plan-1': plan('plan-1', 'u-1'), 'ideaPlans/plan-2': { ...plan('plan-2', 'u-2'), nextCheck: { date: '2026-12-22' } }, 'ideaPlans/plan-3': plan('plan-3', 'u-3') });
  await runPlanWake({
    db, now: () => MORNING, handlerStartMs: MORNING, apiKey: 'k', fetchImpl: async () => ({ ok: status === 200, status, json: async () => ({ earnings: [] }) }),
    admissionOf: (uid) => (uid === 'u-3' ? null : 'owner'), peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: { log() {}, error() {} },
  });
  return db;
}
async function go(db, argv = [], extra = {}) {
  const printed = [];
  const deps = { loadEnv: vi.fn(async () => {}), getDb: vi.fn(async () => db), print: (l) => printed.push(l), now: () => new Date(MORNING), ...extra };
  return { code: await runNight({ argv, ...deps }), printed, deps };
}

describe('the night\'s summary', () => {
  it('a complete night: its counts, US Central times, and nothing to look at; the latest night when none is named', async () => {
    const db = await decided();
    const { code, printed } = await go(db);
    expect(code).toBe(EXIT.OK);
    expect(printed).toEqual([
      `what wakes research: the night of ${NIGHT}, complete`,
      'runs        1; first Dec 16, 5:45 AM Central, last Dec 16, 5:45 AM Central; rules plan-wake/1',
      'plans       read 3: woken 1, not due 1, owner not admitted 1, ended 0, not judged 0',
      'woken by    check_date 1 (a plan with two reasons counts under each)',
      'earnings    complete: symbols read 1, failed 0, unknown 0; vendor requests 1; not woken for a report: none',
      'changed     (by the runs that recorded the night) wakes made 1 (open 1), opened 0, reinstated 0, withdrawn none; requests answered 0, closed with their plan 0, waiting 0',
      'LOOK AT     nothing',
    ]);
    expect((await go(db, [NIGHT])).printed).toEqual(printed);
  });
  it('a partial night says what is not finished and why', async () => {
    const { printed } = await go(await decided({ status: 503 }));
    expect(printed[0]).toBe(`what wakes research: the night of ${NIGHT}, partial`);
    expect(printed.filter((l) => l.startsWith('LOOK AT'))).toEqual([
      'LOOK AT     the night is not finished (earnings_not_read): the next scheduled run finishes it',
      'LOOK AT     the earnings read is failed: a report was not guessed; check dates were still woken',
    ]);
  });
  it('a night the last run left partial is not said to be finished later; before a holiday there is a second morning (review A-9, V-2)', () => {
    const at = (night, iso) => linesOf({ night, state: 'partial', partialWhy: ['earnings_not_read'], earnings: { state: 'partial' } }, Date.parse(iso)).find((l) => l.includes('not finished'));
    expect(at(NIGHT, '2026-12-16T12:44:59.000Z')).toContain('the next scheduled run finishes it');
    expect(at(NIGHT, '2026-12-16T12:45:00.000Z')).toContain('no run is left for it');
    expect(at('2026-12-24', '2026-12-25T18:00:00.000Z')).toContain('the next scheduled run finishes it');
    expect(at('2026-12-24', '2026-12-26T18:00:00.000Z')).toContain('no run is left for it');
  });
  it('every count that needs a person is on its own line', () => {
    const lines = linesOf({
      night: NIGHT, state: 'partial', partialWhy: ['writes_not_applied'], earnings: { state: 'complete' }, notApplied: { rev_moved: 2 }, wakesUnreadable: { state_unknown: 1 },
      plans: { notJudged: { peers_unreadable: 3 }, unreadable: 4, wakesOfPlansNotRead: 6 }, requestsUnreadable: 5, requestsUnused: { plan_missing: 7 }, missed: { count: 2, nights: ['2026-12-11', '2026-12-14'] },
    }).filter((l) => l.startsWith('LOOK AT'));
    expect(lines).toHaveLength(9);
    for (const want of ['writes_not_applied', 'rev_moved 2', 'state_unknown 1', 'peers_unreadable 3', 'cannot be read: 4', 'requests that cannot be read: 5', 'gone or cannot be read: 6', 'plan_missing 7', '2026-12-11, 2026-12-14']) expect(lines.join('\n')).toContain(want);
  });
  it('writes nothing and reads only the nights\' documents', async () => {
    const db = await decided();
    const before = db.everything();
    const commits = db.log.commits.length;
    const queries = db.log.queries.length;
    await go(db);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits.length).toBe(commits);
    expect(db.log.queries.slice(queries).map((q) => q.collection)).toEqual(['ideaWakeNights']);
  });
  it.each([[['yesterday']], [['2026-12-25']], [['2026-12-19']], [[NIGHT, NIGHT]], [['--all']]])('refused arguments %j: nothing is loaded and no database is opened', async (argv) => {
    const { code, deps, printed } = await go(null, argv);
    expect(code).toBe(EXIT.BAD_ARGS);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
    expect(printed.join('\n')).not.toContain(argv[0]);
  });
  it('no database, and no night: each says so, with its own exit code', async () => {
    expect((await go(null, [], { getDb: async () => { throw new Error('secret in here'); } }))).toMatchObject({ code: EXIT.NO_DB, printed: ['plan-wake-night: no database (the Firebase settings are not set)'] });
    expect(await go(makeWakeDb(), ['2026-12-14'])).toMatchObject({ code: EXIT.NO_NIGHT, printed: ['plan-wake-night: no run has decided the night of 2026-12-14'] });
  });
  it('a time is US Central in either season; one that is not a time is said', () => {
    expect(centralOf('2026-07-16T11:45:00.000Z')).toBe('Jul 16, 6:45 AM Central');
    expect(centralOf(null)).toBe('?');
  });
  it('the script never writes, asks a vendor, or reads a key: by its own text and imports', () => {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan-wake-night.mjs');
    const text = readFileSync(file, 'utf8');
    expect(importSpecifiersOf(text, file).sort()).toEqual(['../api/_utils/firebaseAdmin.js', '../api/_utils/planWakes/model.js', '../api/_utils/planWakes/store.js', './loadLocalEnv.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url']);
    expect(stripComments(text, file)).not.toMatch(/\.(?:set|update|create|delete|add|commit)\s*\(|runTransaction|fetch\s*\(|EODHD|process\.env/);
  });
});
