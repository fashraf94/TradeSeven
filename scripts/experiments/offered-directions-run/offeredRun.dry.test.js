// scripts/experiments/offered-directions-run/offeredRun.dry.test.js
//
// Offered directions (pilot build S2), the run stop — THE HARNESS, DRY, THROUGH THE ROUTE'S OWN HANDLER. The same code
// the real run uses (run.mjs, drive.mjs, seams.mjs, mocks.mjs), with a fake model and a fake search and the fetch guard
// allowing no host at all. What these rows hold:
//   · a text opens as the player's words, its read runs, and its first step is the area step, on a store in memory;
//     where a name waits for a link the one link step after it runs too, through the same cap, and the form ends there
//   · no request leaves the process, and no key is in it
//   · the cap is checked before every send: a call that does not fit is not sent, the run halts, and the pages name the
//     texts that did not run; and the spend of the real runs before this one counts against it from the first call
//   · a text not read as a direction is named, and nothing more is sent for it; a read or an area step whose call FAILED
//     is named as a failed call, never as the model's reading or as a count
//   · a request to a third host is refused, and halts the run
//   · every page is written in the run's folder, outside the repository, with any key's value taken out; so is every
//     line printed while the run is under way, and the error a run throws on; the counts page holds no company and no
//     model line; the pages are written even when the run stops on an error of its own, and name every planned form
//     that left no record and the one that was under way
//   · and one group in REAL MODE WITH THE NETWORK REPLACED BY A STUB: the route is a scripted one, the process's fetch is
//     a stub for the length of the row, and no key is in the process, so nothing leaves it. It holds what only a real
//     run does: its ledger says it was real, the two hosts pass on a cap check, the next run starts from its spend, and
//     only one real run is alive at a time (the runs' folder's lock)
// The route's own handler in real mode, with the model SDK's own client and the search client's own code on a stubbed
// network, is offeredRun.real.test.js.
//
// The module mocks are offered.run.mjs's, declared again here (the test runner hoists them per file). One more is this
// file's own: for the real-mode group only, the folder real runs are made under may be a temporary one.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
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
// this file's own: the real-mode rows name a temporary folder as the one real runs are made under. The real one still counts
const rowsOwn = vi.hoisted(() => ({ runsFolder: null, afterEarlierSpend: null }));
vi.mock('./runtime.mjs', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    underTheRunsFolder: (dir) => real.underTheRunsFolder(dir) || (rowsOwn.runsFolder !== null && real.underTheRunsFolder(dir, rowsOwn.runsFolder)),
    // and one row acts just after a run has read what the runs before it spent, which is when a run started beside it
    // would make its own folder
    earlierSpendOf: (...args) => { const out = real.earlierSpendOf(...args); rowsOwn.afterEarlierSpend?.(); return out; },
  };
});

const { runOffered, seedDocsOf, RUN_PLAYER } = await import('./run.mjs');
// (formStepKindOf, the route's own next-step function, is loaded below with the route's modules)
const { fakeModel } = await import('./fakes.mjs');
const { KEY_NAMES, LEDGER_FILE, LOCK_FILE, earlierSpendOf, prepareEnv } = await import('./runtime.mjs');
const { seam, searchThroughSeam, sendThroughSeam, SEARCH_LARGEST_USD } = await import('./seams.mjs');

// no key and no database setting in this process, before the route is loaded
prepareEnv(null);
const { default: handler } = await import('../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../api/_utils/sharedResearch/gate.js');
const { SESSIONS_COLLECTION } = await import('../../../api/_utils/sharedResearch/session.js');
const { formStepKindOf } = await import('../../../api/_utils/sharedResearch/form.js');
const { MODEL_PRICES } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
const { makeSrFirestore } = await import('../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { gameUniverse } = await import('../../../api/_utils/sharedResearch/companies.js');
const { GAME_COMPANY_NAMES } = await import('../../../api/_utils/sharedResearch/gameCompanyNames.js');
const { CATALOGUE } = await import('../../../api/_utils/offeredDirections/lines.js');
const { CATALOGUE_VERSION } = await import('../../../api/_utils/offeredDirections/catalogue.js');
const { buildFormSystemPrompt, formFocusOf } = await import('../../../api/_utils/sharedResearch/formPrompt.js');
const { FORM_AREA_SCHEMA } = await import('../../../api/_utils/sharedResearch/formSchema.js');

const THREE = ['card-payments', 'nuclear-power', 'streaming-video'];
const textOfId = (id) => CATALOGUE.find((e) => e.id === id).text;
const deps = {
  handler, resetUidRateLimits, makeDb: () => makeSrFirestore(seedDocsOf(GAME_COMPANY_NAMES)).db, sessionsCollection: SESSIONS_COLLECTION, prices: MODEL_PRICES,
  entries: CATALOGUE.map((e) => ({ id: e.id, text: e.text })), catalogueVersion: CATALOGUE_VERSION, gameHas: (s) => gameUniverse.has(s), idOf: randomUUID, nextStepKindOf: formStepKindOf,
};
let root; // this file's own temporary folder
let parent; // the runs' folder most rows share
let n = 0;
/** A new, empty runs' folder of a row's own. */
const freshParent = () => { n += 1; const dir = path.join(root, `runs-${n}`); mkdirSync(dir); return dir; };
const run = (over = {}, withDeps = deps) => {
  n += 1;
  const name = `row-${n}`;
  return runOffered(withDeps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log: () => {}, ...over });
};
const filesOf = (dir) => readdirSync(dir, { recursive: true }).map((p) => String(p).replace(/\\/g, '/')).sort();
const everyTextIn = (dir) => filesOf(dir).filter((f) => statSync(path.join(dir, f)).isFile()).map((f) => readFileSync(path.join(dir, f), 'utf8')).join('\n');
/** A run's folder as an earlier run would have left it: its saved ledger and nothing else. */
const plantRun = (under, name, ledger) => { mkdirSync(path.join(under, name)); if (ledger !== undefined) writeFileSync(path.join(under, name, LEDGER_FILE), JSON.stringify(ledger)); };
const isRead = (body) => Boolean(body?.output_config?.format?.schema?.properties?.reading);
const dry = () => fakeModel({ textOf: () => seam.text });

beforeAll(() => { root = mkdtempSync(path.join(os.tmpdir(), 'offered-run-rows-')); parent = path.join(root, 'runs'); mkdirSync(parent); });
afterAll(() => { rmSync(root, { recursive: true, force: true }); });

describe('a dry run, through the route\'s own handler', () => {
  it('each text opens as the player\'s words, its read runs, and its first step is the area step: three texts twice, six forms', async () => {
    const out = await run();
    expect(out.records.map((r) => [r.id, r.run, r.stop])).toEqual([1, 2].flatMap((k) => THREE.map((id) => [id, k, 'after_area_step'])));
    for (const r of out.records) {
      expect(r.open).toMatchObject({ status: 200, read: 'sentence', routeState: 'unread', sendsDuringOpen: 0 });
      expect(r.read).toMatchObject({ status: 200, sent: 1, searches: 0, notSent: null });
      expect(r.read.route).toMatchObject({ kind: 'direction', said: 'direction', area: textOfId(r.id) });
      expect(r.area).toMatchObject({ status: 200, kind: 'area', failed: false, failedWhy: null, sent: 1, searchesSent: 1, notSent: null });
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
    await expect(runOffered(deps, { mode: 'dry', capUsd: 8, parent, name: path.basename(out.dir), textIds: THREE, log: () => {} })).rejects.toThrow('exists already');
    // a folder of that name that holds nothing is refused in the same words, before anything beside it is read, and stays empty
    const mine = path.join(root, 'runs-with-an-empty-folder');
    mkdirSync(path.join(mine, 'empty-there'), { recursive: true });
    await expect(runOffered(deps, { mode: 'dry', capUsd: 8, parent: mine, name: 'empty-there', textIds: THREE, log: () => {} })).rejects.toThrow('the run\'s folder exists already; a run never writes over another');
    expect(filesOf(mine)).toEqual(['empty-there']);
  });
});

describe('the link step, dry, through the route\'s own handler', () => {
  // a company of the game's list for the dry model to propose with no link: the first by symbol, as the entry picks it
  const [SYM, NAME] = Object.entries(GAME_COMPANY_NAMES).sort(([a], [b]) => (a < b ? -1 : 1))[0];
  const withCompany = { ...deps, dryCompany: { symbol: SYM, name: NAME } };
  const isLink = (body) => Boolean(body?.output_config?.format?.schema?.properties?.links);
  const isArea = (body) => Boolean(body?.output_config?.format?.schema?.properties?.sellers);
  const ONE = { textIds: ['card-payments'], runs: [1] };

  it('a form whose area step leaves a name waiting drives its link step too, and ends there: three model calls and two searches a form', async () => {
    const out = await run({}, withCompany);
    expect(out.records.map((r) => [r.id, r.run, r.stop])).toEqual([1, 2].flatMap((k) => THREE.map((id) => [id, k, 'after_link_step'])));
    for (const r of out.records) {
      expect(r.area).toMatchObject({ status: 200, kind: 'area', failed: false, ran: true, next: 'link', sent: 1, searchesSent: 1, notSent: null });
      expect(r.link).toMatchObject({ status: 200, kind: 'link', failed: false, failedWhy: null, ran: true, sent: 1, searchesSent: 1, notSent: null, waitedBefore: 1 });
      // the dry link answer gives no link: the name that waited is context, with the form's own reason code
      expect(r.link.became).toEqual([{ symbol: SYM, name: NAME, role: 'Product owner', waitedFor: 'link_missing', became: 'context', code: 'unsupported:link_not_found' }]);
      // the form as the area step left it, and as the link step left it: nothing waits, pass 1 is over, and no step follows
      expect([r.afterArea.pending.map((p) => p.symbol), r.afterArea.next, r.afterArea.steps]).toEqual([[SYM], 'step', [{ kind: 'area', pass: 1 }]]);
      expect([r.stored.pending, r.stored.next, r.stored.steps]).toEqual([[], 'choose', [{ kind: 'area', pass: 1 }, { kind: 'link', pass: 1 }]]);
      expect(formStepKindOf({ ...r.stored, choice: null })).toBeNull();
      // no choice, no fill, no plan, no price read
      expect(r.stored.searches).toBe(2);
      expect(r.marketAsks).toBe(0);
      expect(r.sends.map((s) => s.sent)).toEqual([true, true, true]);
      expect(r.searches.map((s) => s.sent)).toEqual([true, true]);
    }
    expect(out.ledger).toMatchObject({ calls: 18, searches: 12, notSent: [] });
    expect(out.halt).toBeNull();
  });

  it('with the link step in it, a dry run still lets no request through', async () => {
    const out = await run({}, withCompany);
    expect(out.records.every((r) => r.stop === 'after_link_step')).toBe(true);
    expect(out.guard).toEqual({ allowed: 0, refused: [], hosts: {} });
    for (const name of KEY_NAMES) expect(Object.hasOwn(process.env, name), name).toBe(false);
  });

  it('the pages say what the link steps did: the bar still reads the area step, and the counts are numbers only', async () => {
    const out = await run({}, withCompany);
    // one company of the game's list proposed at every area step: under the bar of two, as the area step left it
    expect(out.facts.map((f) => [f.gameProposed, f.gameKept, f.waitedBefore, f.waitedAfter, f.becameContext, f.keptLast])).toEqual(Array(6).fill([1, 0, 1, 0, 1, 0]));
    expect(out.first).toContain('Link steps: 6 ran of the 6 forms with names waiting; of 6 names that waited for a link: 0 became candidates, 6 went to context, 0 still wait.');
    expect(out.counts).toContain('| Link steps that ran | 6 |');
    expect(out.counts).toContain('| Names waiting for a link, before the link steps | 6 |');
    expect(out.counts).toContain('| Names waiting for a link, after the last step | 0 |');
    expect(out.counts).toContain('| Names that waited and went to context | 6 |');
    expect(out.counts).toContain('| 0 | 6 | 6 |');
    for (const id of THREE) for (const k of [1, 2]) expect(out.counts).toContain(`| \`${id}\` | ${k} | after_link_step | direction | 1 | 0 | 1 | 1 | ran | 0 | 0 |`);
    // the counts page holds no company and no reason code; the owner's print holds both
    expect([out.counts.includes(NAME), out.counts.includes('link_not_found')]).toEqual([false, false]);
    const owner = readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8');
    expect(owner).toContain(`| 1 | ${NAME} | ${SYM} | yes | waiting_for_link | Product owner | link_missing | context (unsupported:link_not_found) |`);
    expect(owner).toContain('- Link step: ran; form now running, next choose; of 1 name that waited for a link: 0 became candidates, 1 went to context, 0 still wait. Candidates kept after the last step: 0 (0 on the game\'s list).');
  });

  it('a link the link step\'s own search shows makes the waiting name a candidate, through the route\'s own checks', async () => {
    const fact = `${NAME} sells its products to the companies in this area.`;
    const dryModel = async (body) => {
      if (!isLink(body)) return dry()(body);
      const output = { findings: [{ tempId: 't1', kind: 'relationship', fact, symbol: SYM, company: NAME, item: 0, date: null }], links: [{ name: NAME, symbol: SYM, sells: fact, ifRight: 'gains', link: 't1' }], plain: 'A scripted answer: one link.' };
      return { id: 'dry', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(output) }], usage: { input_tokens: 100, output_tokens: 60 } };
    };
    // the link step's search brings one item (the route numbers a step's items from 0); the area step's brings none
    let searched = 0;
    const drySearch = async () => {
      searched += 1;
      return { results: searched === 2 ? [{ title: 'Story 1', url: 'https://news1.example.com/story-1', publishedDate: '2026-12-01T00:00:00.000Z', highlights: [fact], text: fact }] : [], costDollars: { total: 0 } };
    };
    // the area step's answer is the default dry one with the company proposed; the link step's is the scripted one
    const area = fakeModel({ textOf: () => seam.text, waiting: { symbol: SYM, name: NAME } });
    const out = await run({ ...ONE, dryModel: (body) => (isLink(body) ? dryModel(body) : area(body)), drySearch });
    const [rec] = out.records;
    expect([rec.stop, searched]).toEqual(['after_link_step', 2]);
    expect(rec.link.became).toEqual([{ symbol: SYM, name: NAME, role: 'Product owner', waitedFor: 'link_missing', became: 'candidate', code: 'link_step' }]);
    expect([rec.stored.candidates.map((c) => [c.symbol, c.linkFound]), rec.stored.pending, rec.stored.next]).toEqual([[[SYM, 'link_step']], [], 'choose']);
    expect(out.facts[0]).toMatchObject({ waitedBefore: 1, waitedAfter: 0, becameCandidate: 1, becameContext: 0, keptLast: 1, gameKeptLast: 1, gameKept: 0 });
    expect(out.counts).toContain('| `card-payments` | 1 | after_link_step | direction | 1 | 0 | 1 | 1 | ran | 0 | 1 |');
    expect(out.guard).toEqual({ allowed: 0, refused: [], hosts: {} });
  });

  /**
   * The cap is checked before the link step's search and before its model call. Which of the two is the first call that
   * does not fit is decided by the sizes of the form's calls, so each has a row of its own (review, 24 Dec 2026):
   *   the search       a search's largest charge is above the link call's largest, so with the dry search (it charges
   *                    nothing) any cap that lets the link's search through lets its model call through too: the default
   *                    dry run opens the search's window alone
   *   the model call   it is the first not to fit only when the link's search was sent and charged: a dry search whose
   *                    second answer (the link step's) reports a charge
   */
  const windowsOf = ({ sends: [read, area, link], searches: [first, second] }) => {
    // everything through the area step must fit; then the link's search; then, after its charge, the link's model call
    const beforeArea = read.chargedUsd + first.chargedUsd;
    const mustFit = Math.max(read.largestUsd, read.chargedUsd + SEARCH_LARGEST_USD, beforeArea + area.largestUsd);
    const afterArea = beforeArea + area.chargedUsd;
    const searchAt = afterArea + SEARCH_LARGEST_USD;
    const modelAt = afterArea + second.chargedUsd + link.largestUsd;
    return {
      search: { open: mustFit < searchAt, capUsd: (mustFit + searchAt) / 2 },
      model: { open: Math.max(mustFit, searchAt) < modelAt, capUsd: (Math.max(mustFit, searchAt) + modelAt) / 2 },
    };
  };
  /** A dry search whose second answer of a run (the first form's link step) reports a charge; every other is free. */
  const SECOND_SEARCH_USD = 0.05;
  const secondCharged = () => { let n = 0; return async () => { n += 1; return { results: [], costDollars: { total: n === 2 ? SECOND_SEARCH_USD : 0 } }; }; };
  /** What both rows share: the run halted on the cap inside the first form's link step, and the pages say so. */
  const expectLinkRefused = (out, capUsd) => {
    expect(out.halt).toBe('cap_usd');
    expect(out.records.map((r) => r.stop)).toEqual(['link_not_sent_cap_usd', ...Array(5).fill('not_run_cap_usd')]);
    const [rec] = out.records;
    // the read and the area step ran; the link step's refused call was not sent, and nothing after it
    expect(rec.area).toMatchObject({ ran: true, next: 'link' });
    expect(rec.link).toMatchObject({ notSent: 'cap_usd', waitedBefore: 1 });
    expect(rec.link.ran).toBeUndefined();
    expect(out.ledger.spentMicros).toBeLessThanOrEqual(Math.round(capUsd * 1e6));
    // the area step's counts stand, the form is not whole, and both pages name it
    expect(out.facts[0]).toMatchObject({ ranWhole: false, areaRan: true, linkAsked: true, linkRan: false, linkFailed: false, gameProposed: 1, waitedBefore: 1 });
    expect(out.first).toMatch(/Did not run whole: `card-payments` \(run 1 \(link_not_sent_cap_usd\); run 2 \(not_run_cap_usd\)\)/);
    expect(out.counts).toContain('| `card-payments` | 1 | link_not_sent_cap_usd | direction | 1 | 0 | 1 | 1 | not_whole |');
    expect(out.counts).toContain('| Link steps that did not run whole for another reason | 1 |');
    expect(out.guard).toEqual({ allowed: 0, refused: [], hosts: {} });
    return rec;
  };

  it('the cap is checked before the link step\'s search: the search does not fit and is not sent, no model call of the link step is sent after it, the run halts, and the pages say so', async () => {
    const probe = await run(ONE, withCompany);
    expect([probe.records[0].stop, probe.records[0].sends.length, probe.records[0].searches.length]).toEqual(['after_link_step', 3, 2]);
    const w = windowsOf(probe.records[0]);
    // the dry search charges nothing: only the search's window is open
    expect([w.search.open, w.model.open]).toEqual([true, false]);
    const out = await run({ capUsd: w.search.capUsd }, withCompany);
    const rec = expectLinkRefused(out, w.search.capUsd);
    expect(rec.searches.map((s) => [s.sent, s.notSent])).toEqual([[true, null], [false, 'cap_usd']]);
    // the route asks for the link step's model call all the same: the run is halted by then, and it is never sent
    expect(rec.sends.map((s) => [s.sent, s.notSent])).toEqual([[true, null], [true, null], [false, 'halted']]);
    expect(out.ledger.notSent.map((x) => [x.what, x.why])).toEqual([['search', 'cap_usd'], ['model', 'halted']]);
    expect(out.ledger).toMatchObject({ calls: 2, searches: 1 });
  });

  it('the cap is checked before the link step\'s model call too: its search was sent and charged, its model call does not fit and is not sent, the run halts, and the pages say so', async () => {
    const probe = await run({ ...ONE, drySearch: secondCharged() }, withCompany);
    expect([probe.records[0].stop, probe.records[0].sends.length]).toEqual(['after_link_step', 3]);
    expect(probe.records[0].searches.map((s) => s.chargedUsd)).toEqual([0, SECOND_SEARCH_USD]);
    const w = windowsOf(probe.records[0]);
    expect(w.model.open).toBe(true);
    const out = await run({ capUsd: w.model.capUsd, drySearch: secondCharged() }, withCompany);
    const rec = expectLinkRefused(out, w.model.capUsd);
    // both searches were sent; the read and the area step's calls were sent, and the link step's was refused by the cap
    expect(rec.searches.map((s) => [s.sent, s.notSent])).toEqual([[true, null], [true, null]]);
    expect(rec.sends.map((s) => [s.sent, s.notSent])).toEqual([[true, null], [true, null], [false, 'cap_usd']]);
    expect(out.ledger).toMatchObject({ calls: 2, searches: 2 });
  });

  it('a link step whose call failed is a failed call: named with its reason, never counted as a link step that ran, and the area step\'s counts stand', async () => {
    const area = fakeModel({ textOf: () => seam.text, waiting: { symbol: SYM, name: NAME } });
    const dryModel = async (body) => {
      if (isLink(body)) throw Object.assign(new Error('the link step\'s call broke'), { status: 500 });
      return area(body);
    };
    const out = await run({ ...ONE, dryModel });
    const [rec] = out.records;
    expect(rec.stop).toMatch(/^link_step_failed_/);
    expect(rec.area).toMatchObject({ ran: true, next: 'link' });
    expect(rec.link).toMatchObject({ failed: true, kind: 'link', waitedBefore: 1 });
    expect(rec.link.ran).toBeUndefined();
    // the link step's call was sent, and failed, as many times as the route tried it
    const linkSends = rec.sends.slice(2);
    expect(linkSends.length).toBeGreaterThan(0);
    expect(linkSends.map((s) => [s.sent, s.error?.status])).toEqual(linkSends.map(() => [true, 500]));
    expect(rec.sends.slice(0, 2).map((s) => Boolean(s.error))).toEqual([false, false]);
    expect(isArea({})).toBe(false);
    expect(out.facts[0]).toMatchObject({ ranWhole: false, areaRan: true, linkAsked: true, linkRan: false, linkFailed: true, gameProposed: 1 });
    // what became of the name is read from the form as it stands: still waiting, or settled to context by the form
    expect(['still_waiting', 'context']).toContain(rec.link.became[0].became);
    expect(out.first).toMatch(/Link steps: 0 ran of the 1 form with names waiting \(1 failed\)/);
    expect(out.first).toMatch(/Did not run whole: `card-payments` \(run 1 \(link_step_failed_/);
    expect(out.counts).toContain('| Link steps whose call failed | 1 |');
    expect(out.counts).toContain('| Link steps that ran | 0 |');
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

describe('one cap over every real run', () => {
  it('every run leaves its ledger in its folder from its first moment, saying which mode it was', async () => {
    const out = await run({ textIds: ['card-payments'], runs: [1] });
    const saved = JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8'));
    expect(saved).toMatchObject({ mode: 'dry', name: path.basename(out.dir), capUsd: 8, spentBeforeMicros: 0, reservedMicros: 0, calls: 2, searches: 1 });
    expect(saved.spentMicros).toBe(out.ledger.spentMicros);
    // and a run that sent nothing at all leaves one too
    const none = await run({ capUsd: 0.001 });
    expect(JSON.parse(readFileSync(path.join(none.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'dry', spentMicros: 0, reservedMicros: 0, calls: 0 });
    // so the next run can read every folder beside it
    expect(earlierSpendOf(parent).unreadable).toEqual([]);
  });

  it('what the real runs before it spent counts from the first call: with the cap all but spent, nothing is sent', async () => {
    const mine = freshParent();
    plantRun(mine, 'real-before', { mode: 'real', spentMicros: 7_900_000, reservedMicros: 99_000 });
    const out = await run({ parent: mine });
    expect(out.earlier).toMatchObject({ spentMicros: 7_999_000, runs: [{ name: 'real-before', mode: 'real', micros: 7_999_000 }], unreadable: [] });
    expect(out.ledger).toMatchObject({ spentBeforeMicros: 7_999_000, spentMicros: 0, calls: 0, searches: 0 });
    expect([out.halt, out.records[0].stop]).toEqual(['cap_usd', 'read_not_sent_cap_usd']);
    expect(out.counts).toContain('| Spend, earlier real runs | $7.9990 |');
    // the run's own saved ledger carries it
    expect(JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'dry', spentBeforeMicros: 7_999_000 });
  });

  it('the earlier spend and this run\'s add up against the one cap: the same forms that fit alone do not fit on top of it', async () => {
    const alone = await run({ textIds: ['card-payments'], runs: [1] });
    expect(alone.records[0].stop).toBe('after_area_step');
    // room for the read, and not for the search after it
    const mine = freshParent();
    const before = 8_000_000 - Math.round(alone.records[0].sends[0].largestUsd * 1e6) - 1_000;
    plantRun(mine, 'real-before', { mode: 'real', spentMicros: before, reservedMicros: 0 });
    const out = await run({ parent: mine, textIds: ['card-payments'], runs: [1] });
    expect(out.records[0].stop).toBe('area_not_sent_cap_usd');
    expect(out.ledger).toMatchObject({ spentBeforeMicros: before, calls: 1, searches: 0 });
    expect(out.ledger.spentBeforeMicros + out.ledger.spentMicros).toBeLessThanOrEqual(8_000_000);
  });

  it('a dry run beside it counts for nothing, however much its ledger says', async () => {
    const mine = freshParent();
    plantRun(mine, 'dry-before', { mode: 'dry', spentMicros: 7_999_000, reservedMicros: 0 });
    const out = await run({ parent: mine, textIds: ['card-payments'], runs: [1] });
    expect(out.earlier).toMatchObject({ spentMicros: 0, runs: [{ name: 'dry-before', mode: 'dry', micros: 0 }] });
    expect([out.ledger.spentBeforeMicros, out.records[0].stop]).toEqual([0, 'after_area_step']);
  });

  it('a folder beside it with no ledger that can be read stops the run before it makes anything or sends anything', async () => {
    for (const ledger of [undefined, { spentMicros: 5, reservedMicros: 0 }, { mode: 'real', spentMicros: 5 }]) {
      const mine = freshParent();
      plantRun(mine, 'unknown-run', ledger);
      const before = seam.ledger;
      await expect(run({ parent: mine })).rejects.toThrow('holds no ledger that can be read (unknown-run)');
      expect(readdirSync(mine)).toEqual(['unknown-run']);
      expect(seam.ledger).toBe(before); // the run never reached its own ledger
    }
  });

  it('a call in flight is on the saved ledger as reserved before it is sent, and off it when its charge is known', async () => {
    n += 1;
    const name = `row-${n}`;
    const file = path.join(parent, name, LEDGER_FILE);
    const seen = [];
    const inner = dry();
    const dryModel = async (body) => { const s = JSON.parse(readFileSync(file, 'utf8')); seen.push({ reserved: s.reservedMicros, spent: s.spentMicros }); return inner(body); };
    const out = await runOffered(deps, { mode: 'dry', capUsd: 8, parent, name, textIds: ['card-payments'], runs: [1], log: () => {}, dryModel });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toEqual({ reserved: Math.round(out.records[0].sends[0].largestUsd * 1e6), spent: 0 });
    expect(seen[1].reserved).toBe(Math.round(out.records[0].sends[1].largestUsd * 1e6));
    expect(JSON.parse(readFileSync(file, 'utf8')).reservedMicros).toBe(0);
  });
});

describe('what the first paragraph names', () => {
  it('a text not read as a direction is named, in the run it happened in, and its area step is never sent', async () => {
    const text = textOfId('nuclear-power');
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
    expect(out.counts).toContain('| `nuclear-power` | 2 | not_read_as_a_direction | none | — | — | — |');
    expect(out.ledger).toMatchObject({ calls: 11, searches: 5 });
  });

  it('a dry area step names no company, so every text is named as bringing back fewer than two: the bar is counted, not assumed', async () => {
    const out = await run();
    expect(out.facts.every((f) => f.areaRan && f.gameProposed === 0)).toBe(true);
    for (const id of THREE) expect(out.first).toContain(`\`${id}\` (run 1 and 2)`);
    for (const id of THREE) for (const k of [1, 2]) expect(out.counts).toContain(`| \`${id}\` | ${k} | after_area_step | direction | 0 | 0 | 0 |`);
  });
});

describe('a call that failed is never the model\'s reading', () => {
  it('a read whose call failed is a failed read, with its reason: not "not read as a direction", and its area step is never sent', async () => {
    const text = textOfId('nuclear-power');
    const inner = dry();
    let failed = 0;
    // run 1 only: every attempt at this text's read is refused by the API (the route tries a failed turn once more)
    const dryModel = async (body) => {
      if (isRead(body) && seam.text === text && seam.ledger.state.calls < 12 && failed < 2) { failed += 1; throw Object.assign(new Error('overloaded'), { status: 529 }); }
      return inner(body);
    };
    const out = await run({ dryModel });
    const odd = out.records.find((r) => r.id === 'nuclear-power' && r.run === 1);
    expect(odd.stop).toMatch(/^read_failed_[A-Za-z0-9_]+$/);
    expect(odd.stop).not.toBe('read_failed_unknown');
    // the route answered 200 and filed the form as an idea: that is its default, not a reading
    expect(odd.read).toMatchObject({ status: 200, notSent: null, route: { state: 'read', kind: 'idea', said: null, overrode: 'read_failed' } });
    expect([odd.area, odd.searches.length, failed]).toEqual([null, 0, 2]);
    const fact = out.facts.find((f) => f.id === 'nuclear-power' && f.run === 1);
    expect(fact).toMatchObject({ ranWhole: false, readRan: false, direction: null, readAs: null });
    expect(out.first).toContain('Every text whose read ran was read as a direction.');
    expect(out.first).not.toContain('Not read as a direction');
    expect(out.first).toContain(`Did not run whole: \`nuclear-power\` (run 1 (${odd.stop})).`);
    expect(out.counts).toContain('Texts not read as a direction, by catalogue id: none.');
    expect(out.counts).toContain(`| \`nuclear-power\` | 1 | ${odd.stop} | — | — | — | — |`);
    expect(out.counts).toContain('| Read as something else | 0 |');
    expect(readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8')).toContain('- Route: the read gave no reading (');
    // the other five forms ran whole, and the run went on
    expect(out.records.filter((r) => r.stop === 'after_area_step')).toHaveLength(5);
    expect(out.halt).toBeNull();
  });

  it('a read whose reply cannot be read as an answer is a failed read too', async () => {
    const text = textOfId('streaming-video');
    const inner = dry();
    const dryModel = async (body) => {
      const answer = await inner(body);
      return isRead(body) && seam.text === text ? { ...answer, content: [{ type: 'text', text: 'This is not the form\'s answer.' }] } : answer;
    };
    const out = await run({ dryModel, runs: [1] });
    const odd = out.records.find((r) => r.id === 'streaming-video');
    expect(odd.stop).toMatch(/^read_failed_[A-Za-z0-9_]+$/);
    expect(odd.area).toBeNull();
    expect(out.first).not.toContain('Not read as a direction');
    expect(out.first).toContain('Did not run whole: `streaming-video` (run 1 (read_failed_');
  });

  it('an area step whose call failed is a failed step, with its reason: not "fewer than two of the game\'s companies"', async () => {
    const text = textOfId('nuclear-power');
    const inner = dry();
    let failed = 0;
    // run 1 only: every attempt at this text's area step is refused by the API
    const dryModel = async (body) => {
      if (!isRead(body) && seam.text === text && failed < 2) { failed += 1; throw Object.assign(new Error('overloaded'), { status: 529 }); }
      return inner(body);
    };
    const out = await run({ dryModel });
    const odd = out.records.find((r) => r.id === 'nuclear-power' && r.run === 1);
    expect(odd.stop).toMatch(/^area_step_failed_[A-Za-z0-9_]+$/);
    expect(odd.stop).not.toBe('area_step_failed_unknown');
    expect(odd.area).toMatchObject({ failed: true, kind: 'area', error: 'step_failed' });
    expect(odd.stored.steps).toEqual([]);
    // the reason named is the one the route stored on its failed step
    const storedStep = odd.stored.failedSteps.at(-1);
    expect(storedStep.kind).toBe('area');
    expect(storedStep.failed).toMatch(/^[A-Za-z0-9_]+$/);
    expect([odd.area.failedWhy, odd.stop]).toEqual([storedStep.failed, `area_step_failed_${storedStep.failed}`]);
    const fact = out.facts.find((f) => f.id === 'nuclear-power' && f.run === 1);
    expect(fact).toMatchObject({ ranWhole: false, readRan: true, direction: true, areaRan: false, areaFailed: true, gameProposed: null });
    // this text is under the bar in run 2 only, where its area step ran; run 1 is named as a failed call
    expect(out.first).toContain('`nuclear-power` (run 2)');
    expect(out.first).not.toContain('`nuclear-power` (run 1 and 2)');
    expect(out.first).toContain(`Did not run whole: \`nuclear-power\` (run 1 (${odd.stop})).`);
    expect(out.counts).toContain(`| \`nuclear-power\` | 1 | ${odd.stop} | direction | — | — | — |`);
    expect(out.counts).toContain('| Area steps whose call failed | 1 |');
    expect(out.counts).toContain('| Area steps that ran | 5 |');
    expect(readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8')).toContain('- Area step: its call failed (');
    expect(out.halt).toBeNull();
  });
});

describe('a third host', () => {
  it('a request to any host is refused in a dry run, and halts it: nothing more is sent', async () => {
    let asked = 0;
    const inner = dry();
    const dryModel = async (body) => {
      asked += 1;
      if (asked === 2) await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: '{}' }).catch(() => {});
      return inner(body);
    };
    // this row makes a request on purpose. The process's fetch is a stub for its length, so if the guard ever let it
    // through it would reach the stub and never the network
    const real = globalThis.fetch;
    const reached = [];
    globalThis.fetch = async (url) => { reached.push(String(url)); return 'the stub answered'; };
    let out;
    try {
      out = await run({ dryModel });
    } finally {
      globalThis.fetch = real;
    }
    expect(reached).toEqual([]);
    expect(out.guard.refused).toEqual(['api.anthropic.com']);
    expect(out.guard.allowed).toBe(0);
    expect(out.halt).toBe('guard_refused');
    expect(out.records.slice(1).every((r) => r.stop === 'not_run_guard_refused')).toBe(true);
  });

  it('the guard is on the process\'s fetch for the length of the run, and off it after, however the run ends', async () => {
    const mine = globalThis.fetch;
    let during = null;
    const inner = dry();
    await run({ textIds: ['card-payments'], runs: [1], dryModel: async (body) => { during = globalThis.fetch; return inner(body); } });
    expect(during).not.toBe(mine);
    expect(globalThis.fetch).toBe(mine);
    await expect(run({}, { ...deps, makeDb: () => { throw new Error('the store broke'); } })).rejects.toThrow('the store broke');
    expect(globalThis.fetch).toBe(mine);
    // and a run that ended before it sent or refused anything still left a ledger the next run can read
    expect(earlierSpendOf(parent).unreadable).toEqual([]);
  });
});

describe('what a committed page may carry', () => {
  it('a dry run\'s counts page holds no line of the model\'s, and no game company\'s name or symbol (its area steps name none: the next row names some)', async () => {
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

  it('area steps that named companies: the owner\'s print holds each one and the model\'s line; the counts page, the first paragraph, the summary and every printed line hold none', async () => {
    // two companies of the game's list (symbols of four letters or more, so none is an ordinary word of a page) and one that is not on it
    const [symA, symB] = Object.keys(GAME_COMPANY_NAMES).filter((s) => /^[A-Z]{4,}$/.test(s) && GAME_COMPANY_NAMES[s].length > 6).sort();
    const [nameA, nameB] = [GAME_COMPANY_NAMES[symA], GAME_COMPANY_NAMES[symB]];
    const OFF_LIST = { symbol: 'ZZZZ', name: 'Zzzz Holdings Made Up' };
    const MODEL_LINE = 'A scripted line of the model\'s own.';
    // a scripted route in place of the real one: the read is a direction, and the area step stores the three companies
    let form = null;
    const route = async (req, res) => {
      if (req.body.op === 'open') {
        form = { list: 'research', input: { read: 'sentence' }, route: { state: 'unread' } };
        return res.status(200).json({ session: { sessionId: 's1', universe: 'research' }, form });
      }
      if (form.route.state === 'unread') {
        form = { ...form, route: { state: 'read', kind: 'direction', said: 'direction', overrode: null, failed: null, area: 'an area', line: MODEL_LINE } };
        return res.status(200).json({});
      }
      form = {
        ...form, state: 'running', next: 'choose', steps: [{ kind: 'area', pass: 1 }],
        candidates: [{ symbol: symA, name: nameA, role: 'Supplier', linkFound: 'area_step' }],
        pending: [{ symbol: symB, name: nameB, role: 'Supplier', reason: 'link_missing' }],
        context: [{ ...OFF_LIST, role: 'Customer', reason: 'role', detail: null }],
      };
      return res.status(200).json({});
    };
    const db = { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({ form }) }) }) }) };
    const lines = [];
    const out = await run({ textIds: ['card-payments'], log: (line) => lines.push(line) }, { ...deps, handler: route, makeDb: () => db });
    expect(out.records.map((r) => r.stop)).toEqual(['after_area_step', 'after_area_step']);
    expect(out.facts[0]).toMatchObject({ gameProposed: 2, gameKept: 1, gameAll: 2, candidates: 1, waiting: 1, context: 1 });
    expect(out.counts).toContain('| `card-payments` | 1 | after_area_step | direction | 2 | 1 | 2 |');
    // the control: the owner's print does hold each company and the model's line, which is why it is never committed
    const owner = readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8');
    for (const word of [symA, symB, nameA, nameB, OFF_LIST.symbol, OFF_LIST.name, MODEL_LINE, 'Supplier']) expect(owner.includes(word), word).toBe(true);
    const pages = [
      ['the counts handed back', out.counts], ['counts.md', readFileSync(path.join(out.dir, 'counts.md'), 'utf8')], ['the first paragraph handed back', out.first],
      ['first-paragraph.md', readFileSync(path.join(out.dir, 'first-paragraph.md'), 'utf8')], ['summary.json', readFileSync(path.join(out.dir, 'summary.json'), 'utf8')], ['the printed lines', lines.join('\n')],
    ];
    expect(lines.length).toBeGreaterThan(2);
    for (const [what, text] of pages) {
      for (const word of [nameA, nameB, OFF_LIST.name, MODEL_LINE, 'Supplier', 'Customer']) expect(text.includes(word), `${what}: ${word}`).toBe(false);
      const words = new Set(text.split(/[^A-Za-z0-9.&'-]+/));
      for (const symbol of [symA, symB, OFF_LIST.symbol]) expect(words.has(symbol), `${what}: ${symbol}`).toBe(false);
    }
  });
});

describe('a key never reaches a file', () => {
  it('a key\'s value inside an error\'s own words is taken out of every file the run writes and every line it prints', async () => {
    const MADE_UP = 'sk-made-up-key-for-this-row-0001';
    const lines = [];
    let out;
    process.env.CLAUDE_API_KEY = MADE_UP;
    try {
      // the API refuses the run itself, and its error repeats the key it was sent
      const dryModel = async () => { throw Object.assign(new Error(`401 invalid x-api-key: ${MADE_UP} is not a key`), { status: 401 }); };
      out = await run({ dryModel, log: (line) => lines.push(line) });
    } finally {
      delete process.env.CLAUDE_API_KEY;
    }
    expect(out.halt).toBe('model_401');
    const written = everyTextIn(out.dir);
    expect(written.includes(MADE_UP)).toBe(false);
    expect(lines.join('\n').includes(MADE_UP)).toBe(false);
    // the error is still on the record, with the key's name where its value was: taken out where the error was caught,
    // so the record in memory never held it either
    expect(written).toContain('401 invalid x-api-key: [CLAUDE_API_KEY] is not a key');
    expect(out.records[0].sends[0].error.message).toBe('401 invalid x-api-key: [CLAUDE_API_KEY] is not a key');
    expect(JSON.stringify(out.records).includes(MADE_UP)).toBe(false);
  });

  it('nor the error a run throws on, nor a line anything prints while the run is under way; and the console is put back however the run ends', async () => {
    const MADE_UP = 'sk-made-up-key-for-this-row-0006';
    const printed = [];
    const before = console.log;
    const recorder = (...args) => { printed.push(args.join(' ')); };
    console.log = recorder;
    process.env.CLAUDE_API_KEY = MADE_UP;
    n += 1;
    const name = `row-${n}`;
    let thrown = null;
    let made = 0;
    // the error's words are long, and the key starts ten characters before where the pages cut them
    const WORDS = `the store broke ${'z'.repeat(174)}`;
    expect(WORDS).toHaveLength(190);
    try {
      const inner = dry();
      // something prints a line that holds the key while the first form runs; then the store breaks with the key in its words
      const dryModel = async (body) => { console.log(`a vendor's own words: ${MADE_UP}`); return inner(body); };
      const withDeps = { ...deps, makeDb: () => { made += 1; if (made === 2) throw new Error(`${WORDS}${MADE_UP} and more`); return deps.makeDb(); } };
      await runOffered(withDeps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log: () => {}, dryModel }).catch((err) => { thrown = err; });
      // the console is as it was before the run
      expect(console.log).toBe(recorder);
      console.log(`after the run: ${MADE_UP}`);
    } finally {
      console.log = before;
      delete process.env.CLAUDE_API_KEY;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown.message).toBe(`${WORDS}[CLAUDE_API_KEY] and more`);
    expect(String(thrown.stack).includes(MADE_UP)).toBe(false);
    expect(printed.filter((l) => l === 'a vendor\'s own words: [CLAUDE_API_KEY]')).toHaveLength(2);
    // the control: once the run has ended, the same words are printed as they were written
    expect(printed.at(-1)).toBe(`after the run: ${MADE_UP}`);
    expect(printed.slice(0, -1).join('\n').includes(MADE_UP)).toBe(false);
    // on the pages the words are cut to length after the key is taken out: no part of it is left at the cut
    const written = everyTextIn(path.join(parent, name));
    expect(written.includes(MADE_UP)).toBe(false);
    expect(written.includes(MADE_UP.slice(0, 10))).toBe(false);
    expect(written).toContain(`THE RUN STOPPED ON AN ERROR OF ITS OWN (${WORDS}[CLAUDE_AP): `);
  });

  it('nor a line the run prints, nor a page it hands back: here the value is put where a catalogue id goes', async () => {
    const MADE_UP = 'sk-made-up-key-for-this-row-0002';
    const lines = [];
    let out;
    process.env.CLAUDE_API_KEY = MADE_UP;
    try {
      out = await run({ textIds: null, runs: [1], log: (line) => lines.push(line) }, { ...deps, entries: [{ id: MADE_UP, text: textOfId('card-payments') }] });
    } finally {
      delete process.env.CLAUDE_API_KEY;
    }
    expect(out.records.map((r) => [r.id, r.stop])).toEqual([[MADE_UP, 'after_area_step']]);
    expect(lines.some((l) => l.includes('[CLAUDE_API_KEY] run 1: after_area_step'))).toBe(true);
    for (const text of [lines.join('\n'), out.first, out.counts, everyTextIn(out.dir)]) expect(text.includes(MADE_UP)).toBe(false);
    expect(out.first).toContain('`[CLAUDE_API_KEY]` (run 1)');
    expect(out.counts).toContain('| `[CLAUDE_API_KEY]` | 1 | after_area_step | direction | 0 | 0 | 0 |');
  });
});

describe('a real-mode run, with the network replaced by a stub: nothing leaves the process', () => {
  /**
   * A scripted route in place of the real one. Its read makes one search and one model call through the seams, each as
   * the real client makes it: one request on the process's fetch. `urls`: where those two requests go.
   */
  function scriptedRoute({ searchUrl = 'https://api.exa.ai/search', modelUrl = 'https://api.anthropic.com/v1/messages' } = {}) {
    let form = null;
    const answers = [];
    const model = Object.keys(MODEL_PRICES)[0];
    const route = async (req, res) => {
      if (req.body.op === 'open') {
        form = { list: 'research', input: { read: 'sentence' }, route: { state: 'unread' } };
        return res.status(200).json({ session: { sessionId: 's1', universe: 'research' }, form });
      }
      try {
        await searchThroughSeam({ query: 'a made-up query' }, {}, async () => { answers.push(await fetch(searchUrl, { method: 'POST', redirect: 'follow' })); return { results: [], costDollars: { total: 0.004 } }; });
        await sendThroughSeam({ model, max_tokens: 500, messages: [{ role: 'user', content: 'made-up words' }] }, {}, async () => {
          answers.push(await fetch(modelUrl, { method: 'POST', redirect: 'follow' }));
          return { content: [{ type: 'text', text: '{}' }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 100 } };
        });
      } catch {
        return res.status(502).json({ error: 'a_call_failed' });
      }
      form = { ...form, route: { state: 'read', kind: 'none', said: 'none', overrode: null, failed: null } };
      return res.status(200).json({});
    };
    const db = { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({ form }) }) }) }) };
    return { answers, deps: { ...deps, handler: route, makeDb: () => db } };
  }
  /** Run `row` with the process's fetch replaced by a stub that records what reached it, and `folder` as the real runs' folder. */
  async function withStubbedNetwork(folder, row) {
    const real = globalThis.fetch;
    const reached = [];
    globalThis.fetch = async (url, init) => { reached.push([String(url), init?.redirect]); return 'the stub answered'; };
    rowsOwn.runsFolder = folder;
    try {
      return await row(reached);
    } finally {
      rowsOwn.runsFolder = null;
      globalThis.fetch = real;
    }
  }
  const realRun = (withDeps, over) => runOffered(withDeps, { mode: 'real', founderSaidGo: true, capUsd: 8, textIds: ['card-payments'], runs: [1], log: () => {}, ...over });

  it('no key is in the process for these rows', () => {
    for (const name of KEY_NAMES) expect(Object.hasOwn(process.env, name), name).toBe(false);
  });

  it('its ledger says it was real, the two hosts pass on a cap check of their own with no redirect followed, and the next run starts from what it spent', async () => {
    const mine = freshParent();
    const route = scriptedRoute();
    const out = await withStubbedNetwork(mine, async (reached) => {
      const done = await realRun(route.deps, { parent: mine, name: 'real-1' });
      expect(reached).toEqual([['https://api.exa.ai/search', 'error'], ['https://api.anthropic.com/v1/messages', 'error']]);
      return done;
    });
    // the seams sent through the calls they were handed, as a real run does: never the dry run's made-up answers
    expect(route.answers).toEqual(['the stub answered', 'the stub answered']);
    expect(out.records.map((r) => r.stop)).toEqual(['not_read_as_a_direction']);
    expect(out.guard).toMatchObject({ allowed: 2, refused: [] });
    expect(out.first).not.toMatch(/DRY RUN/);
    expect(out.counts).toContain('Mode: real.');
    const saved = JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8'));
    expect(saved).toMatchObject({ mode: 'real', name: 'real-1', calls: 1, searches: 1, searchMicros: 4000, reservedMicros: 0, spentBeforeMicros: 0 });
    expect(saved.spentMicros).toBeGreaterThan(4000);
    // the next run beside it, whichever mode, starts from that spend
    const next = await run({ parent: mine, textIds: ['card-payments'], runs: [1] });
    expect(next.earlier).toEqual({ spentMicros: saved.spentMicros, runs: [{ name: 'real-1', mode: 'real', micros: saved.spentMicros }], unreadable: [] });
    expect(next.ledger.spentBeforeMicros).toBe(saved.spentMicros);
    const again = await withStubbedNetwork(mine, () => realRun(scriptedRoute().deps, { parent: mine, name: 'real-2' }));
    expect(again.ledger.spentBeforeMicros).toBe(saved.spentMicros);
    // and a third counts both real runs, and not the dry one between them
    expect(earlierSpendOf(mine).spentMicros).toBe(saved.spentMicros + again.ledger.spentMicros);
  });

  it('a request to a third host is refused before it reaches the network, and halts the run', async () => {
    const mine = freshParent();
    const route = scriptedRoute({ modelUrl: 'https://example.com/v1/messages' });
    const out = await withStubbedNetwork(mine, async (reached) => {
      const done = await realRun(route.deps, { parent: mine, name: 'real-1', textIds: THREE });
      expect(reached).toEqual([['https://api.exa.ai/search', 'error']]);
      return done;
    });
    expect(out.guard).toMatchObject({ allowed: 1, refused: ['example.com'] });
    expect(out.halt).toBe('guard_refused');
    expect(out.records.map((r) => r.stop)).toEqual(['read_502', 'not_run_guard_refused', 'not_run_guard_refused']);
  });

  it('one real run at a time: a second real run started while the first is alive is refused before it reads, makes or sends anything; the first runs on, and gives the folder back when it ends', async () => {
    const mine = freshParent();
    const route = scriptedRoute();
    // the first run's route waits at its read until the row lets it go
    let letGo;
    const held = new Promise((resolve) => { letGo = resolve; });
    let atTheRead;
    const reachedTheRead = new Promise((resolve) => { atTheRead = resolve; });
    const slow = { ...route.deps, handler: async (req, res) => { if (req.body.op !== 'open') { atTheRead(); await held; } return route.deps.handler(req, res); } };
    await withStubbedNetwork(mine, async (reached) => {
      const first = realRun(slow, { parent: mine, name: 'real-1' });
      await reachedTheRead;
      expect(readdirSync(mine).sort()).toEqual(['real-1', LOCK_FILE]);
      const ledgerOfTheFirst = seam.ledger;
      await expect(realRun(scriptedRoute().deps, { parent: mine, name: 'real-2' })).rejects.toThrow('the run "real-1" holds the runs\' folder, so nothing was sent');
      // the refused run made nothing, sent nothing, and left the first run's ledger in place
      expect(readdirSync(mine).sort()).toEqual(['real-1', LOCK_FILE]);
      expect(reached).toEqual([]);
      expect(seam.ledger).toBe(ledgerOfTheFirst);
      letGo();
      const out = await first;
      expect(out.records.map((r) => r.stop)).toEqual(['not_read_as_a_direction']);
      expect(reached).toHaveLength(2);
      // the folder is given back, and the next real run starts from what the first spent
      expect(readdirSync(mine)).toEqual(['real-1']);
      const next = await realRun(scriptedRoute().deps, { parent: mine, name: 'real-2' });
      expect(next.ledger.spentBeforeMicros).toBe(out.ledger.spentMicros);
      expect(next.ledger.spentBeforeMicros).toBeGreaterThan(0);
      expect(readdirSync(mine).sort()).toEqual(['real-1', 'real-2']);
    });
  });

  it('the folder is given back when a real run ends on an error, and when a folder it cannot read stops it; a lock left by a killed run refuses the next real run, and stops no dry run', async () => {
    const mine = freshParent();
    await withStubbedNetwork(mine, async (reached) => {
      await expect(realRun({ ...scriptedRoute().deps, makeDb: () => { throw new Error('the store broke'); } }, { parent: mine, name: 'real-1' })).rejects.toThrow('the store broke');
      expect(readdirSync(mine)).toEqual(['real-1']);
      plantRun(mine, 'unknown-run');
      await expect(realRun(scriptedRoute().deps, { parent: mine, name: 'real-2' })).rejects.toThrow('holds no ledger that can be read (unknown-run)');
      expect(readdirSync(mine).sort()).toEqual(['real-1', 'unknown-run']);
      expect(reached).toEqual([]);
    });
    // a lock left by a run that was killed
    const other = freshParent();
    const left = JSON.stringify({ name: 'killed-run', pid: 1, at: 'then' });
    writeFileSync(path.join(other, LOCK_FILE), left);
    await withStubbedNetwork(other, async (reached) => {
      await expect(realRun(scriptedRoute().deps, { parent: other, name: 'real-1' })).rejects.toThrow('the run "killed-run" holds the runs\' folder');
      expect(reached).toEqual([]);
    });
    expect(readdirSync(other)).toEqual([LOCK_FILE]);
    // a dry run spends nothing: it takes no lock, is not stopped by one, and leaves it as it was
    const dryOut = await run({ parent: other, textIds: ['card-payments'], runs: [1] });
    expect(dryOut.records[0].stop).toBe('after_area_step');
    expect(readFileSync(path.join(other, LOCK_FILE), 'utf8')).toBe(left);
  });

  it('with the go and outside the runs\' folder, a real run is refused and makes nothing', async () => {
    const mine = freshParent();
    const other = freshParent();
    await withStubbedNetwork(other, async (reached) => {
      await expect(realRun(scriptedRoute().deps, { parent: mine, name: 'real-1' })).rejects.toThrow('the one runs\' folder');
      await expect(realRun(scriptedRoute().deps, { parent: mine, name: 'real-1', founderSaidGo: false })).rejects.toThrow('the founder\'s own typed "go"');
      expect(reached).toEqual([]);
    });
    expect(readdirSync(mine)).toEqual([]);
  });
});

describe('a run that stops on an error of its own', () => {
  it('still writes its pages for the forms that ran, says so first, names every planned form that left no record and the one under way, and throws the error on', async () => {
    let made = 0;
    const withDeps = { ...deps, makeDb: () => { made += 1; if (made === 3) throw new Error('the store broke'); return deps.makeDb(); } };
    n += 1;
    const name = `row-${n}`;
    await expect(runOffered(withDeps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log: () => {} })).rejects.toThrow('the store broke');
    const dir = path.join(parent, name);
    expect(filesOf(dir)).toEqual(['counts.md', 'first-paragraph.md', 'for-exam-owner.md', 'ledger.json', 'records', 'records/card-payments.run1.json', 'records/nuclear-power.run1.json', 'summary.json']);
    const first = readFileSync(path.join(dir, 'first-paragraph.md'), 'utf8');
    expect(first).toMatch(/^THIS WAS A DRY RUN: .* THE RUN STOPPED ON AN ERROR OF ITS OWN \(the store broke\): what follows covers only the forms that left a record before it\. /);
    // three of the catalogue's 36 texts were asked for, and the page says so
    expect(first).toContain(`This run was asked for 3 of the catalogue's ${CATALOGUE.length} texts; the others were not run.`);
    expect(first).toContain('2 of 6 forms ran whole.');
    expect(first).toContain('Left no record (never started, or under way when the run stopped): `card-payments` (run 2), `nuclear-power` (run 2), `streaming-video` (run 1 and 2).');
    expect(first).toContain('Under way when the run stopped, and it may have been charged for: `streaming-video` (run 1).');
    expect(first).not.toContain('left out');
    const summary = JSON.parse(readFileSync(path.join(dir, 'summary.json'), 'utf8'));
    expect([summary.crashed, summary.planned, summary.facts.length, summary.under, summary.catalogueSize]).toEqual(['the store broke', 6, 2, { id: 'streaming-video', run: 1 }, CATALOGUE.length]);
    const counts = readFileSync(path.join(dir, 'counts.md'), 'utf8');
    expect(counts).toContain('The run stopped on an error of its own: these counts cover only the forms that left a record before it.');
    expect(counts).toContain('| `streaming-video` | 1 | not_started | — | — | — | — |');
    expect(counts).toContain('by catalogue id: `card-payments` (run 2), `nuclear-power` (run 2), `streaming-video` (run 1, 2).');
    expect(counts).toContain('Under way when the run stopped, and it may have been charged for: `streaming-video` (run 1).');
    // its ledger is whole, so the next run can read it
    expect(earlierSpendOf(parent).unreadable).toEqual([]);
  });

  it('stopped between two forms, after a form left its record: no form is named as under way', async () => {
    n += 1;
    const name = `row-${n}`;
    // the run's own printing breaks on the first form's line, which is printed after that form's record is written
    const log = (line) => { if (line.includes(' 1/6 ')) throw new Error('the printer broke'); };
    await expect(runOffered(deps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log })).rejects.toThrow('the printer broke');
    const dir = path.join(parent, name);
    const first = readFileSync(path.join(dir, 'first-paragraph.md'), 'utf8');
    expect(first).toContain('THE RUN STOPPED ON AN ERROR OF ITS OWN (the printer broke)');
    expect(first).toContain('1 of 6 forms ran whole.');
    expect(first).toContain('Left no record (never started, or under way when the run stopped): `card-payments` (run 2), `nuclear-power` (run 1 and 2), `streaming-video` (run 1 and 2).');
    expect(first).not.toContain('Under way');
    expect(readFileSync(path.join(dir, 'counts.md'), 'utf8')).not.toContain('Under way');
    expect(JSON.parse(readFileSync(path.join(dir, 'summary.json'), 'utf8')).under).toBeNull();
  });

  it('a run that ends by itself names no form as under way, and a run of the whole catalogue, both runs, does not say it was asked for part of anything', async () => {
    const two = CATALOGUE.slice(0, 2).map((e) => ({ id: e.id, text: e.text }));
    const out = await run({ textIds: null }, { ...deps, entries: two });
    expect(out.records.map((r) => r.stop)).toEqual(Array(4).fill('after_area_step'));
    for (const page of [out.first, out.counts]) {
      expect(page).not.toContain('Under way');
      expect(page).not.toContain('was asked for');
      expect(page).not.toContain('Left no record');
    }
    expect(out.first).toMatch(/ No text was left out\.$/);
    expect(out.counts).toContain('Texts with a planned form that left no record (never started, or under way when the run stopped), by catalogue id: none.');
    const summary = JSON.parse(readFileSync(path.join(out.dir, 'summary.json'), 'utf8'));
    expect([summary.crashed, summary.under, summary.catalogueSize, summary.planned, summary.runs, summary.allRuns]).toEqual([null, null, 2, 4, [1, 2], [1, 2]]);
  });

  it('a run asked for one of the two runs says which run it was not asked for, on both pages, and never says "no text was left out" of the whole', async () => {
    const two = CATALOGUE.slice(0, 2).map((e) => ({ id: e.id, text: e.text }));
    for (const [asked, left] of [[1, 2], [2, 1]]) {
      const out = await run({ textIds: null, runs: [asked] }, { ...deps, entries: two });
      expect(out.records.map((r) => [r.run, r.stop])).toEqual(Array(2).fill([asked, 'after_area_step']));
      const line = `This run was asked for run ${asked} only; run ${left} was not asked for and was not run.`;
      expect(out.first).toContain(` ${line} 2 of 2 forms ran whole. `);
      expect(out.first).toMatch(/ No text that was asked for was left out\.$/);
      expect(out.counts).toContain(`\n\n${line}\n`);
      expect(readFileSync(path.join(out.dir, 'first-paragraph.md'), 'utf8')).toBe(`${out.first}\n`);
      expect(readFileSync(path.join(out.dir, 'for-exam-owner.md'), 'utf8')).toContain(line);
      for (const page of [out.first, out.counts]) expect(page).not.toContain('Left no record');
      expect(JSON.parse(readFileSync(path.join(out.dir, 'summary.json'), 'utf8'))).toMatchObject({ runs: [asked], allRuns: [1, 2], planned: 2 });
    }
  });

  it('a record the pages cannot read into counts: the pages are still written for the rest, its form is named as one whose record could not be read, and the error is thrown on with any key\'s value taken out', async () => {
    const MADE_UP = 'sk-made-up-key-for-this-row-0007';
    // a scripted route whose area step names one company; the game's list breaks when asked about the second form's
    let form = null;
    let opened = 0;
    const route = async (req, res) => {
      if (req.body.op === 'open') {
        opened += 1;
        form = { list: 'research', input: { read: 'sentence' }, route: { state: 'unread' } };
        return res.status(200).json({ session: { sessionId: `s${opened}`, universe: 'research' }, form });
      }
      if (form.route.state === 'unread') {
        form = { ...form, route: { state: 'read', kind: 'direction', said: 'direction', overrode: null, failed: null, area: 'an area', line: 'A scripted line.' } };
        return res.status(200).json({});
      }
      form = { ...form, state: 'running', next: 'choose', steps: [{ kind: 'area', pass: 1 }], candidates: [{ symbol: opened === 2 ? 'BREAKS' : 'HOLDS', name: 'Made Up Holdings', role: 'Supplier', linkFound: 'area_step' }], pending: [], context: [] };
      return res.status(200).json({});
    };
    const db = { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({ form }) }) }) }) };
    const gameHas = (symbol) => { if (symbol === 'BREAKS') throw new Error(`the game's list broke on ${MADE_UP}`); return true; };
    n += 1;
    const name = `row-${n}`;
    const dir = path.join(parent, name);
    let thrown;
    process.env.CLAUDE_API_KEY = MADE_UP;
    try {
      thrown = await runOffered({ ...deps, handler: route, makeDb: () => db, gameHas }, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, runs: [1], log: () => {} }).catch((err) => err);
    } finally {
      delete process.env.CLAUDE_API_KEY;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown.message).toBe('the game\'s list broke on [CLAUDE_API_KEY]');
    expect(String(thrown.stack).includes(MADE_UP)).toBe(false);
    // every page is there, and both forms' records: the run stopped after the second form's record was written
    expect(filesOf(dir)).toEqual(['counts.md', 'first-paragraph.md', 'for-exam-owner.md', 'ledger.json', 'records', 'records/card-payments.run1.json', 'records/nuclear-power.run1.json', 'summary.json']);
    const first = readFileSync(path.join(dir, 'first-paragraph.md'), 'utf8');
    expect(first).toContain('THE RUN STOPPED ON AN ERROR OF ITS OWN (the game\'s list broke on [CLAUDE_API_KEY])');
    expect(first).toContain('1 of 3 forms ran whole.');
    // the form that never started left no record; the one whose record is there and could not be read is not said to
    // have left none, nor to have been under way
    expect(first).toContain('Left no record (never started, or under way when the run stopped): `streaming-video` (run 1).');
    expect(first).toContain('Left a record the pages could not read, and may have been charged for: `nuclear-power` (run 1).');
    expect(first).not.toContain('Under way');
    expect(first).not.toContain('left out');
    const countsPage = readFileSync(path.join(dir, 'counts.md'), 'utf8');
    expect(countsPage).toContain('by catalogue id: `streaming-video` (run 1).\n\nTexts with a form whose record the pages could not read, by catalogue id: `nuclear-power` (run 1).\n');
    expect(countsPage).toContain('| `nuclear-power` | 1 | record_not_read |');
    expect(countsPage).toContain('| `streaming-video` | 1 | not_started |');
    expect(first).toContain('Every text whose read ran, among the records that could be read, was read as a direction.');
    const summary = JSON.parse(readFileSync(path.join(dir, 'summary.json'), 'utf8'));
    expect([summary.facts.map((f) => f.id), summary.under, summary.unread]).toEqual([['card-payments'], null, [{ id: 'nuclear-power', run: 1 }]]);
    // the owner's print holds the form that could be read, and not the one that could not
    const owner = readFileSync(path.join(dir, 'for-exam-owner.md'), 'utf8');
    expect([owner.includes('HOLDS'), owner.includes('BREAKS')]).toEqual([true, false]);
    expect(everyTextIn(dir).includes(MADE_UP)).toBe(false);
  });

  it('an error thrown before any form started has any key\'s value taken out of its words too', async () => {
    const MADE_UP = 'sk-made-up-key-for-this-row-0008';
    n += 1;
    const name = `row-${n}`;
    let thrown;
    process.env.CLAUDE_API_KEY = MADE_UP;
    try {
      // the run's first printed line breaks: no form has started
      thrown = await runOffered(deps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log: () => { throw new Error(`the printer broke on ${MADE_UP}`); } }).catch((err) => err);
    } finally {
      delete process.env.CLAUDE_API_KEY;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect(thrown.message).toBe('the printer broke on [CLAUDE_API_KEY]');
    expect(String(thrown.stack).includes(MADE_UP)).toBe(false);
    // no form ran: the run's folder holds its ledger and no record
    expect(filesOf(path.join(parent, name))).toEqual(['ledger.json', 'records']);
  });

  it('a page that cannot be written keeps no other page back, and the run throws on what stopped it', async () => {
    n += 1;
    const name = `row-${n}`;
    const dir = path.join(parent, name);
    // a folder comes to stand where the counts page is written
    const log = (line) => { if (line.includes(' 1/6 ')) mkdirSync(path.join(dir, 'counts.md')); };
    await expect(runOffered(deps, { mode: 'dry', capUsd: 8, parent, name, textIds: THREE, log })).rejects.toThrow(/counts\.md/);
    expect(filesOf(dir).filter((f) => !f.startsWith('records'))).toEqual(['counts.md', 'first-paragraph.md', 'for-exam-owner.md', 'ledger.json', 'summary.json']);
    expect(statSync(path.join(dir, 'counts.md')).isDirectory()).toBe(true);
    expect(readFileSync(path.join(dir, 'first-paragraph.md'), 'utf8')).toContain('6 of 6 forms ran whole.');
    expect(JSON.parse(readFileSync(path.join(dir, 'summary.json'), 'utf8')).facts).toHaveLength(6);
    expect(readFileSync(path.join(dir, 'for-exam-owner.md'), 'utf8')).toMatch(/^# Offered directions, the run stop: the print for the exam's owner/);
  });

  it('the run\'s folder is made by the run alone: one that appears after the run looked for it is not written into, and the run is refused', async () => {
    const mine = freshParent();
    // another run, started beside this one under the same name, makes the folder and saves its ledger just after this
    // run has read what the runs before it spent
    const theirs = { mode: 'real', name: 'same-name', spentMicros: 1_250_000, reservedMicros: 0 };
    rowsOwn.afterEarlierSpend = () => { rowsOwn.afterEarlierSpend = null; plantRun(mine, 'same-name', theirs); };
    try {
      await expect(runOffered(deps, { mode: 'dry', capUsd: 8, parent: mine, name: 'same-name', textIds: THREE, log: () => {} })).rejects.toThrow('the run\'s folder exists already; a run never writes over another');
    } finally {
      rowsOwn.afterEarlierSpend = null;
    }
    // the other run's folder holds what it wrote and nothing else, and what it spent still counts
    expect(filesOf(path.join(mine, 'same-name'))).toEqual([LEDGER_FILE]);
    expect(JSON.parse(readFileSync(path.join(mine, 'same-name', LEDGER_FILE), 'utf8'))).toEqual(theirs);
    expect(earlierSpendOf(mine)).toMatchObject({ spentMicros: 1_250_000, unreadable: [] });
    // the control: with no folder appearing, the same run goes through
    const out = await runOffered(deps, { mode: 'dry', capUsd: 8, parent: mine, name: 'another-name', textIds: ['card-payments'], runs: [1], log: () => {} });
    expect(out.records.map((r) => r.stop)).toEqual(['after_area_step']);
  });
});

describe('the area step\'s words name no catalogue text', () => {
  // the plan's honest test (24 Dec 2026, section 3): the fix is a general rule. No catalogue id and no catalogue text
  // is in the words the area step sends, whichever text the player typed. These rows live in this file because it is
  // one of the few the offered-directions folder's guard lets read the catalogue
  const words = (s) => String(s).toLowerCase().match(/[a-z][a-z'-]+/g) ?? [];
  const descriptionsOf = (node, out = []) => {
    if (Array.isArray(node)) node.forEach((x) => descriptionsOf(x, out));
    else if (node && typeof node === 'object') Object.entries(node).forEach(([k, v]) => (k === 'description' && typeof v === 'string' ? out.push(v) : descriptionsOf(v, out)));
    return out;
  };
  const formOf = (area) => ({ list: 'research', route: { state: 'read', kind: 'direction', area }, candidates: [], pending: [], context: [], steps: [], fields: {} });
  /**
   * The area step's own words: its lines (what the system prompt holds under "This step:"; the rules and the stock list
   * above are every step's, and main's) and its answer's field descriptions. No player text is in them.
   */
  const stepLines = () => {
    const system = buildFormSystemPrompt({ kind: 'area' });
    const at = system.indexOf('\nThis step:\n');
    return at < 0 ? '' : system.slice(at);
  };
  const fixedWords = () => `${stepLines()}\n${descriptionsOf(FORM_AREA_SCHEMA).join('\n')}`;
  const SOURCES = ['formPrompt.js', 'formSchema.js', 'form.js', 'formRoute.js', 'formWords.js'];

  it('the catalogue holds 36 texts, and the step\'s own words are read whole', () => {
    expect(CATALOGUE).toHaveLength(36);
    expect(stepLines().split('\n').filter(Boolean)).toHaveLength(7); // "This step:" and the six lines
    expect(fixedWords()).toContain('The area\'s companies are the ones whose own business the area names.');
    expect(fixedWords()).toContain('What it sells and who pays it, one sentence, at most 200 characters.');
    expect(descriptionsOf(FORM_AREA_SCHEMA).length).toBeGreaterThan(15);
  });
  it('no catalogue id is in the form\'s code: not in its prompts, its schemas, its steps, its route or its fixed lines', () => {
    for (const name of SOURCES) {
      const text = readFileSync(new URL(`../../../api/_utils/sharedResearch/${name}`, import.meta.url), 'utf8').toLowerCase();
      expect(CATALOGUE.filter((e) => text.includes(e.id.toLowerCase()) || text.includes(e.id.toLowerCase().replace(/-/g, ' '))).map((e) => `${name}: ${e.id}`)).toEqual([]);
      expect(CATALOGUE.filter((e) => text.includes(String(e.text).toLowerCase())).map((e) => `${name}: ${e.id}`)).toEqual([]);
    }
    // every id is a slug of two words or more, so an id is never an ordinary word of the code
    expect(CATALOGUE.filter((e) => !e.id.includes('-')).map((e) => e.id)).toEqual([]);
  });
  it('no catalogue id and no catalogue text is in them', () => {
    const fixed = fixedWords().toLowerCase();
    expect(CATALOGUE.filter((e) => fixed.includes(String(e.id).toLowerCase())).map((e) => e.id)).toEqual([]);
    expect(CATALOGUE.filter((e) => fixed.includes(String(e.text).toLowerCase())).map((e) => e.id)).toEqual([]);
    // an id as words ("card payments" for card-payments) is not in them either
    expect(CATALOGUE.filter((e) => fixed.includes(String(e.id).toLowerCase().replace(/-/g, ' '))).map((e) => e.id)).toEqual([]);
  });
  it('no run of three words of any catalogue text is in them', () => {
    const fixed = ` ${words(fixedWords()).join(' ')} `;
    const runs = (text) => { const w = words(text); return w.length < 3 ? [] : w.slice(0, w.length - 2).map((_, i) => ` ${w.slice(i, i + 3).join(' ')} `); };
    expect(CATALOGUE.flatMap((e) => runs(e.text).filter((r) => fixed.includes(r)).map((r) => `${e.id}:${r.trim()}`))).toEqual([]);
    // the check can fail: a text's own words, put in, are found
    expect(runs('the main listed companies in zzqx yarn').some((r) => ` ${words('find the main listed companies today').join(' ')} `.includes(r))).toBe(true);
  });
  it('the search text holds a text only as the player\'s own words, where the route puts them', () => {
    for (const e of CATALOGUE) {
      const focus = formFocusOf({ kind: 'area', observation: e.text, form: formOf('zzqx') });
      expect(focus, e.id).toBe(`the main listed companies in zzqx, what they sell and who pays them: ${e.text}`);
    }
  });
});
