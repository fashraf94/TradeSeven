// scripts/experiments/offered-directions-run/offeredRun.dry.test.js
//
// Offered directions (pilot build S2), the run stop — THE HARNESS, DRY, THROUGH THE ROUTE'S OWN HANDLER. The same code
// the real run uses (run.mjs, drive.mjs, seams.mjs, mocks.mjs), with a fake model and a fake search and the fetch guard
// allowing no host at all. What these rows hold:
//   · a text opens as the player's words, its read runs, and its first step is the area step, on a store in memory
//   · no request leaves the process, and no key is in it
//   · the cap is checked before every send: a call that does not fit is not sent, the run halts, and the pages name the
//     texts that did not run
//   · a text not read as a direction is named, and nothing more is sent for it
//   · a request to a third host is refused, and halts the run
//   · every page is written in the run's folder, outside the repository; the counts page holds no company and no model line
//
// The module mocks are offered.run.mjs's, declared again here (the test runner hoists them per file).

import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';

vi.mock('../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { runOffered, seedDocsOf, RUN_PLAYER } = await import('./run.mjs');
const { fakeModel } = await import('./fakes.mjs');
const { KEY_NAMES, prepareEnv } = await import('./runtime.mjs');
const { seam, SEARCH_LARGEST_USD } = await import('./seams.mjs');

// no key and no database setting in this process, before the route is loaded
prepareEnv(null);
const { default: handler } = await import('../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../api/_utils/sharedResearch/gate.js');
const { SESSIONS_COLLECTION } = await import('../../../api/_utils/sharedResearch/session.js');
const { MODEL_PRICES } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
const { makeSrFirestore } = await import('../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { gameUniverse } = await import('../../../api/_utils/sharedResearch/companies.js');
const { GAME_COMPANY_NAMES } = await import('../../../api/_utils/sharedResearch/gameCompanyNames.js');
const { CATALOGUE } = await import('../../../api/_utils/offeredDirections/lines.js');
const { CATALOGUE_VERSION } = await import('../../../api/_utils/offeredDirections/catalogue.js');

const THREE = ['card-payments', 'nuclear-power', 'streaming-video'];
const deps = {
  handler, resetUidRateLimits, makeDb: () => makeSrFirestore(seedDocsOf(GAME_COMPANY_NAMES)).db, sessionsCollection: SESSIONS_COLLECTION, prices: MODEL_PRICES,
  entries: CATALOGUE.map((e) => ({ id: e.id, text: e.text })), catalogueVersion: CATALOGUE_VERSION, gameHas: (s) => gameUniverse.has(s), idOf: randomUUID,
};
let parent;
let n = 0;
const run = (over = {}) => {
  n += 1;
  const name = `row-${n}`;
  return runOffered(deps, { mode: 'dry', capUsd: 8, outDir: path.join(parent, name), name, textIds: THREE, log: () => {}, ...over });
};
const filesOf = (dir) => readdirSync(dir, { recursive: true }).map((p) => String(p).replace(/\\/g, '/')).sort();

beforeAll(() => { parent = mkdtempSync(path.join(os.tmpdir(), 'offered-run-rows-')); });
afterAll(() => { rmSync(parent, { recursive: true, force: true }); });

describe('a dry run, through the route\'s own handler', () => {
  it('each text opens as the player\'s words, its read runs, and its first step is the area step: three texts twice, six forms', async () => {
    const out = await run();
    expect(out.records.map((r) => [r.id, r.run, r.stop])).toEqual([1, 2].flatMap((k) => THREE.map((id) => [id, k, 'after_area_step'])));
    for (const r of out.records) {
      expect(r.open).toMatchObject({ status: 200, read: 'sentence', routeState: 'unread', sendsDuringOpen: 0 });
      expect(r.read).toMatchObject({ status: 200, sent: 1, searches: 0, notSent: null });
      expect(r.read.route).toMatchObject({ kind: 'direction', said: 'direction', area: CATALOGUE.find((e) => e.id === r.id).text });
      expect(r.area).toMatchObject({ status: 200, kind: 'area', failed: false, sent: 1, searchesSent: 1, notSent: null });
      // the form ends there: no link step, no choice, no price read
      expect(r.stored.steps).toEqual([{ kind: 'area', pass: 1 }]);
      expect(r.marketAsks).toBe(0);
    }
    expect(out.ledger).toMatchObject({ calls: 12, searches: 6, notSent: [] });
    expect(out.halt).toBeNull();
  });

  it('no request leaves the process, and no key is in it', async () => {
    const out = await run();
    expect(out.guard).toEqual({ allowed: 0, refused: [], hosts: {} });
    for (const name of KEY_NAMES) expect(Object.hasOwn(process.env, name), name).toBe(false);
    expect(seam.uid).toBe(RUN_PLAYER);
  });

  it('run 1 goes through every text before run 2 starts', async () => {
    const out = await run();
    expect(out.records.map((r) => r.run)).toEqual([1, 1, 1, 2, 2, 2]);
  });

  it('the pages are written in the run\'s folder and nowhere else, and a second run never writes over it', async () => {
    const out = await run();
    expect(filesOf(out.dir)).toEqual([
      'counts.md', 'first-paragraph.md', 'for-exam-owner.md', 'ledger.json', 'records',
      ...[1, 2].flatMap((k) => THREE.map((id) => `records/${id}.run${k}.json`)).sort(), 'summary.json',
    ].sort());
    expect(readFileSync(path.join(out.dir, 'first-paragraph.md'), 'utf8')).toMatch(/^THIS WAS A DRY RUN: /);
    await expect(runOffered(deps, { mode: 'dry', capUsd: 8, outDir: out.dir, name: 'again', textIds: THREE, log: () => {} })).rejects.toThrow('exists already');
  });
});

describe('the cap, before every send', () => {
  it('a call that does not fit is not sent, the run halts, and the pages name the texts that did not run', async () => {
    // what one whole form really costs here, and its read alone. A search's largest charge is six cents, so the cap is
    // set where the first form's search fits on top of its read, and the second form's search does not fit on top of
    // the first form and the second read: half a form above the first of those two marks
    const first = await run({ textIds: ['card-payments'], runs: [1] });
    const oneForm = first.ledger.spentMicros / 1e6;
    const oneRead = first.records[0].sends[0].chargedUsd;
    const capUsd = oneRead + SEARCH_LARGEST_USD + oneForm / 2;
    expect(capUsd).toBeLessThan(oneForm + oneRead + SEARCH_LARGEST_USD);
    const out = await run({ capUsd });
    expect(out.halt).toBe('cap_usd');
    expect(out.records.map((r) => r.stop)).toEqual(['after_area_step', 'area_not_sent_cap_usd', ...Array(4).fill('not_run_cap_usd')]);
    // the second form's read was sent, its search was not, and so neither was its area step's model call
    expect(out.records[1].read).toMatchObject({ status: 200, sent: 1 });
    expect(out.records[1].searches.map((x) => [x.sent, x.notSent])).toEqual([[false, 'cap_usd']]);
    expect(out.records[1].sends.filter((x) => x.sent)).toHaveLength(1);
    // nothing was sent after the refusal, and the real spend never passed the cap
    expect(out.ledger).toMatchObject({ calls: 3, searches: 1 });
    expect(out.ledger.spentMicros).toBeLessThanOrEqual(Math.round(capUsd * 1e6));
    expect(out.ledger.notSent.map((x) => [x.what, x.why])).toContainEqual(['search', 'cap_usd']);
    expect(out.first).toMatch(/Did not run whole: /);
    for (const id of THREE) expect(out.first).toContain(`\`${id}\``);
    expect(out.counts).toMatch(/Halt: cap_usd\./);
  });

  it('a cap with no room for even the first call sends nothing at all', async () => {
    const out = await run({ capUsd: 0.001 });
    expect(out.ledger).toMatchObject({ calls: 0, searches: 0, spentMicros: 0 });
    expect(out.records.map((r) => r.stop)).toEqual(['read_not_sent_cap_usd', ...Array(5).fill('not_run_cap_usd')]);
  });
});

describe('what the first paragraph names', () => {
  it('a text not read as a direction is named, in the run it happened in, and its area step is never sent', async () => {
    const text = CATALOGUE.find((e) => e.id === 'nuclear-power').text;
    let reads = 0;
    const dryModel = fakeModel({
      textOf: () => seam.text,
      // run 2 only: the second time this text is read
      readOf: (t) => { if (t === text) reads += 1; return t === text && reads === 2 ? { reading: 'none', area: null, company: null, noneKind: 'too_loose', plain: 'A dry answer: not a direction.' } : { reading: 'direction', area: t, company: null, noneKind: null, plain: 'A dry answer: read as a direction.' }; },
    });
    const out = await run({ dryModel });
    const odd = out.records.find((r) => r.id === 'nuclear-power' && r.run === 2);
    expect([odd.stop, odd.area, odd.searches.length]).toEqual(['not_read_as_a_direction', null, 0]);
    expect(out.first).toContain('Not read as a direction: `nuclear-power` (run 2).');
    expect(out.counts).toContain('Texts not read as a direction, by catalogue id: `nuclear-power` (run 2).');
    expect(out.ledger).toMatchObject({ calls: 11, searches: 5 });
  });

  it('a dry area step names no company, so every text is named as bringing back fewer than two: the bar is counted, not assumed', async () => {
    const out = await run();
    expect(out.facts.every((f) => f.areaRan && f.gameProposed === 0)).toBe(true);
    for (const id of THREE) expect(out.first).toContain(`\`${id}\` (run 1 and 2)`);
  });
});

describe('a third host', () => {
  it('a request to any host is refused in a dry run, and halts it: nothing more is sent', async () => {
    let asked = 0;
    const inner = fakeModel({ textOf: () => seam.text });
    const dryModel = async (body) => {
      asked += 1;
      if (asked === 2) await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: '{}' }).catch(() => {});
      return inner(body);
    };
    const out = await run({ dryModel });
    expect(out.guard.refused).toEqual(['api.anthropic.com']);
    expect(out.guard.allowed).toBe(0);
    expect(out.halt).toBe('guard_refused');
    expect(out.records.slice(1).every((r) => r.stop === 'not_run_guard_refused')).toBe(true);
  });
});

describe('what a committed page may carry', () => {
  it('the counts page holds counts and catalogue ids only: no game company\'s name or symbol, and no line of the model\'s', async () => {
    const out = await run();
    const words = out.counts.split(/[^A-Za-z0-9.&'-]+/).filter(Boolean);
    const symbols = new Set(Object.keys(GAME_COMPANY_NAMES));
    expect(words.filter((w) => symbols.has(w) && w.length > 1)).toEqual([]);
    for (const name of Object.values(GAME_COMPANY_NAMES)) expect(out.counts.includes(name), name).toBe(false);
    expect(out.counts).not.toMatch(/A dry answer/);
    // the owner's print does hold the model's line, which is why it is never committed
    expect(readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8')).toMatch(/A dry answer: read as a direction\./);
    expect(existsSync(path.join(out.dir, 'counts.md'))).toBe(true);
  });
});
