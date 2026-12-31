// scripts/experiments/directions-exam-run/dryRun.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE WHOLE MADE-UP PACK, THROUGH THE ROUTE'S OWN HANDLER, and the two pages written from
// it. The run is made once for this file; each row reads what it left. No request leaves the process and no money is
// spent. The clock stands on a fixed day (it moves on from there), so no row depends on the day it is run.
//
// The module mocks are the entry's (directionsExam.run.mjs), declared again here: the test runner hoists them per file.
// harness.test.js holds the lists to one another.

import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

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
vi.mock('../../../src/config/plainLinesFlags.js', async (importOriginal) => (await import('./mocks.mjs')).plainLinesFlags(await importOriginal()));
vi.mock('../../../api/_utils/directionPlans/advance.js', async (importOriginal) => (await import('./mocks.mjs')).directionAdvance(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { runExam, LOG_FILE, COUNTS_FILE, OWNER_FILE } = await import('./run.mjs');
const { MADE_UP_FILE, openPack } = await import('./pack.mjs');
const { nyDayOf } = await import('./market.mjs');
const { countsPageOf, ownerPrintOf } = await import('./print.mjs');
const { factsOf, routeOf } = await import('./facts.mjs');
const { madeUpModel, madeUpSearch, madeUpSnapshot } = await import('./fakes.mjs');
const { REPO_ROOT, loadApp } = await import('./app.mjs');
const { isWordingCall, plainLinesOf } = await import('./wording.mjs');
const { kindOfBody } = await import('./seams.mjs');
const { formRouteOf } = await import('../../../api/_utils/sharedResearch/formRoute.js');
const { PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_WORDS_VERSION } = await import('../../../api/_utils/plainLines/prompt.js');
const offered = await import('../offered-directions-run/seams.mjs');

const NOW = Date.parse('2027-01-05T18:00:00Z');
let root;
let app;
let pack;
let out;
let offeredBefore;
const lines = [];
const printed = [];
const asked = []; // every request the app sent the made-up model, as the app built it
const market =() => ({ snapshot: madeUpSnapshot(nyDayOf(Date.now())), sha256: null });
const dry = (over) => runExam(app, { mode: 'dry', capUsd: 3, pack, market: market(), parent: root, name: 'dry-1', log: (l) => lines.push(l), dryModel: madeUpModel(), drySearch: madeUpSearch(), ...over });
const factOf = (id, run = 1) => out.facts.find((f) => f.id === id && f.run === run);
const linesOf = (id, run = 1) => out.ledger.lines.filter((l) => l.id === id && l.run === run);
const file = (name) => readFileSync(path.join(out.dir, name), 'utf8');

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW, shouldAdvanceTime: true });
  root = mkdtempSync(path.join(os.tmpdir(), 'directions-exam-dry-'));
  app = await loadApp();
  pack = openPack({ file: MADE_UP_FILE, mode: 'dry', repoRoot: REPO_ROOT });
  offeredBefore = JSON.stringify(offered.seam);
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { printed.push(args.map(String).join(' ')); }));
  const model = madeUpModel();
  try { out = await dry({ dryModel: (body, ...more) => { asked.push(body); return model(body, ...more); } }); } finally { for (const s of spies) s.mockRestore(); }
}, 240_000);
afterAll(() => { vi.useRealTimers(); rmSync(root, { recursive: true, force: true }); });

describe('every sitting of the made-up pack', () => {
  it('is sat once, run 1 of every case before run 2 of any, with no request and nothing left set aside', () => {
    expect(out.facts).toHaveLength(43);
    expect(out.facts.map((f) => f.run)).toEqual([...Array(24).fill(1), ...Array(19).fill(2)]);
    expect(new Set(out.facts.map((f) => `${f.id} ${f.run}`)).size).toBe(43);
    expect([out.halt, out.guard.allowed, out.guard.refused, out.ledger.reservedMicros, out.ledger.notSent, out.meta.notSat]).toEqual([null, 0, [], 0, [], []]);
    expect(out.facts.every((f) => f.asTyped === true && f.onTheWiderList === true && f.refusedRequests.length === 0)).toBe(true);
    // and it was started once: the ledger's own list, written as each one starts
    expect(JSON.parse(file('ledger.json')).sat).toEqual(out.facts.map((f) => ({ id: f.id, run: f.run })));
  });

  // [the case, its route, where it stopped, tries, companies kept, forms filled]
  it.each([
    ['F1', 'direction', 'candidates_stored', 1, 3, 0], ['F2', 'idea', 'candidates_stored', 1, 1, 0], ['F3', 'one_company', 'company_kept_at_the_read', 1, 1, 0], ['F4', 'none', 'nothing_to_research', 1, 0, 0],
    ['F5', 'direction', 'no_company_kept', 1, 0, 0], ['F6', 'direction', 'candidates_stored', 1, 1, 0], ['F7', 'idea', 'no_company_kept', 1, 0, 0], ['F8', undefined, 'company_taken_from_the_words', 1, 1, 0],
    ['S1', 'direction', 'after_the_read', 2, 0, 0], ['S2', 'idea', 'after_the_read', 2, 0, 0], ['S3', 'none', 'after_the_read', 1, 0, 0], ['S4', undefined, 'company_taken_from_the_words', 1, 1, 0],
    ['W1', 'direction', 'the_run_is_over', 1, 3, 3], ['W2', 'idea', 'the_run_is_over', 1, 1, 1], ['W3', 'idea', 'the_run_is_over', 2, 1, 1], ['W4', 'one_company', 'the_run_is_over', 1, 1, 1], ['W5', 'none', 'the_run_is_over', 1, 0, 0], ['W6', 'direction', 'the_run_is_over', 2, 1, 1], ['W7', undefined, 'the_run_is_over', 1, 1, 1],
    ['D1', 'direction', 'the_form_is_over', 1, 2, 1], ['D2', 'idea', 'the_form_is_over', 1, 1, 1], ['D3', 'one_company', 'the_form_is_over', 1, 1, 1], ['D4', 'direction', 'no_company_kept', 1, 0, 0], ['D5', undefined, 'the_form_is_over', 1, 1, 1],
  ])('%s: the read says %s; stops at %s; %i try or tries; %i kept; %i filled', (id, route, stop, tries, kept, forms) => {
    for (const run of id.startsWith('D') ? [1] : [1, 2]) {
      const f = factOf(id, run);
      expect([f.route?.kind, f.stop, f.firstTry ? 2 : 1, f.kept.length, f.forms.length], `run ${run}`).toEqual([route, stop, tries, kept, forms]);
    }
  });

  it('words that are one company\'s name: no read is made; a read case and a first look make no call at all, and both pages say why; the company is the one kept', () => {
    for (const [id, symbol] of [['F8', 'DE'], ['S4', 'CAT'], ['W7', 'CAT'], ['D5', 'DE']]) {
      const f = factOf(id);
      expect([f.fromWords.symbol, f.kept.map((k) => k.symbol), f.readFailed, linesOf(id).filter((l) => l.phase === 'first_look')], id).toEqual([symbol, [symbol], null, []]);
    }
    expect([linesOf('F8'), linesOf('S4')]).toEqual([[], []]);
    expect(out.counts).toContain('| S4-r1 | 1 | one company, taken from the words by code | not asked |');
    const print = file(OWNER_FILE);
    expect(print.slice(print.indexOf('### F8, run 1')).split('\n### ')[0]).toMatch(/No read was made: the whole of the words is one listed company, and the app's code took it: Deere[\s\S]*Kept, in order: Deere/);
    // the form's facts are its own: the player's words were on the record before its first step
    expect([factOf('W7').forms[0].holds.length, factOf('D5').forms[0].holds.length, factOf('D5').forms[0].own.some((x) => x.kind === 'observation')]).toEqual([1, 1, false]);
  });
  it('a read is one model call and no search, each try: from the ledger, not from the record', () => {
    const mine = out.ledger.lines.filter((l) => l.part === 'read');
    expect(mine).toHaveLength(10);
    expect(mine.every((l) => l.what === 'model' && l.kind === 'read')).toBe(true);
    const tries = new Map();
    for (const l of mine) tries.set(`${l.id} ${l.run} ${l.attempt}`, (tries.get(`${l.id} ${l.run} ${l.attempt}`) ?? 0) + 1);
    expect([...tries.values()].every((x) => x === 1)).toBe(true);
  });
  it('a first look makes no call for a form, on any route, and is driven through the step its candidates are stored at', () => {
    const mine = out.ledger.lines.filter((l) => l.part === 'first_look');
    expect(mine.some((l) => l.phase === 'form' || ['fill', 'retry'].includes(l.kind))).toBe(false);
    const kinds = (id) => linesOf(id).filter((l) => l.what === 'model').map((l) => l.kind);
    expect([kinds('F1'), kinds('F2'), kinds('F3'), kinds('F4'), kinds('F6'), kinds('F7')]).toEqual([['read', 'area'], ['read', 'find', 'link'], ['read'], ['read'], ['read', 'area', 'link'], ['read', 'find']]);
  });
  it('a filled form of a direction fills the first company kept, and a context company is never picked', () => {
    const f = factOf('D1');
    expect([f.kept.map((k) => k.symbol), f.forms[0].symbol, f.forms[0].chosenBy]).toEqual([['CAT', 'DE'], 'CAT', 'agent']);
    expect(factOf('D4').forms).toEqual([]);
    // and the print says a company was filled only where one was
    const print = ownerPrintOf(out.facts, out.meta);
    const of = (id) => print.slice(print.indexOf(`### ${id}, run 1`)).split('\n### ')[0];
    expect([of('D1'), of('D4')].map((t) => t.includes('the first company kept was filled'))).toEqual([true, false]);
  });
  it('a read cut off twice goes on as the app goes on, and is marked as failed, never as the model saying idea', () => {
    for (const id of ['S2', 'W3']) {
      const f = factOf(id);
      expect([f.route.kind, f.route.said, f.route.readFailed, f.route.overrode, f.firstTry.stop]).toEqual(['idea', null, 'aborted', null, 'read_cut_off']);
      expect(linesOf(id).filter((l) => l.kind === 'read').map((l) => l.attempt)).toEqual([1, 2]);
    }
    expect([factOf('F7').route.said, factOf('F7').route.overrode, factOf('F7').route.readFailed]).toEqual(['none', 'event_word', null]);
  });
});

describe('the facts of a run of three forms', () => {
  it('each form\'s failures, refusals and reads are its own', () => {
    const [de, cat, agco] = factOf('W1').forms;
    expect([de.symbol, cat.symbol, agco.symbol]).toEqual(['DE', 'CAT', 'AGCO']);
    expect([de, cat, agco].map((x) => x.refusedQuestions.map((r) => r.code))).toEqual([['forbidden'], [], []]);
    expect([de, cat, agco].map((x) => x.failedSteps.length)).toEqual([0, 1, 0]);
    expect([de, cat, agco].map((x) => x.notInSnapshot)).toEqual([false, false, true]);
    expect([de, cat, agco].map((x) => x.wrongIf.check)).toEqual(['news', 'figure', 'news']);
    expect([de, cat, agco].map((x) => x.state)).toEqual(['complete', 'complete', 'complete']);
    // a form's own facts were made by its own steps: the plan's one fact is among them, and names its own company
    for (const x of [de, cat, agco]) {
      expect(x.own.map((o) => o.findingId)).toContain(x.theFact.findingId);
      expect(x.theFact.text).toContain({ DE: 'Deere', CAT: 'Caterpillar', AGCO: 'AGCO' }[x.symbol]);
    }
    expect(factOf('W2').forms[0].refusedLines.map((r) => r.code)).toEqual(['forbidden']);
    // a related company's name taken out is that form's, on the first form and on the others, and never the first look's
    expect([de, cat, agco].map((x) => x.removedNames.map((r) => r.name))).toEqual([[], ['You Should Buy Machines'], []]);
    expect([factOf('D5').forms[0].removedNames.length, factOf('D5').removedNames, factOf('W1').removedNames]).toEqual([1, [], []]);
    expect(file(OWNER_FILE)).toContain('- A related company\'s name taken out at the fill step (forbidden): You Should Buy Machines');
  });
  it('the first look is counted once: a form lists the ids it still holds, and its own calls; together they are the case\'s', () => {
    for (const f of out.facts) {
      const first = new Set(f.firstLookFacts.map((x) => x.findingId));
      for (const x of f.forms) {
        expect(x.holds.every((id) => first.has(id)) && x.own.every((o) => !first.has(o.findingId)), `${f.id} ${x.symbol}`).toBe(true);
      }
      if (f.part === 'read') continue;
      const forms = f.forms.reduce((n, x) => [n[0] + x.calls, n[1] + x.searches, n[2] + Math.round(x.usd * 1e6)], [0, 0, 0]);
      expect([f.firstLookSpend.calls + forms[0], f.firstLookSpend.searches + forms[1], Math.round(f.firstLookSpend.usd * 1e6) + forms[2]], `${f.id} run ${f.run}`).toEqual([f.calls, f.searches, Math.round(f.usd * 1e6)]);
    }
    expect(factOf('W1').forms.every((x) => x.holds.length > 0 && x.own.length > 0)).toBe(true);
    // a read that names its one company: the player's words, on the record at the read, are not one of the form's new facts
    const [one] = factOf('W4').forms;
    expect([factOf('W4').firstLookFacts.map((x) => x.kind), one.holds.length, one.own.some((x) => x.kind === 'observation')]).toEqual([['observation'], 1, false]);
  });
  it('the totals by part are the ledger\'s, both tries in them, and every call is tied to a form', () => {
    const t = out.meta.totals;
    expect(['first_look', 'read', 'whole_run', 'filled_form'].reduce((n, p) => n + Math.round(t[p].usd * 1e6), 0)).toBe(out.ledger.spentMicros);
    expect(Math.round(out.facts.reduce((n, f) => n + f.usdBoth, 0) * 1e6)).toBe(out.ledger.spentMicros);
    expect([t.all.calls, t.all.searches, t.all.notTied]).toEqual([out.ledger.calls, out.ledger.searches, 0]);
  });
});

describe('the plain wording\'s call', () => {
  const ofTheApp = (body) => body.system === PLAIN_SYSTEM_BOTH || body.system === PLAIN_SYSTEM_QUESTION;
  it('its switch is held on for this process, as the app got it, and both pages say so; it is made once for each complete form, in that form\'s own context, and for nothing else', () => {
    expect([app.wording.state, app.wording.mayRunForReal, out.meta.wording]).toEqual(['held_on', true, 'held_on']);
    expect(file(OWNER_FILE)).toContain('\n- the plain wording: its switch is held on for this process\n');
    expect(out.counts).toContain('| The plain wording\'s switch | held on for this process |');
    const forms = out.facts.flatMap((f) => f.forms.map((x) => ({ at: `${f.id} ${f.run} ${x.sessionId}`, state: x.state, made: x.wording.call.made })));
    expect(forms.map((x) => [x.state, x.made])).toEqual(Array(20).fill(['complete', true]));
    const calls = out.ledger.lines.filter((l) => l.kind === 'wording');
    expect(calls.map((l) => `${l.id} ${l.run} ${l.sessionId}`).sort()).toEqual(forms.map((x) => x.at).sort());
    expect(calls.every((l) => l.what === 'model' && l.phase === 'form' && l.ended === 'answered' && l.micros > 0)).toBe(true);
  });
  it('is told from the app\'s other calls on the requests the app really sent: the read\'s, the area step\'s, the fill step\'s and every other is not taken for it', () => {
    expect(asked.map(isWordingCall)).toEqual(asked.map(ofTheApp));
    expect([...new Set(asked.filter((b) => !ofTheApp(b)).map(kindOfBody))].sort()).toEqual(['area', 'fill', 'find', 'link', 'read']);
    // it is asked for both lines, and for the question alone where the test is a price test
    const price = out.facts.flatMap((f) => f.forms).filter((x) => x.wrongIf.check === 'price');
    expect([asked.filter((b) => b.system === PLAIN_SYSTEM_BOTH).length, asked.filter((b) => b.system === PLAIN_SYSTEM_QUESTION).length, price.length]).toEqual([18, 2, 2]);
  });
  it('every form stores both lines and shows them, and nothing the made-up model wrote for it was refused', () => {
    for (const f of out.facts) for (const x of f.forms) expect([x.wording.known, x.wording.stored, x.wording.test.refused, x.wording.question.refused, x.wording.test.shown !== null, x.wording.question.shown !== null], `${f.id} ${x.symbol}`).toEqual([true, true, null, null, true, true]);
  });
});

describe('the exam owner\'s print', () => {
  it('keeps a model\'s line as written, also where it repeats the case\'s sentence; the counts page, the log and the screen hold no sentence', () => {
    const print = file(OWNER_FILE);
    for (const { id, sentence } of pack.cases) {
      // a read that failed twice left no line of the model's
      if (factOf(id).route && !factOf(id).readFailed) expect(print, sentence).toContain(`"A made-up reading: ${sentence}"`);
      for (const [where, text] of [['the counts page', file(COUNTS_FILE)], ['the log', file(LOG_FILE)], ['the screen', lines.join('\n')], ['the console', printed.join('\n')], ['summary', file('summary.json')], ['ledger', file('ledger.json')]]) {
        expect(text.includes(sentence), `${where}: ${sentence}`).toBe(false);
      }
    }
  });
  it('gives each filled form its facts, its one fact, its wrong-if, its question, its next check, its two plain lines and the row\'s case', () => {
    const print = file(OWNER_FILE);
    const mine = print.slice(print.indexOf('### W1, run 1'), print.indexOf('### W1, run 2'));
    expect(mine.match(/^#### Form \d/gm)).toHaveLength(3);
    expect(mine.match(/The first look's facts, once:/g)).toHaveLength(1);
    for (const words of ['- The one fact it states:', '- Wrong if, as stored:', '- The question, as stored:', '- The next check:', 'First-look facts it still holds:', 'Its own new facts:']) expect(mine.split(words)).toHaveLength(4);
    expect(mine.match(/^- The plain (?:test|question), by model: as written ("[^"\n]+"); tail trimmed: no; refused: no; shown \1$/gm)).toHaveLength(6);
    // the row's case is the app's: the figure test's number is left out of the made-up line, and a news test holds none
    expect([...mine.matchAll(/^- The row's case: (.*)$/gm)].map((m) => m[1])).toEqual(['keeps_all', 'leaves_one_out', 'keeps_all'].map((is) => `${is} (as the app stored it); the call: made; words version ${PLAIN_WORDS_VERSION}`));
    expect(print).not.toMatch(/as written none|not on this build|not recognised|worked out: the screen/);
    expect(mine).toContain('- A question refused at the fill step (forbidden): "Should you buy Deere shares now?"');
    // each first-look fact is printed once for the case
    for (const f of factOf('W1').firstLookFacts) expect(mine.split(`- [${f.findingId}]`)).toHaveLength(2);
  });
  it('says "no report before it" of a next check only where the report dates were known', () => {
    const print = file(OWNER_FILE);
    const checks = print.split('\n').filter((l) => l.startsWith('- The next check:'));
    expect(checks.filter((l) => /not in the market snapshot, so the report dates are not known: AGCO/.test(l)).length).toBeGreaterThan(0);
    expect(checks.filter((l) => /no report before it/.test(l) && /not known|could not be read/.test(l))).toEqual([]);
    const base = factOf('D1');
    const line = (over) => ownerPrintOf([{ ...base, forms: [{ ...base.forms[0], nextCheck: { ...base.forms[0].nextCheck, date: '2027-01-20', symbol: null, dateFrom: 'worked_out', datesRead: 'ok', datesMissing: [], ...over } }] }], out.meta).split('\n').find((l) => l.startsWith('- The next check:'));
    expect(line({})).toContain('2027-01-20 (worked out: the first check, no report before it); what');
    expect(line({ datesRead: 'failed' })).toContain('2027-01-20 (worked out: the first check; the report dates could not be read); what');
  });
  it('prints the first try of a read that was cut off: what code read in the words, its calls, its cost and its failed call', () => {
    const print = file(OWNER_FILE);
    const mine = print.slice(print.indexOf('### S1, run 1')).split('\n### ')[0];
    expect(mine).toMatch(/- FIRST TRY, NOT COUNTED: the read ran out of time and was sent once more\. Calls 1, searches 0, cost \$0\.\d{4}\n {2}- Route: idea; THE READ FAILED \(aborted\)[\s\S]* {2}- Listed companies code read as named: [\s\S]* {2}- A failed try: read, no_answer \(AbortError\)\n- THE TRY THAT COUNTS:\n- Route: direction/);
    expect(mine).toContain('Case total, both tries: calls 2, searches 0');
    // the counts page: both tries' calls and failed calls, beside both tries' cost
    expect(out.counts).toMatch(/\| S1-r1 \| 2 \| direction \| direction \|.*\| no_answer \| 2 \| 0 \| \$0\.\d{4} \|/);
    expect(out.counts).toContain('sent once more: 8 (S1-r1, aborted; ');
  });
  it('a read that was sent and left no route on the form is worked out as failed; one never sent is not', () => {
    const record = JSON.parse(readFileSync(path.join(out.dir, 'records', 'S3.run1.json'), 'utf8'));
    const tools = { ...app.tools, wording: app.wording };
    expect(factsOf(record, tools)).toMatchObject({ readFailed: null, route: { kind: 'none' } });
    record.counted.route = { state: 'unread' };
    record.counted.forms[0].session.form.route = { state: 'unread' };
    expect(factsOf(record, tools)).toMatchObject({ readFailed: 'not_stored', route: null });
    record.counted.sends = record.counted.sends.map((s) => ({ ...s, sent: false }));
    expect(factsOf(record, tools).readFailed).toBeNull();
  });
  it('a read whose answer held a reading the app could not use, and a read whose route was never stored, are both "the read failed", and each is said as it was', () => {
    const base = factOf('S1');
    const pages = (f) => [ownerPrintOf([f], out.meta), countsPageOf([f], out.meta)];
    const [threw, threwCounts] = pages({ ...base, readFailed: 'route_threw', route: { ...base.route, kind: 'idea', said: 'direction', readFailed: 'route_threw' } });
    expect(threw).toContain('THE READ FAILED (route_threw): an answer came back that held the reading "direction", and the app could not take a route from it');
    expect(threw).toContain('- S1 run 1: route_threw. Listed');
    expect(threwCounts).toContain('the read failed (route_threw)');
    const [lost, lostCounts] = pages({ ...base, readFailed: 'not_stored', route: null });
    expect(lost).toContain('- THE READ FAILED (not_stored): it was sent, and no route was stored');
    expect(lostCounts).toContain('| no read | the read failed (not_stored) |');
    expect(threwCounts + lostCounts).not.toMatch(/\bother\b/);
  });
  it('lists a failed read as failed and names each sitting', () => {
    const print = file(OWNER_FILE);
    expect(print).toContain('- S2 run 1: aborted. Listed, not graded on its bar');
    expect(print).toContain('THE READ FAILED (aborted): no reading came back; the app then takes the words as an idea');
    for (const f of out.facts) expect(print).toContain(`### ${f.id}, run ${f.run}`);
  });
  it('the row\'s three cases and the plain lines, on the block the app itself stored, one thing of it changed at a time; the counts page has the same in code words', () => {
    const base = factOf('W2');
    const { session } = JSON.parse(readFileSync(path.join(out.dir, 'records', 'W2.run1.json'), 'utf8')).counted.forms[0];
    const pages = (test = {}, question = {}) => {
      const plainLines = { ...session.plainLines, test: { ...session.plainLines.test, ...test }, question: { ...session.plainLines.question, ...question } };
      const facts = [{ ...base, forms: [{ ...base.forms[0], wording: plainLinesOf({ ...session, plainLines }, { state: 'held_on' }) }] }];
      return [ownerPrintOf(facts, out.meta), countsPageOf(facts, out.meta)];
    };
    const [print, counts] = pages();
    expect(print).toContain('- The row\'s case: keeps_all (as the app stored it); the call: made;');
    expect(counts).toContain('| W2-r1 form 1 | yes | shown (by model) | shown (by model) | keeps_all |');
    // the same words, and the app stored that they leave one out
    const [leaves, leavesCounts] = pages({ keeps: false });
    expect(leaves).toContain('- The row\'s case: leaves_one_out (as the app stored it); the call: made;');
    expect(leavesCounts).toContain('| shown (by model) | shown (by model) | leaves_one_out |');
    // a line refused, and one whose tail was trimmed: both words of the refusal on both pages
    const [no, noCounts] = pages({ written: 'a made-up line', refused: { reason: 'number', category: 'digit' }, shown: null, keeps: null }, { written: 'Will it?"}', trimmed: 'closers', shown: 'Will it?' });
    expect(no).toContain('- The plain test, by model: as written "a made-up line"; tail trimmed: no; refused: number (digit); shown none');
    expect(no).toContain('- The row\'s case: no_plain_line (as the app stored it); the call: made;');
    expect(no).toContain('- The plain question, by model: as written "Will it?"}"; tail trimmed: closers; refused: no; shown "Will it?"');
    expect(noCounts).toContain('| W2-r1 form 1 | yes | refused: number (digit) | shown (by model), a tail trimmed | no_plain_line |');
    // a refusal the app gave no category
    expect(pages({ refused: { reason: 'number', category: null }, shown: null, keeps: null }).map((p) => /refused: number \((.*?)\)/.exec(p)[1])).toEqual(['no category', '-']);
  });
  it('a price test\'s line is code\'s, and is said to be: no words of the model\'s stand beside it; one code could not write is not called written', () => {
    const print = file(OWNER_FILE);
    for (const id of ['D1', 'D3']) {
      const [x] = factOf(id).forms;
      expect([x.wrongIf.check, x.wording.test.by, x.wording.test.written, x.wording.card]).toEqual(['price', 'code', null, { is: 'keeps_all' }]);
      expect(print.slice(print.indexOf(`### ${id}, run 1`)).split('\n### ')[0]).toContain(`\n- The plain test, by code: refused: no; shown "${x.wording.test.shown}"\n  - this price line was written by code\n- The row's case: keeps_all (as the app stored it)`);
      expect(out.counts).toContain(`| ${id}-r1 form 1 | yes | shown (by code) | shown (by model) | keeps_all |`);
    }
    const base = factOf('D1');
    const [x] = base.forms;
    const none = ownerPrintOf([{ ...base, forms: [{ ...x, wording: { ...x.wording, test: { ...x.wording.test, refused: { reason: 'missing', category: 'no_close_day' }, shown: null }, card: { is: 'no_plain_line' } } }] }], out.meta);
    expect(none).toContain('- The plain test, by code: refused: missing (no_close_day); shown none\n- The row\'s case: no_plain_line');
    expect(none).not.toContain('this price line was written by code');
  });
});

describe('a direction that leaves companies out', () => {
  const START = '- Companies the route stored as left out: ';
  const lineOf = (print) => print.split('\n').filter((l) => l.startsWith(START)).map((l) => l.slice(START.length));
  /** The route the app's own code makes of some words the model calls a direction. */
  const routed = (sentence, area) => formRouteOf({ sentence, turn: { ok: true, output: { reading: 'direction', area, plain: 'A made-up line.' } } });
  it('the route\'s `asideFrom` is kept whole, as the app\'s own route code makes it, and is null where the route has none; the owner\'s print says it either way', () => {
    const chips = routed('give me other semi stocks aside from NVDA, AVGO, and AMD', 'semiconductor stocks');
    expect([chips.kind, chips.asideFrom.companies.map((c) => [c.symbol, c.by]), chips.asideFrom.classes, chips.asideFrom.rest]).toEqual(['direction', [['NVDA', 'strict'], ['AVGO', 'strict'], ['AMD', 'strict']], [], 'give me other semi stocks']);
    const search = routed('I like search companies other than GOOGL', 'search companies');
    expect([search.asideFrom.companies.map((c) => c.symbol), search.asideFrom.classes.map((c) => c.symbol)]).toEqual([['GOOGL'], ['GOOG']]);
    const paint = routed('I like companies that make paint.', 'paint makers');
    expect([paint.kind, Object.hasOwn(paint, 'asideFrom')]).toEqual(['direction', false]);
    expect([chips, search, paint].map((r) => routeOf(r, app.tools).asideFrom)).toEqual([chips.asideFrom, search.asideFrom, null]);
    const printed = (r) => lineOf(ownerPrintOf([{ ...factOf('S3'), route: routeOf(r, app.tools) }], out.meta));
    const co = (c) => `${c.name} (${c.symbol})`;
    expect(printed(chips)).toEqual([`${chips.asideFrom.companies.map((c) => `${co(c)}, by strict`).join('; ')}; their other share classes: none; the words without them: "give me other semi stocks"`]);
    expect(printed(search)).toEqual([`${co(search.asideFrom.companies[0])}, by strict; their other share classes: ${co(search.asideFrom.classes[0])}; the words without them: "I like search companies"`]);
    expect(printed(paint)).toEqual(['none']);
    // how each was read is the route's own word, and every other share class is named
    const more = { companies: [{ symbol: 'AA', name: 'Made Up A', by: 'everyday' }, { symbol: 'BB', name: 'Made Up B', by: 'whole' }], classes: [{ symbol: 'AB', name: 'Made Up A Class B' }, { symbol: 'AC', name: 'Made Up A Class C' }], rest: 'some words' };
    expect(printed({ ...chips, asideFrom: more })).toEqual(['Made Up A (AA), by everyday; Made Up B (BB), by whole; their other share classes: Made Up A Class B (AB); Made Up A Class C (AC); the words without them: "some words"']);
  });
  it('a sentence that has such a phrase and is taken as an idea stores none, and the print says no more than that', () => {
    const idea = routed('chip stocks other than Nvidia and its suppliers', 'chip stocks');
    expect([idea.kind, idea.overrode, Object.hasOwn(idea, 'asideFrom')]).toEqual(['idea', 'names_company', false]);
    expect(lineOf(ownerPrintOf([{ ...factOf('S3'), route: routeOf(idea, app.tools) }], out.meta))).toEqual(['none']);
  });
  it('the counts page has how many companies the route stored as left out, and nothing else of them', () => {
    const chips = routed('give me other semi stocks aside from NVDA, AVGO, and AMD', 'semiconductor stocks');
    const page = (r) => countsPageOf([{ ...factOf('S3'), route: routeOf(r, app.tools) }], out.meta);
    const cells = (r) => { const at = page(r).split('\n'); const row = at.findIndex((l) => l.startsWith('| S3-r1 |')); const names = at[row - 2].split(' | '); return ['Named in the words', 'Stored as left out'].map((name) => at[row].split(' | ')[names.indexOf(name)]); };
    expect([cells(chips), cells(routed('I like companies that make paint.', 'paint makers'))]).toEqual([['3', '3'], ['0', '0']]);
    expect(page(chips)).not.toMatch(/NVDA|AVGO|AMD|NVIDIA|semi/i);
  });
  it('through the route\'s own handler: it is among the facts and on the owner\'s print, and no company of it and no word of it is on the counts page, in the log, the ledger or the summary, or on the screen', async () => {
    // the phrase comes first, so what is left over does not begin like the sentence: the scrub of a cut sentence cannot hide it here
    const sentence = 'Aside from GOOGL, I like search companies';
    const said = [];
    const got = await dry({ name: 'dry-7', pack: { ...pack, cases: [{ id: 'S1', part: 'read', runs: 1, sentence }] }, dryModel: madeUpModel({ scripts: { [sentence]: { read: { reading: 'direction', area: 'search companies' } } } }), log: (l) => said.push(l) });
    const [f] = got.facts;
    expect([f.route.kind, f.route.asideFrom.companies.map((c) => c.symbol), f.route.asideFrom.classes.map((c) => c.symbol), f.route.asideFrom.rest]).toEqual(['direction', ['GOOGL'], ['GOOG'], 'I like search companies']);
    const text = (name) => readFileSync(path.join(got.dir, name), 'utf8');
    expect(lineOf(text(OWNER_FILE))).toEqual([expect.stringMatching(/^Alphabet .*\(GOOGL\), by strict; their other share classes: Alphabet .*\(GOOG\); the words without them: "I like search companies"$/)]);
    const others = readdirSync(got.dir).filter((name) => ![OWNER_FILE, 'records'].includes(name));
    expect(others).toEqual(expect.arrayContaining([COUNTS_FILE, LOG_FILE, 'ledger.json', 'summary.json']));
    for (const [where, t] of [...others.map((name) => [name, text(name)]), ['the screen', said.join('\n')]]) expect(/Alphabet|GOOG|search companies/i.test(t), where).toBe(false);
    rmSync(got.dir, { recursive: true });
  });
});

describe('the counts page', () => {
  const PLANT = 'Deere will rise, said "a line a model wrote" PLANTED';
  /** Every leaf of a value, by its path with the places in lists left out. */
  const pathsOf = (v, at = '', into = new Map()) => {
    if (v !== null && typeof v === 'object') { for (const [k, x] of Object.entries(v)) pathsOf(x, Array.isArray(v) ? `${at}[]` : `${at}.${k}`, into); return into; }
    into.set(at, (into.get(at) ?? 0) + 1);
    return into;
  };
  const planted = (v, target, value, at = '') => {
    if (v !== null && typeof v === 'object') return Array.isArray(v) ? v.map((x) => planted(x, target, value, `${at}[]`)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, planted(x, target, value, `${at}.${k}`)]));
    return target === null || at === target ? value : v;
  };
  const withWording = () => out.facts.filter((f) => f.run === 1).map((f) => ({ ...f, forms: f.forms.map((x) => ({ ...x, wording: { known: true, stored: true, call: { made: true, why: null }, wordsVersion: 1, route: 'idea', test: { by: 'model', written: 'a', trimmed: 'b', refused: null, shown: 'c' }, question: { by: 'model', written: 'a', trimmed: null, refused: { reason: 'too_long', category: 'over_140' }, shown: null }, card: { is: 'leaves_one_out' } } })) }));

  it('both pages say whose they are: the leave-out-1 check\'s, and no page names the spent exam', () => {
    expect([out.counts, file(OWNER_FILE)].map((t) => t.split('\n')[0])).toEqual(['# The leave-out-1 check: the counts', '# The leave-out-1 check: the print for the exam\'s owner']);
    expect(`${out.counts}${file(OWNER_FILE)}${lines.join('\n')}`).not.toMatch(/directions-3/);
  });
  it('is what the run wrote, holds a line for every sitting and every form, and no company', () => {
    expect(out.counts).toBe(file(COUNTS_FILE));
    for (const f of out.facts) expect(out.counts).toContain(`| ${f.id}-r${f.run} |`);
    expect(out.counts).not.toMatch(/Deere|Caterpillar|AGCO|\bDE\b|\bCAT\b|made-up m|https?:/);
    expect(out.counts).toContain('The read failed: S2-r1, S2-r2. Listed, not graded on its bar');
    // every code it met is a known one: "other" would hide a new code of the app's from the reader
    expect(out.counts).not.toMatch(/\bother\b/);
    expect(out.counts).toMatch(/A DRY RUN on a made-up pack/);
  });
  it('A SENTENCE, A COMPANY OR A MODEL\'S LINE PUT IN ANY FIELD OF THE FACTS NEVER REACHES IT: each field alone, and all at once', () => {
    // no sentence of the made-up pack leaves a company out, so what a route then holds is put on them here, on a first try's too
    const aside = { companies: [{ symbol: 'AA', name: 'Made Up A', by: 'whole' }], classes: [{ symbol: 'AB', name: 'Made Up A Class B' }], rest: 'some words' };
    const withAside = (t) => (t?.route && t.route.kind === 'direction' ? { ...t, route: { ...t.route, asideFrom: aside } } : t);
    const facts = withWording().map((f) => ({ ...withAside(f), firstTry: f.firstTry ? { ...f.firstTry, route: { ...f.firstTry.route, asideFrom: aside } } : null }));
    const paths = [...pathsOf(facts).keys()];
    expect(paths.length).toBeGreaterThan(150);
    for (const at of ['route.asideFrom', 'firstTry.route.asideFrom']) for (const field of ['companies[].symbol', 'companies[].name', 'companies[].by', 'classes[].symbol', 'classes[].name', 'rest']) expect(paths, at).toContain(`[].${at}.${field}`);
    const leaked = paths.filter((p) => { let page = ''; try { page = countsPageOf(planted(facts, p, PLANT), out.meta); } catch { return false; } return /PLANTED|Deere|a line a model wrote/.test(page); });
    expect(leaked).toEqual([]);
    expect(countsPageOf(planted(facts, '[].route.said', PLANT), out.meta)).toContain('| other |');
  });
  it('and in any field of the run\'s own account of itself', () => {
    const meta = { ...out.meta, halt: 'cap_usd', crashed: 'x', notSat: [{ id: 'F1', run: 2 }], versions: { ...out.meta.versions, plain: 1 }, market: { day: '2027-01-05', sha256: 'a'.repeat(64) } };
    const leaked = [...pathsOf(meta).keys()].filter((p) => { let page = ''; try { page = countsPageOf(out.facts, planted(meta, p, PLANT)); } catch { return false; } return /PLANTED|Deere/.test(page); });
    expect(leaked).toEqual([]);
  });
  it('with the plain wording held on and no line stored by any form, both pages say that, and neither "other" nor "not on this build"', () => {
    const meta = { ...out.meta, versions: { ...out.meta.versions, plain: null } };
    expect([meta.wording, out.meta.versions.plain]).toEqual(['held_on', PLAIN_WORDS_VERSION]);
    const reads =out.facts.filter((f) => f.part === 'read');
    expect(countsPageOf(reads, meta)).toContain('the plain wording none stored by any form |');
    expect(countsPageOf(reads, meta)).not.toMatch(/\bother\b/);
    expect(ownerPrintOf(reads, meta)).toContain('the plain wording none stored by any form');
    expect(ownerPrintOf(reads, meta)).not.toContain('not on this build');
  });
  it('names the first look\'s failed steps, by step and code', () => {
    const f = { ...factOf('F6'), firstLookFailedSteps: [{ kind: 'link', failed: 'prompt_too_large' }, { kind: 'area', failed: 'invalid_unvalidated' }] };
    expect(countsPageOf([f], out.meta)).toContain('| link: prompt_too_large, area: invalid_unvalidated |');
  });
  it('says of each form\'s plain lines who wrote them, that they were shown or why not, and the row\'s case; and "not on this build" of a build that has none, never that nothing was written', () => {
    expect(out.counts).toContain('| W1-r1 form 1 | yes | shown (by model) | shown (by model) | keeps_all |');
    expect(out.counts).toContain('| W1-r1 form 2 | yes | shown (by model) | shown (by model) | leaves_one_out |');
    expect(countsPageOf(withWording(), out.meta)).toContain('| W1-r1 form 1 | yes | shown (by model), a tail trimmed | refused: too_long (over_140) | leaves_one_out |');
    const none = out.facts.map((f) => ({ ...f, forms: f.forms.map((x) => ({ ...x, wording: { known: false, why: 'not_on_this_build' } })) }));
    const page = countsPageOf(none, { ...out.meta, wording: 'not_on_this_build', versions: { ...out.meta.versions, plain: null } });
    expect(page).toContain('| W1-r1 form 1 | not_on_this_build | not_on_this_build | not_on_this_build | not_on_this_build |');
    expect(page).toContain('the plain wording not_on_this_build |');
    expect(page).not.toMatch(/not written|no_plain_line|shown \(by/);
  });
});

describe('what a run writes, and where', () => {
  it('THE PAGES ARE WRITTEN AFTER EVERY SITTING: a run that is killed leaves them for what it had sat, and they say it had not ended', async () => {
    const three = { ...pack, cases: ['S3', 'F4', 'S4'].map((id) => ({ ...pack.cases.find((c) => c.id === id), runs: 1 })) };
    const seen = [];
    const model = madeUpModel();
    const look = async (...a) => { try { seen.push([OWNER_FILE, COUNTS_FILE].map((p) => readFileSync(path.join(root, 'dry-4', p), 'utf8'))); } catch { seen.push(null); } return model(...a); };
    const got = await dry({ name: 'dry-4', pack: three, dryModel: look, log: () => {} });
    expect([seen.length, seen[0]]).toEqual([2, null]);
    const [print, counts] = seen[1];
    expect([print.includes('### S3, run 1'), print.includes('### F4, run 1'), counts.includes('| S3-r1 |'), print.includes('THE RUN HAD NOT ENDED'), counts.includes('THE RUN HAD NOT ENDED')]).toEqual([true, false, true, true, true]);
    expect(counts).toContain('Not sat: F4-r1, S4-r1.');
    expect([got.counts.includes('THE RUN HAD NOT ENDED'), got.meta.underWay, got.meta.notSat]).toEqual([false, false, []]);
    rmSync(got.dir, { recursive: true });
  });
  it('A SITTING THAT WAS PAID FOR IS NEVER CALLED "NOT SAT": an error after its calls names it as sat and not in the tables; and no sentence is in the error, the log or the counts page', async () => {
    const two = { ...pack, cases: ['S3', 'F4', 'S4'].map((id) => ({ ...pack.cases.find((c) => c.id === id), runs: 1 })) };
    const [{ sentence }] = two.cases;
    // the facts of the first cannot be worked out: the run goes on
    let times = 0;
    const tools = { ...app.tools, searchedUrlsOf: (...a) => { times += 1; if (times === 1) throw new Error(`no facts of: ${sentence}`); return app.tools.searchedUrlsOf(...a); } };
    const said = [];
    const failed = await runExam({ ...app, tools }, { mode: 'dry', capUsd: 3, pack: two, market: market(), parent: root, name: 'dry-5', log: (l) => said.push(l), dryModel: madeUpModel(), drySearch: madeUpSearch() }).then(() => null, (err) => err);
    const text = (name, p) => readFileSync(path.join(root, name, p), 'utf8');
    expect(failed.message).toContain('no facts of: [a sentence of the pack]');
    expect(`${failed.message}${failed.stack}${said.join('\n')}${text('dry-5', COUNTS_FILE)}${text('dry-5', 'summary.json')}`).not.toContain(sentence);
    expect(text('dry-5', COUNTS_FILE)).toContain('Sat, and not in the tables below: S3-r1.');
    expect(text('dry-5', COUNTS_FILE)).not.toContain('Not sat:');
    expect(text('dry-5', OWNER_FILE)).toContain('SAT AND NOT PRINTED (an error of the harness\'s own): S3 run 1');
    expect(text('dry-5', COUNTS_FILE)).toContain('| F4-r1 |');
    // the sitting itself throws after its call: the run ends there, and what the app printed of it is in the log without its words
    const handler = async (req, res) => { const r = await app.drive.handler(req, res); if (req.body.op === 'advance') console.log(`the app said: ${sentence}`); return r; };
    let reads = 0;
    const readRun = async (...a) => { reads += 1; if (reads === 2) throw new Error('the store broke'); return app.drive.readRun(...a); };
    const broke = await runExam({ ...app, drive: { ...app.drive, handler, readRun } }, { mode: 'dry', capUsd: 3, pack: two, market: market(), parent: root, name: 'dry-6', log: () => {}, dryModel: madeUpModel(), drySearch: madeUpSearch() }).then(() => null, (err) => err);
    expect(broke.message).toBe('the store broke');
    expect(text('dry-6', LOG_FILE)).toContain('the app said: [a sentence of the pack]');
    expect(text('dry-6', LOG_FILE)).not.toContain(sentence);
    expect(text('dry-6', COUNTS_FILE)).toContain('Not sat: F4-r1, S4-r1.\n\nSat, and not in the tables below: S3-r1.');
    expect(JSON.parse(text('dry-6', 'ledger.json')).sat).toEqual([{ id: 'S3', run: 1 }]);
    for (const name of ['dry-5', 'dry-6']) rmSync(path.join(root, name), { recursive: true });
  });
  it('its own folder: the ledger, the two pages, the summary, the app\'s log and one record a sitting; the screen shows this harness\'s lines alone', () => {
    expect(readdirSync(out.dir).sort()).toEqual([LOG_FILE, COUNTS_FILE, OWNER_FILE, 'ledger.json', 'records', 'summary.json'].sort());
    expect(readdirSync(path.join(out.dir, 'records'))).toHaveLength(43);
    expect(printed).toEqual([]);
    expect(lines.every((l) => l.startsWith('[directions exam] '))).toBe(true);
    expect(lines).toHaveLength(2 + 43);
    expect(file(LOG_FILE).length).toBeGreaterThan(1000);
  });
  it('a run never writes over another, needs its made-up model and search, a pack and a snapshot', async () => {
    await expect(dry()).rejects.toThrow('the run\'s folder exists already');
    await expect(dry({ name: 'dry-2', dryModel: null })).rejects.toThrow('needs its made-up model and search');
    await expect(dry({ name: 'dry-2', market: null })).rejects.toThrow('refuses to start with no market snapshot');
    await expect(dry({ name: 'dry-2', pack: null })).rejects.toThrow('no pack was opened');
    await expect(dry({ name: 'dry-2', parent: REPO_ROOT })).rejects.toThrow('outside the repository');
    expect(readdirSync(root)).toEqual(['dry-1']);
  });
  it('the offered directions\' own cap file was not written to', () => {
    expect(JSON.stringify(offered.seam)).toBe(offeredBefore);
  });
  it('a request the made-up model was not written for halts the run where it is: the pages are written, and the sittings not sat are named', async () => {
    const strange = { ...pack, cases: [{ id: 'S1', part: 'read', runs: 1, sentence: 'Words no made-up answer was written for.' }, { id: 'S2', part: 'read', runs: 1, sentence: 'What about Deere?' }] };
    const got = await dry({ name: 'dry-3', pack: strange, log: () => {} });
    expect([got.halt, got.facts.length, got.meta.notSat]).toEqual(['model_400', 1, [{ id: 'S2', run: 1 }]]);
    expect(got.counts).toContain('| Stopped early | model_400 |');
    expect(got.counts).toContain('Not sat: S2-r1.');
  });
});
